"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Bell, Check, Copy, Gift, Plane, Share, SquarePlus, Users } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLang } from "@/components/LanguageProvider";
import { loadCard, money, saveToken, savedToken, type Card } from "@/lib/loyalty";
import { disablePush, enablePush, pushState, refreshPush, type PushState } from "@/lib/push";

const text = {
  sq: {
    hello: "Mirë se erdhe",
    club: "Klubi Kushtrimi",
    showOffice: "Trego këtë kod në zyrë",
    stamps: "Vulat e mia",
    of: "nga",
    cardNo: "Karta",
    voucherSlot: (value: string, next: number) => `Voucher €${value} për rezervimin e ${next}-të`,
    left: (n: number, value: string) =>
      n === 1
        ? `Edhe 1 vulë dhe merr voucher €${value}.`
        : `Edhe ${n} vula dhe merr voucher €${value}.`,
    extra: (n: number) => `Ke ${n} vula në total. Vulat e tepërta kalojnë në kartën tjetër.`,
    vouchers: "Voucherat e mi",
    useOn: "Përdoret në zyrë, për rezervimin tënd të radhës.",
    code: "Kodi",
    valid: "Vlen deri më",
    used: "I përdorur",
    how: "Si fitoj vula",
    how1: (min: string) => `për çdo rezervim ose blerje prej €${min} / CHF ${min} e lart: pushime, bileta avioni, hotele, udhëtime me guidë, çdo shërbim.`,
    how2: (min: string) => `kur një shok ose shoqe që ke ftuar bën blerjen e parë prej €${min} / CHF ${min} e lart.`,
    stamp1: "1 vulë",
    invite: "Fto një shok ose shoqe",
    inviteCode: "Kodi yt i ftesës",
    invited: (n: number) => (n === 1 ? "1 shok i regjistruar me kodin tënd" : `${n} shokë të regjistruar me kodin tënd`),
    whatsapp: "Dërgo ftesën në WhatsApp",
    copy: "Kopjo lidhjen",
    copied: "U kopjua",
    share: (url: string) => `Hapa kartën e besnikërisë në Kushtrimi NM Worldwide. Regjistrohu me lidhjen time dhe fito vula për udhëtimet e tua: ${url}`,
    loading: "Duke e hapur kartën…",
    notFound: "Nuk e gjetëm këtë kartë.",
    notFoundHelp: "Kontrollo lidhjen që të kemi dërguar ose na shkruaj në WhatsApp.",
    offline: "Karta nuk u hap. Provo përsëri pak më vonë.",
    noToken: "Hyr me emailin dhe telefonin me të cilët u regjistrove, ose regjistrohu.",
    join: "Hyr ose regjistrohu",
    validUntil: "Karta vlen deri më",
    fine: (months: number) => `Karta vlen ${months} muaj nga vula e parë. Nëse nuk plotësohet brenda kësaj kohe, nis një kartë e re (vulat e vjetra mbeten në historik). Vula jepet për rezervime të paguara nga €100 / CHF 100. Voucheri përdoret për rezervimin e radhës dhe kontrollohet në zyrë.`,
    keepTitle: "Ruaje kartën në telefon",
    keepText: "Vendose në ekranin kryesor dhe hapet me një prekje, si një aplikacion.",
    keepButton: "Shto në ekranin kryesor",
    keepIos: "Në iPhone: prek Share (katrori me shigjetë) në Safari, pastaj “Add to Home Screen”.",
    keepAndroid: "Në Android: prek menunë e Chrome (tre pikat), pastaj “Add to Home screen”.",
    notifTitle: "Njoftimet",
    notifText: "Merr një njoftim kur të shtohet një vulë, kur karta të skadojë dhe kur kemi një ofertë për ty.",
    notifButton: "Aktivizo njoftimet",
    notifOn: "Njoftimet janë aktive",
    notifOff: "Çaktivizo",
    notifDenied: "Njoftimet janë bllokuar në këtë telefon. Lejoji te Settings, te Kushtrimi NM, pastaj kthehu këtu.",
    notifIos: "Në iPhone njoftimet punojnë kur karta është në ekranin kryesor. Shtoje më poshtë, hape nga ikona, pastaj kthehu këtu dhe aktivizo njoftimet.",
    notifNone: "Ky shfletues nuk i mbështet njoftimet. Provo me Chrome ose Safari.",
    notifFail: "Nuk u aktivizua. Provo përsëri.",
  },
  en: {
    hello: "Welcome",
    club: "Kushtrimi Club",
    showOffice: "Show this code at the office",
    stamps: "My stamps",
    of: "of",
    cardNo: "Card",
    voucherSlot: (value: string, next: number) => `€${value} voucher for your ${next}${suffix(next)} booking`,
    left: (n: number, value: string) =>
      n === 1 ? `1 more stamp and you get a €${value} voucher.` : `${n} more stamps and you get a €${value} voucher.`,
    extra: (n: number) => `You have ${n} stamps in total. Extra stamps carry over to the next card.`,
    vouchers: "My vouchers",
    useOn: "Used at the office, on your next booking.",
    code: "Code",
    valid: "Valid until",
    used: "Used",
    how: "How to earn stamps",
    how1: (min: string) => `for every booking or purchase of €${min} / CHF ${min} or more: holidays, flight tickets, hotels, guided trips, any service.`,
    how2: (min: string) => `when a friend you invited makes their first booking of €${min} / CHF ${min} or more.`,
    stamp1: "1 stamp",
    invite: "Invite a friend",
    inviteCode: "Your invite code",
    invited: (n: number) => (n === 1 ? "1 friend joined with your code" : `${n} friends joined with your code`),
    whatsapp: "Send the invite on WhatsApp",
    copy: "Copy link",
    copied: "Copied",
    share: (url: string) => `I opened a loyalty card at Kushtrimi NM Worldwide. Join with my link and earn stamps on your trips: ${url}`,
    loading: "Opening your card…",
    notFound: "We could not find this card.",
    notFoundHelp: "Check the link we sent you, or message us on WhatsApp.",
    offline: "The card did not open. Please try again in a moment.",
    noToken: "Log in with the email and phone you signed up with, or join the club.",
    join: "Log in or join",
    validUntil: "Card valid until",
    fine: (months: number) => `A card is valid for ${months} months from its first stamp. If it is not full by then, a new card starts (old stamps stay in your history). A stamp is given for paid bookings from €100 / CHF 100. The voucher is used on your next booking and checked at the office.`,
    keepTitle: "Keep your card on your phone",
    keepText: "Put it on your home screen and it opens with one tap, like an app.",
    keepButton: "Add to home screen",
    keepIos: "On iPhone: tap Share (the square with an arrow) in Safari, then “Add to Home Screen”.",
    keepAndroid: "On Android: tap the Chrome menu (three dots), then “Add to Home screen”.",
    notifTitle: "Notifications",
    notifText: "Get a notification when a stamp is added, when your card is about to expire and when we have an offer for you.",
    notifButton: "Turn on notifications",
    notifOn: "Notifications are on",
    notifOff: "Turn off",
    notifDenied: "Notifications are blocked on this phone. Allow them in Settings, under Kushtrimi NM, then come back here.",
    notifIos: "On iPhone, notifications work when the card is on your home screen. Add it below, open it from the icon, then come back here and turn them on.",
    notifNone: "This browser does not support notifications. Try Chrome or Safari.",
    notifFail: "Could not turn them on. Please try again.",
  },
};

