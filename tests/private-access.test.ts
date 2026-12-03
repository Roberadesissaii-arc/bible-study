// Private access: the server's check of Cloudflare Access tokens (server/access.ts), with a throw-away RSA key.
import { describe, expect, it } from "vitest";
import { generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { accessConfig, accessExempt, makeAccessGate } from "../server/access";

const TEAM = "https://bibletest.cloudflareaccess.com", AUD = "aud-tag-1";
const pair = () => { const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 }); return { publicKey, privateKey }; };
const A = pair(), B = pair();
const jwk = (k: KeyObject, kid: string) => ({ ...(k.export({ format: "jwk" }) as object), kid, alg: "RS256", kty: "RSA" });
const b64 = (x: object | Buffer) => (Buffer.isBuffer(x) ? x : Buffer.from(JSON.stringify(x))).toString("base64url");
const now = 1_800_000_000_000;
function token(over: Record<string, unknown> = {}, opt: { kid?: string; key?: KeyObject; alg?: string } = {}) {
  const head = b64({ alg: opt.alg ?? "RS256", kid: opt.kid ?? "k1", typ: "JWT" });
  const body = b64({ iss: TEAM, aud: [AUD], email: "owner@example.test", exp: now / 1000 + 600, iat: now / 1000, nbf: now / 1000, ...over });
  return `${head}.${body}.${b64(sign("RSA-SHA256", Buffer.from(`${head}.${body}`), opt.key ?? A.privateKey))}`;
}
const gate = (keys = [jwk(A.publicKey, "k1")], extra: { calls?: { n: number }; clock?: { t: number } } = {}) =>
  makeAccessGate({ team: TEAM, aud: [AUD] }, { now: () => extra.clock?.t ?? now, fetchKeys: async () => { if (extra.calls) extra.calls.n++; return keys; } });

describe("private access: configuration", () => {
  it("is off with neither variable, on with both, and refuses everything when half-set or wrong", () => {
    expect(accessConfig({})).toBeNull();
    expect(accessConfig({ ACCESS_TEAM_DOMAIN: TEAM + "/", ACCESS_AUD: " a , b " })).toEqual({ team: TEAM, aud: ["a", "b"] });
    expect(accessConfig({ ACCESS_TEAM_DOMAIN: TEAM })).toBe("invalid");
    expect(accessConfig({ ACCESS_AUD: AUD })).toBe("invalid");
    expect(accessConfig({ ACCESS_TEAM_DOMAIN: "https://evil.example.com", ACCESS_AUD: AUD })).toBe("invalid");
    expect(accessConfig({ ACCESS_TEAM_DOMAIN: "http://bibletest.cloudflareaccess.com", ACCESS_AUD: AUD })).toBe("invalid");
    expect(accessConfig({ ACCESS_TEAM_DOMAIN: "http://127.0.0.1:9", ACCESS_AUD: AUD })).toBe("invalid"); // only with the test switch
    expect(accessConfig({ ACCESS_TEAM_DOMAIN: "http://127.0.0.1:9", ACCESS_AUD: AUD, ACCESS_ALLOW_TEST_ISSUER: "1" })).toEqual({ team: "http://127.0.0.1:9", aud: [AUD] });
  });
  it("lets only the deploy health check through without a token", () => {
    expect(accessExempt("GET", "/api/ready")).toBe(true);
    expect(accessExempt("HEAD", "/api/ready")).toBe(true);
    expect(accessExempt("POST", "/api/ready")).toBe(false);
    for (const p of ["/", "/api/health", "/api/ready/", "/api/readyx", "/api/drama/GEN-1.mp3", "/manifest.webmanifest", "/sw.js"]) expect(accessExempt("GET", p)).toBe(false);
    expect(accessExempt("GET", "/api/health", "/api/health")).toBe(true); // production's older server checks /api/health
    expect(accessExempt("GET", "/api/ready", "/api/health")).toBe(false);
  });
  it("lets the email logo through, and nothing that merely looks like it", () => {
    expect(accessExempt("GET", "/email-logo.png")).toBe(true);
    expect(accessExempt("HEAD", "/email-logo.png", "/api/health")).toBe(true);
    expect(accessExempt("POST", "/email-logo.png")).toBe(false);
    for (const p of ["/email-logo.png/", "/email-logo.png/../index.html", "/email-logo.PNG", "/email-logo.png.map", "/icons/email-logo.png", "/email%2Dlogo.png", "//email-logo.png"]) expect(accessExempt("GET", p)).toBe(false);
  });
});

