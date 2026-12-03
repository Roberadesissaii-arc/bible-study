// How scripts/db-migrate.mjs connects to a Supabase database. Every remote connection is the equivalent of libpq's
// sslmode=verify-full: TLS 1.2 or later, the server's certificate must chain to the Supabase CA in SUPABASE_DB_CA (and
// only to it: Node's own root list is not used), and the certificate must name the host connected to. There is no
// fallback to an unverified or unencrypted connection. Plain TCP is used only for a local stack on this computer
// (127.0.0.1, localhost, [::1]), which has no TLS.
//
// The driver is node-postgres (pg). Two of its behaviours matter here:
// - it parses ssl settings out of a connection string (sslmode, sslrootcert, ssl, uselibpqcompat…) and lets them
//   override the `ssl` option given beside it; `?sslmode=no-verify` turns verification off and `?sslmode=disable`
//   turns TLS off. So the string is never handed to pg: host, port, user, password and database are read from it here,
//   and any query parameter except `sslmode=verify-full` is refused.
// - with an explicit `ssl` object it ignores PGSSLMODE and the other PG* variables for TLS.
import { readFileSync } from "node:fs";
import { X509Certificate } from "node:crypto";
import { checkServerIdentity } from "node:tls";

const LOOPBACK = /^(127\.0\.0\.1|localhost|\[::1\])$/;

/** which project a connection string points at, from the address alone (no password, nothing secret) */
export function targetOf(url) {
  const u = new URL(url);
  if (LOOPBACK.test(u.hostname)) return { ref: "local", host: `${u.hostname}:${u.port || 5432}`, local: true };
  const ref = u.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/)?.[1] ?? decodeURIComponent(u.username).match(/^postgres\.([a-z0-9]+)$/)?.[1] ?? "unknown";
  return { ref, host: u.hostname, local: false };
}

/** the CA certificate(s) in the file at `path`, as PEM; throws unless every certificate in it is a current CA */
export function loadCa(path) {
  if (!path) throw new Error("SUPABASE_DB_CA isn't set. Download the CA certificate (Dashboard → Database → Settings → SSL Configuration → Download certificate) and set SUPABASE_DB_CA to its path in the env file. The connection is never made without it.");
  let pem;
  try { pem = readFileSync(path, "utf8"); } catch (e) { throw new Error(`SUPABASE_DB_CA: can't read ${path} (${e.code ?? e.message}).`, { cause: e }); }
  const blocks = pem.match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g);
  if (!blocks) throw new Error(`SUPABASE_DB_CA: ${path} holds no PEM certificate.`);
  for (const b of blocks) {
    let c;
    try { c = new X509Certificate(b); } catch (e) { throw new Error(`SUPABASE_DB_CA: ${path} holds a certificate that can't be read.`, { cause: e }); }
    if (!c.ca) throw new Error(`SUPABASE_DB_CA: ${path} is not a CA certificate (${c.subject.replace(/\n/g, ", ")}). Use the one from the dashboard's SSL Configuration.`);
    if (Date.parse(c.validTo) < Date.now()) throw new Error(`SUPABASE_DB_CA: the certificate in ${path} expired on ${c.validTo}. Download the current one from the dashboard.`);
  }
  return blocks.join("\n");
}

/** TLS options for pg: verify-full against `ca` only */
export function verifiedTls(ca) {
  if (!ca) throw new Error("No CA certificate given, so the connection can't be verified.");
  return { ca, rejectUnauthorized: true, checkServerIdentity, minVersion: "TLSv1.2" };
}

/** pg client options for `url`. Remote: verify-full with `ca`. The connection string itself is never passed to pg. */
export function clientConfig(url, ca) {
  const u = new URL(url);
  if (!/^postgres(ql)?:$/.test(u.protocol)) throw new Error("SUPABASE_DB_URL must start with postgresql://.");
  for (const [key, value] of u.searchParams) {
    if (key === "sslmode" && value === "verify-full") continue;
    throw new Error(`SUPABASE_DB_URL has "?${key}=…" in it, which could change how the connection is secured. Remove everything from the "?" on: TLS is always verify-full, and the CA comes from SUPABASE_DB_CA.`);
  }
  const t = targetOf(url);
  const config = {
    host: u.hostname.replace(/^\[|\]$/g, ""),
    port: Number(u.port || 5432),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: decodeURIComponent(u.pathname.slice(1)) || "postgres",
    connectionTimeoutMillis: 8000,
  };
  return { ...config, ssl: t.local ? false : verifiedTls(ca) };
}

const TLS_CODES = new Set(["SELF_SIGNED_CERT_IN_CHAIN", "DEPTH_ZERO_SELF_SIGNED_CERT", "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "UNABLE_TO_GET_ISSUER_CERT", "UNABLE_TO_GET_ISSUER_CERT_LOCALLY", "CERT_HAS_EXPIRED", "CERT_NOT_YET_VALID", "CERT_UNTRUSTED", "CERT_REJECTED", "CERT_SIGNATURE_FAILURE", "INVALID_PURPOSE", "ERR_TLS_CERT_ALTNAME_INVALID"]);
/** true when TLS failed: the certificate didn't verify (untrusted, expired, another host's) or the server refused TLS */
export const isTlsFailure = (e) => TLS_CODES.has(e?.code) || /does not support SSL/.test(String(e?.message));

/** after connect, before any query: a remote connection must be TLS with a verified certificate, or it is closed */
export async function assertVerified(client, local) {
  if (local) return;
  const s = client.connection?.stream;
  if (s?.encrypted === true && s.authorized === true) return;
  await client.end().catch(() => {});
  throw new Error("The connection isn't encrypted with a verified certificate, so it was closed before any query ran.");
}
