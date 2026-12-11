"use server";

import { headers } from "next/headers";
import { supabase } from "@/lib/supabase";
import { clientIp, tooMany } from "@/lib/rate-limit";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function subscribeEmail(email: string) {
  const clean = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!clean) return { success: false, message: "Email is required" };
  if (clean.length > 254 || !EMAIL.test(clean)) {
    return { success: false, message: "Please enter a valid email" };
  }

  const ip = clientIp(await headers());
  if (tooMany(`newsletter:${ip}`, 5, 60 * 60 * 1000)) {
    return { success: false, message: "Too many attempts. Please try again later." };
  }

  const { error } = await supabase.from("newsletter").insert({ email: clean });

  if (error) {
    // 23505 = this email is already on the list: that is fine for the visitor.
    if (error.code === "23505") return { success: true };
    // Never show database messages to visitors.
    return { success: false, message: "Something went wrong. Please try again." };
  }

  return { success: true };
}
