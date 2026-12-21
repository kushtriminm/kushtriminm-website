// Receives ETC's booking events (accepted, rejected, confirmed, ...). It checks ETC's signature, updates the request in
// the Agent panel and tells the agency (notification + email). Address to give ETC (Settings > API > Webhook):
//   https://zwpgqcdlrjhjtahnsyhw.supabase.co/functions/v1/etc-webhook
// The signing secret ETC shows when the webhook is saved goes into the Edge Function secret ETC_WEBHOOK_SECRET.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function validSignature(header: string, raw: string, secret: string) {
  const parts = Object.fromEntries(header.split(",").map((p) => p.trim().split("=")).filter((p) => p.length === 2)) as Record<string, string>;
  const t = Number(parts.t);
  if (!t || !parts.v1) return false;
  if (Math.abs(Date.now() / 1000 - t) > 300) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = hex(await crypto.subtle.sign("HMAC", key, enc.encode(`${t}.${raw}`)));
  return same(mac, parts.v1);
}

const ourStatus = (s: string) => {
  const x = s.toLowerCase();
  if (x.includes("confirm")) return "confirmed";
  if (x.includes("reject")) return "declined";
  if (x.includes("cancel") || x.includes("expired")) return "cancelled";
  return "sent";
};
const text = (v: unknown, max = 300) => (typeof v === "string" ? v.slice(0, max) : v == null ? null : JSON.stringify(v).slice(0, max));

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const secret = (Deno.env.get("ETC_WEBHOOK_SECRET") ?? "").trim();
  if (!secret) return new Response("not_configured", { status: 503 });

  const raw = await req.text();
  const sig = req.headers.get("etc-signature") ?? "";
  if (!(await validSignature(sig, raw, secret))) return new Response("bad_signature", { status: 401 });

  let ev: { id?: string; type?: string; data?: { booking?: Record<string, unknown> | null } } = {};
  try { ev = JSON.parse(raw); } catch { return new Response("bad_json", { status: 400 }); }
  if (!ev.id || !ev.type) return new Response("bad_event", { status: 400 });
  if (ev.type === "webhook.test") return new Response("ok");

  // The same event can arrive more than once.
  const { error: dup } = await db.from("etc_webhook_events").insert({ id: ev.id });
  if (dup) return new Response("ok");

  const b = ev.data?.booking;
  if (!b || typeof b.id !== "string") return new Response("ok");
  const { data: r } = await db.from("egypt_requests").select("id").eq("etc_booking_id", b.id).maybeSingle();
  if (!r) return new Response("ok"); // a booking that was not made by this website

  const st = text(b.status, 60) ?? "";
  await db.from("egypt_requests").update({
    status: ourStatus(st), etc_status: st,
    etc_number: text(b.number ?? b.confirmation, 100) ?? undefined,
    etc_payment: b.payment && typeof b.payment === "object" ? b.payment : null,
    etc_note: text(b.rejectReason ?? b.infoRequest, 600),
    updated_at: new Date().toISOString(),
  }).eq("id", r.id);

  // Tell the agency (answered quickly; the notification is sent in the background)
  const { data: cfg } = await db.rpc("push_config");
  const cron = (cfg as { cron_secret?: string } | null)?.cron_secret ?? "";
  if (cron) {
    const url = `${Deno.env.get("SUPABASE_URL")}/functions/v1/notify-admin`;
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-cron-secret": cron },
      body: JSON.stringify({ kind: "etc", id: r.id, event: ev.type }),
    }).catch(() => null);
  }
  return new Response("ok");
});
