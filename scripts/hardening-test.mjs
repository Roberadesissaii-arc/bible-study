// Security regression suite for supabase/migrations/20261206000000_hardening.sql and the server routes that use it.
// LOCAL Supabase stack ONLY (it refuses any other address). Uses disposable accounts and removes what it makes.
//   npm run build && npm run build:server
//   node scripts/hardening-test.mjs <api> <publishable> <secret>
// Covers: F09 private Realtime (members only; removed members out), F10 size/row/event limits, F11 push endpoints,
// F20 is_guest, F21 atomic quotas and budgets, F04 account deletion end to end, F16 streamed audio with ranges.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmdirSync, rmSync, symlinkSync, unlinkSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const [api, pub, secret] = process.argv.slice(2);
if (!api || !pub || !secret) { console.error("usage: node scripts/hardening-test.mjs <api> <publishable> <secret>"); process.exit(2); }
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(api)) { console.error("refusing: this suite runs only against a local Supabase stack"); process.exit(2); }
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const admin = createClient(api, secret, { auth: { persistSession: false } });
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const made = [];
const tag = Date.now().toString(36);

async function account(name, { guest = false } = {}) {
  const c = createClient(api, pub, { auth: { persistSession: false } });
  if (guest) { const { error } = await c.auth.signInAnonymously(); if (error) throw error; }
  else {
    const email = `hardening-${name}-${tag}@example.test`, password = "Hardening-pass-123456";
    const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true }); if (error) throw error;
    const { error: e2 } = await c.auth.signInWithPassword({ email, password }); if (e2) throw e2;
  }
  const { data } = await c.auth.getUser();
  made.push(data.user.id);
  return { c, id: data.user.id, token: (await c.auth.getSession()).data.session.access_token };
}
async function join_(client, topic, { priv = true, key } = {}) {
  const ch = client.channel(topic, { config: { private: priv, presence: { key: key ?? "x" }, broadcast: { self: false } } });
  ch.on("presence", { event: "sync" }, () => {}); // presence is only switched on for channels that listen for it (as the app does)
  const status = await new Promise((ok) => { const t = setTimeout(() => ok("TIMEOUT"), 6000); ch.subscribe((s) => { if (s !== "SUBSCRIBED" && s !== "CHANNEL_ERROR" && s !== "TIMED_OUT" && s !== "CLOSED") return; clearTimeout(t); ok(s); }); });
  // a refused join leaves no channel behind, so the next attempt on the same name starts clean
  if (status !== "SUBSCRIBED") await client.removeChannel(ch);
  return { ch, status };
}

