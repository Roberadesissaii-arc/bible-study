// Account deletion and shared studies (supabase/migrations/20261208000000_account_deletion_fix.sql), on a LOCAL Supabase
// stack only, through the real server's POST /api/account/delete:
//   npm run build && npm run build:server
//   node scripts/account-deletion-test.mjs <api> <publishable> <secret>      (database: LOCAL_DB_URL, default 127.0.0.1:54322)
// Covers: a member who made the last save to someone else's study can delete their account, the study stays with its
// owner and other members, and nothing points at them any more; the same for someone who had already left, for a member
// who never saved, and for the owner (their study goes, as documented); the deleted person's old session gets nothing
// back; ordinary saves keep recording the saver, and nobody (not even the service role) can re-attribute a save.
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { spawn } from "node:child_process";
import { request } from "node:http";
import { existsSync, mkdtempSync, rmSync, rmdirSync, symlinkSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { clientConfig, targetOf } from "./db-connect.mjs";

const [api, pub, secret] = process.argv.slice(2);
const dbUrl = process.env.LOCAL_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
if (!api || !pub || !secret) { console.error("usage: node scripts/account-deletion-test.mjs <api> <publishable> <secret>"); process.exit(2); }
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(api) || !targetOf(dbUrl).local) { console.error("refusing: this suite runs only against a local Supabase stack"); process.exit(2); }
const root = resolve(import.meta.dirname, "..");
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(api, secret, opts);
const db = new pg.Client(clientConfig(dbUrl));
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errOf = (r) => r?.error?.message ?? "";
const tag = Date.now().toString(36);
const made = [];

