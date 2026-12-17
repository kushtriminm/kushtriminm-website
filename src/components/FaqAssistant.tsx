"use client";

import { useEffect, useRef, useState } from "react";
import { HelpCircle, MessageCircle, Phone, Send, X } from "lucide-react";
import { FaViber, FaWhatsapp } from "react-icons/fa";
import { faqs } from "@/data/faq";
import { useLang } from "./LanguageProvider";

// The little "?" button and the chat window. It is an automatic assistant (no AI service, no cost):
// it reads what the visitor types, finds the most similar question in src/data/faq.ts and answers it.
// If it is not sure, it shows similar questions or the WhatsApp / Viber / phone buttons.
// To teach it new answers, add a block in src/data/faq.ts. All the words here are in both languages.
const labels = {
  sq: {
    open: "Pyetje të shpeshta",
    title: "Asistenti Kushtrimi",
    sub: "Asistent automatik. Për gjithçka tjetër, flit me ne.",
    placeholder: "Shkruaj pyetjen tënde...",
    send: "Dërgo",
    close: "Mbyll",
    call: "Telefono",
    person: "Flit me një person",
    talk: "Të duhet një person?",
    related: "Pyetje të ngjashme:",
    waMessage: "Përshëndetje! Kam një pyetje",
    greet: "Përshëndetje! Shkruaj pyetjen tënde ose zgjidh një nga më të shpeshtat më poshtë.",
    hello: "Përshëndetje! Si mund të të ndihmoj? Shkruaj pyetjen tënde ose zgjidh një nga më poshtë.",
    thanks: "Me kënaqësi! Nëse të duhet gjë tjetër, shkruaj këtu ose na kontakto.",
    maybe: "Nuk jam plotësisht i sigurt. A ke dashur të pyesësh për një nga këto?",
    none: "Nuk kam një përgjigje të gatshme për këtë. Na shkruaj ose na telefono dhe të ndihmojmë menjëherë.",
    person_msg:
      "Sigurisht! Zgjidh si dëshiron të na kontaktosh. Orari: e hënë–e premte 09:00–19:00, e shtunë 09:00–18:00.",
  },
  en: {
    open: "Frequently asked questions",
    title: "Kushtrimi assistant",
    sub: "Automatic assistant. For anything else, talk to us.",
    placeholder: "Type your question...",
    send: "Send",
    close: "Close",
    call: "Call",
    person: "Talk to a person",
    talk: "Need a person?",
    related: "Similar questions:",
    waMessage: "Hello! I have a question",
    greet: "Hello! Type your question or choose one of the most common ones below.",
    hello: "Hello! How can I help? Type your question or choose one below.",
    thanks: "My pleasure! If you need anything else, write here or contact us.",
    maybe: "I'm not completely sure. Did you mean one of these?",
    none: "I don't have a ready answer for this. Message or call us and we will help you straight away.",
    person_msg:
      "Of course! Choose how you would like to contact us. Hours: Monday–Friday 09:00–19:00, Saturday 09:00–18:00.",
  },
};

type Key = "greet" | "hello" | "thanks" | "maybe" | "none" | "person_msg";
type Reply = {
  text?: string; // what the visitor typed
  faq?: number; // an FAQ: as a question (visitor) or as the answer (assistant)
  key?: Key; // a ready sentence from labels
  chips?: number[]; // suggested questions; -1 = "Talk to a person"
  related?: boolean; // show the "Similar questions" label above the chips
  contact?: boolean; // show the WhatsApp / Viber / phone buttons
  ask?: string; // the visitor's question, sent along to WhatsApp
};
type Msg = Reply & { id: number; from: "user" | "bot" };

// ---------- understanding the question ----------

// Very common words that should not decide a match.
const STOP = new Set([
  "the", "and", "for", "are", "can", "how", "what", "does", "with", "you", "your", "have", "has", "will",
  "would", "want", "need", "please", "this", "that", "from", "about", "there", "any", "get", "is", "was",
  "per", "dhe", "mund", "mundet", "mundem", "une", "dua", "nga", "que", "qe", "cfare", "ose", "nje", "pas",
  "para", "por", "ishte", "duhet", "jane", "eshte", "kemi", "jemi", "ndonje", "lutem", "kjo", "ky", "keto",
  "kete", "ato", "ata", "cila", "cili", "pse", "kur", "sa", "ju", "kam", "jam", "ka",
]);

function norm(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function toks(text: string) {
  return norm(text)
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w.length >= 3 && !STOP.has(w));
}

