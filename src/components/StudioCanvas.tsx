import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Link2, NotebookPen, PenLine, Quote, Users } from "lucide-react";
import { getCharacter, portrait } from "@/content/characters";
import { PassageText } from "./PassageText";
import { formatRef, refToPath } from "@/lib/refs";
import { getEdition } from "@/lib/corpus";
import { libraryStore, useStore } from "@/lib/store";
import { moveCard, removeCard, setView, type Card, type Link as LinkT, type Study, type View } from "@/lib/studio";

export interface CanvasApi { fit: () => void; zoomBy: (f: number) => void; centerOn: (id: string) => void; zoom: number }
const MIN_K = 0.3, MAX_K = 2;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export function cardTitle(c: Card, noteTitle?: string): string {
  if (c.kind === "passage" && c.ref) return formatRef(c.ref);
  if (c.kind === "note") return noteTitle || "Note";
  if (c.kind === "person") return getCharacter(c.personId ?? "")?.name ?? "Person";
  if (c.kind === "image") return c.text || "Picture";
  return `${c.promptKind ?? "Prompt"} prompt`;
}

function CardBody({ c }: { c: Card }) {
  const note = useStore(libraryStore, (s) => s.notes.find((n) => n.id === c.noteId));
  if (c.kind === "passage" && c.ref) {
    return (
      <>
        <div className="cc-head"><Quote size={14} aria-hidden /><strong>{formatRef(c.ref)}</strong><span className="chip" style={{ minHeight: 22, fontSize: 11 }}>{getEdition(c.ref.ed).abbreviation}</span></div>
        <div className="cc-text"><PassageText refValue={c.ref} max={3} /></div>
      </>
    );
  }
  if (c.kind === "person") {
    const p = getCharacter(c.personId ?? "");
    return (
      <div className="cc-person">
        {p && <img src={portrait(p.id)} alt="" draggable={false} />}
        <div className="cc-head"><Users size={14} aria-hidden /><strong>{p?.name ?? "Person"}</strong><span className="chip" style={{ minHeight: 22, fontSize: 11 }}>Person</span></div>
        <div className="cc-text ui">{p?.title}</div>
      </div>
    );
  }
  if (c.kind === "image") {
    return (
      <div className="cc-image">
        <div className={`cc-pic${c.paint === "painting" ? " painting" : ""}`}>
          {c.src ? <img src={c.src} alt={c.text ?? ""} draggable={false} /> : <span className="cc-pic-msg">{c.paint === "failed" ? "Couldn’t paint this picture — select the card to try again" : "Painting the picture…"}</span>}
        </div>
        {c.text && <div className="cc-caption">{c.text}</div>}
      </div>
    );
  }
  if (c.kind === "note") {
    return (
      <>
        <div className="cc-head"><NotebookPen size={14} aria-hidden /><strong>{note?.title || "Note"}</strong><span className="chip accent" style={{ minHeight: 22, fontSize: 11 }}>My note</span></div>
        <div className="cc-text ui">{note ? (note.body || <em className="muted">Empty — select to write.</em>) : <em className="muted">This note was deleted.</em>}</div>
      </>
    );
  }
  return (
    <>
      <div className="cc-head"><PenLine size={14} aria-hidden /><strong>{c.promptKind}</strong><span className="chip" style={{ minHeight: 22, fontSize: 11 }}>Prompt</span></div>
      <div className="cc-text ui">{c.text || <em className="muted">Empty prompt</em>}</div>
    </>
  );
}

