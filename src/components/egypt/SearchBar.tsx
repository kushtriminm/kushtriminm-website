"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, Loader2, Minus, Plane, Plus, Search, X } from "lucide-react";
import DepartureCalendar from "./DepartureCalendar";
import { supabase } from "@/lib/supabase";
import { day, regionOfCity, regions, show, weekday, type Departure, type HotelOption, type Labels, type Lang, type RoomIn } from "./shared";

type Open = null | "dest" | "date" | "nights" | "trav";

const NIGHTS = Array.from({ length: 13 }, (_, i) => i + 3); // 3 to 15

// A white pop-up. On a phone it is a sheet from the bottom of the screen (easy to reach with a thumb);
// on a large screen it drops down under its pill.
export function Panel({ children, wide, right, onClose }: { children: ReactNode; wide?: boolean; right?: boolean; onClose: () => void }) {
  return (
    <>
      <div aria-hidden="true" onClick={onClose} className="fixed inset-0 z-[60] bg-black/60 lg:hidden" />
      <div
        role="dialog"
        className={`fixed inset-x-0 bottom-0 z-[70] max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 text-neutral-900 shadow-2xl lg:absolute lg:inset-x-auto lg:bottom-auto lg:top-full lg:z-40 lg:mt-2 lg:max-h-none lg:overflow-visible lg:rounded-2xl lg:p-4 lg:ring-1 lg:ring-black/10 ${
          right ? "lg:right-0 lg:left-auto" : "lg:left-0"
        } ${wide ? "lg:w-[22rem]" : "lg:w-72"}`}
      >
        <div className="mb-3 flex justify-end lg:hidden">
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-neutral-700">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </>
  );
}

export function Pill({
  label,
  value,
  open,
  onToggle,
  children,
  fixed,
  className = "",
}: {
  label: string;
  value: string;
  open?: boolean;
  onToggle?: () => void;
  children?: ReactNode;
  fixed?: boolean;
  className?: string;
}) {
  const inner = (
    <>
      <span className="block text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">{label}</span>
      <span className="mt-0.5 flex items-center justify-between gap-2 text-[15px] font-extrabold leading-tight text-neutral-900">
        <span className="truncate">{value}</span>
        {!fixed && <ChevronDown size={16} className={`shrink-0 text-red-600 transition ${open ? "rotate-180" : ""}`} />}
      </span>
    </>
  );
  return (
    <div className={`relative ${className}`}>
      {fixed ? (
        <div className="min-h-[64px] rounded-2xl bg-neutral-100 px-4 py-3">{inner}</div>
      ) : (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className={`min-h-[64px] w-full rounded-2xl border px-4 py-3 text-left transition ${
            open ? "border-neutral-900 bg-white" : "border-transparent bg-neutral-100 hover:bg-neutral-200/70"
          }`}
        >
          {inner}
        </button>
      )}
      {open && children}
    </div>
  );
}

export function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const btn =
    "flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 text-neutral-800 transition hover:bg-neutral-100 disabled:opacity-30";
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-sm font-bold">{label}</span>
      <span className="flex items-center gap-3">
        <button type="button" aria-label={`${label} -`} className={btn} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus size={15} />
        </button>
        <span className="w-5 text-center text-base font-extrabold">{value}</span>
        <button type="button" aria-label={`${label} +`} className={btn} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus size={15} />
        </button>
      </span>
    </div>
  );
}

