import type { ReactNode } from "react";

// The top of a list page (Offers, Hotels): a big title on the left, the explanation beside it,
// and a thin line under both. Used instead of the old centered heading.
export default function PageHeader({
  eyebrow,
  title,
  intro,
  note,
  soft = false,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  note?: ReactNode;
  // soft: smaller title in normal letters instead of big ALL CAPS (used on Contact).
  soft?: boolean;
}) {
  return (
    <header className="relative overflow-hidden px-5 pb-5 pt-24 sm:pb-10 sm:pt-36">
      <div className="relative mx-auto max-w-7xl">
        <div className={`grid gap-5 lg:items-end lg:gap-16 ${intro ? "lg:grid-cols-[1.25fr_1fr]" : ""}`}>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">
              {eyebrow}
            </p>
            <h1
              className={
                soft
                  ? "mt-3 text-balance text-[24px] font-extrabold leading-[1.15] tracking-tight sm:mt-4 sm:text-4xl lg:text-5xl"
                  : "mt-3 text-balance sm:mt-4  text-[26px] font-extrabold uppercase leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl"
              }
            >
              {title}
            </h1>
          </div>
          {(intro || note) && (
            <div className="max-w-md lg:pb-1.5">
              {intro && <p className="text-sm leading-relaxed text-gray-300 sm:text-[15px]">{intro}</p>}
              {note && <p className="mt-2 text-[11px] leading-relaxed text-gray-500 sm:mt-3 sm:text-xs">{note}</p>}
            </div>
          )}
        </div>
        <div aria-hidden="true" className="mt-5 h-px bg-gradient-to-r from-white/25 via-white/10 to-transparent sm:mt-10" />
      </div>
    </header>
  );
}