export function StudioCanvas({ study, selectedId, selectedLink, onSelect, onSelectLink, linkFrom, onPickLinkTarget, apiRef, cardRefs, empty }: {
  empty?: React.ReactNode;
  study: Study; selectedId: string | null; selectedLink: string | null; onSelect: (id: string | null) => void; onSelectLink: (id: string | null) => void;
  linkFrom: string | null; onPickLinkTarget: (id: string) => void; apiRef: React.MutableRefObject<CanvasApi | null>; cardRefs?: React.MutableRefObject<Map<string, HTMLElement>>;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [view, setViewState] = useState<View>(study.view);
  const viewRef = useRef(view);
  viewRef.current = view;
  const [sizes, setSizes] = useState<Record<string, { w: number; h: number }>>({});
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const els = useRef(new Map<string, HTMLElement>());
  const persist = useRef<number | null>(null);

  // adopt the saved view when a different study is opened
  const studyId = study.id;
  const savedView = useRef(study.view);
  savedView.current = study.view;
  useEffect(() => { setViewState(savedView.current); }, [studyId]);
  const pendingView = useRef<View | null>(null);
  const flushView = useCallback(() => {
    if (persist.current) window.clearTimeout(persist.current);
    persist.current = null;
    if (pendingView.current) { setView(studyId, pendingView.current); pendingView.current = null; }
  }, [studyId]);
  const commitView = useCallback((v: View) => {
    setViewState(v);
    pendingView.current = v;
    if (persist.current) window.clearTimeout(persist.current);
    persist.current = window.setTimeout(flushView, 250);
  }, [flushView]);
  // never lose the last pan/zoom: flush when leaving the page or the canvas
  useEffect(() => {
    window.addEventListener("pagehide", flushView);
    return () => { window.removeEventListener("pagehide", flushView); flushView(); };
  }, [flushView]);

  // measure cards so links, labels and Fit know real heights
  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => {
      setSizes((prev) => {
        const next: typeof prev = {};
        let changed = false;
        els.current.forEach((el, id) => {
          const w = el.offsetWidth, h = el.offsetHeight;
          next[id] = { w, h };
          if (!prev[id] || prev[id].w !== w || prev[id].h !== h) changed = true;
        });
        return changed || Object.keys(prev).length !== Object.keys(next).length ? next : prev;
      });
    });
    els.current.forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [study.cards.length, studyId]);

  const pos = useCallback((c: Card) => (drag && drag.id === c.id ? { x: drag.x, y: drag.y } : { x: c.x, y: c.y }), [drag]);
  const box = useCallback((c: Card) => { const p = pos(c); const s = sizes[c.id] ?? { w: c.w, h: 150 }; return { x: p.x, y: p.y, w: s.w, h: s.h }; }, [pos, sizes]);

  const fit = useCallback(() => {
    const el = wrap.current;
    if (!el || !study.cards.length) return commitView({ x: 60, y: 60, k: 1 });
    const bs = study.cards.map(box);
    const minX = Math.min(...bs.map((b) => b.x)), minY = Math.min(...bs.map((b) => b.y));
    const maxX = Math.max(...bs.map((b) => b.x + b.w)), maxY = Math.max(...bs.map((b) => b.y + b.h));
    const L = 96, T = 40, B = 72; // keep clear of the tool dock and zoom controls
    // …and of the Study Guide panel when it is open over the canvas
    const wr = el.getBoundingClientRect(), gp = document.querySelector(".ai-panel")?.getBoundingClientRect();
    const R = gp && gp.width && gp.left < wr.right && gp.left > wr.left + wr.width / 3 && gp.bottom > wr.top ? Math.max(40, wr.right - gp.left + 24) : 40;
    const aw = el.clientWidth - L - R, ah = el.clientHeight - T - B;
    const k = clamp(Math.min(aw / (maxX - minX), ah / (maxY - minY)), MIN_K, 1.1);
    commitView({ k, x: L + (aw - (maxX - minX) * k) / 2 - minX * k, y: T + (ah - (maxY - minY) * k) / 2 - minY * k });
  }, [study.cards, box, commitView]);
  const zoomAt = useCallback((f: number, cx?: number, cy?: number) => {
    const el = wrap.current; const v = viewRef.current;
    const px = cx ?? (el ? el.clientWidth / 2 : 0), py = cy ?? (el ? el.clientHeight / 2 : 0);
    const k = clamp(v.k * f, MIN_K, MAX_K);
    commitView({ k, x: px - ((px - v.x) / v.k) * k, y: py - ((py - v.y) / v.k) * k });
  }, [commitView]);
  const centerOn = useCallback((id: string) => {
    const el = wrap.current; const c = study.cards.find((x) => x.id === id);
    if (!el || !c) return;
    const b = box(c); const v = viewRef.current;
    commitView({ k: v.k, x: el.clientWidth / 2 - (b.x + b.w / 2) * v.k, y: el.clientHeight / 2 - (b.y + b.h / 2) * v.k });
  }, [study.cards, box, commitView]);
  useEffect(() => { apiRef.current = { fit, zoomBy: (f) => zoomAt(f), centerOn, zoom: view.k }; });

  // wheel: ctrl/⌘ zooms around the pointer, otherwise pans
  useEffect(() => {
    const el = wrap.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX - r.left, e.clientY - r.top);
      else commitView({ ...viewRef.current, x: viewRef.current.x - e.deltaX, y: viewRef.current.y - e.deltaY });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt, commitView]);

  // pan with background drag
  const panning = useRef<{ sx: number; sy: number; vx: number; vy: number; moved: boolean } | null>(null);
  const onBgDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest(".cc, .link-chip, .zoom-box, .canvas-empty2, button, a, input, textarea, select")) return;
    panning.current = { sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onBgMove = (e: React.PointerEvent) => {
    const p = panning.current; if (!p) return;
    const dx = e.clientX - p.sx, dy = e.clientY - p.sy;
    if (Math.abs(dx) + Math.abs(dy) > 3) p.moved = true;
    if (p.moved) setViewState({ ...viewRef.current, x: p.vx + dx, y: p.vy + dy });
  };
  const onBgUp = () => {
    const p = panning.current; panning.current = null;
    if (!p) return;
    if (p.moved) commitView(viewRef.current); else { onSelect(null); onSelectLink(null); }
  };

  // card dragging (transient while moving; one undoable move on release)
  const dragging = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const onCardDown = (e: React.PointerEvent, c: Card) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("a,button,input,textarea,select")) return;
    e.stopPropagation();
    dragging.current = { id: c.id, sx: e.clientX, sy: e.clientY, ox: c.x, oy: c.y, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onCardMove = (e: React.PointerEvent) => {
    const d = dragging.current; if (!d) return;
    const dx = (e.clientX - d.sx) / viewRef.current.k, dy = (e.clientY - d.sy) / viewRef.current.k;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    if (d.moved) setDrag({ id: d.id, x: Math.round(d.ox + dx), y: Math.round(d.oy + dy) });
  };
  const onCardUp = (_e: React.PointerEvent, c: Card) => {
    const d = dragging.current; dragging.current = null;
    if (!d) return;
    if (d.moved && drag) moveCard(studyId, d.id, drag.x, drag.y);
    setDrag(null);
    if (linkFrom && linkFrom !== c.id) onPickLinkTarget(c.id); else { onSelect(c.id); onSelectLink(null); }
  };
  const onCardKey = (e: React.KeyboardEvent, c: Card) => {
    if ((e.target as HTMLElement) !== e.currentTarget) return;
    const step = e.shiftKey ? 40 : 10;
    const mv: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (mv[e.key]) { e.preventDefault(); moveCard(studyId, c.id, c.x + mv[e.key][0], c.y + mv[e.key][1]); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); removeCard(studyId, c.id); onSelect(null); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (linkFrom && linkFrom !== c.id) onPickLinkTarget(c.id); else onSelect(c.id); }
  };

  const geom = useMemo(() => study.links.map((l) => linkGeom(l, study.cards, box)).filter(Boolean) as LinkGeom[], [study.links, study.cards, box]);
  const sel = study.cards.find((c) => c.id === selectedId);
  const gridSize = 28 * view.k;

  return (
    <div ref={wrap} className="canvas" style={{ backgroundSize: `${gridSize}px ${gridSize}px`, backgroundPosition: `${view.x}px ${view.y}px`, cursor: linkFrom ? "crosshair" : undefined }}
      onPointerDown={onBgDown} onPointerMove={onBgMove} onPointerUp={onBgUp} data-testid="canvas" role="application" aria-label={`Study canvas for ${study.name}. ${study.cards.length} cards. Use the Outline view for a list.`}
      tabIndex={0} onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === "+" || e.key === "=") zoomAt(1.15); else if (e.key === "-") zoomAt(1 / 1.15); else if (e.key === "0") fit(); }}>
      <div className="stage" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
        <svg className="links" width="1" height="1" style={{ overflow: "visible" }} aria-hidden="true">
          {geom.map((g) => (
            <g key={g.id}>
              <path d={g.d} className={`link-path ${g.link.type}${selectedLink === g.id ? " on" : ""}`} />
              <path d={g.d} className="link-hit" onPointerDown={(e) => { e.stopPropagation(); onSelectLink(g.id); onSelect(null); }} />
            </g>
          ))}
        </svg>
        {geom.map((g) => (
          <button key={"c" + g.id} className={`link-chip ${g.link.type}${selectedLink === g.id ? " on" : ""}`} style={{ left: g.mx, top: g.my }} title={g.link.type === "published" ? "Published cross-reference" : "Your connection"}
            onClick={() => { onSelectLink(g.id); onSelect(null); }} aria-label={`${g.link.type === "published" ? "Published cross-reference" : "Personal connection"}: ${g.link.label || "no label"}`}>
            {g.link.type === "published" ? <BookOpen size={11} aria-hidden /> : <Link2 size={11} aria-hidden />}{g.link.label || "link"}
          </button>
        ))}
        {study.cards.map((c) => {
          const p = pos(c);
          return (
            <div key={c.id} ref={(el) => { if (el) { els.current.set(c.id, el); cardRefs?.current.set(c.id, el); } else { els.current.delete(c.id); cardRefs?.current.delete(c.id); } }}
              className={`cc cc-${c.kind}${selectedId === c.id ? " sel" : ""}${linkFrom === c.id ? " from" : ""}${linkFrom && linkFrom !== c.id ? " target" : ""}${drag?.id === c.id ? " dragging" : ""}`}
              style={{ left: p.x, top: p.y, width: c.w }} tabIndex={0} role="group" aria-roledescription="study card" aria-label={`${cardTitle(c)}${selectedId === c.id ? ", selected" : ""}`}
              onPointerDown={(e) => onCardDown(e, c)} onPointerMove={onCardMove} onPointerUp={(e) => onCardUp(e, c)} onKeyDown={(e) => onCardKey(e, c)} data-card-id={c.id}>
              <CardBody c={c} />
              {c.kind === "passage" && c.ref && <Link to={refToPath(c.ref)} className="cc-open" onPointerDown={(e) => e.stopPropagation()}>Read in context →</Link>}
            </div>
          );
        })}
      </div>
      {study.cards.length === 0 && <div className="canvas-empty">{empty ?? <div className="empty"><h3>This study is empty</h3></div>}</div>}
      {linkFrom && <div className="mode-banner" role="status">Select a second card to connect it. <span className="tiny">Esc to cancel</span></div>}
      <div className="zoom-box" role="group" aria-label="Zoom">
        <button className="icon-btn sm" aria-label="Zoom out" onClick={() => zoomAt(1 / 1.2)}>−</button>
        <button className="zoom-pct" aria-label={`Zoom ${Math.round(view.k * 100)} percent. Reset to 100 percent`} onClick={() => commitView({ ...view, k: 1 })}>{Math.round(view.k * 100)}%</button>
        <button className="icon-btn sm" aria-label="Zoom in" onClick={() => zoomAt(1.2)}>+</button>
        <button className="btn sm" onClick={fit}>Fit</button>
      </div>
      {sel && <span className="sr-only" aria-live="polite">{cardTitle(sel)} selected</span>}
    </div>
  );
}

