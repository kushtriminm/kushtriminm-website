"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Loader2, MapPin, MessageCircle, Plane, Star, X } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { SUPABASE_URL } from "@/lib/live-types";
import { countries, monthName, weekdaysShort, WHATSAPP } from "@/components/egypt/shared";

// Search of holidays from Prishtina (Antalya, Bodrum): the dates, nights, people and the hotels with live prices come from
// the website's own function "sava-search". There is no online payment: the visitor sends the chosen offer on WhatsApp.

type Offer = { meal: string; room: string; price: number; tour: string; time: string; availability: string; seats: string };
type Hotel = { key: number; name: string; stars: number; resort: string; from: number; image: string | null; offers: Offer[] };
type Dest = "antalya" | "bodrum";

const words = {
  sq: {
    eyebrow: "Pushime nga Prishtina",
    title: "Kërko pushimin tënd",
    text: "Zgjidh destinacionin, datën e nisjes dhe numrin e personave, dhe shiko çmimet live për fluturim + hotel.",
    dest: { antalya: "Antalya", bodrum: "Bodrum" },
    date: "Data e nisjes",
    pickDate: "Zgjidh një ditë të theksuar",
    nights: "Netë",
    adults: "Të rritur",
    children: "Fëmijë",
    age: "Mosha e fëmijës",
    years: "vjeç",
    search: "Kërko ofertat",
    searching: "Po kërkojmë hotelet...",
    loadingDates: "Po ngarkojmë datat...",
    noDates: "Nuk u gjetën data. Provo më vonë ose na shkruaj në WhatsApp.",
    errDates: "Nuk i ngarkuam dot datat. Provo përsëri.",
    err: "Kërkimi nuk u krye. Provo përsëri pas pak ose na shkruaj në WhatsApp.",
    limit: "Shumë kërkime në pak kohë. Provo pas pak minutash.",
    found: "hotele të gjetura",
    foundOne: "hotel i gjetur",
    none: "Për këtë datë dhe këta persona nuk gjetëm hotele. Provo një datë tjetër ose na shkruaj.",
    stars: "Yjet",
    all: "Të gjitha",
    board: "Shërbimi",
    anyBoard: "Çdo shërbim",
    from: "nga",
    forGroup: "për të gjithë grupin",
    people: "persona",
    flight: "Fluturimi",
    departs: "nisja",
    fewSeats: "Pak vende në fluturim",
    request: "Me konfirmim",
    free: "Vende të lira",
    book: "Rezervo në WhatsApp",
    more: "Shfaq më shumë hotele",
    options: "Opsionet",
    noPhoto: "Foto së shpejti",
    includes: "Çmimet janë për të gjithë grupin dhe përfshijnë fluturimin nga Prishtina dhe qëndrimin në hotel me shërbimin e zgjedhur. Çmimi dhe disponueshmëria konfirmohen nga ne në WhatsApp para pagesës. Nuk ka pagesë online.",
    from_pr: "Nisja nga Prishtina",
    prev: "Muaji i kaluar",
    next: "Muaji tjetër",
    choose: "Rezervo",
    bookTitle: "Kërkesë rezervimi",
    summary: "Përmbledhje",
    contact: "Kontakti",
    fullName: "Emri dhe mbiemri",
    phone: "Telefon (WhatsApp)",
    email: "Email (opsionale)",
    travellers: "Udhëtarët (si në pasaportë)",
    adult: "I rritur",
    child: "Fëmijë",
    firstName: "Emri",
    lastName: "Mbiemri",
    birth: "Data e lindjes",
    passport: "Nr. i pasaportës",
    country: "Shteti i pasaportës",
    notes: "Shënim (opsionale)",
    notesHint: "P.sh. dhomë pranë njëra-tjetrës, krevat fëmije.",
    consent: "Jam dakord që Kushtrimi NM t'i përdorë këto të dhëna vetëm për ta bërë këtë rezervim.",
    submit: "Dërgo kërkesën",
    sending: "Po dërgojmë...",
    noPay: "Nuk paguan asgjë tani. Çmimin e konfirmojmë me ty para çdo pagese.",
    errName: "Shkruaj emrin dhe mbiemrin.",
    errPhone: "Shkruaj një numër telefoni të vlefshëm.",
    errEmail: "Email-i nuk duket i saktë.",
    errTraveller: "Plotëso emrin, mbiemrin, datën e lindjes dhe pasaportën për çdo udhëtar.",
    errPassport: "Numri i pasaportës duhet të ketë 5 deri 20 shkronja ose numra.",
    errConsent: "Duhet ta pranosh për të vazhduar.",
    errGone: "Kjo ofertë nuk është më e lirë. Kërko përsëri.",
    errSend: "Nuk u dërgua. Kontrollo të dhënat dhe provo përsëri, ose na shkruaj në WhatsApp.",
    priceChanged: (p: number) => `Çmimi u ndryshua në €${p}. Kontrolloje dhe dërgo përsëri nëse të përshtatet.`,
    doneTitle: "Kërkesa u dërgua",
    doneText: "Faleminderit! E morëm kërkesën tënde. Do të kthejmë përgjigje brenda 30 minutave (E hënë–E premte 09:00–19:00, E shtunë 09:00–18:00).",
    refLabel: "Kodi i kërkesës",
    doneWa: "Na shkruaj në WhatsApp",
    close: "Mbyll",
    waDone: (ref: string) => `Përshëndetje! Sapo dërgova kërkesën ${ref} për pushime nga faqja.`,
  },
  en: {
    eyebrow: "Holidays from Prishtina",
    title: "Search your holiday",
    text: "Choose the destination, the departure date and the number of people, and see live prices for flight + hotel.",
    dest: { antalya: "Antalya", bodrum: "Bodrum" },
    date: "Departure date",
    pickDate: "Pick a highlighted day",
    nights: "Nights",
    adults: "Adults",
    children: "Children",
    age: "Child's age",
    years: "years",
    search: "Search offers",
    searching: "Searching hotels...",
    loadingDates: "Loading dates...",
    noDates: "No dates found. Try later or message us on WhatsApp.",
    errDates: "We could not load the dates. Please try again.",
    err: "The search failed. Try again in a moment or message us on WhatsApp.",
    limit: "Too many searches in a short time. Try again in a few minutes.",
    found: "hotels found",
    foundOne: "hotel found",
    none: "We found no hotels for this date and these people. Try another date or message us.",
    stars: "Stars",
    all: "All",
    board: "Board",
    anyBoard: "Any board",
    from: "from",
    forGroup: "for the whole group",
    people: "people",
    flight: "Flight",
    departs: "departure",
    fewSeats: "Few seats left on the flight",
    request: "On confirmation",
    free: "Rooms available",
    book: "Book on WhatsApp",
    more: "Show more hotels",
    options: "Options",
    noPhoto: "Photo coming soon",
    includes: "Prices are for the whole group and include the flight from Prishtina and the hotel stay with the chosen board. Price and availability are confirmed by us on WhatsApp before any payment. No online payment.",
    from_pr: "Departure from Prishtina",
    prev: "Previous month",
    next: "Next month",
    choose: "Book",
    bookTitle: "Booking request",
    summary: "Summary",
    contact: "Contact",
    fullName: "First and last name",
    phone: "Phone (WhatsApp)",
    email: "Email (optional)",
    travellers: "Travellers (as in the passport)",
    adult: "Adult",
    child: "Child",
    firstName: "First name",
    lastName: "Last name",
    birth: "Date of birth",
    passport: "Passport number",
    country: "Passport country",
    notes: "Note (optional)",
    notesHint: "E.g. rooms next to each other, child bed.",
    consent: "I agree that Kushtrimi NM uses this data only to make this booking.",
    submit: "Send request",
    sending: "Sending...",
    noPay: "You pay nothing now. We confirm the price with you before any payment.",
    errName: "Enter the first and last name.",
    errPhone: "Enter a valid phone number.",
    errEmail: "The email does not look right.",
    errTraveller: "Fill in the first name, last name, date of birth and passport of every traveller.",
    errPassport: "The passport number must be 5 to 20 letters or digits.",
    errConsent: "You need to accept to continue.",
    errGone: "This offer is no longer available. Search again.",
    errSend: "It was not sent. Check the details and try again, or message us on WhatsApp.",
    priceChanged: (p: number) => `The price changed to €${p}. Check it and send again if it suits you.`,
    doneTitle: "Request sent",
    doneText: "Thank you! We received your request. We will reply within 30 minutes (Mon–Fri 09:00–19:00, Sat 09:00–18:00).",
    refLabel: "Request code",
    doneWa: "Message us on WhatsApp",
    close: "Close",
    waDone: (ref: string) => `Hello! I just sent the request ${ref} for a holiday from the website.`,
  },
};

