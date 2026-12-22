"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { Loader2, LogOut, RefreshCw } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { getPartnerSupabase } from "@/lib/supabase-partner";
import EgyptView from "@/components/egypt/EgyptView";
import SavaView from "@/components/sava/SavaView";
import { euro2, show, type PartnerInfo } from "@/components/egypt/shared";

type Agency = { id: string; name: string; commission_type: "pct" | "per_person"; commission_value: number };
type Row = {
  ref: string; created_at: string; status: string; hotel_name: string | null; room: string | null; board: string | null;
  price_eur: number; commission_eur: number | null; kind?: string; departure: string; nights: number; travellers: number; client: string;
};

const words = {
  sq: {
    title: "Hyrje për agjenci partnere",
    intro: "Rezervoni paketat charter për Egjipt dhe Antalya 2027 me çmimin e Kushtrimi NM. Për Egjiptin fitoni komision për çdo rezervim të konfirmuar.",
    email: "Email", password: "Fjalëkalimi", login: "Hyr", wrong: "Email ose fjalëkalim i gabuar.", noAgency: "Kjo llogari nuk është agjenci partnere ose është çaktivizuar.",
    out: "Dil", book: "Egjipt", antalya: "Antalya", requests: "Kërkesat", noCommission: "Pa komision (çmim si klientët)", mine: "Kërkesat e mia", commission: "Komisioni", refresh: "Rifresko", none: "Ende nuk keni kërkesa.",
    client: "Klienti", price: "Çmimi", yourCommission: "Komisioni juaj", loading: "Duke ngarkuar...",
    status: {
      new: "Në pritje te Kushtrimi NM", sent: "Në proces, në pritje të konfirmimit", confirmed: "Konfirmuar. Kushtrimi NM do t'ju dërgojë të dhënat e pagesës.",
      declined: "Nuk u pranua nga hoteli", cancelled: "Anuluar", failed: "Në shqyrtim nga Kushtrimi NM",
    } as Record<string, string>,
    help: "Pyetje? WhatsApp +383 49 833 888",
  },
  en: {
    title: "Partner agency login",
    intro: "Book charter packages for Egypt and Antalya 2027 at the Kushtrimi NM price. For Egypt you earn a commission on every confirmed booking.",
    email: "Email", password: "Password", login: "Log in", wrong: "Wrong email or password.", noAgency: "This account is not a partner agency, or it is switched off.",
    out: "Log out", book: "Egypt", antalya: "Antalya", requests: "Requests", noCommission: "No commission (customer price)", mine: "My requests", commission: "Commission", refresh: "Refresh", none: "You have no requests yet.",
    client: "Client", price: "Price", yourCommission: "Your commission", loading: "Loading...",
    status: {
      new: "Waiting for Kushtrimi NM", sent: "In progress, waiting for confirmation", confirmed: "Confirmed. Kushtrimi NM will send you the payment details.",
      declined: "Not accepted by the hotel", cancelled: "Cancelled", failed: "Being checked by Kushtrimi NM",
    } as Record<string, string>,
    help: "Questions? WhatsApp +383 49 833 888",
  },
};

