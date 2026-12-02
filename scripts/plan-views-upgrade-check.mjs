// Proves the private-plan leak is closed for rows recorded BEFORE 20261207000000_plan_views_private.sql (production
// already has 20261205000000_plan_views.sql). LOCAL Supabase stack only. Run in two phases around applying the migration:
//   node scripts/plan-views-upgrade-check.mjs <api> <publishable> <secret> before   (stack with 20261206 applied, 20261207 not)
//   …apply 20261207000000_plan_views_private.sql…
//   node scripts/plan-views-upgrade-check.mjs <api> <publishable> <secret> after
// "before" records a personal plan and a made-up id under the old rules and shows they were publicly readable (the leak).
// "after" shows both are hidden from signed-out and signed-in users, still stored (nothing deleted), and can't be recorded again.
import { createClient } from "@supabase/supabase-js";

const [api, pub, secret, phase] = process.argv.slice(2);
if (!api || !pub || !secret || !["before", "after"].includes(phase)) { console.error("usage: node scripts/plan-views-upgrade-check.mjs <api> <publishable> <secret> before|after"); process.exit(2); }
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(api)) { console.error("refusing: this check runs only against a local Supabase stack"); process.exit(2); }
const admin = createClient(api, secret, { auth: { persistSession: false } });
const anon = createClient(api, pub, { auth: { persistSession: false } });
const PERSONAL = "my-upgrade-check-a-private-title-x1", MADE_UP = "made-up-upgrade-check";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  — " + d : ""}`); };
const guest = createClient(api, pub, { auth: { persistSession: false } });
const { error: se } = await guest.auth.signInAnonymously(); if (se) throw se;
const guestId = (await guest.auth.getUser()).data.user.id;
const visible = async (c, id) => ((await c.from("plan_views").select("plan_id").eq("plan_id", id)).data ?? []).length;
try {
  if (phase === "before") {
    for (const id of [PERSONAL, MADE_UP]) {
      const r = await guest.rpc("record_plan_view", { p_plan: id });
      check(`old rules: ${id.startsWith("my-") ? "a personal" : "a made-up"} id is accepted`, !r.error && r.data >= 1, r.error?.message ?? String(r.data));
      check("old rules: a signed-out visitor can read it (the leak)", (await visible(anon, id)) === 1);
    }
  } else {
    for (const id of [PERSONAL, MADE_UP]) {
      const kind = id.startsWith("my-") ? "personal" : "made-up";
      check(`after: the old ${kind} row is hidden from signed-out visitors`, (await visible(anon, id)) === 0);
      check(`after: …and from signed-in users`, (await visible(guest, id)) === 0);
      const kept = await admin.from("plan_views").select("views").eq("plan_id", id);
      check(`after: …but still stored, nothing deleted`, (kept.data ?? []).length === 1, JSON.stringify(kept.data));
      const again = await guest.rpc("record_plan_view", { p_plan: id });
      check(`after: recording the ${kind} id again is refused`, !!again.error, again.error?.message ?? "accepted");
    }
    // tidy up the local test rows only now that the check is done
    await admin.from("plan_views").delete().in("plan_id", [PERSONAL, MADE_UP]);
  }
} finally { await admin.auth.admin.deleteUser(guestId).catch(() => {}); }
console.log(`\n${pass}/${pass + fail} upgrade checks passed (${phase})`);
process.exit(fail ? 1 : 0);
