"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, MessageCircle, Quote } from "lucide-react";
import LightUp from "@/components/LightUp";
import AboutVideo from "@/components/about/AboutVideo";
import WhyChooseUs from "@/components/home/WhyChooseUs";
import { useLang } from "@/components/LanguageProvider";
import { FOUNDED_YEAR, yearsInBusiness } from "@/lib/years";

// Optional team photo, e.g. "/images/about/team.jpg" (file goes in public/images/about/).
// Leave as "" to hide it.
const teamPhoto = "" as string;

// All the words on this page, in both languages. Edit them here.
const content = (n: number) => ({
  sq: {
    eyebrow: "Rreth nesh",
    title1: `Mbi ${n} vjet pranë jush,`,
    title2: "në çdo udhëtim",
    thanks: "Faleminderit që na besoni udhëtimin tuaj!",
    whatsapp: "Na shkruaj në WhatsApp",
    destinations: "Shiko destinacionet",
    teamAlt: "Ekipi i Kushtrimi NM Worldwide",
    facts: `Kushtrimi NM Worldwide është agjenci turistike dhe udhëtimi në Gjakovë, Kosovë, e themeluar në vitin ${FOUNDED_YEAR} mbi traditën e Neki Musës në transportin e udhëtarëve. Zyra jonë është në rrugën Xheladin Hana. Organizojmë udhëtime me guidë me autobus dhe avion, pushime në Turqi, Egjipt dhe Greqi, hotele dhe bileta fluturimi.`,
    story: [
      `Historia e agjencisë sonë lindi nga pasioni për rrugën dhe besimi i klientëve tanë ndër vite. Për më shumë se ${n} vjet, kemi kuptuar një gjë të thjeshtë: një udhëtim i bukur nuk matet vetëm me kilometra, por me kujtimet që lë pas.`,
      "Ajo që nisi dikur me udhëtime tokësore, sot është shndërruar në një dritare të hapur drejt gjithë botës. Me fluturime ndërkombëtare, hotele të zgjedhura me kujdes dhe udhëtime me guidë, ne jemi këtu për t'ju lidhur me destinacione të reja dhe përvoja që mbeten gjatë në kujtesë.",
      "Sepse pas çdo bilete apo rezervimi që ju bëni, ne shohim një ëndërr, një familje dhe një pushim që meriton të jetë i përsosur.",
    ],
  },
  en: {
    eyebrow: "About us",
    title1: `Over ${n} years by your side,`,
    title2: "on every journey",
    thanks: "Thank you for trusting us with your journey!",
    whatsapp: "Message us on WhatsApp",
    destinations: "See destinations",
    teamAlt: "The Kushtrimi NM Worldwide team",
    facts: `Kushtrimi NM Worldwide is a travel agency in Gjakova, Kosovo, founded in ${FOUNDED_YEAR} on Neki Musa's tradition in passenger transport. Our office is on Xheladin Hana street. We organise guided tours by bus and plane, holidays in Turkey, Egypt and Greece, hotels and flight tickets.`,
    story: [
      `The story of our agency was born from a passion for the road and the trust of our customers over the years. For more than ${n} years we have understood one simple thing: a beautiful trip is not measured only in kilometres, but in the memories it leaves behind.`,
      "What once began with trips by land has become an open window to the whole world. With international flights, carefully chosen hotels and guided tours, we are here to connect you with new destinations and experiences that stay in your memory.",
      "Because behind every ticket or booking you make, we see a dream, a family and a holiday that deserves to be perfect.",
    ],
  },
  de: {
    eyebrow: "Über uns",
    title1: `Über ${n} Jahre an deiner Seite,`,
    title2: "auf jeder Reise",
    thanks: "Danke, dass du uns deine Reise anvertraust!",
    whatsapp: "Per WhatsApp schreiben",
    destinations: "Reiseziele ansehen",
    teamAlt: "Das Team von Kushtrimi NM Worldwide",
    facts: `Kushtrimi NM Worldwide ist ein Reisebüro in Gjakova, Kosovo, gegründet ${FOUNDED_YEAR} auf der Tradition von Neki Musa im Personenverkehr. Unser Büro ist in der Straße Xheladin Hana. Wir organisieren geführte Reisen mit Bus und Flugzeug, Urlaub in der Türkei, Ägypten und Griechenland, Hotels und Flugtickets.`,
    story: [
      `Die Geschichte unseres Reisebüros entstand aus der Leidenschaft für die Straße und dem Vertrauen unserer Kunden über die Jahre. Seit mehr als ${n} Jahren wissen wir eines: Eine schöne Reise misst sich nicht nur in Kilometern, sondern in den Erinnerungen, die sie hinterlässt.`,
      "Was einst mit Reisen auf dem Landweg begann, ist heute ein offenes Fenster zur ganzen Welt. Mit internationalen Flügen, sorgfältig ausgewählten Hotels und geführten Reisen verbinden wir dich mit neuen Reisezielen und Erlebnissen, die in Erinnerung bleiben.",
      "Denn hinter jedem Ticket und jeder Buchung sehen wir einen Traum, eine Familie und einen Urlaub, der perfekt sein soll.",
    ],
  },
});

