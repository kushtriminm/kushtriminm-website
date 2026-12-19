"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { ChevronDown, Loader2, MapPin, MessageCircle, Search, Star } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { supabase } from "@/lib/supabase";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/live-types";

// All the words on this page, in both languages. Change them here.
const labels = {
  sq: {
    eyebrow: "Egjipt",
    title: "Pushime në Egjipt",
    intro:
      "Hurgada, Sharm el-Sheikh, Marsa Alam dhe më shumë. Zgjidh datat dhe shiko hotelet me çmime të vërteta, pastaj na dërgo kërkesën në WhatsApp.",
    where: "Ku",
    checkIn: "Data e mbërritjes",
    nights: "Netë",
    adults: "Të rritur",
    children: "Fëmijë",
    childAge: "Mosha e fëmijës",
    years: "vjeç",
    search: "Kërko hotele",
    searching: "Po kërkojmë hotelet...",
    found: "hotele të gjetura",
    foundOne: "hotel i gjetur",
    sort: "Rendit",
    cheapest: "Çmimi: më i ulët",
    stars: "Yjet",
    allStars: "Të gjitha",
    boardAll: "Çdo shërbim",
    from: "nga",
    total: "gjithsej",
    perPerson: "për person",
    forStay: "për qëndrimin",
    nightsLabel: "net",
    offers: "Ofertat",
    hideOffers: "Fshih ofertat",
    showOffers: "Shiko ofertat",
    refundable: "Anulim me kushte",
    nonRefundable: "Pa rimbursim",
    cancelTitle: "Nëse anulohet pasi të konfirmohet:",
    cancelFree: "Para se ta konfirmojmë ne, kërkesa mund të tërhiqet pa pagesë.",
    from2: "nga",
    request: "Dërgo kërkesën në WhatsApp",
    more: "Shfaq më shumë hotele",
    none: "Nuk gjetëm hotele për këto data. Provo data të tjera ose na shkruaj.",
    error: "Kërkimi nuk po punon tani. Provo përsëri pas pak ose na shkruaj në WhatsApp.",
    tooMany: "Shumë kërkime. Prit pak minuta dhe provo përsëri.",
    pastDate: "Zgjidh një datë në të ardhmen.",
    farDate: "Mund të kërkosh deri në një vit përpara.",
    note:
      "Çmimet janë orientuese dhe për qëndrimin e plotë. Ne ta konfirmojmë disponueshmërinë dhe çmimin final në WhatsApp para çdo pagese.",
    powered: "Powered by ETC Travel",
    beach: "Plazhi",
    beachDirect: "Direkt në plazh",
    facilities: "Facilitetet",
    askTitle: "Nuk po gjen atë që kërkon?",
    askText: "Na shkruaj datat dhe buxhetin, dhe ta gjejmë ne pushimin më të mirë.",
    ask: "Na shkruaj në WhatsApp",
    askMessage: "Përshëndetje! Dua të pyes për një pushim në Egjipt.",
    photoSoon: "Foto së shpejti",
    adultsShort: "të rritur",
    childrenShort: "fëmijë",
    msgIntro: "Përshëndetje! Dua të rezervoj këtë ofertë nga faqja:",
    msgHotel: "Hoteli",
    msgRoom: "Dhoma",
    msgBoard: "Shërbimi",
    msgDates: "Datat",
    msgPeople: "Persona",
    msgPrice: "Çmimi i treguar",
    msgEnd: "Ju lutem konfirmoni disponueshmërinë dhe çmimin.",
  },
  en: {
    eyebrow: "Egypt",
    title: "Holidays in Egypt",
    intro:
      "Hurghada, Sharm el-Sheikh, Marsa Alam and more. Pick your dates and see hotels with real prices, then send us your request on WhatsApp.",
    where: "Where",
    checkIn: "Check-in date",
    nights: "Nights",
    adults: "Adults",
    children: "Children",
    childAge: "Child's age",
    years: "years",
    search: "Search hotels",
    searching: "Searching hotels...",
    found: "hotels found",
    foundOne: "hotel found",
    sort: "Sort",
    cheapest: "Price: lowest first",
    stars: "Stars",
    allStars: "All",
    boardAll: "Any board",
    from: "from",
    total: "total",
    perPerson: "per person",
    forStay: "for the stay",
    nightsLabel: "nights",
    offers: "Offers",
    hideOffers: "Hide offers",
    showOffers: "See offers",
    refundable: "Cancellable with conditions",
    nonRefundable: "Non-refundable",
    cancelTitle: "If cancelled after it is confirmed:",
    cancelFree: "Before we confirm it, a request can be withdrawn without a fee.",
    from2: "from",
    request: "Send request on WhatsApp",
    more: "Show more hotels",
    none: "We found no hotels for these dates. Try other dates or message us.",
    error: "Search is not working right now. Try again in a moment or message us on WhatsApp.",
    tooMany: "Too many searches. Wait a few minutes and try again.",
    pastDate: "Pick a date in the future.",
    farDate: "You can search up to one year ahead.",
    note:
      "Prices are indicative and for the whole stay. We confirm availability and the final price with you on WhatsApp before any payment.",
    powered: "Powered by ETC Travel",
    beach: "Beach",
    beachDirect: "Right on the beach",
    facilities: "Facilities",
    askTitle: "Can't find what you are looking for?",
    askText: "Send us your dates and budget and we will find the best holiday for you.",
    ask: "Message us on WhatsApp",
    askMessage: "Hello! I would like to ask about a holiday in Egypt.",
    photoSoon: "Photo coming soon",
    adultsShort: "adults",
    childrenShort: "children",
    msgIntro: "Hello! I would like to book this offer from the website:",
    msgHotel: "Hotel",
    msgRoom: "Room",
    msgBoard: "Board",
    msgDates: "Dates",
    msgPeople: "Guests",
    msgPrice: "Price shown",
    msgEnd: "Please confirm availability and the price.",
  },
};

