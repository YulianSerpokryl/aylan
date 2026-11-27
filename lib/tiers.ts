// lib/tiers.ts — три программы отдыха (Эконом / Стандарт / Премиум) для главной.
// Места берутся ТОЛЬКО из каталога. ИИ может выбрать id и написать описание,
// но стоимость всегда считается здесь по ценам каталога.

import { Place } from "@/data/places";
import { PlanOption } from "@/lib/types";

const TIERS: PlanOption["type"][] = ["Эконом", "Стандарт", "Премиум"];

function describe(places: Place[]) {
  const free = places.filter((p) => p.price === 0).length;
  const avg = places.reduce((s, p) => s + p.rating, 0) / Math.max(places.length, 1);
  return `${places.length} мест, из них бесплатных: ${free}. Средняя оценка по отзывам — ${avg.toFixed(1)}.`;
}

function make(type: PlanOption["type"], places: Place[], people: number, description?: string, tips?: string[]): PlanOption {
  return {
    type,
    description: description || describe(places),
    activities: places.map((p) => p.name),
    placeIds: places.map((p) => p.id),
    savingTips: tips?.length ? tips : defaultTips(type),
    activitiesCost: places.reduce((s, p) => s + p.price, 0) * people,
  };
}

function defaultTips(type: PlanOption["type"]) {
  if (type === "Эконом") return ["Начинайте день с бесплатных мест", "Ездите на автобусе, а не на такси"];
  if (type === "Стандарт") return ["Билеты в музеи покупайте онлайн — без очередей"];
  return ["Места в театре и на канатных дорогах бронируйте заранее"];
}

/** Локальный расчёт трёх программ по каталогу */
export function localTiers(catalog: Place[], people: number, days: number): PlanOption[] {
  const acts = catalog.filter((p) => p.category !== "food" && p.hours < 8);
  const count = Math.min(Math.max(2, days * 2), acts.length);
  const byRating = [...acts].sort((a, b) => b.rating - a.rating);

  const econ = [...acts].sort((a, b) => a.price - b.price || b.rating - a.rating).slice(0, count);
  const std = byRating.filter((p) => p.price <= 6000).slice(0, count);
  const prem = [...catalog.filter((p) => p.category !== "food")]
    .sort((a, b) => b.rating * 10 + Math.min(b.price, 20000) / 2000 - (a.rating * 10 + Math.min(a.price, 20000) / 2000))
    .slice(0, Math.min(count + 1, catalog.length));

  return [make("Эконом", econ, people), make("Стандарт", std, people), make("Премиум", prem, people)];
}

/** Проверка ответа ИИ: только id из каталога, по 2–8 мест, цена растёт от Эконома к Премиуму */
export function tiersFromAi(ai: any, catalog: Place[], people: number): PlanOption[] | null {
  if (!ai || !Array.isArray(ai.plans)) return null;
  const byId = new Map(catalog.filter((p) => p.category !== "food").map((p) => [p.id, p]));
  const result: PlanOption[] = [];
  for (const type of TIERS) {
    const raw = ai.plans.find((p: any) => p?.type === type);
    if (!raw || !Array.isArray(raw.placeIds)) return null;
    const places = [...new Set(raw.placeIds.map(String))].map((id) => byId.get(id as string)).filter(Boolean) as Place[];
    if (places.length < 2 || places.length > 8) return null;
    const tips = Array.isArray(raw.savingTips) ? raw.savingTips.map(String).slice(0, 3) : undefined;
    const desc = typeof raw.description === "string" ? raw.description.slice(0, 300) : undefined;
    result.push(make(type, places, people, desc, tips));
  }
  if (!(result[0].activitiesCost <= result[1].activitiesCost && result[1].activitiesCost <= result[2].activitiesCost)) return null;
  return result;
}
