"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MapPin, MessageCircle, Plane, SlidersHorizontal, Star, X } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import DestinationActivities from "@/components/activities/DestinationActivities";
import Tilt from "@/components/ui/Tilt";
import { Check, Group, PriceSlider } from "@/components/egypt/Filters";
import { WHATSAPP, show, day, type PartnerInfo } from "@/components/egypt/shared";
import SavaBar from "./SavaBar";
import SavaHotel from "./SavaHotel";
import { call, euro, setPartnerToken, mealKey, mealLabel, nice, words, type Dest, type From, type Hotel } from "./savaText";

// The Antalya / Bodrum page: the search from Prishtina, the best hotels of the first departure under it, and the results with
// filters on the side. The dates, nights and live prices come from the website's own function "sava-search". No online payment.

type Used = { date: string; nights: number; adults: number; kids: number[]; dest: Dest; from: From };
// A hotel of "Hotelet më të mira": its cheapest date of the season.
type Featured = Hotel & { date: string; nights: number };
type Filt = { name: string; resorts: string[]; min: string; max: string; stars: number[]; meals: string[] };
const noFilt: Filt = { name: "", resorts: [], min: "", max: "", stars: [], meals: [] };
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const plain = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const input = "min-h-[44px] w-full rounded-xl border border-white/15 bg-black px-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-red-500";

