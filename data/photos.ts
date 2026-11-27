// data/photos.ts — фотографии с Unsplash (свободная лицензия Unsplash)
const u = (id: string, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

export const PHOTOS = {
  hero: u("1572940734104-684309ed7ac9", 2400), // Большое Алматинское озеро
  charyn: u("1676495093917-a47555d35a33", 2000), // Чарынский каньон на закате
  astanaSunset: u("1703690693312-2c18e6e2631f", 1600),
  steppeRider: u("1562595706-61433957484a", 1600),
};

export const CITY_PHOTOS: Record<string, { src: string; caption: string }> = {
  "Астана": { src: u("1666975823342-3b755b3784d4", 1000), caption: "Байтерек и фонтаны" },
  "Алматы": { src: u("1659651117607-d2b397cf100f", 1000), caption: "Город у подножия Заилийского Алатау" },
  "Шымкент": { src: u("1690269786760-237a7c75d2ca", 1000), caption: "Монумент Независимости" },
  "Караганда": { src: u("1562595706-61433957484a", 1000), caption: "Степи Сарыарки" },
};
