"use client";

import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Bell, Send } from "lucide-react";
import { btnLine, btnRed, card, field, label } from "./ui";

export type PushResult = { devices: number; sent: number; failed: number; removed: number };
type Preview = { devices: number; members: number };
type Text = { title: string; body: string };

// Everything goes through the send-push function, which checks that the caller is the site admin.
export async function sendPush<T>(sb: SupabaseClient, body: Record<string, unknown>): Promise<T | null> {
  try {
    const { data, error } = await sb.functions.invoke("send-push", { body });
    if (error) return null;
    return data as T;
  } catch {
    return null;
  }
}

const audiences = [
  { id: "all", name: "Everyone who turned notifications on" },
  { id: "expiring", name: "Card expires within 30 days" },
  { id: "one_left", name: "Only 1 stamp missing for the voucher" },
  { id: "no_stamp", name: "No stamp yet" },
  { id: "inactive", name: "No stamp in the last 90 days" },
  { id: "gift_holders", name: "Gift voucher holders (paid, money left)" },
] as const;

const links = [
  { url: "/klubi/card", name: "Their card" },
  { url: "/book", name: "Book / request page" },
  { url: "/", name: "Home page" },
];

const templates: { name: string; audience: string; url: string; sq: Text; en: Text }[] = [
  {
    name: "Voucher reminder",
    audience: "gift_holders",
    url: "/gift",
    sq: { title: "Voucheri yt të pret 🎁", body: "Ke ende vlerë në voucher. Na shkruaj në WhatsApp dhe e përdorim për udhëtimin tënd." },
    en: { title: "Your voucher is waiting 🎁", body: "You still have value on your voucher. Message us on WhatsApp and we use it for your trip." },
  },
  {
    name: "Early booking",
    audience: "all",
    url: "/book",
    sq: { title: "Early booking Verë 2027 ☀️", body: "Rezervo herët dhe siguro çmimin më të mirë. Shkruaj në WhatsApp ose hap faqen." },
    en: { title: "Summer 2027 early booking ☀️", body: "Book early and get the best price. Message us on WhatsApp or open the page." },
  },
  {
    name: "New offer",
    audience: "all",
    url: "/",
    sq: { title: "Ofertë e re për ty ✈️", body: "Shiko udhëtimet e reja në kushtriminm.com dhe na shkruaj në WhatsApp." },
    en: { title: "A new offer for you ✈️", body: "See our new trips on kushtriminm.com and message us on WhatsApp." },
  },
  {
    name: "Card expiring",
    audience: "expiring",
    url: "/klubi/card",
    sq: { title: "Karta jote skadon së shpejti ⏳", body: "Rezervo para se të skadojë që të mos i humbësh vulat." },
    en: { title: "Your card expires soon ⏳", body: "Book before it expires so you do not lose your stamps." },
  },
  {
    name: "1 stamp left",
    audience: "one_left",
    url: "/klubi/card",
    sq: { title: "Të mungon vetëm 1 vulë 🎁", body: "Edhe një rezervim dhe merr vauçerin tënd. Na shkruaj në WhatsApp." },
    en: { title: "Only 1 stamp to go 🎁", body: "One more booking and you get your voucher. Message us on WhatsApp." },
  },
  {
    name: "Miss you",
    audience: "inactive",
    url: "/book",
    sq: { title: "Na ke munguar 👋", body: "Ku do të shkosh herën tjetër? Na shkruaj dhe të ndihmojmë me çmimin më të mirë." },
    en: { title: "We miss you 👋", body: "Where to next? Message us and we will find you the best price." },
  },
];

const phones = (n: number) => `${n} phone${n === 1 ? "" : "s"}`;

