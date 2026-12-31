import { busTours, type TourText } from "@/data/bus-tours";
import { CONDITIONS, NOT_INCLUDED, allIncludes, offers, perPerson, type Text } from "@/data/offers";
import { kosovoToday } from "./season";

// One shape for bus and plane trips, for the pages /offers/<slug>.
// Nothing is written here: everything comes from data/bus-tours.ts and data/offers.ts.
export type TourPage = {
  slug: string;
  kind: "bus" | "plane";
  image?: string;
  title: Text;
  tagline?: Text;
  duration: Text;
  from: Text;
  departures: { start: string; end: string; price: number }[]; // only the coming ones
  days: Text[];
  includes: Text[];
  notIncluded: Text[];
  extras: Text[];
  notes: Text[];
};

const pair = (sq: string[], en: string[] = []): Text[] => sq.map((s, i) => ({ sq: s, en: en[i] ?? s }));

export function tourPages(today = kosovoToday()): TourPage[] {
  const coming = <T extends { start: string }>(list: T[]) =>
    list.filter((d) => d.start >= today).sort((a, b) => a.start.localeCompare(b.start));

  const bus = busTours
    .filter((t) => t.active)
    .map((t): TourPage => {
      const en: TourText = t.en ?? t;
      return {
        slug: t.slug,
        kind: "bus",
        image: t.image,
        title: { sq: t.title, en: en.title },
        duration: { sq: t.duration, en: en.duration },
        from: { sq: t.from, en: t.from },
        departures: coming(t.departures).map((d) => ({ start: d.start, end: d.end, price: d.price ?? t.price })),
        days: pair(t.itinerary.map((d) => d.text), en.itinerary.map((d) => d.text)),
        includes: pair(t.includes, en.includes),
        notIncluded: [],
        extras: pair(t.extras, en.extras),
        notes: pair(
          [...(t.documents ? [t.documents] : []), ...(t.notes ?? [])],
          [...(en.documents ? [en.documents] : []), ...(en.notes ?? [])]
        ),
      };
    });

  const plane = offers
    .filter((o) => o.active)
    .map((o): TourPage => ({
      slug: o.slug,
      kind: "plane",
      image: o.image,
      title: o.title,
      tagline: o.tagline,
      duration: o.duration,
      from: { sq: "Aeroporti i Tiranës", en: "Tirana Airport" },
      departures: coming(o.departures).map((d) => ({ start: d.start, end: d.end, price: perPerson(d.total) })),
      days: o.days,
      includes: allIncludes(o),
      notIncluded: NOT_INCLUDED,
      extras: o.extras ?? [],
      notes: [...(o.notes ?? []), ...CONDITIONS],
    }));

  return [...bus, ...plane];
}

export const lowestPrice = (tour: TourPage) =>
  tour.departures.length ? Math.min(...tour.departures.map((d) => d.price)) : null;
