"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { Loader2, MapPin, MessageCircle, Minus, Plane, Plus, RefreshCw, Search, SlidersHorizontal, Star } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { supabase } from "@/lib/supabase";
import DepartureCalendar from "./DepartureCalendar";
import Filters, { noFilt, type Facets, type Filt } from "./Filters";
import HotelPage from "./HotelPage";
import {
  WHATSAPP,
  boardNames,
  callPackages,
  euro,
  labels,
  regions,
  roomType,
  roomTypes,
  type RoomType,
  show,
  day,
  type Departure,
  type Flight,
  type Found,
  type HotelInfo,
  type RoomIn,
  type Stay,
} from "./shared";

type SearchAnswer = { stay: Stay; flights: Flight[]; hotels: Found[] };

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 flex items-center gap-3 text-sm font-extrabold uppercase tracking-wider">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-xs">{n}</span>
        {title}
      </h2>
      {children}
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const btn = "flex h-12 w-12 items-center justify-center rounded-full border border-white/20 text-lg transition hover:bg-white/10 disabled:opacity-30";
  return (
    <div className="flex items-center justify-between rounded-2xl border border-white/10 px-3 py-2">
      <span className="text-sm font-semibold">{label}</span>
      <span className="flex items-center gap-3">
        <button type="button" aria-label={`${label} -`} className={btn} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus size={16} />
        </button>
        <span className="w-5 text-center text-lg font-extrabold">{value}</span>
        <button type="button" aria-label={`${label} +`} className={btn} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus size={16} />
        </button>
      </span>
    </div>
  );
}

