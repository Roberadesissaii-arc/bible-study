import { useMemo, useState, type ReactNode } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowLeftRight, BookOpen, CalendarDays, Clock, Timer } from "lucide-react";
import { ScrollArea } from "@/components/ScrollArea";
import { Select } from "@/components/Select";
import { CHARACTERS, getCharacter, portrait } from "@/content/characters";
import { getProfile } from "@/content/profiles";
import { relativesOf, familyName } from "@/content/family";
import { eraOf } from "@/content/eras";
import { SECTIONS, sectionBooks } from "@/content/sections";
import words from "@/data/word-counts.json";
import { BOOKS, formatRef, getBook, refToPath } from "@/lib/refs";

const WC = words as Record<string, number[]>;

/** Tools shown on the Library page. `to` is the route; new ones live under /library/tools. */
export const TOOLS: { id: string; title: string; blurb: string; to: string; icon: ReactNode; tag?: string }[] = [
  { id: "planner", title: "Reading planner", blurb: "How long a book really takes, split into days.", to: "/library/tools/planner", icon: <CalendarDays size={20} />, tag: "New" },
  { id: "compare", title: "Compare people", blurb: "Two lives side by side: family, era, places, lessons.", to: "/library/tools/compare", icon: <ArrowLeftRight size={20} />, tag: "New" },
];

export function ToolPage() {
  const { tool } = useParams();
  const t = TOOLS.find((x) => x.id === tool);
  if (tool === "names") return <Navigate to="/library?tab=names" replace />;
  const body = tool === "planner" ? <Planner /> : tool === "compare" ? <Compare /> : null;
  if (!t || !body) return <div className="page"><div className="empty" style={{ maxWidth: 560, margin: "40px auto" }}><h3>We don’t have that tool</h3><Link className="btn primary" to="/library" style={{ marginTop: 12 }}>Bible Library</Link></div></div>;
  const sub = tool === "planner" ? "time it, split it" : "two lives, side by side";
  return (
    <div className="page tool-page">
      <div className="page-title">
        <div>
          <Link to="/library" className="tiny-link"><ArrowLeft size={13} /> Bible Library · Tools</Link>
          <h1 style={{ marginTop: 6 }}>{t.title} <span className="serif">{sub}</span></h1>
          <p className="muted">{t.blurb}</p>
        </div>
        <nav className="tool-switch" aria-label="Other tools">
          {TOOLS.map((x) => <Link key={x.id} to={x.to} aria-current={x.id === tool ? "page" : undefined}>{x.icon}<span>{x.title}</span></Link>)}
        </nav>
      </div>
      {body}
    </div>
  );
}

// ---------------- reading planner ----------------
interface Chap { book: string; ch: number; w: number }
const chaptersOf = (scope: string): Chap[] => {
  const books = scope === "all" ? BOOKS : scope === "OT" || scope === "NT" ? BOOKS.filter((b) => b.testament === scope)
    : scope.startsWith("sec:") ? sectionBooks(SECTIONS[+scope.slice(4)]) : BOOKS.filter((b) => b.id === scope);
  return books.flatMap((b) => (WC[b.id] ?? []).map((w, i) => ({ book: b.id, ch: i + 1, w })));
};
/** Splits chapters into `days` readings of roughly equal length (never splitting a chapter). */
export function splitDays(chs: Chap[], days: number): Chap[][] {
  const total = chs.reduce((s, c) => s + c.w, 0);
  const out: Chap[][] = [];
  let cur: Chap[] = [], acc = 0;
  chs.forEach((c, i) => {
    const target = (total * (out.length + 1)) / days;
    const mustSplit = chs.length - i <= days - out.length - 1;
    if (cur.length && (acc + c.w / 2 > target || mustSplit) && out.length < days - 1) { out.push(cur); cur = []; }
    cur.push(c); acc += c.w;
  });
  if (cur.length) out.push(cur);
  return out;
}
const span = (d: Chap[]) => {
  const a = d[0], b = d[d.length - 1];
  const name = (x: string) => getBook(x)!.name;
  if (a.book === b.book) return a.ch === b.ch ? `${name(a.book)} ${a.ch}` : `${name(a.book)} ${a.ch}–${b.ch}`;
  return `${name(a.book)} ${a.ch} – ${name(b.book)} ${b.ch}`;
};
const fmtMin = (m: number) => (m < 60 ? `${Math.max(1, Math.round(m))} min` : `${Math.floor(m / 60)} h ${Math.round(m % 60)} min`);

