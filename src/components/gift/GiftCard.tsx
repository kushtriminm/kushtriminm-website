import Image from "next/image";

// The look of the gift voucher. Used on the buy page (live preview) and on the voucher page.
const words = {
  sq: { title: "Voucher dhuratë", forWho: "Për", from: "Nga", valid: "Vlen deri më", code: "Kodi", slogan: "Nga Kosova, drejt botës.", used: "Përdorur", expired: "Skaduar", left: "Mbeten nga", preview: "Vlen 12 muaj nga pagesa" },
  en: { title: "Gift voucher", forWho: "For", from: "From", valid: "Valid until", code: "Code", slogan: "From Kosova, to the world.", used: "Used", expired: "Expired", left: "Left of", preview: "Valid 12 months from payment" },
};

export function niceDate(iso: string, lang: "sq" | "en") {
  return new Date(iso).toLocaleDateString(lang === "sq" ? "sq-AL" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export default function GiftCard({
  amount,
  recipient,
  buyer,
  message,
  code,
  validUntil,
  lang,
  state = "valid",
  balance,
}: {
  amount: number;
  recipient: string;
  buyer?: string;
  message?: string | null;
  code?: string;
  validUntil?: string | null;
  lang: "sq" | "en";
  state?: "valid" | "used" | "expired";
  // What is left when part of the voucher has been used.
  balance?: number;
}) {
  const t = words[lang];
  const dim = state !== "valid";
  const partly = balance !== undefined && balance < amount && state !== "used";
  const money = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
  return (
    <div className="relative aspect-[1.6/1] w-full overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-neutral-800 via-neutral-950 to-black p-5 shadow-2xl sm:p-7">
      {/* the red slash of the logo */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-[140%] w-3 rotate-[28deg] bg-red-600/90" />
      <div aria-hidden="true" className="pointer-events-none absolute right-6 -top-10 h-[140%] w-px rotate-[28deg] bg-white/25" />

      <div className={`relative flex h-full flex-col justify-between ${dim ? "opacity-60" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <Image src="/images/Logo.png" alt="Kushtrimi NM Worldwide" width={150} height={56} className="h-auto w-[110px] sm:w-[150px]" />
          <p className="pr-10 text-right text-[10px] font-bold uppercase tracking-[0.25em] text-red-500 sm:text-xs">{t.title}</p>
        </div>

        <div>
          <p className="text-5xl font-extrabold leading-none tracking-tight sm:text-7xl">€{partly ? money(balance ?? amount) : money(amount)}</p>
          {partly && (
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-red-400 sm:text-sm">
              {t.left} €{money(amount)}
            </p>
          )}
          <p className="mt-3 truncate text-sm font-semibold sm:text-lg">
            <span className="text-gray-400">{t.forWho}:</span> {recipient || "…"}
          </p>
          {message && (
            <p className="mt-1 line-clamp-2 max-w-[85%] text-xs italic leading-snug text-gray-300 sm:text-sm">“{message}”</p>
          )}
          {buyer && (
            <p className="mt-1 truncate text-[11px] text-gray-400 sm:text-xs">
              {t.from}: {buyer}
            </p>
          )}
        </div>

        <div className="flex items-end justify-between gap-3 text-[10px] uppercase tracking-wider text-gray-400 sm:text-xs">
          <div className="min-w-0">
            {code ? (
              <p className="truncate font-mono text-xs font-bold normal-case tracking-widest text-white sm:text-sm">
                {t.code}: {code}
              </p>
            ) : (
              <p className="normal-case tracking-normal">{t.slogan}</p>
            )}
            <p className="mt-0.5 normal-case tracking-normal">
              {validUntil ? `${t.valid} ${niceDate(validUntil, lang)}` : t.preview}
            </p>
          </div>
        </div>
      </div>

      {dim && (
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 rounded-xl border-4 border-red-500 px-5 py-1 text-2xl font-extrabold uppercase tracking-widest text-red-500 sm:text-4xl">
          {state === "used" ? t.used : t.expired}
        </span>
      )}
    </div>
  );
}
