"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, MapPin, Search } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { GYG_PLACES, gygSearchUrl, type GygPlace } from "@/lib/gyg";
import GygWidget from "./GygWidget";

const words = {
  sq: {
    eyebrow: "Aktivitete",
    title: "Ture dhe aktivitete",
    text: "Gjej ture me guidë, bileta hyrjeje dhe përvoja në qytetin ku po shkon.",
    placeholder: "Kërko qytetin, p.sh. Romë, Paris, Stamboll",
    searchFor: "Kërko në GetYourGuide:",
    showing: "Po shfaqen aktivitetet për",
    all: "Shiko të gjitha aktivitetet",
    howTitle: "Si funksionon",
    how: ["Zgjidh vendin dhe hap aktivitetin që të pëlqen.", "Në faqen e aktivitetit zgjedh datën dhe numrin e personave.", "Paguan dhe merr biletën me email, e sigurt dhe e konfirmuar."],
  },
  en: {
    eyebrow: "Activities",
    title: "Tours and activities",
    text: "Find guided tours, entry tickets and experiences in the city you are visiting.",
    placeholder: "Search a city, e.g. Rome, Paris, Istanbul",
    searchFor: "Search GetYourGuide:",
    showing: "Showing activities for",
    all: "See all activities",
    howTitle: "How it works",
    how: ["Pick the place and open an activity you like.", "On the activity page choose the date and the number of people.", "Pay and get your ticket by email, safe and confirmed."],
  },
};

// "Romë" and "rome" should find each other.
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export default function ActivitiesView() {
  const { lang } = useLang();
  const t = words[lang];
  const [sel, setSel] = useState<{ label: string; q: string; id?: number }>({ label: GYG_PLACES[0].sq, q: GYG_PLACES[0].q, id: GYG_PLACES[0].id });
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  // The list of suggestions; when something else is typed, the last line searches that on GetYourGuide.
  const results = useMemo(() => {
    const q = plain(query);
    const found: GygPlace[] = q
      ? GYG_PLACES.filter((c) => plain(c.sq).includes(q) || plain(c.en).includes(q) || (c.alias ?? []).some((a) => plain(a).includes(q)))
      : GYG_PLACES;
    return { found, free: query.trim().length >= 2 && !found.some((c) => plain(c.sq) === q || plain(c.en) === q) };
  }, [query]);
  const rows = results.found.length + (results.free ? 1 : 0);

  // Close the list on a click outside.
  useEffect(() => {
    const away = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);

  function choose(i: number) {
    const c = results.found[i];
    setSel(c ? { label: c[lang], q: c.q, id: c.id } : { label: query.trim(), q: query.trim() });
    setQuery("");
    setOpen(false);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, Math.max(rows - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active < rows) choose(active);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <>
      <section className="relative px-5 pb-28 pt-32 sm:pb-40 sm:pt-44">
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

          <div ref={box} className="relative mt-8 max-w-2xl">
            <Search size={20} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={onKey}
              placeholder={t.placeholder}
              aria-label={t.placeholder}
              role="combobox"
              aria-expanded={open}
              aria-controls="city-list"
              autoComplete="off"
              className="min-h-[60px] w-full rounded-full border border-white/20 bg-white pl-14 pr-6 text-base font-medium text-black shadow-xl shadow-black/40 placeholder:text-gray-500 focus:border-red-500 focus:outline-none"
            />
            {open && (
              <ul
                id="city-list"
                role="listbox"
                className="absolute left-0 right-0 top-[68px] z-20 max-h-72 overflow-y-auto rounded-2xl border border-white/10 bg-neutral-950 p-2 shadow-2xl shadow-black/60"
              >
                {results.found.map((c, i) => (
                  <li key={c.q} role="option" aria-selected={c.q === sel.q}>
                    <button
                      type="button"
                      onClick={() => choose(i)}
                      onMouseEnter={() => setActive(i)}
                      className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-semibold transition ${
                        i === active ? "bg-red-600 text-white" : "text-gray-200"
                      }`}
                    >
                      <MapPin size={16} className="shrink-0 opacity-70" aria-hidden="true" />
                      {c[lang]}
                    </button>
                  </li>
                ))}
                {results.free && (
                  <li role="option" aria-selected={false}>
                    <button
                      type="button"
                      onClick={() => choose(results.found.length)}
                      onMouseEnter={() => setActive(results.found.length)}
                      className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-semibold transition ${
                        active === results.found.length ? "bg-red-600 text-white" : "text-gray-200"
                      }`}
                    >
                      <Search size={16} className="shrink-0 opacity-70" aria-hidden="true" />
                      {t.searchFor} {query.trim()}
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className="relative -mt-20 px-4 pb-24 sm:-mt-28 sm:px-5">
        <div className="mx-auto max-w-6xl">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-gray-300">
              <MapPin size={16} className="text-red-500" aria-hidden="true" />
              {t.showing} <span className="font-extrabold text-white">{sel.label}</span>
            </p>
            <a
              href={gygSearchUrl(sel.q)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/25 px-4 text-sm font-bold text-white transition hover:bg-white hover:text-black"
            >
              {t.all} <ExternalLink size={14} aria-hidden="true" />
            </a>
          </div>
          <div className="rounded-3xl bg-white p-3 shadow-2xl shadow-black/60 sm:p-5">
            <GygWidget query={sel.q} locationId={sel.id} campaign="kushtriminm_aktivitete" />
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {t.how.map((step, i) => (
              <div key={i} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-neutral-900 p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm font-extrabold">{i + 1}</span>
                <p className="text-sm leading-relaxed text-gray-300">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
