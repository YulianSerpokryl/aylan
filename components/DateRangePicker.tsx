"use client";
import { useState, useRef, useEffect } from "react";
import Icon from "@/components/Icon";

interface DateRangePickerProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
}

const toDate = (s: string) => {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toStr = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const formatDate = (s: string) => {
  const d = toDate(s);
  return d ? new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" }).format(d) : "";
};
const WEEK = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export default function DateRangePicker({ startDate, endDate, onStartDateChange, onEndDateChange }: DateRangePickerProps) {
  const [open, setOpen] = useState<null | "start" | "end">(null);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const pick = (day: number) => {
    const y = month.getFullYear();
    const m = month.getMonth();
    const value = toStr(y, m, day);
    const picked = new Date(y, m, day);
    if (open === "start") {
      onStartDateChange(value);
      const end = toDate(endDate);
      if (end && end < picked) onEndDateChange("");
      setOpen("end");
    } else {
      const start = toDate(startDate);
      if (start && picked < start) return;
      onEndDateChange(value);
      setOpen(null);
    }
  };

  const y = month.getFullYear();
  const m = month.getMonth();
  const first = new Date(y, m, 1).getDay();
  const empty = first === 0 ? 6 : first - 1;
  const last = new Date(y, m + 1, 0).getDate();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = toDate(startDate);
  const end = toDate(endDate);

  const nights = start && end ? Math.round((end.getTime() - start.getTime()) / 86400000) : null;

  const Field = ({ which, label, value }: { which: "start" | "end"; label: string; value: string }) => (
    <button
      type="button"
      onClick={() => setOpen(open === which ? null : which)}
      className={`flex-1 h-14 bg-paper border rounded-xl px-4 flex items-center gap-3 text-left transition-colors ${
        open === which ? "border-forest ring-2 ring-forest/15" : "border-sand-dark hover:border-moss"
      }`}
    >
      <Icon name="calendar" className="w-5 h-5 text-moss shrink-0" />
      <span className="leading-tight">
        <span className="block text-[11px] text-muted">{label}</span>
        <span className={value ? "font-medium" : "text-muted"}>{value || "Дата"}</span>
      </span>
    </button>
  );

  return (
    <div className="relative z-[50]" ref={ref}>
      <label className="block text-xs font-semibold text-muted mb-1.5">
        Даты {nights !== null && <span className="font-normal">· {nights} ноч.</span>}
      </label>
      <div className="flex gap-2">
        <Field which="start" label="Туда" value={formatDate(startDate)} />
        <Field which="end" label="Обратно" value={formatDate(endDate)} />
      </div>

      {open && (
        <div className="absolute top-full mt-2 left-0 z-[120] bg-paper border border-sand-dark rounded-xl shadow-lg p-4 w-72">
          <div className="flex justify-between items-center mb-3">
            <button type="button" className="w-8 h-8 rounded-lg hover:bg-sand" onClick={() => setMonth(new Date(y, m - 1, 1))} aria-label="Предыдущий месяц">‹</button>
            <span className="font-semibold text-sm capitalize">
              {new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" }).format(month)}
            </span>
            <button type="button" className="w-8 h-8 rounded-lg hover:bg-sand" onClick={() => setMonth(new Date(y, m + 1, 1))} aria-label="Следующий месяц">›</button>
          </div>
          <p className="text-xs text-muted mb-2">{open === "start" ? "Выберите дату отъезда" : "Выберите дату возвращения"}</p>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted mb-1">
            {WEEK.map((w) => <span key={w}>{w}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: empty }).map((_, i) => <div key={`e${i}`} />)}
            {Array.from({ length: last }, (_, i) => i + 1).map((d) => {
              const date = new Date(y, m, d);
              const disabled = date < today || (open === "end" && !!start && date < start);
              const isEdge = (start && +date === +start) || (end && +date === +end);
              const inRange = start && end && date > start && date < end;
              return (
                <button
                  type="button"
                  key={d}
                  disabled={disabled}
                  onClick={() => pick(d)}
                  className={`aspect-square rounded-lg text-sm ${
                    disabled ? "text-sand-dark cursor-not-allowed" : isEdge ? "bg-forest text-paper" : inRange ? "bg-sage-light" : "hover:bg-sand"
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
