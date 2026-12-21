"use client";

import { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { Check, Clock, MessageCircle, Minus, Phone, Plus, X } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { allHotels, type Country } from "@/data/all-hotels";
import { allBoards, boardLabels, type Board } from "@/data/hotel-pricing";
import { addDays, boardsFor, calcQuote, formatDate } from "@/lib/booking";
import { useLang, type Lang } from "@/components/LanguageProvider";
import ScrollRow from "./ScrollRow";
import Dropdown, { type DropdownGroup } from "./Dropdown";

// All the words in this form, in both languages. Change them here.
const labels = {
  sq: {
    step1: "Ku dëshiron të shkosh?",
    step2: "Hoteli dhe shërbimi",
    step3: "Datat dhe udhëtarët",
    summary: "Përmbledhja",
    chooseHotel: "Zgjidh hotelin",
    searchHotel: "Kërko hotelin...",
    noHotel: "Nuk u gjet asnjë hotel",
    dontKnow: "Nuk e di ende, më këshilloni",
    placeLabel: "Qyteti, zona ose hoteli (opsionale)",
    checkIn: "Data e nisjes (opsionale)",
    nights: "Sa net",
    checkOut: "Kthimi",
    service: "Shërbimi (opsionale)",
    adults: "Të rritur",
    children: "Fëmijë",
    addChild: "Shto fëmijë",
    years: "vjeç",
    remove: "Hiq",
    notes: "Shënime (opsionale)",
    total: "Totali i vlerësuar",
    disclaimer:
      "Çmim orientues. Disponueshmërinë dhe çmimin final i konfirmojmë ne në WhatsApp.",
    send: "Kërko ofertë në WhatsApp",
    pickFirst: "Zgjidh destinacionin për të vazhduar",
    eyebrow: "Rezervo",
    title: "Kërko ofertën tënde",
    intro:
      "Na trego ku dëshiron të shkosh dhe kur. Ne kontrollojmë vendet e lira dhe të kthejmë çmimin final në WhatsApp.",
    howTitle: "Si funksionon",
    how: [
      ["Zgjidh destinacionin", "Dhe hotelin, nëse e di. Nëse jo, na pyet."],
      ["Shto datat dhe udhëtarët", "Të rritur, fëmijë dhe sa net."],
      ["Dërgo në WhatsApp", "Të përgjigjemi me ofertën dhe disponueshmërinë."],
    ],
    helpTitle: "Preferon të flasësh?",
    helpText: "Na shkruaj ose na thirr, ndihmojmë personalisht.",
    call: "Thirr +383 49 833 888",
    hours: "E hënë–E premte 09–19 · E shtunë 09–18",
    free: "Kërkesa është falas dhe pa detyrim.",
    rowDestination: "Destinacioni",
    rowHotel: "Hoteli",
    rowDates: "Data",
    rowService: "Shërbimi",
    rowGuests: "Udhëtarët",
    notSet: "—",
    // WhatsApp message
    msgIntro: "Përshëndetje! Dua një ofertë:",
    msgDestination: "Destinacioni",
    msgHotel: "Hoteli",
    msgHotelOrArea: "Hoteli / zona",
    msgDate: "Data",
    msgNights: "net",
    msgNoDate: "Data: ende pa vendosur",
    msgService: "Shërbimi",
    msgAdults: "Të rritur",
    msgChildren: "Fëmijë",
    msgAges: "mosha",
    msgPrice: "Çmimi orientues",
    msgNotes: "Shënime",
  },
  en: {
    step1: "Where do you want to go?",
    step2: "Hotel and service",
    step3: "Dates and travellers",
    summary: "Summary",
    chooseHotel: "Choose a hotel",
    searchHotel: "Search for a hotel...",
    noHotel: "No hotel found",
    dontKnow: "I don't know yet, advise me",
    placeLabel: "City, area or hotel (optional)",
    checkIn: "Departure date (optional)",
    nights: "How many nights",
    checkOut: "Return",
    service: "Service (optional)",
    adults: "Adults",
    children: "Children",
    addChild: "Add a child",
    years: "yrs",
    remove: "Remove",
    notes: "Notes (optional)",
    total: "Estimated total",
    disclaimer:
      "Guide price. We confirm availability and the final price on WhatsApp.",
    send: "Request an offer on WhatsApp",
    pickFirst: "Choose a destination to continue",
    eyebrow: "Book",
    title: "Request your offer",
    intro:
      "Tell us where you want to go and when. We check availability and send you the final price on WhatsApp.",
    howTitle: "How it works",
    how: [
      ["Choose a destination", "And a hotel, if you know it. If not, ask us."],
      ["Add dates and travellers", "Adults, children and how many nights."],
      ["Send on WhatsApp", "We reply with the offer and availability."],
    ],
    helpTitle: "Prefer to talk?",
    helpText: "Message or call us, we help personally.",
    call: "Call +383 49 833 888",
    hours: "Mon–Fri 09–19 · Sat 09–18",
    free: "The request is free and with no obligation.",
    rowDestination: "Destination",
    rowHotel: "Hotel",
    rowDates: "Dates",
    rowService: "Service",
    rowGuests: "Travellers",
    notSet: "—",
    msgIntro: "Hello! I would like an offer:",
    msgDestination: "Destination",
    msgHotel: "Hotel",
    msgHotelOrArea: "Hotel / area",
    msgDate: "Dates",
    msgNights: "nights",
    msgNoDate: "Dates: not decided yet",
    msgService: "Service",
    msgAdults: "Adults",
    msgChildren: "Children",
    msgAges: "ages",
    msgPrice: "Guide price",
    msgNotes: "Notes",
  },
};

type L = Record<Lang, string>;
const w = (sq: string, en: string): L => ({ sq, en });

// image: optional photo. Without one the tile gets a dark red background.
type Dest = { id: string; label: L; sub: L; country?: Country; image?: string };

const destinations: Dest[] = [
  { id: "antalya", label: w("Antalya", "Antalya"), sub: w("Turqi", "Turkey"), country: "Turkey", image: "/images/destinations/antalya/hero.jpg" },
  { id: "egypt", label: w("Hurghada", "Hurghada"), sub: w("Egjipt", "Egypt"), country: "Egypt", image: "/images/destinations/egypt/hero.jpg" },
  { id: "dubai", label: w("Dubai", "Dubai"), sub: w("Emiratet", "UAE"), country: "Dubai", image: "/images/offers/dubai.jpg" },
  { id: "greece", label: w("Greqi", "Greece"), sub: w("Ishuj & bregdet", "Islands & coast"), country: "Greece", image: "/images/destinations/greece/hero.jpg" },
  { id: "albania", label: w("Shqipëri", "Albania"), sub: w("Bregdet", "Coast"), country: "Albania", image: "/images/destinations/albania/albania.jpg" },
  { id: "italy", label: w("Itali", "Italy"), sub: w("Qytete & bregdet", "Cities & coast"), country: "Italy", image: "/images/destinations/italy/itali.jpg" },
  { id: "europe", label: w("Evropë", "Europe"), sub: w("Qytete", "Cities"), image: "/images/offers/amsterdam-bruksel.jpg" },
  { id: "other", label: w("Tjetër", "Other"), sub: w("Na trego", "Tell us"), image: "/images/destinations/switzerland/switzerland.jpg" },
];

const field =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none [color-scheme:dark] placeholder:text-white/30 transition focus:border-white/40 focus:bg-white/[0.06]";
const tag = "mb-2 block text-xs font-medium tracking-wide text-white/50";
const round =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-white transition hover:bg-white hover:text-black disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white";
const card =
  "rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7";

const subscribe = () => () => {};
function getToday() {
  return new Date().toISOString().slice(0, 10);
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5">
      <span className="min-w-0 text-sm text-gray-300">{label}</span>
      <div className="flex shrink-0 items-center gap-3">
        <button type="button" aria-label={`${label} -`} disabled={value <= min} onClick={() => onChange(value - 1)} className={round}>
          <Minus size={16} />
        </button>
        <span className="w-6 text-center font-bold">{value}</span>
        <button type="button" aria-label={`${label} +`} disabled={value >= max} onClick={() => onChange(value + 1)} className={round}>
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}

function StepTitle({ n, children }: { n: number; children: string }) {
  return (
    <h3 className="mb-6 flex items-baseline gap-3">
      <span className="text-xs font-semibold tracking-[0.2em] text-red-500">
        {String(n).padStart(2, "0")}
      </span>
      <span className="min-w-0 break-words text-lg font-semibold tracking-tight">{children}</span>
    </h3>
  );
}

function Row({ name, value }: { name: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-white/5 py-2 text-sm last:border-0">
      <span className="shrink-0 text-gray-400">{name}</span>
      <span className="min-w-0 break-words text-right font-semibold">{value}</span>
    </div>
  );
}

export default function RequestForm() {
  const { lang } = useLang();
  const t = labels[lang];
  const today = useSyncExternalStore(subscribe, getToday, () => "");

  const [destId, setDestId] = useState("");
  const [slug, setSlug] = useState("");
  const [place, setPlace] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [nights, setNights] = useState(7);
  const [board, setBoard] = useState<Board | "">("");
  const [adults, setAdults] = useState(2);
  const [childAges, setChildAges] = useState<number[]>([]);
  const [notes, setNotes] = useState("");

  const dest = destinations.find((d) => d.id === destId);
  const countryHotels = dest?.country
    ? allHotels.filter((h) => h.country === dest.country)
    : [];
  const hotel = countryHotels.find((h) => h.slug === slug);

  const regions = Array.from(new Set(countryHotels.map((h) => h.region)));
  const hotelGroups: DropdownGroup[] = [
    { options: [{ value: "", label: t.dontKnow }] },
    ...regions.map((region) => ({
      label: region,
      options: countryHotels
        .filter((h) => h.region === region)
        .map((h) => ({ value: h.slug, label: h.name })),
    })),
  ];

  const boards = hotel ? boardsFor(hotel.slug) : allBoards;
  const activeBoard: Board | "" = board && boards.includes(board) ? board : "";
  const checkOut = checkIn ? addDays(checkIn, nights) : "";

  const quote =
    hotel && checkIn
      ? calcQuote(hotel.slug, activeBoard || boards[0], checkIn, checkOut, adults, childAges)
      : null;

  function pickDestination(id: string) {
    setDestId(id);
    setSlug("");
    setPlace("");
    setBoard("");
  }

  function changeAge(index: number, delta: number) {
    setChildAges(
      childAges.map((age, i) =>
        i === index ? Math.min(17, Math.max(0, age + delta)) : age
      )
    );
  }

  const guestsText = `${adults} ${t.adults.toLowerCase()}${
    childAges.length > 0 ? `, ${childAges.length} ${t.children.toLowerCase()}` : ""
  }`;

  const message = [
    t.msgIntro,
    dest ? `${t.msgDestination}: ${dest.label[lang]} (${dest.sub[lang]})` : "",
    hotel ? `${t.msgHotel}: ${hotel.name}` : place ? `${t.msgHotelOrArea}: ${place}` : "",
    checkIn
      ? `${t.msgDate}: ${formatDate(checkIn)} - ${formatDate(checkOut)} (${nights} ${t.msgNights})`
      : t.msgNoDate,
    activeBoard ? `${t.msgService}: ${boardLabels[activeBoard]}` : "",
    `${t.msgAdults}: ${adults}`,
    childAges.length > 0
      ? `${t.msgChildren}: ${childAges.length} (${t.msgAges}: ${childAges.join(", ")})`
      : `${t.msgChildren}: 0`,
    quote && quote.ok ? `${t.msgPrice}: ${quote.total}€` : "",
    notes ? `${t.msgNotes}: ${notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const href = `https://wa.me/38349833888?text=${encodeURIComponent(message)}`;

  return (
    <>
    <PageHeader eyebrow={t.eyebrow} title={t.title} intro={t.intro} note={t.free} />
    <div className="mx-auto max-w-6xl space-y-5 px-4 pb-24 pt-4 sm:px-5">
      {/* Step 1: destinations in one horizontal row */}
      <div className={card}>
        <StepTitle n={1}>{t.step1}</StepTitle>
        <ScrollRow>
          {destinations.map((d) => {
            const selected = destId === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => pickDestination(d.id)}
                aria-pressed={selected}
                className={`group relative aspect-[3/4] w-[46%] shrink-0 snap-center overflow-hidden rounded-2xl border text-left transition duration-300 sm:w-[210px] md:snap-start lg:w-[230px] ${
                  selected
                    ? "border-white ring-1 ring-white"
                    : "border-white/10 hover:border-white/40"
                } ${d.image ? "bg-neutral-900" : "bg-gradient-to-br from-red-950/70 to-neutral-900"}`}
              >
                {d.image && (
                  <Image
                    src={d.image}
                    alt={d.label[lang]}
                    fill
                    sizes="(min-width: 1024px) 560px, 110vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                {selected && (
                  <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-black">
                    <Check size={14} />
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 p-3">
                  <span className="block break-words text-base font-semibold tracking-wide">
                    {d.label[lang]}
                  </span>
                  <span className="block text-sm text-gray-300">{d.sub[lang]}</span>
                </span>
              </button>
            );
          })}
        </ScrollRow>
      </div>

      {!dest && (
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className={card}>
            <h3 className="mb-5 text-lg font-semibold tracking-tight">{t.howTitle}</h3>
            <ol className="space-y-5">
              {t.how.map(([title, text], i) => (
                <li key={title} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-xs font-semibold text-red-500">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-sm text-gray-400">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-6 flex items-center gap-2 border-t border-white/10 pt-4 text-sm text-white/50">
              <MessageCircle size={16} className="shrink-0" />
              {t.pickFirst}
            </p>
          </div>

          <div className={card}>
            <h3 className="text-lg font-semibold tracking-tight">{t.helpTitle}</h3>
            <p className="mt-1 text-sm text-gray-400">{t.helpText}</p>
            <div className="mt-5 space-y-3">
              <a
                href="https://wa.me/38349833888"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-red-600 px-4 py-3 text-sm font-semibold transition hover:bg-red-500"
              >
                <MessageCircle size={18} className="shrink-0" />
                WhatsApp
              </a>
              <a
                href="tel:+38349833888"
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-3 text-sm font-semibold transition hover:bg-white hover:text-black"
              >
                <Phone size={18} className="shrink-0" />
                {t.call}
              </a>
            </div>
            <p className="mt-5 flex items-start gap-2 text-xs text-gray-500">
              <Clock size={14} className="mt-0.5 shrink-0" />
              {t.hours}
            </p>
          </div>
        </div>
      )}

      {dest && (
        <div className="grid gap-5 lg:grid-cols-3 lg:items-start">
          {/* Step 2 */}
          <div className={card}>
            <StepTitle n={2}>{t.step2}</StepTitle>
            <div className="space-y-5">
              {countryHotels.length > 0 ? (
                <Dropdown
                  value={slug}
                  onChange={setSlug}
                  groups={hotelGroups}
                  placeholder={t.chooseHotel}
                  searchable
                  searchPlaceholder={t.searchHotel}
                  emptyText={t.noHotel}
                />
              ) : (
                <div>
                  <label className={tag}>{t.placeLabel}</label>
                  <input type="text" maxLength={100} value={place} onChange={(e) => setPlace(e.target.value)} className={field} />
                </div>
              )}

              <div>
                <p className={tag}>{t.service}</p>
                <div className="flex flex-wrap gap-2">
                  {boards.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBoard(activeBoard === b ? "" : b)}
                      className={`min-h-[44px] rounded-full border px-4 py-2 text-sm font-medium transition ${
                        activeBoard === b
                          ? "border-white bg-white text-black"
                          : "border-white/15 text-white/70 hover:border-white/40 hover:text-white"
                      }`}
                    >
                      {boardLabels[b]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Step 3 */}
          <div className={card}>
            <StepTitle n={3}>{t.step3}</StepTitle>
            <div className="space-y-4">
              <div>
                <label className={tag}>{t.checkIn}</label>
                <input
                  type="date"
                  min={today}
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className={`${field} block min-h-[3rem] min-w-0 max-w-full appearance-none text-left`}
                />
              </div>

              <div>
                <p className={tag}>{t.nights}</p>
                <Stepper
                  label={checkOut ? `→ ${formatDate(checkOut)}` : t.checkOut}
                  value={nights}
                  min={1}
                  max={30}
                  onChange={setNights}
                />
              </div>

              <div className="space-y-2">
                <Stepper label={t.adults} value={adults} min={1} max={10} onChange={setAdults} />

                {childAges.map((age, index) => (
                  <div key={index} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5">
                    <span className="min-w-0 text-sm text-gray-300">
                      {t.children} {index + 1}
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <button type="button" aria-label="-" disabled={age <= 0} onClick={() => changeAge(index, -1)} className={round}>
                        <Minus size={16} />
                      </button>
                      <span className="w-14 text-center text-sm font-bold">
                        {age} {t.years}
                      </span>
                      <button type="button" aria-label="+" disabled={age >= 17} onClick={() => changeAge(index, 1)} className={round}>
                        <Plus size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={t.remove}
                        onClick={() => setChildAges(childAges.filter((_, i) => i !== index))}
                        className={`${round} ml-1`}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}

                {childAges.length < 6 && (
                  <button
                    type="button"
                    onClick={() => setChildAges([...childAges, 5])}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 py-2.5 text-sm font-medium text-white/60 transition hover:border-white/50 hover:text-white"
                  >
                    <Plus size={16} />
                    {t.addChild}
                  </button>
                )}
              </div>

              <div>
                <label className={tag}>{t.notes}</label>
                <textarea rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} className={field} />
              </div>
            </div>
          </div>

          {/* Step 4: summary + send (stays visible on desktop while scrolling) */}
          <div className="space-y-4 lg:sticky lg:top-28">
            <div className={card}>
              <h3 className="mb-3 text-lg font-semibold tracking-tight">{t.summary}</h3>
              <Row name={t.rowDestination} value={dest.label[lang]} />
              <Row name={t.rowHotel} value={hotel?.name ?? (place || t.notSet)} />
              <Row
                name={t.rowDates}
                value={checkIn ? `${formatDate(checkIn)} → ${formatDate(checkOut)}` : t.notSet}
              />
              <Row name={t.rowService} value={activeBoard ? boardLabels[activeBoard] : t.notSet} />
              <Row name={t.rowGuests} value={guestsText} />
            </div>

            {quote && quote.ok && (
              <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-5">
                <p className="text-xs font-medium tracking-wide text-white/50">{t.total}</p>
                <p className="mt-1 text-4xl font-extrabold">{quote.total}€</p>
                <p className="mt-2 text-xs text-gray-400">{t.disclaimer}</p>
              </div>
            )}

            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[52px] items-center justify-center gap-2 press rounded-full bg-red-600 px-4 py-4 text-center text-base font-semibold text-white hover:bg-red-500"
            >
              <MessageCircle size={20} className="shrink-0" />
              {t.send}
            </a>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
