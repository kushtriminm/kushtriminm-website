// Sends notifications to the phones of Klubi members and of gift voucher holders.
// Two callers: the admin panel (signed in as the site admin) and the daily reminder job (shared secret).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const VAPID_PUBLIC =
  "BHRogk2EtGGqYyeMp7M6Jkm5bW5zyZmEFIemYUJ_Mm4hu9GVlwvYZw_QKRtxUKMFB0eWbYL9AndXl5LjofFdEJc";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

type Msg = { title: string; body: string };
type Sub = { endpoint: string; p256dh: string; auth: string; lang: "sq" | "en"; member_id: string; code?: string };
type Progress = { in_card: number; completed: number; expires_at: string | null };

const ORIGIN_OK = /^https:\/\/(www\.)?kushtriminm\.com$|^https:\/\/[a-z0-9-]+\.netlify\.app$|^http:\/\/localhost:\d+$/;

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") ?? "";
  return {
    ...(ORIGIN_OK.test(o) ? { "Access-Control-Allow-Origin": o, Vary: "Origin" } : {}),
    "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...cors(req) },
  });
}

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const money = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

async function progressOf(id: string): Promise<Progress> {
  const { data } = await db.rpc("loyalty_progress", { p_member: id });
  const p = (data ?? {}) as Partial<Progress>;
  return { in_card: p.in_card ?? 0, completed: p.completed ?? 0, expires_at: p.expires_at ?? null };
}

async function subsFor(memberIds: string[] | null): Promise<Sub[]> {
  let q = db.from("push_subscriptions").select("endpoint,p256dh,auth,lang,member_id");
  if (memberIds) q = q.in("member_id", memberIds);
  const { data } = await q.limit(5000);
  return (data ?? []) as Sub[];
}

async function deliver(subs: Sub[], pick: (s: Sub) => Msg & { url: string; tag?: string }) {
  let sent = 0, failed = 0, removed = 0;
  for (let i = 0; i < subs.length; i += 20) {
    await Promise.all(
      subs.slice(i, i + 20).map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify(pick(s)),
            { TTL: 60 * 60 * 24 * 7 },
          );
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) {
            await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
            await db.from("gift_push_subscriptions").delete().eq("endpoint", s.endpoint);
            removed++;
          } else failed++;
        }
      }),
    );
  }
  return { devices: subs.length, sent, failed, removed };
}

// Which members an audience means. Segments are worked out here so the panel cannot send to a wrong list by mistake.
async function audience(kind: string, ids: string[]): Promise<string[] | null> {
  if (kind === "all") return null;
  if (kind === "members") return ids;
  const subs = await subsFor(null);
  const members = [...new Set(subs.map((s) => s.member_id))];
  const { data: rules } = await db.from("loyalty_settings").select("stamps_required").eq("id", 1).maybeSingle();
  const required = rules?.stamps_required ?? 9;
  const out: string[] = [];
  const now = Date.now();
  for (const id of members) {
    const p = await progressOf(id);
    if (kind === "expiring") {
      const days = p.expires_at ? (new Date(p.expires_at).getTime() - now) / 864e5 : -1;
      if (p.in_card > 0 && days > 0 && days <= 30) out.push(id);
    } else if (kind === "one_left") {
      if (p.in_card === required - 1) out.push(id);
    } else if (kind === "no_stamp") {
      if (p.in_card === 0 && p.completed === 0) out.push(id);
    } else if (kind === "inactive") {
      const { data: last } = await db.from("loyalty_stamps").select("created_at").eq("member_id", id)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (last && now - new Date(last.created_at).getTime() > 90 * 864e5) out.push(id);
    }
  }
  return out;
}

async function stampMessage(memberId: string) {
  const [p, { data: rules }, { data: v }] = await Promise.all([
    progressOf(memberId),
    db.from("loyalty_settings").select("stamps_required,voucher_value").eq("id", 1).maybeSingle(),
    db.from("loyalty_vouchers").select("id").eq("member_id", memberId).is("used_at", null)
      .gte("issued_at", new Date(Date.now() - 10 * 60 * 1000).toISOString()).limit(1),
  ]);
  const required = rules?.stamps_required ?? 9;
  const value = money(Number(rules?.voucher_value ?? 25));
  if (v && v.length > 0) {
    return {
      sq: { title: "Urime! 🎉", body: `Karta u plotësua. Vauçeri yt prej €${value} të pret në kartë.` },
      en: { title: "Congratulations! 🎉", body: `Your card is complete. Your €${value} voucher is waiting in your card.` },
    };
  }
  const left = Math.max(required - p.in_card, 0);
  return {
    sq: { title: "Vula e re ✓", body: `Tani ke ${p.in_card} nga ${required} vula. Edhe ${left} për vauçerin €${value}.` },
    en: { title: "New stamp ✓", body: `You now have ${p.in_card} of ${required} stamps. ${left} more for your €${value} voucher.` },
  };
}

