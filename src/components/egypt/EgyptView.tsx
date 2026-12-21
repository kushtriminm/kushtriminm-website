"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { Loader2, MapPin, MessageCircle, Minus, Plane, Plus, Search, Star } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { supabase } from "@/lib/supabase";
import HotelPage from "./HotelPage";
import {
  WHATSAPP,
  boardNames,
  callPackages,
  euro,
  field,
  labelClass,
  labels,
  monthName,
  regions,
  show,
  weekday,
  type Departure,
  type Flight,
  type Found,
  type HotelInfo,
  type RoomIn,
  type Stay,
} from "./shared";

type SearchAnswer = { stay: Stay; flights: Flight[]; hotels: Found[] };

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

  const [starsFilter, setStarsFilter] = useState(0);
  const [boardFilter, setBoardFilter] = useState("");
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

  const months = useMemo(() => {
    const out: { key: string; label: string; items: Departure[] }[] = [];
    for (const d of departures ?? []) {
      const key = d.date.slice(0, 7);
      let m = out.find((x) => x.key === key);
      if (!m) out.push((m = { key, label: monthName(d.date, lang), items: [] }));
      m.items.push(d);
    }
    return out;
  }, [departures, lang]);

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

  async function search(e: FormEvent) {
    e.preventDefault();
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
          .select("id,name,stars,photo:photos->0->>url,beach:data->beachDistanceM")
          .in("id", ids);
        for (const r of (rows ?? []) as unknown as HotelInfo[]) map[r.id] = r;
      }
      setContent(map);
      setAnswer({ stay: data.stay, flights: data.flights ?? [], hotels: data.hotels });
      setStarsFilter(0);
      setBoardFilter("");
      setShown(12);
      setTimeout(() => results.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (err) {
      const key = err instanceof Error ? err.message : "error";
      setError(key in t ? (t as Record<string, string>)[key] : t.error);
    } finally {
      setLoading(false);
    }
  }

  const list = useMemo(() => {
    if (!answer) return [];
    return answer.hotels
      .map((h) => {
        const offers = [...h.offers].filter((o) => !boardFilter || o.board === boardFilter).sort((a, b) => a.price - b.price);
        return { ...h, offers, from: offers[0]?.price ?? Infinity, perPerson: offers[0]?.perPerson ?? 0, info: content[h.hotelId] };
      })
      .filter((h) => h.offers.length > 0 && h.info && (!starsFilter || h.info.stars === starsFilter))
      .sort((a, b) => a.from - b.from);
  }, [answer, content, starsFilter, boardFilter]);

  const starsFound = useMemo(
    () => Array.from(new Set(Object.values(content).map((c) => c.stars).filter((s): s is number => !!s))).sort((a, b) => b - a),
    [content],
  );
  const boardsFound = useMemo(
    () => Array.from(new Set((answer?.hotels ?? []).flatMap((h) => h.offers.map((o) => o.board)))).sort(),
    [answer],
  );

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

          <form onSubmit={search} className="mt-7 rounded-3xl border border-white/10 bg-neutral-900/90 p-4 backdrop-blur sm:p-5">
            {/* Where */}
            <div>
              <span className={labelClass}>{t.where}</span>
              <div className="grid gap-2 sm:grid-cols-2">
                {regions.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => changeRegion(r.id)}
                    aria-pressed={regionId === r.id}
                    className={`min-h-[56px] rounded-2xl border px-4 py-2 text-left transition ${
                      regionId === r.id ? "border-red-500 bg-red-600/15" : "border-white/15 hover:border-white/40"
                    }`}
                  >
                    <span className="block text-sm font-bold">{r[lang]}</span>
                    <span className="block text-xs text-gray-400">{r.sub[lang]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Flight dates */}
            <div className="mt-5">
              <span className={labelClass}>{t.pickDate}</span>
              {departures === null && !depError && (
                <p className="flex items-center gap-2 text-sm text-gray-400">
                  <Loader2 size={16} className="animate-spin" /> {t.loadingDates}
                </p>
              )}
              {depError && <p role="alert" className="text-sm font-medium text-red-400">{t.error}</p>}
              {departures && departures.length === 0 && (
                <p className="rounded-2xl border border-white/10 p-4 text-sm text-gray-300">{t.noDates}</p>
              )}
              {months.map((m) => (
                <div key={m.key} className="mt-3 first:mt-0">
                  <p className="mb-2 text-xs font-bold capitalize text-gray-300">{m.label}</p>
                  <div className="flex flex-wrap gap-2">
                    {m.items.map((d) => {
                      const on = d.date === date;
                      const few = d.seats === "last_seats";
                      return (
                        <button
                          key={d.date}
                          type="button"
                          onClick={() => pickDate(d)}
                          aria-pressed={on}
                          className={`min-h-[52px] min-w-[68px] rounded-xl border px-3 py-1.5 text-center transition ${
                            on ? "border-red-500 bg-red-600 text-white" : "border-white/15 hover:border-white/50"
                          }`}
                        >
                          <span className="block text-[10px] font-semibold uppercase tracking-wide opacity-70">{weekday(d.date, lang)}</span>
                          <span className="block text-base font-extrabold leading-tight">{d.date.slice(8, 10)}.{d.date.slice(5, 7)}</span>
                          {few && <span className="block text-[9px] font-bold uppercase text-amber-300">{t.lastSeats}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Nights, with the return flight of each */}
            {picked && stays.length > 0 && (
              <div className="mt-5">
                <span className={labelClass}>{t.pickNights}</span>
                <div className="flex flex-wrap gap-2">
                  {stays.map((s) => (
                    <button
                      key={s.nights}
                      type="button"
                      onClick={() => setNights(s.nights)}
                      aria-pressed={nights === s.nights}
                      className={`min-h-[52px] rounded-xl border px-4 py-1.5 text-center transition ${
                        nights === s.nights ? "border-red-500 bg-red-600 text-white" : "border-white/15 hover:border-white/50"
                      }`}
                    >
                      <span className="block text-base font-extrabold leading-tight">{s.nights} {t.nightsLabel}</span>
                      {s.returnDate && <span className="block text-[10px] opacity-70">{t.returns} {show(s.returnDate)}</span>}
                    </button>
                  ))}
                </div>
                {picked.outbound?.[0] && (
                  <p className="mt-3 flex items-center gap-2 text-xs text-gray-400">
                    <Plane size={14} />
                    {t.flight} {picked.outbound[0].flightNo} · {picked.outbound[0].departTime} → {picked.outbound[0].arriveTime}
                  </p>
                )}
              </div>
            )}

            {/* Rooms and people */}
            <div className="mt-5 space-y-3">
              {rooms.map((r, i) => (
                <div key={i} className="rounded-2xl border border-white/10 p-3">
                  <div className="flex items-center justify-between">
                    <span className={labelClass}>{rooms.length > 1 ? `${t.room} ${i + 1}` : t.rooms}</span>
                    {rooms.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setRooms((prev) => prev.filter((_, j) => j !== i))}
                        className="mb-1.5 inline-flex min-h-[32px] items-center gap-1 text-xs font-bold text-gray-400 hover:text-white"
                      >
                        <Minus size={12} /> {t.removeRoom}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:max-w-md">
                    <div>
                      <label className={labelClass} htmlFor={`eg-a-${i}`}>{t.adults}</label>
                      <select id={`eg-a-${i}`} value={r.adults} onChange={(e) => setRoom(i, { adults: Number(e.target.value) })} className={field}>
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass} htmlFor={`eg-c-${i}`}>{t.children}</label>
                      <select id={`eg-c-${i}`} value={r.childAges.length} onChange={(e) => setChildren(i, Number(e.target.value))} className={field}>
                        {[0, 1, 2, 3].map((n) => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {r.childAges.length > 0 && (
                    <div className="mt-3 grid grid-cols-3 gap-3 sm:max-w-md">
                      {r.childAges.map((age, k) => (
                        <div key={k}>
                          <label className={labelClass} htmlFor={`eg-age-${i}-${k}`}>{t.childAge} {k + 1}</label>
                          <select
                            id={`eg-age-${i}-${k}`}
                            value={age}
                            onChange={(e) => setRoom(i, { childAges: r.childAges.map((a, j) => (j === k ? Number(e.target.value) : a)) })}
                            className={field}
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
              {rooms.length < 3 && (
                <button
                  type="button"
                  onClick={() => setRooms((prev) => [...prev, { adults: 2, childAges: [] }])}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-gray-300 hover:text-white"
                >
                  <Plus size={14} /> {t.addRoom}
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !date || !nights}
              className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold uppercase tracking-wide transition hover:bg-red-500 disabled:opacity-50 sm:w-auto"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
              {loading ? t.searching : t.search}
            </button>
            {error && <p role="alert" className="mt-3 text-sm font-medium text-red-400">{error}</p>}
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
                  {list.length} {list.length === 1 ? t.foundOne : t.found}
                  <span className="font-normal text-gray-500">
                    {" "}· {region[lang]} · {show(answer.stay.departure)} · {answer.stay.nights} {t.nightsLabel} · {answer.stay.travellers} 👤
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {starsFound.length > 1 && (
                    <select
                      aria-label={t.stars}
                      value={starsFilter}
                      onChange={(e) => {
                        setStarsFilter(Number(e.target.value));
                        setShown(12);
                      }}
                      className="min-h-[40px] rounded-full border border-white/15 bg-neutral-900 px-3 text-sm"
                    >
                      <option value={0}>{t.stars}: {t.allStars}</option>
                      {starsFound.map((s) => (
                        <option key={s} value={s}>{s} ★</option>
                      ))}
                    </select>
                  )}
                  {boardsFound.length > 1 && (
                    <select
                      aria-label={t.allBoards}
                      value={boardFilter}
                      onChange={(e) => {
                        setBoardFilter(e.target.value);
                        setShown(12);
                      }}
                      className="min-h-[40px] rounded-full border border-white/15 bg-neutral-900 px-3 text-sm"
                    >
                      <option value="">{t.allBoards}</option>
                      {boardsFound.map((b) => (
                        <option key={b} value={b}>{board(b)}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {list.length === 0 ? (
                <p className="mt-8 rounded-2xl border border-white/10 bg-neutral-900 p-6 text-center text-gray-300">{t.none}</p>
              ) : (
                <ul className="mt-5 space-y-4">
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
                                  {info.beach !== null && info.beach <= 100 && (
                                    <span className="ml-2 inline-flex items-center gap-1 text-xs font-medium text-gray-300">
                                      <MapPin size={12} /> {t.beachDirect}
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
