// What the Study Guide shows inside a reply: formatted text, passages, people, families, chains, diagrams, journeys.
import { familyDiagram } from "@/lib/guide/familyDiagram";
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Check, GitFork, ListChecks, Map as MapIcon, NotebookPen, Sparkles } from "lucide-react";
import { PassageText } from "./PassageText";
import { getCharacter, portrait } from "@/content/characters";
import { eraOf } from "@/content/eras";
import { familyName, isPerson, pictureOf, treeOf } from "@/content/family";
import { getJourney } from "@/content/journeys";
import type { Block } from "@/lib/guide/run";
import { formatRef, parseRef, refToPath } from "@/lib/refs";
import { useStore } from "@/lib/store";
import { myPlansStore } from "@/lib/myPlans";
import { openPlanInStudio } from "@/lib/planStudy";
import { coverSrc } from "./BookCover";

/** Light markdown: paragraphs, **bold**, *italic*, “- ” lists, and Bible references as links. */
export function Prose({ text }: { text: string }) {
  const paras = text.trim().split(/\n{2,}/);
  return (
    <div className="g-prose">
      {paras.map((para, i) => {
        // group consecutive bullet lines into a list, other lines into paragraphs
        const groups: { list: boolean | "quote"; lines: string[] }[] = [];
        for (const l of para.split("\n")) {
          const list = /^\s*>\s?/.test(l) ? ("quote" as const) : /^\s*([-*•]|\d+\.)\s+/.test(l);
          const g = groups[groups.length - 1];
          if (g && g.list === list) g.lines.push(l); else groups.push({ list, lines: [l] });
        }
        return <Fragment key={i}>{groups.map((g, j) => g.list === "quote" ? <blockquote key={j} className="g-quote">{g.lines.map((l, k) => <Fragment key={k}>{k ? <br /> : null}{inline(l.replace(/^\s*>\s?/, ""))}</Fragment>)}</blockquote> : g.list
          ? <ul key={j}>{g.lines.map((l, k) => <li key={k}>{inline(l.replace(/^\s*([-*•]|\d+\.)\s+/, ""))}</li>)}</ul>
          : <p key={j}>{g.lines.map((l, k) => <Fragment key={k}>{k ? <br /> : null}{inline(l)}</Fragment>)}</p>)}</Fragment>;
      })}
    </div>
  );
}
const REF_RE = /((?:[1-3] )?[A-Z][a-z]+(?: of [A-Z][a-z]+)? \d+:\d+(?:[-–]\d+(?::\d+)?)?)/g;
function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  s.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).forEach((seg, i) => {
    if (/^\*\*[^*]+\*\*$/.test(seg)) out.push(<strong key={i}>{seg.slice(2, -2)}</strong>);
    else if (/^\*[^*]+\*$/.test(seg)) out.push(<em key={i}>{seg.slice(1, -1)}</em>);
    else seg.split(REF_RE).forEach((x, k) => { const r = k % 2 ? parseRef(x) : null; out.push(r && r.ok ? <Link key={`${i}-${k}`} to={refToPath(r.ref)} className="g-ref">{x}</Link> : x); });
  });
  return out;
}

function Av({ id, size = 40 }: { id: string; size?: number }) {
  const src = pictureOf(id);
  return src ? <img className="g-av" src={src} alt="" style={{ width: size, height: size }} /> : <span className="g-av ghost" style={{ width: size, height: size, fontSize: size * 0.36 }}>{familyName(id).split(/\s+/).map((w) => w[0]).slice(0, 2).join("")}</span>;
}
function Tile({ id, sub, i, self }: { id: string; sub?: string; i: number; self?: boolean }) {
  const inner = <><Av id={id} size={self ? 56 : 40} /><strong>{familyName(id)}</strong>{sub && <small>{sub}</small>}</>;
  return isPerson(id) && !self
    ? <Link to={`/library/people/${id}`} className={`g-tile${self ? " self" : ""}`} style={{ animationDelay: `${i * 110}ms` }}>{inner}</Link>
    : <span className={`g-tile${self ? " self" : ""}${isPerson(id) ? "" : " ghost"}`} style={{ animationDelay: `${i * 110}ms` }}>{inner}</span>;
}