interface LinkGeom { id: string; link: LinkT; d: string; mx: number; my: number }
function linkGeom(l: LinkT, cards: Card[], box: (c: Card) => { x: number; y: number; w: number; h: number }): LinkGeom | null {
  const a = cards.find((c) => c.id === l.from), b = cards.find((c) => c.id === l.to);
  if (!a || !b) return null;
  const A = box(a), B = box(b);
  const dx = (B.x + B.w / 2) - (A.x + A.w / 2), dy = (B.y + B.h / 2) - (A.y + A.h / 2);
  let x1: number, y1: number, x2: number, y2: number, d: string;
  if (Math.abs(dx) * 0.6 >= Math.abs(dy)) {
    x1 = dx > 0 ? A.x + A.w : A.x; x2 = dx > 0 ? B.x : B.x + B.w; y1 = A.y + A.h / 2; y2 = B.y + B.h / 2;
    const c = Math.max(40, Math.abs(x2 - x1) / 2) * Math.sign(dx || 1);
    d = `M${x1},${y1} C${x1 + c},${y1} ${x2 - c},${y2} ${x2},${y2}`;
  } else {
    y1 = dy > 0 ? A.y + A.h : A.y; y2 = dy > 0 ? B.y : B.y + B.h; x1 = A.x + A.w / 2; x2 = B.x + B.w / 2;
    const c = Math.max(40, Math.abs(y2 - y1) / 2) * Math.sign(dy || 1);
    d = `M${x1},${y1} C${x1},${y1 + c} ${x2},${y2 - c} ${x2},${y2}`;
  }
  return { id: l.id, link: l, d, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
}
