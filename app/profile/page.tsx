"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Icon from "@/components/Icon";
import { KZ_CITIES } from "@/components/CitySelector";
import { Booking } from "@/lib/types";
import { analyzeDeviation, fmt } from "@/lib/planner";
import { Interest, INTEREST_LABEL } from "@/data/places";
import {
  KEYS, loadJSON, saveJSON, Prefs, defaultPrefs, SavedRoute, ChecklistItem, defaultChecklist,
} from "@/lib/storage";

const INTERESTS: Interest[] = ["history", "nature", "fun", "food", "art"];

export default function ProfilePage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);
  const [editingName, setEditingName] = useState(false);
  const [routes, setRoutes] = useState<SavedRoute[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(defaultChecklist);
  const [newItem, setNewItem] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setPrefs(loadJSON(KEYS.prefs, defaultPrefs));
    setRoutes(loadJSON(KEYS.routes, []));
    setBookings(loadJSON(KEYS.bookings, []));
    setChecklist(loadJSON(KEYS.checklist, defaultChecklist));
    setReady(true);
  }, []);

  useEffect(() => { if (ready) saveJSON(KEYS.prefs, prefs); }, [prefs, ready]);
  useEffect(() => { if (ready) saveJSON(KEYS.checklist, checklist); }, [checklist, ready]);

  const routeStats = useMemo(
    () => routes.map((r) => ({ route: r, dev: analyzeDeviation(r.plan, r.facts, r.catalog) })),
    [routes],
  );

  const stats = useMemo(() => {
    const cities = new Set([...routes.map((r) => r.plan.input.city), ...bookings.map((b) => b.toCity)]);
    const planned = routes.reduce((s, r) => s + r.plan.total, 0) + bookings.reduce((s, b) => s + (b.totalPrice || 0), 0);
    const spent = routeStats.reduce((s, x) => s + x.dev.actualDone, 0);
    const saved = routeStats.reduce((s, x) => s + Math.max(0, -x.dev.diff), 0);
    return { trips: routes.length + bookings.length, cities: cities.size, planned, spent, saved };
  }, [routes, bookings, routeStats]);

  const name = prefs.name.trim() || "Путешественник";
  const done = checklist.filter((c) => c.done).length;

  const openRoute = (r: SavedRoute) => {
    saveJSON(KEYS.current, { plan: r.plan, catalog: r.catalog, facts: r.facts, aiNote: r.aiNote || "" });
    router.push("/planner");
  };

  const deleteRoute = (id: string) => {
    if (!confirm("Удалить этот маршрут из профиля?")) return;
    const next = routes.filter((r) => r.id !== id);
    setRoutes(next);
    saveJSON(KEYS.routes, next);
  };

  const clearBookings = () => {
    if (!confirm("Удалить всю историю поездок?")) return;
    setBookings([]);
    saveJSON(KEYS.bookings, []);
  };

  const addItem = () => {
    const text = newItem.trim();
    if (!text) return;
    setChecklist((c) => [...c, { id: `u${Date.now()}`, text, done: false }]);
    setNewItem("");
  };

  if (!ready) return <main className="min-h-[60vh]" />;

  return (
    <main className="max-w-5xl mx-auto px-4 md:px-6 pb-10 pt-10 space-y-8">
      {/* Шапка профиля */}
      <section className="bg-paper border border-sand rounded-2xl p-6 md:p-8 grid md:grid-cols-[auto_1fr] gap-6">
        <div className="w-20 h-20 rounded-full bg-forest text-paper flex items-center justify-center font-serif text-3xl font-semibold">
          {name.charAt(0).toUpperCase()}
        </div>
        <div className="space-y-4">
          <div>
            {editingName ? (
              <div className="flex gap-2">
                <input autoFocus value={prefs.name} maxLength={40} placeholder="Как к вам обращаться?"
                  onChange={(e) => setPrefs({ ...prefs, name: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && setEditingName(false)}
                  className="bg-cream border border-sand-dark rounded-lg px-3 py-2 text-lg outline-none focus:border-forest" />
                <button type="button" onClick={() => setEditingName(false)} className="px-4 rounded-lg bg-forest text-paper text-sm font-semibold">Готово</button>
              </div>
            ) : (
              <h1 className="font-serif text-3xl font-semibold text-forest flex items-center gap-3">
                {name}
                <button type="button" onClick={() => setEditingName(true)} className="text-muted hover:text-forest" aria-label="Изменить имя">
                  <Icon name="edit" className="w-5 h-5" />
                </button>
              </h1>
            )}
            <p className="text-sm text-muted mt-1">Без регистрации: данные хранятся только в этом браузере.</p>
          </div>

          <div className="grid md:grid-cols-[220px_1fr] gap-4">
            <label className="text-sm">
              <span className="block text-xs font-semibold text-muted mb-1.5">Родной город</span>
              <select value={prefs.homeCity} onChange={(e) => setPrefs({ ...prefs, homeCity: e.target.value })}
                className="w-full bg-cream border border-sand-dark rounded-lg px-3 py-2.5 outline-none focus:border-forest">
                <option value="">Не указан</option>
                {KZ_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <div>
              <span className="block text-xs font-semibold text-muted mb-1.5">Интересы (подставятся в планировщик)</span>
              <div className="flex flex-wrap gap-2">
                {INTERESTS.map((i) => {
                  const on = prefs.interests.includes(i);
                  return (
                    <button key={i} type="button"
                      onClick={() => setPrefs({ ...prefs, interests: on ? prefs.interests.filter((x) => x !== i) : [...prefs.interests, i] })}
                      className={`px-3.5 py-1.5 rounded-full text-sm border ${on ? "bg-forest border-forest text-paper" : "border-sand-dark hover:border-moss"}`}>
                      {INTEREST_LABEL[i]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Статистика */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon="route" label="Поездок" value={String(stats.trips)} />
        <StatCard icon="pin" label="Городов" value={String(stats.cities)} />
        <StatCard icon="wallet" label="Запланировано" value={fmt(stats.planned)} />
        <StatCard icon="leaf" label="Сэкономлено к плану" value={fmt(stats.saved)} accent />
      </section>

      {/* Сохранённые маршруты */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-serif text-2xl font-semibold text-forest">Мои маршруты</h2>
          <Link href="/planner" className="text-sm text-forest font-semibold hover:underline">+ Новый маршрут</Link>
        </div>
        {routeStats.length === 0 ? (
          <Empty text="Сохранённых маршрутов пока нет. Составьте маршрут и нажмите «Сохранить в профиль»." href="/planner" cta="Составить маршрут" />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {routeStats.map(({ route: r, dev }) => {
              const progress = Math.min(100, (dev.actualDone / Math.max(r.plan.input.budget, 1)) * 100);
              const status = !dev.hasFacts ? "Ещё не начата" : dev.status === "over" ? "Выходит за бюджет" : dev.status === "warn" ? "Перерасход, резерв выручает" : dev.status === "under" ? "Тратите меньше плана" : "Идёт по плану";
              const tone = dev.status === "over" ? "text-clay" : "text-forest";
              return (
                <div key={r.id} className="bg-paper border border-sand rounded-2xl p-5 space-y-4">
                  <div className="flex justify-between gap-3">
                    <div>
                      <p className="font-serif text-xl font-semibold">{r.plan.input.city}</p>
                      <p className="text-sm text-muted">
                        {r.plan.input.days} дн. · {r.plan.input.people} чел. · сохранён {new Date(r.savedAt).toLocaleDateString("ru-RU")}
                      </p>
                    </div>
                    <button type="button" onClick={() => deleteRoute(r.id)} className="text-muted hover:text-clay h-fit" aria-label="Удалить маршрут">
                      <Icon name="trash" className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <Mini label="Бюджет" value={fmt(r.plan.input.budget)} />
                    <Mini label="План" value={fmt(r.plan.total)} />
                    <Mini label="Потрачено" value={fmt(dev.actualDone)} />
                  </div>
                  <div>
                    <div className="h-2 bg-sand rounded-full overflow-hidden">
                      <div className={`h-full ${dev.status === "over" ? "bg-clay" : "bg-forest"}`} style={{ width: `${progress}%` }} />
                    </div>
                    <p className={`text-xs mt-1.5 font-semibold ${dev.hasFacts ? tone : "text-muted"}`}>{status}</p>
                  </div>
                  <button type="button" onClick={() => openRoute(r)}
                    className="w-full py-2.5 rounded-xl border border-sand-dark hover:border-forest hover:text-forest text-sm font-semibold flex items-center justify-center gap-2">
                    Открыть маршрут <Icon name="arrow" className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Чек-лист */}
      <section className="bg-paper border border-sand rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-semibold text-forest">Собраться в дорогу</h2>
          <span className="text-sm text-muted">{done} из {checklist.length}</span>
        </div>
        <div className="h-1.5 bg-sand rounded-full overflow-hidden">
          <div className="h-full bg-moss transition-all" style={{ width: `${(done / Math.max(checklist.length, 1)) * 100}%` }} />
        </div>
        <ul className="grid md:grid-cols-2 gap-2">
          {checklist.map((c) => (
            <li key={c.id} className="flex items-center gap-3 bg-cream rounded-lg px-3 py-2.5">
              <button type="button" onClick={() => setChecklist((l) => l.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)))}
                className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${c.done ? "bg-forest border-forest text-paper" : "border-sand-dark bg-paper"}`}
                aria-label={c.done ? "Снять отметку" : "Отметить"}>
                {c.done && <Icon name="check" className="w-3.5 h-3.5" strokeWidth={3} />}
              </button>
              <span className={`flex-1 text-sm ${c.done ? "line-through text-muted" : ""}`}>{c.text}</span>
              {c.id.startsWith("u") && (
                <button type="button" onClick={() => setChecklist((l) => l.filter((x) => x.id !== c.id))} className="text-muted hover:text-clay" aria-label="Удалить пункт">
                  <Icon name="x" className="w-4 h-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <input value={newItem} onChange={(e) => setNewItem(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addItem()}
            placeholder="Добавить свой пункт" maxLength={80}
            className="flex-1 min-w-[200px] bg-cream border border-sand-dark rounded-lg px-3 py-2 text-sm outline-none focus:border-forest" />
          <button type="button" onClick={addItem} className="px-4 py-2 rounded-lg bg-forest text-paper text-sm font-semibold">Добавить</button>
          {done > 0 && (
            <button type="button" onClick={() => setChecklist((l) => l.map((x) => ({ ...x, done: false })))} className="px-4 py-2 rounded-lg border border-sand-dark text-sm">
              Снять все отметки
            </button>
          )}
        </div>
      </section>

      {/* История бронирований */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-serif text-2xl font-semibold text-forest">Сохранённые поездки</h2>
          {bookings.length > 0 && <button type="button" onClick={clearBookings} className="text-sm text-muted hover:text-clay">Очистить</button>}
        </div>
        {bookings.length === 0 ? (
          <Empty text="Здесь появятся поездки, собранные на главной: дорога, жильё и программа." href="/#search" cta="Подобрать билеты и жильё" />
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => {
              const open = expandedId === b.id;
              return (
                <div key={b.id} className="bg-paper border border-sand rounded-2xl overflow-hidden">
                  <button type="button" onClick={() => setExpandedId(open ? null : b.id)} className="w-full p-5 flex items-center justify-between gap-4 text-left">
                    <div>
                      <p className="font-semibold">{b.fromCity} → {b.toCity}</p>
                      <p className="text-sm text-muted">{b.startDate} — {b.endDate} · {b.travellers.adults + b.travellers.children} чел. · {b.aiPlan?.type}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{fmt(b.totalPrice || 0)}</span>
                      <Icon name="chevron" className={`w-5 h-5 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
                    </div>
                  </button>
                  {open && (
                    <div className="px-5 pb-5 grid md:grid-cols-3 gap-3 text-sm">
                      <Detail icon="bed" title="Жильё" lines={[b.hotel.name, b.hotel.address]} sum={b.breakdown?.hotel} />
                      <Detail icon={b.transport.type} title="Дорога" lines={[b.transport.provider, `${b.transport.departureTime} → ${b.transport.arrivalTime}`]} sum={b.breakdown?.transport} />
                      <Detail icon="route" title={`Программа: ${b.aiPlan.type}`} lines={b.aiPlan.activities.slice(0, 3)} sum={b.breakdown?.activities ?? b.aiPlan.activitiesCost} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

function StatCard({ icon, label, value, accent }: { icon: string; label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl p-5 border ${accent ? "bg-sage-light border-sage" : "bg-paper border-sand"}`}>
      <Icon name={icon} className="w-5 h-5 text-moss mb-3" />
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-cream rounded-lg p-2.5">
      <p className="text-xs text-muted">{label}</p>
      <p className="font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function Detail({ icon, title, lines, sum }: { icon: string; title: string; lines: string[]; sum?: number }) {
  return (
    <div className="bg-cream rounded-xl p-4">
      <p className="flex items-center gap-2 font-semibold mb-1"><Icon name={icon} className="w-4 h-4 text-moss" /> {title}</p>
      {lines.map((l, i) => <p key={i} className="text-muted">{l}</p>)}
      {sum !== undefined && <p className="mt-2 font-semibold">{fmt(sum)}</p>}
    </div>
  );
}

function Empty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="bg-paper border border-dashed border-sand-dark rounded-2xl p-8 text-center space-y-3">
      <p className="text-muted">{text}</p>
      <Link href={href} className="inline-flex items-center gap-2 text-forest font-semibold hover:underline">{cta} <Icon name="arrow" className="w-4 h-4" /></Link>
    </div>
  );
}
