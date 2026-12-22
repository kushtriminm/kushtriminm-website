"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { GYG_CITIES } from "@/lib/gyg";
import GygWidget from "./GygWidget";

const WHATSAPP = "38349833888";

const words = {
  sq: {
    eyebrow: "Aktivitete",
    title: "Ture dhe aktivitete në destinacion",
    text: "Zgjidh qytetin dhe shiko ture, bileta hyrjeje dhe përvoja. Rezervimi dhe pagesa kryhen te GetYourGuide, një platformë e njohur ndërkombëtare.",
    pick: "Zgjidh qytetin",
    note: "Përmbajtja e widget-it është në anglisht. Pagesa kryhet te GetYourGuide, jo te ne.",
    ctaTitle: "Të duhet edhe fluturimi dhe hoteli?",
    ctaText: "Na shkruaj dhe ta organizojmë gjithë udhëtimin.",
    cta: "Na shkruaj në WhatsApp",
    msg: "Përshëndetje! Dua të pyes për një udhëtim.",
  },
  en: {
    eyebrow: "Activities",
    title: "Tours and activities at your destination",
    text: "Pick a city and browse tours, tickets and experiences. Booking and payment are handled by GetYourGuide, a well-known international platform.",
    pick: "Pick a city",
    note: "Booking and payment happen on GetYourGuide, not with us.",
    ctaTitle: "Need the flight and hotel too?",
    ctaText: "Message us and we will organise the whole trip.",
    cta: "Chat on WhatsApp",
    msg: "Hello! I would like to ask about a trip.",
  },
};

export default function ActivitiesView() {
  const { lang } = useLang();
  const t = words[lang];
  const [city, setCity] = useState(GYG_CITIES[0].id);

  return (
    <section className="px-5 pb-24 pt-32 sm:pt-40">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">{t.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-extrabold uppercase leading-tight sm:text-5xl">{t.title}</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-gray-300">{t.text}</p>

        <p className="mt-8 text-xs font-bold uppercase tracking-wider text-gray-400">{t.pick}</p>
        <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0">
          {GYG_CITIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCity(c.id)}
              aria-pressed={city === c.id}
              className={`min-h-[44px] rounded-full border px-5 text-sm font-bold transition ${
                city === c.id ? "border-red-500 bg-red-600 text-white" : "border-white/20 text-gray-200 hover:border-white/50"
              }`}
            >
              {c[lang]}
            </button>
          ))}
        </div>

        <div className="mt-6">
          <GygWidget locationId={city} campaign="kushtriminm_aktivitete" />
          <p className="mt-3 text-xs text-gray-500">{t.note}</p>
        </div>

        <div className="mt-12 rounded-3xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black p-6 text-center sm:p-9">
          <h2 className="text-xl font-extrabold sm:text-2xl">{t.ctaTitle}</h2>
          <p className="mt-2 text-sm text-gray-300">{t.ctaText}</p>
          <a
            href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t.msg)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-green-600 px-8 text-sm font-bold text-white transition hover:bg-green-700"
          >
            <MessageCircle size={18} aria-hidden="true" /> {t.cta}
          </a>
        </div>
      </div>
    </section>
  );
}
