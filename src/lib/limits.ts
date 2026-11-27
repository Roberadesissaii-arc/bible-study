// The person's plan, limits and today's use (from the database's my_usage()), for the account menu and the gates.
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { useAccount } from "./account";

export interface MyUsage {
  plan: string; plan_name: string; role: "user" | "admin"; guest: boolean;
  limits: { guide: number; voice_chars: number; pictures: number };
  used: { guide: number; voice_chars: number; pictures: number };
  /** true on the dev server: `used` is this computer's own count (nothing is limited there), not the database's */
  local?: boolean;
}

export async function fetchMyUsage(): Promise<MyUsage | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("my_usage");
  if (error) return null;
  const u = data as MyUsage;
  // the dev server counts use on this computer, not in the database, so its own count is the true one here
  if (import.meta.env.DEV) {
    try {
      const r = await fetch("/api/usage-local");
      if (r.ok) return { ...u, used: (await r.json()) as MyUsage["used"], local: true };
    } catch { /* keep the database's numbers */ }
  }
  return u;
}

/** Today's usage, refreshed whenever `active` turns true (e.g. when the account menu opens) and when the account changes. */
export function useMyUsage(active = true) {
  const acc = useAccount();
  const [u, setU] = useState<MyUsage | null>(null);
  useEffect(() => {
    if (!active || !acc.uid) return;
    let live = true;
    void fetchMyUsage().then((x) => { if (live) setU(x); });
    return () => { live = false; };
  }, [active, acc.uid, acc.status]);
  return u;
}