export function BlockView({ b, onNavigate }: { b: Block; onNavigate: (to: string) => void }) {
  switch (b.kind) {
    case "passage": return (
      <figure className="g-passage">
        <figcaption><BookOpen size={13} /> <Link to={refToPath(b.ref)}>{formatRef(b.ref)}</Link> · World English Bible</figcaption>
        <div className="scripture"><PassageText refValue={b.ref} max={8} /></div>
      </figure>
    );
    case "hits": return (
      <ul className="g-hits">{b.items.map((h) => <li key={formatRef(h.ref)}><Link to={refToPath(h.ref)}>{formatRef(h.ref)}</Link><span>{h.text}</span></li>)}</ul>
    );
    case "person": {
      const c = getCharacter(b.id)!;
      const t = treeOf(b.id);
      return (
        <div className="g-person">
          <img src={portrait(c.id, "full")} alt="" />
          <div className="g-person-tx">
            <span className="g-chip">{eraOf(c).title}</span>
            <strong>{c.name}</strong><em className="serif">{c.title}</em>
            <p>{c.bio}</p>
            <div className="g-row">
              <Link className="btn sm dark" to={`/library/people/${c.id}`}>Open profile</Link>
              {t && <Link className="btn sm" to={`/library/family?t=${t.id}&p=${c.id}`}><GitFork size={13} /> Family tree</Link>}
            </div>
          </div>
        </div>
      );
    }
    case "family": {
      // always the same arrow tree, built from the family data: parents → person → spouses → children
      const t = treeOf(b.id);
      const d = familyDiagram(b.id);
      return (
        <div className="g-family-tree">
          <Diagram b={{ kind: "diagram", title: `${familyName(b.id)}’s family`, nodes: d.nodes, edges: d.edges, layout: "tree" }} />
          {t && <Link className="btn sm g-wide" to={`/library/family?t=${t.id}&p=${b.id}`}>Open the full family tree <ArrowRight size={13} /></Link>}
        </div>
      );
    }
    case "chain": return (
      <ol className="g-chain">
        {b.steps.map((s, i) => (
          <li key={i} style={{ animationDelay: `${i * 160}ms` }}>
            <Tile id={s.id} i={0} />
            {s.via && <span className="g-via"><i aria-hidden />{s.via}{s.ref && <Link to={refToPath(s.ref)}>{formatRef(s.ref, { abbr: true })}</Link>}</span>}
          </li>
        ))}
      </ol>
    );
    case "diagram": return <Diagram b={b} />;
    case "added": return (
      <div className="g-done"><Check size={15} /> <span>Added {b.cards} card{b.cards === 1 ? "" : "s"}{b.links ? ` and ${b.links} connections` : ""} to “{b.name}”.</span><button className="btn sm" onClick={() => onNavigate("/studio")}>Open Study Studio</button></div>
    );
    case "note": return (
      <div className="g-done"><NotebookPen size={15} /> <span>Saved “{b.title}” · {formatRef(b.ref)}</span><Link className="btn sm" to="/notes">Notes & Saves</Link></div>
    );
    case "journey": {
      const j = getJourney(b.id)!;
      return (
        <div className="g-journey">
          <img src={portrait(j.person)} alt="" />
          <div><strong>{j.title}</strong><small>{j.short} · {j.stops.length} stops</small><span className="g-stops">{j.stops.map((s) => s.name).join(" → ")}</span></div>
          <button className="btn sm dark" onClick={() => onNavigate(`/atlas?j=${j.id}`)}><MapIcon size={13} /> Map</button>
        </div>
      );
    }
    case "link": return <Link className="btn sm" to={b.to}>{b.label}</Link>;
    case "plan": return <PlanBlock id={b.id} onNavigate={onNavigate} />;
  }
}

