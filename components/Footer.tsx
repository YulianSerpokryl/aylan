import Link from "next/link";
import Logo from "@/components/Logo";

export default function Footer() {
  return (
    <footer className="bg-night text-paper mt-24">
      <div className="max-w-6xl mx-auto px-4 md:px-6 pt-16 pb-10">
        <p className="font-serif text-4xl md:text-6xl font-semibold leading-[1.05] max-w-3xl">
          Казахстан большой. <span className="text-sage">Бюджет — нет.</span>
        </p>
        <div className="mt-12 grid gap-8 md:grid-cols-3 text-sm">
          <div className="space-y-3 text-paper/60">
            <Logo size={84} variant="dark" textClass="text-2xl" />
            <p>Бюджет, маршрут по дням и контроль трат в поездках по Казахстану.</p>
          </div>
          <div className="flex flex-col gap-2 text-paper/60">
            <Link href="/planner" className="hover:text-paper">Маршрут и бюджет</Link>
            <Link href="/#search" className="hover:text-paper">Билеты и жильё</Link>
            <Link href="/profile" className="hover:text-paper">Мои поездки</Link>
            <Link href="/reviews" className="hover:text-paper">Отзывы</Link>
          </div>
          <div className="text-paper/60 space-y-2">
            <p>Цены и рейтинги ориентировочные: уточняйте их перед поездкой.</p>
            <p>Фото: Unsplash (свободная лицензия).</p>
          </div>
        </div>
        <div className="mt-12 pt-6 border-t border-paper/10 text-xs text-paper/40">© {new Date().getFullYear()} AYLAN</div>
      </div>
    </footer>
  );
}
