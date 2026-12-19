"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Smartphone } from "lucide-react";
import type { PushState } from "@/lib/push";
import { disableGiftPush, enableGiftPush, giftPushState } from "@/lib/giftPush";

// "Keep it on your phone" and "notify me": shown under a valid voucher.
type InstallEvent = Event & { prompt: () => Promise<void> };

const words = {
  sq: {
    keepTitle: "Ruaje në telefon",
    keepText: "Shtoje voucherin në ekranin kryesor dhe e ke gjithmonë pranë, pa e kërkuar në mesazhe.",
    add: "Shto në ekranin kryesor",
    ios: "Në iPhone: prek Share (katrori me shigjetë) në Safari, pastaj “Add to Home Screen”.",
    android: "Në Android: hap menunë e shfletuesit (tri pikat), pastaj “Add to Home screen”.",
    onHome: "Voucheri është në ekranin tënd kryesor.",
    notifTitle: "Njoftime",
    notifText: "Të lajmërojmë para se voucheri të skadojë dhe për oferta të përshtatshme.",
    notifIos: "Në iPhone njoftimet punojnë kur voucheri është në ekranin kryesor. Shtoje më sipër, hape nga ikona, pastaj aktivizo njoftimet.",
    notifDenied: "Njoftimet janë bllokuar në telefon. Mund t'i lejosh te cilësimet e shfletuesit.",
    notifOn: "Njoftimet janë aktive",
    turnOn: "Aktivizo njoftimet",
    turnOff: "Çaktivizo",
    failed: "Nuk u aktivizua. Provo përsëri.",
  },
  en: {
    keepTitle: "Keep it on your phone",
    keepText: "Add the voucher to your home screen and it is always at hand, no need to search your messages.",
    add: "Add to home screen",
    ios: "On iPhone: tap Share (the square with an arrow) in Safari, then “Add to Home Screen”.",
    android: "On Android: open the browser menu (three dots), then “Add to Home screen”.",
    onHome: "The voucher is on your home screen.",
    notifTitle: "Notifications",
    notifText: "We let you know before the voucher expires, and about offers that suit you.",
    notifIos: "On iPhone, notifications work when the voucher is on your home screen. Add it above, open it from the icon, then turn them on.",
    notifDenied: "Notifications are blocked on this phone. You can allow them in your browser settings.",
    notifOn: "Notifications are on",
    turnOn: "Turn on notifications",
    turnOff: "Turn off",
    failed: "That did not work. Please try again.",
  },
};

export default function GiftAddToPhone({ code, lang }: { code: string; lang: "sq" | "en" }) {
  const t = words[lang];
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);
  const [push, setPush] = useState<PushState | "checking">("checking");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStandalone(window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    giftPushState().then(setPush);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  async function toggle() {
    setBusy(true);
    setFailed(false);
    const next = push === "on" ? await disableGiftPush(code) : await enableGiftPush(code, lang);
    setPush(next);
    if (push !== "on" && next === "off") setFailed(true);
    setBusy(false);
  }

  const box = "mt-5 rounded-3xl border border-white/10 bg-neutral-900 p-5 sm:p-6";
  const head = "flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-gray-400";
  const btn =
    "press mt-4 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-white/25 px-6 text-sm font-bold transition hover:bg-white hover:text-black disabled:opacity-60";

  return (
    <>
      <section className={box}>
        <h2 className={head}>
          <Smartphone size={16} aria-hidden="true" /> {t.keepTitle}
        </h2>
        {standalone ? (
          <p className="mt-3 text-sm text-gray-300">{t.onHome}</p>
        ) : (
          <>
            <p className="mt-3 text-sm leading-relaxed text-gray-300">{t.keepText}</p>
            {installEvent ? (
              <button
                type="button"
                className={btn}
                onClick={async () => {
                  await installEvent.prompt();
                  setInstallEvent(null);
                }}
              >
                {t.add}
              </button>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-gray-400">{ios ? t.ios : t.android}</p>
            )}
          </>
        )}
      </section>

      {push !== "unsupported" && push !== "checking" && (
        <section className={box}>
          <h2 className={head}>
            <Bell size={16} aria-hidden="true" /> {t.notifTitle}
          </h2>
          {push === "denied" ? (
            <p className="mt-3 text-sm text-gray-300">{t.notifDenied}</p>
          ) : (
            <>
              <p className="mt-3 text-sm leading-relaxed text-gray-300">{ios && !standalone && push === "off" ? t.notifIos : t.notifText}</p>
              {push === "on" && <p className="mt-2 text-sm font-semibold text-green-400">{t.notifOn}</p>}
              {failed && <p className="mt-2 text-sm text-red-400">{t.failed}</p>}
              <button type="button" className={btn} disabled={busy} onClick={toggle}>
                {push === "on" ? <BellOff size={16} aria-hidden="true" /> : <Bell size={16} aria-hidden="true" />}
                {push === "on" ? t.turnOff : t.turnOn}
              </button>
            </>
          )}
        </section>
      )}
    </>
  );
}
