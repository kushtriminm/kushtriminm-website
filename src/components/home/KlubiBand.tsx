"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Gift } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { savedToken } from "@/lib/loyalty";

// All the words here, in both languages. Change them here.
// (No numbers on purpose: the rules can change in the database without touching this text.)
const labels = {
  sq: {
    title: "Klubi Kushtrimi",
    text: "Fito vula me çdo rezervim ose blerje dhe merr voucher për udhëtimin tënd të radhës.",
    join: "Regjistrohu falas",
    open: "Hap kartën time",
  },
  en: {
    title: "Kushtrimi Club",
    text: "Earn a stamp with every booking or purchase and get a voucher for your next trip.",
    join: "Join for free",
    open: "Open my card",
  },
};

export default function KlubiBand() {
  const { lang } = useLang();
  const t = labels[lang];
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    setToken(savedToken());
  }, []);

  return (
    <section className="bg-black px-5 py-6 sm:py-8">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 rounded-2xl border border-white/10 bg-neutral-900/60 px-5 py-5 text-center sm:flex-row sm:justify-between sm:text-left">
        <div className="flex min-w-0 flex-col items-center gap-3 sm:flex-row sm:gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-600">
            <Gift size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-extrabold uppercase tracking-wide text-white">{t.title}</p>
            <p className="mt-0.5 text-balance text-[13px] text-gray-400">{t.text}</p>
          </div>
        </div>
        <Link
          href={token ? `/klubi/card#${token}` : "/klubi"}
          className="press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold text-white transition hover:bg-red-700"
        >
          {token ? t.open : t.join}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
