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
import { startAccount } from "./lib/account";
import { startSync } from "./lib/sync";
import { startShare } from "./lib/share";

// cloud: sign in (as a guest at first) and keep this device's data in step with Supabase; no-ops when not configured
startAccount();
startSync();
startShare(); // Study together: shared studies for signed-in accounts

// the installed app (PWA): a small service worker caches the app shell for a fast start; it never caches /api or audio.
// Production builds only (not the dev server, nor the e2e build); browsers allow it on https and on localhost.
if (import.meta.env.PROD && import.meta.env.MODE !== "e2e" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => {}); });
}

// Phones: two measurements for phone.css.
// --ios-gap: an iPhone home-screen app with the translucent status bar is told the screen is shorter by the status
//   bar's height (innerHeight, 100% and 100dvh all fall short), and anything pinned to the screen is clipped there.
//   It is the shortfall, used only on iOS and only when it equals the top safe area (that bug); 0 everywhere else.
// --vvh / --vvt: the part of the screen really visible, for the full-screen Study Guide chat. With the keyboard open
//   that is the space above it (and iPhone pans the screen up by offsetTop, which the chat follows).
const vv = window.visualViewport;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const probe = document.createElement("div");
probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top)";
document.documentElement.append(probe);
const fitScreen = () => {
  const s = document.documentElement.style;
  let gap = 0;
  if (ios && standalone) {
    const full = window.innerHeight >= window.innerWidth ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
    const short = full - window.innerHeight, top = parseFloat(getComputedStyle(probe).paddingTop) || 0;
    if (top > 0 && Math.abs(short - top) <= 2) gap = short;
  }
  s.setProperty("--ios-gap", `${gap}px`);
  document.documentElement.classList.toggle("ios-gap", gap > 0); // phone.css then lays the app out inside a full-height page
  if (vv) {
    const keyboard = vv.height < window.innerHeight - 120;
    s.setProperty("--vvh", `${keyboard ? vv.height : window.innerHeight + gap}px`);
    s.setProperty("--vvt", `${keyboard ? vv.offsetTop : 0}px`);
  }
};
fitScreen();
window.addEventListener("resize", fitScreen);
window.addEventListener("orientationchange", () => setTimeout(fitScreen, 300));
vv?.addEventListener("resize", fitScreen);
vv?.addEventListener("scroll", fitScreen);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