// Send a message to many members at once, with ready-made reminders.
export default function PushPanel({ sb, members }: { sb: SupabaseClient; members: number }) {
  const [open, setOpen] = useState(false);
  const [audience, setAudience] = useState("all");
  const [url, setUrl] = useState("/klubi/card");
  const [sq, setSq] = useState<Text>({ title: "", body: "" });
  const [en, setEn] = useState<Text>({ title: "", body: "" });
  const [preview, setPreview] = useState<Preview | null | "error">(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setPreview(null);
    sendPush<Preview>(sb, { action: "preview", audience }).then((r) => {
      if (alive) setPreview(r ?? "error");
    });
    return () => {
      alive = false;
    };
  }, [open, audience, sb]);

  function applyTemplate(i: number) {
    const t = templates[i];
    setAudience(t.audience);
    setUrl(t.url);
    setSq(t.sq);
    setEn(t.en);
    setConfirm(false);
    setMessage(null);
  }

  async function send() {
    setBusy(true);
    setMessage(null);
    const r = await sendPush<PushResult>(sb, { action: "send", audience, url, sq, en });
    if (!r) setMessage({ ok: false, text: "Could not send. Check your connection and try again." });
    else
      setMessage({
        ok: true,
        text: `Sent to ${phones(r.sent)}.${r.failed ? ` ${r.failed} failed.` : ""}${r.removed ? ` ${r.removed} old phone${r.removed === 1 ? "" : "s"} removed.` : ""}`,
      });
    setConfirm(false);
    setBusy(false);
  }

  const count = preview && preview !== "error" ? preview.devices : 0;
  const ready = sq.title.trim() && sq.body.trim() && count > 0;

  return (
    <div className={card}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider">
          <Bell size={16} className="text-red-500" aria-hidden="true" /> Send a notification
        </span>
        <span className="text-xs text-gray-400">
          {members} member{members === 1 ? "" : "s"} with notifications on
        </span>
      </button>

      {open && (
        <div className="mt-4 space-y-4">
          <div>
            <p className={label}>Ready-made messages</p>
            <div className="flex flex-wrap gap-2">
              {templates.map((t, i) => (
                <button key={t.name} type="button" className={btnLine} onClick={() => applyTemplate(i)}>
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-aud" className={label}>
                Who gets it
              </label>
              <select id="p-aud" className={field} value={audience} onChange={(e) => { setAudience(e.target.value); setConfirm(false); }}>
                {audiences.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-gray-400">
                {preview === null && "Counting…"}
                {preview === "error" && "Could not count. Is the send-push function deployed?"}
                {preview && preview !== "error" && `${phones(preview.devices)} · ${preview.members} member${preview.members === 1 ? "" : "s"}`}
              </p>
            </div>
            <div>
              <label htmlFor="p-url" className={label}>
                Opens
              </label>
              <select id="p-url" className={field} value={url} onChange={(e) => setUrl(e.target.value)}>
                {links.map((l) => (
                  <option key={l.url} value={l.url}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="p-sq-t" className={label}>
                Albanian: title
              </label>
              <input id="p-sq-t" maxLength={80} className={field} value={sq.title} onChange={(e) => setSq({ ...sq, title: e.target.value })} />
              <label htmlFor="p-sq-b" className={label}>
                Albanian: message
              </label>
              <textarea id="p-sq-b" maxLength={240} rows={3} className={field} value={sq.body} onChange={(e) => setSq({ ...sq, body: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label htmlFor="p-en-t" className={label}>
                English: title (optional)
              </label>
              <input id="p-en-t" maxLength={80} className={field} value={en.title} onChange={(e) => setEn({ ...en, title: e.target.value })} />
              <label htmlFor="p-en-b" className={label}>
                English: message (optional)
              </label>
              <textarea id="p-en-b" maxLength={240} rows={3} className={field} value={en.body} onChange={(e) => setEn({ ...en, body: e.target.value })} />
            </div>
          </div>
          <p className="text-xs text-gray-500">Members who use the card in English get the English text. If it is empty they get the Albanian one.</p>

          {!confirm ? (
            <button type="button" className={btnRed} disabled={!ready || busy} onClick={() => setConfirm(true)}>
              <Send size={16} aria-hidden="true" /> Send
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3">
              <p className="text-sm font-semibold">Send to {phones(count)} now? It cannot be taken back.</p>
              <button type="button" className={btnRed} disabled={busy} onClick={send}>
                {busy ? "Sending…" : "Yes, send"}
              </button>
              <button type="button" className={btnLine} disabled={busy} onClick={() => setConfirm(false)}>
                Cancel
              </button>
            </div>
          )}
          {message && (
            <p role="status" className={`text-sm ${message.ok ? "text-green-400" : "text-red-300"}`}>
              {message.text}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// A message to one member, from their page.
export function MemberNotify({ sb, memberId, devices }: { sb: SupabaseClient; memberId: string; devices: number }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !title.trim() || !body.trim()) return;
    setBusy(true);
    setMessage(null);
    const r = await sendPush<PushResult>(sb, {
      action: "send",
      audience: "members",
      member_ids: [memberId],
      url: "/klubi/card",
      sq: { title, body },
    });
    if (!r) setMessage({ ok: false, text: "Could not send. Try again." });
    else if (r.sent === 0) setMessage({ ok: false, text: "It did not reach the phone. They may have turned notifications off." });
    else {
      setMessage({ ok: true, text: `Sent to ${phones(r.sent)}.` });
      setTitle("");
      setBody("");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={send} className={`${card} space-y-3`}>
      <h4 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider">
        <Bell size={14} className="text-red-500" aria-hidden="true" /> Notify this member
      </h4>
      {devices === 0 ? (
        <p className="text-sm text-gray-500">This member has not turned notifications on yet.</p>
      ) : (
        <>
          <p className="text-xs text-gray-400">{phones(devices)} will get it.</p>
          <input aria-label="Title" maxLength={80} className={field} placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea aria-label="Message" maxLength={240} rows={2} className={field} placeholder="Message" value={body} onChange={(e) => setBody(e.target.value)} />
          <button type="submit" className={btnLine} disabled={busy || !title.trim() || !body.trim()}>
            <Send size={16} aria-hidden="true" /> {busy ? "Sending…" : "Send"}
          </button>
        </>
      )}
      {message && (
        <p role="status" className={`text-sm ${message.ok ? "text-green-400" : "text-red-300"}`}>
          {message.text}
        </p>
      )}
    </form>
  );
}
