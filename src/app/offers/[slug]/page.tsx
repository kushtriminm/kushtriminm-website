import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, MessageCircle, X } from "lucide-react";
import JsonLd from "@/components/JsonLd";
import Tr from "@/components/Tr";
import WhatsAppLink from "@/components/WhatsAppLink";
import TourLinks from "@/components/tours/TourLinks";
import type { Text } from "@/data/offers";
import { AGENCY_ID, SITE } from "@/lib/schema";
import { lowestPrice, tourPages } from "@/lib/tour-pages";

// One page for every trip, so Google and the AI assistants can read its program, dates and price.
// The content comes from data/offers.ts and data/bus-tours.ts: change it there.
type Props = { params: Promise<{ slug: string }> };

const fullDate = (date: string) => date.split("-").reverse().join(".");

// Past dates drop off without a new deploy.
export const revalidate = 3600;

export function generateStaticParams() {
  return tourPages().map((t) => ({ slug: t.slug }));
}

const find = (slug: string) => tourPages().find((t) => t.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tour = find((await params).slug);
  if (!tour) return {};
  const price = lowestPrice(tour);
  const by = tour.kind === "bus" ? "me autobus nga Kosova" : "me avion nga Tirana";
  const next = tour.departures[0];
  return {
    title: `${tour.title.sq} ${by} | Kushtrimi NM Worldwide`,
    description: [
      `${tour.title.sq} ${by}, ${tour.duration.sq}${tour.kind === "plane" ? ", me shoqërues shqipfolës" : ""}.`,
      price !== null ? `Nga ${price}€ për person.` : "",
      next ? `Nisja e radhës: ${fullDate(next.start)}.` : "Pyet për datat e radhës.",
    ]
      .filter(Boolean)
      .join(" "),
    alternates: { canonical: `/offers/${tour.slug}` },
    ...(tour.image ? { openGraph: { images: [tour.image] } } : {}),
  };
}

