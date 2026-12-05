import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs script without types
import { grantProblems } from "../scripts/grants-check.mjs";

const row = (t: string, role: string, p: Partial<Record<"sel" | "ins" | "upd" | "del" | "trunc" | "refs" | "trig", boolean>>) =>
  ({ t, role, sel: false, ins: false, upd: false, del: false, trunc: false, refs: false, trig: false, ...p });

describe("F20 grants check", () => {
  it("flags TRUNCATE, TRIGGER and REFERENCES, anon writes and an open server_records", () => {
    const p: string[] = grantProblems([
      row("notes", "authenticated", { sel: true, ins: true, upd: true, del: true, trunc: true }),
      row("notes", "anon", { ins: true }),
      row("plans", "anon", { sel: true, trig: true, refs: true }),
      row("server_records", "authenticated", { sel: true }),
    ]);
    expect(p).toEqual(["authenticated holds TRUNCATE on notes", "anon may write notes", "anon holds TRIGGER on plans", "anon holds REFERENCES on plans", "authenticated may use server_records"]);
  });
  it("passes the grants the hardening migration leaves", () => {
    expect(grantProblems([row("notes", "authenticated", { sel: true, ins: true, upd: true, del: true }), row("plans", "anon", { sel: true })],
      [{ owner: "postgres", type: "r", acl: "{postgres=arwdDxtm/postgres,anon=arwdm/postgres,authenticated=arwdm/postgres,service_role=arwdDxtm/postgres}" }])).toEqual([]);
  });
  it("flags Supabase's default table privileges (production on 5 Dec 2026)", () => {
    expect(grantProblems([], [{ owner: "postgres", type: "r", acl: "{postgres=arwdDxtm/postgres,anon=arwdDxtm/postgres,authenticated=arwdDxtm/postgres}" },
      { owner: "supabase_admin", type: "r", acl: "{anon=arwdDxtm/supabase_admin}" }]))
      .toEqual(["new tables by postgres would give anon Dxt", "new tables by postgres would give authenticated Dxt"]);
  });
  it("the migration and its rollback name the same relations", () => {
    const names = (f: string) => [...new Set([...readFileSync(f, "utf8").matchAll(/public\.([a-z_]+)/g)].map((m) => m[1]))].sort();
    const up = names("supabase/migrations/20261211000000_grants_hardening.sql"), down = names("supabase/rollback/20261211000000_grants_hardening.down.sql");
    for (const t of up) expect(down).toContain(t);
  });
});
