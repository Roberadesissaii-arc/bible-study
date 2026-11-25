// A person's family as an arrow diagram (parents → person and siblings → spouses → children), built only from the
// app's family data, so a family question always gets the same clear tree in the Study Guide chat.
import { CHILDREN, MARRIAGES, familyName, pictureOf } from "@/content/family";

export interface DNode { id: string; label: string; person?: string; row?: number }
export interface DEdge { from: string; to: string; label?: string }

const MAX_SIBLINGS = 2, MAX_CHILDREN = 4, MAX_SPOUSES = 4;

export function familyDiagram(id: string): { nodes: DNode[]; edges: DEdge[] } {
  const nodes: DNode[] = [], edges: DEdge[] = [], seen = new Set<string>();
  const add = (pid: string, row: number) => { if (seen.has(pid)) return false; seen.add(pid); nodes.push({ id: pid, label: familyName(pid), person: pictureOf(pid) ? pid : undefined, row }); return true; };
  const edge = (from: string, to: string, label: string) => { if (!edges.some((e) => e.from === from && e.to === to)) edges.push({ from, to, label }); };

  // parents
  const asChild = CHILDREN.filter((c) => c.child === id);
  const father = asChild.find((c) => c.father)?.father, mother = asChild.find((c) => c.mother)?.mother;
  const hasParents = !!(father || mother);
  const top = hasParents ? 1 : 0;
  if (father) add(father, 0);
  if (mother) add(mother, 0);

  // the person, with brothers and sisters from the same father (or mother) on either side
  const sibs = CHILDREN.filter((c) => c.child !== id && ((father && c.father === father) || (!father && mother && c.mother === mother))).slice(0, MAX_SIBLINGS);
  const half = Math.ceil(sibs.length / 2);
  sibs.slice(0, half).forEach((s) => add(s.child, top));
  add(id, top);
  sibs.slice(half).forEach((s) => add(s.child, top));
  for (const p of [father, mother]) if (p) for (const c of [id, ...sibs.map((s) => s.child)]) if (CHILDREN.some((x) => x.child === c && (x.father === p || x.mother === p))) edge(p, c, p === mother && !father ? "mother of" : p === mother ? "mother of" : "father of");
  // when both parents are known, one arrow per child is enough (from the father); keep the mother's only for the person
  if (father && mother) for (let i = edges.length - 1; i >= 0; i--) if (edges[i].from === mother && edges[i].to !== id) edges.splice(i, 1);
  if (father && mother) { edge(father, mother, "married"); }

  // spouses, then children (each from their mother when she is shown, otherwise from the person)
  const spouses = MARRIAGES.filter((m) => m.a === id || m.b === id).map((m) => (m.a === id ? m.b : m.a)).slice(0, MAX_SPOUSES);
  spouses.forEach((s) => { add(s, top + 1); edge(id, s, "married"); });
  // too many children to draw: take them evenly from each mother (so Jacob's tree shows Joseph and Benjamin too)
  const allKids = CHILDREN.filter((c) => c.father === id || c.mother === id);
  const byOther = new Map<string, typeof allKids>();
  for (const k of allKids) { const o = (k.mother === id ? k.father : k.mother) ?? ""; byOther.set(o, [...(byOther.get(o) ?? []), k]); }
  const kids: typeof allKids = [];
  for (let i = 0; kids.length < Math.min(MAX_CHILDREN, allKids.length); i++) for (const list of byOther.values()) if (list[i] && kids.length < MAX_CHILDREN) kids.push(list[i]);
  const kidRow = top + (spouses.length ? 2 : 1);
  // children in the order of their mothers, so arrows do not cross
  kids.sort((a, b) => spouses.indexOf((a.mother === id ? a.father : a.mother) ?? "") - spouses.indexOf((b.mother === id ? b.father : b.mother) ?? ""));
  for (const k of kids) {
    add(k.child, kidRow);
    const other = k.mother === id ? k.father : k.mother;
    if (other && spouses.includes(other)) edge(other, k.child, other === k.mother ? "mother of" : "father of");
    else edge(id, k.child, k.mother === id ? "mother of" : k.gap ? "ancestor of" : "father of");
  }
  return { nodes, edges };
}
