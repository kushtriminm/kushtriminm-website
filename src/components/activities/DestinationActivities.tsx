"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { GYG_BY_DESTINATION, gygSearchUrl } from "@/lib/gyg";
import TileGrid from "./TileGrid";

const words = {
  sq: {
    eyebrow: "Gjatë pushimit",
    title: "Ture dhe bileta",
    text: "Zgjidh aktivitetin, datën dhe numrin e personave, dhe rezervo online.",
    all: "Shiko të gjitha",
    note: "Rezervimi dhe pagesa bëhen te GetYourGuide.",
  },
  en: {
    eyebrow: "During your holiday",
    title: "Tours and tickets",
    text: "Choose the activity, the date and the number of people, and book online.",
    all: "See all",
    note: "Booking and payment are on GetYourGuide.",
  },
};

// Tours and tickets of one destination (photo cards that open GetYourGuide). Used on the destination pages and the Egypt page.
export default function DestinationActivities({ destination, className = "px-5 py-14 sm:py-20", single = false }: { destination: string; className?: string; single?: boolean }) {
  const { lang } = useLang();
  const t = words[lang];
  const all = GYG_BY_DESTINATION[destination] ?? [];
  // "single": only the first group (the main place), without the tabs of the other resorts.
  const groups = single ? all.slice(0, 1) : all;
  const [i, setI] = useState(0);
  if (groups.length === 0) return null;
  const group = groups[i] ?? groups[0];
  const campaign = `kushtriminm_${destination}`;

  return (
    <section className={className}>
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-bold uppercase text-red-500">{t.eyebrow}</p>
        <h2 className="mt-3 text-balance text-2xl font-extrabold uppercase tracking-wide sm:text-4xl">{t.title}</h2>
        <p className="mt-3 max-w-xl text-sm text-gray-400 sm:text-base">{t.text}</p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {groups.length > 1 ? (
            <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0">
              {groups.map((g, n) => (
                <button
                  key={g.en}
                  type="button"
                  onClick={() => setI(n)}
                  aria-pressed={n === i}
                  className={`min-h-[44px] rounded-full border px-5 text-sm font-bold transition ${
                    n === i ? "border-red-500 bg-red-600 text-white" : "border-white/20 text-gray-200 hover:border-white/50"
                  }`}
                >
                  {g[lang]}
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}
          <a
            href={gygSearchUrl(group.en, campaign)}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 px-5 text-sm font-bold text-white transition hover:bg-white hover:text-black"
          >
            {t.all} <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>

        <div className="mt-5">
          <TileGrid key={group.en} tiles={group.tiles} campaign={campaign} />
        </div>
        <p className="mt-2 text-xs text-gray-500">{t.note}</p>
      </div>
    </section>
  );
}
