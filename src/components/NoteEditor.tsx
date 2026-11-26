import { useMemo, useState } from "react";
import { PenLine, Sparkles } from "lucide-react";
import { Dialog } from "./Dialog";
import { PassageText } from "./PassageText";
import { toast } from "./Toast";
import { formatRef, parseRef, type Ref } from "@/lib/refs";
import { getPassage, joinVerses } from "@/lib/corpus";
import { apiFetch, canUsePaid, needAccount } from "@/lib/account";
import { addNote, updateNote, type Note } from "@/lib/store";

type Field = "title" | "body" | "tags";
const WHAT: Record<Field | "all", string> = { title: "the title", body: "the note", tags: "the tags", all: "the title, note and tags" };

/** Create or edit a note: title, plain-text body, tags, and a verse-range link validated by the shared parser.
 *  Each field can be written by the AI (sparkle), or all three at once; it reads the passage and what is already typed. */
export function NoteEditor({ note, refValue, onClose, onSaved }: { note?: Note; refValue: Ref; onClose: () => void; onSaved?: (n: Note) => void }) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [tags, setTags] = useState((note?.tags ?? []).join(", "));
  const [ink, setInk] = useState(!!note?.ink);
  const [refText, setRefText] = useState(formatRef(note?.ref ?? refValue));
  const [busy, setBusy] = useState<Field | "all" | null>(null);
  const parsed = useMemo(() => parseRef(refText, (note?.ref ?? refValue).ed), [refText, note, refValue]);
  const valid = parsed.ok;

  const write = async (field: Field | "all") => {
    if (!parsed.ok || busy) return;
    if (!canUsePaid()) { needAccount("guide"); return; }
    setBusy(field);
    try {
      const passage = joinVerses(await getPassage(parsed.ref));
      const r = await apiFetch("/api/note-assist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref: formatRef(parsed.ref), passage, title, body, tags, field }) });
      const j = await r.json().catch(() => ({})) as { title?: string; body?: string; tags?: string[]; error?: string };
      if (!r.ok) {
        if (j.error === "account_required") return needAccount("guide");
        return toast(j.error === "daily_limit" ? "You’ve used today’s Study Guide allowance — it resets at midnight." : j.error === "too_fast" ? "One moment — too many requests in a minute." : "Couldn’t write that just now. Try again.");
      }
      if (j.title !== undefined && (field === "title" || field === "all")) setTitle(j.title);
      if (j.body !== undefined && (field === "body" || field === "all")) setBody(j.body);
      if (j.tags && (field === "tags" || field === "all")) setTags(j.tags.join(", "));
    } catch { toast("Couldn’t reach the Study Guide. Check your connection."); }
    finally { setBusy(null); }
  };
  const Ai = ({ field }: { field: Field }) => (
    <button type="button" className={`ne-ai${busy === field || busy === "all" ? " busy" : ""}`} onClick={() => void write(field)} disabled={!!busy || !valid}
      aria-label={`Write ${WHAT[field]} with AI`} title={`Write ${WHAT[field]} with AI`}>
      <Sparkles size={14} /><span>{busy === field ? "Writing…" : "AI"}</span>
    </button>
  );

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.ok) return;
    const t = tags.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
    const patch = { title: title.trim(), body, tags: t, ref: parsed.ref, ink: ink ? note?.ink ?? "underline" : undefined };
    if (note) {
      updateNote(note.id, patch);
      onSaved?.({ ...note, ...patch });
    } else {
      onSaved?.(addNote(patch));
    }
    onClose();
  };
  const filling = (f: Field) => busy === f || busy === "all";
  return (
    <Dialog title={note ? "Edit note" : "Add note"} center onClose={onClose}
      footer={<><button className="btn" type="button" onClick={onClose}>Cancel</button><button className="btn primary" form="note-form" type="submit" disabled={!valid || !!busy}>Save note</button></>}>
      <form id="note-form" onSubmit={save} style={{ display: "grid", gap: 14 }}>
        <div>
          <label className="lbl" htmlFor="n-ref">Passage</label>
          <input id="n-ref" className="field" value={refText} onChange={(e) => setRefText(e.target.value)} aria-invalid={!valid} aria-describedby="n-ref-msg" />
          <div id="n-ref-msg" className="tiny" aria-live="polite" style={{ marginTop: 6, color: valid ? undefined : "var(--danger)" }}>
            {parsed.ok ? <>Linked to <strong>{formatRef(parsed.ref)}</strong> ({parsed.ref.ed})</> : parsed.error}
          </div>
          {parsed.ok && <blockquote className="scripture" style={{ margin: "8px 0 0", fontSize: 16, background: "var(--surface-2)", borderRadius: 12, padding: "10px 14px", maxHeight: 130, overflow: "auto" }}><PassageText refValue={parsed.ref} max={8} /></blockquote>}
        </div>
        <button type="button" className={`ne-fill${busy === "all" ? " busy" : ""}`} onClick={() => void write("all")} disabled={!!busy || !valid}>
          <Sparkles size={16} /> {busy === "all" ? "Writing your note…" : "Fill all with AI"}
          <small>title, note and tags from this passage</small>
        </button>
        <div>
          <div className="ne-row"><label className="lbl" htmlFor="n-title">Title</label><Ai field="title" /></div>
          <input id="n-title" data-autofocus className={`field${filling("title") ? " ne-shimmer" : ""}`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A short title" />
        </div>
        <div>
          <div className="ne-row"><label className="lbl" htmlFor="n-body">Note</label><Ai field="body" /></div>
          <textarea id="n-body" className={`field${filling("body") ? " ne-shimmer" : ""}`} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What do you notice? What questions does this raise?" />
        </div>
        <div>
          <div className="ne-row"><label className="lbl" htmlFor="n-tags">Tags (comma separated)</label><Ai field="tags" /></div>
          <input id="n-tags" className={`field${filling("tags") ? " ne-shimmer" : ""}`} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="faith, abraham" />
        </div>
        <label className="ne-ink">
          <input type="checkbox" checked={ink} onChange={(e) => setInk(e.target.checked)} />
          <span className="ne-ink-box" aria-hidden><PenLine size={14} /></span>
          <span><b>Write it on the page</b><small>Show this note in the margin of the chapter, in handwriting, with the verse underlined.</small></span>
        </label>
        <p className="tiny">Notes are private. The AI buttons send the passage and what you’ve typed here to the Study Guide; otherwise notes are not shared or included in handouts unless you choose.</p>
      </form>
    </Dialog>
  );
}
