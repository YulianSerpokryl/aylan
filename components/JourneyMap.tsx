"use client";

// Скролл-путешествие: путник идёт по карте Казахстана от Астаны к Алматы.
// Каждый скролл — шаг. Камера следует за путником, на остановках раскрываются этапы работы AYLAN.
// Анимация на requestAnimationFrame: позиции обновляются напрямую в SVG, без перерисовки React.

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";

const W = 1126;
const H = 640;
const P = (lon: number, lat: number): [number, number] => [(lon - 46) * 26.8, (56 - lat) * 40];

// Упрощённая граница Казахстана (lon, lat)
const BORDER: [number, number][] = [
  [46.6, 48.5], [47.5, 50.4], [48.7, 50.6], [50.0, 51.6], [52.5, 51.5], [55.0, 50.9], [57.0, 51.0], [58.5, 51.0],
  [60.0, 51.9], [61.5, 52.0], [60.8, 53.0], [61.5, 54.0], [63.0, 54.4], [65.5, 54.6], [68.5, 55.4], [70.5, 55.2],
  [73.5, 54.0], [74.5, 53.5], [76.5, 54.2], [78.0, 53.3], [80.0, 51.2], [81.5, 50.8], [83.0, 51.0], [85.0, 49.6],
  [87.3, 49.1], [85.5, 47.0], [83.0, 47.2], [82.3, 45.5], [80.5, 45.1], [79.8, 44.4], [80.4, 42.9], [79.2, 42.8],
  [77.0, 42.9], [75.5, 42.8], [74.0, 43.2], [71.0, 42.5], [70.5, 41.5], [68.5, 40.6], [68.0, 41.2], [66.5, 41.2],
  [66.0, 42.9], [64.0, 43.6], [62.0, 43.5], [60.0, 44.5], [58.5, 45.5], [56.0, 45.0], [55.9, 41.3], [55.0, 41.3],
  [52.5, 41.8], [53.0, 42.6], [51.3, 43.2], [51.0, 44.5], [50.3, 44.6], [51.3, 45.3], [53.0, 45.3], [53.2, 46.6],
  [51.2, 47.1], [49.2, 46.4], [48.6, 47.4], [47.2, 47.8],
];
const BALKHASH: [number, number][] = [
  [73.6, 46.6], [74.5, 46.9], [76.0, 46.5], [77.5, 46.1], [79.0, 46.4], [79.2, 46.1], [77.8, 45.7], [76.2, 46.0], [74.8, 46.2], [73.8, 46.1],
];
const ILI: [number, number][] = [[80.3, 43.9], [78.6, 43.85], [77.1, 43.9], [76.0, 44.6], [75.0, 45.5]];
const OTHER_CITIES: { name: string; lon: number; lat: number }[] = [
  { name: "Шымкент", lon: 69.59, lat: 42.34 }, { name: "Тараз", lon: 71.37, lat: 42.9 }, { name: "Кызылорда", lon: 65.51, lat: 44.85 },
  { name: "Актобе", lon: 57.17, lat: 50.28 }, { name: "Костанай", lon: 63.62, lat: 53.21 }, { name: "Павлодар", lon: 76.97, lat: 52.29 },
  { name: "Оскемен", lon: 82.63, lat: 49.95 },
];

interface Stop { name: string; lon: number; lat: number }
const STOPS: Stop[] = [
  { name: "Астана", lon: 71.449, lat: 51.169 },
  { name: "Караганда", lon: 73.085, lat: 49.806 },
  { name: "Балхаш", lon: 74.98, lat: 46.85 },
  { name: "Қонаев", lon: 77.07, lat: 43.87 },
  { name: "Алматы", lon: 76.946, lat: 43.238 },
];
// Маршрут по трассе: от Балхаша вдоль северного берега на запад, огибаем западную оконечность
// озера у Сарышагана и уходим на юго-восток к Қонаеву (озеро не пересекаем)
const WAYPOINTS: [number, number][] = [
  [71.449, 51.169], [72.1, 50.6], [73.085, 49.806], [73.5, 48.7], [74.4, 47.6], [74.98, 46.85],
  [74.2, 47.0], [73.45, 46.85], [73.05, 46.4], [73.15, 45.75], [73.9, 45.2], [75.2, 44.55], [76.3, 44.15],
  [77.07, 43.87], [76.946, 43.238],
];

