import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import JsonLd from "@/components/JsonLd";
import Tr from "@/components/Tr";
import { saturdayHours, weekHours } from "@/lib/hours";
import { FOUNDED_YEAR, TRADITION_YEAR } from "@/lib/years";

// The plain facts about the agency on the "Rreth nesh" page: who, where, what we do, common questions.
// Google and the AI assistants read this text, so keep every line true. Edit the words here, in both languages.
type T = { sq: string; en: string };
const t = (sq: string, en: string): T => ({ sq, en });

// Company registration. Fill in both and a "Kompania" row appears by itself, e.g. { name: "... SH.P.K.", nui: "81..." }.
const COMPANY = { name: "", nui: "" };

const services: { title: T; text: T; href: string }[] = [
  {
    title: t("Udhëtime me guidë", "Guided tours"),
    text: t(
      "Romë, Paris, Barcelonë, Dubai e qytete të tjera, me avion nga Tirana, shoqërues shqipfolës dhe mëngjes. Organizojmë edhe udhëtime me autobus nga Kosova.",
      "Rome, Paris, Barcelona, Dubai and other cities, by plane from Tirana, with an Albanian-speaking companion and breakfast. We also organise bus trips from Kosovo."
    ),
    href: "/offers",
  },
  {
    title: t("Pushime në Antalya dhe Bodrum", "Holidays in Antalya and Bodrum"),
    text: t(
      "Fluturim nga Prishtina, hotel dhe transfer në një çmim. Zgjedh datën dhe hotelin në faqe, ne ta konfirmojmë.",
      "Flight from Prishtina, hotel and transfer in one price. Choose the date and hotel on the site and we confirm it."
    ),
    href: "/destinations/antalya",
  },
  {
    title: t("Pushime në Egjipt", "Holidays in Egypt"),
    text: t(
      "Charter nga Shkupi me hotel All Inclusive dhe transfer.",
      "Charter flights from Skopje with an All Inclusive hotel and transfer."
    ),
    href: "/egypt",
  },
  {
    title: t("Hotele në bregdetin shqiptar", "Hotels on the Albanian coast"),
    text: t(
      "Durrës, Shëngjin, Vlorë, Sarandë, Ksamil dhe Velipojë. Na jep datat dhe numrin e personave, ne kontrollojmë vendet e lira.",
      "Durrës, Shëngjin, Vlorë, Sarandë, Ksamil and Velipojë. Give us the dates and number of people and we check availability."
    ),
    href: "/hotels?country=Albania",
  },
  {
    title: t("Bileta avioni dhe viza", "Flight tickets and visas"),
    text: t(
      "Vetëm biletë, vetëm hotel ose paketë e plotë. Të tregojmë edhe çfarë dokumentesh dhe vize të duhen.",
      "Only a ticket, only a hotel or a full package. We also tell you which documents and visa you need."
    ),
    href: "/book",
  },
  {
    title: t("Familje, çifte dhe grupe", "Families, couples and groups"),
    text: t(
      "Udhëtime me porosi në Greqi, Dubai, Itali e kudo tjetër, sipas datave dhe buxhetit tënd.",
      "Custom trips to Greece, Dubai, Italy and anywhere else, according to your dates and budget."
    ),
    href: "/destinations",
  },
];

const questions: { q: T; a: () => T }[] = [
  {
    q: t("Ku ndodhet agjencia Kushtrimi NM?", "Where is the Kushtrimi NM agency?"),
    a: () =>
      t(
        `Në Gjakovë, në rrugën Xheladin Hana. Jemi të hapur e hënë–e premte ${weekHours()} dhe e shtunë ${saturdayHours()}. Të dielën jemi mbyllur.`,
        `In Gjakova, on Xheladin Hana street. We are open Monday to Friday ${weekHours()} and Saturday ${saturdayHours()}. We are closed on Sunday.`
      ),
  },
  {
    q: t("Që kur punon Kushtrimi NM?", "Since when has Kushtrimi NM been in business?"),
    a: () =>
      t(
        `Biznesi me emrin Kushtrimi NM u themelua në vitin ${FOUNDED_YEAR}. Rrënjët i ka në transportin e udhëtarëve me Neki Musën, të dokumentuar në një video arkivi të vitit ${TRADITION_YEAR}.`,
        `The business named Kushtrimi NM was founded in ${FOUNDED_YEAR}. Its roots are in passenger transport with Neki Musa, documented in an archive video from ${TRADITION_YEAR}.`
      ),
  },
  {
    q: t("A mund të rezervoj pa ardhur në zyrë?", "Can I book without coming to the office?"),
    a: () =>
      t(
        "Po. Dërgo kërkesën nga faqja ose na shkruaj në WhatsApp në +383 49 833 888. Në faqe nuk paguan asgjë: së pari e konfirmojmë çmimin dhe vendet e lira.",
        "Yes. Send a request from the site or message us on WhatsApp at +383 49 833 888. You pay nothing on the site: first we confirm the price and availability."
      ),
  },
  {
    q: t("Nga cilët aeroporte nisen udhëtimet?", "Which airports do the trips depart from?"),
    a: () =>
      t(
        "Udhëtimet me guidë nisen nga Tirana, pushimet në Antalya nga Prishtina dhe charterët për Egjipt nga Shkupi.",
        "Guided tours depart from Tirana, Antalya holidays from Prishtina and the Egypt charters from Skopje."
      ),
  },
  {
    q: t("A mund të dhuroj një udhëtim?", "Can I give a trip as a gift?"),
    a: () =>
      t(
        "Po, me voucherin e Kushtrimi NM. Vlen 12 muaj nga data e pagesës.",
        "Yes, with a Kushtrimi NM voucher. It is valid for 12 months from the payment date."
      ),
  },
];

