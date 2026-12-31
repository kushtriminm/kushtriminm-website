import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Tr from "@/components/Tr";

// "Çfarë organizojmë" on the "Rreth nesh" page: what the agency does, with a link to each page.
// Google and the AI assistants read this text, so keep every line true. Edit the words here, in both languages.
type T = { sq: string; en: string };
const t = (sq: string, en: string): T => ({ sq, en });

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

const h2 = "text-balance text-2xl font-extrabold tracking-tight text-white sm:text-3xl";

export default function AboutFacts() {
  return (
    <section className="px-5 py-14 sm:py-20">
      <div className="mx-auto max-w-7xl">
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
      </div>
    </section>
  );
}
