// The Study Guide's hand: a cursor that glides to what the guide is talking about, rings it (or underlines or
// highlights it) in pencil, draws a hand-made arrow and writes a short note word by word, like a teacher at a board.
// Adapted from LIMN’s AiPointer. Drawings follow their targets while the page scrolls.
import { useEffect, useRef, useState } from "react";

export type MarkStyle = "circle" | "underline" | "highlight" | "box" | "none";
export interface DrawSpec {
  /** what to mark: element boxes, or line boxes of text (several for wrapped verses) */
  targets: () => DOMRect[];
  style: MarkStyle;
  /** a short handwritten note (a few words), or "" */
  note?: string;
  /** draw an arrow from this thing to the targets (instead of from the note) */
  from?: () => DOMRect | null;
  /** when given, the drawing offers "Keep": leave it on the page (saved as a margin note) */
  keep?: () => void;
}
interface Live extends DrawSpec { key: number; off: { x: number; y: number; w: number; h: number } | null; leaving: boolean }
type Hand = { show: (s: DrawSpec) => void; hide: () => void };
const HAND = "__bibleHand";
const hand = (): Hand | undefined => (window as unknown as Record<string, Hand | undefined>)[HAND];
let seq = 0;
const WORD_MS = 240;
export const drawDuration = (note = "") => 1300 + note.split(/\s+/).filter(Boolean).length * WORD_MS;

/** Draw on the page. Resolves when the drawing has finished (or at once if nothing is on screen). */
export function aiDraw(spec: DrawSpec): Promise<boolean> {
  const h = hand();
  if (!h || !spec.targets().length) return Promise.resolve(false);
  h.show(spec);
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  return new Promise((r) => setTimeout(() => r(true), reduced ? 150 : drawDuration(spec.note)));
}
export const aiClear = () => hand()?.hide();

type Rect = { x: number; y: number; w: number; h: number };
const toRect = (r: DOMRect): Rect => ({ x: r.left, y: r.top, w: r.width, h: r.height });
const union = (rs: Rect[]): Rect => { const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)); return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y }; };
const noteSize = (note: string) => { const full = note.length * 11.5; const w = Math.min(230, Math.max(40, full)); return { w, h: Math.ceil(full / 230) * 30 }; };
const panel = () => { const p = document.querySelector(".ai-panel"); const r = p?.getBoundingClientRect(); return r && r.width && window.innerWidth > 640 ? r : null; };

/* pencil shapes */
export function arrowPath(ax: number, ay: number, bx: number, by: number) {
  const mx = (ax + bx) / 2, my = (ay + by) / 2, dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  const bow = Math.min(30, len * 0.2), cx = mx - (dy / len) * bow, cy = my + (dx / len) * bow;
  const tx = bx - cx, ty = by - cy, tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl, s = 12;
  return { line: `M${ax} ${ay} Q${cx} ${cy} ${bx} ${by}`, head: `M${bx - ux * s - uy * s * 0.6} ${by - uy * s + ux * s * 0.6} L${bx} ${by} L${bx - ux * s + uy * s * 0.55} ${by - uy * s - ux * s * 0.55}` };
}
export function ringPath(r: Rect) {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, rx = r.w / 2 + 14, ry = r.h / 2 + 11, pts: string[] = [];
  for (let i = 0; i <= 40; i++) { const a = -2.2 + (i / 40) * Math.PI * 2.18, wob = 1 + 0.045 * Math.sin(i * 1.7) + (i / 40) * 0.07; pts.push(`${(cx + Math.cos(a) * rx * wob).toFixed(1)} ${(cy + Math.sin(a) * ry * wob).toFixed(1)}`); }
  return `M${pts.join(" L")}`;
}
export function boxPath(r: Rect) {
  const pad = 7, x0 = r.x - pad, y0 = r.y - pad, x1 = r.x + r.w + pad, y1 = r.y + r.h + pad, rad = Math.min(14, (y1 - y0) / 2), pts: [number, number][] = [];
  const arc = (cx: number, cy: number, a0: number) => { for (let k = 0; k <= 5; k++) { const a = a0 + (Math.PI / 2) * (k / 5); pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); } };
  const edge = (ax: number, ay: number, bx: number, by: number) => { const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 40)); for (let k = 1; k < n; k++) pts.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]); };
  pts.push([x0 + rad + 10, y0]);
  edge(x0 + rad + 10, y0, x1 - rad, y0); arc(x1 - rad, y0 + rad, -Math.PI / 2);
  edge(x1, y0 + rad, x1, y1 - rad); arc(x1 - rad, y1 - rad, 0);
  edge(x1 - rad, y1, x0 + rad, y1); arc(x0 + rad, y1 - rad, Math.PI / 2);
  edge(x0, y1 - rad, x0, y0 + rad); arc(x0 + rad, y0 + rad, Math.PI);
  pts.push([x0 + rad + 26, y0 - 2.5]);
  return `M${pts.map(([x, y], i) => `${(x + Math.sin(i * 2.3) * 0.9).toFixed(1)} ${(y + Math.cos(i * 1.7) * 0.9).toFixed(1)}`).join(" L")}`;
}
/** a wavy pencil underline along one line of text */
export const underPath = (r: Rect) => { const y = r.y + r.h + 1, pts: string[] = []; for (let x = r.x; x <= r.x + r.w; x += 8) pts.push(`${x.toFixed(1)} ${(y + Math.sin(x / 9) * 1.4).toFixed(1)}`); return `M${pts.join(" L")}`; };