// The places ETC offers in Egypt (the numbers are ETC's own ids; the list can be updated from the "destinations" list of the ETC API).
const places: { id: string; sq: string; en: string }[] = [
  { id: "cmwuw8bbl000r7wq1ijwu94hi", sq: "Hurgada", en: "Hurghada" },
  { id: "cty_sharm", sq: "Sharm el-Sheikh", en: "Sharm El Sheikh" },
  { id: "cty_marsa_alam", sq: "Marsa Alam", en: "Marsa Alam" },
  { id: "cmwuw8bbu000t7wq1tam3s73h", sq: "Makadi Bay", en: "Makadi Bay" },
  { id: "cmwuw8bbz000v7wq1rom8vm7w", sq: "El Gouna", en: "El Gouna" },
  { id: "cmwuw8bbq000s7wq1xw74liah", sq: "Sahl Hasheesh", en: "Sahl Hasheesh" },
  { id: "cmwuw8bbw000u7wq185r9yb3i", sq: "Soma Bay", en: "Soma Bay" },
  { id: "cty_safaga", sq: "Safaga", en: "Safaga" },
  { id: "cty_el_quseir", sq: "El Quseir", en: "El Quseir" },
  { id: "cty_cairo", sq: "Kajro", en: "Cairo" },
  { id: "cty_luxor", sq: "Luksor", en: "Luxor" },
];

const boardNames: Record<string, { sq: string; en: string }> = {
  RO: { sq: "Vetëm dhoma", en: "Room only" },
  BB: { sq: "Mëngjes", en: "Bed & breakfast" },
  HB: { sq: "Gjysmë pension", en: "Half board" },
  FB: { sq: "Pension i plotë", en: "Full board" },
  AI: { sq: "All Inclusive", en: "All Inclusive" },
  UAI: { sq: "Ultra All Inclusive", en: "Ultra All Inclusive" },
};

type Step = { from: string; percent: number };
type Offer = {
  id: string;
  room: string;
  board: string;
  refundable: boolean;
  cancellation: { refundable: boolean; steps: Step[] } | null;
  onRequest: boolean;
  price: number;
};
type Stay = { checkIn: string; nights: number; rooms: { adults: number; childAges: number[] }[] };
type Found = { hotelId: string; offers: Offer[] };
type Content = { id: string; name: string; stars: number | null; photo: { url: string } | null; beach: number | null };
type Detail = { description: Record<string, string>; photos: string[]; facilities: string[] };

const day = (iso: string, plus = 0) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + plus);
  return d.toISOString().slice(0, 10);
};
const show = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const euro = (n: number) => `€${Math.round(n).toLocaleString("en-US")}`;

