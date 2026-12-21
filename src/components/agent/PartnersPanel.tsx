"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { KeyRound, Plus, RefreshCw } from "lucide-react";
import { btnLine, btnRed, card, field, label } from "./ui";

type Agency = { id: string; name: string; email: string | null; commission_pct: number; active: boolean; created_at: string };
type Stat = { agency_id: string; status: string; price_eur: number; commission_pct: number | null };

const errors: Record<string, string> = {
  bad_name: "The agency name must have 2 to 80 letters.",
  bad_email: "The email is not valid.",
  weak_password: "The password needs at least 10 characters.",
  bad_commission: "The commission must be between 0 and 30.",
  email_taken: "This email already has an account.",
  create_failed: "The account could not be created. Try again.",
  not_found: "Agency not found.",
  update_failed: "The password could not be changed.",
};

// Partner agencies (B2B): create their login, switch them off, change the commission, and see what each earned.
export default function PartnersPanel({ sb }: { sb: SupabaseClient }) {
  const [agencies, setAgencies] = useState<Agency[] | null>(null);
  const [stats, setStats] = useState<Stat[]>([]);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pct, setPct] = useState("5");

  const load = useCallback(async () => {
    const [a, r] = await Promise.all([
      sb.from("agencies").select("*").order("created_at", { ascending: false }),
      sb.from("egypt_requests").select("agency_id,status,price_eur,commission_pct").not("agency_id", "is", null).limit(2000),
    ]);
    if (a.error) return setError(a.error.message);
    setAgencies((a.data ?? []) as Agency[]);
    setStats((r.data ?? []) as Stat[]);
  }, [sb]);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = useMemo(() => {
    const m = new Map<string, { requests: number; confirmed: number; sales: number; commission: number }>();
    for (const s of stats) {
      const t = m.get(s.agency_id) ?? { requests: 0, confirmed: 0, sales: 0, commission: 0 };
      t.requests += 1;
      if (s.status === "confirmed") {
        t.confirmed += 1;
        t.sales += s.price_eur;
        t.commission += (s.price_eur * (s.commission_pct ?? 0)) / 100;
      }
      m.set(s.agency_id, t);
    }
    return m;
  }, [stats]);

  async function call(body: Record<string, unknown>) {
    const { data, error: err } = await sb.functions.invoke("partner-admin", { body });
    if (err) {
      // The function answers with a JSON error code even on a 4xx
      try {
        const j = await (err as { context?: Response }).context?.json();
        return { error: (j?.error as string) ?? "error" };
      } catch {
        return { error: "error" };
      }
    }
    return data as { ok?: boolean; error?: string };
  }

  async function create(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNote("");
    const r = await call({ action: "create", name, email, password, commission_pct: Number(pct) });
    setBusy(false);
    if (r.error) return setError(errors[r.error] ?? "Something went wrong.");
    setNote(`Account created for ${name}. Give them the email and the password you typed.`);
    setName("");
    setEmail("");
    setPassword("");
    setPct("5");
    void load();
  }

  async function toggle(a: Agency) {
    await sb.from("agencies").update({ active: !a.active }).eq("id", a.id);
    void load();
  }

  async function setCommission(a: Agency) {
    const v = window.prompt(`Commission for ${a.name} (%)`, String(a.commission_pct));
    if (v === null) return;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 30) return setError(errors.bad_commission);
    await sb.from("agencies").update({ commission_pct: n }).eq("id", a.id);
    void load();
  }

  async function newPassword(a: Agency) {
    const v = window.prompt(`New password for ${a.name} (at least 10 characters)`);
    if (!v) return;
    setError("");
    setNote("");
    const r = await call({ action: "set_password", agency_id: a.id, password: v });
    if (r.error) return setError(errors[r.error] ?? "Something went wrong.");
    setNote(`Password changed for ${a.name}.`);
  }

  return (
    <div className="space-y-6">
      <form onSubmit={create} className={`${card} space-y-4`}>
        <h2 className="text-lg font-extrabold">New partner agency</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="pa-name">Agency name</label>
            <input id="pa-name" className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="RM Travel" required />
          </div>
          <div>
            <label className={label} htmlFor="pa-email">Login email</label>
            <input id="pa-email" type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className={label} htmlFor="pa-pass">Password (min 10)</label>
            <input id="pa-pass" type="text" autoComplete="off" className={field} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={10} />
          </div>
          <div>
            <label className={label} htmlFor="pa-pct">Commission %</label>
            <input id="pa-pct" type="number" min={0} max={30} step="0.5" className={field} value={pct} onChange={(e) => setPct(e.target.value)} required />
          </div>
        </div>
        {error && <p role="alert" className="text-sm font-semibold text-red-300">{error}</p>}
        {note && <p className="text-sm font-semibold text-green-300">{note}</p>}
        <button type="submit" disabled={busy} className={`${btnRed} w-full sm:w-auto`}>
          <Plus size={16} aria-hidden="true" /> {busy ? "Creating..." : "Create account"}
        </button>
        <p className="text-xs text-gray-500">They log in at kushtriminm.com/partner. Send them the password yourself (WhatsApp or phone).</p>
      </form>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold">Partner agencies</h2>
        <button type="button" onClick={load} className={btnLine}>
          <RefreshCw size={16} aria-hidden="true" /> Refresh
        </button>
      </div>

      {agencies === null && <p className="text-sm text-gray-400">Loading...</p>}
      {agencies && agencies.length === 0 && <p className={`${card} text-sm text-gray-300`}>No partner agencies yet.</p>}

      {(agencies ?? []).map((a) => {
        const t = totals.get(a.id) ?? { requests: 0, confirmed: 0, sales: 0, commission: 0 };
        return (
          <article key={a.id} className={`${card} space-y-3`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-lg font-extrabold">{a.name}</p>
                <p className="break-all text-xs text-gray-400">{a.email} · commission {a.commission_pct}%</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${a.active ? "bg-green-600/20 text-green-300" : "bg-red-600/20 text-red-300"}`}>
                {a.active ? "Active" : "Off"}
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              <div className="rounded-xl bg-black/40 p-3"><dt className="text-xs text-gray-400">Requests</dt><dd className="text-lg font-extrabold">{t.requests}</dd></div>
              <div className="rounded-xl bg-black/40 p-3"><dt className="text-xs text-gray-400">Confirmed</dt><dd className="text-lg font-extrabold">{t.confirmed}</dd></div>
              <div className="rounded-xl bg-black/40 p-3"><dt className="text-xs text-gray-400">Sales</dt><dd className="text-lg font-extrabold">€{t.sales.toLocaleString("en-US")}</dd></div>
              <div className="rounded-xl bg-black/40 p-3"><dt className="text-xs text-gray-400">Commission owed</dt><dd className="text-lg font-extrabold text-green-300">€{t.commission.toFixed(2)}</dd></div>
            </dl>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&>*]:w-full sm:[&>*]:w-auto">
              <button type="button" onClick={() => toggle(a)} className={btnLine}>{a.active ? "Switch off" : "Switch on"}</button>
              <button type="button" onClick={() => setCommission(a)} className={btnLine}>Change commission</button>
              <button type="button" onClick={() => newPassword(a)} className={`${btnLine} col-span-2`}>
                <KeyRound size={16} aria-hidden="true" /> New password
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
