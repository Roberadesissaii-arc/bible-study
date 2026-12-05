// Database checks for deletion records (supabase/migrations/20261213000000_sync_tombstones.sql, audit F10), on a LOCAL
// Supabase stack only:
//   node scripts/sync-tombstones-test.mjs <api> <publishable> <secret>
// Covers: signed-out visitors can't read or write; a person (or guest) reads and writes only their own records; nobody
// writes in someone else's name or deletes a record through the API; only the five synced tables are accepted; two
// devices recording the same deletion keep the later version; deleting the account removes its records.
import { createClient } from "@supabase/supabase-js";

const [api, pub, secret] = process.argv.slice(2);
if (!api || !pub || !secret) { console.error("usage: node scripts/sync-tombstones-test.mjs <api> <publishable> <secret>"); process.exit(2); }
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(api)) { console.error("refusing: this suite runs only against a local Supabase stack"); process.exit(2); }
const admin = createClient(api, secret, { auth: { persistSession: false } });
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const tag = Date.now().toString(36);
const made = [];
async function account(name, { guest = false } = {}) {
  const c = createClient(api, pub, { auth: { persistSession: false } });
  if (guest) { const { error } = await c.auth.signInAnonymously(); if (error) throw error; }
  else {
    const email = `tomb-${name}-${tag}@example.test`, password = "Tombstones-pass-123456";
    const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true }); if (error) throw error;
    const { error: e2 } = await c.auth.signInWithPassword({ email, password }); if (e2) throw e2;
  }
  const { data } = await c.auth.getUser();
  made.push(data.user.id);
  return { c, id: data.user.id };
}
const T = "sync_tombstones";
try {
  const probe = await admin.from(T).select("id").limit(1);
  if (probe.error) { console.log(`SKIP  ${T} isn't there (${probe.error.code}): apply the migration first`); process.exit(2); }
  const anon = createClient(api, pub, { auth: { persistSession: false } });
  const ann = await account("ann"), bob = await account("bob"), guest = await account("guest", { guest: true });
  const rec = (who, id, stamp, tbl = "notes") => who.c.from(T).upsert({ user_id: who.id, tbl, id, stamp }, { onConflict: "user_id,tbl,id" });

  const a1 = await anon.from(T).insert({ user_id: ann.id, tbl: "notes", id: "x", stamp: 1 });
  check("a signed-out visitor can't write a record", !!a1.error, a1.error?.code);
  const w1 = await rec(ann, "n1", 100);
  check("a person records a deletion of their own", !w1.error, w1.error?.message);
  const w2 = await rec(guest, "g1", 5, "bookmarks");
  check("a guest records one too", !w2.error, w2.error?.message);
  const r0 = await anon.from(T).select("*");
  check("a signed-out visitor reads nothing", !!r0.error || (r0.data ?? []).length === 0, r0.error?.code ?? `${(r0.data ?? []).length} rows`);
  const r1 = await bob.c.from(T).select("*");
  check("someone else reads none of them", !r1.error && r1.data.length === 0, r1.error?.message ?? `${r1.data.length} rows`);
  const r2 = await ann.c.from(T).select("tbl, id, stamp");
  check("the owner reads their own", !r2.error && r2.data.length === 1 && r2.data[0].id === "n1", JSON.stringify(r2.data));
  const forge = await bob.c.from(T).insert({ user_id: ann.id, tbl: "notes", id: "forged", stamp: 999 });
  check("nobody writes a record in someone else's name", !!forge.error, forge.error?.code);
  const steal = await bob.c.from(T).update({ stamp: 9999 }).eq("user_id", ann.id).select();
  check("nobody changes someone else's record", !!steal.error || (steal.data ?? []).length === 0, steal.error?.code ?? "0 rows");
  const del = await ann.c.from(T).delete().eq("id", "n1").select();
  const still = (await admin.from(T).select("id").eq("user_id", ann.id)).data ?? [];
  check("nobody deletes a record through the API (not even the owner)", (!!del.error || (del.data ?? []).length === 0) && still.length === 1, del.error?.code ?? `${(del.data ?? []).length} rows`);
  const bad = await rec(ann, "x", 1, "profiles");
  check("only the five synced tables are accepted", !!bad.error && bad.error.code === "23514", bad.error?.code ?? "accepted");
  const long = await rec(ann, "x".repeat(129), 1);
  check("an over-long id is refused", !!long.error, long.error?.code ?? "accepted");
  const neg = await rec(ann, "neg", -5);
  check("a negative stamp is refused", !!neg.error, neg.error?.code ?? "accepted");

  // two devices record the same deletion: the later version is kept, whichever arrives last
  await rec(ann, "n2", 300);
  await rec(ann, "n2", 200);
  const n2 = (await admin.from(T).select("stamp").eq("user_id", ann.id).eq("id", "n2").single()).data;
  check("a lower stamp arriving later doesn't lower the record", Number(n2?.stamp) === 300, JSON.stringify(n2));
  await rec(ann, "n2", 400);
  const n2b = (await admin.from(T).select("stamp").eq("user_id", ann.id).eq("id", "n2").single()).data;
  check("a higher stamp raises it", Number(n2b?.stamp) === 400, JSON.stringify(n2b));
  const fn = await ann.c.rpc("sync_tombstone_keep_latest");
  check("the trigger function can't be called through the API", !!fn.error, fn.error?.code);

  await admin.auth.admin.deleteUser(ann.id); made.splice(made.indexOf(ann.id), 1);
  const gone = (await admin.from(T).select("id").eq("user_id", ann.id)).data ?? [];
  check("deleting the account removes its records", gone.length === 0, `${gone.length} left`);
} finally {
  for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {});
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} deletion record checks passed`);
process.exit(failed ? 1 : 0);
