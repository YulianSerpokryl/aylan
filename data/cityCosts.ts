// data/cityCosts.ts — рыночные цены по городам для расчётов AYLAN.
// Сверено по открытым источникам в ноябре 2026 г. Значения ориентировочные.
// Порядок по дороговизне: Алматы > Астана > Шымкент ≈ Караганда (Numbeo 2026, БНС, обзоры цен).

export interface CityCosts {
  /** Автобус по карте/QR, ₸ за поездку */
  bus: number;
  /** Средняя поездка на такси по городу, ₸ за машину */
  taxi: number;
  /** Средняя цена суток в гостинице (БНС), ₸ за номер */
  hotelAvg: number;
  /** Место в туристическом хостеле, ₸ за сутки */
  hostel: number;
  /** Еда в день на человека: эконом (столовые, стрит-фуд) и стандарт (кафе, недорогой ресторан) */
  foodEcon: number;
  foodStd: number;
}

export const CITY_COSTS: Record<string, CityCosts> = {
  // Гостиница 36 456 ₸ (БНС, окт. 2026); ужин в недорогом ресторане ≈10 250 ₸; обед в столовой 4 500–6 000 ₸
  "Алматы": { bus: 120, taxi: 1600, hotelAvg: 36500, hostel: 7500, foodEcon: 12000, foodStd: 20000 },
  // Гостиница 21 752 ₸ (БНС, окт. 2026); ужин ≈8 250 ₸; обед ≈4 250 ₸; автобус 150 ₸ с окт. 2026
  "Астана": { bus: 150, taxi: 1800, hotelAvg: 21800, hostel: 6500, foodEcon: 10000, foodStd: 16500 },
  // Гостиница 20 900 ₸ (май 2026); автобус 70 ₸; еда заметно дешевле столиц
  "Шымкент": { bus: 70, taxi: 1100, hotelAvg: 20900, hostel: 5000, foodEcon: 8000, foodStd: 13500 },
  // Гостиница 17 600 ₸ (май 2026); автобус 120 ₸ картой с 3.10.2025
  "Караганда": { bus: 120, taxi: 1300, hotelAvg: 17600, hostel: 4000, foodEcon: 8500, foodStd: 14000 },
};

/** Для городов без данных — средние по стране (гостиница ≈27 800 ₸ в мае 2026 по РК) */
export const DEFAULT_COSTS: CityCosts = { bus: 120, taxi: 1300, hotelAvg: 20000, hostel: 4500, foodEcon: 8500, foodStd: 14000 };

export const costsFor = (city: string) => CITY_COSTS[city] || DEFAULT_COSTS;

export const PRICE_UPDATED = "ноябрь 2026";

export const PRICE_SOURCES: { label: string; url: string }[] = [
  { label: "Гостиницы: Алматы 36 456 ₸, Астана 21 752 ₸ за сутки (БНС, окт. 2026 — Rentus)", url: "https://rentus.kz/blog/pochemu-oteli-v-almaty-dorogie/" },
  { label: "Гостиницы подорожали на 40%: Шымкент 20,9 тыс., Караганда 17,6 тыс. ₸ (LS, май 2026)", url: "https://lsm.kz/ceny-v-gostinicah-kazahstana-vyrosli-na-40-za-god" },
  { label: "Цены в кафе, столовых и ресторанах по городам (Zakon.kz, сент. 2026)", url: "https://www.zakon.kz/finansy/6530707-gde-v-kazakhstane-deshevle-vsego-poest-tseny-v-kafe-stolovykh-i-restoranakh.html" },
  { label: "Средний чек в ресторанах Алматы и Астаны (Prodengi)", url: "https://prodengi.kz/post/nazvan-razmer-srednego-ceka-v-barax-i-restoranax-almaty-i-astany" },
  { label: "Алматы — самый дорогой город Казахстана (Numbeo 2026, Newtimes)", url: "https://newtimes.kz/obshchestvo/221068-almaty-priznali-samym-dorogim-gorodom-kazakhstana-po-stoimosti-zhizni" },
  { label: "Проезд в Караганде: 120 ₸ картой (Finratings)", url: "https://finratings.kz/news/7628-proezd-v-avtobusakh-karagandy-podorozhaet-s-3-oktiabria/" },
  { label: "Тарифы на автобус в городах (Казправда)", url: "https://kazpravda.kz/n/skolko-stoit-proezd-v-gorodskih-avtobusah-kazahstana/" },
  { label: "Шымкент: проезд 70 ₸ (Kazinform)", url: "https://www.inform.kz/ru/chto-budet-starifami-naproezd-vavtobusah-shimkenta-c60761" },
  { label: "Астана: проезд 150 ₸ (Digital Business, окт. 2026)", url: "https://digitalbusiness.kz/2026-10-05/astana-povishaet-stoimost-proezda-do-150-tenge-skolko-platyat-za-avtobus-v-stolitsah-mira/amp/" },
  { label: "Кок-Тобе 10 000 ₸, Шымбулак 12 000 ₸ туда-обратно (Digital Business, нояб. 2026)", url: "https://digitalbusiness.kz/2026-11-02/kanatnaya-doroga-v-almati-okazalas-pochti-v-4-raza-dorozhe-chem-v-nyu-yorke-sravnili-tseni/" },
  { label: "Такси в Астане: 1 790–2 050 ₸ по городу (Караван)", url: "https://www.caravan.kz/society/pochemu-kazahstancy-pereplachivajut-za-taksi-hotja-ne-znajut-ob-jetom/" },
  { label: "Средний чек такси по стране (Курсив, 2026)", url: "https://kz.kursiv.media/2026-02-20/fvfv-servisy-taksi-zarabotali-186-1-mlrd-tenge-ceny-na-poezdki-za-god-vyrosli-na-17/" },
  { label: "Цены на билеты в музеи (Kazinform)", url: "https://www.inform.kz/ru/skolko-stoit-bilet-v-muzey-v-gorodah-kazahstana-eef11747" },
];
