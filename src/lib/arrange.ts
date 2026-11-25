// Tidy layout for a study the Study Guide builds: people as a family tree (one generation per row, spouses side by
// side, children under their parents), passages in rows underneath (each under the people it is linked to), and
// prompts and notes in a column on the right. One undoable step; the view is reset so the Studio opens fitted.
import { CHILDREN, MARRIAGES } from "@/content/family";
import { CARD_W, edit, setView, studioStore, type Card } from "./studio";

const GAP_X = 70, COL = CARD_W + GAP_X, ROW = 360, PASSAGE_ROW = 330, PROMPT_ROW = 250, MAX_PER_ROW = 5;

/** generation of each person card: parents above children, spouses on the same row */
function generations(people: Card[]): Map<string, number> {
  const ids = new Set(people.map((c) => c.personId!));
  const gen = new Map<string, number>([...ids].map((id) => [id, 0]));
  for (let pass = 0; pass < 24; pass++) {
    let changed = false;
    for (const c of CHILDREN) for (const p of [c.father, c.mother]) {
      if (!p || !ids.has(p) || !ids.has(c.child)) continue;
      const want = gen.get(p)! + 1;
      if (gen.get(c.child)! < want) { gen.set(c.child, want); changed = true; }
    }
    for (const m of MARRIAGES) {
      if (!ids.has(m.a) || !ids.has(m.b)) continue;
      const g = Math.max(gen.get(m.a)!, gen.get(m.b)!);
      if (gen.get(m.a) !== g || gen.get(m.b) !== g) { gen.set(m.a, g); gen.set(m.b, g); changed = true; }
    }
    if (!changed) break;
  }
  return gen;
}
const married = (a: string, b: string) => MARRIAGES.some((m) => (m.a === a && m.b === b) || (m.a === b && m.b === a));
const parentOf = (p: string, c: string) => CHILDREN.some((x) => x.child === c && (x.father === p || x.mother === p));

export function arrangeStudy(studyId: string) {
  const study = studioStore.get().studies.find((s) => s.id === studyId);
  if (!study || !study.cards.length) return;
  const pos = new Map<string, { x: number; y: number }>();
  const people = study.cards.filter((c) => c.kind === "person" && c.personId);
  const byPerson = new Map(people.map((c) => [c.personId!, c]));
  const linked = (a: string, b: string) => study.links.some((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a));

  // 1. people, one row per generation
  const gen = generations(people);
  const rows: string[][] = [];
  for (const c of people) (rows[gen.get(c.personId!)!] ??= []).push(c.personId!);
  const packed = rows.filter((r) => r?.length);
  const xOf = new Map<string, number>();
  packed.forEach((row, l) => {
    // order under the parents above, then pull each spouse next to their partner
    const above = l ? packed[l - 1] : [];
    const key = (id: string) => { const ps = above.filter((p) => parentOf(p, id)).map((p) => xOf.get(p)!); return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 1e6 + row.indexOf(id); };
    const sorted = [...row].sort((a, b) => key(a) - key(b));
    const out: string[] = [];
    for (const id of sorted) {
      if (out.includes(id)) continue;
      out.push(id);
      for (const s of sorted) if (!out.includes(s) && married(id, s) && key(s) >= 1e6) out.push(s);
    }
    out.forEach((id, i) => xOf.set(id, i));
  });
  // a generation wider than MAX_PER_ROW wraps onto a second line (e.g. David and his wives)
  const widest = Math.max(1, ...packed.map((r) => Math.min(r.length, MAX_PER_ROW)));
  let y = 0;
  packed.forEach((row) => {
    const order = [...row].sort((a, b) => xOf.get(a)! - xOf.get(b)!);
    for (let i = 0; i < order.length; i += MAX_PER_ROW) {
      const line = order.slice(i, i + MAX_PER_ROW);
      const off = ((widest - line.length) * COL) / 2;
      line.forEach((id, k) => { pos.set(byPerson.get(id)!.id, { x: off + k * COL, y }); xOf.set(id, off + k * COL); });
      y += ROW;
    }
  });

  // 2. passages under the cards they are linked to (average x), in rows of up to MAX_PER_ROW
  const passages = study.cards.filter((c) => c.kind === "passage");
  const placed = [...pos.entries()];
  const near = (c: Card) => { const xs = placed.filter(([id]) => linked(id, c.id)).map(([, p]) => p.x); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : Infinity; };
  const sortedP = passages.map((c, i) => ({ c, k: near(c), i })).sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.c);
  const perRow = Math.max(Math.min(MAX_PER_ROW, sortedP.length), Math.min(widest, MAX_PER_ROW));
  for (let i = 0; i < sortedP.length; i += perRow) {
    const chunk = sortedP.slice(i, i + perRow);
    const off = ((Math.max(widest, perRow) - chunk.length) * COL) / 2;
    chunk.forEach((c, k) => pos.set(c.id, { x: off + k * COL, y }));
    y += PASSAGE_ROW;
  }

  // 3. prompts and notes in a column on the right
  const right = Math.max(widest, perRow) * COL + GAP_X;
  study.cards.filter((c) => c.kind === "prompt" || c.kind === "note").forEach((c, i) => pos.set(c.id, { x: right, y: i * PROMPT_ROW }));

  edit(studyId, (d) => ({ ...d, cards: d.cards.map((c) => { const p = pos.get(c.id); return p ? { ...c, x: Math.round(p.x + 80), y: Math.round(p.y + 80) } : c; }) }));
  setView(studyId, { x: 60, y: 60, k: 1 });
}
/** ask an open Studio to fit the canvas to the screen */
export const fitStudio = () => { if (typeof window !== "undefined") window.dispatchEvent(new Event("bible:studio-fit")); };

