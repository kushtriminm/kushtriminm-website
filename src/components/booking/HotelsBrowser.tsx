"use client";

import Tilt from "@/components/ui/Tilt";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import { allBoards, boardLabels, type Board } from "@/data/hotel-pricing";
import { useLang } from "@/components/LanguageProvider";
import BookButton from "./BookButton";
import { FilterGroup, FilterRail } from "@/components/ui/FilterRail";

export type HotelCard = {
  slug: string;
  name: string;
  region: string;
  country: string;
  location: string;
  category: string;
  stars: number;
  image: string;
  from: number | null;
  boards: Board[];
};

// All the words here, in both languages. Change them here.
const labels = {
  sq: {
    all: "Të gjitha",
    stars: "Yje",
    service: "Shërbimi",
    country: "Vendi",
    city: "Qyteti",
    filters: "Filtra",
    clear: "Pastro",
    show: "Shfaq",
    count: "hotele",
    details: "Detaje",
    book: "Rezervo",
    from: "nga",
    perNight: "për person / natë",
    askPrice: "Çmimi: pyet për ofertë",
    askShort: "Pyet",
    photoSoon: "Foto së shpejti",
    swipe: "Rrëshqit për më shumë",
    none: "Asnjë hotel me këto filtra.",
  },
  en: {
    all: "All",
    stars: "Stars",
    service: "Service",
    country: "Country",
    city: "City / area",
    filters: "Filters",
    clear: "Clear",
    show: "Show",
    count: "hotels",
    details: "Details",
    book: "Book",
    from: "from",
    perNight: "per person / night",
    askPrice: "Price: ask for an offer",
    askShort: "Ask",
    photoSoon: "Photo coming soon",
    swipe: "Swipe for more",
    none: "No hotels match these filters.",
  },
};

// Albanian names of the countries (the data uses English names).
const countryNamesSq: Record<string, string> = {
  Albania: "Shqipëri",
  Turkey: "Turqi",
  Egypt: "Egjipt",
  Greece: "Greqi",
  Dubai: "Dubai",
  Italy: "Itali",
};

