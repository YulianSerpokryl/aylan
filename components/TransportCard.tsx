"use client";

import { TransportOption } from "@/data/transportData";
import Icon from "@/components/Icon";

interface TransportCardProps {
  option: TransportOption;
  isSelected?: boolean;
  onSelect?: () => void;
}

export default function TransportCard({ option, isSelected, onSelect }: TransportCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left p-5 rounded-2xl border transition-colors ${
        isSelected ? "bg-sage-light border-forest ring-2 ring-forest/20" : "bg-paper border-sand hover:border-moss"
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className={`p-2.5 rounded-xl ${isSelected ? "bg-forest text-paper" : "bg-sand text-forest"}`}>
          <Icon name={option.type} className="w-5 h-5" />
        </div>
        <div className="text-right">
          <p className="text-xl font-semibold">{option.price.toLocaleString("ru-RU")} ₸</p>
          <p className="text-xs text-muted">за человека, в одну сторону</p>
        </div>
      </div>
      <p className="font-semibold">{option.provider}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted mt-2">
        <span>{option.departureTime} → {option.arrivalTime}</span>
        <span>{option.duration}</span>
        <span>~{option.distanceKm} км</span>
      </div>
      <p className="mt-3 pt-3 border-t border-sand text-xs text-muted">{option.details}</p>
    </button>
  );
}
