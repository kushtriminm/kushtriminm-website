"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MessageCircle, RefreshCw, Search, Send, Trash2, Undo2 } from "lucide-react";
import { btnLine, btnRed, card, field } from "./ui";

type Traveller = {
  type: "ADL" | "CHD";
  title?: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  passportNumber: string;
  passportCountry: string;
};

type Status = "new" | "sent" | "confirmed" | "declined" | "cancelled" | "failed";

type Req = {
  id: string;
  ref: string;
  created_at: string;
  status: Status;
  lang: "sq" | "en";
  hotel_name: string | null;
  room: string | null;
  board: string | null;
  price_eur: number;
  net_amount: number | null;
  stay: { departure: string; nights: number; travellers: number; rooms: { adults: number; childAges: number[] }[] };
  lead: { name: string; phone: string; email: string | null };
  travellers: Traveller[];
  notes: string | null;
  etc_booking_id: string | null;
  etc_status: string | null;
  etc_number: string | null;
  sent_at: string | null;
  last_error: string | null;
  etc_payment: Payment | null;
  agency: { name: string; email: string | null } | null;   // a partner agency (B2B), or null for our own client
  commission_pct: number | null;
  etc_note: string | null;
};

// ETC's pro-forma (after it accepts a request). Amounts are in cents, as everywhere in ETC's API.
type Payment = {
  deadline?: string;
  due?: { amount?: number; currency?: string } | number | null;
  paid?: { amount?: number; currency?: string } | number | null;
  proformaNumber?: string;
  bank?: { beneficiary?: string; iban?: string; bank?: string; swift?: string; reference?: string } | null;
};

function cents(v: Payment["due"]): string | null {
  if (v == null) return null;
  const a = typeof v === "number" ? v : v.amount;
  const c = typeof v === "number" ? "EUR" : (v.currency ?? "EUR");
  return typeof a === "number" ? `${(a / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${c}` : null;
}

const filters = [
  ["new", "To send"],
  ["sent", "At ETC"],
  ["confirmed", "Confirmed"],
  ["other", "Closed"],
  ["all", "All"],
] as const;

const badge: Record<Status, string> = {
  new: "bg-amber-500/20 text-amber-300",
  sent: "bg-blue-500/20 text-blue-300",
  confirmed: "bg-green-600/25 text-green-300",
  declined: "bg-red-600/20 text-red-300",
  cancelled: "bg-white/10 text-gray-300",
  failed: "bg-red-600/20 text-red-300",
};

const statusName: Record<Status, string> = {
  new: "New",
  sent: "Sent to ETC",
  confirmed: "Confirmed",
  declined: "Declined",
  cancelled: "Cancelled",
  failed: "Failed",
};

const plain = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const digits = (phone: string) => phone.replace(/\D/g, "").replace(/^00/, "");
const show = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const plus = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// Reads the answer of an Edge Function, also when it answered with an error.
async function readError(error: unknown): Promise<string> {
  const ctx = (error as { context?: Response }).context;
  if (ctx && typeof ctx.json === "function") {
    try {
      const j = (await ctx.json()) as { error?: string; message?: string };
      return [j.error, j.message].filter(Boolean).join(": ") || "The request failed.";
    } catch {
      /* not json */
    }
  }
  return (error as Error).message || "The request failed.";
}

const reasons: Record<string, string> = {
  gone: "This package is no longer available at ETC. Ask the client for another date or hotel.",
  already_sent: "This request was already sent.",
  not_sent: "This request has not been sent to ETC yet.",
  unauthorized: "You are signed out. Sign in again.",
  forbidden: "You are not signed in as the site admin.",
};

