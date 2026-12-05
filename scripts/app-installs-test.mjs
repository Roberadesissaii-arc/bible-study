// Database checks for the home-screen install counts (supabase/migrations/20261210000000_app_installs.sql), on a LOCAL
// Supabase stack only:
//   node scripts/app-installs-test.mjs <api> <publishable> <secret>
// Covers: signed-out visitors can't record; a device counts once (a second day adds a day, not a device); bad
// platforms and sources are refused; a prompt install stays a prompt install; nobody reads or writes the table
// directly; at most 10 devices per account; a device used by another account moves to it; the totals are for admins
// only; deleting an account removes its devices.
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const [api, pub, secret] = process.argv.slice(2);
if (!api || !pub || !secret) { console.error("usage: node scripts/app-installs-test.mjs <api> <publishable> <secret>"); process.exit(2); }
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
    const email = `installs-${name}-${tag}@example.test`, password = "Installs-pass-123456";
    const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true }); if (error) throw error;
    const { error: e2 } = await c.auth.signInWithPassword({ email, password }); if (e2) throw e2;
  }
  const { data } = await c.auth.getUser();
  made.push(data.user.id);
  return { c, id: data.user.id };
}
const record = (who, device, platform = "ios", source = "launch") => who.rpc("record_app_install", { p_device: device, p_platform: platform, p_source: source });
const row = async (device) => (await admin.from("app_installs").select("*").eq("device_id", device)).data?.[0];
try {
  const anon = createClient(api, pub, { auth: { persistSession: false } });
  const d1 = randomUUID(), d2 = randomUUID();

  const a0 = await record(anon, d1);
  check("a signed-out visitor can't record an install", !!a0.error, a0.error?.code);
  const guest = await account("guest", { guest: true }), ann = await account("ann"), boss = await account("boss");
  const g1 = await record(guest.c, d1);
  check("a guest's installed app is recorded", !g1.error && (await row(d1))?.user_id === guest.id, g1.error?.message);
  await record(guest.c, d1);
  check("opening it again the same day adds no device and no day", (await row(d1))?.days === 1);
  await admin.from("app_installs").update({ last_at: new Date(Date.now() - 2 * 86400_000).toISOString() }).eq("device_id", d1);
  await record(guest.c, d1);
  check("opening it on another day adds a day", (await row(d1))?.days === 2);
  const bp = await record(ann.c, d2, "windows-phone");
  check("an unknown platform is refused", !!bp.error && /bad_platform/.test(bp.error.message), bp.error?.message);
  const bs = await record(ann.c, d2, "android", "spam");
  check("an unknown source is refused", !!bs.error && /bad_source/.test(bs.error.message), bs.error?.message);
  check("refused calls leave no row", !(await row(d2)));
  await record(ann.c, d2, "android", "prompt");
  await record(ann.c, d2, "android", "launch");
  check("an install from the browser's prompt stays a prompt install", (await row(d2))?.source === "prompt");
  await record(ann.c, d1, "ios");
  check("a device used by another account moves to it", (await row(d1))?.user_id === ann.id);

  for (const [what, q] of [
    ["read the table", () => ann.c.from("app_installs").select("*")],
    ["insert rows", () => ann.c.from("app_installs").insert({ device_id: randomUUID(), user_id: ann.id, platform: "ios", source: "launch" })],
  ]) {
    const r = await q();
    check(`nobody can ${what} directly`, !!r.error || (Array.isArray(r.data) && r.data.length === 0), r.error?.code ?? `rows ${r.data?.length}`);
  }
  for (let i = 0; i < 8; i++) await record(ann.c, randomUUID(), "desktop");
  const over = await record(ann.c, randomUUID(), "desktop");
  check("an account can't have more than 10 devices", !!over.error && /too_many_devices/.test(over.error.message), over.error?.message);

  const t0 = await ann.c.rpc("admin_app_installs");
  check("the totals are refused to a non-admin", !!t0.error, t0.error?.message);
  const t1 = await anon.rpc("admin_app_installs");
  check("the totals are refused to a signed-out visitor", !!t1.error, t1.error?.code);
  await admin.from("profiles").update({ role: "admin" }).eq("id", boss.id);
  const t2 = await boss.c.rpc("admin_app_installs");
  check("an admin reads the totals", !t2.error && t2.data?.devices >= 10 && t2.data?.platforms?.desktop >= 8, JSON.stringify(t2.data ?? t2.error?.message));

  await admin.auth.admin.deleteUser(ann.id);
  check("deleting an account removes its devices", !(await row(d2)));
} catch (e) {
  check("suite ran", false, e.message);
} finally {
  for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {});
}
const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} checks passed`);
process.exit(passed === results.length ? 0 : 1);
