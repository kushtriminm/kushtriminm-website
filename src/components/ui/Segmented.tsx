"use client";

import { useId, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

export type SegOption<T extends string> = {
  value: T;
  label: string;
  icon?: ReactNode;
};

type Props<T extends string> = {
  options: SegOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  // "pill": one rounded control with a white highlight that slides to the choice.
  // "tabs": quiet text with a thin red line that slides under the choice.
  variant?: "pill" | "tabs";
  className?: string;
};

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  variant = "pill",
  className = "",
}: Props<T>) {
  const id = useId();
  const reduce = useReducedMotion();
  const transition = { duration: reduce ? 0 : 0.35, ease };

  if (variant === "tabs") {
    return (
      <div
        role="group"
        aria-label={ariaLabel}
        className={`-mx-5 flex gap-7 overflow-x-auto border-b border-white/10 px-5 [scrollbar-width:none] md:mx-0 md:justify-center md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden ${className}`}
      >
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(o.value)}
              className={`relative min-h-[44px] shrink-0 text-sm font-medium transition-colors ${
                active ? "text-white" : "text-white/45 hover:text-white/80"
              }`}
            >
              {o.label}
              {active && (
                <motion.span
                  layoutId={`${id}-tab`}
                  transition={transition}
                  className="absolute -bottom-px left-0 right-0 h-0.5 rounded-full bg-red-500"
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex max-w-full rounded-full border border-white/10 bg-white/[0.04] p-1 backdrop-blur ${className}`}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`relative min-h-[44px] rounded-full px-5 text-sm font-semibold transition-colors ${
              active ? "text-black" : "text-white/60 hover:text-white"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`${id}-pill`}
                transition={transition}
                className="absolute inset-0 rounded-full bg-white"
              />
            )}
            <span className="relative z-10 flex items-center justify-center gap-2 whitespace-nowrap">
              {o.icon}
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
