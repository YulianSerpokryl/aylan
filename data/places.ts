// data/places.ts
// Каталог мест для дорожной карты AYLAN.
// ВАЖНО: цены и рейтинги ориентировочные. Цены сверены по открытым источникам
// в ноябре 2026 г. (список — data/cityCosts.ts → PRICE_SOURCES), рейтинги — средние по 2ГИС / Google.
// Еда: комплексный обед по стране ≈1 500–2 000 ₸ + рост цен в общепите ~13–15% в год,
// поэтому в Астане/Алматы обед дороже, в Шымкенте и Караганде дешевле.

export type PlaceCategory = "sight" | "museum" | "nature" | "fun" | "culture" | "food";

export type Interest = "history" | "nature" | "fun" | "food" | "art";

export interface Place {
  id: string;
  name: string;
  category: PlaceCategory;
  /** Цена на одного человека, ₸. Для еды — средний чек. 0 = бесплатно */
  price: number;
  /** Средняя оценка по отзывам (из 5) */
  rating: number;
  /** Сколько часов занимает посещение */
  hours: number;
  interests: Interest[];
  /** Кратко: что пишут в отзывах */
  reviews: string;
  /** Историческая справка */
  history?: string;
  /** Только для еды: подходит для приёма пищи */
  meals?: ("breakfast" | "lunch" | "dinner")[];
  /** Помечено, если место сгенерировал ИИ и данные не проверены */
  aiGenerated?: boolean;
}

export const CATEGORY_LABEL: Record<PlaceCategory, string> = {
  sight: "Достопримечательность",
  museum: "Музей / выставка",
  nature: "Природа",
  fun: "Развлечения",
  culture: "Театр / культура",
  food: "Еда",
};

export const INTEREST_LABEL: Record<Interest, string> = {
  history: "История",
  nature: "Природа",
  fun: "Развлечения",
  food: "Гастрономия",
  art: "Искусство",
};

