// Sync between devices, in real browsers (post-launch audit F08–F10). Two browser profiles are two devices on one
// account. Needs a LOCAL Supabase stack with supabase/migrations/20261213000000_sync_tombstones.sql applied, and the app
// built against it (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY) and served.
//   BROWSER_URL=http://127.0.0.1:9333 node scripts/sync-e2e.mjs <app url> <api url> <publishable key> <secret key>
// Changes are made the way another tab of the app makes them: a second tab on the same site writes the app's saved
// copy, and the app picks it up (the storage event), then syncs it like any change. Checks:
//   F08  a guest's plan progress, practice and reading history are kept when the guest signs in to an account that
//        already has some, and the account's are kept too
//   F09  two devices each finishing a different session at the same moment both keep both, and they then stop sending
//   F10  a note deleted on one device doesn't come back from another device that was closed with the old copy; a write
//        refused by the server is tried again by itself; a delete made offline, with the app then closed, is done the
//        next time the app opens, and the note doesn't return
import { createClient } from "@supabase/supabase-js";
import puppeteer from "puppeteer-core";

const [APP, api, publishable, secret] = process.argv.slice(2);
const local = (u) => /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(u ?? "");
if (!local(APP) || !local(api) || !publishable || !secret) { console.error("Give the LOCAL app url, the LOCAL api url and the local publishable and secret keys."); process.exit(2); }
const admin = createClient(api, secret, { auth: { persistSession: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const until = async (fn, ms = 15000) => { const t = Date.now(); for (;;) { try { const v = await fn(); if (v) return v; } catch { /* not yet */ } if (Date.now() - t > ms) return null; await sleep(200); } };
const browser = await puppeteer.connect({ browserURL: process.env.BROWSER_URL ?? "http://127.0.0.1:9333", protocolTimeout: 60000 });
const P = "bible-study.v1.";
const tag = Date.now().toString(36);
const made = [];
const errors = [];

// the account, with progress and notes already saved from "another device"
const acc = { email: `sync-e2e-${tag}@example.test`, password: "Sync-e2e-pass-123456" };
const { data: cu, error: ce } = await admin.auth.admin.createUser({ email: acc.email, password: acc.password, email_confirm: true });
if (ce) throw ce;
const uid = cu.user.id; made.push(uid);
const note = (id, at) => ({ id, title: id, body: `note ${id}`, ref: { book: "RUT", ch: 1 }, tags: [], createdAt: at, updatedAt: at });
const T0 = Date.now() - 3600_000;
await admin.from("user_state").insert([
  { user_id: uid, name: "plans", data: { progress: { ruth: { startedAt: T0, completed: { "ruth-4": T0 }, reflections: {} } } }, at: Date.now() + 3600_000 },
  { user_id: uid, name: "practice", data: { attempts: { "q-account": { correct: true, at: T0, tries: 1 } }, reviewed: {} }, at: Date.now() + 3600_000 },
  { user_id: uid, name: "reading", data: { last: { book: "GEN", ch: 1 }, recents: [{ ref: { book: "GEN", ch: 1 }, at: T0 }] }, at: Date.now() + 3600_000 },
]);
await admin.from("notes").insert(["keep", "del", "offline"].map((id) => ({ user_id: uid, id: `n-${id}`, data: note(`n-${id}`, T0), updated_at: T0 })));

const db = {
  state: async (name) => (await admin.from("user_state").select("data").eq("user_id", uid).eq("name", name).maybeSingle()).data?.data,
  notes: async () => ((await admin.from("notes").select("id").eq("user_id", uid)).data ?? []).map((r) => r.id).sort(),
  tomb: async () => ((await admin.from("sync_tombstones").select("id").eq("user_id", uid)).data ?? []).map((r) => r.id).sort(),
};
const done = (plans) => Object.keys(plans?.progress?.ruth?.completed ?? {}).sort();

/** a device: a browser profile with the app open and a helper tab on the same site that edits the saved copy */
async function device(name) {
  const ctx = await browser.createBrowserContext();
  const d = { name, ctx, page: null, helper: await ctx.newPage(), writes: [] };
  await d.helper.setBypassCSP(true); // the helper builds its edit with new Function
  await d.helper.goto(`${APP}/favicon.svg`);
  d.open = async () => {
    d.page = await ctx.newPage();
    await d.page.setViewport({ width: 1280, height: 800 });
    d.page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
    d.page.on("request", (r) => { if (r.url().startsWith(`${api}/rest/`) && ["POST", "PATCH", "DELETE"].includes(r.method())) d.writes.push({ t: Date.now(), path: new URL(r.url()).pathname, method: r.method() }); });
    await d.page.goto(`${APP}/notes`, { waitUntil: "domcontentloaded" });
    // signed in, as a guest or to the account
    await until(() => d.page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("sb-") && k.endsWith("auth-token"))), 20000);
  };
  d.get = (k) => d.helper.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), P + k);
  d.set = (k, f) => d.helper.evaluate((k, src) => { const cur = JSON.parse(localStorage.getItem(k) ?? "null"); localStorage.setItem(k, JSON.stringify(new Function("cur", `return (${src})(cur)`)(cur))); }, P + k, f.toString());
  d.signIn = async () => {
    await d.page.evaluate(() => window.dispatchEvent(new CustomEvent("bible:need-account", { detail: "signin" })));
    await d.page.waitForSelector("#auth-email");
    await d.page.type("#auth-email", acc.email);
    await d.page.type("#auth-pw", acc.password);
    await d.page.click("button.auth-submit");
    await until(() => d.page.evaluate(() => !document.querySelector("#auth-email")));
  };
  return d;
}

