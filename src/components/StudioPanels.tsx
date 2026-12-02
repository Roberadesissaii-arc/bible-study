import { useState } from "react";
import { safeImageUrl } from "@/lib/safeUrl";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Link2, Trash2 } from "lucide-react";
import { PassageText } from "./PassageText";
import { ListenButton } from "./ListenButton";
import { charactersFor, getCharacter, portrait } from "@/content/characters";
import { Select } from "./Select";
import { cardTitle } from "./StudioCanvas";
import { toast } from "./Toast";
import { RELATIONS } from "@/content/crossrefs";
import { formatRef, parseRef, refToPath } from "@/lib/refs";
import { libraryStore, updateNote, useStore } from "@/lib/store";
import { addPersonCard, addLink, addNoteCard, crossRefsFor, followCrossRef, moveCard, paintImageCard, removeCard, removeLink, undo, updateCard, updateLink, type Card, type PromptKind, type Study } from "@/lib/studio";

const KINDS: PromptKind[] = ["Read", "Observe", "Discuss", "Reflect"];
const linkText = (study: Study, id: string) => { const c = study.cards.find((x) => x.id === id); return c ? cardTitle(c) : "card"; };

/** Connections list: readable outside the graphic, with edit/remove. */
export function Connections({ study, cardId }: { study: Study; cardId: string }) {
  const mine = study.links.filter((l) => l.from === cardId || l.to === cardId);
  const others = study.cards.filter((c) => c.id !== cardId);
  const [target, setTarget] = useState("");
  const [label, setLabel] = useState("promise");
  const [custom, setCustom] = useState("");
  const add = () => {
    if (!target) return;
    const l = addLink(study.id, { from: cardId, to: target, label: (label === "__custom" ? custom.trim() : label) || undefined, type: "personal" });
    if (l) toast("Connection added");
    setTarget(""); setCustom("");
  };
  return (
    <section className="insp-sec">
      <h3>Connections</h3>
      {mine.length === 0 && <p className="tiny">No connections yet.</p>}
      <ul className="conn-list">
        {mine.map((l) => (
          <li key={l.id}>
            <div className="conn-line"><span>{linkText(study, l.from)}</span><ArrowRight size={13} aria-hidden /><span>{linkText(study, l.to)}</span></div>
            <div className="conn-meta">
              <span className={`chip ${l.type === "published" ? "" : "accent"}`}>{l.type === "published" ? <BookOpen size={12} aria-hidden /> : <Link2 size={12} aria-hidden />}{l.type === "published" ? "Published cross-reference" : "Your connection"}</span>
            </div>
            <label className="sr-only" htmlFor={`cl-${l.id}`}>Connection label</label>
            <input id={`cl-${l.id}`} className="field sm" list="rel-list" value={l.label ?? ""} placeholder="Label (promise, fulfillment, …)" onChange={(e) => updateLink(study.id, l.id, { label: e.target.value })} />
            {l.reason && <p className="tiny" style={{ marginTop: 4 }}>{l.reason}</p>}
            <button className="btn sm danger ghost" onClick={() => { removeLink(study.id, l.id); toast("Connection removed"); }}><Trash2 size={13} /> Remove</button>
          </li>
        ))}
      </ul>
      <datalist id="rel-list">{RELATIONS.map((r) => <option key={r} value={r} />)}</datalist>
      {others.length > 0 && (
        <div className="conn-add">
          <label className="lbl" htmlFor="conn-to">Connect to…</label>
          <Select id="conn-to" label="Connect to" className="block" size="sm" placeholder="Choose a card" value={target} onChange={setTarget}
            options={others.map((c) => ({ value: c.id, label: cardTitle(c), hint: c.kind === "passage" ? "passage" : c.kind === "note" ? "note" : c.kind === "image" ? "picture" : c.kind === "person" ? "person" : "prompt" }))} />
          <label className="lbl" htmlFor="conn-label" style={{ marginTop: 8 }}>Relationship</label>
          <Select id="conn-label" label="Relationship" className="block" size="sm" value={label} onChange={setLabel}
            options={[...RELATIONS.map((r) => ({ value: r, label: r[0].toUpperCase() + r.slice(1) })), { value: "__custom", label: "Write my own…" }]} />
          {label === "__custom" && <input className="field sm" aria-label="Custom label" style={{ marginTop: 8 }} placeholder="Short note" maxLength={40} value={custom} onChange={(e) => setCustom(e.target.value)} />}
          <button className="btn sm dark" style={{ marginTop: 10 }} disabled={!target} onClick={add}>Add connection</button>
        </div>
      )}
    </section>
  );
}

