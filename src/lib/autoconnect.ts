// Auto-connect: finds links between the cards on a study that the app can justify, and adds them in one undoable step.
//  person ↔ person   – family (parent, child, spouse, sibling, relative) or a “connected people” link from their profile
//  person ↔ passage  – the person speaks in it, it is one of their passages, or their name appears in the text
//  passage ↔ passage – a curated cross-reference (added as a published link), or the same chapter
import { getCharacter } from "@/content/characters";
import { XREFS } from "@/content/crossrefs";
import { relativesOf } from "@/content/family";
import { namesFor, splitNames } from "@/content/names";
import { getProfile } from "@/content/profiles";
import { getPassage } from "./corpus";
import { overlaps, type Ref } from "./refs";
import { edit, studioStore, type Card, type Link } from "./studio";
import { uid } from "./store";

export type Suggestion = Omit<Link, "id">;
const first = (id: string) => (getCharacter(id)?.name ?? id).replace(/^King /, "");

function personPerson(a: string, b: string): Suggestion | null {
  const r = relativesOf(a);
  const hit = (list: { id: string }[]) => list.some((x) => x.id === b);
  const label =
    hit(r.spouses) ? "married" :
    hit(r.children) ? `${first(a)} → child` :
    hit(r.parents) ? `${first(b)} → child` :
    hit(r.siblings) ? "siblings" :
    r.kin.find((k) => k.id === b)?.label ??
    ((getProfile(a)?.related ?? []).includes(b) || (getProfile(b)?.related ?? []).includes(a) ? "connected" : null);
  return label ? { from: a, to: b, label, type: "personal", reason: "Suggested by auto-connect from the people’s family and profile." } : null;
}

async function personPassage(id: string, ref: Ref): Promise<string | null> {
  const c = getCharacter(id);
  if (!c) return null;
  if (c.speaks.some((s) => overlaps(s.ref, ref))) return `${first(id)} speaks`;
  const own = [...c.keyRefs.map((k) => k.ref), ...c.storyFrom, ...(getProfile(id)?.life.map((l) => l.ref) ?? [])];
  if (own.some((r) => overlaps(r, ref))) return `${first(id)}’s story`;
  try {
    const verses = await getPassage(ref);
    const m = namesFor(ref.book, ref.ch);
    if (verses.some((v) => splitNames(v.text, m).some((x) => typeof x !== "string" && x.id === id))) return `names ${first(id)}`;
  } catch { /* passage not loaded */ }
  return null;
}

function passagePassage(a: Ref, b: Ref): Suggestion | null {
  const x = XREFS.find((x) => x.a.ed === a.ed && ((overlaps(x.a, a) && overlaps(x.b, b)) || (overlaps(x.a, b) && overlaps(x.b, a))));
  if (x) return { from: "", to: "", label: x.relation, type: "published", reason: x.reason, xref: x.id };
  if (a.book === b.book && a.ch === b.ch) return { from: "", to: "", label: "same chapter", type: "personal", reason: "Suggested by auto-connect: both passages are in the same chapter." };
  return null;
}

/** Works out the links to add (without adding them). */
export async function suggestLinks(cards: Card[], links: Link[]): Promise<Suggestion[]> {
  const has = (a: string, b: string) => links.some((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a));
  const out: Suggestion[] = [];
  for (let i = 0; i < cards.length; i++) for (let k = i + 1; k < cards.length; k++) {
    const a = cards[i], b = cards[k];
    if (has(a.id, b.id)) continue;
    if (a.kind === "person" && b.kind === "person" && a.personId && b.personId) {
      const s = personPerson(a.personId, b.personId);
      if (s) out.push({ ...s, from: a.id, to: b.id });
    } else if ((a.kind === "person" && b.kind === "passage") || (a.kind === "passage" && b.kind === "person")) {
      const p = a.kind === "person" ? a : b, q = a.kind === "person" ? b : a;
      if (!p.personId || !q.ref) continue;
      const label = await personPassage(p.personId, q.ref);
      if (label) out.push({ from: p.id, to: q.id, label, type: "personal", reason: "Suggested by auto-connect from the person’s passages and the text." });
    } else if (a.kind === "passage" && b.kind === "passage" && a.ref && b.ref) {
      const s = passagePassage(a.ref, b.ref);
      if (s) out.push({ ...s, from: a.id, to: b.id });
    }
  }
  return out;
}

/** Adds every suggested link to the study as one undoable step. Returns how many were added. */
export async function autoConnect(studyId: string): Promise<number> {
  const study = studioStore.get().studies.find((s) => s.id === studyId);
  if (!study) return 0;
  const found = await suggestLinks(study.cards, study.links);
  if (found.length) edit(studyId, (d) => ({ ...d, links: [...d.links, ...found.map((l) => ({ ...l, id: uid("link") }))] }));
  return found.length;
}
