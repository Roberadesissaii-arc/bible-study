// What the Study Guide can see and reach on the current page: a short snapshot for the model, and a finder
// that locates an element by its visible text (for pointing, drawing arrows and clicking).

const SKIP = ".ai-panel, .ai-ink, .ah, script, style, [aria-hidden=true]";
const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
const visible = (el: Element) => {
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return false;
  const cs = getComputedStyle(el);
  return cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0.05;
};

/** Hidden under the Study Guide panel (so the user could not see a drawing on it). */
const coveredByGuide = (el: Element) => {
  const g = document.querySelector(".ai-panel")?.getBoundingClientRect(), r = el.getBoundingClientRect();
  if (!g || !g.width) return false;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  return cx > g.left && cx < g.right && cy > g.top && cy < g.bottom;
};

/** The element whose own visible text best matches. Prefers exact matches, then the smallest element that contains the words. */
/** Every element whose visible text matches, best first. Things already on screen score higher. */
export function findAllOnPage(text: string): { el: HTMLElement; score: number }[] {
  const want = norm(text);
  if (!want) return [];
  const found: { el: HTMLElement; score: number }[] = [];
  const sel = "h1, h2, h3, h4, button, a, [role=tab], label, strong, figcaption, li, dt, th, td, summary, .chip, small, em, p, span, img[alt]";
  for (const el of document.querySelectorAll<HTMLElement>(sel)) {
    if (el.closest(SKIP) || !visible(el) || coveredByGuide(el)) continue;
    const t = norm(el instanceof HTMLImageElement ? el.alt : (el.getAttribute("aria-label") ?? "") + " " + (el.innerText ?? ""));
    if (!t || t.length > 400) continue;
    let score = 0;
    if (t === want || norm(el.innerText ?? "") === want) score = 100;
    else if (t.startsWith(want)) score = 70;
    else if (t.includes(want)) score = 50;
    else { const words = want.split(" "), hit = words.filter((w) => w.length > 2 && t.includes(w)).length; if (hit / words.length >= 0.75) score = 25 * (hit / words.length); }
    if (!score) continue;
    // smaller, more specific elements win; headings and controls get a little extra
    score -= Math.min(30, t.length / 20);
    if (/^(H[1-4]|BUTTON|A)$/.test(el.tagName) || el.getAttribute("role") === "tab") score += 8;
    const r = el.getBoundingClientRect();
    if (r.bottom > 70 && r.top < window.innerHeight) score += 15;
    found.push({ el, score });
  }
  return found.sort((a, b) => b.score - a.score);
}
export const findOnPage = (text: string): HTMLElement | null => findAllOnPage(text)[0]?.el ?? null;
/** Two things to join with an arrow: the best-matching pair that sits closest together. */
export function findPair(a: string, b: string): [HTMLElement, HTMLElement] | null {
  const A = findAllOnPage(a).slice(0, 8), B = findAllOnPage(b).slice(0, 8);
  let best: { p: [HTMLElement, HTMLElement]; cost: number } | null = null;
  for (const x of A) for (const y of B) {
    if (x.el === y.el || x.el.contains(y.el) || y.el.contains(x.el)) continue;
    const r1 = x.el.getBoundingClientRect(), r2 = y.el.getBoundingClientRect();
    const cost = Math.hypot(r1.left - r2.left, r1.top - r2.top) / 10 - x.score - y.score;
    if (!best || cost < best.cost) best = { p: [x.el, y.el], cost };
  }
  return best?.p ?? null;
}

/** Verse spans in the Reader, by verse number (one verse can be split over several spans). */
export const verseSpans = (v1: number, v2: number) => [...document.querySelectorAll<HTMLElement>(".vs[data-v]")].filter((s) => { const v = Number(s.dataset.v); return v >= v1 && v <= v2; });

/** Waits until a condition is true (e.g. the chapter has rendered after navigating), up to `ms`. */
export function waitFor(ok: () => boolean, ms = 5000): Promise<boolean> {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const tick = () => { if (ok()) return resolve(true); if (Date.now() - t0 > ms) return resolve(false); setTimeout(tick, 120); };
    tick();
  });
}

