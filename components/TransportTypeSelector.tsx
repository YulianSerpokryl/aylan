"use client";

import Icon from "@/components/Icon";

const types = [
  { id: "plane", label: "Самолёт" },
  { id: "train", label: "Поезд" },
  { id: "car", label: "Машина" },
  { id: "bus", label: "Автобус" },
];

export default function TransportTypeSelector({ selected, onChange }: { selected: string; onChange: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {types.map((t) => (
        <button
          type="button"
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm transition-colors ${
            selected === t.id ? "bg-forest border-forest text-paper" : "bg-paper border-sand-dark text-ink hover:border-moss"
          }`}
        >
          <Icon name={t.id} className="w-4 h-4" />
          {t.label}
        </button>
      ))}
    </div>
  );
}