const KEEP_UPPER = new Set(["SPA", "AI", "UAI", "HV1", "VIP", "KS", "BB", "HB", "FB", "DX"]);
const nice = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[\s(/&-])([a-zçëıöüşğ0-9])/g, (_m, a: string, b: string) => a + b.toUpperCase())
    .split(" ")
    .map((w) => (KEEP_UPPER.has(w.toUpperCase()) ? w.toUpperCase() : w))
    .join(" ");

const mealName: Record<string, { sq: string; en: string }> = {
  AI: { sq: "All Inclusive", en: "All Inclusive" },
  UAI: { sq: "Ultra All Inclusive", en: "Ultra All Inclusive" },
  BB: { sq: "Mëngjes", en: "Bed & Breakfast" },
  HB: { sq: "Gjysmë pension", en: "Half board" },
  FB: { sq: "Pension i plotë", en: "Full board" },
};
const mealLabel = (m: string, lang: "sq" | "en") => mealName[m.toUpperCase()]?.[lang] ?? nice(m);

const dmy = (iso: string) => iso.split("-").reverse().join(".");
const euro = (n: number) => `€${n.toLocaleString("en-US")}`;

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/sava-search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => null)) as (T & { ok?: boolean; error?: string }) | null;
  if (!res.ok || !data?.ok) throw Object.assign(new Error(data?.error ?? "error"), { data });
  return data;
}

