"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { EyeOff, RefreshCw, Search } from "lucide-react";
import { deletePhotos, uploadPhoto } from "@/lib/supabase-browser";
import PhotoPicker, { photoItemsFrom, uploadNew, type PhotoItem } from "./PhotoPicker";
import { btnLine, btnRed, card, field } from "./ui";

type Row = { hotel_key: number; name: string; resort: string | null; website: string | null; photos: string[]; hidden: boolean; curated: boolean; tried_at: string | null };

const filters = [
  ["all", "All"],
  ["none", "No photo"],
  ["hidden", "Hidden"],
  ["mine", "My photos"],
] as const;

const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const nice = (s: string | null) => (s ?? "").toLowerCase().replace(/(^|[\s(/&-])([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());

// The photos of the Turkey hotels (Sava). They are found on the hotels' own websites; here the agent can hide them,
// put them in order, remove the bad ones and add his own.
export default function SavaHotelsPanel({ sb }: { sb: SupabaseClient }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("all");
  const [openKey, setOpenKey] = useState<number | null>(null);
  const [items, setItems] = useState<PhotoItem[]>([]);
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await sb.from("sava_hotels").select("hotel_key,name,resort,website,photos,hidden,curated,tried_at").order("name").limit(600);
    if (err) setError("Could not load the hotels.");
    else {
      setError("");
      setRows((data ?? []) as Row[]);
    }
    setLoading(false);
  }, [sb]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  function open(r: Row) {
    if (openKey === r.hotel_key) return setOpenKey(null);
    setOpenKey(r.hotel_key);
    setItems(photoItemsFrom(r.photos));
  }

  async function save(r: Row, hidden: boolean) {
    setBusy("Saving…");
    setError("");
    try {
      const urls = await uploadNew(items, (file) => uploadPhoto(sb, `sava/${r.hotel_key}`, file), (d, t) => setBusy(`Uploading photos… ${d}/${t}`));
      const removed = r.photos.filter((u) => !urls.includes(u));
      const { error: err } = await sb.from("sava_hotels").update({ photos: urls, hidden, curated: true }).eq("hotel_key", r.hotel_key);
      if (err) throw err;
      if (removed.length > 0) await deletePhotos(sb, removed);
      setOpenKey(null);
      await load();
    } catch {
      setError("It could not be saved. Try again.");
    }
    setBusy("");
  }

  // Forget the photos of this hotel: the website looks for new ones on the next search.
  async function again(r: Row) {
    if (!window.confirm(`Look for new photos of ${nice(r.name)} on its website? The current photos are removed.`)) return;
    setBusy("Saving…");
    const { error: err } = await sb.from("sava_hotels").update({ photos: [], hidden: false, curated: false, tried_at: null }).eq("hotel_key", r.hotel_key);
    if (err) setError("It could not be saved.");
    else {
      await deletePhotos(sb, r.photos);
      setOpenKey(null);
      await load();
    }
    setBusy("");
  }

  const words = plain(query).split(" ").filter(Boolean);
  const shown = rows.filter((r) => {
    if (words.length > 0) return words.every((w) => plain(`${r.name} ${r.resort ?? ""}`).includes(w));
    if (filter === "none") return r.photos.length === 0;
    if (filter === "hidden") return r.hidden;
    if (filter === "mine") return r.curated;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <h2 className="text-lg font-extrabold uppercase tracking-wide">Turkey hotel photos</h2>
          <p className="mt-1 text-sm text-gray-400">
            {rows.length} hotels · {rows.filter((r) => r.photos.length === 0).length} without photo · {rows.filter((r) => r.hidden).length} hidden
          </p>
        </div>
        <button type="button" onClick={load} className={`${btnLine} w-full sm:w-auto`} disabled={loading}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" /> Refresh
        </button>
      </div>

      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a hotel" aria-label="Search a hotel" className={`${field} pl-11`} />
      </div>

      {words.length === 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0">
          {filters.map(([id, name]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              aria-pressed={filter === id}
              className={`min-h-[40px] rounded-full border px-4 text-sm font-bold transition ${filter === id ? "border-red-500 bg-red-600 text-white" : "border-white/15 text-gray-300 hover:text-white"}`}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {error && <p role="alert" className="rounded-xl bg-red-600/15 p-3 text-sm font-medium text-red-300">{error}</p>}
      {busy && <p className="text-sm text-gray-300">{busy}</p>}

      <ul className="space-y-3">
        {shown.map((r) => {
          const isOpen = openKey === r.hotel_key;
          return (
            <li key={r.hotel_key} className={card}>
              <button type="button" onClick={() => open(r)} aria-expanded={isOpen} className="flex w-full items-center gap-3 text-left">
                <span className="relative block h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-neutral-950">
                  {r.photos[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.photos[0]} alt="" loading="lazy" className={`h-full w-full object-cover ${r.hidden ? "opacity-30" : ""}`} />
                  )}
                  {r.hidden && <EyeOff size={18} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white" aria-hidden="true" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-extrabold">{nice(r.name)}</span>
                  <span className="block truncate text-xs text-gray-400">
                    {nice(r.resort)} · {r.photos.length} photos{r.hidden ? " · hidden" : ""}{r.curated ? " · mine" : ""}
                  </span>
                </span>
              </button>

              {isOpen && (
                <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
                  <p className="text-xs text-gray-400">The first photo is the cover. Remove the ones that do not show the hotel, put the best first, or add your own.</p>
                  <PhotoPicker items={items} onChange={setItems} max={10} />
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&>*]:w-full sm:[&>*]:w-auto">
                    <button type="button" onClick={() => save(r, false)} disabled={!!busy} className={btnRed}>
                      Save
                    </button>
                    <button type="button" onClick={() => save(r, true)} disabled={!!busy} className={btnLine}>
                      <EyeOff size={16} aria-hidden="true" /> Hide photos
                    </button>
                    <button type="button" onClick={() => again(r)} disabled={!!busy} className={btnLine}>
                      Search again
                    </button>
                    {r.website && (
                      <a href={r.website} target="_blank" rel="noopener noreferrer" className={btnLine}>
                        Hotel website
                      </a>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && !loading && <p className={`${card} text-center text-sm text-gray-400`}>No hotels here.</p>}
    </div>
  );
}
