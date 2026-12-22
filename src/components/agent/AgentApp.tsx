"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { Bell, BellOff, BedDouble, Gift, LogOut, Megaphone, Plane, Ticket, Users } from "lucide-react";
import { getSupabase } from "@/lib/supabase-browser";
import { adminPushState, disableAdminPush, enableAdminPush } from "@/lib/admin-push";
import type { PushState } from "@/lib/push";
import HotelsPanel, { type AgentHotel } from "./HotelsPanel";
import OffersPanel from "./OffersPanel";
import LoyaltyPanel from "./LoyaltyPanel";
import GiftPanel from "./GiftPanel";
import PackagesPanel from "./PackagesPanel";
import PartnersPanel from "./PartnersPanel";
import { btnRed, card, field, label } from "./ui";

// The private agent panel. It covers the whole screen (no website menu or buttons),
// and only an account listed in the site_admins table can save anything.
export default function AgentApp({ hotels }: { hotels: AgentHotel[] }) {
  const sb = getSupabase();
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [tab, setTab] = useState<"offers" | "hotels" | "club" | "gifts" | "egypt" | "partners">("offers");

  useEffect(() => {
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data } = sb.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  // Logged in, but is this account allowed to edit the website?
  useEffect(() => {
    if (!sb || !session) return;
    let alive = true;
    sb.from("site_admins")
      .select("user_id")
      .eq("user_id", session.user.id)
      .then(({ data }) => {
        if (alive) setIsAdmin(!!data && data.length > 0);
      });
    return () => {
      alive = false;
    };
  }, [sb, session]);

  // Notifications of new requests on this phone / computer
  const [push, setPush] = useState<PushState>("off");
  const [pushBusy, setPushBusy] = useState(false);
  useEffect(() => {
    if (isAdmin) adminPushState().then(setPush);
  }, [isAdmin]);
  async function togglePush() {
    if (pushBusy) return;
    setPushBusy(true);
    setPush(push === "on" ? await disableAdminPush() : await enableAdminPush());
    setPushBusy(false);
  }

  let body;
  if (!sb) {
    body = (
      <Notice title="Not connected">
        The website has no Supabase keys yet (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY).
      </Notice>
    );
  } else if (checking) {
    body = <p className="text-center text-gray-400">Loading…</p>;
  } else if (!session) {
    body = <Login />;
  } else if (!isAdmin) {
    body = (
      <Notice title="No access">
        This account is not an admin. Add it to the site_admins table in Supabase.
        <button type="button" className={`${btnRed} mt-5`} onClick={() => sb.auth.signOut()}>
          Sign out
        </button>
      </Notice>
    );
  } else {
    body = (
      <>
        {/* Phones: tab bar fixed at the bottom (thumb reach). Bigger screens: pills at the top. */}
        <nav
          aria-label="Sections"
          className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t border-white/10 bg-black/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:static sm:mb-6 sm:flex sm:gap-1 sm:rounded-full sm:border sm:bg-neutral-900 sm:p-1 sm:pb-1"
        >
          {(
            [
              ["offers", "Offers", Megaphone],
              ["hotels", "Hotels", BedDouble],
              ["club", "Club", Gift],
              ["gifts", "Gifts", Ticket],
              ["egypt", "Trips", Plane],
              ["partners", "Partners", Users],
            ] as const
          ).map(([id, name, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                document.getElementById("agent-scroll")?.scrollTo({ top: 0 });
              }}
              aria-pressed={tab === id}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-1 text-[10px] font-bold transition sm:min-h-[44px] sm:flex-1 sm:flex-row sm:gap-2 sm:rounded-full sm:text-sm ${
                tab === id ? "text-red-500 sm:bg-red-600 sm:text-white" : "text-gray-400 hover:text-white sm:text-gray-300"
              }`}
            >
              <Icon size={20} aria-hidden="true" /> {name}
            </button>
          ))}
        </nav>
        {tab === "offers" && <OffersPanel sb={sb} />}
        {tab === "hotels" && <HotelsPanel sb={sb} hotels={hotels} />}
        {tab === "club" && <LoyaltyPanel sb={sb} />}
        {tab === "gifts" && <GiftPanel sb={sb} />}
        {tab === "egypt" && <PackagesPanel sb={sb} />}
        {tab === "partners" && <PartnersPanel sb={sb} />}
      </>
    );
  }

  return (
    <div id="agent-scroll" className="fixed inset-0 z-[1000] overflow-y-auto bg-black text-white">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-black/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <p className="text-sm font-extrabold uppercase tracking-[0.2em]">
            Kushtrimi <span className="text-red-500">Agent</span>
          </p>
          <div className="flex items-center gap-1">
          {isAdmin && push !== "unsupported" && (
            <button
              type="button"
              onClick={togglePush}
              disabled={pushBusy || push === "denied"}
              title={push === "denied" ? "Notifications are blocked in this browser's settings" : undefined}
              aria-pressed={push === "on"}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition sm:gap-2 sm:text-sm hover:bg-white/10 disabled:opacity-50 ${
                push === "on" ? "text-green-400" : "text-gray-300 hover:text-white"
              }`}
            >
              {push === "on" ? <Bell size={18} /> : <BellOff size={18} />}
              <span className="hidden sm:inline">{push === "on" ? "Alerts on" : push === "denied" ? "Alerts blocked" : "Turn on alerts"}</span>
              <span className="sm:hidden">{push === "on" ? "On" : "Alerts"}</span>
            </button>
          )}
          {session && sb && (
            <button
              type="button"
              onClick={() => sb.auth.signOut()}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full px-3 text-sm text-gray-300 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut size={18} aria-label="Sign out" /> <span className="hidden sm:inline">Sign out</span>
            </button>
          )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-28 pt-5 sm:pb-24 sm:pt-6">{body}</main>
    </div>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={`${card} mx-auto max-w-md text-center`}>
      <h1 className="text-xl font-extrabold uppercase">{title}</h1>
      <div className="mt-3 text-sm text-gray-400">{children}</div>
    </div>
  );
}

function Login() {
  const sb = getSupabase()!;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // After 5 wrong tries the form waits a minute (Supabase also limits tries by itself).
  const [fails, setFails] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);

  return (
    <form
      className={`${card} mx-auto mt-10 max-w-sm space-y-4`}
      onSubmit={async (e) => {
        e.preventDefault();
        if (Date.now() < lockedUntil) {
          setError("Too many tries. Wait a minute and try again.");
          return;
        }
        setBusy(true);
        setError("");
        const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
        if (error) {
          setError("Wrong e-mail or password.");
          const next = fails + 1;
          setFails(next);
          if (next >= 5) {
            setLockedUntil(Date.now() + 60_000);
            setFails(0);
          }
        }
        setBusy(false);
      }}
    >
      <h1 className="text-center text-xl font-extrabold uppercase tracking-wide">Agent login</h1>
      <div>
        <label className={label} htmlFor="lg-email">E-mail</label>
        <input id="lg-email" type="email" autoComplete="username" required className={field} value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label className={label} htmlFor="lg-pass">Password</label>
        <input id="lg-pass" type="password" autoComplete="current-password" required className={field} value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button type="submit" className={`${btnRed} w-full`} disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