/** Keep a guide-built canvas readable: marriages; each child joined to their mother when she is on the canvas
 *  (otherwise their father); each passage joined only to the one person it is most about; no sibling or
 *  "connected" lines between people already joined by family. Published cross-references stay. */
export function pruneLinks(studyId: string) {
  const study = studioStore.get().studies.find((s) => s.id === studyId);
  if (!study) return;
  const card = new Map(study.cards.map((c) => [c.id, c]));
  const onCanvas = new Set(study.cards.filter((c) => c.personId).map((c) => c.personId!));
  const pid = (id: string) => card.get(id)?.personId;
  const rank = (label = "") => (/story/.test(label) ? 0 : /speaks/.test(label) ? 1 : /^names/.test(label) ? 2 : 3);
  const keep = new Set<string>();
  const forPassage = new Map<string, { id: string; r: number; person: string }[]>();
  for (const l of study.links) {
    const a = card.get(l.from), b = card.get(l.to);
    if (!a || !b) continue;
    if (l.type === "published") { keep.add(l.id); continue; }
    if (a.kind === "person" && b.kind === "person") {
      const x = pid(l.from)!, y = pid(l.to)!;
      if (married(x, y)) { keep.add(l.id); continue; }
      const [parent, child] = parentOf(x, y) ? [x, y] : parentOf(y, x) ? [y, x] : [null, null];
      if (!parent || !child) continue;
      const link = CHILDREN.find((c) => c.child === child && (c.father === parent || c.mother === parent))!;
      const mother = link.mother && onCanvas.has(link.mother) ? link.mother : null;
      if (mother ? parent === mother : true) keep.add(l.id);
      continue;
    }
    const passage = a.kind === "passage" ? a : b.kind === "passage" ? b : null, other = passage === a ? b : a;
    if (passage && other.kind === "person") {
      const list = forPassage.get(passage.id) ?? [];
      list.push({ id: l.id, r: rank(l.label), person: other.id });
      forPassage.set(passage.id, list);
      continue;
    }
    keep.add(l.id);
  }
  // each passage to its best person; on a tie, to someone who has no passage yet (so one person doesn't take them all)
  const taken = new Map<string, number>();
  for (const list of forPassage.values()) {
    const best = Math.min(...list.map((x) => x.r));
    const pick = list.filter((x) => x.r === best).sort((a, b) => (taken.get(a.person) ?? 0) - (taken.get(b.person) ?? 0))[0];
    keep.add(pick.id); taken.set(pick.person, (taken.get(pick.person) ?? 0) + 1);
  }
  edit(studyId, (d) => ({ ...d, links: d.links.filter((l) => keep.has(l.id)) }));
}
