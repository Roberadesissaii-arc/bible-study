// Tests the database migrations on a LOCAL PostgreSQL (never the Supabase project):
//   npm run db:test -- postgres://postgres@localhost:54329/postgres
// Creates a scratch database, adds Supabase stand-ins (supabase/tests/supabase-stubs.sql), applies every migration in
// order plus the pending ones, checks the Cinema tables (server-only access, the atomic credit reservation), then
// applies the rollback, checks nothing is left, re-applies, and drops the scratch database.
import { readFileSync, readdirSync } from "node:fs";
import pg from "pg";

const base = process.argv[2];
if (!base || !/@(localhost|127\.0\.0\.1)[:/]/.test(base)) { console.error("Give a LOCAL connection string (localhost only)."); process.exit(1); }
const admin = new pg.Client({ connectionString: base });
await admin.connect();
const name = `bible_mig_test_${Date.now()}`;
await admin.query(`create database ${name}`);
const u = new URL(base); u.pathname = `/${name}`;
const db = new pg.Client({ connectionString: u.toString() });
await db.connect();
const ok = (m) => console.log(`  ✓ ${m}`);
let failed = false;
const fail = (m) => { console.log(`  ✗ ${m}`); failed = true; };
const run = async (label, sql) => { try { await db.query(sql); ok(label); } catch (e) { fail(`${label}: ${e.message}`); } };
try {
  await run("Supabase stand-ins", readFileSync("supabase/tests/supabase-stubs.sql", "utf8"));
  for (const f of readdirSync("supabase/migrations").filter((x) => x.endsWith(".sql")).sort()) await run(`migration ${f}`, readFileSync(`supabase/migrations/${f}`, "utf8"));
  const pending = readdirSync("supabase/pending").filter((x) => x.endsWith(".sql")).sort();
  for (const f of pending) await run(`pending ${f}`, readFileSync(`supabase/pending/${f}`, "utf8"));
  const tables = ["cinema_episodes", "cinema_assets", "cinema_takes", "cinema_jobs", "cinema_versions", "cinema_approvals", "cinema_ledger", "scripture_tracks"];
  const rls = await db.query(`select relname, relrowsecurity from pg_class where relname = any($1)`, [tables]);
  rls.rows.length === tables.length && rls.rows.every((r) => r.relrowsecurity) ? ok("row-level security on every Cinema table") : fail("row-level security missing");
  const grants = await db.query(`select table_name, grantee from information_schema.role_table_grants where table_name = any($1) and grantee in ('anon','authenticated')`, [tables]);
  grants.rows.length === 0 ? ok("no grants to anon or authenticated") : fail(`public grants: ${JSON.stringify(grants.rows)}`);
  const fx = await db.query(`select has_function_privilege('authenticated', 'public.cinema_reserve(date,text,text,text,text,numeric,numeric,numeric)', 'execute') as a, has_function_privilege('service_role', 'public.cinema_reserve(date,text,text,text,text,numeric,numeric,numeric)', 'execute') as s`);
  !fx.rows[0].a && fx.rows[0].s ? ok("only the server can reserve credits") : fail("cinema_reserve privileges");
  // reservations: within the cap, then refused past the job cap and past the period allowance
  const reserve = (job, est, cap, usable) => db.query(`select public.cinema_reserve('2026-11-26', $1, 'JOS-2', 'a', 'tts', $2, $3, $4) as id`, [job, est, cap, usable]);
  try { await reserve("j1", 60, 100, 1000); ok("reserve within budget"); } catch (e) { fail(`reserve: ${e.message}`); }
  try { await reserve("j1", 50, 100, 1000); fail("job cap not enforced"); } catch { ok("refuses past the job cap"); }
  try { await reserve("j2", 950, 5000, 1000); fail("period allowance not enforced"); } catch { ok("refuses past the period allowance (counts other jobs)"); }
  await db.query(`update public.cinema_ledger set status = 'released' where job = 'j1'`);
  try { await reserve("j1", 90, 100, 1000); ok("released credits are free again"); } catch (e) { fail(`after release: ${e.message}`); }
  // one running job per episode
  await db.query(`insert into public.cinema_episodes (id, title) values ('JOS-2', 'The Scarlet Cord')`);
  await db.query(`insert into public.cinema_jobs (episode_id, name, status) values ('JOS-2', 'a', 'running')`);
  try { await db.query(`insert into public.cinema_jobs (episode_id, name, status) values ('JOS-2', 'b', 'running')`); fail("two running jobs allowed"); } catch { ok("one running job per episode"); }
  // rollback, then apply again
  await run("rollback", readFileSync("supabase/rollback/20261127000000_cinema.down.sql", "utf8"));
  const left = await db.query(`select count(*)::int as n from pg_class where relname like 'cinema_%' or relname = 'scripture_tracks'`);
  left.rows[0].n === 0 ? ok("rollback leaves nothing behind") : fail(`${left.rows[0].n} objects left after rollback`);
  const kept = await db.query(`select count(*)::int as n from pg_class where relname in ('profiles','notes','usage_daily','server_records')`);
  kept.rows[0].n === 4 ? ok("existing tables untouched by the rollback") : fail("existing tables affected");
  for (const f of pending) await run(`re-apply ${f}`, readFileSync(`supabase/pending/${f}`, "utf8"));
} finally {
  await db.end();
  await admin.query(`drop database ${name}`);
  await admin.end();
}
console.log(failed ? "FAILED" : "All migration checks passed (local database).");
process.exit(failed ? 1 : 0);
