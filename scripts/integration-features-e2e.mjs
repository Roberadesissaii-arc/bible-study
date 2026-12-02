// Browser checks for master's new features on the integrated build (Proverbs Scripture Audio and Bible Cinema in the
// Reader, study-plan view counts), so the combination of master's work and the remediation is tested, not assumed.
//   node scripts/integration-features-e2e.mjs <cloud-off app> <cloud-on app (local Supabase)>
// The cloud-off app is a `--mode e2e` build served by the production server from a folder with .data/drama (timings).
// Uses headless Edge on --remote-debugging-port=9333. Never sends POST /api/voice, /api/plan-image or /api/guide.
import puppeteer from "puppeteer-core";

const [OFF, ON] = process.argv.slice(2);
if (!OFF || !ON) { console.error("usage: node scripts/integration-features-e2e.mjs <cloud-off app> <cloud-on app>"); process.exit(2); }
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  — " + d : ""}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.connect({ browserURL: process.env.BROWSER_URL || "http://127.0.0.1:9333", protocolTimeout: 60000 });

async function open(base, path, w = 1440) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const reqs = [], errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  await page.setRequestInterception(true);
  page.on("request", (r) => { reqs.push({ url: r.url(), method: r.method() }); (r.method() === "POST" && /\/api\/(voice|plan-image|guide)/.test(r.url())) ? r.abort() : r.continue(); });
  const res = new Map(); page.on("response", (r) => res.set(r.url(), r.status()));
  await page.setViewport({ width: w, height: w < 600 ? 844 : 900, isMobile: w < 600 });
  await page.goto(base + path, { waitUntil: "networkidle0", timeout: 90000 });
  await wait(800);
  return { ctx, page, reqs, res, errors };
}

