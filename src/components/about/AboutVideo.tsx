"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";

// The archive clip on the About page. The video is loaded only when it is played, so the page stays light.
// Files: public/videos/neki-musa-1979.mp4 and public/videos/neki-musa-1979-poster.jpg
const content = {
  sq: {
    eyebrow: "Nga arkivi",
    title: "Transporti i udhëtarëve, 1979",
    text: "Një copëz nga arkivi i vitit 1979. Udhëtimi nëpër rrugë ka qenë gjithmonë pjesë e jetës sonë.",
    play: "Luaj videon",
    credit: "Burimi: RTK Arkivi",
    label: "Video arkivi: Neki Musa, Transporti i udhëtarëve, 1979",
  },
  en: {
    eyebrow: "From the archive",
    title: "Passenger transport, 1979",
    text: "A piece of archive footage from 1979. Travelling the roads has always been part of our lives.",
    play: "Play the video",
    credit: "Source: RTK Arkivi",
    label: "Archive video: Neki Musa, Passenger transport, 1979",
  },
  de: {
    eyebrow: "Aus dem Archiv",
    title: "Personenverkehr, 1979",
    text: "Ein Ausschnitt aus dem Archiv von 1979. Das Reisen auf den Straßen war schon immer Teil unseres Lebens.",
    play: "Video abspielen",
    credit: "Quelle: RTK Arkivi",
    label: "Archivvideo: Neki Musa, Personenverkehr, 1979",
  },
};

export default function AboutVideo() {
  const { lang } = useLang();
  const t = content[lang];
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  function play() {
    setStarted(true);
    const v = ref.current;
    if (v) void v.play().catch(() => undefined);
  }

  return (
    <section className="px-5 pb-14 sm:pb-20" aria-label={t.title}>
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">{t.eyebrow}</p>
        <h2 className="mt-3 text-balance text-2xl font-extrabold leading-tight sm:text-3xl">{t.title}</h2>
        <p className="mt-3 max-w-2xl text-base leading-7 text-gray-400">{t.text}</p>

        <div className="relative mt-8 overflow-hidden rounded-3xl border border-white/10 bg-black">
          <video
            ref={ref}
            controls={started}
            playsInline
            preload="none"
            poster="/videos/neki-musa-1979-poster.jpg"
            aria-label={t.label}
            className="aspect-video w-full bg-black"
            onPlay={() => setStarted(true)}
          >
            <source src="/videos/neki-musa-1979.mp4" type="video/mp4" />
          </video>
          {!started && (
            <button
              type="button"
              onClick={play}
              aria-label={t.play}
              className="absolute inset-0 flex items-center justify-center bg-black/25 transition hover:bg-black/10"
            >
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-red-600 shadow-lg shadow-black/50 transition hover:scale-105 sm:h-24 sm:w-24">
                <Play size={34} fill="currentColor" className="ml-1" aria-hidden="true" />
              </span>
            </button>
          )}
        </div>
        <p className="mt-3 text-xs text-gray-500">{t.credit}</p>
      </div>
    </section>
  );
}
