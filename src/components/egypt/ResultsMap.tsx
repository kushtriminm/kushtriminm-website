"use client";

import { MapPin } from "lucide-react";
import { euro, type Labels, type Lang } from "./shared";

export type Area = { city: string; count: number; from: number };

// The place on a map. It is Google's own embedded map (no key needed), centred on the area the visitor picks.
export function mapSrc(query: string, zoom: number, lang: Lang) {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=${zoom}&output=embed&hl=${lang}`;
}

// Map view of the results: the map of the coast on top and the areas as buttons. Picking an area centres the map
// and keeps only the hotels of that area in the list below.
export default function ResultsMap({
  t,
  lang,
  areas,
  selected,
  onSelect,
}: {
  t: Labels;
  lang: Lang;
  areas: Area[];
  selected: string | null;
  onSelect: (city: string | null) => void;
}) {
  const src = selected ? mapSrc(`${selected}, Egypt`, 12, lang) : mapSrc("Red Sea, Egypt", 7, lang);
  return (
    <div className="mt-5 overflow-hidden rounded-3xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black shadow-[0_12px_40px_-16px_rgba(220,38,38,0.4)]">
      <iframe
        key={src}
        title={t.viewMap}
        src={src}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="h-[260px] w-full border-0 sm:h-[340px]"
      />
      <div className="p-4">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-300">{t.pickArea}</p>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible">
          <button
            type="button"
            onClick={() => onSelect(null)}
            aria-pressed={selected === null}
            className={`min-h-[44px] shrink-0 rounded-full border px-4 text-sm font-bold transition ${
              selected === null ? "border-red-600 bg-red-600 text-white" : "border-white/20 text-gray-200 hover:border-white/50"
            }`}
          >
            {t.allAreas}
          </button>
          {areas.map((a) => (
            <button
              key={a.city}
              type="button"
              onClick={() => onSelect(selected === a.city ? null : a.city)}
              aria-pressed={selected === a.city}
              className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-bold transition ${
                selected === a.city ? "border-red-600 bg-red-600 text-white" : "border-white/20 text-gray-200 hover:border-white/50"
              }`}
            >
              <MapPin size={14} />
              {a.city}
              <span className={`text-xs font-medium ${selected === a.city ? "text-white/80" : "text-gray-400"}`}>
                {a.count} · {t.from} {euro(a.from)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
