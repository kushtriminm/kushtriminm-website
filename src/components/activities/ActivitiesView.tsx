"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { GYG_CITIES } from "@/lib/gyg";
import GygWidget from "./GygWidget";

const words = {
  sq: {
    eyebrow: "Aktivitete",
    title: "Ture dhe aktivitete",
    text: "Gjej ture me guidë, bileta hyrjeje dhe përvoja në qytetin ku po shkon.",
    placeholder: "Kërko qytetin, p.sh. Romë, Paris, Stamboll",
    none: "Nuk gjetëm këtë qytet",
    showing: "Po shfaqen aktivitetet për",
  },
  en: {
    eyebrow: "Activities",
    title: "Tours and activities",
    text: "Find guided tours, entry tickets and experiences in the city you are visiting.",
    placeholder: "Search a city, e.g. Rome, Paris, Istanbul",
    none: "We did not find this city",
    showing: "Showing activities for",
  },
};

// "Romë" and "rome" should find each other.
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export default function ActivitiesView() {
  const { lang } = useLang();
  const t = words[lang];
  const [city, setCity] = useState(GYG_CITIES[0].id);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const current = GYG_CITIES.find((c) => c.id === city) ?? GYG_CITIES[0];

  const results = useMemo(() => {
    const q = plain(query);
    if (!q) return GYG_CITIES;
    return GYG_CITIES.filter((c) => plain(c.sq).includes(q) || plain(c.en).includes(q));
  }, [query]);

  // Close the list on a click outside.
  useEffect(() => {
    const away = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);

  function choose(id: number) {
    setCity(id);
    setQuery("");
    setOpen(false);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[active]) choose(results[active].id);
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
                {results.length === 0 && <li className="px-4 py-3 text-sm text-gray-400">{t.none}</li>}
                {results.map((c, i) => (
                  <li key={c.id} role="option" aria-selected={c.id === city}>
                    <button
                      type="button"
                      onClick={() => choose(c.id)}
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
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className="relative -mt-20 px-4 pb-24 sm:-mt-28 sm:px-5">
        <div className="mx-auto max-w-6xl">
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-300">
            <MapPin size={16} className="text-red-500" aria-hidden="true" />
            {t.showing} <span className="font-extrabold text-white">{current[lang]}</span>
          </p>
          <div className="overflow-hidden rounded-3xl bg-white p-3 shadow-2xl shadow-black/60 sm:p-5">
            <GygWidget locationId={city} campaign="kushtriminm_aktivitete" />
          </div>
        </div>
      </section>
    </>
  );
}
