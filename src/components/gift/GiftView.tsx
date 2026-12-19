"use client";

import { useState, type FormEvent } from "react";
import { Check, Gift, Loader2, MessageCircle } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import PageHeader from "@/components/ui/PageHeader";
import { supabase } from "@/lib/supabase";
import GiftCard from "./GiftCard";

// All the words on this page, in both languages. Change them here.
const labels = {
  sq: {
    eyebrow: "Dhuratë",
    title: "Dhuro një pushim",
    intro:
      "Voucher dhuratë për çdo udhëtim ose hotel nga Kushtrimi NM. Zgjidh shumën, shkruaj emrin dhe një mesazh, dhe ne e përgatisim dhuratën.",
    amount: "Zgjidh shumën",
    other: "Tjetër",
    otherLabel: "Shuma tjetër (€20 - €5000)",
    recipient: "Kujt ia dhuron?",
    recipientHint: "Emri i atij që e merr dhuratën",
    message: "Mesazhi (jo i detyrueshëm)",
    messageHint: "p.sh. Gëzuar ditëlindjen! Zgjidh ku të duash të shkosh.",
    you: "Emri yt",
    phone: "Telefoni yt (WhatsApp)",
    submit: "Kërko voucherin",
    sending: "Po dërgohet...",
    rules: ["Vlen 12 muaj nga data e pagesës", "Pa minimum rezervimi", "Jo i rimbursueshëm"],
    previewTitle: "Kështu do të duket",
    doneTitle: "Kërkesa u dërgua!",
    doneText:
      "Na shkruaj në WhatsApp për pagesën (në zyrë ose me transfertë). Sapo të paguhet, të dërgojmë voucherin me një link që mund ta dhurosh.",
    code: "Kodi i kërkesës",
    whatsapp: "Na shkruaj në WhatsApp",
    another: "Bëj një tjetër",
    waMessage: (code: string, amount: number, who: string) =>
      `Përshëndetje! Dua të blej një voucher dhuratë. Kodi: ${code}. Shuma: €${amount}. Për: ${who}.`,
    steps: ["Dërgo kërkesën këtu", "Paguaj te ne (zyrë ose transfertë)", "Merr voucherin me link dhe dhuroje"],
    stepsTitle: "Si funksionon",
    errors: {
      rate_limited: "Shumë kërkesa. Provo përsëri pas pak ose na shkruaj në WhatsApp.",
      invalid_amount: "Shuma duhet të jetë një numër i plotë nga €20 deri në €5000.",
      invalid_input: "Kontrollo emrat dhe numrin e telefonit.",
      other: "Diçka shkoi keq. Na shkruaj në WhatsApp dhe e rregullojmë.",
    },
  },
  en: {
    eyebrow: "Gift",
    title: "Give the gift of travel",
    intro:
      "A gift voucher for any trip or hotel from Kushtrimi NM. Choose the amount, add a name and a message, and we prepare the gift.",
    amount: "Choose an amount",
    other: "Other",
    otherLabel: "Other amount (€20 - €5000)",
    recipient: "Who is it for?",
    recipientHint: "Name of the person receiving the gift",
    message: "Message (optional)",
    messageHint: "e.g. Happy birthday! Pick wherever you want to go.",
    you: "Your name",
    phone: "Your phone (WhatsApp)",
    submit: "Request the voucher",
    sending: "Sending...",
    rules: ["Valid 12 months from the payment date", "No minimum booking", "Not refundable"],
    previewTitle: "This is how it will look",
    doneTitle: "Request sent!",
    doneText:
      "Message us on WhatsApp to pay (at the office or by bank transfer). As soon as it is paid, we send you the voucher with a link you can give as a gift.",
    code: "Request code",
    whatsapp: "Message us on WhatsApp",
    another: "Make another one",
    waMessage: (code: string, amount: number, who: string) =>
      `Hello! I would like to buy a gift voucher. Code: ${code}. Amount: €${amount}. For: ${who}.`,
    steps: ["Send the request here", "Pay us (office or bank transfer)", "Get the voucher link and give it"],
    stepsTitle: "How it works",
    errors: {
      rate_limited: "Too many requests. Try again in a little while or message us on WhatsApp.",
      invalid_amount: "The amount must be a whole number from €20 to €5000.",
      invalid_input: "Please check the names and the phone number.",
      other: "Something went wrong. Message us on WhatsApp and we will fix it.",
    },
  },
};

const presets = [50, 100, 200, 500];
const field =
  "min-h-[48px] w-full rounded-xl border border-white/15 bg-black px-3 py-2.5 text-base text-white outline-none transition placeholder:text-gray-600 focus:border-red-500";
const labelClass = "mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-gray-400";

