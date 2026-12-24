"use client";

import { useState, type ReactNode } from "react";
import { Check as CheckIcon, Search, X } from "lucide-react";
import { boardNames, type Labels, type Lang, type RoomType } from "./shared";

export type Filt = {
  name: string;
  cities: string[];
  min: string;
  max: string;
  rooms: RoomType[];
  stars: number[];
  boards: string[];
  facs: string[];
  beach: number | null; // metres, at most
};

export const noFilt: Filt = { name: "", cities: [], min: "", max: "", rooms: [], stars: [], boards: [], facs: [], beach: null };

export type Facets = {
  cities: [string, number][];
  stars: [number, number][];
  boards: [string, number][];
  rooms: [RoomType, number][];
  facs: [string, number][];
};

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="group border-t border-white/10 py-4 first:border-t-0 first:pt-0">
      <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-extrabold uppercase tracking-wider text-gray-300">
        {title}
        <span className="text-gray-500 transition group-open:rotate-180">⌄</span>
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

// Check boxes and radio buttons are drawn by hand so they look the same in every browser.
export function Check({ label, count, on, onChange, radio }: { label: string; count?: number; on: boolean; onChange: () => void; radio?: boolean }) {
  return (
    <label className="flex min-h-[38px] cursor-pointer items-center gap-3 text-sm text-gray-200">
      <input type={radio ? "radio" : "checkbox"} name={radio ? "eg-beach" : undefined} checked={on} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={`flex h-5 w-5 shrink-0 items-center justify-center border transition peer-focus-visible:ring-2 peer-focus-visible:ring-red-500 ${
          radio ? "rounded-full" : "rounded-md"
        } ${on ? "border-red-600 bg-red-600" : "border-white/30 bg-transparent"}`}
      >
        {on && (radio ? <span className="h-2 w-2 rounded-full bg-white" /> : <CheckIcon size={13} strokeWidth={3} className="text-white" />)}
      </span>
      <span className="min-w-0 flex-1 leading-snug">{label}</span>
      {count !== undefined && <span className="text-xs text-gray-500">{count}</span>}
    </label>
  );
}

// A bar with two handles: drag them to set the lowest and the highest price.
export function PriceSlider({ bounds, lo, hi, onChange }: { bounds: [number, number]; lo: number; hi: number; onChange: (lo: number, hi: number) => void }) {
  const step = bounds[1] - bounds[0] > 2000 ? 50 : 10;
  // The ends are rounded to the step so the handle can reach the highest and the lowest price.
  const min = Math.floor(bounds[0] / step) * step;
  const max = Math.max(Math.ceil(bounds[1] / step) * step, min + step);
  const span = max - min;
  const a = Math.min(Math.max(lo, min), max);
  const b = Math.min(Math.max(hi, min), max);
  const pct = (v: number) => ((v - min) / span) * 100;
  const out = (x: number, y: number) => onChange(x <= min ? bounds[0] : x, y >= max ? bounds[1] : y);
  const money = (v: number) => `€${Math.round(v).toLocaleString("en-US")}`;
  return (
    <div>
      <style>{`
        .eg-range{-webkit-appearance:none;appearance:none;background:transparent;pointer-events:none;position:absolute;left:0;top:0;width:100%;height:28px;margin:0}
        .eg-range::-webkit-slider-runnable-track{background:transparent;height:28px}
        .eg-range::-moz-range-track{background:transparent;height:28px}
        .eg-range::-webkit-slider-thumb{-webkit-appearance:none;pointer-events:auto;cursor:grab;height:24px;width:24px;margin-top:2px;border-radius:9999px;background:#fff;border:3px solid #dc2626;box-shadow:0 1px 6px rgba(0,0,0,.5)}
        .eg-range::-moz-range-thumb{pointer-events:auto;cursor:grab;height:18px;width:18px;border-radius:9999px;background:#fff;border:3px solid #dc2626;box-shadow:0 1px 6px rgba(0,0,0,.5)}
        .eg-range:focus-visible::-webkit-slider-thumb{outline:2px solid #fff;outline-offset:2px}
      `}</style>
      <div className="flex items-center justify-between text-sm font-extrabold">
        <span>{money(a)}</span>
        <span>{money(b)}</span>
      </div>
      <div className="relative mt-3 h-7">
        <div className="absolute left-0 right-0 top-[12px] h-1 rounded-full bg-white/15" />
        <div className="absolute top-[12px] h-1 rounded-full bg-red-600" style={{ left: `${pct(a)}%`, right: `${100 - pct(b)}%` }} />
        <input
          type="range"
          aria-label="min"
          className="eg-range"
          min={min}
          max={max}
          step={step}
          value={a}
          onChange={(e) => out(Math.min(Number(e.target.value), b), b)}
          style={{ zIndex: a > max - span * 0.1 ? 5 : 3 }}
        />
        <input
          type="range"
          aria-label="max"
          className="eg-range"
          min={min}
          max={max}
          step={step}
          value={b}
          onChange={(e) => out(a, Math.max(Number(e.target.value), a))}
          style={{ zIndex: 4 }}
        />
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-gray-500">
        <span>{money(min)}</span>
        <span>{money(max)}</span>
      </div>
    </div>
  );
}

