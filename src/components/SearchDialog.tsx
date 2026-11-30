import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { BookMarked, BookOpen, FileText, ListChecks, NotebookPen, Quote, Search as SearchIcon, TriangleAlert } from "lucide-react";
import { Dialog } from "./Dialog";
import { usePassage } from "./PassageText";
import { allPlans } from "@/lib/myPlans";
import { GLOSSARY, GUIDES } from "@/content/library";
import { countVerseMatches, ensureIndex, indexProgress, searchVerses } from "@/lib/corpus";
import { BOOKS, DEFAULT_EDITION, formatRef, getBook, parseRef, refToPath, type Ref } from "@/lib/refs";
import { libraryStore, prefsStore, useStore } from "@/lib/store";

interface Item { id: string; group: string; title: ReactNode; sub?: ReactNode; to: string; icon: ReactNode; error?: boolean }

function mark(text: string, q: string): ReactNode {
  const terms = q.trim().split(/\s+/).filter((t) => t.length > 1).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!terms.length) return text;
  const parts = text.split(new RegExp(`(${terms.join("|")})`, "ig"));
  return parts.map((p, i) => (i % 2 ? <mark key={i} style={{ background: "var(--accent-tint)", color: "inherit", borderRadius: 3 }}>{p}</mark> : p));
}
function RefPreview({ r }: { r: Ref }) {
  const { verses } = usePassage(r);
  if (!verses?.length) return null;
  const t = verses.slice(0, 2).map((v) => v.text).join(" ");
  return <span className="tiny" style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "100%" }}>{t}</span>;
}