function sectionId(region: string) {
  return region
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const cardBase =
  "group flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-neutral-900 transition duration-300 hover:border-red-500/60 hover:shadow-[0_0_40px_rgba(220,38,38,0.25)]";

export default function HotelsBrowser({ cards }: { cards: HotelCard[] }) {
  const { lang } = useLang();
  const t = labels[lang];
  const [country, setCountry] = useState("");
  const [city, setCity] = useState(""); // the "region" of a hotel is its town or area, for example Sarandë
  const [stars, setStars] = useState(0);
  const [service, setService] = useState<Board | "">("");

  const countryName = (name: string) => (lang === "sq" ? (countryNamesSq[name] ?? name) : name);

  const countries = Array.from(new Set(cards.map((c) => c.country)));

  // A link like /hotels?country=Albania opens the page already showing only that country.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("country")?.toLowerCase();
    const match = wanted ? countries.find((c) => c.toLowerCase() === wanted) : undefined;
    if (match) setCountry(match);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function chooseCountry(name: string) {
    setCountry(name);
    setCity("");
    setStars(0);
    setService("");
    // Keep the address in step, so a copied link shows the same hotels.
    const url = new URL(window.location.href);
    if (name) url.searchParams.set("country", name);
    else url.searchParams.delete("country");
    window.history.replaceState(null, "", url);
  }

  const inCountry = cards.filter((c) => !country || c.country === country);
  // Towns and areas of the chosen country, the ones with most hotels first.
  const cityCounts = new Map<string, number>();
  for (const c of inCountry) cityCounts.set(c.region, (cityCounts.get(c.region) ?? 0) + 1);
  const cityOptions = [...cityCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const inCity = inCountry.filter((c) => !city || c.region === city);

  const starOptions = Array.from(new Set(inCity.map((c) => c.stars).filter((s) => s > 0))).sort(
    (a, b) => b - a
  );
  const serviceOptions = allBoards.filter((b) => inCity.some((c) => c.boards.includes(b)));

  const visible = inCity.filter(
    (c) => (!stars || c.stars === stars) && (!service || c.boards.includes(service))
  );
  const regions = Array.from(new Set(visible.map((c) => c.region)));

  function clear() {
    chooseCountry("");
    setCity("");
    setStars(0);
    setService("");
  }

  // Phone version of a hotel: one small row. Tap it for the hotel page.
  function renderRow(card: HotelCard) {
    return (
      <Link
        key={card.slug}
        href={`/hotels/${card.slug}`}
        className="flex items-center gap-3 rounded-2xl border border-white/10 bg-neutral-900 p-2.5 transition active:bg-neutral-800"
      >
        <span className="relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-neutral-800 to-neutral-950">
          {card.image && <Image src={card.image} alt="" fill sizes="76px" className="object-cover" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[15px] font-extrabold uppercase leading-tight tracking-wide">
            {card.name}
          </span>
          <span className="mt-1.5 flex items-center gap-2 text-xs text-gray-400">
            <MapPin size={12} className="shrink-0 text-red-500" aria-hidden="true" />
            <span className="truncate">{card.location}</span>
            {card.stars > 0 && (
              <span className="flex shrink-0 items-center gap-0.5 text-gray-300">
                {card.stars}
                <Star size={11} className="fill-yellow-400 text-yellow-400" aria-hidden="true" />
              </span>
            )}
          </span>
        </span>
        <span className="shrink-0 pr-1.5 text-right">
          {card.from !== null ? (
            <>
              <span className="block text-[10px] leading-none text-gray-500">{t.from}</span>
              <span className="text-xl font-black leading-tight text-red-500">{card.from}€</span>
            </>
          ) : (
            <span className="text-[11px] text-gray-500">{t.askShort}</span>
          )}
        </span>
      </Link>
    );
  }

  function renderCard(card: HotelCard, cls: string) {
    return (
        <Tilt as="article" key={card.slug} className={cls}>
          <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-neutral-800 to-neutral-950">
            {card.image ? (
              <Image
                src={card.image}
                alt={card.name}
                fill
                sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 78vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-gray-600">
                {t.photoSoon}
              </p>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <span className="absolute left-3 top-3 max-w-[85%] truncate rounded-full bg-black/60 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
              {card.category}
            </span>
          </div>

          <div className="flex flex-1 flex-col p-5">
            <p className="flex items-center gap-1.5 text-xs text-gray-400">
              <MapPin size={14} className="shrink-0 text-red-500" />
              {card.location}
            </p>
            <h3 className="mt-2 break-words text-lg font-extrabold uppercase leading-tight tracking-wide">
              {card.name}
            </h3>

            {card.stars > 0 && (
              <div className="mt-2 flex gap-0.5">
                {Array.from({ length: card.stars }, (_, i) => (
                  <Star key={i} size={14} className="fill-yellow-400 text-yellow-400" />
                ))}
              </div>
            )}

            <p className="mt-4 text-sm text-gray-400">
              {card.from !== null ? (
                <>
                  {t.from}{" "}
                  <span className="text-xl font-extrabold text-red-500">
                    {card.from}€
                  </span>{" "}
                  {t.perNight}
                </>
              ) : (
                t.askPrice
              )}
            </p>

            <div className="mt-auto grid grid-cols-2 gap-3 pt-5">
              <Link
                href={`/hotels/${card.slug}`}
                className="min-h-[44px] rounded-full border border-white/30 px-2 py-3 text-center text-sm font-bold leading-tight transition hover:bg-white hover:text-black"
              >
                {t.details}
              </Link>
              <BookButton
                slug={card.slug}
                className="min-h-[44px] rounded-full bg-red-600 px-2 py-3 text-sm font-bold leading-tight text-white transition hover:bg-red-700"
              >
                {t.book}
              </BookButton>
            </div>
          </div>
        </Tilt>
    );
  }

  return (
    <section className="px-5 pb-24 pt-4">
      <div className="mx-auto grid max-w-7xl gap-4 lg:grid-cols-[210px_1fr] lg:gap-14">
        <FilterRail
          label={t.filters}
          summary={`${visible.length} ${t.count}`}
          activeCount={(country ? 1 : 0) + (city ? 1 : 0) + (stars ? 1 : 0) + (service ? 1 : 0)}
          total={visible.length}
          clearLabel={t.clear}
          showLabel={(n) => `${t.show} ${n} ${t.count}`}
          onClear={clear}
        >
          <FilterGroup
            title={t.country}
            value={country}
            onChange={chooseCountry}
            options={[
              { value: "", label: t.all, count: cards.length },
              ...countries.map((name) => ({
                value: name,
                label: countryName(name),
                count: cards.filter((c) => c.country === name).length,
              })),
            ]}
          />
          {country && cityOptions.length > 1 && (
            <FilterGroup
              title={t.city}
              value={city}
              onChange={(v) => {
                setCity(v);
                setStars(0);
                setService("");
              }}
              options={[
                { value: "", label: t.all, count: inCountry.length },
                ...cityOptions.map(([name, count]) => ({ value: name, label: name, count })),
              ]}
            />
          )}
          {starOptions.length > 0 && (
            <FilterGroup
              title={t.stars}
              value={String(stars)}
              onChange={(v) => setStars(Number(v))}
              options={[
                { value: "0", label: t.all, count: inCity.length },
                ...starOptions.map((n) => ({
                  value: String(n),
                  label: `${n} ★`,
                  count: inCity.filter((c) => c.stars === n).length,
                })),
              ]}
            />
          )}
          {serviceOptions.length > 0 && (
            <FilterGroup<Board | "">
              title={t.service}
              value={service}
              onChange={setService}
              options={[
                { value: "", label: t.all },
                ...serviceOptions.map((b) => ({ value: b, label: boardLabels[b] })),
              ]}
            />
          )}
        </FilterRail>

        <div className="min-w-0">
          {visible.length === 0 && <p className="py-8 text-sm text-gray-400">{t.none}</p>}

          {regions.map((region) => {
            const items = visible.filter((c) => c.region === region);

            return (
              <div key={region} id={sectionId(region)} className="mb-7 scroll-mt-28 sm:mb-14">
                <div className="mb-3 flex items-end justify-between gap-4 sm:mb-5">
                  <h2 className="min-w-0 break-words text-sm font-extrabold uppercase tracking-wide text-gray-300 sm:text-2xl sm:font-bold sm:text-white">
                    {region}
                  </h2>
                  <p className="shrink-0 text-sm text-gray-500">
                    {items.length} {t.count}
                  </p>
                </div>

                {/* Phone: small rows. Computer: a grid. */}
                <div className="space-y-2 md:hidden">{items.map((card) => renderRow(card))}</div>
                <div className="hidden gap-5 md:grid md:grid-cols-2 xl:grid-cols-3">
                  {items.map((card) => renderCard(card, cardBase))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