const h2 = "text-balance text-2xl font-extrabold tracking-tight text-white sm:text-3xl";

export default function AboutFacts() {
  const rows: { label: T; value: T; href?: string }[] = [
    { label: t("Zyra", "Office"), value: t("Rr. Xheladin Hana, Gjakovë, Kosovë", "Xheladin Hana street, Gjakova, Kosovo"), href: "https://maps.app.goo.gl/tMp9PKN37FJ7hCEXA" },
    {
      label: t("Orari", "Hours"),
      value: t(
        `E hënë–e premte ${weekHours()}, e shtunë ${saturdayHours()}, e diel mbyllur`,
        `Monday–Friday ${weekHours()}, Saturday ${saturdayHours()}, Sunday closed`
      ),
    },
    { label: t("Telefon, WhatsApp, Viber", "Phone, WhatsApp, Viber"), value: t("+383 49 833 888", "+383 49 833 888"), href: "tel:+38349833888" },
    { label: t("Email", "Email"), value: t("info@kushtriminm.com", "info@kushtriminm.com"), href: "mailto:info@kushtriminm.com" },
    { label: t("Themeluar", "Founded"), value: t(String(FOUNDED_YEAR), String(FOUNDED_YEAR)) },
    ...(COMPANY.name && COMPANY.nui
      ? [{ label: t("Kompania", "Company"), value: t(`${COMPANY.name}, NUI ${COMPANY.nui}`, `${COMPANY.name}, NUI ${COMPANY.nui}`) }]
      : []),
    { label: t("Pagesa", "Payment"), value: t("Në zyrë, pasi ta konfirmojmë rezervimin", "At the office, after we confirm the booking") },
  ];

  return (
    <section className="px-5 py-14 sm:py-20">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: questions.map((x) => ({
            "@type": "Question",
            name: x.q.sq,
            acceptedAnswer: { "@type": "Answer", text: x.a().sq },
          })),
        }}
      />
      <div className="mx-auto max-w-7xl space-y-16 sm:space-y-20">
        <div className="grid gap-6 lg:grid-cols-[5fr_7fr] lg:gap-20">
          <h2 className={h2}>
            <Tr sq="Agjencia jote e udhëtimeve në Gjakovë" en="Your travel agency in Gjakova" />
          </h2>
          <dl className="divide-y divide-white/10 border-y border-white/10">
            {rows.map((r) => (
              <div key={r.label.sq} className="grid gap-1 py-4 sm:grid-cols-[13rem_1fr] sm:gap-6">
                <dt className="text-sm text-gray-400">
                  <Tr {...r.label} />
                </dt>
                <dd className="min-w-0 break-words font-semibold text-white">
                  {r.href ? (
                    <a href={r.href} className="underline decoration-white/30 underline-offset-4 transition hover:decoration-red-500">
                      <Tr {...r.value} />
                    </a>
                  ) : (
                    <Tr {...r.value} />
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h2 className={h2}>
            <Tr sq="Çfarë organizojmë" en="What we organise" />
          </h2>
          <ul className="mt-6 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <li key={s.title.sq} className="border-t border-white/10 py-6">
                <h3 className="font-bold text-white">
                  <Link href={s.href} className="group inline-flex min-h-[28px] items-center gap-2 transition hover:text-red-500">
                    <Tr {...s.title} />
                    <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-red-500 transition group-hover:translate-x-1" />
                  </Link>
                </h3>
                <p className="mt-2 leading-7 text-gray-300">
                  <Tr {...s.text} />
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-6 lg:grid-cols-[5fr_7fr] lg:gap-20">
          <div>
            <h2 className={h2}>
              <Tr sq="Pyetje për agjencinë" en="Questions about the agency" />
            </h2>
            <Link href="/pyetje" className="mt-3 inline-flex min-h-[44px] items-center text-sm text-gray-400 underline decoration-white/30 underline-offset-4 transition hover:text-white">
              <Tr sq="Të gjitha pyetjet e shpeshta" en="All frequently asked questions" />
            </Link>
          </div>
          <div className="divide-y divide-white/10 border-y border-white/10">
            {questions.map((x, i) => (
              <details key={x.q.sq} open={i === 0} className="group">
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-4 font-bold text-white [&::-webkit-details-marker]:hidden">
                  <Tr {...x.q} />
                  <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-red-500 transition group-open:rotate-180" />
                </summary>
                <p className="pb-5 leading-7 text-gray-300">
                  <Tr {...x.a()} />
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
