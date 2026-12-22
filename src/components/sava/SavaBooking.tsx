"use client";

import { useState } from "react";
import { BedDouble, CalendarDays, Check, Hotel as HotelIcon, Info, Loader2, MessageCircle, Plane, Users } from "lucide-react";
import { ageOn, countries, day, field, labelClass, show, WHATSAPP } from "@/components/egypt/shared";
import { call, euro, mealLabel, nice, words, type SavaDest, type From, type Hotel, type Offer } from "./savaText";

type T = (typeof words)["sq"];
type Used = { date: string; nights: number; adults: number; kids: number[]; dest: SavaDest; from: From };
type Person = { firstName: string; lastName: string; birthDate: string; passportNumber: string; country: string };
const blank: Person = { firstName: "", lastName: "", birthDate: "", passportNumber: "", country: "XK" };

const heading = "flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-white before:h-4 before:w-1 before:rounded-full before:bg-red-600";

// The request of the visitor, under the offers of the hotel page (the same place and shape as the Egypt form).
// It is a request, not a booking: Kushtrimi NM confirms the price and the seats first.
export function RequestForm({
  t,
  lang,
  hotel,
  offer,
  price,
  used,
  onPrice,
  onNewSearch,
  onSent,
}: {
  t: T;
  lang: "sq" | "en";
  hotel: Hotel;
  offer: Offer;
  price: number; // the price shown: the one of the offer, or the fresh one after "price changed"
  used: Used;
  onPrice: (p: number) => void;
  onNewSearch: () => void;
  onSent: (ref: string, price: number) => void;
}) {
  const count = used.adults + used.kids.length;
  const returnDate = day(used.date, used.nights);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [people, setPeople] = useState<Person[]>(() => Array.from({ length: count }, () => ({ ...blank })));
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [gone, setGone] = useState(false);

  const setPerson = (i: number, patch: Partial<Person>) => setPeople((p) => p.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  // The first traveller is usually the person who writes: the name is copied once, when the field is left.
  const copyName = () => {
    const parts = name.trim().split(/\s+/);
    if (parts.length < 2) return;
    setPeople((p) => (p[0] && !p[0].firstName && !p[0].lastName ? p.map((x, j) => (j === 0 ? { ...x, firstName: parts[0], lastName: parts.slice(1).join(" ") } : x)) : p));
  };

  const check = (): string => {
    if (name.trim().length < 2 || !name.trim().includes(" ")) return t.errName;
    if (!/^\+?[0-9 ()\-]{6,20}$/.test(phone.trim())) return t.errPhone;
    if (email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return t.errEmail;
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      if (!p.firstName.trim() || !p.lastName.trim() || !p.birthDate || !p.passportNumber.trim()) return t.errTraveller;
      if (!/^[A-Za-z0-9]{5,20}$/.test(p.passportNumber.trim())) return t.errPassport;
      if (i < used.adults) {
        if (ageOn(p.birthDate, used.date) < 18) return t.errAdultAge;
      } else if (ageOn(p.birthDate, returnDate) !== used.kids[i - used.adults]) return t.errChildAge;
    }
    if (!consent) return t.errConsent;
    return "";
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const problem = check();
    if (problem) return setError(problem);
    setError("");
    setBusy(true);
    try {
      const r = await call<{ ref: string; price: number }>({
        action: "request",
        from: used.from,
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
      onSent(r.ref, r.price ?? price);
    } catch (err) {
      const code = (err as Error).message;
      const fresh = (err as { data?: { price?: number } }).data?.price;
      if (code === "offer_gone") setGone(true);
      else if (code === "price_changed" && fresh) {
        onPrice(fresh);
        setError(t.priceChanged(fresh));
      } else if (code === "rate_limit") setError(t.limit);
      else setError(t.errSend);
    } finally {
      setBusy(false);
    }
  };

  if (gone) {
    return (
      <div className="rounded-3xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black p-6 sm:p-8">
        <p className="text-sm text-amber-300">{t.errGone}</p>
        <button type="button" onClick={onNewSearch} className="mt-5 min-h-[48px] rounded-full bg-red-600 px-6 text-sm font-bold text-white transition hover:bg-red-500">
          {t.search}
        </button>
      </div>
    );
  }

  const rows: { icon: typeof HotelIcon; label: string; value: string; sub?: string }[] = [
    { icon: HotelIcon, label: t.sumHotel, value: `${nice(hotel.name)} ${"★".repeat(hotel.stars)}`, sub: `${nice(hotel.resort)}, ${t.dest[used.dest]}` },
    { icon: BedDouble, label: t.sumRoom, value: nice(offer.room), sub: mealLabel(offer.meal, lang) },
    { icon: CalendarDays, label: t.sumDates, value: `${show(used.date)} - ${show(returnDate)}`, sub: `${used.nights} ${t.nightsLabel}` },
    { icon: Users, label: t.sumPeople, value: `${count} ${t.people}`, sub: `${t.flightFrom[used.from]} + hotel` },
  ];

  return (
    <form onSubmit={submit} className="rounded-3xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black p-4 sm:p-8">
      <h2 className="text-xl font-extrabold">{t.reqTitle}</h2>
      <p className="mt-2 text-sm leading-relaxed text-gray-300">{t.reqIntro}</p>

      {/* Summary: a plain card, one row for everything the request is about */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-neutral-950">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-gray-300">{t.sentSummary}</p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/10 px-3 py-1 text-[11px] font-bold text-amber-300">
            <Info size={12} aria-hidden="true" /> {t.reqBadge}
          </span>
        </div>
        <dl className="divide-y divide-white/5">
          {rows.map((r) => (
            <div key={r.label} className="flex items-start gap-3 px-4 py-3 sm:px-5">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-red-500">
                <r.icon size={16} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{r.label}</dt>
                <dd className="text-sm font-bold leading-snug text-white">{r.value}</dd>
                {r.sub && <dd className="text-xs text-gray-400">{r.sub}</dd>}
              </div>
            </div>
          ))}
        </dl>
        <div className="flex items-end justify-between gap-3 border-t border-white/10 bg-white/[0.04] px-4 py-4 sm:px-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{t.total}</p>
            <p className="text-3xl font-extrabold leading-none text-white">{euro(price)}</p>
          </div>
          <p className="flex items-center gap-1.5 text-right text-xs text-gray-400">
            <Plane size={13} className="shrink-0 text-red-500" aria-hidden="true" /> {t.returnFlight}
          </p>
        </div>
      </div>

      {/* What happens next */}
      <div className="mt-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{t.reqNext}</p>
        <ol className="mt-2 grid gap-2 sm:grid-cols-3">
          {[t.step1, t.step2, t.step3].map((s, i) => (
            <li key={s} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-gray-200">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-600 text-[11px] font-extrabold text-white">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      </div>

      {/* Contact */}
      <h3 className={`mt-8 ${heading}`}>{t.contact}</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="sv-name">{t.fullName}</label>
          <input id="sv-name" value={name} onChange={(e) => setName(e.target.value)} onBlur={copyName} maxLength={80} autoComplete="name" className={field} required />
        </div>
        <div>
          <label className={labelClass} htmlFor="sv-phone">{t.phone}</label>
          <input id="sv-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} autoComplete="tel" placeholder="+383 49 ..." className={field} required />
          <p className="mt-1 text-[11px] text-gray-500">{t.contactHint}</p>
        </div>
        <div>
          <label className={labelClass} htmlFor="sv-email">{t.email}</label>
          <input id="sv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} autoComplete="email" className={field} />
        </div>
      </div>

      {/* Travellers */}
      <h3 className={`mt-8 ${heading}`}>{t.travellers}</h3>
      <p className="mt-1 text-xs text-gray-500">{t.passportHint}</p>
      {people.map((p, i) => (
        <div key={i} className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4">
          <h4 className="text-sm font-extrabold">
            {i < used.adults ? `${t.adult} ${i + 1}` : `${t.child} ${i - used.adults + 1} (${used.kids[i - used.adults]} ${t.years})`}
          </h4>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor={`sv-f-${i}`}>{t.firstName}</label>
              <input id={`sv-f-${i}`} value={p.firstName} onChange={(e) => setPerson(i, { firstName: e.target.value })} maxLength={40} autoComplete="off" className={field} required />
            </div>
            <div>
              <label className={labelClass} htmlFor={`sv-l-${i}`}>{t.lastName}</label>
              <input id={`sv-l-${i}`} value={p.lastName} onChange={(e) => setPerson(i, { lastName: e.target.value })} maxLength={40} autoComplete="off" className={field} required />
            </div>
            <div>
              <label className={labelClass} htmlFor={`sv-b-${i}`}>{t.birth}</label>
              <input id={`sv-b-${i}`} type="date" value={p.birthDate} min="1900-01-01" max={used.date} onChange={(e) => setPerson(i, { birthDate: e.target.value })} className={field} required />
            </div>
            <div>
              <label className={labelClass} htmlFor={`sv-p-${i}`}>{t.passport}</label>
              <input id={`sv-p-${i}`} value={p.passportNumber} onChange={(e) => setPerson(i, { passportNumber: e.target.value })} maxLength={20} autoComplete="off" className={field} required />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor={`sv-c-${i}`}>{t.country}</label>
              <select id={`sv-c-${i}`} value={p.country} onChange={(e) => setPerson(i, { country: e.target.value })} className={field}>
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>{c[lang]}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      ))}

      <div className="mt-6">
        <label className={labelClass} htmlFor="sv-notes">{t.notes}</label>
        <textarea id="sv-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={3} placeholder={t.notesHint} className={`${field} py-3`} />
      </div>

      <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm text-gray-300">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-red-600" />
        <span>{t.consent}</span>
      </label>

      {error && <p role="alert" className="mt-4 text-sm font-medium text-red-400">{error}</p>}

      <button type="submit" disabled={busy} className="mt-6 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold uppercase tracking-wide transition hover:bg-red-500 disabled:opacity-60">
        {busy && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
        {busy ? t.sending : t.submit}
      </button>
      <p className="mt-3 text-center text-xs leading-relaxed text-gray-400">{t.reqNote}</p>
    </form>
  );
}

// After the request is sent (the same card as the Egypt page, with the code and the WhatsApp message ready).
export function SentCard({
  t,
  lang,
  hotel,
  offer,
  used,
  sent,
  onBack,
}: {
  t: T;
  lang: "sq" | "en";
  hotel: Hotel;
  offer: Offer;
  used: Used;
  sent: { ref: string; price: number };
  onBack: () => void;
}) {
  const count = used.adults + used.kids.length;
  const returnDate = day(used.date, used.nights);
  const sq = lang === "sq";
  const lines = [
    t.waDone(sent.ref),
    `${sq ? "Hoteli" : "Hotel"}: ${nice(hotel.name)}`,
    `${sq ? "Datat" : "Dates"}: ${show(used.date)} - ${show(returnDate)} (${used.nights} ${t.nightsLabel})`,
    `${sq ? "Persona" : "People"}: ${count}`,
    `${sq ? "Çmimi" : "Price"}: ${euro(sent.price)}`,
  ];
  return (
    <section className="px-5 pb-20 pt-28 sm:pt-36">
      <div className="mx-auto max-w-xl rounded-3xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black p-6 text-center sm:p-9">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-600/20 text-green-400">
          <Check size={28} aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-extrabold">{t.doneTitle}</h1>
        <p className="mt-3 text-sm leading-relaxed text-gray-300">{t.doneText}</p>
        <div className="mt-6 rounded-2xl border border-white/10 bg-black/40 p-4 text-left text-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{t.refLabel}</p>
          <p className="mt-1 text-2xl font-extrabold tracking-wider">{sent.ref}</p>
          <p className="mt-3 font-bold">{nice(hotel.name)}</p>
          <p className="text-gray-300">{count} {t.people} · {used.nights} {t.nightsLabel} · {show(used.date)} - {show(returnDate)}</p>
          <p className="mt-1 text-gray-300">{nice(offer.room)} · {mealLabel(offer.meal, lang)}</p>
          <p className="mt-2 text-lg font-extrabold">{euro(sent.price)}</p>
        </div>
        <a
          href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-green-600 px-6 text-sm font-bold text-white transition hover:bg-green-700"
        >
          <MessageCircle size={18} aria-hidden="true" />
          {t.doneWa}
        </a>
        <button type="button" onClick={onBack} className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center rounded-full border border-white/25 px-6 text-sm font-bold text-white transition hover:bg-white hover:text-black">
          {t.back}
        </button>
        <p className="mt-6 text-[11px] uppercase tracking-wider text-gray-600">{t.powered}</p>
      </div>
    </section>
  );
}
