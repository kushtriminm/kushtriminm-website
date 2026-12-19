"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, MessageCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLang } from "@/components/LanguageProvider";
import GiftCard from "./GiftCard";

type Voucher =
  | { status: "pending" }
  | {
      status: "valid" | "used" | "expired";
      code: string;
      amount: number;
      recipient: string;
      buyer: string | null;
      message: string | null;
      lang: "sq" | "en";
      expires_at: string | null;
    };

const labels = {
  sq: {
    loading: "Po hapet voucheri...",
    notFound: "Ky voucher nuk u gjet. Kontrollo linkun ose na shkruaj.",
    pending: "Ky voucher pret konfirmimin e pagesës. Sapo të konfirmohet, do të shfaqet këtu.",
    howTitle: "Si ta përdorësh",
    how: [
      "Zgjidh ku do të shkosh: udhëtim me guidë, hotel ose pushim",
      "Na shkruaj në WhatsApp dhe na thuaj kodin e voucherit",
      "Shuma zbritet nga çmimi. Pa minimum rezervimi",
    ],
    used: "Ky voucher është përdorur tashmë.",
    expired: "Ky voucher ka skaduar. Na shkruaj nëse ke pyetje.",
    use: "Përdore voucherin në WhatsApp",
    wa: (code: string) => `Përshëndetje! Dua ta përdor voucherin dhuratë me kodin ${code}.`,
    browse: "Shiko udhëtimet",
  },
  en: {
    loading: "Opening your voucher...",
    notFound: "We could not find this voucher. Check the link or message us.",
    pending: "This voucher is waiting for the payment to be confirmed. As soon as it is, it will show here.",
    howTitle: "How to use it",
    how: [
      "Choose where you want to go: a guided trip, a hotel or a holiday",
      "Message us on WhatsApp and tell us the voucher code",
      "The amount is taken off the price. No minimum booking",
    ],
    used: "This voucher has already been used.",
    expired: "This voucher has expired. Message us if you have questions.",
    use: "Use the voucher on WhatsApp",
    wa: (code: string) => `Hello! I would like to use the gift voucher with code ${code}.`,
    browse: "See our trips",
  },
};

export default function GiftVoucherView({ code }: { code: string }) {
  const { lang: siteLang } = useLang();
  const [voucher, setVoucher] = useState<Voucher | null | "loading">("loading");

  useEffect(() => {
    let alive = true;
    supabase.rpc("gift_view", { p_code: code }).then(({ data }) => {
      if (alive) setVoucher((data as Voucher | null) ?? null);
    });
    return () => {
      alive = false;
    };
  }, [code]);

  // The voucher speaks the language it was bought in.
  const lang = voucher && voucher !== "loading" && voucher.status !== "pending" ? voucher.lang : siteLang;
  const t = labels[lang];

  return (
    <section className="px-5 pb-20 pt-28 sm:pt-36">
      <div className="mx-auto max-w-xl">
        {voucher === "loading" && (
          <p className="flex items-center justify-center gap-2 text-gray-400">
            <Loader2 size={18} className="animate-spin" aria-hidden="true" /> {t.loading}
          </p>
        )}
        {voucher === null && <p className="text-center text-gray-300">{t.notFound}</p>}
        {voucher && voucher !== "loading" && voucher.status === "pending" && (
          <p className="rounded-2xl border border-white/10 bg-neutral-900 p-6 text-center text-gray-300">{t.pending}</p>
        )}
        {voucher && voucher !== "loading" && voucher.status !== "pending" && (
          <>
            <GiftCard
              amount={voucher.amount}
              recipient={voucher.recipient}
              buyer={voucher.buyer ?? undefined}
              message={voucher.message}
              code={voucher.code}
              validUntil={voucher.expires_at}
              lang={voucher.lang}
              state={voucher.status}
            />
            {voucher.status === "used" && <p className="mt-6 text-center text-sm text-gray-300">{t.used}</p>}
            {voucher.status === "expired" && <p className="mt-6 text-center text-sm text-gray-300">{t.expired}</p>}
            {voucher.status === "valid" && (
              <>
                <div className="mt-8 rounded-3xl border border-white/10 bg-neutral-900 p-5 sm:p-6">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400">{t.howTitle}</h2>
                  <ol className="mt-3 space-y-2 text-sm text-gray-200">
                    {t.how.map((s, i) => (
                      <li key={s} className="flex gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-600 text-xs font-bold">{i + 1}</span>
                        {s}
                      </li>
                    ))}
                  </ol>
                </div>
                <a
                  href={`https://wa.me/38349833888?text=${encodeURIComponent(t.wa(voucher.code))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-green-600 px-6 text-sm font-bold text-white transition hover:bg-green-700"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  {t.use}
                </a>
                <Link
                  href="/offers"
                  className="mt-3 flex min-h-[48px] items-center justify-center rounded-full border border-white/25 px-6 text-sm font-bold transition hover:bg-white hover:text-black"
                >
                  {t.browse}
                </Link>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
