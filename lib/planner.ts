// lib/planner.ts
// Логика AYLAN: делит бюджет по статьям, подбирает места по рейтингу, цене
// и интересам, собирает дорожную карту по дням и сравнивает план с фактом.
// ИИ (см. app/api/planner) может заменить выбор мест, но все цены всегда
// пересчитываются здесь по каталогу — ИИ не может «придумать» стоимость.

import { travelData } from "@/data/hostels";
import { Place, Interest, INTEREST_LABEL, CATEGORY_LABEL } from "@/data/places";
import { costsFor } from "@/data/cityCosts";

export type SplitKey = "stay" | "food" | "activities" | "transport" | "reserve";
export type BudgetSplit = Record<SplitKey, number>; // проценты, сумма = 100

export const SPLIT_LABEL: Record<SplitKey, string> = {
  stay: "Жильё",
  food: "Еда",
  activities: "Развлечения и музеи",
  transport: "Транспорт по городу",
  reserve: "Резерв",
};

export const SPLIT_KEYS: SplitKey[] = ["stay", "food", "activities", "transport", "reserve"];

export interface PlannerInput {
  city: string;
  days: number;
  people: number;
  budget: number;
  interests: Interest[];
  split: BudgetSplit;
}

export type ItemKind = "stay" | "meal" | "activity" | "transport";

export interface PlanItem {
  id: string;
  day: number;
  time: string;
  kind: ItemKind;
  category: SplitKey;
  title: string;
  subtitle: string;
  placeId?: string;
  cost: number; // на всю группу, ₸
  rating?: number;
  reasons: string[];
  history?: string;
  aiReason?: string;
  aiGenerated?: boolean;
}

export interface DayPlan {
  day: number;
  items: PlanItem[];
  total: number;
}

export interface Plan {
  input: PlannerInput;
  createdAt: string;
  source: "ai" | "local";
  catalogSource: "verified" | "ai" | "generic";
  hotel: { name: string; address: string; rating: number; perNight: number; nights: number; total: number; type: string } | null;
  days: DayPlan[];
  limits: Record<SplitKey, number>;
  planned: Record<SplitKey, number>;
  total: number;
  warnings: string[];
  advice: string[];
}

export const fmt = (n: number) => `${Math.round(n).toLocaleString("ru-RU")} ₸`;
/** Название в кавычках «...», без двойных кавычек */
export const q = (name: string) => (name.includes("«") ? name : `«${name}»`);

/** Стартовое распределение бюджета: зависит от длительности и бюджета на человека в день. */
export function suggestSplit(days: number, people: number, budget: number): BudgetSplit {
  if (days <= 1) return { stay: 0, food: 35, activities: 45, transport: 10, reserve: 10 };
  // Пороги по рыночным ценам 2026: эконом-день (хостел + столовые) в столицах ≈20–25 тыс. ₸,
  // день в гостинице и кафе — от ≈40–60 тыс. ₸ на человека
  const perPersonDay = budget / Math.max(people, 1) / days;
  if (perPersonDay < 25000) return { stay: 40, food: 40, activities: 10, transport: 5, reserve: 5 };
  if (perPersonDay > 60000) return { stay: 45, food: 25, activities: 20, transport: 5, reserve: 5 };
  return { stay: 42, food: 33, activities: 15, transport: 5, reserve: 5 };
}

export function explainSplit(days: number, people: number, budget: number): string {
  if (days <= 1) return "Поездка на один день: ночёвка не нужна, поэтому больше денег уходит на развлечения.";
  const perPersonDay = budget / Math.max(people, 1) / days;
  if (perPersonDay < 25000)
    return `На человека в день выходит ${fmt(perPersonDay)}. Это эконом-бюджет (хостел и столовые), поэтому основная часть уходит на жильё и еду, а из развлечений выбираются в основном бесплатные.`;
  if (perPersonDay > 60000)
    return `На человека в день выходит ${fmt(perPersonDay)}. Бюджет комфортный, поэтому на впечатления можно отдать до четверти суммы.`;
  return `На человека в день выходит ${fmt(perPersonDay)}. Это средний бюджет, поэтому он распределён по стандартной схеме.`;
}

