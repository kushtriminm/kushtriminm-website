"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2, MapPin, Plane, Star } from "lucide-react";
import { day, show } from "@/components/egypt/shared";
import { call, euro, mealLabel, nice, words, type Dest, type Hotel, type Offer } from "./savaText";

type T = (typeof words)["sq"];
type Used = { date: string; nights: number; adults: number; kids: number[]; dest: Dest };

// The page of one hotel: its photos, and every room with the boards and prices that are free on the chosen date.
export default function SavaHotel({
  t,
  lang,
  hotel,
  used,
  onBack,
  onBook,
}: {
  t: T;
  lang: "sq" | "en";
  hotel: Hotel;
  used: Used;
  onBack: () => void;
  onBook: (offer: Offer) => void;
}) {
  const [at, setAt] = useState(0);
  // The list only knows the cheapest offer of the hotel: every room is asked from Sava when the page opens.
  const [offers, setOffers] = useState<Offer[]>(hotel.offers);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    call<{ offers: Offer[] }>({ action: "hotel", dest: used.dest, date: used.date, nights: used.nights, adults: used.adults, children: used.kids, hotelKey: hotel.key })
      .then((r) => live && setOffers(r.offers))
      .catch(() => {
        /* the offers of the list stay */
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [hotel.key, used.dest, used.date, used.nights, used.adults, used.kids]);
  const photos = hotel.photos?.length ? hotel.photos : hotel.image ? [hotel.image] : [];
  const people = used.adults + used.kids.length;

  // Rooms, cheapest first; inside a room the boards, cheapest first.
  const rooms = useMemo(() => {
    const m = new Map<string, Offer[]>();
    for (const o of offers) m.set(o.room, [...(m.get(o.room) ?? []), o]);
    return [...m.entries()]
      .map(([room, offers]) => ({ room, offers: offers.sort((a, b) => a.price - b.price), from: Math.min(...offers.map((o) => o.price)) }))
      .sort((a, b) => a.from - b.from);
  }, [offers]);

  const go = (n: number) => setAt((i) => (i + n + photos.length) % photos.length);

  return (
    <section className="px-5 pb-16 pt-28 sm:pt-36">
      <div className="mx-auto max-w-6xl">
        <button type="button" onClick={onBack} className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-gray-300 transition hover:text-white">
          <ArrowLeft size={16} aria-hidden="true" /> {t.back}
        </button>

        <div className="mt-3">
          <p className="flex items-center gap-1 text-amber-400">
            {Array.from({ length: hotel.stars }, (_, i) => (
              <Star key={i} size={16} fill="currentColor" />
            ))}
            <span className="ml-2 inline-flex items-center gap-1 text-sm font-medium text-gray-300">
              <MapPin size={14} aria-hidden="true" /> {nice(hotel.resort)}, {t.dest[used.dest]}
            </span>
          </p>
          <h1 className="mt-2 text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{nice(hotel.name)}</h1>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-start">
          <div className="min-w-0">
            {/* Photos */}
            {photos.length > 0 && (
              <div>
                <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-neutral-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photos[at]} alt={`${nice(hotel.name)} - ${t.photoOf} ${at + 1}`} className="absolute inset-0 h-full w-full object-cover" />
                  {photos.length > 1 && (
                    <>
                      <button type="button" onClick={() => go(-1)} aria-label={t.prevPhoto} className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80">
                        <ChevronLeft size={20} aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => go(1)} aria-label={t.nextPhoto} className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80">
                        <ChevronRight size={20} aria-hidden="true" />
                      </button>
                      <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                        {at + 1} / {photos.length}
                      </span>
                    </>
                  )}
                </div>
                {photos.length > 1 && (
                  <ul className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {photos.map((p, i) => (
                      <li key={p} className="shrink-0">
                        <button
                          type="button"
                          onClick={() => setAt(i)}
                          aria-label={`${t.photoOf} ${i + 1}`}
                          aria-current={i === at}
                          className={`block h-16 w-24 overflow-hidden rounded-xl border-2 transition ${i === at ? "border-red-500" : "border-transparent opacity-70 hover:opacity-100"}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p} alt="" loading="lazy" className="h-full w-full object-cover" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Rooms and prices */}
            <div className={photos.length > 0 ? "mt-8" : ""}>
              <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{t.roomsHead}</h2>
              <p className="mt-1 text-sm text-gray-400">{t.roomsSub}</p>

              {loading ? (
                <p className="mt-4 flex items-center gap-2 text-sm text-gray-400">
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" /> {t.searching}
                </p>
              ) : rooms.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-white/10 bg-neutral-900 p-5 text-sm text-gray-300">{t.noOffers}</p>
              ) : (
                <ul className="mt-5 space-y-4">
                  {rooms.map((r) => (
                    <li key={r.room} className="overflow-hidden rounded-3xl border border-white/10 bg-neutral-900">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
                        <h3 className="min-w-0 text-balance text-base font-extrabold leading-snug">{nice(r.room)}</h3>
                        <span className="shrink-0 text-xs text-gray-400">
                          {t.from} <b className="text-sm text-white">{euro(r.from)}</b>
                        </span>
                      </div>
                      <ul className="divide-y divide-white/10">
                        {r.offers.map((o) => (
                          <li key={o.meal} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                            <div className="min-w-0">
                              <p className="text-sm font-bold">{mealLabel(o.meal, lang)}</p>
                              <p className="mt-0.5 text-[11px] text-gray-500">
                                {t.flight}
                                {o.time ? ` · ${t.departs} ${o.time}` : ""} · {o.availability === "R" ? t.request : t.free}
                              </p>
                              {o.seats === "F" && <p className="mt-0.5 text-[11px] font-semibold text-amber-400">{t.fewSeats}</p>}
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="text-2xl font-extrabold leading-none text-white">{euro(o.price)}</span>
                              <button
                                type="button"
                                onClick={() => onBook(o)}
                                className="inline-flex min-h-[46px] items-center rounded-full bg-red-600 px-6 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-red-500"
                              >
                                {t.choose}
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* The stay */}
          <aside className="rounded-3xl border border-white/10 bg-neutral-900 p-5 lg:sticky lg:top-28">
            <p className="text-xs font-extrabold uppercase tracking-wider text-gray-400">{t.stayHead}</p>
            <p className="mt-3 text-lg font-extrabold leading-tight">
              {show(used.date)} → {show(day(used.date, used.nights))}
            </p>
            <p className="mt-1 text-sm text-gray-300">
              {used.nights} {t.nightsLabel} · {people} {t.people}
            </p>
            <p className="mt-3 flex items-center gap-2 text-sm text-gray-300">
              <Plane size={15} className="shrink-0 text-red-500" aria-hidden="true" /> {t.included}
            </p>
            <p className="mt-1 text-xs text-gray-500">{t.returnFlight}</p>
            {rooms.length > 0 && (
              <div className="mt-5 border-t border-white/10 pt-4">
                <p className="text-xs uppercase tracking-wider text-gray-400">{t.cheapest}</p>
                <p className="text-3xl font-extrabold leading-none">{euro(Math.min(...rooms.map((r) => r.from)))}</p>
                <p className="mt-1 text-xs text-gray-400">{t.forGroup}</p>
              </div>
            )}
            <p className="mt-5 text-xs leading-relaxed text-gray-500">{t.includes}</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
