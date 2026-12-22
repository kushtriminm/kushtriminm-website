// sava-search: reads the Sava Tours (SAMO) search for visitors of kushtriminm.com.
// Departure is always Prishtina. Destinations: Antalya, Bodrum. Prices are the ones shown to customers (our commission is inside).
// Actions (POST JSON): "dates" {dest} | "nights" {dest, date} | "search" {dest, date, nights, adults, children: [ages]}.
// Hotel photos: the hotel website's main picture is copied once into the public bucket "site-photos" (folder sava/).

const BASE = "https://b2b.savatours.com/search_tour";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";
const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FROM = 1782; // Prishtina
const STATE = 6; // Turkey

const DEST: Record<string, { tours: number[] }> = {
  antalya: { tours: [248, 244] },
  bodrum: { tours: [212] },
};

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
  const v = await make();
  cache.set(key, { t: Date.now(), v });
  if (cache.size > 200) cache.delete(cache.keys().next().value as string);
  return v;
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

async function samo(query: string): Promise<string> {
  const cookie = await session();
  const r = await fetch(`${BASE}?${query}`, {
    headers: { "user-agent": UA, cookie, "x-requested-with": "XMLHttpRequest", accept: "*/*", referer: BASE },
    signal: AbortSignal.timeout(25_000),
  });
  if (!r.ok) throw new Error(`sava_${r.status}`);
  return await r.text();
}

const ymd = (iso: string) => iso.replaceAll("-", "");
const isoOf = (d: Date) => d.toISOString().slice(0, 10);

// ---------- dates (calendar of departures) ----------
async function datesFor(dest: string): Promise<string[]> {
  return cached(`dates:${dest}`, 30 * 60_000, async () => {
    const set = new Set<string>();
    for (const tour of DEST[dest].tours) {
      const r = await fetch(`${BASE}?TOWNFROMINC=${FROM}&STATEINC=${STATE}&TOURINC=${tour}`, { headers: { "user-agent": UA, accept: "text/html" }, signal: AbortSignal.timeout(25_000) });
      const html = await r.text();
      const m = html.match(/data-calendar='\{"valid":"(\d+)","start":"(\d{2})\.(\d{2})\.(\d{4})"/);
      if (!m) continue;
      const start = Date.UTC(+m[4], +m[3] - 1, +m[2]);
      [...m[1]].forEach((c, i) => {
        if (c !== "0") set.add(isoOf(new Date(start + i * 86_400_000)));
      });
    }
    return [...set].sort();
  });
}

// ---------- nights that are sold for a date ----------
async function nightsFor(dest: string, date: string): Promise<number[]> {
  return cached(`nights:${dest}:${date}`, 30 * 60_000, async () => {
    const set = new Set<number>();
    for (const tour of DEST[dest].tours) {
      const js = await samo(`samo_action=CHECKIN_BEG&TOWNFROMINC=${FROM}&STATEINC=${STATE}&TOURINC=${tour}&CHECKIN_BEG=${ymd(date)}`);
      const part = js.split("NIGHTS_FROM")[1]?.split("addOptions")[1]?.split("]")[0] ?? "";
      for (const m of part.matchAll(/inc: '(\d+)'/g)) set.add(+m[1]);
    }
    return [...set].sort((a, b) => a - b);
  });
}

// ---------- the offers ----------
type Offer = { meal: string; room: string; price: number; tour: string; time: string; availability: string; seats: string };
type Hotel = { key: number; name: string; stars: number; resort: string; website: string; offers: Offer[]; from: number; image: string | null };

const clean = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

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

function parseRows(js: string): { key: number; name: string; stars: number; resort: string; website: string; offer: Offer }[] {
  const html = htmlOfResponse(js);
  const rows = html.split(/(?=<tr class="[^"]*price_info)/).slice(1);
  const out = [];
  for (const r of rows) {
    const key = +(r.match(/hotelKey-(\d+)/)?.[1] ?? 0);
    const price = +(r.match(/data-cat-price="(\d+(?:\.\d+)?)"/)?.[1] ?? 0);
    const h = r.match(/<td class="link-hotel">[\s\S]*?<a href = "([^"]*)"[^>]*>([^<]+)<\/a>\s*\(([^)]*)\)/);
    const code = r.match(/hotel_availability_(\w)/)?.[1] ?? ""; // R = on request, N = no rooms, (other) = available
    const noRooms = code === "N";
    if (!key || !price || !h || noRooms) continue;
    const name = clean(h[2]);
    const after = r.slice(r.lastIndexOf("<td", r.indexOf('class="link-hotel"')));
    const cells = [...after.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    // after the hotel cell: availability, meal, room
    const meal = clean(cells[2] ?? "");
    const room = clean(cells[3] ?? "");
    out.push({
      key,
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
        seats: r.match(/fr_place_r (\w)/)?.[1] ?? "", // "F" few seats left
      },
    });
  }
  return out;
}

