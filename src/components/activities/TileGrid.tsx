"use client";

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { gygSearchUrl, type GygTile } from "@/lib/gyg";

// Photo cards. Each opens the GetYourGuide search for that place or activity, with our partner code
// (the choice of date and people, the payment and the ticket are on GetYourGuide).
// layout "row": on a phone the cards slide sideways, from a tablet up they sit in a grid.
// layout "grid": two columns on a phone, four on a computer.
export default function TileGrid({ tiles, campaign, layout = "row" }: { tiles: GygTile[]; campaign: string; layout?: "row" | "grid" }) {
  const { lang } = useLang();
  const wrap =
    layout === "row"
      ? "-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 lg:grid-cols-4"
      : "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4";
  const size = layout === "row" ? "w-[66%] shrink-0 snap-center sm:w-[44%] md:w-auto" : "";

  return (
    <div className={wrap}>
      {tiles.map((tile) => (
        <a
          key={tile.q}
          href={gygSearchUrl(tile.q, campaign)}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className={`group relative block aspect-[3/4] sm:aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 bg-neutral-900 transition duration-300 hover:border-red-500/60 ${size}`}
        >
          <Image
            src={tile.image}
            alt=""
            fill
            quality={85}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 44vw, 66vw"
            className="object-cover transition duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
          <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition group-hover:bg-red-600">
            <ArrowUpRight size={18} aria-hidden="true" />
          </span>
          <div className="absolute inset-x-0 bottom-0 p-4">
            {(tile.tagSq || tile.tagEn) && (
              <p className="text-[11px] font-bold uppercase tracking-wider text-red-400">{lang === "sq" ? tile.tagSq : tile.tagEn}</p>
            )}
            <h3 className="mt-1 text-balance text-lg font-extrabold leading-tight text-white sm:text-xl">{tile[lang]}</h3>
            {(tile.textSq || tile.textEn) && (
              <p className="mt-1 line-clamp-3 text-xs leading-snug text-gray-300 sm:text-sm">{lang === "sq" ? tile.textSq : tile.textEn}</p>
            )}
          </div>
        </a>
      ))}
    </div>
  );
}
