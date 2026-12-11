"use client";

import { getSupabase } from "./supabase-browser";

// Notifications for the Klubi card. The key below is the PUBLIC half of the sending key.
// The private half lives only in the database vault and is used by the send-push function.
const VAPID_PUBLIC = "BHRogk2EtGGqYyeMp7M6Jkm5bW5zyZmEFIemYUJ_Mm4hu9GVlwvYZw_QKRtxUKMFB0eWbYL9AndXl5LjofFdEJc";
const SW_URL = "/klubi-sw.js";

export type PushState = "unsupported" | "denied" | "off" | "on";

function key(): ArrayBuffer {
  const pad = "=".repeat((4 - (VAPID_PUBLIC.length % 4)) % 4);
  const raw = atob((VAPID_PUBLIC + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out.buffer;
}

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

async function registration() {
  await navigator.serviceWorker.register(SW_URL, { scope: "/klubi/" });
  return navigator.serviceWorker.ready;
}

export async function pushState(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  try {
    const reg = await navigator.serviceWorker.getRegistration("/klubi/");
    const sub = await reg?.pushManager.getSubscription();
    return sub && Notification.permission === "granted" ? "on" : "off";
  } catch {
    return "off";
  }
}

async function send(token: string, lang: "sq" | "en", sub: PushSubscription): Promise<boolean> {
  const sb = getSupabase();
  const json = sub.toJSON();
  if (!sb || !json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return false;
  const { data, error } = await sb.rpc("loyalty_push_subscribe", {
    p_token: token,
    p_endpoint: json.endpoint,
    p_p256dh: json.keys.p256dh,
    p_auth: json.keys.auth,
    p_lang: lang,
  });
  return !error && data === true;
}

// Asks the phone for permission and links this phone to the member's card.
export async function enablePush(token: string, lang: "sq" | "en"): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";
  try {
    const reg = await registration();
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key() }));
    return (await send(token, lang, sub)) ? "on" : "off";
  } catch {
    return "off";
  }
}

// Keeps the saved language in step with the card (no permission prompt).
export async function refreshPush(token: string, lang: "sq" | "en") {
  try {
    const reg = await navigator.serviceWorker.getRegistration("/klubi/");
    const sub = await reg?.pushManager.getSubscription();
    if (sub) await send(token, lang, sub);
  } catch {
    // Nothing to do. The next visit tries again.
  }
}

export async function disablePush(token: string): Promise<PushState> {
  try {
    const reg = await navigator.serviceWorker.getRegistration("/klubi/");
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      const sb = getSupabase();
      await sb?.rpc("loyalty_push_unsubscribe", { p_token: token, p_endpoint: sub.endpoint });
      await sub.unsubscribe();
    }
  } catch {
    // If it fails the member can switch notifications off in the phone's settings.
  }
  return "off";
}
