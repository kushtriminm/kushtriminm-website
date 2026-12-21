// Sends an Egypt charter request to ETC and follows it. Only the site admin (Agent panel) can call it.
// Actions: send (re-checks the price, then sends the booking request), refresh (asks ETC for the status), withdraw.
import { createClient } from "npm:@supabase/supabase-js@2";

const BASE = "https://etc.mk/api/v1";
const MARKUP = 0.10;
const ORIGIN = "SKP";
const BOARDS = ["AI", "UAI"];
const AGENCY_EMAIL = "info@kushtriminm.com";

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
type Offer = { rateKey: string; hotelId: string; room?: string; board?: unknown; net: Money; publicPrice?: Money };

async function etc(path: string, body?: unknown, headers: Record<string, string> = {}, method?: string) {
  const key = (Deno.env.get("ETC_API_KEY") ?? "").trim();
  if (!key) throw { code: "not_configured", status: 500 };
  const res = await fetch(BASE + path, {
    method: method ?? (body === undefined ? "GET" : "POST"),
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json", "Content-Type": "application/json", ...headers },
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

function ourPrice(net: Money, pub?: Money): number {
  const netEur = net.amount / 100;
  const price = pub && pub.currency === "EUR" ? Math.round(pub.amount / 100) : Math.ceil(netEur * (1 + MARKUP));
  return Math.max(price, Math.ceil(netEur));
}

const boardCode = (b: unknown) => {
  if (typeof b === "string") return b.toUpperCase();
  if (b && typeof b === "object") for (const k of ["code", "id", "type"]) { const v = (b as Record<string, unknown>)[k]; if (typeof v === "string") return v.toUpperCase(); }
  return "";
};

// What ETC tells us about a booking besides the status: the pro-forma (after it accepts) and its notes.
function extras(b: Record<string, unknown>) {
  const pay = b.payment && typeof b.payment === "object" ? b.payment : null;
  const note = text(b.rejectReason ?? b.infoRequest, 600);
  return { etc_payment: pay, etc_note: note };
}

const text = (v: unknown, max = 300) => (typeof v === "string" ? v.slice(0, max) : v == null ? null : JSON.stringify(v).slice(0, max));

// Maps ETC's own status words to ours.
function ourStatus(etcStatus: string | null): "sent" | "confirmed" | "declined" | "cancelled" {
  const s = (etcStatus ?? "").toLowerCase();
  if (s.includes("confirm")) return "confirmed";
  if (s.includes("declin") || s.includes("reject") || s.includes("refus")) return "declined";
  if (s.includes("cancel") || s.includes("withdraw") || s.includes("expired")) return "cancelled";
  return "sent";
}

type Req = {
  id: string; ref: string; status: string; hotel_id: string; room: string | null; board: string | null; price_eur: number;
  net_amount: number | null; stay: { regionId: string; departure: string; nights: number; rooms: unknown[] }; rate_key: string | null;
  lead: { name: string; phone: string; email: string | null }; travellers: Record<string, string>[]; notes: string | null; etc_booking_id: string | null;
};

// A fresh offer for the same hotel, room and board (used when the old rate key has gone stale).
async function findAgain(r: Req): Promise<Offer | null> {
  let ans: Record<string, unknown> = {};
  for (let i = 0; i < 4; i++) {
    ans = await etc("/packages/availability", { regionId: r.stay.regionId, departure: r.stay.departure, nights: r.stay.nights, origin: ORIGIN, rooms: r.stay.rooms, boards: BOARDS });
    if (ans.complete !== false) break;
    await new Promise((x) => setTimeout(x, Math.min(Number(ans.retryAfterMs) || 1500, 4000)));
  }
  const h = ((ans.hotels ?? []) as { hotelId: string; offers?: Offer[] }[]).find((x) => String(x.hotelId) === r.hotel_id);
  return (h?.offers ?? []).find((o) => o.room === r.room && boardCode(o.board) === r.board) ?? null;
}

async function send(r: Req, acceptPrice: boolean) {
  if (!["new", "failed"].includes(r.status)) return { error: "already_sent" };

  // 1. Is the price still valid? First with the saved key, then with a fresh search.
  let check: Record<string, unknown> | null = null;
  if (r.rate_key) {
    try { check = await etc("/recheck", { rateKey: r.rate_key }); } catch { check = null; }
  }
  if (!check || check.status === "gone") {
    const fresh = await findAgain(r);
    if (!fresh) {
      await db.from("egypt_requests").update({ status: "failed", last_error: "This package is no longer available.", updated_at: new Date().toISOString() }).eq("id", r.id);
      return { error: "gone" };
    }
    check = await etc("/recheck", { rateKey: fresh.rateKey });
    await db.from("egypt_requests").update({ rate_key: fresh.rateKey }).eq("id", r.id);
  }
  if (check.status === "gone") {
    await db.from("egypt_requests").update({ status: "failed", last_error: "This package is no longer available.", updated_at: new Date().toISOString() }).eq("id", r.id);
    return { error: "gone" };
  }

  const offer = check.offer as Offer;
  const newPrice = ourPrice(offer.net, offer.publicPrice);
  const priceMoved = r.net_amount != null && offer.net.amount > r.net_amount;
  if (priceMoved && !acceptPrice) return { error: "price_changed", old_price: r.price_eur, new_price: newPrice };

  // 2. The booking request. The request id is the idempotency key, so pressing the button twice cannot send it twice.
  const parts = r.lead.name.trim().split(/\s+/);
  const first = parts[0] ?? r.lead.name;
  const last = parts.slice(1).join(" ") || first;
  const travellers = r.travellers.map((t) => ({
    type: t.type,
    ...(t.type === "ADL" ? { title: t.title } : {}),
    firstName: t.firstName, lastName: t.lastName, passportCountry: t.passportCountry, birthDate: t.birthDate,
  }));
  const booking = await etc("/bookings", {
    bookingToken: check.bookingToken,
    lead: { firstName: first, lastName: last, phone: r.lead.phone, email: r.lead.email || AGENCY_EMAIL },
    travellers, agencyRef: r.ref, notes: r.notes ?? undefined,
  }, { "Idempotency-Key": r.id });

  const st = text(booking.status, 60);
  await db.from("egypt_requests").update({
    status: ourStatus(st), etc_booking_id: text(booking.id, 100), etc_status: st, ...extras(booking),
    etc_number: text(booking.number ?? booking.confirmation, 100), sent_at: new Date().toISOString(),
    price_eur: priceMoved ? newPrice : r.price_eur, net_amount: offer.net.amount,
    last_error: priceMoved ? `Price changed by ETC. Sent at €${newPrice} (was €${r.price_eur}).` : null, updated_at: new Date().toISOString(),
  }).eq("id", r.id);
  return { ok: true, etc_status: st, etc_number: text(booking.number ?? booking.confirmation, 100) };
}

async function refresh(r: Req) {
  if (!r.etc_booking_id) return { error: "not_sent" };
  const b = await etc(`/bookings/${encodeURIComponent(r.etc_booking_id)}`);
  const st = text(b.status, 60);
  await db.from("egypt_requests").update({
    status: ourStatus(st), etc_status: st, ...extras(b), etc_number: text(b.number ?? b.confirmation, 100) ?? undefined, updated_at: new Date().toISOString(),
  }).eq("id", r.id);
  return { ok: true, etc_status: st, etc_number: text(b.number ?? b.confirmation, 100) };
}

async function withdraw(r: Req) {
  if (!r.etc_booking_id) {
    await db.from("egypt_requests").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", r.id);
    return { ok: true };
  }
  const b = await etc(`/bookings/${encodeURIComponent(r.etc_booking_id)}/cancel`, { reason: "Withdrawn by the agency" });
  const st = text(b.status, 60);
  await db.from("egypt_requests").update({ status: "cancelled", etc_status: st, updated_at: new Date().toISOString() }).eq("id", r.id);
  return { ok: true, etc_status: st };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "method" }, 405);

  // Only the site admin (or the owner secret used for tests).
  const { data: cfg } = await db.rpc("push_config");
  const cronSecret = (cfg as { cron_secret?: string } | null)?.cron_secret ?? "";
  const given = req.headers.get("x-cron-secret");
  const isOwner = !!given && !!cronSecret && same(given, cronSecret);
  if (!isOwner) {
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await db.auth.getUser(token);
    if (!u?.user) return json(req, { error: "unauthorized" }, 401);
    const { data: adm } = await db.from("site_admins").select("user_id").eq("user_id", u.user.id).maybeSingle();
    if (!adm) return json(req, { error: "forbidden" }, 403);
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(req, { error: "bad_json" }, 400); }
  const id = typeof body.id === "string" ? body.id : "";
  const { data: r } = await db.from("egypt_requests").select("*").eq("id", id).maybeSingle();
  if (!r) return json(req, { error: "not_found" }, 404);

  try {
    const action = body.action;
    if (action === "send") return json(req, await send(r as Req, body.accept_price === true));
    if (action === "refresh") return json(req, await refresh(r as Req));
    if (action === "withdraw") return json(req, await withdraw(r as Req));
    return json(req, { error: "bad_action" }, 400);
  } catch (e) {
    const err = e as { code?: string; message?: string; status?: number; details?: unknown };
    console.error("etc-book", err.code, err.message, JSON.stringify(err.details ?? null));
    const msg = `${err.code ?? "error"}: ${err.message ?? ""}`.slice(0, 300);
    if (body.action === "send") await db.from("egypt_requests").update({ status: "failed", last_error: msg, updated_at: new Date().toISOString() }).eq("id", id);
    return json(req, { error: err.code ?? "error", message: err.message ?? null, details: err.details ?? null }, 502);
  }
});