export default function GiftView() {
  const { lang } = useLang();
  const t = labels[lang];

  const [preset, setPreset] = useState<number | "other">(100);
  const [custom, setCustom] = useState("");
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [buyer, setBuyer] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ code: string; amount: number; who: string } | null>(null);

  const amount = preset === "other" ? Math.trunc(Number(custom) || 0) : preset;
  const amountOk = amount >= 20 && amount <= 5000;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!amountOk) return setError(t.errors.invalid_amount);
    setBusy(true);
    const { data, error: err } = await supabase.rpc("gift_request", {
      p_amount: amount,
      p_buyer: buyer,
      p_phone: phone,
      p_recipient: recipient,
      p_message: message,
      p_lang: lang,
    });
    setBusy(false);
    if (err || !data) {
      const key = (err?.message ?? "").match(/rate_limited|invalid_amount|invalid_input/)?.[0] as keyof typeof t.errors | undefined;
      setError(key ? t.errors[key] : t.errors.other);
      return;
    }
    setDone({ code: (data as { code: string }).code, amount, who: recipient.trim() });
  }

  function reset() {
    setDone(null);
    setRecipient("");
    setMessage("");
  }

  return (
    <>
      <PageHeader eyebrow={t.eyebrow} title={t.title} intro={t.intro} soft />

      <section className="px-5 pb-20">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_1fr] lg:gap-12">
          {/* The card */}
          <div className="lg:order-2 lg:sticky lg:top-28 lg:self-start">
            <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">{t.previewTitle}</p>
            <GiftCard
              amount={amountOk ? amount : 0}
              recipient={recipient.trim()}
              buyer={buyer.trim() || undefined}
              message={message.trim() || null}
              lang={lang}
            />
            <ul className="mt-5 space-y-2">
              {t.rules.map((r) => (
                <li key={r} className="flex items-center gap-2 text-sm text-gray-300">
                  <Check size={16} className="shrink-0 text-red-500" aria-hidden="true" />
                  {r}
                </li>
              ))}
            </ul>
          </div>

          {/* The form or the confirmation */}
          <div className="lg:order-1">
            {done ? (
              <div className="rounded-3xl border border-white/10 bg-neutral-900 p-6 sm:p-8">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-600">
                  <Check size={26} aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-2xl font-extrabold">{t.doneTitle}</h2>
                <p className="mt-2 text-sm leading-relaxed text-gray-300">{t.doneText}</p>
                <p className="mt-5 text-[11px] font-bold uppercase tracking-wider text-gray-400">{t.code}</p>
                <p className="font-mono text-lg font-bold tracking-widest">{done.code}</p>
                <a
                  href={`https://wa.me/38349833888?text=${encodeURIComponent(t.waMessage(done.code, done.amount, done.who))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-green-600 px-6 text-sm font-bold text-white transition hover:bg-green-700"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  {t.whatsapp}
                </a>
                <button
                  type="button"
                  onClick={reset}
                  className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-full border border-white/25 px-6 text-sm font-bold transition hover:bg-white hover:text-black"
                >
                  {t.another}
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-5 rounded-3xl border border-white/10 bg-neutral-900 p-5 sm:p-7">
                <div>
                  <p className={labelClass}>{t.amount}</p>
                  <div className="grid grid-cols-5 gap-2">
                    {presets.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPreset(p)}
                        aria-pressed={preset === p}
                        className={`min-h-[48px] rounded-xl border text-sm font-extrabold transition ${
                          preset === p ? "border-red-500 bg-red-600 text-white" : "border-white/15 text-gray-200 hover:border-white/40"
                        }`}
                      >
                        €{p}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPreset("other")}
                      aria-pressed={preset === "other"}
                      className={`min-h-[48px] rounded-xl border text-sm font-bold transition ${
                        preset === "other" ? "border-red-500 bg-red-600 text-white" : "border-white/15 text-gray-200 hover:border-white/40"
                      }`}
                    >
                      {t.other}
                    </button>
                  </div>
                  {preset === "other" && (
                    <div className="mt-3">
                      <label className={labelClass} htmlFor="gf-other">{t.otherLabel}</label>
                      <input
                        id="gf-other"
                        type="number"
                        inputMode="numeric"
                        min={20}
                        max={5000}
                        step={1}
                        value={custom}
                        onChange={(e) => setCustom(e.target.value)}
                        className={field}
                        placeholder="150"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className={labelClass} htmlFor="gf-rec">{t.recipient}</label>
                  <input id="gf-rec" value={recipient} onChange={(e) => setRecipient(e.target.value)} maxLength={80} required className={field} placeholder={t.recipientHint} />
                </div>
                <div>
                  <label className={labelClass} htmlFor="gf-msg">{t.message}</label>
                  <textarea
                    id="gf-msg"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={300}
                    rows={3}
                    className={`${field} resize-none`}
                    placeholder={t.messageHint}
                  />
                  <p className="mt-1 text-right text-[11px] text-gray-500">{message.length}/300</p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="gf-you">{t.you}</label>
                    <input id="gf-you" value={buyer} onChange={(e) => setBuyer(e.target.value)} maxLength={80} required autoComplete="name" className={field} />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="gf-tel">{t.phone}</label>
                    <input id="gf-tel" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} required autoComplete="tel" className={field} placeholder="+383 49 ..." />
                  </div>
                </div>

                {error && <p role="alert" className="text-sm font-medium text-red-400">{error}</p>}

                <button
                  type="submit"
                  disabled={busy}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold uppercase tracking-wide transition hover:bg-red-500 disabled:opacity-60"
                >
                  {busy ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Gift size={18} aria-hidden="true" />}
                  {busy ? t.sending : `${t.submit}${amountOk ? ` · €${amount}` : ""}`}
                </button>

                <div className="border-t border-white/10 pt-4">
                  <p className={labelClass}>{t.stepsTitle}</p>
                  <ol className="space-y-1.5 text-sm text-gray-300">
                    {t.steps.map((s, i) => (
                      <li key={s} className="flex gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold">{i + 1}</span>
                        {s}
                      </li>
                    ))}
                  </ol>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