export default function EgyptPanel({ sb }: { sb: SupabaseClient }) {
  const [list, setList] = useState<Req[]>([]);
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("new");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await sb.from("egypt_requests").select("*, agency:agencies(name,email)").order("created_at", { ascending: false }).limit(300);
    if (err) setError("Could not load the requests.");
    else {
      setError("");
      setList((data ?? []) as Req[]);
    }
    setLoading(false);
  }, [sb]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function call(action: "send" | "refresh" | "withdraw", id: string, extra: Record<string, unknown> = {}) {
    const { data, error: err } = await sb.functions.invoke("etc-book", { body: { action, id, ...extra } });
    if (err) throw new Error(await readError(err));
    return data as { ok?: boolean; error?: string; old_price?: number; new_price?: number; etc_status?: string; etc_number?: string };
  }

  async function run(r: Req, action: "send" | "refresh" | "withdraw", extra: Record<string, unknown> = {}) {
    if (action === "send" && !extra.accept_price && !window.confirm(`Send ${r.ref} (${r.hotel_name ?? "hotel"}, EUR ${r.price_eur}) to ETC as a booking request?`)) return;
    setBusy(r.id);
    setError("");
    setInfo("");
    try {
      const res = await call(action, r.id, extra);
      if (res.error === "price_changed") {
        const ok = window.confirm(
          `ETC's price went up. The client was shown €${res.old_price}; it is now €${res.new_price}.\n\nSend it anyway at €${res.new_price}? (Tell the client first.)`,
        );
        if (ok) return await run({ ...r }, "send", { accept_price: true });
      } else if (res.error) {
        setError(reasons[res.error] ?? res.error);
      } else if (action === "send") {
        setInfo(`${r.ref} was sent to ETC (${res.etc_status ?? "pending"}${res.etc_number ? `, ${res.etc_number}` : ""}).`);
      } else if (action === "refresh") {
        setInfo(`${r.ref}: ETC says "${res.etc_status ?? "unknown"}".`);
      } else {
        setInfo(`${r.ref} was withdrawn.`);
      }
    } catch (e) {
      setError(`${r.ref}: ${(e as Error).message}`);
    } finally {
      setBusy("");
      await load();
    }
  }

  async function send(r: Req) {
    if (!window.confirm(`Send ${r.ref} to ETC now?\n\n${r.hotel_name}, ${show(r.stay.departure)}, €${r.price_eur}\n\nETC holds the flight seats while it answers.`)) return;
    await run(r, "send");
  }
  async function withdraw(r: Req) {
    if (!window.confirm(`Withdraw ${r.ref} from ETC? The request is cancelled there.`)) return;
    await run(r, "withdraw");
  }

  async function remove(r: Req) {
    if (!window.confirm(`Delete ${r.ref} (${r.lead.name}) for good? This cannot be undone.`)) return;
    setBusy(r.id);
    const { error: err } = await sb.from("egypt_requests").delete().eq("id", r.id);
    setBusy("");
    if (err) setError("It could not be deleted.");
    else await load();
  }

  const words = plain(query).split(" ").filter(Boolean);
  const shown = list.filter((r) => {
    if (words.length > 0) {
      const hay = plain(`${r.ref} ${r.lead.name} ${r.lead.phone} ${r.hotel_name ?? ""} ${r.etc_number ?? ""}`);
      return words.every((w) => hay.includes(w));
    }
    if (filter === "all") return true;
    if (filter === "other") return ["declined", "cancelled", "failed"].includes(r.status);
    if (filter === "new") return r.status === "new" || r.status === "failed";
    return r.status === filter;
  });
  const count = (s: Status) => list.filter((r) => r.status === s).length;

  return (
    <div className="space-y-4">
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <h2 className="text-lg font-extrabold uppercase tracking-wide">Egypt requests</h2>
          <p className="mt-1 text-sm text-gray-400">
            {count("new") + count("failed")} to send · {count("sent")} at ETC · {count("confirmed")} confirmed
          </p>
        </div>
        <button type="button" onClick={load} className={`${btnLine} w-full sm:w-auto`} disabled={loading}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" /> Refresh
        </button>
      </div>

      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, code, phone or hotel"
          aria-label="Search Egypt requests"
          className={`${field} pl-11`}
        />
      </div>
      {words.length > 0 && <p className="text-xs text-gray-500">Searching in all requests.</p>}

      {words.length === 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0">
          {filters.map(([id, name]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              aria-pressed={filter === id}
              className={`min-h-[40px] rounded-full border px-4 text-sm font-bold transition ${
                filter === id ? "border-red-500 bg-red-600 text-white" : "border-white/15 text-gray-300 hover:text-white"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {error && <p role="alert" className="rounded-xl bg-red-600/15 p-3 text-sm font-medium text-red-300">{error}</p>}
      {info && <p role="status" className="rounded-xl bg-green-600/15 p-3 text-sm font-medium text-green-300">{info}</p>}

      {shown.length === 0 && !loading && <p className={`${card} text-center text-sm text-gray-400`}>No requests here.</p>}

      {shown.map((r) => {
        const net = r.net_amount != null ? r.net_amount / 100 : null;
        const waText =
          r.lang === "en"
            ? `Hello ${r.lead.name}! This is Kushtrimi NM about your Egypt request ${r.ref} (${r.hotel_name}, ${show(r.stay.departure)}).`
            : `Përshëndetje ${r.lead.name}! Jemi nga Kushtrimi NM për kërkesën tuaj për Egjipt ${r.ref} (${r.hotel_name}, ${show(r.stay.departure)}).`;
        const canSend = r.status === "new" || r.status === "failed";
        const working = busy === r.id;
        return (
          <article key={r.id} className={`${card} space-y-3`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-lg font-extrabold tracking-wide">{r.ref}</p>
                <p className="text-xs text-gray-500">{when(r.created_at)}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${badge[r.status]}`}>{statusName[r.status]}</span>
            </div>

            {r.agency && (
              <p className="rounded-xl border border-blue-400/30 bg-blue-500/10 px-3 py-2 text-sm text-blue-100">
                <span className="font-bold">Partner: {r.agency.name}</span>
                {r.agency.email ? ` · ${r.agency.email}` : ""}
                {r.commission_pct != null && (
                  <span className="block text-xs text-blue-200">
                    Commission {r.commission_pct}% = €{((r.price_eur * r.commission_pct) / 100).toFixed(2)}. Talk to the agency, not the client.
                  </span>
                )}
              </p>
            )}

            <div className="text-sm">
              <p className="font-bold">{r.hotel_name}</p>
              <p className="text-gray-300">{[r.room?.split(" · ")[0], r.board].filter(Boolean).join(" · ")}</p>
              <p className="text-gray-300">
                {show(r.stay.departure)} - {show(plus(r.stay.departure, r.stay.nights))} · {r.stay.nights} nights · {r.stay.travellers} people
              </p>
              <p className="mt-1 text-lg font-extrabold">
                €{r.price_eur}
                {net !== null && (
                  <span className="block text-xs font-medium text-gray-400 sm:ml-2 sm:inline">
                    ETC net €{net.toFixed(2)} · your margin €{(r.price_eur - net).toFixed(2)}
                  </span>
                )}
              </p>
            </div>

            <div className="rounded-xl bg-black/40 p-3 text-sm">
              <p className="break-words font-bold">{r.lead.name}</p>
              <p className="break-all text-gray-300">
                {r.lead.phone}
                {r.lead.email ? ` · ${r.lead.email}` : ""}
              </p>
            </div>

            <details className="rounded-xl border border-white/10 p-3 text-sm">
              <summary className="cursor-pointer font-bold">Travellers ({r.travellers.length})</summary>
              <ul className="mt-2 space-y-1.5 text-gray-300">
                {r.travellers.map((p, i) => (
                  <li key={i}>
                    {p.type === "ADL" ? `${p.title ?? ""} ` : "Child "}
                    <b className="text-white">
                      {p.firstName} {p.lastName}
                    </b>{" "}
                    · born {show(p.birthDate)} · passport {p.passportNumber} ({p.passportCountry})
                  </li>
                ))}
              </ul>
            </details>

            {r.notes && <p className="text-sm text-gray-300">Note: {r.notes}</p>}
            {(r.etc_status || r.etc_number) && (
              <p className="text-xs text-gray-400">
                ETC: {r.etc_status ?? "-"}
                {r.etc_number ? ` · ${r.etc_number}` : ""}
                {r.sent_at ? ` · sent ${when(r.sent_at)}` : ""}
              </p>
            )}
            {r.etc_note && (
              <p className="rounded-xl bg-amber-500/15 p-3 text-sm text-amber-200">
                <span className="font-bold">ETC: </span>
                {r.etc_note}
              </p>
            )}
            {r.etc_payment && (r.etc_payment.proformaNumber || r.etc_payment.bank) && (
              <div className="rounded-xl border border-blue-400/30 bg-blue-500/10 p-3 text-sm">
                <p className="font-bold text-blue-200">Pay the pro-forma{r.etc_payment.proformaNumber ? ` ${r.etc_payment.proformaNumber}` : ""}</p>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-gray-200">
                  {cents(r.etc_payment.due) && (<><dt className="text-gray-400">Amount</dt><dd className="font-bold">{cents(r.etc_payment.due)}</dd></>)}
                  {r.etc_payment.deadline && (<><dt className="text-gray-400">Deadline</dt><dd className="font-bold">{r.etc_payment.deadline.slice(0, 10)}</dd></>)}
                  {cents(r.etc_payment.paid) && (<><dt className="text-gray-400">Paid</dt><dd>{cents(r.etc_payment.paid)}</dd></>)}
                  {r.etc_payment.bank?.beneficiary && (<><dt className="text-gray-400">Beneficiary</dt><dd>{r.etc_payment.bank.beneficiary}</dd></>)}
                  {r.etc_payment.bank?.iban && (<><dt className="text-gray-400">IBAN</dt><dd className="break-all font-mono">{r.etc_payment.bank.iban}</dd></>)}
                  {r.etc_payment.bank?.bank && (<><dt className="text-gray-400">Bank</dt><dd>{r.etc_payment.bank.bank}</dd></>)}
                  {r.etc_payment.bank?.swift && (<><dt className="text-gray-400">SWIFT</dt><dd className="font-mono">{r.etc_payment.bank.swift}</dd></>)}
                  {r.etc_payment.bank?.reference && (<><dt className="text-gray-400">Reference</dt><dd className="break-all font-mono">{r.etc_payment.bank.reference}</dd></>)}
                </dl>
              </div>
            )}
            {r.last_error && <p className="text-xs font-medium text-red-300">{r.last_error}</p>}

            <div className="grid grid-cols-2 gap-2 pt-1 sm:flex sm:flex-wrap [&>*]:w-full sm:[&>*]:w-auto [&>*:first-child:nth-last-child(odd)]:col-span-2">
              {canSend && (
                <button type="button" onClick={() => send(r)} disabled={working} className={btnRed}>
                  <Send size={16} aria-hidden="true" /> {working ? "Sending..." : "Send to ETC"}
                </button>
              )}
              {r.status === "sent" && (
                <>
                  <button type="button" onClick={() => run(r, "refresh")} disabled={working} className={btnLine}>
                    <RefreshCw size={16} className={working ? "animate-spin" : ""} aria-hidden="true" /> Check status
                  </button>
                  <button type="button" onClick={() => withdraw(r)} disabled={working} className={btnLine}>
                    <Undo2 size={16} aria-hidden="true" /> Withdraw
                  </button>
                </>
              )}
              {r.status === "confirmed" && (
                <button type="button" onClick={() => run(r, "refresh")} disabled={working} className={btnLine}>
                  <RefreshCw size={16} aria-hidden="true" /> Check status
                </button>
              )}
              {!r.agency && (
              <a
                href={`https://wa.me/${digits(r.lead.phone)}?text=${encodeURIComponent(waText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={btnLine}
              >
                <MessageCircle size={16} aria-hidden="true" /> WhatsApp client
              </a>
              )}
              {(r.status === "new" || r.status === "failed" || r.status === "cancelled" || r.status === "declined") && (
                <button type="button" onClick={() => remove(r)} disabled={working} className={btnLine}>
                  <Trash2 size={16} aria-hidden="true" /> Delete
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
