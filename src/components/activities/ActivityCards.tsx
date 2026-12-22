"use client";

import { ArrowRight, Bus, Camera, Landmark, Ship, Ticket, Utensils } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { gygSearchUrl } from "@/lib/gyg";

// What people look for in a place. "find" is added to the name of the place in the GetYourGuide search.
const kinds = [
  { icon: Ticket, find: "tickets", sq: "Bileta hyrjeje", en: "Entry tickets", sqText: "Muzeume dhe atraksione", enText: "Museums and attractions" },
  { icon: Landmark, find: "guided tour", sq: "Ture me guidë", en: "Guided tours", sqText: "Historia dhe vendet kryesore", enText: "History and main sights" },
  { icon: Bus, find: "day trip", sq: "Ekskursione ditore", en: "Day trips", sqText: "Vende afër për një ditë", enText: "Nearby places in one day" },
  { icon: Ship, find: "boat tour", sq: "Ture me anije", en: "Boat tours", sqText: "Shëtitje në ujë", enText: "Trips on the water" },
  { icon: Utensils, find: "food tour", sq: "Ushqim dhe shije", en: "Food and tastings", sqText: "Kuzhina e vendit", enText: "The local cuisine" },
  { icon: Camera, find: "", sq: "Të gjitha aktivitetet", en: "All activities", sqText: "Shiko gjithçka në këtë vend", enText: "See everything in this place" },
];

const words = {
  sq: { open: "Shiko", note: "Lidhje partneriteti: zgjedhja, pagesa dhe bileta bëhen te GetYourGuide." },
  en: { open: "View", note: "Partner links: you choose, pay and get the ticket on GetYourGuide." },
};

// Our own cards for the activities of a place. Each one opens the GetYourGuide search with our partner code.
export default function ActivityCards({ query, label, campaign }: { query: string; label: string; campaign: string }) {
  const { lang } = useLang();
  const t = words[lang];
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        {kinds.map(({ icon: Icon, ...k }) => (
          <a
            key={k.en}
            href={gygSearchUrl(`${query} ${k.find}`.trim(), campaign)}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="group flex flex-col rounded-2xl border border-white/10 bg-neutral-900 p-4 text-white transition hover:border-red-500/60 sm:p-5"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600">
              <Icon size={20} aria-hidden="true" />
            </span>
            <span className="mt-4 text-xs font-semibold text-red-400">{label}</span>
            <span className="mt-1 text-[15px] font-extrabold leading-tight sm:text-lg">{k[lang]}</span>
            <span className="mt-1 text-[13px] leading-snug text-gray-400">{lang === "sq" ? k.sqText : k.enText}</span>
            <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-bold">
              {t.open}
              <ArrowRight size={15} className="transition group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </a>
        ))}
      </div>
      <p className="mt-3 text-[13px] text-gray-400">{t.note}</p>
    </div>
  );
}
