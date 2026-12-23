// sava-search: reads the Sava Tours (SAMO) search for visitors of kushtriminm.com.
// Departures: Prishtina (pr), Tirana (tia), Skopje (skp). Destinations: Antalya, Bodrum, Hurghada (Egypt, from Skopje only). Prices are the ones shown to customers (our commission is inside).
// Actions (POST JSON): "dates" {dest} | "nights" {dest, date} | "search" {from, dest, date, nights, adults, children: [ages]} | "hotel" (+ hotelKey: every room) | "request".
// Hotel photos: measured and picked from the hotel websites (up to 6 per hotel), copied into the public bucket "site-photos" (folder sava/).

const BASE = "https://b2b.savatours.com/search_tour";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";
const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const STATE_OF: Record<string, number> = { antalya: 6, bodrum: 6, hurghada: 7 }; // Turkey, Turkey, Egypt

// Departure towns of Sava and their tours. The scope of every search is "<from>:<destination>", for example "tia:antalya".
const TOWN: Record<string, number> = { pr: 1782, tia: 3, skp: 50 }; // Prishtina, Tirana, Skopje
const TOURS: Record<string, Record<string, number[]>> = {
  pr: { antalya: [248, 244], bodrum: [212] },
  tia: { antalya: [246, 262], bodrum: [211] },
  skp: { antalya: [170], bodrum: [209], hurghada: [227] },
};
const DEST: Record<string, { town: number; state: number; tours: number[] }> = {};
for (const [from, town] of Object.entries(TOWN)) for (const [place, tours] of Object.entries(TOURS[from])) DEST[`${from}:${place}`] = { town, state: STATE_OF[place], tours };

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type, apikey, authorization, x-client-info",
  "access-control-allow-methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, "content-type": "application/json" } });

// ---------- small helpers ----------
const cache = new Map<string, { t: number; v: unknown }>();
async function cached<T>(key: string, ms: number, make: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < ms) return hit.v as T;
  let v: T;
  try {
    v = await make();
  } catch (e) {
    if (hit) return hit.v as T; // Sava does not answer now: the last answer (older than asked) is better than an error
    throw e;
  }
  cache.set(key, { t: Date.now(), v });
  if (cache.size > 200) cache.delete(cache.keys().next().value as string);
  return v;
}

