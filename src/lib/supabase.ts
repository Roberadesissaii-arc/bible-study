// Supabase for the web app: sign-in (Auth), the database (Postgres, protected by row-level security) and live updates.
// The URL and the publishable key (sb_publishable_…) are public by design; row-level security protects the data.
// They come from VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local (the older anon key also works,
// as VITE_SUPABASE_ANON_KEY); without them the app runs exactly as before, saving on this device only.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { adoptSession, issuedElsewhere, sessionKeyFor } from "./sessionMove";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

/** true when the project is configured (otherwise everything stays on this device, as before) */
// __CLOUD_OFF__ (vite.config.ts): a dev server whose .env.local points at production keeps the page local (F23)
const cloudOff = typeof __CLOUD_OFF__ === "boolean" && __CLOUD_OFF__;
export const cloudEnabled = !!(url && key) && import.meta.env.MODE !== "test" && import.meta.env.MODE !== "e2e" && !cloudOff;

/** The address the app opened at, noted before the client below starts: supabase-js handles (and tidies away) error
 *  and `code` links while it starts, so the account code reads email links from this. */
export const openedAt = typeof window === "undefined" ? "" : window.location.href;

// a site whose Supabase moved keeps its visitors signed in (sessionMove.ts)
const storageKey = cloudEnabled ? sessionKeyFor(url!) : undefined;
if (storageKey && typeof window !== "undefined") {
  try {
    adoptSession(window.localStorage, storageKey);
  } catch {
    /* storage blocked: supabase-js starts without a session, as it would anyway */
  }
}

export const supabase: SupabaseClient | null = cloudEnabled
  ? createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce", ...(storageKey ? { storageKey } : {}) } })
  : null;

if (supabase && typeof window !== "undefined") {
  void supabase.auth.getSession().then(({ data }) => {
    if (issuedElsewhere(data.session?.access_token, url!)) void supabase.auth.refreshSession();
  });
}
