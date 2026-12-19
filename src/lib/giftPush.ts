"use client";

import { supabase } from "./supabase";
import { pushSupported, type PushState } from "./push";

// Notifications for a gift voucher. Same sending key and same notification file as the Klubi card,
// but a separate "area" (/gift/) so the two never mix. The secret code in the voucher link is the proof.
const VAPID_PUBLIC = "BHRogk2EtGGqYyeMp7M6Jkm5bW5zyZmEFIemYUJ_Mm4hu9GVlwvYZw_QKRtxUKMFB0eWbYL9AndXl5LjofFdEJc";
const SW_URL = "/klubi-sw.js";
const SCOPE = "/gift/";

function key(): ArrayBuffer {
  const pad = "=".repeat((4 - (VAPID_PUBLIC.length % 4)) % 4);
  const raw = atob((VAPID_PUBLIC + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out.buffer;
}

export async function giftPushState(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  try {
    const reg = await navigator.serviceWorker.getRegistration(SCOPE);
    const sub = await reg?.pushManager.getSubscription();
    return sub && Notification.permission === "granted" ? "on" : "off";
  } catch {
    return "off";
  }
}

async function save(code: string, lang: "sq" | "en", sub: PushSubscription): Promise<boolean> {
  const json = sub.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return false;
  const { data, error } = await supabase.rpc("gift_push_subscribe", {
    p_code: code,
    p_endpoint: json.endpoint,
    p_p256dh: json.keys.p256dh,
    p_auth: json.keys.auth,
    p_lang: lang,
  });
  return !error && data === true;
}

// Asks the phone for permission and links this phone to the voucher.
export async function enableGiftPush(code: string, lang: "sq" | "en"): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";
  try {
    await navigator.serviceWorker.register(SW_URL, { scope: SCOPE });
    const reg = await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key() }));
    return (await save(code, lang, sub)) ? "on" : "off";
  } catch {
    return "off";
  }
}

export async function disableGiftPush(code: string): Promise<PushState> {
  try {
    const reg = await navigator.serviceWorker.getRegistration(SCOPE);
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await supabase.rpc("gift_push_unsubscribe", { p_code: code, p_endpoint: sub.endpoint });
      await sub.unsubscribe();
    }
  } catch {
    // If it fails the person can switch notifications off in the phone's settings.
  }
  return "off";
}