function suffix(n: number) {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  return ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
}

// Chrome on Android lets a page offer "add to home screen" with its own button.
type InstallEvent = Event & { prompt: () => Promise<void> };

export default function KlubiCard() {
  const { lang } = useLang();
  const t = text[lang];
  const reduce = useReducedMotion();
  const [state, setState] = useState<"loading" | "ready" | "missing" | "offline" | "notoken">("loading");
  const [card, setCard] = useState<Card | null>(null);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("https://kushtriminm.com");
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);
  const [token, setToken] = useState("");
  const [push, setPush] = useState<PushState | "checking">("checking");
  const [pushBusy, setPushBusy] = useState(false);
  const [pushFailed, setPushFailed] = useState(false);

  useEffect(() => {
    // Is the card already on the home screen? And can the browser offer to add it?
    const nav = navigator as Navigator & { standalone?: boolean };
    setStandalone(window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  useEffect(() => {
    setOrigin(window.location.origin);
    // The secret token is in the part after the #, so it is never sent to the server in a web address.
    const fromUrl = window.location.hash.replace(/^#/, "").trim();
    const token = fromUrl || savedToken();
    if (!token) {
      setState("notoken");
      return;
    }
    let alive = true;
    loadCard(token).then((result) => {
      if (!alive) return;
      if (result === undefined) setState("offline");
      else if (result === null) setState("missing");
      else {
        saveToken(token);
        setToken(token);
        setCard(result);
        setState("ready");
        pushState().then(setPush);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  // Keeps the language of the notifications in step with the language of the card.
  useEffect(() => {
    if (push === "on" && token) refreshPush(token, lang);
  }, [push, token, lang]);

  if (state !== "ready" || !card) {
    return (
      <section className="mx-auto max-w-md px-5 pb-24 pt-36 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-500">{t.club}</p>
        <h1 className="mt-4 text-2xl font-extrabold">
          {state === "loading" && t.loading}
          {state === "missing" && t.notFound}
          {state === "offline" && t.offline}
          {state === "notoken" && t.noToken}
        </h1>
        {state === "missing" && <p className="mt-3 text-sm text-gray-400">{t.notFoundHelp}</p>}
        {(state === "notoken" || state === "missing") && (
          <Link
            href="/klubi"
            className="press mt-8 inline-flex min-h-[48px] items-center justify-center rounded-full bg-red-600 px-7 text-sm font-bold text-white hover:bg-red-700"
          >
            {t.join}
          </Link>
        )}
      </section>
    );
  }

  const value = money(card.voucher_value);
  const min = money(card.min_amount);
  const required = card.stamps_required;
  const filled = card.stamps_in_card;
  const left = required - filled;
  const inviteUrl = `${origin}/klubi?ref=${card.referral_code}`;
  const nextBooking = required + 1;
  const hasExtra = card.stamps_total > required;

  async function turnOn() {
    setPushBusy(true);
    setPushFailed(false);
    const next = await enablePush(token, lang);
    setPush(next);
    setPushFailed(next === "off");
    setPushBusy(false);
  }

  async function turnOff() {
    setPushBusy(true);
    setPush(await disablePush(token));
    setPushBusy(false);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Copying can be blocked. The WhatsApp button still works.
    }
  }

  return (
    <section className="mx-auto max-w-md px-5 pb-[max(6rem,env(safe-area-inset-bottom))] pt-28 sm:pt-32">
      <p className="text-sm text-gray-400">{t.hello}, {card.first_name}.</p>
      <h1 className="mt-1 text-3xl font-extrabold leading-tight">{t.club}</h1>

      {/* The member card */}
      <div className="relative mt-6 h-[220px] overflow-hidden rounded-3xl border border-white/10 bg-black">
        <div
          className="absolute inset-0 bg-[#c00000]"
          style={{ clipPath: "polygon(0 0, 54% 0, 38% 100%, 0 100%)" }}
          aria-hidden="true"
        />
        <div className="absolute left-5 top-5 flex items-center gap-2">
          <Plane size={20} aria-hidden="true" />
          <span className="text-[11px] font-bold uppercase tracking-wider">
            {t.cardNo} {card.cards_completed + 1}
          </span>
        </div>
        <div className="absolute right-5 top-5 text-right">
          <p className="text-[17px] font-extrabold tracking-[0.1em]">{card.member_code}</p>
          <p className="mt-0.5 text-[10px] text-gray-400">{t.showOffice}</p>
        </div>
        <p className="absolute bottom-5 left-5 right-5 break-words text-[26px] font-extrabold uppercase leading-[1.05]">
          {card.first_name}
          <br />
          {card.last_name}
        </p>
      </div>

      {/* Stamps */}
      <div className="mt-10">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-extrabold">{t.stamps}</h2>
          <p className="text-base font-extrabold text-red-500">
            {filled} {t.of} {required}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-3 justify-items-center gap-4">
          {Array.from({ length: required }, (_, i) => {
            const on = i < filled;
            return (
              <motion.div
                key={i}
                initial={reduce ? false : { scale: on ? 0.6 : 1, opacity: on ? 0 : 1 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: reduce ? 0 : i * 0.06, type: "spring", stiffness: 380, damping: 22 }}
                className={`flex h-[76px] w-[76px] items-center justify-center rounded-full ${
                  on ? "bg-red-600" : "border-2 border-dashed border-neutral-600"
                }`}
                aria-label={on ? `${i + 1} ✓` : `${i + 1}`}
              >
                {on ? <Check size={34} strokeWidth={3} className="text-white" aria-hidden="true" /> : null}
              </motion.div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-red-500/60 px-4 py-3 text-red-400">
          <Gift size={26} aria-hidden="true" />
          <span className="text-sm font-bold">{t.voucherSlot(value, nextBooking)}</span>
        </div>

        <p className="mt-4 text-[15px] leading-snug text-gray-300">{t.left(left, value)}</p>
        {card.card_expires_at && filled > 0 && (
          <p className="mt-1 text-xs text-gray-500">
            {t.validUntil} {new Date(card.card_expires_at).toLocaleDateString(lang === "sq" ? "sq-AL" : "en-GB")}
          </p>
        )}
        {hasExtra && <p className="mt-1 text-xs text-gray-500">{t.extra(card.stamps_total)}</p>}
      </div>

      {/* Vouchers */}
      {card.vouchers.length > 0 && (
        <div className="mt-10">
          <h2 className="text-xl font-extrabold">{t.vouchers}</h2>
          <p className="mt-1 text-sm text-gray-400">{t.useOn}</p>
          <ul className="mt-4 space-y-3">
            {card.vouchers.map((v) => (
              <li
                key={v.code}
                className={`rounded-2xl border p-4 ${
                  v.used_at ? "border-white/10 bg-white/[0.02] opacity-60" : "border-red-500/60 bg-red-600/10"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-2xl font-extrabold">€{money(v.value)}</p>
                  {v.used_at ? (
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">{t.used}</span>
                  ) : (
                    <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold">{v.code}</span>
                  )}
                </div>
                {!v.used_at && v.expires_at && (
                  <p className="mt-2 text-xs text-gray-400">
                    {t.valid} {new Date(v.expires_at).toLocaleDateString(lang === "sq" ? "sq-AL" : "en-GB")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* How it works */}
      <div className="mt-10">
        <h2 className="text-xl font-extrabold">{t.how}</h2>
        <div className="mt-4 space-y-3">
          <div className="flex gap-4 rounded-2xl bg-neutral-900 p-4">
            <Plane size={24} className="mt-0.5 shrink-0 text-red-500" aria-hidden="true" />
            <p className="text-sm leading-relaxed">
              <b>{t.stamp1}</b> {t.how1(min)}
            </p>
          </div>
          <div className="flex gap-4 rounded-2xl bg-neutral-900 p-4">
            <Users size={24} className="mt-0.5 shrink-0 text-red-500" aria-hidden="true" />
            <p className="text-sm leading-relaxed">
              <b>{t.stamp1}</b> {t.how2(min)}
            </p>
          </div>
        </div>
      </div>

      {/* Invite */}
      <div className="mt-10 rounded-3xl bg-[#c00000] p-5">
        <h2 className="text-lg font-extrabold">{t.invite}</h2>
        <p className="mt-2 text-sm">
          {t.inviteCode}: <b className="tracking-wider">{card.referral_code}</b>
        </p>
        {card.referrals > 0 && <p className="mt-1 text-xs text-white/80">{t.invited(card.referrals)}</p>}
        <a
          href={`https://wa.me/?text=${encodeURIComponent(t.share(inviteUrl))}`}
          target="_blank"
          rel="noopener noreferrer"
          className="press mt-4 flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-white text-base font-extrabold text-black"
        >
          <FaWhatsapp size={20} aria-hidden="true" /> {t.whatsapp}
        </a>
        <button
          type="button"
          onClick={copyLink}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/40 text-sm font-bold"
        >
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          {copied ? t.copied : t.copy}
        </button>
      </div>

      {card.card_valid_months && (
        <p className="mt-8 text-[11px] leading-relaxed text-gray-500">{t.fine(card.card_valid_months)}</p>
      )}

      {push !== "checking" && (
        <div className="mt-8 rounded-3xl border border-white/10 bg-neutral-900 p-5">
          <h2 className="flex items-center gap-2 text-base font-extrabold">
            <Bell size={18} className="text-red-500" aria-hidden="true" /> {t.notifTitle}
          </h2>
          <p className="mt-1 text-sm text-gray-400">{t.notifText}</p>
          {push === "unsupported" && (
            <p className="mt-4 text-sm leading-relaxed text-gray-300">{ios && !standalone ? t.notifIos : t.notifNone}</p>
          )}
          {push === "denied" && <p className="mt-4 text-sm leading-relaxed text-gray-300">{t.notifDenied}</p>}
          {push === "on" && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-bold text-green-400">
                <Check size={16} aria-hidden="true" /> {t.notifOn}
              </p>
              <button
                type="button"
                onClick={turnOff}
                disabled={pushBusy}
                className="min-h-[40px] rounded-full border border-white/25 px-4 text-sm font-semibold text-gray-300 disabled:opacity-60"
              >
                {t.notifOff}
              </button>
            </div>
          )}
          {push === "off" && (
            <>
              <button
                type="button"
                onClick={turnOn}
                disabled={pushBusy}
                className="press mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-red-600 text-sm font-extrabold text-white hover:bg-red-700 disabled:opacity-60"
              >
                <Bell size={18} aria-hidden="true" /> {t.notifButton}
              </button>
              {pushFailed && (
                <p role="alert" className="mt-3 text-sm text-red-300">
                  {t.notifFail}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {!standalone && (
        <div className="mt-8 rounded-3xl border border-white/10 bg-neutral-900 p-5">
          <h2 className="text-base font-extrabold">{t.keepTitle}</h2>
          <p className="mt-1 text-sm text-gray-400">{t.keepText}</p>
          {installEvent ? (
            <button
              type="button"
              onClick={async () => {
                await installEvent.prompt();
                setInstallEvent(null);
              }}
              className="press mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-extrabold text-black"
            >
              <SquarePlus size={18} aria-hidden="true" /> {t.keepButton}
            </button>
          ) : (
            <p className="mt-4 flex items-start gap-3 text-sm leading-relaxed text-gray-300">
              <Share size={18} className="mt-0.5 shrink-0 text-red-500" aria-hidden="true" />
              {ios ? t.keepIos : t.keepAndroid}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