// The number is worked out again in the visitor's browser, so it is right even if the page was built last year.
function useYears() {
  const [n, setN] = useState(yearsInBusiness());
  useEffect(() => setN(yearsInBusiness()), []);
  return n;
}

// children: the facts section (AboutFacts), shown right after the story.
export default function AboutView({ children }: { children?: ReactNode }) {
  const { lang } = useLang();
  const years = useYears();
  const t = content(years)[lang];

  return (
    <>
      <section className="px-5 pb-10 pt-24 sm:pb-12 sm:pt-36">
        <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[5fr_7fr] lg:gap-20">
          {/* The heading. On a computer it stays in view next to the story. */}
          <div className="lg:sticky lg:top-32 lg:self-start">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">
              {t.eyebrow}
            </p>
            <h1 className="mt-3 text-balance text-[24px] font-extrabold leading-[1.15] tracking-tight sm:mt-4 sm:text-4xl lg:text-5xl">
              {t.title1} <span className="text-red-500">{t.title2}</span>
            </h1>
            <p className="mt-5 leading-7 text-gray-300">{t.facts}</p>
            <div aria-hidden="true" className="mt-5 h-px bg-gradient-to-r from-white/25 via-white/10 to-transparent sm:mt-10 lg:hidden" />

            {/* Computer only: the thank you and the buttons sit under the heading */}
            <div className="mt-12 hidden lg:block">
              <p className="flex items-start gap-4 text-lg font-bold uppercase leading-snug tracking-wide text-white">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600">
                  <Heart size={18} aria-hidden="true" />
                </span>
                {t.thanks}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="https://wa.me/38349833888"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-red-600 px-8 py-3 font-bold transition hover:bg-red-700"
                >
                  <MessageCircle size={18} />
                  {t.whatsapp}
                </a>
                <Link
                  href="/destinations"
                  className="flex min-h-[48px] items-center justify-center rounded-full border border-white/30 px-8 py-3 font-bold transition hover:bg-white hover:text-black"
                >
                  {t.destinations}
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-6 lg:mt-2">
            {teamPhoto && (
              <div className="relative mb-8 aspect-[16/9] overflow-hidden rounded-3xl border border-white/10">
                <Image
                  src={teamPhoto}
                  alt={t.teamAlt}
                  fill
                  sizes="(min-width: 1024px) 700px, 100vw"
                  className="object-cover"
                />
              </div>
            )}

            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-neutral-900/60 px-6 py-10 sm:px-12 sm:py-14 lg:overflow-visible lg:rounded-none lg:border-0 lg:border-l lg:border-white/15 lg:bg-transparent lg:px-0 lg:py-1 lg:pl-14">
              <Quote
                className="absolute right-5 top-5 text-red-500/15 lg:hidden"
                size={72}
                aria-hidden="true"
              />

              <div className="relative space-y-6 text-base leading-8 text-gray-400 sm:text-lg sm:leading-9 lg:space-y-8 lg:text-xl lg:leading-10">
                {t.story.map((paragraph) => (
                  <LightUp key={paragraph} className="lg:text-white!">
                    {paragraph}
                  </LightUp>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {children}

      {/* Archive clip */}
      <AboutVideo />

      {/* Why travel with us (moved here from the homepage) */}
      <WhyChooseUs />

      {/* Thank you */}
      <section className="relative px-5 pb-12 text-center sm:pb-16 lg:hidden">
        <div className="mx-auto max-w-xl">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-600">
            <Heart size={22} aria-hidden="true" />
          </span>
          <p className="mt-6 text-balance text-xl font-bold uppercase leading-snug tracking-wide text-white sm:text-2xl">
            {t.thanks}
          </p>
        </div>
      </section>

      {/* Buttons */}
      <section className="relative px-5 pb-24 text-center sm:pb-32 lg:hidden">
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href="https://wa.me/38349833888"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-9 py-3.5 font-bold transition hover:bg-red-700 sm:w-auto"
          >
            <MessageCircle size={18} />
            {t.whatsapp}
          </a>
          <Link
            href="/destinations"
            className="flex min-h-[48px] w-full items-center justify-center rounded-full border border-white/30 px-9 py-3.5 text-center font-bold transition hover:bg-white hover:text-black sm:w-auto"
          >
            {t.destinations}
          </Link>
        </div>
      </section>
    </>
  );
}