// Study together: security and live-update checks against a LOCAL Supabase stack (never the real project).
//   npx supabase start        (in a folder whose supabase/migrations holds this project's migrations)
//   node scripts/together-test.mjs <api url> <publishable key> <secret key>
//     e.g. node scripts/together-test.mjs http://127.0.0.1:54321 sb_publishable_… sb_secret_…
// Makes four throwaway accounts (three real, one guest), runs every rule in supabase/migrations/*_study_together.sql
// through the same API the app uses, then deletes the accounts.
import { createClient } from "@supabase/supabase-js";

const [url, publishable, secret] = process.argv.slice(2);
if (!url || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url) || !publishable || !secret) {
  console.error("Give the LOCAL api url (http://127.0.0.1:<port>), the publishable key and the secret key from `supabase status`.");
  process.exit(1);
}
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, secret, opts);
let failed = 0;
const ok = (m) => console.log(`  ✓ ${m}`);
const bad = (m) => { console.log(`  ✗ ${m}`); failed++; };
const expect = (cond, m) => (cond ? ok(m) : bad(m));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errOf = (r) => r.error?.message ?? "";

const made = [];
async function realUser(tag) {
  const email = `together-${tag}-${Date.now()}@example.test`, password = `pw-${crypto.randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `Test ${tag}` } });
  if (error) throw error;
  made.push(data.user.id);
  const c = createClient(url, publishable, opts);
  const s = await c.auth.signInWithPassword({ email, password });
  if (s.error) throw s.error;
  return { c, id: data.user.id };
}
async function guestUser() {
  const c = createClient(url, publishable, opts);
  const { data, error } = await c.auth.signInAnonymously();
  if (error) throw error;
  made.push(data.user.id);
  return { c, id: data.user.id };
}

const sid = `study_test_${Date.now()}`;
const doc = (n) => ({ id: sid, name: `Shared ${n}`, cards: [{ id: `card_${n}`, kind: "prompt", x: 0, y: 0, w: 300, text: `v${n}` }], links: [] });
try {
  const A = await realUser("a"), B = await realUser("b"), C = await realUser("c"), G = await guestUser();

  // sharing and joining need a real account
  expect(/account_required/.test(errOf(await G.c.rpc("share_study", { p_id: `${sid}_g`, p_data: doc(0), p_name: "Guest" }))), "a guest can't share a study");
  const shared = await A.c.rpc("share_study", { p_id: sid, p_data: doc(1), p_name: "Ann" });
  const code = shared.data;
  expect(!shared.error && typeof code === "string" && code.length === 64, "the owner shares a study and gets a 64-character invite code");
  expect((await A.c.rpc("share_study", { p_id: sid, p_data: doc(1), p_name: "Ann" })).data === code, "sharing again returns the same invite");
  expect(/not_owner/.test(errOf(await B.c.rpc("share_study", { p_id: sid, p_data: doc(9), p_name: "Ben" }))), "someone else can't take over a shared study's id");
  expect(/account_required/.test(errOf(await G.c.rpc("join_study", { p_code: code, p_name: "Guest" }))), "a guest can't join");

  // before joining, nothing is visible
  expect(((await B.c.from("shared_studies").select("id").eq("id", sid)).data ?? []).length === 0, "a non-member can't read the study");
  expect(/invite_invalid/.test(errOf(await B.c.rpc("join_study", { p_code: "x".repeat(64), p_name: "Ben" }))), "a wrong code is refused");
  const joined = await B.c.rpc("join_study", { p_code: code, p_name: "Ben" });
  expect(joined.data === sid, "a second account joins with the invite code");
  expect((await B.c.rpc("join_study", { p_code: code, p_name: "Ben" })).data === sid, "joining twice is harmless");
  const notify = (actor, target) => actor.c.rpc("notify_study_member", { p_study: sid, p_user: target.id });
  const notice = async () => (await B.c.from("study_members").select("reminder_id").eq("study_id", sid).eq("user_id", B.id).single()).data?.reminder_id;
  expect(/not_owner/.test(errOf(await notify(B, A))), "an editor cannot notify as the owner");
  expect(/member_missing/.test(errOf(await notify(A, C))), "only an existing editor can be notified");
  expect(!(await notify(A, B)).error, "the owner notifies a member");
  const firstNotice = await notice();
  await notify(A, B);
  const newest = await notice();
  await B.c.rpc("dismiss_study_notification", { p_study: sid, p_notice: firstNotice });
  await A.c.rpc("dismiss_study_notification", { p_study: sid, p_notice: newest });
  expect(firstNotice && newest !== firstNotice && await notice() === newest, "a stale dismissal and another user cannot clear the new reminder");
  await B.c.rpc("dismiss_study_notification", { p_study: sid, p_notice: newest });
  expect(await notice() === null, "the recipient dismisses their own current notice");
  const readB = await B.c.from("shared_studies").select("id, data, version, owner_id").eq("id", sid).single();
  expect(readB.data?.data?.name === "Shared 1" && readB.data.version === 1, "the member reads the canvas");
  const members = (await B.c.from("study_members").select("user_id, role, display_name").eq("study_id", sid)).data ?? [];
  expect(members.length === 2 && members.some((m) => m.role === "owner" && m.display_name === "Ann") && members.some((m) => m.role === "editor" && m.display_name === "Ben"), "members see each other's names and roles");

  // an outsider still sees and changes nothing
  expect(((await C.c.from("shared_studies").select("id").eq("id", sid)).data ?? []).length === 0, "an outsider can't read it");
  expect(((await C.c.from("study_members").select("user_id").eq("study_id", sid)).data ?? []).length === 0, "an outsider can't see who is in it");
  const cUpd = await C.c.from("shared_studies").update({ data: doc(66) }).eq("id", sid).select("id");
  expect((cUpd.data ?? []).length === 0, "an outsider can't save over it");

  // saving: versioned, recorded, and only the canvas may change
  const save = await B.c.from("shared_studies").update({ data: doc(2), updated_at: Date.now() }).eq("id", sid).eq("version", 1).select("version, updated_by").single();
  expect(save.data?.version === 2 && save.data?.updated_by === B.id, "a member saves; the version moves on and the saver is recorded");
  const stale = await A.c.from("shared_studies").update({ data: doc(3) }).eq("id", sid).eq("version", 1).select("version");
  expect(!stale.error && (stale.data ?? []).length === 0, "a save from an out-of-date version is refused (so it can be merged instead)");
  expect(!!(await B.c.from("shared_studies").update({ owner_id: B.id }).eq("id", sid)).error, "a member can't change the owner");
  expect(!!(await B.c.from("shared_studies").update({ version: 99 }).eq("id", sid)).error, "a member can't set the version");
  expect(!!(await B.c.from("shared_studies").insert({ id: `${sid}_x`, owner_id: B.id, data: doc(1) })).error, "nobody can insert shared studies directly");
  await B.c.from("shared_studies").delete().eq("id", sid);
  expect(((await A.c.from("shared_studies").select("id").eq("id", sid)).data ?? []).length === 1, "a member can't delete the study");
  expect(!!(await B.c.from("study_members").insert({ study_id: sid, user_id: C.id, role: "editor" })).error, "a member can't add people directly");
  expect(!!(await B.c.from("study_members").update({ role: "owner" }).eq("study_id", sid).eq("user_id", B.id)).error || ((await B.c.from("study_members").select("role").eq("study_id", sid).eq("user_id", B.id).single()).data?.role === "editor"), "a member can't make themselves the owner");

  // invites: only the owner sees and replaces them
  expect(((await B.c.from("study_invites").select("code").eq("study_id", sid)).data ?? []).length === 0, "an editor can't see the invite code list");
  expect(((await A.c.from("study_invites").select("code").eq("study_id", sid)).data ?? []).length === 1, "the owner can");
  expect(/not_owner/.test(errOf(await B.c.rpc("reset_study_invite", { p_study: sid }))), "an editor can't replace the link");
  const fresh = (await A.c.rpc("reset_study_invite", { p_study: sid })).data;
  expect(typeof fresh === "string" && fresh !== code, "the owner replaces the link");
  expect(/invite_invalid/.test(errOf(await C.c.rpc("join_study", { p_code: code, p_name: "Cal" }))), "the old link stops working");
  expect(((await B.c.from("shared_studies").select("id").eq("id", sid)).data ?? []).length === 1, "people already in stay in");

  // live updates reach members, not outsiders
  const got = { B: 0, C: 0 };
  const chB = B.c.channel(`t-b-${sid}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: "shared_studies", filter: `id=eq.${sid}` }, () => { got.B++; });
  const chC = C.c.channel(`t-c-${sid}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: "shared_studies", filter: `id=eq.${sid}` }, () => { got.C++; });
  await B.c.realtime.setAuth(); await C.c.realtime.setAuth();
  const subscribed = (ch) => new Promise((res) => ch.subscribe((s) => { if (s === "SUBSCRIBED") res(true); if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") res(false); }));
  expect(await subscribed(chB) && await subscribed(chC), "both subscribe to live changes");
  await sleep(1500);
  await A.c.from("shared_studies").update({ data: doc(4), updated_at: Date.now() }).eq("id", sid).eq("version", 2);
  for (let i = 0; i < 40 && !got.B; i++) await sleep(150);
  await sleep(800);
  expect(got.B >= 1, "the member gets the owner's change live");
  expect(got.C === 0, "the outsider gets nothing");
  await B.c.removeChannel(chB); await C.c.removeChannel(chC);

  // presence/broadcast channel for cursors works between two members
  const seen = [];
  const pa = A.c.channel(`study-live:${sid}`, { config: { presence: { key: A.id }, broadcast: { self: false } } });
  const pb = B.c.channel(`study-live:${sid}`, { config: { presence: { key: B.id }, broadcast: { self: false } } });
  pb.on("broadcast", { event: "cursor" }, (m) => seen.push(m.payload));
  const sa = await subscribed(pa), sb = await subscribed(pb);
  await pa.track({ name: "Ann" }); await pb.track({ name: "Ben" });
  await sleep(1200);
  await pa.send({ type: "broadcast", event: "cursor", payload: { uid: A.id, x: 120, y: 80 } });
  for (let i = 0; i < 30 && !seen.length; i++) await sleep(100);
  const online = Object.keys(pb.presenceState());
  expect(sa && sb && online.includes(A.id) && online.includes(B.id), "both members show as online together");
  expect(seen.some((p) => p.x === 120 && p.y === 80), "a cursor position reaches the other member");
  await A.c.removeChannel(pa); await B.c.removeChannel(pb);

  // leaving, removing, stopping
  expect(/owner_cannot_leave/.test(errOf(await A.c.rpc("leave_study", { p_study: sid }))), "the owner can't leave (they stop sharing instead)");
  await B.c.rpc("leave_study", { p_study: sid });
  expect(((await B.c.from("shared_studies").select("id").eq("id", sid)).data ?? []).length === 0, "after leaving, the member can't read it");
  await C.c.rpc("join_study", { p_code: fresh, p_name: "Cal" });
  expect(/not_owner/.test(errOf(await C.c.rpc("remove_study_member", { p_study: sid, p_user: A.id }))), "an editor can't remove people");
  await A.c.rpc("remove_study_member", { p_study: sid, p_user: C.id });
  expect(((await C.c.from("shared_studies").select("id").eq("id", sid)).data ?? []).length === 0, "the owner removes someone and they lose access");
  expect(/not_owner/.test(errOf(await B.c.rpc("stop_sharing_study", { p_study: sid }))), "only the owner can stop sharing");
  await A.c.rpc("stop_sharing_study", { p_study: sid });
  expect(((await admin.from("shared_studies").select("id").eq("id", sid)).data ?? []).length === 0, "stopping sharing removes the shared copy, its members and invites");
  expect(((await admin.from("study_invites").select("code").eq("study_id", sid)).data ?? []).length === 0, "…and its invites");
} catch (e) {
  bad(`unexpected: ${e.message}`);
} finally {
  for (const id of made) await admin.auth.admin.deleteUser(id);
  console.log(`  (removed ${made.length} test accounts)`);
}
console.log(failed ? `${failed} check(s) FAILED` : "All Study together checks passed (local Supabase).");
process.exit(failed ? 1 : 0);
