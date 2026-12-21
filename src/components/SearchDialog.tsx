"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, BedDouble, Compass, Gift, Plane, Search, X } from "lucide-react";
import { allHotels } from "@/data/all-hotels";
import { busTours } from "@/data/bus-tours";
import { offers, perPerson } from "@/data/offers";
import { useLang, type Lang } from "@/components/LanguageProvider";

// All the words here, in both languages. Change them here.
const labels = {
  sq: {
    title: "Kërko në faqe",
    placeholder: "Kërko faqe, hotel ose ofertë...",
    close: "Mbyll kërkimin",
    none: "Asnjë rezultat për",
    page: "Faqe",
    hotel: "Hotel",
    offer: "Ofertë",
    club: "Klubi",
    groups: { club: "Klubi Kushtrimi", page: "Faqe", offer: "Udhëtime", hotel: "Hotele" },
    from: "nga",
    suggestions: ["Klubi", "Stamboll", "Paris", "Hotele", "Kontakt"],
    esc: "Esc për të mbyllur",
  },
  en: {
    title: "Search the site",
    placeholder: "Search pages, hotels or offers...",
    close: "Close search",
    none: "No results for",
    page: "Page",
    hotel: "Hotel",
    offer: "Offer",
    club: "Club",
    groups: { club: "Kushtrimi Club", page: "Pages", offer: "Trips", hotel: "Hotels" },
    from: "from",
    suggestions: ["Club", "Istanbul", "Paris", "Hotels", "Contact"],
    esc: "Esc to close",
  },
};

// Pages that can be found. Add a line here for a new page.
// Lines with club: true are shown first, under "Klubi Kushtrimi".
const pages: { href: string; sq: string; en: string; words: string; club?: boolean }[] = [
  { href: "/klubi", sq: "Regjistrohu në Klubi Kushtrimi", en: "Join Kushtrimi Club", club: true, words: "klubi klub club besnikeri loyalty karte karta card vula vulat stamps voucher zbritje discount regjistrohu join sign up anetar member" },
  { href: "/klubi/card", sq: "Karta ime e besnikërisë", en: "My loyalty card", club: true, words: "karta ime karte besnikerie my card loyalty vula stamps voucher klubi club" },
  { href: "/gift", sq: "Voucher dhuratë", en: "Gift voucher", words: "dhurate dhurata gift voucher kupon cadeau present ditelindje birthday dasme wedding krishtlindje christmas" },
  { href: "/offers", sq: "Ofertat", en: "Offers", words: "oferta udhetime guide guided tours autobus avion bus plane fluturim" },
  { href: "/destinations", sq: "Destinacionet", en: "Destinations", words: "destinacione udhetime vende destinations countries trips" },
  { href: "/destinations/antalya", sq: "Antalya, Turqi", en: "Antalya, Turkey", words: "turqi turkey antalya belek pushime plazh holidays beach" },
  { href: "/egypt", sq: "Egjipt: pushime me charter nga Shkupi", en: "Egypt: charter holidays from Skopje", words: "egjipt egypt hurghada hurgada sharm el sheikh marsa alam charter paketa package all inclusive ultra fluturim flight hotel" },
  { href: "/destinations/greece", sq: "Greqi", en: "Greece", words: "greqi greece ishuj islands" },
  { href: "/destinations/dubai", sq: "Dubai, Emiratet", en: "Dubai, UAE", words: "dubai emirates emiratet abu dhabi uae" },
  { href: "/destinations/italy", sq: "Itali", en: "Italy", words: "itali italy italia rome rim milano milan napoli sicili puglia" },
  { href: "/hotels", sq: "Hotelet", en: "Hotels", words: "hotele hotels shqiperi albania" },
  { href: "/book", sq: "Rezervo", en: "Book", words: "rezervo kerko oferte booking reserve request" },
  { href: "/about", sq: "Rreth nesh", en: "About us", words: "rreth nesh about agjencia agency" },
  { href: "/contact", sq: "Kontakt", en: "Contact", words: "kontakt contact telefon phone whatsapp viber email adresa address" },
];

