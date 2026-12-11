"use client";

import { Fragment } from "react";
import { useLang, type Lang } from "./LanguageProvider";

const options: Lang[] = ["sq", "en"];

// A quiet SQ / EN toggle: the active language is bright, the other one is dim.
export default function LangSwitch({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();

  return (
    <div
      role="group"
      aria-label="Gjuha / Language"
      className={`inline-flex items-center text-[12px] font-semibold tracking-wide ${className}`}
    >
      {options.map((l, i) => (
        <Fragment key={l}>
          {i > 0 && (
            <span aria-hidden="true" className="text-white/20">
              /
            </span>
          )}
          <button
            type="button"
            aria-pressed={lang === l}
            onClick={() => setLang(l)}
            className={`px-2 py-2 transition-colors ${
              lang === l ? "text-white" : "text-white/40 hover:text-white/80"
            }`}
          >
            {l.toUpperCase()}
          </button>
        </Fragment>
      ))}
    </div>
  );
}
