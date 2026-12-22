"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { GYG_POPULAR, gygSearchUrl } from "@/lib/gyg";
import TileGrid from "./TileGrid";

const words = {
  sq: {
    eyebrow: "Aktivitete",
    title: "Ture dhe aktivitete",
    text: "Gjej ture me guidë, bileta hyrjeje dhe përvoja në qytetin ku po shkon.",
    placeholder: "Kërko një qytet, p.sh. Romë, Paris, Stamboll",
    popular: "Vendet më të kërkuara",
    results: "Rezultatet",
    searchFor: "Kërko në GetYourGuide",
    searchText: "Nuk e kemi këtë vend në listë, por mund ta kërkosh te GetYourGuide:",
    note: "Rezervimi dhe pagesa bëhen te GetYourGuide.",
  },
  en: {
    eyebrow: "Activities",
    title: "Tours and activities",
    text: "Find guided tours, entry tickets and experiences in the city you are visiting.",
    placeholder: "Search a city, e.g. Rome, Paris, Istanbul",
    popular: "Popular places",
    results: "Results",
    searchFor: "Search on GetYourGuide",
    searchText: "This place is not in our list, but you can search it on GetYourGuide:",
    note: "Booking and payment are on GetYourGuide.",
  },
};

// "Romë" and "rome" should find each other.
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export default function ActivitiesView() {
  const { lang } = useLang();
  const t = words[lang];
  const [query, setQuery] = useState("");
  const q = plain(query);

  // Typing narrows the photo cards; what is not in the list can be searched on GetYourGuide.
  const found = useMemo(
    () =>
      q
        ? GYG_POPULAR.filter((p) => plain(p.sq).includes(q) || plain(p.en).includes(q) || (p.alias ?? []).some((a) => plain(a).includes(q)))
        : GYG_POPULAR,
    [q]
  );

  return (
    <>
      <section className="relative px-5 pb-16 pt-32 sm:pb-24 sm:pt-44">
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero/home.jpg" alt="" className="h-full w-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/10 to-transparent" />
        </div>

        <div className="relative mx-auto max-w-6xl">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">{t.eyebrow}</p>
          <h1 className="mt-3 text-balance text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">{t.title}</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-200 sm:text-lg">{t.text}</p>

          <form
            className="relative mt-8 max-w-2xl"
            onSubmit={(e) => {
              e.preventDefault();
              if (found.length === 1) window.open(gygSearchUrl(found[0].q, "kushtriminm_aktivitete"), "_blank", "noopener");
              else if (found.length === 0 && query.trim()) window.open(gygSearchUrl(query.trim(), "kushtriminm_aktivitete"), "_blank", "noopener");
            }}
          >
            <Search size={20} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.placeholder}
              aria-label={t.placeholder}
              autoComplete="off"
              enterKeyHint="search"
              className="min-h-[60px] w-full rounded-full border border-white/20 bg-white pl-14 pr-6 text-base font-medium text-black shadow-xl shadow-black/40 placeholder:text-gray-500 focus:border-red-500 focus:outline-none"
            />
          </form>
        </div>
      </section>

      <section className="px-5 pb-24">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-400">{q ? t.results : t.popular}</h2>

          {found.length > 0 ? (
            <TileGrid tiles={found} campaign="kushtriminm_aktivitete" layout="grid" />
          ) : (
            <div className="rounded-3xl border border-white/10 bg-neutral-900 p-8 text-center">
              <p className="mx-auto max-w-md text-sm text-gray-300">{t.searchText}</p>
              <a
                href={gygSearchUrl(query.trim(), "kushtriminm_aktivitete")}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="mt-5 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-red-600 px-8 text-sm font-bold text-white transition hover:bg-red-700"
              >
                {t.searchFor}: {query.trim()} <ExternalLink size={15} aria-hidden="true" />
              </a>
            </div>
          )}

          <p className="mt-4 text-xs text-gray-500">{t.note}</p>
        </div>
      </section>
    </>
  );
}
