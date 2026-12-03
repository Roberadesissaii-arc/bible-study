// Connection safety for scripts/db-migrate.mjs: verify-full TLS against a pinned CA, ssl settings in the connection
// string refused, --expect checked before connecting, nothing secret printed. No real database is used: a fake
// Postgres server on 127.0.0.2 answers the SSL request and presents certificates made by openssl for this run.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer, type Server, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TLSSocket } from "node:tls";
import { assertVerified, clientConfig, isTlsFailure, loadCa, targetOf, verifiedTls } from "../scripts/db-connect.mjs";

const pg = createRequire(import.meta.url)("pg");
const HOST = "127.0.0.2"; // loopback, but not one the script treats as a local stack, so TLS is required
const PASSWORD = "S3cret!pw-db";

let dir = "";
const pem = (name: string) => readFileSync(join(dir, name), "utf8");
function openssl(...args: string[]) { execFileSync("openssl", args, { cwd: dir, stdio: "pipe" }); }
function makeCa(name: string) {
  writeFileSync(join(dir, `${name}.cnf`), `[req]\ndistinguished_name=dn\nprompt=no\n[dn]\nCN=${name}\n[v3]\nbasicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\n`);
  openssl("req", "-x509", "-config", `${name}.cnf`, "-extensions", "v3", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-keyout", `${name}.key`, "-out", `${name}.crt`, "-days", "2");
}
function makeLeaf(name: string, ca: string, san: string) {
  writeFileSync(join(dir, `${name}.cnf`), `[req]\ndistinguished_name=dn\nprompt=no\n[dn]\nCN=${name}\n`);
  writeFileSync(join(dir, `${name}.ext`), `basicConstraints=CA:FALSE\nsubjectAltName=${san}\nauthorityKeyIdentifier=keyid\n`);
  openssl("req", "-new", "-config", `${name}.cnf`, "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-keyout", `${name}.key`, "-out", `${name}.csr`);
  openssl("x509", "-req", "-in", `${name}.csr`, "-CA", `${ca}.crt`, "-CAkey", `${ca}.key`, "-CAcreateserial", "-out", `${name}.crt`, "-days", "2", "-extfile", `${name}.ext`);
}

/** a fake Postgres: answers the SSL request, then (over TLS) accepts any startup message */
async function fakePostgres(leaf: string | null) {
  const seen = { connections: 0, startup: false, plaintextAfterRefusal: false };
  const sockets = new Set<Socket>();
  const server: Server = createServer((sock) => {
    seen.connections++; sockets.add(sock); sock.on("error", () => {});
    sock.once("data", () => {
      if (!leaf) { sock.write("N"); sock.on("data", () => { seen.plaintextAfterRefusal = true; }); return; }
      sock.write("S");
      const t = new TLSSocket(sock, { isServer: true, key: pem(`${leaf}.key`), cert: pem(`${leaf}.crt`) });
      t.on("error", () => {});
      t.once("data", () => {
        seen.startup = true;
        const authOk = Buffer.from([0x52, 0, 0, 0, 8, 0, 0, 0, 0]), ready = Buffer.from([0x5a, 0, 0, 0, 5, 0x49]);
        t.write(Buffer.concat([authOk, ready]));
      });
    });
  });
  await new Promise<void>((r) => server.listen(0, HOST, r));
  const port = (server.address() as { port: number }).port;
  const close = () => new Promise<void>((r) => { for (const s of sockets) s.destroy(); server.close(() => r()); });
  return { port, seen, close };
}
const clientFor = (port: number, ca: string) => new pg.Client({ host: HOST, port, user: "u", password: PASSWORD, database: "postgres", connectionTimeoutMillis: 4000, ssl: verifiedTls(ca) });

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "db-tls-"));
  makeCa("trusted-ca"); makeCa("rogue-ca");
  makeLeaf("good", "trusted-ca", `IP:${HOST}`);
  makeLeaf("other-name", "trusted-ca", "DNS:db.example.test");
  makeLeaf("imposter", "rogue-ca", `IP:${HOST}`);
});
afterAll(() => { if (dir) rmSync(dir, { recursive: true, force: true }); });

