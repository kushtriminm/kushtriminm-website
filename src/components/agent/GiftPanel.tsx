"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Check, MessageCircle, RefreshCw, Search, Trash2, Undo2 } from "lucide-react";
import { btnGhost, btnLine, btnRed, card, field } from "./ui";

type Gift = {
  id: string;
  code: string;
  amount: number;
  buyer_name: string;
  buyer_phone: string;
  recipient_name: string;
  message: string | null;
  lang: "sq" | "en";
  status: "requested" | "paid" | "used" | "cancelled";
  created_at: string;
  paid_at: string | null;
  expires_at: string | null;
  used_at: string | null;
};

type Use = { id: string; voucher_id: string; amount: number; note: string | null; created_at: string };

const money = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

// The database says why it said no. Show it in plain words.
const reasons: Record<string, string> = {
  too_much: "That is more than what is left on the voucher.",
  expired: "This voucher has expired.",
  invalid_amount: "Enter an amount above 0.",
  bad_transition: "That cannot be done for this voucher now.",
  forbidden: "You are not signed in as the site admin.",
};
const why = (message: string) => reasons[message] ?? message;

// For searching: lower case, no accents, and the dash of the code does not matter.
const plain = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const filters = [
  ["requested", "To collect"],
  ["paid", "Paid"],
  ["used", "Used"],
  ["cancelled", "Cancelled"],
  ["all", "All"],
] as const;

const badge: Record<Gift["status"], string> = {
  requested: "bg-amber-500/20 text-amber-300",
  paid: "bg-green-600/25 text-green-300",
  used: "bg-white/10 text-gray-300",
  cancelled: "bg-red-600/20 text-red-300",
};

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");

// Phone number for a wa.me link: digits only (the buyer types it with +383 ...).
const digits = (phone: string) => phone.replace(/\D/g, "").replace(/^00/, "");

