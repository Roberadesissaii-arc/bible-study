// End-to-end check of the production build: the Hebrews 11 journey, restore after refresh, plans, search, responsive layouts.
//   node scripts/e2e.mjs   (builds its own copy in dist-e2e/ with the cloud switched off, so tests never touch the
//                           real Supabase project)
// Uses a fresh incognito context (disposable data) and writes screenshots to docs/screenshots.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shots = join(root, "docs", "screenshots");
mkdirSync(shots, { recursive: true });
const PORT = 4174;
const BASE = `http://127.0.0.1:${PORT}`;
const EDGE = process.env.BROWSER_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

const vite = join(root, "node_modules", "vite", "bin", "vite.js");
execFileSync(process.execPath, [vite, "build", "--mode", "e2e", "--outDir", "dist-e2e", "--emptyOutDir", "--logLevel", "error"], { cwd: root, stdio: "inherit" });
const server = spawn(process.execPath, [vite, "preview", "--outDir", "dist-e2e", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"], { cwd: root, stdio: "ignore" });
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer() {
  for (let i = 0; i < 60; i++) { try { const r = await fetch(BASE); if (r.ok) return; } catch { /* retry */ } await sleep(250); }
  throw new Error("preview server did not start");
}

let browser, ctx;
try {
  await waitForServer();
  // Preferred: attach to a headless Chromium/Edge started with --remote-debugging-port=9333 (BROWSER_URL overrides).
  // Fallback: launch the browser at BROWSER_PATH directly.
  try { browser = await puppeteer.connect({ browserURL: process.env.BROWSER_URL || "http://127.0.0.1:9333" }); }
  catch { browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ["--no-sandbox", "--hide-scrollbars"] }); }
  ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // Console errors are judged at the end. One kind is expected: a chapter whose Scripture Audio isn't in storage answers
  // 404 for its metadata (/api/drama/<ID>.json), the browser logs that, and the Reader shows the chapter card (checked
  // below). CI has no storage, so it always takes that path. Any other status, URL or message still fails.
  const consoleErrors = [];
  const missingAudio = new Set();
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push({ text: m.text(), url: m.location()?.url ?? "" }); });
  page.on("response", (r) => { if (r.status() === 404 && r.request().method() === "GET" && /^\/api\/drama\/[0-9A-Z]+-\d+\.json$/.test(new URL(r.url()).pathname)) missingAudio.add(r.url()); });
  await page.setViewport({ width: 1440, height: 900 });
  const shot = (name) => page.screenshot({ path: join(shots, name + ".png") });
  const text = (sel) => page.$eval(sel, (e) => e.textContent);
  const ls = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem("bible-study.v1." + k) || "null"), key);
  const clickByText = async (sel, t) => {
    const ok = await page.evaluate((s, tt) => { const el = [...document.querySelectorAll(s)].find((e) => e.textContent.trim().startsWith(tt)); if (el) { el.click(); return true; } return false; }, sel, t);
    if (!ok) throw new Error(`no ${sel} starting with “${t}”`);
  };

  /* ───── Overview + navigation ───── */
  await page.goto(BASE + "/", { waitUntil: "networkidle0" });
  const nav = await page.$$eval("nav.rail a.rail-btn", (as) => as.map((a) => [a.getAttribute("aria-label"), a.getAttribute("href")]));
  check("rail exposes eight named destinations in order", JSON.stringify(nav.map((n) => n[0])) === JSON.stringify(["Overview", "Bible Reader", "Study Plans", "Study Studio", "Notes & Saves", "Bible Library", "Maps & Timelines", "Practice & Review"]), nav.map((n) => n[0]).join(" | "));
  const geo = await page.evaluate(() => {
    const r = (q) => document.querySelector(q).getBoundingClientRect();
    const rail = r(".rail"), logo = r(".rail-logo"), btns = [...document.querySelectorAll(".rail-nav .rail-btn")].map((b) => b.getBoundingClientRect());
    return { railLeft: rail.left, railW: rail.width, btn: btns[0].width, gap: btns[1].top - btns[0].bottom, firstGap: btns[0].top - logo.bottom, heroH: r(".ov-hero").height, sideH: r(".ov-side").height, booksH: r(".ov-books").height, queueH: r(".ov-queue").height, verseTop: r(".ov-verse").top, booksBottom: r(".ov-books").bottom, bottomRow: [".ov-studio", ".ov-verse", ".ov-recent"].map((q) => Math.round(r(q).height)), glance: document.querySelectorAll(".glance a").length, books: document.querySelectorAll(".ov-book").length, explore: document.querySelector(".ov-explore")?.getAttribute("href") };
  });
  check("rail geometry matches LIMN (76px rail, 48px buttons, 10px gaps, 28px under the logo)", geo.railW === 76 && geo.btn === 48 && Math.abs(geo.gap - 10) < 0.5 && Math.abs(geo.firstGap - 28) < 0.5, JSON.stringify(geo));
  check("home grid (LIMN layout): hero matches its side cards, books match the practice queue, verse in an equal bottom row, twelve books with a link to the Library, four numbers", geo.heroH >= 500 && Math.abs(geo.heroH - geo.sideH) < 1 && Math.abs(geo.booksH - geo.queueH) < 1 && geo.verseTop > geo.booksBottom && new Set(geo.bottomRow).size === 1 && geo.books === 12 && geo.explore === "/library" && geo.glance === 4, JSON.stringify({ h: geo.heroH, s: geo.sideH, b: geo.booksH, q: geo.queueH, row: geo.bottomRow, n: geo.books }));
  check("rail is inset from the viewport edge", geo.railLeft >= 10);
  await shot("overview-desktop-1440x900");
  check("no start-here fabricated history", /Start here/.test(await text(".hero2 .glass-chip")) && /will show up here/.test(await text(".ov-recent")));

  /* ───── Open Hebrews 11 → select 1–3 → highlight + note ───── */
  await page.click(".hero2-actions .btn.primary");
  await page.waitForSelector(".vs");
  check("start card opens Hebrews 11", page.url().endsWith("/read/hebrews/11"));
  await page.click('.vs[data-v="1"]');
  await page.waitForFunction(() => location.pathname.endsWith("/11/1")); // let the first selection land before extending it
  // the chapter card sits above the text, so the verses may still be scrolling into view: settle first
  await page.$eval('.vs[data-v="3"]', (e) => e.scrollIntoView({ block: "center" }));
  await new Promise((ok) => setTimeout(ok, 600));
  // the verse-number button: a fixed target (a wrapped span's centre can fall on a neighbouring verse)
  await page.keyboard.down("Shift"); await page.click('.vs[data-v="3"] .vn'); await page.keyboard.up("Shift");
  // the selection is read from the URL, which the router applies in a transition: the label catches up a frame
  // after the click, so wait for it (a real failure still fails the check below after 3 s)
  await page.waitForFunction(() => document.querySelector('[data-testid="sel-label"]')?.textContent === "Hebrews 11:1–3", { timeout: 3000 }).catch(() => {});
  check("range selection shows Hebrews 11:1–3 and updates the URL", (await text('[data-testid="sel-label"]')) === "Hebrews 11:1–3" && page.url().endsWith("/read/hebrews/11/1-3"));
  await clickByText(".ab-btn", "Highlight");
  await clickByText(".ab-btn", "Add note");
  await page.waitForSelector("#n-title");
  await page.type("#n-title", "Faith defined");
  await page.type("#n-body", "Assurance and proof: faith rests on what God has promised.");
  await clickByText("button", "Save note");
  await sleep(300);
  const lib = await ls("library");
  check("highlight and note are saved to the exact range", lib.highlights.length === 1 && lib.notes.length === 1 && lib.notes[0].ref.v1 === 1 && lib.notes[0].ref.v2 === 3 && lib.highlights[0].ref.v2 === 3, JSON.stringify({ h: lib.highlights[0]?.ref, n: lib.notes[0]?.ref }));
  await shot("reader-desktop-1440x900");

  /* ───── Open in Studio → add cross-reference ───── */
  await clickByText(".ab-btn", "Open in Studio");
  await page.waitForSelector(".cc");
  check("Studio opened with the passage card", page.url().includes("/studio") && (await page.$$(".cc")).length === 1);
  await page.waitForSelector(".insp .xref button");
  const xrefTitles = await page.$$eval(".insp .xref strong", (e) => e.map((x) => x.textContent));
  const idx = xrefTitles.indexOf("Genesis 1:1–3");
  const btns = await page.$$(".insp .xref button");
  await btns[idx].click();
  await sleep(300);
  let st = await ls("studio");
  check("cross-reference added as a published link", st.studies[0].cards.length === 2 && st.studies[0].links.length === 1 && st.studies[0].links[0].type === "published", JSON.stringify(st.studies[0].links[0]?.label));
  await shot("studio-desktop-1440x900");

  /* ───── refresh: everything recovers ───── */
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(".cc");
  check("Studio recovered after refresh (2 cards, 1 connection)", (await page.$$(".cc")).length === 2 && /1 connection/.test(await text(".insp")));
  await page.goto(BASE + "/read/hebrews/11/1-3", { waitUntil: "networkidle0" });
  await page.waitForSelector(".vs.hl");
  const hlCount = await page.$$eval(".vs.hl", (e) => e.map((x) => x.dataset.v));
  check("highlight, note marker and selection restored in the Reader", hlCount.includes("1") && hlCount.includes("3") && !!(await page.$(".vmark")) && !!(await page.$(".vs.sel")));
  await page.goto(BASE + "/", { waitUntil: "networkidle0" });
  check("home resumes at the saved passage with real counts and activity", /Continue reading/.test(await text(".hero2 .glass-chip")) && /Hebrews 11:1–3/.test(await text(".hero2")) && (await text(".glance")).replace(/\s+/g, "").startsWith("1notes1highlights") && /Faith defined/.test(await text(".mini-feed")));

  /* ───── plan progress ───── */
  await page.goto(BASE + "/plans/hebrews-11", { waitUntil: "networkidle0" });
  await clickByText("button", "Start plan");
  await clickByText("button", "Mark session complete");
  await sleep(200);
  await page.reload({ waitUntil: "networkidle0" });
  check("plan resumes at the next session with the right count", (await text('[data-testid="plan-count"]')) === "1 of 3 complete" && /Session 2 of 3/.test(await text(".session-view .eyebrow")));

  /* ───── Studio: template, drag, keyboard, connect, outline, handout, soft delete ───── */
  await page.goto(BASE + "/studio", { waitUntil: "networkidle0" });
  await page.waitForSelector(".cc");
  const existingId = (await ls("studio")).activeId;
  await clickByText("button", "Studies");
  await clickByText(".popover button", "Start “Hebrews 11");
  await sleep(400);
  st = await ls("studio");
  const tpl = st.studies.find((s) => s.id === st.activeId);
  check("template opens as a NEW study and leaves the existing one untouched", st.studies.length === 2 && tpl.id !== existingId && tpl.cards.length === 7 && st.studies.some((s) => s.id === existingId && s.cards.length === 2));
  check("template pairs Hebrews 11:8–10 with Genesis 12:1–4 via a published link", tpl.links.some((l) => l.type === "published" && l.label === "promise"));
  await clickByText(".zoom-box button", "Fit"); await sleep(300);
  const cardId = tpl.cards.find((c) => c.ref && c.ref.book === "HEB" && c.ref.v1 === 1).id;
  const box = await (await page.$(`[data-card-id="${cardId}"]`)).boundingBox();
  await page.mouse.move(box.x + 60, box.y + 14); await page.mouse.down(); await page.mouse.move(box.x + 180, box.y + 80, { steps: 6 }); await page.mouse.up();
  await sleep(250);
  st = await ls("studio");
  const moved = st.studies.find((s) => s.id === tpl.id).cards.find((c) => c.id === cardId);
  const orig = tpl.cards.find((c) => c.id === cardId);
  check("dragging a card moves it (persisted)", moved.x !== orig.x && moved.y !== orig.y, `${orig.x},${orig.y} → ${moved.x},${moved.y}`);
  await page.click('button[aria-label="Undo"]'); await sleep(200);
  st = await ls("studio");
  const undone = st.studies.find((s) => s.id === tpl.id).cards.find((c) => c.id === cardId);
  check("Undo restores the previous position; Redo re-applies it", undone.x === orig.x && undone.y === orig.y);
  await page.click('button[aria-label="Redo"]'); await sleep(200);
  await page.focus(`[data-card-id="${cardId}"]`);
  st = await ls("studio");
  const before = st.studies.find((s) => s.id === tpl.id).cards.find((c) => c.id === cardId).x;
  await page.keyboard.down("Shift"); await page.keyboard.press("ArrowRight"); await page.keyboard.up("Shift");
  await sleep(200);
  st = await ls("studio");
  check("arrow keys move a focused card without a mouse", st.studies.find((s) => s.id === tpl.id).cards.find((c) => c.id === cardId).x === before + 40);
  const refl = tpl.cards.find((c) => c.promptKind === "Reflect").id;
  await page.click('button[aria-label="Connect two cards"]');
  const obs = tpl.cards.find((c) => c.promptKind === "Observe").id; // pick untouched cards: the dragged one may now overlap another
  await page.click(`[data-card-id="${obs}"] .cc-head`); await sleep(150); await page.click(`[data-card-id="${refl}"] .cc-head`);
  await sleep(300);
  st = await ls("studio");
  const links = st.studies.find((s) => s.id === tpl.id).links;
  check("Connect mode creates a personal link between two cards", links.length === 4 && links.at(-1).type === "personal" && links.at(-1).from === obs && links.at(-1).to === refl, JSON.stringify({ n: links.length, last: links.at(-1), cardId, refl }));
  await page.type("#il-label", "applies");
  await sleep(300);
  check("connection label is editable and readable in the inspector", (await ls("studio")).studies.find((s) => s.id === tpl.id).links.at(-1).label === "applies");
  await page.click('button[aria-label="Outline view"]');
  await page.waitForSelector("ol.outline");
  const outlineText = await text("ol.outline");
  check("Outline view lists every card with connection labels", (await page.$$("ol.outline > li")).length === 7 && /promise/.test(outlineText) && /published cross-reference/.test(outlineText));
  await page.click('button[aria-label="Canvas view"]');
  await clickByText("button", "Export");
  await clickByText(".popover button", "Small-group handout");
  await page.waitForSelector('textarea[aria-label="Handout preview"]');
  await sleep(500);
  const handout = await page.$eval('textarea[aria-label="Handout preview"]', (t) => t.value);
  check("group handout has Read/Observe/Discuss/Reflect and no private notes", /## Read/.test(handout) && /## Observe/.test(handout) && /## Discuss/.test(handout) && /## Reflect/.test(handout) && !/Study note/.test(handout) && /By faith Abraham/.test(handout));
  await page.keyboard.press("Escape");
  await clickByText("button", "Studies");
  await clickByText(".popover button", "Delete this study");
  await sleep(300);
  st = await ls("studio");
  check("deleting a study is soft and recoverable", st.studies.find((s) => s.id === tpl.id).deletedAt && st.activeId === existingId);
  await clickByText("button", "Studies");
  await clickByText(".popover .btn", "Restore");
  await sleep(300);
  check("restoring brings the study back intact", !(await ls("studio")).studies.find((s) => s.id === tpl.id).deletedAt);

  /* ───── search, atlas, timeline, practice deep links ───── */
  await page.goto(BASE + "/", { waitUntil: "networkidle0" });
  await page.keyboard.down("Control"); await page.keyboard.press("k"); await page.keyboard.up("Control");
  await page.waitForSelector('[role="combobox"]');
  await page.keyboard.type("Jn 3:16");
  await sleep(200); await page.keyboard.press("Enter");
  await page.waitForFunction(() => location.pathname === "/read/john/3/16");
  check("Search opens a cited verse (Jn 3:16)", true);
  await page.waitForSelector('[data-testid="sel-label"]');
  // the label follows the URL at once, but the chapter text loads on its own: wait for the selected verse to render
  await page.waitForFunction(() => /For God so loved/.test([...document.querySelectorAll(".vs.sel")].map((x) => x.textContent).join("")), { timeout: 5000 }).catch(() => {});
  const jn = await page.$$eval(".vs.sel", (e) => e.map((x) => x.textContent).join(""));
  check("selected verse is the faithful source text", /For God so loved the world, that he gave his only born/.test(jn));
  await page.goto(BASE + "/atlas?j=acts16", { waitUntil: "networkidle0" });
  await page.click('.imap-pin[aria-label*="Philippi"]');
  const philippiHref = await page.$eval(".place-card2 a.btn", (a) => a.getAttribute("href"));
  check("map marker links to its verses", philippiHref === "/read/acts/16/12-40", philippiHref);
  await page.goto(BASE + "/library/family?t=jacob", { waitUntil: "networkidle0" });
  const famCards = (await page.$$(".fam-card")).length;
  await page.evaluate(() => [...document.querySelectorAll(".fam-card button")].find((b) => b.querySelector("strong")?.textContent === "Judah")?.click());
  await page.waitForSelector(".fs-person h2");
  const famSel = await page.$eval(".fs-person h2", (e) => e.textContent);
  check("family tree draws Jacob’s family and shows a person’s relatives", famCards >= 25 && famSel === "Judah" && (await page.$$(".rel-group")).length >= 3, `${famCards} cards, selected ${famSel}`);
  await page.goto(BASE + "/library/tools/planner?scope=RUT&days=2", { waitUntil: "networkidle0" });
  const sched = await page.$$eval(".sched li a", (a) => a.map((x) => x.textContent));
  check("reading planner splits Ruth into two readings", sched.length === 2 && sched[0] === "Ruth 1–2" && sched[1] === "Ruth 3–4", sched.join(" | "));
  await page.goto(BASE + "/atlas?tab=timeline&t=heb11", { waitUntil: "networkidle0" });
  const tl = await page.$$eval(".tl-detail a.btn", (a) => a.map((x) => x.getAttribute("href")));
  check("timeline entry links to the chapter and its source story", tl.length === 2 && tl[0].startsWith("/read/hebrews/11") && tl[1].startsWith("/read/genesis"), tl.join(", "));
  await page.goto(BASE + "/practice", { waitUntil: "networkidle0" });
  // a round is dealt at random from every question type: deal new rounds until it opens on a multiple-choice one
  for (let n = 0; n < 40 && !(await page.$('input[type="radio"]')); n++) { await page.click(".q-new"); await new Promise((r) => setTimeout(r, 60)); }
  await page.click('input[type="radio"]');
  await clickByText("button", "Check answer");
  await page.waitForSelector(".q-feedback");
  const supp = await page.$$eval(".q-support a.btn", (a) => a.map((x) => x.getAttribute("href")));
  check("practice explanation links to supporting verses", supp.length >= 1 && supp[0].startsWith("/read/"), supp.join(", "));

  /* ───── invalid reference keeps the session ───── */
  await page.goto(BASE + "/read/psalms/151", { waitUntil: "networkidle0" });
  check("invalid chapter gives a clear message and a way back", /150 chapters/.test(await text(".reader-empty")) && !!(await page.$(".reader-empty a.btn.primary")));

  /* ───── a11y basics ───── */
  await page.goto(BASE + "/read/hebrews/11/1-3", { waitUntil: "networkidle0" });
  await page.waitForSelector(".vn");
  const unnamed = await page.$$eval("button, a[href], select, input, textarea", (els) => els.filter((e) => { const cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden") return false; if (e.closest('[aria-hidden="true"]')) return false; const name = (e.getAttribute("aria-label") || e.textContent || e.getAttribute("title") || e.getAttribute("placeholder") || "").trim() || (e.id && document.querySelector(`label[for="${e.id}"]`)?.textContent) || e.closest("label")?.textContent; return !name; }).map((e) => e.outerHTML.slice(0, 90)));
  check("every visible control has an accessible name", unnamed.length === 0, unnamed.join(" | "));
  await page.focus(".vn");
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  check("verse buttons are keyboard focusable with a visible focus ring", outline !== "none");
  const reduced = await page.evaluate(() => [...document.styleSheets].some((s) => [...s.cssRules].some((r) => r.cssText.includes("prefers-reduced-motion"))));
  check("reduced-motion rule present", reduced);

  /* ───── responsive layouts: reader selection + studio inspector ───── */
  for (const [w, h] of [[1440, 900], [1024, 768], [768, 1024], [390, 844]]) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: w < 500, hasTouch: w < 800 });
    await page.goto(BASE + "/read/hebrews/11/1-3", { waitUntil: "networkidle0" });
    await page.waitForSelector(".action-bar");
    const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, bar: document.querySelector(".action-bar").getBoundingClientRect().toJSON(), bw: document.body.scrollWidth }));
    check(`reader ${w}×${h}: no horizontal overflow, action bar inside viewport`, ov.sw <= ov.iw + 1 && ov.bar.right <= ov.iw + 1 && ov.bar.left >= -1, JSON.stringify({ sw: ov.sw, iw: ov.iw }));
    await shot(`reader-${w}x${h}`);
    await page.goto(BASE + "/studio", { waitUntil: "networkidle0" });
    if (w <= 600) {
      // phones open the study as its Outline (the cards as a list); a card's title opens the inspector sheet
      await page.waitForSelector(".outline .o-title");
      await page.click(".outline .o-title");
    } else {
      await page.waitForSelector(".cc");
      await page.evaluate(() => { const c = document.querySelector(".cc"); c.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 1 })); c.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0, pointerId: 1 })); });
    }
    await sleep(500);
    const si = await page.evaluate(() => { const r = document.querySelector(".studio-insp").getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, open: document.querySelector(".studio-insp").classList.contains("open") || innerWidth > 1100, outline: !!document.querySelector(".outline") }; });
    check(`studio ${w}×${h}: ${w <= 600 ? "opens in the Outline; " : ""}inspector visible and inside the viewport`, si.l >= -1 && si.r <= si.iw + 1 && si.b <= si.ih + 1 && si.t >= 0 && si.sw <= si.iw + 1 && si.open && si.outline === (w <= 600), JSON.stringify(si));
    await shot(`studio-${w}x${h}`);
    if (w === 390 || w === 1440) { await page.goto(BASE + "/", { waitUntil: "networkidle0" }); await shot(`overview-${w}x${h}`); }
  }
  // phones: a bottom menu bar (Home, Read, Library, Notes, Plans); Home has shortcuts to Practice and Huddle, and the
  // settings icon at the top opens Settings with inline reading controls
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(BASE + "/", { waitUntil: "networkidle0" });
  const tabs = await page.$$eval(".tabbar > *", (t) => t.map((x) => x.textContent.trim()));
  const shortcuts = await page.$$eval(".ov-shortcuts a", (a) => a.filter((x) => x.offsetParent).map((x) => x.getAttribute("href")));
  await page.click(".topbar .me-link");
  await page.waitForSelector(".me-page");
  const controls = await page.$$eval(".me-reading input", (inputs) => inputs.map((input) => input.getAttribute("aria-label")));
  check("mobile bottom bar, Home shortcuts, and inline reading controls from the Settings icon", tabs.join() === "Home,Read,Library,Notes,Plans" && shortcuts.join() === "/practice,/practice?tab=huddle" && controls.includes("Text size") && controls.includes("Show verse numbers") && page.url().endsWith("/me"), tabs.join(", ") + " | " + shortcuts.join(", ") + " | " + controls.join(", "));

  // Reader listening modes: Scripture Audio by default; Bible Cinema shows real availability and never plays what isn't published
  await page.goto(BASE + "/read/joshua/2", { waitUntil: "networkidle0" });
  await page.waitForSelector(".listen-switch");
  const modes = await page.$$eval(".listen-switch [role=radio]", (b) => b.map((x) => [x.textContent.trim(), x.getAttribute("aria-checked")]));
  // The Big Picture is switched off on master (BIG_PICTURE in src/content/cinema/index.ts), so two modes
  check("Reader offers Scripture Audio | Bible Cinema, Scripture Audio first and chosen", modes.length === 2 && /Scripture Audio/.test(modes[0][0]) && modes[0][1] === "true" && !!(await page.$(".chapter-card")), JSON.stringify(modes));
  await page.click(".listen-switch [role=radio]:nth-child(2)");
  await page.waitForSelector(".cinema.is-unavailable");
  const cine = await text(".cinema");
  check("Bible Cinema for Joshua 2 says it is in production and offers nothing to play", /in production/i.test(cine) && !(await page.$(".cinema .drama-play")), cine.slice(0, 80));
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(".cinema");
  check("the chosen listening mode is remembered", (await page.$eval(".listen-switch [role=radio]:nth-child(2)", (b) => b.getAttribute("aria-checked"))) === "true");
  await page.goto(BASE + "/read/joshua/3", { waitUntil: "networkidle0" });
  await page.waitForSelector(".cinema.is-empty");
  check("a chapter without an episode says it is not produced (no fake player)", /not produced/i.test(await text(".cinema.is-empty")) && !(await page.$(".cinema .dw")));
  await page.click(".listen-switch [role=radio]:nth-child(1)");
  await page.waitForSelector(".chapter-card");
  check("switching back shows the chapter's Scripture Audio card", !!(await page.$(".chapter-card")));

  // A recorded chapter whose recording is unavailable falls back to the chapter card, never a broken player. Forced with
  // a 404 so it is checked the same way on every computer, with or without local recordings.
  const fb = await ctx.newPage();
  fb.on("pageerror", (e) => errors.push(String(e)));
  await fb.setViewport({ width: 1440, height: 900 });
  await fb.setRequestInterception(true);
  let asked = false;
  fb.on("request", (r) => {
    if (new URL(r.url()).pathname === "/api/drama/HEB-11.json") { asked = true; r.respond({ status: 404, contentType: "application/json", body: '{"error":"not_found"}' }); }
    else r.continue();
  });
  await fb.goto(BASE + "/read/hebrews/11", { waitUntil: "networkidle0" });
  await fb.waitForSelector(".chapter-card", { timeout: 15000 });
  const fbState = await fb.evaluate(() => ({ card: !!document.querySelector(".chapter-card"), loading: !!document.querySelector(".drama.is-loading"), player: [...document.querySelectorAll(".drama-kicker")].some((k) => /Narrated chapter/.test(k.textContent)) }));
  check("Hebrews 11 with its recording unavailable shows the chapter card, not a player", asked && fbState.card && !fbState.loading && !fbState.player, JSON.stringify({ asked, ...fbState }));
  await fb.close();

  const expected404 = "Failed to load resource: the server responded with a status of 404 (Not Found)";
  const excused = consoleErrors.filter((c) => c.text === expected404 && missingAudio.has(c.url));
  errors.push(...consoleErrors.filter((c) => !excused.includes(c)).map((c) => c.text + (c.url ? ` (${c.url})` : "")));
  const note = excused.length ? `expected: ${excused.length} 404 for unrecorded Scripture Audio (${[...missingAudio].map((u) => new URL(u).pathname).join(", ")})` : "";
  check("no uncaught errors or console errors during the run", errors.length === 0, errors.length ? errors.slice(0, 3).join(" | ") : note);
} catch (e) {
  check("e2e run completed", false, String(e && e.stack ? e.stack : e));
} finally {
  await ctx?.close?.().catch(() => {});
  await browser?.disconnect?.();
  await browser?.close?.().catch(() => {});
  server.kill();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
}