// Runs once a day: warns members whose card runs out within a week (once per card).
async function dailyReminders() {
  const subs = await subsFor(null);
  const byMember = new Map<string, Sub[]>();
  for (const s of subs) byMember.set(s.member_id, [...(byMember.get(s.member_id) ?? []), s]);
  const total = { devices: 0, sent: 0, failed: 0, removed: 0 };
  for (const [id, list] of byMember) {
    const p = await progressOf(id);
    if (p.in_card < 1 || !p.expires_at) continue;
    const days = (new Date(p.expires_at).getTime() - Date.now()) / 864e5;
    if (days <= 0 || days > 7) continue;
    const ref = p.expires_at.slice(0, 10);
    const { error } = await db.from("push_log").insert({ member_id: id, kind: "expiry", ref });
    if (error) continue; // already reminded for this card
    const date = new Date(p.expires_at);
    const sq = date.toLocaleDateString("sq-AL", { day: "numeric", month: "long" });
    const en = date.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
    const r = await deliver(list, (s) =>
      s.lang === "en"
        ? { title: "Your card expires soon ⏳", body: `You have ${p.in_card} stamps. Book before ${en} so you do not lose them.`, url: "/klubi/card", tag: "expiry" }
        : { title: "Karta jote skadon së shpejti ⏳", body: `Ke ${p.in_card} vula. Rezervo para ${sq} që të mos i humbësh.`, url: "/klubi/card", tag: "expiry" });
    for (const k of Object.keys(total) as (keyof typeof total)[]) total[k] += r[k];
  }
  return total;
}

// ---- Gift vouchers -------------------------------------------------------------------------------------------

type GiftLeft = { id: string; code: string; amount: number; left: number; expires_at: string };

// Paid vouchers that have not expired and still have money on them.
async function liveVouchers(): Promise<GiftLeft[]> {
  const { data: v } = await db.from("gift_vouchers").select("id,code,amount,expires_at")
    .eq("status", "paid").gt("expires_at", new Date().toISOString()).limit(2000);
  const list = (v ?? []) as { id: string; code: string; amount: number; expires_at: string }[];
  if (list.length === 0) return [];
  const { data: r } = await db.from("gift_redemptions").select("voucher_id,amount").in("voucher_id", list.map((x) => x.id));
  const spent = new Map<string, number>();
  for (const x of (r ?? []) as { voucher_id: string; amount: number }[]) {
    spent.set(x.voucher_id, (spent.get(x.voucher_id) ?? 0) + Number(x.amount));
  }
  return list
    .map((x) => ({ ...x, amount: Number(x.amount), left: Number(x.amount) - (spent.get(x.id) ?? 0) }))
    .filter((x) => x.left > 0);
}

// The phones of these vouchers. member_id holds the voucher id and code the secret link of that voucher.
async function giftSubs(vouchers: GiftLeft[]): Promise<Sub[]> {
  if (vouchers.length === 0) return [];
  const byId = new Map(vouchers.map((x) => [x.id, x]));
  const { data } = await db.from("gift_push_subscriptions").select("endpoint,p256dh,auth,lang,voucher_id")
    .in("voucher_id", [...byId.keys()]).limit(5000);
  return ((data ?? []) as { endpoint: string; p256dh: string; auth: string; lang: "sq" | "en"; voucher_id: string }[])
    .map((x) => ({ endpoint: x.endpoint, p256dh: x.p256dh, auth: x.auth, lang: x.lang, member_id: x.voucher_id, code: byId.get(x.voucher_id)!.code }));
}

