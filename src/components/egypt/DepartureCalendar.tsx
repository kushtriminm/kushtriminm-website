"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthName, weekdaysShort, type Departure, type Labels, type Lang } from "./shared";

// A month calendar where only the days with a charter flight can be tapped.
export default function DepartureCalendar({
  departures,
  selected,
  onPick,
  lang,
  t,
}: {
  departures: Departure[];
  selected: string;
  onPick: (d: Departure) => void;
  lang: Lang;
  t: Labels;
}) {
  const byDate = useMemo(() => new Map(departures.map((d) => [d.date, d])), [departures]);
  const first = departures[0]?.date ?? "";
  const last = departures[departures.length - 1]?.date ?? "";
  const [month, setMonth] = useState((selected || first).slice(0, 7)); // "YYYY-MM"

  if (!first) return null;

  const [y, m] = month.split("-").map(Number);
  const monthStart = `${month}-01`;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Monday first
  const cells: (string | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  ];

  const shift = (n: number) => {
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setMonth(d.toISOString().slice(0, 7));
  };
  const canPrev = month > first.slice(0, 7);
  const canNext = month < last.slice(0, 7);

  return (
    <div className="rounded-2xl border border-white/10 bg-black/40 p-3 sm:p-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => shift(-1)}
          disabled={!canPrev}
          aria-label={t.prevMonth}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 transition hover:bg-white/10 disabled:opacity-25"
        >
          <ChevronLeft size={18} />
        </button>
        <p className="text-base font-extrabold capitalize">{monthName(monthStart, lang)}</p>
        <button
          type="button"
          onClick={() => shift(1)}
          disabled={!canNext}
          aria-label={t.nextMonth}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 transition hover:bg-white/10 disabled:opacity-25"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wide text-gray-500 sm:gap-1.5">
        {weekdaysShort[lang].map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>

      <div className="mt-1.5 grid grid-cols-7 gap-1 sm:gap-1.5">
        {cells.map((iso, i) => {
          if (!iso) return <span key={`b${i}`} />;
          const dep = byDate.get(iso);
          const num = Number(iso.slice(8));
          if (!dep) {
            return (
              <span key={iso} className="flex aspect-square items-center justify-center rounded-xl text-sm text-gray-600">
                {num}
              </span>
            );
          }
          const on = iso === selected;
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onPick(dep)}
              aria-pressed={on}
              aria-label={`${num} ${monthName(monthStart, lang)}`}
              className={`relative flex aspect-square min-h-[40px] items-center justify-center rounded-xl text-sm font-extrabold transition ${
                on ? "bg-red-600 text-white shadow-lg shadow-red-900/40" : "border border-red-500/60 bg-red-600/10 text-white hover:bg-red-600/30"
              }`}
            >
              {num}
              {dep.seats === "last_seats" && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-400" />}
            </button>
          );
        })}
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-red-500/60 bg-red-600/10" /> {t.calendarHint}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> {t.legendLast}
        </span>
      </p>
    </div>
  );
}
