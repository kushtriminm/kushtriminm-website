"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MapPin, MessageCircle, Plane, RefreshCw, SlidersHorizontal, Star, X } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { supabase } from "@/lib/supabase";
import { FeaturedOffers, type Featured } from "./Extras";
import DestinationActivities from "@/components/activities/DestinationActivities";
import Tilt from "@/components/ui/Tilt";
import Filters, { noFilt, type Facets, type Filt } from "./Filters";
import HotelPage from "./HotelPage";
import SavaHotelPage from "@/components/sava/SavaHotel";
import { setPartnerToken, words as savaWords } from "@/components/sava/savaText";
import { fetchSava, loadMap, mergeSava, savaCan, type SavaFound } from "./savaMerge";
import SearchBar from "./SearchBar";
import {
  WHATSAPP,
  callPackages,
  euro,
  labels,
  regionOfCity,
  regions,
  roomType,
  roomTypes,
  show,
  boardNames,
  type Departure,
  type Flight,
  type Found,
  type HotelInfo,
  type HotelOption,
  type PartnerInfo,
  type RoomIn,
  type RoomType,
  type Stay,
} from "./shared";

type SearchAnswer = { stay: Stay; flights: Flight[]; hotels: Found[]; complete?: boolean };
const partyOf = (rooms: RoomIn[]) => rooms.reduce((n, r) => n + r.adults + r.childAges.length, 0);

// The hotels shown as offers under the search (Serry Beach, Jaz Elite Asteria, Pickalbatros Citadel,
// Rixos Premium Magawish, Steigenberger Aldau Beach, Jaz Elite Casa Del Mar Beach).
const FEATURED_IDS = [
  "cmwzj1vl4033oqeq12qfh4qd1",
  "cmwzj1tgr02ioqeq1hzir5u4a",
  "cmwzj1un802u6qeq1za34ikw0",
  "cmwzj1v6j02ziqeq12byo68ap",
  "cmwzj1vx70376qeq1hl1r31bf",
  "cmwzj1th902iuqeq1b9gd3pbz",
  "cmwzj1w050380qeq1tgr6gzia",
  "cmwzj1td502hiqeq1hzdxs1nr",
  // reserves: they fill the row when one of the first eight has no price on that date
  "cmwzj1tnm02kuqeq1df3kdj10",
  "cmwzj1vzi037uqeq1k243o8l2",
  "cmwzj1w0t0386qeq19pc08xr4",
  "cmwzj1thx02j0qeq17zcw1nfr",
];

const HOTEL_COLUMNS =
  "id,name,stars,photo:photos->0->>url,beach:data->beachDistanceM,city:data->address->city->name->>en,facilities:data->facilities";

// Hotels already loaded in this visit are kept, so a new search or the next page does not ask for them again.
const hotelMemory = new Map<string, HotelInfo>();

async function loadContent(ids: string[]): Promise<Record<string, HotelInfo>> {
  const map: Record<string, HotelInfo> = {};
  const missing: string[] = [];
  for (const id of ids) {
    const known = hotelMemory.get(id);
    if (known) map[id] = known;
    else missing.push(id);
  }
  if (missing.length > 0) {
    const { data: rows } = await supabase.from("etc_hotels").select(HOTEL_COLUMNS).in("id", missing);
    for (const r of (rows ?? []) as unknown as HotelInfo[]) {
      hotelMemory.set(r.id, r);
      map[r.id] = r;
    }
  }
  return map;
}