const overlap = (p: Rect, q: Rect, pad = 0) => Math.max(0, Math.min(p.x + p.w, q.x + q.w) + pad - Math.max(p.x, q.x)) * Math.max(0, Math.min(p.y + p.h, q.y + q.h) + pad - Math.max(p.y, q.y));
/** how much page text a rectangle would cover (sampled), so notes prefer margins and gaps */
function textCost(r: Rect) {
  let c = 0;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
    const el = document.elementFromPoint(r.x + (r.w * (i + 0.5)) / 5, r.y + (r.h * (j + 0.5)) / 2);
    if (!el) { c += 40; continue; }
    if (el.closest("button, a, input, h1, h2, h3, nav, header, .ah-note")) c += 90;
    else if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim())) c += 60;
  }
  return c;
}
/** The best free spot for a note near a box: on screen, clear of the guide panel and of the other notes, preferring empty space. */
function placeNote(box: Rect, note: string, others: Rect[]): { x: number; y: number; w: number; h: number } {
  const { w, h } = noteSize(note), pnl = panel(), right = pnl ? pnl.left - 10 : window.innerWidth - 10;
  const cands: { x: number; y: number; d: number }[] = [];
  for (const d of [22, 54, 92, 140]) {
    for (const f of [0, 0.5, 1]) {
      const x = box.x + (box.w - w) * f;
      cands.push({ x, y: box.y - h - d, d }, { x, y: box.y + box.h + d, d });
    }
    for (const f of [0, 0.5, 1]) {
      const y = box.y + (box.h - h) * f;
      cands.push({ x: box.x + box.w + d, y, d }, { x: box.x - w - d, y, d });
    }
  }
  let best = { x: box.x, y: box.y - h - 30, cost: Infinity };
  for (const c of cands) {
    const r = { x: c.x, y: c.y, w, h };
    let cost = c.d * 1.2;
    if (r.x < 10 || r.y < 70 || r.x + r.w > right || r.y + r.h > window.innerHeight - 10) cost += 10000;
    for (const o of others) cost += overlap(r, o, 10) * 8;
    cost += overlap(r, box, 6) * 4;
    cost += textCost(r);
    if (cost < best.cost) best = { x: c.x, y: c.y, cost };
  }
  return { x: best.x, y: best.y, w, h };
}