// Gift vouchers: requests come in from the website, you collect the money, then mark them paid.
export default function GiftPanel({ sb }: { sb: SupabaseClient }) {
  const [list, setList] = useState<Gift[]>([]);
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("requested");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [uses, setUses] = useState<Use[]>([]);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [v, u] = await Promise.all([
      sb.from("gift_vouchers").select("*").order("created_at", { ascending: false }).limit(300),
      sb.from("gift_redemptions").select("*").order("created_at", { ascending: true }).limit(3000),
    ]);
    if (v.error || u.error) setError("Could not load the vouchers.");
    else {
      setError("");
      setList((v.data ?? []) as Gift[]);
      setUses(((u.data ?? []) as Use[]).map((x) => ({ ...x, amount: Number(x.amount) })));
    }
    setLoading(false);
  }, [sb]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function setStatus(g: Gift, status: "paid" | "used" | "cancelled") {
    const text = {
      paid: `Mark ${g.code} (€${g.amount}) as PAID? The 12 months start today.`,
      used: `Use the whole rest (€${money(left(g))}) of ${g.code}?`,
      cancelled: `Cancel ${g.code}?`,
    }[status];
    if (!window.confirm(text)) return;
    setBusy(g.id);
    const { error: err } = await sb.rpc("gift_set_status", { p_id: g.id, p_status: status });
    setBusy("");
    if (err) setError("That did not work: " + why(err.message));
    else await load();
  }

  // Only cancelled vouchers can be deleted. Their uses go with them.
  async function remove(g: Gift) {
    if (!window.confirm(`Delete ${g.code} (€${money(Number(g.amount))}, ${g.recipient_name}) for good? This cannot be undone.`)) return;
    setBusy(g.id);
    const { data, error: err } = await sb.from("gift_vouchers").delete().eq("id", g.id).eq("status", "cancelled").select("id");
    setBusy("");
    if (err || !data || data.length === 0) setError("It could not be deleted. Only cancelled vouchers can be deleted.");
    else await load();
  }

  async function removeAllCancelled() {
    const n = list.filter((g) => g.status === "cancelled").length;
    if (n === 0 || !window.confirm(`Delete all ${n} cancelled voucher${n === 1 ? "" : "s"} for good? This cannot be undone.`)) return;
    setBusy("all");
    const { error: err } = await sb.from("gift_vouchers").delete().eq("status", "cancelled");
    setBusy("");
    if (err) setError("It could not be deleted.");
    else await load();
  }

  const spentOn = (id: string) => uses.filter((u) => u.voucher_id === id).reduce((n, u) => n + u.amount, 0);
  const left = (g: Gift) => Number(g.amount) - spentOn(g.id);

  // Takes part of the voucher, for example €50 of a €100 voucher.
  async function redeem(g: Gift) {
    const amount = Number((amounts[g.id] ?? "").replace(",", "."));
    if (!(amount > 0)) {
      setError("Enter how much the client is using now.");
      return;
    }
    if (amount > left(g) + 0.001) {
      setError(`Only €${money(left(g))} is left on ${g.code}.`);
      return;
    }
    if (!window.confirm(`Take €${money(amount)} from ${g.code}? €${money(left(g) - amount)} will be left.`)) return;
    setBusy(g.id);
    const { error: err } = await sb.rpc("gift_redeem", { p_id: g.id, p_amount: amount, p_note: notes[g.id] || null });
    setBusy("");
    if (err) setError("That did not work: " + why(err.message));
    else {
      setAmounts((a) => ({ ...a, [g.id]: "" }));
      setNotes((n) => ({ ...n, [g.id]: "" }));
      await load();
    }
  }

  async function undo(u: Use) {
    if (!window.confirm(`Undo the use of €${money(u.amount)}? It goes back onto the voucher.`)) return;
    setBusy(u.voucher_id);
    const { error: err } = await sb.rpc("gift_undo_redeem", { p_redemption_id: u.id });
    setBusy("");
    if (err) setError("That did not work: " + why(err.message));
    else await load();
  }

  // A search looks in every status, so a voucher is found whatever happened to it.
  const words = plain(query).split(" ").filter(Boolean);
  const shown = list.filter((g) => {
    if (words.length > 0) {
      const hay = plain(`${g.code} ${g.buyer_name} ${g.recipient_name} ${g.buyer_phone}`);
      return words.every((w) => hay.includes(w));
    }
    return filter === "all" || g.status === filter;
  });
  const count = (s: Gift["status"]) => list.filter((g) => g.status === s).length;
  const outstanding = list.filter((g) => g.status === "paid").reduce((n, g) => n + left(g), 0);

  return (
    <div className="space-y-4">
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <h2 className="text-lg font-extrabold uppercase tracking-wide">Gift vouchers</h2>
          <p className="mt-1 text-sm text-gray-400">
            {count("requested")} to collect · {count("paid")} paid and not used (€{money(outstanding)} still to be redeemed)
          </p>
        </div>
        <button type="button" onClick={load} className={btnLine} disabled={loading}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" /> Refresh
        </button>
      </div>

      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, code or phone"
          aria-label="Search vouchers"
          className={`${field} pl-11`}
        />
      </div>
      {words.length > 0 && (
        <p className="text-xs text-gray-400">
          {shown.length} found, in all statuses.{" "}
          <button type="button" className="underline hover:text-white" onClick={() => setQuery("")}>Clear search</button>
        </p>
      )}

      <div className={`flex flex-wrap gap-2 ${words.length > 0 ? "opacity-40" : ""}`}>
        {filters.map(([id, name]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            aria-pressed={filter === id}
            className={`min-h-[40px] rounded-full border px-4 text-sm font-bold transition ${
              filter === id ? "border-red-500 bg-red-600 text-white" : "border-white/15 text-gray-300 hover:border-white/40"
            }`}
          >
            {name}
            {id !== "all" && <span className="ml-1.5 text-xs opacity-70">{count(id)}</span>}
          </button>
        ))}
      </div>

      {filter === "cancelled" && words.length === 0 && count("cancelled") > 0 && (
        <button type="button" className={btnGhost} disabled={busy === "all"} onClick={removeAllCancelled}>
          <Trash2 size={16} aria-hidden="true" /> Delete all {count("cancelled")} cancelled
        </button>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}
      {!loading && shown.length === 0 && <p className={`${card} text-center text-sm text-gray-400`}>Nothing here yet.</p>}

      {shown.map((g) => {
        const link = `${window.location.origin}/gift/${g.code}`;
        const phone = digits(g.buyer_phone);
        const reply =
          g.lang === "en"
            ? `Hello ${g.buyer_name}! This is Kushtrimi NM about your gift voucher ${g.code} (€${g.amount}) for ${g.recipient_name}. You can pay at our office or by bank transfer, and we send the voucher right after.`
            : `Përshëndetje ${g.buyer_name}! Jemi nga Kushtrimi NM për voucherin tuaj dhuratë ${g.code} (€${g.amount}) për ${g.recipient_name}. Mund ta paguani në zyrë ose me transfertë, dhe voucherin e dërgojmë menjëherë pas pagesës.`;
        const send =
          g.lang === "en"
            ? `Hello ${g.buyer_name}! Thank you. Your gift voucher for ${g.recipient_name} (€${g.amount}) is ready. Open it and share it here: ${link}`
            : `Përshëndetje ${g.buyer_name}! Faleminderit. Voucheri juaj dhuratë për ${g.recipient_name} (€${g.amount}) është gati. Hapeni dhe dhuroni këtu: ${link}`;
        return (
          <article key={g.id} className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-sm font-bold tracking-widest">{g.code}</p>
                <p className="mt-1 text-2xl font-extrabold">€{money(Number(g.amount))}</p>
                {g.status !== "requested" && g.status !== "cancelled" && spentOn(g.id) > 0 && (
                  <p className="mt-1 text-sm text-gray-300">
                    Used €{money(spentOn(g.id))} · <span className="font-bold text-white">€{money(left(g))} left</span>
                  </p>
                )}
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${badge[g.status]}`}>
                {g.status === "paid" && spentOn(g.id) > 0 ? "partly used" : g.status}
              </span>
            </div>
            <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              <div><dt className="inline text-gray-500">For: </dt><dd className="inline font-semibold">{g.recipient_name}</dd></div>
              <div><dt className="inline text-gray-500">Buyer: </dt><dd className="inline font-semibold">{g.buyer_name}</dd></div>
              <div><dt className="inline text-gray-500">Phone: </dt><dd className="inline"><a className="underline" href={`tel:${g.buyer_phone}`}>{g.buyer_phone}</a></dd></div>
              <div><dt className="inline text-gray-500">Asked: </dt><dd className="inline">{day(g.created_at)}</dd></div>
              {g.paid_at && <div><dt className="inline text-gray-500">Paid: </dt><dd className="inline">{day(g.paid_at)}</dd></div>}
              {g.expires_at && <div><dt className="inline text-gray-500">Valid until: </dt><dd className="inline">{day(g.expires_at)}</dd></div>}
              {g.used_at && <div><dt className="inline text-gray-500">Used: </dt><dd className="inline">{day(g.used_at)}</dd></div>}
            </dl>
            {g.message && <p className="mt-2 text-sm italic text-gray-400">“{g.message}”</p>}

            {uses.some((u) => u.voucher_id === g.id) && (
              <ul className="mt-3 space-y-1 border-t border-white/10 pt-3 text-sm">
                {uses.filter((u) => u.voucher_id === g.id).map((u) => (
                  <li key={u.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-gray-300">
                      {day(u.created_at)} · <span className="font-semibold text-white">−€{money(u.amount)}</span>
                      {u.note ? <span className="text-gray-500"> · {u.note}</span> : null}
                    </span>
                    <button type="button" className="inline-flex items-center gap-1 text-xs text-gray-400 underline hover:text-white" disabled={busy === g.id} onClick={() => undo(u)}>
                      <Undo2 size={12} aria-hidden="true" /> Undo
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {g.status === "paid" && (
              <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-white/10 pt-3">
                <label className="text-xs text-gray-400">
                  Client uses now (€)
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    max={left(g)}
                    value={amounts[g.id] ?? ""}
                    onChange={(e) => setAmounts((a) => ({ ...a, [g.id]: e.target.value }))}
                    className={`${field} mt-1 w-32`}
                    placeholder="50"
                  />
                </label>
                <label className="min-w-[8rem] flex-1 text-xs text-gray-400">
                  Note (optional)
                  <input
                    type="text"
                    maxLength={200}
                    value={notes[g.id] ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [g.id]: e.target.value }))}
                    className={`${field} mt-1 w-full`}
                    placeholder="Antalya booking"
                  />
                </label>
                <button type="button" className={btnRed} disabled={busy === g.id} onClick={() => redeem(g)}>
                  <Check size={16} aria-hidden="true" /> Use this amount
                </button>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {g.status === "requested" && (
                <>
                  <a href={`https://wa.me/${phone}?text=${encodeURIComponent(reply)}`} target="_blank" rel="noopener noreferrer" className={btnLine}>
                    <MessageCircle size={16} aria-hidden="true" /> Reply to buyer
                  </a>
                  <button type="button" className={btnRed} disabled={busy === g.id} onClick={() => setStatus(g, "paid")}>
                    <Check size={16} aria-hidden="true" /> Mark as paid
                  </button>
                </>
              )}
              {g.status === "paid" && (
                <>
                  <a href={`https://wa.me/${phone}?text=${encodeURIComponent(send)}`} target="_blank" rel="noopener noreferrer" className={btnRed}>
                    <MessageCircle size={16} aria-hidden="true" /> Send voucher to buyer
                  </a>
                  <button type="button" className={btnLine} disabled={busy === g.id} onClick={() => setStatus(g, "used")}>
                    Use the whole rest (€{money(left(g))})
                  </button>
                  <a href={link} target="_blank" rel="noopener noreferrer" className={btnGhost}>Open voucher</a>
                </>
              )}
              {g.status !== "used" && g.status !== "cancelled" && (
                <button type="button" className={btnGhost} disabled={busy === g.id} onClick={() => setStatus(g, "cancelled")}>
                  Cancel
                </button>
              )}
              {g.status === "cancelled" && (
                <>
                  <button type="button" className={btnGhost} disabled={busy === g.id} onClick={() => setStatus(g, "paid")}>
                    Reopen as paid
                  </button>
                  <button type="button" className={btnLine} disabled={busy === g.id} onClick={() => remove(g)}>
                    <Trash2 size={16} aria-hidden="true" /> Delete
                  </button>
                </>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
