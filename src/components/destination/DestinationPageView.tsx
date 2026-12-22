import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown, MapPin, MessageCircle, Star } from "lucide-react";
import { allHotels } from "@/data/all-hotels";
import type { DestinationPage } from "@/data/destination-pages";
import { fromPrice } from "@/lib/booking";
import { hotelPhotos } from "@/lib/hotel-info";
import { loadLiveHotels } from "@/lib/live";
import BookButton from "@/components/booking/BookButton";
import BookingModal from "@/components/booking/BookingModal";
import ScrollRow from "@/components/booking/ScrollRow";
import Tilt from "@/components/ui/Tilt";
import Tr from "@/components/Tr";
import WhatsAppLink from "@/components/WhatsAppLink";
import DestinationActivities from "@/components/activities/DestinationActivities";
import SavaSearch from "@/components/sava/SavaSearch";

// w("albanian", "english") shows the text in the language chosen in the menu.
const w = (sq: string, en: string) => <Tr sq={sq} en={en} />;

// Photo cards. With only 2 or 3 cards on a wide screen they are made bigger so the row is not half empty.
const photoBase =
  "group relative shrink-0 snap-center overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-neutral-800 to-neutral-950 transition duration-300 hover:border-white/30 md:snap-start";
const photoSize = {
  few: "aspect-[4/5] w-[72%] md:aspect-[4/3] md:w-[calc((100%_-_1rem)/2)]",
  three: "aspect-[4/5] w-[72%] md:aspect-[4/5] md:w-[calc((100%_-_2rem)/3)]",
  many: "aspect-[4/5] w-[72%] md:aspect-[3/4] md:w-[calc((100%_-_3rem)/4)]",
};
const photoCard = (count: number) =>
  `${photoBase} ${count <= 2 ? photoSize.few : count === 3 ? photoSize.three : photoSize.many}`;

const section = "px-5 py-14 sm:py-20";
const sectionAlt =
  "bg-gradient-to-b from-black via-neutral-950 to-black px-5 py-14 sm:py-20";
const h2 = "text-balance text-2xl font-extrabold uppercase tracking-wide sm:text-4xl";
const eyebrowClass = "text-sm font-bold uppercase text-red-500";

