// The user's pen, copied from LIMN's UserInk: draw around anything on the page, then ask the Study Guide about it
// ("what is this?"). Marks are blue (the guide's are pink), stay attached to the page as it scrolls, and on sending
// the question are turned into a plain description of what was circled: verses, people, map pins, headings, text.
import { useEffect, useRef, useState } from "react";

type Pt = [number, number];
type Stroke = Pt[];                       // points in page space: x, and y including the page's scroll
type Ink = { set: (on: boolean, keep?: boolean) => void; clear: () => void; has: () => boolean; describe: () => string | null; fade: () => void };
const KEY = "__bibleInk";
const handle = (): Ink | undefined => (typeof window === "undefined" ? undefined : (window as unknown as Record<string, Ink | undefined>)[KEY]);
export const ink = {
  /** turning the pen off wipes the drawing, unless `keep` (when the question it belongs to is being sent) */
  set: (on: boolean, keep = false) => handle()?.set(on, keep),
  clear: () => handle()?.clear(),
  has: () => handle()?.has() ?? false,
  describe: () => handle()?.describe() ?? null,
  fade: () => handle()?.fade(),
};

const main = () => document.querySelector<HTMLElement>(".page");
/** the pointer while drawing: a clean plus in the pen's blue, haloed so it shows on any background */
const PEN_CURSOR = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26' viewBox='0 0 26 26' fill='none' stroke-linecap='round'><path d='M13 3v7M13 16v7M3 13h7M16 13h7' stroke='#fff' stroke-width='5'/><path d='M13 3v7M13 16v7M3 13h7M16 13h7' stroke='#2f6fde' stroke-width='2.2'/><circle cx='13' cy='13' r='2.4' fill='#2f6fde' stroke='#fff' stroke-width='1.5'/></svg>")}") 13 13, crosshair`;
const scrollY = () => main()?.scrollTop ?? 0;
const shown = (el: Element) => { const r = el.getBoundingClientRect(); if (!r.width && !r.height) return null; for (let e: Element | null = el; e; e = e.parentElement) if (getComputedStyle(e).opacity === "0" || getComputedStyle(e).display === "none") return null; return r; };
function inside(poly: Pt[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
const smoothPath = (pts: Pt[]) => {
  if (pts.length < 3) return pts.length ? `M${pts[0][0]} ${pts[0][1]} L${(pts[1] ?? pts[0])[0]} ${(pts[1] ?? pts[0])[1]}` : "";
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += ` Q${pts[i][0]} ${pts[i][1]} ${mx} ${my}`; }
  return d + ` L${pts.at(-1)![0]} ${pts.at(-1)![1]}`;
};

/** What a mark encloses (or, for an open stroke, what it touches), in words the guide can act on. */
function describe(strokes: Stroke[]): string | null {
  if (!strokes.length) return null;
  const sy = scrollY(), found: string[] = [], taken: Element[] = [];
  const regions = strokes.map((s) => {
    const pts: Pt[] = s.map(([x, y]) => [x, y - sy]);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const box = { l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) };
    const span = Math.hypot(box.r - box.l, box.b - box.t), closed = pts.length > 8 && Math.hypot(pts[0][0] - pts.at(-1)![0], pts[0][1] - pts.at(-1)![1]) < Math.max(40, span * 0.35);
    return { pts, box, closed };
  });
  const hits = (r: DOMRect) => {
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return regions.some((g) => (g.closed ? inside(g.pts, cx, cy) : cx > g.box.l - 14 && cx < g.box.r + 14 && cy > g.box.t - 14 && cy < g.box.b + 14));
  };
  const add = (el: Element, text: string) => { if (taken.some((t) => t.contains(el) || el.contains(t))) return; taken.push(el); if (!found.includes(text)) found.push(text); };
  const each = (sel: string, label: (el: HTMLElement) => string | null) => { for (const el of document.querySelectorAll<HTMLElement>(sel)) { if (el.closest(".ai-panel, .ai-ink")) continue; const r = shown(el); if (r && hits(r)) { const t = label(el); if (t) add(el, t); } } };
  // the things this app knows by name first
  const chapter = document.querySelector(".reader h1, .read-title, h1")?.textContent?.replace(/\s+/g, " ").trim() ?? "this chapter";
  const verses = new Set<string>();
  for (const el of document.querySelectorAll<HTMLElement>(".vs[data-v]")) { if (el.closest(".ai-panel")) continue; for (const r of el.getClientRects()) if (hits(r)) { verses.add(el.dataset.v!); taken.push(el); break; } }
  if (verses.size) found.push(`verse${verses.size > 1 ? "s" : ""} ${[...verses].map(Number).sort((a, b) => a - b).join(", ")} of ${chapter} (in the Reader)`);
  each(".imap-pin", (e) => `the map marker “${e.getAttribute("aria-label") ?? ""}”`);
  each(".name-link", (e) => `the name “${e.textContent}” in the text`);
  each(".fam-card, .ft2, .g-tile", (e) => `the family-tree card for ${(e.querySelector("strong")?.textContent ?? "").trim()}`);
  each(".px-card, .cc-person", (e) => `the person card “${(e.querySelector("strong")?.textContent ?? "").trim()}”`);
  each(".cc", (e) => `the study card “${(e.querySelector("strong")?.textContent ?? e.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 80)}” on the Study Studio canvas`);
  each(".ah-note", (e) => `the guide's handwritten note “${e.textContent?.trim()}”`);
  // then plain page content: headings, controls, labels and short text
  each("h1, h2, h3, h4, button, a, label, th, td, li, p, figcaption, svg text, [role=tab], span", (e) => {
    const t = (e.getAttribute("aria-label") || e.innerText || e.textContent || "").replace(/\s+/g, " ").trim();
    if (!t || t.length > 140) return null;
    const kind = /^(BUTTON|A)$/.test(e.tagName) || e.getAttribute("role") === "tab" ? "button" : /^H\d$/.test(e.tagName) ? "heading" : "text";
    return `${kind} "${t.slice(0, 100)}"`;
  });
  for (const el of (main() ?? document.body).querySelectorAll<HTMLElement>("div, sub, sup, b, strong, em, small")) {
    if (el.closest(".ai-panel, .ai-ink") || [...el.children].some((c) => !/^(SUB|SUP|B|STRONG|EM|SMALL|BR)$/.test(c.tagName))) continue;
    const t = (el.innerText || "").replace(/\s+/g, " ").trim(); if (!t || t.length > 100) continue;
    const r = shown(el); if (r && hits(r)) add(el, `text "${t}"`);
  }
  // a picture under the mark: say which one, and where in it
  for (const el of document.querySelectorAll<HTMLImageElement>("img")) {
    if (el.closest(".ai-panel") || !el.alt) continue;
    const r = shown(el); if (!r) continue;
    for (const g of regions) {
      const cx = (g.box.l + g.box.r) / 2, cy = (g.box.t + g.box.b) / 2;
      if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) continue;
      found.push(`a spot in the picture “${el.alt}” about ${Math.round(((cx - r.left) / r.width) * 100)}% across and ${Math.round(((cy - r.top) / r.height) * 100)}% down`);
    }
  }
  if (!found.length) {
    const g = regions[0].box, w = window.innerWidth, h = window.innerHeight;
    return `The user drew a mark on an empty part of the screen (around ${Math.round(((g.l + g.r) / 2 / w) * 100)}% across, ${Math.round(((g.t + g.b) / 2 / h) * 100)}% down).`;
  }
  return `The user drew ${regions.length > 1 ? `${regions.length} marks` : regions[0].closed ? "a circle" : "a mark"} on the screen around: ${found.slice(0, 14).join("; ")}.`;
}