export const placesByCity: Record<string, Place[]> = {
  "Астана": [
    { id: "ast-baiterek", name: "Монумент «Байтерек»", category: "sight", price: 2500, rating: 4.7, hours: 1.5, interests: ["history"],
      reviews: "Хвалят панораму города с высоты 97 м; в выходные бывают очереди.",
      history: "Открыт в 2002 году как символ новой столицы. Высота 97 м — в честь 1997 года, когда столицу перенесли в Астану." },
    { id: "ast-museum", name: "Национальный музей Республики Казахстан", category: "museum", price: 2000, rating: 4.8, hours: 3, interests: ["history", "art"],
      reviews: "Один из крупнейших музеев Центральной Азии, особенно хвалят Зал золота. Базовый билет ≈1 000 ₸, с Залом золота дороже.",
      history: "Открыт в 2014 году. Хранит «Золотого человека» и археологические находки сакской эпохи." },
    { id: "ast-hazret", name: "Мечеть «Хазрет Султан»", category: "sight", price: 0, rating: 4.9, hours: 1, interests: ["history", "art"],
      reviews: "Очень красивая архитектура, бесплатный вход; нужна закрытая одежда.",
      history: "Открыта в 2012 году, одна из крупнейших мечетей Центральной Азии." },
    { id: "ast-pyramid", name: "Дворец мира и согласия (Пирамида)", category: "sight", price: 1500, rating: 4.6, hours: 1.5, interests: ["history", "art"],
      reviews: "Интересная экскурсия и необычная архитектура.",
      history: "Построен в 2006 году по проекту Нормана Фостера для Съезда лидеров мировых религий." },
    { id: "ast-nuralem", name: "Музей будущей энергии «Нур Алем» (EXPO)", category: "museum", price: 3000, rating: 4.7, hours: 2.5, interests: ["fun", "art"],
      reviews: "Интерактивные залы, нравится детям и подросткам.",
      history: "Шар-павильон Казахстана на выставке EXPO-2017, посвящённой энергии будущего." },
    { id: "ast-khanshatyr", name: "ТРЦ «Хан Шатыр»", category: "fun", price: 0, rating: 4.5, hours: 2, interests: ["fun"],
      reviews: "Вход бесплатный; пляжный клуб на верхнем этаже платный.",
      history: "Шатёр высотой 150 м, тоже по проекту Нормана Фостера, открыт в 2010 году." },
    { id: "ast-aquarium", name: "Океанариум «Думан»", category: "fun", price: 5000, rating: 4.4, hours: 1.5, interests: ["fun", "nature"],
      reviews: "Туннель с акулами нравится детям, но некоторые считают, что билет дороговат." },
    { id: "ast-opera", name: "«Астана Опера»", category: "culture", price: 6000, rating: 4.9, hours: 3, interests: ["art"],
      reviews: "Роскошный интерьер и сильная труппа; билеты лучше брать заранее.",
      history: "Открыта в 2013 году, один из крупнейших оперных театров в мире." },
    { id: "ast-esil", name: "Набережная Есиля и Водно-зелёный бульвар", category: "nature", price: 0, rating: 4.7, hours: 2, interests: ["nature"],
      reviews: "Лучшее место для вечерней прогулки, красивая подсветка." },
    { id: "ast-atameken", name: "Этно-мемориальный комплекс «Атамекен»", category: "sight", price: 1000, rating: 4.3, hours: 1.5, interests: ["history"],
      reviews: "Карта Казахстана под открытым небом с миниатюрами городов; удобно для знакомства со страной.",
      history: "Комплекс открыт в 2001 году и показывает все регионы страны." },
    { id: "ast-central-park", name: "Центральный парк", category: "nature", price: 0, rating: 4.5, hours: 1.5, interests: ["nature", "fun"],
      reviews: "Аттракционы, прокат, много зелени; летом многолюдно." },

    { id: "ast-food-coffee", name: "Coffee Boom (кофейня)", category: "food", price: 3500, rating: 4.5, hours: 1, interests: ["food"], meals: ["breakfast"],
      reviews: "Сырники и кофе, быстро и стабильно." },
    { id: "ast-food-stolovaya", name: "Столовая (бизнес-ланч)", category: "food", price: 4000, rating: 4.3, hours: 1, interests: ["food"], meals: ["breakfast", "lunch"],
      reviews: "Сытно и дёшево, домашняя кухня." },
    { id: "ast-food-street", name: "Стрит-фуд: самса и шаурма", category: "food", price: 2200, rating: 4.2, hours: 0.5, interests: ["food"], meals: ["lunch", "dinner"],
      reviews: "Самый бюджетный вариант, подходит для перекуса." },
    { id: "ast-food-navat", name: "Чайхана Navat", category: "food", price: 8000, rating: 4.6, hours: 1.5, interests: ["food"], meals: ["lunch", "dinner"],
      reviews: "Плов, лагман, большие порции, восточный интерьер." },
    { id: "ast-food-delpapa", name: "Del Papa (итальянская кухня)", category: "food", price: 11000, rating: 4.6, hours: 1.5, interests: ["food"], meals: ["dinner"],
      reviews: "Паста и пицца, хороший сервис." },
    { id: "ast-food-national", name: "Ресторан казахской кухни (бешбармак, баурсаки)", category: "food", price: 10000, rating: 4.5, hours: 1.5, interests: ["food", "history"], meals: ["lunch", "dinner"],
      reviews: "Здесь стоит попробовать национальные блюда: бешбармак, қуырдақ, баурсаки." },
  ],

  "Алматы": [
    { id: "alm-medeu", name: "Высокогорный каток «Медеу»", category: "nature", price: 0, rating: 4.8, hours: 2, interests: ["nature", "history"],
      reviews: "Горы и свежий воздух; зимой катание платное (около 2500 ₸).",
      history: "Открыт в 1972 году; на нём установлено больше 200 мировых рекордов по конькобежному спорту." },
    { id: "alm-shymbulak", name: "Шымбулак (канатная дорога)", category: "nature", price: 12000, rating: 4.8, hours: 4, interests: ["nature", "fun"],
      reviews: "Виды на высоте 3 200 м; билет туда-обратно по трём канаткам — 12 000 ₸, многие жалуются на цену." },
    { id: "alm-koktobe", name: "Кок-Тобе (канатная дорога)", category: "fun", price: 10000, rating: 4.5, hours: 2.5, interests: ["fun", "nature"],
      reviews: "Панорама города и колесо обозрения; канатка туда-обратно 10 000 ₸ — дорого, но закат того стоит.",
      history: "Канатная дорога работает с 1967 года, наверху стоит телебашня высотой 372 м." },
    { id: "alm-panfilov", name: "Парк 28 панфиловцев и Вознесенский собор", category: "sight", price: 0, rating: 4.8, hours: 1.5, interests: ["history", "art"],
      reviews: "Красивый деревянный собор, тихий парк в центре.",
      history: "Собор построен в 1907 году из дерева и выдержал землетрясение 1911 года." },
    { id: "alm-bazaar", name: "Зелёный базар", category: "food", price: 4000, rating: 4.5, hours: 1.5, interests: ["food", "history"], meals: ["breakfast", "lunch"],
      reviews: "Курт, фрукты, восточные сладости; можно торговаться.",
      history: "Рынок работает с 1875 года (бывшая Никольская ярмарка)." },
    { id: "alm-museum", name: "Центральный государственный музей РК", category: "museum", price: 1000, rating: 4.6, hours: 2.5, interests: ["history"],
      reviews: "Большая коллекция по истории степи и кочевников.",
      history: "Один из старейших музеев Центральной Азии, основан в 1831 году в Оренбурге." },
    { id: "alm-instruments", name: "Музей народных музыкальных инструментов им. Ыхласа", category: "museum", price: 1000, rating: 4.8, hours: 1, interests: ["history", "art"],
      reviews: "Небольшой и уютный музей, можно послушать звучание домбры и кобыза.",
      history: "Находится в деревянном здании 1908 года." },
    { id: "alm-kasteev", name: "Музей искусств им. Кастеева", category: "museum", price: 1500, rating: 4.7, hours: 2, interests: ["art"],
      reviews: "Лучшая коллекция казахстанской живописи." },
    { id: "alm-arbat", name: "Арбат (ул. Жибек Жолы)", category: "sight", price: 0, rating: 4.4, hours: 1, interests: ["art", "fun"],
      reviews: "Уличные музыканты и художники, пешеходная улица." },
    { id: "alm-bao", name: "Большое Алматинское озеро", category: "nature", price: 6000, rating: 4.8, hours: 5, interests: ["nature"],
      reviews: "Бирюзовая вода и горы; цена включает такси и экосбор.",
      history: "Природное озеро на высоте около 2500 м в Иле-Алатауском нацпарке." },
    { id: "alm-charyn", name: "Чарынский каньон (однодневный тур)", category: "nature", price: 22000, rating: 4.9, hours: 10, interests: ["nature"],
      reviews: "Многие называют его «маленьким Гранд-Каньоном»; это целый день в дороге.",
      history: "Возраст каньона около 12 млн лет, длина — 154 км." },
    { id: "alm-opera", name: "Театр оперы и балета им. Абая", category: "culture", price: 5000, rating: 4.8, hours: 3, interests: ["art"],
      reviews: "Классические постановки, исторический зал.",
      history: "Здание открыто в 1941 году." },
    { id: "alm-park-first", name: "Парк Первого Президента", category: "nature", price: 0, rating: 4.7, hours: 1.5, interests: ["nature"],
      reviews: "Фонтаны и вид на горы, удобно для прогулки." },

    { id: "alm-food-coffee", name: "Coffee Boom (кофейня)", category: "food", price: 4000, rating: 4.5, hours: 1, interests: ["food"], meals: ["breakfast"],
      reviews: "Быстрый завтрак и хороший кофе." },
    { id: "alm-food-stolovaya", name: "Столовая (бизнес-ланч)", category: "food", price: 4500, rating: 4.3, hours: 1, interests: ["food"], meals: ["breakfast", "lunch"],
      reviews: "Недорого и сытно." },
    { id: "alm-food-street", name: "Стрит-фуд: самса, чебуреки", category: "food", price: 2500, rating: 4.2, hours: 0.5, interests: ["food"], meals: ["lunch", "dinner"],
      reviews: "Самый бюджетный перекус." },
    { id: "alm-food-navat", name: "Чайхана Navat", category: "food", price: 9000, rating: 4.6, hours: 1.5, interests: ["food"], meals: ["lunch", "dinner"],
      reviews: "Плов и лагман, большие порции." },
    { id: "alm-food-national", name: "Ресторан казахской кухни", category: "food", price: 12000, rating: 4.5, hours: 1.5, interests: ["food", "history"], meals: ["dinner"],
      reviews: "Бешбармак, казы, баурсаки, есть живая домбра." },
  ],

  "Шымкент": [
    { id: "shm-dendro", name: "Дендропарк", category: "nature", price: 500, rating: 4.6, hours: 2, interests: ["nature"],
      reviews: "Огромный и зелёный, хорошо подходит для прогулок." },
    { id: "shm-independence", name: "Парк Независимости", category: "sight", price: 0, rating: 4.6, hours: 1.5, interests: ["history"],
      reviews: "Монументы и фонтаны, вечером подсветка." },
    { id: "shm-museum", name: "Областной историко-краеведческий музей", category: "museum", price: 500, rating: 4.4, hours: 1.5, interests: ["history"],
      reviews: "Находки с городища Сайрам и Великого шёлкового пути.",
      history: "Шымкент лежит на Великом шёлковом пути, а соседнему Сайраму больше 3000 лет." },
    { id: "shm-zoo", name: "Шымкентский зоопарк", category: "fun", price: 1000, rating: 4.3, hours: 2, interests: ["fun", "nature"],
      reviews: "Один из крупнейших в стране; некоторые вольеры старые." },
    { id: "shm-sairam", name: "Поездка в древний Сайрам", category: "sight", price: 3000, rating: 4.6, hours: 4, interests: ["history"],
      reviews: "Мавзолеи и атмосфера старого города; цена — такси туда и обратно.",
      history: "Древний город Испиджаб, родина Ходжи Ахмеда Ясави." },
    { id: "shm-food-shashlyk", name: "Шашлычная (знаменитый шымкентский шашлык)", category: "food", price: 5500, rating: 4.7, hours: 1.5, interests: ["food"], meals: ["lunch", "dinner"],
      reviews: "Говорят, Шымкент — столица шашлыка; стоит попробовать." },
    { id: "shm-food-samsa", name: "Тандырная самса", category: "food", price: 1500, rating: 4.6, hours: 0.5, interests: ["food"], meals: ["breakfast", "lunch"],
      reviews: "Свежая, прямо из тандыра, очень дёшево." },
    { id: "shm-food-stolovaya", name: "Столовая (бизнес-ланч)", category: "food", price: 3000, rating: 4.3, hours: 1, interests: ["food"], meals: ["breakfast", "lunch", "dinner"],
      reviews: "Недорого и сытно." },
  ],

  "Караганда": [
    { id: "kar-karlag", name: "Музей памяти жертв репрессий «Карлаг» (Долинка)", category: "museum", price: 1000, rating: 4.9, hours: 3, interests: ["history"],
      reviews: "Тяжёлая, но очень важная экспозиция, сильная экскурсия.",
      history: "Музей находится в здании управления Карлага — одного из крупнейших лагерей ГУЛАГа (1931–1959)." },
    { id: "kar-park", name: "Центральный парк культуры и отдыха", category: "nature", price: 0, rating: 4.5, hours: 1.5, interests: ["nature", "fun"],
      reviews: "Пруд, аттракционы, прогулки." },
    { id: "kar-museum", name: "Областной историко-краеведческий музей", category: "museum", price: 500, rating: 4.4, hours: 1.5, interests: ["history"],
      reviews: "История шахтёрского края.",
      history: "Караганда выросла в 1930-х годах как центр угольной промышленности." },
    { id: "kar-food-stolovaya", name: "Столовая (бизнес-ланч)", category: "food", price: 3000, rating: 4.3, hours: 1, interests: ["food"], meals: ["breakfast", "lunch", "dinner"],
      reviews: "Сытно и дёшево." },
    { id: "kar-food-coffee", name: "Кофейня (завтрак)", category: "food", price: 2800, rating: 4.4, hours: 1, interests: ["food"], meals: ["breakfast"],
      reviews: "Сырники, каша и кофе." },
    { id: "kar-food-street", name: "Стрит-фуд: самса, лагман навынос", category: "food", price: 1800, rating: 4.3, hours: 0.5, interests: ["food"], meals: ["lunch", "dinner"],
      reviews: "Самый бюджетный перекус." },
    { id: "kar-food-cafe", name: "Кафе национальной кухни", category: "food", price: 5500, rating: 4.4, hours: 1.5, interests: ["food"], meals: ["lunch", "dinner"],
      reviews: "Бешбармак и манты." },
  ],
};

