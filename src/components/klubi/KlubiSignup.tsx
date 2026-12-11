"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Gift, Users } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { recover, saveToken, savedToken, signup } from "@/lib/loyalty";

const text = {
  sq: {
    eyebrow: "Klubi Kushtrimi",
    title: "Çdo rezervim të afron me një voucher.",
    intro:
      "Regjistrohu falas. Merr një vulë për çdo rezervim prej €100 / CHF 100 e lart dhe një vulë tjetër kur një shok që ke ftuar bën blerjen e parë. Pas 9 vulave merr voucher €25 për rezervimin e 10-të.",
    steps: [
      "1 vulë për çdo rezervim ose blerje prej €100 / CHF 100 e lart: pushime, bileta avioni, hotele, udhëtime me guidë, çdo shërbim.",
      "1 vulë kur shoku ose shoqja që ke ftuar bën blerjen e parë.",
      "Pas 9 vulave: voucher €25 për rezervimin e 10-të. Pastaj nis një kartë e re.",
    ],
    quick: "Regjistrohu falas",
    fine: "Karta vlen 6 muaj nga vula e parë. Nëse nuk plotësohet brenda kësaj kohe, nis një kartë e re. Vula jepet për rezervime nga €100 / CHF 100. Voucheri përdoret për rezervimin e radhës.",
    have: "Ke tashmë një kartë?",
    open: "Hap kartën time",
    loginLink: "Hyr me email dhe telefon",
    signupLink: "Regjistrohu si anëtar i ri",
    loginTitle: "Hyr në kartën tënde",
    loginHelp: "Shkruaj emailin dhe numrin e telefonit me të cilët u regjistrove.",
    loginSubmit: "Hap kartën",
    loginErrors: {
      not_found: "Nuk e gjetëm kartën. Kontrollo emailin dhe numrin e telefonit, ose na shkruaj në WhatsApp.",
      rate_limited: "Shumë përpjekje. Provo përsëri pas pak ose na shkruaj në WhatsApp.",
      offline: "Nuk u lidh me serverin. Provo përsëri.",
      unknown: "Diçka shkoi keq. Provo përsëri.",
    },
    first: "Emri",
    last: "Mbiemri",
    email: "Email",
    phone: "Numri i telefonit",
    phoneHint: "Me prefiks, p.sh. +383 49 000 000",
    invite: "Kodi i ftesës (opsionale)",
    consent: "Dua të marr oferta dhe lajme nga Kushtrimi NM me email ose WhatsApp. Mund të ndalohet kurdo.",
    submit: "Krijo kartën time",
    busy: "Duke e krijuar…",
    errors: {
      invalid_input: "Plotëso emrin, mbiemrin dhe numrin e telefonit.",
      invalid_email: "Email-i nuk duket i saktë.",
      email_exists: "Ky email është tashmë i regjistruar. Hyr me email dhe telefon për të hapur kartën.",
      rate_limited: "Shumë përpjekje. Provo përsëri pas pak ose na shkruaj në WhatsApp.",
      offline: "Shërbimi nuk është i lidhur tani. Provo përsëri pak më vonë.",
      unknown: "Diçka shkoi keq. Provo përsëri.",
    },
  },
  en: {
    eyebrow: "Kushtrimi Club",
    title: "Every booking brings you closer to a voucher.",
    intro:
      "Sign up for free. Earn a stamp for every booking of €100 / CHF 100 or more, and another when a friend you invited makes their first booking. After 9 stamps you get a €25 voucher for your 10th booking.",
    steps: [
      "1 stamp for every booking or purchase of €100 / CHF 100 or more: holidays, flight tickets, hotels, guided trips, any service.",
      "1 stamp when a friend you invited makes their first booking.",
      "After 9 stamps: a €25 voucher for your 10th booking. Then a new card starts.",
    ],
    quick: "Sign up for free",
    fine: "A card is valid for 6 months from its first stamp. If it is not full by then, a new card starts. A stamp is given for bookings from €100 / CHF 100. The voucher is used on your next booking.",
    have: "Already have a card?",
    open: "Open my card",
    loginLink: "Log in with email and phone",
    signupLink: "Sign up as a new member",
    loginTitle: "Open your card",
    loginHelp: "Enter the email and phone number you signed up with.",
    loginSubmit: "Open my card",
    loginErrors: {
      not_found: "We could not find your card. Check your email and phone number, or message us on WhatsApp.",
      rate_limited: "Too many attempts. Try again in a little while or message us on WhatsApp.",
      offline: "Could not reach the server. Please try again.",
      unknown: "Something went wrong. Please try again.",
    },
    first: "First name",
    last: "Last name",
    email: "Email",
    phone: "Phone number",
    phoneHint: "With country code, e.g. +383 49 000 000",
    invite: "Invite code (optional)",
    consent: "I would like to receive offers and news from Kushtrimi NM by email or WhatsApp. You can stop this any time.",
    submit: "Create my card",
    busy: "Creating…",
    errors: {
      invalid_input: "Please fill in your first name, last name and phone number.",
      invalid_email: "That email does not look right.",
      email_exists: "This email is already registered. Log in with your email and phone to open your card.",
      rate_limited: "Too many attempts. Try again in a little while or message us on WhatsApp.",
      offline: "The service is not connected right now. Please try again in a moment.",
      unknown: "Something went wrong. Please try again.",
    },
  },
};

