// Keeping people signed in when the site's Supabase moves (managed Supabase → the self-hosted install, docs/ops/
// SELF_HOST_MIGRATION.md). The accounts, sessions and refresh tokens move with the database; the browser side needs two
// things more:
//  1. supabase-js saves the session under a key made from the Supabase address (sb-<first label>-auth-token), so a new
//     address would find nothing and everyone would be signed out (guests would become new, empty guests). A managed
//     project (*.supabase.co) keeps supabase-js's own key, exactly as before; any other address uses one stable key and,
//     the first time, takes over the one session an earlier address saved (copied, not moved).
//  2. The access token that session holds was signed by the old server, which the new one can't check. When its issuer
//     isn't this address, the session is refreshed once with its refresh token.

export const SITE_SESSION_KEY = "bible-ever-auth-token";
const SAVED = /^sb-[a-z0-9-]+-auth-token$/;

/** the storage key to give supabase-js: undefined (its own default) for a managed project */
export function sessionKeyFor(url: string): string | undefined {
  try {
    return new URL(url).hostname.endsWith(".supabase.co") ? undefined : SITE_SESSION_KEY;
  } catch {
    return undefined;
  }
}

/** copies the one session another Supabase address saved to `key`, when `key` has none; true when it did */
export function adoptSession(storage: Pick<Storage, "getItem" | "setItem" | "key" | "length">, key: string): boolean {
  if (storage.getItem(key)) return false;
  const found: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && k !== key && SAVED.test(k)) found.push(k);
  }
  if (found.length !== 1) return false; // none, or several and no way to tell which is this site's
  const value = storage.getItem(found[0]);
  if (!value) return false;
  storage.setItem(key, value);
  return true;
}

/** true when the access token was issued by another host than this Supabase address */
export function issuedElsewhere(accessToken: string | undefined, url: string): boolean {
  if (!accessToken) return false;
  try {
    const part = accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const iss = (JSON.parse(atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), "="))) as { iss?: unknown }).iss;
    return typeof iss === "string" && new URL(iss).host !== new URL(url).host;
  } catch {
    return false;
  }
}
