import { supabase } from "@/lib/supabase";
import { call, nice, type Hotel as SavaHotel } from "@/components/sava/savaText";
import type { Found, HotelInfo, Offer, RoomIn } from "./shared";

// The Egypt page asks two sources for the same flight: ETC and Sava Tours (charter from Skopje, flight + hotel + transfer).
// The same hotel is shown once, with the cheaper source. The visitor sees one list and one price; the booking goes to the source
// that won. Which Sava hotel is which ETC hotel is written in the table "sava_etc_map" (checked by hand).

export type SavaFound = Found & { sava?: SavaHotel };

let mapMemory: Promise<Map<number, string>> | null = null;
export function loadMap(): Promise<Map<number, string>> {
  if (!mapMemory) {
    mapMemory = (async () => {
      const { data } = await supabase.from("sava_etc_map").select("sava_key,etc_id").limit(2000);
      return new Map(((data ?? []) as { sava_key: number; etc_id: string }[]).map((r) => [r.sava_key, r.etc_id]));
    })().catch(() => {
      mapMemory = null;
      return new Map<number, string>();
    });
  }
  return mapMemory;
}

// Sava only sells a party of one room (up to 6 adults and 4 children) in one search.
export const savaCan = (rooms: RoomIn[]) =>
  rooms.length === 1 && rooms[0].adults >= 1 && rooms[0].adults <= 6 && rooms[0].childAges.length <= 4;

// The hotels of Sava for one date: only All Inclusive and Ultra All Inclusive, only 4 and 5 stars.
export async function fetchSava(date: string, nights: number, rooms: RoomIn[]): Promise<SavaHotel[] | null> {
  if (!savaCan(rooms)) return null;
  try {
    // Sava is only a bonus on this page: it is never waited for (no retries, and not more than 12 seconds), so ETC's offers show at once.
    const r = await Promise.race([
      call<{ hotels: SavaHotel[] }>({ action: "search", from: "skp", dest: "hurghada", date, nights, adults: rooms[0].adults, children: rooms[0].childAges }, 0),
      new Promise<null>((res) => setTimeout(() => res(null), 12_000)),
    ]);
    if (!r) return null;
    const out: SavaHotel[] = [];
    for (const h of r.hotels) {
      if (h.stars < 4) continue;
      const offers = h.offers.filter((o) => boardOf(o.meal) !== null);
      if (offers.length === 0) continue;
      out.push({ ...h, offers, from: Math.min(...offers.map((o) => o.price)) });
    }
    return out;
  } catch {
    return null;
  }
}

function boardOf(meal: string): "AI" | "UAI" | null {
  const m = meal.trim().toUpperCase();
  if (m === "UAI" || m.includes("ULTRA")) return "UAI";
  if (m === "AI" || m.includes("ALL INC")) return "AI";
  return null;
}

const toOffer = (h: SavaHotel, travellers: number): Offer[] =>
  h.offers.flatMap((o, i) => {
    const board = boardOf(o.meal);
    if (!board) return [];
    return [
      {
        id: `sava:${h.key}:${i}`,
        room: o.room,
        board,
        refundable: false,
        cancellation: null,
        onRequest: o.availability === "R",
        lastSeats: o.seats === "F",
        transfer: true,
        price: o.price,
        perPerson: Math.ceil(o.price / Math.max(travellers, 1)),
      },
    ];
  });

const cheapest = (offers: { price: number }[]) => Math.min(...offers.map((o) => o.price));

// Puts the Sava hotels into the ETC answer: the cheaper source of every hotel wins.
// "only" limits the merge to the hotels of that list of ETC ids (the offers under the search).
export function mergeSava(
  etc: Found[],
  sava: SavaHotel[],
  map: Map<number, string>,
  travellers: number,
  info: Record<string, HotelInfo>,
  only: Set<string> | null = null,
): { hotels: SavaFound[]; extra: Record<string, HotelInfo> } {
  const hotels: SavaFound[] = [...etc];
  const index = new Map(hotels.map((h, i) => [h.hotelId, i]));
  const extra: Record<string, HotelInfo> = {};

  for (const s of sava) {
    const offers = toOffer(s, travellers);
    if (offers.length === 0) continue;
    const etcId = map.get(s.key) ?? null;
    if (only && !(etcId && only.has(etcId))) continue;

    // a hotel of the catalogue: its photo is borrowed when Sava has none yet
    const known = etcId ? info[etcId] : undefined;
    const withPhoto: SavaHotel = {
      ...s,
      image: s.image ?? known?.photo ?? null,
      photos: s.photos.length > 0 ? s.photos : known?.photo ? [known.photo] : [],
    };

    if (etcId) {
      const at = index.get(etcId);
      if (at !== undefined) {
        // the same hotel at ETC: the cheaper one is kept, the other stays in the background
        if (cheapest(offers) < cheapest(hotels[at].offers)) hotels[at] = { hotelId: etcId, name: hotels[at].name, offers, sava: withPhoto };
      } else {
        index.set(etcId, hotels.length);
        hotels.push({ hotelId: etcId, name: nice(s.name), offers, sava: withPhoto });
      }
      continue;
    }

    // a hotel only Sava has
    const id = `s:${s.key}`;
    index.set(id, hotels.length);
    hotels.push({ hotelId: id, name: nice(s.name), offers, sava: withPhoto });
    extra[id] = { id, name: nice(s.name).replace(/\s*\(.*?\)/g, ""), stars: s.stars, photo: withPhoto.image, beach: null, city: nice(s.resort).replace(/\s*-.*$/, ""), facilities: [] };
  }
  return { hotels, extra };
}