async function searchOffers(dest: string, date: string, nights: number, adults: number, ages: number[]) {
  const k = `s:${dest}:${date}:${nights}:${adults}:${ages.join(",")}`;
  return cached(k, 10 * 60_000, async () => {
    const all: ReturnType<typeof parseRows> = [];
    await Promise.all(
      DEST[dest].tours.flatMap((tour) =>
        [1, 2].map(async (page) => {
          const age = ages.map((a, i) => `&AGE${i + 1}=${a}`).join("");
          const q =
            `samo_action=PRICES&TOWNFROMINC=${FROM}&STATEINC=${STATE}&TOURINC=${tour}&CHECKIN_BEG=${ymd(date)}&NIGHTS_FROM=${nights}` +
            `&CHECKIN_END=${ymd(date)}&NIGHTS_TILL=${nights}&ADULT=${adults}&CURRENCY=3&CHILD=${ages.length}${age}` +
            `&TOWNS_ANY=1&TOWNS=&STARS_ANY=1&STARS=&hotelsearch=0&HOTELS_ANY=1&HOTELS=&MEALS_ANY=1&MEALS=&ROOMS_ANY=1&ROOMS=` +
            `&CHILD_IN_BED=0&FREIGHT=0&COMFORTABLE_SEATS=0&FILTER=0&MOMENT_CONFIRM=0&UFILTER=&HOTELTYPES=&PARTITION_PRICE=229&PRICEPAGE=${page}&DYN_SEPARATE=1`;
          try {
            all.push(...parseRows(await samo(q)));
          } catch {
            /* a page that fails is skipped */
          }
        }),
      ),
    );
    return all;
  });
}

