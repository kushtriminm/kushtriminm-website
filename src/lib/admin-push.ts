"use client";

import { getSupabase } from "./supabase-browser";
import { pushSupported, type PushState } from "./push";

// Notifications for the agency: a new request pops up on this phone or computer.
const VAPID_PUBLIC = "BHRogk2EtGGqYyeMp7M6Jkm5bW5zyZmEFIemYUJ_Mm4hu9GVlwvYZw_QKRtxUKMFB0eWbYL9AndXl5LjofFdEJc";
const SW_URL = "/agent-sw.js";
const SCOPE = "/agent-ctp0mmf8c0ho";

function key(): ArrayBuffer {
  const pad = "=".repeat((4 - (VAPID_PUBLIC.length % 4)) % 4);
  const raw = atob((VAPID_PUBLIC + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out.buffer;
}

export async function adminPushState(): Promise<PushState> {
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

async function save(sub: PushSubscription): Promise<boolean> {
  const sb = getSupabase();
  const json = sub.toJSON();
  if (!sb || !json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return false;
  const { data, error } = await sb.rpc("admin_push_subscribe", {
    p_endpoint: json.endpoint,
    p_p256dh: json.keys.p256dh,
    p_auth: json.keys.auth,
  });
  return !error && data === true;
}

export async function enableAdminPush(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";
  try {
    await navigator.serviceWorker.register(SW_URL, { scope: SCOPE });
    const reg = await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key() }));
    return (await save(sub)) ? "on" : "off";
  } catch {
    return "off";
  }
}

export async function disableAdminPush(): Promise<PushState> {
  try {
    const reg = await navigator.serviceWorker.getRegistration(SCOPE);
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await getSupabase()?.rpc("admin_push_unsubscribe", { p_endpoint: sub.endpoint });
      await sub.unsubscribe();
    }
  } catch {
    // The notification can also be switched off in the browser settings.
  }
  return "off";
}
