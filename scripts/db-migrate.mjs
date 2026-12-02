// Applies the database migrations in supabase/migrations (in name order) to the Supabase project, once each.
//   npm run db:migrate            needs SUPABASE_DB_URL in .env.local (Dashboard → Connect → Direct → connection string)
// Applied migrations are recorded in app_private.migrations, so running it again only applies new ones.
// The connection string (which contains the database password) is never printed.
//
// Safety options (integration pass, 2 Dec 2026). Plain `npm run db:migrate` works as before, but now always prints
// WHERE it is connected before doing anything:
//   -- --env .env.staging.local  read SUPABASE_DB_URL from another file (staging) instead of .env.local (production)
//   -- --expect <project-ref>    stop unless the connection is that Supabase project (the ref in db.<ref>.supabase.co,
//                                postgres.<ref>, or "local" for 127.0.0.1/localhost)
//   -- --dry                     list what would be applied and change nothing
// It also refuses to run when two migration files share a version (the first 14 digits), which Supabase's own tools
// reject and which once happened (20261205000000: plan_views and hardening).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import pg from "pg";

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const envFile = opt("--env") ?? ".env.local", expect = opt("--expect"), dry = args.includes("--dry");

const files = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort();
const versions = new Map();
for (const f of files) { const v = f.slice(0, 14); versions.set(v, [...(versions.get(v) ?? []), f]); }
const clash = [...versions.values()].filter((l) => l.length > 1);
if (clash.length) { console.error(`Two migrations share a version; rename one first:\n  ${clash.map((l) => l.join("  and  ")).join("\n  ")}`); process.exit(1); }

if (!existsSync(envFile)) { console.error(`${envFile} not found.`); process.exit(1); }
const env = readFileSync(envFile, "utf8");
const url = (env.match(/^SUPABASE_DB_URL=(.*)$/m) ?? [])[1]?.trim();
if (!url) { console.error(`SUPABASE_DB_URL is empty in ${envFile} (Dashboard → Connect → Direct connection string, with your database password).`); process.exit(1); }

// which project this is, from the address alone (no password, nothing secret)
const target = (() => {
  const u = new URL(url);
  if (/^(127\.0\.0\.1|localhost|\[::1\])$/.test(u.hostname)) return { ref: "local", host: `${u.hostname}:${u.port || 5432}` };
  const ref = u.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/)?.[1] ?? decodeURIComponent(u.username).match(/^postgres\.([a-z0-9]+)$/)?.[1] ?? "unknown";
  return { ref, host: u.hostname };
})();
console.log(`Target: project ${target.ref} at ${target.host} (from ${envFile})${dry ? " — dry run, nothing will change" : ""}`);
if (expect && expect !== target.ref) { console.error(`Stopped: expected project ${expect}, but ${envFile} points at ${target.ref}. Nothing was changed.`); process.exit(1); }

// The direct address (db.<ref>.supabase.co) only works over IPv6. On IPv4-only networks, use Supabase's session
// pooler for the same database: user postgres.<ref> on aws-<n>-<region>.pooler.supabase.com:5432.
const REGIONS = ["us-east-1", "us-east-2", "us-west-1", "us-west-2", "ca-central-1", "sa-east-1", "eu-west-1", "eu-west-2", "eu-west-3", "eu-central-1", "eu-central-2", "eu-north-1", "ap-south-1", "ap-southeast-1", "ap-southeast-2", "ap-northeast-1", "ap-northeast-2"];
const hide = (m) => String(m).split(url).join("<connection string>");
async function open(connectionString) { const c = new pg.Client({ connectionString, ssl: target.ref === "local" ? false : { rejectUnauthorized: false }, connectionTimeoutMillis: 8000 }); await c.connect(); return c; }
let client;
try { client = await open(url); }
catch (e) {
  const u = new URL(url), ref = u.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/)?.[1];
  if (!ref || !/ENOTFOUND|ENOENT|EHOSTUNREACH|ENETUNREACH|timeout/i.test(String(e.message))) { console.error(`Couldn't connect to the database: ${hide(e.message)}`); process.exit(1); }
  console.log("Direct address not reachable (IPv6 only); finding the session pooler…");
  for (const n of [0, 1]) for (const region of REGIONS) {
    if (client) break;
    const p = new URL(url); p.hostname = `aws-${n}-${region}.pooler.supabase.com`; p.port = "5432"; p.username = `postgres.${ref}`;
    try { client = await open(p.toString()); console.log(`Connected through the session pooler (${region}).`); }
    catch { /* not this region */ }
  }
  if (!client) { console.error("Couldn't reach the database. Copy the “Session pooler” connection string from Dashboard → Connect into SUPABASE_DB_URL."); process.exit(1); }
}
let done;
if (dry) {
  // the whole session is read-only in a dry run: the database itself refuses any write
  await client.query("set session characteristics as transaction read only");
  const has = (await client.query("select to_regclass('app_private.migrations') as t")).rows[0].t;
  done = new Set(has ? (await client.query("select name from app_private.migrations")).rows.map((r) => r.name) : []);
} else {
  await client.query("create schema if not exists app_private; create table if not exists app_private.migrations (name text primary key, applied_at timestamptz not null default now());");
  done = new Set((await client.query("select name from app_private.migrations")).rows.map((r) => r.name));
}
let applied = 0;
for (const f of files) {
  if (done.has(f)) { console.log(`  already applied  ${f}`); continue; }
  if (dry) { console.log(`  would apply      ${f}`); applied++; continue; }
  const sql = readFileSync(`supabase/migrations/${f}`, "utf8");
  try {
    await client.query("begin");
    await client.query(sql);
    await client.query("insert into app_private.migrations (name) values ($1)", [f]);
    await client.query("commit");
    console.log(`  ✓ applied        ${f}`); applied++;
  } catch (e) {
    await client.query("rollback");
    console.error(`  ✗ failed         ${f}: ${e.message}`);
    await client.end(); process.exit(1);
  }
}
await client.end();
console.log(dry ? `${applied} migration(s) would be applied.` : applied ? `${applied} migration(s) applied.` : "Database is up to date.");
