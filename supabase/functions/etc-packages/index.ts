// Public charter-package search for the website (flight from Skopje + hotel + transfer, one price).
// The browser talks only to this function. The ETC key, ETC rate keys and net prices stay on the server;
// visitors only ever see our price (ETC net + our markup).
import { createClient } from "npm:@supabase/supabase-js@2";

const BASE = "https://etc.mk/api/v1";
const MARKUP = 0.10; // used only when ETC sends no public price
const ORIGIN = "SKP"; // charter flights leave from Skopje
const BOARDS = ["AI", "UAI"]; // only All Inclusive and Ultra All Inclusive
const MIN_STARS = 4; // only 4- and 5-star hotels are shown
// Test and live keys give different prices, so their saved answers are kept apart.
const mode = () => ((Deno.env.get("ETC_API_KEY") ?? "").trim().startsWith("etc_live") ? "live" : "test");

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const ORIGIN_OK = /^https:\/\/(www\.)?kushtriminm\.com$|^https:\/\/[a-z0-9-]+\.netlify\.app$|^http:\/\/localhost:\d+$/;

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") ?? "";
  return {
    ...(ORIGIN_OK.test(o) ? { "Access-Control-Allow-Origin": o, Vary: "Origin" } : {}),
    "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}
const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...cors(req) } });

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

type Money = { amount: number; currency: string };
type Flight = { direction?: string; flightNo?: string; date?: string; from?: unknown; to?: unknown; departTime?: string; arriveTime?: string };
type RawOffer = {
  rateKey: string; hotelId: string; room?: unknown; board?: unknown; refundable?: boolean; cancellation?: unknown;
  onRequest?: boolean; net: Money; publicPrice?: Money; payable?: Money; flights?: Flight[]; transfer?: boolean;
  lastSeats?: boolean; perPerson?: Money; ageSec?: number;
};