const input =
  "min-h-[44px] w-full rounded-xl border border-white/15 bg-black px-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-red-500";

export default function Filters({
  t,
  lang,
  filt,
  setFilt,
  facets,
  priceBounds,
  active,
}: {
  t: Labels;
  lang: Lang;
  filt: Filt;
  setFilt: (f: Filt) => void;
  facets: Facets;
  priceBounds: [number, number];
  active: number;
}) {
  const [moreFacs, setMoreFacs] = useState(false);
  const set = (patch: Partial<Filt>) => setFilt({ ...filt, ...patch });
  const roomName: Record<RoomType, string> = {
    standard: t.rtStandard,
    superior: t.rtSuperior,
    deluxe: t.rtDeluxe,
    family: t.rtFamily,
    suite: t.rtSuite,
    villa: t.rtVilla,
    other: t.rtOther,
  };
  const facs = moreFacs ? facets.facs.slice(0, 40) : facets.facs.slice(0, 10);
  const beachOptions: [number | null, string][] = [
    [null, t.fAny],
    [100, t.fBeachFront],
    [300, `${t.fUpTo} 300 m`],
    [500, `${t.fUpTo} 500 m`],
    [1000, `${t.fUpTo} 1 km`],
  ];

  return (
    <div className="rounded-3xl border border-white/10 bg-neutral-900 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-extrabold uppercase tracking-wider">{t.filters}</h2>
        {active > 0 && (
          <button
            type="button"
            onClick={() => setFilt(noFilt)}
            className="inline-flex min-h-[32px] items-center gap-1 text-xs font-bold text-red-400 hover:text-red-300"
          >
            <X size={12} /> {t.clearFilters}
          </button>
        )}
      </div>

      <Group title={t.fName}>
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="search"
            value={filt.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder={t.fNameHint}
            aria-label={t.fName}
            className={`${input} pl-9`}
          />
        </div>
      </Group>

      {facets.cities.length > 1 && (
        <Group title={t.fRegion}>
          {facets.cities.map(([c, n]) => (
            <Check key={c} label={c} count={n} on={filt.cities.includes(c)} onChange={() => set({ cities: toggle(filt.cities, c) })} />
          ))}
        </Group>
      )}

      <Group title={t.fPrice}>
        <PriceSlider
          bounds={priceBounds}
          lo={filt.min ? Number(filt.min) : priceBounds[0]}
          hi={filt.max ? Number(filt.max) : priceBounds[1]}
          onChange={(lo, hi) => set({ min: lo <= priceBounds[0] ? "" : String(lo), max: hi >= priceBounds[1] ? "" : String(hi) })}
        />
      </Group>

      {facets.rooms.length > 1 && (
        <Group title={t.fRoom}>
          {facets.rooms.map(([r, n]) => (
            <Check key={r} label={roomName[r]} count={n} on={filt.rooms.includes(r)} onChange={() => set({ rooms: toggle(filt.rooms, r) })} />
          ))}
        </Group>
      )}

      {facets.stars.length > 1 && (
        <Group title={t.fStars}>
          {facets.stars.map(([s, n]) => (
            <Check key={s} label={"★".repeat(s)} count={n} on={filt.stars.includes(s)} onChange={() => set({ stars: toggle(filt.stars, s) })} />
          ))}
        </Group>
      )}

      {facets.boards.length > 0 && (
        <Group title={t.fMeal}>
          {facets.boards.map(([b, n]) => (
            <Check key={b} label={boardNames[b]?.[lang] ?? b} count={n} on={filt.boards.includes(b)} onChange={() => set({ boards: toggle(filt.boards, b) })} />
          ))}
        </Group>
      )}

      <Group title={t.fBeach}>
        {beachOptions.map(([v, label]) => (
          <Check key={label} radio label={label} on={filt.beach === v} onChange={() => set({ beach: v })} />
        ))}
      </Group>

      {facets.facs.length > 0 && (
        <Group title={t.fFac}>
          {facs.map(([f, n]) => (
            <Check key={f} label={f} count={n} on={filt.facs.includes(f)} onChange={() => set({ facs: toggle(filt.facs, f) })} />
          ))}
          {facets.facs.length > 10 && (
            <button type="button" onClick={() => setMoreFacs((v) => !v)} className="mt-1 min-h-[36px] text-xs font-bold text-gray-400 hover:text-white">
              {moreFacs ? t.showLessFac : t.showMoreFac}
            </button>
          )}
        </Group>
      )}
    </div>
  );
}
