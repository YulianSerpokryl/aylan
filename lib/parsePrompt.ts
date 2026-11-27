// lib/parsePrompt.ts — разбор запроса вида «3 дня в Алматы на 150 тысяч вдвоём, люблю историю»
import type { Interest } from "@/data/places";

const CITY_STEMS: [RegExp, string][] = [
  [/астан|нур-султан|акмол/i, "Астана"],
  [/алмат|алма-ат/i, "Алматы"],
  [/шымкент|чимкент/i, "Шымкент"],
  [/караганд|қарағанд/i, "Караганда"],
  [/актоб|ақтөб/i, "Актобе"],
  [/тараз/i, "Тараз"],
  [/павлодар/i, "Павлодар"],
  [/оскемен|өскемен|усть-?каменог/i, "Усть-Каменогорск (Оскемен)"],
  [/костана|қостана/i, "Костанай"],
  [/кызылорд|қызылорд/i, "Кызылорда"],
];

const INTEREST_STEMS: [RegExp, Interest][] = [
  [/истор|музе|памятн|архитект/i, "history"],
  [/природ|гор[аыу ]|озер|каньон|парк|поход/i, "nature"],
  [/ед[аыу]|кухн|гастро|ресторан|вкусн/i, "food"],
  [/развлеч|аттракц|весел|дет/i, "fun"],
  [/театр|опер|искусств|галер|выставк/i, "art"],
];

export interface ParsedPrompt {
  city?: string;
  days?: number;
  people?: number;
  budget?: number;
  interests: Interest[];
}

export function parsePrompt(text: string): ParsedPrompt {
  const t = text.toLowerCase().replace(/ё/g, "е");
  const res: ParsedPrompt = { interests: [] };

  for (const [re, city] of CITY_STEMS) if (re.test(t)) { res.city = city; break; }

  const d = t.match(/(\d{1,2})\s*(дн|день|дня|сут|ноч)/);
  if (d) res.days = Number(d[1]);
  else if (/недел/.test(t)) res.days = 7;
  else if (/выходн/.test(t)) res.days = 2;

  const p = t.match(/(\d{1,2})\s*(чел|человек|взросл)/);
  if (p) res.people = Number(p[1]);
  else if (/вдво[её]м|с (девушк|парн|друг|подруг|муж|жен)/.test(t)) res.people = 2;
  else if (/втро[её]м/.test(t)) res.people = 3;
  else if (/вчетвер|семь[её]й|с детьми/.test(t)) res.people = 4;
  else if (/один|одна|соло/.test(t)) res.people = 1;

  // Бюджет: «150 000», «150к», «150 тыс», «1,5 млн»
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*(млн|миллион)/);
  // \b не работает с кириллицей, поэтому проверяем «не буква» явно
  const k = t.match(/(\d[\d\s]*)\s*(тыс|тысяч|[кk](?![а-яa-z]))/);
  const plain = t.match(/(\d{1,3}(?:[\s ]\d{3})+|\d{4,})\s*(₸|тг|тенге)?/);
  if (m) res.budget = Math.round(parseFloat(m[1].replace(",", ".")) * 1_000_000);
  else if (k) res.budget = Number(k[1].replace(/\s/g, "")) * 1000;
  else if (plain) res.budget = Number(plain[1].replace(/[\s ]/g, ""));

  for (const [re, i] of INTEREST_STEMS) if (re.test(t) && !res.interests.includes(i)) res.interests.push(i);
  return res;
}

export function promptToPlannerUrl(p: ParsedPrompt) {
  const q = new URLSearchParams();
  if (p.city) q.set("city", p.city);
  q.set("days", String(Math.min(14, Math.max(1, p.days || 3))));
  q.set("people", String(Math.min(10, Math.max(1, p.people || 1))));
  const people = p.people || 1;
  const days = p.days || 3;
  // Если бюджет не назван — берём уровень «стандарт» по рынку: ≈50 000 ₸ на человека в день
  q.set("budget", String(p.budget || people * days * 50000));
  if (p.interests.length) q.set("interests", p.interests.join(","));
  return `/planner?${q.toString()}`;
}
