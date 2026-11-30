import { useMemo, useRef, useState } from "react";
import { ChevronDown, PenLine, Sparkles, X } from "lucide-react";
import { Dialog } from "./Dialog";
import { PassageText } from "./PassageText";
import { toast } from "./Toast";
import { formatRef, parseRef, type Ref } from "@/lib/refs";
import { getPassage, joinVerses } from "@/lib/corpus";
import { apiFetch, canUsePaid, needAccount } from "@/lib/account";
import { addNote, updateNote, type Note } from "@/lib/store";

type Field = "title" | "body" | "tags";
const visibleTagLimit = 3;
const suggestions = [["all", "Draft entire note"], ["title", "Suggest a title"], ["body", "Draft note text"], ["tags", "Suggest tags"]] as const;

function cleanTags(values: string[]) {
  return [...new Set(values.map((value) => value.trim().toLowerCase()).filter(Boolean))];
}

/** Create or edit a note: title, plain-text body, tags, and a verse-range link validated by the shared parser.
 *  Each field can be written by the AI (sparkle), or all three at once; it reads the passage and what is already typed. */
export function NoteEditor({ note, refValue, onClose, onSaved }: { note?: Note; refValue: Ref; onClose: () => void; onSaved?: (n: Note) => void }) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [tags, setTags] = useState(() => cleanTags(note?.tags ?? []));
  const [tagDraft, setTagDraft] = useState("");
  const tagInput = useRef<HTMLInputElement>(null);
  const extraTagsMenu = useRef<HTMLDivElement>(null);
  const aiMenu = useRef<HTMLDivElement>(null);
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
      const r = await apiFetch("/api/note-assist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref: formatRef(parsed.ref), passage, title, body, tags: cleanTags([...tags, tagDraft]).join(", "), field }) });
      const j = await r.json().catch(() => ({})) as { title?: string; body?: string; tags?: string[]; error?: string };
      if (!r.ok) {
        if (j.error === "account_required") return needAccount("guide");
        return toast(j.error === "daily_limit" ? "You’ve used today’s Study Guide allowance — it resets at midnight." : j.error === "too_fast" ? "One moment — too many requests in a minute." : "Couldn’t write that just now. Try again.");
      }
      if (j.title !== undefined && (field === "title" || field === "all")) setTitle(j.title);
      if (j.body !== undefined && (field === "body" || field === "all")) setBody(j.body);
      if (j.tags && (field === "tags" || field === "all")) {
        setTags(cleanTags(j.tags));
        setTagDraft("");
      }
    } catch { toast("Couldn’t reach the Study Guide. Check your connection."); }
    finally { setBusy(null); }
  };
  function editTags(value: string, commit = false) {
    const parts = value.split(",");
    const draft = commit ? "" : parts.pop() ?? "";
    if (parts.length) setTags((current) => cleanTags([...current, ...parts]));
    setTagDraft(draft);
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.ok) return;
    const t = cleanTags([...tags, tagDraft]);
    const patch = { title: title.trim(), body, tags: t, ref: parsed.ref, ink: ink ? note?.ink ?? "underline" : undefined };
    if (note) {
      updateNote(note.id, patch);
      onSaved?.({ ...note, ...patch });
    } else {
      onSaved?.(addNote(patch));
    }
    onClose();
  };
  const visibleTags = tags.slice(0, visibleTagLimit);
  const extraTags = tags.slice(visibleTagLimit);
  function removeTag(tag: string) {
    setTags((current) => current.filter((item) => item !== tag));
  }

  const filling = (f: Field) => busy === f || busy === "all";
  return (
    <Dialog title={note ? "Edit note" : "Add note"} center onClose={onClose}
      footer={<><button className="btn" type="button" onClick={onClose}>Cancel</button><button className="btn primary" form="note-form" type="submit" disabled={!valid || !!busy}>Save note</button></>}>
      <form id="note-form" onSubmit={save} className="ne-form">
        <section className="ne-passage">
          <div className="ne-passage-head">
            <label className="lbl" htmlFor="n-ref">Passage</label>
            <div className="ne-assist" onKeyDown={(e) => {
              if (e.key === "Escape" && aiMenu.current?.matches(":popover-open")) e.stopPropagation();
            }}>
              <button type="button" className="btn primary sm ne-fill" popoverTarget="note-ai-options" disabled={!!busy || !valid}>
                <Sparkles size={15} /> {busy ? "Writing..." : "AI assist"} <ChevronDown size={13} />
              </button>
              <div id="note-ai-options" ref={aiMenu} popover="auto" className="ne-options">
                {suggestions.map(([field, label]) => <button type="button" key={field} onClick={() => {
                  aiMenu.current?.hidePopover();
                  void write(field);
                }}>{label}</button>)}
              </div>
            </div>
          </div>
          <input id="n-ref" className="field" value={refText} onChange={(e) => setRefText(e.target.value)} aria-invalid={!valid} aria-describedby="n-ref-msg" />
          <div id="n-ref-msg" className="tiny" aria-live="polite" style={{ marginTop: 6, color: valid ? undefined : "var(--danger)" }}>
            {parsed.ok ? <>Linked to <strong>{formatRef(parsed.ref)}</strong> ({parsed.ref.ed})</> : parsed.error}
          </div>
          {parsed.ok && <blockquote className="scripture"><PassageText refValue={parsed.ref} max={8} /></blockquote>}
        </section>

        <div>
          <div className="ne-row"><label className="lbl" htmlFor="n-title">Title</label></div>
          <input id="n-title" data-autofocus className={`field${filling("title") ? " ne-shimmer" : ""}`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A short title" />
        </div>
        <div className="ne-tag-field">
          <div className="ne-row"><label className="lbl" htmlFor="n-tags">Tags</label></div>
          <div className={`ne-tags${filling("tags") ? " ne-shimmer" : ""}`}>
            {visibleTags.map((tag) => <span className="ne-chip ne-chip-preview" key={tag}>
              <span title={tag}>{tag}</span>
              <button type="button" aria-label={`Remove ${tag} tag`} onClick={() => {
                removeTag(tag);
                tagInput.current?.focus();
              }}><X size={12} /></button>
            </span>)}
            {extraTags.length > 0 && <>
              <button type="button" className="ne-tag-count" popoverTarget="note-extra-tags"
                onKeyDown={(e) => {
                  if (e.key === "Escape" && extraTagsMenu.current?.matches(":popover-open")) e.stopPropagation();
                }} aria-label={`Show ${extraTags.length} more ${extraTags.length === 1 ? "tag" : "tags"}`}>+{extraTags.length}</button>
              <div id="note-extra-tags" ref={extraTagsMenu} popover="auto" className="ne-tag-list"
                role="group" aria-label="More tags" onKeyDown={(e) => {
                  if (e.key === "Escape") e.stopPropagation();
                }}>
                {extraTags.map((tag, index) => <span className="ne-chip" key={tag}>
                  <span>{tag}</span>
                  <button type="button" aria-label={`Remove ${tag} tag`} onClick={() => {
                    const buttons = extraTagsMenu.current?.querySelectorAll("button");
                    const next = buttons?.[index + 1] ?? buttons?.[index - 1];
                    if (next) next.focus();
                    else {
                      extraTagsMenu.current?.hidePopover();
                      tagInput.current?.focus();
                    }
                    removeTag(tag);
                  }}><X size={12} /></button>
                </span>)}
              </div>
            </>}
            <input id="n-tags" ref={tagInput} value={tagDraft} placeholder={tags.length ? "Add" : "Add a tag"} onChange={(e) => editTags(e.target.value)}
              onBlur={() => editTags(tagDraft, true)} onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); editTags(tagDraft, true); }
              }} />
          </div>
        </div>
        <div className="ne-body">
          <div className="ne-row"><label className="lbl" htmlFor="n-body">Note</label></div>
          <textarea id="n-body" className={`field${filling("body") ? " ne-shimmer" : ""}`} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What do you notice? What questions does this raise?" />
        </div>
        <label className="ne-ink">
          <input type="checkbox" role="switch" aria-labelledby="ne-ink-label" aria-describedby="ne-ink-help" checked={ink} onChange={(e) => setInk(e.target.checked)} />
          <span className="ne-ink-box" aria-hidden><PenLine size={14} /></span>
          <span><b id="ne-ink-label">Write it on the page</b><small id="ne-ink-help">Handwrite in the margin and underline the verse.</small></span>
          <span className="ne-ink-switch" aria-hidden />
        </label>
        <p className="tiny">Notes are private. AI assist sends your passage and draft to the Study Guide. You choose what to share or include in handouts.</p>
      </form>
    </Dialog>
  );
}
