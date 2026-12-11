"use client";

import { getSupabase } from "./supabase-browser";

// Klubi Kushtrimi (loyalty club). The rules (how many stamps, voucher value, minimum amount)
// live in the database table loyalty_settings, so they can change without touching the code.

export type Voucher = {
  code: string;
  value: number;
  issued_at: string;
  expires_at: string | null;
  used_at: string | null;
};

export type Card = {
  first_name: string;
  last_name: string;
  member_code: string;
  referral_code: string;
  stamps_total: number;
  stamps_in_card: number;
  stamps_required: number;
  cards_completed: number;
  card_expires_at: string | null;
  card_valid_months: number | null;
  voucher_value: number;
  min_amount: number;
  referrals: number;
  vouchers: Voucher[];
};

const TOKEN_KEY = "kushtrimi-klubi-token";

export function savedToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string) {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Storage can be blocked. The card link still works from the address.
  }
}

export type SignupInput = {
  first: string;
  last: string;
  email: string;
  phone: string;
  consent: boolean;
  ref: string;
};

export type SignupResult =
  | { ok: true; token: string; code: string }
  | { ok: false; error: "invalid_input" | "invalid_email" | "email_exists" | "rate_limited" | "offline" | "unknown" };

export async function signup(input: SignupInput): Promise<SignupResult> {
  const sb = getSupabase();
  if (!sb) return { ok: false, error: "offline" };
  const { data, error } = await sb.rpc("loyalty_signup", {
    p_first: input.first,
    p_last: input.last,
    p_email: input.email,
    p_phone: input.phone,
    p_consent: input.consent,
    p_ref: input.ref.trim() || null,
  });
  if (error) {
    const msg = error.message ?? "";
    if (msg.includes("rate_limited")) return { ok: false, error: "rate_limited" };
    if (msg.includes("email_exists")) return { ok: false, error: "email_exists" };
    if (msg.includes("invalid_email")) return { ok: false, error: "invalid_email" };
    if (msg.includes("invalid_input")) return { ok: false, error: "invalid_input" };
    return { ok: false, error: "unknown" };
  }
  const row = data as { card_token: string; member_code: string } | null;
  if (!row?.card_token) return { ok: false, error: "unknown" };
  return { ok: true, token: row.card_token, code: row.member_code };
}

export type RecoverResult =
  | { ok: true; token: string }
  | { ok: false; error: "not_found" | "rate_limited" | "offline" | "unknown" };

// Opens a card again on a new phone: the e-mail and the phone number must both match.
export async function recover(email: string, phone: string): Promise<RecoverResult> {
  const sb = getSupabase();
  if (!sb) return { ok: false, error: "offline" };
  const { data, error } = await sb.rpc("loyalty_recover", { p_email: email, p_phone: phone });
  if (error) {
    if ((error.message ?? "").includes("rate_limited")) return { ok: false, error: "rate_limited" };
    return { ok: false, error: "unknown" };
  }
  const row = data as { card_token: string } | null;
  if (!row?.card_token) return { ok: false, error: "not_found" };
  return { ok: true, token: row.card_token };
}

// null = no such card, undefined = could not reach the database.
export async function loadCard(token: string): Promise<Card | null | undefined> {
  const sb = getSupabase();
  if (!sb) return undefined;
  const { data, error } = await sb.rpc("loyalty_get_card", { p_token: token });
  if (error) return undefined;
  return (data as Card | null) ?? null;
}

export function money(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}
