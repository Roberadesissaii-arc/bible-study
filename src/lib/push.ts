// Phone notifications (web push) for new teachings, new podcasts and app updates; switched on in Profile.
// The browser makes a push address for this device (with the public key VITE_VAPID_PUBLIC_KEY) and it is stored in
// Supabase through push_subscribe(); scripts/push.mts sends with the private key, which never reaches the browser.
// They are system notifications: the phone's notification shade and lock screen, or the desktop's notification centre,
// even when the app is closed. Needs: a service worker (sw.js in production, sw-push.js on the dev server), a secure
// page (https, or localhost on this computer), a Supabase
// account (guests count), and on iPhone the app added to the Home Screen (iOS 16.4 or later).
import { useCallback, useEffect, useState } from "react";
import { supabase, cloudEnabled } from "./supabase";

export type Topic = "teachings" | "podcasts" | "updates";
export const TOPICS: { id: Topic; title: string; hint: string }[] = [
  { id: "teachings", title: "New teachings", hint: "When a new teaching is added" },
  { id: "podcasts", title: "New podcasts", hint: "When a new episode is published" },
  { id: "updates", title: "App updates", hint: "New features and books" },
];
const ALL: Topic[] = TOPICS.map((t) => t.id);
const KEY = "bible-study.push.topics";
const PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

/** why notifications can't be offered here, or null when they can */
export function unavailableReason(): string | null {
  if (typeof window === "undefined") return "Not available here.";
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (!window.isSecureContext) return `Browsers only allow notifications on a secure address. This page is ${location.host}: on this computer open localhost:${location.port || "5173"} instead; on a phone they work on the published https site.`;
  if (ios && !standalone) return "On iPhone, add Bible Study to your Home Screen first (Share → Add to Home Screen), then turn notifications on in the app.";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "This browser doesn’t support notifications.";
  if (!PUBLIC_KEY || !cloudEnabled) return "Notifications aren’t set up on this site yet.";
  return null;
}

const savedTopics = (): Topic[] => {
  try { const t = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (Array.isArray(t)) return t.filter((x): x is Topic => ALL.includes(x)); } catch { /* storage blocked */ }
  return ALL;
};
const saveTopics = (t: Topic[]) => { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* storage blocked */ } };

function keyBytes(b64url: string): Uint8Array {
  const b64 = (b64url + "=".repeat((4 - (b64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64), out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function store(sub: PushSubscription, topics: Topic[]) {
  const j = sub.toJSON();
  const { error } = await supabase!.rpc("push_subscribe", { p_endpoint: sub.endpoint, p_p256dh: j.keys?.p256dh, p_auth: j.keys?.auth, p_topics: topics });
  if (error) throw new Error(error.message === "too_many_devices" ? "Notifications are on for 10 devices already. Turn them off on one first." : "Couldn’t save the notification setting. Check your connection and try again.");
}

export type PushState = { status: "unavailable" | "off" | "on" | "blocked" | "working"; reason?: string; topics: Topic[]; step?: string };

/** a promise that gives up with a plain message after ms */
function within<T>(p: Promise<T>, ms: number, message: string): Promise<T> {
  let t: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<never>((_, no) => { t = setTimeout(() => no(new Error(message)), ms); })]).finally(() => clearTimeout(t));
}

/** the Profile switch: current state, and on / off / topic changes */
export function usePush() {
  const [state, setState] = useState<PushState>({ status: "working", topics: savedTopics() });
  const refresh = useCallback(async () => {
    const reason = unavailableReason();
    if (reason) return setState({ status: "unavailable", reason, topics: savedTopics() });
    if (Notification.permission === "denied") return setState({ status: "blocked", topics: savedTopics() });
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    setState({ status: sub ? "on" : "off", topics: savedTopics() });
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  // Turning on goes through four steps, each with its own time limit and message, so the switch never just hangs.
  const enable = useCallback(async (topics: Topic[] = savedTopics()) => {
    const step = (text: string) => setState((s) => ({ ...s, status: "working", step: text }));
    try {
      // 1. permission, asked from the tap itself (iPhone only allows it then). Chrome and Edge may show only a small
      //    bell or lock in the address bar instead of a pop-up, and the request waits until it is answered.
      step("Asking your browser for permission…");
      const nudge = setTimeout(() => step("Waiting for you to allow notifications — look for the bell or lock icon at the left of the address bar."), 4000);
      const perm = await within(Notification.requestPermission(), 90_000, "The browser didn’t ask for permission. Click the lock icon at the left of the address bar, allow Notifications, then try again.").finally(() => clearTimeout(nudge));
      if (perm !== "granted") return setState({ status: perm === "denied" ? "blocked" : "off", topics, step: perm === "default" ? "Permission wasn’t given. Try again and choose Allow." : undefined });
      // 2. the service worker (registered when the page loads)
      step("Starting the notification service…");
      const reg = await within(navigator.serviceWorker.ready, 10_000, "Notifications couldn’t start on this page. Reload it and try again.");
      // 3. the browser's own push service (Google, Microsoft, Mozilla or Apple) gives this device an address
      step("Registering this device with the browser’s push service…");
      const sub = (await reg.pushManager.getSubscription()) ?? await within(
        reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUBLIC_KEY!) as BufferSource }), 20_000,
        "The browser’s push service didn’t answer. Check the connection; some browsers (Brave, or Chrome with Google services blocked) turn push off.")
        .catch((e: Error) => { throw /push service|AbortError|not supported|disabled/i.test(`${e.name} ${e.message}`) ? new Error("This browser’s push service refused. In Brave turn on “Use Google services for push messaging”; otherwise try Chrome or Edge.") : e; });
      // 4. saved to the app's database
      step("Saving…");
      await within(store(sub, topics), 15_000, "Couldn’t reach the app’s database. Check your connection and try again.");
      saveTopics(topics);
      setState({ status: "on", topics });
    } catch (e) {
      await refresh();
      setState((s) => ({ ...s, step: (e as Error).message }));
      throw e;
    }
  }, [refresh]);

  const disable = useCallback(async () => {
    setState((s) => ({ ...s, status: "working" }));
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await supabase?.rpc("push_unsubscribe", { p_endpoint: sub.endpoint });
      await sub.unsubscribe().catch(() => false);
    }
    setState((s) => ({ ...s, status: "off" }));
  }, []);

  const setTopic = useCallback(async (t: Topic, on: boolean) => {
    const topics = on ? [...new Set([...state.topics, t])] : state.topics.filter((x) => x !== t);
    saveTopics(topics);
    setState((s) => ({ ...s, topics }));
    if (state.status !== "on") return;
    if (!topics.length) return disable();
    const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
    if (sub) await store(sub, topics);
  }, [state.topics, state.status, disable]);

  return { ...state, enable, disable, setTopic };
}