function Planner() {
  const [p, setP] = useSearchParams();
  const scope = p.get("scope") ?? "NT";
  const mode = p.get("mode") === "minutes" ? "minutes" : "days";
  const days = Math.max(1, Math.min(730, +(p.get("days") ?? 90) || 90));
  const mins = Math.max(1, Math.min(180, +(p.get("mins") ?? 15) || 15));
  const wpm = +(p.get("wpm") ?? 200) || 200;
  const set = (k: string, v: string) => { const n = new URLSearchParams(p); n.set(k, v); setP(n, { replace: true }); };
  const chs = useMemo(() => chaptersOf(scope), [scope]);
  const total = chs.reduce((s, c) => s + c.w, 0);
  const totalMin = total / wpm;
  const nDays = mode === "days" ? Math.min(days, chs.length) : Math.min(chs.length, Math.max(1, Math.ceil(totalMin / mins)));
  const plan = useMemo(() => splitDays(chs, nDays), [chs, nDays]);
  const scopeOpts = [
    { value: "all", label: "The whole Bible", group: "Collections" }, { value: "OT", label: "Old Testament", group: "Collections" }, { value: "NT", label: "New Testament", group: "Collections" },
    ...SECTIONS.map((s, i) => ({ value: `sec:${i}`, label: s.name, group: "Sections" })),
    ...BOOKS.map((b) => ({ value: b.id, label: b.name, group: b.testament === "OT" ? "Old Testament books" : "New Testament books", hint: `${b.chapters} ch` })),
  ];
  return (
    <div className="tool-2col">
      <section className="card pad planner-in" aria-label="Plan settings">
        <label className="lbl">What do you want to read?</label>
        <Select label="What to read" value={scope} options={scopeOpts} onChange={(v) => set("scope", v)} />
        <label className="lbl" style={{ marginTop: 16 }}>Reading speed</label>
        <div className="seg2" role="group" aria-label="Reading speed">
          {[[150, "Aloud · 150"], [200, "Steady · 200"], [250, "Quick · 250"]].map(([v, l]) => <button key={v} aria-pressed={wpm === v} onClick={() => set("wpm", String(v))}>{l}</button>)}
        </div>
        <span className="tiny" style={{ display: "block", marginTop: 4 }}>words per minute</span>
        <label className="lbl" style={{ marginTop: 16 }}>Plan by</label>
        <div className="seg2" role="group" aria-label="Plan by">
          <button aria-pressed={mode === "days"} onClick={() => set("mode", "days")}>Finish in…</button>
          <button aria-pressed={mode === "minutes"} onClick={() => set("mode", "minutes")}>Minutes a day</button>
        </div>
        <div className="chip-row" role="group" aria-label={mode === "days" ? "Number of days" : "Minutes per day"}>
          {(mode === "days" ? [7, 30, 90, 180, 365] : [5, 10, 15, 20, 30, 45]).map((v) => (
            <button key={v} className="pick-chip" aria-pressed={(mode === "days" ? days : mins) === v} onClick={() => set(mode === "days" ? "days" : "mins", String(v))}>{v} {mode === "days" ? "days" : "min"}</button>
          ))}
          <input className="field num" type="number" min={1} max={mode === "days" ? 730 : 180} aria-label="Custom amount" value={mode === "days" ? days : mins} onChange={(e) => set(mode === "days" ? "days" : "mins", e.target.value)} />
        </div>

        <div className="planner-stats">
          <div><Clock size={18} /><strong>{fmtMin(totalMin)}</strong><small>to read it all</small></div>
          <div><BookOpen size={18} /><strong>{chs.length}</strong><small>chapters · {total.toLocaleString()} words</small></div>
          <div><CalendarDays size={18} /><strong>{plan.length} days</strong><small>{mode === "days" ? "as planned" : `at ${mins} min a day`}</small></div>
          <div><Timer size={18} /><strong>{fmtMin(totalMin / plan.length)}</strong><small>a day · about {(chs.length / plan.length).toFixed(1)} chapters</small></div>
        </div>
        <Link className="btn dark" to={refToPath({ book: chs[0].book, ch: chs[0].ch, ed: "eng-webp" })} style={{ marginTop: "auto" }}><BookOpen size={15} /> Start day 1 in the Reader</Link>
      </section>
      <section className="card pad planner-out" aria-labelledby="sched-h">
        <div className="row-between"><h2 id="sched-h" className="card-h-sm">Your schedule</h2><span className="tiny">{plan.length} readings</span></div>
        <ScrollArea className="sched-scroll" label="schedule">
          <ol className="sched">
            {plan.map((d, i) => {
              const w = d.reduce((s, c) => s + c.w, 0);
              return (
                <li key={i}>
                  <span className="sched-day">Day {i + 1}</span>
                  <Link to={refToPath({ book: d[0].book, ch: d[0].ch, ed: "eng-webp" })}>{span(d)}</Link>
                  <span className="tiny">{d.length} ch · {fmtMin(w / wpm)}</span>
                </li>
              );
            })}
          </ol>
        </ScrollArea>
      </section>
    </div>
  );
}

