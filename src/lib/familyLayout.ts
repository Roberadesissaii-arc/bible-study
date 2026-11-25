// Lays out a family forest as positioned cards plus connector paths (pure, so it can be tested).
import type { TNode } from "@/content/family";

export const CARD_W = 128, CARD_H = 162, GAP = 18, COUPLE_GAP = 16, ROW = 222, FOREST_GAP = 64;

export interface PlacedCard { id: string; x: number; y: number; role: "line" | "spouse"; gap?: boolean }
export interface PlacedLine { d: string; kind: "parent" | "gap" | "marriage" }
export interface Layout { cards: PlacedCard[]; lines: PlacedLine[]; width: number; height: number }

const isCouple = (n: TNode) => n.unions.length === 1 && !!n.unions[0].spouse;
const multi = (n: TNode) => n.unions.length > 1;
const kidsW = (kids: TNode[]) => (kids.length ? kids.reduce((s, k) => s + measure(k), 0) + GAP * (kids.length - 1) : 0);
const unionW = (u: TNode["unions"][number]) => Math.max(u.spouse ? CARD_W : 0, kidsW(u.children));

function measure(n: TNode): number {
  const box = isCouple(n) ? CARD_W * 2 + COUPLE_GAP : CARD_W;
  const below = multi(n) ? n.unions.reduce((s, u) => s + unionW(u), 0) + GAP * (n.unions.length - 1) : n.unions[0] ? kidsW(n.unions[0].children) : 0;
  return Math.max(box, below);
}

export function layoutForest(roots: TNode[]): Layout {
  const cards: PlacedCard[] = [], lines: PlacedLine[] = [];
  let maxDepth = 0;
  const top = (d: number) => d * ROW;
  const busY = (childDepth: number) => top(childDepth) - (ROW - CARD_H) / 2;

  /** Draws a bus from (fromX, fromY) down to children whose centres are xs at depth d. */
  const bus = (fromX: number, fromY: number, xs: { x: number; gap?: boolean }[], d: number) => {
    if (!xs.length) return;
    const by = busY(d);
    lines.push({ d: `M${fromX},${fromY} V${by}`, kind: "parent" });
    const lo = Math.min(fromX, ...xs.map((c) => c.x)), hi = Math.max(fromX, ...xs.map((c) => c.x));
    if (hi > lo) lines.push({ d: `M${lo},${by} H${hi}`, kind: "parent" });
    for (const c of xs) lines.push({ d: `M${c.x},${by} V${top(d)}`, kind: c.gap ? "gap" : "parent" });
  };

  const placeKids = (kids: TNode[], left: number, width: number, d: number) => {
    let x = left + (width - kidsW(kids)) / 2;
    return kids.map((k) => { const w = measure(k); const cx = place(k, x, d); x += w + GAP; return { x: cx, gap: k.gap }; });
  };

  /** Places n with its subtree starting at `left`; returns the x the parent line should reach (centre of n’s own card). */
  function place(n: TNode, left: number, d: number): number {
    maxDepth = Math.max(maxDepth, d);
    const w = measure(n), cx = left + w / 2, y = top(d);
    if (isCouple(n)) {
      const u = n.unions[0];
      const px = cx - CARD_W - COUPLE_GAP / 2, sx = cx + COUPLE_GAP / 2;
      cards.push({ id: n.id, x: px, y, role: "line", gap: n.gap }, { id: u.spouse!, x: sx, y, role: "spouse" });
      lines.push({ d: `M${px + CARD_W - 18},${y + 42} H${sx + 18}`, kind: "marriage" });
      bus(cx, y + 42, placeKids(u.children, left, w, d + 1), d + 1);
      return px + CARD_W / 2;
    }
    cards.push({ id: n.id, x: cx - CARD_W / 2, y, role: "line", gap: n.gap });
    if (multi(n)) {
      const total = n.unions.reduce((s, u) => s + unionW(u), 0) + GAP * (n.unions.length - 1);
      let x = left + (w - total) / 2;
      const heads: { x: number }[] = [];
      for (const u of n.unions) {
        const uw = unionW(u), ux = x + uw / 2;
        maxDepth = Math.max(maxDepth, d + 1);
        if (u.spouse) {
          cards.push({ id: u.spouse, x: ux - CARD_W / 2, y: top(d + 1), role: "spouse" });
          bus(ux, top(d + 1) + CARD_H, placeKids(u.children, x, uw, d + 2), d + 2);
        } else {
          const ks = placeKids(u.children, x, uw, d + 2);
          if (ks.length) { lines.push({ d: `M${ux},${top(d + 1)} V${top(d + 1) + CARD_H}`, kind: "parent" }); bus(ux, top(d + 1) + CARD_H, ks, d + 2); }
        }
        heads.push({ x: ux });
        x += uw + GAP;
      }
      bus(cx, y + CARD_H, heads, d + 1);
    } else if (n.unions[0]) {
      bus(cx, y + CARD_H, placeKids(n.unions[0].children, left, w, d + 1), d + 1);
    }
    return cx;
  }

  let x = 0;
  roots.forEach((r, i) => { if (i) x += FOREST_GAP; place(r, x, 0); x += measure(r); });
  return { cards, lines, width: x, height: top(maxDepth) + CARD_H };
}
