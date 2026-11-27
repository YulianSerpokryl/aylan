// lib/storage.ts — данные пользователя в браузере (без регистрации)
import type { Plan } from "@/lib/planner";
import type { Place, Interest } from "@/data/places";

export const KEYS = {
  prefs: "aylan_prefs",
  routes: "aylan_routes",
  current: "aylan_plan_v1",
  bookings: "my_bookings",
  checklist: "aylan_checklist",
};

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export interface Prefs {
  name: string;
  homeCity: string;
  interests: Interest[];
}

export const defaultPrefs: Prefs = { name: "", homeCity: "", interests: [] };

export interface SavedRoute {
  id: string;
  savedAt: string;
  plan: Plan;
  catalog: Place[];
  facts: Record<string, number>;
  aiNote?: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export const defaultChecklist: ChecklistItem[] = [
  { id: "doc", text: "Удостоверение личности / паспорт", done: false },
  { id: "tickets", text: "Билеты туда и обратно", done: false },
  { id: "stay", text: "Подтверждение брони жилья", done: false },
  { id: "cash", text: "Немного наличных (рынки, такси)", done: false },
  { id: "power", text: "Зарядка и пауэрбанк", done: false },
  { id: "meds", text: "Аптечка и личные лекарства", done: false },
  { id: "clothes", text: "Одежда по погоде (в горах холоднее)", done: false },
];