/** A short description of what is on screen, sent with each question. */
export function pageState(): string {
  const take = (sel: string, n: number) => [...document.querySelectorAll<HTMLElement>(sel)].filter((e) => !e.closest(SKIP) && visible(e) && !coveredByGuide(e)).map((e) => (e.getAttribute("aria-label") || e.innerText || "").replace(/\s+/g, " ").trim()).filter((t) => t && t.length < 90).slice(0, n);
  const parts: string[] = [];
  const h = take("h1, h2", 12);
  if (h.length) parts.push(`Headings: ${[...new Set(h)].join(" | ")}`);
  const tabs = take("[role=tab], .lx-tabs button, .seg2 button", 14);
  if (tabs.length) parts.push(`Tabs: ${[...new Set(tabs)].join(" | ")}`);
  const btns = take("main button, .page button, .page a.btn", 18);
  if (btns.length) parts.push(`Buttons: ${[...new Set(btns)].join(" | ")}`);
  // every card and item on the page, not only what is on screen: titles of cards, list items and sections,
  // each marked with where it is, so "which example is about Moses?" can be answered even when it is further down
  const seen = new Set<string>(), items: string[] = [];
  const ITEM = "h3, h4, [class*=card] strong, [class*=card] h2, li > a strong, li > button strong, figcaption, .cover-name, .cc .cc-head strong, .cc-caption";
  for (const el of document.querySelectorAll<HTMLElement>(ITEM)) {
    if (el.closest(SKIP) || !visible(el)) continue;
    const t = (el.innerText || "").replace(/\s+/g, " ").trim();
    if (!t || t.length > 90) continue;
    const r = el.getBoundingClientRect();
    const where = coveredByGuide(el) ? "behind the guide panel" : r.top >= window.innerHeight ? "further down" : r.bottom <= 0 ? "further up" : "on screen";
    // say what kind of thing it is where the page makes that clear
    const kind = el.closest(".start-card2:not(.blank)") ? "example study, opens as a copy" : el.closest(".studio-yours") ? "the user's own study" : el.closest(".plan-card2") ? "study plan" : el.closest(".cc") ? `${el.closest(".cc-image") ? "picture" : "card"} on the study canvas` : "";
    if (seen.has(t + kind)) continue;
    seen.add(t + kind);
    items.push(`${t} [${kind ? `${kind}, ` : ""}${where}]`);
    if (items.length >= 60) break;
  }
  if (items.length) parts.push(`Cards and items on this page (scroll to reach those not on screen): ${items.join(" | ")}`);
  // tiles and icon buttons that show a short form (e.g. "Dan") but are named in full in their label ("Daniel, 12
  // chapters"): list them by their full name, grouped by section, so the guide can point at the exact one
  const groups = new Map<string, string[]>(), named = new Set<string>();
  for (const el of document.querySelectorAll<HTMLElement>("a[aria-label], button[aria-label], [role=link][aria-label]")) {
    if (el.closest(SKIP) || el.closest(".rail, .topbar, header") || !visible(el)) continue;
    const label = (el.getAttribute("aria-label") ?? "").replace(/\s+/g, " ").trim(), shown = (el.innerText || "").replace(/\s+/g, " ").trim();
    if (!label || label.length > 70 || named.has(label) || norm(shown) === norm(label) || (shown.length > 3 && norm(label).startsWith(norm(shown)))) continue;
    named.add(label);
    const section = ((el.closest("section")?.querySelector("h2, h3") as HTMLElement | null)?.innerText ?? "").replace(/\s+/g, " ").trim() || "page";
    const r = el.getBoundingClientRect();
    const where = coveredByGuide(el) ? "behind the guide panel" : r.top >= window.innerHeight ? "further down" : r.bottom <= 0 ? "further up" : "on screen";
    const list = groups.get(`${section}|${where}`) ?? [];
    list.push(shown && shown !== label ? `${label.split(",")[0]} (shown as “${shown.slice(0, 16)}”)` : label.split(",")[0]);
    groups.set(`${section}|${where}`, list);
    if (named.size >= 140) break;
  }
  for (const [k, list] of groups) { const [section, where] = k.split("|"); parts.push(`Tiles in “${section}” [${where}] (point_at them by name): ${list.join(", ")}`); }
  const verses = [...document.querySelectorAll<HTMLElement>(".vs[data-v]")];
  if (verses.length) {
    const inView = verses.filter((v) => { const r = v.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; }).map((v) => Number(v.dataset.v));
    const title = document.querySelector(".reader h1, h1")?.textContent?.trim();
    parts.push(`Reader: ${title ?? ""}; ${new Set(verses.map((v) => v.dataset.v)).size} verses; on screen: verses ${inView.length ? `${Math.min(...inView)}–${Math.max(...inView)}` : "none"}`);
    const sel = [...document.querySelectorAll<HTMLElement>(".vs.sel[data-v]")].map((v) => v.dataset.v);
    if (sel.length) parts.push(`Selected verses: ${[...new Set(sel)].join(", ")}`);
  }
  return parts.join("\n").slice(0, 8000);
}

/** Waits until an element has stopped moving (smooth scrolling has finished), up to `ms`. Timer-based, so it never hangs in a background tab. */
export function settle(el: Element, ms = 3500): Promise<void> {
  return new Promise((resolve) => {
    const t0 = Date.now();
    let last = el.getBoundingClientRect().top, still = 0;
    // done when it is on screen and has stopped moving (a long smooth scroll can take a couple of seconds)
    const onScreen = () => { const r = el.getBoundingClientRect(); return r.bottom > 60 && r.top < window.innerHeight - 20; };
    const tick = () => {
      const now = el.getBoundingClientRect().top;
      still = Math.abs(now - last) < 0.5 ? still + 1 : 0;
      last = now;
      if ((still >= 4 && onScreen()) || Date.now() - t0 > ms) return resolve();
      setTimeout(tick, 40);
    };
    setTimeout(tick, 40);
  });
}