// Groups the rows by hotel (cheapest first). With children only the rooms that include them are kept.
function buildHotels(rows: ReturnType<typeof parseRows>, ages: number[]): Hotel[] {
  const byHotel = new Map<number, Hotel>();
  for (const r of rows) {
    if (ages.length > 0 && !/CHD/i.test(r.offer.room)) continue;
    let h = byHotel.get(r.key);
    if (!h) {
      h = { key: r.key, name: r.name, stars: r.stars, resort: r.resort, website: r.website, offers: [], from: r.offer.price, image: null };
      byHotel.set(r.key, h);
    }
    const same = h.offers.find((o) => o.meal === r.offer.meal && o.room === r.offer.room);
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
const publicUrl = (path: string) => `${SB}/storage/v1/object/public/site-photos/${path}`;

const NOT_A_PHOTO = /logo|icon|flag|sprite|\/lang\/|\/(tr|en|de|ru|sq)\.(png|jpg)|whatsapp|phone|avatar|pattern|placeholder|loading|blank|favicon|badge|award|rating|tripadvisor|payment|visa|mastercard|button|arrow|social|facebook|instagram|youtube|\/flags?\//i;
const LOOKS_MAIN = /slider|slide|hero|banner|header|cover|main|home|big|large|[-_]lg|full|gallery|galeri|hotel|resort|pool|havuz|beach|plaj|exterior|panorama|aerial/i;

// Candidate pictures of a hotel page: the share image first (if it is not a logo), then pictures that look like the main ones.
function photoCandidates(html: string, base: string): string[] {
  const raw: string[] = [];
  for (const m of html.matchAll(/<meta[^>]+>/gi)) {
    if (/property=["']og:image|name=["']twitter:image|itemprop=["']image/i.test(m[0])) {
      const c = m[0].match(/content=["']([^"']+)["']/i)?.[1];
      if (c) raw.push(c);
    }
  }
  for (const m of html.matchAll(/<(?:img|source)[^>]+(?:data-src|data-lazy-src|data-original|src|srcset)=["']([^"'\s,]+)/gi)) raw.push(m[1]);
  for (const m of html.matchAll(/url\(\s*["']?([^"')]+\.(?:jpe?g|webp|png))/gi)) raw.push(m[1]);
  const urls: string[] = [];
  for (const u of raw) {
    const fixed = u.trim().replaceAll("&amp;", "&").replaceAll("\\", "/");
    if (!/\.(jpe?g|webp|png)(\?|$)/i.test(fixed) || NOT_A_PHOTO.test(fixed)) continue;
    try {
      const abs = new URL(fixed.startsWith("//") ? `https:${fixed}` : /^[a-z0-9.-]+\.[a-z]{2,}\//i.test(fixed) ? `https://${fixed}` : fixed, base).toString();
      if (!urls.includes(abs)) urls.push(abs);
    } catch {
      /* not a url */
    }
  }
  const rank = (u: string) => (LOOKS_MAIN.test(u) ? 0 : 1);
  return urls.map((u, i) => ({ u, i })).sort((a, b) => rank(a.u) - rank(b.u) || a.i - b.i).map((x) => x.u).slice(0, 6);
}

async function findPhoto(h: { hotel_key: number; website: string }): Promise<string | null> {
  try {
    const page = await fetch(h.website, { headers: { "user-agent": UA, accept: "text/html", "accept-language": "en" }, redirect: "follow", signal: AbortSignal.timeout(8000) });
    if (!page.ok) return null;
    const html = (await page.text()).slice(0, 600_000);
    for (const imgUrl of photoCandidates(html, page.url)) {
      try {
        const img = await fetch(imgUrl, { headers: { "user-agent": UA, referer: page.url }, signal: AbortSignal.timeout(9000) });
        const type = img.headers.get("content-type") ?? "";
        if (!img.ok || !type.startsWith("image/")) continue;
        const buf = new Uint8Array(await img.arrayBuffer());
        if (buf.length < 45_000 || buf.length > 6_000_000) continue; // too small is an icon or a thumbnail
        const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
        const path = `sava/${h.hotel_key}.${ext}`;
        const up = await fetch(`${SB}/storage/v1/object/site-photos/${path}`, {
          method: "POST",
          headers: { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": type, "x-upsert": "true" },
          body: buf,
        });
        if (up.ok) return path;
      } catch {
        /* try the next picture */
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function fillPhotos(hotels: { key: number; name: string; resort: string; website: string }[]) {
  if (hotels.length === 0) return {} as Record<number, string>;
  const keys = hotels.map((h) => h.key).join(",");
  const have: { hotel_key: number; image_path: string | null; tried_at: string | null }[] = await (
    await rest(`sava_hotels?hotel_key=in.(${keys})&select=hotel_key,image_path,tried_at`)
  ).json();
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
      return !r || (!r.image_path && (!r.tried_at || new Date(r.tried_at).getTime() < weekAgo));
    })
    .filter((h) => /^https?:\/\//.test(h.website))
    .slice(0, 16);

  // The photos are found in the background; they show on the next search.
  const work = (async () => {
    await Promise.all(
      todo.map(async (h) => {
        const path = await findPhoto({ hotel_key: h.key, website: h.website });
        await rest(`sava_hotels?hotel_key=eq.${h.key}`, { method: "PATCH", body: JSON.stringify({ image_path: path, tried_at: new Date().toISOString() }) });
      }),
    );
  })();
  // deno-lint-ignore no-explicit-any
  (globalThis as any).EdgeRuntime?.waitUntil?.(work);

  const images: Record<number, string> = {};
  for (const r of have) if (r.image_path) images[r.hotel_key] = publicUrl(r.image_path);
  return images;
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
  const dest = String(b.dest ?? "");
  if (!DEST[dest]) return json({ ok: false, error: "bad_dest" }, 400);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const action = String(b.action ?? "");

  try {
    if (action === "dates") {
      if (!(await limit(`sava-d:${ip}`, 60, 600))) return json({ ok: false, error: "rate_limit" }, 429);
      return json({ ok: true, dates: await datesFor(dest) });
    }

    const date = String(b.date ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ ok: false, error: "bad_date" }, 400);

    if (action === "nights") {
      if (!(await limit(`sava-n:${ip}`, 80, 600))) return json({ ok: false, error: "rate_limit" }, 429);
      return json({ ok: true, nights: await nightsFor(dest, date) });
    }

    if (action === "search") {
      if (!(await limit(`sava-s:${ip}`, 30, 600))) return json({ ok: false, error: "rate_limit" }, 429);
      const nights = Math.floor(Number(b.nights));
      const adults = Math.floor(Number(b.adults));
      const ages = Array.isArray(b.children) ? (b.children as unknown[]).map((a) => Math.floor(Number(a))) : [];
      if (!(nights >= 1 && nights <= 21) || !(adults >= 1 && adults <= 6) || ages.length > 4 || ages.some((a) => !(a >= 0 && a <= 17))) {
        return json({ ok: false, error: "bad_input" }, 400);
      }
      const rows = await searchOffers(dest, date, nights, adults, ages);

      const hotels = buildHotels(rows, ages);

      const images = await fillPhotos(hotels.map((h) => ({ key: h.key, name: h.name, resort: h.resort, website: h.website })));
      return json({
        ok: true,
        count: hotels.length,
        hotels: hotels.map((h) => ({
          key: h.key,
          name: h.name,
          stars: h.stars,
          resort: h.resort,
          from: h.from,
          image: images[h.key] ?? null,
          offers: h.offers.slice(0, 8),
        })),
      });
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
      const rows = await searchOffers(dest, date, nights, adults, ages);
      const hotel = buildHotels(rows, ages).find((h) => h.key === Number(b.hotelKey));
      const offer = hotel?.offers.find((o) => o.meal === String(b.meal ?? "") && o.room === String(b.room ?? ""));
      if (!hotel || !offer) return json({ ok: false, error: "offer_gone" }, 409);
      if (Number(b.price) !== offer.price) return json({ ok: false, error: "price_changed", price: offer.price }, 409);

      const ins = await rest("sava_requests", {
        method: "POST",
        headers: { prefer: "return=representation" },
        body: JSON.stringify({
          lang: b.lang === "en" ? "en" : "sq",
          dest,
          hotel_key: hotel.key,
          hotel_name: hotel.name,
          stars: hotel.stars,
          resort: hotel.resort,
          board: offer.meal,
          room: offer.room,
          price_eur: offer.price,
          stay: { departure: date, nights, adults, childAges: ages, travellers: adults + ages.length, tour: offer.tour, time: offer.time },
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
    return json({ ok: false, error: "upstream" }, 502);
  }
});
