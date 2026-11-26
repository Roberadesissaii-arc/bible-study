// Applies the database migrations in supabase/migrations (in name order) to the Supabase project, once each.
//   npm run db:migrate            needs SUPABASE_DB_URL in .env.local (Dashboard → Connect → Direct → connection string)
// Applied migrations are recorded in app_private.migrations, so running it again only applies new ones.
// The connection string (which contains the database password) is never printed.
import { readFileSync, readdirSync } from "node:fs";
import pg from "pg";

const env = readFileSync(".env.local", "utf8");
const url = (env.match(/^SUPABASE_DB_URL=(.*)$/m) ?? [])[1]?.trim();
if (!url) { console.error("SUPABASE_DB_URL is empty in .env.local (Dashboard → Connect → Direct connection string, with your database password)."); process.exit(1); }

// The direct address (db.<ref>.supabase.co) only works over IPv6. On IPv4-only networks, use Supabase's session
// pooler for the same database: user postgres.<ref> on aws-<n>-<region>.pooler.supabase.com:5432.
const REGIONS = ["us-east-1", "us-east-2", "us-west-1", "us-west-2", "ca-central-1", "sa-east-1", "eu-west-1", "eu-west-2", "eu-west-3", "eu-central-1", "eu-central-2", "eu-north-1", "ap-south-1", "ap-southeast-1", "ap-southeast-2", "ap-northeast-1", "ap-northeast-2"];
const hide = (m) => String(m).split(url).join("<connection string>");
async function open(connectionString) { const c = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 8000 }); await c.connect(); return c; }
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
await client.query("create schema if not exists app_private; create table if not exists app_private.migrations (name text primary key, applied_at timestamptz not null default now());");
const done = new Set((await client.query("select name from app_private.migrations")).rows.map((r) => r.name));
const files = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort();
let applied = 0;
for (const f of files) {
  if (done.has(f)) { console.log(`  already applied  ${f}`); continue; }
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
console.log(applied ? `${applied} migration(s) applied.` : "Database is up to date.");