export default function EgyptView({ partner }: { partner?: PartnerInfo } = {}) {
  const { lang } = useLang();
  const t = labels[lang];
  const reduceMotion = useReducedMotion();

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
  // The floating "Filters" button on phones shows while the results are on screen.
  const [inResults, setInResults] = useState(false);
  const [shown, setShown] = useState(12);
  const [hotelId, setHotelId] = useState<string | null>(null);
  // A hotel chosen by name in the search box: the results then show only that hotel.
  const [pick, setPick] = useState<HotelOption | null>(null);
  const results = useRef<HTMLDivElement>(null);
  const offerFlights = useRef<Flight[]>([]);

  const [featured, setFeatured] = useState<Featured | null>(null);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [fromFeatured, setFromFeatured] = useState(false);
  // true while only the first prices (Sava) are on the screen and the rest is still on its way
  const [partial, setPartial] = useState(false);
  const seq = useRef(0);

  // A partner agency books a Sava hotel here too: the request is saved under their agency.
  useEffect(() => {
    if (!partner) return;
    setPartnerToken(async () => (await partner.sb.auth.getSession()).data.session?.access_token ?? null);
    return () => setPartnerToken(null);
  }, [partner]);

  const isOpen = (d: Departure, n: number) => d.stays.some((s) => s.nights === n && s.seats !== "sold_out");

  // The real flight dates of the chosen place. The first date and a usual number of nights are chosen at once,
  // and the cheapest offers of that flight are shown under the search.
  useEffect(() => {
    let alive = true;
    // The details of the offered hotels are known in advance: they load while the dates and prices are on their way.
    const featuredContent = loadContent(FEATURED_IDS).catch(() => ({}) as Record<string, HotelInfo>);
    callPackages<{ items?: Departure[] }>({ action: "departures", regionId })
      .then(async ({ status, data }) => {
        if (!alive) return;
        if (status >= 400 || !data.items) return setDepError(true);
        const items = data.items;
        setDepartures(items);

        const all = Array.from(new Set(items.flatMap((d) => d.stays.filter((x) => x.seats !== "sold_out").map((x) => x.nights)))).sort((a, b) => a - b);
        const n = all.includes(7) ? 7 : all.includes(6) ? 6 : (all[0] ?? 0);
        const first = items.find((d) => isOpen(d, n));
        setNights(n);
        setDate(first?.date ?? "");

        if (!first || !n) return setFeaturedLoading(false);
        const featRooms: RoomIn[] = [{ adults: 2, childAges: [] }];
        const featStay: Stay = { regionId, departure: first.date, nights: n, rooms: featRooms, travellers: 2 };
        const only = new Set(FEATURED_IDS);
        const rank = (h: Found) => FEATURED_IDS.indexOf(h.hotelId);
        // Sava answers in a few seconds: its prices show first, ETC's replace them when they arrive (the cheaper one of each hotel stays).
        const savaP = regionId === regions[0].id ? Promise.all([fetchSava(first.date, n, featRooms), loadMap()]) : Promise.resolve(null);
        let etcDone = false;
        savaP.then(async (sv) => {
          if (!sv || !sv[0] || etcDone || !alive) return;
          const m = mergeSava([], sv[0], sv[1], 2, {}, only);
          if (m.hotels.length === 0) return;
          const hotels = m.hotels.sort((a, b) => rank(a) - rank(b)).slice(0, 8);
          const content = { ...(await featuredContent), ...(await loadContent(hotels.map((h) => h.hotelId))) };
          if (!alive || etcDone) return;
          setFeatured({ stay: featStay, hotels, content });
          setFeaturedLoading(false);
        });
        try {
          const r = await callPackages<Partial<SearchAnswer>>({
            action: "search", regionId, departure: first.date, nights: n, rooms: featRooms, top: 12, hotelIds: FEATURED_IDS,
          });
          etcDone = true;
          if (!alive) return;
          if (r.status < 400 && r.data.hotels && r.data.stay) {
            let hotels: Found[] = r.data.hotels;
            const sv = await savaP;
            if (sv && sv[0]) {
              const base = await loadContent(hotels.map((h) => h.hotelId));
              hotels = mergeSava(hotels, sv[0], sv[1], 2, base, only).hotels.sort((a, b) => rank(a) - rank(b));
            }
            const content = { ...(await featuredContent), ...(await loadContent(hotels.map((h) => h.hotelId))) };
            if (!alive) return;
            setFeatured({ stay: r.data.stay, hotels: hotels.slice(0, 8), content });
            offerFlights.current = r.data.flights ?? [];
          }
        } catch {
          etcDone = true; /* the offers are only a bonus */
        }
        if (alive) setFeaturedLoading(false);
      })
      .catch(() => alive && setDepError(true));
    return () => {
      alive = false;
    };
  }, [regionId]);

  useEffect(() => {
    const el = results.current;
    if (!el || !answer) return setInResults(false);
    const io = new IntersectionObserver(([e]) => setInResults(e.isIntersecting), { threshold: 0, rootMargin: "-80px 0px -80px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [answer, hotelId]);

  // The filters sheet locks the page behind it.
  useEffect(() => {
    if (!filtersOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [filtersOpen]);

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
    setFeatured(null);
    setFeaturedLoading(true);
  }

  function chooseHotel(h: HotelOption | null) {
    setPick(h);
    const r = h ? regionOfCity(h.city) : null;
    if (r) changeRegion(r);
  }

  // A different number of nights: keep the date if it has that stay, otherwise take the next date that has it.
  function changeNights(n: number) {
    setNights(n);
    const cur = departures?.find((d) => d.date === date);
    if (cur && isOpen(cur, n)) return;
    const next = (departures ?? []).find((d) => d.date >= date && isOpen(d, n)) ?? (departures ?? []).find((d) => isOpen(d, n));
    setDate(next?.date ?? "");
  }

  function pickDate(d: Departure) {
    setDate(d.date);
  }

  // The offers under the search open straight on the hotel page.
  function openOffer(id: string) {
    if (!featured) return;
    setContent((prev) => ({ ...prev, ...featured.content }));
    setAnswer({ stay: featured.stay, flights: offerFlights.current, hotels: featured.hotels });
    setFromFeatured(true);
    setHotelId(id);
    window.scrollTo({ top: 0 });
  }

  async function search() {
    if (loading) return;
    setError("");
    if (!date || !nights) return setError(t.pickDate);

    const id = ++seq.current;
    setLoading(true);
    setHotelId(null);
    setFromFeatured(false);
    setPartial(false);
    const stayNow: Stay = { regionId, departure: date, nights, rooms, travellers: partyOf(rooms) };
    const scroll = () => setTimeout(() => results.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    // Sava's prices come in a few seconds; ETC asks the hotels one by one and can take much longer.
    const savaP = regionId === regions[0].id && savaCan(rooms) ? Promise.all([fetchSava(date, nights, rooms), loadMap()]) : Promise.resolve(null);
    let etcDone = false;
    let shown = false;

    const showSavaOnly = async (final: boolean) => {
      const sv = await savaP;
      if (!sv || !sv[0] || sv[0].length === 0 || id !== seq.current) return false;
      const m = mergeSava([], sv[0], sv[1], stayNow.travellers, {});
      if (m.hotels.length === 0) return false;
      const c = await loadContent(m.hotels.map((h) => h.hotelId).filter((x) => !x.startsWith("s:"))).catch(() => ({}) as Record<string, HotelInfo>);
      if (id !== seq.current || (!final && etcDone)) return false;
      setContent({ ...c, ...m.extra });
      setAnswer({ stay: stayNow, flights: [], hotels: m.hotels });
      setFilt(pick ? { ...noFilt, name: pick.name } : noFilt);
      setShown(12);
      setPartial(!final);
      if (!shown) scroll();
      shown = true;
      return true;
    };
    void showSavaOnly(false);

    try {
      let { status, data } = await callPackages<Partial<SearchAnswer>>({ action: "search", regionId, departure: date, nights, rooms });
      // ETC may still be asking the hotels ("complete": false): ask again, up to two more times.
      for (let again = 0; again < 2 && status < 400 && data.complete === false; again++) {
        await new Promise((r) => setTimeout(r, 2500));
        ({ status, data } = await callPackages<Partial<SearchAnswer>>({ action: "search", regionId, departure: date, nights, rooms }));
      }
      etcDone = true;
      if (status === 429 || data.error === "too_many" || data.error === "rate_limited") throw new Error("tooMany");
      if (data.error === "not_charter_date") throw new Error("notCharter");
      if (data.error === "stays_per_day") throw new Error("stayLimit");
      if (status >= 400 || !data.hotels || !data.stay) throw new Error("error");

      let hotels: Found[] = data.hotels;
      let extra: Record<string, HotelInfo> = {};
      const sv = await savaP;
      if (sv && sv[0]) {
        const base = await loadContent(hotels.map((h) => h.hotelId));
        const m = mergeSava(hotels, sv[0], sv[1], data.stay.travellers, base);
        hotels = m.hotels;
        extra = m.extra;
      }
      const c = await loadContent(hotels.map((h) => h.hotelId).filter((x) => !x.startsWith("s:")));
      if (id !== seq.current) return;
      setContent({ ...c, ...extra });
      setAnswer({ stay: data.stay, flights: data.flights ?? [], hotels });
      setPartial(false);
      setFilt(pick ? { ...noFilt, name: pick.name } : noFilt);
      setShown(12);
      if (!shown) scroll();
    } catch (err) {
      etcDone = true;
      // ETC did not answer, but Sava did: those prices stay on the screen.
      if (await showSavaOnly(true)) return;
      if (id !== seq.current) return;
      const key = err instanceof Error ? err.message : "error";
      setError(key in t ? (t as Record<string, string>)[key] : t.error);
    } finally {
      if (id === seq.current) setLoading(false);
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

  // A hotel whose cheaper price is Sava's opens on the Sava hotel page (the request goes to Sava's side).
  const openSava = (open as SavaFound | null)?.sava;
  if (open && answer && openSava) {
    const room = answer.stay.rooms[0];
    return (
      <SavaHotelPage
        t={savaWords[lang]}
        lang={lang}
        hotel={openSava}
        used={{ date: answer.stay.departure, nights: answer.stay.nights, adults: room?.adults ?? 2, kids: room?.childAges ?? [], dest: "hurghada", from: "skp" }}
        onBack={() => {
          setHotelId(null);
          if (fromFeatured) {
            setAnswer(null);
            setFromFeatured(false);
            window.scrollTo({ top: 0 });
          } else {
            setTimeout(() => results.current?.scrollIntoView({ block: "start" }), 30);
          }
        }}
        onNewSearch={() => {
          setHotelId(null);
          setAnswer(null);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  // The hotel page replaces the results; "back" returns to the same list.
  if (open && answer && content[open.hotelId]) {
    return (
      <HotelPage
        info={content[open.hotelId]}
        offers={open.offers}
        stay={answer.stay}
        flights={answer.flights}
        partner={partner}
        onBack={() => {
          setHotelId(null);
          if (fromFeatured) {
            setAnswer(null);
            setFromFeatured(false);
            window.scrollTo({ top: 0 });
          } else {
            setTimeout(() => results.current?.scrollIntoView({ block: "start" }), 30);
          }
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
      <section className={`relative px-5 pb-10 sm:pb-14 ${partner ? "pt-44 sm:pt-60" : "pt-28 sm:pt-52"}`}>
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          {/* A wide photo of the coast, slowly drifting like on the other pages */}
          <motion.div
            className="absolute inset-0"
            initial={{ scale: 1.12 }}
            animate={reduceMotion ? { scale: 1.04 } : { scale: [1.04, 1.12, 1.04] }}
            transition={reduceMotion ? { duration: 0 } : { duration: 28, repeat: Infinity, ease: "easeInOut" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/destinations/egypt/reef.jpg" alt="" className="h-full w-full object-cover object-[60%_55%]" />
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/10 to-transparent" />
        </div>
        <div className="relative mx-auto max-w-6xl">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">{partner ? `Partner · ${partner.name}` : t.eyebrow}</p>
          <h1 className="mt-3 max-w-3xl text-balance text-[28px] font-extrabold leading-[1.1] tracking-tight sm:text-5xl">{t.title}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-gray-200 sm:text-base">{t.intro}</p>

          <div className="mt-7">
            <SearchBar
              t={t}
              lang={lang}
              regionId={regionId}
              onRegion={changeRegion}
              pick={pick}
              onHotel={chooseHotel}
              departures={departures}
              depError={depError}
              date={date}
              nights={nights}
              rooms={rooms}
              onDate={pickDate}
              onNights={changeNights}
              onRooms={setRooms}
              loading={loading}
              error={error}
              onSearch={search}
            />
          </div>
        </div>
      </section>

      {/* Results */}
      <section ref={results} className="scroll-mt-24 px-5 pb-16">
        <div className="mx-auto max-w-6xl">
          {answer && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <p className="text-sm font-semibold text-gray-300">
                  {list.length} {t.shownOf} {base.length} {base.length === 1 ? t.foundOne : t.found}
                  <span className="font-normal text-gray-500">
                    {" "}· {region[lang]} · {show(answer.stay.departure)} · {answer.stay.nights} {t.nightsLabel} · {answer.stay.travellers} {t.people}
                  </span>
                </p>
                {partial && (
                  <p className="w-full text-xs font-semibold text-amber-400">
                    {lang === "sq" ? "Këto janë çmimet e para. Po kërkojmë edhe çmime të tjera, lista përditësohet vetë." : "These are the first prices. We are looking for more, the list updates by itself."}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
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
                <aside className="mb-5 hidden lg:sticky lg:top-24 lg:mb-0 lg:block lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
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
                    const boards = Array.from(new Set<string>(h.offers.map((o) => o.board as string)));
                    return (
                      <li key={h.hotelId}>
                       <Tilt max={3} className="overflow-hidden rounded-3xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black transition duration-300 hover:border-red-500">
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
                              className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold transition hover:bg-red-500 sm:w-auto sm:self-start"
                            >
                              {t.view}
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

              <p className="mt-8 text-center text-xs leading-relaxed text-gray-500">{t.note}</p>
              <p className="mt-2 text-center text-xs leading-relaxed text-gray-500">{t.skopje}</p>
              {!partner && <p className="mt-2 text-center text-[11px] uppercase tracking-wider text-gray-600">{t.powered}</p>}
            </>
          )}

        </div>
      </section>

      {answer && (inResults || filtersOpen) && (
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

      {answer && filtersOpen && (
        <div className="fixed inset-0 z-[90] lg:hidden" role="dialog" aria-modal="true" aria-label={t.showFilters}>
          <div className="absolute inset-0 bg-black/70" onClick={() => setFiltersOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl border-t border-white/15 bg-neutral-950">
            <div className="flex items-center justify-between px-5 pb-2 pt-4">
              <p className="text-lg font-extrabold">{t.showFilters}</p>
              <button type="button" onClick={() => setFiltersOpen(false)} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto px-5 pb-4">
              <Filters t={t} lang={lang} filt={filt} setFilt={(f) => { setFilt(f); setShown(12); }} facets={facets} priceBounds={priceBounds} active={activeFilters} />
            </div>
            <div className="border-t border-white/10 p-4">
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="min-h-[50px] w-full rounded-full bg-red-600 text-sm font-bold text-white"
              >
                {t.showHotels} ({list.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {!answer && <FeaturedOffers t={t} data={featured} loading={featuredLoading} onOpen={openOffer} />}

      {!partner && <DestinationActivities destination="egypt" />}
    </>
  );
}
