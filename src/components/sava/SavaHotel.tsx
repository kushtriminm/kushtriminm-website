"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Loader2, MapPin, Plane, Star } from "lucide-react";
import { day, show } from "@/components/egypt/shared";
import { RequestForm, SentCard } from "./SavaBooking";
import { call, euro, mealKey, mealLabel, nice, tidyOffers, words, type SavaDest, type From, type Hotel, type Offer } from "./savaText";

type T = (typeof words)["sq"];
type Used = { date: string; nights: number; adults: number; kids: number[]; dest: SavaDest; from: From };

const heading = "flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-white before:h-4 before:w-1 before:rounded-full before:bg-red-600";
const offerKey = (o: Offer) => `${mealKey(o.meal)}|${o.room}`;

// The page of one hotel, built like the Egypt hotel page: photos, the trip, every room with its price on the side,
// and the request form under them.
export default function SavaHotel({
  t,
  lang,
  hotel,
  used,
  onBack,
  onNewSearch,
}: {
  t: T;
  lang: "sq" | "en";
  hotel: Hotel;
  used: Used;
  onBack: () => void;
  onNewSearch: () => void;
}) {
  const [photo, setPhoto] = useState(0);
  // The list only knows the cheapest offer of the hotel: every room is asked from Sava when the page opens.
  const [offers, setOffers] = useState<Offer[]>(hotel.offers);
  const [loading, setLoading] = useState(true);
  const [all, setAll] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [fresh, setFresh] = useState<{ k: string; v: number } | null>(null);
  const [sent, setSent] = useState<{ ref: string; price: number } | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    call<{ offers: Offer[] }>({ action: "hotel", from: used.from, dest: used.dest, date: used.date, nights: used.nights, adults: used.adults, children: used.kids, hotelKey: hotel.key })
      .then((r) => live && setOffers(tidyOffers(r.offers)))
      .catch(() => {
        /* the offers of the list stay */
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [hotel.key, used.from, used.dest, used.date, used.nights, used.adults, used.kids]);

  const photos = hotel.photos?.length ? hotel.photos : hotel.image ? [hotel.image] : [];
  const count = used.adults + used.kids.length;
  const returnDate = day(used.date, used.nights);
  const sorted = useMemo(() => [...offers].sort((a, b) => a.price - b.price), [offers]);
  const shownOffers = all ? sorted : sorted.slice(0, 6);
  const offer = sorted.find((o) => offerKey(o) === chosen) ?? null;
  const price = offer ? (fresh && fresh.k === chosen ? fresh.v : offer.price) : 0;
  const flightTime = (offer ?? sorted[0])?.time ?? "";
  const tags = used.dest === "antalya" ? "Antalya" : used.dest === "hurghada" ? "Hurghada" : "Bodrum";

  function choose(o: Offer) {
    setChosen(offerKey(o));
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  if (sent && offer) {
    return (
      <SentCard
        t={t}
        lang={lang}
        hotel={hotel}
        offer={offer}
        used={used}
        sent={sent}
        onBack={() => {
          setSent(null);
          setChosen(null);
          onBack();
        }}
      />
    );
  }

  return (
    <section className="px-4 pb-20 pt-24 sm:px-5 sm:pt-32">
      <div className="mx-auto max-w-5xl">
        <button type="button" onClick={onBack} className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-gray-300 transition hover:text-white">
          <ArrowLeft size={16} aria-hidden="true" /> {t.back}
        </button>

        {/* Header */}
        <h1 className="mt-3 text-balance text-2xl font-extrabold leading-tight sm:text-4xl">{nice(hotel.name)}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-1 text-amber-400">
          {Array.from({ length: hotel.stars }, (_, i) => (
            <Star key={i} size={16} fill="currentColor" />
          ))}
          <span className="ml-2 inline-flex items-center gap-1 text-sm font-medium text-gray-300">
            <MapPin size={14} aria-hidden="true" /> {nice(hotel.resort)}, {tags}
          </span>
        </p>

        {/* Photos */}
        <div className="mt-5 grid gap-3 lg:grid-cols-[1.6fr_1fr]">
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-gradient-to-br from-neutral-800 to-neutral-950">
            {photos[photo] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photos[photo]} alt={nice(hotel.name)} className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center text-sm text-gray-500">{t.noPhoto}</span>
            )}
          </div>
          {photos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-3 lg:content-start lg:overflow-visible">
              {photos.map((u, i) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setPhoto(i)}
                  aria-label={`${nice(hotel.name)} ${i + 1}`}
                  className={`h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 lg:aspect-[4/3] lg:h-auto lg:w-full ${i === photo ? "border-red-500" : "border-transparent"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div className="order-2 lg:order-1">
            {/* The trip */}
            <div className="rounded-3xl bg-white p-5 text-neutral-900 shadow-lg shadow-black/30">
              <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-neutral-900 before:h-4 before:w-1 before:rounded-full before:bg-red-600">{t.yourTrip}</h2>
              <p className="mt-2 text-sm text-neutral-600">
                {count} {t.people} · {used.nights} {t.nightsLabel} · {show(used.date)} - {show(returnDate)}
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                <li className="flex items-start gap-3 rounded-2xl bg-neutral-100 px-3 py-3">
                  <Plane size={16} className="mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
                  <span>
                    <b>{t.outbound}</b> · {show(used.date)}
                    {flightTime ? ` · ${flightTime}` : ""} · {t.froms[used.from]} → {tags}
                  </span>
                </li>
                <li className="flex items-start gap-3 rounded-2xl bg-neutral-100 px-3 py-3">
                  <Plane size={16} className="mt-0.5 shrink-0 rotate-180 text-red-600" aria-hidden="true" />
                  <span>
                    <b>{t.inbound}</b> · {show(returnDate)} · {tags} → {t.froms[used.from]}
                  </span>
                </li>
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-neutral-500">{t.includes}</p>
            </div>
          </div>

          {/* The rooms (first on a phone, because that is what the visitor came for) */}
          <div className="order-1 lg:order-2">
            <h2 className={heading}>{t.roomsHead}</h2>
            {loading ? (
              <p className="mt-4 flex items-center gap-2 text-sm text-gray-400">
                <Loader2 size={16} className="animate-spin" aria-hidden="true" /> {t.searching}
              </p>
            ) : sorted.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-white/10 bg-neutral-900 p-4 text-sm text-gray-300">{t.noOffers}</p>
            ) : (
              <>
                <ul className="mt-3 space-y-3">
                  {shownOffers.map((o) => {
                    const on = offerKey(o) === chosen;
                    return (
                      <li key={offerKey(o)} className={`rounded-2xl bg-white p-4 text-neutral-900 shadow-lg shadow-black/30 transition ${on ? "ring-2 ring-red-600" : ""}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-bold leading-snug">{nice(o.room)}</p>
                            <p className="mt-0.5 text-sm text-neutral-600">{mealLabel(o.meal, lang)}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-xl font-extrabold leading-none">{euro(o.price)}</p>
                            <p className="mt-1 text-[11px] text-neutral-500">~{euro(Math.round(o.price / count))} {lang === "sq" ? "për person" : "per person"}</p>
                          </div>
                        </div>
                        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
                          <span className={o.availability === "R" ? "text-neutral-600" : "text-green-700"}>{o.availability === "R" ? t.request : t.free}</span>
                          {o.seats === "F" && <span className="text-red-600">{t.fewSeats}</span>}
                        </p>
                        <button
                          type="button"
                          onClick={() => choose(o)}
                          className={`mt-3 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-bold transition ${on ? "bg-neutral-900 text-white" : "bg-red-600 text-white hover:bg-red-500"}`}
                        >
                          {on && <Check size={16} aria-hidden="true" />}
                          {on ? t.picked : t.pick}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {sorted.length > 6 && (
                  <button type="button" onClick={() => setAll((v) => !v)} className="mt-3 min-h-[44px] w-full rounded-full border border-white/25 px-5 text-sm font-bold text-white transition hover:bg-white hover:text-black">
                    {all ? t.fewerRooms : t.moreRooms(sorted.length)}
                  </button>
                )}
              </>
            )}
            <p className="mt-4 text-xs leading-relaxed text-gray-500">{t.note}</p>
          </div>
        </div>

        {/* The request form */}
        {offer && (
          <div ref={formRef} className="mt-10 scroll-mt-24">
            <RequestForm
              t={t}
              lang={lang}
              hotel={hotel}
              offer={offer}
              price={price}
              used={used}
              onPrice={(v) => setFresh({ k: offerKey(offer), v })}
              onNewSearch={onNewSearch}
              onSent={(ref, p) => {
                setSent({ ref, price: p });
                window.scrollTo({ top: 0 });
              }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
