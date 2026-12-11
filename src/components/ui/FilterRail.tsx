"use client";

import { createContext, useContext, useEffect, useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, SlidersHorizontal, X } from "lucide-react";

export type RailOption<T extends string> = {
  value: T;
  label: string;
  count?: number;
  icon?: ReactNode;
};

const SheetContext = createContext(false);
const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

// The filters of a list page.
// Computer: a calm column on the left side of the page that stays in view while you scroll.
// Phone: one "Filters" button. It opens a sheet from the bottom where you choose, then "Show N results".
export function FilterRail({
  children,
  label,
  summary,
  activeCount,
  total,
  clearLabel,
  showLabel,
  onClear,
}: {
  children: ReactNode;
  label: string; // "Filters"
  summary: string; // "15 offers", shown next to the button
  activeCount: number;
  total: number;
  clearLabel: string;
  showLabel: (n: number) => string; // "Show 15 results"
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const reduce = useReducedMotion();

  // The sheet is drawn straight into the page body, so nothing on the page can sit over it.
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      {/* Phone: one button + how many results */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="press flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 px-5 text-sm font-bold"
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          {label}
          {activeCount > 0 && (
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[11px] font-bold leading-none">
              {activeCount}
            </span>
          )}
        </button>
        <p className="text-xs text-gray-500">{summary}</p>
      </div>

      {mounted &&
        createPortal(
      <AnimatePresence>
        {open && (
          <motion.div
            key="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            style={{ zIndex: 100 }}
            className="fixed inset-0 flex items-end bg-black/70 backdrop-blur-sm lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2 }}
            onClick={(e) => e.target === e.currentTarget && setOpen(false)}
          >
            <motion.div
              initial={{ y: reduce ? 0 : "100%" }}
              animate={{ y: 0 }}
              exit={{ y: reduce ? 0 : "100%" }}
              transition={{ duration: reduce ? 0 : 0.32, ease }}
              className="flex max-h-[85dvh] w-full flex-col rounded-t-3xl border-t border-white/15 bg-neutral-950"
            >
              <div className="flex items-center justify-between px-5 pb-2 pt-4">
                <p className="text-base font-extrabold">{label}</p>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 space-y-7 overflow-y-auto px-5 pb-4 pt-2">
                <SheetContext.Provider value={true}>{children}</SheetContext.Provider>
              </div>

              <div className="flex items-center gap-3 border-t border-white/10 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
                {activeCount > 0 && (
                  <button
                    type="button"
                    onClick={onClear}
                    className="min-h-[48px] shrink-0 px-2 text-sm font-bold text-gray-300 underline underline-offset-4"
                  >
                    {clearLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="press min-h-[48px] flex-1 rounded-full bg-red-600 text-sm font-bold text-white"
                >
                  {showLabel(total)}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>,
          document.body
        )}

      {/* Computer: the column on the side */}
      <aside className="hidden space-y-9 lg:sticky lg:top-28 lg:block lg:self-start">
        <SheetContext.Provider value={false}>{children}</SheetContext.Provider>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="min-h-[40px] text-sm font-bold text-red-500 hover:text-red-400"
          >
            {clearLabel}
          </button>
        )}
      </aside>
    </>
  );
}

export function FilterGroup<T extends string>({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: RailOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const id = useId();
  const reduce = useReducedMotion();
  const inSheet = useContext(SheetContext);

  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">
        {title}
      </p>
      <div className="flex flex-col">
        {options.map((option) => {
          const on = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(option.value)}
              className={`relative flex w-full items-center justify-between gap-3 text-left transition ${
                inSheet
                  ? `min-h-[48px] rounded-xl px-3 text-[15px] ${on ? "bg-white/10 font-bold text-white" : "text-gray-300"}`
                  : `min-h-[40px] py-2 text-[15px] ${on ? "font-bold text-white" : "text-gray-400 hover:text-white"}`
              }`}
            >
              {!inSheet && on && (
                <motion.span
                  layoutId={`rail-${id}`}
                  transition={{ duration: reduce ? 0 : 0.3, ease }}
                  aria-hidden="true"
                  className="absolute -left-4 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-red-500"
                />
              )}
              <span className="flex items-center gap-2">
                {option.icon}
                {option.label}
              </span>
              <span className="flex items-center gap-2">
                {option.count !== undefined && (
                  <span className="text-xs tabular-nums text-gray-500">{option.count}</span>
                )}
                {inSheet && on && <Check size={16} className="text-red-500" aria-hidden="true" />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