async function etc(path: string, body?: unknown) {
  const key = (Deno.env.get("ETC_API_KEY") ?? "").trim();
  if (!key) throw { code: "not_configured", status: 500 };
  const res = await fetch(BASE + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json", "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try { data = JSON.parse(text); } catch { /* not json */ }
  if (!res.ok) {
    const e = ((data as { error?: Record<string, unknown> }).error ?? data) as { code?: string; message?: string; details?: unknown };
    throw { code: e.code ?? `http_${res.status}`, message: e.message, details: e.details, status: res.status };
  }
  return data;
}

// The ids of the hotels we show (kept in memory for a few minutes).
let starsCache: { at: number; ids: Set<string> } | null = null;
async function allowedHotels(): Promise<Set<string>> {
  if (starsCache && Date.now() - starsCache.at < 5 * 60 * 1000) return starsCache.ids;
  const { data } = await db.from("etc_hotels").select("id").gte("stars", MIN_STARS).limit(2000);
  const ids = new Set(((data ?? []) as { id: string }[]).map((r) => String(r.id)));
  if (ids.size > 0) starsCache = { at: Date.now(), ids };
  return ids;
}

// The 5-star hotels that have a photo (for the offers on the page).
let bestCache: { at: number; ids: Set<string> } | null = null;
async function bestHotels(): Promise<Set<string>> {
  if (bestCache && Date.now() - bestCache.at < 5 * 60 * 1000) return bestCache.ids;
  const { data } = await db.from("etc_hotels").select("id").eq("stars", 5).not("photos->0->>url", "is", null).limit(2000);
  const ids = new Set(((data ?? []) as { id: string }[]).map((r) => String(r.id)));
  if (ids.size > 0) bestCache = { at: Date.now(), ids };
  return ids;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// The price shown is ETC's own public price (the one on etc.mk), in whole euros. ETC amounts are in cents.
// If ETC sends no public price, it is net + MARKUP. It is never below net.
function ourPrice(net: Money, pub?: Money): number | null {
  if (net.currency !== "EUR") return null;
  const netEur = net.amount / 100;
  const price = pub && pub.currency === "EUR" ? Math.round(pub.amount / 100) : Math.ceil(netEur * (1 + MARKUP));
  return Math.max(price, Math.ceil(netEur));
}

const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

async function limited(ip: string, bucket: string, max: number, seconds: number) {
  const since = new Date(Date.now() - seconds * 1000).toISOString();
  const { count } = await db.from("rate_limit_hits").select("id", { count: "exact", head: true })
    .eq("bucket", bucket).eq("ip", ip).gte("at", since);
  if ((count ?? 0) >= max) return true;
  await db.from("rate_limit_hits").insert({ bucket, ip });
  return false;
}

// Board codes come as text or as an object depending on the answer; this finds the code in either.
function boardCode(b: unknown): string {
  if (typeof b === "string") return b.toUpperCase();
  if (b && typeof b === "object") {
    const o = b as Record<string, unknown>;
    for (const k of ["code", "id", "type"]) if (typeof o[k] === "string") return (o[k] as string).toUpperCase();
  }
  return "";
}

// Only the percentages by date go to the browser; the page writes the sentence itself (keeps the answer small).
function compactCancellation(c: unknown) {
  if (!c || typeof c !== "object") return null;
  const x = c as { refundable?: boolean; steps?: unknown };
  return { refundable: !!x.refundable, steps: Array.isArray(x.steps) ? x.steps : [] };
}

// "top": only the N cheapest hotels go back (used for the offers on the page; the full answer stays cached).
// "best": only 5-star hotels with a photo are counted.
// "hotelIds": a chosen list of hotels, answered in the order of the list.
function slim(result: Record<string, unknown>, top: number, only: Set<string> | null = null, order: string[] | null = null) {
  if (!top) return result;
  const hotels = ((result.hotels ?? []) as { hotelId: string; offers: { price: number }[] }[])
    .filter((h) => !only || only.has(String(h.hotelId)))
    .map((h) => ({ h, from: Math.min(...h.offers.map((o) => o.price)) }))
    .sort((a, b) => (order ? order.indexOf(String(a.h.hotelId)) - order.indexOf(String(b.h.hotelId)) : a.from - b.from))
    .slice(0, top)
    .map((x) => x.h);
  return { ...result, hotels };
}

const cut = (k: unknown) => `${String(k).slice(0, 30)}... (${String(k).length} chars)`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "method" }, 405);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(req, { error: "bad_json" }, 400); }

  const { data: cfg } = await db.rpc("push_config");
  const cronSecret = (cfg as { cron_secret?: string } | null)?.cron_secret ?? "";
  const given = req.headers.get("x-cron-secret");
  const isOwner = !!given && !!cronSecret && same(given, cronSecret);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (!isOwner && (await limited(ip, "etc_packages", 30, 600))) return json(req, { error: "too_many" }, 429);

  try {
    const action = body.action;

    // ---------- charter departures ----------
    if (action === "departures") {
      const regionId = typeof body.regionId === "string" ? body.regionId.slice(0, 60) : "";
      if (!regionId) return json(req, { error: "destination_required" }, 400);
      const key = `dep:${mode()}:${regionId}`;
      const fresh = new Date(Date.now() - 20 * 60 * 1000).toISOString();
      const { data: cached } = await db.from("etc_search_cache").select("result").eq("key", key).gte("created_at", fresh).maybeSingle();
      if (cached && !isOwner) return json(req, cached.result);

      const ans = await etc(`/packages/departures?regionId=${encodeURIComponent(regionId)}&seats=2`);
      if (isOwner && body.debug) return json(req, { top: Object.fromEntries(Object.entries(ans).filter(([k]) => k !== "items")), count: (ans.items as unknown[] | undefined)?.length ?? 0, sample: ((ans.items ?? []) as unknown[]).slice(0, 3) });

      const today = new Date().toISOString().slice(0, 10);
      const items = ((ans.items ?? []) as Record<string, unknown>[])
        .filter((d) => {
          const from = (d.from ?? {}) as { iata?: string };
          return (!from.iata || from.iata === ORIGIN) && typeof d.date === "string" && d.date >= today;
        })
        .map((d) => ({
          date: d.date, from: d.from, to: d.to, outbound: d.outbound, seats: d.seats,
          stays: ((d.stays ?? []) as Record<string, unknown>[]).map((s) => ({ nights: s.nights, returnDate: s.returnDate, return: s.return, seats: s.seats })),
        }))
        .filter((d) => d.seats !== "sold_out" || d.stays.some((s) => s.seats !== "sold_out"));
      const result = { regionId, items };
      await db.from("etc_search_cache").upsert({ key, result, created_at: new Date().toISOString() });
      return json(req, result);
    }

    // ---------- package search ----------
    if (action === "search") {
      const regionId = typeof body.regionId === "string" ? body.regionId.slice(0, 60) : "";
      if (!regionId) return json(req, { error: "destination_required" }, 400);
      if (!isDate(body.departure)) return json(req, { error: "bad_date" }, 400);
      const nights = Number(body.nights);
      if (!Number.isInteger(nights) || nights < 3 || nights > 15) return json(req, { error: "bad_nights" }, 400);
      const roomsIn = Array.isArray(body.rooms) ? body.rooms.slice(0, 3) : [];
      if (roomsIn.length < 1) return json(req, { error: "bad_rooms" }, 400);
      const rooms = roomsIn.map((r) => {
        const x = r as { adults?: unknown; childAges?: unknown };
        const adults = Math.min(Math.max(Math.trunc(Number(x.adults) || 2), 1), 6);
        const childAges = Array.isArray(x.childAges)
          ? x.childAges.slice(0, 4).map((a) => Math.min(Math.max(Math.trunc(Number(a) || 0), 0), 17))
          : [];
        return { adults, childAges };
      });
      const travellers = rooms.reduce((n, r) => n + r.adults + r.childAges.length, 0);
      const top = Math.min(Math.max(Math.trunc(Number(body.top) || 0), 0), 12);
      const chosen = Array.isArray(body.hotelIds) ? body.hotelIds.filter((x): x is string => typeof x === "string").slice(0, 12) : [];
      const order = top && chosen.length > 0 ? chosen : null;
      const only = order ? new Set(order) : top && body.best === true ? await bestHotels() : null;

      const cacheKey = JSON.stringify(["pkg4", mode(), regionId, body.departure, nights, rooms]);
      const fresh = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      const { data: cached } = await db.from("etc_search_cache").select("result").eq("key", cacheKey).gte("created_at", fresh).maybeSingle();
      if (cached && !isOwner) return json(req, { ...slim(cached.result as Record<string, unknown>, top, only, order), cached: true });

      const request = { regionId, departure: body.departure, nights, origin: ORIGIN, rooms, boards: BOARDS };
      // ETC sometimes answers "complete" with nothing while it is still asking the hotels, so an empty answer is tried again.
      // In live mode ETC asks the hotels for the exact party: the first answer may say "complete: false" and a time to wait.
      const deadline = Date.now() + 100_000;
      let ans: Record<string, unknown> = {};
      for (let attempt = 0; attempt < 3 && Date.now() < deadline; attempt++) {
        for (let i = 0; i < 14 && Date.now() < deadline; i++) {
          ans = await etc("/packages/availability", request);
          if (ans.complete !== false) break;
          await sleep(Math.min(Number(ans.retryAfterMs) || 1500, 6000));
        }
        if (((ans.hotels ?? []) as unknown[]).length > 0 || ans.complete === false) break;
        await sleep(3000);
      }

      if (isOwner && body.debug) {
        const h = ((ans.hotels ?? []) as { offers?: RawOffer[] }[])[0];
        const o = (h?.offers ?? []).slice(0, 3).map((x) => ({ ...x, rateKey: cut(x.rateKey) }));
        return json(req, { top: Object.fromEntries(Object.entries(ans).filter(([k]) => k !== "hotels")), hotels: (ans.hotels as unknown[] | undefined)?.length ?? 0, sample_hotel: h ? { ...h, offers: undefined } : null, sample_offers: o });
      }

      const stay = { regionId, departure: body.departure, nights, rooms, travellers, product: "package" };
      const hotels: unknown[] = [];
      let flights: Flight[] = [];
      const allowed = await allowedHotels();
      for (const h of (ans.hotels ?? []) as { hotelId: string; name?: string; offers?: RawOffer[] }[]) {
        if (!allowed.has(String(h.hotelId))) continue; // below 4 stars
        const offers: unknown[] = [];
        const rows: Record<string, unknown>[] = [];
        for (const o of h.offers ?? []) {
          const code = boardCode(o.board);
          if (!BOARDS.includes(code)) continue; // double check: only AI and UAI, whatever the filter did
          const price = ourPrice(o.net, o.publicPrice);
          if (price === null) continue;
          if (flights.length === 0 && Array.isArray(o.flights)) flights = o.flights;
          const id = crypto.randomUUID();
          rows.push({
            id, rate_key: o.rateKey, hotel_id: String(h.hotelId), net_amount: o.net.amount, net_currency: o.net.currency, price_eur: price,
            stay: { ...stay, hotelName: h.name ?? null, room: o.room ?? null, board: code, transfer: !!o.transfer, flights: o.flights ?? [] },
          });
          offers.push({
            id, room: o.room, board: code, refundable: !!o.refundable, cancellation: compactCancellation(o.cancellation), onRequest: !!o.onRequest,
            lastSeats: !!o.lastSeats, transfer: !!o.transfer, price, perPerson: Math.ceil(price / travellers),
          });
        }
        if (offers.length === 0) continue;
        const { error } = await db.from("etc_offers").insert(rows);
        if (error) throw { code: "db_error", message: error.message, status: 500 };
        hotels.push({ hotelId: String(h.hotelId), name: h.name ?? null, offers });
      }

      const result = { stay, flights, hotels, complete: ans.complete !== false };
      if (result.complete && hotels.length > 0) {
        await db.from("etc_search_cache").upsert({ key: cacheKey, result, created_at: new Date().toISOString() });
        const old = new Date(Date.now() - 6 * 3600 * 1000).toISOString();
        await db.from("etc_offers").delete().lt("created_at", old);
        await db.from("etc_search_cache").delete().lt("created_at", old);
      }
      return json(req, slim(result, top, only, order));
    }

    return json(req, { error: "bad_action" }, 400);
  } catch (e) {
    const err = e as { code?: string; message?: string; status?: number; details?: unknown };
    console.error("etc-packages", err.code, err.message, JSON.stringify(err.details ?? null));
    const known = ["date_past", "date_too_far", "destination_unknown", "stays_per_day", "rate_limited", "not_charter_date"];
    if (err.code && known.includes(err.code)) {
      const nearby = err.code === "not_charter_date" ? (err.details as { nearby?: unknown } | undefined)?.nearby ?? null : null;
      return json(req, { error: err.code, nearby }, err.status === 429 ? 429 : 400);
    }
    if (body.debug && isOwner) return json(req, { error: err.code ?? "error", message: err.message ?? null, details: err.details ?? null, status: err.status ?? null }, 502);
    return json(req, { error: "unavailable" }, 502);
  }
});