export default async function DestinationPageView({ data }: { data: DestinationPage }) {
  // Photos, texts and prices added in the agent panel (if any).
  const live = await loadLiveHotels();
  const hotels = allHotels.filter((hotel) => hotel.country === data.country);
  const hasHotels = hotels.length > 0;
  // With tours and tickets (GetYourGuide) the activities are shown once, in that section (it carries the same photos and texts).
  const areas = data.gyg === "greece" || data.gyg === "italy" ? [] : data.areas ?? [];
  const experiences = data.gyg ? [] : data.experiences ?? [];
  const titleSq = data.titleSq ?? data.title;
  const titleEn = data.title;
  const seasonEn =
    data.season === "Vera 2027" ? "Summer 2027" : data.season === "Gjithë vitin" ? "All year" : data.season;
  const swipe = <>{w("Rrëshqit për më shumë", "Swipe for more")} &rarr;</>;

  return (
    <main className="bg-black text-white">
      {/* Hero */}
      <section className="relative flex min-h-[64svh] items-end overflow-hidden px-5 pb-12 pt-36 sm:min-h-[72svh] sm:items-center sm:pb-16">
        <Image
          src={data.heroImage}
          alt={data.title}
          fill
          priority
          sizes="100vw"
          style={{ objectPosition: data.heroPosition }}
          className="object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-black" />

        <div className="relative mx-auto w-full max-w-6xl">
          <div className="max-w-3xl">
            <p className={eyebrowClass}>{w(data.eyebrowSq ?? data.eyebrow, data.eyebrow)}</p>
            <h1 className="mt-3 break-words text-4xl font-extrabold uppercase leading-[1.1] tracking-wide sm:text-6xl">
              {w(titleSq, titleEn)}
            </h1>
            <p className="mt-5 max-w-xl text-balance text-gray-200 sm:text-lg">
              {w(data.tagline, data.en.tagline)}
            </p>

            <div className="mt-8 flex w-full max-w-xs flex-col gap-3 sm:max-w-none sm:flex-row">
              {hasHotels ? (
                <BookButton
                  country={data.country}
                  className="min-h-[48px] rounded-full bg-red-600 px-8 py-3.5 font-bold text-white transition hover:bg-red-700"
                >
                  {w("Rezervo një hotel", "Book a hotel")}
                </BookButton>
              ) : (
                <Link
                  href="/book"
                  className="min-h-[48px] rounded-full bg-red-600 px-8 py-3.5 text-center font-bold text-white transition hover:bg-red-700"
                >
                  {w("Kërko ofertë", "Request an offer")}
                </Link>
              )}
              <WhatsAppLink
                sq={`Përshëndetje! Jam i interesuar për ${titleSq}.`}
                en={`Hello! I'm interested in ${titleEn}.`}
                className="min-h-[48px] rounded-full border border-white/50 px-8 py-3.5 text-center font-bold transition hover:bg-white hover:text-black"
              >
                {w("Na shkruaj në WhatsApp", "Message us on WhatsApp")}
              </WhatsAppLink>
            </div>
          </div>
        </div>
      </section>

      {/* Overview: what the trip is, in short */}
      <section className="px-5 py-12 sm:py-16">
        <div
          className={`mx-auto grid max-w-6xl gap-8 ${
            data.aboutImage ? "lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-14" : "lg:max-w-4xl"
          }`}
        >
          <div className="min-w-0">
            <p className={eyebrowClass}>
              {w(data.season, seasonEn)}
            </p>
            <h2 className={`mt-3 ${h2}`}>
              {w(data.overviewTitle, data.en.overviewTitle)}
            </h2>
            <p className="mt-4 max-w-2xl text-gray-300">{w(data.overview, data.en.overview)}</p>

            <ul className="mt-6 flex flex-wrap gap-2">
              {data.highlights.map((item, i) => (
                <li
                  key={item}
                  className="rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-gray-200"
                >
                  {w(item, data.en.highlights[i] ?? item)}
                </li>
              ))}
            </ul>

            <p className="mt-6 max-w-2xl border-l-2 border-red-600 pl-4 text-sm text-gray-400">
              {w(data.seasonNote, data.en.seasonNote)}
            </p>

            {!hasHotels && (
              <Link
                href="/offers"
                className="mt-6 inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-red-500 hover:text-red-400"
              >
                {w("Shiko ofertat aktuale", "See current offers")}
                <ArrowRight size={16} />
              </Link>
            )}
          </div>

          {data.aboutImage && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/10 lg:aspect-[4/5]">
              <Image
                src={data.aboutImage}
                alt={data.title}
                fill
                sizes="(min-width: 1024px) 38vw, 100vw"
                className="object-cover"
              />
            </div>
          )}
        </div>
      </section>

      {/* Holiday search from Prishtina (Sava Tours): Antalya and Bodrum */}
      {data.sava && <SavaSearch initial="antalya" className={section} />}

      {/* Areas */}
      {areas.length > 0 && (
        <section className={section}>
          <div className="mx-auto max-w-6xl">
            <h2 className={`mb-8 ${h2}`}>
              {w(data.areasTitle ?? "", data.en.areasTitle ?? data.areasTitle ?? "")}
            </h2>
            <ScrollRow>
              {areas.map((area, i) => (
                <Tilt key={area.name} className={photoCard(areas.length)}>
                  <Image
                    src={area.image}
                    alt={area.name}
                    fill
                    sizes="(min-width: 768px) 50vw, 72vw"
                    style={{ objectPosition: area.position }}
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <h3 className="break-words text-2xl font-extrabold uppercase tracking-wide">
                      {w(area.name, data.en.areaNames?.[i] ?? area.name)}
                    </h3>
                    <p className="mt-1 text-sm text-gray-300">
                      {w(area.text, data.en.areaTexts?.[i] ?? area.text)}
                    </p>
                  </div>
                </Tilt>
              ))}
            </ScrollRow>
            <p className="mt-1 text-xs text-gray-500 md:hidden">{swipe}</p>
          </div>
        </section>
      )}

      {/* Hotels */}
      {hasHotels && (
        <section className={areas.length > 0 ? sectionAlt : section}>
          <div className="mx-auto max-w-6xl">
            <div className="mb-8">
              <p className={eyebrowClass}>
                {w("Hotelet tona", "Our hotels")}
              </p>
              <h2 className={`mt-3 ${h2}`}>{w("Hotele të zgjedhura", "Selected hotels")}</h2>
            </div>

            <ScrollRow>
              {hotels.map((hotel) => {
                const from = fromPrice(hotel.slug);
                const photo = hotelPhotos(hotel.slug, hotel.image, hotel.gallery)[0];

                return (
                  <Tilt
                    as="article"
                    key={hotel.slug}
                    className="group flex w-[78%] shrink-0 snap-center flex-col overflow-hidden rounded-3xl border border-white/10 bg-neutral-900 transition duration-300 hover:border-white/30 md:w-[calc((100%_-_2rem)/3)] md:snap-start"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-neutral-800 to-neutral-950">
                      {photo && (
                        <Image
                          src={photo}
                          alt={hotel.name}
                          fill
                          sizes="(min-width: 768px) 33vw, 78vw"
                          className="object-cover transition duration-500 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <p className="flex items-center gap-1.5 text-xs text-gray-400">
                        <MapPin size={14} className="shrink-0 text-red-500" />
                        {hotel.location}
                      </p>
                      <h3 className="mt-2 break-words text-lg font-extrabold uppercase leading-tight tracking-wide">
                        {hotel.name}
                      </h3>
                      {hotel.stars && (
                        <div className="mt-2 flex gap-0.5">
                          {Array.from({ length: hotel.stars }, (_, i) => (
                            <Star key={i} size={14} className="fill-yellow-400 text-yellow-400" />
                          ))}
                        </div>
                      )}
                      <p className="mt-3 line-clamp-2 text-sm text-gray-400">
                        <Tr
                          sq={live[hotel.slug]?.description_sq || hotel.description}
                          en={live[hotel.slug]?.description_en || hotel.descriptionEn || hotel.description}
                        />
                      </p>
                      <p className="mt-3 text-sm text-gray-400">
                        {from !== null ? (
                          <>
                            {w("nga", "from")}{" "}
                            <span className="text-xl font-extrabold text-red-500">{from}€</span>{" "}
                            {w("për person / natë", "per person / night")}
                          </>
                        ) : (
                          w("Çmimi: pyet për ofertë", "Price: ask for an offer")
                        )}
                      </p>

                      <div className="mt-auto grid grid-cols-2 gap-3 pt-5">
                        <Link
                          href={`/hotels/${hotel.slug}`}
                          className="min-h-[44px] rounded-full border border-white/30 px-2 py-3 text-center text-sm font-bold leading-tight transition hover:bg-white hover:text-black"
                        >
                          {w("Detaje", "Details")}
                        </Link>
                        <BookButton
                          slug={hotel.slug}
                          country={data.country}
                          className="min-h-[44px] rounded-full bg-red-600 px-2 py-3 text-sm font-bold leading-tight text-white transition hover:bg-red-700"
                        >
                          {w("Rezervo", "Book")}
                        </BookButton>
                      </div>
                    </div>
                  </Tilt>
                );
              })}
            </ScrollRow>

            <p className="mt-1 text-xs text-gray-500 md:hidden">{swipe}</p>
            <div className="mt-6">
              <Link
                href={`/hotels?country=${data.country}`}
                className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-red-500 hover:text-red-400"
              >
                {w("Shiko të gjitha hotelet", "See all hotels")}
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Activities */}
      {experiences.length > 0 && (
        <section className={hasHotels && areas.length > 0 ? section : sectionAlt}>
          <div className="mx-auto max-w-6xl">
            <div className="mb-8">
              <p className={eyebrowClass}>
                {w("Gjatë pushimit", "During your holiday")}
              </p>
              <h2 className={`mt-3 ${h2}`}>{w("Aktivitete", "Activities")}</h2>
            </div>
            <ScrollRow>
              {experiences.map((item, i) => (
                <Tilt key={item.title} className={photoCard(experiences.length)}>
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    sizes="(min-width: 768px) 25vw, 72vw"
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <h3 className="break-words text-xl font-extrabold uppercase tracking-wide">
                      {w(item.title, data.en.experiences?.[i]?.title ?? item.title)}
                    </h3>
                    <p className="mt-1 text-sm text-gray-300">
                      {w(item.text, data.en.experiences?.[i]?.text ?? item.text)}
                    </p>
                  </div>
                </Tilt>
              ))}
            </ScrollRow>
            <p className="mt-1 text-xs text-gray-500 md:hidden">{swipe}</p>
          </div>
        </section>
      )}

      {/* Tours and tickets (GetYourGuide) for the places of this destination */}
      {data.gyg && <DestinationActivities destination={data.gyg} className={hasHotels && areas.length > 0 ? section : sectionAlt} />}

      {/* FAQ */}
      <section className={section}>
        <div className="mx-auto max-w-6xl">
          <h2 className={`mb-8 ${h2}`}>
            {w("Pyetje të shpeshta", "Frequently asked questions")}
          </h2>
          <div className="max-w-3xl space-y-3">
            {data.faq.map((item, i) => (
              <details
                key={item.q}
                className="group rounded-2xl border border-white/10 bg-neutral-900 px-5 py-4"
              >
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0">{w(item.q, data.en.faq[i]?.q ?? item.q)}</span>
                  <ChevronDown size={18} className="shrink-0 transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-gray-400">{w(item.a, data.en.faq[i]?.a ?? item.a)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section className="px-5 pb-24 pt-8 sm:pb-32">
        <div className="mx-auto max-w-6xl rounded-3xl border border-white/10 bg-neutral-950 p-8 sm:p-12">
          <h2 className={h2}>{w(`Gati për ${titleSq}?`, `Ready for ${titleEn}?`)}</h2>
          <p className="mt-4 max-w-xl text-balance text-gray-400">
            {w(
              "Na thuaj ku dëshiron të shkosh dhe ne merremi me pjesën tjetër: fluturime, hotel dhe asistencë.",
              "Tell us where you want to go and we take care of the rest: flights, hotel and assistance."
            )}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <WhatsAppLink
              sq={`Përshëndetje! Jam i interesuar për ${titleSq}.`}
              en={`Hello! I'm interested in ${titleEn}.`}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-red-600 px-9 py-3.5 font-bold transition hover:bg-red-700"
            >
              <MessageCircle size={18} />
              {w("Na shkruaj në WhatsApp", "Message us on WhatsApp")}
            </WhatsAppLink>
            <Link
              href="/book"
              className="flex min-h-[48px] items-center justify-center rounded-full border border-white/30 px-9 py-3.5 text-center font-bold transition hover:bg-white hover:text-black"
            >
              {w("Kërko ofertë", "Request an offer")}
            </Link>
          </div>
        </div>
      </section>

      {hasHotels && <BookingModal />}
    </main>
  );
}