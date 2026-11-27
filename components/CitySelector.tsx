"use client";

import { useState, useRef, useEffect } from "react";
import Icon from "@/components/Icon";

export const KZ_CITIES = [
  "Астана",
  "Алматы",
  "Шымкент",
  "Караганда",
  "Актобе",
  "Тараз",
  "Павлодар",
  "Усть-Каменогорск (Оскемен)",
  "Костанай",
  "Кызылорда",
];

interface CitySelectorProps {
  label: string;
  value: string;
  onChange: (city: string) => void;
  placeholder?: string;
  exclude?: string;
}

export default function CitySelector({ label, value, onChange, placeholder, exclude }: CitySelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);

  const filteredCities = KZ_CITIES.filter(
    (city) => city.toLowerCase().includes(search.toLowerCase()) && city !== exclude,
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative z-[60]" ref={wrapperRef}>
      <label className="block text-xs font-semibold text-muted mb-1.5">{label}</label>
      <button
        type="button"
        className={`w-full h-14 bg-paper border rounded-xl px-4 flex items-center gap-3 text-left transition-colors ${
          isOpen ? "border-forest ring-2 ring-forest/15" : "border-sand-dark hover:border-moss"
        }`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <Icon name="pin" className="w-5 h-5 text-moss shrink-0" />
        <span className={`truncate flex-1 ${value ? "text-ink font-medium" : "text-muted"}`}>
          {value || placeholder || "Выберите город"}
        </span>
        <Icon name="chevron" className={`w-4 h-4 text-muted transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-[100] w-full min-w-[220px] mt-2 bg-paper border border-sand-dark rounded-xl shadow-lg overflow-hidden">
          <div className="p-2 border-b border-sand">
            <input
              type="text"
              className="w-full bg-cream rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-forest/20 placeholder-muted"
              placeholder="Поиск города..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>
          <div className="max-h-60 overflow-y-auto py-1">
            {filteredCities.length > 0 ? (
              filteredCities.map((city) => (
                <button
                  type="button"
                  key={city}
                  className="w-full px-4 py-2.5 hover:bg-sand/60 text-left text-sm flex items-center justify-between"
                  onClick={() => {
                    onChange(city);
                    setIsOpen(false);
                    setSearch("");
                  }}
                >
                  <span>{city}</span>
                  {value === city && <Icon name="check" className="w-4 h-4 text-forest" />}
                </button>
              ))
            ) : (
              <p className="px-4 py-6 text-center text-muted text-sm">Город не найден</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
