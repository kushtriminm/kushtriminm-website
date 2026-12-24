"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BedDouble, Loader2 } from "lucide-react";
import { day, show } from "@/components/egypt/shared";
import { HotelLayout, OfferCard, TripCard, type Chip, type SumRow } from "@/components/hotel-ui/kit";
import { RequestForm, SentCard } from "./SavaBooking";
import { call, euro, mealKey, mealLabel, nice, tidyOffers, words, type SavaDest, type From, type Hotel, type Offer } from "./savaText";

type T = (typeof words)["sq"];
type Used = { date: string; nights: number; adults: number; kids: number[]; dest: SavaDest; from: From };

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

  const cheapest = sorted[0];
  const shown = offer ?? cheapest;
  const perText = (v: number) => `~${euro(Math.round(v / count))} ${lang === "sq" ? "për person" : "per person"}`;
  // The side card only names the chosen room: the hotel is in the title and the dates are in "your trip".
  const sumRows: SumRow[] = offer ? [{ icon: BedDouble, label: t.sumRoom, value: nice(offer.room), sub: mealLabel(offer.meal, lang) }] : [];

  const rooms = loading ? (
    <li className="flex items-center gap-2 px-3 py-4 text-sm text-neutral-400">
      <Loader2 size={16} className="animate-spin" aria-hidden="true" /> {t.searchingRooms}
    </li>
  ) : sorted.length === 0 ? (
    <li className="px-3 py-4 text-sm text-neutral-300">{t.noOffers}</li>
  ) : (
    shownOffers.map((o) => {
      const chips: Chip[] = [
        { text: o.availability === "R" ? t.request : t.free, tone: o.availability === "R" ? "muted" : "good" },
        ...(o.seats === "F" ? [{ text: t.fewSeats, tone: "hot" as const }] : []),
      ];
      return (
        <OfferCard
          key={offerKey(o)}
          lang={lang}
          title={nice(o.room)}
          sub={mealLabel(o.meal, lang)}
          priceText={euro(o.price)}
          perPersonText={perText(o.price)}
          chips={chips}
          thumb={photos[0] ?? null}
          selected={offerKey(o) === chosen}
          onSelect={() => choose(o)}
        />
      );
    })
  );

  const details = (
    <TripCard
      lang={lang}
      title={t.yourTrip}
      line={`${count} ${t.people} · ${used.nights} ${t.nightsLabel} · ${show(used.date)} - ${show(returnDate)}`}
      legs={[
        { label: t.outbound, date: show(used.date), time: flightTime || undefined, route: `${t.froms[used.from]} → ${tags}` },
        { label: t.inbound, date: show(returnDate), route: `${tags} → ${t.froms[used.from]}`, back: true },
      ]}
      foot={t.includes}
    />
  );

  return (
    <HotelLayout
      lang={lang}
      onBack={onBack}
      backLabel={t.back}
      title={nice(hotel.name)}
      stars={hotel.stars}
      location={`${nice(hotel.resort)}, ${tags}`}
      photos={photos}
      photosEmpty={t.noPhoto}
      roomsTitle={t.roomsHead}
      rooms={rooms}
      roomsFoot={
        <>
          {!loading && sorted.length > 6 && (
            <button type="button" onClick={() => setAll((v) => !v)} className="mt-4 min-h-[48px] w-full rounded-xl border border-[#303030] px-5 text-sm font-bold text-white transition hover:bg-white hover:text-black">
              {all ? t.fewerRooms : t.moreRooms(sorted.length)}
            </button>
          )}
          <p className="mt-4 text-xs leading-relaxed text-neutral-500">{t.note}</p>
        </>
      }
      details={details}
      summary={{
        hotel: nice(hotel.name),
        rows: sumRows,
        chosen: !!offer,
        priceText: offer ? euro(price) : shown ? euro(shown.price) : "",
        perPersonText: offer ? perText(price) : shown ? perText(shown.price) : "",
        onContinue: () => shown && choose(shown),
      }}
      formRef={formRef}
      form={
        offer ? (
          <RequestForm
            t={t}
            lang={lang}
            hotel={hotel}
            offer={offer}
            price={price}
            used={used}
            photo={photos[0] ?? null}
            location={`${nice(hotel.resort)}, ${tags}`}
            onPrice={(v) => setFresh({ k: offerKey(offer), v })}
            onNewSearch={onNewSearch}
            onSent={(ref, p) => {
              setSent({ ref, price: p });
              window.scrollTo({ top: 0 });
            }}
          />
        ) : null
      }
    />
  );
}
