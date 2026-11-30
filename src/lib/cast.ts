// Google Cast for Huddle on the TV: the host's phone (Chrome on Android) or computer finds the Chromecast on the Wi-Fi
// and starts our own Cast receiver app on it, which is the /tv page (/tv?receiver=1). The TV sends its 4-letter code
// back over a custom message channel and the host's device pairs it, so nobody types anything.
//   Needs VITE_CAST_APP_ID: the app ID from the Google Cast SDK Developer Console (a "Custom Receiver" whose URL is
//   <dev server>/tv?receiver=1; see README → Huddle on the TV). It's a public ID, not a secret.
//   Browsers only cast from a secure page (https, or localhost), so phones use `npm run dev:https`.
//   iPhone can't: Google Cast isn't available to web pages on iOS (Safari or Chrome).
// Google's scripts are loaded from gstatic only when they're needed (their terms forbid self-hosting the receiver one).
export const CAST_APP_ID = ((import.meta.env.VITE_CAST_APP_ID as string | undefined) ?? "").trim();
export const CAST_NS = "urn:x-cast:app.biblestudy.huddle";
const SENDER_JS = "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";
const RECEIVER_JS = "https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js";

/* eslint-disable @typescript-eslint/no-explicit-any -- Google's Cast scripts have no types here */
const w = () => window as any;
const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** this device can cast with Google Cast (an app ID is set, a secure page, a browser that has Cast, not iOS) */
export const googleCastPossible = () => !!CAST_APP_ID && window.isSecureContext && /Chrome\//.test(navigator.userAgent) && !ios();
/** a phone on a plain http address: Google Cast would work here over https */
export const castNeedsHttps = () => !!CAST_APP_ID && !window.isSecureContext && !ios();
export const isIos = ios;

const script = (src: string) => new Promise<boolean>((res) => {
  const s = document.createElement("script");
  s.src = src; s.async = true;
  s.onload = () => res(true); s.onerror = () => res(false);
  document.head.appendChild(s);
});

/* ── the sender (the host's device) ── */
let sender: Promise<boolean> | null = null;
/** loads Google's sender script once; false where Cast isn't available (some browsers, or no network) */
export function loadCastSender(): Promise<boolean> {
  if (sender) return sender;
  sender = new Promise<boolean>((res) => {
    const setup = () => {
      try {
        w().cast.framework.CastContext.getInstance().setOptions({ receiverApplicationId: CAST_APP_ID, autoJoinPolicy: w().chrome?.cast?.AutoJoinPolicy?.ORIGIN_SCOPED ?? "origin_scoped" });
        res(true);
      } catch { res(false); }
    };
    if (w().cast?.framework?.CastContext) { setup(); return; }
    const t = window.setTimeout(() => res(false), 10_000);
    w().__onGCastApiAvailable = (ok: boolean) => { window.clearTimeout(t); if (ok) setup(); else res(false); };
    void script(SENDER_JS).then((ok) => { if (!ok) { window.clearTimeout(t); res(false); } });
  });
  return sender;
}
/** asks which Chromecast (the browser's own list of the Cast devices on the Wi-Fi), starts Huddle on it and passes on
 *  each 4-letter code it sends. Rejects with "cancel" when the host closes the list. */
export async function startGoogleCast(onCode: (code: string) => void): Promise<void> {
  const ctx = w().cast.framework.CastContext.getInstance();
  await ctx.requestSession();
  const session = ctx.getCurrentSession();
  if (!session) throw new Error("no_session");
  session.addMessageListener(CAST_NS, (_ns: string, message: unknown) => {
    try {
      const m = (typeof message === "string" ? JSON.parse(message) : message) as { code?: unknown };
      if (typeof m?.code === "string" && /^[A-Z]{4}$/.test(m.code)) onCode(m.code);
    } catch { /* not ours */ }
  });
}
/** stops Huddle on the Chromecast (Show it here instead) */
export function stopGoogleCast() { try { w().cast?.framework?.CastContext.getInstance().endCurrentSession(true); } catch { /* not casting */ } }

/* ── the receiver (the /tv page running on the Chromecast) ── */
export const isGoogleCastReceiver = () => new URLSearchParams(window.location.search).has("receiver");
let receiver: Promise<((data: unknown) => void) | null> | null = null;
/** starts the Cast receiver (so the Chromecast keeps the page open) and returns how to message the host's device */
export function startCastReceiver(): Promise<((data: unknown) => void) | null> {
  if (receiver) return receiver;
  receiver = (async () => {
    if (!w().cast?.framework?.CastReceiverContext && !(await script(RECEIVER_JS))) return null;
    try {
      const f = w().cast.framework;
      const context = f.CastReceiverContext.getInstance();
      const options = new f.CastReceiverOptions();
      options.customNamespaces = { [CAST_NS]: f.system?.MessageType?.JSON ?? "json" };
      options.disableIdleTimeout = true; // no video plays, so without this the Chromecast would close the page
      options.skipPlayersLoad = true;
      context.start(options);
      return (data: unknown) => { try { context.sendCustomMessage(CAST_NS, undefined, data); } catch { /* no sender yet */ } };
    } catch { return null; }
  })();
  return receiver;
}
