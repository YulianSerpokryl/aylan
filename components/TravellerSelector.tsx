"use client";

import { useState, useRef, useEffect } from "react";
import Icon from "@/components/Icon";

export interface TravellerValues {
  adults: number;
  children: number;
  infants: number;
}

interface TravellerSelectorProps {
  count: TravellerValues;
  onChange: (values: TravellerValues) => void;
}

export default function TravellerSelector({ count, onChange }: TravellerSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const update = (type: keyof TravellerValues, delta: number) => {
    const min = type === "adults" ? 1 : 0;
    onChange({ ...count, [type]: Math.min(9, Math.max(min, count[type] + delta)) });
  };

  const total = count.adults + count.children + count.infants;

  return (
    <div className="relative z-[55]" ref={wrapperRef}>
      <label className="block text-xs font-semibold text-muted mb-1.5">Путешественники</label>
      <button
        type="button"
        className={`w-full h-14 bg-paper border rounded-xl px-4 flex items-center gap-3 transition-colors ${
          isOpen ? "border-forest ring-2 ring-forest/15" : "border-sand-dark hover:border-moss"
        }`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <Icon name="users" className="w-5 h-5 text-moss" />
        <span className="font-medium flex-1 text-left">{total} чел.</span>
        <Icon name="chevron" className={`w-4 h-4 text-muted transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 z-[100] mt-2 w-72 bg-paper border border-sand-dark rounded-xl shadow-lg p-5 space-y-4">
          <Row label="Взрослые" hint="от 12 лет" val={count.adults} min={1} onMinus={() => update("adults", -1)} onPlus={() => update("adults", 1)} />
          <Row label="Дети" hint="2–11 лет" val={count.children} min={0} onMinus={() => update("children", -1)} onPlus={() => update("children", 1)} />
          <Row label="Младенцы" hint="до 2 лет, бесплатно" val={count.infants} min={0} onMinus={() => update("infants", -1)} onPlus={() => update("infants", 1)} />
          <button type="button" onClick={() => setIsOpen(false)} className="w-full py-2.5 bg-forest hover:bg-forest-dark text-paper rounded-lg text-sm font-semibold">
            Готово
          </button>
        </div>
      )}
    </div>
  );
}

function Row({ label, hint, val, min, onMinus, onPlus }: { label: string; hint: string; val: number; min: number; onMinus: () => void; onPlus: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <div className="flex items-center gap-3">
        <button type="button" onClick={onMinus} disabled={val <= min}
          className="w-8 h-8 rounded-lg border border-sand-dark flex items-center justify-center disabled:opacity-40 hover:bg-sand">−</button>
        <span className="w-5 text-center font-semibold">{val}</span>
        <button type="button" onClick={onPlus}
          className="w-8 h-8 rounded-lg border border-sand-dark flex items-center justify-center hover:bg-sand">+</button>
      </div>
    </div>
  );
}