function Mark({ m, onKeep }: { m: Live; onKeep: () => void }) {
  const rs = m.targets().map(toRect).filter((r) => r.w > 0);
  if (!rs.length) return null;
  const box = union(rs), note = (m.note ?? "").trim(), words = note.split(/\s+/).filter(Boolean);
  const from = m.from?.();
  let arrow: { line: string; head: string } | null = null;
  const n = note && m.off ? { x: box.x + m.off.x, y: box.y + m.off.y, w: m.off.w, h: m.off.h } : null;
  const stop = (sx: number, sy: number) => { const cx = box.x + box.w / 2, cy = box.y + box.h / 2, dx = cx - sx, dy = cy - sy, len = Math.hypot(dx, dy) || 1, t = Math.min(box.w / 2 / (Math.abs(dx) || 1e-6), box.h / 2 / (Math.abs(dy) || 1e-6)) * len + 14; return { x: cx - (dx / len) * Math.min(t, len - 10), y: cy - (dy / len) * Math.min(t, len - 10) }; };
  if (from) {
    const f = toRect(from), sx = f.x + f.w / 2, sy = f.y + f.h / 2, e = stop(sx, sy), fx = sx + ((e.x - sx) / (Math.hypot(e.x - sx, e.y - sy) || 1)) * (Math.max(f.w, f.h) / 2 + 6), fy = sy + ((e.y - sy) / (Math.hypot(e.x - sx, e.y - sy) || 1)) * (Math.max(f.w, f.h) / 2 + 6);
    arrow = arrowPath(fx, fy, e.x, e.y);
  } else if (n) {
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    const sx = Math.max(n.x - 4, Math.min(n.x + n.w + 4, cx)), sy = cy < n.y ? n.y - 4 : cy > n.y + n.h ? n.y + n.h + 2 : n.y + n.h / 2;
    const e = stop(sx, sy); arrow = arrowPath(sx, sy, e.x, e.y);
  }
  const markAt = 350, writeAt = 900, arrowAt = note ? writeAt + words.length * WORD_MS * 0.6 : 800;
  return (
    <div className={`ah-mark${m.leaving ? " leaving" : ""}`}>
      <svg className="ah-svg">
        {m.style === "highlight" && rs.map((r, i) => <rect key={i} x={r.x - 2} y={r.y + r.h * 0.12} width={r.w + 4} height={r.h * 0.82} rx={3} className="ah-hl" style={{ animationDelay: `${markAt + i * 120}ms` }} />)}
        <g filter="url(#ah-pencil)" fill="none" stroke="var(--accent)" strokeLinecap="round" strokeLinejoin="round">
          {m.style === "circle" && <><path d={box.w / Math.max(1, box.h) > 2.2 ? boxPath(box) : ringPath(box)} pathLength={1} strokeWidth={2.6} className="ah-draw" style={{ animationDelay: `${markAt}ms` }} /><path d={box.w / Math.max(1, box.h) > 2.2 ? boxPath(box) : ringPath(box)} transform="translate(1.4 -1.1)" pathLength={1} strokeWidth={1.2} strokeOpacity={0.45} className="ah-draw" style={{ animationDelay: `${markAt + 120}ms` }} /></>}
          {m.style === "box" && <path d={boxPath(box)} pathLength={1} strokeWidth={2.6} className="ah-draw" style={{ animationDelay: `${markAt}ms` }} />}
          {m.style === "underline" && rs.map((r, i) => <path key={i} d={underPath(r)} pathLength={1} strokeWidth={2.4} className="ah-draw" style={{ animationDelay: `${markAt + i * 200}ms`, animationDuration: "420ms" }} />)}
          {arrow && <><path d={arrow.line} pathLength={1} strokeWidth={2.7} className="ah-draw" style={{ animationDelay: `${arrowAt}ms`, animationDuration: "480ms" }} /><path d={arrow.head} pathLength={1} strokeWidth={2.7} className="ah-draw" style={{ animationDelay: `${arrowAt + 440}ms`, animationDuration: "180ms" }} /></>}
        </g>
      </svg>
      {n && <p className="ah-note" style={{ left: n.x, top: n.y, width: n.w + 10 }}>{words.map((w, i) => <span key={i} style={{ animationDelay: `${writeAt + i * WORD_MS}ms` }}>{w} </span>)}</p>}
      {m.keep && !m.leaving && (
        <button type="button" className="ah-keep" style={{ left: (n ? n.x : box.x + box.w + 10), top: (n ? n.y + n.h + 4 : box.y - 34), animationDelay: `${writeAt + words.length * WORD_MS + 300}ms` }}
          onClick={() => { m.keep!(); onKeep(); }} title="Leave this on the page (saved in Notes & Saves)">Keep on page</button>
      )}
    </div>
  );
}

