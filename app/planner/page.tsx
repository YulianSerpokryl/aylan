"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import CitySelector, { KZ_CITIES } from "@/components/CitySelector";
import Icon from "@/components/Icon";
import { placesByCity, genericPlaces, Place, Interest, INTEREST_LABEL } from "@/data/places";
import {
  BudgetSplit, Plan, PlanItem, PlannerInput, SPLIT_KEYS, SPLIT_LABEL, SplitKey,
  suggestSplit, explainSplit, buildPlan, analyzeDeviation, fmt, q,
} from "@/lib/planner";
import { KEYS, loadJSON, saveJSON, Prefs, defaultPrefs, SavedRoute } from "@/lib/storage";
import { PRICE_SOURCES, PRICE_UPDATED, costsFor } from "@/data/cityCosts";

const INTERESTS: Interest[] = ["history", "nature", "fun", "food", "art"];
// На статическом хостинге (GitHub Pages) серверного ИИ нет
const AI_ENABLED = process.env.NEXT_PUBLIC_NO_AI !== "true";

const SPLIT_COLOR: Record<SplitKey, string> = {
  stay: "bg-forest",
  food: "bg-ochre",
  activities: "bg-moss",
  transport: "bg-clay",
  reserve: "bg-sand-dark",
};

function itemIcon(item: PlanItem, catalog: Place[]) {
  if (item.kind === "stay") return "bed";
  if (item.kind === "transport") return item.title.startsWith("Такси") ? "car" : "bus";
  if (item.kind === "meal") return "food";
  const p = catalog.find((c) => c.id === item.placeId);
  return p ? p.category : "walk";
}

function sanitizeCatalog(raw: any): Place[] {
  if (!raw || !Array.isArray(raw.places)) return [];
  const cats = ["sight", "museum", "nature", "fun", "culture", "food"];
  const ints = ["history", "nature", "fun", "food", "art"];
  return raw.places
    .filter((p: any) => p && typeof p.name === "string" && cats.includes(p.category))
    .map((p: any, i: number) => ({
      id: `ai-${i}-${String(p.id || "").replace(/[^a-z0-9-]/gi, "").slice(0, 30)}`,
      name: String(p.name).slice(0, 80),
      category: p.category,
      price: Math.max(0, Math.min(200000, Number(p.price) || 0)),
      rating: Math.max(1, Math.min(5, Number(p.rating) || 4)),
      hours: Math.max(0.5, Math.min(12, Number(p.hours) || 1.5)),
      interests: (Array.isArray(p.interests) ? p.interests : []).filter((x: string) => ints.includes(x)),
      reviews: String(p.reviews || "").slice(0, 200),
      history: p.history ? String(p.history).slice(0, 300) : undefined,
      meals: p.category === "food" ? (Array.isArray(p.meals) && p.meals.length ? p.meals : ["lunch", "dinner"]) : undefined,
      aiGenerated: true,
    }));
}

function localAdvice(plan: Plan, catalog: Place[]): string[] {
  const acts = plan.days.flatMap((d) => d.items).filter((i) => i.kind === "activity");
  const free = acts.filter((i) => i.cost === 0).length;
  const tips = [`В маршруте ${acts.length} мест, из них ${free} бесплатных.`];
  const expensive = [...acts].sort((a, b) => b.cost - a.cost)[0];
  if (expensive && expensive.cost > 0) tips.push(`Самая дорогая точка — ${q(expensive.title)} (${fmt(expensive.cost)}). Билеты лучше купить заранее.`);
  const savedOnStay = plan.limits.stay - plan.planned.stay;
  if (savedOnStay > plan.input.budget * 0.05)
    tips.push(`Жильё обошлось на ${fmt(savedOnStay)} дешевле лимита. Эти деньги можно перенести в развлечения: передвиньте ползунки и пересоберите маршрут.`);
  tips.push(`Резерв ${fmt(plan.planned.reserve)} лучше не трогать до последнего дня.`);
  const unused = catalog.filter((p) => p.category !== "food" && p.price === 0 && !acts.some((a) => a.placeId === p.id));
  if (unused.length) tips.push(`Если останется время, можно бесплатно сходить сюда: ${unused.slice(0, 2).map((p) => p.name).join(", ")}.`);
  return tips;
}

