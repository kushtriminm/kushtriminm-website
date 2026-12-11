import { createClient } from "@supabase/supabase-js";

// Public connection (the URL and the publishable key are meant to be visible in the browser;
// what a visitor can do is decided by the database rules, not by hiding these).
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export const supabase = createClient(
  supabaseUrl || "http://localhost",
  supabaseAnonKey || "missing",
  { auth: { persistSession: false, autoRefreshToken: false } }
);
