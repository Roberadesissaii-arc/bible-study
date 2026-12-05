import "@fontsource-variable/geist";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/caveat/600.css";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/source-serif-4/wght-italic.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/shell.css";
import "./styles/pages.css";
import "./styles/huddle.css";
import "./styles/games.css";
import "./styles/more.css";
import "./styles/home.css";
import "./styles/home3.css";
import "./styles/plans2.css";
import "./styles/atlas.css";
import "./styles/atlas2.css";
import "./styles/scenes.css";
import "./styles/people.css";
import "./styles/reader.css";
import "./styles/drama.css";
import "./styles/studio.css";
import "./styles/studio2.css";
import "./styles/studio3.css";
import "./styles/guide.css";
import "./styles/aihand.css";
import "./styles/ai-panel.css";
import "./styles/library.css";
import "./styles/person.css";
import "./styles/person2.css";
import "./styles/phone.css"; // last: the phone layouts and safe areas
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { ErrorBoundary, reloadOnceForStaleChunk } from "./components/ErrorBoundary";
import { startAccount } from "./lib/account";
import { startSync } from "./lib/sync";
import { startShare } from "./lib/share";
import { trackInstalls } from "./lib/installs";

// cloud: sign in (as a guest at first) and keep this device's data in step with Supabase; no-ops when not configured
startAccount();
startSync();
startShare(); // Study together: shared studies for signed-in accounts
trackInstalls(); // counts devices that added the app to their home screen (for the owner's System check)

// a page file that is gone after a new version was published (Vite reports it here): reload once to get the new
// version instead of a blank page (the error boundary covers the rest; ErrorBoundary.tsx)
window.addEventListener("vite:preloadError", (e) => { if (reloadOnceForStaleChunk()) e.preventDefault(); });

// the installed app (PWA): a small service worker caches the app shell for a fast start; it never caches /api or audio.
// Production builds only (not the dev server, nor the e2e build); browsers allow it on https and on localhost.
if (import.meta.env.PROD && import.meta.env.MODE !== "e2e" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => {}); });
}
// the dev server: only the push worker (phone and desktop notifications, Profile → Notifications), no offline cache,
// so notifications can be tried on http://localhost:5173
else if (import.meta.env.DEV && "serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("/sw-push.js").catch(() => {}); });
}

// Phones: two measurements for phone.css.
// --ios-gap: an iPhone home-screen app with the translucent status bar is told the screen is shorter by the status
//   bar's height (innerHeight, 100% and 100dvh all fall short), and anything pinned to the screen is clipped there.
//   It is the shortfall, used only on iOS and only when it equals the top safe area (that bug); 0 everywhere else.
// --vvh / --vvt: the part of the screen really visible, for the full-screen Study Guide chat. With the keyboard open
//   that is the space above it, and iPhone pans the screen up (offsetTop) and may also scroll the page or the app.
//   While the keyboard is open, html.kb-open pins the chat to the screen (phone.css) at offsetTop, so whatever
//   iPhone scrolls, the chat stays over the visible part; closed, it fills the whole screen again.
const vv = window.visualViewport;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const probe = document.createElement("div");
probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top)";
document.documentElement.append(probe);
// iPhone can shrink innerHeight itself while the keyboard is open, so the keyboard is judged against the tallest
// height seen at this width (reset when the width changes, e.g. on rotation), and the gap is only re-measured with the
// keyboard closed; otherwise typing would drop the home-screen layout and move everything.
let tallest = 0, lastWidth = 0, gap = 0;
const fitScreen = () => {
  const s = document.documentElement.style;
  if (window.innerWidth !== lastWidth) { lastWidth = window.innerWidth; tallest = 0; }
  tallest = Math.max(tallest, window.innerHeight);
  const keyboard = !!vv && vv.height < tallest - 120;
  if (!keyboard) {
    gap = 0;
    if (ios && standalone) {
      const full = window.innerHeight >= window.innerWidth ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
      const short = full - window.innerHeight, top = parseFloat(getComputedStyle(probe).paddingTop) || 0;
      if (top > 0 && Math.abs(short - top) <= 2) gap = short;
    }
    s.setProperty("--ios-gap", `${gap}px`);
    document.documentElement.classList.toggle("ios-gap", gap > 0); // phone.css then lays the app out inside a full-height page
  }
  if (vv) {
    s.setProperty("--vvh", `${keyboard ? vv.height : window.innerHeight + gap}px`);
    s.setProperty("--vvt", `${keyboard ? vv.offsetTop : 0}px`);
    document.documentElement.classList.toggle("kb-open", keyboard);
    // the app never scrolls as a page: once the keyboard has gone, put back any scroll iPhone made to show the field
    if (!keyboard && (window.scrollY || document.documentElement.scrollTop)) window.scrollTo(0, 0);
  }
};
fitScreen();
window.addEventListener("resize", fitScreen);
window.addEventListener("orientationchange", () => setTimeout(fitScreen, 300));
vv?.addEventListener("resize", fitScreen);
vv?.addEventListener("scroll", fitScreen);
window.addEventListener("scroll", fitScreen, { passive: true });
// iPhone's events can lag behind the keyboard sliding in or out, so for a second after a field gains or loses focus the
// measurements are taken every frame as well
const follow = () => { const end = performance.now() + 1000; const step = () => { fitScreen(); if (performance.now() < end) requestAnimationFrame(step); }; requestAnimationFrame(step); };
document.addEventListener("focusin", follow);
document.addEventListener("focusout", follow);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <ErrorBoundary><App /></ErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
);
