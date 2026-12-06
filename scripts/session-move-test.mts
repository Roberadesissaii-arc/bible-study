// The browser side of moving the site's Supabase (docs/ops/SELF_HOST_MIGRATION.md §2), with the real supabase-js and the
// app's helpers (src/lib/sessionMove.ts), against a LOCAL install: a synthetic account, saved the way the old site saved
// it, must come back as the same account on the new address without signing in. Prints checks only.
//   node scripts/session-move-test.mts http://127.0.0.1:<port> <anon key> <the install's PUBLIC_URL>
import { createClient } from "@supabase/supabase-js";
import { adoptSession, issuedElsewhere, sessionKeyFor, SITE_SESSION_KEY } from "../src/lib/sessionMove.ts";
const [URL_, anon, publicUrl] = process.argv.slice(2);
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(URL_ ?? "") || !anon || !publicUrl) {
  console.error("usage: session-move-test.mts http://127.0.0.1:<port> <anon key> <PUBLIC_URL>  (a local install only)");
  process.exit(2);
}
const OLD_KEY = "sb-rwqnvpbenzdpctawafhk-auth-token", OLD_ISS = "https://rwqnvpbenzdpctawafhk.supabase.co/auth/v1";
let fail = 0, runs = 0; const t = (ok: boolean, m: string) => { runs++; if (!ok) fail = 1; console.log(`  ${ok ? "ok  " : "FAIL"}  ${m}`); };
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const mem = new Map<string, string>();
const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size; } };

// 1. an account on the "new" server, signed in once to get a real refresh token
const email = `move-${Date.now()}@example.test`, password = "Move-" + Math.random().toString(36).slice(2);
const setup = createClient(URL_, anon, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: su, error: e1 } = await setup.auth.signUp({ email, password });
t(!e1 && !!su.session, "synthetic account signed up");
const s = su.session!;
// 2. what the old site saved: the same session under the managed project's key, with an access token the old host issued
const now = Math.floor(Date.now() / 1000);
const oldToken = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ iss: OLD_ISS, sub: s.user.id, role: "authenticated", exp: now + 3000, aud: "authenticated" })}.signed-by-the-old-server`;
mem.set(OLD_KEY, JSON.stringify({ ...s, access_token: oldToken, expires_at: now + 3000 }));
const rest = (tok: string) => fetch(`${URL_}/rest/v1/user_state?select=user_id`, { headers: { apikey: anon, Authorization: `Bearer ${tok}` } }).then((r) => r.status);
t((await rest(oldToken)) === 401, "the old site's access token is refused by the new server (why the refresh is needed)");

// 3. the app's start-up on the new address
const key = sessionKeyFor(URL_);
t(key === SITE_SESSION_KEY, `a self-hosted address uses the stable key (${key})`);
t(adoptSession(storage, key!), "the saved session is taken over");
t(mem.has(OLD_KEY), "the old entry is left as it was");
const client = createClient(URL_, anon, { auth: { storage, persistSession: true, autoRefreshToken: false, ...(key ? { storageKey: key } : {}) } });
const { data: g } = await client.auth.getSession();
t(g.session?.user.id === s.user.id, "supabase-js finds the session under the new key: same account, no sign-in");
t(issuedElsewhere(g.session?.access_token, URL_), "the app sees the token came from another host");
const { data: r, error: e2 } = await client.auth.refreshSession();
t(!e2 && r.session?.user.id === s.user.id, "one refresh with the moved refresh token: still the same account");
const fresh = r.session!.access_token;
t((await rest(fresh)) === 200, "the refreshed token works on the new server's REST");
t(!issuedElsewhere(fresh, publicUrl), "the new token's issuer is this install (PUBLIC_URL), so it isn't refreshed again");
t(JSON.parse(mem.get(SITE_SESSION_KEY)!).access_token === fresh, "the new session is saved under the stable key");
// 4. a managed project's address is untouched: supabase-js's own key, nothing copied
t(sessionKeyFor("https://rwqnvpbenzdpctawafhk.supabase.co") === undefined, "production (managed) keeps supabase-js's own key");
console.log(fail ? "session-move checks FAILED" : `${runs}/${runs} session-move checks passed`);
process.exitCode = fail;
