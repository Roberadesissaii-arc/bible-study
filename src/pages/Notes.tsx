import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bookmark, BookOpen, ChevronDown, Highlighter, NotebookPen, Download, Search, Tag, Trash2, X } from "lucide-react";
import { NoteEditor } from "@/components/NoteEditor";
import { BookmarksStart, HighlightsStart, NotesStart } from "@/components/NotesStart";
import { Select } from "@/components/Select";
import { PassageText } from "@/components/PassageText";
import { toast } from "@/components/Toast";
import { BOOKS, formatRef, refToPath } from "@/lib/refs";
import { deleteNote, exportData, libraryStore, removeBookmark, removeHighlight, restoreNote, useStore, type Note } from "@/lib/store";
import { studioStore } from "@/lib/studio";

type Tab = "notes" | "highlights" | "bookmarks";
const UNTAGGED = "__untagged__";

export default function Notes() {
  const [params, setParams] = useSearchParams();
  const requested = params.get("tab");
  const tab = requested === "highlights" || requested === "bookmarks" ? requested : "notes";
  return <SavedItems key={tab} tab={tab} focusNote={params.get("note")} setTab={(t) => setParams({ tab: t })} />;
}

function SavedItems({ tab, focusNote, setTab }: { tab: Tab; focusNote: string | null; setTab: (tab: Tab) => void }) {
  const lib = useStore(libraryStore);
  const [book, setBook] = useState("");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [edit, setEdit] = useState<Note | null>(null);


  const tagCounts = useMemo(() => {
    const m = new Map<string, number>();
    lib.notes.forEach((n) => n.tags.forEach((t) => m.set(t, (m.get(t) ?? 0) + 1)));
    return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); // most used first
  }, [lib.notes]);
  const untagged = lib.notes.filter((n) => n.tags.length === 0).length;
  // a chosen tag can disappear when its last note is edited or deleted: fall back to all notes
  const activeTag = tag === UNTAGGED ? (untagged ? tag : "") : tagCounts.some(([t]) => t === tag) ? tag : "";
  const query = q.trim().toLowerCase();
  const notes = lib.notes.filter((n) => (!activeTag || (activeTag === UNTAGGED ? n.tags.length === 0 : n.tags.includes(activeTag))) && (!query || (n.title + " " + n.body + " " + formatRef(n.ref) + " " + n.tags.join(" ")).toLowerCase().includes(query)));
  const saved = lib[tab];
  const bookCounts = new Map<string, number>();
  for (const { ref } of saved) bookCounts.set(ref.book, (bookCounts.get(ref.book) ?? 0) + 1);
  const activeBook = bookCounts.has(book) ? book : "";
  const books = [{ value: "", label: "All books", hint: String(saved.length) }, ...BOOKS.filter((b) => bookCounts.has(b.id)).map((b) => ({ value: b.id, label: b.name, hint: String(bookCounts.get(b.id)) }))];
  const passages = tab === "notes" ? [] : lib[tab].filter(({ ref }) =>
    (!activeBook || ref.book === activeBook) && formatRef(ref).toLowerCase().includes(query));
  const count = tab === "notes" ? notes.length : passages.length;
  const filtered = !!activeTag || !!activeBook || !!query;
  const clearFilters = () => { setQ(""); setTag(""); setBook(""); };
  const tagOptions = [
    { value: "", label: "All tags", hint: String(lib.notes.length) },
    ...tagCounts.map(([t, n]) => ({ value: t, label: t, hint: String(n), group: "Tags" })),
    ...(untagged ? [{ value: UNTAGGED, label: "Untagged", hint: String(untagged), group: "Without a tag" }] : []),
  ];

  const doExport = () => {
    const data = { ...exportData(), studio: studioStore.get() };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = "bible-study-export.json"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Exported your data as JSON");
  };

  return (
    <div className="page">
      <div className="page-title">
        <div><h1>Notes &amp; Saves <span className="serif">yours, on this device</span></h1><p className="muted">{lib.notes.length} notes · {lib.highlights.length} highlights · {lib.bookmarks.length} bookmarks</p></div>

      </div>
      <div className="seg2 big" role="tablist" aria-label="Saved items">
        {(["notes", "highlights", "bookmarks"] as Tab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)} <span className="tiny">{lib[t].length}</span></button>)}
      </div>
      <p className="tiny" style={{ margin: "10px 2px 16px" }}>Saved on this device only. Clearing your browser data removes them, so export now and then.</p>

      {saved.length > 0 && <section className="nf-panel" aria-label="Collection filters">
        <div className="nf" role="search">
          <label className="nf-search"><Search size={18} aria-hidden />
            <input aria-label={`Search ${tab}`} placeholder={tab === "notes" ? "Search notes, passages or tags" : "Search by passage reference"} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setQ(""); } }} />
          </label>
          <Select label={tab === "notes" ? "Filter by tag" : "Filter by book"} value={tab === "notes" ? activeTag : activeBook} onChange={tab === "notes" ? setTag : setBook} options={tab === "notes" ? tagOptions : books} icon={tab === "notes" ? <Tag size={16} /> : <BookOpen size={16} />} className="nf-tag" popClassName="nf-pop" align="end" />
          <button className="btn nf-export" onClick={doExport}><Download size={16} /> Export my data</button>
        </div>
        <div className="nf-status"><span aria-live="polite"><b>{count}</b>{filtered && ` of ${saved.length}`} {count === 1 && !filtered ? tab.slice(0, -1) : tab}</span>
          {filtered && <button className="nf-clear" onClick={clearFilters}>Clear filters <X size={13} /></button>}
        </div>
      </section>}
      {saved.length > 0 && count === 0 && <div className="empty"><h3>No matching {tab}</h3><p>Try another search or clear your filters.</p></div>}
      {tab === "notes" && (
        <>
          {lib.notes.length === 0 ? (
            <NotesStart />
          ) : (
            <div className="note-grid">
              {notes.map((n) => (
                <NoteCard key={n.id} n={n} focus={focusNote === n.id}>
                  <div className="saved-foot">
                    <span className="nf-meta">
                      {n.tags.map((t) => <button key={t} type="button" className={`nf-tagchip${activeTag === t ? " on" : ""}`} aria-pressed={activeTag === t} aria-label={`Show notes tagged ${t}`} onClick={() => setTag(activeTag === t ? "" : t)}>{t}</button>)}
                      <span className="tiny">{new Date(n.updatedAt).toLocaleDateString()}</span>
                    </span>
                    <span className="saved-actions">
                      <Link className="btn sm" to={refToPath(n.ref)}>Open passage</Link>
                      <button className="btn sm" onClick={() => setEdit(n)}>Edit</button>
                      <button className="btn sm danger" onClick={() => { deleteNote(n.id); toast("Note deleted", { label: "Undo", run: () => restoreNote(n) }); }}><Trash2 size={13} /> Delete</button>
                    </span>
                  </div>
                </NoteCard>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "highlights" && (lib.highlights.length === 0 ? <HighlightsStart /> : (
        <div className="note-grid">
          {passages.map((h) => (
            <article key={h.id} className="card pad note-item">
              <header className="saved-head"><Highlighter aria-hidden size={18} /><h2>{formatRef(h.ref)}</h2><span className="tiny">{new Date(h.createdAt).toLocaleDateString()}</span></header>
              <blockquote className="scripture note-quote hl-quote"><PassageText refValue={h.ref} max={6} /></blockquote>
              <div className="saved-foot saved-actions"><Link className="btn sm" to={refToPath(h.ref)}>Open passage</Link><button className="btn sm danger" onClick={() => { removeHighlight(h.id); toast("Highlight removed", { label: "Undo", run: () => libraryStore.set((s) => ({ ...s, highlights: [...s.highlights, h] })) }); }}>Remove</button></div>
            </article>
          ))}
        </div>
      ))}

      {tab === "bookmarks" && (lib.bookmarks.length === 0 ? <BookmarksStart /> : (
        <div className="note-grid">
          {passages.map((b) => (
            <article key={b.id} className="card pad note-item">
              <header className="saved-head"><Bookmark aria-hidden size={18} /><h2>{formatRef(b.ref)}</h2><span className="tiny">{new Date(b.createdAt).toLocaleDateString()}</span></header>
              <blockquote className="scripture note-quote"><PassageText refValue={b.ref} max={4} /></blockquote>
              <div className="saved-foot saved-actions"><Link className="btn sm" to={refToPath(b.ref)}>Open passage</Link><button className="btn sm danger" onClick={() => { removeBookmark(b.id); toast("Bookmark removed", { label: "Undo", run: () => libraryStore.set((s) => ({ ...s, bookmarks: [b, ...s.bookmarks] })) }); }}>Remove</button></div>
            </article>
          ))}
        </div>
      ))}

      {edit && <NoteEditor note={edit} refValue={edit.ref} onClose={() => setEdit(null)} onSaved={() => toast("Note updated")} />}
    </div>
  );
}

/** A note card. Every card has the same height: the title takes one line, the passage and the note three lines each,
 *  and "Show more" opens a card whose passage or note is longer. */
function NoteCard({ n, focus, children }: { n: Note; focus: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const multi = (n.ref.v2 ?? n.ref.v1 ?? 0) - (n.ref.v1 ?? 0) >= 3 || (n.ref.ch2 !== undefined && n.ref.ch2 !== n.ref.ch) || n.ref.v1 === undefined;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const check = () => setMore(multi || [...el.querySelectorAll<HTMLElement>(".note-quote > p, .note-body, .saved-head h2")].some((x) => x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1));
    check();
    const ro = new ResizeObserver(check);
    el.querySelectorAll(".note-quote, .note-body").forEach((x) => ro.observe(x));
    const mo = new MutationObserver(check);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [open, multi, n.body, n.title]);
  return (
    <article ref={ref} className={`card pad note-item note-tile${open ? " open" : ""}${focus ? " focus" : ""}`} aria-labelledby={`nt-${n.id}`}>
      <header className="saved-head"><NotebookPen aria-hidden size={18} /><h2 id={`nt-${n.id}`} title={n.title || undefined}>{n.title || "Untitled note"}</h2><Link to={refToPath(n.ref)} className="chip accent">{formatRef(n.ref)}</Link></header>
      <blockquote className="scripture note-quote"><PassageText refValue={n.ref} max={open ? undefined : 3} /></blockquote>
      <p className="note-body" style={{ whiteSpace: "pre-wrap" }}>{n.body || <span className="muted">No text yet.</span>}</p>
      {/* always there (hidden when not needed), so every card keeps the same height */}
      <button type="button" className={`note-more${more || open ? "" : " off"}`} aria-expanded={open} aria-hidden={!more && !open} tabIndex={more || open ? undefined : -1} onClick={() => setOpen(!open)}>{open ? "Show less" : "Show more"} <ChevronDown size={14} aria-hidden /></button>
      {children}
    </article>
  );
}