// ── Proverbs in the Reader (cloud off: Scripture Audio timings from .data/drama) ──
for (const w of [1440, 390]) {
  const { ctx, page, reqs, res, errors } = await open(OFF, "/read/proverbs/1", w);
  const listen = reqs.filter((r) => /\/listen\//.test(r.url)).map((r) => new URL(r.url).pathname);
  check(`${w}: Proverbs 1 loads only its listening files`, listen.includes("/listen/index.json") && listen.includes("/listen/PRO-1.json") && listen.every((p) => /\/listen\/(index|PRO-[12])\.json$/.test(p)), listen.join(", "));
  check(`${w}: the old all-books listening bundles are not downloaded`, !reqs.some((r) => /\/assets\/(cinema|dramas)-/.test(r.url)));
  const st = await page.evaluate(() => ({
    tabs: [...document.querySelectorAll(".listen-switch [role=radio]")].map((b) => b.getAttribute("aria-label")),
    dot: !!document.querySelector(".listen-switch .listen-dot"),
    drama: document.querySelector(".drama .drama-head h2")?.textContent?.trim() ?? "",
    text: (document.querySelector(".scripture")?.textContent ?? "").slice(0, 400),
    overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
  }));
  check(`${w}: Scripture Audio and Bible Cinema tabs, with the episode dot`, st.tabs.includes("Scripture Audio") && st.tabs.includes("Bible Cinema") && st.dot, JSON.stringify(st.tabs));
  check(`${w}: the Proverbs 1 narration is offered ("The Fear of the LORD")`, /Fear of the LORD/i.test(st.drama), st.drama);
  check(`${w}: the chapter text is shown`, /proverbs of Solomon/i.test(st.text));
  const dramaJson = [...res].find(([u]) => /\/api\/drama\/PRO-1\.json/.test(u));
  check(`${w}: /api/drama/PRO-1.json answers 200`, dramaJson?.[1] === 200, String(dramaJson?.[1]));
  await page.evaluate(() => [...document.querySelectorAll(".listen-switch [role=radio]")].find((b) => b.getAttribute("aria-label") === "Bible Cinema")?.click());
  await wait(1500);
  const cin = await page.evaluate(() => document.querySelector(".listen")?.innerText.slice(0, 200) ?? "");
  check(`${w}: Bible Cinema tab opens without error (episode not published yet)`, cin.length > 0 && errors.length === 0, cin.replace(/\s+/g, " ").slice(0, 90));
  check(`${w}: no horizontal overflow, no page errors`, !st.overflow && errors.length === 0, errors.join(" | "));
  await ctx.close();
}

// ── study-plan view counts (cloud on, local Supabase) ──
{
  const { ctx, page, reqs, errors } = await open(ON, "/plans");
  const cards = await page.evaluate(() => [...document.querySelectorAll(".pc-views")].length);
  check("Plans shows a view count on the cards", cards > 0, `${cards} cards`);
  const href = await page.evaluate(() => [...document.querySelectorAll("a[href^='/plans/']")].map((a) => a.getAttribute("href")).find((h) => /^\/plans\/[a-z0-9-]+$/.test(h)));
  const id = href?.split("/").pop();
  const before = await page.evaluate((i) => { const a = document.querySelector(`a[href='/plans/${i}']`); return a?.querySelector(".pc-views")?.textContent?.trim() ?? a?.closest("article, li, div")?.querySelector(".pc-views")?.textContent?.trim() ?? ""; }, id);
  await page.goto(ON + href, { waitUntil: "networkidle0" });
  await wait(2500);
  // POST only: a cross-origin call to Supabase is preceded by a CORS preflight (OPTIONS)
  const calls = () => reqs.filter((r) => r.method === "POST" && /\/rpc\/record_plan_view/.test(r.url)).length;
  const rpc = calls();
  check("opening a plan records one view through record_plan_view", rpc === 1, `${rpc} calls for ${id}`);
  await page.reload({ waitUntil: "networkidle0" }); await wait(2000);
  const rpc2 = calls();
  await page.goto(ON + "/plans", { waitUntil: "networkidle0" }); await wait(1500);
  const after = await page.evaluate((i) => { const a = document.querySelector(`a[href='/plans/${i}']`); return a?.querySelector(".pc-views")?.textContent?.trim() ?? a?.closest("article, li, div")?.querySelector(".pc-views")?.textContent?.trim() ?? ""; }, id);
  check("the plan's count went up by one", Number(after) === Number(before || 0) + 1, `${before || 0} → ${after} (reload made ${rpc2 - rpc} more call; the database counts a person once)`);
  check("no page errors on Plans", errors.length === 0, errors.join(" | "));
  await ctx.close();
}
// ── a personal plan (made by the Study Guide; its id carries its title) is never sent for counting ──
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const posts = [];
  await page.setRequestInterception(true);
  page.on("request", (r) => { if (r.method() === "POST" && /\/rpc\/record_plan_view/.test(r.url())) posts.push(r.postData() ?? ""); (r.method() === "POST" && /\/api\/(voice|plan-image|guide)/.test(r.url())) ? r.abort() : r.continue(); });
  const id = "my-a-private-title-check-x1";
  await page.evaluateOnNewDocument((pid) => {
    const plan = { id: pid, title: "A private title", subtitle: "1 session", blurb: "A personal plan", level: "Beginner", category: "My plans", custom: true, createdAt: Date.now(), scene: "a field", imageStatus: "failed",
      sessions: [{ id: "s1", title: "The beginning", ref: { book: "PRO", ch: 1, v1: 1, v2: 7, ed: "web" }, objective: "Read", prompt: "Read" }] };
    if (!localStorage.getItem("bible-study.v1.myPlans")) localStorage.setItem("bible-study.v1.myPlans", JSON.stringify({ plans: [plan] }));
  }, id);
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(ON + `/plans/${id}`, { waitUntil: "networkidle0" }); await wait(3000);
  const shown = await page.evaluate(() => document.body.innerText.includes("A private title"));
  check("a personal plan opens (planted in this browser)", shown);
  check("opening a personal plan sends no record_plan_view", posts.length === 0, `${posts.length} call(s)`);
  await page.goto(ON + "/plans/ruth", { waitUntil: "networkidle0" }); await wait(3000);
  check("…while a built-in plan in the same browser sends exactly one", posts.length === 1 && posts[0].includes("ruth"), posts.join(" | "));
  await ctx.close();
}
await browser.disconnect();
console.log(`\n${pass}/${pass + fail} integration feature checks passed`);
process.exit(fail ? 1 : 0);
