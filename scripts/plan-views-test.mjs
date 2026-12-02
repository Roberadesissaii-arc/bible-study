// Database checks for study-plan view counts: supabase/migrations/20261205000000_plan_views.sql (master) with
// 20261206000000_hardening.sql and 20261207000000_plan_views_private.sql, on a LOCAL Supabase stack only:
//   node scripts/plan-views-test.mjs <api> <publishable> <secret>
// Covers: signed-out visitors can't record; a published plan counts each person once; personal ("my-…"), made-up and
// malformed ids are refused and create nothing; nobody writes the tables directly; anyone reads published counts only
// (an older row for any other id stays stored but hidden); who viewed is never readable; guests are capped per plan per
// day while signed-in accounts still count; deleting an account removes its viewer rows and keeps the total.
import { createClient } from "@supabase/supabase-js";

const [api, pub, secret] = process.argv.slice(2);
if (!api || !pub || !secret) { console.error("usage: node scripts/plan-views-test.mjs <api> <publishable> <secret>"); process.exit(2); }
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
    const email = `planviews-${name}-${tag}@example.test`, password = "Planviews-pass-123456";
    const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true }); if (error) throw error;
    const { error: e2 } = await c.auth.signInWithPassword({ email, password }); if (e2) throw e2;
  }
  const { data } = await c.auth.getUser();
  made.push(data.user.id);
  return { c, id: data.user.id };
}
const plan = `test-plan-${tag}`;          // a published plan made for this run (the real ones are left alone)
const personal = `my-dealing-with-grief-${tag}`, madeUp = `made-up-plan-${tag}`, ghost = `ghost-row-${tag}`;
const rows = async (id) => (await admin.from("plan_views").select("plan_id, views").eq("plan_id", id)).data ?? [];
try {
  const pubIns = await admin.from("published_plans").insert({ plan_id: plan });
  if (pubIns.error) throw new Error("setup: " + pubIns.error.message);
  const anon = createClient(api, pub, { auth: { persistSession: false } });

  // ── recording ──
  const a0 = await anon.rpc("record_plan_view", { p_plan: plan });
  check("a signed-out visitor can't record a view", !!a0.error, a0.error?.code);
  const guest = await account("guest", { guest: true }), ann = await account("ann");
  const g1 = await guest.c.rpc("record_plan_view", { p_plan: plan });
  check("a guest's first view of a published plan counts (1)", !g1.error && g1.data === 1, String(g1.data ?? g1.error?.message));
  const g2 = await guest.c.rpc("record_plan_view", { p_plan: plan });
  check("opening it again doesn't add (still 1)", !g2.error && g2.data === 1, String(g2.data));
  const a1 = await ann.c.rpc("record_plan_view", { p_plan: plan });
  check("a signed-in person adds one (2)", !a1.error && a1.data === 2, String(a1.data));

  const mine = await ann.c.rpc("record_plan_view", { p_plan: personal });
  check("a personal plan id (my-…) is refused", !!mine.error && /private_plan/.test(mine.error.message), mine.error?.message ?? `accepted (${mine.data})`);
  const gmine = await guest.c.rpc("record_plan_view", { p_plan: personal });
  check("…by a guest too", !!gmine.error && /private_plan/.test(gmine.error.message), gmine.error?.message);
  const fake = await guest.c.rpc("record_plan_view", { p_plan: madeUp });
  check("a made-up plan id is refused (only published plans count)", !!fake.error && /unknown_plan/.test(fake.error.message), fake.error?.message ?? `accepted (${fake.data})`);
  const bad = await ann.c.rpc("record_plan_view", { p_plan: "Bad Id; drop table x" });
  check("a malformed plan id is refused", !!bad.error && /bad_plan/.test(bad.error.message), bad.error?.message);
  check("refused ids leave no row behind", (await rows(personal)).length === 0 && (await rows(madeUp)).length === 0);

  // ── direct writes ──
  for (const [what, q] of [
    ["insert counts", () => ann.c.from("plan_views").insert({ plan_id: `forged-${tag}`, views: 999 })],
    ["add viewers (e.g. in someone else's name)", () => ann.c.from("plan_viewers").insert({ plan_id: plan, user_id: guest.id })],
    ["publish a plan", () => guest.c.from("published_plans").insert({ plan_id: `sneaky-${tag}` })],
    ["touch the guest tallies", () => guest.c.from("plan_view_guest_days").insert({ plan_id: plan })],
  ]) { const r = await q(); check(`nobody can ${what} directly`, !!r.error, r.error?.code); }
  const upd = await ann.c.from("plan_views").update({ views: 999 }).eq("plan_id", plan).select();
  check("nobody can change counts directly", !!upd.error || (upd.data ?? []).length === 0, upd.error?.code ?? "0 rows");
  const pers = await admin.from("plan_views").insert({ plan_id: `my-written-by-service-${tag}` });
  check("not even the service role can add a personal id to the public table", pers.error?.code === "23514", pers.error?.code ?? "accepted");

  // ── reading ──
  const read = await anon.from("plan_views").select("plan_id, views").eq("plan_id", plan);
  check("a signed-out visitor reads a published plan's count", !read.error && read.data?.[0]?.views === 2, JSON.stringify(read.data));
  // an older row for an unpublished id (as the first version allowed), stored before this migration
  await admin.from("plan_views").insert({ plan_id: ghost, views: 7 });
  const seenAnon = await anon.from("plan_views").select("plan_id").eq("plan_id", ghost);
  const seenGuest = await guest.c.from("plan_views").select("plan_id").eq("plan_id", ghost);
  check("an older row for an unpublished id is hidden from signed-out visitors", !seenAnon.error && (seenAnon.data ?? []).length === 0, `${(seenAnon.data ?? []).length} rows`);
  check("…and from signed-in users", !seenGuest.error && (seenGuest.data ?? []).length === 0, `${(seenGuest.data ?? []).length} rows`);
  check("…but is not deleted (the owner can still review it)", (await rows(ghost)).length === 1);
  const all = await anon.from("plan_views").select("plan_id");
  check("every count a visitor can read belongs to a published plan", !all.error && (all.data ?? []).every((r) => !r.plan_id.startsWith("my-") && r.plan_id !== ghost), `${(all.data ?? []).length} rows`);
  const who = await ann.c.from("plan_viewers").select("user_id").eq("plan_id", plan);
  check("nobody can read who viewed a plan", !!who.error || (who.data ?? []).length === 0, who.error?.code ?? `${(who.data ?? []).length} rows`);
  const tallies = await guest.c.from("plan_view_guest_days").select("*");
  check("nobody can read the guest tallies", !!tallies.error || (tallies.data ?? []).length === 0, tallies.error?.code ?? `${(tallies.data ?? []).length} rows`);
  const list = await anon.from("published_plans").select("plan_id").eq("plan_id", "ruth");
  check("the published plan list itself is public (it is the app's own catalogue)", !list.error && list.data?.length === 1);

  // ── guest inflation cap: guests add at most 200 counts per plan per day; signed-in accounts still count ──
  await admin.from("plan_view_guest_days").update({ counted: 199 }).eq("plan_id", plan);
  const before = (await rows(plan))[0].views;
  const ga = await account("guest-a", { guest: true }), gb = await account("guest-b", { guest: true }), bob = await account("bob");
  const ra = await ga.c.rpc("record_plan_view", { p_plan: plan });
  check("a guest at the day's cap still counts (the 200th)", ra.data === before + 1, `${before} → ${ra.data}`);
  const rb = await gb.c.rpc("record_plan_view", { p_plan: plan });
  check("the next new guest that day adds nothing (cap reached)", rb.data === before + 1, `${before + 1} → ${rb.data}`);
  const rb2 = await gb.c.rpc("record_plan_view", { p_plan: plan });
  check("…and isn't counted later either (remembered as a viewer)", rb2.data === before + 1);
  const rc = await bob.c.rpc("record_plan_view", { p_plan: plan });
  check("a signed-in account still counts after the guest cap", rc.data === before + 2, `${before + 1} → ${rc.data}`);

  // ── account deletion ──
  const total = (await rows(plan))[0].views;
  const { error: de } = await admin.auth.admin.deleteUser(ann.id); made.splice(made.indexOf(ann.id), 1);
  const left = await admin.from("plan_viewers").select("user_id").eq("user_id", ann.id);
  check("deleting an account removes its viewer rows", !de && (left.data ?? []).length === 0, de?.message);
  check("the plan's total is kept (it counts people who ever opened it)", (await rows(plan))[0].views === total);
} finally {
  for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {});
  await admin.from("plan_views").delete().in("plan_id", [plan, ghost, personal, madeUp]);
  await admin.from("published_plans").delete().eq("plan_id", plan);
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} plan view checks passed`);
process.exit(failed ? 1 : 0);
