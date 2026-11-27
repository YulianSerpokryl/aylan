// lib/weekend.ts — «Сколько стоят выходные»: рыночная корзина на 2 дня / 1 ночь для одного человека.
// Не зависит от выбранного бюджета: считается по средним ценам города (data/cityCosts.ts) и каталогу мест.
import { costsFor } from "@/data/cityCosts";
import { placesByCity } from "@/data/places";

export interface WeekendEstimate {
  econ: number; // хостел, столовые, бесплатные и недорогие места, автобус
  std: number;  // гостиница по средней цене города, кафе, главные платные места, такси
  parts: { label: string; econ: number; std: number }[];
}

const round1000 = (n: number) => Math.round(n / 1000) * 1000;

export function weekendEstimate(city: string): WeekendEstimate {
  const c = costsFor(city);
  const acts = (placesByCity[city] || []).filter((p) => p.category !== "food" && p.hours < 8);
  // Эконом: 3 лучших по отзывам среди бесплатных и недорогих (до 3 000 ₸)
  const econActs = acts.filter((p) => p.price <= 3000).sort((a, b) => b.rating - a.rating).slice(0, 3);
  // Стандарт: 3 лучших по отзывам платных места
  const stdActs = acts.filter((p) => p.price > 0).sort((a, b) => b.rating - a.rating).slice(0, 3);
  const sum = (l: typeof acts) => l.reduce((s, p) => s + p.price, 0);

  const parts = [
    { label: "Ночь", econ: c.hostel, std: c.hotelAvg },
    { label: "Еда, 2 дня", econ: c.foodEcon * 2, std: c.foodStd * 2 },
    { label: "Места", econ: sum(econActs), std: sum(stdActs) },
    { label: "Транспорт по городу", econ: c.bus * 8, std: c.taxi * 6 },
  ];
  return {
    econ: round1000(parts.reduce((s, p) => s + p.econ, 0)),
    std: round1000(parts.reduce((s, p) => s + p.std, 0)),
    parts,
  };
}
