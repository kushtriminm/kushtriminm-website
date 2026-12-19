"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Check, MessageCircle, RefreshCw } from "lucide-react";
import { btnGhost, btnLine, btnRed, card } from "./ui";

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

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await sb.from("gift_vouchers").select("*").order("created_at", { ascending: false }).limit(300);
    if (err) setError("Could not load the vouchers.");
    else {
      setError("");
      setList((data ?? []) as Gift[]);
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
      used: `Mark ${g.code} (€${g.amount}) as USED?`,
      cancelled: `Cancel ${g.code}?`,
    }[status];
    if (!window.confirm(text)) return;
    setBusy(g.id);
    const { error: err } = await sb.rpc("gift_set_status", { p_id: g.id, p_status: status });
    setBusy("");
    if (err) setError("That did not work: " + err.message);
    else await load();
  }

  const shown = list.filter((g) => filter === "all" || g.status === filter);
  const count = (s: Gift["status"]) => list.filter((g) => g.status === s).length;
  const outstanding = list.filter((g) => g.status === "paid").reduce((n, g) => n + Number(g.amount), 0);

  return (
    <div className="space-y-4">
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <h2 className="text-lg font-extrabold uppercase tracking-wide">Gift vouchers</h2>
          <p className="mt-1 text-sm text-gray-400">
            {count("requested")} to collect · {count("paid")} paid and not used (€{outstanding} still to be redeemed)
          </p>
        </div>
        <button type="button" onClick={load} className={btnLine} disabled={loading}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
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
                <p className="mt-1 text-2xl font-extrabold">€{g.amount}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${badge[g.status]}`}>{g.status}</span>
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
                    Mark as used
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
                <button type="button" className={btnGhost} disabled={busy === g.id} onClick={() => setStatus(g, "paid")}>
                  Reopen as paid
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
