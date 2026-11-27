"use client";

import Link from "next/link";
import Logo from "@/components/Logo";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";

const navLinks = [
  { name: "Главная", href: "/" },
  { name: "Маршрут", href: "/planner" },
  { name: "Профиль", href: "/profile" },
  { name: "Отзывы", href: "/reviews" },
  { name: "О проекте", href: "/about" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <nav className="sticky top-0 z-50 px-3 pt-3 h-[68px]">
      <div className="max-w-6xl mx-auto h-14 bg-paper/90 backdrop-blur-md border border-ink/5 rounded-full shadow-[0_8px_30px_-12px_rgba(11,18,32,.25)] pl-2 pr-2 md:pr-2.5 flex items-center justify-between">
        <Link href="/" className="flex items-center pl-1" aria-label="AYLAN — на главную">
          <Logo size={46} textClass="text-lg" />
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link key={link.href} href={link.href}
                className={`px-4 py-2 rounded-full text-sm transition-colors ${active ? "bg-ink text-paper" : "text-muted hover:text-ink hover:bg-cream"}`}>
                {link.name}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <Link href="/planner" className="hidden sm:inline-flex items-center gap-2 bg-clay hover:bg-[#d9441d] text-paper text-sm font-semibold px-4 py-2.5 rounded-full transition-colors">
            Собрать поездку
          </Link>
          <button className="md:hidden p-2.5 rounded-full hover:bg-cream" onClick={() => setOpen(!open)} aria-label={open ? "Закрыть меню" : "Открыть меню"}>
            <Icon name={open ? "x" : "menu"} className="w-6 h-6" />
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden max-w-6xl mx-auto mt-2 bg-paper border border-ink/5 rounded-3xl shadow-xl p-2">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}
              className={`block px-4 py-3 rounded-2xl ${pathname === link.href ? "bg-ink text-paper" : "hover:bg-cream"}`}>
              {link.name}
            </Link>
          ))}
          <Link href="/planner" className="block mt-1 px-4 py-3 rounded-2xl bg-clay text-paper font-semibold text-center">Собрать поездку</Link>
        </div>
      )}
    </nav>
  );
}
