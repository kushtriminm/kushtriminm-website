"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import FadeIn from "@/components/ui/FadeIn";
import Tilt from "@/components/ui/Tilt";
import { MapPin, MessageCircle, Plane, Star } from "lucide-react";
import { destinationPages } from "@/data/destination-pages";
import { WHATSAPP, euro, show, day, type HotelInfo, type Found, type Labels, type Lang, type Stay } from "./shared";

// Cards rise into view one after another and lift a little when touched (like the other pages).
function Card({ i, children }: { i: number; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.li
      initial={{ opacity: 0, y: reduce ? 0 : 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduce ? 0 : 0.55, delay: reduce ? 0 : (i % 3) * 0.09, ease: [0.22, 1, 0.36, 1] }}
      className="flex"
    >
      {children}
    </motion.li>
  );
}

export type Featured = { stay: Stay; hotels: Found[]; content: Record<string, HotelInfo> };

// A few real offers (the cheapest of the next flight), so the page is not empty before a search.
export function FeaturedOffers({
  t,
  data,
  loading,
  onOpen,
}: {
  t: Labels;
  data: Featured | null;
  loading: boolean;
  onOpen: (id: string) => void;
}) {
  if (!data && !loading) return null;
  const hotels = (data?.hotels ?? []).filter((h) => data?.content[h.hotelId]);
  if (data && hotels.length === 0) return null;

  return (
    <section className="px-5 pb-14">
      <div className="mx-auto max-w-5xl">
        <FadeIn>
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.offersHead}</h2>
        {data && (
          <p className="mt-1 text-sm text-gray-400">
            {show(data.stay.departure)} - {show(day(data.stay.departure, data.stay.nights))} · {data.stay.nights} {t.nightsLabel} · {data.stay.travellers} {t.people} · {t.included}
          </p>
        )}
        {!data && <p className="mt-1 text-sm text-gray-400">{t.offersLoading}</p>}
        </FadeIn>

        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {!data &&
            Array.from({ length: 3 }, (_, i) => (
              <li key={i} className="h-72 animate-pulse rounded-3xl bg-neutral-900" />
            ))}
          {hotels.map((h) => {
            const info = data!.content[h.hotelId];
            const best = [...h.offers].sort((a, b) => a.price - b.price)[0];
            return (
              <Card key={h.hotelId} i={hotels.indexOf(h)}>
                <Tilt className="w-full rounded-3xl">
                <button
                  type="button"
                  onClick={() => onOpen(h.hotelId)}
                  className="group block w-full overflow-hidden rounded-3xl border border-white/10 bg-neutral-900 text-left transition hover:border-red-500/60 hover:shadow-2xl hover:shadow-red-900/20"
                >
                  <span className="relative block aspect-[16/10] bg-gradient-to-br from-neutral-800 to-neutral-950">
                    {info.photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={info.photo} alt={info.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    )}
                  </span>
                  <span className="block p-4">
                    <span className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: info.stars ?? 0 }, (_, i) => (
                        <Star key={i} size={13} fill="currentColor" />
                      ))}
                    </span>
                    <span className="mt-1 block text-balance text-base font-extrabold leading-tight">{info.name}</span>
                    {info.city && (
                      <span className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                        <MapPin size={12} /> {info.city}
                      </span>
                    )}
                    <span className="mt-4 flex items-end justify-between gap-3">
                      <span className="flex items-center gap-1.5 text-[11px] text-gray-400">
                        <Plane size={12} /> {t.included.split(" + ")[0]}
                      </span>
                      <span className="text-right">
                        <span className="block text-[10px] uppercase tracking-wider text-gray-400">{t.from}</span>
                        <span className="block text-2xl font-extrabold leading-none">{euro(best.price)}</span>
                        <span className="block text-[11px] text-gray-400">~{euro(best.perPerson)} {t.perPerson}</span>
                      </span>
                    </span>
                  </span>
                </button>
                </Tilt>
              </Card>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

type Exp = { title: string; text: string; image?: string };

// Excursions on the Egypt page of the destinations (same photos and words), each with one WhatsApp question.
export function Activities({ t, lang }: { t: Labels; lang: Lang }) {
  const page = destinationPages.egypt as unknown as { experiences?: Exp[]; en?: { experiences?: Exp[] } };
  const sq = page.experiences ?? [];
  const en = page.en?.experiences ?? [];
  const items = sq.map((x, i) => ({ image: x.image, title: lang === "en" ? en[i]?.title ?? x.title : x.title, text: lang === "en" ? en[i]?.text ?? x.text : x.text }));
  if (items.length === 0) return null;

  return (
    <section className="px-5 pb-14">
      <div className="mx-auto max-w-5xl">
        <FadeIn>
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.actTitle}</h2>
          <p className="mt-1 text-sm text-gray-400">{t.actSub}</p>
        </FadeIn>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((a, i) => (
            <Card key={a.title} i={i}>
              <Tilt className="w-full rounded-3xl">
              <div className="group flex h-full w-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-neutral-900 transition hover:border-red-500/60 hover:shadow-2xl hover:shadow-red-900/20">
              <div className="relative aspect-[4/3] overflow-hidden bg-neutral-800">
                {a.image && <Image src={a.image} alt={a.title} fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-110" />}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-base font-extrabold leading-tight">{a.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-300">{a.text}</p>
                <a
                  href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t.actMsg + a.title)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-green-600 px-4 text-sm font-bold text-white transition hover:bg-green-700"
                >
                  <MessageCircle size={15} />
                  {t.actAsk}
                </a>
              </div>
              </div>
              </Tilt>
            </Card>
          ))}
        </ul>
      </div>
    </section>
  );
}
