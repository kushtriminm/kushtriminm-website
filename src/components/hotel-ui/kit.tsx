"use client";

import { useEffect, useState, type ReactNode, type RefObject } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Images, Info, MapPin, ShieldCheck, Star, X, type LucideIcon } from "lucide-react";

// The look of the hotel page and of the reservation request: "premium dark". Used by the Egypt hotel page and the Antalya / Bodrum
// hotel page, so that both look the same. Nothing here touches prices, dates or the booking: the pages pass in what they already have.

export const ui = {
  sq: {
    viewAll: "Shiko të gjitha fotot",
    photos: "foto",
    close: "Mbyll",
    prev: "Para",
    next: "Pas",
    summary: "Përmbledhja e rezervimit",
    from: "nga",
    total: "Totali i paketës",
    perPerson: "për person",
    pickRoom: "Zgjidh një dhomë më poshtë, ose vazhdo me ofertën më të lirë.",
    cheapest: "Zgjidh ofertën më të lirë",
    cont: "Vazhdo me kërkesën",
    badge: "Kërkesë, jo rezervim i konfirmuar",
    note: "Çmimin dhe vendet i verifikojmë ne para konfirmimit. Nuk ka pagesë online.",
    trust: "Konfirmim personal nga Kushtrimi NM",
    choose: "Zgjidh",
    chosen: "E zgjedhur",
    step: "Hapi",
  },
  en: {
    viewAll: "View all photos",
    photos: "photos",
    close: "Close",
    prev: "Previous",
    next: "Next",
    summary: "Booking summary",
    from: "from",
    total: "Package total",
    perPerson: "per person",
    pickRoom: "Choose a room below, or continue with the cheapest offer.",
    cheapest: "Choose the cheapest offer",
    cont: "Continue with the request",
    badge: "A request, not a confirmed booking",
    note: "We check the price and the seats before confirming. There is no online payment.",
    trust: "Personal confirmation by Kushtrimi NM",
    choose: "Choose",
    chosen: "Selected",
    step: "Step",
  },
};
type U = (typeof ui)["sq"];

// ---------- surfaces and form fields ----------
export const surface =
  "relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#202020] to-[#121212] shadow-[0_14px_40px_-16px_rgba(0,0,0,0.9)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-red-600/70 before:to-transparent";
export const inputCls =
  "min-h-[50px] w-full rounded-xl border border-white/15 bg-[#0c0c0c] px-3.5 text-base text-white outline-none transition duration-200 placeholder:text-neutral-600 hover:border-white/30 focus:border-red-600 focus:bg-black focus:ring-4 focus:ring-red-600/20";
export const labelCls = "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-400";

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <h2 className="flex items-center gap-2.5 text-[13px] font-extrabold uppercase tracking-[0.14em] text-white before:h-4 before:w-1 before:rounded-full before:bg-red-600">{children}</h2>
      {aside}
    </div>
  );
}

