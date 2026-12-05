// Read-only check of the API roles' table privileges (post-launch audit F20). Fails when anon or authenticated hold
// TRUNCATE, TRIGGER or REFERENCES on anything in public (row-level security doesn't cover TRUNCATE), when anon may write
// anywhere, when server_records is open to either role, or when new tables would get those privileges by default.
//   node scripts/grants-check.mjs [--env <file>] [--expect <project-ref>]
// The whole session is read-only: the database itself refuses any write. Prints relation names and privileges only.
import { readFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import pg from "pg";
import { assertVerified, clientConfig, loadCa, targetOf } from "./db-connect.mjs";

const FORBIDDEN = { trunc: "TRUNCATE", trig: "TRIGGER", refs: "REFERENCES" };

/** Problems in a privilege matrix ({t, role, sel, ins, upd, del, trunc, refs, trig}) and the public default ACLs. */
export function grantProblems(rows, defaultAcls = []) {
  const out = [];
  for (const x of rows) {
    for (const [k, name] of Object.entries(FORBIDDEN)) if (x[k]) out.push(`${x.role} holds ${name} on ${x.t}`);
    if (x.role === "anon" && (x.ins || x.upd || x.del)) out.push(`anon may write ${x.t}`);
    if (x.t === "server_records" && (x.sel || x.ins || x.upd || x.del)) out.push(`${x.role} may use server_records`);
  }
  // table defaults (type r): "anon=arwdDxtm/postgres"; D = TRUNCATE, x = REFERENCES, t = TRIGGER. Only postgres's
  // defaults count: migrations run as postgres, so it owns every app table. supabase_admin's defaults belong to the
  // platform; postgres can't change them, and no app table is made by supabase_admin.
  for (const d of defaultAcls) if (d.type === "r" && d.owner === "postgres")
    for (const m of String(d.acl).matchAll(/(anon|authenticated)=([a-zA-Z*]*)\//g))
      if (/[Dxt]/.test(m[2])) out.push(`new tables by ${d.owner} would give ${m[1]} ${[...m[2]].filter((c) => "Dxt".includes(c)).join("")}`);
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
  const envFile = opt("--env") ?? ".env.local", expect = opt("--expect");
  if (!existsSync(envFile)) { console.error(`${envFile} not found.`); process.exit(2); }
  const env = readFileSync(envFile, "utf8");
  const url = (env.match(/^SUPABASE_DB_URL=(.*)$/m) ?? [])[1]?.trim();
  if (!url) { console.error(`SUPABASE_DB_URL is empty in ${envFile}.`); process.exit(2); }
  const target = targetOf(url);
  console.log(`Target: project ${target.ref} at ${target.host} (from ${envFile}), read-only`);
  if (expect && expect !== target.ref) { console.error(`Stopped: expected project ${expect}, but ${envFile} points at ${target.ref}.`); process.exit(2); }
  const ca = target.local ? undefined : loadCa((env.match(/^SUPABASE_DB_CA=(.*)$/m) ?? [])[1]?.trim());
  const open = async (u) => { const c = new pg.Client(clientConfig(u, ca)); await c.connect(); await assertVerified(c, target.local); return c; };
  let db;
  try { db = await open(url); }
  catch (e) {
    // the direct address is IPv6 only; on IPv4 networks use the session pooler for the same database (as db-migrate does)
    const ref = new URL(url).hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/)?.[1];
    if (!ref || !/ENOTFOUND|ENOENT|EHOSTUNREACH|ENETUNREACH|timeout/i.test(String(e.message))) throw e;
    for (const n of [0, 1]) for (const region of ["us-west-2", "us-east-1", "us-east-2", "us-west-1", "eu-west-1", "eu-west-2", "eu-central-1", "ap-southeast-1"]) {
      if (db) break;
      const p = new URL(url); p.hostname = `aws-${n}-${region}.pooler.supabase.com`; p.port = "5432"; p.username = `postgres.${ref}`;
      try { db = await open(p.toString()); console.log(`Connected through the session pooler (${region}).`); } catch { /* not this region */ }
    }
    if (!db) throw new Error("couldn't reach the database (direct or session pooler)", { cause: e });
  }
  await db.query("set session characteristics as transaction read only");
  const P = { sel: "SELECT", ins: "INSERT", upd: "UPDATE", del: "DELETE", trunc: "TRUNCATE", refs: "REFERENCES", trig: "TRIGGER" };
  const rows = (await db.query(`select c.relname t, r.rolname role, ${Object.entries(P).map(([k, v]) => `has_table_privilege(r.oid, c.oid, '${v}') ${k}`).join(", ")}
    from pg_class c join pg_namespace n on n.oid = c.relnamespace cross join pg_roles r
    where n.nspname = 'public' and c.relkind in ('r','p','v','m','f') and r.rolname in ('anon','authenticated') order by 1, 2`)).rows;
  const acls = (await db.query(`select pg_get_userbyid(defaclrole) owner, defaclobjtype type, defaclacl::text acl from pg_default_acl where defaclnamespace = 'public'::regnamespace`)).rows;
  await db.end();
  const problems = grantProblems(rows, acls);
  console.log(`${rows.length / 2} relations checked for anon and authenticated.`);
  for (const p of problems) console.log(`  problem: ${p}`);
  console.log(problems.length ? `${problems.length} problem(s).` : "No problems.");
  process.exit(problems.length ? 1 : 0);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main().catch((e) => { console.error(`grants check failed: ${String(e.message).replace(/postgres(ql)?:\/\/\S+/g, "<db>")}`); process.exit(2); });
