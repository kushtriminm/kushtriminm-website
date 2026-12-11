"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import Tilt from "@/components/ui/Tilt";
import { useLang } from "@/components/LanguageProvider";

// Real Google reviews, copied exactly as written (in the language the customer wrote them).
// To add one, copy a block. "trip" is the place they travelled to, in both languages.
const reviews = [
  {
    name: "Vanesa K.",
    trip: { sq: "Shqipëri", en: "Albania" },
    lang: "sq",
    text: "Sherbim shum i mir nga fillimi deri në fund! Staf korrekt, komunikim shum i mir . Jam shum e kenaqur dhe padyshim do ti zgjidhja perseri per udhetimet e ardhshme. ❤️",
  },
  {
    name: "Soara R.",
    trip: { sq: "Budapest", en: "Budapest" },
    lang: "sq",
    text: "Shume e kenaqur per profesionalizmin e Kushtrim NM 🙌🏻🙌🏻",
  },
  {
    name: "Flora R.",
    trip: { sq: "Turqi", en: "Turkey" },
    lang: "en",
    text: "Arranged many trips with them and always had the best experiences. They respond to all the questions you have regarding the trip and are always available to help for everything the costumer needs🙏🏻 highly recommend booking trips with them☺️",
  },
  {
    name: "Atdhe B.",
    trip: { sq: "Gjermani", en: "Germany" },
    lang: "en",
    text: "It was a pleasure working with your agency. A big thank you to Kushtrimi-NM Worldwide for their transparency and professionalism.",
  },
  {
    name: "Arianit K.",
    trip: { sq: "Egjipt", en: "Egypt" },
    lang: "en",
    text: "Excellent experience! Friendly staff, fast communication, and everything was handled perfectly. Thank you!",
  },
  {
    name: "Tatiana V.",
    trip: { sq: "Maltë", en: "Malta" },
    lang: "pt",
    text: "Melhor atendimento !! Faz a diferença ter uma agência qualificada e um atendimento diferenciado. Amei!",
  },
];

const GOOGLE_LISTING = "https://maps.app.goo.gl/tMp9PKN37FJ7hCEXA";

// All the words here, in both languages. Change them here.
const labels = {
  sq: {
    eyebrow: "Vlerësime nga Google",
    heading: "Klientë të kënaqur.",
    swipe: "Rrëshqit për më shumë",
    button: "Shiko të gjitha vlerësimet në Google",
  },
  en: {
    eyebrow: "Google reviews",
    heading: "Happy customers.",
    swipe: "Swipe for more",
    button: "See all reviews on Google",
  },
};

export default function Testimonials() {
  const { lang } = useLang();
  const t = labels[lang];
  const scroller = useRef<HTMLDivElement>(null);

  // One card is about 320px wide; the arrows move the row by a few cards.
  function scrollBy(direction: 1 | -1) {
    scroller.current?.scrollBy({ left: direction * 680, behavior: "smooth" });
  }

  return (
    <section className="relative overflow-hidden bg-black px-5 py-10 sm:py-14">
      <div className="pointer-events-none absolute left-1/2 top-4 h-72 w-72 -translate-x-1/2 rounded-full bg-red-600/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-500">{t.eyebrow}</p>
            <h2 className="mt-2 text-balance text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {t.heading}
            </h2>
          </div>

          <div className="hidden gap-2 md:flex">
            <button
              type="button"
              aria-label="Previous"
              onClick={() => scrollBy(-1)}
              className="press flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white hover:bg-white hover:text-black"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              aria-label="Next"
              onClick={() => scrollBy(1)}
              className="press flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white hover:bg-white hover:text-black"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* One row that scrolls sideways. Every card is the same size. */}
        <div
          ref={scroller}
          className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 py-3 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {reviews.map((item) => (
            <Tilt
              key={item.name}
              max={5}
              className="flex h-[212px] w-[286px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm transition-colors hover:border-white/25"
            >
              <div>
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={14} className="fill-red-500 text-red-500" />
                  ))}
                </div>

                <p lang={item.lang} className="mt-3 line-clamp-4 break-words text-sm leading-6 text-white/75">
                  &ldquo;{item.text}&rdquo;
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">
                  {item.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-white">{item.name}</h3>
                  <p className="truncate text-xs text-white/50">&#9992; {item.trip[lang]}</p>
                </div>
              </div>
            </Tilt>
          ))}
        </div>

        <div className="mt-3 flex flex-col items-center gap-3 md:flex-row md:justify-end">
          <p className="text-xs text-white/40 md:hidden">{t.swipe} &rarr;</p>
          <a
            href={GOOGLE_LISTING}
            target="_blank"
            rel="noopener noreferrer"
            className="press inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-full border border-white/20 px-6 text-sm font-semibold text-white hover:bg-white hover:text-black md:w-auto"
          >
            {t.button}
          </a>
        </div>
      </div>
    </section>
  );
}
