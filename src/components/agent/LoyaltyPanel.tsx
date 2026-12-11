"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Check, Gift, Search, Ticket, UserPlus } from "lucide-react";
import { btnGhost, btnLine, btnRed, card, field, label } from "./ui";

type Rules = {
  stamps_required: number;
  voucher_value: number;
  min_amount: number;
  voucher_valid_days: number | null;
  referral_stamp: boolean;
  card_valid_months: number | null;
};
type Progress = { member_id: string; in_card: number; completed: number; expires_at: string | null };
type Member = {
  id: string;
  member_code: string;
  referral_code: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  referred_by: string | null;
  consent_marketing: boolean;
  created_at: string;
};
type Stamp = {
  id: string;
  member_id: string;
  kind: "booking" | "referral" | "bonus";
  booking_ref: string | null;
  amount: number | null;
  currency: string | null;
  source_member_id: string | null;
  note: string | null;
  created_at: string;
};
type Voucher = {
  id: string;
  member_id: string;
  code: string;
  value: number;
  cycle: number;
  issued_at: string;
  expires_at: string | null;
  used_at: string | null;
};

// What the database says when it refuses something, in words the staff can read.
function explain(error: { message?: string; code?: string } | null, rules: Rules | null): string {
  const msg = error?.message ?? "";
  if (msg.includes("below_minimum")) return `Amount is below the minimum (${rules?.min_amount ?? ""}).`;
  if (msg.includes("voucher_invalid")) return "This voucher does not exist, was already used, or has expired.";
  if (msg.includes("forbidden")) return "This account is not allowed to do that.";
  if (error?.code === "23505" || msg.includes("duplicate key")) return "This booking number already has a stamp.";
  return "Something went wrong. Try again.";
}

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function LoyaltyPanel({ sb }: { sb: SupabaseClient }) {
  const [rules, setRules] = useState<Rules | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [progress, setProgress] = useState<Record<string, Progress>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [r, m, s, v, pr] = await Promise.all([
      sb.from("loyalty_settings").select("*").eq("id", 1).maybeSingle(),
      sb.from("loyalty_members").select("*").order("created_at", { ascending: false }).limit(2000),
      sb.from("loyalty_stamps").select("*").order("created_at", { ascending: false }).limit(10000),
      sb.from("loyalty_vouchers").select("*").order("issued_at", { ascending: false }).limit(2000),
      sb.rpc("loyalty_progress_all"),
    ]);
    if (r.error || m.error || s.error || v.error || pr.error) {
      setLoadError("Could not load the club data. Has supabase/loyalty.sql been run?");
    } else {
      setLoadError("");
      setRules(r.data as Rules | null);
      setMembers((m.data ?? []) as Member[]);
      setStamps((s.data ?? []) as Stamp[]);
      setVouchers((v.data ?? []) as Voucher[]);
      setProgress(Object.fromEntries(((pr.data ?? []) as Progress[]).map((x) => [x.member_id, x])));
    }
    setLoading(false);
  }, [sb]);

  useEffect(() => {
    load();
  }, [load]);

  const referralCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of members) if (m.referred_by) map.set(m.referred_by, (map.get(m.referred_by) ?? 0) + 1);
    return map;
  }, [members]);

  const openVouchers = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of vouchers) if (!v.used_at) map.set(v.member_id, (map.get(v.member_id) ?? 0) + 1);
    return map;
  }, [vouchers]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    const digits = q.replace(/\D/g, "");
    return members.filter(
      (m) =>
        `${m.first_name} ${m.last_name}`.toLowerCase().includes(q) ||
        m.member_code.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (digits.length >= 3 && m.phone.replace(/\D/g, "").includes(digits))
    );
  }, [members, query]);

  const selected = members.find((m) => m.id === selectedId) ?? null;

  if (loading) return <p className="text-center text-gray-400">Loading…</p>;
  if (loadError || !rules) {
    return <div className={`${card} text-center text-sm text-gray-300`}>{loadError || "No club rules found."}</div>;
  }

  const open = vouchers.filter((v) => !v.used_at).length;

  return (
    <div className="space-y-6">
      <div className={`${card} flex flex-wrap items-center justify-between gap-4`}>
        <div>
          <h2 className="text-lg font-extrabold uppercase">Klubi Kushtrimi</h2>
          <p className="mt-1 text-sm text-gray-400">
            {rules.stamps_required} stamps · bookings from {rules.min_amount} (EUR or CHF) · €{rules.voucher_value} voucher
            {rules.card_valid_months ? ` · card valid ${rules.card_valid_months} months` : ""}
          </p>
        </div>
        <div className="flex gap-6 text-center">
          <Stat value={members.length} name="Members" />
          <Stat value={stamps.length} name="Stamps" />
          <Stat value={open} name="Open vouchers" />
        </div>
      </div>

      <RedeemBox sb={sb} rules={rules} onDone={load} />

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="space-y-3">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            <input
              className={`${field} pl-10`}
              placeholder="Search name, phone, email or KNM code"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search members"
            />
          </div>

          <ul className="max-h-[70vh] space-y-2 overflow-y-auto pr-1">
            {shown.length === 0 && (
              <li className="px-2 py-6 text-center text-sm text-gray-500">
                {members.length === 0 ? "No members yet." : "No one found."}
              </li>
            )}
            {shown.map((m) => {
              const inCard = progress[m.id]?.in_card ?? 0;
              const vouchersOpen = openVouchers.get(m.id) ?? 0;
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(m.id)}
                    aria-pressed={selectedId === m.id}
                    className={`flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                      selectedId === m.id
                        ? "border-red-500 bg-red-600/10"
                        : "border-white/10 bg-neutral-900 hover:border-white/30"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold">
                        {m.first_name} {m.last_name}
                      </span>
                      <span className="block truncate text-xs text-gray-400">
                        {m.member_code} · {m.phone}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-extrabold text-red-400">
                        {inCard} / {rules.stamps_required}
                      </span>
                      {vouchersOpen > 0 && (
                        <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-white">
                          <Gift size={12} aria-hidden="true" /> {vouchersOpen}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          {selected ? (
            <MemberView
              key={selected.id}
              sb={sb}
              rules={rules}
              member={selected}
              members={members}
              progress={progress[selected.id]}
              stamps={stamps.filter((s) => s.member_id === selected.id)}
              vouchers={vouchers.filter((v) => v.member_id === selected.id)}
              referrals={referralCount.get(selected.id) ?? 0}
              onChanged={load}
            />
          ) : (
            <div className={`${card} flex min-h-[220px] flex-col items-center justify-center gap-3 text-center text-sm text-gray-400`}>
              <UserPlus size={28} aria-hidden="true" />
              Pick a member on the left to add a stamp or see their history.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ value, name }: { value: number; name: string }) {
  return (
    <div>
      <p className="text-2xl font-extrabold">{value}</p>
      <p className="text-[11px] uppercase tracking-wider text-gray-400">{name}</p>
    </div>
  );
}

// Type a voucher code (the customer shows it on their phone) and mark it as used.
function RedeemBox({ sb, rules, onDone }: { sb: SupabaseClient; rules: Rules; onDone: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function redeem(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim() || busy) return;
    setBusy(true);
    setMessage(null);
    const { error } = await sb.rpc("loyalty_redeem_voucher", { p_code: code.trim() });
    if (error) setMessage({ ok: false, text: explain(error, rules) });
    else {
      setMessage({ ok: true, text: `Voucher ${code.trim().toUpperCase()} marked as used.` });
      setCode("");
      onDone();
    }
    setBusy(false);
  }

  return (
    <form onSubmit={redeem} className={`${card} flex flex-wrap items-end gap-3`}>
      <div className="min-w-[200px] flex-1">
        <label htmlFor="redeem" className={label}>
          Use a voucher
        </label>
        <input
          id="redeem"
          className={`${field} uppercase`}
          placeholder="V-XXXXXXXX"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoCapitalize="characters"
        />
      </div>
      <button type="submit" className={btnLine} disabled={busy || !code.trim()}>
        <Ticket size={16} aria-hidden="true" /> Mark as used
      </button>
      {message && (
        <p role="status" className={`w-full text-sm ${message.ok ? "text-green-400" : "text-red-300"}`}>
          {message.text}
        </p>
      )}
    </form>
  );
}

function MemberView({
  sb,
  rules,
  member,
  members,
  stamps,
  progress,
  vouchers,
  referrals,
  onChanged,
}: {
  sb: SupabaseClient;
  rules: Rules;
  member: Member;
  members: Member[];
  stamps: Stamp[];
  progress: Progress | undefined;
  vouchers: Voucher[];
  referrals: number;
  onChanged: () => void;
}) {
  const [bookingRef, setBookingRef] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<"EUR" | "CHF">("EUR");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const total = stamps.length;
  const inCard = progress?.in_card ?? 0;
  const invitedBy = member.referred_by ? members.find((m) => m.id === member.referred_by) : null;
  const nameOf = (id: string | null) => {
    const m = id ? members.find((x) => x.id === id) : null;
    return m ? `${m.first_name} ${m.last_name}` : "a friend";
  };

  async function addStamp(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const value = Number(amount.replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) {
      setMessage({ ok: false, text: "Enter the booking amount." });
      return;
    }
    setBusy(true);
    setMessage(null);
    const { error } = await sb.rpc("loyalty_add_stamp", {
      p_member: member.id,
      p_booking_ref: bookingRef.trim() || null,
      p_amount: value,
      p_currency: currency,
      p_note: note.trim() || null,
    });
    if (error) setMessage({ ok: false, text: explain(error, rules) });
    else {
      setMessage({ ok: true, text: "Stamp added." });
      setBookingRef("");
      setAmount("");
      setNote("");
      onChanged();
    }
    setBusy(false);
  }

  async function redeem(code: string) {
    setBusy(true);
    setMessage(null);
    const { error } = await sb.rpc("loyalty_redeem_voucher", { p_code: code });
    if (error) setMessage({ ok: false, text: explain(error, rules) });
    else {
      setMessage({ ok: true, text: `Voucher ${code} marked as used.` });
      onChanged();
    }
    setBusy(false);
  }

  return (
    <div className="space-y-5">
      <div className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-extrabold">
              {member.first_name} {member.last_name}
            </h3>
            <p className="mt-1 text-sm text-gray-400">
              {member.member_code} · joined {date(member.created_at)}
            </p>
          </div>
          <p className="text-2xl font-extrabold text-red-400">
            {inCard} / {rules.stamps_required}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {Array.from({ length: rules.stamps_required }, (_, i) => (
            <span
              key={i}
              className={`flex h-9 w-9 items-center justify-center rounded-full ${
                i < inCard ? "bg-red-600" : "border-2 border-dashed border-neutral-600"
              }`}
            >
              {i < inCard && <Check size={16} strokeWidth={3} aria-hidden="true" />}
            </span>
          ))}
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <Row name="Phone">
            <a href={`tel:${member.phone.replace(/[^\d+]/g, "")}`} className="underline underline-offset-4">
              {member.phone}
            </a>
          </Row>
          <Row name="Email">{member.email}</Row>
          <Row name="Invite code">{member.referral_code}</Row>
          <Row name="Friends invited">{referrals}</Row>
          <Row name="Invited by">{invitedBy ? `${invitedBy.first_name} ${invitedBy.last_name}` : "—"}</Row>
          <Row name="Marketing OK">{member.consent_marketing ? "Yes" : "No"}</Row>
          <Row name="Stamps in total">{total}</Row>
          <Row name="Card valid until">
            {progress?.expires_at && inCard > 0 ? date(progress.expires_at) : "starts with the next stamp"}
          </Row>
        </dl>
      </div>

      <form onSubmit={addStamp} className={`${card} space-y-4`}>
        <h4 className="text-sm font-extrabold uppercase tracking-wider">Add a stamp for a booking</h4>
        <div className="grid gap-4 sm:grid-cols-[1fr_140px_100px]">
          <div>
            <label htmlFor="bref" className={label}>
              Booking no. (optional)
            </label>
            <input id="bref" className={field} value={bookingRef} onChange={(e) => setBookingRef(e.target.value)} />
          </div>
          <div>
            <label htmlFor="bamount" className={label}>
              Amount
            </label>
            <input
              id="bamount"
              className={field}
              inputMode="decimal"
              placeholder={`${rules.min_amount}+`}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="bcur" className={label}>
              Currency
            </label>
            <select
              id="bcur"
              className={field}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as "EUR" | "CHF")}
            >
              <option value="EUR">EUR</option>
              <option value="CHF">CHF</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="bnote" className={label}>
            Note (optional)
          </label>
          <input id="bnote" className={field} placeholder="Antalya, flight, hotel…" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <button type="submit" className={btnRed} disabled={busy}>
          <Check size={16} aria-hidden="true" /> Add stamp
        </button>
        {message && (
          <p role="status" className={`text-sm ${message.ok ? "text-green-400" : "text-red-300"}`}>
            {message.text}
          </p>
        )}
      </form>

      {vouchers.length > 0 && (
        <div className={card}>
          <h4 className="text-sm font-extrabold uppercase tracking-wider">Vouchers</h4>
          <ul className="mt-3 divide-y divide-white/10">
            {vouchers.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-bold">
                    €{v.value} · {v.code}
                  </p>
                  <p className="text-xs text-gray-400">
                    Issued {date(v.issued_at)}
                    {v.expires_at ? ` · expires ${date(v.expires_at)}` : ""}
                  </p>
                </div>
                {v.used_at ? (
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Used {date(v.used_at)}
                  </span>
                ) : (
                  <button type="button" className={btnGhost} disabled={busy} onClick={() => redeem(v.code)}>
                    Mark as used
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={card}>
        <h4 className="text-sm font-extrabold uppercase tracking-wider">History</h4>
        {stamps.length === 0 ? (
          <p className="mt-3 text-sm text-gray-500">No stamps yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-white/10">
            {stamps.map((s) => (
              <li key={s.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-semibold">
                    {s.kind === "referral"
                      ? `Friend: ${nameOf(s.source_member_id)}`
                      : s.kind === "bonus"
                        ? "Bonus"
                        : s.booking_ref
                          ? `Booking ${s.booking_ref}`
                          : "Booking"}
                  </p>
                  {s.note && <p className="text-xs text-gray-400">{s.note}</p>}
                </div>
                <div className="shrink-0 text-right">
                  {s.amount != null && (
                    <p className="font-semibold">
                      {s.amount} {s.currency}
                    </p>
                  )}
                  <p className="text-xs text-gray-400">{date(s.created_at)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Row({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-white/5 py-1.5">
      <dt className="text-gray-400">{name}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}
