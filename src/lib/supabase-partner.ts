"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./live-types";

// The connection of a partner agency (B2B) in the browser. It keeps the partner logged in on this device,
// with its own storage key so it never mixes with the Agent panel login.
let client: SupabaseClient | null = null;

export function getPartnerSupabase(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: "kushtrimi-partner" },
    });
  }
  return client;
}
