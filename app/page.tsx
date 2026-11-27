"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import CitySelector from "@/components/CitySelector";
import DateRangePicker from "@/components/DateRangePicker";
import TravellerSelector from "@/components/TravellerSelector";
import TransportCard from "@/components/TransportCard";
import HotelCard from "@/components/HotelCard";
import TransportTypeSelector from "@/components/TransportTypeSelector";
import Icon from "@/components/Icon";
import JourneyMap from "@/components/JourneyMap";
import Reveal from "@/components/Reveal";
import Hero from "@/components/Hero";
import { PHOTOS, CITY_PHOTOS } from "@/data/photos";

import { travelData } from "@/data/hostels";
import { getTransportOptions, TransportOption } from "@/data/transportData";
import { placesByCity, genericPlaces } from "@/data/places";
import { localTiers, tiersFromAi } from "@/lib/tiers";
import { PlanOption } from "@/lib/types";
import { fmt } from "@/lib/planner";
import { weekendEstimate } from "@/lib/weekend";
import { currentSeason } from "@/lib/season";
import { KEYS, loadJSON, saveJSON } from "@/lib/storage";



export default function Home() {
  const router = useRouter();
  const season = currentSeason();
  const weekendCities = ["Алматы", "Астана", "Шымкент", "Караганда"];
  const weekend = useMemo(() => weekendCities.map((c) => ({ city: c, ...weekendEstimate(c) })), []); // eslint-disable-line react-hooks/exhaustive-deps
  const facts = useMemo(() => ({
    cities: Object.keys(placesByCity).length,
    places: Object.values(placesByCity).reduce((s, list) => s + list.length, 0),
  }), []);

  const [fromCity, setFromCity] = useState("");
  const [toCity, setToCity] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [travellers, setTravellers] = useState({ adults: 1, children: 0, infants: 0 });
  const [transportType, setTransportType] = useState<TransportOption["type"]>("train");

  const [selectedHotel, setSelectedHotel] = useState<any>(null);
  const [selectedTransport, setSelectedTransport] = useState<TransportOption | null>(null);
  const [selectedAIPlan, setSelectedAIPlan] = useState<PlanOption | null>(null);
  const [plans, setPlans] = useState<PlanOption[] | null>(null);
  const [aiUsed, setAiUsed] = useState(false);
  const [catalogVerified, setCatalogVerified] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const people = travellers.adults + travellers.children; // младенцы бесплатно
  const nights = startDate && endDate
    ? Math.max(1, Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000))
    : 1;
  const transportOptions = useMemo(
    () => (fromCity && toCity ? getTransportOptions(fromCity, toCity, transportType) : []),
    [fromCity, toCity, transportType],
  );

  // Жильё: хостел — за место, апартаменты — за квартиру (до 4 чел.)
  const hotelTotal = selectedHotel
    ? selectedHotel.price * (selectedHotel.type === "hostel" ? people : Math.ceil(people / 4)) * nights
    : 0;
  const transportTotal = selectedTransport ? selectedTransport.price * people * 2 : 0; // туда и обратно
  const activitiesTotal = selectedAIPlan?.activitiesCost || 0;
  const total = hotelTotal + transportTotal + activitiesTotal;

  const handleSearch = async () => {
    if (!fromCity || !toCity || !startDate || !endDate) {
      alert("Выберите города и даты поездки");
      return;
    }
    setSearchLoading(true);
    setShowResults(false);
    setSelectedHotel(null);
    setSelectedTransport(null);
    setSelectedAIPlan(null);
    // Каталог города: проверенный или типовой (ИИ не может добавить мест вне каталога)
    const verified = placesByCity[toCity];
    const catalog = verified || genericPlaces(toCity);
    setCatalogVerified(!!verified);
    const days = nights + 1;
    try {
      if (process.env.NEXT_PUBLIC_NO_AI === "true") throw new Error("static demo");
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toCity, days, travellers: people,
          catalog: catalog.filter((p) => p.category !== "food").map(({ id, name, category, price, rating, hours, reviews }) => ({ id, name, category, price, rating, hours, reviews })),
        }),
      });
      const fromAi = res.ok ? tiersFromAi(await res.json(), catalog, people) : null;
      setPlans(fromAi || localTiers(catalog, people, days));
      setAiUsed(!!fromAi);
    } catch {
      setPlans(localTiers(catalog, people, days));
      setAiUsed(false);
    } finally {
      setShowResults(true);
      setSearchLoading(false);
      setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  };

  const handleBooking = () => {
    if (!selectedHotel || !selectedTransport || !selectedAIPlan) return;
    const bookingData = {
      id: Math.random().toString(36).slice(2, 11),
      userId: "guest",
      fromCity, toCity, startDate, endDate, travellers,
      hotel: selectedHotel,
      transport: selectedTransport,
      aiPlan: selectedAIPlan,
      totalPrice: total,
      breakdown: { hotel: hotelTotal, transport: transportTotal, activities: activitiesTotal, nights },
    };
    const existing = loadJSON<any[]>(KEYS.bookings, []);
    saveJSON(KEYS.bookings, [bookingData, ...existing]);
    router.push("/profile");
  };

  const emptyTransportText =
    transportType === "plane"
      ? "Между этими городами нет смысла лететь: расстояние меньше 300 км. Выберите поезд или автобус."
      : "Слишком далеко для этого вида транспорта. Выберите самолёт или поезд.";

  return (
    <>
    <Hero stats={facts} />
    <JourneyMap />
    <main id="after-journey" className="max-w-6xl mx-auto px-4 md:px-6 pb-10 pt-20 space-y-24 scroll-mt-20">
      {/* Направления: карусель с фото */}
      <section className="space-y-6">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] uppercase text-moss mb-3">Сколько стоят выходные</p>
              <h2 className="font-serif text-3xl md:text-5xl font-semibold leading-[1.05]">Куда поехать<br className="hidden md:block" /> на этих выходных</h2>
            </div>
            <p className="text-muted max-w-sm text-sm">
              2 дня и 1 ночь для одного по рыночным ценам города. <b className="text-ink">Эконом</b>: хостел, столовые, автобус.
              <b className="text-ink"> Стандарт</b>: гостиница по средней цене (данные БНС), кафе, главные платные места, такси.
            </p>
          </div>
        </Reveal>
        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-4 md:overflow-visible pb-2">
          {weekend.map((w, i) => {
            const photo = CITY_PHOTOS[w.city];
            // Лучшее по отзывам место, куда можно сходить за выходные (без однодневных туров)
            const top = (placesByCity[w.city] || []).filter((p) => p.category !== "food" && p.hours < 8).sort((a, b) => b.rating - a.rating)[0];
            return (
              <Reveal key={w.city} delay={i * 0.08} className="snap-start shrink-0 w-[78%] sm:w-[45%] md:w-auto">
                <Link href={`/planner?city=${encodeURIComponent(w.city)}&days=2&people=1&budget=${w.econ + 5000}`}
                  className="group relative block h-[420px] rounded-[28px] overflow-hidden bg-night">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.src} alt={photo.caption} loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-night via-night/20 to-transparent" />
                  {top && (
                    <span className="absolute top-4 left-4 right-4 w-fit max-w-[calc(100%-2rem)] bg-paper/90 backdrop-blur text-ink text-xs font-semibold rounded-full px-3 py-1.5 flex items-center gap-1" title={top.name}>
                      <Icon name="star" className="w-3.5 h-3.5 text-ochre shrink-0" /> <span className="shrink-0">{top.rating} ·</span>
                      <span className="truncate">{top.name.replace(/\s*\(.*\)$/, "")}</span>
                    </span>
                  )}
                  <div className="absolute bottom-0 inset-x-0 p-5 text-paper">
                    <p className="text-paper/70 text-sm">{photo.caption}</p>
                    <p className="font-serif text-2xl font-semibold mt-1">{w.city}</p>
                    <div className="mt-4 flex items-end justify-between gap-2">
                      <span className="leading-snug text-sm">
                        <span className="flex items-baseline gap-2 whitespace-nowrap"><span className="text-paper/60 w-[4.2rem] shrink-0">эконом</span><span className="text-base font-semibold">{fmt(w.econ)}</span></span>
                        <span className="flex items-baseline gap-2 whitespace-nowrap"><span className="text-paper/60 w-[4.2rem] shrink-0">стандарт</span><span className="font-semibold text-paper/85">{fmt(w.std)}</span></span>
                      </span>
                      <span className="w-10 h-10 rounded-full bg-paper text-ink flex items-center justify-center transition-transform group-hover:translate-x-1">
                        <Icon name="arrow" className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* Сезонный баннер с фото */}
      <Reveal>
        <section className="relative rounded-[32px] overflow-hidden bg-night text-paper min-h-[440px] flex items-end">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PHOTOS.charyn} alt="Чарынский каньон на закате" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-night/90 via-night/50 to-transparent" />
          <div className="relative p-6 md:p-12 grid md:grid-cols-[1fr_auto] gap-8 items-end w-full">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.2em] uppercase text-ochre mb-4">
                <Icon name={season.icon} className="w-4 h-4" /> Сейчас по сезону
              </p>
              <h2 className="font-serif text-3xl md:text-5xl font-semibold leading-[1.05]">{season.title}</h2>
              <p className="mt-4 text-paper/75 text-lg">{season.text}</p>
            </div>
            <div className="flex flex-col gap-2 md:min-w-[300px]">
              {season.picks.map((p) => (
                <Link key={p.city} href={`/planner?city=${encodeURIComponent(p.city)}`}
                  className="bg-white/10 hover:bg-white/20 backdrop-blur border border-white/15 rounded-2xl px-5 py-3.5 flex items-center justify-between gap-4 transition-colors">
                  <span><b>{p.city}</b><span className="text-paper/70"> · {p.text}</span></span>
                  <Icon name="arrow" className="w-4 h-4" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      {/* Почему AYLAN — честные отличия */}
      <section className="grid md:grid-cols-3 gap-4">
        {[
          { n: "01", t: "Сначала бюджет, потом места", d: "Сумма делится на жильё, еду, впечатления, транспорт и резерв. Места подбираются под эти лимиты, а не наоборот." },
          { n: "02", t: "ИИ не придумывает цены", d: "Модель выбирает только из каталога AYLAN. Стоимость считает сервис, и он же проверяет, что всё укладывается в бюджет." },
          { n: "03", t: "План и факт в дороге", d: "Вписываете реальные траты, а AYLAN показывает отклонение, прогноз итога и подсказывает, где сэкономить." },
        ].map((b, i) => (
          <Reveal key={b.n} delay={i * 0.08}>
            <div className={`h-full rounded-[28px] p-7 ${i === 1 ? "bg-night text-paper" : "bg-paper border border-sand"}`}>
              <p className={`font-serif text-sm ${i === 1 ? "text-[#19c3e6]" : "text-clay"}`}>{b.n}</p>
              <h3 className="font-serif text-xl font-semibold mt-6 leading-snug">{b.t}</h3>
              <p className={`mt-3 text-sm leading-relaxed ${i === 1 ? "text-paper/70" : "text-muted"}`}>{b.d}</p>
            </div>
          </Reveal>
        ))}
      </section>

      {/* Поиск билетов и жилья */}
      <section id="search" className="scroll-mt-24 space-y-5">
        <Reveal>
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-moss mb-3">Дорога, жильё и программа</p>
          <h2 className="font-serif text-3xl md:text-5xl font-semibold leading-[1.05]">Билеты и жильё</h2>
          <p className="text-muted mt-3">Сумма считается за всю поездку туда и обратно.</p>
        </Reveal>
        <div className="bg-paper border border-sand rounded-[28px] p-5 md:p-7 space-y-5 relative z-20 shadow-[0_20px_60px_-30px_rgba(11,18,32,.25)]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-3"><CitySelector label="Откуда" value={fromCity} onChange={setFromCity} exclude={toCity} /></div>
            <div className="md:col-span-3"><CitySelector label="Куда" value={toCity} onChange={setToCity} exclude={fromCity} /></div>
            <div className="md:col-span-4">
              <DateRangePicker startDate={startDate} endDate={endDate} onStartDateChange={setStartDate} onEndDateChange={setEndDate} />
            </div>
            <div className="md:col-span-2"><TravellerSelector count={travellers} onChange={setTravellers} /></div>
          </div>
          <div className="flex flex-col md:flex-row justify-between gap-4 pt-5 border-t border-sand">
            <TransportTypeSelector selected={transportType} onChange={(t) => { setTransportType(t as TransportOption["type"]); setSelectedTransport(null); }} />
            <button onClick={handleSearch} disabled={searchLoading}
              className="bg-clay hover:bg-[#d9441d] text-paper px-8 py-3.5 rounded-full font-semibold disabled:opacity-50">
              {searchLoading ? "Подбираем варианты..." : "Найти варианты"}
            </button>
          </div>
        </div>
      </section>

      {showResults && plans && (
        <section id="results" className="space-y-12 scroll-mt-24">
          <div className="space-y-4">
            <h3 className="font-serif text-2xl font-semibold">1. Жильё в городе {toCity} <span className="text-muted text-base font-sans">· {nights} ноч.</span></h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {(travelData[toCity] || []).map((hotel) => (
                <button key={hotel.id} type="button" onClick={() => setSelectedHotel(hotel)} className="text-left">
                  <HotelCard hotel={hotel} selected={selectedHotel?.id === hotel.id} />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-serif text-2xl font-semibold">2. Дорога {fromCity} → {toCity}</h3>
            {transportOptions.length ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {transportOptions.map((opt) => (
                  <TransportCard key={opt.id} option={opt} isSelected={selectedTransport?.id === opt.id} onSelect={() => setSelectedTransport(opt)} />
                ))}
              </div>
            ) : (
              <p className="bg-clay-light text-clay rounded-xl px-4 py-3 text-sm">{emptyTransportText}</p>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-serif text-2xl font-semibold">3. Программа отдыха</h3>
              <span className="text-xs text-muted border border-sand-dark rounded-full px-3 py-1">
                {aiUsed ? "Подбор ИИ из каталога AYLAN" : "Подбор алгоритмом AYLAN"}
              </span>
              {!catalogVerified && (
                <span className="text-xs text-clay">Для этого города нет проверенного каталога, поэтому показаны типовые места</span>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {plans.map((plan, idx) => (
                <button key={idx} type="button" onClick={() => setSelectedAIPlan(plan)}
                  className={`text-left p-6 rounded-2xl border transition-colors ${selectedAIPlan?.type === plan.type ? "bg-sage-light border-forest ring-2 ring-forest/20" : "bg-paper border-sand hover:border-moss"}`}>
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-xs font-semibold bg-sand text-forest px-2.5 py-1 rounded-full">{plan.type}</span>
                    <span className="font-semibold">{fmt(plan.activitiesCost)}</span>
                  </div>
                  <p className="text-sm mb-3">{plan.description}</p>
                  <ul className="text-sm space-y-1.5 text-muted">
                    {plan.activities.map((a, i) => (
                      <li key={i} className="flex gap-2"><span className="text-moss">•</span>{a}</li>
                    ))}
                  </ul>
                </button>
              ))}
            </div>
          </div>

          {/* Итог */}
          <div className="bg-paper border border-sand rounded-2xl p-6 grid md:grid-cols-[1fr_auto] gap-6 items-center">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <Line label={`Жильё, ${nights} ноч.`} value={selectedHotel ? fmt(hotelTotal) : "—"} />
              <Line label={`Дорога ×2, ${people} чел.`} value={selectedTransport ? fmt(transportTotal) : "—"} />
              <Line label="Программа" value={selectedAIPlan ? fmt(activitiesTotal) : "—"} />
              <Line label="Итого" value={fmt(total)} strong />
            </div>
            <button onClick={handleBooking} disabled={!selectedHotel || !selectedTransport || !selectedAIPlan}
              className="bg-forest hover:bg-forest-dark text-paper px-8 py-3.5 rounded-xl font-semibold disabled:opacity-40 disabled:cursor-not-allowed">
              {selectedHotel && selectedTransport && selectedAIPlan ? "Сохранить поездку" : "Выберите жильё, дорогу и программу"}
            </button>
          </div>
        </section>
      )}
    </main>
    </>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div>
      <p className="text-muted text-xs">{label}</p>
      <p className={strong ? "text-xl font-semibold text-forest" : "font-semibold"}>{value}</p>
    </div>
  );
}