function parseDescription(raw: unknown): Record<string, string> {
  if (typeof raw !== "string") return {};
  try {
    const o = JSON.parse(raw);
    return o && typeof o === "object" ? (o as Record<string, string>) : { en: raw };
  } catch {
    return { en: raw };
  }
}

const field =
  "min-h-[48px] w-full rounded-xl border border-white/15 bg-black px-3 text-base text-white outline-none transition focus:border-red-500";
const labelClass = "mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-gray-400";

export default function EgyptView() {
  const { lang } = useLang();
  const t = labels[lang];

  const today = new Date().toISOString().slice(0, 10);
  const [city, setCity] = useState(places[0].id);
  const [checkIn, setCheckIn] = useState(day(today, 75));
  const [nights, setNights] = useState(7);
  const [adults, setAdults] = useState(2);
  const [ages, setAges] = useState<number[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [stay, setStay] = useState<Stay | null>(null);
  const [found, setFound] = useState<Found[] | null>(null);
  const [content, setContent] = useState<Record<string, Content>>({});

  const [starsFilter, setStarsFilter] = useState(0);
  const [boardFilter, setBoardFilter] = useState("");
  const [shown, setShown] = useState(12);
  const [open, setOpen] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, Detail>>({});
  const results = useRef<HTMLDivElement>(null);

  function setChildren(n: number) {
    setAges((prev) => Array.from({ length: n }, (_, i) => prev[i] ?? 6));
  }

  async function search(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    if (checkIn <= today) return setError(t.pastDate);
    if (checkIn > day(today, 360)) return setError(t.farDate);

    setLoading(true);
    setOpen(null);
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/etc-search`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY },
        body: JSON.stringify({ action: "search", cityId: city, checkIn, nights, rooms: [{ adults, childAges: ages }] }),
      });
      const data = (await res.json()) as { stay?: Stay; hotels?: Found[]; error?: string };
      if (res.status === 429 || data.error === "too_many") throw new Error("tooMany");
      if (data.error === "date_past") throw new Error("pastDate");
      if (data.error === "date_too_far") throw new Error("farDate");
      if (!res.ok || !data.hotels || !data.stay) throw new Error("error");

      const ids = data.hotels.map((h) => h.hotelId);
      const map: Record<string, Content> = {};
      if (ids.length > 0) {
        const { data: rows } = await supabase
          .from("etc_hotels")
          .select("id,name,stars,photo:photos->0,beach:data->beachDistanceM")
          .in("id", ids);
        for (const r of (rows ?? []) as unknown as Content[]) map[r.id] = r;
      }
      setContent(map);
      setStay(data.stay);
      setFound(data.hotels);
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

  async function toggle(hotelId: string) {
    if (open === hotelId) return setOpen(null);
    setOpen(hotelId);
    if (details[hotelId]) return;
    const { data } = await supabase.from("etc_hotels").select("description,photos,facilities:data->facilities").eq("id", hotelId).maybeSingle();
    if (!data) return;
    const row = data as unknown as { description: unknown; photos: { url: string }[] | null; facilities: string[] | null };
    setDetails((prev) => ({
      ...prev,
      [hotelId]: {
        description: parseDescription(row.description),
        photos: (row.photos ?? []).slice(0, 8).map((p) => p.url),
        facilities: (row.facilities ?? []).slice(0, 14),
      },
    }));
  }

  // The list, with the filters and the order applied.
  const list = useMemo(() => {
    if (!found) return [];
    return found
      .map((h) => {
        const offers = [...h.offers]
          .filter((o) => !boardFilter || o.board === boardFilter)
          .sort((a, b) => a.price - b.price);
        return { ...h, offers, from: offers[0]?.price ?? Infinity, info: content[h.hotelId] };
      })
      .filter((h) => h.offers.length > 0 && h.info && (!starsFilter || h.info.stars === starsFilter))
      .sort((a, b) => a.from - b.from);
  }, [found, content, starsFilter, boardFilter]);

  const boardsFound = useMemo(
    () => Array.from(new Set((found ?? []).flatMap((h) => h.offers.map((o) => o.board)))).sort(),
    [found],
  );
  const starsFound = useMemo(
    () => Array.from(new Set(Object.values(content).map((c) => c.stars).filter((s): s is number => !!s))).sort((a, b) => b - a),
    [content],
  );

  const guests = stay ? stay.rooms.reduce((n, r) => n + r.adults + r.childAges.length, 0) : 1;
  const board = (code: string) => boardNames[code]?.[lang] ?? code;

  function whatsapp(hotel: string, o: Offer) {
    if (!stay) return "#";
    const kids = stay.rooms[0].childAges.length;
    const lines = [
      t.msgIntro,
      `${t.msgHotel}: ${hotel}`,
      `${t.msgRoom}: ${o.room}`,
      `${t.msgBoard}: ${board(o.board)}`,
      `${t.msgDates}: ${show(stay.checkIn)} - ${show(day(stay.checkIn, stay.nights))} (${stay.nights} ${t.nightsLabel})`,
      `${t.msgPeople}: ${stay.rooms[0].adults} ${t.adultsShort}${kids ? `, ${kids} ${t.childrenShort} (${stay.rooms[0].childAges.join(", ")} ${t.years})` : ""}`,
      `${t.msgPrice}: ${euro(o.price)}`,
      t.msgEnd,
    ];
    return `https://wa.me/38349833888?text=${encodeURIComponent(lines.join("\n"))}`;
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

          {/* Search */}
          <form
            onSubmit={search}
            className="mt-7 rounded-3xl border border-white/10 bg-neutral-900/90 p-4 backdrop-blur sm:p-5"
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <label className={labelClass} htmlFor="eg-city">{t.where}</label>
                <select id="eg-city" value={city} onChange={(e) => setCity(e.target.value)} className={field}>
                  {places.map((p) => (
                    <option key={p.id} value={p.id}>{p[lang]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="eg-in">{t.checkIn}</label>
                <input
                  id="eg-in"
                  type="date"
                  value={checkIn}
                  min={day(today, 1)}
                  max={day(today, 360)}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className={field}
                  required
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="eg-n">{t.nights}</label>
                <select id="eg-n" value={nights} onChange={(e) => setNights(Number(e.target.value))} className={field}>
                  {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 21].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass} htmlFor="eg-a">{t.adults}</label>
                  <select id="eg-a" value={adults} onChange={(e) => setAdults(Number(e.target.value))} className={field}>
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass} htmlFor="eg-c">{t.children}</label>
                  <select id="eg-c" value={ages.length} onChange={(e) => setChildren(Number(e.target.value))} className={field}>
                    {[0, 1, 2, 3].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {ages.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-3 sm:max-w-md">
                {ages.map((age, i) => (
                  <div key={i}>
                    <label className={labelClass} htmlFor={`eg-age-${i}`}>{t.childAge} {i + 1}</label>
                    <select
                      id={`eg-age-${i}`}
                      value={age}
                      onChange={(e) => setAges((prev) => prev.map((a, j) => (j === i ? Number(e.target.value) : a)))}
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

            <button
              type="submit"
              disabled={loading}
              className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold uppercase tracking-wide transition hover:bg-red-500 disabled:opacity-60 sm:w-auto"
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
          {found && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <p className="text-sm font-semibold text-gray-300">
                  {list.length} {list.length === 1 ? t.foundOne : t.found}
                  {stay && (
                    <span className="font-normal text-gray-500">
                      {" "}· {show(stay.checkIn)} - {show(day(stay.checkIn, stay.nights))} · {stay.nights} {t.nightsLabel} · {guests}{" "}
                      {guests === 1 ? "👤" : "👥"}
                    </span>
                  )}
                </p>
                <div className="flex flex-wrap gap-2">
                  {starsFound.length > 1 && (
                    <select
                      aria-label={t.stars}
                      value={starsFilter}
                      onChange={(e) => { setStarsFilter(Number(e.target.value)); setShown(12); }}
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
                      aria-label={t.boardAll}
                      value={boardFilter}
                      onChange={(e) => { setBoardFilter(e.target.value); setShown(12); }}
                      className="min-h-[40px] rounded-full border border-white/15 bg-neutral-900 px-3 text-sm"
                    >
                      <option value="">{t.boardAll}</option>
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
                    const d = details[h.hotelId];
                    const isOpen = open === h.hotelId;
                    const boards = Array.from(new Set(h.offers.map((o) => o.board)));
                    return (
                      <li key={h.hotelId} className="overflow-hidden rounded-3xl border border-white/10 bg-neutral-900">
                        <div className="grid sm:grid-cols-[16rem_1fr]">
                          <div className="relative aspect-[16/10] bg-gradient-to-br from-neutral-800 to-neutral-950 sm:aspect-auto sm:min-h-[11rem]">
                            {info.photo?.url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={info.photo.url} alt={info.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center text-xs text-gray-500">{t.photoSoon}</span>
                            )}
                          </div>
                          <div className="flex flex-col p-4 sm:p-5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h2 className="text-balance text-lg font-extrabold leading-tight">{info.name}</h2>
                                <p className="mt-1 flex items-center gap-1 text-amber-400">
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
                                <p className="mt-1 text-[11px] text-gray-400">
                                  {t.forStay} · ~{euro(h.from / guests)} {t.perPerson}
                                </p>
                              </div>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {boards.map((b) => (
                                <span key={b} className="rounded-full border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-gray-300">
                                  {board(b)}
                                </span>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => toggle(h.hotelId)}
                              aria-expanded={isOpen}
                              className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 self-start rounded-full border border-white/25 px-5 text-sm font-bold transition hover:bg-white hover:text-black"
                            >
                              {isOpen ? t.hideOffers : `${t.showOffers} (${h.offers.length})`}
                              <ChevronDown size={16} className={`transition ${isOpen ? "rotate-180" : ""}`} />
                            </button>
                          </div>
                        </div>

                        {isOpen && (
                          <div className="border-t border-white/10 p-4 sm:p-5">
                            {d && d.photos.length > 1 && (
                              <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
                                {d.photos.slice(1).map((u) => (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img key={u} src={u} alt="" loading="lazy" className="h-24 w-36 shrink-0 rounded-xl object-cover" />
                                ))}
                              </div>
                            )}
                            {d && (d.description[lang] || d.description.en || d.description.sq) && (
                              <p className="mb-4 text-sm leading-relaxed text-gray-300">
                                {d.description[lang] || d.description.en || d.description.sq}
                              </p>
                            )}
                            {d && d.facilities.length > 0 && (
                              <p className="mb-4 text-xs leading-relaxed text-gray-400">
                                <span className="font-bold uppercase tracking-wider text-gray-300">{t.facilities}: </span>
                                {d.facilities.join(" · ")}
                              </p>
                            )}

                            <ul className="space-y-3">
                              {h.offers.slice(0, 12).map((o) => (
                                <li key={o.id} className="rounded-2xl border border-white/10 bg-black/40 p-4">
                                  <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <p className="font-bold">{o.room}</p>
                                      <p className="mt-0.5 text-sm text-gray-300">{board(o.board)}</p>
                                      <p className={`mt-1 text-xs font-semibold ${o.refundable ? "text-green-400" : "text-amber-400"}`}>
                                        {o.refundable ? t.refundable : t.nonRefundable}
                                      </p>
                                    </div>
                                    <p className="text-right text-xl font-extrabold">{euro(o.price)}</p>
                                  </div>
                                  {o.cancellation && o.cancellation.steps.length > 0 && (
                                    <p className="mt-2 text-[11px] leading-relaxed text-gray-500">
                                      {t.cancelTitle}{" "}
                                      {o.cancellation.steps.map((s) => `${s.percent}% ${t.from2} ${show(s.from)}`).join(", ")}. {t.cancelFree}
                                    </p>
                                  )}
                                  <a
                                    href={whatsapp(info.name, o)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-3 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-green-600 px-5 text-sm font-bold text-white transition hover:bg-green-700 sm:w-auto"
                                  >
                                    <MessageCircle size={16} />
                                    {t.request}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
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
              <p className="mt-2 text-center text-[11px] uppercase tracking-wider text-gray-600">{t.powered}</p>
            </>
          )}

          {/* Always there: a person is one tap away */}
          <div className="mt-12 rounded-3xl border border-white/10 bg-neutral-900 p-6 text-center sm:p-8">
            <h2 className="text-xl font-extrabold">{t.askTitle}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-gray-300">{t.askText}</p>
            <a
              href={`https://wa.me/38349833888?text=${encodeURIComponent(t.askMessage)}`}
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