/** Приводит доли к сумме 100% (остаток от округления — в самую крупную статью) */
function normalizeSplit(split: BudgetSplit): BudgetSplit {
  const sum = SPLIT_KEYS.reduce((s, k) => s + split[k], 0);
  if (sum === 100 || sum === 0) return split;
  const s = Object.fromEntries(SPLIT_KEYS.map((k) => [k, Math.round((split[k] / sum) * 100)])) as BudgetSplit;
  const fix = 100 - SPLIT_KEYS.reduce((a, k) => a + s[k], 0);
  const biggest = SPLIT_KEYS.reduce((a, k) => (s[k] > s[a] ? k : a), SPLIT_KEYS[0]);
  s[biggest] += fix;
  return s;
}

export default function PlannerPage() {
  const [city, setCity] = useState("Астана");
  const [days, setDays] = useState(3);
  const [people, setPeople] = useState(2);
  const [budget, setBudget] = useState(250000);
  const [interests, setInterests] = useState<Interest[]>(["history", "food"]);
  const [split, setSplit] = useState<BudgetSplit>(() => suggestSplit(3, 2, 250000));
  const [splitTouched, setSplitTouched] = useState(false);

  const [plan, setPlan] = useState<Plan | null>(null);
  const [catalog, setCatalog] = useState<Place[]>([]);
  const [facts, setFacts] = useState<Record<string, number>>({});
  const [aiNote, setAiNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [openWhy, setOpenWhy] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [toast, setToast] = useState("");

  // Старт: параметры из ссылки → сохранённый маршрут → настройки профиля
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const prefs = loadJSON<Prefs>(KEYS.prefs, defaultPrefs);
    setSavedIds(loadJSON<SavedRoute[]>(KEYS.routes, []).map((r) => r.id));

    const pCity = params.get("city");
    if (pCity && KZ_CITIES.includes(pCity)) {
      const input: PlannerInput = {
        city: pCity,
        days: Math.min(14, Math.max(1, Number(params.get("days")) || 3)),
        people: Math.min(10, Math.max(1, Number(params.get("people")) || 2)),
        budget: Math.max(5000, Number(params.get("budget")) || 250000),
        interests: (() => {
          const fromUrl = (params.get("interests") || "").split(",").filter((x): x is Interest => INTERESTS.includes(x as Interest));
          if (fromUrl.length) return fromUrl;
          return prefs.interests.length ? prefs.interests : (["history", "food"] as Interest[]);
        })(),
        split: suggestSplit(3, 2, 250000),
      };
      input.split = suggestSplit(input.days, input.people, input.budget);
      applyInput(input, false);
      setRestored(true);
      build(input);
      return;
    }

    const s = loadJSON<any>(KEYS.current, null);
    if (s?.plan) {
      setPlan(s.plan);
      setCatalog(s.catalog || []);
      setFacts(s.facts || {});
      setAiNote(s.aiNote || "");
      applyInput(s.plan.input, true);
    } else if (prefs.interests.length) {
      setInterests(prefs.interests);
    }
    setRestored(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function applyInput(i: PlannerInput, touched: boolean) {
    setCity(i.city); setDays(i.days); setPeople(i.people); setBudget(i.budget);
    setInterests(i.interests); setSplit(i.split); setSplitTouched(touched);
  }

  // Сохраняем текущий маршрут и синхронизируем с профилем, если он там сохранён
  useEffect(() => {
    if (!restored) return;
    saveJSON(KEYS.current, { plan, catalog, facts, aiNote });
    if (plan && savedIds.includes(plan.createdAt)) {
      const routes = loadJSON<SavedRoute[]>(KEYS.routes, []);
      saveJSON(KEYS.routes, routes.map((r) => (r.id === plan.createdAt ? { ...r, facts } : r)));
    }
  }, [plan, catalog, facts, aiNote, restored, savedIds]);

  useEffect(() => {
    if (!splitTouched) setSplit(suggestSplit(days, people, budget));
  }, [days, people, budget, splitTouched]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const splitSum = SPLIT_KEYS.reduce((s, k) => s + split[k], 0);

  const toggleInterest = (i: Interest) =>
    setInterests((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));

  const setSplitValue = (k: SplitKey, v: number) => {
    setSplitTouched(true);
    setSplit((s) => ({ ...s, [k]: Math.max(0, Math.min(100, Math.round(v))) }));
  };

  async function build(override?: PlannerInput) {
    const input: PlannerInput = override ?? { city, days, people, budget, interests, split: normalizeSplit(split) };
    if (!input.city || input.days < 1 || input.people < 1 || input.budget <= 0) {
      alert("Заполните город, срок, количество людей и бюджет");
      return;
    }
    if (!override) setSplit(input.split);
    setLoading(true);
    setOpenWhy(null);

    let cat: Place[] | undefined = placesByCity[input.city];
    let catalogSource: Plan["catalogSource"] = "verified";
    if (!cat && AI_ENABLED) {
      try {
        const r = await fetch("/api/planner", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "catalog", city: input.city }),
        });
        if (r.ok) {
          const clean = sanitizeCatalog(await r.json());
          if (clean.length >= 5) { cat = clean; catalogSource = "ai"; }
        }
      } catch {}
    }
    if (!cat) { cat = genericPlaces(input.city); catalogSource = "generic"; }

    const activitiesLimit = Math.round((input.budget * input.split.activities) / 100);
    let ai: any = null;
    let note = "";
    if (!AI_ENABLED) {
      note = "Демо-версия на GitHub Pages: ИИ-помощник здесь отключён, поэтому маршрут собран алгоритмом AYLAN по рейтингу, цене, интересам и лимитам.";
    } else try {
      const r = await fetch("/api/planner", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "pick",
          input,
          limits: { activities: activitiesLimit },
          catalog: cat.filter((p) => p.category !== "food").map(({ id, name, category, price, rating, hours, interests, reviews }) =>
            ({ id, name, category, price, rating, hours, interests, reviews })),
        }),
      });
      if (r.status === 503) note = "ИИ-помощник не подключён, поэтому маршрут собран алгоритмом AYLAN по рейтингу, цене, интересам и лимитам.";
      else if (!r.ok) note = "ИИ-помощник сейчас недоступен, поэтому маршрут собран алгоритмом AYLAN.";
      else ai = await r.json();
    } catch {
      note = "Нет связи с ИИ-помощником, поэтому маршрут собран алгоритмом AYLAN.";
    }

    const p = buildPlan(input, cat, {
      catalogSource,
      aiPicks: ai?.days,
      aiReasons: ai?.reasons && typeof ai.reasons === "object" ? ai.reasons : undefined,
      advice: Array.isArray(ai?.advice) ? ai.advice.map(String).slice(0, 5) : undefined,
    });
    if (ai && p.source === "local") note = "Вариант ИИ не уложился в бюджет, поэтому маршрут собран алгоритмом AYLAN.";
    if (ai && p.source === "ai") note = "Места выбрал ИИ-помощник. Цены AYLAN пересчитал по своему каталогу и проверил, что всё укладывается в бюджет.";
    if (!p.advice.length) p.advice = localAdvice(p, cat);

    setPlan(p);
    setCatalog(cat);
    setFacts({});
    setAiNote(note);
    setLoading(false);
    setTimeout(() => document.getElementById("roadmap")?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  const deviation = useMemo(() => (plan ? analyzeDeviation(plan, facts, catalog) : null), [plan, facts, catalog]);
  const isSaved = !!plan && savedIds.includes(plan.createdAt);

  const saveToProfile = () => {
    if (!plan) return;
    const routes = loadJSON<SavedRoute[]>(KEYS.routes, []);
    const entry: SavedRoute = { id: plan.createdAt, savedAt: new Date().toISOString(), plan, catalog, facts, aiNote };
    const next = [entry, ...routes.filter((r) => r.id !== entry.id)];
    saveJSON(KEYS.routes, next);
    setSavedIds(next.map((r) => r.id));
    setToast("Маршрут сохранён в профиле");
  };

  const setFact = (id: string, value: string) => {
    setFacts((f) => {
      const next = { ...f };
      if (value === "") delete next[id];
      else next[id] = Math.max(0, Number(value) || 0);
      return next;
    });
  };

  const markDayAsPlanned = (day: number) => {
    if (!plan) return;
    setFacts((f) => {
      const next = { ...f };
      plan.days[day - 1].items.forEach((i) => { if (next[i.id] === undefined) next[i.id] = i.cost; });
      return next;
    });
  };

  const statusStyle = {
    ok: { text: "Идёте по плану", cls: "bg-sage-light text-forest" },
    warn: { text: "Перерасход, резерв выручает", cls: "bg-[#f5e8cc] text-[#8a6420]" },
    over: { text: "Выходите за бюджет", cls: "bg-clay-light text-clay" },
    under: { text: "Тратите меньше плана", cls: "bg-sage-light text-moss" },
  };

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 pb-10 space-y-10">
      <header className="pt-10 space-y-3 max-w-3xl">
        <p className="text-sm text-moss font-semibold flex items-center gap-2"><Icon name="route" className="w-4 h-4" /> Маршрут и бюджет</p>
        <h1 className="font-serif text-4xl md:text-5xl font-semibold text-forest leading-tight">Куда пойти и сколько это будет стоить</h1>
        <p className="text-muted text-lg">
          Укажите бюджет и срок. AYLAN разделит деньги по статьям, подберёт места по отзывам, цене и истории и соберёт план по дням.
          В поездке отмечайте реальные траты, а AYLAN покажет, насколько вы отклоняетесь от плана.
        </p>
      </header>

      {/* Форма */}
      <section className="bg-paper border border-sand rounded-2xl p-5 md:p-6 space-y-6 relative z-20 no-print">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
          <div className="col-span-2 md:col-span-1"><CitySelector label="Город" value={city} onChange={setCity} /></div>
          <NumberField label="Дней" value={days} min={1} max={14} onChange={setDays} />
          <NumberField label="Человек" value={people} min={1} max={10} onChange={setPeople} />
          <div className="col-span-2 md:col-span-1">
            <NumberField label="Бюджет на всех, ₸" value={budget} min={5000} max={10000000} onChange={setBudget} />
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-muted mb-2">Что вам интересно</p>
          <div className="flex flex-wrap gap-2">
            {INTERESTS.map((i) => (
              <button key={i} type="button" onClick={() => toggleInterest(i)}
                className={`px-4 py-2 rounded-full text-sm border transition-colors ${interests.includes(i) ? "bg-forest border-forest text-paper" : "bg-paper border-sand-dark hover:border-moss"}`}>
                {INTEREST_LABEL[i]}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-sand pt-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-semibold">Распределение бюджета</h2>
              <p className="text-sm text-muted max-w-2xl">{explainSplit(days, people, budget)}</p>
            </div>
            {splitTouched && (
              <button type="button" onClick={() => setSplitTouched(false)} className="text-sm text-forest font-semibold hover:underline shrink-0">
                Вернуть рекомендацию
              </button>
            )}
          </div>

          <div className="flex h-2.5 rounded-full overflow-hidden bg-sand">
            {SPLIT_KEYS.map((k) => (
              <div key={k} className={SPLIT_COLOR[k]} style={{ width: `${(split[k] / Math.max(splitSum, 1)) * 100}%` }} />
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {SPLIT_KEYS.map((k) => (
              <div key={k} className="bg-cream border border-sand rounded-xl p-3 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className={`w-2.5 h-2.5 rounded-full ${SPLIT_COLOR[k]}`} /> {SPLIT_LABEL[k]}
                </div>
                <input type="range" min={0} max={70} value={split[k]} onChange={(e) => setSplitValue(k, Number(e.target.value))}
                  className="w-full" aria-label={SPLIT_LABEL[k]} />
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">{split[k]}%</span>
                  <span className="text-muted">{fmt((budget * split[k]) / 100)}</span>
                </div>
              </div>
            ))}
          </div>
          {splitSum !== 100 && (
            <p className="text-sm text-clay">Сумма долей — {splitSum}%. Перед расчётом она будет приведена к 100%.</p>
          )}
        </div>

        <div className="flex justify-end">
          <button type="button" onClick={() => build()} disabled={loading}
            className="bg-forest hover:bg-forest-dark text-paper px-8 py-3.5 rounded-xl font-semibold disabled:opacity-50">
            {loading ? "Составляю маршрут..." : plan ? "Пересобрать маршрут" : "Составить маршрут"}
          </button>
        </div>
      </section>

      {plan && deviation && (
        <div id="roadmap" className="space-y-8 scroll-mt-24">
          {/* Панель действий */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-3xl font-semibold text-forest">{plan.input.city}, {plan.input.days} дн.</h2>
              <p className="text-muted text-sm">{plan.input.people} чел. · бюджет {fmt(plan.input.budget)}</p>
            </div>
            <div className="flex gap-2 no-print">
              <button type="button" onClick={saveToProfile}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold ${isSaved ? "bg-sage-light border-sage text-forest" : "border-sand-dark hover:border-moss"}`}>
                <Icon name={isSaved ? "check" : "bookmark"} className="w-4 h-4" /> {isSaved ? "В профиле" : "Сохранить в профиль"}
              </button>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-sand-dark hover:border-moss text-sm font-semibold">
                <Icon name="print" className="w-4 h-4" /> Печать / PDF
              </button>
            </div>
          </div>

          {/* Итог */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-paper border border-sand rounded-2xl p-6 space-y-5 print-card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-serif text-xl font-semibold">Бюджет по плану</h3>
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${plan.source === "ai" ? "bg-sage-light text-forest" : "bg-sand text-muted"}`}>
                  {plan.source === "ai" ? "Подбор: ИИ + проверка AYLAN" : "Подбор: алгоритм AYLAN"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Stat label="Бюджет" value={fmt(plan.input.budget)} />
                <Stat label="По плану" value={fmt(plan.total)} tone={plan.total > plan.input.budget ? "bad" : undefined} />
                <Stat label="Резерв" value={fmt(plan.planned.reserve)} tone="good" />
              </div>
              <div className="space-y-3">
                {SPLIT_KEYS.filter((k) => k !== "reserve").map((k) => {
                  const pct = plan.limits[k] ? (plan.planned[k] / plan.limits[k]) * 100 : plan.planned[k] ? 130 : 0;
                  const over = plan.planned[k] > plan.limits[k] * 1.1;
                  return (
                    <div key={k}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium">{SPLIT_LABEL[k]}</span>
                        <span className={over ? "text-clay font-semibold" : "text-muted"}>{fmt(plan.planned[k])} из {fmt(plan.limits[k])}</span>
                      </div>
                      <div className="h-2 rounded-full bg-sand overflow-hidden">
                        <div className={`h-full ${over ? "bg-clay" : SPLIT_COLOR[k]}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              {aiNote && <p className="text-sm text-muted border-l-2 border-sage pl-3">{aiNote}</p>}
              {plan.warnings.map((w, i) => (
                <p key={i} className="text-sm text-clay flex gap-2"><Icon name="info" className="w-4 h-4 shrink-0 mt-0.5" />{w}</p>
              ))}
            </div>

            <div className="bg-forest text-paper rounded-2xl p-6 space-y-4 print-card">
              <h3 className="font-serif text-xl font-semibold flex items-center gap-2"><Icon name="sparkle" className="w-5 h-5" /> Советы</h3>
              <ul className="space-y-3 text-sm text-paper/90">
                {plan.advice.map((a, i) => (
                  <li key={i} className="flex gap-2"><span className="text-sage">—</span><span>{a}</span></li>
                ))}
              </ul>
              {plan.hotel && (
                <div className="pt-4 border-t border-paper/20 text-sm">
                  <p className="text-xs text-sage mb-1">Жильё</p>
                  <p className="font-semibold">{plan.hotel.name} · ★ {plan.hotel.rating}</p>
                  <p className="text-paper/70 text-xs">{plan.hotel.type}, {plan.hotel.address}</p>
                  <p className="text-xs mt-1">{fmt(plan.hotel.perNight)} × {plan.hotel.nights} ноч. = {fmt(plan.hotel.total)}</p>
                </div>
              )}
            </div>
          </section>

          {/* План и факт */}
          <section className="bg-paper border border-sand rounded-2xl p-6 space-y-4 print-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-serif text-xl font-semibold">План и факт</h3>
              {deviation.hasFacts && (
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${statusStyle[deviation.status].cls}`}>
                  {statusStyle[deviation.status].text}
                </span>
              )}
            </div>
            {!deviation.hasFacts ? (
              <p className="text-sm text-muted">
                В поездке вписывайте реальные траты в поле «Факт» у каждой точки. AYLAN сравнит их с планом, посчитает,
                сколько можно тратить в оставшиеся дни, и подскажет, где сэкономить.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Stat label="План (отмечено)" value={fmt(deviation.plannedDone)} />
                  <Stat label="Факт" value={fmt(deviation.actualDone)} />
                  <Stat label="Отклонение" value={`${deviation.diff >= 0 ? "+" : ""}${fmt(deviation.diff)} (${deviation.diffPct >= 0 ? "+" : ""}${Math.round(deviation.diffPct)}%)`}
                    tone={deviation.diff > 0 ? "bad" : "good"} />
                  <Stat label="Прогноз итога" value={fmt(deviation.projected)} tone={deviation.projected > deviation.budget ? "bad" : undefined} />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {deviation.byCategory.filter((c) => c.planned || c.actual).map((c) => (
                    <div key={c.key} className="bg-cream rounded-xl p-3 text-sm">
                      <p className="text-muted text-xs">{SPLIT_LABEL[c.key]}</p>
                      <p className={`font-semibold ${c.diff > 0 ? "text-clay" : "text-forest"}`}>{c.diff >= 0 ? "+" : ""}{fmt(c.diff)}</p>
                    </div>
                  ))}
                </div>
                <ul className="space-y-2 text-sm">
                  {deviation.tips.map((t, i) => (
                    <li key={i} className="flex gap-2"><Icon name="arrow" className="w-4 h-4 text-moss shrink-0 mt-0.5" /><span>{t}</span></li>
                  ))}
                </ul>
              </>
            )}
          </section>

          {/* Дорожная карта */}
          <section className="space-y-5">
            <h3 className="font-serif text-2xl font-semibold text-forest">Дорожная карта</h3>
            {plan.days.map((d) => {
              const dayFact = d.items.reduce((s, i) => s + (facts[i.id] ?? 0), 0);
              const dayHasFacts = d.items.some((i) => facts[i.id] !== undefined);
              return (
                <div key={d.day} className="bg-paper border border-sand rounded-2xl overflow-hidden print-card">
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-sand bg-cream/60">
                    <div className="flex items-center gap-4">
                      <span className="w-11 h-11 rounded-full bg-forest text-paper flex items-center justify-center font-serif text-lg font-semibold">{d.day}</span>
                      <div>
                        <p className="font-semibold">День {d.day}</p>
                        <p className="text-sm text-muted">
                          по плану {fmt(d.total)}
                          {dayHasFacts && <span className={`ml-2 font-semibold ${dayFact > d.total ? "text-clay" : "text-forest"}`}>· факт {fmt(dayFact)}</span>}
                        </p>
                      </div>
                    </div>
                    <button type="button" onClick={() => markDayAsPlanned(d.day)} className="text-sm text-muted hover:text-forest border border-sand-dark rounded-lg px-3 py-2 no-print">
                      Потрачено как в плане
                    </button>
                  </div>

                  <ol className="relative">
                    {d.items.map((item) => (
                      <li key={item.id} className="px-5 py-4 border-b border-sand last:border-b-0">
                        <div className="flex flex-col md:flex-row md:items-center gap-3">
                          <div className="flex items-start gap-4 flex-1 min-w-0">
                            <span className="text-sm text-muted w-14 shrink-0 pt-1 tabular-nums">{item.time}</span>
                            <span className="w-9 h-9 rounded-full bg-sand text-forest flex items-center justify-center shrink-0">
                              <Icon name={itemIcon(item, catalog)} className="w-[18px] h-[18px]" />
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold leading-snug">
                                {item.title}
                                {item.aiGenerated && <span className="ml-2 text-[10px] uppercase text-clay border border-clay/40 rounded px-1 align-middle">не проверено</span>}
                              </p>
                              <p className="text-sm text-muted">{item.subtitle}</p>
                              <button type="button" onClick={() => setOpenWhy(openWhy === item.id ? null : item.id)} className="text-xs text-forest font-semibold hover:underline mt-1 no-print">
                                {openWhy === item.id ? "Скрыть" : "Почему это место?"}
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 md:justify-end pl-[7.5rem] md:pl-0">
                            <span className="font-semibold text-sm w-24 text-right tabular-nums">{item.cost ? fmt(item.cost) : "бесплатно"}</span>
                            <input type="number" min={0} placeholder="Факт, ₸" value={facts[item.id] ?? ""}
                              onChange={(e) => setFact(item.id, e.target.value)}
                              aria-label={`Фактические траты: ${item.title}`}
                              className={`w-28 bg-cream border rounded-lg px-3 py-2 text-sm outline-none focus:border-forest no-print ${
                                facts[item.id] === undefined ? "border-sand-dark" : facts[item.id] > item.cost * 1.1 ? "border-clay" : "border-sage"
                              }`} />
                          </div>
                        </div>
                        {openWhy === item.id && (
                          <div className="mt-3 md:ml-[7.5rem] bg-cream border border-sand rounded-xl p-4 text-sm space-y-1.5">
                            {item.aiReason && <p><b className="text-forest">ИИ:</b> {item.aiReason}</p>}
                            {item.reasons.map((r, i) => <p key={i} className="text-muted">— {r}</p>)}
                            {item.history && <p className="pt-1"><b>История.</b> <span className="text-muted">{item.history}</span></p>}
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
            <details className="bg-paper border border-sand rounded-2xl p-5 text-sm print-card">
              <summary className="cursor-pointer font-semibold flex items-center gap-2">
                <Icon name="info" className="w-4 h-4 text-moss" /> Откуда цены? Обновлено: {PRICE_UPDATED}
              </summary>
              <div className="mt-3 space-y-3 text-muted">
                <p>
                  Цены сверены по открытым источникам: новости о тарифах, сайты мест, 2ГИС. Рейтинги — средние по отзывам 2ГИС и Google.
                  Проезд считается по тарифу конкретного города: {plan.input.city} — автобус {fmt(costsFor(plan.input.city).bus)} по карте,
                  такси ≈ {fmt(costsFor(plan.input.city).taxi)} за поездку. Это ориентиры, точные цены проверяйте перед поездкой.
                </p>
                <ul className="space-y-1.5">
                  {PRICE_SOURCES.map((s) => (
                    <li key={s.url}>— <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-moss hover:underline">{s.label}</a></li>
                  ))}
                </ul>
              </div>
            </details>
            <p className="text-center no-print">
              <Link href="/profile" className="text-sm text-forest font-semibold hover:underline">Чек-лист «Собраться в дорогу» — в профиле →</Link>
            </p>
          </section>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-forest text-paper px-5 py-3 rounded-xl shadow-lg text-sm flex items-center gap-2 z-50">
          <Icon name="check" className="w-4 h-4" /> {toast}
        </div>
      )}
    </main>
  );
}

/** Числовое поле: свободный ввод, проверка границ — при выходе из поля */
function NumberField({ label, value, onChange, min, max }: {
  label: string; value: number; onChange: (v: number) => void; min: number; max: number;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = () => {
    const n = Math.max(min, Math.min(max, Number(text.replace(/\s/g, "")) || min));
    setText(String(n));
    onChange(n);
  };
  return (
    <div>
      <label className="block text-xs font-semibold text-muted mb-1.5">{label}</label>
      <input type="text" inputMode="numeric" value={text}
        onChange={(e) => {
          const t = e.target.value.replace(/[^\d\s]/g, "");
          setText(t);
          const n = Number(t.replace(/\s/g, ""));
          if (n >= min && n <= max) onChange(n);
        }}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className="w-full h-14 bg-paper border border-sand-dark rounded-xl px-4 text-lg outline-none focus:border-forest focus:ring-2 focus:ring-forest/15" />
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="bg-cream rounded-xl p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className={`font-semibold md:text-lg tabular-nums ${tone === "bad" ? "text-clay" : tone === "good" ? "text-forest" : ""}`}>{value}</p>
    </div>
  );
}
