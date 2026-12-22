"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { GYG_BY_DESTINATION, gygSearchUrl } from "@/lib/gyg";
import GygWidget from "./GygWidget";

const words = {
  sq: {
    eyebrow: "Gjatë pushimit",
    title: "Ture dhe bileta",
    text: "Zgjidh aktivitetin, datën dhe numrin e personave, dhe rezervo online.",
    all: "Shiko të gjitha",
    swipe: "Rrëshqit anash për më shumë",
  },
  en: {
    eyebrow: "During your holiday",
    title: "Tours and tickets",
    text: "Choose the activity, the date and the number of people, and book online.",
    all: "See all",
    swipe: "Swipe sideways for more",
  },
};

// Tours and activities of the places of one destination (GetYourGuide). Used on the destination pages and the Egypt page.
export default function DestinationActivities({ destination, className = "px-5 py-14 sm:py-20" }: { destination: string; className?: string }) {
  const { lang } = useLang();
  const t = words[lang];
  const places = GYG_BY_DESTINATION[destination] ?? [];
  const [i, setI] = useState(0);
  if (places.length === 0) return null;
  const place = places[i] ?? places[0];

  return (
    <section className={className}>
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-bold uppercase text-red-500">{t.eyebrow}</p>
        <h2 className="mt-3 text-balance text-2xl font-extrabold uppercase tracking-wide sm:text-4xl">{t.title}</h2>
        <p className="mt-3 max-w-xl text-sm text-gray-400 sm:text-base">{t.text}</p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {places.length > 1 ? (
            <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0">
              {places.map((p, n) => (
                <button
                  key={p.q}
                  type="button"
                  onClick={() => setI(n)}
                  aria-pressed={n === i}
                  className={`min-h-[44px] rounded-full border px-5 text-sm font-bold transition ${
                    n === i ? "border-red-500 bg-red-600 text-white" : "border-white/20 text-gray-200 hover:border-white/50"
                  }`}
                >
                  {p[lang]}
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}
          <a
            href={gygSearchUrl(place.q, `kushtriminm_${destination}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 px-5 text-sm font-bold text-white transition hover:bg-white hover:text-black"
          >
            {t.all} <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>

        <div className="mt-5 rounded-3xl bg-white p-3 sm:p-5">
          <GygWidget query={place.q} locationId={place.id} campaign={`kushtriminm_${destination}`} />
        </div>
        <p className="mt-2 text-xs text-gray-500 sm:hidden">{t.swipe} &rarr;</p>
      </div>
    </section>
  );
}
