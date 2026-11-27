import Link from "next/link";
import Icon from "@/components/Icon";
import { PHOTOS } from "@/data/photos";

const blocks = [
  { icon: "wallet", title: "Бюджет, а не просто цены", text: "Сначала AYLAN делит вашу сумму на жильё, еду, развлечения, транспорт и резерв, и только потом подбирает места под эти лимиты." },
  { icon: "star", title: "Места по отзывам, цене и истории", text: "У каждой точки маршрута есть объяснение: оценка по отзывам, доля в бюджете и короткая историческая справка." },
  { icon: "route", title: "Дорожная карта по дням", text: "Готовое расписание: завтрак, музеи, обед, прогулка, ужин, театр. Его можно распечатать или сохранить в PDF." },
  { icon: "check", title: "План и факт", text: "В поездке вписываете реальные траты, а AYLAN считает отклонение, прогноз итога и предлагает, чем заменить дорогие точки." },
];

export default function AboutPage() {
  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 pb-10 pt-8 space-y-16">
      <section className="relative rounded-[32px] overflow-hidden bg-night text-paper min-h-[460px] flex items-end">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PHOTOS.astanaSunset} alt="Астана на закате" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-night via-night/40 to-night/10" />
        <div className="relative p-6 md:p-12 max-w-3xl space-y-5">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-sage">О проекте</p>
          <h1 className="font-serif text-4xl md:text-6xl font-semibold leading-[1.02]">Поездка, в которой деньги не кончаются на второй день</h1>
          <p className="text-lg text-paper/75">
            AYLAN — ИИ-планировщик поездок по Казахстану. Подходит и для выходных в соседнем городе, и для недели в горах.
          </p>
          <Link href="/planner" className="inline-flex items-center gap-2 bg-clay hover:bg-[#d9441d] text-paper px-6 py-3.5 rounded-full font-semibold">
            Попробовать <Icon name="arrow" className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        {blocks.map((b) => (
          <div key={b.title} className="bg-paper border border-sand rounded-[28px] p-7">
            <span className="w-11 h-11 rounded-full bg-sage-light text-moss flex items-center justify-center mb-5"><Icon name={b.icon} className="w-5 h-5" /></span>
            <h2 className="font-serif text-xl font-semibold mb-2">{b.title}</h2>
            <p className="text-muted leading-relaxed">{b.text}</p>
          </div>
        ))}
      </section>

      <section className="bg-night text-paper rounded-[32px] p-7 md:p-12 grid md:grid-cols-[1fr_1.2fr] gap-8">
        <h2 className="font-serif text-3xl md:text-4xl font-semibold leading-tight">Как устроен <span className="text-sage">ИИ-помощник</span></h2>
        <div className="space-y-4 text-paper/75 leading-relaxed">
          <p>
            Языковая модель (через Groq) выбирает места и объясняет выбор, но только из каталога AYLAN. Все цены считает сам сервис,
            и он же проверяет, что маршрут укладывается в бюджет. Если вариант ИИ не проходит проверку или ИИ недоступен,
            маршрут собирает собственный алгоритм AYLAN по тем же правилам.
          </p>
          <p className="text-sm text-paper/50">
            Цены и рейтинги ориентировочные, собраны по открытым источникам. Места, которые предложил ИИ, помечены как «не проверено». Фото — Unsplash.
          </p>
        </div>
      </section>
    </main>
  );
}