/** Типовые места для городов без каталога (если ИИ недоступен). */
export function genericPlaces(city: string): Place[] {
  const p = city.slice(0, 3).toLowerCase();
  return [
    { id: `${p}-g-museum`, name: `Краеведческий музей (${city})`, category: "museum", price: 500, rating: 4.3, hours: 1.5, interests: ["history"], reviews: "Типовая оценка: в краеведческих музеях обычно недорого и познавательно." },
    { id: `${p}-g-park`, name: "Центральный парк", category: "nature", price: 0, rating: 4.4, hours: 1.5, interests: ["nature", "fun"], reviews: "Типовая оценка: бесплатная прогулка." },
    { id: `${p}-g-square`, name: "Центральная площадь и набережная", category: "sight", price: 0, rating: 4.3, hours: 1, interests: ["history"], reviews: "Типовая оценка." },
    { id: `${p}-g-theatre`, name: "Драматический театр", category: "culture", price: 3000, rating: 4.5, hours: 2.5, interests: ["art"], reviews: "Типовая оценка." },
    { id: `${p}-g-fun`, name: "Развлекательный центр / аттракционы", category: "fun", price: 3000, rating: 4.2, hours: 2, interests: ["fun"], reviews: "Типовая оценка." },
    { id: `${p}-g-stolovaya`, name: "Столовая (бизнес-ланч)", category: "food", price: 3000, rating: 4.3, hours: 1, interests: ["food"], meals: ["breakfast", "lunch", "dinner"], reviews: "Типовая оценка." },
    { id: `${p}-g-cafe`, name: "Кафе национальной кухни", category: "food", price: 5500, rating: 4.4, hours: 1.5, interests: ["food"], meals: ["lunch", "dinner"], reviews: "Типовая оценка." },
    { id: `${p}-g-coffee`, name: "Кофейня", category: "food", price: 2500, rating: 4.3, hours: 1, interests: ["food"], meals: ["breakfast"], reviews: "Типовая оценка." },
  ];
}
