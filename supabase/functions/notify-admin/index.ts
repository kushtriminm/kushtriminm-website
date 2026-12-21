// Tells the agency when a new request arrives (Egypt request): a notification on every phone / computer where
// the Agent panel has notifications switched on, and an email. Called only by the database (shared secret).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const VAPID_PUBLIC =
  "BHRogk2EtGGqYyeMp7M6Jkm5bW5zyZmEFIemYUJ_Mm4hu9GVlwvYZw_QKRtxUKMFB0eWbYL9AndXl5LjofFdEJc";
const AGENT_URL = "https://kushtriminm.com/agent-ctp0mmf8c0ho";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const day = (d: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}` : d || "");

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const { data: cfg } = await db.rpc("push_config");
  const c = (cfg ?? {}) as { vapid_private?: string; cron_secret?: string };
  const given = req.headers.get("x-cron-secret");
  if (!given || !c.cron_secret || !same(given, c.cron_secret)) return new Response("unauthorized", { status: 401 });

  let body: { kind?: string; id?: string; event?: string } = {};
  try { body = await req.json(); } catch { return new Response("bad_json", { status: 400 }); }
  if ((body.kind !== "egypt" && body.kind !== "etc") || typeof body.id !== "string") return new Response("bad_request", { status: 400 });

  const { data: r } = await db.from("egypt_requests").select("ref,hotel_name,room,board,price_eur,stay,lead,notes,lang,etc_payment,etc_note").eq("id", body.id).maybeSingle();
  if (!r) return new Response("not_found", { status: 404 });

  const stay = (r.stay ?? {}) as { departure?: string; nights?: number; travellers?: number };
  const lead = (r.lead ?? {}) as { name?: string; phone?: string; email?: string };
  let title = `Kërkesë e re Egjipt · ${r.ref}`;
  let text = `${lead.name ?? ""} · ${r.hotel_name ?? "hotel"} · ${day(stay.departure ?? "")} · ${stay.nights ?? "?"} net · €${r.price_eur}`;
  let intro = "Klienti pret përgjigje brenda 30 minutave. Dërgoje te ETC nga paneli Egypt.";

  // An answer from ETC about a request that was sent (webhook)
  if (body.kind === "etc") {
    const pay = (r.etc_payment ?? {}) as { due?: { amount?: number } | number; deadline?: string; proformaNumber?: string };
    const due = typeof pay.due === "object" && pay.due ? (pay.due.amount ?? 0) / 100 : typeof pay.due === "number" ? pay.due / 100 : null;
    const who = `${lead.name ?? ""} · ${r.hotel_name ?? ""}`;
    const ev = body.event ?? "";
    if (ev === "booking.accepted") {
      title = `ETC e pranoi · ${r.ref}`;
      text = `${who}. Paguaj pro-formën${due ? ` (€${due})` : ""}${pay.deadline ? ` deri ${String(pay.deadline).slice(0, 10)}` : ""}.`;
      intro = "ETC e pranoi kërkesën. Hap Agent, shiko detajet e pagesës (IBAN, referenca) dhe paguaj pro-formën para afatit.";
    } else if (ev === "booking.rejected") {
      title = `ETC e refuzoi · ${r.ref}`;
      text = `${who}. ${r.etc_note ?? ""}`.trim();
      intro = "ETC e refuzoi kërkesën. Njofto klientin dhe ofroji një alternativë.";
    } else if (ev === "booking.info_requested") {
      title = `ETC kërkon informacion · ${r.ref}`;
      text = `${who}. ${r.etc_note ?? ""}`.trim();
      intro = "ETC ka pyetje për këtë rezervim. Përgjigju në portalin e ETC ose me email.";
    } else if (ev === "booking.confirmed") {
      title = `Konfirmuar nga ETC · ${r.ref}`;
      text = `${who}. Rezervimi është konfirmuar.`;
      intro = "Rezervimi u konfirmua. Njofto klientin.";
    } else if (ev === "booking.expired") {
      title = `Skadoi afati i pagesës · ${r.ref}`;
      text = `${who}. Pro-forma nuk u pagua në kohë.`;
      intro = "Rezervimi skadoi. Kontakto klientin dhe ETC nëse duhet ende.";
    } else if (ev === "booking.cancelled") {
      title = `Anuluar në ETC · ${r.ref}`;
      text = who;
      intro = "Rezervimi u anulua te ETC.";
    } else {
      return new Response(JSON.stringify({ skipped: true }), { headers: { "Content-Type": "application/json" } });
    }
  }

  // 1) Notifications on the phones / computers of the admins
  let pushed = 0;
  if (c.vapid_private) {
    webpush.setVapidDetails("mailto:info@kushtriminm.com", VAPID_PUBLIC, c.vapid_private);
    const { data: subs } = await db.from("admin_push_subscriptions").select("endpoint,p256dh,auth");
    const payload = JSON.stringify({ title, body: text, url: "/agent-ctp0mmf8c0ho", tag: (body.kind === "etc" ? "etc-" : "egypt-") + r.ref });
    for (const s of (subs ?? []) as { endpoint: string; p256dh: string; auth: string }[]) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400, urgency: "high" });
        pushed++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from("admin_push_subscriptions").delete().eq("endpoint", s.endpoint);
      }
    }
  }

  // 2) Email (only if a sending key was added in the project secrets)
  let emailed = false;
  const key = (Deno.env.get("RESEND_API_KEY") ?? "").trim();
  if (key) {
    const to = (Deno.env.get("NOTIFY_EMAIL_TO") ?? "info@kushtriminm.com").split(",").map((x) => x.trim()).filter(Boolean);
    const from = Deno.env.get("NOTIFY_EMAIL_FROM") ?? "Kushtrimi NM <onboarding@resend.dev>";
    const row = (k: string, v: unknown) => `<tr><td style="padding:4px 12px 4px 0;color:#666">${k}</td><td style="padding:4px 0"><b>${esc(v)}</b></td></tr>`;
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111">
      <h2 style="margin:0 0 12px">${esc(title)}</h2>
      <table>${row("Klienti", lead.name)}${row("Telefon", lead.phone)}${row("Email", lead.email || "-")}
      ${row("Hoteli", r.hotel_name)}${row("Dhoma", r.room)}${row("Ushqimi", r.board)}
      ${row("Nisja", day(stay.departure ?? ""))}${row("Netë", stay.nights)}${row("Udhëtarë", stay.travellers)}
      ${row("Çmimi", "€" + r.price_eur)}${r.notes ? row("Shënim", r.notes) : ""}</table>
      <p style="margin-top:16px"><a href="${AGENT_URL}" style="background:#dc2626;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold">Hap Agent</a></p>
      <p style="color:#888;font-size:12px">${esc(intro)}</p></div>`;
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to, subject: title, html, reply_to: lead.email || undefined }),
      });
      emailed = res.ok;
      if (!res.ok) console.error("notify-admin email", res.status, await res.text());
    } catch (e) {
      console.error("notify-admin email", String(e));
    }
  }

  return new Response(JSON.stringify({ pushed, emailed }), { headers: { "Content-Type": "application/json" } });
});