describe("private access: tokens", () => {
  it("accepts a valid token for this application and returns its email", async () => {
    expect(await gate()(token())).toEqual({ ok: true, email: "owner@example.test" });
    expect((await gate()(token({ aud: AUD }))).ok).toBe(true); // aud as a single string
  });
  it("refuses a missing, malformed or unsigned token", async () => {
    const g = gate();
    expect(await g(undefined)).toEqual({ ok: false, reason: "no_token" });
    expect(await g("")).toEqual({ ok: false, reason: "no_token" });
    expect(await g("a.b")).toEqual({ ok: false, reason: "malformed" });
    expect(await g("!!.!!.!!")).toEqual({ ok: false, reason: "malformed" });
    const t = token().split(".");
    expect(await g(`${b64({ alg: "none", kid: "k1" })}.${t[1]}.`)).toEqual({ ok: false, reason: "alg" });
    expect(await g(token({}, { alg: "HS256" }))).toEqual({ ok: false, reason: "alg" });
  });
  it("refuses a token signed by another key, or edited after signing", async () => {
    const g = gate();
    expect(await g(token({}, { key: B.privateKey }))).toEqual({ ok: false, reason: "signature" });
    const [h, , s] = token().split(".");
    expect(await g(`${h}.${b64({ iss: TEAM, aud: [AUD], email: "stranger@example.test", exp: now / 1000 + 600 })}.${s}`)).toEqual({ ok: false, reason: "signature" });
  });
  it("refuses another application's token, another issuer, and an expired or future token", async () => {
    const g = gate();
    expect(await g(token({ aud: ["someone-elses-app"] }))).toEqual({ ok: false, reason: "audience" });
    expect(await g(token({ iss: "https://other.cloudflareaccess.com" }))).toEqual({ ok: false, reason: "issuer" });
    expect(await g(token({ exp: now / 1000 - 1 }))).toEqual({ ok: false, reason: "expired" });
    expect(await g(token({ exp: undefined }))).toEqual({ ok: false, reason: "expired" });
    expect(await g(token({ nbf: now / 1000 + 120 }))).toEqual({ ok: false, reason: "not_yet" });
  });
  it("fails closed when the keys can't be fetched, and fetches new keys after Cloudflare rotates them", async () => {
    const down = makeAccessGate({ team: TEAM, aud: [AUD] }, { now: () => now, fetchKeys: async () => { throw new Error("offline"); } });
    expect(await down(token())).toEqual({ ok: false, reason: "keys_unavailable" });

    let keys = [jwk(A.publicKey, "k1")];
    const calls = { n: 0 }, clock = { t: now };
    const g = makeAccessGate({ team: TEAM, aud: [AUD] }, { now: () => clock.t, fetchKeys: async () => { calls.n++; return keys; } });
    expect((await g(token())).ok).toBe(true);
    keys = [jwk(B.publicKey, "k2")];
    expect(await g(token({}, { kid: "k2", key: B.privateKey }))).toEqual({ ok: false, reason: "unknown_key" }); // refetched under a minute ago
    clock.t += 61_000;
    expect((await g(token({ exp: clock.t / 1000 + 600 }, { kid: "k2", key: B.privateKey }))).ok).toBe(true);
    expect(calls.n).toBe(2);
  });
});