const docs = faqs.map((f) => Array.from(new Set(toks(`${f.q.sq} ${f.q.en} ${f.keywords}`))));
const df = new Map<string, number>();
docs.forEach((d) => d.forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
const idf = (w: string) => Math.log(1 + docs.length / (df.get(w) || 1));

// 1 = same word, 0.75 = same start (rezervim / rezervoj, bagazh / bagazhi), 0 = different.
function sim(a: string, b: string) {
  if (a === b) return 1;
  const n = Math.min(a.length, b.length);
  let c = 0;
  while (c < n && a[c] === b[c]) c++;
  return c >= 4 && c >= n - 2 ? 0.75 : 0;
}

// Every FAQ with a score from 0 to 1 (how much of the visitor's words it covers), best first.
function rank(words: string[]) {
  if (words.length === 0) return [] as { i: number; score: number }[];
  const total = words.reduce((s, w) => s + idf(w), 0);
  return docs
    .map((d, i) => ({
      i,
      score:
        words.reduce((s, w) => s + idf(w) * d.reduce((m, x) => Math.max(m, sim(w, x)), 0), 0) / total,
    }))
    .sort((a, b) => b.score - a.score || a.i - b.i);
}

const GREETING = new Set(["pershendetje", "tungjatjeta", "miredita", "mirembrema", "hello", "hey", "hi", "ciao"]);
const THANKS = new Set(["faleminderit", "falemnderit", "faleminderit", "rrofsh", "thanks", "thank", "flm"]);
const PERSON = new Set([
  "person", "njeri", "agjent", "agent", "human", "staf", "staff", "kontakt", "kontakto", "contact",
  "telefon", "telefono", "thirr", "thirrni", "call", "whatsapp", "viber", "numer", "number", "flas",
  "flit", "speak", "talk", "operator",
]);

// The questions shown when the chat opens.
const START = [
  "How can I make a booking?",
  "What is included in the price of the offer?",
  "Is baggage included in the price of the offer?",
  "Can I cancel my booking and get my money back?",
  "How does Kushtrimi Club work?",
]
  .map((q) => faqs.findIndex((f) => f.q.en === q))
  .filter((i) => i >= 0);

function similar(i: number) {
  return rank(docs[i])
    .filter((x) => x.i !== i && x.score >= 0.3)
    .slice(0, 3)
    .map((x) => x.i);
}

function respond(question: string): Reply {
  const words = toks(question);
  const all = norm(question).replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean);
  const ranked = rank(words);
  const best = ranked[0];

  if (all.length <= 3 && all.some((w) => GREETING.has(w)) && (!best || best.score < 0.5)) {
    return { key: "hello", chips: [...START, -1] };
  }
  if (all.some((w) => THANKS.has(w)) && (!best || best.score < 0.5)) {
    return { key: "thanks" };
  }
  if (all.some((w) => PERSON.has(w)) && (!best || best.score < 0.7)) {
    return { key: "person_msg", contact: true, ask: question };
  }
  // Sure enough to answer: most of the words matched, or one question is clearly ahead of the others.
  const second = ranked[1] ? ranked[1].score : 0;
  if (best && (best.score >= 0.75 || (best.score >= 0.5 && best.score - second >= 0.25))) {
    return { faq: best.i, chips: [...similar(best.i), -1], related: true };
  }
  if (best && best.score >= 0.3) {
    return { key: "maybe", chips: [...ranked.filter((x) => x.score >= 0.3).slice(0, 3).map((x) => x.i), -1] };
  }
  return { key: "none", contact: true, ask: question, chips: START };
}

// ---------- the pieces ----------

function Contact({ text, lang, compact = false }: { text: string; lang: "sq" | "en"; compact?: boolean }) {
  const t = labels[lang];
  const wa = `https://wa.me/38349833888?text=${encodeURIComponent(text ? `${t.waMessage}: ${text}` : t.waMessage)}`;
  const base = `flex ${compact ? "min-h-[40px]" : "min-h-[44px]"} flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold text-white transition`;

  return (
    <div className="flex flex-wrap gap-2">
      <a href={wa} target="_blank" rel="noopener noreferrer" className={`${base} bg-green-600 hover:bg-green-700`}>
        <FaWhatsapp size={16} />
        WhatsApp
      </a>
      <a href="viber://chat?number=%2B38349833888" className={`${base} bg-purple-600 hover:bg-purple-700`}>
        <FaViber size={16} />
        Viber
      </a>
      <a href="tel:+38349833888" className={`${base} border border-white/30 hover:bg-white hover:text-black`}>
        <Phone size={16} />
        {t.call}
      </a>
    </div>
  );
}