export default function SearchBar({
  t,
  lang,
  regionId,
  onRegion,
  pick,
  onHotel,
  departures,
  depError,
  date,
  nights,
  rooms,
  onDate,
  onNights,
  onRooms,
  loading,
  error,
  onSearch,
}: {
  t: Labels;
  lang: Lang;
  regionId: string;
  onRegion: (id: string) => void;
  pick: HotelOption | null;
  onHotel: (h: HotelOption | null) => void;
  departures: Departure[] | null;
  depError: boolean;
  date: string;
  nights: number;
  rooms: RoomIn[];
  onDate: (d: Departure) => void;
  onNights: (n: number) => void;
  onRooms: (r: RoomIn[]) => void;
  loading: boolean;
  error: string;
  onSearch: () => void;
}) {
  const [open, setOpen] = useState<Open>(null);
  const box = useRef<HTMLDivElement>(null);

  // The hotels of the catalogue (4 and 5 stars, charter areas), loaded once when the destination box is first opened.
  const [hotels, setHotels] = useState<HotelOption[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    if (open !== "dest" || hotels) return;
    let alive = true;
    supabase
      .from("etc_hotels")
      .select("id,name,stars,city:data->address->city->name->>en")
      .gte("stars", 4)
      .limit(1000)
      .then(({ data }) => {
        if (!alive) return;
        setHotels(((data ?? []) as unknown as HotelOption[]).filter((h) => regionOfCity(h.city)));
      });
    return () => {
      alive = false;
    };
  }, [open, hotels]);
  const plainText = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const query = plainText(q.trim());
  const foundHotels = useMemo(
    () => (query.length < 2 || !hotels ? [] : hotels.filter((h) => plainText(h.name).includes(query)).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 8)),
    [hotels, query],
  );
  const foundRegions = regions.filter((r) => query.length >= 1 && plainText(`${r.sq} ${r.en} ${r.sub.sq} ${r.sub.en}`).includes(query));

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

  const region = regions.find((r) => r.id === regionId) ?? regions[0];
  const deps = departures ?? [];
  const toggle = (k: Exclude<Open, null>) => setOpen((o) => (o === k ? null : k));

  const unionNights = useMemo(
    () => Array.from(new Set(deps.flatMap((d) => d.stays.filter((s) => s.seats !== "sold_out").map((s) => s.nights)))).sort((a, b) => a - b),
    [deps],
  );
  const validDeps = useMemo(
    () => deps.filter((d) => d.stays.some((s) => s.nights === nights && s.seats !== "sold_out")),
    [deps, nights],
  );
  const picked = deps.find((d) => d.date === date) ?? null;
  const pickedNights = picked ? picked.stays.filter((s) => s.seats !== "sold_out").map((s) => s.nights) : unionNights;

  const people = rooms.reduce((n, r) => n + r.adults + r.childAges.length, 0);
  const adults = rooms.reduce((n, r) => n + r.adults, 0);
  const kids = people - adults;
  const travText =
    `${adults} ${adults === 1 ? t.adultLower : t.adultsLower}` +
    (kids > 0 ? `, ${kids} ${t.childLower}` : "") +
    (rooms.length > 1 ? `, ${rooms.length} ${t.roomsLower}` : "");

  const setRoom = (i: number, patch: Partial<RoomIn>) => onRooms(rooms.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const setChildren = (i: number, n: number) =>
    onRooms(rooms.map((r, j) => (j === i ? { ...r, childAges: Array.from({ length: n }, (_, k) => r.childAges[k] ?? 6) } : r)));

  const ready = !!date && nights > 0;
  const back = ready ? day(date, nights) : "";

  return (
    <div ref={box} className="rounded-[28px] bg-white p-3 text-neutral-900 shadow-2xl shadow-black/40 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-4 py-2 text-sm font-extrabold text-white">
          <Plane size={15} /> {t.chip}
        </p>
        <span className="text-sm font-bold text-neutral-600 sm:hidden">{t.fromValue}</span>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[0.9fr_1.4fr_1.15fr_0.9fr_1.2fr_auto]">
        <Pill label={t.fromLabel} value={t.fromValue} fixed className="hidden sm:block" />

        <Pill className="col-span-2 sm:col-span-1" label={t.destLabel} value={pick ? pick.name : region[lang]} open={open === "dest"} onToggle={() => toggle("dest")}>
          <Panel wide onClose={() => setOpen(null)}>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.hotelSearch}
                aria-label={t.hotelSearch}
                className="h-11 w-full rounded-xl border border-neutral-300 bg-white pl-9 pr-3 text-sm font-semibold text-neutral-900 outline-none placeholder:font-medium placeholder:text-neutral-400 focus:border-neutral-900"
              />
            </div>

            {query.length >= 2 && (
              <div className="mt-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">{t.hotelsHead}</p>
                <ul className="mt-1 space-y-0.5">
                  {foundHotels.map((h) => (
                    <li key={h.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onHotel(h);
                          setQ("");
                          setOpen(null);
                        }}
                        className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-neutral-100 ${pick?.id === h.id ? "bg-neutral-100" : ""}`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-extrabold">{h.name}</span>
                          <span className="block text-xs text-neutral-500">{h.city}</span>
                        </span>
                        <span className="shrink-0 text-xs font-bold text-amber-600">{"★".repeat(h.stars ?? 0)}</span>
                      </button>
                    </li>
                  ))}
                  {hotels && foundHotels.length === 0 && <li className="px-3 py-2 text-sm text-neutral-500">{t.hotelNone}</li>}
                  {!hotels && (
                    <li className="flex items-center gap-2 px-3 py-2 text-sm text-neutral-500">
                      <Loader2 size={14} className="animate-spin" />
                    </li>
                  )}
                </ul>
              </div>
            )}

            <div className="mt-3">
              {query.length >= 2 && <p className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">{t.regionsHead}</p>}
              <ul className="mt-1 space-y-1">
                {(query.length >= 1 ? foundRegions : regions).map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onHotel(null);
                        onRegion(r.id);
                        setQ("");
                        setOpen(null);
                      }}
                      className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-neutral-100 ${
                        r.id === regionId && !pick ? "bg-neutral-100" : ""
                      }`}
                    >
                      <span>
                        <span className="block text-sm font-extrabold">{r[lang]}</span>
                        <span className="block text-xs text-neutral-500">{r.sub[lang]}</span>
                      </span>
                      {r.id === regionId && !pick && <Check size={16} className="shrink-0 text-red-600" />}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>
        </Pill>

        <Pill
          className="col-span-1"
          label={t.depLabel}
          value={departures === null && !depError ? "..." : date ? show(date) : t.pickDate}
          open={open === "date"}
          onToggle={() => toggle("date")}
        >
          <Panel wide onClose={() => setOpen(null)}>
            {departures === null && !depError && (
              <p className="flex items-center gap-2 text-sm text-neutral-500">
                <Loader2 size={16} className="animate-spin" /> {t.loadingDates}
              </p>
            )}
            {depError && <p role="alert" className="text-sm font-semibold text-red-600">{t.error}</p>}
            {departures && departures.length === 0 && <p className="text-sm text-neutral-600">{t.noDates}</p>}
            {departures && departures.length > 0 && (
              <>
                <DepartureCalendar key={`${regionId}-${nights}`} departures={validDeps} selected={date} onPick={onDate} lang={lang} t={t} />
                <p className="mt-3 text-xs text-neutral-500">{t.priceNote}</p>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-neutral-200 pt-3">
                  <p className="text-sm font-extrabold leading-tight">
                    {ready ? (
                      <>
                        {weekday(date, lang)} {date.slice(8, 10)}.{date.slice(5, 7)}. → {weekday(back, lang)} {back.slice(8, 10)}.{back.slice(5, 7)}.
                        <span className="block text-xs font-medium text-neutral-500">{nights} {t.nightsLabel}</span>
                      </>
                    ) : (
                      t.pickDate
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setOpen(null)}
                    className="min-h-[44px] rounded-full bg-red-600 px-6 text-sm font-bold text-white transition hover:bg-red-700"
                  >
                    {t.done}
                  </button>
                </div>
              </>
            )}
          </Panel>
        </Pill>

        <Pill className="col-span-1" label={t.nights} value={nights ? `${nights} ${t.nightsLabel}` : "-"} open={open === "nights"} onToggle={() => toggle("nights")}>
          <Panel onClose={() => setOpen(null)}>
            <ul className="max-h-72 space-y-0.5 overflow-y-auto">
              {NIGHTS.map((n) => {
                const ok = pickedNights.includes(n);
                return (
                  <li key={n}>
                    <button
                      type="button"
                      disabled={!ok}
                      onClick={() => {
                        onNights(n);
                        setOpen(null);
                      }}
                      className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3 text-left text-sm transition ${
                        ok ? "font-bold hover:bg-neutral-100" : "cursor-not-allowed text-neutral-400"
                      } ${n === nights ? "bg-neutral-100" : ""}`}
                    >
                      <span className={ok ? "" : "line-through"}>{n} {t.nightsLabel}</span>
                      {ok ? n === nights && <Check size={16} className="text-red-600" /> : <span className="text-xs font-semibold">{t.noReturn}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </Pill>

        <Pill className="col-span-2 sm:col-span-1" label={t.travellers} value={travText} open={open === "trav"} onToggle={() => toggle("trav")}>
          <Panel wide right onClose={() => setOpen(null)}>
            <div className="space-y-3">
              {rooms.map((r, i) => (
                <div key={i} className={i > 0 ? "border-t border-neutral-200 pt-3" : ""}>
                  {rooms.length > 1 && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-neutral-500">{t.room} {i + 1}</span>
                      <button
                        type="button"
                        onClick={() => onRooms(rooms.filter((_, j) => j !== i))}
                        className="min-h-[32px] text-xs font-bold text-red-600 hover:underline"
                      >
                        {t.removeRoom}
                      </button>
                    </div>
                  )}
                  <Counter label={t.adults} value={r.adults} min={1} max={6} onChange={(n) => setRoom(i, { adults: n })} />
                  <Counter label={t.children} value={r.childAges.length} min={0} max={3} onChange={(n) => setChildren(i, n)} />
                  {r.childAges.length > 0 && (
                    <p className="mt-2 text-[11px] text-neutral-500">{t.ageHint}</p>
                  )}
                  {r.childAges.length > 0 && (
                    <div className="mt-1 grid grid-cols-3 gap-2">
                      {r.childAges.map((age, k) => (
                        <label key={k} className="block text-[10px] font-bold uppercase tracking-wide text-neutral-500">
                          {t.childAge} {k + 1}
                          <select
                            value={age}
                            onChange={(e) => setRoom(i, { childAges: r.childAges.map((a, j) => (j === k ? Number(e.target.value) : a)) })}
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
              ))}
              {rooms.length < 3 ? (
                <button
                  type="button"
                  onClick={() => onRooms([...rooms, { adults: 2, childAges: [] }])}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-red-600 hover:underline"
                >
                  <Plus size={14} /> {t.addRoom}
                </button>
              ) : (
                <p className="text-xs text-neutral-500">{t.noRoomsHint}</p>
              )}
              <button
                type="button"
                onClick={() => setOpen(null)}
                className="min-h-[44px] w-full rounded-full bg-red-600 text-sm font-bold text-white transition hover:bg-red-700"
              >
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
          className="flex min-h-[64px] items-center justify-center gap-2 rounded-2xl bg-red-600 px-7 text-base font-extrabold text-white transition hover:bg-red-700 disabled:opacity-50 col-span-2 lg:col-span-1"
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
          {loading ? t.searching : t.search}
        </button>
      </div>

      {loading && <p className="mt-3 px-1 text-xs leading-relaxed text-neutral-500">{t.searchingLong}</p>}
      {error && <p role="alert" className="mt-3 px-1 text-sm font-semibold text-red-600">{error}</p>}
    </div>
  );
}