// ---------------- compare people ----------------
function Compare() {
  const [p, setP] = useSearchParams();
  const a = getCharacter(p.get("a") ?? "") ?? getCharacter("david")!;
  const b = getCharacter(p.get("b") ?? "") ?? getCharacter("saul")!;
  const opts = [...CHARACTERS].sort((x, y) => x.order - y.order).map((c) => ({ value: c.id, label: c.name, group: eraOf(c).title, hint: c.title }));
  const set = (k: "a" | "b", v: string) => { const n = new URLSearchParams(p); n.set("a", a.id); n.set("b", b.id); n.set(k, v); setP(n, { replace: true }); };
  const pa = getProfile(a.id), pb = getProfile(b.id);
  const fam = (id: string) => { const r = relativesOf(id); return [...r.parents, ...r.spouses, ...r.children, ...r.siblings].map((x) => x.id); };
  const shared = [...new Set([...(pa?.related ?? []), ...fam(a.id)])].filter((x) => x !== b.id && x !== a.id && [...(pb?.related ?? []), ...fam(b.id)].includes(x));
  const linked = (pa?.related ?? []).includes(b.id) || fam(a.id).includes(b.id);
  const rows: [string, (c: typeof a) => ReactNode][] = [
    ["Name means", (c) => getProfile(c.id)?.meaning ?? "Not explained"],
    ["Family", (c) => getProfile(c.id)?.family],
    ["When", (c) => <>{getProfile(c.id)?.era} <span className="tiny">· {eraOf(c).title}</span></>],
    ["Where", (c) => getProfile(c.id)?.places],
    ["First met in", (c) => <Link to={refToPath(c.keyRefs[0].ref)}>{getBook(c.book)?.name} · {formatRef(c.keyRefs[0].ref)}</Link>],
    ["Recorded words", (c) => (c.speaks.length ? `Speaks in ${c.speaks.length} passage${c.speaks.length > 1 ? "s" : ""}` : "No recorded words")],
    ["Life events", (c) => <ol className="cmp-life">{getProfile(c.id)?.life.map((e, i) => <li key={i}><Link to={refToPath(e.ref)}>{e.what}</Link></li>)}</ol>],
    ["Lessons", (c) => <ul className="cmp-life">{getProfile(c.id)?.lessons.map((l) => <li key={l}>{l}</li>)}</ul>],
  ];
  return (
    <>
      <div className="cmp-pick">
        <Select label="First person" value={a.id} options={opts} onChange={(v) => set("a", v)} minWidth={240} />
        <button className="icon-btn" aria-label="Swap" onClick={() => { const n = new URLSearchParams(p); n.set("a", b.id); n.set("b", a.id); setP(n, { replace: true }); }}><ArrowLeftRight size={16} /></button>
        <Select label="Second person" value={b.id} options={opts} onChange={(v) => set("b", v)} minWidth={240} />
      </div>
      <div className="card cmp-card">
        <div className="cmp-row cmp-heads">
          <span />
          {[a, b].map((c) => (
            <Link key={c.id} to={`/library/people/${c.id}`} className="cmp-head">
              <img src={portrait(c.id, "full")} alt="" />
              <span><strong>{c.name}</strong><em className="serif">{c.title}</em></span>
            </Link>
          ))}
        </div>
        {rows.map(([label, f]) => (
          <div key={label} className="cmp-row"><span className="cmp-label">{label}</span><div>{f(a)}</div><div>{f(b)}</div></div>
        ))}
        <div className="cmp-row cmp-common">
          <span className="cmp-label">In common</span>
          <div style={{ gridColumn: "span 2" }}>
            {linked && <p><strong>{a.name.replace(/^King /, "")} and {b.name.replace(/^King /, "")} are directly connected.</strong></p>}
            {eraOf(a) === eraOf(b) && <p>Both belong to {eraOf(a).title.toLowerCase()}.</p>}
            {shared.length > 0 ? <p>Both are connected to {shared.map((x, i) => <span key={x}>{i ? ", " : ""}{getCharacter(x) ? <Link to={`/library/people/${x}`}>{familyName(x)}</Link> : familyName(x)}</span>)}.</p>
              : !linked && eraOf(a) !== eraOf(b) && <p className="muted">No shared relatives in our data — try two people from the same family or era.</p>}
          </div>
        </div>
      </div>
    </>
  );
}

