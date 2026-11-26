// Checks the Supabase project is ready: every table, the media bucket, and guest sign-in. Never prints keys.
//   npm run db:check
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
const t = readFileSync(".env.local", "utf8"), g = (k) => (t.match(new RegExp(`^${k}=(.*)$`, "m")) ?? [])[1]?.trim() ?? "";
const db = createClient(g("SUPABASE_URL"), g("SUPABASE_SECRET_KEY"), { auth: { persistSession: false } });
for (const table of ["profiles", "notes", "highlights", "bookmarks", "studies", "my_plans", "user_state", "usage_daily", "events", "server_records"]) {
  const { error, count } = await db.from(table).select("*", { count: "exact" }).limit(1);
  console.log(table.padEnd(15), error ? `missing (${error.code ?? error.message})` : `ok, ${count ?? 0} rows`);
}
const { data: buckets, error: be } = await db.storage.listBuckets();
console.log("media bucket   ", be ? `error ${be.message}` : buckets.some((b) => b.id === "media") ? "ok" : "missing");
const anon = createClient(g("VITE_SUPABASE_URL"), g("VITE_SUPABASE_PUBLISHABLE_KEY"), { auth: { persistSession: false } });
const { data: guest, error: ge } = await anon.auth.signInAnonymously();
console.log("guest sign-in  ", ge ? `off (${ge.message})` : `ok (${guest.user.is_anonymous ? "anonymous" : "?"})`);
if (guest?.user) await db.auth.admin.deleteUser(guest.user.id); // remove the test guest
