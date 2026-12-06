// Test data for the self-host lifecycle tests (deploy/selfhost/test/lifecycle.sh). Plain Node 24, no packages.
// Talks to a running install only through its public routes (the way a browser does), from the install's network:
//   node data.mjs seed  <base> <anon-key> <service-key> <state.json>   create accounts, guests, notes, highlights, media
//   node data.mjs check <base> <anon-key> <service-key> <state.json>   every account signs in with its password (and a
//        guest with its refresh token), sees exactly its own rows and not anyone else's, and the media bytes match
// <base> is the internal router, e.g. http://edge:8080. Synthetic data only.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const [mode, base, anon, service, stateFile] = process.argv.slice(2);
if (!["seed", "check"].includes(mode) || !stateFile) { console.error("usage: data.mjs seed|check <base> <anon> <service> <state.json>"); process.exit(2); }
let failures = 0;
const ok = (name, pass, detail = "") => { console.log(`  ${pass ? "ok  " : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`); if (!pass) failures++; };
async function api(path, { method = "GET", token = anon, body, headers = {} } = {}) {
  const r = await fetch(`${base}${path}`, { method, headers: { apikey: anon, Authorization: `Bearer ${token}`, ...(body && !(body instanceof Buffer) ? { "content-type": "application/json" } : {}), ...headers }, body: body instanceof Buffer ? body : body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json; try { json = JSON.parse(text); } catch { json = text; }
  return { status: r.status, json };
}
const md5 = (b) => createHash("md5").update(b).digest("hex");
const signIn = (email, password) => api("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } });

if (mode === "seed") {
  const state = { users: [], guest: null, media: [] };
  for (let i = 0; i < 3; i++) {
    const email = `lifecycle-${i}-${randomBytes(4).toString("hex")}@example.test`, password = randomBytes(12).toString("base64url");
    const su = await api("/auth/v1/signup", { method: "POST", body: { email, password } });
    ok(`sign up ${i}`, su.status === 200, `${su.status}`);
    const si = await signIn(email, password);
    ok(`sign in ${i}`, si.status === 200 && !!si.json.access_token, `${si.status}`);
    const token = si.json.access_token, id = si.json.user?.id;
    const notes = Array.from({ length: 5 + i }, (_, k) => ({ id: `n-${k}`, data: { text: `note ${k} of user ${i}`, ref: "JHN.3.16" }, updated_at: Date.now() }));
    const w = await api("/rest/v1/notes", { method: "POST", token, body: notes, headers: { Prefer: "return=minimal" } });
    ok(`notes for ${i}`, w.status === 201, `${w.status} ${typeof w.json === "string" ? w.json.slice(0, 80) : JSON.stringify(w.json).slice(0, 80)}`);
    const h = await api("/rest/v1/highlights", { method: "POST", token, body: [{ id: "h-1", data: { ref: "PSA.23.1", color: "pink" }, updated_at: Date.now() }], headers: { Prefer: "return=minimal" } });
    ok(`highlight for ${i}`, h.status === 201, `${h.status}`);
    state.users.push({ email, password, id, notes: notes.length });
  }
  // a guest (anonymous account): keeps working through its refresh token, as a browser would
  const g = await api("/auth/v1/signup", { method: "POST", body: {} });
  ok("guest sign-in", g.status === 200 && !!g.json.refresh_token, `${g.status}`);
  if (g.json.access_token) {
    const n = await api("/rest/v1/notes", { method: "POST", token: g.json.access_token, body: [{ id: "g-1", data: { text: "guest note" }, updated_at: Date.now() }], headers: { Prefer: "return=minimal" } });
    ok("guest note", n.status === 201, `${n.status}`);
    state.guest = { id: g.json.user?.id, refresh: g.json.refresh_token };
  }
  for (const [path, size] of [["lifecycle/one.json", 2_000], ["lifecycle/two.mp3", 300_000], ["lifecycle/deep/three.bin", 1_500_000]]) {
    const body = randomBytes(size);
    const type = path.endsWith(".json") ? "application/json" : path.endsWith(".mp3") ? "audio/mpeg" : "application/octet-stream";
    const u = await api(`/storage/v1/object/media/${path}`, { method: "POST", token: service, body, headers: { "content-type": type, "x-upsert": "true" } });
    ok(`media ${path}`, u.status === 200, `${u.status}`);
    state.media.push({ path, md5: md5(body), size, type });
  }
  state.marker = randomUUID();
  writeFileSync(stateFile, JSON.stringify(state, null, 1));
} else {
  const state = JSON.parse(readFileSync(stateFile, "utf8"));
  const tokens = [];
  for (const [i, u] of state.users.entries()) {
    const si = await signIn(u.email, u.password);
    ok(`account ${i} signs in with its password`, si.status === 200 && si.json.user?.id === u.id, `${si.status}`);
    const token = si.json.access_token; tokens.push(token);
    const mine = await api("/rest/v1/notes?select=id,user_id", { token });
    ok(`account ${i} sees its ${u.notes} notes, only its own`, Array.isArray(mine.json) && mine.json.length === u.notes && mine.json.every((r) => r.user_id === u.id), `${Array.isArray(mine.json) ? mine.json.length : mine.status}`);
    const wrong = await signIn(u.email, `${u.password}x`);
    ok(`account ${i} refuses a wrong password`, wrong.status === 400, `${wrong.status}`);
  }
  const outsider = await api("/rest/v1/notes?select=id", {});
  ok("a visitor without an account sees no notes", Array.isArray(outsider.json) ? outsider.json.length === 0 : outsider.status === 401, `${outsider.status}`);
  if (state.guest) {
    const r = await api("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: state.guest.refresh } });
    ok("the guest stays signed in (refresh token)", r.status === 200 && r.json.user?.id === state.guest.id, `${r.status}`);
    if (r.json.refresh_token) { state.guest.refresh = r.json.refresh_token; writeFileSync(stateFile, JSON.stringify(state, null, 1)); }
    if (r.json.access_token) { const n = await api("/rest/v1/notes?select=id", { token: r.json.access_token }); ok("the guest sees its note", Array.isArray(n.json) && n.json.length === 1); }
  }
  for (const m of state.media) {
    const r = await fetch(`${base}/storage/v1/object/media/${m.path}`, { headers: { apikey: anon, Authorization: `Bearer ${service}` } });
    const b = Buffer.from(await r.arrayBuffer());
    ok(`media ${m.path} bytes`, r.status === 200 && b.length === m.size && md5(b) === m.md5, `${r.status} ${b.length}`);
    ok(`media ${m.path} type`, (r.headers.get("content-type") ?? "").startsWith(m.type), r.headers.get("content-type") ?? "");
    const pub = await fetch(`${base}/storage/v1/object/media/${m.path}`, { headers: { apikey: anon } });
    ok(`media ${m.path} isn't public`, pub.status >= 400, `${pub.status}`);
  }
  const ready = await fetch(`${base}/api/ready`); ok("the app is ready", ready.status === 200, `${ready.status}`);
  const page = await fetch(`${base}/`); const html = await page.text();
  ok("the site's page loads for a visitor", page.status === 200 && html.includes("<div id=\"root\""), `${page.status}`);
}
console.log(failures ? `${failures} check(s) failed` : "all checks passed");
process.exit(failures ? 1 : 0);
