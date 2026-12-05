// Public view counts for teachings: how many distinct people (guest or signed-in) have played one, shown with an eye on
// its card. Counts live in Supabase (`teaching_views` / `record_teaching_view`, 20261209000000_teaching_views.sql);
// without the cloud, or before that migration, they stay at 0. Built like the study-plan counts (planViews.ts).
import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "./supabase";
import { whenUid } from "./planViews";

let cache: Record<string, number> = {};
let loaded = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

async function load() {
  if (!supabase || loaded) return;
  loaded = true;
  const { data, error } = await supabase.from("teaching_views").select("teaching_id, views");
  if (error || !data) { loaded = false; return; }
  cache = Object.fromEntries(data.map((r) => [r.teaching_id as string, Number(r.views) || 0]));
  emit();
}

/** every teaching's count (0 until known), loaded once and kept current as people play */
export function useTeachingViews(): Record<string, number> {
  useEffect(() => { void load(); }, []);
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => cache, () => cache);
}

const sent = new Set<string>();
/** Count this person once for the teaching (the database ignores a second count from the same person). */
export async function recordTeachingView(id: string) {
  if (!supabase || sent.has(id) || !/^[a-z0-9][a-z0-9-]{0,78}$/.test(id)) return;
  sent.add(id);
  if (!(await whenUid())) { sent.delete(id); return; }
  const { data, error } = await supabase.rpc("record_teaching_view", { p_teaching: id });
  if (error || data == null) return;
  cache = { ...cache, [id]: Number(data) || 0 };
  emit();
}
