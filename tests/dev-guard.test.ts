import { createHash } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { devGuard, supabaseRef, PRODUCTION_SUPABASE_REF_HASHES } from "../server/dev-guard";
import { admit, localRuntime, setRuntime } from "../server/runtime";

// a stand-in production ref, listed the same way the real one is (by its SHA-256)
const PROD_REF = "zyxwvutsrqponmlkjihg";
const PROD = `https://${PROD_REF}.supabase.co`;
beforeAll(() => { PRODUCTION_SUPABASE_REF_HASHES.push(createHash("sha256").update(PROD_REF).digest("hex")); });
const STAGING = "https://abcdefghijklmnopqrst.supabase.co";
const secrets = { SUPABASE_SECRET_KEY: "s", SUPABASE_DB_URL: "postgresql://x", SUPABASE_SERVICE_ROLE_KEY: "r" };

describe("F23 the dev server never touches production by default", () => {
  it("lists production refs only as SHA-256 hashes", () => {
    for (const h of PRODUCTION_SUPABASE_REF_HASHES) expect(h).toMatch(/^[0-9a-f]{64}$/);
  });
  it("reads the project ref of a hosted Supabase URL", () => {
    expect(supabaseRef(PROD)).toBe(PROD_REF);
    expect(supabaseRef("http://127.0.0.1:54321")).toBeNull();
    expect(supabaseRef("not a url")).toBeNull();
  });
  it("a dev server pointed at production runs cloud off, with no Supabase address or secret for the API routes", () => {
    const g = devGuard({ VITE_SUPABASE_URL: PROD, SUPABASE_URL: PROD, ...secrets, DEEPSEEK_API_KEY: "d" }, "development", "serve");
    expect(g.cloud).toBe(false);
    expect(g.production).toBe(true);
    expect(g.serverEnv.VITE_CLOUD).toBe("off");
    for (const k of ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_DB_URL"]) expect(g.serverEnv[k]).toBeUndefined();
    expect(g.serverEnv.DEEPSEEK_API_KEY).toBe("d");
    expect(g.note).toMatch(/PRODUCTION/);
  });
  it("only the page's URL pointing at production is enough to turn the cloud off", () => {
    expect(devGuard({ VITE_SUPABASE_URL: PROD }, "development", "serve").cloud).toBe(false);
    expect(devGuard({ SUPABASE_URL: PROD, ...secrets }, "development", "serve").cloud).toBe(false);
  });
  it("vite preview and dev:https are guarded too (they are `serve`)", () => {
    expect(devGuard({ VITE_SUPABASE_URL: PROD, SUPABASE_URL: PROD }, "production", "serve").cloud).toBe(false);
    expect(devGuard({ VITE_SUPABASE_URL: PROD, SUPABASE_URL: PROD }, "https", "serve").cloud).toBe(false);
  });
  it("connects to production only when asked for in so many words", () => {
    const g = devGuard({ VITE_SUPABASE_URL: PROD, SUPABASE_URL: PROD, ...secrets, DEV_ALLOW_PRODUCTION: "1" }, "development", "serve");
    expect(g.cloud).toBe(true);
    expect(g.serverEnv.SUPABASE_SECRET_KEY).toBe("s");
    expect(g.note).toMatch(/WRITES/);
    expect(devGuard({ VITE_SUPABASE_URL: PROD, DEV_ALLOW_PRODUCTION: "true" }, "development", "serve").cloud).toBe(false);
  });
  it("a staging or local project is used as configured", () => {
    expect(devGuard({ VITE_SUPABASE_URL: STAGING, SUPABASE_URL: STAGING, ...secrets }, "development", "serve")).toMatchObject({ cloud: true, production: false, note: null });
    expect(devGuard({ VITE_SUPABASE_URL: "http://127.0.0.1:54321", SUPABASE_URL: "http://127.0.0.1:54321" }, "development", "serve").cloud).toBe(true);
  });
  it("an extra production ref can be named", () => {
    expect(devGuard({ VITE_SUPABASE_URL: STAGING, PRODUCTION_SUPABASE_REF: "abcdefghijklmnopqrst" }, "development", "serve").cloud).toBe(false);
  });
  it("tests and e2e are always cloud off, also when built", () => {
    for (const mode of ["test", "e2e"]) for (const command of ["serve", "build"] as const) expect(devGuard({ VITE_SUPABASE_URL: STAGING, SUPABASE_URL: STAGING, ...secrets }, mode, command).cloud).toBe(false);
  });
  it("a normal build (the hosted server) is unchanged", () => {
    const env = { VITE_SUPABASE_URL: PROD, SUPABASE_URL: PROD, ...secrets };
    const g = devGuard(env, "production", "build");
    expect(g.cloud).toBe(true);
    expect(g.serverEnv).toBe(env);
  });
});

describe("F23 the owner's paid-route privileges on the dev server need DEV_OWNER=1", () => {
  const req = { headers: { origin: "http://127.0.0.1:5173", host: "127.0.0.1:5173" }, socket: { remoteAddress: "127.0.0.1" } };
  it("refuses a request without an account by default", async () => {
    setRuntime(localRuntime);
    expect(await admit(req, "guide", 1, {})).toEqual({ status: 403, error: "dev_owner_off" });
  });
  it("gives the owner's limits when DEV_OWNER=1", async () => {
    setRuntime(localRuntime);
    const r = await admit(req, "guide", 1, { DEV_OWNER: "1" });
    expect(r).toEqual({ uid: "owner" });
  });
  it("the hosted server is unchanged: no account means sign in", async () => {
    setRuntime({ ...localRuntime, requireUser: true });
    try { expect(await admit(req, "guide", 1, { DEV_OWNER: "1" })).toEqual({ status: 401, error: "sign_in_required" }); }
    finally { setRuntime(localRuntime); }
  });
});
