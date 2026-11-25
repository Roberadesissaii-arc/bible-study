// Plans the Study Guide writes for the user. Saved on this device next to the built-in plans; each gets a cover
// painted on the server (see server/plan-images.ts) while the plan is already usable.
import { useMemo } from "react";
import { PLANS, type Plan, type Session } from "@/content/plans";
import { createStore, useStore } from "./store";
import type { Ref } from "./refs";
import { paintPicture } from "./paint";

export interface MyPlan extends Plan { custom: true; createdAt: number; scene: string; imageStatus: "painting" | "ready" | "failed"; coverCaption?: string }
export const myPlansStore = createStore<{ plans: MyPlan[] }>("myPlans", () => ({ plans: [] }), (raw) => {
  const r = raw as { plans?: MyPlan[] };
  return { plans: Array.isArray(r.plans) ? r.plans : [] };
});
export const MY_CATEGORY = "My plans";

/** every plan: the user's own first (newest first), then the built-in ones */
export const allPlans = (): Plan[] => [...[...myPlansStore.get().plans].sort((a, b) => b.createdAt - a.createdAt), ...PLANS];
export function usePlans(): Plan[] {
  const mine = useStore(myPlansStore, (s) => s.plans);
  return useMemo(() => [...[...mine].sort((a, b) => b.createdAt - a.createdAt), ...PLANS], [mine]);
}
export const findPlan = (id: string): Plan | undefined => myPlansStore.get().plans.find((p) => p.id === id) ?? PLANS.find((p) => p.id === id);
export const isMyPlan = (p: Plan | undefined): p is MyPlan => !!p && (p as MyPlan).custom === true;

const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "plan";

export function addMyPlan(p: { title: string; tagline?: string; coverCaption?: string; blurb: string; level: string; scene: string; people: string[]; sessions: { title: string; ref: Ref; objective: string; prompt: string; reflection?: string }[] }): MyPlan {
  const id = `my-${slug(p.title)}-${Date.now().toString(36)}`;
  const sessions: Session[] = p.sessions.map((s, i) => ({ id: `s${i + 1}`, ...s }));
  const plan: MyPlan = {
    id, title: p.title, subtitle: `${sessions.length} sessions${p.tagline ? ` · ${p.tagline}` : ""}`, blurb: p.blurb, level: p.level, sessions, category: MY_CATEGORY,
    people: p.people, guide: sessions[0]?.ref.book, custom: true, createdAt: Date.now(), scene: p.scene, imageStatus: "painting", coverCaption: p.coverCaption,
  };
  myPlansStore.set((s) => ({ plans: [...s.plans, plan] }));
  return plan;
}
export const updateMyPlan = (id: string, patch: Partial<MyPlan>) => myPlansStore.set((s) => ({ plans: s.plans.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
export const removeMyPlan = (id: string) => myPlansStore.set((s) => ({ plans: s.plans.filter((p) => p.id !== id) }));
export const restoreMyPlan = (p: MyPlan) => myPlansStore.set((s) => (s.plans.some((x) => x.id === p.id) ? s : { plans: [...s.plans, p] }));

/** Ask the server to paint the cover. The plan works without it; failures leave the book artwork in place. */
export async function paintCover(id: string): Promise<"ready" | "failed"> {
  const p = myPlansStore.get().plans.find((x) => x.id === id);
  if (!p) return "failed";
  updateMyPlan(id, { imageStatus: "painting" });
  const url = await paintPicture(id, p.scene);
  updateMyPlan(id, url ? { image: url, imageStatus: "ready" } : { imageStatus: "failed" });
  return url ? "ready" : "failed";
}
