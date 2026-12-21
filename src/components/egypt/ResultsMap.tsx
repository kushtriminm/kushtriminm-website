"use client";

import { useState } from "react";
import { MapPin, Star } from "lucide-react";
import { euro, type Labels, type Lang } from "./shared";

export type Area = { city: string; count: number; from: number };
export type MapHotel = { id: string; name: string; city: string | null; stars: number | null; photo: string | null; from: number };

// The place on a map. It is Google's own embedded map (no key needed).
export function mapSrc(query: string, zoom: number, lang: Lang) {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=${zoom}&output=embed&hl=${lang}`;
}

const clean = (n: string) => n.replace(/\s*\(.*?\)/g, "").replace(/\s+Ex\b.*$/i, "").trim();

// Map view of the results. The areas are buttons; the hotels of the chosen area are listed next to the map.
// Tapping a hotel puts it on the map; "view" opens the hotel.
export default function ResultsMap({
  t,
  lang,
  areas,
  hotels,
  selected,
  onSelect,
  onOpen,
}: {
  t: Labels;
  lang: Lang;
  areas: Area[];
  hotels: MapHotel[];
  selected: string | null;
  onSelect: (city: string | null) => void;
  onOpen: (id: string) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const hotel = hotels.find((h) => h.id === picked) ?? null;
  const src = hotel
    ? mapSrc(`${clean(hotel.name)}, ${hotel.city ?? ""}, Egypt`, 15, lang)
    : selected
      ? mapSrc(`hotels in ${selected}, Egypt`, 12, lang)
      : mapSrc("Red Sea, Egypt", 7, lang);

  const chip = (on: boolean) =>
    `flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-bold transition ${
      on ? "border-red-600 bg-red-600 text-white" : "border-white/20 text-gray-200 hover:border-white/50"
    }`;

  return (
    <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <div className="overflow-hidden rounded-3xl border border-red-600/40 lg:sticky lg:top-24 lg:self-start">
        <iframe
          key={src}
          title={t.viewMap}
          src={src}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-[280px] w-full border-0 sm:h-[360px] lg:h-[560px]"
        />
      </div>

      <div className="min-w-0">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-300">{t.pickArea}</p>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => {
              setPicked(null);
              onSelect(null);
            }}
            aria-pressed={selected === null}
            className={chip(selected === null)}
          >
            {t.allAreas}
          </button>
          {areas.map((a) => (
            <button
              key={a.city}
              type="button"
              onClick={() => {
                setPicked(null);
                onSelect(selected === a.city ? null : a.city);
              }}
              aria-pressed={selected === a.city}
              className={chip(selected === a.city)}
            >
              <MapPin size={14} />
              {a.city}
              <span className={`text-xs font-medium ${selected === a.city ? "text-white/80" : "text-gray-400"}`}>{a.count}</span>
            </button>
          ))}
        </div>

        <ul className="mt-3 max-h-[420px] space-y-2 overflow-y-auto pr-1 lg:max-h-[490px]">
          {hotels.map((h) => (
            <li key={h.id}>
              <div
                className={`flex items-center gap-3 rounded-2xl border p-2.5 transition ${
                  picked === h.id ? "border-red-500 bg-red-950/40" : "border-white/10 bg-neutral-900 hover:border-white/25"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setPicked(h.id)}
                  aria-pressed={picked === h.id}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-neutral-800">
                    {h.photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={h.photo} alt="" loading="lazy" className="h-full w-full object-cover" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-sm font-bold leading-snug">{clean(h.name)}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-400">
                      <span className="flex text-amber-400">
                        {Array.from({ length: h.stars ?? 0 }, (_, i) => (
                          <Star key={i} size={10} fill="currentColor" />
                        ))}
                      </span>
                      {h.city}
                    </span>
                  </span>
                </button>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-extrabold">{euro(h.from)}</span>
                  <button
                    type="button"
                    onClick={() => onOpen(h.id)}
                    className="mt-1 min-h-[34px] rounded-full bg-red-600 px-3 text-xs font-bold text-white transition hover:bg-red-500"
                  >
                    {t.view}
                  </button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