// ---------- shared memory in the database ----------
// Every instance of the function forgets everything within a minute or two, so answers are also kept in the table sava_cache:
// the same search is read from there (not asked from Sava again), and when Sava asks for a pause the last answer is shown instead of an error.
async function dbGet<T>(key: string): Promise<{ v: T; age: number } | null> {
  try {
    const r = await rest(`sava_cache?key=eq.${encodeURIComponent(key)}&select=payload,updated_at`);
    if (!r.ok) return null;
    const row = ((await r.json()) as { payload: T; updated_at: string }[])[0];
    return row ? { v: row.payload, age: Date.now() - new Date(row.updated_at).getTime() } : null;
  } catch {
    return null;
  }
}
async function dbSet(key: string, v: unknown) {
  try {
    await rest("sava_cache", { method: "POST", headers: { prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ key, payload: v, updated_at: new Date().toISOString() }) });
  } catch {
    /* the answer is still given */
  }
}
const inflight = new Map<string, Promise<unknown>>();
// memory -> database (fresh) -> Sava -> (if Sava fails) the older answer from the database or memory, unless strict.
async function layered<T>(key: string, freshMs: number, staleMs: number, make: () => Promise<T>, strict = false): Promise<T> {
  const mem = cache.get(key);
  if (mem && Date.now() - mem.t < freshMs) return mem.v as T;
  const running = inflight.get(key);
  if (running) return running as Promise<T>;
  const p = (async () => {
    const db = await dbGet<T>(key);
    if (db && db.age < freshMs) {
      cache.set(key, { t: Date.now() - db.age, v: db.v });
      return db.v;
    }
    try {
      const v = await make();
      if (!Array.isArray(v) || v.length > 0) {
        cache.set(key, { t: Date.now(), v });
        if (cache.size > 200) cache.delete(cache.keys().next().value as string);
        await dbSet(key, v);
      }
      return v;
    } catch (e) {
      if (!strict) {
        if (db && db.age < staleMs) return db.v;
        if (mem && Date.now() - mem.t < staleMs) return mem.v as T;
      }
      throw e;
    }
  })().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

const rest = (path: string, init: RequestInit = {}) =>
  fetch(`${SB}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json", ...(init.headers ?? {}) },
  });

async function limit(bucket: string, max: number, windowSec: number) {
  const r = await rest("rpc/rl_check", { method: "POST", body: JSON.stringify({ p_bucket: bucket, p_max: max, p_window: `${windowSec} seconds` }) });
  return r.ok;
}

// A Sava session (they hand out an anonymous cookie on the first visit).
async function session(): Promise<string> {
  return cached("cookie", 8 * 60_000, async () => {
    const r = await fetch(BASE, { headers: { "user-agent": UA, accept: "text/html" } });
    await r.text();
    return (r.headers.get("set-cookie") ?? "")
      .split(/,(?=\s*[A-Za-z0-9_\-]+=)/)
      .map((c) => c.split(";")[0].trim())
      .filter(Boolean)
      .join("; ");
  });
}

// Sava slows down (or drops requests) when many arrive at once: at most 3 run together, and a failed one is asked again.
let running = 0;
const waiting: (() => void)[] = [];
async function gate<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= 3) await new Promise<void>((res) => waiting.push(res));
  running++;
  try {
    return await fn();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

// Sava shows a captcha when it sees too many searches. We never try to get around it: the request is not repeated, nothing is asked for a while,
// and the visitor is told to try again in a moment (this is never shown as "no hotels"). The pause is kept in the table sava_block, so every
// instance of the function waits together, and it grows (45 s, 2, 5, 10, 15 minutes) while Sava keeps asking for it.
let blockedUntil = 0;
let blockLevel = 0;
let blockCheckedAt = 0;
let sessionStale = false;
const COOL = [45, 120, 300, 600, 900]; // seconds
const isCaptcha = (e: unknown) => String(e).includes("sava_captcha");

async function loadBlock() {
  blockCheckedAt = Date.now();
  try {
    const r = await rest("sava_block?id=eq.1&select=until,level");
    const row = ((await r.json()) as { until: string; level: number }[])[0];
    if (row) {
      blockedUntil = Math.max(blockedUntil, new Date(row.until).getTime());
      blockLevel = row.level;
    }
  } catch {
    /* no information: go on */
  }
}
async function isBlocked(): Promise<boolean> {
  if (blockedUntil > Date.now()) return true;
  if (Date.now() - blockCheckedAt > 4000) await loadBlock();
  return blockedUntil > Date.now();
}
async function noteCaptcha() {
  if (blockedUntil > Date.now()) return; // already known
  await loadBlock();
  if (blockedUntil > Date.now()) return; // another instance noted it a moment ago
  const idle = Date.now() - blockedUntil;
  const level = blockedUntil === 0 || idle > 30 * 60_000 ? 0 : Math.min(blockLevel + 1, COOL.length - 1);
  blockedUntil = Date.now() + COOL[level] * 1000;
  blockLevel = level;
  sessionStale = true;
  console.error(`sava captcha: cool-down ${COOL[level]} s (level ${level})`);
  await rest("sava_block?id=eq.1", { method: "PATCH", body: JSON.stringify({ until: new Date(blockedUntil).toISOString(), level, updated_at: new Date().toISOString() }) }).catch(() => {});
}
const waitSeconds = () => Math.max(1, Math.ceil((blockedUntil - Date.now()) / 1000));

async function samo(query: string): Promise<string> {
  if (await isBlocked()) throw new Error("sava_captcha");
  if (sessionStale) {
    sessionStale = false;
    cache.delete("cookie"); // the pause is over: a new session like any returning visitor
  }
  let last: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await gate(async () => {
        const cookie = await session();
        const r = await fetch(`${BASE}?${query}`, {
          headers: { "user-agent": UA, cookie, "x-requested-with": "XMLHttpRequest", accept: "*/*", referer: BASE },
          signal: AbortSignal.timeout(20_000),
        });
        if (!r.ok) throw new Error(`sava_${r.status}`);
        const text = await r.text();
        if (/^\s*<(!doctype|html)/i.test(text)) throw new Error("sava_page"); // a lost session answers with a whole web page
        if (text.length < 6000 && /antibot|fcaptcha/i.test(text)) throw new Error("sava_captcha");
        return text;
      });
    } catch (e) {
      if (isCaptcha(e)) {
        await noteCaptcha();
        throw e;
      }
      last = e;
      cache.delete("cookie"); // a new anonymous session for the next try
      await new Promise((res) => setTimeout(res, 400 * (attempt + 1)));
    }
  }
  throw last;
}

// The agency sells 6 nights only.
const FIXED_NIGHTS = 6;

const ymd = (iso: string) => iso.replaceAll("-", "");
const isoOf = (d: Date) => d.toISOString().slice(0, 10);

// ---------- dates (calendar of departures) ----------
async function datesFor(dest: string): Promise<string[]> {
  const k = `dates:${dest}`;
  const hit = cache.get(k);
  if (hit && Date.now() - hit.t < 30 * 60_000) return hit.v as string[];
  // The calendar of departures hardly changes: the copy in the database (up to 3 hours old) is used before asking Sava.
  try {
    const row = ((await (await rest(`sava_dates?scope=eq.${encodeURIComponent(dest)}&select=dates,updated_at`)).json()) as { dates: string[]; updated_at: string }[])[0];
    if (row && Date.now() - new Date(row.updated_at).getTime() < 3 * 3_600_000) {
      const today = new Date().toISOString().slice(0, 10);
      const left = row.dates.filter((d) => d >= today);
      if (left.length > 0) {
        cache.set(k, { t: Date.now(), v: left });
        return left;
      }
    }
  } catch {
    /* ask Sava */
  }
  let last: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const set = new Set<string>();
      for (const tour of DEST[dest].tours) {
        const r = await fetch(`${BASE}?TOWNFROMINC=${DEST[dest].town}&STATEINC=${DEST[dest].state}&TOURINC=${tour}`, { headers: { "user-agent": UA, accept: "text/html" }, signal: AbortSignal.timeout(15_000) });
        const html = await r.text();
        const m = html.match(/data-calendar='\{"valid":"(\d+)","start":"(\d{2})\.(\d{2})\.(\d{4})"/);
        if (!m) continue;
        const start = Date.UTC(+m[4], +m[3] - 1, +m[2]);
        [...m[1]].forEach((c, i) => {
          if (c !== "0") set.add(isoOf(new Date(start + i * 86_400_000)));
        });
      }
      if (set.size > 0) {
        const list = [...set].sort();
        cache.set(k, { t: Date.now(), v: list }); // an empty answer is never remembered
        rest("sava_dates", { method: "POST", headers: { prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ scope: dest, dates: list, updated_at: new Date().toISOString() }) }).catch(() => {});
        return list;
      }
    } catch (e) {
      last = e;
    }
    await new Promise((res) => setTimeout(res, 500 * (attempt + 1)));
  }
  if (hit) return hit.v as string[]; // the last known calendar (this instance)
  // The last good calendar is also kept in the database: Sava sometimes answers without one for a moment.
  try {
    const row = ((await (await rest(`sava_dates?scope=eq.${encodeURIComponent(dest)}&select=dates`)).json()) as { dates: string[] }[])[0];
    if (row && row.dates.length > 0) {
      const today = new Date().toISOString().slice(0, 10);
      const left = row.dates.filter((d) => d >= today);
      if (left.length > 0) return left;
    }
  } catch {
    /* nothing stored */
  }
  throw last ?? new Error("sava_nodates"); // an empty calendar is an error to try again, never "no dates"
}

// ---------- the offers ----------
type Offer = { meal: string; room: string; price: number; tour: string; time: string; availability: string; seats: string };
type Hotel = { key: number; name: string; stars: number; resort: string; website: string; offers: Offer[]; from: number; image: string | null };

const clean = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
// Sava writes one board in two ways ("Inclusice" is a typing mistake on their side): it is one board.
const fixMeal = (m: string) => m.replace(/inclusice/gi, "Inclusive").replace(/\s+/g, " ").trim();

function htmlOfResponse(js: string): string {
  const i = js.indexOf("ehtml(");
  if (i < 0) return "";
  let j = js.indexOf('"', i) + 1;
  const start = j - 1;
  while (j < js.length) {
    if (js[j] === "\\") j += 2;
    else if (js[j] === '"') break;
    else j++;
  }
  try {
    return JSON.parse(js.slice(start, j + 1));
  } catch {
    return "";
  }
}

type ParsedRow = { key: number; name: string; stars: number; resort: string; website: string; offer: Offer; checkin: string; nights: number };

function parseHtml(html: string): ParsedRow[] {
  const rows = html.split(/(?=<tr class="[^"]*price_info)/).slice(1);
  const out = [];
  for (const r of rows) {
    const key = +(r.match(/hotelKey-(\d+)/)?.[1] ?? 0);
    const price = +(r.match(/data-cat-price="(\d+(?:\.\d+)?)"/)?.[1] ?? 0);
    const h = r.match(/<td class="link-hotel">[\s\S]*?<a href = "([^"]*)"[^>]*>([^<]+)<\/a>\s*\(([^)]*)\)/);
    const code = r.match(/hotel_availability_(\w)/)?.[1] ?? ""; // R = on request, N = no rooms, (other) = available
    const noRooms = code === "N";
    // Flight seats (there and back): "F" = a few left, "N" = none. An offer without seats is never shown.
    const seatCodes = [...r.matchAll(/fr_place_[rl] (\w)/g)].map((m) => m[1]);
    const noSeats = seatCodes.includes("N");
    if (!key || !price || !h || noRooms || noSeats) continue;
    const name = clean(h[2]);
    const after = r.slice(r.lastIndexOf("<td", r.indexOf('class="link-hotel"')));
    const cells = [...after.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    // after the hotel cell: availability, meal, room
    const meal = fixMeal(clean(cells[2] ?? ""));
    const room = clean(cells[3] ?? "");
    const ci = r.match(/data-checkin="(\d{4})(\d{2})(\d{2})"/);
    out.push({
      key,
      checkin: ci ? `${ci[1]}-${ci[2]}-${ci[3]}` : "",
      nights: +(r.match(/data-nights="(\d+)"/)?.[1] ?? 0),
      name: name.replace(/\s*\d\*$/, ""),
      stars: +(name.match(/(\d)\*/)?.[1] ?? 0),
      resort: clean(h[3]),
      website: h[1].trim(),
      offer: {
        meal,
        room,
        price,
        tour: clean(r.match(/<td class="tour">[\s\S]*?<a[^>]*>([^<]+)<\/a>/)?.[1] ?? ""),
        time: r.match(/<span class="helpalt"[^>]*data-popup="[^"]*">\s*(\d\d:\d\d)/)?.[1] ?? "",
        availability: code, // "R" on request, anything else: confirmed free
        seats: seatCodes.includes("F") ? "F" : "", // "F" few seats left
      },
    });
  }
  return out;
}

const PRICES =
  (town: number, state: number, tour: number, date: string, nights: number, adults: number, ages: number[], endDate = date, nightsTill = nights) => {
    const age = ages.map((a, i) => `&AGE${i + 1}=${a}`).join("");
    return (
      `samo_action=PRICES&TOWNFROMINC=${town}&STATEINC=${state}&TOURINC=${tour}&CHECKIN_BEG=${ymd(date)}&NIGHTS_FROM=${nights}` +
      `&CHECKIN_END=${ymd(endDate)}&NIGHTS_TILL=${nightsTill}&ADULT=${adults}&CURRENCY=3&CHILD=${ages.length}${age}` +
      `&TOWNS_ANY=1&TOWNS=&STARS_ANY=1&STARS=&hotelsearch=0&MEALS_ANY=1&MEALS=&ROOMS_ANY=1&ROOMS=` +
      `&CHILD_IN_BED=0&FREIGHT=0&COMFORTABLE_SEATS=0&FILTER=0&MOMENT_CONFIRM=0&UFILTER=&HOTELTYPES=&DYN_SEPARATE=1`
    );
  };

// Pages of 100 rows, until a page is not full.
async function allPages(base: string, maxPages: number): Promise<ParsedRow[]> {
  const all: ParsedRow[] = [];
  for (let page = 1; page <= maxPages; page++) {
    let html = "";
    try {
      html = htmlOfResponse(await samo(`${base}&PRICEPAGE=${page}`));
    } catch (e) {
      if (page === 1) throw e; // nothing was read: an error is told to the visitor, and it is not remembered as "no hotels"
      break; // a later page that fails ends the list
    }
    all.push(...parseHtml(html));
    if ((html.match(/price_info/g) ?? []).length < 100) break;
  }
  return all;
}

// The list: the cheapest offer of every hotel (Sava's "partition" view), all pages.
async function searchOffers(dest: string, date: string, nights: number, adults: number, ages: number[]) {
  const k = `s:${dest}:${date}:${nights}:${adults}:${ages.join(",")}`;
  return layered(k, 25 * 60_000, 24 * 3_600_000, async () => {
    const parts: ParsedRow[][] = [];
    for (const tour of DEST[dest].tours) {
      // one tour after the other (not together): fewer requests at the same moment
      parts.push(await allPages(`${PRICES(DEST[dest].town, DEST[dest].state, tour, date, nights, adults, ages)}&HOTELS_ANY=1&HOTELS=&PARTITION_PRICE=229`, 6));
    }
    return parts.flat();
  });
}

// One hotel: every room and board that is free (no partition: all the rooms Sava sells for that date).
async function hotelOffers(dest: string, date: string, nights: number, adults: number, ages: number[], key: number, strict = false) {
  const k = `h:${dest}:${date}:${nights}:${adults}:${ages.join(",")}:${key}`;
  return layered(
    k,
    8 * 60_000,
    6 * 3_600_000,
    async () => {
      const parts: ParsedRow[][] = [];
      for (const tour of DEST[dest].tours) {
        parts.push(await allPages(`${PRICES(DEST[dest].town, DEST[dest].state, tour, date, nights, adults, ages)}&HOTELS_ANY=0&HOTELS=${key}`, 3));
      }
      return parts.flat();
    },
    strict,
  );
}

// With children Sava also sends rooms that cannot take the real ages. Sava's own page hides them, so they are dropped here:
// every traveller must have a place in the room. A room says how many adult places it has ("3 ADULTS") and the age band of each child
// place ("1CHD(0-11)", "2CHD(0-11)(0-2)"). A teenager (12+) can only take an adult place, a small child can take a child place whose
// band holds the age, or an adult place ("4 ADULTS" is a valid room for 2 adults and 2 children).
function roomFits(room: string, adults: number, ages: number[]): boolean {
  const a = room.match(/(\d+)\s*AD/i);
  if (!a) return /CHD/i.test(room); // an unknown way of writing: kept only if it names children
  const bands: [number, number][] = [];
  for (const m of room.matchAll(/(\d+)\s*CHD((?:\(\d+-\d+\))*)/gi)) {
    const found = [...m[2].matchAll(/\((\d+)-(\d+)\)/g)].map((x) => [+x[1], +x[2]] as [number, number]);
    for (let i = 0; i < +m[1]; i++) bands.push(found[i] ?? found[found.length - 1] ?? [0, 17]);
  }
  for (const m of room.matchAll(/(\d+)\s*INF/gi)) for (let i = 0; i < +m[1]; i++) bands.push([0, 2]);
  let adultPlaces = +a[1];
  if (adultPlaces + bands.length !== adults + ages.length) return false;
  const used = bands.map(() => false);
  // adults (never in a child place) take adult places; the children are placed one after the other
  adultPlaces -= adults;
  if (adultPlaces < 0) return false;
  const place = (i: number, free: number): boolean => {
    if (i === ages.length) return true;
    for (let j = 0; j < bands.length; j++) {
      if (!used[j] && ages[i] >= bands[j][0] && ages[i] <= bands[j][1]) {
        used[j] = true;
        if (place(i + 1, free)) return true;
        used[j] = false;
      }
    }
    return free > 0 && place(i + 1, free - 1);
  };
  return place(0, adultPlaces);
}

// Groups the rows by hotel (cheapest first). With children only the rooms that include them are kept.
function buildHotels(rows: ParsedRow[], adults: number, ages: number[]): Hotel[] {
  const byHotel = new Map<number, Hotel>();
  for (const r of rows) {
    if (ages.length > 0 && !roomFits(r.offer.room, adults, ages)) continue;
    let h = byHotel.get(r.key);
    if (!h) {
      h = { key: r.key, name: r.name, stars: r.stars, resort: r.resort, website: r.website, offers: [], from: r.offer.price, image: null };
      byHotel.set(r.key, h);
    }
    const same = h.offers.find((o) => o.meal.toLowerCase() === r.offer.meal.toLowerCase() && o.room === r.offer.room);
    if (!same) h.offers.push(r.offer);
    else if (r.offer.price < same.price) Object.assign(same, r.offer);
  }
  const hotels = [...byHotel.values()];
  for (const h of hotels) {
    h.offers.sort((a, c) => a.price - c.price);
    h.from = h.offers[0].price;
  }
  return hotels.sort((a, c) => a.from - c.from);
}

// ---------- hotel photos ----------
// The hotels' own websites are the source. Every candidate picture is measured and only wide, large, photo-like ones are kept
// (small banners, logos, tall pictures and PNG graphics are dropped). The agent can still hide, replace or add pictures in the Agent panel.
const publicUrl = (path: string) => `${SB}/storage/v1/object/public/site-photos/${path}`;

const NOT_A_PHOTO = /logo|icon|flag|sprite|\/lang\/|whatsapp|phone|avatar|pattern|placeholder|loading|blank|favicon|badge|award|rating|tripadvisor|payment|visa|mastercard|button|arrow|social|facebook|instagram|youtube|\/flags?\/|banner-?ad|campaign|kampanya|promo|popup|offer|newsletter|reklam|sticker|qr|app-?store|google-?play|thumb|small|mini|-\d{2,3}x\d{2,3}\./i;
const LOOKS_MAIN = /slider|slide|hero|cover|main|home|big|large|[-_]lg|full|gallery|galeri|hotel|resort|pool|havuz|beach|plaj|exterior|panorama|aerial|room|oda|restaurant|garden/i;

function dims(b: Uint8Array): { w: number; h: number } | null {
  if (b.length < 32) return null;
  if (b[0] === 0x89 && b[1] === 0x50) return { w: ((b[16] << 24) | (b[17] << 16) | (b[18] << 8) | b[19]) >>> 0, h: ((b[20] << 24) | (b[21] << 16) | (b[22] << 8) | b[23]) >>> 0 };
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length - 9) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7) || m === 0xff) { i += m === 0xff ? 1 : 2; continue; }
      const len = (b[i + 2] << 8) | b[i + 3];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8] };
      i += 2 + len;
    }
    return null;
  }
  if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45) {
    const kind = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (kind === "VP8 ") return { w: (b[26] | (b[27] << 8)) & 0x3fff, h: (b[28] | (b[29] << 8)) & 0x3fff };
    if (kind === "VP8L") return { w: 1 + (((b[22] & 0x3f) << 8) | b[21]), h: 1 + (((b[24] & 0xf) << 10) | (b[23] << 2) | ((b[22] & 0xc0) >> 6)) };
    if (kind === "VP8X") return { w: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), h: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
  }
  return null;
}

function urlsIn(html: string, base: string): string[] {
  const raw: string[] = [];
  for (const m of html.matchAll(/<meta[^>]+>/gi)) {
    if (/property=["']og:image|name=["']twitter:image|itemprop=["']image/i.test(m[0])) {
      const c = m[0].match(/content=["']([^"']+)["']/i)?.[1];
      if (c) raw.push(c);
    }
  }
  for (const m of html.matchAll(/<(?:img|source|a)[^>]+(?:data-src|data-lazy-src|data-original|data-full|data-large|src|srcset|href)=["']([^"'\s,]+)/gi)) raw.push(m[1]);
  for (const m of html.matchAll(/url\(\s*["']?([^"')]+\.(?:jpe?g|webp|png))/gi)) raw.push(m[1]);
  // pictures named inside scripts / JSON (often with escaped slashes)
  for (const m of html.matchAll(/["'](https?:)?(?:\\?\/){1,2}[^"'\s<>]+?\.(?:jpe?g|webp)(?:\?[^"'\s<>]*)?["']/gi)) raw.push(m[0].slice(1, -1));
  const urls: string[] = [];
  for (const u of raw) {
    let fixed = u.trim().replaceAll("&amp;", "&").replaceAll("\\", "/");
    // a Next.js image proxy ("/_next/image?url=<original>&w=..."): ask for the original file
    const nx = fixed.match(/\/_next\/image\?(?:[^"']*&)?url=([^&]+)/i);
    if (nx) {
      try {
        fixed = decodeURIComponent(nx[1]);
      } catch {
        /* keep */
      }
    }
    if (!/\.(jpe?g|webp|png)(\?|&|$)/i.test(fixed) || NOT_A_PHOTO.test(fixed)) continue;
    try {
      const abs = new URL(fixed.startsWith("//") ? `https:${fixed}` : /^[a-z0-9.-]+\.[a-z]{2,}\//i.test(fixed) ? `https://${fixed}` : fixed, base).toString();
      if (!urls.includes(abs)) urls.push(abs);
    } catch {
      /* not a url */
    }
  }
  return urls;
}

