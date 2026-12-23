"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, BedDouble, CalendarDays, Check, Hotel as HotelIcon, Info, Loader2, MapPin, MessageCircle, Plane, Star, Users } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { supabase } from "@/lib/supabase";
import { words as savaWords } from "@/components/sava/savaText";
import {
  WHATSAPP,
  ageOn,
  boardNames,
  countries,
  day,
  euro,
  field,
  labelClass,
  labels,
  parseDescription,
  roomName,
  show,
  type Flight,
  type HotelInfo,
  type Offer,
  type PartnerInfo,
  euro2,
  partnerCommission,
  type Stay,
} from "./shared";

type Detail = { description: Record<string, string>; photos: string[]; facilities: string[] };

type Traveller = {
  type: "ADL" | "CHD";
  age: number | null; // the age chosen in the search (children)
  title: "MR" | "MRS" | "MS";
  firstName: string;
  lastName: string;
  birthDate: string;
  passportNumber: string;
  country: string; // a code from the list, or "OTHER"
  otherCountry: string;
};

const blank = (type: "ADL" | "CHD", age: number | null): Traveller => ({
  type,
  age,
  title: "MR",
  firstName: "",
  lastName: "",
  birthDate: "",
  passportNumber: "",
  country: "XK",
  otherCountry: "",
});

