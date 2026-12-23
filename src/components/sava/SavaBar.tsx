"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Loader2, Plane, Search } from "lucide-react";
import { Counter, Panel, Pill } from "@/components/egypt/SearchBar";
import { monthName, weekdaysShort, show, day } from "@/components/egypt/shared";
import { FROMS, type Dest, type From, words } from "./savaText";

type Open = null | "from" | "dest" | "date" | "nights" | "trav";
type T = (typeof words)["sq"];

const subs: Record<Dest, { sq: string; en: string }> = {
  antalya: { sq: "Antalya, Belek, Kemer, Side, Alanya", en: "Antalya, Belek, Kemer, Side, Alanya" },
  bodrum: { sq: "Bodrum dhe Deti Egje", en: "Bodrum and the Aegean coast" },
};

// A light month calendar (it sits in a white pop-up). Only the days with a flight can be tapped.
function Calendar({ dates, selected, onPick, lang, t }: { dates: string[]; selected: string; onPick: (iso: string) => void; lang: "sq" | "en"; t: T }) {
  const available = useMemo(() => new Set(dates), [dates]);
  const first = dates[0] ?? "";
  const last = dates[dates.length - 1] ?? "";
  const [month, setMonth] = useState((selected || first).slice(0, 7));
  if (!first) return null;

  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  ];
  const shift = (n: number) => setMonth(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7));
  const nav = "flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-30";

  return (
    <div>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => shift(-1)} disabled={month <= first.slice(0, 7)} aria-label={t.prev} className={nav}>
          <ChevronLeft size={18} />
        </button>
        <p className="text-sm font-extrabold capitalize text-neutral-900">{monthName(`${month}-01`, lang)}</p>
        <button type="button" onClick={() => shift(1)} disabled={month >= last.slice(0, 7)} aria-label={t.next} className={nav}>
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wide text-neutral-400">
        {weekdaysShort[lang].map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1">
        {cells.map((iso, i) =>
          !iso ? (
            <span key={`b${i}`} />
          ) : available.has(iso) ? (
            <button
              key={iso}
              type="button"
              onClick={() => onPick(iso)}
              aria-pressed={iso === selected}
              className={`flex aspect-square min-h-[40px] items-center justify-center rounded-xl text-sm font-extrabold transition ${
                iso === selected ? "bg-red-600 text-white" : "bg-red-50 text-red-700 hover:bg-red-100"
              }`}
            >
              {Number(iso.slice(8))}
            </button>
          ) : (
            <span key={iso} className="flex aspect-square items-center justify-center rounded-xl text-sm text-neutral-300">
              {Number(iso.slice(8))}
            </span>
          ),
        )}
      </div>
    </div>
  );
}