async function account(name) {
  const email = `deletion-${name}-${tag}@example.test`, password = `Deletion-${crypto.randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true }); if (error) throw error;
  made.push(data.user.id);
  const c = createClient(api, pub, opts);
  const s = await c.auth.signInWithPassword({ email, password }); if (s.error) throw s.error;
  return { c, id: data.user.id, token: s.data.session.access_token };
}
const doc = (sid, n) => ({ id: sid, name: `Study ${n}`, cards: [{ id: `card_${n}`, kind: "prompt", x: 0, y: 0, w: 300, text: `v${n}` }], links: [] });
const row = async (sid) => (await db.query("select owner_id, updated_by, version, data, live_key from public.shared_studies where id = $1", [sid])).rows[0];
const members = async (sid) => (await db.query("select user_id, role from public.study_members where study_id = $1 order by role = 'owner' desc, user_id", [sid])).rows;
// every column that refers to an account, from the catalogue (so a new table can't be missed)
let fkCols = [];
const references = async (id) => {
  const out = [];
  for (const { t, col } of fkCols) { const n = (await db.query(`select count(*)::int n from ${t} where ${col} = $1`, [id])).rows[0].n; if (n) out.push(`${t}.${col}=${n}`); }
  return out;
};
const dangling = async () => (await db.query("select count(*)::int n from public.shared_studies s where updated_by is not null and not exists (select 1 from auth.users u where u.id = s.updated_by)")).rows[0].n;
async function join_(client, topic) {
  const ch = client.channel(topic, { config: { private: true, presence: { key: "x" }, broadcast: { self: false } } });
  ch.on("presence", { event: "sync" }, () => {});
  const status = await new Promise((ok) => { const t = setTimeout(() => ok("TIMEOUT"), 6000); ch.subscribe((s) => { if (!["SUBSCRIBED", "CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(s)) return; clearTimeout(t); ok(s); }); });
  await client.removeChannel(ch);
  return status;
}

if (!existsSync(join(root, "dist-server", "index.mjs")) || !existsSync(join(root, "dist", "index.html"))) {
  console.error("needs a build first: npm run build && npm run build:server"); process.exit(2);
}
await db.connect();
fkCols = (await db.query(`select c.conrelid::regclass::text t, a.attname col from pg_constraint c
  join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
  where c.contype = 'f' and c.confrelid = 'auth.users'::regclass and c.connamespace = 'public'::regnamespace`)).rows;
const dir = mkdtempSync(join(tmpdir(), "bs-deletion-"));
symlinkSync(join(root, "dist"), join(dir, "dist"), "junction");
const port = 4394;
const child = spawn(process.execPath, [join(root, "dist-server", "index.mjs")], { cwd: dir, env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, PORT: String(port), SUPABASE_URL: api, SUPABASE_SECRET_KEY: secret, VITE_SUPABASE_URL: api }, stdio: "ignore" });
const call = (path, { method = "GET", headers = {}, body } = {}) => new Promise((ok, bad) => {
  const r = request({ host: "127.0.0.1", port, path, method, headers, timeout: 15000 }, (res) => { const c = []; res.on("data", (d) => c.push(d)); res.on("end", () => ok({ status: res.statusCode, body: Buffer.concat(c).toString() })); });
  r.on("error", bad); r.on("timeout", () => r.destroy(new Error("timeout"))); r.end(body);
});
const deleteAccount = (who) => call("/api/account/delete", { method: "POST", headers: { Origin: `http://127.0.0.1:${port}`, Host: `127.0.0.1:${port}`, "Content-Type": "application/json", Authorization: `Bearer ${who.token}` }, body: JSON.stringify({ confirm: "DELETE" }) });
const gone = async (who) => { const { data } = await admin.auth.admin.getUserById(who.id); return !data?.user; };

try {
  for (let i = 0; i < 80; i++) { try { await call("/api/health"); break; } catch { await sleep(100); } }
  const ann = await account("ann"), ben = await account("ben"), cal = await account("cal"), dan = await account("dan"), gus = await account("gus"), eve = await account("eve"), fay = await account("fay"), out = await account("outsider");

  // ── A. the original failure: a member made the last save to Ann's study, other members remain ──
  const sid = `del_study_${tag}`;
  const code = (await ann.c.rpc("share_study", { p_id: sid, p_data: doc(sid, 1), p_name: "Ann" })).data;
  for (const [p, n] of [[ben, "Ben"], [cal, "Cal"], [gus, "Gus"]]) await p.c.rpc("join_study", { p_code: code, p_name: n });
  const benSave = await ben.c.from("shared_studies").update({ data: doc(sid, 2), updated_at: Date.now() }).eq("id", sid).eq("version", 1).select("version, updated_by").single();
  check("A setup: Ben (an editor) saves Ann's study and is recorded as the last saver", benSave.data?.updated_by === ben.id && benSave.data?.version === 2, errOf(benSave));
  await ben.c.from("notes").insert({ id: `n-${tag}`, data: { title: "Ben's note" }, updated_at: 1 });
  const keyBefore = (await row(sid)).live_key;
  const delA = await deleteAccount(ben);
  check("A Ben deletes his account through /api/account/delete (200)", delA.status === 200, `${delA.status} ${delA.body}`);
  check("A Ben's sign-in account is gone", await gone(ben));
  const afterA = await row(sid);
  check("A Ann's study is still there, with Ben's last canvas and the same version", !!afterA && afterA.data?.name === "Study 2" && afterA.version === 2, JSON.stringify(afterA && { v: afterA.version, name: afterA.data?.name }));
  check("A the study no longer names Ben as its last saver", afterA?.updated_by === null, String(afterA?.updated_by));
  const membersA = await members(sid);
  check("A Ann is still the owner; Cal and Gus are still editors; Ben is not a member", afterA?.owner_id === ann.id && JSON.stringify(membersA) === JSON.stringify([{ user_id: ann.id, role: "owner" }, ...[cal.id, gus.id].sort().map((u) => ({ user_id: u, role: "editor" }))]), JSON.stringify(membersA.map((m) => m.role)));
  check("A nothing anywhere refers to Ben any more", (await references(ben.id)).length === 0, (await references(ben.id)).join(", ") || `${fkCols.length} columns checked`);
  check("A Ben's removal rotated the study's live key", afterA?.live_key && afterA.live_key !== keyBefore);
  const annRead = await ann.c.from("shared_studies").select("id, data").eq("id", sid);
  const calRead = await cal.c.from("shared_studies").select("id").eq("id", sid);
  check("A Ann and Cal can still open it", annRead.data?.length === 1 && calRead.data?.length === 1);
  const annSave = await ann.c.from("shared_studies").update({ data: doc(sid, 3), updated_at: Date.now() }).eq("id", sid).eq("version", 2).select("version, updated_by").single();
  const calSave = await cal.c.from("shared_studies").update({ data: doc(sid, 4), updated_at: Date.now() }).eq("id", sid).eq("version", 3).select("version, updated_by").single();
  check("A the owner and a remaining editor still save; each save records its saver", annSave.data?.updated_by === ann.id && annSave.data?.version === 3 && calSave.data?.updated_by === cal.id && calSave.data?.version === 4, `${errOf(annSave)}${errOf(calSave)}`);
  // Ben's former session (his access token is still signed until it expires)
  const benRead = await ben.c.from("shared_studies").select("id").eq("id", sid);
  const benNotes = await ben.c.from("notes").select("id");
  check("A Ben's old session reads nothing", (benRead.data ?? []).length === 0 && (benNotes.data ?? []).length === 0);
  const fresh = (await ann.c.rpc("reset_study_invite", { p_study: sid })).data;
  const rejoin = await ben.c.rpc("join_study", { p_code: fresh, p_name: "Ben" });
  check("A Ben's old session can't join again, even with a valid invite", !!rejoin.error && (await members(sid)).every((m) => m.user_id !== ben.id), errOf(rejoin) || String(rejoin.data));
  const benWrite = await ben.c.from("shared_studies").update({ data: doc(sid, 99) }).eq("id", sid).select("id");
  check("A Ben's old session can't save over the study", (benWrite.data ?? []).length === 0 && (await row(sid)).data?.name === "Study 4");
  check("A Ben's old session can't join the study's live channel", (await join_(ben.c, `study-live:${sid}:${(await row(sid)).live_key}`)) !== "SUBSCRIBED");
  const again = await deleteAccount(ben);
  check("A Ben's old session can't use the deletion route again (401)", again.status === 401, String(again.status));

  // ── D. a member who never saved: nobody else's attribution changes ──
  const delD = await deleteAccount(gus);
  const afterD = await row(sid);
  check("D Gus (an editor who never saved) deletes his account (200)", delD.status === 200 && await gone(gus), `${delD.status} ${delD.body}`);
  check("D the study keeps Cal as its last saver, its canvas and version", afterD?.updated_by === cal.id && afterD.version === 4 && afterD.data?.name === "Study 4", String(afterD?.updated_by));
  const membersD = await members(sid);
  check("D Ann and Cal remain; Gus is gone and nothing refers to him", JSON.stringify(membersD) === JSON.stringify([{ user_id: ann.id, role: "owner" }, { user_id: cal.id, role: "editor" }]) && (await references(gus.id)).length === 0, JSON.stringify(membersD.map((m) => m.role)));

  // ── B. someone who made the last save and had LEFT before deleting (the silent case) ──
  const sidB = `del_left_${tag}`;
  const codeB = (await ann.c.rpc("share_study", { p_id: sidB, p_data: doc(sidB, 1), p_name: "Ann" })).data;
  await dan.c.rpc("join_study", { p_code: codeB, p_name: "Dan" });
  const danSave = await dan.c.from("shared_studies").update({ data: doc(sidB, 2), updated_at: Date.now() }).eq("id", sidB).eq("version", 1).select("updated_by").single();
  await dan.c.rpc("leave_study", { p_study: sidB });
  check("B setup: Dan saved Ann's study last, then left it", danSave.data?.updated_by === dan.id && (await members(sidB)).every((m) => m.user_id !== dan.id));
  const delB = await deleteAccount(dan);
  check("B Dan deletes his account (200)", delB.status === 200 && await gone(dan), `${delB.status} ${delB.body}`);
  const afterB = await row(sidB);
  check("B the study stays with Ann and no longer names Dan (no reference to a deleted account)", afterB?.owner_id === ann.id && afterB.updated_by === null && afterB.data?.name === "Study 2", String(afterB?.updated_by));
  check("B no shared study refers to an account that doesn't exist", (await dangling()) === 0, String(await dangling()));

  // ── C. the owner deletes: their shared study goes for everyone (documented in server/account.ts) ──
  const sidC = `del_owner_${tag}`;
  const codeC = (await eve.c.rpc("share_study", { p_id: sidC, p_data: doc(sidC, 1), p_name: "Eve" })).data;
  await fay.c.rpc("join_study", { p_code: codeC, p_name: "Fay" });
  await fay.c.from("shared_studies").update({ data: doc(sidC, 2), updated_at: Date.now() }).eq("id", sidC).eq("version", 1);
  await fay.c.from("notes").insert({ id: `fay-${tag}`, data: { title: "Fay's note" }, updated_at: 1 });
  const delC = await deleteAccount(eve);
  check("C Eve, the owner, deletes her account (200)", delC.status === 200 && await gone(eve), `${delC.status} ${delC.body}`);
  check("C her shared study is gone for everyone, with its members and invites", !(await row(sidC)) && (await members(sidC)).length === 0 && (await db.query("select count(*)::int n from public.study_invites where study_id = $1", [sidC])).rows[0].n === 0);
  check("C Fay keeps her own data and can't read the removed study", (await fay.c.from("notes").select("id").eq("id", `fay-${tag}`)).data?.length === 1 && ((await fay.c.from("shared_studies").select("id").eq("id", sidC)).data ?? []).length === 0);
  check("C nothing refers to Eve any more", (await references(eve.id)).length === 0, (await references(eve.id)).join(", "));

  // ── authorization is unchanged ──
  const v = (await row(sid)).version;
  const f1 = await cal.c.from("shared_studies").update({ updated_by: null }).eq("id", sid);
  const f2 = await cal.c.from("shared_studies").update({ updated_by: ann.id }).eq("id", sid);
  const f3 = await cal.c.from("shared_studies").update({ data: doc(sid, 5), updated_by: ann.id }).eq("id", sid);
  check("auth: a member can't clear or set updated_by, alone or with a save", !!f1.error && !!f2.error && !!f3.error && (await row(sid)).updated_by === cal.id && (await row(sid)).version === v, [f1, f2, f3].map((r) => r.error?.code).join(","));
  check("auth: a member can't take ownership", !!(await cal.c.from("shared_studies").update({ owner_id: cal.id }).eq("id", sid)).error && (await row(sid)).owner_id === ann.id);
  check("auth: an outsider can't read or save the study", ((await out.c.from("shared_studies").select("id").eq("id", sid)).data ?? []).length === 0 && ((await out.c.from("shared_studies").update({ data: doc(sid, 6) }).eq("id", sid).select("id")).data ?? []).length === 0);
  await admin.from("shared_studies").update({ updated_by: out.id }).eq("id", sid);
  check("auth: even the service role can't re-attribute a save to someone else", (await row(sid)).updated_by === cal.id, String((await row(sid)).updated_by));
  await admin.from("shared_studies").update({ owner_id: out.id }).eq("id", sid);
  check("auth: …or change the owner", (await row(sid)).owner_id === ann.id);
  const okSave = await cal.c.from("shared_studies").update({ data: doc(sid, 7), updated_at: Date.now() }).eq("id", sid).eq("version", v).select("version, updated_by").single();
  check("auth: an ordinary save still moves the version on and records the saver", okSave.data?.version === v + 1 && okSave.data?.updated_by === cal.id, errOf(okSave));
  const keyNow = (await row(sid)).live_key;
  await ann.c.rpc("reset_study_invite", { p_study: sid });
  check("auth: a key rotation or invite reset is not counted as a save", (await row(sid)).version === v + 1 && (await row(sid)).updated_by === cal.id && (await row(sid)).live_key === keyNow);
} catch (e) {
  check("suite ran to the end", false, String(e?.stack ?? e).slice(0, 400));
} finally {
  child.kill();
  await sleep(300);
  try { rmdirSync(join(dir, "dist")); } catch { try { unlinkSync(join(dir, "dist")); } catch { /* gone */ } }
  if (!existsSync(join(dir, "dist", "index.html"))) rmSync(dir, { recursive: true, force: true });
  for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {});
  const left = (await db.query("select count(*)::int n from auth.users where email like $1", [`deletion-%-${tag}@example.test`])).rows[0].n;
  console.log(`  (removed the test accounts; ${left} left)`);
  await db.end();
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} account deletion checks passed${failed.length ? `; FAILED: ${failed.map((f) => f.name).join(" | ")}` : ""}`);
process.exit(failed.length ? 1 : 0);