const pad = (n: number) => String(n).padStart(2, "0");
const toTime = (h: number) => `${pad(Math.floor(h))}:${pad(Math.round((h % 1) * 60))}`;

function interestMatches(p: Place, interests: Interest[]) {
  return p.interests.filter((i) => interests.includes(i));
}

function pickHotel(city: string, limit: number, nights: number, people: number) {
  const options = travelData[city] || [];
  if (nights === 0 || options.length === 0) return null;
  const withCost = options.map((h) => {
    const units = h.type === "hostel" ? people : Math.ceil(people / 4);
    const perNight = h.price * units;
    return { h, perNight, total: perNight * nights };
  });
  // Логика «цена/качество»: берём самый дешёвый вариант с хорошими отзывами (★4.5+).
  // Апартаменты — только если они заметно ниже лимита (≤70%) и вас двое и больше:
  // одному человеку квартира почти всегда дороже места в хостеле.
  // (Раньше апартаменты получали бонус «за комфорт» — из-за этого Караганда выходила дороже Алматы.)
  const fitting = withCost.filter((o) => o.total <= limit);
  const good = fitting.filter((o) => o.h.rating >= 4.5);
  const pool = good.length ? good : fitting;
  let chosen = [...pool].sort((a, b) => a.total - b.total || b.h.rating - a.h.rating)[0];
  const upgrade = pool
    .filter((o) => o.h.type === "apartment" && people >= 2 && o.total <= limit * 0.7)
    .sort((a, b) => b.h.rating - a.h.rating || a.total - b.total)[0];
  if (upgrade) chosen = upgrade;
  if (!chosen) chosen = [...withCost].sort((a, b) => a.total - b.total)[0];
  const fittingAny = fitting;
  return {
    name: chosen.h.name,
    address: chosen.h.address,
    rating: chosen.h.rating,
    perNight: chosen.perNight,
    nights,
    total: chosen.total,
    type: chosen.h.type === "hostel" ? "Хостел" : "Апартаменты",
    fits: fittingAny.length > 0,
    upgraded: !!upgrade,
  };
}

/** Выбор развлечений по дням (локальный алгоритм). */
function pickActivities(catalog: Place[], input: PlannerInput, limit: number): Place[][] {
  const acts = catalog.filter((p) => p.category !== "food");
  const used = new Set<string>();
  let remaining = limit;
  const result: Place[][] = [];

  for (let day = 1; day <= input.days; day++) {
    const dayLimit = remaining / (input.days - day + 1);
    let hoursLeft = day === 1 && input.days > 1 ? 6.5 : 8;
    const picked: Place[] = [];

    const scored = acts
      .filter((p) => !used.has(p.id))
      .map((p) => {
        const cost = p.price * input.people;
        const matches = interestMatches(p, input.interests).length;
        let score = p.rating * 10 + matches * 15 + (p.price === 0 ? 4 : 0);
        if (cost > dayLimit) score -= 25;
        return { p, cost, score };
      })
      .sort((a, b) => b.score - a.score);

    for (const { p, cost } of scored) {
      if (picked.length >= 3) break;
      if (p.hours >= 8 && (picked.length > 0 || hoursLeft < 8)) continue; // дальняя поездка — только целый день
      if (p.hours > hoursLeft) continue;
      if (cost > remaining) continue;
      if (cost > dayLimit * 1.6 && p.price > 0) continue;
      if (picked.some((x) => x.category === "culture") && p.category === "culture") continue;
      picked.push(p);
      used.add(p.id);
      remaining -= cost;
      hoursLeft -= p.hours + 0.5;
      if (p.hours >= 8) break;
    }
    result.push(picked);
  }
  return result;
}

function pickMeal(
  foods: Place[],
  meal: "breakfast" | "lunch" | "dinner",
  targetPerPerson: number,
  usage: Map<string, number>,
) {
  const options = foods.filter((f) => !f.meals || f.meals.includes(meal));
  if (options.length === 0) return null;
  const scored = options
    .map((f) => {
      let score = f.rating * 10 - (Math.abs(f.price - targetPerPerson) / Math.max(targetPerPerson, 1)) * 20;
      if (f.price > targetPerPerson * 1.15) score -= 30;
      score -= (usage.get(f.id) || 0) * 8;
      return { f, score };
    })
    .sort((a, b) => b.score - a.score);
  const f = scored[0].f;
  usage.set(f.id, (usage.get(f.id) || 0) + 1);
  return f;
}