// ---------------- name meanings ----------------
export function NamesList() {
  const [q, setQ] = useState("");
  const list = [...CHARACTERS].sort((x, y) => x.name.replace(/^King /, "").localeCompare(y.name.replace(/^King /, "")))
    .map((c) => ({ c, p: getProfile(c.id) }))
    .filter(({ c, p }) => !q.trim() || `${c.name} ${p?.meaning ?? ""} ${p?.also ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()));
  const explained = CHARACTERS.filter((c) => getProfile(c.id)?.meaning).length;
  return (
    <>
      <div className="lib-filter" style={{ marginBottom: 16 }}>
        <div className="search-field" style={{ maxWidth: 380 }}><input aria-label="Search names and meanings" placeholder="Search a name or a meaning" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <span className="tiny">{explained} of {CHARACTERS.length} names have a known meaning</span>
      </div>
      {list.length === 0 ? <div className="empty"><h3>No names match</h3><p>Try a shorter word.</p></div> : (
        <ul className="names-grid">
          {list.map(({ c, p }) => (
            <li key={c.id}>
              <Link to={`/library/people/${c.id}`} className={`name-card${p?.meaning ? "" : " none"}`}>
                <img src={portrait(c.id)} alt="" loading="lazy" />
                <span className="nm-tx">
                  <strong>{c.name}</strong>
                  <em className="serif">{p?.meaning ?? "Meaning not given"}</em>
                  {p?.also && <small>{p.also}</small>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="tiny" style={{ marginTop: 14 }}>Where a passage explains a name, the reference is given. Other meanings are the usual scholarly explanations and are less certain.</p>
    </>
  );
}