export default function EgyptView() {
  const { lang } = useLang();
  const t = labels[lang];

  const [regionId, setRegionId] = useState(regions[0].id);
  const [departures, setDepartures] = useState<Departure[] | null>(null);
  const [depError, setDepError] = useState(false);
  const [date, setDate] = useState("");
  const [nights, setNights] = useState(0);
  const [rooms, setRooms] = useState<RoomIn[]>([{ adults: 2, childAges: [] }]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState<SearchAnswer | null>(null);
  const [content, setContent] = useState<Record<string, HotelInfo>>({});

  const [filt, setFilt] = useState<Filt>(noFilt);
  const [sort, setSort] = useState<"price" | "priceDesc" | "stars" | "name">("price");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [shown, setShown] = useState(12);
  const [hotelId, setHotelId] = useState<string | null>(null);
  const results = useRef<HTMLDivElement>(null);

  // The real flight dates of the chosen place.
  useEffect(() => {
    let alive = true;
    callPackages<{ items?: Departure[] }>({ action: "departures", regionId })
      .then(({ status, data }) => {
        if (!alive) return;
        if (status >= 400 || !data.items) return setDepError(true);
        setDepartures(data.items);
      })
      .catch(() => alive && setDepError(true));
    return () => {
      alive = false;
    };
  }, [regionId]);

  function changeRegion(id: string) {
    if (id === regionId) return;
    setRegionId(id);
    setDepartures(null);
    setDepError(false);
    setDate("");
    setNights(0);
    setAnswer(null);
    setHotelId(null);
    setError("");
  }

  const people = rooms.reduce((n, r) => n + r.adults + r.childAges.length, 0);
  const picked = departures?.find((d) => d.date === date) ?? null;
  const stays = (picked?.stays ?? []).filter((s) => s.seats !== "sold_out");

  function pickDate(d: Departure) {
    setDate(d.date);
    const open = d.stays.filter((s) => s.seats !== "sold_out");
    // Keep the same number of nights if the new date has it; otherwise the first one.
    setNights(open.find((s) => s.nights === nights)?.nights ?? open[0]?.nights ?? 0);
  }

  function setRoom(i: number, patch: Partial<RoomIn>) {
    setRooms((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }
  function setChildren(i: number, n: number) {
    setRooms((prev) => prev.map((r, j) => (j === i ? { ...r, childAges: Array.from({ length: n }, (_, k) => r.childAges[k] ?? 6) } : r)));
  }

  async function search(e?: FormEvent) {
    e?.preventDefault();
    if (loading) return;
    setError("");
    if (!date || !nights) return setError(t.pickDate);

    setLoading(true);
    setHotelId(null);
    try {
      const { status, data } = await callPackages<Partial<SearchAnswer>>({ action: "search", regionId, departure: date, nights, rooms });
      if (status === 429 || data.error === "too_many" || data.error === "rate_limited") throw new Error("tooMany");
      if (data.error === "not_charter_date") throw new Error("notCharter");
      if (data.error === "stays_per_day") throw new Error("stayLimit");
      if (status >= 400 || !data.hotels || !data.stay) throw new Error("error");

      const ids = data.hotels.map((h) => h.hotelId);
      const map: Record<string, HotelInfo> = {};
      if (ids.length > 0) {
        const { data: rows } = await supabase
          .from("etc_hotels")
          .select("id,name,stars,photo:photos->0->>url,beach:data->beachDistanceM,city:data->address->city->name->>en,facilities:data->facilities")
          .in("id", ids);
        for (const r of (rows ?? []) as unknown as HotelInfo[]) map[r.id] = r;
      }
      setContent(map);
      setAnswer({ stay: data.stay, flights: data.flights ?? [], hotels: data.hotels });
      setFilt(noFilt);
      setShown(12);
      setTimeout(() => results.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (err) {
      const key = err instanceof Error ? err.message : "error";
      setError(key in t ? (t as Record<string, string>)[key] : t.error);
    } finally {
      setLoading(false);
    }
  }

  const plain = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  // Every 4- and 5-star hotel of the answer, before the filters.
  const base = useMemo(
    () =>
      (answer?.hotels ?? [])
        .map((h) => ({ ...h, info: content[h.hotelId] }))
        .filter((h) => h.info && (h.info.stars ?? 0) >= 4 && h.offers.length > 0),
    [answer, content],
  );

  // What the filters can offer, with how many hotels each choice has.
  const facets = useMemo<Facets>(() => {
    const count = <K extends string | number>(keys: K[][]) => {
      const m = new Map<K, number>();
      for (const ks of keys) for (const k of new Set(ks)) m.set(k, (m.get(k) ?? 0) + 1);
      return Array.from(m.entries());
    };
    return {
      cities: count<string>(base.map((h) => (h.info.city ? [h.info.city] : []))).sort((a, b) => b[1] - a[1]),
      stars: count<number>(base.map((h) => [h.info.stars ?? 0])).sort((a, b) => b[0] - a[0]),
      boards: count<string>(base.map((h) => h.offers.map((o) => o.board))).sort((a, b) => a[0].localeCompare(b[0])),
      rooms: count<RoomType>(base.map((h) => h.offers.map((o) => roomType(o.room)))).sort((a, b) => roomTypes.indexOf(a[0]) - roomTypes.indexOf(b[0])),
      facs: count<string>(base.map((h) => h.info.facilities ?? [])).sort((a, b) => b[1] - a[1]),
    };
  }, [base]);

  const priceBounds = useMemo<[number, number]>(() => {
    const all = base.flatMap((h) => h.offers.map((o) => o.price));
    return all.length ? [Math.min(...all), Math.max(...all)] : [0, 0];
  }, [base]);

  const list = useMemo(() => {
    const q = plain(filt.name.trim());
    const min = filt.min ? Number(filt.min) : null;
    const max = filt.max ? Number(filt.max) : null;
    return base
      .map((h) => {
        const offers = h.offers
          .filter(
            (o) =>
              (filt.boards.length === 0 || filt.boards.includes(o.board)) &&
              (filt.rooms.length === 0 || filt.rooms.includes(roomType(o.room))) &&
              (min === null || o.price >= min) &&
              (max === null || o.price <= max),
          )
          .sort((a, b) => a.price - b.price);
        return { ...h, offers, from: offers[0]?.price ?? Infinity, perPerson: offers[0]?.perPerson ?? 0 };
      })
      .filter((h) => {
        if (h.offers.length === 0) return false;
        if (q && !plain(h.info.name).includes(q)) return false;
        if (filt.cities.length > 0 && !(h.info.city && filt.cities.includes(h.info.city))) return false;
        if (filt.stars.length > 0 && !filt.stars.includes(h.info.stars ?? 0)) return false;
        if (filt.beach !== null && !(h.info.beach !== null && h.info.beach <= filt.beach)) return false;
        const f = h.info.facilities ?? [];
        return filt.facs.every((x) => f.includes(x));
      })
      .sort((a, b) =>
        sort === "priceDesc" ? b.from - a.from
        : sort === "stars" ? (b.info.stars ?? 0) - (a.info.stars ?? 0) || a.from - b.from
        : sort === "name" ? a.info.name.localeCompare(b.info.name)
        : a.from - b.from,
      );
  }, [base, filt, sort]);

  const activeFilters =
    (filt.name.trim() ? 1 : 0) + filt.cities.length + (filt.min ? 1 : 0) + (filt.max ? 1 : 0) + filt.rooms.length +
    filt.stars.length + filt.boards.length + filt.facs.length + (filt.beach !== null ? 1 : 0);

  const open = hotelId && answer ? answer.hotels.find((h) => h.hotelId === hotelId) : null;
  const region = regions.find((r) => r.id === regionId) ?? regions[0];
  const board = (code: string) => boardNames[code]?.[lang] ?? code;

  function openHotel(id: string) {
    setHotelId(id);
    window.scrollTo({ top: 0 });
  }

  // The hotel page replaces the results; "back" returns to the same list.
  if (open && answer && content[open.hotelId]) {
    return (
      <HotelPage
        info={content[open.hotelId]}
        offers={open.offers}
        stay={answer.stay}
        flights={answer.flights}
        onBack={() => {
          setHotelId(null);
          setTimeout(() => results.current?.scrollIntoView({ block: "start" }), 30);
        }}
        onExpired={() => {
          setHotelId(null);
          setAnswer(null);
          setError(t.errExpired);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  return (
    <>
      {/* Top */}
      <section className="relative overflow-hidden px-5 pb-8 pt-28 sm:pb-12 sm:pt-40">
        <Image
          src="/images/destinations/egypt/hero.jpg"
          alt=""
          aria-hidden="true"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/60 to-black" />
        <div className="relative mx-auto max-w-5xl">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">{t.eyebrow}</p>
          <h1 className="mt-3 text-balance text-[28px] font-extrabold leading-[1.1] tracking-tight sm:text-5xl">{t.title}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-gray-200 sm:text-base">{t.intro}</p>

          <form onSubmit={search} className="mt-7 space-y-7 rounded-3xl border border-white/10 bg-neutral-900/90 p-4 backdrop-blur sm:p-6">
            {/* 1. Where */}
            <Step n={1} title={t.where}>
              <div className="grid gap-2 sm:grid-cols-2">
                {regions.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => changeRegion(r.id)}
                    aria-pressed={regionId === r.id}
                    className={`min-h-[60px] rounded-2xl border px-4 py-2 text-left transition ${
                      regionId === r.id ? "border-red-500 bg-red-600/15" : "border-white/15 hover:border-white/40"
                    }`}
                  >
                    <span className="block text-sm font-bold">{r[lang]}</span>
                    <span className="block text-xs text-gray-400">{r.sub[lang]}</span>
                  </button>
                ))}
              </div>
            </Step>

            {/* 2. Date, on a calendar */}
            <Step n={2} title={t.pickDate}>
              {departures === null && !depError && (
                <p className="flex items-center gap-2 text-sm text-gray-400">
                  <Loader2 size={16} className="animate-spin" /> {t.loadingDates}
                </p>
              )}
              {depError && <p role="alert" className="text-sm font-medium text-red-400">{t.error}</p>}
              {departures && departures.length === 0 && (
                <p className="rounded-2xl border border-white/10 p-4 text-sm text-gray-300">{t.noDates}</p>
              )}
              {departures && departures.length > 0 && (
                <div className="max-w-md">
                  <DepartureCalendar key={regionId} departures={departures} selected={date} onPick={pickDate} lang={lang} t={t} />
                </div>
              )}
            </Step>

            {/* 3. Nights, with the return day of each */}
            {picked && stays.length > 0 && (
              <Step n={3} title={t.pickNights}>
                <div className="flex flex-wrap gap-2">
                  {stays.map((s) => (
                    <button
                      key={s.nights}
                      type="button"
                      onClick={() => setNights(s.nights)}
                      aria-pressed={nights === s.nights}
                      className={`min-h-[56px] rounded-2xl border px-5 py-2 text-center transition ${
                        nights === s.nights ? "border-red-500 bg-red-600 text-white" : "border-white/15 hover:border-white/50"
                      }`}
                    >
                      <span className="block text-base font-extrabold leading-tight">{s.nights} {t.nightsLabel}</span>
                      {s.returnDate && <span className="block text-[11px] opacity-75">{t.returns} {show(s.returnDate)}</span>}
                    </button>
                  ))}
                </div>
                {picked.outbound?.[0] && (
                  <p className="mt-3 flex items-center gap-2 text-xs text-gray-400">
                    <Plane size={14} className="text-red-500" />
                    {t.flight} {picked.outbound[0].flightNo} · {picked.outbound[0].departTime} → {picked.outbound[0].arriveTime}
                  </p>
                )}
              </Step>
            )}

            {/* 4. Travellers */}
            <Step n={picked && stays.length > 0 ? 4 : 3} title={t.travellers}>
              <div className="space-y-3">
                {rooms.map((r, i) => (
                  <div key={i} className="rounded-2xl border border-white/10 bg-black/30 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{rooms.length > 1 ? `${t.room} ${i + 1}` : t.room}</span>
                      {rooms.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setRooms((prev) => prev.filter((_, j) => j !== i))}
                          className="inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-gray-400 hover:text-white"
                        >
                          <Minus size={12} /> {t.removeRoom}
                        </button>
                      )}
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <Stepper label={t.adults} value={r.adults} min={1} max={6} onChange={(n) => setRoom(i, { adults: n })} />
                      <Stepper label={t.children} value={r.childAges.length} min={0} max={3} onChange={(n) => setChildren(i, n)} />
                    </div>
                    {r.childAges.length > 0 && (
                      <div className="mt-3 grid grid-cols-3 gap-3 sm:max-w-md">
                        {r.childAges.map((age, k) => (
                          <div key={k}>
                            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-gray-400" htmlFor={`eg-age-${i}-${k}`}>
                              {t.childAge} {k + 1}
                            </label>
                            <select
                              id={`eg-age-${i}-${k}`}
                              value={age}
                              onChange={(e) => setRoom(i, { childAges: r.childAges.map((a, j) => (j === k ? Number(e.target.value) : a)) })}
                              className="min-h-[48px] w-full rounded-xl border border-white/15 bg-black px-3 text-base text-white outline-none focus:border-red-500"
                            >
                              {Array.from({ length: 18 }, (_, n) => (
                                <option key={n} value={n}>{n} {t.years}</option>
                              ))}
                            </select>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {rooms.length < 3 ? (
                  <button
                    type="button"
                    onClick={() => setRooms((prev) => [...prev, { adults: 2, childAges: [] }])}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-gray-300 hover:text-white"
                  >
                    <Plus size={14} /> {t.addRoom}
                  </button>
                ) : (
                  <p className="text-xs text-gray-500">{t.noRoomsHint}</p>
                )}
              </div>
            </Step>

            {/* Choice and search */}
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{t.yourChoice}</p>
              <p className="mt-1 text-sm font-semibold">
                {region[lang]}
                {date && nights > 0 && ` · ${show(date)} - ${show(day(date, nights))} · ${nights} ${t.nightsLabel}`}
                {` · ${people} 👤`}
              </p>
              <button
                type="submit"
                disabled={loading || !date || !nights}
                className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold uppercase tracking-wide transition hover:bg-red-500 disabled:opacity-40"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
                {loading ? t.searching : t.search}
              </button>
              {loading && <p className="mt-3 text-center text-xs leading-relaxed text-gray-400">{t.searchingLong}</p>}
              {!date && !loading && <p className="mt-3 text-center text-xs text-gray-500">{t.pickDate}</p>}
              {error && <p role="alert" className="mt-3 text-center text-sm font-medium text-red-400">{error}</p>}
            </div>
          </form>
        </div>
      </section>

      {/* Results */}
      <section ref={results} className="scroll-mt-24 px-5 pb-16">
        <div className="mx-auto max-w-5xl">
          {answer && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <p className="text-sm font-semibold text-gray-300">
                  {list.length} {t.shownOf} {base.length} {base.length === 1 ? t.foundOne : t.found}
                  <span className="font-normal text-gray-500">
                    {" "}· {region[lang]} · {show(answer.stay.departure)} · {answer.stay.nights} {t.nightsLabel} · {answer.stay.travellers} 👤
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setFiltersOpen((v) => !v)}
                    aria-expanded={filtersOpen}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/25 px-4 text-sm font-bold lg:hidden"
                  >
                    <SlidersHorizontal size={15} /> {t.showFilters}
                    {activeFilters > 0 && <span className="rounded-full bg-red-600 px-1.5 text-xs">{activeFilters}</span>}
                  </button>
                  <select
                    aria-label={t.sortBy}
                    value={sort}
                    onChange={(e) => setSort(e.target.value as typeof sort)}
                    className="min-h-[40px] rounded-full border border-white/15 bg-neutral-900 px-3 text-sm"
                  >
                    <option value="price">{t.sortPrice}</option>
                    <option value="priceDesc">{t.sortPriceDesc}</option>
                    <option value="stars">{t.sortStars}</option>
                    <option value="name">{t.sortName}</option>
                  </select>
                </div>
              </div>

              <div className="mt-5 lg:grid lg:grid-cols-[17.5rem_1fr] lg:items-start lg:gap-6">
                <aside className={`${filtersOpen ? "block" : "hidden"} mb-5 lg:sticky lg:top-24 lg:mb-0 lg:block lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto`}>
                  <Filters t={t} lang={lang} filt={filt} setFilt={(f) => { setFilt(f); setShown(12); }} facets={facets} priceBounds={priceBounds} active={activeFilters} />
                </aside>
                <div className="min-w-0">
              {list.length === 0 && base.length > 0 ? (
                <p className="rounded-2xl border border-white/10 bg-neutral-900 p-6 text-center text-gray-300">{t.noMatch}</p>
              ) : list.length === 0 ? (
                <div className="mt-8 rounded-3xl border border-white/10 bg-neutral-900 p-6 text-center sm:p-8">
                  <h2 className="text-lg font-extrabold">{t.noneTitle}</h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-300">{t.noneText}</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => search()}
                      disabled={loading}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold transition hover:bg-red-500 disabled:opacity-50"
                    >
                      <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> {t.retry}
                    </button>
                    <button
                      type="button"
                      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                      className="inline-flex min-h-[46px] items-center rounded-full border border-white/25 px-6 text-sm font-bold transition hover:bg-white hover:text-black"
                    >
                      {t.tryOther}
                    </button>
                  </div>
                </div>
              ) : (
                <ul className="space-y-4">
                  {list.slice(0, shown).map((h) => {
                    const info = h.info;
                    const boards = Array.from(new Set(h.offers.map((o) => o.board)));
                    return (
                      <li key={h.hotelId} className="overflow-hidden rounded-3xl border border-white/10 bg-neutral-900">
                        <div className="grid sm:grid-cols-[16rem_1fr]">
                          <div className="relative aspect-[16/10] bg-gradient-to-br from-neutral-800 to-neutral-950 sm:aspect-auto sm:min-h-[11rem]">
                            {info.photo ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={info.photo} alt={info.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center text-xs text-gray-500">{t.photoSoon}</span>
                            )}
                          </div>
                          <div className="flex flex-col p-4 sm:p-5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h2 className="text-balance text-lg font-extrabold leading-tight">{info.name}</h2>
                                <p className="mt-1 flex flex-wrap items-center gap-1 text-amber-400">
                                  {Array.from({ length: info.stars ?? 0 }, (_, i) => (
                                    <Star key={i} size={14} fill="currentColor" />
                                  ))}
                                  {info.city && (
                                    <span className="ml-2 inline-flex items-center gap-1 text-xs font-medium text-gray-300">
                                      <MapPin size={12} /> {info.city}
                                    </span>
                                  )}
                                  {info.beach !== null && (
                                    <span className="ml-2 text-xs font-medium text-gray-400">
                                      {info.beach <= 100 ? t.beachDirect : `${info.beach} m ${t.beachAt}`}
                                    </span>
                                  )}
                                </p>
                              </div>
                              <div className="shrink-0 text-right">
                                <p className="text-[11px] uppercase tracking-wider text-gray-400">{t.from}</p>
                                <p className="text-2xl font-extrabold leading-none">{euro(h.from)}</p>
                                <p className="mt-1 text-[11px] text-gray-400">{t.forParty}</p>
                                <p className="text-[11px] text-gray-400">~{euro(h.perPerson)} {t.perPerson}</p>
                              </div>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {boards.map((b) => (
                                <span key={b} className="rounded-full border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-gray-300">
                                  {board(b)}
                                </span>
                              ))}
                            </div>
                            <p className="mt-3 flex items-center gap-1.5 text-xs text-gray-400">
                              <Plane size={13} />
                              {h.offers.some((o) => o.transfer) ? t.included : t.includedNoTransfer}
                            </p>
                            <button
                              type="button"
                              onClick={() => openHotel(h.hotelId)}
                              className="mt-4 inline-flex min-h-[46px] items-center justify-center gap-2 self-start rounded-full bg-red-600 px-6 text-sm font-bold transition hover:bg-red-500"
                            >
                              {t.view}
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {list.length > shown && (
                <button
                  type="button"
                  onClick={() => setShown((n) => n + 12)}
                  className="mx-auto mt-6 flex min-h-[48px] items-center justify-center rounded-full border border-white/25 px-7 text-sm font-bold transition hover:bg-white hover:text-black"
                >
                  {t.more}
                </button>
              )}
                </div>
              </div>

              <p className="mt-8 text-center text-xs leading-relaxed text-gray-500">{t.note}</p>
              <p className="mt-2 text-center text-xs leading-relaxed text-gray-500">{t.skopje}</p>
              <p className="mt-2 text-center text-[11px] uppercase tracking-wider text-gray-600">{t.powered}</p>
            </>
          )}

          {/* Always there: a person is one tap away */}
          <div className="mt-12 rounded-3xl border border-white/10 bg-neutral-900 p-6 text-center sm:p-8">
            <h2 className="text-xl font-extrabold">{t.askTitle}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-gray-300">{t.askText}</p>
            <a
              href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t.askMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-green-600 px-6 text-sm font-bold text-white transition hover:bg-green-700"
            >
              <MessageCircle size={16} />
              {t.ask}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
