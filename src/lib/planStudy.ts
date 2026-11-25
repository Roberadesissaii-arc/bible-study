// A study plan laid out on the Study Studio canvas, so it can be studied there: the cover picture first, then one
// column per session (the passage, its question, its reflection), with an arrow from each session to the next.
// Built once per plan; opening it again reopens the same study (with any notes and moves the user made).
import { coverSrc } from "@/components/BookCover";
import type { Plan } from "@/content/plans";
import { uid } from "./store";
import { CARD_W, liveStudies, newStudy, openStudy, studioStore, type Card, type Link, type Study } from "./studio";

const COL = CARD_W + 70, PER_ROW = 5, ROW_H = 760;

export function planStudyFor(planId: string): Study | undefined {
  return liveStudies(studioStore.get()).find((s) => s.template === `plan:${planId}`);
}

/** Opens (or builds) the study for a plan. Returns it, whether it already existed, and each session's passage card. */
export function openPlanInStudio(plan: Plan): { study: Study; existed: boolean; sessionCard: Record<string, string> } {
  const have = planStudyFor(plan.id);
  if (have) {
    openStudy(have.id);
    const sessionCard: Record<string, string> = {};
    for (const s of plan.sessions) { const c = have.cards.find((x) => x.kind === "passage" && x.text === `session:${s.id}`); if (c) sessionCard[s.id] = c.id; }
    return { study: have, existed: true, sessionCard };
  }
  const cards: Card[] = [], links: Link[] = [], sessionCard: Record<string, string> = {};
  const link = (from: string, to: string, label: string) => links.push({ id: uid("link"), from, to, label, type: "personal", reason: `From the plan “${plan.title}”.` });
  const cover = plan.image ?? coverSrc(plan.guide ?? plan.sessions[0].ref.book) ?? undefined;
  const coverId = uid("card");
  cards.push({ id: coverId, kind: "image", x: 80, y: 80, w: CARD_W, src: cover, text: `${plan.title} — ${plan.sessions.length} sessions` });
  let prev = coverId;
  plan.sessions.forEach((s, i) => {
    const col = i % PER_ROW, row = Math.floor(i / PER_ROW);
    const x = 80 + COL * (col + 1), y = 80 + ROW_H * row;
    const pid = uid("card"), qid = uid("card");
    // `text` on a passage card is never shown; it records which session the card belongs to
    cards.push({ id: pid, kind: "passage", x, y, w: CARD_W, ref: s.ref, text: `session:${s.id}` });
    cards.push({ id: qid, kind: "prompt", x, y: y + 300, w: CARD_W, promptKind: "Observe", text: `Session ${i + 1} · ${s.title}\n${s.prompt}` });
    link(pid, qid, "question");
    if (s.reflection) { const rid = uid("card"); cards.push({ id: rid, kind: "prompt", x, y: y + 500, w: CARD_W, promptKind: "Reflect", text: s.reflection }); link(qid, rid, "then reflect"); }
    link(prev, pid, i === 0 ? "start here" : `session ${i + 1}`);
    prev = pid;
    sessionCard[s.id] = pid;
  });
  const study = newStudy(plan.title, { template: `plan:${plan.id}`, cards, links });
  return { study, existed: false, sessionCard };
}
