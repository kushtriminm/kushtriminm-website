"use client";

import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import EgyptPanel from "./EgyptPanel";
import SavaPanel from "./SavaPanel";

// The package requests: Egypt (charter, ETC) and Turkey (Sava Tours), side by side.
export default function PackagesPanel({ sb }: { sb: SupabaseClient }) {
  const [part, setPart] = useState<"egypt" | "turkey">("egypt");
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {(
          [
            ["egypt", "Egypt"],
            ["turkey", "Turkey"],
          ] as const
        ).map(([id, name]) => (
          <button
            key={id}
            type="button"
            onClick={() => setPart(id)}
            aria-pressed={part === id}
            className={`min-h-[44px] flex-1 rounded-full border px-5 text-sm font-bold transition sm:flex-none ${part === id ? "border-red-500 bg-red-600 text-white" : "border-white/15 text-gray-300 hover:text-white"}`}
          >
            {name}
          </button>
        ))}
      </div>
      {part === "egypt" ? <EgyptPanel sb={sb} /> : <SavaPanel sb={sb} />}
    </div>
  );
}