function List({ title, items, no = false }: { title: Text; items: Text[]; no?: boolean }) {
  if (items.length === 0) return null;
  const Icon = no ? X : Check;
  return (
    <div>
      <h2 className="text-xl font-bold uppercase tracking-wide">
        <Tr {...title} />
      </h2>
      <ul className="mt-4 space-y-2">
        {items.map((item) => (
          <li key={item.sq} className="flex gap-2 leading-7 text-gray-300">
            <Icon size={16} aria-hidden="true" className={`mt-1.5 shrink-0 ${no ? "text-gray-500" : "text-red-500"}`} />
            <span className="min-w-0 break-words">
              <Tr {...item} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function TourPage({ params }: Props) {
  const tour = find((await params).slug);
  if (!tour) notFound();
  const price = lowestPrice(tour);

  return (
    <main className="bg-black text-white">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "TouristTrip",
          name: tour.title.sq,
          url: `${SITE}/offers/${tour.slug}`,
          ...(tour.image ? { image: `${SITE}${tour.image}` } : {}),
          provider: { "@id": AGENCY_ID },
          itinerary: {
            "@type": "ItemList",
            itemListElement: tour.days.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.sq })),
          },
          offers: tour.departures.map((d) => ({
            "@type": "Offer",
            name: `${fullDate(d.start)} – ${fullDate(d.end)}`,
            price: d.price,
            priceCurrency: "EUR",
            url: `${SITE}/offers/${tour.slug}`,
          })),
        }}
      />

      <div className="mx-auto max-w-6xl px-5 pb-16 pt-28 sm:pt-36">
        <Link
          href="/offers"
          className="inline-flex min-h-[44px] items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <Tr sq="Të gjitha udhëtimet" en="All trips" />
        </Link>
        <h1 className="mt-3 text-balance break-words text-2xl font-extrabold uppercase leading-tight tracking-wide sm:text-4xl">
          <Tr {...tour.title} />
        </h1>
        <p className="mt-3 max-w-2xl leading-7 text-gray-300">
          <Tr
            sq={`${tour.kind === "bus" ? "Udhëtim me autobus nga Kosova" : "Udhëtim me avion nga Tirana"}, ${tour.duration.sq}${tour.kind === "plane" ? ", me shoqërues shqipfolës" : ""}. ${tour.tagline?.sq ?? ""}`}
            en={`${tour.kind === "bus" ? "A bus trip from Kosovo" : "A trip by plane from Tirana"}, ${tour.duration.en}${tour.kind === "plane" ? ", with an Albanian-speaking companion" : ""}. ${tour.tagline?.en ?? ""}`}
          />
        </p>

        {tour.image && (
          <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-2xl sm:aspect-[21/9]">
            <Image src={tour.image} alt={tour.title.sq} fill priority sizes="(min-width: 1152px) 1112px, 100vw" className="object-cover" />
          </div>
        )}

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_22rem]">
          <div className="min-w-0 space-y-10">
            <div>
              <h2 className="text-xl font-bold uppercase tracking-wide">
                <Tr sq="Programi" en="Program" />
              </h2>
              <ol className="mt-4 space-y-4">
                {tour.days.map((d, i) => (
                  <li key={d.sq} className="leading-7 text-gray-300">
                    <strong className="block text-white">
                      <Tr sq={`Dita ${i + 1}`} en={`Day ${i + 1}`} />
                    </strong>
                    <Tr {...d} />
                  </li>
                ))}
              </ol>
            </div>
            <List title={{ sq: "Çfarë përfshihet", en: "What is included" }} items={tour.includes} />
            <List title={{ sq: "Çfarë nuk përfshihet", en: "What is not included" }} items={tour.notIncluded} no />
            <List title={{ sq: "Kosto shtesë", en: "Extra costs" }} items={tour.extras} />
            <List title={{ sq: "Mirë të dihet", en: "Good to know" }} items={tour.notes} />
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-3xl border border-white/10 bg-neutral-900 p-6">
              {price !== null ? (
                <>
                  <p className="text-sm text-gray-400">
                    <Tr sq="nga" en="from" /> <span className="text-3xl font-extrabold text-red-500">{price}€</span>{" "}
                    <Tr sq="për person" en="per person" />
                  </p>
                  <h2 className="mt-5 font-bold">
                    <Tr sq="Nisjet e radhës" en="Next departures" />
                  </h2>
                  <ul className="mt-2 divide-y divide-white/10 text-sm text-gray-300">
                    {tour.departures.map((d) => (
                      <li key={d.start} className="flex justify-between gap-3 py-2.5">
                        <span>
                          {fullDate(d.start)} – {fullDate(d.end)}
                        </span>
                        <span className="font-bold text-white">{d.price}€</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="font-bold">
                  <Tr sq="Datat e reja vijnë së shpejti." en="New dates are coming soon." />
                </p>
              )}
              <p className="mt-4 text-sm leading-6 text-gray-400">
                <Tr sq={`Nisja nga: ${tour.from.sq}`} en={`Departs from: ${tour.from.en}`} />
              </p>
              <WhatsAppLink
                sq={`Përshëndetje! Dua të pyes për udhëtimin: ${tour.title.sq}.`}
                en={`Hello! I would like to ask about the trip: ${tour.title.en}.`}
                className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-4 py-3.5 font-bold transition hover:bg-red-700"
              >
                <MessageCircle size={18} aria-hidden="true" />
                <Tr sq="Na shkruaj në WhatsApp" en="Message us on WhatsApp" />
              </WhatsAppLink>
              <p className="mt-4 text-xs text-gray-500">
                <Tr sq="Çmimet dhe vendet e lira i konfirmojmë ne." en="We confirm prices and availability." />
              </p>
            </div>
          </aside>
        </div>
      </div>

      <TourLinks except={tour.slug} />
    </main>
  );
}
