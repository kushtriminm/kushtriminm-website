"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MessageCircle, RefreshCw, Search, Trash2 } from "lucide-react";
import { btnLine, btnRed, card, field } from "./ui";

type Traveller = { type: "ADL" | "CHD"; firstName: string; lastName: string; birthDate: string; passportNumber: string; passportCountry: string };
type Status = "new" | "contacted" | "confirmed" | "cancelled";

type Req = {
  id: string;
  ref: string;
  created_at: string;
  status: Status;
  lang: "sq" | "en";
  dest: string;
  hotel_name: string | null;
  stars: number | null;
  resort: string | null;
  board: string | null;
  room: string | null;
  price_eur: number;
  stay: { from?: string; departure: string; nights: number; adults: number; childAges: number[]; travellers: number; tour?: string; time?: string };
  lead: { name: string; phone: string; email: string | null };
  travellers: Traveller[];
  notes: string | null;
  admin_note: string | null;
  agencies?: { name: string } | null;
};

const filters = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["confirmed", "Confirmed"],
  ["cancelled", "Cancelled"],
  ["all", "All"],
] as const;

const badge: Record<Status, string> = {
  new: "bg-amber-500/20 text-amber-300",
  contacted: "bg-blue-500/20 text-blue-300",
  confirmed: "bg-green-600/25 text-green-300",
  cancelled: "bg-white/10 text-gray-300",
};
const statusName: Record<Status, string> = { new: "New", contacted: "Contacted", confirmed: "Confirmed", cancelled: "Cancelled" };

