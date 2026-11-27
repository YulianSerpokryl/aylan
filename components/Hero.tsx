"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { PHOTOS } from "@/data/photos";
import { parsePrompt, promptToPlannerUrl } from "@/lib/parsePrompt";

const EXAMPLES = [
  "3 дня в Алматы на 150 000 ₸ вдвоём",
  "Выходные в Астане, люблю музеи",
  "Неделя в Шымкенте на 300 тысяч",
];

const TYPED = ["Выходные в Астане…", "5 дней в Алматы, горы и еда…", "Шымкент на 100 тысяч…"];

export default function Hero({ stats }: { stats: { cities: number; places: number } }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [hint, setHint] = useState("");
  const [placeholder, setPlaceholder] = useState(TYPED[0]);
  const bgRef = useRef<HTMLDivElement>(null);

  // Печатающийся плейсхолдер
  useEffect(() => {
    let i = 0, j = 0, del = false;
    const id = setInterval(() => {
      const word = TYPED[i];
      j += del ? -1 : 1;
      setPlaceholder(word.slice(0, Math.max(j, 0)) || " ");
      if (!del && j >= word.length + 12) del = true;
      if (del && j <= 0) { del = false; i = (i + 1) % TYPED.length; }
    }, 70);
    return () => clearInterval(id);
  }, []);

  // Лёгкий параллакс фото
  useEffect(() => {
    const onScroll = () => {
      if (bgRef.current) bgRef.current.style.transform = `translate3d(0, ${window.scrollY * 0.25}px, 0) scale(1.08)`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const submit = (value: string) => {
    const parsed = parsePrompt(value);
    if (!parsed.city) {
      setHint("Назовите город: Астана, Алматы, Шымкент, Караганда…");
      return;
    }
    router.push(promptToPlannerUrl(parsed));
  };

  return (
    <section className="relative -mt-[68px] min-h-[100svh] flex items-end overflow-hidden bg-night">
      <div ref={bgRef} className="absolute inset-0 will-change-transform" style={{ transform: "scale(1.08)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PHOTOS.hero} alt="Большое Алматинское озеро" className="w-full h-full object-cover" fetchPriority="high" />
      </div>
      <div className="absolute inset-0 bg-night/30" />
      <div className="absolute inset-0 bg-gradient-to-b from-night/70 via-night/20 to-night/95" />
      <div className="absolute inset-0 bg-gradient-to-r from-night/60 via-transparent to-transparent" />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 md:px-6 pb-14 md:pb-20 pt-32">
        <p className="inline-flex items-center gap-2 text-paper/90 text-xs md:text-sm font-semibold tracking-[0.2em] uppercase mb-5">
          <span className="w-2 h-2 rounded-full bg-[#19c3e6] shadow-[0_0_10px_#19c3e6]" /> ИИ-планировщик поездок по Казахстану
        </p>
        <h1 className="font-serif text-paper text-[40px] leading-[0.98] md:text-[88px] font-semibold max-w-5xl [text-shadow:0_4px_40px_rgba(11,18,32,.45)]">
          Казахстан.<br /><span className="text-[#8fe3f2]">В рамках бюджета.</span>
        </h1>
        <p className="mt-6 text-paper/80 text-lg md:text-xl max-w-xl">
          Напишите, куда и на сколько. AYLAN распределит деньги, подберёт места по отзывам и соберёт маршрут по дням.
        </p>

        {/* Строка запроса */}
        <form
          onSubmit={(e) => { e.preventDefault(); submit(text); }}
          className="mt-8 max-w-2xl bg-paper rounded-[28px] p-2 pl-5 flex items-center gap-2 shadow-[0_20px_60px_-15px_rgba(0,0,0,.6)]"
        >
          <Icon name="sparkle" className="w-5 h-5 text-clay shrink-0" />
          <input
            value={text}
            onChange={(e) => { setText(e.target.value); setHint(""); }}
            placeholder={placeholder}
            aria-label="Опишите поездку"
            className="flex-1 min-w-0 bg-transparent outline-none text-base md:text-lg py-3 placeholder:text-muted"
          />
          <button type="submit" className="shrink-0 bg-ink hover:bg-black text-paper rounded-[22px] px-4 md:px-6 py-3.5 font-semibold flex items-center gap-2">
            <span className="hidden sm:inline">Собрать маршрут</span> <Icon name="arrow" className="w-5 h-5" />
          </button>
        </form>
        {hint && <p className="mt-3 text-sm text-[#ffd2c4]">{hint}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" onClick={() => submit(ex)}
              className="text-sm text-paper bg-white/10 hover:bg-white/20 backdrop-blur border border-white/20 rounded-full px-4 py-2 transition-colors">
              {ex}
            </button>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap gap-x-10 gap-y-4 text-paper">
          {[
            [String(stats.cities), "города с проверенным каталогом"],
            [String(stats.places), "мест с отзывами, ценой и историей"],
            ["0 ₸", "без регистрации"],
          ].map(([n, t]) => (
            <div key={t}>
              <p className="font-serif text-2xl md:text-3xl font-semibold">{n}</p>
              <p className="text-sm text-paper/60">{t}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