const field = "min-h-[48px] w-full rounded-xl border border-white/20 bg-neutral-950 px-3 text-base text-white outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-600/30";
const label = "mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-gray-400";

export default function SavaSearch({ initial = "antalya", className = "px-5 py-14 sm:py-20" }: { initial?: Dest; className?: string }) {
  const { lang } = useLang();
  const t = words[lang];

  const [dest, setDest] = useState<Dest>(initial);
  const [dates, setDates] = useState<string[] | null>(null);
  const [datesErr, setDatesErr] = useState(false);
  const [date, setDate] = useState("");
  const [nightsList, setNightsList] = useState<number[]>([]);
  const [nights, setNights] = useState(0);
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState<number[]>([]);
  const [month, setMonth] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hotels, setHotels] = useState<Hotel[] | null>(null);
  const [used, setUsed] = useState<{ date: string; nights: number; adults: number; kids: number[]; dest: Dest } | null>(null);
  const [starFilter, setStarFilter] = useState(0);
  const [mealFilter, setMealFilter] = useState("");
  const [shown, setShown] = useState(12);
  const [open, setOpen] = useState<number | null>(null);
  const [booking, setBooking] = useState<{ hotel: Hotel; offer: Offer } | null>(null);

  // The dates of the destination.
  useEffect(() => {
    let live = true;
    setDates(null);
    setDatesErr(false);
    setDate("");
    setNightsList([]);
    setNights(0);
    setHotels(null);
    call<{ dates: string[] }>({ action: "dates", dest })
      .then((r) => {
        if (!live) return;
        setDates(r.dates);
        if (r.dates[0]) setMonth(r.dates[0].slice(0, 7));
      })
      .catch(() => live && setDatesErr(true));
    return () => {
      live = false;
    };
  }, [dest]);

  // The nights sold for the chosen date.
  useEffect(() => {
    if (!date) return;
    let live = true;
    call<{ nights: number[] }>({ action: "nights", dest, date })
      .then((r) => {
        if (!live) return;
        setNightsList(r.nights);
        setNights((n) => (r.nights.includes(n) ? n : r.nights.includes(7) ? 7 : (r.nights[0] ?? 0)));
      })
      .catch(() => live && setNightsList([]));
    return () => {
      live = false;
    };
  }, [date, dest]);

  const available = useMemo(() => new Set(dates ?? []), [dates]);
  const first = dates?.[0] ?? "";
  const last = dates?.[dates.length - 1] ?? "";

  const search = async () => {
    if (!date || !nights) return;
    setBusy(true);
    setError("");
    setOpen(null);
    try {
      const r = await call<{ hotels: Hotel[] }>({ action: "search", dest, date, nights, adults, children: kids });
      setHotels(r.hotels);
      setUsed({ date, nights, adults, kids: [...kids], dest });
      setStarFilter(0);
      setMealFilter("");
      setShown(12);
    } catch (e) {
      setHotels(null);
      setError((e as Error).message === "rate_limit" ? t.limit : t.err);
    } finally {
      setBusy(false);
    }
  };

  const meals = useMemo(() => [...new Set((hotels ?? []).flatMap((h) => h.offers.map((o) => o.meal)))].sort(), [hotels]);
  const filtered = useMemo(
    () =>
      (hotels ?? [])
        .filter((h) => !starFilter || h.stars === starFilter)
        .map((h) => (mealFilter ? { ...h, offers: h.offers.filter((o) => o.meal === mealFilter) } : h))
        .filter((h) => h.offers.length > 0)
        .map((h) => ({ ...h, from: Math.min(...h.offers.map((o) => o.price)) }))
        .sort((a, b) => a.from - b.from),
    [hotels, starFilter, mealFilter],
  );

  // The calendar of the month.
  const cal = useMemo(() => {
    if (!month) return null;
    const [y, m] = month.split("-").map(Number);
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
    const cells: (string | null)[] = [
      ...Array.from({ length: offset }, () => null),
      ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
    ];
    return { y, m, cells };
  }, [month]);
  const shift = (n: number) => {
    if (!cal) return;
    setMonth(new Date(Date.UTC(cal.y, cal.m - 1 + n, 1)).toISOString().slice(0, 7));
  };

  const chip = (on: boolean) =>
    `min-h-[44px] rounded-full border px-4 text-sm font-bold transition ${on ? "border-red-500 bg-red-600 text-white" : "border-white/20 text-gray-200 hover:border-white/50"}`;

  return (
    <section className={className} id="kerko-pushime">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-bold uppercase text-red-500">{t.eyebrow}</p>
        <h2 className="mt-3 text-balance text-2xl font-extrabold uppercase tracking-wide sm:text-4xl">{t.title}</h2>
        <p className="mt-3 max-w-2xl text-sm text-gray-400 sm:text-base">{t.text}</p>

        {/* Search form */}
        <div className="mt-8 rounded-3xl border border-white/10 bg-neutral-900 p-4 sm:p-6">
          <div className="flex flex-wrap gap-2">
            {(["antalya", "bodrum"] as Dest[]).map((d) => (
              <button key={d} type="button" onClick={() => setDest(d)} aria-pressed={dest === d} className={chip(dest === d)}>
                {t.dest[d]}
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
            {/* Calendar */}
            <div>
              <span className={label}>{t.date}</span>
              {dates === null && !datesErr && (
                <p className="flex items-center gap-2 py-8 text-sm text-gray-400">
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" /> {t.loadingDates}
                </p>
              )}
              {datesErr && <p className="py-6 text-sm text-red-400">{t.errDates}</p>}
              {dates && dates.length === 0 && <p className="py-6 text-sm text-gray-400">{t.noDates}</p>}
              {dates && dates.length > 0 && cal && (
                <div className="rounded-2xl border border-white/10 bg-neutral-950 p-3">
                  <div className="flex items-center justify-between">
                    <button type="button" onClick={() => shift(-1)} disabled={month <= first.slice(0, 7)} aria-label={t.prev} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-gray-200 transition hover:bg-white/10 disabled:opacity-30">
                      <ChevronLeft size={18} aria-hidden="true" />
                    </button>
                    <p className="text-sm font-extrabold capitalize">{monthName(`${month}-01`, lang)}</p>
                    <button type="button" onClick={() => shift(1)} disabled={month >= last.slice(0, 7)} aria-label={t.next} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-gray-200 transition hover:bg-white/10 disabled:opacity-30">
                      <ChevronRight size={18} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wide text-gray-500">
                    {weekdaysShort[lang].map((w) => (
                      <span key={w}>{w}</span>
                    ))}
                  </div>
                  <div className="mt-1.5 grid grid-cols-7 gap-1">
                    {cal.cells.map((iso, i) =>
                      !iso ? (
                        <span key={`b${i}`} />
                      ) : available.has(iso) ? (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => setDate(iso)}
                          aria-pressed={iso === date}
                          className={`flex aspect-square min-h-[38px] items-center justify-center rounded-xl text-sm font-extrabold transition ${iso === date ? "bg-red-600 text-white" : "bg-red-600/15 text-red-300 hover:bg-red-600/30"}`}
                        >
                          {Number(iso.slice(8))}
                        </button>
                      ) : (
                        <span key={iso} className="flex aspect-square items-center justify-center rounded-xl text-sm text-gray-700">
                          {Number(iso.slice(8))}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              )}
              <p className="mt-2 text-xs text-gray-500">{date ? `${t.from_pr}: ${dmy(date)}` : t.pickDate}</p>
            </div>

            {/* People */}
            <div className="grid content-start gap-4 sm:grid-cols-3">
              <div>
                <label className={label} htmlFor="sv-nights">{t.nights}</label>
                <select id="sv-nights" className={field} value={nights || ""} onChange={(e) => setNights(Number(e.target.value))} disabled={!date || nightsList.length === 0}>
                  {nightsList.length === 0 && <option value="">-</option>}
                  {nightsList.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={label} htmlFor="sv-adults">{t.adults}</label>
                <select id="sv-adults" className={field} value={adults} onChange={(e) => setAdults(Number(e.target.value))}>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={label} htmlFor="sv-kids">{t.children}</label>
                <select
                  id="sv-kids"
                  className={field}
                  value={kids.length}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setKids((k) => Array.from({ length: n }, (_, i) => k[i] ?? 5));
                  }}
                >
                  {[0, 1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>

              {kids.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:col-span-3 sm:grid-cols-4">
                  {kids.map((age, i) => (
                    <div key={i}>
                      <label className={label} htmlFor={`sv-age-${i}`}>{t.age} {i + 1}</label>
                      <select id={`sv-age-${i}`} className={field} value={age} onChange={(e) => setKids((k) => k.map((a, j) => (j === i ? Number(e.target.value) : a)))}>
                        {Array.from({ length: 18 }, (_, a) => (
                          <option key={a} value={a}>{a} {t.years}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}

              <div className="sm:col-span-3">
                <button
                  type="button"
                  onClick={search}
                  disabled={busy || !date || !nights}
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-8 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {busy ? (
                    <>
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" /> {t.searching}
                    </>
                  ) : (
                    t.search
                  )}
                </button>
                {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        {hotels && used && (
          <div className="mt-8" aria-live="polite">
            {hotels.length === 0 ? (
              <p className="rounded-2xl border border-white/10 bg-neutral-900 p-6 text-sm text-gray-300">{t.none}</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-bold text-gray-300">
                    {filtered.length} {filtered.length === 1 ? t.foundOne : t.found} · {t.dest[used.dest]} · {dmy(used.date)} · {used.nights} {t.nights.toLowerCase()} · {used.adults + used.kids.length} {t.people}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-xs font-bold uppercase tracking-wider text-gray-500">{t.stars}</span>
                  {[0, 4, 5].map((s) => (
                    <button key={s} type="button" onClick={() => { setStarFilter(s); setShown(12); }} aria-pressed={starFilter === s} className={chip(starFilter === s)}>
                      {s === 0 ? t.all : `${s}★`}
                    </button>
                  ))}
                  <span className="ml-3 mr-1 text-xs font-bold uppercase tracking-wider text-gray-500">{t.board}</span>
                  <select aria-label={t.board} value={mealFilter} onChange={(e) => { setMealFilter(e.target.value); setShown(12); }} className="min-h-[44px] rounded-full border border-white/20 bg-neutral-950 px-4 text-sm font-bold text-gray-200 outline-none focus:border-red-500">
                    <option value="">{t.anyBoard}</option>
                    {meals.map((m) => (
                      <option key={m} value={m}>{mealLabel(m, lang)}</option>
                    ))}
                  </select>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.slice(0, shown).map((h) => {
                    const isOpen = open === h.key;
                    const people = used.adults + used.kids.length;
                    const best = h.offers.find((o) => o.price === h.from) ?? h.offers[0];
                    return (
                      <article key={h.key} className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-neutral-900">
                        <div className="relative aspect-[4/3] bg-gradient-to-br from-neutral-800 to-neutral-950">
                          {h.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={h.image} alt={nice(h.name)} loading="lazy" className="h-full w-full object-cover" />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold uppercase tracking-widest text-gray-600">{t.noPhoto}</span>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                        </div>
                        <div className="flex flex-1 flex-col p-5">
                          <p className="flex items-center gap-1.5 text-xs text-gray-400">
                            <MapPin size={14} className="shrink-0 text-red-500" aria-hidden="true" />
                            {nice(h.resort)}, {t.dest[used.dest]}
                          </p>
                          <h3 className="mt-2 break-words text-lg font-extrabold uppercase leading-tight tracking-wide">{nice(h.name)}</h3>
                          <div className="mt-2 flex gap-0.5" aria-label={`${h.stars} ${t.stars}`}>
                            {Array.from({ length: h.stars }, (_, i) => (
                              <Star key={i} size={14} className="fill-yellow-400 text-yellow-400" aria-hidden="true" />
                            ))}
                          </div>
                          <p className="mt-3 text-sm text-gray-400">
                            {t.from} <span className="text-2xl font-extrabold text-red-500">{euro(h.from)}</span> {t.forGroup}
                            <span className="block text-xs text-gray-500">{mealLabel(best.meal, lang)} · {people} {t.people}</span>
                          </p>
                          {best.seats === "F" && <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-400"><Plane size={13} aria-hidden="true" /> {t.fewSeats}</p>}

                          <div className="mt-auto pt-5">
                            <button type="button" onClick={() => setOpen(isOpen ? null : h.key)} aria-expanded={isOpen} className="min-h-[44px] w-full rounded-full border border-white/25 text-sm font-bold text-white transition hover:bg-white hover:text-black">
                              {t.options} ({h.offers.length})
                            </button>
                          </div>

                          {isOpen && (
                            <ul className="mt-4 space-y-3">
                              {h.offers.map((o, i) => (
                                <li key={i} className="rounded-2xl border border-white/10 bg-neutral-950 p-3">
                                  <p className="text-sm font-bold">{mealLabel(o.meal, lang)}</p>
                                  <p className="mt-0.5 text-xs text-gray-400">{nice(o.room)}</p>
                                  <p className="mt-1 text-[11px] text-gray-500">
                                    {t.flight}{o.time ? ` · ${t.departs} ${o.time}` : ""} · {o.availability === "R" ? t.request : t.free}
                                  </p>
                                  <div className="mt-3 flex items-center justify-between gap-3">
                                    <span className="text-xl font-extrabold text-red-500">{euro(o.price)}</span>
                                    <button type="button" onClick={() => setBooking({ hotel: h, offer: o })} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-red-600 px-5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-red-700">
                                      {t.choose}
                                    </button>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {filtered.length > shown && (
                  <div className="mt-6 text-center">
                    <button type="button" onClick={() => setShown((n) => n + 12)} className="min-h-[48px] rounded-full border border-white/25 px-8 text-sm font-bold text-white transition hover:bg-white hover:text-black">
                      {t.more}
                    </button>
                  </div>
                )}
                <p className="mt-6 max-w-3xl text-xs text-gray-500">{t.includes}</p>
              </>
            )}
          </div>
        )}
      </div>

      {booking && used && (
        <BookingDialog
          t={t}
          lang={lang}
          hotel={booking.hotel}
          offer={booking.offer}
          used={used}
          onClose={() => setBooking(null)}
          onNewSearch={() => {
            setBooking(null);
            search();
          }}
        />
      )}
    </section>
  );
}

type Used = { date: string; nights: number; adults: number; kids: number[]; dest: Dest };
type Person = { firstName: string; lastName: string; birthDate: string; passportNumber: string; country: string };
const emptyPerson: Person = { firstName: "", lastName: "", birthDate: "", passportNumber: "", country: "XK" };

function BookingDialog({
  t,
  lang,
  hotel,
  offer,
  used,
  onClose,
  onNewSearch,
}: {
  t: (typeof words)["sq"];
  lang: "sq" | "en";
  hotel: Hotel;
  offer: Offer;
  used: Used;
  onClose: () => void;
  onNewSearch: () => void;
}) {
  const count = used.adults + used.kids.length;
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [people, setPeople] = useState<Person[]>(() => Array.from({ length: count }, () => ({ ...emptyPerson })));
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [price, setPrice] = useState(offer.price);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [gone, setGone] = useState(false);
  const [ref, setRef] = useState("");

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const setPerson = (i: number, patch: Partial<Person>) => setPeople((p) => p.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2 || !name.trim().includes(" ")) return setError(t.errName);
    if (!/^\+?[0-9 ()\-]{6,20}$/.test(phone.trim())) return setError(t.errPhone);
    if (email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError(t.errEmail);
    for (const p of people) {
      if (!p.firstName.trim() || !p.lastName.trim() || !p.birthDate || !p.passportNumber.trim()) return setError(t.errTraveller);
      if (!/^[A-Za-z0-9]{5,20}$/.test(p.passportNumber.trim())) return setError(t.errPassport);
    }
    if (!consent) return setError(t.errConsent);

    setBusy(true);
    try {
      const r = await call<{ ref: string }>({
        action: "request",
        dest: used.dest,
        date: used.date,
        nights: used.nights,
        adults: used.adults,
        children: used.kids,
        hotelKey: hotel.key,
        meal: offer.meal,
        room: offer.room,
        price,
        lang,
        lead: { name: name.trim(), phone: phone.trim(), email: email.trim() || null },
        travellers: people.map((p) => ({
          firstName: p.firstName.trim(),
          lastName: p.lastName.trim(),
          birthDate: p.birthDate,
          passportNumber: p.passportNumber.trim().toUpperCase(),
          passportCountry: p.country,
        })),
        notes: notes.trim() || null,
      });
      setRef(r.ref);
    } catch (err) {
      const code = (err as Error).message;
      const fresh = (err as { data?: { price?: number } }).data?.price;
      if (code === "offer_gone") setGone(true);
      else if (code === "price_changed" && fresh) {
        setPrice(fresh);
        setError(t.priceChanged(fresh));
      } else if (code === "rate_limit") setError(t.limit);
      else setError(t.errSend);
    } finally {
      setBusy(false);
    }
  };

  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t.waDone(ref))}`;
  const box = "w-full min-h-[48px] rounded-xl border border-white/20 bg-neutral-950 px-3 text-base text-white outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-600/30";

  return (
    <div role="dialog" aria-modal="true" aria-label={t.bookTitle} className="fixed inset-0 z-[80] flex items-end justify-center bg-black/80 sm:items-center sm:p-4">
      <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-white/10 bg-neutral-900 p-5 sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-xl font-extrabold uppercase tracking-wide">{ref ? t.doneTitle : t.bookTitle}</h3>
          <button type="button" onClick={onClose} aria-label={t.close} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 transition hover:bg-white/10">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {ref ? (
          <div className="mt-4">
            <p className="flex items-center gap-2 text-green-400"><Check size={18} aria-hidden="true" /> {t.doneTitle}</p>
            <p className="mt-3 text-sm text-gray-300">{t.doneText}</p>
            <p className="mt-4 text-sm text-gray-400">{t.refLabel}: <b className="text-lg tracking-wide text-white">{ref}</b></p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold text-white transition hover:bg-red-700">
                <MessageCircle size={16} aria-hidden="true" /> {t.doneWa}
              </a>
              <button type="button" onClick={onClose} className="min-h-[48px] rounded-full border border-white/25 px-6 text-sm font-bold text-white transition hover:bg-white hover:text-black">{t.close}</button>
            </div>
          </div>
        ) : gone ? (
          <div className="mt-4">
            <p className="text-sm text-amber-300">{t.errGone}</p>
            <button type="button" onClick={onNewSearch} className="mt-5 min-h-[48px] rounded-full bg-red-600 px-6 text-sm font-bold text-white transition hover:bg-red-700">{t.search}</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-6">
            <div className="rounded-2xl border border-white/10 bg-neutral-950 p-4 text-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500">{t.summary}</p>
              <p className="mt-1 font-extrabold uppercase">{nice(hotel.name)} {"★".repeat(hotel.stars)}</p>
              <p className="text-gray-300">{nice(hotel.resort)}, {t.dest[used.dest]}</p>
              <p className="text-gray-300">{mealLabel(offer.meal, lang)} · {nice(offer.room)}</p>
              <p className="text-gray-300">{dmy(used.date)} · {used.nights} {t.nights.toLowerCase()} · {count} {t.people}</p>
              <p className="mt-2 text-2xl font-extrabold text-red-500">{euro(price)} <span className="text-xs font-medium text-gray-500">{t.forGroup}</span></p>
            </div>

            <fieldset>
              <legend className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">{t.contact}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={label} htmlFor="bk-name">{t.fullName}</label>
                  <input id="bk-name" className={box} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} required />
                </div>
                <div>
                  <label className={label} htmlFor="bk-phone">{t.phone}</label>
                  <input id="bk-phone" className={box} value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="+383 49 ..." maxLength={20} required />
                </div>
                <div>
                  <label className={label} htmlFor="bk-email">{t.email}</label>
                  <input id="bk-email" className={box} value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" maxLength={120} />
                </div>
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">{t.travellers}</legend>
              <div className="space-y-4">
                {people.map((p, i) => (
                  <div key={i} className="rounded-2xl border border-white/10 p-3">
                    <p className="mb-2 text-sm font-bold">
                      {i < used.adults ? `${t.adult} ${i + 1}` : `${t.child} ${i - used.adults + 1} (${used.kids[i - used.adults]} ${t.years})`}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className={label} htmlFor={`bk-f-${i}`}>{t.firstName}</label>
                        <input id={`bk-f-${i}`} className={box} value={p.firstName} onChange={(e) => setPerson(i, { firstName: e.target.value })} autoComplete="off" maxLength={40} required />
                      </div>
                      <div>
                        <label className={label} htmlFor={`bk-l-${i}`}>{t.lastName}</label>
                        <input id={`bk-l-${i}`} className={box} value={p.lastName} onChange={(e) => setPerson(i, { lastName: e.target.value })} autoComplete="off" maxLength={40} required />
                      </div>
                      <div>
                        <label className={label} htmlFor={`bk-b-${i}`}>{t.birth}</label>
                        <input id={`bk-b-${i}`} className={box} type="date" value={p.birthDate} min="1920-01-01" max={new Date().toISOString().slice(0, 10)} onChange={(e) => setPerson(i, { birthDate: e.target.value })} required />
                      </div>
                      <div>
                        <label className={label} htmlFor={`bk-p-${i}`}>{t.passport}</label>
                        <input id={`bk-p-${i}`} className={box} value={p.passportNumber} onChange={(e) => setPerson(i, { passportNumber: e.target.value })} autoComplete="off" maxLength={20} required />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={label} htmlFor={`bk-c-${i}`}>{t.country}</label>
                        <select id={`bk-c-${i}`} className={box} value={p.country} onChange={(e) => setPerson(i, { country: e.target.value })}>
                          {countries.map((c) => (
                            <option key={c.code} value={c.code}>{c[lang]}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>

            <div>
              <label className={label} htmlFor="bk-notes">{t.notes}</label>
              <textarea id="bk-notes" className={`${box} py-3`} rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t.notesHint} />
            </div>

            <label className="flex items-start gap-3 text-sm text-gray-300">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-red-600" />
              <span>{t.consent}</span>
            </label>

            {error && <p role="alert" className="rounded-xl bg-red-600/15 p-3 text-sm font-medium text-red-300">{error}</p>}

            <div>
              <button type="submit" disabled={busy} className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-8 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-red-700 disabled:opacity-50 sm:w-auto">
                {busy ? (<><Loader2 size={16} className="animate-spin" aria-hidden="true" /> {t.sending}</>) : t.submit}
              </button>
              <p className="mt-3 text-xs text-gray-500">{t.noPay}</p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