/** A simple auto-laid-out diagram: boxes (with portraits for people) joined by labelled arrows, drawn in. */
function Diagram({ b }: { b: Extract<Block, { kind: "diagram" }> }) {
  // 1. place nodes in rows (tree: by depth from the roots; flow: two-column zig-zag; circle: centre + ring)
  const rows: string[][] = [];
  if (b.layout === "tree" && b.nodes.every((n) => typeof n.row === "number")) {
    for (const n of b.nodes) (rows[n.row!] ??= []).push(n.id);
    // each row ordered under its parents (by the average position of the boxes pointing to it), so arrows don't cross
    for (let l = 1; l < rows.length; l++) {
      const above = rows[l - 1] ?? [];
      const at = (id: string) => { const from = b.edges.filter((e) => e.to === id && above.includes(e.from)).map((e) => above.indexOf(e.from) / Math.max(1, above.length - 1)); return from.length ? from.reduce((x, y) => x + y, 0) / from.length : 2; };
      rows[l] = (rows[l] ?? []).map((id, i) => ({ id, k: at(id), i })).sort((a, c) => a.k - c.k || a.i - c.i).map((x) => x.id);
    }
  } else if (b.layout === "tree") {
    const incoming = new Set(b.edges.map((e) => e.to));
    const level = new Map<string, number>();
    const roots = b.nodes.filter((n) => !incoming.has(n.id));
    const queue = (roots.length ? roots : [b.nodes[0]]).map((n) => n.id);
    queue.forEach((id) => level.set(id, 0));
    while (queue.length) { const id = queue.shift()!; for (const e of b.edges) if (e.from === id && !level.has(e.to)) { level.set(e.to, level.get(id)! + 1); queue.push(e.to); } }
    for (const n of b.nodes) { const l = level.get(n.id) ?? 0; (rows[l] ??= []).push(n.id); }
  } else if (b.layout === "flow") {
    b.nodes.forEach((n, i) => (rows[Math.floor(i / 2)] ??= []).push(n.id));
  }
  const maxRow = b.layout === "circle" ? 3 : Math.max(1, ...rows.filter(Boolean).map((r) => r.length));
  const W = Math.max(380, maxRow * 124);
  const colW = (count: number) => W / count;
  // 2. wrap each label to fit its box
  const boxW = new Map<string, number>(), lines = new Map<string, string[]>();
  const byId = new Map(b.nodes.map((n) => [n.id, n]));
  const rowOf = new Map<string, number>();
  rows.forEach((r, i) => r?.forEach((id) => rowOf.set(id, i)));
  for (const n of b.nodes) {
    const count = b.layout === "circle" ? 3 : rows[rowOf.get(n.id) ?? 0]?.length ?? 1;
    const w = Math.min(170, colW(count) - 12) , room = Math.max(8, Math.floor((w - (n.person ? 44 : 16)) / 6.1));
    const words = n.label.split(/\s+/), out: string[] = [];
    for (const word of words) { const last = out[out.length - 1]; if (last && (last + " " + word).length <= room) out[out.length - 1] = last + " " + word; else out.push(word.length > room ? word.slice(0, room - 1) + "…" : word); }
    if (out.length > 3) { out.length = 3; out[2] = out[2].replace(/.?$/, "…"); }
    boxW.set(n.id, w); lines.set(n.id, out);
  }
  const boxH = (id: string) => 14 + lines.get(id)!.length * 13 + (byId.get(id)?.person ? 6 : 0);
  // 3. positions
  const pos = new Map<string, { x: number; y: number }>();
  const ROW = 92;
  if (b.layout === "circle" && b.nodes.length > 2) {
    const [c, ...rest] = b.nodes, R = Math.min(W / 2 - 70, 150), cy = R + 40;
    pos.set(c.id, { x: W / 2, y: cy });
    rest.forEach((n, i) => { const a = (i / rest.length) * Math.PI * 2 - Math.PI / 2; pos.set(n.id, { x: W / 2 + Math.cos(a) * R, y: cy + Math.sin(a) * (R - 10) }); });
  } else {
    (b.layout === "circle" ? [b.nodes.map((n) => n.id)] : rows).forEach((r, l) => r?.forEach((id, i) => pos.set(id, { x: (i + 0.5) * colW(r.length), y: 36 + l * ROW })));
  }
  const H = Math.max(...b.nodes.map((n) => pos.get(n.id)!.y + boxH(n.id) / 2)) + 14;
  // 4. edge end points on the box borders
  const edgePoint = (id: string, toward: { x: number; y: number }) => {
    const p = pos.get(id)!, w = boxW.get(id)! / 2, h = boxH(id) / 2;
    const dx = toward.x - p.x, dy = toward.y - p.y;
    const t = Math.min(dx ? w / Math.abs(dx) : Infinity, dy ? h / Math.abs(dy) : Infinity);
    return { x: p.x + dx * t, y: p.y + dy * t };
  };
  return (
    <figure className="g-diagram">
      {b.title && <figcaption>{b.title}</figcaption>}
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${b.title}: ${b.nodes.map((n) => n.label).join(", ")}`}>
        <defs><marker id="g-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" /></marker></defs>
        {b.edges.map((e, i) => {
          const a = pos.get(e.from)!, c = pos.get(e.to)!;
          const s = edgePoint(e.from, c), t = edgePoint(e.to, a);
          return (
            <g key={i} className="g-edge" style={{ animationDelay: `${300 + i * 140}ms` }}>
              <line x1={s.x} y1={s.y} x2={t.x} y2={t.y} markerEnd="url(#g-arr)" />
              {e.label && <text x={(s.x + t.x) / 2} y={(s.y + t.y) / 2 - 4} textAnchor="middle">{e.label}</text>}
            </g>
          );
        })}
        {b.nodes.map((n, i) => {
          const p = pos.get(n.id)!, w = boxW.get(n.id)!, h = boxH(n.id), ls = lines.get(n.id)!;
          const tx = n.person ? p.x + 14 : p.x;
          return (
            <g key={n.id} className="g-node" style={{ animationDelay: `${i * 110}ms` }}>
              <rect x={p.x - w / 2} y={p.y - h / 2} width={w} height={h} rx={14} />
              {n.person && <><clipPath id={`gc-${n.id}`}><circle cx={p.x - w / 2 + 20} cy={p.y} r={14} /></clipPath><image href={portrait(n.person)} x={p.x - w / 2 + 6} y={p.y - 14} width={28} height={28} clipPath={`url(#gc-${n.id})`} preserveAspectRatio="xMidYMid slice" /></>}
              <text x={tx} y={p.y - ((ls.length - 1) * 13) / 2 + 4} textAnchor="middle">{ls.map((l, k) => <tspan key={k} x={tx} dy={k ? 13 : 0}>{l}</tspan>)}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}


/** A plan the guide just wrote: its cover (or a shimmer while it is painted), title, sessions and a way in. */
function PlanBlock({ id, onNavigate }: { id: string; onNavigate: (to: string) => void }) {
  const p = useStore(myPlansStore, (s) => s.plans.find((x) => x.id === id));
  if (!p) return <div className="g-done"><Check size={15} /> <span>That plan was deleted.</span></div>;
  const art = p.image ?? coverSrc(p.guide ?? p.sessions[0].ref.book);
  return (
    <div className="g-plan">
      <div className={`g-plan-art${p.imageStatus === "painting" ? " painting" : ""}`}>
        {art && <img src={art} alt="" />}
        <span className="g-plan-tag"><Sparkles size={12} /> {p.imageStatus === "painting" ? "Painting the cover…" : "Made for you"}</span>
      </div>
      <div className="g-plan-body">
        <strong>{p.title}</strong>
        <small><ListChecks size={12} /> {p.sessions.length} sessions · {p.level}</small>
        <ol>{p.sessions.slice(0, 4).map((s) => <li key={s.id}>{s.title} <span>{formatRef(s.ref, { abbr: true })}</span></li>)}{p.sessions.length > 4 && <li className="more">+{p.sessions.length - 4} more</li>}</ol>
        <div className="g-row">
          <button className="btn sm dark" onClick={() => onNavigate(`/plans/${p.id}`)}>Open the plan <ArrowRight size={13} /></button>
          <button className="btn sm" onClick={() => { openPlanInStudio(p); onNavigate("/studio"); }}>Open in Studio</button>
        </div>
      </div>
    </div>
  );
}