async function page(url: string): Promise<{ html: string; url: string } | null> {
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "text/html", "accept-language": "en" }, redirect: "follow", signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    return { html: (await r.text()).slice(0, 700_000), url: r.url };
  } catch {
    return null;
  }
}

async function findPhotos(h: { hotel_key: number; website: string }): Promise<string[]> {
  const home = await page(h.website);
  if (!home) return [];
  let cands = urlsIn(home.html, home.url);
  // a gallery page of the same site usually holds the best pictures
  const gal = [...home.html.matchAll(/<a[^>]+href=["']([^"'#]+)["']/gi)]
    .map((m) => m[1])
    .find((u) => /gallery|galeri|photo|foto|media/i.test(u) && !/\.(pdf|jpe?g|png|webp)$/i.test(u));
  if (gal) {
    try {
      const g = await page(new URL(gal.replaceAll("&amp;", "&"), home.url).toString());
      if (g) cands = [...cands, ...urlsIn(g.html, g.url)];
    } catch {
      /* no gallery page */
    }
  }
  cands = [...new Set(cands)];
  cands.sort((a, b) => Number(LOOKS_MAIN.test(b)) - Number(LOOKS_MAIN.test(a)));
  cands = cands.slice(0, 40);

  type Got = { buf: Uint8Array; type: string; w: number; h: number; score: number };
  const got: Got[] = [];
  let next = 0;
  let relaxed = false; // second pass for sites whose pictures are smaller
  const worker = async () => {
    while (next < cands.length && got.length < 8) {
      const u = cands[next++];
      try {
        const img = await fetch(u, { headers: { "user-agent": UA, referer: home.url }, signal: AbortSignal.timeout(9000) });
        const type = img.headers.get("content-type") ?? "";
        if (!img.ok || !type.startsWith("image/")) continue;
        const buf = new Uint8Array(await img.arrayBuffer());
        if (buf.length < (relaxed ? 35_000 : 70_000) || buf.length > 7_000_000) continue;
        const d = dims(buf);
        if (!d || d.w < (relaxed ? 640 : 900) || d.h < (relaxed ? 400 : 520)) continue;
        const ratio = d.w / d.h;
        if (ratio < (relaxed ? 1.2 : 1.25) || ratio > (relaxed ? 2.9 : 2.1)) continue; // tall pictures and thin banners are not hotel views
        const png = /png/.test(type);
        const score = Math.min(d.w, 2400) / 2400 * 40 + (ratio >= 1.4 && ratio <= 1.8 ? 20 : 8) + (png ? -30 : 0) + (LOOKS_MAIN.test(u) ? 10 : 0) + Math.min(buf.length / 1_000_000, 1) * 10;
        got.push({ buf, type, w: d.w, h: d.h, score });
      } catch {
        /* next */
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (got.length === 0) {
    relaxed = true;
    next = 0;
    await Promise.all([worker(), worker(), worker(), worker()]);
  }

  got.sort((a, b) => b.score - a.score);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const g of got) {
    const sig = `${g.w}x${g.h}:${g.buf.length}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    if (out.length >= 6) break;
    const ext = g.type.includes("png") ? "png" : g.type.includes("webp") ? "webp" : "jpg";
    const path = `sava/${h.hotel_key}-${out.length + 1}.${ext}`;
    const up = await fetch(`${SB}/storage/v1/object/site-photos/${path}`, {
      method: "POST",
      headers: { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": g.type, "x-upsert": "true" },
      body: g.buf as unknown as BodyInit,
    });
    if (up.ok) out.push(publicUrl(path));
  }
  return out;
}

type Row = { hotel_key: number; photos: string[]; hidden: boolean; curated: boolean; tried_at: string | null };

async function fillPhotos(hotels: { key: number; name: string; resort: string; website: string }[]) {
  if (hotels.length === 0) return {} as Record<number, string[]>;
  const keys = hotels.map((h) => h.key).join(",");
  const have: Row[] = await (await rest(`sava_hotels?hotel_key=in.(${keys})&select=hotel_key,photos,hidden,curated,tried_at`)).json();
  const known = new Map(have.map((r) => [r.hotel_key, r]));
  const fresh = hotels.filter((h) => !known.has(h.key));
  if (fresh.length) {
    await rest("sava_hotels?on_conflict=hotel_key", {
      method: "POST",
      headers: { prefer: "resolution=ignore-duplicates" },
      body: JSON.stringify(fresh.map((h) => ({ hotel_key: h.key, name: h.name, resort: h.resort, website: h.website }))),
    });
  }
  const weekAgo = Date.now() - 7 * 86_400_000;
  const todo = hotels
    .filter((h) => {
      const r = known.get(h.key);
      if (r && (r.curated || r.hidden || r.photos.length > 0)) return false;
      return !r || !r.tried_at || new Date(r.tried_at).getTime() < weekAgo;
    })
    .filter((h) => /^https?:\/\//.test(h.website))
    .slice(0, 12);

  // The photos are found in the background; they show on the next search.
  const work = (async () => {
    let at = 0;
    const lane = async () => {
      while (at < todo.length) {
        const h = todo[at++];
        const photos = await findPhotos({ hotel_key: h.key, website: h.website });
        await rest(`sava_hotels?hotel_key=eq.${h.key}`, { method: "PATCH", body: JSON.stringify({ photos, tried_at: new Date().toISOString() }) });
      }
    };
    await Promise.all([lane(), lane(), lane()]);
  })();
  // deno-lint-ignore no-explicit-any
  (globalThis as any).EdgeRuntime?.waitUntil?.(work);

  const out: Record<number, string[]> = {};
  for (const r of have) if (!r.hidden && r.photos.length > 0) out[r.hotel_key] = r.photos;
  return out;
}

// The list of hotels of one search, with their photos (shared by "search" and "first").
async function searchPayload(dest: string, date: string, nights: number, adults: number, ages: number[]) {
  const rows = await searchOffers(dest, date, nights, adults, ages);
  const hotels = buildHotels(rows, adults, ages);
  const images = await fillPhotos(hotels.map((h) => ({ key: h.key, name: h.name, resort: h.resort, website: h.website })));
  return {
    count: hotels.length,
    hotels: hotels.map((h) => ({
      key: h.key,
      name: h.name,
      stars: h.stars,
      resort: h.resort,
      from: h.from,
      image: images[h.key]?.[0] ?? null,
      photos: images[h.key] ?? [],
      offers: h.offers.slice(0, 60),
    })),
  };
}

// ---------- the best hotels: the cheapest price of each over the whole season ----------
// The hotels the agency shows first, in this order (the first 8 are the chosen ones, the rest only fill a gap when a chosen hotel
// has no free offer at all). Every night of 6 to 8 is looked at, on every departure date; the cheapest offer of each hotel is kept.
const POOL: Record<string, RegExp[]> = {
  antalya: [
    /lago hotel/, /mylome/, /rixos premium belek/, /phaselis/, /rubi platinum spa/, /swandor kemer/, /alibey resort sorgun/, /sueno hotels deluxe belek/,
    /rixos sungate/, /swandor topkapi/, /lykia world/, /sueno hotels golf belek/, /club prive by rixos belek/, /rixos the land of legends theme/,
  ],
};
const CHOSEN = 8;
const plain = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// One chosen hotel: every departure window of the season, nights 6 to 8, the cheapest offer is kept (and saved at once).
async function refreshOne(sc: string, place: string, hotelKey: number, ord: number): Promise<boolean> {
  const dates = await datesFor(sc);
  if (dates.length === 0) return false;
  const last = Date.parse(dates[dates.length - 1]);
  const windows: [string, string][] = [];
  for (let t = Date.parse(dates[0]); t <= last; t += 30 * 86_400_000) windows.push([isoOf(new Date(t)), isoOf(new Date(Math.min(t + 29 * 86_400_000, last)))]);

  let best: ParsedRow | null = null;
  const jobs = windows.flatMap(([beg, end]) => DEST[sc].tours.map((tour) => ({ beg, end, tour })));
  for (const j of jobs) {
    const q = `${PRICES(DEST[sc].town, DEST[sc].state, j.tour, j.beg, 6, 2, [], j.end, 8)}&HOTELS_ANY=0&HOTELS=${hotelKey}&PARTITION_PRICE=229`;
    for (const r of await allPages(q, 3)) {
      if (!best || r.offer.price < best.offer.price || (r.offer.price === best.offer.price && r.checkin < best.checkin)) best = r;
    }
    await new Promise((res) => setTimeout(res, 1500)); // slowly: this background work must never use up Sava's limit for the visitors
  }

  const found = best as ParsedRow | null;
  if (!found) {
    await rest(`sava_best?scope=eq.${encodeURIComponent(sc)}&hotel_key=eq.${hotelKey}`, { method: "DELETE" }); // nothing is free any more
    return false;
  }
  const row = {
    scope: sc, hotel_key: found.key, ord, name: found.name, stars: found.stars, resort: found.resort, date: found.checkin, nights: found.nights, price: Math.round(found.offer.price),
    room: found.offer.room, meal: found.offer.meal, tour: found.offer.tour, time: found.offer.time, availability: found.offer.availability, seats: found.offer.seats, updated_at: new Date().toISOString(),
  };
  const up = await rest("sava_best?on_conflict=scope,hotel_key", { method: "POST", headers: { prefer: "resolution=merge-duplicates" }, body: JSON.stringify([row]) });
  if (!up.ok) console.error("sava_best upsert", up.status, await up.text());
  await fillPhotos([{ key: found.key, name: found.name, resort: found.resort, website: found.website }]);
  return up.ok;
}

// The hotels of the pool that exist at Sava, in the order the agency wants them.
async function poolOf(place: string): Promise<{ key: number; ord: number }[]> {
  const pats = POOL[place] ?? [];
  const known: { hotel_key: number; name: string }[] = await (await rest("sava_hotels?select=hotel_key,name")).json();
  const pool: { key: number; ord: number }[] = [];
  pats.forEach((re, ord) => {
    const h = known.find((x) => re.test(plain(x.name)));
    if (h) pool.push({ key: h.hotel_key, ord });
  });
  return pool;
}

// Every hotel one after the other (the first ones first), until the chosen ones are covered.
async function refreshBest(sc: string, place: string) {
  for (const p of await poolOf(place)) {
    try {
      await refreshOne(sc, place, p.key, p.ord);
    } catch (e) {
      console.error("refreshOne", sc, p.key, String(e));
      if (isCaptcha(e)) return; // Sava asks for a pause: nothing more is read now
    }
  }
}

async function bestPayload(sc: string, place: string) {
  type B = { hotel_key: number; ord: number; name: string; stars: number; resort: string; date: string; nights: number; price: number; room: string; meal: string; tour: string; time: string; availability: string; seats: string; updated_at: string };
  const rows: B[] = await (await rest(`sava_best?scope=eq.${encodeURIComponent(sc)}&order=ord.asc`)).json();
  const stale = rows.length === 0 || Date.parse(rows[0].updated_at) < Date.now() - 12 * 3_600_000;
  if (POOL[place] && stale && (await limit(`sava-b:${sc}`, 1, 6 * 3600))) {
    // deno-lint-ignore no-explicit-any
    (globalThis as any).EdgeRuntime?.waitUntil?.(refreshBest(sc, place).catch((e) => console.error("refreshBest", String(e))));
  }
  const pick = rows.filter((r) => r.ord < CHOSEN).concat(rows.filter((r) => r.ord >= CHOSEN)).slice(0, CHOSEN);
  const keys = pick.map((r) => r.hotel_key).join(",");
  const ph: { hotel_key: number; photos: string[]; hidden: boolean }[] = keys ? await (await rest(`sava_hotels?hotel_key=in.(${keys})&select=hotel_key,photos,hidden`)).json() : [];
  const photos = new Map(ph.filter((x) => !x.hidden).map((x) => [x.hotel_key, x.photos]));
  return pick.map((r) => ({
    key: r.hotel_key, name: r.name, stars: r.stars, resort: r.resort, from: r.price, date: r.date, nights: r.nights,
    image: photos.get(r.hotel_key)?.[0] ?? null, photos: photos.get(r.hotel_key) ?? [],
    offers: [{ meal: r.meal, room: r.room, price: r.price, tour: r.tour, time: r.time, availability: r.availability, seats: r.seats }],
  }));
}

// The first search of a departure town (2 adults, 6 nights). The first date that has hotels is remembered, so the next visitors do not
// ask Sava for the empty dates again.
async function firstPayload(dest: string) {
  const memo = await dbGet<{ date: string }>(`first:${dest}`);
  const dates = await datesFor(dest);
  const head = dates.slice(0, 4);
  const order = memo && memo.age < 6 * 3_600_000 && dates.includes(memo.v.date) ? [memo.v.date, ...head.filter((d) => d !== memo.v.date)] : head;
  for (const date of order) {
    const p = await searchPayload(dest, date, FIXED_NIGHTS, 2, []);
    if (p.count > 0) {
      if (!memo || memo.v.date !== date) await dbSet(`first:${dest}`, { date });
      return { date, ...p };
    }
  }
  return null;
}

// ---------- request handler ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  const place = String(b.dest ?? "");
  const from = String(b.from ?? "pr");
  const dest = `${from}:${place}`; // the scope of the search
  if (!DEST[dest]) return json({ ok: false, error: "bad_dest" }, 400);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const action = String(b.action ?? "");

  try {
    if (action === "dates") {
      if (!(await limit(`sava-d:${ip}`, 60, 600))) return json({ ok: false, error: "rate_limit" }, 429);
      return json({ ok: true, dates: await datesFor(dest) });
    }

    if (action === "best") {
      if (!(await limit(`sava-bb:${ip}`, 60, 600))) return json({ ok: false, error: "rate_limit" }, 429);
      return json({ ok: true, hotels: await bestPayload(dest, place) });
    }

    if (action === "refresh") {
      // one chosen hotel at a time (the page and the schedule call this; nothing private is read)
      if (!(await limit("sava-refresh", 120, 3600))) return json({ ok: false, error: "rate_limit" }, 429);
      const pool = await poolOf(place);
      const p = pool[Math.floor(Number(b.index))];
      if (!p) return json({ ok: true, done: true, total: pool.length });
      const ok = await refreshOne(dest, place, p.key, p.ord);
      return json({ ok: true, done: false, hotel: p.key, saved: ok, total: pool.length });
    }

    if (action === "photos") {
      // fills the pictures of hotels that have none yet, a few at a time (the schedule calls this until nothing is left)
      if (!(await limit("sava-photos", 400, 3600))) return json({ ok: false, error: "rate_limit" }, 429);
      const n = Math.min(Math.max(Math.floor(Number(b.count) || 4), 1), 8);
      const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
      const todo: { hotel_key: number; website: string }[] = await (
        await rest(`sava_hotels?photos=eq.{}&hidden=eq.false&curated=eq.false&website=like.http*&or=(tried_at.is.null,tried_at.lt.${weekAgo})&order=tried_at.asc.nullsfirst&limit=${n}&select=hotel_key,website`)
      ).json();
      let at = 0;
      const lane = async () => {
        while (at < todo.length) {
          const h = todo[at++];
          let photos: string[] = [];
          try {
            photos = await findPhotos({ hotel_key: h.hotel_key, website: h.website });
          } catch (e) {
            console.error("findPhotos", h.hotel_key, String(e));
          }
          await rest(`sava_hotels?hotel_key=eq.${h.hotel_key}`, { method: "PATCH", body: JSON.stringify({ photos, tried_at: new Date().toISOString() }) });
        }
      };
      await Promise.all([lane(), lane()]);
      const left = await (await rest(`sava_hotels?photos=eq.{}&hidden=eq.false&curated=eq.false&website=like.http*&or=(tried_at.is.null,tried_at.lt.${weekAgo})&select=hotel_key&limit=1`)).json();
      return json({ ok: true, did: todo.length, more: left.length > 0 });
    }

    if (action === "warm") {
      // keeps the first search of every departure town ready (the schedule calls this every few minutes; it never asks while Sava asks for a pause)
      if (!(await limit("sava-warm", 30, 3600))) return json({ ok: false, error: "rate_limit" }, 429);
      if (await isBlocked()) return json({ ok: true, skipped: "paused", retry: waitSeconds() });
      let pick: string | null = null;
      let oldest = -1;
      for (const sc of Object.keys(DEST).filter((x) => x.endsWith(":antalya"))) {
        const memo = await dbGet<{ date: string }>(`first:${sc}`);
        const db = memo ? await dbGet<unknown>(`s:${sc}:${memo.v.date}:${FIXED_NIGHTS}:2:`) : null;
        const age = db ? db.age : Number.MAX_SAFE_INTEGER;
        if (age > oldest) {
          oldest = age;
          pick = sc;
        }
      }
      if (!pick || oldest < 15 * 60_000) return json({ ok: true, skipped: "fresh" });
      const f = await firstPayload(pick);
      return json({ ok: true, warmed: pick, date: f?.date ?? null, count: f?.count ?? 0 });
    }

    if (action === "first") {
      if (!(await limit(`sava-f:${ip}`, 20, 600))) return json({ ok: false, error: "rate_limit" }, 429);
      const f = await firstPayload(dest);
      if (f) return json({ ok: true, nights: FIXED_NIGHTS, nightsList: [FIXED_NIGHTS], ...f });
      return json({ ok: true, date: null, nights: 0, nightsList: [], count: 0, hotels: [] });
    }

    const date = String(b.date ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ ok: false, error: "bad_date" }, 400);

    if (action === "nights") {
      if (!(await limit(`sava-n:${ip}`, 80, 600))) return json({ ok: false, error: "rate_limit" }, 429);
      return json({ ok: true, nights: [FIXED_NIGHTS] });
    }

    if (action === "search") {
      if (!(await limit(`sava-s:${ip}`, 30, 600))) return json({ ok: false, error: "rate_limit" }, 429);
      const nights = Math.floor(Number(b.nights));
      const adults = Math.floor(Number(b.adults));
      const ages = Array.isArray(b.children) ? (b.children as unknown[]).map((a) => Math.floor(Number(a))) : [];
      if (!(nights >= 1 && nights <= 21) || !(adults >= 1 && adults <= 6) || ages.length > 4 || ages.some((a) => !(a >= 0 && a <= 17))) {
        return json({ ok: false, error: "bad_input" }, 400);
      }
      return json({ ok: true, ...(await searchPayload(dest, date, nights, adults, ages)) });
    }
    if (action === "hotel") {
      if (!(await limit(`sava-h:${ip}`, 60, 600))) return json({ ok: false, error: "rate_limit" }, 429);
      const nights = Math.floor(Number(b.nights));
      const adults = Math.floor(Number(b.adults));
      const key = Math.floor(Number(b.hotelKey));
      const ages = Array.isArray(b.children) ? (b.children as unknown[]).map((a) => Math.floor(Number(a))) : [];
      if (!(nights >= 1 && nights <= 21) || !(adults >= 1 && adults <= 6) || ages.length > 4 || ages.some((a) => !(a >= 0 && a <= 17)) || !(key > 0)) {
        return json({ ok: false, error: "bad_input" }, 400);
      }
      const hotel = buildHotels(await hotelOffers(dest, date, nights, adults, ages, key), adults, ages).find((h) => h.key === key);
      return json({ ok: true, offers: hotel ? hotel.offers.slice(0, 150) : [] });
    }
    if (action === "request") {
      if (!(await limit(`sava-r:${ip}`, 6, 3600))) return json({ ok: false, error: "rate_limit" }, 429);
      const nights = Math.floor(Number(b.nights));
      const adults = Math.floor(Number(b.adults));
      const ages = Array.isArray(b.children) ? (b.children as unknown[]).map((a) => Math.floor(Number(a))) : [];
      if (!(nights >= 1 && nights <= 21) || !(adults >= 1 && adults <= 6) || ages.length > 4 || ages.some((a) => !(a >= 0 && a <= 17))) {
        return json({ ok: false, error: "bad_input" }, 400);
      }
      const lead = (b.lead ?? {}) as { name?: string; phone?: string; email?: string | null };
      const name = String(lead.name ?? "").trim();
      const phone = String(lead.phone ?? "").trim();
      const email = lead.email ? String(lead.email).trim() : "";
      if (name.length < 2 || name.length > 80 || !/^\+?[0-9 ()\-]{6,20}$/.test(phone) || (email && (email.length > 120 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)))) {
        return json({ ok: false, error: "bad_lead" }, 400);
      }
      const list = Array.isArray(b.travellers) ? (b.travellers as Record<string, unknown>[]) : [];
      if (list.length !== adults + ages.length) return json({ ok: false, error: "bad_travellers" }, 400);
      const travellers = [];
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const firstName = String(p.firstName ?? "").trim();
        const lastName = String(p.lastName ?? "").trim();
        const birthDate = String(p.birthDate ?? "");
        const passportNumber = String(p.passportNumber ?? "").trim().toUpperCase();
        const passportCountry = String(p.passportCountry ?? "").trim().toUpperCase();
        if (!firstName || !lastName || firstName.length > 40 || lastName.length > 40 || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || !/^[A-Z0-9]{5,20}$/.test(passportNumber) || passportCountry.length < 2 || passportCountry.length > 40) {
          return json({ ok: false, error: "bad_traveller", index: i }, 400);
        }
        travellers.push({ type: i < adults ? "ADL" : "CHD", firstName, lastName, birthDate, passportNumber, passportCountry });
      }
      const notes = String(b.notes ?? "").trim().slice(0, 500);

      // The price is taken again from Sava, never from the visitor's browser.
      const rows = await hotelOffers(dest, date, nights, adults, ages, Math.floor(Number(b.hotelKey)), true);
      const hotel = buildHotels(rows, adults, ages).find((h) => h.key === Number(b.hotelKey));
      const offer = hotel?.offers.find((o) => o.meal.toLowerCase() === fixMeal(String(b.meal ?? "")).toLowerCase() && o.room === String(b.room ?? ""));
      if (!hotel || !offer) return json({ ok: false, error: "offer_gone" }, 409);
      if (Number(b.price) !== offer.price) return json({ ok: false, error: "price_changed", price: offer.price }, 409);

      // A partner agency is logged in: the request is theirs (same price as every customer, no commission).
      let agencyId: string | null = null;
      const token = String(b.partnerToken ?? "");
      if (token) {
        const who = await fetch(`${SB}/rest/v1/rpc/my_agency`, { method: "POST", headers: { apikey: KEY, authorization: `Bearer ${token}`, "content-type": "application/json" }, body: "{}" });
        const agency = who.ok ? ((await who.json()) as { id?: string } | null) : null;
        if (!agency?.id) return json({ ok: false, error: "not_partner" }, 403);
        agencyId = agency.id;
      }

      const ins = await rest("sava_requests", {
        method: "POST",
        headers: { prefer: "return=representation" },
        body: JSON.stringify({
          lang: b.lang === "en" ? "en" : "sq",
          agency_id: agencyId,
          dest: place,
          hotel_key: hotel.key,
          hotel_name: hotel.name,
          stars: hotel.stars,
          resort: hotel.resort,
          board: offer.meal,
          room: offer.room,
          price_eur: offer.price,
          stay: { from, departure: date, nights, adults, childAges: ages, travellers: adults + ages.length, tour: offer.tour, time: offer.time },
          lead: { name, phone, email: email || null },
          travellers,
          notes: notes || null,
        }),
      });
      if (!ins.ok) {
        console.error("sava request insert", ins.status, await ins.text());
        return json({ ok: false, error: "save_failed" }, 500);
      }
      const saved = (await ins.json()) as { ref: string }[];
      return json({ ok: true, ref: saved[0]?.ref, price: offer.price });
    }

    return json({ ok: false, error: "bad_action" }, 400);
  } catch (e) {
    console.error("sava-search", String(e));
    if (isCaptcha(e)) return json({ ok: false, error: "busy", retry: waitSeconds() }, 503); // the page waits a little and asks again by itself
    return json({ ok: false, error: "upstream" }, 502);
  }
});