export default function SavaBar({
  t,
  lang,
  from,
  onFrom,
  dest,
  onDest,
  dates,
  datesErr,
  date,
  onDate,
  nightsList,
  nightsBusy,
  nights,
  onNights,
  adults,
  onAdults,
  kids,
  onKids,
  loading,
  error,
  onSearch,
}: {
  t: T;
  lang: "sq" | "en";
  from: From;
  onFrom: (f: From) => void;
  dest: Dest;
  onDest: (d: Dest) => void;
  dates: string[] | null;
  datesErr: boolean;
  date: string;
  onDate: (iso: string) => void;
  nightsList: number[];
  nightsBusy: boolean;
  nights: number;
  onNights: (n: number) => void;
  adults: number;
  onAdults: (n: number) => void;
  kids: number[];
  onKids: (k: number[]) => void;
  loading: boolean;
  error: string;
  onSearch: () => void;
}) {
  const [open, setOpen] = useState<Open>(null);
  const box = useRef<HTMLDivElement>(null);

  // Click outside, or Escape, closes the pop-up.
  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(null);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, []);

  const toggle = (k: Exclude<Open, null>) => setOpen((o) => (o === k ? null : k));
  const ready = !!date && nights > 0;
  const back = ready ? day(date, nights) : "";
  const travText =
    `${adults} ${adults === 1 ? t.adultOne : t.adultMany}` + (kids.length > 0 ? `, ${kids.length} ${t.childOne}` : "");
  const setKidCount = (n: number) => onKids(Array.from({ length: n }, (_, i) => kids[i] ?? 6));

  return (
    <div ref={box} className="rounded-[28px] bg-white p-3 text-neutral-900 shadow-2xl shadow-black/40 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-4 py-2 text-sm font-extrabold text-white">
          <Plane size={15} /> {t.chip}
        </p>
        <span className="text-sm font-bold text-neutral-600 sm:hidden">{t.froms[from]}</span>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[0.9fr_1.3fr_1.15fr_0.9fr_1.2fr_auto]">
        <Pill className="col-span-2 sm:col-span-1" label={t.fromLabel} value={t.froms[from]} open={open === "from"} onToggle={() => toggle("from")}>
          <Panel onClose={() => setOpen(null)}>
            <ul className="space-y-1">
              {FROMS.map((f) => (
                <li key={f}>
                  <button
                    type="button"
                    onClick={() => {
                      onFrom(f);
                      setOpen(null);
                    }}
                    className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm font-extrabold transition hover:bg-neutral-100 ${f === from ? "bg-neutral-100" : ""}`}
                  >
                    {t.froms[f]}
                    {f === from && <Check size={16} className="shrink-0 text-red-600" />}
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        </Pill>

        <Pill className="col-span-2 sm:col-span-1" label={t.destLabel} value={t.dest[dest]} open={open === "dest"} onToggle={() => toggle("dest")}>
          <Panel wide onClose={() => setOpen(null)}>
            <ul className="space-y-1">
              {(["antalya", "bodrum"] as Dest[]).map((d) => (
                <li key={d}>
                  <button
                    type="button"
                    onClick={() => {
                      onDest(d);
                      setOpen(null);
                    }}
                    className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-neutral-100 ${d === dest ? "bg-neutral-100" : ""}`}
                  >
                    <span>
                      <span className="block text-sm font-extrabold">{t.dest[d]}</span>
                      <span className="block text-xs text-neutral-500">{subs[d][lang]}</span>
                    </span>
                    {d === dest && <Check size={16} className="shrink-0 text-red-600" />}
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        </Pill>

        <Pill
          className="col-span-1"
          label={t.depLabel}
          value={dates === null && !datesErr ? "..." : date ? show(date) : t.pickDay}
          open={open === "date"}
          onToggle={() => toggle("date")}
        >
          <Panel wide onClose={() => setOpen(null)}>
            {dates === null && !datesErr && (
              <p className="flex items-center gap-2 text-sm text-neutral-500">
                <Loader2 size={16} className="animate-spin" /> {t.loadingDates}
              </p>
            )}
            {datesErr && <p role="alert" className="text-sm font-semibold text-red-600">{t.errDates}</p>}
            {dates && dates.length === 0 && <p className="text-sm text-neutral-600">{t.noDates}</p>}
            {dates && dates.length > 0 && (
              <>
                <Calendar key={`${from}${dest}`} dates={dates} selected={date} onPick={onDate} lang={lang} t={t} />
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-neutral-200 pt-3">
                  <p className="text-sm font-extrabold leading-tight">
                    {ready ? (
                      <>
                        {show(date).slice(0, 5)} → {show(back).slice(0, 5)}
                        <span className="block text-xs font-medium text-neutral-500">{nights} {t.nightsLabel}</span>
                      </>
                    ) : (
                      t.pickDay
                    )}
                  </p>
                  <button type="button" onClick={() => setOpen(null)} className="min-h-[44px] rounded-full bg-red-600 px-6 text-sm font-bold text-white transition hover:bg-red-700">
                    {t.done}
                  </button>
                </div>
              </>
            )}
          </Panel>
        </Pill>

        <Pill className="col-span-1" label={t.nights} value={nights ? `${nights} ${t.nightsLabel}` : "-"} open={open === "nights"} onToggle={() => toggle("nights")}>
          <Panel onClose={() => setOpen(null)}>
            {nightsList.length === 0 ? (
              <p className="text-sm text-neutral-600">{!date ? t.pickDay : nightsBusy ? t.nightsLoading : t.nightsNone}</p>
            ) : (
              <ul className="max-h-72 space-y-0.5 overflow-y-auto">
                {nightsList.map((n) => (
                  <li key={n}>
                    <button
                      type="button"
                      onClick={() => {
                        onNights(n);
                        setOpen(null);
                      }}
                      className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3 text-left text-sm font-bold transition hover:bg-neutral-100 ${n === nights ? "bg-neutral-100" : ""}`}
                    >
                      {n} {t.nightsLabel}
                      {n === nights && <Check size={16} className="text-red-600" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </Pill>

        <Pill className="col-span-2 sm:col-span-1" label={t.travellersLabel} value={travText} open={open === "trav"} onToggle={() => toggle("trav")}>
          <Panel wide right onClose={() => setOpen(null)}>
            <div className="space-y-3">
              <div>
                <Counter label={t.adults} value={adults} min={1} max={6} onChange={onAdults} />
                <Counter label={t.children} value={kids.length} min={0} max={4} onChange={setKidCount} />
                {kids.length > 0 && <p className="mt-2 text-[11px] text-neutral-500">{t.ageHint}</p>}
                {kids.length > 0 && (
                  <div className="mt-1 grid grid-cols-3 gap-2">
                    {kids.map((age, k) => (
                      <label key={k} className="block text-[10px] font-bold uppercase tracking-wide text-neutral-500">
                        {t.age} {k + 1}
                        <select
                          value={age}
                          onChange={(e) => onKids(kids.map((a, j) => (j === k ? Number(e.target.value) : a)))}
                          className="mt-1 min-h-[42px] w-full rounded-xl border border-neutral-300 bg-white px-2 text-sm font-semibold normal-case text-neutral-900"
                        >
                          {Array.from({ length: 18 }, (_, n) => (
                            <option key={n} value={n}>{n} {t.years}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <button type="button" onClick={() => setOpen(null)} className="min-h-[44px] w-full rounded-full bg-red-600 text-sm font-bold text-white transition hover:bg-red-700">
                {t.done}
              </button>
            </div>
          </Panel>
        </Pill>

        <button
          type="button"
          onClick={() => {
            setOpen(null);
            onSearch();
          }}
          disabled={loading || !ready}
          className="col-span-2 flex min-h-[64px] items-center justify-center gap-2 rounded-2xl bg-red-600 px-7 text-base font-extrabold text-white transition hover:bg-red-700 disabled:opacity-50 lg:col-span-1"
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
          {loading ? t.searching : t.searchBtn}
        </button>
      </div>

      {error && <p role="alert" className="mt-3 px-1 text-sm font-semibold text-red-600">{error}</p>}
    </div>
  );
}