export default function HotelPage({
  info,
  offers,
  stay,
  flights,
  onBack,
  onExpired,
  partner,
}: {
  info: HotelInfo;
  offers: Offer[];
  stay: Stay;
  flights: Flight[];
  onBack: () => void;
  onExpired: () => void;
  partner?: PartnerInfo;
}) {
  const { lang } = useLang();
  const t = labels[lang];
  const x = savaWords[lang]; // the texts of the request card are the same as on the Antalya page
  const board = (code: string) => boardNames[code]?.[lang] ?? code;

  const [detail, setDetail] = useState<Detail | null>(null);
  const [photo, setPhoto] = useState(0);
  const [readMore, setReadMore] = useState(false);
  const [allFacs, setAllFacs] = useState(false);
  const [offerId, setOfferId] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // The adults of every room first, then the children, the way the search counted them.
  const [people, setPeople] = useState<Traveller[]>(() => {
    const out: Traveller[] = [];
    for (const r of stay.rooms) {
      for (let i = 0; i < r.adults; i++) out.push(blank("ADL", null));
      for (const a of r.childAges) out.push(blank("CHD", a));
    }
    return out;
  });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [agree, setAgree] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ ref: string; price: number } | null>(null);

  useEffect(() => {
    let alive = true;
    supabase
      .from("etc_hotels")
      .select("description,photos,facilities:data->facilities")
      .eq("id", info.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive || !data) return;
        const row = data as unknown as { description: unknown; photos: { url: string }[] | null; facilities: string[] | null };
        setDetail({
          description: parseDescription(row.description),
          photos: (row.photos ?? []).slice(0, 12).map((p) => p.url),
          facilities: (row.facilities ?? []).filter((f) => typeof f === "string").slice(0, 24),
        });
      });
    return () => {
      alive = false;
    };
  }, [info.id]);

  const sorted = useMemo(() => [...offers].sort((a, b) => a.price - b.price), [offers]);
  const offer = sorted.find((o) => o.id === offerId) ?? null;
  const out = flights.find((f) => f.direction === "outbound");
  const back = flights.find((f) => f.direction === "return");
  const returnDate = day(stay.departure, stay.nights);
  const photos = detail?.photos.length ? detail.photos : info.photo ? [info.photo] : [];
  const text = detail ? detail.description[lang] || detail.description.en || detail.description.sq || "" : "";

  function choose(o: Offer) {
    setOfferId(o.id);
    setError("");
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  function setPerson(i: number, patch: Partial<Traveller>) {
    setPeople((prev) => prev.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  }

  function check(): string {
    if (name.trim().length < 2) return t.errName;
    if (phone.replace(/\D/g, "").length < 6) return t.errPhone;
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) return t.errEmail;
    for (const p of people) {
      if (!p.firstName.trim() || !p.lastName.trim() || !p.birthDate || !p.passportNumber.trim()) return t.errTraveller;
      if (!/^[A-Za-z0-9]{5,20}$/.test(p.passportNumber.trim())) return t.errPassport;
      if (p.country === "OTHER" && !/^[A-Za-z]{2}$/.test(p.otherCountry.trim())) return t.errCountry;
      const atDeparture = ageOn(p.birthDate, stay.departure);
      if (p.type === "ADL" && atDeparture < 18) return t.errAdultAge;
      if (p.type === "CHD") {
        const atReturn = ageOn(p.birthDate, returnDate);
        if (p.age === null || atReturn !== p.age) return t.errChildAge;
      }
    }
    if (!agree) return t.errConsent;
    return "";
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending || !offer) return;
    const problem = check();
    if (problem) return setError(problem);
    setError("");
    setSending(true);
    try {
      const { data, error: err } = await (partner ? partner.sb : supabase).rpc(partner ? "egypt_partner_request_create" : "egypt_request_create", {
        p_offer: offer.id,
        p_lead: { name: name.trim(), phone: phone.trim(), email: email.trim() || null },
        p_travellers: people.map((p) => ({
          type: p.type,
          ...(p.type === "ADL" ? { title: p.title } : {}),
          firstName: p.firstName.trim(),
          lastName: p.lastName.trim(),
          birthDate: p.birthDate,
          passportNumber: p.passportNumber.trim().toUpperCase(),
          passportCountry: (p.country === "OTHER" ? p.otherCountry : p.country).trim().toUpperCase(),
        })),
        p_notes: notes.trim() || null,
        p_lang: lang,
      });
      if (err) {
        const m = err.message ?? "";
        if (m.includes("offer_expired")) return onExpired();
        if (m.includes("rate_limited")) throw new Error(t.errLimit);
        throw new Error(t.errSend);
      }
      const r = data as { ref: string; price: number };
      setDone({ ref: r.ref, price: r.price });
      window.scrollTo({ top: 0 });
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : t.errSend);
    } finally {
      setSending(false);
    }
  }

  function cancellation(o: Offer) {
    const steps = o.cancellation?.steps ?? [];
    if (steps.length === 0) return null;
    return `${t.cancelTitle} ${steps.map((s) => `${s.percent}% ${t.cancelFrom} ${show(s.from)}`).join(", ")}. ${t.cancelFree}`;
  }

  const partyText = `${stay.travellers} ${t.people} · ${stay.nights} ${t.nightsLabel} · ${show(stay.departure)} - ${show(returnDate)}`;

  // ---------- after sending ----------
  if (done) {
    const lines = [
      t.waIntro,
      `${t.waRef}: ${done.ref}`,
      `${t.waHotel}: ${info.name}`,
      `${t.waDates}: ${show(stay.departure)} - ${show(returnDate)} (${stay.nights} ${t.nightsLabel})`,
      `${t.waPeople}: ${stay.travellers}`,
      `${t.waPrice}: ${euro(done.price)}`,
    ];
    return (
      <section className="px-5 pb-20 pt-28 sm:pt-36">
        <div className="mx-auto max-w-xl rounded-3xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black p-6 text-center sm:p-9">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-600/20 text-green-400">
            <Check size={28} />
          </span>
          <h1 className="mt-5 text-2xl font-extrabold">{t.doneTitle}</h1>
          <p className="mt-3 text-sm leading-relaxed text-gray-300">
            {partner
              ? lang === "sq"
                ? "Kërkesa u dërgua te Kushtrimi NM. Do t'ju njoftojmë sapo të konfirmohet. Statusin e shihni te \"Kërkesat e mia\"."
                : "The request was sent to Kushtrimi NM. We will let you know as soon as it is confirmed. You can follow the status under \"My requests\"."
              : t.doneText}
          </p>
          <div className="mt-6 rounded-2xl border border-white/10 bg-black/40 p-4 text-left text-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{t.refLabel}</p>
            <p className="mt-1 text-2xl font-extrabold tracking-wider">{done.ref}</p>
            <p className="mt-3 font-bold">{info.name}</p>
            <p className="text-gray-300">{partyText}</p>
            <p className="mt-1 text-gray-300">{offer ? `${roomName(offer.room)} · ${board(offer.board)}` : ""}</p>
            <p className="mt-2 text-lg font-extrabold">{euro(done.price)}</p>
          </div>
          {partner ? (
            <button
              type="button"
              onClick={onBack}
              className="mt-6 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-red-600 px-6 text-sm font-bold text-white transition hover:bg-red-700"
            >
              {lang === "sq" ? "Kthehu te kërkimi" : "Back to search"}
            </button>
          ) : (
          <a
            href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-green-600 px-6 text-sm font-bold text-white transition hover:bg-green-700"
          >
            <MessageCircle size={18} />
            {t.doneWa}
          </a>
          )}
          {!partner && <p className="mt-6 text-[11px] uppercase tracking-wider text-gray-600">{t.powered}</p>}
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 pb-20 pt-24 sm:px-5 sm:pt-32">
      <div className="mx-auto max-w-5xl">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-gray-300 transition hover:text-white"
        >
          <ArrowLeft size={16} /> {t.back}
        </button>

        {/* Header */}
        <h1 className="mt-3 text-balance text-2xl font-extrabold leading-tight sm:text-4xl">{info.name}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-1 text-amber-400">
          {Array.from({ length: info.stars ?? 0 }, (_, i) => (
            <Star key={i} size={16} fill="currentColor" />
          ))}
          {info.city && (
            <span className="ml-2 inline-flex items-center gap-1 text-sm font-medium text-gray-300">
              <MapPin size={14} />
              {info.city}
            </span>
          )}
          {info.beach !== null && (
            <span className="ml-2 text-sm font-medium text-gray-400">
              {info.beach <= 100 ? t.beachDirect : `${info.beach} m ${t.beachAt}`}
            </span>
          )}
        </p>

        {/* Photos */}
        <div className="mt-5 grid gap-3 lg:grid-cols-[1.6fr_1fr]">
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-gradient-to-br from-neutral-800 to-neutral-950">
            {photos[photo] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photos[photo]} alt={info.name} className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center text-sm text-gray-500">{t.photoSoon}</span>
            )}
          </div>
          {photos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-3 lg:content-start lg:overflow-visible">
              {photos.map((u, i) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setPhoto(i)}
                  aria-label={`${info.name} ${i + 1}`}
                  className={`h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 lg:h-auto lg:w-full lg:aspect-[4/3] ${i === photo ? "border-red-500" : "border-transparent"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div className="order-2 lg:order-1">
            {/* The trip */}
            <div className="rounded-3xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black p-5">
              <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-white before:h-4 before:w-1 before:rounded-full before:bg-red-600">{t.yourTrip}</h2>
              <p className="mt-2 text-sm text-gray-300">{partyText}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {out && (
                  <li className="flex items-start gap-2">
                    <Plane size={16} className="mt-0.5 shrink-0 text-red-500" />
                    <span>
                      <b>{t.outbound}</b> · {show(out.date ?? stay.departure)} · {out.flightNo} · {out.departTime} {out.from} → {out.arriveTime} {out.to}
                    </span>
                  </li>
                )}
                {back && (
                  <li className="flex items-start gap-2">
                    <Plane size={16} className="mt-0.5 shrink-0 rotate-180 text-red-500" />
                    <span>
                      <b>{t.inbound}</b> · {show(back.date ?? returnDate)} · {back.flightNo} · {back.departTime} {back.from} → {back.arriveTime} {back.to}
                    </span>
                  </li>
                )}
              </ul>
              <p className="mt-3 text-xs text-gray-400">{t.skopje}</p>
            </div>

            {text && (
              <div className="mt-6">
                <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-white before:h-4 before:w-1 before:rounded-full before:bg-red-600">{t.about}</h2>
                <p className={`mt-2 text-sm leading-relaxed text-gray-300 ${readMore ? "" : "line-clamp-4"}`}>{text}</p>
                {text.length > 240 && (
                  <button type="button" onClick={() => setReadMore((v) => !v)} className="mt-1 min-h-[40px] text-sm font-bold text-red-400 hover:text-red-300">
                    {readMore ? t.readLess : t.readMore}
                  </button>
                )}
              </div>
            )}
            {detail && detail.facilities.length > 0 && (
              <div className="mt-6">
                <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-white before:h-4 before:w-1 before:rounded-full before:bg-red-600">{t.facilities}</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {(allFacs ? detail.facilities : detail.facilities.slice(0, 10)).map((f) => (
                    <li key={f} className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-gray-200">{f}</li>
                  ))}
                </ul>
                {detail.facilities.length > 10 && (
                  <button type="button" onClick={() => setAllFacs((v) => !v)} className="mt-2 min-h-[40px] text-sm font-bold text-red-400 hover:text-red-300">
                    {allFacs ? t.showLessFac : t.showMoreFac}
                  </button>
                )}
              </div>
            )}

          </div>

          {/* Offers (first on a phone, because that is what the visitor came for) */}
          <div className="order-1 lg:order-2">
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-white before:h-4 before:w-1 before:rounded-full before:bg-red-600">{t.offersTitle}</h2>
            <ul className="mt-3 space-y-3">
              {sorted.map((o) => {
                const on = o.id === offerId;
                const c = cancellation(o);
                return (
                  <li key={o.id} className={`rounded-2xl border p-4 transition ${on ? "border-red-500 bg-gradient-to-b from-red-950/60 to-neutral-950" : "border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold leading-snug">{roomName(o.room)}</p>
                        <p className="mt-0.5 text-sm text-gray-300">{board(o.board)}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xl font-extrabold leading-none">{euro(o.price)}</p>
                        <p className="mt-1 text-[11px] text-gray-400">~{euro(o.perPerson)} {t.perPerson}</p>
                      </div>
                    </div>
                    <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
                      <span className={o.refundable ? "text-green-400" : "text-amber-400"}>{o.refundable ? t.refundable : t.nonRefundable}</span>
                      {o.transfer && <span className="text-gray-300">{t.transferYes}</span>}
                      {o.lastSeats && <span className="text-amber-300">{t.lastSeatsOffer}</span>}
                      {o.onRequest && <span className="text-gray-300">{t.onRequest}</span>}
                    </p>
                    {c && <p className="mt-2 text-[11px] leading-relaxed text-gray-500">{c}</p>}
                    <button
                      type="button"
                      onClick={() => choose(o)}
                      className={`mt-3 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-bold transition ${
                        on ? "bg-white text-black" : "bg-red-600 text-white hover:bg-red-500"
                      }`}
                    >
                      {on && <Check size={16} />}
                      {on ? t.chosen : t.choose}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-gray-500">{t.note}</p>
          </div>
        </div>

        {/* Traveller form */}
        {offer && (
          <div ref={formRef} className="mt-10 scroll-mt-24">
            <form onSubmit={submit} className="rounded-3xl border border-red-600/40 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black p-4 sm:p-8">
              <h2 className="text-xl font-extrabold">{t.formTitle}</h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-300">{t.formIntro}</p>

              {/* Summary: the same card as the Antalya request */}
              <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-neutral-950">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-gray-300">{x.sentSummary}</p>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/10 px-3 py-1 text-[11px] font-bold text-amber-300">
                    <Info size={12} aria-hidden="true" /> {x.reqBadge}
                  </span>
                </div>
                <dl className="divide-y divide-white/5">
                  {[
                    { icon: HotelIcon, label: x.sumHotel, value: info.name, sub: info.city ?? "" },
                    { icon: BedDouble, label: x.sumRoom, value: roomName(offer.room), sub: board(offer.board) },
                    { icon: CalendarDays, label: x.sumDates, value: `${show(stay.departure)} - ${show(returnDate)}`, sub: `${stay.nights} ${x.nightsLabel}` },
                    { icon: Users, label: x.sumPeople, value: `${stay.travellers} ${t.people}`, sub: "" },
                  ].map((r) => (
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
                    <p className="text-3xl font-extrabold leading-none text-white">{euro(offer.price)}</p>
                  </div>
                  <p className="flex items-center gap-1.5 text-right text-xs text-gray-400">
                    <Plane size={13} className="shrink-0 text-red-500" aria-hidden="true" /> {x.returnFlight}
                  </p>
                </div>
              </div>

              {/* What happens next */}
              <div className="mt-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{x.reqNext}</p>
                <ol className="mt-2 grid gap-2 sm:grid-cols-3">
                  {[x.step1, x.step2, x.step3].map((st, i) => (
                    <li key={st} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-gray-200">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-600 text-[11px] font-extrabold text-white">{i + 1}</span>
                      {st}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Contact */}
              <h3 className="mt-8 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-white before:h-4 before:w-1 before:rounded-full before:bg-red-600">{t.contact}</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor="eg-name">{t.fullName}</label>
                  <input id="eg-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" className={field} required />
                </div>
                <div>
                  <label className={labelClass} htmlFor="eg-phone">{t.phone}</label>
                  <input id="eg-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} autoComplete="tel" placeholder="+383 49 ..." className={field} required />
                </div>
                <div>
                  <label className={labelClass} htmlFor="eg-email">{t.email}</label>
                  <input id="eg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} autoComplete="email" className={field} />
                </div>
              </div>

              {/* Travellers */}
              <h3 className="mt-8 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-white before:h-4 before:w-1 before:rounded-full before:bg-red-600">{x.travellers}</h3>
              <p className="mt-1 text-xs text-gray-500">{x.passportHint}</p>
              {people.map((p, i) => {
                const adultNo = people.slice(0, i + 1).filter((x) => x.type === "ADL").length;
                const childNo = people.slice(0, i + 1).filter((x) => x.type === "CHD").length;
                return (
                  <div key={i} className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4">
                    <h4 className="text-sm font-extrabold">
                      {p.type === "ADL" ? `${t.adult} ${adultNo}` : `${t.child} ${childNo} (${p.age} ${t.years})`}
                    </h4>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {p.type === "ADL" && (
                        <div>
                          <label className={labelClass} htmlFor={`eg-t-${i}`}>{t.titleLabel}</label>
                          <select id={`eg-t-${i}`} value={p.title} onChange={(e) => setPerson(i, { title: e.target.value as Traveller["title"] })} className={field}>
                            <option value="MR">{t.mr}</option>
                            <option value="MRS">{t.mrs}</option>
                            <option value="MS">{t.ms}</option>
                          </select>
                        </div>
                      )}
                      <div>
                        <label className={labelClass} htmlFor={`eg-f-${i}`}>{t.firstName}</label>
                        <input id={`eg-f-${i}`} value={p.firstName} onChange={(e) => setPerson(i, { firstName: e.target.value })} maxLength={60} autoComplete="off" className={field} required />
                      </div>
                      <div>
                        <label className={labelClass} htmlFor={`eg-l-${i}`}>{t.lastName}</label>
                        <input id={`eg-l-${i}`} value={p.lastName} onChange={(e) => setPerson(i, { lastName: e.target.value })} maxLength={60} autoComplete="off" className={field} required />
                      </div>
                      <div>
                        <label className={labelClass} htmlFor={`eg-b-${i}`}>{t.birth}</label>
                        <input
                          id={`eg-b-${i}`}
                          type="date"
                          value={p.birthDate}
                          min="1900-01-01"
                          max={stay.departure}
                          onChange={(e) => setPerson(i, { birthDate: e.target.value })}
                          className={field}
                          required
                        />
                      </div>
                      <div>
                        <label className={labelClass} htmlFor={`eg-p-${i}`}>{t.passport}</label>
                        <input id={`eg-p-${i}`} value={p.passportNumber} onChange={(e) => setPerson(i, { passportNumber: e.target.value })} maxLength={20} autoComplete="off" className={field} required />
                      </div>
                      <div>
                        <label className={labelClass} htmlFor={`eg-c-${i}`}>{t.passportCountry}</label>
                        <select id={`eg-c-${i}`} value={p.country} onChange={(e) => setPerson(i, { country: e.target.value })} className={field}>
                          {countries.map((c) => (
                            <option key={c.code} value={c.code}>{c[lang]}</option>
                          ))}
                          <option value="OTHER">{t.otherCountry}</option>
                        </select>
                      </div>
                      {p.country === "OTHER" && (
                        <div>
                          <label className={labelClass} htmlFor={`eg-o-${i}`}>{t.otherCountry}</label>
                          <input id={`eg-o-${i}`} value={p.otherCountry} onChange={(e) => setPerson(i, { otherCountry: e.target.value.toUpperCase() })} maxLength={2} className={field} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="mt-6">
                <label className={labelClass} htmlFor="eg-notes">{t.notes}</label>
                <textarea id="eg-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={3} placeholder={t.notesHint} className={`${field} py-3`} />
              </div>

              <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm text-gray-300">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-red-600" />
                <span>{t.consent}</span>
              </label>

              {error && <p role="alert" className="mt-4 text-sm font-medium text-red-400">{error}</p>}

              {partner && offer && (
                <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-green-500/30 bg-green-500/10 px-4 py-3">
                  <span className="text-sm font-semibold text-green-200">{lang === "sq" ? "Komisioni juaj" : "Your commission"}</span>
                  <span className="text-lg font-extrabold text-green-300">
                    {euro2(partnerCommission(partner, offer.price, stay.travellers))}
                    <span className="ml-1.5 text-xs font-semibold text-green-400/80">
                      {partner.type === "pct" ? `${partner.value}%` : `${euro2(partner.value)} ${lang === "sq" ? "për person" : "per person"}`}
                    </span>
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={sending}
                className={`${partner ? "mt-3" : "mt-6"} flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold uppercase tracking-wide transition hover:bg-red-500 disabled:opacity-60`}
              >
                {sending && <Loader2 size={18} className="animate-spin" />}
                {sending ? t.sending : t.submit}
              </button>
              <p className="mt-3 text-center text-xs text-gray-500">{t.noPayment}</p>
              {!partner && <p className="mt-4 text-center text-[11px] uppercase tracking-wider text-gray-600">{t.powered}</p>}
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