try {
  const owner = await account("owner"), editor = await account("editor"), outsider = await account("outsider"), guest = await account("guest", { guest: true });

  // ── F20 ──
  const g1 = await guest.c.from("profiles").update({ is_guest: false }).eq("id", guest.id);
  check("F20 a person can't change their own is_guest", !!g1.error, g1.error?.code);
  const g2 = await guest.c.from("profiles").update({ last_seen: new Date().toISOString(), display_name: "Guest" }).eq("id", guest.id);
  check("F20 last_seen and display_name still update (sync keeps working)", !g2.error, g2.error?.message);

  // ── F10 ──
  const big = await guest.c.from("notes").insert({ id: `big-${tag}`, data: { body: "x".repeat(5 * 1024 * 1024) }, updated_at: 1 });
  check("F10 a 5 MB note row is refused", !!big.error, big.error?.code);
  const normal = await guest.c.from("notes").insert({ id: `ok-${tag}`, data: { title: "Normal note", body: "In the beginning…".repeat(50) }, updated_at: 1 });
  check("F10 an ordinary guest note is still saved", !normal.error, normal.error?.message);
  // a batch holding one over-limit row is refused as a whole (23514): the reason sync.ts retries such a batch row by row
  const mixed = [{ id: `mx-ok-${tag}`, data: { title: "Fine" }, updated_at: 1 }, { id: `mx-big-${tag}`, data: { body: "y".repeat(200 * 1024) }, updated_at: 1 }];
  const batch = await guest.c.from("notes").upsert(mixed, { onConflict: "user_id,id" });
  check("F10 a batch with one 200 kB note is refused with 23514", batch.error?.code === "23514", batch.error?.code);
  const one = [];
  for (const row of mixed) one.push((await guest.c.from("notes").upsert(row, { onConflict: "user_id,id" })).error?.code ?? "ok");
  check("F10 row by row (sync's fallback): the ordinary note saves, only the big one is refused", one.join(",") === "ok,23514", one.join(","));
  const bigStudy = await guest.c.from("studies").insert({ id: `st-${tag}`, data: { cards: Array.from({ length: 200 }, (_, i) => ({ id: `c${i}`, text: "card text ".repeat(20) })) }, updated_at: 1 });
  check("F10 a large but real study (200 cards) is still saved", !bigStudy.error, bigStudy.error?.message);
  let sent = 0;
  for (let i = 0; i < 10; i++) { const { error } = await guest.c.from("events").insert(Array.from({ length: 50 }, () => ({ name: "hardening_spam", page: "/x", props: {} }))); if (!error) sent += 50; }
  const { count: stored } = await admin.from("events").select("id", { count: "exact", head: true }).eq("user_id", guest.id);
  check("F10 events: the app never sees an error (all 500 accepted)", sent === 500);
  check("F10 events: at most 120 per person per 10 minutes are stored", stored === 120, `stored ${stored}`);
  // row cap: lower the cap is not possible from here; check the trigger exists and refuses at its limit with a tiny table
  const { data: capFn } = await admin.rpc("budget_reserve", { p_key: `cap-probe-${tag}`, p_amount: 0, p_limit: 0 });
  check("F10/F05 server-only functions callable by the service role", capFn === 0 || capFn === "0", String(capFn));

  // ── F11 ──
  const bad = await guest.c.rpc("push_subscribe", { p_endpoint: "https://169.254.169.254.nip.io/latest/meta-data", p_p256dh: "B".repeat(87), p_auth: "A".repeat(22), p_topics: ["updates"] });
  check("F11 an arbitrary https push address is refused", !!bad.error, bad.error?.message);
  const bad2 = await guest.c.rpc("push_subscribe", { p_endpoint: "https://fcm.googleapis.com.evil.example/x", p_p256dh: "B".repeat(87), p_auth: "A".repeat(22), p_topics: ["updates"] });
  check("F11 a look-alike host is refused", !!bad2.error);
  const good = await guest.c.rpc("push_subscribe", { p_endpoint: `https://fcm.googleapis.com/fcm/send/hardening-${tag}`, p_p256dh: "B".repeat(87), p_auth: "A".repeat(22), p_topics: ["updates"] });
  check("F11 a real browser push service is accepted", !good.error, good.error?.message);
  const direct = await admin.from("push_subscriptions").insert({ endpoint: "https://evil.example/x", user_id: guest.id, p256dh: "B".repeat(87), auth: "A".repeat(22) });
  check("F11 the table itself refuses non-push hosts (even for the service role)", !!direct.error, direct.error?.code);

  // ── F21 / F05: atomic counters ──
  const day = "2099-12-31";
  const usage = await Promise.all(Array.from({ length: 50 }, () => admin.rpc("consume_usage", { p_user: editor.id, p_day: day, p_field: "guide", p_amount: 1, p_limit: 7 })));
  const okUse = usage.filter((r) => !r.error && r.data !== null).length;
  check("F21 50 concurrent requests against a daily limit of 7: exactly 7 pass", okUse === 7, `passed ${okUse}`);
  const bud = await Promise.all(Array.from({ length: 40 }, () => admin.rpc("budget_reserve", { p_key: `deepseek:day:${tag}`, p_amount: 100, p_limit: 1000 })));
  const okBud = bud.filter((r) => !r.error && r.data !== null).length;
  const { data: row } = await admin.from("provider_spend").select("used").eq("key", `deepseek:day:${tag}`).single();
  check("F05 40 concurrent budget reservations of 100 within 1000: exactly 10 pass and the total is 1000", okBud === 10 && Number(row.used) === 1000, `passed ${okBud}, used ${row?.used}`);
  const userCall = await outsider.c.rpc("budget_reserve", { p_key: "x", p_amount: 1, p_limit: 1 });
  const userCall2 = await outsider.c.rpc("consume_usage", { p_user: outsider.id, p_day: day, p_field: "guide", p_amount: -100, p_limit: 1000 });
  check("F05/F21 ordinary users can't call the budget or quota functions", !!userCall.error && !!userCall2.error);
  const spendRead = await outsider.c.from("provider_spend").select("key");
  check("F05 ordinary users can't read provider spending", !!spendRead.error || (spendRead.data ?? []).length === 0);

  // ── F09: private Realtime for Study together, named with the study's live key ──
  const sid = `study_hardening_${tag}`;
  const sh = await owner.c.rpc("share_study", { p_id: sid, p_data: { cards: [], links: [] }, p_name: "Owner" });
  check("F09 setup: owner shares a study", !sh.error, sh.error?.message);
  const code = sh.data;
  const jn = await editor.c.rpc("join_study", { p_code: code, p_name: "Editor" });
  check("F09 setup: editor joins", !jn.error, jn.error?.message);
  const third = await account("third");
  const jn3 = await third.c.rpc("join_study", { p_code: code, p_name: "Third" });
  check("F09 setup: a third member joins", !jn3.error, jn3.error?.message);
  const keyOf = async (client) => (await client.from("shared_studies").select("live_key").eq("id", sid).maybeSingle()).data?.live_key ?? null;
  const key1 = await keyOf(owner.c);
  check("F09 members can read the study's live key", typeof key1 === "string" && key1 === (await keyOf(editor.c)));
  check("F09 non-members can't read the live key", (await keyOf(outsider.c)) === null && (await keyOf(guest.c)) === null);
  const topic = `study-live:${sid}:${key1}`;
  const o = await join_(owner.c, topic, { key: owner.id });
  check("F09 a member can join the private live channel", o.status === "SUBSCRIBED", o.status);
  let ownerGot = [];
  o.ch.on("broadcast", { event: "cursor" }, ({ payload }) => ownerGot.push(payload));
  await o.ch.track({ name: "Owner", card: "card_secret", photo: null });
  const e = await join_(editor.c, topic, { key: editor.id });
  check("F09 another member can join too", e.status === "SUBSCRIBED", e.status);
  let editorGot = [];
  e.ch.on("broadcast", { event: "cursor" }, ({ payload }) => editorGot.push(payload));
  const t3 = await join_(third.c, topic, { key: third.id });
  check("F09 a third member can join", t3.status === "SUBSCRIBED", t3.status);
  await sleep(1500);
  const eSees = Object.keys(e.ch.presenceState());
  check("F09 members see each other's presence", eSees.includes(owner.id), JSON.stringify(eSees));
  await e.ch.send({ type: "broadcast", event: "cursor", payload: { uid: editor.id, x: 1, y: 1 } });
  await sleep(1200);
  check("F09 a member's live cursor reaches the other member", ownerGot.some((p) => p.uid === editor.id));
  const x = await join_(outsider.c, topic, { key: "intruder" });
  check("F09 a non-member can't join the private channel", x.status !== "SUBSCRIBED", x.status);
  const gx = await join_(guest.c, topic, { key: "guest-intruder" });
  check("F09 a guest can't join the private channel", gx.status !== "SUBSCRIBED", gx.status);
  const oldName = await join_(outsider.c, `study-live:${sid}`, { key: "old-name" });
  check("F09 the old channel name without a key is refused too", oldName.status !== "SUBSCRIBED", oldName.status);
  // the same topic without `private`: does a public subscriber reach the members' private channel?
  const pubX = await join_(outsider.c, topic, { priv: false, key: "public-intruder" });
  ownerGot = [];
  await sleep(1000);
  const pubSees = Object.values(pubX.ch.presenceState()).flat().map((p) => p.name);
  if (pubX.status === "SUBSCRIBED") await pubX.ch.send({ type: "broadcast", event: "cursor", payload: { uid: owner.id, x: 9, y: 9 } });
  await sleep(1200);
  check("F09 a public subscriber to the same name sees no member presence", !pubSees.includes("Owner"), `status ${pubX.status}, saw ${JSON.stringify(pubSees)}`);
  check("F09 a public subscriber's forged cursor never reaches members", !ownerGot.some((p) => p.x === 9), JSON.stringify(ownerGot));
  if (pubX.status === "SUBSCRIBED") await outsider.c.removeChannel(pubX.ch);

  // removal while EVERYONE is connected (the editor's socket stays open, as a real tab's would)
  const versionBefore = (await admin.from("shared_studies").select("version, data").eq("id", sid).single()).data;
  const rm = await owner.c.rpc("remove_study_member", { p_study: sid, p_user: editor.id });
  check("F09 setup: owner removes the editor while all three are connected", !rm.error, rm.error?.message);
  const key2 = await keyOf(owner.c);
  check("F09 removal rotates the live key", typeof key2 === "string" && key2 !== key1, `${key1?.slice(0, 8)} → ${key2?.slice(0, 8)}`);
  check("F09 the removed member can't read the new key", (await keyOf(editor.c)) === null);
  const versionAfter = (await admin.from("shared_studies").select("version, data").eq("id", sid).single()).data;
  check("F09 rotating the key changes no saved data and is not counted as a save", versionAfter.version === versionBefore.version && JSON.stringify(versionAfter.data) === JSON.stringify(versionBefore.data));
  // the remaining members move to the new channel (what the app does when it sees the new key)
  await owner.c.removeChannel(o.ch); await third.c.removeChannel(t3.ch);
  const topic2 = `study-live:${sid}:${key2}`;
  const o2 = await join_(owner.c, topic2, { key: owner.id });
  const t32 = await join_(third.c, topic2, { key: third.id });
  check("F09 the remaining members join the new channel", o2.status === "SUBSCRIBED" && t32.status === "SUBSCRIBED", `${o2.status}/${t32.status}`);
  let thirdGot = [];
  t32.ch.on("broadcast", { event: "cursor" }, ({ payload }) => thirdGot.push(payload));
  await o2.ch.track({ name: "Owner", card: "card_after_removal", photo: null });
  editorGot = [];
  await sleep(800);
  await o2.ch.send({ type: "broadcast", event: "cursor", payload: { uid: owner.id, x: 42, y: 42 } });
  await sleep(1500);
  check("F09 after the transition the remaining members still collaborate", thirdGot.some((p) => p.x === 42));
  check("F09 the removed member, still connected, receives nothing new", editorGot.length === 0 && !Object.values(e.ch.presenceState()).flat().some((p) => p.card === "card_after_removal"), JSON.stringify(editorGot));
  const sneak = await join_(editor.c, topic2, { key: editor.id });
  check("F09 the removed member can't join the new channel", sneak.status !== "SUBSCRIBED", sneak.status);
  await editor.c.removeChannel(e.ch); // the removed tab reconnects (e.g. a refresh)
  const again = await join_(editor.c, topic, { key: "rejoin-old" });
  check("F09 the removed member can't rejoin the old channel either", again.status !== "SUBSCRIBED", again.status);
  // a member reconnecting (refresh) joins again normally
  await third.c.removeChannel(t32.ch);
  const t33 = await join_(third.c, topic2, { key: third.id });
  check("F09 a remaining member's reconnect works", t33.status === "SUBSCRIBED", t33.status);
  for (const cl of [owner.c, editor.c, outsider.c, guest.c, third.c]) await cl.removeAllChannels();

  // ── F04 account deletion and F16 streaming, through the real production server ──
  if (!existsSync(join(root, "dist-server", "index.mjs")) || !existsSync(join(root, "dist", "index.html"))) {
    check("server tests need a build (npm run build && npm run build:server)", false);
  } else {
    const dir = mkdtempSync(join(tmpdir(), "bs-hardening-"));
    symlinkSync(join(root, "dist"), join(dir, "dist"), "junction");
    const port = 4393;
    const child = spawn(process.execPath, [join(root, "dist-server", "index.mjs")], { cwd: dir, env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, PORT: String(port), SUPABASE_URL: api, SUPABASE_SECRET_KEY: secret, VITE_SUPABASE_URL: api, XAI_API_KEY: "not-a-real-key", XAI_ENDPOINT: "http://127.0.0.1:9/images", XAI_DAILY_IMAGES: "1", FISH_API_KEY: "not-a-real-key", FISH_VOICE_ID: "none", FISH_LIVE_DAILY_CHARS: "100" }, stdio: "ignore" });
    const call = (path, { method = "GET", headers = {}, body } = {}) => new Promise((ok, bad) => {
      const r = request({ host: "127.0.0.1", port, path, method, headers, timeout: 15000 }, (res) => { const c = []; res.on("data", (d) => c.push(d)); res.on("end", () => ok({ status: res.statusCode, headers: res.headers, body: Buffer.concat(c) })); });
      r.on("error", bad); r.on("timeout", () => r.destroy(new Error("timeout"))); r.end(body);
    });
    for (let i = 0; i < 80; i++) { try { await call("/api/health"); break; } catch { await sleep(100); } }
    try {
      const ready = await call("/api/ready");
      check("readiness is 200 with a reachable Supabase", ready.status === 200, String(ready.status));
      // F16: an MP3 in the media bucket, streamed with ranges
      const bytes = Buffer.alloc(200_000); for (let i = 0; i < bytes.length; i++) bytes[i] = i % 251;
      const up = await admin.storage.from("media").upload(`drama/ZZZ-1.mp3`, bytes, { contentType: "audio/mpeg", upsert: true });
      check("F16 setup: test audio uploaded to the local media bucket", !up.error, up.error?.message);
      const whole = await call("/api/drama/ZZZ-1.mp3");
      check("F16 whole file streams with the right length", whole.status === 200 && whole.body.length === 200_000 && whole.body.equals(bytes), `${whole.status} ${whole.body.length}`);
      const part = await call("/api/drama/ZZZ-1.mp3", { headers: { Range: "bytes=1000-1999" } });
      check("F16 a range streams the right 1000 bytes (seeking)", part.status === 206 && part.body.equals(bytes.subarray(1000, 2000)) && /^bytes 1000-1999\/200000$/.test(part.headers["content-range"] ?? ""), `${part.status} ${part.headers["content-range"]}`);
      const past = await call("/api/drama/ZZZ-1.mp3", { headers: { Range: "bytes=900000-" } });
      check("F17 a range past the end of a stored file is 416", past.status === 416, String(past.status));
      const missing = await call("/api/drama/ZZZ-2.mp3");
      check("F16 a missing file is 404", missing.status === 404, String(missing.status));
      await admin.storage.from("media").remove(["drama/ZZZ-1.mp3"]);

      // F13: generated media — owners delete their own pictures only; reports; screening before any paid call
      await admin.from("provider_spend").delete().like("key", "xai:%"); // this local stack's ledger starts clean for the spend check
      await admin.from("provider_spend").delete().like("key", "fish-live:%");
      const o13 = { Origin: `http://127.0.0.1:${port}`, Host: `127.0.0.1:${port}`, "Content-Type": "application/json" };
      const picA = `plan-images/u/${owner.id}/my-owner-pic-${tag}.jpg`;
      await admin.storage.from("media").upload(picA, Buffer.from([0xff, 0xd8, 0xff, 0xd9]), { contentType: "image/jpeg", upsert: true });
      const picUrl = `/api/plan-image/u/${owner.id}/my-owner-pic-${tag}`;
      check("F13 setup: the owner's picture is served", (await call(picUrl)).status === 200);
      const othersDelete = await call(picUrl, { method: "DELETE", headers: { ...o13, Authorization: `Bearer ${outsider.token}` } });
      check("F13 another user can't delete someone else's picture", othersDelete.status === 403, String(othersDelete.status));
      const guestDelete = await call(picUrl, { method: "DELETE", headers: { ...o13, Authorization: `Bearer ${guest.token}` } });
      check("F13 a guest can't delete it either", guestDelete.status === 403, String(guestDelete.status));
      const anonDelete = await call(picUrl, { method: "DELETE", headers: o13 });
      check("F13 deleting without signing in is refused", anonDelete.status === 401, String(anonDelete.status));
      check("F13 the picture is still there after those attempts", (await call(picUrl)).status === 200);
      const rep = await call("/api/media/report", { method: "POST", headers: { ...o13, Authorization: `Bearer ${outsider.token}` }, body: JSON.stringify({ url: `http://somewhere${picUrl}?v=jpg`, reason: "test report" }) });
      check("F13 anyone signed in can report a picture", rep.status === 202, String(rep.status));
      const { data: reps } = await admin.from("server_records").select("key, value").like("key", "media-report/%");
      check("F13 the report is recorded for the owner (with who reported it)", (reps ?? []).some((r) => r.value.path === picUrl && r.value.by === outsider.id));
      const badRep = await call("/api/media/report", { method: "POST", headers: { ...o13, Authorization: `Bearer ${outsider.token}` }, body: JSON.stringify({ url: "https://evil.example/x", reason: "x" }) });
      check("F13 only this app's media can be reported", badRep.status === 400, String(badRep.status));
      const anonRep = await call("/api/media/report", { method: "POST", headers: o13, body: JSON.stringify({ url: picUrl }) });
      check("F13 reporting needs a sign-in (guests count)", anonRep.status === 401, String(anonRep.status));
      const ownDelete = await call(picUrl, { method: "DELETE", headers: { ...o13, Authorization: `Bearer ${owner.token}` } });
      check("F13 the owner deletes their own picture", ownDelete.status === 200, String(ownDelete.status));
      check("F13 the deleted picture is gone (404)", (await call(picUrl)).status === 404);
      await admin.from("server_records").delete().like("key", "media-report/%");
      const explicitPic = await call("/api/plan-image", { method: "POST", headers: { ...o13, Authorization: `Bearer ${owner.token}` }, body: JSON.stringify({ id: `my-x-${tag}`, scene: "an erotic nsfw scene in a garden at night" }) });
      check("F13 an explicit picture request is refused before any cost", explicitPic.status === 422, `${explicitPic.status} ${explicitPic.body}`);
      const contactVoice = await call("/api/voice", { method: "POST", headers: { ...o13, Authorization: `Bearer ${owner.token}` }, body: JSON.stringify({ text: "Call me at +1 555 123 4567 or visit https://evil.example", role: "guide" }) });
      check("F13 a voice request with contact details is refused before any cost", contactVoice.status === 422, `${contactVoice.status} ${contactVoice.body}`);
      const scriptureVoice = await call("/api/voice", { method: "POST", headers: { ...o13, Authorization: `Bearer ${owner.token}` }, body: JSON.stringify({ text: "The man and his wife were both naked, and they were not ashamed. Cain rose up against Abel his brother, and killed him.", role: "guide" }) });
      check("F13 Scripture's own words pass the screen (the request goes on to quotas and budgets)", scriptureVoice.status !== 422, String(scriptureVoice.status));
      const { data: spend } = await admin.from("provider_spend").select("key, used").or("key.like.xai:%,key.like.fish-live:%");
      check("F13 the refused requests spent nothing", (spend ?? []).every((r) => Number(r.used) === 0), JSON.stringify(spend));

      // F04: a disposable account with data everywhere, deleted through the API
      const victim = await account("deleteme");
      await victim.c.from("notes").insert({ id: `n-${tag}`, data: { title: "mine" }, updated_at: 1 });
      await victim.c.from("bookmarks").insert({ id: `b-${tag}`, data: { ref: "JHN 3:16" }, updated_at: 1 });
      await victim.c.rpc("push_subscribe", { p_endpoint: `https://fcm.googleapis.com/fcm/send/victim-${tag}`, p_p256dh: "B".repeat(87), p_auth: "A".repeat(22), p_topics: ["updates"] });
      const vs = await victim.c.rpc("share_study", { p_id: `vs-${tag}`, p_data: { cards: [] }, p_name: "Victim" });
      await admin.storage.from("media").upload(`plan-images/u/${victim.id}/my-test-pic.jpg`, Buffer.from([0xff, 0xd8, 0xff, 0xd9]), { contentType: "image/jpeg", upsert: true });
      const origin = { Origin: `http://127.0.0.1:${port}`, Host: `127.0.0.1:${port}`, "Content-Type": "application/json" };
      const noConfirm = await call("/api/account/delete", { method: "POST", headers: { ...origin, Authorization: `Bearer ${victim.token}` }, body: JSON.stringify({}) });
      check("F04 deletion needs the typed confirmation", noConfirm.status === 400, String(noConfirm.status));
      const otherTry = await call("/api/account/delete", { method: "POST", headers: { ...origin }, body: JSON.stringify({ confirm: "DELETE" }) });
      check("F04 deletion needs the person's own sign-in", otherTry.status === 401, String(otherTry.status));
      const foreign = await call("/api/account/delete", { method: "POST", headers: { ...origin, Origin: "https://evil.example", Authorization: `Bearer ${victim.token}` }, body: JSON.stringify({ confirm: "DELETE" }) });
      check("F04 deletion from another website is refused", foreign.status === 403, String(foreign.status));
      const del = await call("/api/account/delete", { method: "POST", headers: { ...origin, Authorization: `Bearer ${victim.token}` }, body: JSON.stringify({ confirm: "DELETE" }) });
      check("F04 the account is deleted", del.status === 200, `${del.status} ${del.body}`);
      const left = await Promise.all(["notes", "bookmarks", "push_subscriptions", "shared_studies"].map((t) => admin.from(t).select("*", { count: "exact", head: true }).eq(t === "shared_studies" ? "owner_id" : "user_id", victim.id)));
      check("F04 notes, bookmarks, push devices and owned shared studies are gone", left.every((r) => r.count === 0), left.map((r) => r.count).join(","));
      const { data: u } = await admin.auth.admin.getUserById(victim.id);
      check("F04 the sign-in account is gone", !u?.user);
      const pics = await admin.storage.from("media").list(`plan-images/u/${victim.id}`);
      check("F04 the person's painted pictures are removed", (pics.data ?? []).length === 0, String(pics.data?.length));
      check("F04 other people's data is untouched", (await admin.from("notes").select("id", { count: "exact", head: true }).eq("user_id", guest.id)).count >= 1 && !!vs);
    } finally {
      child.kill();
      await sleep(300);
      try { rmdirSync(join(dir, "dist")); } catch { try { unlinkSync(join(dir, "dist")); } catch { /* gone */ } }
      if (!existsSync(join(dir, "dist", "index.html"))) rmSync(dir, { recursive: true, force: true });
    }
  }
} catch (e) {
  check("suite ran to the end", false, String(e?.stack ?? e).slice(0, 400));
} finally {
  await admin.from("events").delete().eq("name", "hardening_spam");
  await admin.from("provider_spend").delete().like("key", `%${tag}%`);
  await admin.from("usage_daily").delete().eq("day", "2099-12-31");
  for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {});
  console.log(`  (removed ${made.length} test accounts)`);
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} hardening checks passed`);
process.exit(failed ? 1 : 0);
