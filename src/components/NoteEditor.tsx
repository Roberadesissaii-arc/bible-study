import { useMemo, useState } from "react";
import { Dialog } from "./Dialog";
import { PassageText } from "./PassageText";
import { formatRef, parseRef, type Ref } from "@/lib/refs";
import { addNote, updateNote, type Note } from "@/lib/store";

/** Create or edit a note: title, plain-text body, tags, and a verse-range link validated by the shared parser. */
export function NoteEditor({ note, refValue, onClose, onSaved }: { note?: Note; refValue: Ref; onClose: () => void; onSaved?: (n: Note) => void }) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [tags, setTags] = useState((note?.tags ?? []).join(", "));
  const [refText, setRefText] = useState(formatRef(note?.ref ?? refValue));
  const parsed = useMemo(() => parseRef(refText, (note?.ref ?? refValue).ed), [refText, note, refValue]);
  const valid = parsed.ok;
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.ok) return;
    const t = tags.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (note) {
      updateNote(note.id, { title: title.trim(), body, tags: t, ref: parsed.ref });
      onSaved?.({ ...note, title: title.trim(), body, tags: t, ref: parsed.ref });
    } else {
      onSaved?.(addNote({ title: title.trim(), body, tags: t, ref: parsed.ref }));
    }
    onClose();
  };
  return (
    <Dialog title={note ? "Edit note" : "Add note"} center onClose={onClose}
      footer={<><button className="btn" type="button" onClick={onClose}>Cancel</button><button className="btn primary" form="note-form" type="submit" disabled={!valid}>Save note</button></>}>
      <form id="note-form" onSubmit={save} style={{ display: "grid", gap: 14 }}>
        <div>
          <label className="lbl" htmlFor="n-ref">Passage</label>
          <input id="n-ref" className="field" value={refText} onChange={(e) => setRefText(e.target.value)} aria-invalid={!valid} aria-describedby="n-ref-msg" />
          <div id="n-ref-msg" className="tiny" aria-live="polite" style={{ marginTop: 6, color: valid ? undefined : "var(--danger)" }}>
            {parsed.ok ? <>Linked to <strong>{formatRef(parsed.ref)}</strong> ({parsed.ref.ed})</> : parsed.error}
          </div>
          {parsed.ok && <blockquote className="scripture" style={{ margin: "8px 0 0", fontSize: 16, background: "var(--surface-2)", borderRadius: 12, padding: "10px 14px", maxHeight: 130, overflow: "auto" }}><PassageText refValue={parsed.ref} max={8} /></blockquote>}
        </div>
        <div>
          <label className="lbl" htmlFor="n-title">Title</label>
          <input id="n-title" data-autofocus className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A short title" />
        </div>
        <div>
          <label className="lbl" htmlFor="n-body">Note</label>
          <textarea id="n-body" className="field" value={body} onChange={(e) => setBody(e.target.value)} placeholder="What do you notice? What questions does this raise?" />
        </div>
        <div>
          <label className="lbl" htmlFor="n-tags">Tags (comma separated)</label>
          <input id="n-tags" className="field" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="faith, abraham" />
        </div>
        <p className="tiny">Saved on this device. Notes are private and are not shared with the Study Guide or included in handouts unless you choose.</p>
      </form>
    </Dialog>
  );
}
