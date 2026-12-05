// Database checks for teaching view counts (supabase/migrations/20261209000000_teaching_views.sql), on a LOCAL Supabase
// stack only:
//   node scripts/teaching-views-test.mjs <api> <publishable> <secret>
// Covers: signed-out visitors can't record; a published teaching counts each person once; made-up and malformed ids are
// refused and create nothing; nobody writes the tables directly; anyone reads the counts; who listened is never
// readable; guests are capped per teaching per day while signed-in accounts still count; deleting an account removes
// its viewer rows and keeps the total.
import { createClient } from "@supabase/supabase-js";

const [api, pub, secret] = process.argv.slice(2);
if (!api || !pub || !secret) { console.error("usage: node scripts/teaching-views-test.mjs <api> <publishable> <secret>"); process.exit(2); }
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
    const email = `teachviews-${name}-${tag}@example.test`, password = "Teachviews-pass-123456";
    const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true }); if (error) throw error;
    const { error: e2 } = await c.auth.signInWithPassword({ email, password }); if (e2) throw e2;
  }
  const { data } = await c.auth.getUser();
  made.push(data.user.id);
  return { c, id: data.user.id };
}
const teaching = `test-teaching-${tag}`;   // a published teaching made for this run (the real ones are left alone)
const madeUp = `made-up-teaching-${tag}`;
const record = (who, id) => who.rpc("record_teaching_view", { p_teaching: id });
const rows = async (id) => (await admin.from("teaching_views").select("teaching_id, views").eq("teaching_id", id)).data ?? [];
try {
  const ins = await admin.from("published_teachings").insert({ teaching_id: teaching });
  if (ins.error) throw new Error("setup: " + ins.error.message);
  const anon = createClient(api, pub, { auth: { persistSession: false } });

  // ── recording ──
  const a0 = await record(anon, teaching);
  check("a signed-out visitor can't record a view", !!a0.error, a0.error?.code);
  const guest = await account("guest", { guest: true }), ann = await account("ann");
  const g1 = await record(guest.c, teaching);
  check("a guest's first play counts (1)", !g1.error && g1.data === 1, String(g1.data ?? g1.error?.message));
  const g2 = await record(guest.c, teaching);
  check("playing it again doesn't add (still 1)", !g2.error && g2.data === 1, String(g2.data));
  const a1 = await record(ann.c, teaching);
  check("a signed-in person adds one (2)", !a1.error && a1.data === 2, String(a1.data));
  const fake = await record(guest.c, madeUp);
  check("a made-up teaching id is refused", !!fake.error && /unknown_teaching/.test(fake.error.message), fake.error?.message ?? `accepted (${fake.data})`);
  const bad = await record(ann.c, "Bad Id; drop table x");
  check("a malformed id is refused", !!bad.error && /bad_teaching/.test(bad.error.message), bad.error?.message);
  check("refused ids leave no row behind", (await rows(madeUp)).length === 0);
  const real = await record(ann.c, "hidden-in-my-heart");
  check("a real teaching from the app is published and counts", !real.error && typeof real.data === "number", real.error?.message ?? String(real.data));

  // ── released only (20261212000000_teaching_view_availability.sql, audit F07) ──
  const probe = await admin.from("published_teachings").select("held, available_at").limit(1);
  if (probe.error) console.log("SKIP  held / not-yet-open checks: the availability migration isn't applied");
  else {
    const day = 86_400_000;
    const ids = { held: `held-${tag}`, later: `later-${tag}`, opened: `opened-${tag}` };
    const setup = await admin.from("published_teachings").insert([
      { teaching_id: ids.held, held: true, available_at: null },
      { teaching_id: ids.later, held: false, available_at: new Date(Date.now() + day).toISOString() },
      { teaching_id: ids.opened, held: false, available_at: new Date(Date.now() - 60_000).toISOString() },
    ]);
    if (setup.error) throw new Error("setup: " + setup.error.message);
    const h = await record(ann.c, ids.held);
    check("a held teaching is refused (not_available) and gets no row", !!h.error && /not_available/.test(h.error.message) && (await rows(ids.held)).length === 0, h.error?.message ?? `accepted (${h.data})`);
    const l = await record(guest.c, ids.later);
    check("a scheduled teaching is refused before it opens, by the database's clock", !!l.error && /not_available/.test(l.error.message) && (await rows(ids.later)).length === 0, l.error?.message ?? `accepted (${l.data})`);
    const o = await record(guest.c, ids.opened);
    check("once its time has passed it counts", !o.error && o.data === 1, o.error?.message ?? String(o.data));
    await admin.from("published_teachings").update({ held: false }).eq("teaching_id", ids.held);
    const r2 = await record(ann.c, ids.held);
    check("released (held = false) it counts", !r2.error && r2.data === 1, r2.error?.message ?? String(r2.data));
    const sneak = await ann.c.from("published_teachings").update({ held: false, available_at: null }).eq("teaching_id", ids.later).select();
    check("nobody can release or reschedule a teaching directly", !!sneak.error || (sneak.data ?? []).length === 0, sneak.error?.code ?? "0 rows");
    const realHeld = await record(ann.c, "do-not-be-afraid");
    check("the app's own held teaching (do-not-be-afraid) is refused", !!realHeld.error && /not_available/.test(realHeld.error.message), realHeld.error?.message ?? `accepted (${realHeld.data})`);
    await admin.from("published_teachings").delete().in("teaching_id", Object.values(ids));
  }

  // ── direct writes ──
  for (const [what, q] of [
    ["insert counts", () => ann.c.from("teaching_views").insert({ teaching_id: teaching, views: 999 })],
    ["add viewers (e.g. in someone else's name)", () => ann.c.from("teaching_viewers").insert({ teaching_id: teaching, user_id: guest.id })],
    ["publish a teaching", () => guest.c.from("published_teachings").insert({ teaching_id: `sneaky-${tag}` })],
    ["touch the guest tallies", () => guest.c.from("teaching_view_guest_days").insert({ teaching_id: teaching })],
  ]) { const r = await q(); check(`nobody can ${what} directly`, !!r.error, r.error?.code); }
  const upd = await ann.c.from("teaching_views").update({ views: 999 }).eq("teaching_id", teaching).select();
  check("nobody can change counts directly", !!upd.error || (upd.data ?? []).length === 0, upd.error?.code ?? "0 rows");
  const orphan = await admin.from("teaching_views").insert({ teaching_id: `not-published-${tag}`, views: 3 });
  check("a count can only exist for a published teaching (even for the service role)", orphan.error?.code === "23503", orphan.error?.code ?? "accepted");

  // ── reading ──
  const read = await anon.from("teaching_views").select("teaching_id, views").eq("teaching_id", teaching);
  check("a signed-out visitor reads the count", !read.error && read.data?.[0]?.views === 2, JSON.stringify(read.data));
  const who = await ann.c.from("teaching_viewers").select("user_id").eq("teaching_id", teaching);
  check("nobody can read who listened", !!who.error || (who.data ?? []).length === 0, who.error?.code ?? `${(who.data ?? []).length} rows`);
  const tallies = await guest.c.from("teaching_view_guest_days").select("*");
  check("nobody can read the guest tallies", !!tallies.error || (tallies.data ?? []).length === 0, tallies.error?.code ?? `${(tallies.data ?? []).length} rows`);
  const list = await anon.from("published_teachings").select("teaching_id").eq("teaching_id", "jesus-wept");
  check("the published teaching list itself is public (it is the app's own catalogue)", !list.error && list.data?.length === 1);

  // ── guest inflation cap: guests add at most 200 counts per teaching per day; signed-in accounts still count ──
  await admin.from("teaching_view_guest_days").update({ counted: 199 }).eq("teaching_id", teaching);
  const before = (await rows(teaching))[0].views;
  const ga = await account("guest-a", { guest: true }), gb = await account("guest-b", { guest: true }), bob = await account("bob");
  const ra = await record(ga.c, teaching);
  check("a guest at the day's cap still counts (the 200th)", ra.data === before + 1, `${before} → ${ra.data}`);
  const rb = await record(gb.c, teaching);
  check("the next new guest that day adds nothing (cap reached)", rb.data === before + 1, `${before + 1} → ${rb.data}`);
  const rb2 = await record(gb.c, teaching);
  check("…and isn't counted later either (remembered as a listener)", rb2.data === before + 1);
  const rc = await record(bob.c, teaching);
  check("a signed-in account still counts after the guest cap", rc.data === before + 2, `${before + 1} → ${rc.data}`);

  // ── account deletion ──
  const total = (await rows(teaching))[0].views;
  const { error: de } = await admin.auth.admin.deleteUser(ann.id); made.splice(made.indexOf(ann.id), 1);
  const left = await admin.from("teaching_viewers").select("user_id").eq("user_id", ann.id);
  check("deleting an account removes its listener rows", !de && (left.data ?? []).length === 0, de?.message);
  check("the teaching's total is kept (it counts people who ever played it)", (await rows(teaching))[0].views === total);
} finally {
  for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {});
  await admin.from("published_teachings").delete().eq("teaching_id", teaching); // cascades to its counts
  await admin.from("teaching_views").delete().eq("teaching_id", "hidden-in-my-heart");
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} teaching view checks passed`);
process.exit(failed ? 1 : 0);
