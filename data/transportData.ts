// data/transportData.ts
// Междугородний транспорт. Раньше цены были одинаковые для любых городов —
// теперь считаются от расстояния между городами (ориентировочные тарифы).

export interface TransportOption {
  id: string;
  type: "plane" | "train" | "car" | "bus";
  provider: string;
  price: number; // ₸ на человека в одну сторону
  currency: string;
  duration: string;
  departureTime: string;
  arrivalTime: string;
  details: string;
  distanceKm: number;
}

const COORDS: Record<string, [number, number]> = {
  "Астана": [51.169, 71.449],
  "Алматы": [43.238, 76.946],
  "Шымкент": [42.341, 69.59],
  "Караганда": [49.806, 73.085],
  "Актобе": [50.283, 57.167],
  "Тараз": [42.9, 71.367],
  "Павлодар": [52.287, 76.967],
  "Усть-Каменогорск (Оскемен)": [49.948, 82.628],
  "Костанай": [53.214, 63.624],
  "Кызылорда": [44.853, 65.509],
};

export function distanceKm(from: string, to: string): number | null {
  const a = COORDS[from];
  const b = COORDS[to];
  if (!a || !b || from === to) return null;
  const R = 6371;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

const round100 = (n: number) => Math.round(n / 100) * 100;

function durationLabel(hours: number) {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}

function arrival(dep: string, hours: number) {
  const [h, m] = dep.split(":").map(Number);
  const total = h * 60 + m + Math.round(hours * 60);
  const days = Math.floor(total / 1440);
  const t = total % 1440;
  const s = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  return days > 0 ? `${s} (+${days})` : s;
}

interface Template {
  id: string;
  provider: string;
  base: number;
  perKm: number;
  speed: number; // км/ч
  extraHours: number; // регистрация, посадка, остановки
  departure: string;
  details: string;
  roadFactor: number; // во сколько раз путь длиннее прямой
}

const TEMPLATES: Record<TransportOption["type"], Template[]> = {
  plane: [
    { id: "p1", provider: "Air Astana", base: 20000, perKm: 28, speed: 750, extraHours: 0.6, departure: "10:00", details: "Багаж включён, гибкий тариф", roadFactor: 1 },
    { id: "p2", provider: "FlyArystan", base: 12000, perKm: 18, speed: 750, extraHours: 0.6, departure: "14:20", details: "Лоукостер, багаж оплачивается отдельно", roadFactor: 1 },
    { id: "p3", provider: "SCAT Airlines", base: 15000, perKm: 22, speed: 720, extraHours: 0.6, departure: "07:45", details: "Регулярный рейс", roadFactor: 1 },
  ],
  train: [
    { id: "t1", provider: "Тальго, купе", base: 2000, perKm: 12, speed: 85, extraHours: 0, departure: "19:00", details: "Скоростной фирменный поезд", roadFactor: 1.3 },
    { id: "t2", provider: "Пассажирский, купе", base: 1500, perKm: 8, speed: 60, extraHours: 0, departure: "12:00", details: "Классический состав", roadFactor: 1.3 },
    { id: "t3", provider: "Пассажирский, плацкарт", base: 1000, perKm: 5, speed: 60, extraHours: 0, departure: "16:30", details: "Самый бюджетный поезд", roadFactor: 1.3 },
  ],
  car: [
    { id: "c1", provider: "Попутка (InDrive, место)", base: 1000, perKm: 22, speed: 85, extraHours: 0.5, departure: "08:00", details: "Цена за место, время — по договорённости", roadFactor: 1.25 },
    { id: "c2", provider: "Межгородское такси (место)", base: 1500, perKm: 30, speed: 90, extraHours: 0.3, departure: "09:00", details: "Отправление по заполнению машины", roadFactor: 1.25 },
  ],
  bus: [
    { id: "b1", provider: "Междугородний автобус", base: 1000, perKm: 12, speed: 65, extraHours: 0.5, departure: "21:00", details: "Ночной рейс, спальные места", roadFactor: 1.25 },
    { id: "b2", provider: "Дневной автобус", base: 800, perKm: 10, speed: 65, extraHours: 0.5, departure: "08:30", details: "Сидячие места, остановки в пути", roadFactor: 1.25 },
  ],
};

/** Варианты проезда между городами. Пусто — если маршрут невозможен (например, самолёт на короткое расстояние). */
export function getTransportOptions(from: string, to: string, type: TransportOption["type"]): TransportOption[] {
  const straight = distanceKm(from, to);
  if (!straight) return [];
  if (type === "plane" && straight < 300) return [];
  // На дальние расстояния машиной/автобусом не ездят больше ~1500 км
  if ((type === "car" || type === "bus") && straight * 1.25 > 1500) return [];

  return TEMPLATES[type].map((t) => {
    const km = Math.round(straight * t.roadFactor);
    const hours = km / t.speed + t.extraHours;
    return {
      id: `${t.id}-${from}-${to}`,
      type,
      provider: t.provider,
      price: round100(t.base + t.perKm * km),
      currency: "KZT",
      duration: durationLabel(hours),
      departureTime: t.departure,
      arrivalTime: arrival(t.departure, hours),
      details: t.details,
      distanceKm: km,
    };
  });
}
