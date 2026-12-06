import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { SITE_SESSION_KEY, adoptSession, issuedElsewhere, sessionKeyFor } from "../src/lib/sessionMove";

function store(init: Record<string, string>) {
  const m = new Map(Object.entries(init));
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
  };
}
const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const token = (iss: string) => `${b64({ alg: "HS256" })}.${b64({ iss, sub: "u1", role: "authenticated" })}.sig`;

describe("keeping visitors signed in when the site's Supabase moves", () => {
  it("a managed project keeps supabase-js's own key (production unchanged)", () => {
    expect(sessionKeyFor("https://rwqnvpbenzdpctawafhk.supabase.co")).toBeUndefined();
    expect(sessionKeyFor("https://bibleever.com")).toBe(SITE_SESSION_KEY);
    expect(sessionKeyFor("not a url")).toBeUndefined();
  });
  it("the client passes no storageKey at all when there is none (an undefined one would replace the default)", () => {
    expect(readFileSync("src/lib/supabase.ts", "utf8")).toMatch(/\.\.\.\(storageKey \? \{ storageKey \} : \{\}\)/);
  });
  it("takes over the one session the old address saved, as a copy", () => {
    const s = store({ "sb-rwqnvpbenzdpctawafhk-auth-token": "{session}", "sb-rwqnvpbenzdpctawafhk-auth-token-code-verifier": "v", other: "x" });
    expect(adoptSession(s, SITE_SESSION_KEY)).toBe(true);
    expect(s.m.get(SITE_SESSION_KEY)).toBe("{session}");
    expect(s.m.get("sb-rwqnvpbenzdpctawafhk-auth-token")).toBe("{session}");
  });
  it("never replaces a session the site already has, and doesn't guess between several", () => {
    const own = store({ [SITE_SESSION_KEY]: "{mine}", "sb-a-auth-token": "{old}" });
    expect(adoptSession(own, SITE_SESSION_KEY)).toBe(false);
    expect(own.m.get(SITE_SESSION_KEY)).toBe("{mine}");
    const two = store({ "sb-a-auth-token": "{a}", "sb-b-auth-token": "{b}" });
    expect(adoptSession(two, SITE_SESSION_KEY)).toBe(false);
    expect(two.m.has(SITE_SESSION_KEY)).toBe(false);
    expect(adoptSession(store({}), SITE_SESSION_KEY)).toBe(false);
  });
  it("refreshes a token another host issued, and only then", () => {
    expect(issuedElsewhere(token("https://rwqnvpbenzdpctawafhk.supabase.co/auth/v1"), "https://bibleever.com")).toBe(true);
    expect(issuedElsewhere(token("https://bibleever.com/auth/v1"), "https://bibleever.com")).toBe(false);
    expect(issuedElsewhere(token("https://rwqnvpbenzdpctawafhk.supabase.co/auth/v1"), "https://rwqnvpbenzdpctawafhk.supabase.co")).toBe(false);
    expect(issuedElsewhere(undefined, "https://bibleever.com")).toBe(false);
    expect(issuedElsewhere("garbage", "https://bibleever.com")).toBe(false);
  });
});
