// Notes kept on the page: every note on this chapter that is marked to be written on the page is drawn like a
// study Bible — the verses underlined, circled, boxed or highlighted in pencil, and the note handwritten in the
// margin with an arrow to its verse: the heading in pink, and under it the explanation in pencil, like a study note. Notes come from the Add note dialog ("Write it on the page"), from the
// Study Guide's drawings ("Keep"), or from asking the guide to make notes on a chapter.
// On narrow screens there is no margin: the verses are still marked, and a small pencil number opens the note.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { X } from "lucide-react";
import { arrowPath, boxPath, ringPath, underPath } from "./AiHand";
import { libraryStore, updateNote, useStore, type Note } from "@/lib/store";
import { toast } from "./Toast";

type Rect = { x: number; y: number; w: number; h: number };
/** a hand-drawn bracket down the left edge of the text, from a verse's first line to its last */
function bracketPath(lines: Rect[]) {
  const x = Math.max(2, Math.min(...lines.map((r) => r.x)) - 12), y0 = lines[0].y + 2, y1 = Math.max(...lines.map((r) => r.y + r.h)) - 2;
  const pts: string[] = [`${x + 8} ${y0}`, `${x + 1} ${y0 + 3}`];
  for (let y = y0 + 10; y < y1 - 6; y += 14) pts.push(`${(x + Math.sin(y / 11) * 1.2).toFixed(1)} ${y.toFixed(1)}`);
  pts.push(`${x + 1} ${y1 - 3}`, `${x + 8} ${y1}`);
  return `M${pts.join(" L")}`;
}
// the margin is 280 px wide (reader.css keeps the same number), and a long explanation shows its first lines until clicked
const GUTTER = 280, MIN_TEXT = 420, LONG = 220;

