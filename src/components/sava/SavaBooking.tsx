"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, MessageCircle, X } from "lucide-react";
import { countries, WHATSAPP } from "@/components/egypt/shared";
import { call, dmy, euro, labelClass as label, mealLabel, nice, words, type Dest, type Hotel, type Offer } from "./savaText";

type Used = { date: string; nights: number; adults: number; kids: number[]; dest: Dest };
type Person = { firstName: string; lastName: string; birthDate: string; passportNumber: string; country: string };
const emptyPerson: Person = { firstName: "", lastName: "", birthDate: "", passportNumber: "", country: "XK" };

export default function BookingDialog({
  t,
  lang,
  hotel,
  offer,
  used,
  onClose,
  onNewSearch,
}: {
  t: (typeof words)["sq"];
  lang: "sq" | "en";
  hotel: Hotel;
  offer: Offer;
  used: Used;
  onClose: () => void;
  onNewSearch: () => void;
}) {
  const count = used.adults + used.kids.length;
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [people, setPeople] = useState<Person[]>(() => Array.from({ length: count }, () => ({ ...emptyPerson })));
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [price, setPrice] = useState(offer.price);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [gone, setGone] = useState(false);
  const [ref, setRef] = useState("");

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const setPerson = (i: number, patch: Partial<Person>) => setPeople((p) => p.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2 || !name.trim().includes(" ")) return setError(t.errName);
    if (!/^\+?[0-9 ()\-]{6,20}$/.test(phone.trim())) return setError(t.errPhone);
    if (email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError(t.errEmail);
    for (const p of people) {
      if (!p.firstName.trim() || !p.lastName.trim() || !p.birthDate || !p.passportNumber.trim()) return setError(t.errTraveller);
      if (!/^[A-Za-z0-9]{5,20}$/.test(p.passportNumber.trim())) return setError(t.errPassport);
    }
    if (!consent) return setError(t.errConsent);

    setBusy(true);
    try {
      const r = await call<{ ref: string }>({
        action: "request",
        dest: used.dest,
        date: used.date,
        nights: used.nights,
        adults: used.adults,
        children: used.kids,
        hotelKey: hotel.key,
        meal: offer.meal,
        room: offer.room,
        price,
        lang,
        lead: { name: name.trim(), phone: phone.trim(), email: email.trim() || null },
        travellers: people.map((p) => ({
          firstName: p.firstName.trim(),
          lastName: p.lastName.trim(),
          birthDate: p.birthDate,
          passportNumber: p.passportNumber.trim().toUpperCase(),
          passportCountry: p.country,
        })),
        notes: notes.trim() || null,
      });
      setRef(r.ref);
    } catch (err) {
      const code = (err as Error).message;
      const fresh = (err as { data?: { price?: number } }).data?.price;
      if (code === "offer_gone") setGone(true);
      else if (code === "price_changed" && fresh) {
        setPrice(fresh);
        setError(t.priceChanged(fresh));
      } else if (code === "rate_limit") setError(t.limit);
      else setError(t.errSend);
    } finally {
      setBusy(false);
    }
  };

  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t.waDone(ref))}`;
  const box = "w-full min-h-[48px] rounded-xl border border-white/20 bg-neutral-950 px-3 text-base text-white outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-600/30";

  return (
    <div role="dialog" aria-modal="true" aria-label={t.bookTitle} className="fixed inset-0 z-[80] flex items-end justify-center bg-black/80 sm:items-center sm:p-4">
      <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-white/10 bg-neutral-900 p-5 sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-xl font-extrabold uppercase tracking-wide">{ref ? t.doneTitle : t.bookTitle}</h3>
          <button type="button" onClick={onClose} aria-label={t.close} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 transition hover:bg-white/10">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {ref ? (
          <div className="mt-4">
            <p className="flex items-center gap-2 text-green-400"><Check size={18} aria-hidden="true" /> {t.doneTitle}</p>
            <p className="mt-3 text-sm text-gray-300">{t.doneText}</p>
            <p className="mt-4 text-sm text-gray-400">{t.refLabel}: <b className="text-lg tracking-wide text-white">{ref}</b></p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold text-white transition hover:bg-red-700">
                <MessageCircle size={16} aria-hidden="true" /> {t.doneWa}
              </a>
              <button type="button" onClick={onClose} className="min-h-[48px] rounded-full border border-white/25 px-6 text-sm font-bold text-white transition hover:bg-white hover:text-black">{t.close}</button>
            </div>
          </div>
        ) : gone ? (
          <div className="mt-4">
            <p className="text-sm text-amber-300">{t.errGone}</p>
            <button type="button" onClick={onNewSearch} className="mt-5 min-h-[48px] rounded-full bg-red-600 px-6 text-sm font-bold text-white transition hover:bg-red-700">{t.search}</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-6">
            <div className="rounded-2xl border border-white/10 bg-neutral-950 p-4 text-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500">{t.summary}</p>
              <p className="mt-1 font-extrabold uppercase">{nice(hotel.name)} {"★".repeat(hotel.stars)}</p>
              <p className="text-gray-300">{nice(hotel.resort)}, {t.dest[used.dest]}</p>
              <p className="text-gray-300">{mealLabel(offer.meal, lang)} · {nice(offer.room)}</p>
              <p className="text-gray-300">{dmy(used.date)} · {used.nights} {t.nights.toLowerCase()} · {count} {t.people}</p>
              <p className="mt-2 text-2xl font-extrabold text-red-500">{euro(price)} <span className="text-xs font-medium text-gray-500">{t.forGroup}</span></p>
            </div>

            <fieldset>
              <legend className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">{t.contact}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={label} htmlFor="bk-name">{t.fullName}</label>
                  <input id="bk-name" className={box} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} required />
                </div>
                <div>
                  <label className={label} htmlFor="bk-phone">{t.phone}</label>
                  <input id="bk-phone" className={box} value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="+383 49 ..." maxLength={20} required />
                </div>
                <div>
                  <label className={label} htmlFor="bk-email">{t.email}</label>
                  <input id="bk-email" className={box} value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" maxLength={120} />
                </div>
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">{t.travellers}</legend>
              <div className="space-y-4">
                {people.map((p, i) => (
                  <div key={i} className="rounded-2xl border border-white/10 p-3">
                    <p className="mb-2 text-sm font-bold">
                      {i < used.adults ? `${t.adult} ${i + 1}` : `${t.child} ${i - used.adults + 1} (${used.kids[i - used.adults]} ${t.years})`}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className={label} htmlFor={`bk-f-${i}`}>{t.firstName}</label>
                        <input id={`bk-f-${i}`} className={box} value={p.firstName} onChange={(e) => setPerson(i, { firstName: e.target.value })} autoComplete="off" maxLength={40} required />
                      </div>
                      <div>
                        <label className={label} htmlFor={`bk-l-${i}`}>{t.lastName}</label>
                        <input id={`bk-l-${i}`} className={box} value={p.lastName} onChange={(e) => setPerson(i, { lastName: e.target.value })} autoComplete="off" maxLength={40} required />
                      </div>
                      <div>
                        <label className={label} htmlFor={`bk-b-${i}`}>{t.birth}</label>
                        <input id={`bk-b-${i}`} className={box} type="date" value={p.birthDate} min="1920-01-01" max={new Date().toISOString().slice(0, 10)} onChange={(e) => setPerson(i, { birthDate: e.target.value })} required />
                      </div>
                      <div>
                        <label className={label} htmlFor={`bk-p-${i}`}>{t.passport}</label>
                        <input id={`bk-p-${i}`} className={box} value={p.passportNumber} onChange={(e) => setPerson(i, { passportNumber: e.target.value })} autoComplete="off" maxLength={20} required />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={label} htmlFor={`bk-c-${i}`}>{t.country}</label>
                        <select id={`bk-c-${i}`} className={box} value={p.country} onChange={(e) => setPerson(i, { country: e.target.value })}>
                          {countries.map((c) => (
                            <option key={c.code} value={c.code}>{c[lang]}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>

            <div>
              <label className={label} htmlFor="bk-notes">{t.notes}</label>
              <textarea id="bk-notes" className={`${box} py-3`} rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t.notesHint} />
            </div>

            <label className="flex items-start gap-3 text-sm text-gray-300">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-red-600" />
              <span>{t.consent}</span>
            </label>

            {error && <p role="alert" className="rounded-xl bg-red-600/15 p-3 text-sm font-medium text-red-300">{error}</p>}

            <div>
              <button type="submit" disabled={busy} className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-8 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-red-700 disabled:opacity-50 sm:w-auto">
                {busy ? (<><Loader2 size={16} className="animate-spin" aria-hidden="true" /> {t.sending}</>) : t.submit}
              </button>
              <p className="mt-3 text-xs text-gray-500">{t.noPay}</p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