const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const digits = (phone: string) => phone.replace(/\D/g, "").replace(/^00/, "");
const show = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const plus = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const nice = (s: string | null) => (s ?? "").toLowerCase().replace(/(^|[\s(/&-])([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());

// Turkey requests (Sava Tours). The agency books the offer in the Sava B2B system, then confirms it to the client.
export default function SavaPanel({ sb }: { sb: SupabaseClient }) {
  const [list, setList] = useState<Req[]>([]);
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("new");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await sb.from("sava_requests").select("*, agencies(name)").order("created_at", { ascending: false }).limit(300);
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

  async function setStatus(r: Req, status: Status) {
    setBusy(r.id);
    setError("");
    const { error: err } = await sb.from("sava_requests").update({ status, updated_at: new Date().toISOString() }).eq("id", r.id);
    setBusy("");
    if (err) setError("The status could not be changed.");
    else await load();
  }

  async function saveNote(r: Req, note: string) {
    const { error: err } = await sb.from("sava_requests").update({ admin_note: note.trim() || null, updated_at: new Date().toISOString() }).eq("id", r.id);
    if (err) setError("The note could not be saved.");
    else await load();
  }

  async function remove(r: Req) {
    if (!window.confirm(`Delete ${r.ref} (${r.lead.name}) for good? This cannot be undone.`)) return;
    setBusy(r.id);
    const { error: err } = await sb.from("sava_requests").delete().eq("id", r.id);
    setBusy("");
    if (err) setError("It could not be deleted.");
    else await load();
  }

  const words = plain(query).split(" ").filter(Boolean);
  const shown = list.filter((r) => {
    if (words.length > 0) {
      const hay = plain(`${r.ref} ${r.agencies?.name ?? ""} ${r.lead.name} ${r.lead.phone} ${r.hotel_name ?? ""}`);
      return words.every((w) => hay.includes(w));
    }
    return filter === "all" || r.status === filter;
  });
  const count = (s: Status) => list.filter((r) => r.status === s).length;

  return (
    <div className="space-y-4">
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <h2 className="text-lg font-extrabold uppercase tracking-wide">Turkey requests (Sava)</h2>
          <p className="mt-1 text-sm text-gray-400">
            {count("new")} new · {count("contacted")} contacted · {count("confirmed")} confirmed
          </p>
        </div>
        <button type="button" onClick={load} className={`${btnLine} w-full sm:w-auto`} disabled={loading}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" /> Refresh
        </button>
      </div>

      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, code, phone or hotel" aria-label="Search Turkey requests" className={`${field} pl-11`} />
      </div>

      {words.length === 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0">
          {filters.map(([id, name]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              aria-pressed={filter === id}
              className={`min-h-[40px] rounded-full border px-4 text-sm font-bold transition ${filter === id ? "border-red-500 bg-red-600 text-white" : "border-white/15 text-gray-300 hover:text-white"}`}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {error && <p role="alert" className="rounded-xl bg-red-600/15 p-3 text-sm font-medium text-red-300">{error}</p>}
      {shown.length === 0 && !loading && <p className={`${card} text-center text-sm text-gray-400`}>No requests here.</p>}

      {shown.map((r) => {
        const waText =
          r.lang === "en"
            ? `Hello ${r.lead.name}! This is Kushtrimi NM about your ${r.dest === "hurghada" ? "Egypt" : "Turkey"} request ${r.ref} (${nice(r.hotel_name)}, ${show(r.stay.departure)}).`
            : `Përshëndetje ${r.lead.name}! Jemi nga Kushtrimi NM për kërkesën tuaj për ${r.dest === "hurghada" ? "Egjipt" : "Turqi"} ${r.ref} (${nice(r.hotel_name)}, ${show(r.stay.departure)}).`;
        const working = busy === r.id;
        return (
          <article key={r.id} className={`${card} space-y-3`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-lg font-extrabold tracking-wide">{r.ref}</p>
                <p className="text-xs text-gray-500">{when(r.created_at)}</p>
                {r.agencies?.name && <p className="mt-1 inline-block rounded-full bg-red-600/20 px-2.5 py-0.5 text-xs font-bold text-red-300">Partner: {r.agencies.name}</p>}
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${badge[r.status]}`}>{statusName[r.status]}</span>
            </div>

            <div className="text-sm">
              <p className="font-bold">
                {nice(r.hotel_name)} {r.stars ? "★".repeat(r.stars) : ""}
              </p>
              <p className="text-gray-300">
                {nice(r.resort)}, {nice(r.dest)} · {r.board} · {nice(r.room)}
              </p>
              <p className="text-gray-300">
                {show(r.stay.departure)} - {show(plus(r.stay.departure, r.stay.nights))} · {r.stay.nights} nights · {r.stay.adults} adults
                {r.stay.childAges.length ? `, ${r.stay.childAges.length} children (${r.stay.childAges.join(", ")})` : ""}
              </p>
              <p className="text-xs text-gray-500">
                {r.stay.tour}
                {r.stay.time ? ` · flight ${r.stay.time}` : ""} · from {({ tia: "Tirana", skp: "Skopje" } as Record<string, string>)[r.stay.from ?? ""] ?? "Prishtina"}
              </p>
              <p className="mt-1 text-lg font-extrabold">€{r.price_eur}</p>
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
                    {p.type === "ADL" ? "" : "Child "}
                    <b className="text-white">
                      {p.firstName} {p.lastName}
                    </b>{" "}
                    · born {show(p.birthDate)} · passport {p.passportNumber} ({p.passportCountry})
                  </li>
                ))}
              </ul>
            </details>

            {r.notes && <p className="text-sm text-gray-300">Client note: {r.notes}</p>}

            <label className="block">
              <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-500">Your note</span>
              <input
                defaultValue={r.admin_note ?? ""}
                onBlur={(e) => {
                  if ((e.target.value.trim() || null) !== (r.admin_note ?? null)) saveNote(r, e.target.value);
                }}
                maxLength={300}
                placeholder="e.g. booked at Sava, ref 12345"
                className={field}
              />
            </label>

            <div className="grid grid-cols-2 gap-2 pt-1 sm:flex sm:flex-wrap [&>*]:w-full sm:[&>*]:w-auto">
              {r.status === "new" && (
                <button type="button" onClick={() => setStatus(r, "contacted")} disabled={working} className={btnRed}>
                  Mark contacted
                </button>
              )}
              {(r.status === "new" || r.status === "contacted") && (
                <button type="button" onClick={() => setStatus(r, "confirmed")} disabled={working} className={btnLine}>
                  Confirmed
                </button>
              )}
              {r.status !== "cancelled" && r.status !== "new" && (
                <button type="button" onClick={() => setStatus(r, "cancelled")} disabled={working} className={btnLine}>
                  Cancel
                </button>
              )}
              {(r.status === "cancelled" || r.status === "confirmed") && (
                <button type="button" onClick={() => setStatus(r, "new")} disabled={working} className={btnLine}>
                  Reopen
                </button>
              )}
              <a href={`https://wa.me/${digits(r.lead.phone)}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer" className={btnLine}>
                <MessageCircle size={16} aria-hidden="true" /> WhatsApp client
              </a>
              <button type="button" onClick={() => remove(r)} disabled={working} className={btnLine}>
                <Trash2 size={16} aria-hidden="true" /> Delete
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
