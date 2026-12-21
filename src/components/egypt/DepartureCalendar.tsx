"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthName, weekdaysShort, type Departure, type Labels, type Lang } from "./shared";

// A light month calendar (it sits in a white pop-up). Only the days with a charter flight can be tapped.
export default function DepartureCalendar({
  departures,
  selected,
  onPick,
  lang,
  t,
}: {
  departures: Departure[]; // only the days that have a flight for the chosen number of nights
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

  const shift = (n: number) => setMonth(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7));
  const canPrev = month > first.slice(0, 7);
  const canNext = month < last.slice(0, 7);
  const nav =
    "flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-30";

  return (
    <div>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => shift(-1)} disabled={!canPrev} aria-label={t.prevMonth} className={nav}>
          <ChevronLeft size={18} />
        </button>
        <p className="text-sm font-extrabold capitalize text-neutral-900">{monthName(monthStart, lang)}</p>
        <button type="button" onClick={() => shift(1)} disabled={!canNext} aria-label={t.nextMonth} className={nav}>
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wide text-neutral-400">
        {weekdaysShort[lang].map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>

      <div className="mt-1.5 grid grid-cols-7 gap-1">
        {cells.map((iso, i) => {
          if (!iso) return <span key={`b${i}`} />;
          const dep = byDate.get(iso);
          const num = Number(iso.slice(8));
          if (!dep) {
            return (
              <span key={iso} className="flex aspect-square items-center justify-center rounded-xl text-sm text-neutral-300">
                {num}
              </span>
            );
          }
          const on = iso === selected;
          const few = dep.seats === "last_seats";
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onPick(dep)}
              aria-pressed={on}
              aria-label={`${num} ${monthName(monthStart, lang)}`}
              className={`flex aspect-square min-h-[38px] items-center justify-center rounded-xl text-sm font-extrabold transition ${
                on
                  ? "bg-red-600 text-white"
                  : few
                    ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                    : "bg-red-50 text-red-700 hover:bg-red-100"
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-neutral-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-amber-100" /> {t.legendLast}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-neutral-100" /> {t.legendNoCharter}
        </span>
      </p>
    </div>
  );
}