try {
  // ── F08: a guest's progress survives signing in ──
  const A = await device("A");
  await A.open();
  await A.set("plans", () => ({ progress: { ruth: { startedAt: Date.now(), completed: { "ruth-1": Date.now() }, reflections: { "ruth-1": "written as a guest" }, reflectedAt: { "ruth-1": Date.now() } } } }));
  await A.set("practice", () => ({ attempts: { "q-guest": { correct: false, at: Date.now(), tries: 2 } }, reviewed: {} }));
  await A.set("reading", () => ({ last: { book: "RUT", ch: 2 }, recents: [{ ref: { book: "RUT", ch: 2 }, at: Date.now() }] }));
  await sleep(1500); // saved to the guest's own account first
  await A.signIn();
  const merged = await until(async () => { const p = await db.state("plans"); return done(p).length === 2 ? p : null; });
  check("F08: the account keeps its own session and gains the guest's", done(merged).join() === "ruth-1,ruth-4", done(merged ?? (await db.state("plans"))).join());
  check("F08: the guest's reflection is kept", merged?.progress?.ruth?.reflections?.["ruth-1"] === "written as a guest");
  const practice = await until(async () => { const p = await db.state("practice"); return Object.keys(p?.attempts ?? {}).length === 2 ? p : null; });
  check("F08: practice answers from both are kept", !!practice, JSON.stringify(Object.keys((await db.state("practice"))?.attempts ?? {})));
  const reading = await until(async () => { const r = await db.state("reading"); return r?.recents?.length === 2 ? r : null; });
  check("F08: reading history from both is kept, and 'continue reading' is the guest's latest chapter", reading?.last?.book === "RUT" && reading?.last?.ch === 2, JSON.stringify((await db.state("reading"))?.recents?.map((x) => `${x.ref.book} ${x.ref.ch}`)));
  check("F08: the device has the account's session too", done(await until(async () => { const p = await A.get("plans"); return done(p).length === 2 ? p : null; })).length === 2);

  // ── F09: two devices finish a different session at the same moment ──
  const B = await device("B");
  await B.open();
  await B.signIn();
  await until(async () => done(await B.get("plans")).length === 2);
  check("F09: the second device starts with both sessions", done(await B.get("plans")).length === 2, done(await B.get("plans")).join());
  await Promise.all([
    A.set("plans", (cur) => ({ ...cur, progress: { ...cur.progress, ruth: { ...cur.progress.ruth, completed: { ...cur.progress.ruth.completed, "ruth-2": Date.now() } } } })),
    B.set("plans", (cur) => ({ ...cur, progress: { ...cur.progress, ruth: { ...cur.progress.ruth, completed: { ...cur.progress.ruth.completed, "ruth-3": Date.now() } } } })),
  ]);
  const all4 = "ruth-1,ruth-2,ruth-3,ruth-4";
  const converged = await until(async () => done(await db.state("plans")).join() === all4 && done(await A.get("plans")).join() === all4 && done(await B.get("plans")).join() === all4, 20000);
  check("F09: both sessions are kept, in the database and on both devices", !!converged,
    `db ${done(await db.state("plans")).join()} | A ${done(await A.get("plans")).join()} | B ${done(await B.get("plans")).join()}`);
  await sleep(2000);
  const quietFrom = Date.now();
  await sleep(6000);
  const later = [...A.writes, ...B.writes].filter((w) => w.t >= quietFrom && w.path.endsWith("/user_state"));
  check("F09: once they agree, neither device keeps sending (no back-and-forth)", later.length === 0, `${later.length} saves in 6 s`);

  // ── F10: a note deleted on A doesn't come back from B, which was closed with the old copy ──
  await until(async () => (await B.get("library"))?.notes?.some((n) => n.id === "n-del"));
  await B.page.close(); B.page = null;
  await A.set("library", (cur) => ({ ...cur, notes: cur.notes.filter((n) => n.id !== "n-del") }));
  const deleted = await until(async () => !(await db.notes()).includes("n-del") && (await db.tomb()).includes("n-del"));
  check("F10: deleting a note removes it and records the deletion", !!deleted, `${(await db.notes()).join()} | records ${(await db.tomb()).join()}`);
  check("F10: B still holds its old copy while closed", (await B.get("library"))?.notes?.some((n) => n.id === "n-del"));
  await B.open();
  await until(async () => !(await B.get("library"))?.notes?.some((n) => n.id === "n-del"));
  await sleep(3000);
  check("F10: when B opens again, the deleted note isn't saved back", !(await db.notes()).includes("n-del"), (await db.notes()).join());
  check("F10: …and B drops its copy", !(await B.get("library"))?.notes?.some((n) => n.id === "n-del"));
  check("F10: the other notes are untouched", (await db.notes()).includes("n-keep") && (await B.get("library"))?.notes?.some((n) => n.id === "n-keep"));

  // ── F10: a write the server refuses is tried again by itself ──
  let refused = 0;
  await A.page.setRequestInterception(true);
  const refuse = (r) => {
    if (r.isInterceptResolutionHandled()) return;
    if (refused < 2 && r.method() === "POST" && r.url().startsWith(`${api}/rest/v1/notes`)) { refused++; return r.respond({ status: 503, contentType: "application/json", body: '{"message":"unavailable"}' }); }
    return r.continue();
  };
  A.page.on("request", refuse);
  await A.set("library", (cur) => ({ ...cur, notes: [...cur.notes, { id: "n-retry", title: "retry", body: "saved after two refusals", ref: { book: "RUT", ch: 1 }, tags: [], createdAt: Date.now(), updatedAt: Date.now() }] }));
  const retried = await until(async () => (await db.notes()).includes("n-retry"), 20000);
  check("F10: a note refused twice by the server is saved on a later try, with no further change", !!retried && refused === 2, `refused ${refused}, ${retried ? "saved" : "not saved"}`);
  A.page.off("request", refuse);
  await A.page.setRequestInterception(false);
  const onB = await until(async () => (await B.get("library"))?.notes?.some((n) => n.id === "n-retry"));
  check("F10: …and reaches the other device", !!onB);

  // ── F10: a delete made offline, the app then closed, is done the next time it opens ──
  await A.page.setOfflineMode(true);
  await A.set("library", (cur) => ({ ...cur, notes: cur.notes.filter((n) => n.id !== "n-offline") }));
  await sleep(1500);
  check("F10: offline, the note is still in the database", (await db.notes()).includes("n-offline"));
  await A.page.close(); A.page = null;
  await sleep(500);
  await A.open();
  const offlineGone = await until(async () => !(await db.notes()).includes("n-offline"));
  check("F10: when the app opens again, the delete is done", !!offlineGone, (await db.notes()).join());
  await sleep(2000);
  check("F10: …and the note doesn't come back on either device", !(await A.get("library"))?.notes?.some((n) => n.id === "n-offline") && !(await B.get("library"))?.notes?.some((n) => n.id === "n-offline") && !(await db.notes()).includes("n-offline"));
  check("F10: nothing is left waiting on the device", await A.helper.evaluate(() => !Object.keys(localStorage).some((k) => k.endsWith(".deletes") && localStorage.getItem(k) !== "{}" && k.includes(".sync."))) );

  check("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await A.ctx.close(); await B.ctx.close();
} finally {
  for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {});
  await browser.disconnect();
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} sync checks passed`);
process.exit(failed ? 1 : 0);