export interface BuildOptions {
  catalogSource: Plan["catalogSource"];
  /** Выбор ИИ: id мест на каждый день */
  aiPicks?: string[][];
  aiReasons?: Record<string, string>;
  advice?: string[];
}

/** Проверяет выбор ИИ: места из каталога, без повторов, укладываются в лимит. */
export function validateAiPicks(picks: unknown, catalog: Place[], input: PlannerInput): Place[][] | null {
  if (!Array.isArray(picks) || picks.length !== input.days) return null;
  const byId = new Map(catalog.filter((p) => p.category !== "food").map((p) => [p.id, p]));
  const seen = new Set<string>();
  const out: Place[][] = [];
  let total = 0;
  for (const day of picks) {
    if (!Array.isArray(day)) return null;
    const list: Place[] = [];
    let hours = 0;
    for (const id of day) {
      const p = byId.get(String(id));
      if (!p || seen.has(p.id)) continue;
      seen.add(p.id);
      hours += p.hours;
      if (hours > 11) break;
      total += p.price * input.people;
      list.push(p);
    }
    out.push(list);
  }
  const limit = (input.budget * input.split.activities) / 100;
  if (total > limit * 1.1) return null;
  return out;
}

export function buildPlan(input: PlannerInput, catalog: Place[], opts: BuildOptions): Plan {
  const limits = Object.fromEntries(
    SPLIT_KEYS.map((k) => [k, Math.round((input.budget * input.split[k]) / 100)]),
  ) as Record<SplitKey, number>;
  const nights = Math.max(input.days - 1, 0);
  const warnings: string[] = [];

  // 1. Жильё
  const hotelPick = pickHotel(input.city, limits.stay, nights, input.people);
  if (hotelPick && !hotelPick.fits) {
    warnings.push(
      `На жильё выделено ${fmt(limits.stay)}, а самый дешёвый вариант стоит ${fmt(hotelPick.total)}. Увеличьте долю «Жильё» или сократите поездку.`,
    );
  }
  if (nights > 0 && !hotelPick) warnings.push("Для этого города нет каталога жилья — заложите расходы на ночлег вручную.");

  // 2. Развлечения
  let activityDays: Place[][];
  let source: Plan["source"] = "local";
  const validated = opts.aiPicks ? validateAiPicks(opts.aiPicks, catalog, input) : null;
  if (validated) {
    activityDays = validated;
    source = "ai";
  } else {
    activityDays = pickActivities(catalog, input, limits.activities);
  }

  // 3. Еда и транспорт — по дням
  const foods = catalog.filter((p) => p.category === "food");
  const foodPerPersonDay = limits.food / input.days / input.people;
  const usage = new Map<string, number>();
  const transportPerDay = limits.transport / input.days;
  // Транспорт по ценам конкретного города (автобус по карте, средняя поездка на такси)
  const cc = costsFor(input.city);
  const taxiCost = Math.ceil(input.people / 4) * 4 * cc.taxi;
  const busCost = input.people * 4 * cc.bus;

  const days: DayPlan[] = [];
  for (let d = 1; d <= input.days; d++) {
    const items: PlanItem[] = [];
    const acts = activityDays[d - 1] || [];
    const isFullDayTrip = acts.some((a) => a.hours >= 8);
    const dayActivityLimit = limits.activities / input.days;

    const mealItem = (meal: "breakfast" | "lunch" | "dinner", share: number, time: number): PlanItem | null => {
      const target = foodPerPersonDay * share;
      const f = pickMeal(foods, meal, target, usage);
      if (!f) return null;
      const label = meal === "breakfast" ? "Завтрак" : meal === "lunch" ? "Обед" : "Ужин";
      const cost = f.price * input.people;
      return {
        id: `d${d}-${meal}`,
        day: d,
        time: toTime(time),
        kind: "meal",
        category: "food",
        title: `${label}: ${f.name}`,
        subtitle: `средний чек ${fmt(f.price)} × ${input.people} чел.`,
        placeId: f.id,
        cost,
        rating: f.rating,
        reasons: [
          `★ ${f.rating} — ${f.reviews}`,
          f.price <= target
            ? `Укладывается в лимит на ${label.toLowerCase()} (${fmt(target)} на человека)`
            : `Немного дороже лимита на ${label.toLowerCase()} (${fmt(target)} на человека), но это ближайший подходящий вариант`,
        ],
        history: f.history,
        aiGenerated: f.aiGenerated,
      };
    };

    const actItem = (p: Place, time: number): PlanItem => {
      const cost = p.price * input.people;
      const matches = interestMatches(p, input.interests);
      const reasons = [`★ ${p.rating} по отзывам — ${p.reviews}`];
      if (matches.length) reasons.push(`Совпадает с вашими интересами: ${matches.map((m) => INTEREST_LABEL[m]).join(", ")}`);
      reasons.push(
        p.price === 0
          ? "Бесплатно — экономит бюджет на развлечения"
          : `${fmt(cost)} — это ${Math.round((cost / Math.max(dayActivityLimit, 1)) * 100)}% дневного лимита на развлечения (${fmt(dayActivityLimit)})`,
      );
      return {
        id: `d${d}-${p.id}`,
        day: d,
        time: toTime(time),
        kind: "activity",
        category: "activities",
        title: p.name,
        subtitle: `${CATEGORY_LABEL[p.category]} · ~${p.hours} ч · ${p.price ? `${fmt(p.price)}/чел.` : "бесплатно"}`,
        placeId: p.id,
        cost,
        rating: p.rating,
        reasons,
        history: p.history,
        aiReason: opts.aiReasons?.[p.id],
        aiGenerated: p.aiGenerated,
      };
    };

    // Расписание дня
    const b = mealItem("breakfast", 0.2, 9);
    if (b) items.push(b);

    const dayActs = acts.filter((a) => a.category !== "culture");
    const evening = acts.filter((a) => a.category === "culture");
    let cursor = d === 1 && input.days > 1 ? 11.5 : 10;
    let lunchDone = false;
    for (const a of dayActs) {
      if (!lunchDone && cursor >= 13 && !isFullDayTrip) {
        const l = mealItem("lunch", 0.35, cursor);
        if (l) items.push(l);
        cursor += 1;
        lunchDone = true;
      }
      items.push(actItem(a, cursor));
      cursor += a.hours + 0.5;
    }
    if (!lunchDone) {
      const l = mealItem("lunch", 0.35, isFullDayTrip ? 13.5 : Math.max(cursor, 13));
      if (l) {
        if (isFullDayTrip) l.subtitle += " · перекус в дороге";
        items.push(l);
      }
      if (!isFullDayTrip) cursor = Math.max(cursor, 13) + 1;
    }
    if (dayActs.length === 0 && evening.length === 0) {
      items.push({
        id: `d${d}-free`, day: d, time: toTime(Math.max(cursor, 14)), kind: "activity", category: "activities",
        title: "Свободное время: прогулка по центру", subtitle: "бесплатно", cost: 0,
        reasons: ["Бюджет на развлечения на этот день исчерпан — запланирована бесплатная прогулка"],
      });
    }
    const dinnerTime = evening.length ? Math.max(cursor, 17.5) : Math.max(cursor, 19);
    const dn = mealItem("dinner", 0.45, dinnerTime);
    if (dn) items.push(dn);
    evening.forEach((a) => items.push(actItem(a, dinnerTime + 1.5)));

    // Транспорт (в день дальней поездки трансфер входит в тур — нужны только 2 поездки до точки сбора и обратно)
    const rides = isFullDayTrip ? 2 : 4;
    const dayTaxi = (taxiCost / 4) * rides;
    const dayBus = (busCost / 4) * rides;
    const useTaxi = dayTaxi <= transportPerDay;
    items.push({
      id: `d${d}-transport`, day: d, time: "весь день", kind: "transport", category: "transport",
      title: useTaxi ? `Такси между точками (~${rides} поездки)` : `Автобус между точками (~${rides} поездки)`,
      subtitle: useTaxi ? `~${fmt(cc.taxi)} за поездку на машину` : `${fmt(cc.bus)} за поездку на человека (по карте / QR)`,
      cost: useTaxi ? dayTaxi : dayBus,
      reasons: [
        useTaxi
          ? `Лимит на транспорт в день — ${fmt(transportPerDay)}, такси в него помещается`
          : `Лимит на транспорт в день — ${fmt(transportPerDay)}, поэтому выбран автобус (такси стоило бы ${fmt(dayTaxi)})`,
        ...(isFullDayTrip ? ["Трансфер на дальнюю поездку уже входит в стоимость тура"] : []),
      ],
    });

    // Ночёвка
    if (hotelPick && d <= nights) {
      items.push({
        id: `d${d}-stay`, day: d, time: "ночь", kind: "stay", category: "stay",
        title: `Ночь: ${hotelPick.name}`, subtitle: `${hotelPick.type} · ${hotelPick.address}`,
        cost: hotelPick.perNight, rating: hotelPick.rating,
        reasons: [
          hotelPick.upgraded
            ? `★ ${hotelPick.rating} — квартира на ${input.people} чел. занимает меньше 70% бюджета на жильё (${fmt(limits.stay)}), поэтому можно взять её вместо хостела`
            : `★ ${hotelPick.rating} — самый дешёвый вариант с хорошими отзывами (★4.5+) в пределах бюджета на жильё (${fmt(limits.stay)})`,
        ],
      });
    }

    days.push({ day: d, items, total: items.reduce((s, i) => s + i.cost, 0) });
  }

  const planned = Object.fromEntries(SPLIT_KEYS.map((k) => [k, 0])) as Record<SplitKey, number>;
  days.forEach((d) => d.items.forEach((i) => (planned[i.category] += i.cost)));
  const total = SPLIT_KEYS.reduce((s, k) => s + planned[k], 0);
  planned.reserve = Math.max(input.budget - total, 0);

  if (total > input.budget) warnings.push(`План превышает бюджет на ${fmt(total - input.budget)}.`);
  // Сверка с рынком: минимальный эконом-день в этом городе (хостел + столовые + автобус)
  {
    const c = costsFor(input.city);
    const minDay = c.hostel + c.foodEcon + c.bus * 4;
    const perPersonDay = input.budget / input.people / input.days;
    if (perPersonDay < minDay * 0.9)
      warnings.push(
        `По рыночным ценам эконом-день в городе ${input.city} стоит около ${fmt(minDay)} на человека (хостел, столовые, автобус), а у вас ${fmt(perPersonDay)}. Поэтому план получится урезанным.`,
      );
  }
  SPLIT_KEYS.filter((k) => k !== "reserve").forEach((k) => {
    if (planned[k] > limits[k] * 1.1)
      warnings.push(`«${SPLIT_LABEL[k]}»: по плану ${fmt(planned[k])} при лимите ${fmt(limits[k])}.`);
  });
  if (opts.catalogSource === "generic")
    warnings.push("Для этого города нет проверенного каталога, поэтому показаны типовые места и средние цены.");
  if (opts.catalogSource === "ai")
    warnings.push("Каталог мест для этого города составил ИИ: названия и цены нужно проверить.");

  return {
    input,
    createdAt: new Date().toISOString(),
    source,
    catalogSource: opts.catalogSource,
    hotel: hotelPick
      ? { name: hotelPick.name, address: hotelPick.address, rating: hotelPick.rating, perNight: hotelPick.perNight, nights, total: hotelPick.total, type: hotelPick.type }
      : null,
    days,
    limits,
    planned,
    total,
    warnings,
    advice: opts.advice || [],
  };
}

