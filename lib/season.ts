// lib/season.ts — сезонные рекомендации для баннера на главной
export interface SeasonPick {
  city: string;
  text: string;
}

export interface Season {
  key: "winter" | "spring" | "summer" | "autumn";
  icon: "snow" | "leaf" | "sun";
  title: string;
  text: string;
  picks: SeasonPick[];
}

export function currentSeason(date = new Date()): Season {
  const m = date.getMonth(); // 0 = январь
  if (m === 11 || m <= 1)
    return {
      key: "winter", icon: "snow",
      title: "Зима — время гор и катков",
      text: "В Алматы открыт сезон на Шымбулаке и Медеу, а в Астане можно греться в музеях и под шатром Хан Шатыра.",
      picks: [
        { city: "Алматы", text: "Шымбулак и каток Медеу" },
        { city: "Астана", text: "Музеи, опера, Хан Шатыр" },
      ],
    };
  if (m <= 4)
    return {
      key: "spring", icon: "leaf",
      title: "Весна — степь цветёт",
      text: "Самое время для юга: тюльпаны, мягкая погода и каньоны, пока не наступила жара.",
      picks: [
        { city: "Шымкент", text: "Дендропарк и древний Сайрам" },
        { city: "Алматы", text: "Чарынский каньон до жары" },
      ],
    };
  if (m <= 7)
    return {
      key: "summer", icon: "sun",
      title: "Лето — к горным озёрам и на набережные",
      text: "Большое Алматинское озеро, вечерние прогулки вдоль Есиля и долгие светлые вечера.",
      picks: [
        { city: "Алматы", text: "БАО и Кок-Тобе на закате" },
        { city: "Астана", text: "Набережная Есиля и парки" },
      ],
    };
  return {
    key: "autumn", icon: "leaf",
    title: "Осень — сезон яблок и тёплого юга",
    text: "Алматы в жёлтой листве и с базарами, полными фруктов, а на юге ещё тепло.",
    picks: [
      { city: "Алматы", text: "Зелёный базар и Кок-Тобе" },
      { city: "Шымкент", text: "Тёплая осень, шашлык и Сайрам" },
    ],
  };
}