export default function PartnerView() {
  const sb = getPartnerSupabase();
  const { lang } = useLang();
  const t = words[lang];

  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [agency, setAgency] = useState<Agency | null | undefined>(undefined); // undefined = not asked yet
  const [tab, setTab] = useState<"book" | "antalya" | "mine">("book");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sb) return setChecking(false);
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  // Is the logged-in account a partner agency?
  useEffect(() => {
    if (!sb || !session) return void setAgency(undefined);
    let alive = true;
    sb.rpc("my_agency").then(({ data }) => {
      if (alive) setAgency((data as Agency | null) ?? null);
    });
    return () => {
      alive = false;
    };
  }, [sb, session]);

  async function login(e: FormEvent) {
    e.preventDefault();
    if (!sb || busy) return;
    setBusy(true);
    setError("");
    const { error: err } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (err) setError(t.wrong);
    setBusy(false);
  }

  const inputClass =
    "w-full min-h-[48px] rounded-xl border border-white/15 bg-neutral-950 px-4 text-sm text-white placeholder:text-gray-500 focus:border-red-500 focus:outline-none";

  // Not logged in
  if (!sb || checking || !session) {
    return (
      <section className="px-5 pb-24 pt-36">
        <div className="mx-auto max-w-md rounded-3xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">Partner</p>
          <h1 className="mt-2 text-2xl font-extrabold">{t.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-gray-300">{t.intro}</p>
          {checking ? (
            <p className="mt-6 flex items-center gap-2 text-sm text-gray-400"><Loader2 size={16} className="animate-spin" /> {t.loading}</p>
          ) : (
            <form onSubmit={login} className="mt-6 space-y-3">
              <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.email} aria-label={t.email} className={inputClass} />
              <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t.password} aria-label={t.password} className={inputClass} />
              {error && <p role="alert" className="text-sm font-semibold text-red-400">{error}</p>}
              <button type="submit" disabled={busy} className="inline-flex min-h-[50px] w-full items-center justify-center rounded-full bg-red-600 px-6 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-50">
                {busy ? <Loader2 size={16} className="animate-spin" /> : t.login}
              </button>
            </form>
          )}
          <p className="mt-6 text-center text-xs text-gray-500">{t.help}</p>
        </div>
      </section>
    );
  }

  // Logged in: waiting for the answer
  if (agency === undefined) {
    return (
      <section className="px-5 pb-24 pt-40 text-center text-sm text-gray-400">
        <Loader2 size={18} className="mx-auto animate-spin" />
      </section>
    );
  }

  // Logged in, but not a partner
  if (agency === null) {
    return (
      <section className="px-5 pb-24 pt-36">
        <div className="mx-auto max-w-md rounded-3xl border border-white/10 bg-neutral-900 p-6 text-center">
          <p className="text-sm text-gray-300">{t.noAgency}</p>
          <button type="button" onClick={() => sb.auth.signOut()} className="mt-5 inline-flex min-h-[46px] items-center justify-center rounded-full border border-white/25 px-6 text-sm font-bold">
            {t.out}
          </button>
        </div>
      </section>
    );
  }

  const partner: PartnerInfo = { sb, name: agency.name, type: agency.commission_type, value: Number(agency.commission_value) };

  // The bar floats over the photo while booking (so it takes no room of its own) and sits normally on the list page.
  const bar = (
    <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-full border border-white/15 bg-black/45 py-1.5 pl-4 pr-1.5 shadow-lg shadow-black/40 backdrop-blur-md">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" aria-hidden="true" />
        <div className="min-w-0 leading-tight">
          <p className="hidden text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 sm:block">Partner</p>
          <p className="truncate text-sm font-extrabold">{agency.name}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <div className="flex gap-0.5 rounded-full bg-white/10 p-0.5">
          {(["book", "antalya", "mine"] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-pressed={tab === id}
              className={`min-h-[38px] rounded-full px-3.5 text-xs font-bold transition sm:px-5 sm:text-sm ${tab === id ? "bg-red-600 text-white" : "text-gray-200 hover:text-white"}`}
            >
              {id === "book" ? t.book : id === "antalya" ? t.antalya : t.requests}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => sb.auth.signOut()} aria-label={t.out} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );

  return tab === "book" || tab === "antalya" ? (
    <div className="relative">
      <div className="absolute inset-x-0 top-[76px] z-30 px-3 sm:top-[104px] sm:px-5">{bar}</div>
      {tab === "book" ? <EgyptView partner={partner} /> : <SavaView initial="antalya" partner={partner} />}
    </div>
  ) : (
    <>
      <div className="px-3 pt-[88px] sm:px-5 sm:pt-28">{bar}</div>
      <MyRequests partner={partner} lang={lang} />
    </>
  );
}

function MyRequests({ partner, lang }: { partner: PartnerInfo; lang: "sq" | "en" }) {
  const t = words[lang];
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    const { data } = await partner.sb.rpc("partner_requests");
    setRows((data as Row[] | null) ?? []);
    setBusy(false);
  }, [partner.sb]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="px-4 pb-24 pt-6 sm:px-5">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{t.mine}</h2>
          <button type="button" onClick={load} disabled={busy} className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-bold disabled:opacity-50">
            <RefreshCw size={14} className={busy ? "animate-spin" : ""} /> {t.refresh}
          </button>
        </div>
        {rows === null && <p className="mt-6 text-sm text-gray-400">{t.loading}</p>}
        {rows && rows.length === 0 && <p className="mt-6 rounded-2xl border border-white/10 bg-neutral-900 p-6 text-center text-sm text-gray-300">{t.none}</p>}
        <ul className="mt-4 space-y-3">
          {(rows ?? []).map((r) => {
            const com = Number(r.commission_eur ?? 0);
            return (
              <li key={r.ref} className="rounded-2xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold tracking-wider text-gray-400">{r.ref}</p>
                    <p className="mt-0.5 font-extrabold leading-snug">{r.hotel_name}</p>
                    <p className="text-sm text-gray-300">{show(r.departure)} · {r.nights} {lang === "sq" ? "net" : "nights"} · {r.travellers} {lang === "sq" ? "persona" : "guests"}</p>
                    <p className="text-sm text-gray-400">{t.client}: {r.client}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-lg font-extrabold leading-none">{euro2(r.price_eur)}</p>
                    {r.kind === "sava" ? (
                      <p className="mt-1 text-xs font-bold text-gray-400">{t.noCommission}</p>
                    ) : (
                      <p className="mt-1 text-xs font-bold text-green-400">{t.yourCommission}: {euro2(com)}</p>
                    )}
                  </div>
                </div>
                <p className={`mt-3 rounded-xl px-3 py-2 text-sm font-semibold ${r.status === "confirmed" ? "bg-green-600/15 text-green-300" : r.status === "declined" || r.status === "cancelled" ? "bg-red-600/15 text-red-300" : "bg-white/5 text-gray-200"}`}>
                  {t.status[r.status] ?? r.status}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