// Words that help to find an offer by its region.
const regionWords: Record<string, string> = {
  italy: "itali italy italia",
  spain: "spanje spain",
  europe: "evrope europe",
  middleeast: "dubai emirates emiratet",
};

type Item = {
  type: "club" | "page" | "offer" | "hotel";
  title: string;
  sub: string;
  href: string;
  haystack: string;
  slug?: string; // for offers: the name used to open the offer's details
};

function norm(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function buildItems(lang: Lang): Item[] {
  const t = labels[lang];
  const today = new Date().toISOString().slice(0, 10);

  const pageItems: Item[] = pages.map((p) => ({
    type: p.club ? "club" : "page",
    title: lang === "en" ? p.en : p.sq,
    sub: "",
    href: p.href,
    haystack: norm(`${p.sq} ${p.en} ${p.words}`),
  }));

  // Bus tours
  const busItems: Item[] = [];
  for (const tour of busTours) {
    if (!tour.active) continue;
    const upcoming = tour.departures.filter((d) => d.start >= today);
    if (upcoming.length === 0) continue;
    const text = lang === "en" && tour.en ? tour.en : tour;
    const min = Math.min(...upcoming.map((d) => d.price ?? tour.price));
    const days = [...tour.itinerary, ...(tour.en?.itinerary ?? [])].map((x) => x.text).join(" ");
    busItems.push({
      type: "offer",
      title: text.title,
      sub: `${text.duration} · ${t.from} ${min}€`,
      href: `/offers#${tour.slug}`,
      slug: tour.slug,
      haystack: norm(`${tour.title} ${tour.en?.title ?? ""} ${tour.from} ${days} autobus bus guide guided tour`),
    });
  }

  // Tours by plane
  const planeItems: Item[] = [];
  for (const offer of offers) {
    if (!offer.active) continue;
    const upcoming = offer.departures.filter((d) => d.start >= today);
    if (upcoming.length === 0) continue;
    const min = Math.min(...upcoming.map((d) => perPerson(d.total)));
    const days = offer.days.map((d) => `${d.sq} ${d.en}`).join(" ");
    planeItems.push({
      type: "offer",
      title: offer.title[lang],
      sub: `${offer.duration[lang]} · ${t.from} ${min}€`,
      href: `/offers#${offer.slug}`,
      slug: offer.slug,
      haystack: norm(
        `${offer.title.sq} ${offer.title.en} ${offer.tagline.sq} ${offer.tagline.en} ${days} ${regionWords[offer.region] ?? ""} avion plane flight fluturim guide guided tour`
      ),
    });
  }

  const hotelItems: Item[] = allHotels.map((hotel) => ({
    type: "hotel",
    title: hotel.name,
    sub: `${hotel.location}, ${hotel.country}`,
    href: `/hotels/${hotel.slug}`,
    haystack: norm(`${hotel.name} ${hotel.location} ${hotel.region} ${hotel.country}`),
  }));

  return [...pageItems, ...busItems, ...planeItems, ...hotelItems];
}

export default function SearchDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { lang } = useLang();
  const t = labels[lang];
  const router = useRouter();
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const items = useMemo(() => (open ? buildItems(lang) : []), [open, lang]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const terms = norm(query).split(/\s+/).filter(Boolean);
  const matches =
    terms.length === 0
      ? items.filter((item) => item.type === "page" || item.type === "club")
      : items.filter((item) => terms.every((term) => item.haystack.includes(term)));

  // Results in groups: the club first, then pages, trips and hotels.
  const groups = [
    { id: "club" as const, list: matches.filter((item) => item.type === "club") },
    { id: "page" as const, list: matches.filter((item) => item.type === "page") },
    { id: "offer" as const, list: matches.filter((item) => item.type === "offer").slice(0, 10) },
    { id: "hotel" as const, list: matches.filter((item) => item.type === "hotel").slice(0, 8) },
  ].filter((g) => g.list.length > 0);
  const flat = groups.flatMap((g) => g.list);

  useEffect(() => {
    document.getElementById(`search-item-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function close() {
    setQuery("");
    setActive(0);
    onClose();
  }

  function go(item: Item) {
    if (item.slug) {
      // If we are already on the Offers page, this opens the offer straight away.
      window.dispatchEvent(new CustomEvent("open-offer", { detail: item.slug }));
    }
    router.push(item.href);
    close();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") close();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (flat.length ? (i + 1) % flat.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (flat.length ? (i - 1 + flat.length) % flat.length : 0));
    } else if (e.key === "Enter" && flat[active]) {
      e.preventDefault();
      go(flat[active]);
    }
  }

  const icons = { club: Gift, page: Compass, offer: Plane, hotel: BedDouble };
  let index = -1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="search"
          role="dialog"
          aria-modal="true"
          aria-label={t.title}
          onKeyDown={onKeyDown}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.18 }}
          className="fixed inset-0 z-[60] bg-black/70 px-3 pt-3 backdrop-blur-md sm:px-4 sm:pt-24"
        >
          <motion.div
            initial={{ opacity: 0, y: reduce ? 0 : -14, scale: reduce ? 1 : 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : -8 }}
            transition={{ duration: reduce ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto flex max-h-[calc(100svh-1.5rem)] max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-neutral-950/85 shadow-[0_24px_80px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl sm:max-h-[min(640px,calc(100svh-8rem))]"
          >
            <div className="flex items-center gap-3 px-5">
              <Search size={20} className="shrink-0 text-gray-400" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                placeholder={t.placeholder}
                aria-label={t.title}
                role="combobox"
                aria-expanded="true"
                aria-controls="search-results"
                aria-activedescendant={flat.length ? `search-item-${active}` : undefined}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                className="min-h-[64px] w-full bg-transparent text-lg text-white outline-none focus:outline-none focus-visible:outline-none placeholder:text-gray-500"
              />
              <button
                type="button"
                aria-label={t.close}
                onClick={close}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-gray-300 transition hover:bg-white/20 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {!query && (
              <div className="flex flex-wrap gap-2 px-5 pb-4">
                {t.suggestions.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => {
                      setQuery(word);
                      setActive(0);
                      inputRef.current?.focus();
                    }}
                    className="rounded-full border border-white/15 px-3.5 py-1.5 text-sm text-gray-300 transition hover:border-white/40 hover:text-white"
                  >
                    {word}
                  </button>
                ))}
              </div>
            )}

            <div id="search-results" role="listbox" className="min-h-0 flex-1 overflow-y-auto border-t border-white/10 p-2 pb-3">
              {flat.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-gray-400">
                  {t.none} &ldquo;{query}&rdquo;
                </p>
              ) : (
                groups.map((group) => (
                  <div key={group.id} className="mb-1">
                    <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-500">
                      {t.groups[group.id]}
                    </p>
                    <ul>
                      {group.list.map((item) => {
                        index += 1;
                        const i = index;
                        const Icon = icons[item.type];
                        const on = i === active;
                        return (
                          <li
                            key={`${item.type}-${item.href}-${item.title}`}
                            id={`search-item-${i}`}
                            role="option"
                            aria-selected={on}
                          >
                            <Link
                              href={item.href}
                              tabIndex={-1}
                              onMouseMove={() => setActive(i)}
                              onClick={(e) => {
                                e.preventDefault();
                                go(item);
                              }}
                              className={`flex min-h-[56px] items-center gap-3.5 rounded-2xl px-3 py-2 outline-none transition ${
                                on ? "bg-white/10" : ""
                              }`}
                            >
                              <span
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                                  item.type === "club" ? "bg-red-600 text-white" : "bg-white/10 text-gray-300"
                                }`}
                              >
                                <Icon size={18} aria-hidden="true" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[15px] font-semibold text-white">{item.title}</span>
                                {item.sub && <span className="block truncate text-xs text-gray-400">{item.sub}</span>}
                              </span>
                              <ArrowUpRight
                                size={16}
                                aria-hidden="true"
                                className={`shrink-0 transition ${on ? "text-white" : "text-transparent"}`}
                              />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))
              )}
            </div>

            <p className="hidden border-t border-white/10 px-5 py-2.5 text-xs text-gray-500 sm:block">{t.esc}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