describe("connection settings", () => {
  it("reads the project from the address alone", () => {
    expect(targetOf(`postgresql://postgres.abcref:${PASSWORD}@aws-0-us-west-2.pooler.supabase.com:5432/postgres`)).toEqual({ ref: "abcref", host: "aws-0-us-west-2.pooler.supabase.com", local: false });
    expect(targetOf("postgresql://postgres:x@db.abcref.supabase.co:5432/postgres").ref).toBe("abcref");
    expect(targetOf("postgresql://postgres:x@127.0.0.1:54322/postgres")).toMatchObject({ ref: "local", local: true });
    expect(targetOf("postgresql://postgres:x@127.0.0.2:5432/postgres")).toMatchObject({ ref: "unknown", local: false });
  });

  it("gives pg verify-full TLS and never the connection string", () => {
    const ca = pem("trusted-ca.crt");
    const c = clientConfig(`postgresql://postgres.abcref:${encodeURIComponent(PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:5432/postgres`, ca);
    expect(c).not.toHaveProperty("connectionString");
    expect(c).toMatchObject({ host: "aws-0-us-west-2.pooler.supabase.com", port: 5432, user: "postgres.abcref", password: PASSWORD, database: "postgres" });
    expect(c.ssl).toMatchObject({ ca, rejectUnauthorized: true, minVersion: "TLSv1.2" });
    expect(typeof (c.ssl as { checkServerIdentity?: unknown }).checkServerIdentity).toBe("function");
  });

  it("refuses ssl settings (or anything else) in the connection string, so they can't override verify-full", () => {
    const ca = pem("trusted-ca.crt");
    for (const q of ["sslmode=disable", "sslmode=no-verify", "sslmode=require", "sslmode=prefer", "sslmode=verify-ca", "sslrootcert=/tmp/x.crt", "ssl=0", "ssl=true", "uselibpqcompat=true", "sslnegotiation=direct", "host=evil.example", "options=-c%20x=y"]) {
      expect(() => clientConfig(`postgresql://postgres.abcref:pw@aws-0-us-west-2.pooler.supabase.com:5432/postgres?${q}`, ca), q).toThrow(/Remove everything from the "\?" on/);
    }
    expect(clientConfig("postgresql://postgres.abcref:pw@aws-0-us-west-2.pooler.supabase.com:5432/postgres?sslmode=verify-full", ca).ssl).toMatchObject({ rejectUnauthorized: true });
  });

  it("needs a CA for a remote database; a local stack on this computer uses none", () => {
    expect(() => clientConfig("postgresql://postgres.abcref:pw@aws-0-us-west-2.pooler.supabase.com:5432/postgres", undefined)).toThrow(/No CA certificate/);
    expect(() => verifiedTls("")).toThrow(/No CA certificate/);
    expect(clientConfig("postgresql://postgres:pw@127.0.0.1:54322/postgres", undefined).ssl).toBe(false);
  });

  it("loads only a readable, current CA certificate", () => {
    expect(() => loadCa(undefined)).toThrow(/SUPABASE_DB_CA isn't set/);
    expect(() => loadCa(join(dir, "missing.crt"))).toThrow(/can't read/);
    writeFileSync(join(dir, "junk.crt"), "not a certificate");
    expect(() => loadCa(join(dir, "junk.crt"))).toThrow(/no PEM certificate/);
    expect(() => loadCa(join(dir, "good.crt"))).toThrow(/is not a CA certificate/);
    expect(loadCa(join(dir, "trusted-ca.crt"))).toContain("BEGIN CERTIFICATE");
  });
});

describe("TLS against a fake server", () => {
  it("connects, encrypted and verified, when the certificate chains to the CA and names the host", async () => {
    const srv = await fakePostgres("good");
    const c = clientFor(srv.port, pem("trusted-ca.crt"));
    try {
      await c.connect();
      await expect(assertVerified(c, false)).resolves.toBeUndefined();
      const s = c.connection.stream;
      expect(s.encrypted).toBe(true);
      expect(s.authorized).toBe(true);
      expect(["TLSv1.2", "TLSv1.3"]).toContain(s.getProtocol());
      expect(srv.seen.startup).toBe(true);
    } finally { await c.end().catch(() => {}); await srv.close(); }
  });

  for (const [name, leaf, ca, code] of [
    ["a certificate from another CA", "imposter", "trusted-ca.crt", /UNABLE_TO_VERIFY_LEAF_SIGNATURE|UNABLE_TO_GET_ISSUER_CERT/],
    ["a certificate for another host name", "other-name", "trusted-ca.crt", /ERR_TLS_CERT_ALTNAME_INVALID/],
    ["a server presenting the CA's own certificate as its leaf", "rogue-ca", "trusted-ca.crt", /DEPTH_ZERO_SELF_SIGNED_CERT|SELF_SIGNED|INVALID_PURPOSE/],
    ["the trusted CA's own certificate presented as a server certificate", "trusted-ca", "trusted-ca.crt", /INVALID_PURPOSE|ERR_TLS_CERT_ALTNAME_INVALID/],
  ] as const) {
    it(`refuses ${name}, before the startup message (and so the password) is sent`, async () => {
      const srv = await fakePostgres(leaf);
      const c = clientFor(srv.port, pem(ca));
      try {
        const err = await c.connect().then(() => null, (e: unknown) => e);
        expect(err).not.toBeNull();
        expect((err as { code?: string }).code).toMatch(code);
        expect(isTlsFailure(err)).toBe(true);
        expect(srv.seen.startup).toBe(false);
      } finally { await c.end().catch(() => {}); await srv.close(); }
    });
  }

  it("never falls back to plaintext when the server refuses TLS", async () => {
    const srv = await fakePostgres(null);
    const c = clientFor(srv.port, pem("trusted-ca.crt"));
    try {
      const err = await c.connect().then(() => null, (e: unknown) => e);
      expect(String((err as Error)?.message)).toMatch(/does not support SSL/);
      expect(isTlsFailure(err)).toBe(true);
      await new Promise((r) => setTimeout(r, 100));
      expect(srv.seen.plaintextAfterRefusal).toBe(false);
    } finally { await c.end().catch(() => {}); await srv.close(); }
  });

  it("assertVerified closes a remote connection that isn't encrypted and verified", async () => {
    for (const stream of [undefined, { encrypted: false }, { encrypted: true, authorized: false }]) {
      let ended = false;
      const fake = { connection: { stream }, end: async () => { ended = true; } };
      await expect(assertVerified(fake, false)).rejects.toThrow(/isn't encrypted with a verified certificate/);
      expect(ended).toBe(true);
    }
  });
});

describe("db-migrate.mjs stops before connecting", () => {
  // async, so the fake server in this process can answer while the script runs
  function run(envText: string, ...args: string[]): Promise<{ code: number | null; out: string }> {
    const envFile = join(dir, `env-${Math.random().toString(36).slice(2)}.local`);
    writeFileSync(envFile, envText);
    return new Promise((resolve) => {
      const p = spawn(process.execPath, ["scripts/db-migrate.mjs", "--env", envFile, ...args], { timeout: 20_000 });
      let out = "";
      p.stdout.on("data", (d) => { out += d; }); p.stderr.on("data", (d) => { out += d; });
      p.on("close", (code) => resolve({ code, out }));
    });
  }
  const urlFor = (port: number, extra = "") => `postgresql://postgres.testref:${encodeURIComponent(PASSWORD)}@${HOST}:${port}/postgres${extra}`;

  it("on a wrong --expect, a missing CA, or ssl settings in the string; prints no password or connection string", async () => {
    const srv = await fakePostgres("good");
    try {
      const url = urlFor(srv.port);
      const ca = `SUPABASE_DB_CA=${join(dir, "trusted-ca.crt")}`;
      const cases = [
        { env: `SUPABASE_DB_URL=${url}\n${ca}\n`, args: ["--expect", "otherref", "--dry"], msg: /Stopped: expected project otherref, but .* points at testref/ },
        { env: `SUPABASE_DB_URL=${url}\n`, args: ["--expect", "testref", "--dry"], msg: /Stopped before connecting: SUPABASE_DB_CA isn't set/ },
        { env: `SUPABASE_DB_URL=${url}\nSUPABASE_DB_CA=${join(dir, "missing.crt")}\n`, args: ["--dry"], msg: /Stopped before connecting: SUPABASE_DB_CA: can't read/ },
        { env: `SUPABASE_DB_URL=${urlFor(srv.port, "?sslmode=no-verify")}\n${ca}\n`, args: ["--dry"], msg: /Stopped before connecting: SUPABASE_DB_URL has "\?sslmode=…"/ },
        { env: `SUPABASE_DB_URL=${urlFor(srv.port, "?sslmode=disable")}\n${ca}\n`, args: ["--dry"], msg: /Stopped before connecting: SUPABASE_DB_URL has "\?sslmode=…"/ },
      ];
      for (const k of cases) {
        const r = await run(k.env, ...k.args);
        expect(r.code, r.out).toBe(1);
        expect(r.out).toMatch(k.msg);
        expect(r.out).not.toContain(PASSWORD);
        expect(r.out).not.toContain(encodeURIComponent(PASSWORD));
        expect(r.out).not.toContain("postgresql://");
      }
      expect(srv.seen.connections).toBe(0);
    } finally { await srv.close(); }
  });

  it("stops on an untrusted certificate without sending the startup message or printing secrets", async () => {
    const srv = await fakePostgres("imposter");
    try {
      const r = await run(`SUPABASE_DB_URL=${urlFor(srv.port)}\nSUPABASE_DB_CA=${join(dir, "trusted-ca.crt")}\n`, "--expect", "testref", "--dry");
      expect(r.code, r.out).toBe(1);
      expect(r.out).toMatch(/TLS: verify-full/);
      expect(r.out).toMatch(/Stopped: the database's certificate didn't verify \((UNABLE_TO_VERIFY_LEAF_SIGNATURE|UNABLE_TO_GET_ISSUER_CERT)/);
      expect(r.out).not.toContain(PASSWORD);
      expect(r.out).not.toContain("postgresql://");
      expect(srv.seen.connections).toBe(1);
      expect(srv.seen.startup).toBe(false);
    } finally { await srv.close(); }
  });
});