/** The overlay. Mounted once by the app shell; several drawings can stay up together. */
export function AiHand() {
  const [marks, setMarks] = useState<Live[]>([]);
  const [, setTick] = useState(0);
  const cursor = useRef({ x: -100, y: -100 });
  useEffect(() => {
    const timers = new Set<number>();
    const show = (s: DrawSpec) => {
      const rs = s.targets().map(toRect);
      if (!rs.length) return;
      if (cursor.current.x < 0) { const p = panel(); cursor.current = p ? { x: p.left - 24, y: p.top + 120 } : { x: window.innerWidth - 80, y: 60 }; }
      const key = ++seq;
      const box = union(rs), note = (s.note ?? "").trim();
      const others = [...document.querySelectorAll(".ah-note")].map((e) => toRect(e.getBoundingClientRect()));
      const spot = note ? placeNote(box, note, others) : null;
      setMarks((ms) => [...ms.slice(-5), { ...s, key, off: spot ? { x: spot.x - box.x, y: spot.y - box.y, w: spot.w, h: spot.h } : null, leaving: false }]);
      timers.add(window.setTimeout(() => { setMarks((ms) => ms.map((m) => (m.key === key ? { ...m, leaving: true } : m))); timers.add(window.setTimeout(() => setMarks((ms) => ms.filter((m) => m.key !== key)), 400)); }, drawDuration(s.note) + 14000));
    };
    const hide = () => { timers.forEach((t) => window.clearTimeout(t)); timers.clear(); setMarks([]); };
    (window as unknown as Record<string, Hand>)[HAND] = { show, hide };
    return () => { timers.forEach((t) => window.clearTimeout(t)); };
  }, []);
  // re-measure every frame (the page may scroll) and glide the cursor to the newest drawing
  const newest = marks.at(-1);
  useEffect(() => {
    if (!newest) return;
    let raf = 0;
    const tick = () => {
      const r = newest.targets()[0];
      if (r) { const gx = r.right + 6, gy = r.bottom + 4, c = cursor.current; cursor.current = { x: c.x + (gx - c.x) * 0.12, y: c.y + (gy - c.y) * 0.12 }; }
      setTick((t) => t + 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const dismiss = (e: Event) => { if (!(e.target as Element)?.closest?.(".ai-panel, .ah-keep")) aiClear(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") aiClear(); };
    window.addEventListener("pointerdown", dismiss, true); window.addEventListener("keydown", esc);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointerdown", dismiss, true); window.removeEventListener("keydown", esc); };
  }, [newest]);
  if (!marks.length) return null;
  return (
    <div className="ah">
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs><filter id="ah-pencil" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="2" /></filter></defs>
      </svg>
      {marks.map((m) => <Mark key={m.key} m={m} onKeep={() => setMarks((ms) => ms.filter((x) => x.key !== m.key))} />)}
      <div className={`ah-cursor${marks.every((m) => m.leaving) ? " leaving" : ""}`} style={{ transform: `translate(${cursor.current.x}px, ${cursor.current.y}px)` }}>
        <svg width="22" height="22" viewBox="0 0 24 24"><path d="M3.2 2.6 C2.6 2.3 2 2.9 2.3 3.5 L9.4 20.9 C9.7 21.6 10.7 21.6 10.9 20.8 L12.9 13.9 C13 13.5 13.3 13.2 13.7 13.1 L20.6 11 C21.4 10.8 21.4 9.8 20.7 9.5 Z" fill="var(--accent)" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /></svg>
        <span>Guide</span>
      </div>
    </div>
  );
}