export function SearchDialog({ onClose, seed = "" }: { onClose: () => void; seed?: string }) {
  const nav = useNavigate();
  const ed = useStore(prefsStore, (s) => s.edition) ?? DEFAULT_EDITION;
  const notes = useStore(libraryStore, (s) => s.notes);
  const [q, setQ] = useState(seed);
  const [active, setActive] = useState(0);
  const [, tick] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { void ensureIndex(() => tick((x) => x + 1)); }, []);
  const prog = indexProgress();

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    const query = q.trim();
    if (!query) return out;
    const lower = query.toLowerCase();
    const looksRef = /[a-z]/i.test(query) && /\d/.test(query);
    const p = parseRef(query, ed);
    if (p.ok) {
      out.push({ id: "ref", group: "Passage", title: <>Open <strong>{formatRef(p.ref)}</strong></>, sub: <RefPreview r={p.ref} />, to: refToPath(p.ref), icon: <BookOpen size={17} /> });
    } else if (looksRef && p.suggestions.length + 1 > 0 && !p.ok) {
      out.push({ id: "referr", group: "Passage", title: p.error, sub: p.suggestions.length ? "Press Enter to open a suggestion" : undefined, to: p.suggestions[0] ? refToPath({ book: p.suggestions[0].id, ch: 1, ed }) : "", icon: <TriangleAlert size={17} />, error: true });
    } else if (!looksRef) {
      const b = BOOKS.find((x) => x.name.toLowerCase().startsWith(lower));
      if (b) out.push({ id: "book", group: "Passage", title: <>Open <strong>{b.name}</strong></>, sub: `${b.chapters} chapters`, to: refToPath({ book: b.id, ch: 1, ed }), icon: <BookOpen size={17} /> });
    }
    for (const v of searchVerses(query, 12)) {
      out.push({ id: `v${v.book}.${v.ch}.${v.v}`, group: "Bible text", title: <span style={{ fontWeight: 600 }}>{formatRef({ book: v.book, ch: v.ch, v1: v.v, ed })}</span>, sub: <span style={{ whiteSpace: "normal" }}>{mark(v.text, query)}</span>, to: refToPath({ book: v.book, ch: v.ch, v1: v.v, ed }), icon: <Quote size={17} /> });
    }
    for (const g of GUIDES) {
      const b = getBook(g.book)!;
      const hay = [b.name, g.tagline, ...g.overview, ...g.themes.map((t) => t.title + " " + t.text)].join(" ").toLowerCase();
      if (lower.length >= 3 && hay.includes(lower) || b.name.toLowerCase().includes(lower)) out.push({ id: "g" + g.book, group: "Book guides", title: `${b.name} — guide`, sub: g.tagline, to: `/library/${b.name.toLowerCase().replace(/\s+/g, "-")}`, icon: <BookMarked size={17} /> });
    }
    for (const pl of allPlans()) {
      const hay = [pl.title, pl.blurb, ...pl.sessions.map((s) => s.title + " " + s.objective)].join(" ").toLowerCase();
      if (lower.length >= 3 && hay.includes(lower)) out.push({ id: "p" + pl.id, group: "Study plans", title: pl.title, sub: pl.subtitle, to: `/plans/${pl.id}`, icon: <ListChecks size={17} /> });
    }
    for (const t of GLOSSARY) if (lower.length >= 3 && t.term.toLowerCase().includes(lower)) out.push({ id: "t" + t.term, group: "Glossary", title: t.term, sub: t.def, to: "/library?tab=glossary&q=" + encodeURIComponent(t.term), icon: <FileText size={17} /> });
    for (const n of notes) {
      if (lower.length >= 2 && (n.title + " " + n.body + " " + n.tags.join(" ")).toLowerCase().includes(lower)) out.push({ id: "n" + n.id, group: "Your notes (on this device)", title: n.title || "Untitled note", sub: formatRef(n.ref), to: `/notes?note=${n.id}`, icon: <NotebookPen size={17} /> });
    }
    return out;
    // tick re-renders as books finish indexing so results fill in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, ed, notes, prog.done]);

  useEffect(() => setActive(0), [q]);
  const open = (it: Item | undefined) => { if (!it || !it.to) return; onClose(); nav(it.to); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); open(items[active]); }
  };
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" }); }, [active]);

  const totalMatches = q.trim().length >= 3 ? countVerseMatches(q) : 0;
  let lastGroup = "";
  return (
    <Dialog title="Search" onClose={onClose} hideTitle>
      <div className="sr-box" style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", borderBottom: "1px solid var(--line)" }}>
        <SearchIcon size={19} aria-hidden style={{ color: "var(--ink-3)" }} />
        <input data-autofocus role="combobox" aria-expanded="true" aria-controls="search-list" aria-activedescendant={items[active] ? `sr-${active}` : undefined} aria-label="Search passages, Bible text, guides, plans"
          value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Try “Heb 11:1–3”, “faith”, or “Mark”"
          style={{ flex: 1, border: 0, outline: 0, background: "transparent", fontSize: 17, minHeight: 36 }} autoComplete="off" />
        <span className="kbd sr-esc">Esc</span>
        <button type="button" className="sr-cancel" onClick={onClose}>Cancel</button>
      </div>
      <div id="search-list" className="sr-list" ref={list} role="listbox" aria-label="Results" style={{ overflow: "auto", maxHeight: "56vh", padding: 8, minHeight: 120 }}>
        {!q.trim() && (
          <div style={{ padding: "18px 14px" }}>
            <p className="muted">Search an exact reference, words in the Bible text, book guides, study plans, glossary terms, and your own notes.</p>
            <p className="tiny" style={{ marginTop: 8 }}>Examples: <code>Jn 3:16</code> · <code>1 Cor 13</code> · <code>shepherd</code> · <code>Philippi</code></p>
          </div>
        )}
        {q.trim() && items.length === 0 && (
          <div className="empty" style={{ margin: 10 }}><h3>No results for “{q}”</h3><p>{prog.done < prog.total ? `Still indexing the Bible text (${prog.done}/${prog.total}). ` : ""}Try fewer words, or a reference like “Heb 11”.</p></div>
        )}
        {items.map((it, i) => {
          const head = it.group !== lastGroup ? (lastGroup = it.group) : null;
          return (
            <div key={it.id}>
              {head && <div className="eyebrow" style={{ padding: "10px 12px 4px" }} role="presentation">{head}{head === "Bible text" && totalMatches > 12 ? ` · ${totalMatches} matching verses` : ""}</div>}
              <div id={`sr-${i}`} data-i={i} role="option" aria-selected={i === active} onMouseMove={() => setActive(i)} onClick={() => open(it)}
                style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "10px 12px", borderRadius: 12, cursor: it.to ? "pointer" : "default", background: i === active ? "var(--accent-soft)" : undefined, color: it.error ? "var(--danger)" : undefined }}>
                <span style={{ marginTop: 3, color: i === active ? "var(--accent-ink)" : "var(--ink-3)" }}>{it.icon}</span>
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span style={{ display: "block" }}>{it.title}</span>
                  {it.sub && <span className="tiny" style={{ display: "block", color: "var(--ink-2)", overflow: "hidden", textOverflow: "ellipsis" }}>{it.sub}</span>}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ padding: "8px 16px", borderTop: "1px solid var(--line)", display: "flex", justifyContent: "space-between" }} className="tiny sr-foot">
        <span>{prog.done < prog.total ? `Indexing Bible text… ${prog.done}/${prog.total} books` : "Bible text ready · World English Bible"}</span>
        <span className="sr-keys"><span className="kbd">↑</span> <span className="kbd">↓</span> to move · <span className="kbd">Enter</span> to open</span>
      </div>
    </Dialog>
  );
}
