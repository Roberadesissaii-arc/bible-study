import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Download, Search, Trash2 } from "lucide-react";
import { NoteEditor } from "@/components/NoteEditor";
import { Select } from "@/components/Select";
import { PassageText } from "@/components/PassageText";
import { toast } from "@/components/Toast";
import { formatRef, refToPath } from "@/lib/refs";
import { deleteNote, exportData, libraryStore, removeBookmark, removeHighlight, restoreNote, useStore, type Note } from "@/lib/store";
import { studioStore } from "@/lib/studio";

type Tab = "notes" | "highlights" | "bookmarks";

export default function Notes() {
  const lib = useStore(libraryStore);
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as Tab) || "notes";
  const focusNote = params.get("note");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [edit, setEdit] = useState<Note | null>(null);
  const setTab = (t: Tab) => setParams({ tab: t });

  const tags = useMemo(() => [...new Set(lib.notes.flatMap((n) => n.tags))].sort(), [lib.notes]);
  const notes = lib.notes.filter((n) => (!tag || n.tags.includes(tag)) && (!q.trim() || (n.title + " " + n.body + " " + formatRef(n.ref) + " " + n.tags.join(" ")).toLowerCase().includes(q.trim().toLowerCase())));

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
        <button className="btn" onClick={doExport}><Download size={16} /> Export my data</button>
      </div>
      <div className="seg2 big" role="tablist" aria-label="Saved items">
        {(["notes", "highlights", "bookmarks"] as Tab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)} <span className="tiny">{lib[t].length}</span></button>)}
      </div>
      <p className="tiny" style={{ margin: "10px 2px 16px" }}>Saved on this device only. Clearing your browser data removes them, so export now and then.</p>

      {tab === "notes" && (
        <>
          <div className="filters">
            <div className="search-field"><Search size={16} aria-hidden /><input aria-label="Search notes" placeholder="Search notes, passages, tags" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <Select label="Filter by tag" value={tag} onChange={setTag} minWidth={180} options={[{ value: "", label: "All tags" }, ...tags.map((t) => ({ value: t, label: `#${t}` }))]} />
          </div>
          {lib.notes.length === 0 ? (
            <div className="empty"><h3>No notes yet</h3><p>Open a chapter, select a verse or range, and choose Add note.</p><Link className="btn primary" style={{ marginTop: 12 }} to="/read/hebrews/11">Open Hebrews 11</Link></div>
          ) : notes.length === 0 ? <div className="empty"><h3>No matching notes</h3><p>Try a different word or clear the tag filter.</p></div> : (
            <div className="note-grid">
              {notes.map((n) => (
                <article key={n.id} className={`card pad note-item${focusNote === n.id ? " focus" : ""}`} aria-labelledby={`nt-${n.id}`}>
                  <div className="row-between"><h2 id={`nt-${n.id}`}>{n.title || "Untitled note"}</h2><Link to={refToPath(n.ref)} className="chip accent">{formatRef(n.ref)}</Link></div>
                  <blockquote className="scripture note-quote"><PassageText refValue={n.ref} max={3} /></blockquote>
                  <p style={{ whiteSpace: "pre-wrap" }}>{n.body || <span className="muted">No text yet.</span>}</p>
                  <div className="row-between" style={{ marginTop: 12 }}>
                    <span className="tiny">{n.tags.map((t) => `#${t}`).join(" ")} · {new Date(n.updatedAt).toLocaleDateString()}</span>
                    <span style={{ display: "flex", gap: 6 }}>
                      <Link className="btn sm" to={refToPath(n.ref)}>Open passage</Link>
                      <button className="btn sm" onClick={() => setEdit(n)}>Edit</button>
                      <button className="btn sm danger" onClick={() => { deleteNote(n.id); toast("Note deleted", { label: "Undo", run: () => restoreNote(n) }); }}><Trash2 size={13} /> Delete</button>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "highlights" && (lib.highlights.length === 0 ? <div className="empty"><h3>No highlights yet</h3><p>Select verses in the Reader and choose Highlight.</p></div> : (
        <div className="note-grid">
          {lib.highlights.map((h) => (
            <article key={h.id} className="card pad note-item">
              <div className="row-between"><h2>{formatRef(h.ref)}</h2><span className="tiny">{new Date(h.createdAt).toLocaleDateString()}</span></div>
              <blockquote className="scripture note-quote hl-quote"><PassageText refValue={h.ref} max={6} /></blockquote>
              <div style={{ display: "flex", gap: 6 }}><Link className="btn sm" to={refToPath(h.ref)}>Open passage</Link><button className="btn sm danger" onClick={() => { removeHighlight(h.id); toast("Highlight removed", { label: "Undo", run: () => libraryStore.set((s) => ({ ...s, highlights: [...s.highlights, h] })) }); }}>Remove</button></div>
            </article>
          ))}
        </div>
      ))}

      {tab === "bookmarks" && (lib.bookmarks.length === 0 ? <div className="empty"><h3>No bookmarks yet</h3><p>Select verses in the Reader and choose Bookmark. Bookmarks feed your review queue in Practice &amp; Review.</p></div> : (
        <div className="note-grid">
          {lib.bookmarks.map((b) => (
            <article key={b.id} className="card pad note-item">
              <div className="row-between"><h2>{formatRef(b.ref)}</h2><span className="tiny">{new Date(b.createdAt).toLocaleDateString()}</span></div>
              <blockquote className="scripture note-quote"><PassageText refValue={b.ref} max={4} /></blockquote>
              <div style={{ display: "flex", gap: 6 }}><Link className="btn sm" to={refToPath(b.ref)}>Open passage</Link><button className="btn sm danger" onClick={() => { removeBookmark(b.id); toast("Bookmark removed", { label: "Undo", run: () => libraryStore.set((s) => ({ ...s, bookmarks: [b, ...s.bookmarks] })) }); }}>Remove</button></div>
            </article>
          ))}
        </div>
      ))}

      {edit && <NoteEditor note={edit} refValue={edit.ref} onClose={() => setEdit(null)} onSaved={() => toast("Note updated")} />}
    </div>
  );
}