// ───────────── План vs факт ─────────────

export interface Deviation {
  hasFacts: boolean;
  plannedDone: number;
  actualDone: number;
  diff: number;
  diffPct: number;
  status: "ok" | "warn" | "over" | "under";
  projected: number;
  budget: number;
  remainingDays: number;
  remainingMoney: number;
  newDailyLimit: number;
  byCategory: { key: SplitKey; planned: number; actual: number; diff: number }[];
  tips: string[];
}

export function analyzeDeviation(plan: Plan, facts: Record<string, number>, catalog: Place[]): Deviation {
  const all = plan.days.flatMap((d) => d.items);
  const done = all.filter((i) => facts[i.id] !== undefined);
  const future = all.filter((i) => facts[i.id] === undefined);
  const plannedDone = done.reduce((s, i) => s + i.cost, 0);
  const actualDone = done.reduce((s, i) => s + facts[i.id], 0);
  const diff = actualDone - plannedDone;
  const diffPct = plannedDone ? (diff / plannedDone) * 100 : 0;
  const futureCost = future.reduce((s, i) => s + i.cost, 0);
  const projected = actualDone + futureCost;
  const budget = plan.input.budget;

  const lastDoneDay = done.reduce((m, i) => Math.max(m, i.day), 0);
  const remainingDays = Math.max(plan.input.days - lastDoneDay, 0);
  const remainingMoney = budget - actualDone;
  const newDailyLimit = remainingDays ? remainingMoney / remainingDays : 0;

  let status: Deviation["status"] = "ok";
  if (projected > budget) status = "over";
  else if (diffPct > 10) status = "warn";
  else if (diffPct < -10) status = "under";

  const byCategory = SPLIT_KEYS.filter((k) => k !== "reserve").map((key) => {
    const its = done.filter((i) => i.category === key);
    const planned = its.reduce((s, i) => s + i.cost, 0);
    const actual = its.reduce((s, i) => s + facts[i.id], 0);
    return { key, planned, actual, diff: actual - planned };
  });

  const tips: string[] = [];
  if (done.length) {
    const worst = [...byCategory].sort((a, b) => b.diff - a.diff)[0];
    if (worst && worst.diff > 0)
      tips.push(`Больше всего перерасход в статье «${SPLIT_LABEL[worst.key]}»: +${fmt(worst.diff)} к плану.`);
    if (projected > budget || diffPct > 25) {
      const over = projected - budget;
      tips.push(
        over > 0
          ? `Если тратить дальше по плану, итог составит ${fmt(projected)}, то есть на ${fmt(over)} больше бюджета.`
          : `Вы потратили на ${fmt(diff)} больше плана (+${Math.round(diffPct)}%). Пока это покрывает резерв: прогноз итога ${fmt(projected)}, запас ${fmt(-over)}. Но если отклоняться так же дальше, бюджета не хватит.`,
      );
      // Подсказать замену самой дорогой будущей активности
      const usedIds = new Set(all.map((i) => i.placeId).filter(Boolean));
      const expensive = future.filter((i) => i.kind === "activity" && i.cost > 0).sort((a, b) => b.cost - a.cost)[0];
      if (expensive) {
        const alt = catalog
          .filter((p) => p.category !== "food" && !usedIds.has(p.id) && p.price * plan.input.people < expensive.cost)
          .sort((a, b) => b.rating - a.rating)[0];
        tips.push(
          alt
            ? `Можно заменить ${q(expensive.title)} (${fmt(expensive.cost)}) на ${q(alt.name)} (${alt.price ? fmt(alt.price * plan.input.people) : "бесплатно"}, ★ ${alt.rating}) — это сэкономит ${fmt(expensive.cost - alt.price * plan.input.people)}.`
            : `Можно отказаться от ${q(expensive.title)} — это сэкономит ${fmt(expensive.cost)}.`,
        );
      }
      const pricyMeals = future.filter((i) => i.kind === "meal").sort((a, b) => b.cost - a.cost).slice(0, 2);
      if (pricyMeals.length) tips.push(`Если заменить ${pricyMeals.length} самых дорогих приёма пищи на столовую, получится сэкономить ещё.`);
    } else if (status === "under") {
      tips.push(`Вы тратите меньше плана на ${fmt(-diff)}. Сэкономленное можно перенести в резерв или потратить на впечатление, которое не влезло в план.`);
    } else {
      tips.push("Траты идут по плану — продолжайте в том же темпе.");
    }
    if (remainingDays > 0) tips.push(`На оставшиеся ${remainingDays} дн. у вас ${fmt(remainingMoney)}, то есть примерно ${fmt(newDailyLimit)} в день.`);
  }

  return {
    hasFacts: done.length > 0, plannedDone, actualDone, diff, diffPct, status, projected, budget,
    remainingDays, remainingMoney, newDailyLimit, byCategory, tips,
  };
}