export function InkNotes({ root, book, ch }: { root: RefObject<HTMLElement | null>; book: string; ch: number }) {
  const notes = useStore(libraryStore, (s) => s.notes);
  const mine = useMemo(() => notes.filter((n) => n.ink && n.ref.book === book && n.ref.ch === ch).sort((a, b) => (a.ref.v1 ?? 1) - (b.ref.v1 ?? 1)), [notes, book, ch]);
  const [layout, setLayout] = useState<{ w: number; h: number; wide: boolean; items: { n: Note; lines: Rect[]; box: Rect; note: Rect | null }[] } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  // the notes' real heights, measured after they're drawn, so a long note pushes the next one down by exactly its size
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [full, setFull] = useState<Set<string>>(new Set());
  const boxes = useRef(new Map<string, HTMLDivElement>());

  // the margin is made room for while this chapter has notes on the page
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.toggle("has-ink", mine.length > 0 && el.clientWidth - GUTTER >= MIN_TEXT);
    return () => el.classList.remove("has-ink");
  }, [root, mine.length, tick]);

  // measure where each note's verses are, relative to the page column
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !mine.length) { setLayout(null); return; }
    const base = el.getBoundingClientRect(), wide = el.classList.contains("has-ink");
    const rel = (r: DOMRect): Rect => ({ x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height });
    const placed: Rect[] = [];
    const items = mine.map((n) => {
      const v1 = n.ref.v1 ?? 1, v2 = n.ref.v2 ?? n.ref.v1 ?? 999;
      const spans = [...el.querySelectorAll<HTMLElement>(".scripture [data-v]")].filter((s) => { const v = Number(s.dataset.v); return v >= v1 && v <= v2; });
      const lines = spans.flatMap((s) => [...s.getClientRects()].map(rel)).filter((r) => r.w > 2);
      if (!lines.length) return null;
      const x0 = Math.min(...lines.map((r) => r.x)), y0 = Math.min(...lines.map((r) => r.y));
      const box = { x: x0, y: y0, w: Math.max(...lines.map((r) => r.x + r.w)) - x0, h: Math.max(...lines.map((r) => r.y + r.h)) - y0 };
      let note: Rect | null = null;
      if (wide) {
        // in the margin, level with the verse, below any note already placed
        const head = n.title || n.body.slice(0, 60), body = n.title ? n.body : "";
        const guess = Math.ceil(Math.max(1, head.length * 9.2) / (GUTTER - 26)) * 24 + (body ? Math.min(7, Math.ceil((body.length * 7.4) / (GUTTER - 26))) * 20 + 6 : 0) + 8;
        const h = heights[n.id] ?? guess;
        let y = box.y;
        for (const p of placed) if (y < p.y + p.h + 10) y = p.y + p.h + 10;
        note = { x: el.clientWidth - GUTTER + 22, y, w: GUTTER - 26, h };
        placed.push(note);
      }
      return { n, lines, box, note };
    }).filter((x): x is NonNullable<typeof x> => !!x);
    setLayout({ w: el.scrollWidth, h: el.scrollHeight, wide, items });
  }, [root, mine, tick, heights]);

  // after drawing, read each margin note's real height; place them again if any differs from what was assumed
  useLayoutEffect(() => {
    if (!layout?.wide) return;
    const next: Record<string, number> = {};
    let changed = false;
    for (const { n, note } of layout.items) {
      const el = boxes.current.get(n.id);
      if (!el || !note) continue;
      next[n.id] = el.offsetHeight + 4;
      if (Math.abs(next[n.id] - note.h) > 2) changed = true;
    }
    if (changed) setHeights((h) => ({ ...h, ...next }));
  }, [layout, full]);

  // measure again when the page reflows (fonts, text size, window, chapter text arriving)
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setTick((t) => t + 1));
    ro.observe(el);
    const t = window.setTimeout(() => setTick((x) => x + 1), 400);
    return () => { ro.disconnect(); window.clearTimeout(t); };
  }, [root, book, ch]);

  if (!layout || !layout.items.length) return null;
  const remove = (n: Note) => { updateNote(n.id, { ink: undefined }); toast("Taken off the page — the note is still in Notes & Saves"); };

  return (
    <div className="ink-layer" style={{ width: layout.w, height: layout.h }} aria-label="Notes written on this chapter">
      <svg className="ink-svg" width={layout.w} height={layout.h} aria-hidden>
        <defs><filter id="ink-pencil" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="2" /></filter></defs>
        {layout.items.map(({ n, lines, box, note }) => {
          const style = n.ink ?? "underline";
          const arrow = note ? arrowPath(note.x - 6, note.y + 12, Math.min(box.x + box.w + 8, note.x - 26), lines[0].y + lines[0].h / 2) : null;
          return (
            <g key={n.id}>
              {style === "highlight" && lines.map((r, i) => <rect key={i} x={r.x - 2} y={r.y + r.h * 0.12} width={r.w + 4} height={r.h * 0.82} rx={3} className="ink-hl" />)}
              <g filter="url(#ink-pencil)" fill="none" stroke="var(--accent)" strokeLinecap="round" strokeLinejoin="round">
                {style === "underline" && lines.map((r, i) => <path key={i} d={underPath(r)} strokeWidth={2.2} />)}
                {/* a ring or box only around a single line; a verse that runs over several lines gets a margin bracket,
                    so the mark never takes in the end of the verse before it */}
                {(style === "circle" || style === "box") && (lines.length > 1 ? <path d={bracketPath(lines)} strokeWidth={2.4} />
                  : style === "circle" ? <path d={box.w / Math.max(1, box.h) > 2.2 ? boxPath(box) : ringPath(box)} strokeWidth={2.4} /> : <path d={boxPath(box)} strokeWidth={2.4} />)}
                {arrow && <><path d={arrow.line} strokeWidth={2.2} /><path d={arrow.head} strokeWidth={2.2} /></>}
              </g>
            </g>
          );
        })}
      </svg>
      {layout.items.map(({ n, box, note }, i) => note ? (
        <div key={n.id} ref={(el) => { if (el) boxes.current.set(n.id, el); else boxes.current.delete(n.id); }} className="ink-note" style={{ left: note.x, top: note.y, width: note.w }}>
          <p>{n.title || n.body.slice(0, 80)}</p>
          {n.title && n.body && (() => {
            const long = n.body.length > LONG, shown = full.has(n.id);
            const toggle = () => setFull((s) => { const x = new Set(s); if (x.has(n.id)) x.delete(n.id); else x.add(n.id); return x; });
            return long
              ? <button className={`ink-body${shown ? " full" : ""}`} onClick={toggle} aria-expanded={shown} title={shown ? "Show less" : "Read the whole note"}>{n.body}</button>
              : <span className="ink-body">{n.body}</span>;
          })()}
          <button className="ink-x" onClick={() => remove(n)} aria-label={`Take “${n.title || "this note"}” off the page`} title="Take off the page"><X size={12} /></button>
        </div>
      ) : (
        <div key={n.id} className="ink-pin" style={{ left: Math.min(layout.w - 30, box.x + box.w + 2), top: box.y - 10 }}>
          <button className="ink-num" onClick={() => setOpen(open === n.id ? null : n.id)} aria-expanded={open === n.id} aria-label={`Note: ${n.title}`}>{i + 1}</button>
          {open === n.id && <div className="ink-pop"><p>{n.title}</p>{n.body && <small>{n.body}</small>}<button className="tiny-link" onClick={() => remove(n)}>Take off the page</button></div>}
        </div>
      ))}
    </div>
  );
}
