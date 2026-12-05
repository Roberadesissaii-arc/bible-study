// Public view counts for study plans: how many distinct people (guest or signed-in) have opened a plan.
// Counts live in Supabase (`plan_views` / `record_plan_view`). Without the cloud they stay at 0.
import { getAccount, subscribeAccount } from "./account";
import { supabase } from "./supabase";

let cache: Record<string, number> = {};

export function formatViews(n: number): string {
  if (n < 1000) return String(n);
  if (n < 10_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  if (n < 1_000_000) return `${Math.round(n / 1000)}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
}

/** the signed-in (or guest) account id, waiting up to 8 s for a first sign-in to finish */
export async function whenUid(): Promise<string | null> {
  if (!supabase) return null;
  const now = getAccount();
  if (now.uid) return now.uid;
  if (now.status !== "loading") return null;
  return new Promise((resolve) => {
    const t = window.setTimeout(() => { off(); resolve(getAccount().uid); }, 8000);
    const off = subscribeAccount(() => {
      if (getAccount().status === "loading") return;
      window.clearTimeout(t); off(); resolve(getAccount().uid);
    });
  });
}

export async function loadPlanViews(): Promise<Record<string, number>> {
  if (!supabase) return cache;
  const { data, error } = await supabase.from("plan_views").select("plan_id, views");
  if (error || !data) return cache;
  cache = Object.fromEntries(data.map((r) => [r.plan_id as string, Number(r.views) || 0]));
  return cache;
}

/** Count this person once for the plan. Returns the (possibly unchanged) total, or null if it could not be recorded. */
export async function recordPlanView(planId: string): Promise<number | null> {
  // a personal plan's id carries its title, and the counts are public: never send those (the database refuses them too)
  if (!supabase || !/^[a-z0-9][a-z0-9-]{0,78}$/.test(planId) || planId.startsWith("my-")) return cache[planId] ?? null;
  if (!(await whenUid())) return cache[planId] ?? null;
  const { data, error } = await supabase.rpc("record_plan_view", { p_plan: planId });
  if (error || data == null) return cache[planId] ?? null;
  const n = Number(data) || 0;
  cache = { ...cache, [planId]: n };
  return n;
}