const input =
  "w-full min-h-[48px] rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-base text-white placeholder:text-gray-500 transition focus:border-red-500 focus:bg-white/[0.06] focus:outline-none";
const labelCls = "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-400";

export default function KlubiSignup() {
  const { lang } = useLang();
  const t = text[lang];
  const router = useRouter();
  const [form, setForm] = useState({ first: "", last: "", email: "", phone: "", ref: "" });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<keyof typeof text.sq.errors | "">("");
  const [hasCard, setHasCard] = useState(false);
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [login, setLogin] = useState({ email: "", phone: "" });
  const [loginError, setLoginError] = useState<keyof typeof text.sq.loginErrors | "">("");

  useEffect(() => {
    // An invite link looks like /klubi?ref=ABC12345. Read it on the device (not on the server).
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref) setForm((f) => ({ ...f, ref: ref.toUpperCase().slice(0, 12) }));
    setHasCard(!!savedToken());
  }, []);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const result = await signup({ ...form, consent });
    if (result.ok) {
      saveToken(result.token);
      router.push(`/klubi/card#${result.token}`);
      return;
    }
    setError(result.error);
    setBusy(false);
  }

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setLoginError("");
    const result = await recover(login.email, login.phone);
    if (result.ok) {
      saveToken(result.token);
      router.push(`/klubi/card#${result.token}`);
      return;
    }
    setLoginError(result.error);
    setBusy(false);
  }

  return (
    <section className="mx-auto max-w-5xl px-4 pb-20 pt-24 sm:px-5 sm:pb-24 sm:pt-40">
      <div className="grid gap-8 lg:grid-cols-[1fr_440px] lg:gap-16">
        {/* On a phone the form comes first, the explanation after it */}
        <div className="order-2 lg:order-1">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-red-500">{t.eyebrow}</p>
          <h1 className="mt-3 text-[26px] font-extrabold leading-[1.1] sm:mt-4 sm:text-5xl lg:text-5xl">{t.title}</h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-gray-300 sm:mt-5 sm:text-base">{t.intro}</p>

          <ul className="mt-6 space-y-2.5 sm:mt-8 sm:space-y-3">
            {t.steps.map((step, i) => {
              const Icon = [Check, Users, Gift][i];
              return (
                <li key={step} className="flex gap-3.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 sm:gap-4 sm:p-4">
                  <Icon size={22} className="mt-0.5 shrink-0 text-red-500" aria-hidden="true" />
                  <span className="text-[13.5px] leading-relaxed text-gray-200 sm:text-sm">{step}</span>
                </li>
              );
            })}
          </ul>

          {hasCard && (
            <p className="mt-6 hidden text-sm text-gray-400 lg:block">
              {t.have}{" "}
              <Link
                href={`/klubi/card#${savedToken() ?? ""}`}
                className="font-semibold text-white underline decoration-red-500 underline-offset-4"
              >
                {t.open}
              </Link>
            </p>
          )}
        </div>

        <div className={`order-1 lg:hidden ${mode === "login" ? "hidden" : ""}`}>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-500">{t.eyebrow}</p>
          <h1 className="mt-2 text-[28px] font-extrabold leading-[1.1]">{t.quick}</h1>
          {hasCard && (
            <p className="mt-2 text-sm text-gray-400">
              {t.have}{" "}
              <Link
                href={`/klubi/card#${savedToken() ?? ""}`}
                className="font-semibold text-white underline decoration-red-500 underline-offset-4"
              >
                {t.open}
              </Link>
            </p>
          )}
        </div>

        {mode === "login" ? (
          <form
            onSubmit={submitLogin}
            className="order-1 space-y-4 rounded-3xl border border-white/10 bg-neutral-950 p-4 sm:p-7 lg:order-2"
            noValidate
          >
            <h2 className="text-2xl font-extrabold">{t.loginTitle}</h2>
            <p className="text-sm text-gray-400">{t.loginHelp}</p>
            <div>
              <label htmlFor="l-email" className={labelCls}>{t.email}</label>
              <input id="l-email" maxLength={254} type="email" inputMode="email" className={input} autoComplete="email" value={login.email} onChange={(e) => setLogin((l) => ({ ...l, email: e.target.value }))} required />
            </div>
            <div>
              <label htmlFor="l-phone" className={labelCls}>{t.phone}</label>
              <input id="l-phone" maxLength={30} type="tel" inputMode="tel" className={input} autoComplete="tel" placeholder="+383 49 000 000" value={login.phone} onChange={(e) => setLogin((l) => ({ ...l, phone: e.target.value }))} required />
            </div>
            {loginError && (
              <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {t.loginErrors[loginError]}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="press flex min-h-[52px] w-full items-center justify-center rounded-full bg-red-600 px-6 text-base font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              {busy ? t.busy : t.loginSubmit}
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className="block w-full min-h-[44px] text-center text-sm font-semibold text-gray-300 underline decoration-red-500 underline-offset-4"
            >
              {t.signupLink}
            </button>
          </form>
        ) : (
        <form
            onSubmit={submit}
            className="order-1 space-y-4 rounded-3xl border border-white/10 bg-neutral-950 p-4 sm:p-7 lg:order-2"
            noValidate
          >
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label htmlFor="k-first" className={labelCls}>{t.first}</label>
                <input id="k-first" maxLength={60} className={input} autoComplete="given-name" value={form.first} onChange={set("first")} required />
              </div>
              <div>
                <label htmlFor="k-last" className={labelCls}>{t.last}</label>
                <input id="k-last" maxLength={60} className={input} autoComplete="family-name" value={form.last} onChange={set("last")} required />
              </div>
            </div>
            <div>
              <label htmlFor="k-email" className={labelCls}>{t.email}</label>
              <input id="k-email" maxLength={254} type="email" inputMode="email" className={input} autoComplete="email" value={form.email} onChange={set("email")} required />
            </div>
            <div>
              <label htmlFor="k-phone" className={labelCls}>{t.phone}</label>
              <input id="k-phone" maxLength={30} type="tel" inputMode="tel" className={input} autoComplete="tel" placeholder="+383 49 000 000" value={form.phone} onChange={set("phone")} required />
              <p className="mt-1.5 text-xs text-gray-500">{t.phoneHint}</p>
            </div>
            <div>
              <label htmlFor="k-ref" className={labelCls}>{t.invite}</label>
              <input id="k-ref" maxLength={40} className={`${input} uppercase`} autoCapitalize="characters" value={form.ref} onChange={set("ref")} />
            </div>
  
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-gray-300">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-red-600"
              />
              <span>{t.consent}</span>
            </label>
  
            {error && (
              <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {t.errors[error]}
              </p>
            )}
  
            <button
              type="submit"
              disabled={busy}
              className="press flex min-h-[52px] w-full items-center justify-center rounded-full bg-red-600 px-6 text-base font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              {busy ? t.busy : t.submit}
            </button>
            <button
              type="button"
              onClick={() => setMode("login")}
              className="block w-full min-h-[44px] text-center text-sm font-semibold text-gray-300 underline decoration-red-500 underline-offset-4"
            >
              {t.have} {t.loginLink}
            </button>
          </form>
        )}
        <p className="order-3 text-[11px] leading-relaxed text-gray-500 lg:col-span-2">{t.fine}</p>
      </div>
    </section>
  );
}
