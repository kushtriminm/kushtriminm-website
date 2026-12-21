"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import FadeIn from "@/components/ui/FadeIn";
import Tilt from "@/components/ui/Tilt";
import { MapPin, MessageCircle, Plane, Star } from "lucide-react";
import { destinationPages } from "@/data/destination-pages";
import { WHATSAPP, euro, show, day, type HotelInfo, type Found, type Labels, type Lang, type Stay } from "./shared";

// Hotel names from the catalogue are sometimes long or carry old names in brackets.
const NAME_FIX: Record<string, string> = { cmwzj1un802u6qeq1za34ikw0: "Pickalbatros Citadel Resort" };
function niceName(id: string, name: string) {
  if (NAME_FIX[id]) return NAME_FIX[id];
  return name.replace(/\s*\(.*?\)/g, "").replace(/\s+Ex\b.*$/i, "").replace(/\s*-\s*$/, "").trim();
}

// Cards rise into view one after another and lift a little when touched (like the other pages).
function Card({ i, children, className = "" }: { i: number; children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.li
      initial={{ opacity: 0, y: reduce ? 0 : 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduce ? 0 : 0.55, delay: reduce ? 0 : (i % 3) * 0.09, ease: [0.22, 1, 0.36, 1] }}
      className={`flex ${className}`}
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
      <div className="mx-auto max-w-6xl">
        <FadeIn>
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.offersHead}</h2>
        {data && (
          <p className="mt-1 text-sm text-gray-400">
            {show(data.stay.departure)} - {show(day(data.stay.departure, data.stay.nights))} · {data.stay.nights} {t.nightsLabel} · {data.stay.travellers} {t.people} · {t.included}
          </p>
        )}
        {!data && <p className="mt-1 text-sm text-gray-400">{t.offersLoading}</p>}
        </FadeIn>

        <ul className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
          {!data &&
            Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="h-80 w-[80%] shrink-0 animate-pulse rounded-3xl bg-neutral-900 sm:w-auto" />
            ))}
          {hotels.map((h, i) => {
            const info = data!.content[h.hotelId];
            const best = [...h.offers].sort((a, b) => a.price - b.price)[0];
            return (
              <Card key={h.hotelId} i={i} className="w-[80%] shrink-0 snap-center sm:w-auto sm:shrink">
                <Tilt className="h-full w-full rounded-3xl">
                  <button
                    type="button"
                    onClick={() => onOpen(h.hotelId)}
                    className="group flex h-full w-full flex-col overflow-hidden rounded-3xl border border-red-600/50 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black text-left transition duration-300 hover:border-red-500"
                  >
                    <span className="relative block aspect-[4/3] shrink-0 overflow-hidden bg-gradient-to-br from-neutral-800 to-neutral-950">
                      {info.photo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={info.photo} alt={info.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                      )}
                      <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent" />
                      <span className="absolute left-3 top-3 flex items-center gap-0.5 rounded-full bg-black/60 px-2.5 py-1 text-amber-400 backdrop-blur">
                        {Array.from({ length: info.stars ?? 0 }, (_, k) => (
                          <Star key={k} size={11} fill="currentColor" />
                        ))}
                      </span>
                      {info.city && (
                        <span className="absolute bottom-3 left-3 flex items-center gap-1 text-xs font-semibold text-white">
                          <MapPin size={12} /> {info.city}
                        </span>
                      )}
                    </span>
                    <span className="flex flex-1 flex-col p-4">
                      <span className="line-clamp-2 min-h-[2.6em] text-balance text-base font-extrabold leading-snug">{niceName(h.hotelId, info.name)}</span>
                      <span className="mt-auto flex items-end justify-between gap-3 border-t border-white/10 pt-3">
                        <span className="flex items-center gap-1.5 text-[11px] text-gray-400">
                          <Plane size={12} className="text-red-500" /> {t.included.split(" + ")[0]}
                        </span>
                        <span className="text-right">
                          <span className="block text-[10px] uppercase tracking-wider text-gray-400">{t.from}</span>
                          <span className="block text-2xl font-extrabold leading-none text-white">{euro(best.price)}</span>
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
      <div className="mx-auto max-w-6xl">
        <FadeIn>
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.actTitle}</h2>
          <p className="mt-1 text-sm text-gray-400">{t.actSub}</p>
        </FadeIn>
        <ul className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
          {items.map((a, i) => (
            <Card key={a.title} i={i} className="w-[80%] shrink-0 snap-center sm:w-auto sm:shrink">
              <Tilt className="w-full rounded-3xl">
              <div className="group flex h-full w-full flex-col overflow-hidden rounded-3xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black transition duration-300 hover:border-red-500">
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