function haversine(a: [number, number], b: [number, number]) {
  const R = 6371, r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b[1] - a[1]) / 2) ** 2 + Math.cos(r(a[1])) * Math.cos(r(b[1])) * Math.sin(r(b[0] - a[0]) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// Длина по трассе Астана — Алматы ≈ 1 215 км (по прямой меньше — дорога огибает Балхаш)
const TOTAL_KM = 1215;
export const STRAIGHT_KM = Math.round(haversine(WAYPOINTS[0], WAYPOINTS[WAYPOINTS.length - 1]));

function smoothPath(points: [number, number][]) {
  const pts = points.map(([lon, lat]) => P(lon, lat));
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}
const poly = (pts: [number, number][]) => pts.map(([lon, lat]) => P(lon, lat).map((v) => v.toFixed(1)).join(",")).join(" ");

const BUDGET = 250000;
const SPENT_TOTAL = 226900;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const fmt = (n: number) => `${Math.round(n).toLocaleString("ru-RU")} ₸`;

// ───────── Этапы на остановках ─────────
const STEPS = [
  {
    kicker: "Старт · Астана",
    title: "Вы задаёте бюджет — и всё",
    text: "Сумма, сколько дней и сколько вас. Регистрация не нужна.",
    visual: (
      <div className="flex flex-wrap gap-2">
        {["250 000 ₸", "5 дней", "2 человека", "История · Еда"].map((t) => (
          <span key={t} className="px-3 py-1.5 rounded-full bg-cream border border-sand text-sm font-semibold">{t}</span>
        ))}
      </div>
    ),
  },
  {
    kicker: "Караганда · 215 км",
    title: "Бюджет раскладывается по статьям",
    text: "AYLAN сначала решает, сколько можно тратить на сон, еду и впечатления, и только потом ищет места.",
    visual: (
      <div className="space-y-2">
        <div className="flex h-3 rounded-full overflow-hidden">
          <span className="bg-forest" style={{ width: "40%" }} /><span className="bg-ochre" style={{ width: "28%" }} />
          <span className="bg-moss" style={{ width: "20%" }} /><span className="bg-clay" style={{ width: "7%" }} /><span className="bg-sand-dark" style={{ width: "5%" }} />
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted">
          <span>● Жильё 100 000 ₸</span><span>● Еда 70 000 ₸</span><span>● Впечатления 50 000 ₸</span><span>● Транспорт и резерв 30 000 ₸</span>
        </div>
      </div>
    ),
  },
  {
    kicker: "Балхаш · 590 км",
    title: "ИИ выбирает места, но только из каталога",
    text: "Оценки по отзывам, цена и история места. Цены считает сам сервис, поэтому ИИ не может их придумать.",
    visual: (
      <div className="space-y-2 text-sm">
        {[["Национальный музей", "★ 4.8", "2 000 ₸", "открыт в 2014"], ["Мечеть «Хазрет Султан»", "★ 4.9", "бесплатно", "2012 г."]].map(([n, r, p, h]) => (
          <div key={n} className="flex items-center justify-between bg-cream border border-sand rounded-lg px-3 py-2">
            <span><b>{n}</b> <span className="text-muted">· {h}</span></span>
            <span className="text-right whitespace-nowrap"><span className="text-ochre">{r}</span> · {p}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    kicker: "Қонаев · 1 145 км",
    title: "Готовый план по дням",
    text: "Время, место, стоимость и объяснение, почему выбрано именно это. Можно распечатать.",
    visual: (
      <div className="text-sm divide-y divide-sand border border-sand rounded-lg bg-cream">
        {[["09:00", "Завтрак, Coffee Boom", "6 000 ₸"], ["10:00", "Байтерек", "5 000 ₸"], ["13:30", "Обед, столовая", "5 000 ₸"], ["19:30", "«Астана Опера»", "12 000 ₸"]].map(([t, n, c]) => (
          <div key={t} className="flex gap-3 px-3 py-1.5"><span className="text-muted tabular-nums w-11">{t}</span><span className="flex-1">{n}</span><span className="font-semibold tabular-nums">{c}</span></div>
        ))}
      </div>
    ),
  },
  {
    kicker: "Цель · Алматы",
    title: "Вы на месте, и бюджет цел",
    text: "В дороге вы отмечали траты, а AYLAN показывал отклонение и подсказывал, где сэкономить.",
    visual: (
      <div className="space-y-2 text-sm">
        <Bar label="План" value="231 400 ₸" pct={92.6} cls="bg-sand-dark" />
        <Bar label="Факт" value="226 900 ₸" pct={90.8} cls="bg-forest" />
        <p className="text-forest font-semibold">−4 500 ₸ к плану · резерв 23 100 ₸ не тронут</p>
      </div>
    ),
  },
];

function Bar({ label, value, pct, cls }: { label: string; value: string; pct: number; cls: string }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1"><span className="text-muted">{label}</span><span className="font-semibold tabular-nums">{value}</span></div>
      <div className="h-2 rounded-full bg-sand overflow-hidden"><div className={`h-full ${cls}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

// Детерминированные «кустики» степи
function tufts() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const out: [number, number][] = [];
  for (let i = 0; i < 90; i++) out.push([48 + rnd() * 36, 42.5 + rnd() * 11]);
  return out;
}

export default function JourneyMap() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const routeRef = useRef<SVGPathElement>(null);
  const doneRef = useRef<SVGPathElement>(null);
  const aheadRef = useRef<SVGPathElement>(null);
  const travelerRef = useRef<SVGGElement>(null);
  const bodyRef = useRef<SVGGElement>(null);
  const legARef = useRef<SVGGElement>(null);
  const legBRef = useRef<SVGGElement>(null);
  const armARef = useRef<SVGGElement>(null);
  const armBRef = useRef<SVGGElement>(null);
  const labelRefs = useRef<(SVGGElement | null)[]>([]);
  const stopRefs = useRef<(SVGGElement | null)[]>([]);
  const kmRef = useRef<HTMLSpanElement>(null);
  const leftRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const cloudsRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState(-1);
  const [arrived, setArrived] = useState(false);
  const [reached, setReached] = useState(0);

  const routeD = useMemo(() => smoothPath(WAYPOINTS), []);
  const tuftPts = useMemo(() => tufts(), []);
  const labels = useMemo(
    () => [...OTHER_CITIES.map((c) => ({ ...c, stop: false })), ...STOPS.map((c) => ({ ...c, stop: true }))],
    [],
  );

  useEffect(() => {
    const route = routeRef.current!;
    const total = route.getTotalLength();
    const N = 900;
    const samples: [number, number][] = [];
    for (let i = 0; i <= N; i++) {
      const pt = route.getPointAtLength((i / N) * total);
      samples.push([pt.x, pt.y]);
    }
    // Доля пути, на которой стоит каждая остановка
    const stopF = STOPS.map((s, idx) => {
      if (idx === 0) return 0;
      if (idx === STOPS.length - 1) return 1;
      const [sx, sy] = P(s.lon, s.lat);
      let best = 0, bd = Infinity;
      samples.forEach(([x, y], i) => {
        const d = (x - sx) ** 2 + (y - sy) ** 2;
        if (d < bd) { bd = d; best = i; }
      });
      return best / N;
    });

    // Таймлайн скролла: вступление → (остановка, путь) × 4 → остановка → финал
    const INTRO = 0.07, OUTRO = 0.07, DWELL = 0.06;
    const travelSpan = 1 - INTRO - OUTRO - DWELL * STOPS.length;
    const segLen = stopF.slice(1).map((f, i) => f - stopF[i]);
    const fFromP = (p: number) => {
      let t = p - INTRO;
      if (t <= 0) return 0;
      for (let i = 0; i < STOPS.length; i++) {
        if (t <= DWELL) return stopF[i];
        t -= DWELL;
        if (i === STOPS.length - 1) return 1;
        const span = travelSpan * segLen[i];
        if (t <= span) return stopF[i] + segLen[i] * smooth(0, 1, t / span);
        t -= span;
      }
      return 1;
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target = 0, current = 0, raf = 0, phase = 0, amp = 0, lastF = 0, facing = 1;
    let lastStep = -2, lastReached = -1, lastArrived = false;
    const center: [number, number] = [W * 0.55, H * 0.5];

    const readTarget = () => {
      const el = sectionRef.current!;
      const r = el.getBoundingClientRect();
      const span = el.offsetHeight - window.innerHeight;
      target = clamp(-r.top / Math.max(span, 1));
    };

    const frame = () => {
      current = reduce ? target : lerp(current, target, 0.14);
      if (Math.abs(current - target) < 0.0002) current = target;
      const p = current;
      const f = fFromP(p);

      // Положение путника
      const fi = f * N;
      const i0 = Math.floor(fi), i1 = Math.min(N, i0 + 1), k = fi - i0;
      const tx = lerp(samples[i0][0], samples[i1][0], k);
      const ty = lerp(samples[i0][1], samples[i1][1], k);
      const a = samples[Math.max(0, i0 - 3)], b = samples[Math.min(N, i0 + 3)];
      if (Math.abs(b[0] - a[0]) > 0.3) facing = b[0] >= a[0] ? 1 : -1;

      // Шагаем, только когда двигаемся
      const df = Math.abs(f - lastF);
      lastF = f;
      phase += df * total * 0.55;
      amp = lerp(amp, df > 0.00002 ? 1 : 0, 0.18);
      const swing = Math.sin(phase) * 30 * amp;
      const bob = Math.abs(Math.sin(phase)) * 1.6 * amp;

      // Камера: подстраиваем viewBox под экран
      const stage = stageRef.current!;
      const cw = stage.clientWidth, ch = stage.clientHeight;
      const aspect = cw / ch;
      const mobile = cw < 768;
      let vw0: number, vh0: number;
      if (aspect > W / H) { vh0 = H; vw0 = H * aspect; } else { vw0 = W; vh0 = W / aspect; }
      const zoomIn = smooth(0, INTRO, p), zoomOut = smooth(1 - OUTRO * 0.9, 1, p);
      const z = zoomIn * (1 - zoomOut);
      const S = mobile ? 3.4 : 2.7;
      // Обзор: на компьютере — вся страна, на телефоне — крупно сам маршрут
      const sOver = mobile ? 2.55 : 1;
      const s = lerp(sOver, S, z);
      const vw = vw0 / s, vh = vh0 / s;
      const fx = tx + (mobile ? 0 : -vw * 0.17);
      const fy = ty + (mobile ? vh * 0.16 : 0);
      // На телефоне сверху панель, снизу карточка: маршрут ставим между ними
      const [rx, ry] = P(74.6, 47.3);
      const baseX = mobile ? rx : center[0];
      const baseY = mobile ? ry + vh * 0.16 : center[1];
      const cx = lerp(baseX, fx, z), cy = lerp(baseY, fy, z);
      svgRef.current!.setAttribute("viewBox", `${(cx - vw / 2).toFixed(2)} ${(cy - vh / 2).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`);
      const ppu = cw / vw; // пикселей на единицу карты
      const inv = 1 / ppu;

      travelerRef.current!.setAttribute("transform", `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${(inv * (mobile ? 1.6 : 1.9)).toFixed(4)})`);
      bodyRef.current!.setAttribute("transform", `translate(0 ${(-bob).toFixed(2)}) scale(${facing} 1)`);
      legARef.current!.setAttribute("transform", `rotate(${swing.toFixed(1)} 0 -16)`);
      legBRef.current!.setAttribute("transform", `rotate(${(-swing).toFixed(1)} 0 -16)`);
      armARef.current!.setAttribute("transform", `rotate(${(-swing * 0.8).toFixed(1)} 0 -29)`);
      armBRef.current!.setAttribute("transform", `rotate(${(swing * 0.8).toFixed(1)} 0 -29)`);

      // Пройденный путь
      const done = doneRef.current!, ahead = aheadRef.current!;
      done.style.strokeDasharray = `${total}`;
      done.style.strokeDashoffset = `${total * (1 - f)}`;
      done.setAttribute("stroke-width", (4 * inv).toFixed(3));
      ahead.setAttribute("stroke-width", (2 * inv).toFixed(3));
      ahead.style.strokeDasharray = `${(2 * inv).toFixed(3)} ${(9 * inv).toFixed(3)}`;

      labelRefs.current.forEach((g, idx) => {
        if (!g) return;
        const [x, y] = P(labels[idx].lon, labels[idx].lat);
        g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${inv.toFixed(4)})`);
      });
      stopRefs.current.forEach((g, idx) => {
        if (!g) return;
        const [x, y] = P(STOPS[idx].lon, STOPS[idx].lat);
        g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${inv.toFixed(4)})`);
      });

      // HUD: километры, деньги, прогресс
      if (kmRef.current) kmRef.current.textContent = `${Math.round(TOTAL_KM * f).toLocaleString("ru-RU")} из ${TOTAL_KM.toLocaleString("ru-RU")} км`;
      if (leftRef.current) leftRef.current.textContent = fmt(BUDGET - SPENT_TOTAL * Math.pow(f, 1.15));
      if (barRef.current) barRef.current.style.transform = `scaleX(${f.toFixed(4)})`;
      if (cloudsRef.current) cloudsRef.current.style.transform = `translate3d(${(-p * 260).toFixed(1)}px,0,0)`;
      if (introRef.current) {
        const o = 1 - smooth(0.005, INTRO * 0.8, p);
        introRef.current.style.opacity = o.toFixed(3);
        introRef.current.style.transform = `translateY(${(-40 * (1 - o)).toFixed(1)}px)`;
        introRef.current.style.pointerEvents = o < 0.1 ? "none" : "auto";
      }

      // Этап и достигнутые остановки (setState только при изменении)
      let r = 0;
      stopF.forEach((sf, idx) => { if (f >= sf - 0.002) r = idx; });
      const st = p < INTRO * 0.6 ? -1 : r;
      if (st !== lastStep) { lastStep = st; setStep(st); }
      if (r !== lastReached) { lastReached = r; setReached(r); }
      const arr = f > 0.999;
      if (arr !== lastArrived) { lastArrived = arr; setArrived(arr); }

      if (current !== target) raf = requestAnimationFrame(frame);
      else raf = 0;
    };

    const onScroll = () => {
      readTarget();
      if (!raf) raf = requestAnimationFrame(frame);
    };
    readTarget();
    current = target;
    frame();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [labels]);

  const s = step >= 0 ? STEPS[step] : null;

  return (
    <section ref={sectionRef} className="relative h-[620vh]" aria-label="Путешествие по карте: как работает AYLAN">
      <style>{`
        @keyframes aylan-step { from { opacity: 0; transform: translateY(18px) } to { opacity: 1; transform: none } }
        @keyframes aylan-pulse { 0% { r: 9; opacity: .55 } 100% { r: 26; opacity: 0 } }
        @keyframes aylan-drift { from { transform: translateX(0) } to { transform: translateX(-50%) } }
        @keyframes aylan-hint { 0%,100% { transform: translateY(0) } 50% { transform: translateY(8px) } }
        @keyframes aylan-twinkle { 0%,100% { opacity: .12 } 50% { opacity: .55 } }
        @keyframes aylan-flag { from { transform: scaleY(0) } to { transform: scaleY(1) } }
        @keyframes aylan-burst { 0% { transform: translate(0,0) scale(1); opacity: 1 } 100% { transform: translate(var(--dx), var(--dy)) scale(.4); opacity: 0 } }
        .aylan-step { animation: aylan-step .55s cubic-bezier(.2,.7,.2,1) both }
        .aylan-pulse { animation: aylan-pulse 1.6s ease-out infinite }
        @media (prefers-reduced-motion: reduce) { .aylan-step, .aylan-pulse, .aylan-drift, .aylan-hint { animation: none !important } }
      `}</style>

      <div ref={stageRef} className="sticky top-0 h-screen overflow-hidden bg-night">
        {/* Звёздное небо (параллакс) */}
        <div ref={cloudsRef} className="absolute -inset-x-40 inset-y-0 pointer-events-none z-0 will-change-transform">
          <svg className="w-full h-full" aria-hidden="true">
            {Array.from({ length: 70 }).map((_, i) => {
              const x = (i * 137.5) % 100, y = (i * 61.8) % 100;
              return <circle key={i} cx={`${x}%`} cy={`${y}%`} r={i % 7 === 0 ? 1.4 : 0.8} fill="#cfe3ee"
                opacity={0.15 + (i % 5) * 0.08} style={{ animation: `aylan-twinkle ${3 + (i % 4)}s ${i * 0.17}s ease-in-out infinite` }} />;
            })}
          </svg>
        </div>
        <div className="absolute inset-0 pointer-events-none z-0" style={{ background: "radial-gradient(60% 50% at 60% 55%, rgba(25,195,230,.10), transparent 70%)" }} />

        {/* Карта */}
        <svg ref={svgRef} className="absolute inset-0 w-full h-full z-[1]" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <defs>
            <pattern id="aylan-grid" width="26.8" height="40" patternUnits="userSpaceOnUse">
              <path d="M26.8 0H0V40" fill="none" stroke="#18233b" strokeWidth="0.5" />
            </pattern>
            <filter id="aylan-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          <rect x={-W} y={-H} width={W * 3} height={H * 3} fill="url(#aylan-grid)" opacity="0.7" />
          {/* Каспий и Арал для ориентира */}
          <path d={`M${P(46, 47.5).join(",")} L${P(49.5, 46.4).join(",")} L${P(51.3, 45.4).join(",")} L${P(50.3, 44.6).join(",")} L${P(51.3, 43.2).join(",")} L${P(52.5, 41.8).join(",")} L${P(52.8, 40)} L${P(46, 40).join(",")} Z`} fill="#0d2536" opacity="0.9" />
          <polygon points={poly([[58.2, 46.6], [60.2, 46.4], [61.1, 45.2], [59.6, 44.3], [58.4, 45.1]])} fill="#0d2536" />
          <polygon points={poly(BORDER)} fill="#121c30" stroke="#2c3e60" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Степь */}
          {tuftPts.map(([lon, lat], i) => {
            const [x, y] = P(lon, lat);
            return (
              <g key={i} opacity="0.7" stroke="#22314e" strokeWidth="0.6" strokeLinecap="round" fill="none">
                <path d={`M${x},${y} q-1.2,-2.2 -2.4,-3.2 M${x},${y} q0.2,-2.6 0.4,-4 M${x},${y} q1.3,-2 2.6,-2.8`} />
              </g>
            );
          })}
          {/* Горы Тянь-Шаня */}
          {Array.from({ length: 16 }).map((_, i) => {
            const [x, y] = P(74.0 + i * 0.42, 42.62 - (i % 3) * 0.1);
            const h = 16 + (i % 4) * 6;
            return (
              <g key={i}>
                <path d={`M${x - 14},${y + 4} L${x},${y - h} L${x + 14},${y + 4} Z`} fill="#1f2d49" stroke="#2c3e60" strokeWidth="0.6" />
                <path d={`M${x - 4.5},${y - h + 7} L${x},${y - h} L${x + 4.5},${y - h + 7} Z`} fill="#cfe3ee" />
              </g>
            );
          })}
          <polygon points={poly(BALKHASH)} fill="#0f3347" stroke="#1d5a74" strokeWidth="1" />
          <polyline points={poly(ILI)} fill="none" stroke="#1d5a74" strokeWidth="2" strokeLinecap="round" />
          {/* Юрты у Балхаша */}
          {[[75.6, 47.3], [72.6, 49.2]].map(([lon, lat], i) => {
            const [x, y] = P(lon, lat);
            return (
              <g key={i} transform={`translate(${x} ${y}) scale(0.5)`}>
                <path d="M0 20 L0 9 Q17 -3 34 9 L34 20 Z" fill="#e9eef6" stroke="#f2552c" strokeWidth="1.5" />
                <rect x="13" y="11" width="8" height="9" fill="#f5a524" />
              </g>
            );
          })}

          {/* Маршрут */}
          <path ref={routeRef} d={routeD} fill="none" stroke="none" />
          <path ref={aheadRef} d={routeD} fill="none" stroke="#4a6390" strokeLinecap="round" opacity="0.8" />
          <path ref={doneRef} d={routeD} fill="none" stroke="#19c3e6" strokeLinecap="round" strokeLinejoin="round" filter="url(#aylan-glow)" />

          {/* Подписи городов (постоянный экранный размер) */}
          {labels.map((c, idx) => (
            <g key={c.name} ref={(el) => { labelRefs.current[idx] = el; }}>
              {!c.stop && <circle r="3.5" fill="#5d6f94" />}
              <text x={c.stop ? (c.name === "Алматы" ? -16 : 16) : 7} y={c.stop ? (c.name === "Алматы" ? 26 : -12) : 4}
                textAnchor={c.name === "Алматы" ? "end" : "start"} fontSize={c.stop ? 15 : 12} fontWeight={c.stop ? 700 : 500}
                fill={c.stop ? "#eef3fb" : "#6f81a6"} style={{ fontFamily: "var(--font-body)", paintOrder: "stroke" }} stroke="#0b1220" strokeWidth="4">
                {c.name}
              </text>
            </g>
          ))}

          {/* Остановки */}
          {STOPS.map((st, idx) => {
            const isReached = reached >= idx;
            const isGoal = idx === STOPS.length - 1;
            return (
              <g key={st.name} ref={(el) => { stopRefs.current[idx] = el; }}>
                {isReached && !isGoal && <circle className="aylan-pulse" r="9" fill="none" stroke="#19c3e6" strokeWidth="2" />}
                {isGoal ? (
                  <g>
                    <line x1="0" y1="0" x2="0" y2="-34" stroke="#eef3fb" strokeWidth="2.5" />
                    <path d="M0 -34 L22 -27 L0 -20 Z" fill={arrived ? "#f2552c" : "#3b5175"}
                      style={{ transformOrigin: "0px -20px", animation: arrived ? "aylan-flag .5s ease-out both" : undefined }} />
                    <circle r="6" fill={arrived ? "#19c3e6" : "#0b1220"} stroke="#19c3e6" strokeWidth="2.5" />
                    {arrived && Array.from({ length: 14 }).map((_, i) => {
                      const ang = (i / 14) * Math.PI * 2;
                      return (
                        <circle key={i} r="3" fill={["#b2643c", "#c39340", "#5d7250", "#2f4a37"][i % 4]}
                          style={{ ["--dx" as any]: `${Math.cos(ang) * 46}px`, ["--dy" as any]: `${Math.sin(ang) * 46 - 20}px`, animation: `aylan-burst 1.1s ${i * 0.02}s ease-out both` } as React.CSSProperties} />
                      );
                    })}
                  </g>
                ) : (
                  <g>
                    <circle r="9" fill={isReached ? "#19c3e6" : "#0b1220"} stroke="#19c3e6" strokeWidth="2.5" />
                    {isReached && <path d="M-4 0 L-1 3 L4 -3" fill="none" stroke="#0b1220" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
                  </g>
                )}
              </g>
            );
          })}

          {/* Путник */}
          <g ref={travelerRef}>
            <ellipse cx="0" cy="0" rx="11" ry="3" fill="#19c3e6" opacity="0.25" />
            <g ref={bodyRef}>
              <g ref={legBRef}><line x1="0" y1="-16" x2="0" y2="-1.5" stroke="#8ea0c0" strokeWidth="4.2" strokeLinecap="round" /></g>
              <g ref={armBRef}><line x1="0" y1="-29" x2="0" y2="-19" stroke="#c23f1d" strokeWidth="3.4" strokeLinecap="round" /></g>
              <rect x="-10.5" y="-31" width="8" height="13" rx="3" fill="#f5a524" />
              <line x1="0" y1="-16" x2="0" y2="-30" stroke="#f2552c" strokeWidth="7.5" strokeLinecap="round" />
              <g ref={legARef}><line x1="0" y1="-16" x2="0" y2="-1.5" stroke="#e3eaf5" strokeWidth="4.2" strokeLinecap="round" /></g>
              <g ref={armARef}><line x1="0" y1="-29" x2="0" y2="-19" stroke="#f2552c" strokeWidth="3.4" strokeLinecap="round" /></g>
              <circle cx="0.5" cy="-36" r="4.6" fill="#e0b48c" />
              {/* Ақ қалпақ */}
              <path d="M-5.5 -38.5 L0.5 -47 L6.5 -38.5 Z" fill="#ffffff" stroke="#0b1220" strokeWidth="0.9" strokeLinejoin="round" />
              <path d="M-6.5 -38.2 L7.5 -38.2" stroke="#0b1220" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          </g>
        </svg>

        {/* Вступление */}
        <div ref={introRef} className="absolute inset-0 z-10 flex items-center justify-center px-6 text-center">
          <div className="max-w-3xl">
            <p className="text-xs md:text-sm font-semibold text-[#19c3e6] mb-5 tracking-[0.2em] uppercase">Как работает AYLAN</p>
            <h2 className="font-serif text-4xl md:text-7xl font-semibold text-paper leading-[1.02]">
              1 215 км <span className="text-[#19c3e6]">за&nbsp;один скролл</span>
            </h2>
            <p className="mt-6 text-base md:text-lg text-paper/70 max-w-xl mx-auto">
              Путник идёт из Астаны в Алматы. Каждый ваш скролл — его шаг, а на каждой остановке AYLAN показывает новый этап планирования.
            </p>
            <div className="mt-10 flex flex-col items-center gap-2 text-sm text-paper/60">
              <span className="w-6 h-10 rounded-full border-2 border-paper/40 flex justify-center pt-2">
                <span className="w-1 h-2 rounded-full bg-paper/80" style={{ animation: "aylan-hint 1.4s ease-in-out infinite" }} />
              </span>
            </div>
          </div>
        </div>

        {/* HUD: прогресс и кошелёк */}
        <div className="absolute top-[80px] left-3 right-3 md:left-auto md:top-24 md:right-8 z-20 bg-night-2/75 backdrop-blur-md border border-white/10 rounded-2xl px-4 py-2.5 md:py-3.5 md:w-[280px] text-paper">
          <div className="flex md:block items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs text-paper/60 gap-2">
                <span className="flex items-center gap-1.5"><Icon name="route" className="w-3.5 h-3.5" /><span className="hidden md:inline">Пройдено</span></span>
                <span ref={kmRef} className="tabular-nums font-semibold text-paper whitespace-nowrap">0 км</span>
              </div>
              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mt-1.5 md:my-2.5">
                <div ref={barRef} className="h-full bg-[#19c3e6] origin-left shadow-[0_0_12px_#19c3e6]" style={{ transform: "scaleX(0)" }} />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-paper/60 gap-2 shrink-0">
              <span className="flex items-center gap-1.5"><Icon name="wallet" className="w-3.5 h-3.5" /><span className="hidden md:inline">В кошельке</span></span>
              <span ref={leftRef} className="tabular-nums font-semibold text-[#19c3e6] text-sm md:text-base">250 000 ₸</span>
            </div>
          </div>
          <div className="hidden md:flex gap-1 mt-3">
            {STOPS.map((st, i) => (
              <span key={st.name} title={st.name} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${reached >= i && step >= 0 ? "bg-clay" : "bg-white/10"}`} />
            ))}
          </div>
        </div>

        {/* Карточка этапа */}
        {s && (
          <div className="absolute z-20 left-4 right-4 bottom-4 md:left-10 md:right-auto md:top-1/2 md:bottom-auto md:-translate-y-1/2 md:w-[400px]">
            <div key={step} className="aylan-step bg-paper rounded-3xl shadow-[0_30px_80px_-20px_rgba(0,0,0,.6)] p-5 md:p-7 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-clay tracking-wide uppercase">{s.kicker}</span>
                <span className="text-xs text-muted tabular-nums">0{step + 1} / 0{STEPS.length}</span>
              </div>
              <h3 className="font-serif text-xl md:text-2xl leading-tight font-semibold text-ink">{s.title}</h3>
              <p className="text-muted text-sm md:text-base">{s.text}</p>
              <div className="pt-1">{s.visual}</div>
              {step === STEPS.length - 1 && (
                <Link href="/planner" className="mt-2 inline-flex w-full justify-center items-center gap-2 bg-forest hover:bg-forest-dark text-paper px-5 py-3 rounded-xl font-semibold">
                  Построить свой маршрут <Icon name="arrow" className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        )}

        <a href="#after-journey" className="absolute z-20 bottom-5 right-4 md:right-8 text-xs text-paper/70 hover:text-paper bg-white/10 backdrop-blur rounded-full px-3.5 py-2 border border-white/10 hidden md:inline-flex">
          Пропустить путешествие ↓
        </a>
      </div>
    </section>
  );
}