// Once per voucher: a reminder when it expires within 30 days and there is still money on it.
async function giftReminders() {
  const total = { devices: 0, sent: 0, failed: 0, removed: 0 };
  const soon = (await liveVouchers()).filter((x) => (new Date(x.expires_at).getTime() - Date.now()) / 864e5 <= 30);
  for (const v of soon) {
    const subs = await giftSubs([v]);
    if (subs.length === 0) continue;
    const { error } = await db.from("gift_push_log").insert({ voucher_id: v.id, kind: "expiry30", ref: v.expires_at.slice(0, 10) });
    if (error) continue; // already reminded
    const date = new Date(v.expires_at);
    const sq = date.toLocaleDateString("sq-AL", { day: "numeric", month: "long", year: "numeric" });
    const en = date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    const left = money(v.left);
    const r = await deliver(subs, (s) =>
      s.lang === "en"
        ? { title: "Your voucher expires soon ⏳", body: `You still have €${left} left. Use it before ${en}. Message us on WhatsApp.`, url: `/gift/${v.code}`, tag: "gift-expiry" }
        : { title: "Voucheri yt skadon së shpejti ⏳", body: `Ke ende €${left}. Përdore para ${sq}. Na shkruaj në WhatsApp.`, url: `/gift/${v.code}`, tag: "gift-expiry" });
    for (const k of Object.keys(total) as (keyof typeof total)[]) total[k] += r[k];
  }
  return total;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "method" }, 405);

  const { data: cfg } = await db.rpc("push_config");
  const priv = (cfg as { vapid_private?: string; cron_secret?: string } | null)?.vapid_private;
  const cronSecret = (cfg as { cron_secret?: string } | null)?.cron_secret ?? "";
  if (!priv) return json(req, { error: "not_configured" }, 500);
  webpush.setVapidDetails("mailto:info@kushtriminm.com", VAPID_PUBLIC, priv);

  // Who is asking?
  const given = req.headers.get("x-cron-secret");
  const isCron = !!given && !!cronSecret && same(given, cronSecret);
  if (!isCron) {
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await db.auth.getUser(token);
    if (!u?.user) return json(req, { error: "unauthorized" }, 401);
    const { data: adm } = await db.from("site_admins").select("user_id").eq("user_id", u.user.id).maybeSingle();
    if (!adm) return json(req, { error: "forbidden" }, 403);
  }

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    return json(req, { error: "bad_json" }, 400);
  }

  if (isCron) {
    const a = await dailyReminders();
    const b = await giftReminders();
    return json(req, { devices: a.devices + b.devices, sent: a.sent + b.sent, failed: a.failed + b.failed, removed: a.removed + b.removed });
  }

  const action = body.action;
  const kind = clean(body.audience, 20) || "all";
  const ids = Array.isArray(body.member_ids) ? body.member_ids.filter((x) => typeof x === "string").slice(0, 500) as string[] : [];
  if (!["all", "members", "expiring", "one_left", "no_stamp", "inactive", "gift_holders"].includes(kind)) {
    return json(req, { error: "bad_audience" }, 400);
  }

  if (action === "stamp") {
    const id = clean(body.member_id, 50);
    const subs = await subsFor([id]);
    if (subs.length === 0) return json(req, { devices: 0, sent: 0, failed: 0, removed: 0 });
    const m = await stampMessage(id);
    return json(req, await deliver(subs, (s) => ({ ...(s.lang === "en" ? m.en : m.sq), url: "/klubi/card", tag: "stamp" })));
  }

  // Voucher holders are a separate list of phones; each one is sent to its own voucher link.
  const gift = kind === "gift_holders";
  const subs = gift ? await giftSubs(await liveVouchers()) : await subsFor(await audience(kind, ids));

  if (action === "preview") {
    return json(req, { devices: subs.length, members: new Set(subs.map((s) => s.member_id)).size });
  }

  if (action === "send") {
    const sqIn = body.sq as Partial<Msg> | undefined;
    const enIn = body.en as Partial<Msg> | undefined;
    const sq = { title: clean(sqIn?.title, 80), body: clean(sqIn?.body, 240) };
    const en = { title: clean(enIn?.title, 80), body: clean(enIn?.body, 240) };
    if (!sq.title || !sq.body) return json(req, { error: "empty" }, 400);
    const url = clean(body.url, 200);
    const safeUrl = url.startsWith("/") && !url.startsWith("//") ? url : "/klubi/card";
    return json(req, await deliver(subs, (s) => ({
      ...(s.lang === "en" && en.title && en.body ? en : sq),
      url: gift && s.code ? `/gift/${s.code}` : safeUrl,
      tag: "news",
    })));
  }

  return json(req, { error: "bad_action" }, 400);
});