/** The overlay. Mounted once by the app shell. */
export function UserInk() {
  const [on, setOn] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [fading, setFading] = useState(false);
  const [sy, setSy] = useState(0);
  const drawing = useRef<Stroke | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  useEffect(() => { strokesRef.current = strokes; }, [strokes]);

  useEffect(() => {
    const api: Ink = {
      set: (v, keep) => { setOn(v); setFading(false); if (!v && !keep) setStrokes([]); window.dispatchEvent(new CustomEvent("bible:ink", { detail: v })); },
      clear: () => { setStrokes([]); setFading(false); },
      has: () => strokesRef.current.length > 0,
      describe: () => describe(strokesRef.current),
      fade: () => { setFading(true); window.setTimeout(() => { setStrokes([]); setFading(false); }, 700); },
    };
    const w = window as unknown as Record<string, Ink | undefined>;
    w[KEY] = api;
    return () => { if (w[KEY] === api) w[KEY] = undefined; };
  }, []);
  // marks ride with the page as it scrolls
  useEffect(() => {
    const m = main(); if (!m) return;
    const onScroll = () => setSy(m.scrollTop); onScroll();
    m.addEventListener("scroll", onScroll, { passive: true });
    return () => m.removeEventListener("scroll", onScroll);
  });
  useEffect(() => {
    if (!on) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") ink.set(false); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [on]);

  const point = (e: React.PointerEvent): Pt => [Math.round(e.clientX), Math.round(e.clientY + scrollY())];
  if (!on && !strokes.length) return null;
  return (
    <div className={`ai-ink${fading ? " fading" : ""}${on ? " on" : ""}`} style={on ? { cursor: PEN_CURSOR } : undefined}
      onPointerDown={(e) => { if (!on || e.button !== 0) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not capturable */ } const first: Stroke = [point(e)]; drawing.current = first; setStrokes((s) => [...s, [...first]]); }}
      onPointerMove={(e) => { const cur = drawing.current; if (!cur) return; const p = point(e), last = cur.at(-1)!; if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 2.5) return; cur.push(p); const snap = [...cur]; setStrokes((s) => [...s.slice(0, -1), snap]); }}
      onPointerUp={() => { drawing.current = null; }} onPointerCancel={() => { drawing.current = null; }}>
      {on && <div className="ai-ink-tint" />}
      <svg className="ai-ink-svg">
        <g transform={`translate(0 ${-sy})`} fill="none" stroke="#2f6fde" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
          {strokes.map((s, i) => <path key={i} d={smoothPath(s)} />)}
        </g>
      </svg>
      {on && (
        <div className="ai-ink-bar" onPointerDown={(e) => e.stopPropagation()}>
          <span className="ai-ink-dot" />
          <span>Circle anything, then ask the Study Guide about it</span>
          {strokes.length > 0 && <button onClick={() => ink.clear()} className="ai-ink-clear">Clear</button>}
          <button onClick={() => ink.set(false)} className="ai-ink-close">Close</button>
        </div>
      )}
    </div>
  );
}