export default function FaqAssistant() {
  const { lang } = useLang();
  const t = labels[lang];
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState("");
  const [lastQ, setLastQ] = useState("");
  const [typing, setTyping] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, from: "bot", key: "greet", chips: [...START, -1] }]);
  const nextId = useRef(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 300);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  // Keep the newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [msgs, typing, open]);

  function push(m: Reply, from: "user" | "bot") {
    setMsgs((prev) => [...prev, { ...m, from, id: nextId.current++ }]);
  }

  // The visitor says something (user), then the assistant answers a moment later.
  function talk(said: Reply, answer: Reply) {
    push(said, "user");
    setTyping(true);
    timer.current = setTimeout(() => {
      push(answer, "bot");
      setTyping(false);
    }, 550);
  }

  function ask(raw: string) {
    const q = raw.trim();
    if (!q || typing) return;
    setQuery("");
    setLastQ(q);
    talk({ text: q }, respond(q));
  }

  function pick(i: number) {
    if (typing) return;
    if (i === -1) {
      talk({ text: t.person }, { key: "person_msg", contact: true, ask: lastQ });
      return;
    }
    setLastQ(faqs[i].q[lang]);
    talk({ faq: i }, { faq: i, chips: [...similar(i), -1], related: true });
  }

  return (
    <>
      <button
        type="button"
        aria-label={t.open}
        onClick={() => setOpen(true)}
        className={`fixed left-4 z-40 bottom-[calc(1rem_+_env(safe-area-inset-bottom))] flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-neutral-900/90 text-white shadow-lg backdrop-blur transition duration-300 hover:border-red-500 hover:bg-red-600 ${
          visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
        }`}
        tabIndex={visible ? 0 : -1}
      >
        <HelpCircle size={22} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.title}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          className="fixed inset-0 z-[55]"
        >
          <div className="absolute inset-0 bg-black/60 sm:bg-transparent" onClick={() => setOpen(false)} />

          <div className="absolute inset-x-3 bottom-3 flex h-[min(36rem,82svh)] flex-col overflow-hidden rounded-3xl border border-white/10 bg-neutral-900 shadow-2xl sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-[24rem]">
            {/* Top */}
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600">
                <MessageCircle size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold uppercase tracking-wide">{t.title}</p>
                <p className="text-[11px] leading-snug text-gray-400">{t.sub}</p>
              </div>
              <button
                type="button"
                aria-label={t.close}
                onClick={() => setOpen(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
              >
                <X size={18} />
              </button>
            </div>

            {/* The conversation */}
            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-3 py-4">
              {msgs.map((m) => {
                if (m.from === "user") {
                  return (
                    <div key={m.id} className="flex justify-end">
                      <p className="max-w-[85%] break-words rounded-2xl rounded-br-md bg-red-600 px-4 py-2.5 text-sm font-medium text-white">
                        {m.faq !== undefined ? faqs[m.faq].q[lang] : m.text}
                      </p>
                    </div>
                  );
                }
                const body = m.faq !== undefined ? faqs[m.faq].a[lang] : m.key ? t[m.key] : "";
                const chips = m.chips ?? [];
                return (
                  <div key={m.id} className="flex flex-col items-start gap-2">
                    <p className="max-w-[92%] break-words rounded-2xl rounded-bl-md bg-neutral-800 px-4 py-2.5 text-sm leading-6 text-gray-100">
                      {body}
                    </p>
                    {m.contact && (
                      <div className="w-full max-w-[92%]">
                        <Contact text={m.ask ?? ""} lang={lang} />
                      </div>
                    )}
                    {chips.length > 0 && (
                      <div className="flex max-w-full flex-col items-start gap-1.5">
                        {m.related && chips.some((c) => c !== -1) && (
                          <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-gray-500">{t.related}</p>
                        )}
                        <div className="flex flex-wrap gap-1.5">
                          {chips.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => pick(c)}
                              className={`rounded-full border px-3 py-2 text-left text-xs font-semibold leading-snug transition ${
                                c === -1
                                  ? "border-red-500/60 text-red-400 hover:bg-red-600 hover:text-white"
                                  : "border-white/15 text-gray-200 hover:border-red-500 hover:text-white"
                              }`}
                            >
                              {c === -1 ? t.person : faqs[c].q[lang]}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {typing && (
                <div className="flex items-start">
                  <span
                    className="flex gap-1 rounded-2xl rounded-bl-md bg-neutral-800 px-4 py-3"
                    aria-label="..."
                  >
                    {[0, 1, 2].map((d) => (
                      <span
                        key={d}
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400"
                        style={{ animationDelay: `${d * 0.15}s` }}
                      />
                    ))}
                  </span>
                </div>
              )}
            </div>

            {/* Write a question */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(query);
              }}
              className="flex items-center gap-2 border-t border-white/10 p-3"
            >
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.placeholder}
                aria-label={t.placeholder}
                autoComplete="off"
                maxLength={200}
                className="min-h-[44px] min-w-0 flex-1 rounded-full bg-black px-4 text-base text-white outline-none placeholder:text-gray-600 focus:ring-1 focus:ring-red-500"
              />
              <button
                type="submit"
                aria-label={t.send}
                disabled={typing || !query.trim()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-600 text-white transition hover:bg-red-700 disabled:opacity-40"
              >
                <Send size={18} />
              </button>
            </form>

            {/* A person is always one tap away */}
            <div className="border-t border-white/10 px-3 pb-3 pt-2">
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-500">{t.talk}</p>
              <Contact text={lastQ} lang={lang} compact />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
