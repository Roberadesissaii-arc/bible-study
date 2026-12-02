// Security checks for phone notifications (supabase/pending/20261204000000_push_notifications.sql), against a LOCAL
// Supabase stack only (never the real project): two guests and a signed-out visitor.
//   node scripts/push-test.mjs <api> <publishable> <secret>
import { createClient } from "@supabase/supabase-js";
const [api, pub, secret] = process.argv.slice(2);
if (!api || !pub || !secret || !/127\.0\.0\.1|localhost/.test(api)) { console.error("usage: push-test.mjs http://127.0.0.1:54321 <publishable> <secret>  (local stack only)"); process.exit(1); }
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { if (cond) pass++; else fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`); };
const guest = async () => { const c = createClient(api, pub, opts); const { error } = await c.auth.signInAnonymously(); if (error) throw error; return c; };
const sub = (c, endpoint, topics = ["teachings", "podcasts", "updates"]) =>
  c.rpc("push_subscribe", { p_endpoint: endpoint, p_p256dh: "B".repeat(87), p_auth: "a".repeat(22), p_topics: topics });
const mine = async (c) => (await c.from("push_subscriptions").select("endpoint, topics")).data ?? [];
// a real push service host: since the hardening migration, other hosts are refused (checked at the end, F11)
const E = (n) => `https://fcm.googleapis.com/fcm/send/push-test-${Date.now()}-${n}`;

const out = createClient(api, pub, opts), a = await guest(), b = await guest(), admin = createClient(api, secret, opts);
const e1 = E(1);

let r = await sub(out, E(0));
ok("a signed-out visitor can't subscribe", !!r.error, r.error?.code);
r = await sub(a, e1);
ok("a guest can subscribe", !r.error, r.error?.message);
ok("the guest sees their own device", (await mine(a)).some((x) => x.endpoint === e1));
ok("another guest doesn't see it", !(await mine(b)).some((x) => x.endpoint === e1));
ok("a signed-out visitor can't read the table", ((await out.from("push_subscriptions").select("endpoint")).data ?? []).length === 0);
r = await a.from("push_subscriptions").insert({ endpoint: E(2), user_id: (await a.auth.getUser()).data.user.id, p256dh: "B".repeat(87), auth: "a".repeat(22) });
ok("nobody can insert directly", !!r.error, r.error?.code);
r = await a.from("push_subscriptions").update({ topics: ["updates"] }).eq("endpoint", e1);
const after = (await mine(a)).find((x) => x.endpoint === e1);
ok("nobody can update directly", !!r.error || after?.topics.length === 3, r.error?.code ?? "no change");
r = await sub(a, e1, ["teachings"]);
ok("changing topics through push_subscribe works", !r.error && (await mine(a)).find((x) => x.endpoint === e1)?.topics.join() === "teachings");
r = await sub(a, E(3), ["teachings", "gossip"]);
ok("an unknown topic is refused", !!r.error, r.error?.code);
r = await sub(a, "http://insecure.example.test/x");
ok("a non-https address is refused", !!r.error, r.error?.code);
await b.rpc("push_unsubscribe", { p_endpoint: e1 });
ok("another guest can't remove it", (await mine(a)).some((x) => x.endpoint === e1));
r = await sub(b, e1);
ok("the same device under another account takes the row over", !r.error && (await mine(b)).some((x) => x.endpoint === e1) && !(await mine(a)).some((x) => x.endpoint === e1));
for (let i = 0; i < 9; i++) await sub(b, E(10 + i));
r = await sub(b, E(99));
ok("an 11th device is refused", r.error?.message === "too_many_devices", r.error?.message);
r = await sub(b, e1, ["updates"]);
ok("an existing device can still change topics at the limit", !r.error, r.error?.message);
const { data: all } = await admin.from("push_subscriptions").select("endpoint").contains("topics", ["teachings"]);
ok("the sender (secret key) reads by topic", Array.isArray(all) && all.length >= 9);
r = await b.rpc("push_unsubscribe", { p_endpoint: e1 });
ok("the owner can turn a device off", !r.error && !(await mine(b)).some((x) => x.endpoint === e1));
r = await out.rpc("push_unsubscribe", { p_endpoint: E(10) });
ok("a signed-out visitor can't unsubscribe", !!r.error, r.error?.code);
// leave the local stack as it was
r = await sub(a, "https://push.example.test/send/not-a-push-service");
ok("F11 an address that is not a browser push service is refused", !!r.error, r.error?.message);
await admin.from("push_subscriptions").delete().like("endpoint", "https://fcm.googleapis.com/fcm/send/push-test-%");

console.log(`\n${pass}/${pass + fail} checks passed`);
process.exit(fail ? 1 : 0);