export default function SavaView({ initial = "antalya", partner }: { initial?: Dest; partner?: PartnerInfo }) {
  const { lang } = useLang();
  const t = words[lang];
  const reduceMotion = useReducedMotion();

  const [dest, setDest] = useState<Dest>(initial);
  const [from, setFrom] = useState<From>("pr");
  // the best hotels of the season (each with its own cheapest date); null while loading
  const [featured, setFeatured] = useState<Featured[] | null>(null);
  // a hotel opened from the best hotels (it brings its own date)
  const [feat, setFeat] = useState<{ hotel: Featured; used: Used } | null>(null);
  const [dates, setDates] = useState<string[] | null>(null);
  const [datesErr, setDatesErr] = useState(false);
  const [date, setDate] = useState("");
  const [nightsList, setNightsList] = useState<number[]>([]);
  const [nights, setNights] = useState(0);
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState<number[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hotels, setHotels] = useState<Hotel[] | null>(null);
  const [used, setUsed] = useState<Used | null>(null);
  // true while the hotels on screen come from the automatic search of the first departure (the "best hotels" under the search)
  const [auto, setAuto] = useState(true);
  const [autoDone, setAutoDone] = useState(false);

  const [filt, setFilt] = useState<Filt>(noFilt);
  const [sort, setSort] = useState<"price" | "priceDesc" | "stars" | "name">("price");
  const [shown, setShown] = useState(12);
  const [hotelKey, setHotelKey] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [inResults, setInResults] = useState(false);

  const results = useRef<HTMLDivElement>(null);
  const autoFor = useRef<string>("");
  const latest = useRef(0);

  // A partner agency books here too: the request is saved under their agency.
  useEffect(() => {
    if (!partner) return;
    setPartnerToken(async () => (await partner.sb.auth.getSession()).data.session?.access_token ?? null);
    return () => setPartnerToken(null);
  }, [partner]);

  // The dates of the destination. The first date is chosen at once and its best hotels are searched for the page.
  useEffect(() => {
    let live = true;
    latest.current++;
    setDates(null);
    setDatesErr(false);
    setDate("");
    setNightsList([]);
    setNights(0);
    setHotels(null);
    setUsed(null);
    setAuto(true);
    setAutoDone(false);
    setError("");
    setFilt(noFilt);
    setFeatured(null);
    setFeat(null);
    // The best hotels under the search come from the first departure that has hotels (some departures are sold out).
    call<{ dates: string[] }>({ action: "dates", from, dest })
      .then((r) => {
        if (!live) return;
        setDates(r.dates);
        if (!r.dates[0]) setAutoDone(true);
      })
      .catch(() => {
        if (!live) return;
        setDatesErr(true);
        setAutoDone(true);
      });
    call<{ date: string | null; nights: number; nightsList: number[]; hotels: Hotel[] }>({ action: "first", from, dest })
      .then((f) => {
        if (!live) return;
        if (f.date && f.hotels.length > 0) {
          autoFor.current = "";
          setDate(f.date);
          setNightsList(f.nightsList);
          setNights(f.nights);
          setHotels(f.hotels);
          setUsed({ date: f.date, nights: f.nights, adults: 2, kids: [], dest, from });
          setAuto(true);
        }
        setAutoDone(true);
      })
      .catch(() => {
        if (live) setAutoDone(true);
      });
    call<{ hotels: Featured[] }>({ action: "best", from, dest })
      .then((r) => {
        if (live) setFeatured(r.hotels);
      })
      .catch(() => {
        if (live) setFeatured([]);
      });
    return () => {
      live = false;
    };
  }, [dest, from]);

  // The nights sold for the chosen date.
  useEffect(() => {
    if (!date) return;
    let live = true;
    call<{ nights: number[] }>({ action: "nights", from, dest, date })
      .then((r) => {
        if (!live) return;
        const n = r.nights.includes(7) ? 7 : r.nights.includes(6) ? 6 : (r.nights[0] ?? 0);
        setNightsList(r.nights);
        setNights((cur) => (r.nights.includes(cur) ? cur : n));
        if (autoFor.current === `${dest}|${date}`) {
          autoFor.current = "";
          if (n) run({ date, nights: n, adults: 2, kids: [], dest, from }, true);
          else setAutoDone(true);
        }
      })
      .catch(() => {
        if (!live) return;
        setNightsList([]);
        setAutoDone(true);
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, dest, from]);

  async function run(p: Used, automatic = false) {
    const id = ++latest.current;
    if (!automatic) {
      setBusy(true);
      setError("");
    }
    try {
      const r = await call<{ hotels: Hotel[] }>({ action: "search", from: p.from, dest: p.dest, date: p.date, nights: p.nights, adults: p.adults, children: p.kids });
      if (id !== latest.current) return;
      setHotels(r.hotels);
      setUsed({ ...p, kids: [...p.kids] });
      setAuto(automatic);
      setFilt(noFilt);
      setShown(12);
      setHotelKey(null);
      if (!automatic) setTimeout(() => results.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      if (id !== latest.current) return;
      if (!automatic) {
        setHotels(null);
        setUsed(null);
        setError((e as Error).message === "rate_limit" ? t.limit : t.err);
      }
    } finally {
      if (id === latest.current) {
        setBusy(false);
        setAutoDone(true);
      }
    }
  }

  const search = () => {
    if (busy || !date || !nights) return;
    run({ date, nights, adults, kids, dest, from });
  };

  const changeDest = (d: Dest) => {
    if (d !== dest) setDest(d);
  };
  const changeFrom = (f: From) => {
    if (f !== from) setFrom(f);
  };

  // The "filters" button on phones shows while the results are on screen.
  useEffect(() => {
    const el = results.current;
    if (!el || !hotels || auto) {
      setInResults(false);
      return;
    }
    const io = new IntersectionObserver(([e]) => setInResults(e.isIntersecting), { threshold: 0, rootMargin: "-80px 0px -80px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hotels, auto]);

  useEffect(() => {
    if (!filtersOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [filtersOpen]);

  const base = useMemo(() => hotels ?? [], [hotels]);

  const facets = useMemo(() => {
    const count = <K extends string | number>(keys: K[][]) => {
      const m = new Map<K, number>();
      for (const ks of keys) for (const k of new Set(ks)) m.set(k, (m.get(k) ?? 0) + 1);
      return Array.from(m.entries());
    };
    return {
      resorts: count<string>(base.map((h) => [nice(h.resort)])).sort((a, b) => b[1] - a[1]),
      stars: count<number>(base.map((h) => [h.stars])).sort((a, b) => b[0] - a[0]),
      meals: count<string>(base.map((h) => h.offers.map((o) => mealKey(o.meal)))).sort((a, b) => a[0].localeCompare(b[0])),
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
          .filter((o) => (filt.meals.length === 0 || filt.meals.includes(mealKey(o.meal))) && (min === null || o.price >= min) && (max === null || o.price <= max))
          .sort((a, b) => a.price - b.price);
        return { ...h, offers, from: offers[0]?.price ?? Infinity };
      })
      .filter((h) => {
        if (h.offers.length === 0) return false;
        if (q && !plain(h.name).includes(q)) return false;
        if (filt.resorts.length > 0 && !filt.resorts.includes(nice(h.resort))) return false;
        if (filt.stars.length > 0 && !filt.stars.includes(h.stars)) return false;
        return true;
      })
      .sort((a, b) =>
        sort === "priceDesc" ? b.from - a.from
        : sort === "stars" ? b.stars - a.stars || a.from - b.from
        : sort === "name" ? a.name.localeCompare(b.name)
        : a.from - b.from,
      );
  }, [base, filt, sort]);

  const activeFilters = (filt.name.trim() ? 1 : 0) + filt.resorts.length + (filt.min ? 1 : 0) + (filt.max ? 1 : 0) + filt.stars.length + filt.meals.length;

  // The best hotels under the search. First the hotels the agency chose with the cheapest date of each (computed by the server over the
  // whole season; a hotel with nothing free is replaced by the next one). Where there is no such list the cheapest hotels of the first
  // departure with a photo are shown.
  const best = useMemo<Featured[]>(() => {
    if (featured && featured.length > 0) return featured;
    const byPrice = [...base].sort((a, b) => a.from - b.from);
    const withPhoto = byPrice.filter((h) => h.image);
    return (withPhoto.length >= 4 ? withPhoto : [...withPhoto, ...byPrice.filter((h) => !h.image)])
      .slice(0, 8)
      .map((h) => ({ ...h, date: used?.date ?? "", nights: used?.nights ?? 0 }));
  }, [featured, base, used]);
  const featuredOn = !!featured && featured.length > 0;

  function openHotel(key: number) {
    setHotelKey(key);
    window.scrollTo({ top: 0 });
  }

  // a card of the best hotels: the hotel opens with its own cheapest date
  function openFeatured(h: Featured) {
    if (!h.date || !h.nights) return openHotel(h.key);
    setFeat({ hotel: h, used: { date: h.date, nights: h.nights, adults: 2, kids: [], dest, from } });
    window.scrollTo({ top: 0 });
  }

  function closeHotel() {
    setHotelKey(null);
    setFeat(null);
    setTimeout(() => (auto ? window.scrollTo({ top: 380 }) : results.current?.scrollIntoView({ block: "start" })), 30);
  }

  const people = used ? used.adults + used.kids.length : 0;
  const perPerson = lang === "sq" ? "për person" : "per person";
  const waAsk = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t.waAskText)}`;

  const filtersPanel = (
    <div className="rounded-3xl border border-white/10 bg-neutral-900 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-extrabold uppercase tracking-wider">{t.filters}</h2>
        {activeFilters > 0 && (
          <button type="button" onClick={() => setFilt(noFilt)} className="inline-flex min-h-[32px] items-center gap-1 text-xs font-bold text-red-400 hover:text-red-300">
            <X size={12} /> {t.clearFilters}
          </button>
        )}
      </div>

      <Group title={t.fName}>
        <input
          type="search"
          value={filt.name}
          onChange={(e) => {
            setFilt({ ...filt, name: e.target.value });
            setShown(12);
          }}
          placeholder={t.fNameHint}
          aria-label={t.fName}
          className={input}
        />
      </Group>

      {facets.resorts.length > 1 && (
        <Group title={t.fRegion}>
          {facets.resorts.map(([c, n]) => (
            <Check key={c} label={c} count={n} on={filt.resorts.includes(c)} onChange={() => { setFilt({ ...filt, resorts: toggle(filt.resorts, c) }); setShown(12); }} />
          ))}
        </Group>
      )}

      <Group title={t.fPrice}>
        <PriceSlider
          bounds={priceBounds}
          lo={filt.min ? Number(filt.min) : priceBounds[0]}
          hi={filt.max ? Number(filt.max) : priceBounds[1]}
          onChange={(lo, hi) => {
            setFilt({ ...filt, min: lo <= priceBounds[0] ? "" : String(lo), max: hi >= priceBounds[1] ? "" : String(hi) });
            setShown(12);
          }}
        />
      </Group>

      {facets.stars.length > 1 && (
        <Group title={t.fStars}>
          {facets.stars.map(([s, n]) => (
            <Check key={s} label={"★".repeat(s)} count={n} on={filt.stars.includes(s)} onChange={() => { setFilt({ ...filt, stars: toggle(filt.stars, s) }); setShown(12); }} />
          ))}
        </Group>
      )}

      {facets.meals.length > 0 && (
        <Group title={t.fMeal}>
          {facets.meals.map(([m, n]) => (
            <Check key={m} label={mealLabel(m, lang)} count={n} on={filt.meals.includes(m)} onChange={() => { setFilt({ ...filt, meals: toggle(filt.meals, m) }); setShown(12); }} />
          ))}
        </Group>
      )}
    </div>
  );

  if (feat) {
    return (
      <SavaHotel
        t={t}
        lang={lang}
        hotel={feat.hotel}
        used={feat.used}
        onBack={closeHotel}
        onNewSearch={() => {
          const u = feat.used;
          setFeat(null);
          setDate(u.date);
          run(u);
        }}
      />
    );
  }

  const current = hotelKey !== null && used ? (base.find((h) => h.key === hotelKey) ?? null) : null;
  if (current && used) {
    return (
      <SavaHotel
        t={t}
        lang={lang}
        hotel={current}
        used={used}
        onBack={closeHotel}
        onNewSearch={() => {
          setHotelKey(null);
          run(used);
        }}
      />
    );
  }

  return (
    <>
      {/* Top */}
      <section className="relative px-5 pb-10 pt-28 sm:pb-14 sm:pt-40">
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          <motion.div
            className="absolute inset-0"
            initial={{ scale: 1.12 }}
            animate={reduceMotion ? { scale: 1.04 } : { scale: [1.04, 1.12, 1.04] }}
            transition={reduceMotion ? { duration: 0 } : { duration: 28, repeat: Infinity, ease: "easeInOut" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/destinations/antalya/hero.jpg" alt="" className="h-full w-full object-cover object-[50%_55%]" />
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/10 to-transparent" />
        </div>
        <div className="relative mx-auto max-w-6xl">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">{t.heroEyebrow}</p>
          <h1 className="mt-3 max-w-3xl text-balance text-[28px] font-extrabold leading-[1.1] tracking-tight sm:text-5xl">{t.heroTitle(t.dest[dest])}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-gray-200 sm:text-base">{t.heroText}</p>

          <div className="mt-7">
            <SavaBar
              t={t}
              lang={lang}
              dest={dest}
              onDest={changeDest}
              from={from}
              onFrom={changeFrom}
              dates={dates}
              datesErr={datesErr}
              date={date}
              onDate={setDate}
              nightsList={nightsList}
              nights={nights}
              onNights={setNights}
              adults={adults}
              onAdults={setAdults}
              kids={kids}
              onKids={setKids}
              loading={busy}
              error={error}
              onSearch={search}
            />
          </div>
        </div>
      </section>

      {/* The best hotels under the search, before the first search of the visitor */}
      {(featured === null || featuredOn || (hotels === null ? !autoDone : auto)) && (
        <section className="px-5 pb-14">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.offersHead}</h2>
            {featuredOn ? (
              <p className="mt-1 text-sm text-gray-400">
                {t.bestSub} · {t.flightFrom[from]} + hotel
              </p>
            ) : used && auto ? (
              <p className="mt-1 text-sm text-gray-400">
                {show(used.date)} - {show(day(used.date, used.nights))} · {used.nights} {t.nightsLabel} · {people} {t.people} · {t.flightFrom[used?.from ?? from]} + hotel
              </p>
            ) : (
              <p className="mt-1 text-sm text-gray-400">{t.offersLoading}</p>
            )}

            <ul className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
              {(featured === null || (!hotels && !featuredOn)) &&
                Array.from({ length: 4 }, (_, i) => <li key={i} className="h-80 w-[80%] shrink-0 animate-pulse rounded-3xl bg-neutral-900 sm:w-auto" />)}
              {featured !== null && (hotels || featuredOn) &&
                best.map((h) => (
                  <li key={h.key} className="flex w-[80%] shrink-0 snap-center sm:w-auto sm:shrink">
                    <Tilt className="h-full w-full rounded-3xl">
                      <button
                        type="button"
                        onClick={() => openFeatured(h)}
                        className="group flex h-full w-full flex-col overflow-hidden rounded-3xl border border-red-600/50 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black text-left transition duration-300 hover:border-red-500"
                      >
                        <span className="relative block aspect-[4/3] shrink-0 overflow-hidden bg-gradient-to-br from-neutral-800 to-neutral-950">
                          {h.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={h.image} alt={nice(h.name)} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center text-xs text-gray-500">{t.noPhoto}</span>
                          )}
                          <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent" />
                          <span className="absolute left-3 top-3 flex items-center gap-0.5 rounded-full bg-black/60 px-2.5 py-1 text-amber-400 backdrop-blur">
                            {Array.from({ length: h.stars }, (_, k) => (
                              <Star key={k} size={11} fill="currentColor" />
                            ))}
                          </span>
                          <span className="absolute bottom-3 left-3 flex items-center gap-1 text-xs font-semibold text-white">
                            <MapPin size={12} /> {nice(h.resort)}
                          </span>
                        </span>
                        <span className="flex flex-1 flex-col p-4">
                          <span className="line-clamp-2 min-h-[2.6em] text-balance text-base font-extrabold leading-snug">{nice(h.name)}</span>
                          <span className="mt-auto flex items-end justify-between gap-3 border-t border-white/10 pt-3">
                            <span className="flex items-center gap-1.5 text-[11px] text-gray-400">
                              <Plane size={12} className="text-red-500" />
                              {h.date ? (
                                <span>
                                  {show(h.date)} · {h.nights} {t.nightsLabel}
                                </span>
                              ) : (
                                t.flightFrom[from]
                              )}
                            </span>
                            <span className="text-right">
                              <span className="block text-[10px] uppercase tracking-wider text-gray-400">{t.from}</span>
                              <span className="block text-2xl font-extrabold leading-none text-white">{euro(h.from)}</span>
                              <span className="block text-[11px] text-gray-400">~{euro(Math.round(h.from / 2))} {perPerson}</span>
                            </span>
                          </span>
                        </span>
                      </button>
                    </Tilt>
                  </li>
                ))}
            </ul>
            {featured !== null && (hotels || featuredOn) && <p className="mx-auto mt-8 max-w-3xl text-center text-xs leading-relaxed text-gray-500">{t.includes}</p>}
          </div>
        </section>
      )}

      {/* Results */}
      {hotels && used && !auto && (
      <section ref={results} className="scroll-mt-24 px-5 pb-16">
        <div className="mx-auto max-w-6xl">
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <p className="text-sm font-semibold text-gray-300">
                  {list.length} {t.shownOf} {base.length} {base.length === 1 ? t.foundOne : t.found}
                  <span className="font-normal text-gray-500">
                    {" "}· {t.dest[used.dest]} · {show(used.date)} · {used.nights} {t.nightsLabel} · {people} {t.people}
                  </span>
                </p>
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

              <div className="mt-5 lg:grid lg:grid-cols-[17.5rem_1fr] lg:items-start lg:gap-6">
                <aside className="mb-5 hidden lg:sticky lg:top-24 lg:mb-0 lg:block lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">{base.length > 0 && filtersPanel}</aside>
                <div className="min-w-0">
                  {base.length === 0 ? (
                    <p className="rounded-2xl border border-white/10 bg-neutral-900 p-6 text-center text-gray-300">{t.none}</p>
                  ) : list.length === 0 ? (
                    <p className="rounded-2xl border border-white/10 bg-neutral-900 p-6 text-center text-gray-300">{t.noMatch}</p>
                  ) : (
                    <ul className="space-y-4">
                      {list.slice(0, shown).map((h) => {
                        const meals = Array.from(new Set<string>(h.offers.map((o) => mealKey(o.meal))));
                        const top = h.offers[0];
                        return (
                          <li key={h.key}>
                            <Tilt max={3} className="overflow-hidden rounded-3xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black transition duration-300 hover:border-red-500">
                              <div className="grid sm:grid-cols-[16rem_1fr]">
                                <div className="relative aspect-[16/10] bg-gradient-to-br from-neutral-800 to-neutral-950 sm:aspect-auto sm:min-h-[11rem]">
                                  {h.image ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={h.image} alt={nice(h.name)} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                                  ) : (
                                    <span className="absolute inset-0 flex items-center justify-center text-xs text-gray-500">{t.noPhoto}</span>
                                  )}
                                </div>
                                <div className="flex flex-col p-4 sm:p-5">
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <h2 className="text-balance text-lg font-extrabold leading-tight">{nice(h.name)}</h2>
                                      <p className="mt-1 flex flex-wrap items-center gap-1 text-amber-400">
                                        {Array.from({ length: h.stars }, (_, i) => (
                                          <Star key={i} size={14} fill="currentColor" />
                                        ))}
                                        <span className="ml-2 inline-flex items-center gap-1 text-xs font-medium text-gray-300">
                                          <MapPin size={12} /> {nice(h.resort)}
                                        </span>
                                      </p>
                                    </div>
                                    <div className="shrink-0 text-right">
                                      <p className="text-[11px] uppercase tracking-wider text-gray-400">{t.from}</p>
                                      <p className="text-2xl font-extrabold leading-none">{euro(h.from)}</p>
                                      <p className="mt-1 text-[11px] text-gray-400">{t.forGroup}</p>
                                      <p className="text-[11px] text-gray-400">~{euro(Math.round(h.from / Math.max(people, 1)))} {perPerson}</p>
                                    </div>
                                  </div>
                                  <div className="mt-3 flex flex-wrap gap-1.5">
                                    {meals.map((m) => (
                                      <span key={m} className="rounded-full border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-gray-300">
                                        {mealLabel(m, lang)}
                                      </span>
                                    ))}
                                  </div>
                                  <p className="mt-3 flex items-center gap-1.5 text-xs text-gray-400">
                                    <Plane size={13} /> {t.flightFrom[used.from]} + hotel
                                  </p>
                                  {top.seats === "F" && <p className="mt-1 text-xs text-amber-400">{t.fewSeats}</p>}
                                  <button
                                    type="button"
                                    onClick={() => openHotel(h.key)}
                                    className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold transition hover:bg-red-500 sm:w-auto sm:self-start"
                                  >
                                    {t.viewHotel}
                                  </button>
                                </div>
                              </div>
                            </Tilt>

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

              <p className="mx-auto mt-8 max-w-3xl text-center text-xs leading-relaxed text-gray-500">{t.includes}</p>
            </>
        </div>
      </section>
      )}

      {/* One line to WhatsApp, the single call to action of the site */}
      <section className="px-5 pb-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-3 rounded-3xl border border-white/10 bg-neutral-900 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <p className="text-sm text-gray-300">{t.waAsk}</p>
          <a
            href={waAsk}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold text-white transition hover:bg-red-500"
          >
            <MessageCircle size={16} aria-hidden="true" /> {t.wa}
          </a>
        </div>
      </section>

      {!partner && <DestinationActivities destination="antalya" />}

      {hotels && !auto && (inResults || filtersOpen) && (
        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          aria-label={t.showFilters}
          className="fixed bottom-5 left-1/2 z-40 inline-flex min-h-[48px] -translate-x-1/2 items-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold text-white shadow-xl shadow-black/50 transition active:scale-95 lg:hidden"
        >
          <SlidersHorizontal size={16} /> {t.showFilters}
          {activeFilters > 0 && <span className="rounded-full bg-white px-1.5 text-xs font-extrabold text-red-600">{activeFilters}</span>}
        </button>
      )}

      {hotels && !auto && filtersOpen && (
        <div className="fixed inset-0 z-[90] lg:hidden" role="dialog" aria-modal="true" aria-label={t.showFilters}>
          <div className="absolute inset-0 bg-black/70" onClick={() => setFiltersOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl border-t border-white/15 bg-neutral-950">
            <div className="flex items-center justify-between px-5 pb-2 pt-4">
              <p className="text-lg font-extrabold">{t.showFilters}</p>
              <button type="button" onClick={() => setFiltersOpen(false)} aria-label={t.close} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto px-5 pb-4">{filtersPanel}</div>
            <div className="border-t border-white/10 p-4">
              <button type="button" onClick={() => setFiltersOpen(false)} className="min-h-[50px] w-full rounded-full bg-red-600 text-sm font-bold text-white">
                {t.showHotels} ({list.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