// ---------- gallery with a full-screen viewer ----------
export function Gallery({ photos, name, lang, empty }: { photos: string[]; name: string; lang: "sq" | "en"; empty: string }) {
  const t = ui[lang];
  const [main, setMain] = useState(0);
  const [box, setBox] = useState<number | null>(null);
  const strip = photos.slice(0, 4);
  const more = photos.length - strip.length;

  useEffect(() => {
    if (box === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBox(null);
      if (e.key === "ArrowRight") setBox((b) => (b === null ? b : (b + 1) % photos.length));
      if (e.key === "ArrowLeft") setBox((b) => (b === null ? b : (b - 1 + photos.length) % photos.length));
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [box, photos.length]);

  return (
    <div>
      <div className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#202020] to-[#0c0c0c] shadow-[0_18px_50px_-18px_rgba(0,0,0,0.95)] sm:aspect-[16/9]">
        {photos[main] ? (
          <button type="button" onClick={() => setBox(main)} aria-label={`${name} - ${t.viewAll}`} className="absolute inset-0 block h-full w-full cursor-zoom-in">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photos[main]} alt={name} className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]" />
          </button>
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">{empty}</span>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" />
        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => setBox(main)}
            className="absolute bottom-3 right-3 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/25 bg-black/60 px-4 text-xs font-bold text-white backdrop-blur transition hover:bg-white hover:text-black"
          >
            <Images size={15} aria-hidden="true" /> {t.viewAll} · {photos.length}
          </button>
        )}
      </div>

      {photos.length > 1 && (
        <div className="mt-2 grid grid-cols-4 gap-2">
          {strip.map((u, i) => {
            const last = i === strip.length - 1 && more > 0;
            return (
              <button
                key={u}
                type="button"
                onClick={() => (last ? setBox(i) : setMain(i))}
                aria-label={`${name} ${i + 1}`}
                className={`group/t relative aspect-[4/3] overflow-hidden rounded-xl border-2 transition duration-300 ${i === main && !last ? "border-red-600 shadow-[0_0_0_3px_rgba(212,0,0,0.18)]" : "border-transparent opacity-80 hover:opacity-100"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover/t:scale-110" />
                {last && <span className="absolute inset-0 flex items-center justify-center bg-black/65 text-sm font-extrabold text-white backdrop-blur-[1px]">+{more}</span>}
              </button>
            );
          })}
        </div>
      )}

      {box !== null && photos[box] && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-black/95" role="dialog" aria-modal="true" aria-label={name} onClick={() => setBox(null)}>
          <div className="flex items-center justify-between px-4 py-3 text-sm font-bold text-white" onClick={(e) => e.stopPropagation()}>
            <span className="truncate pr-3">{name} · {box + 1}/{photos.length}</span>
            <button type="button" onClick={() => setBox(null)} aria-label={t.close} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 transition hover:bg-white hover:text-black">
              <X size={20} />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photos[box]} alt={`${name} ${box + 1}`} className="max-h-full max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={t.prev}
                  onClick={(e) => {
                    e.stopPropagation();
                    setBox((box - 1 + photos.length) % photos.length);
                  }}
                  className="absolute left-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white hover:text-black sm:left-4"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  type="button"
                  aria-label={t.next}
                  onClick={(e) => {
                    e.stopPropagation();
                    setBox((box + 1) % photos.length);
                  }}
                  className="absolute right-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white hover:text-black sm:right-4"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto px-4 py-3" onClick={(e) => e.stopPropagation()}>
            {photos.map((u, i) => (
              <button key={u} type="button" onClick={() => setBox(i)} aria-label={`${name} ${i + 1}`} className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${i === box ? "border-red-600" : "border-transparent opacity-60 hover:opacity-100"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- one room offer ----------
export type Chip = { text: string; tone: "good" | "warn" | "muted" | "hot" };
const chipTone: Record<Chip["tone"], string> = {
  good: "border-green-500/30 bg-green-500/10 text-green-300",
  warn: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  muted: "border-white/15 bg-white/5 text-neutral-300",
  hot: "border-red-500/40 bg-red-600/15 text-red-300",
};

export function OfferCard({
  title,
  sub,
  priceText,
  perPersonText,
  chips,
  note,
  selected,
  onSelect,
  lang,
}: {
  title: string;
  sub: string;
  priceText: string;
  perPersonText: string;
  chips: Chip[];
  note?: string | null;
  selected: boolean;
  onSelect: () => void;
  lang: "sq" | "en";
}) {
  const t = ui[lang];
  return (
    <li
      className={`${surface} p-4 transition duration-300 hover:-translate-y-0.5 hover:border-white/25 sm:p-5 ${selected ? "!border-red-600 shadow-[0_0_0_1px_#D40000,0_18px_48px_-14px_rgba(212,0,0,0.5)]" : ""}`}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${selected ? "border-red-600 bg-red-600 text-white" : "border-white/30"}`} aria-hidden="true">
          {selected && <Check size={12} strokeWidth={3.5} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-extrabold leading-snug text-white">{title}</p>
          <p className="mt-0.5 text-sm text-neutral-400">{sub}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[26px] font-extrabold leading-none tracking-tight text-white">{priceText}</p>
          <p className="mt-1.5 text-[11px] text-neutral-500">{perPersonText}</p>
        </div>
      </div>
      {chips.length > 0 && (
        <p className="mt-3 flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <span key={c.text} className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${chipTone[c.tone]}`}>{c.text}</span>
          ))}
        </p>
      )}
      {note && <p className="mt-3 text-[11px] leading-relaxed text-neutral-500">{note}</p>}
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={`mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition duration-200 active:scale-[0.98] ${
          selected ? "bg-white text-black" : "bg-gradient-to-b from-[#e60000] to-[#b80000] text-white shadow-[0_8px_24px_-8px_rgba(212,0,0,0.8)] hover:from-[#ff1414] hover:to-[#d40000]"
        }`}
      >
        {selected && <Check size={16} aria-hidden="true" />}
        {selected ? t.chosen : t.choose}
      </button>
    </li>
  );
}

// ---------- the booking summary: the rows and the price (used on the side and inside the form) ----------
export type SumRow = { icon: LucideIcon; label: string; value: string; sub?: string };

export function SummaryBody({ rows, priceText, label, aside }: { rows: SumRow[]; priceText: string; label: string; aside?: ReactNode }) {
  return (
    <>
      <dl className="divide-y divide-white/[0.06]">
        {rows.map((r) => (
          <div key={r.label} className="flex items-start gap-3 py-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-600/10 text-red-500 ring-1 ring-red-600/20">
              <r.icon size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">{r.label}</dt>
              <dd className="text-sm font-bold leading-snug text-white">{r.value}</dd>
              {r.sub && <dd className="text-xs text-neutral-400">{r.sub}</dd>}
            </div>
          </div>
        ))}
      </dl>
      <div className="mt-1 rounded-xl border border-red-600/25 bg-gradient-to-br from-red-950/50 to-black/40 px-4 py-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-400">{label}</p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <p className="text-[40px] font-extrabold leading-none tracking-tight text-white">{priceText}</p>
          {aside && <p className="pb-1 text-right text-xs text-neutral-400">{aside}</p>}
        </div>
      </div>
    </>
  );
}

export type Summary = {
  hotel: string;
  rows: SumRow[];
  chosen: boolean;
  priceText: string; // the total of the chosen offer, or "from ..." of the cheapest
  perPersonText: string;
  onContinue: () => void;
};

function SummaryCard({ s, lang }: { s: Summary; lang: "sq" | "en" }) {
  const t = ui[lang];
  return (
    <aside className={`${surface} p-5 sm:p-6`} aria-label={t.summary}>
      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-red-500">{t.summary}</p>
      <p className="mt-1 text-lg font-extrabold leading-snug text-white">{s.hotel}</p>
      <div className="mt-3">
        <SummaryBody rows={s.rows} priceText={s.priceText} label={s.chosen ? t.total : t.from} aside={s.perPersonText} />
      </div>
      {!s.chosen && <p className="mt-3 text-xs leading-relaxed text-neutral-400">{t.pickRoom}</p>}
      <button
        type="button"
        onClick={s.onContinue}
        className="mt-4 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#e60000] to-[#b80000] px-6 text-sm font-extrabold uppercase tracking-wide text-white shadow-[0_12px_30px_-10px_rgba(212,0,0,0.9)] transition duration-200 hover:from-[#ff1414] hover:to-[#d40000] active:scale-[0.98]"
      >
        {s.chosen ? t.cont : t.cheapest}
      </button>
      <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-400/10 px-3 py-2.5 text-[11px] font-semibold leading-relaxed text-amber-200">
        <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" /> {t.badge}. {t.note}
      </p>
      <p className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-neutral-500">
        <ShieldCheck size={14} className="text-red-500" aria-hidden="true" /> {t.trust}
      </p>
    </aside>
  );
}

// ---------- the form: numbered sections ----------
export function FormSection({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="mt-5 rounded-2xl border border-white/10 bg-black/30 p-4 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#e60000] to-[#b80000] text-sm font-extrabold text-white shadow-[0_6px_18px_-6px_rgba(212,0,0,0.9)]">{n}</span>
        <div>
          <h3 className="text-base font-extrabold leading-tight text-white">{title}</h3>
          {hint && <p className="mt-0.5 text-xs text-neutral-500">{hint}</p>}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function FormCard({ children, onSubmit, title, intro }: { children: ReactNode; onSubmit: (e: React.FormEvent) => void; title: string; intro: string }) {
  return (
    <form onSubmit={onSubmit} className={`${surface} p-4 sm:p-8`}>
      <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-400">{intro}</p>
      {children}
    </form>
  );
}

export const submitCls =
  "flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#e60000] to-[#b80000] px-6 text-sm font-extrabold uppercase tracking-wide text-white shadow-[0_14px_34px_-10px_rgba(212,0,0,0.9)] transition duration-200 hover:from-[#ff1414] hover:to-[#d40000] active:scale-[0.98] disabled:opacity-60";

// ---------- the page frame ----------
export function HotelLayout({
  lang,
  onBack,
  backLabel,
  title,
  stars,
  location,
  extra,
  photos,
  photosEmpty,
  rooms,
  roomsTitle,
  roomsFoot,
  details,
  summary,
  formRef,
  form,
}: {
  lang: "sq" | "en";
  onBack: () => void;
  backLabel: string;
  title: string;
  stars: number;
  location?: string | null;
  extra?: string | null;
  photos: string[];
  photosEmpty: string;
  rooms: ReactNode;
  roomsTitle: string;
  roomsFoot?: ReactNode;
  details: ReactNode;
  summary: Summary;
  formRef: RefObject<HTMLDivElement | null>;
  form: ReactNode;
}) {
  const t: U = ui[lang];
  const calm = useReducedMotion();
  const [formSeen, setFormSeen] = useState(false);

  // The bar at the bottom of a phone is only shown while the form is out of sight.
  useEffect(() => {
    const el = formRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setFormSeen(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [formRef, form]);

  return (
    <motion.section
      initial={calm ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative px-4 pb-28 pt-24 sm:px-5 sm:pt-32 lg:pb-20"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(212,0,0,0.16),transparent_65%)]" />
      <div className="mx-auto max-w-6xl">
        <button type="button" onClick={onBack} className="group inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-neutral-300 transition hover:text-white">
          <ArrowLeft size={16} className="transition group-hover:-translate-x-1" aria-hidden="true" /> {backLabel}
        </button>

        <header className="mt-2">
          <h1 className="text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">{title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            {stars > 0 && (
              <span className="flex items-center gap-0.5 text-amber-400" aria-label={`${stars} ★`}>
                {Array.from({ length: stars }, (_, i) => (
                  <Star key={i} size={16} fill="currentColor" />
                ))}
              </span>
            )}
            {location && (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-300">
                <MapPin size={15} className="text-red-500" aria-hidden="true" /> {location}
              </span>
            )}
            {extra && <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-neutral-300">{extra}</span>}
          </div>
        </header>

        <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_390px]">
          <div className="lg:col-start-1">
            <Gallery photos={photos} name={title} lang={lang} empty={photosEmpty} />
          </div>

          <div className="lg:col-start-1">
            <SectionTitle>{roomsTitle}</SectionTitle>
            <ul className="mt-4 space-y-4">{rooms}</ul>
            {roomsFoot}
          </div>

          <div className="lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-start lg:sticky lg:top-24">
            <SummaryCard s={summary} lang={lang} />
          </div>

          <div className="space-y-8 lg:col-start-1">{details}</div>
        </div>

        {form && (
          <div ref={formRef} className="mt-12 scroll-mt-24">
            {form}
          </div>
        )}
        {!form && <div ref={formRef} />}
      </div>

      {!formSeen && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#080808]/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">{summary.chosen ? t.total : t.from}</p>
              <p className="truncate text-2xl font-extrabold leading-none text-white">{summary.priceText}</p>
            </div>
            <button type="button" onClick={summary.onContinue} className="min-h-[50px] shrink-0 rounded-xl bg-gradient-to-b from-[#e60000] to-[#b80000] px-5 text-sm font-extrabold text-white shadow-[0_10px_26px_-8px_rgba(212,0,0,0.9)] active:scale-95">
              {summary.chosen ? t.cont : t.cheapest}
            </button>
          </div>
        </div>
      )}
    </motion.section>
  );
}