export function Inspector({ study, card, linkId, onSelect, startLink, onRemoved }: {
  study: Study; card: Card | null; linkId: string | null; onSelect: (id: string | null) => void; startLink: () => void; onRemoved: () => void;
}) {
  const notes = useStore(libraryStore, (s) => s.notes);
  if (linkId) {
    const l = study.links.find((x) => x.id === linkId);
    if (l) {
      return (
        <div className="insp">
          <p className="eyebrow">{l.type === "published" ? "Published cross-reference" : "Your connection"}</p>
          <h2>{linkText(study, l.from)} → {linkText(study, l.to)}</h2>
          <label className="lbl" htmlFor="il-label" style={{ marginTop: 12 }}>Label</label>
          <input id="il-label" className="field" list="rel-list" value={l.label ?? ""} onChange={(e) => updateLink(study.id, l.id, { label: e.target.value })} placeholder="promise, fulfillment, quotation…" />
          {l.reason ? <p style={{ marginTop: 10 }}>{l.reason}</p> : null}
          <p className="tiny" style={{ marginTop: 8 }}>{l.type === "published" ? "This comes from the curated cross-reference set, written for this app. Your own connections use a dashed blue line." : "A connection you made. It is stored only on this device."}</p>
          <button className="btn danger" style={{ marginTop: 14 }} onClick={() => { removeLink(study.id, l.id); onRemoved(); toast("Connection removed"); }}><Trash2 size={15} /> Remove connection</button>
        </div>
      );
    }
  }
  if (!card) {
    return (
      <div className="insp">
        <p className="eyebrow">Study</p>
        <h2>{study.name}</h2>
        <p className="muted" style={{ marginTop: 6 }}>{study.cards.length} card{study.cards.length === 1 ? "" : "s"} · {study.links.length} connection{study.links.length === 1 ? "" : "s"}</p>
        <div className="legend">
          <div><svg width="36" height="10" aria-hidden><path d="M0 5H36" stroke="#6b6b68" strokeWidth="2.2" /></svg> Published cross-reference</div>
          <div><svg width="36" height="10" aria-hidden><path d="M0 5H36" stroke="var(--accent)" strokeWidth="2.2" strokeDasharray="5 4" /></svg> Your connection</div>
        </div>
        <p className="tiny" style={{ marginTop: 14 }}>Select a card to read its full passage, follow cross-references, or connect it to another card. Drag cards to arrange them, or use the arrow keys on a focused card.</p>
      </div>
    );
  }
  const myNotes = card.ref ? notes.filter((n) => n.ref.book === card.ref!.book && n.ref.ed === card.ref!.ed && n.ref.ch === card.ref!.ch && refsTouch(n.ref, card.ref!)) : [];
  const xrefs = card.ref ? crossRefsFor(card.ref) : [];
  const people = card.ref ? charactersFor(card.ref) : [];
  const note = card.kind === "note" ? notes.find((n) => n.id === card.noteId) : undefined;
  return (
    <div className="insp">
      <p className="eyebrow">{card.kind === "passage" ? "Passage card" : card.kind === "note" ? "Note card" : card.kind === "person" ? "Person card" : card.kind === "image" ? "Picture card" : "Prompt card"}</p>
      <h2>{cardTitle(card, note?.title)}</h2>

      {card.kind === "passage" && card.ref && (
        <>
          <div className="insp-text scripture"><PassageText refValue={card.ref} /></div>
          <div className="insp-actions">
            <Link className="btn sm primary" to={refToPath(card.ref)}>Open in Reader</Link>
            <button className="btn sm" onClick={() => { const c = addNoteCard(study.id, undefined, card.ref); onSelect(c.id); toast("Note card added — write in the inspector"); }}>Add note card</button>
          </div>
          <section className="insp-sec">
            <h3>Cross-references <span className="badge-c">Study aid · not Scripture</span></h3>
            {xrefs.length === 0 && <p className="tiny">No curated cross-references for this passage.</p>}
            {xrefs.map(({ x, other }) => {
              const linked = study.links.some((l) => l.xref === x.id);
              return (
                <div className="xref" key={x.id}>
                  <div className="row-between"><strong>{formatRef(other)}</strong><span className="chip accent">{x.relation}</span></div>
                  <p className="tiny" style={{ margin: "4px 0 8px" }}>{x.reason}</p>
                  <button className="btn sm" disabled={linked} onClick={() => { const r = followCrossRef(study.id, card.id, x, other); onSelect(r.card.id); toast(`Added ${formatRef(other)} with a published link`); }}>{linked ? "Added to canvas" : "Add & link"}</button>
                </div>
              );
            })}
          </section>
          {people.length > 0 && (
            <section className="insp-sec">
              <h3>People in this passage</h3>
              <div className="insp-people">
                {people.map((p) => {
                  const on = study.cards.some((c) => c.kind === "person" && c.personId === p.id);
                  return (
                    <button key={p.id} className="person-chip" disabled={on} onClick={() => { const c = addPersonCard(study.id, p.id); onSelect(c.id); }}>
                      <img src={portrait(p.id)} alt="" /><span>{p.name}</span><small>{on ? "on canvas" : "add"}</small>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
          {myNotes.length > 0 && (
            <section className="insp-sec">
              <h3>Your notes on this passage</h3>
              {myNotes.map((n) => {
                const on = study.cards.some((c) => c.noteId === n.id);
                return <div key={n.id} className="row-between" style={{ padding: "6px 0" }}><span>{n.title || "Untitled"}</span><button className="btn sm" disabled={on} onClick={() => { const c = addNoteCard(study.id, n.id); onSelect(c.id); }}>{on ? "On canvas" : "Add as card"}</button></div>;
              })}
            </section>
          )}
        </>
      )}

      {card.kind === "person" && (() => {
        const p = getCharacter(card.personId ?? "");
        if (!p) return <p className="tiny">This person is not in the library.</p>;
        return (
          <div className="insp-person">
            <img src={portrait(p.id)} alt="" />
            <p className="muted">{p.title}</p>
            <p>{p.bio}</p>
            <div className="insp-actions">
              <ListenButton id={`insp-${p.id}`} label="Hear their story" parts={() => [{ key: "s", text: p.story }]} />
              <Link className="btn sm" to={`/library/people/${p.id}`}>Open {p.name}</Link>
            </div>
            <p className="tiny">The story is an imagined retelling based on {p.storyFrom.map((r) => formatRef(r)).join(", ")}.</p>
          </div>
        );
      })()}

      {card.kind === "note" && (
        note ? (
          <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
            <div><label className="lbl" htmlFor="in-title">Title</label><input id="in-title" className="field" value={note.title} onChange={(e) => updateNote(note.id, { title: e.target.value })} /></div>
            <div><label className="lbl" htmlFor="in-body">Note</label><textarea id="in-body" className="field" style={{ minHeight: 160 }} value={note.body} onChange={(e) => updateNote(note.id, { body: e.target.value })} placeholder="Write your reflection…" /></div>
            <PassageLink refVal={note.ref} onChange={(r) => updateNote(note.id, { ref: r })} />
            <p className="tiny">This is one of your notes, so it also appears in Notes &amp; Saves. Saved on this device.</p>
          </div>
        ) : card.noteBody !== undefined ? (
          <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
            <div className="insp-text ui" style={{ whiteSpace: "pre-wrap" }}>{card.noteBody || <em className="muted">Empty so far.</em>}</div>
            <p className="tiny">{card.noteByName ? `${card.noteByName} wrote this note` : "Someone in this study wrote this note"}; only they can change it. It updates here when they do.</p>
          </div>
        ) : <p className="tiny">This note no longer exists. Remove the card.</p>
      )}

      {card.kind === "image" && (
        <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
          {safeImageUrl(card.src) && <img src={safeImageUrl(card.src)!} alt={card.text ?? ""} style={{ width: "100%", borderRadius: 14 }} />}
          <div><label className="lbl" htmlFor="ip-cap">Caption</label><input id="ip-cap" className="field" value={card.text ?? ""} onChange={(e) => updateCard(study.id, card.id, { text: e.target.value }, "cap:" + card.id)} /></div>
          {card.scene && <button className="btn sm" disabled={card.paint === "painting"} onClick={() => { void paintImageCard(study.id, card.id); toast("Painting a new picture…"); }}>{card.paint === "painting" ? "Painting…" : card.paint === "failed" ? "Try painting again" : "Paint it again"}</button>}
          {card.scene && <p className="tiny">Painted from: “{card.scene.slice(0, 220)}{card.scene.length > 220 ? "…" : ""}”</p>}
        </div>
      )}

      {card.kind === "prompt" && (
        <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
          <div><label className="lbl" htmlFor="ip-kind">Type</label>
            <Select id="ip-kind" label="Prompt type" className="block" value={card.promptKind ?? "Read"} onChange={(v) => updateCard(study.id, card.id, { promptKind: v as PromptKind })} options={KINDS.map((k) => ({ value: k, label: k }))} /></div>
          <div><label className="lbl" htmlFor="ip-text">Prompt</label><textarea id="ip-text" className="field" style={{ minHeight: 140 }} value={card.text ?? ""} onChange={(e) => updateCard(study.id, card.id, { text: e.target.value }, "text:" + card.id)} /></div>
          <p className="tiny">Prompts appear in the small-group handout under Read, Observe, Discuss and Reflect.</p>
        </div>
      )}

      <div className="insp-actions" style={{ marginTop: 14 }}>
        <button className="btn sm" onClick={startLink}><Link2 size={14} /> Connect to another card</button>
        <button className="btn sm danger" onClick={() => { removeCard(study.id, card.id); onSelect(null); toast(`Removed ${cardTitle(card, note?.title)}`, { label: "Undo", run: () => undo(study.id) }); }}><Trash2 size={14} /> Remove card</button>
      </div>
      <Connections study={study} cardId={card.id} />
    </div>
  );
}

function refsTouch(a: { v1?: number; v2?: number; ch2?: number }, b: { v1?: number; v2?: number; ch2?: number }) {
  const lo = (r: typeof a) => r.v1 ?? 0, hi = (r: typeof a) => (r.v1 === undefined ? 999 : (r.v2 ?? r.v1));
  return lo(a) <= hi(b) && lo(b) <= hi(a);
}

function PassageLink({ refVal, onChange }: { refVal: import("@/lib/refs").Ref; onChange: (r: import("@/lib/refs").Ref) => void }) {
  const [t, setT] = useState(formatRef(refVal));
  const p = parseRef(t, refVal.ed);
  return (
    <div>
      <label className="lbl" htmlFor="in-ref">Linked passage</label>
      <input id="in-ref" className="field" value={t} aria-invalid={!p.ok} onChange={(e) => { setT(e.target.value); const q = parseRef(e.target.value, refVal.ed); if (q.ok) onChange(q.ref); }} />
      <p className="tiny" style={{ color: p.ok ? undefined : "var(--danger)" }}>{p.ok ? `Linked to ${formatRef(p.ref)}` : p.error}</p>
    </div>
  );
}

/** Accessible alternative to the canvas: every card listed, inspectable and movable without a mouse. */
export function Outline({ study, selectedId, onSelect }: { study: Study; selectedId: string | null; onSelect: (id: string) => void }) {
  const notes = useStore(libraryStore, (s) => s.notes);
  const sorted = [...study.cards].sort((a, b) => a.y - b.y || a.x - b.x);
  if (!sorted.length) return <div className="empty" style={{ margin: 24 }}><h3>This study is empty</h3><p>Add a passage from the dock or from the Reader.</p></div>;
  return (
    <ol className="outline" aria-label={`Cards in ${study.name}`}>
      {sorted.map((c) => {
        const note = notes.find((n) => n.id === c.noteId);
        const rel = study.links.filter((l) => l.from === c.id || l.to === c.id);
        return (
          <li key={c.id} className={selectedId === c.id ? "sel" : ""}>
            <div className="o-main">
              <button className="o-title" onClick={() => onSelect(c.id)} aria-pressed={selectedId === c.id}>{cardTitle(c, note?.title)}</button>
              <span className="chip">{c.kind === "passage" ? "Passage" : c.kind === "note" ? "My note" : c.kind === "person" ? "Person" : c.kind === "image" ? "Picture" : c.promptKind}</span>
              <span className="tiny o-pos">x {c.x}, y {c.y}</span>
            </div>
            <div className="o-text">{c.kind === "passage" && c.ref ? <PassageText refValue={c.ref} max={2} showNumbers={false} /> : c.kind === "note" ? (note?.body || "") : c.kind === "person" ? (getCharacter(c.personId ?? "")?.title ?? "") : c.kind === "image" ? (safeImageUrl(c.src) ? <img src={safeImageUrl(c.src)!} alt={c.text ?? ""} style={{ maxWidth: 280, borderRadius: 12 }} /> : "Painting…") : (c.text ?? "")}</div>
            {rel.length > 0 && <ul className="o-rel">{rel.map((l) => <li key={l.id}>{l.from === c.id ? "→" : "←"} {linkText(study, l.from === c.id ? l.to : l.from)} — <strong>{l.label || "connected"}</strong> <span className="tiny">({l.type === "published" ? "published cross-reference" : "your connection"})</span></li>)}</ul>}
            <div className="o-actions" role="group" aria-label={`Move ${cardTitle(c, note?.title)}`}>
              <button className="icon-btn sm" aria-label="Move left" onClick={() => moveCard(study.id, c.id, c.x - 20, c.y)}><ArrowLeft size={14} /></button>
              <button className="icon-btn sm" aria-label="Move up" onClick={() => moveCard(study.id, c.id, c.x, c.y - 20)}><ArrowUp size={14} /></button>
              <button className="icon-btn sm" aria-label="Move down" onClick={() => moveCard(study.id, c.id, c.x, c.y + 20)}><ArrowDown size={14} /></button>
              <button className="icon-btn sm" aria-label="Move right" onClick={() => moveCard(study.id, c.id, c.x + 20, c.y)}><ArrowRight size={14} /></button>
              <button className="btn sm danger ghost" onClick={() => { removeCard(study.id, c.id); toast("Card removed", { label: "Undo", run: () => undo(study.id) }); }}><Trash2 size={13} /> Remove</button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
