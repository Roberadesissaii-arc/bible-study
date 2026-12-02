// Runs the Study Guide's tool calls in the browser, against the app's own data and stores.
// Each run returns text for the model and, usually, a block to show in the chat.
import { CHARACTERS, getCharacter, portrait } from "@/content/characters";
import { SCENES, sceneImg } from "@/content/scenes";
import { CHILDREN, CONTINUES, KIN, MARRIAGES, OTHERS, familyName, relativesOf, treeOf } from "@/content/family";
import { JOURNEYS, type Journey } from "@/content/journeys";
import { getProfile } from "@/content/profiles";
import { autoConnect } from "@/lib/autoconnect";
import { ensureIndex, getPassage, searchVerses } from "@/lib/corpus";
import { formatRef, parseRef, refToPath, type Ref } from "@/lib/refs";
import { addNote } from "@/lib/store";
import { guideMayPress } from "./guard";
import { activeStudy, addImageCard, addLink, addPassageCard, addPersonCard, addPromptCard, ensureActiveStudy, paintImageCard, newStudy, openStudy, renameStudy, studioStore, type PromptKind } from "@/lib/studio";
import { arrangeStudy, fitStudio, pruneLinks } from "@/lib/arrange";
import { addMyPlan, paintCover } from "@/lib/myPlans";
import { quizCover, quizzesStore, type QuizQuestion } from "@/content/quizzes";
import { checkBoard, saveBoard } from "@/lib/board";
import { aiClear, aiDraw } from "@/components/AiHand";
import { findOnPage, findPair, settle, verseSpans, waitFor } from "./page";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** If a smooth scroll was cut short, jump to the element so a drawing never lands on something off screen. */
async function ensureVisible(el: Element) {
  const r = el.getBoundingClientRect();
  if (r.bottom > 60 && r.top < window.innerHeight - 20) return;
  el.scrollIntoView({ block: "center", behavior: "auto" });
  await sleep(80);
}

/** the study the guide last built, so follow-up additions in the same conversation land on the same canvas */
let guideStudy: { id: string; at: number } | null = null;
/** a name for a study the guide builds when it was not given one */
function defaultTitle(a: Record<string, unknown>): string {
  if (typeof a.family_of === "string" && a.family_of.trim()) return `${familyName(findAnyone(a.family_of) ?? a.family_of)}’s family`;
  const people = Array.isArray(a.people) ? a.people.map(String) : [];
  if (people.length) return people.length > 2 ? `${people.slice(0, 2).join(", ")} and others` : people.join(" and ");
  const ps = Array.isArray(a.passages) ? a.passages.map(String) : [];
  return ps.length ? ps.slice(0, 2).join(", ") : "Study from the guide";
}

export type Block =
  | { kind: "passage"; ref: Ref }
  | { kind: "person"; id: string }
  | { kind: "family"; id: string }
  | { kind: "chain"; steps: { id: string; via?: string; ref?: Ref }[] }
  | { kind: "diagram"; title: string; nodes: { id: string; label: string; person?: string; row?: number }[]; edges: { from: string; to: string; label?: string }[]; layout: "flow" | "tree" | "circle" }
  | { kind: "hits"; query: string; items: { ref: Ref; text: string }[] }
  | { kind: "added"; studyId: string; name: string; cards: number; links: number }
  | { kind: "note"; title: string; ref: Ref }
  | { kind: "journey"; id: string }
  | { kind: "link"; label: string; to: string }
  | { kind: "plan"; id: string };

/** The tools this page can run. Sent with every request so the server only offers these to the model: an older open
 *  tab (from before an update) is never offered a tool it does not have. Kept equal to the tools in spec.ts by a test. */
export const RUNNABLE = ["create_board", "create_quiz", "read_passage", "search_bible", "person_profile", "show_family", "connect_people", "draw_diagram", "open_page", "add_to_study", "create_plan", "point_at", "mark_verses", "write_margin_notes", "draw_arrow", "click_on", "clear_drawings", "save_note", "show_journey", "add_picture"] as const;

export interface Outcome { ok: boolean; result: string; block?: Block; label: string }
export interface RunCtx { navigate: (to: string) => void }

// ---------- finding people ----------
const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/^king\s+/, "").replace(/[^a-z' -]/g, "").trim();
/** A person with a page, by id or name (“Abraham”, “abram”, “Job's wife”, “Simon Peter”, “Peter”). */
export function findPerson(name: string): string | null {
  const n = norm(name);
  if (!n) return null;
  const alias: Record<string, string> = { abram: "abraham", sarai: "sarah", cephas: "peter", "simon": "peter", israel: "jacob", "mary mother of jesus": "mary", "virgin mary": "mary", "the baptist": "john-baptist", "john the baptizer": "john-baptist", bartholomew: "nathanael", "judas iscariot": "judas", jerubbaal: "gideon", saul: "saul" };
  if (alias[n]) return alias[n];
  const exact = CHARACTERS.find((c) => c.id === n.replace(/\s+/g, "-") || norm(c.name) === n);
  if (exact) return exact.id;
  const first = CHARACTERS.find((c) => norm(c.name).split(" ")[0] === n.split(" ")[0] && n.split(" ").length === 1);
  return first?.id ?? CHARACTERS.find((c) => norm(c.name).includes(n))?.id ?? null;
}
/** Anyone in the family data, including people without a page (e.g. Jesse, Obed). */
function findAnyone(name: string): string | null {
  const p = findPerson(name);
  if (p) return p;
  const n = norm(name);
  return OTHERS.find((o) => !o.label && norm(o.name) === n)?.id ?? null;
}

// ---------- connecting people through the family data ----------
interface Edge { to: string; via: string; ref: Ref }
let GRAPH: Map<string, Edge[]> | null = null;
function graph() {
  if (GRAPH) return GRAPH;
  const g = new Map<string, Edge[]>();
  const add = (a: string, b: string, via: string, ref: Ref) => { if (!g.has(a)) g.set(a, []); g.get(a)!.push({ to: b, via, ref }); };
  for (const c of CHILDREN) for (const p of [c.father, c.mother]) {
    if (!p || OTHERS.find((o) => o.id === p)?.label) continue;
    add(p, c.child, c.gap ? "ancestor of" : "parent of", c.ref); add(c.child, p, c.gap ? "descended from" : "child of", c.ref);
  }
  for (const m of MARRIAGES) { add(m.a, m.b, "married to", m.ref); add(m.b, m.a, "married to", m.ref); }
  for (const k of KIN) { add(k.a, k.b, k.label, k.ref); add(k.b, k.a, k.label, k.ref); }
  for (const c of CONTINUES) if (c.person && c.person !== c.from) { add(c.from, c.person, "line continues to", c.ref); add(c.person, c.from, "descended from", c.ref); }
  return (GRAPH = g);
}
export function connectPath(a: string, b: string): { id: string; via?: string; ref?: Ref }[] | null {
  if (a === b) return [{ id: a }];
  const g = graph(), prev = new Map<string, { from: string; e: Edge }>(), seen = new Set([a]), q = [a];
  while (q.length) {
    const x = q.shift()!;
    for (const e of g.get(x) ?? []) {
      if (seen.has(e.to)) continue;
      seen.add(e.to); prev.set(e.to, { from: x, e });
      if (e.to === b) {
        const steps: { id: string; via?: string; ref?: Ref }[] = [{ id: b }];
        let cur = b;
        while (cur !== a) { const p = prev.get(cur)!; steps[0] = { ...steps[0] }; steps.unshift({ id: p.from, via: p.e.via, ref: p.e.ref }); cur = p.from; }
        return steps;
      }
      q.push(e.to);
    }
  }
  return null;
}

const journeyFor = (who: string): Journey | undefined => {
  const n = norm(who);
  const pid = findPerson(who);
  return JOURNEYS.find((j) => j.id === n || (pid && j.person === pid) || norm(j.title).includes(n));
};

const ALLOWED_PATHS = /^\/(read(\/[a-z0-9-]+(\/\d+(\/[\d-]+)?)?)?|library(\/(people|scenes|family|tools)(\/[a-z0-9-]+)?|\/[a-z0-9-]+)?|atlas|plans(\/[a-z0-9-]+)?|studio|notes|practice)?(\?[a-z0-9=&_-]*)?$/i;

// ---------- the tools ----------
export async function runTool(name: string, rawArgs: string, ctx: RunCtx): Promise<Outcome> {
  let a: Record<string, unknown> = {};
  try { a = JSON.parse(rawArgs || "{}"); } catch { return { ok: false, result: "The arguments were not valid JSON.", label: name }; }
  const s = (k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");
  switch (name) {
    case "read_passage": {
      const p = parseRef(s("ref"));
      if (!p.ok) return { ok: false, result: `Not a reference: ${p.error}`, label: `Couldn’t read “${s("ref")}”` };
      const verses = (await getPassage(p.ref)).slice(0, 40);
      if (!verses.length) return { ok: false, result: "That passage is not in this edition.", label: `No text for ${formatRef(p.ref)}` };
      return { ok: true, label: `Read ${formatRef(p.ref)}`, block: { kind: "passage", ref: p.ref }, result: `${formatRef(p.ref)} (WEB):\n` + verses.map((v) => `${v.ch}:${v.v} ${v.text}`).join("\n") };
    }
    case "search_bible": {
      await ensureIndex();
      const hits = searchVerses(s("query"), Math.min(12, Number(a.limit) || 6));
      if (!hits.length) return { ok: true, label: `Searched “${s("query")}”`, result: "No verses found." };
      const items = hits.map((h) => ({ ref: { book: h.book, ch: h.ch, v1: h.v, ed: "eng-webp" } as Ref, text: h.text }));
      return { ok: true, label: `Found ${items.length} verses for “${s("query")}”`, block: { kind: "hits", query: s("query"), items }, result: items.map((i) => `${formatRef(i.ref)}: ${i.text}`).join("\n") };
    }
    case "person_profile": {
      const id = findPerson(s("person"));
      const c = id ? getCharacter(id) : undefined;
      if (!c) return { ok: false, label: `No page for “${s("person")}”`, result: `There is no page for “${s("person")}”. People with pages: ${CHARACTERS.map((x) => x.name).join(", ")}.` };
      const p = getProfile(c.id);
      return { ok: true, label: `Looked up ${c.name}`, block: { kind: "person", id: c.id }, result: JSON.stringify({ name: c.name, title: c.title, bio: c.bio, meaning: p?.meaning, also: p?.also, family: p?.family, era: p?.era, places: p?.places, keyPassages: c.keyRefs.map((k) => `${formatRef(k.ref)} (${k.why})`), speaksIn: c.speaks.map((x) => formatRef(x.ref)), life: p?.life.map((l) => `${l.what} — ${formatRef(l.ref)}`), page: `/library/people/${c.id}` }) };
    }
    case "show_family": {
      const id = findAnyone(s("person"));
      if (!id) return { ok: false, label: `No family data for “${s("person")}”`, result: "Unknown person." };
      const r = relativesOf(id);
      const line = (t: string, l: { id: string; ref: Ref }[]) => (l.length ? `${t}: ${l.map((x) => `${familyName(x.id)} (${formatRef(x.ref)})`).join(", ")}` : "");
      const txt = [line("Parents", r.parents), line("Married to", r.spouses), line("Children", r.children), line("Brothers and sisters", r.siblings), line("Other relatives", r.kin)].filter(Boolean).join("\n");
      if (!txt) return { ok: true, label: `No recorded family for ${familyName(id)}`, result: `Scripture (in this app's data) names no family for ${familyName(id)}.` };
      const t = treeOf(id);
      return { ok: true, label: `Drew ${familyName(id)}’s family`, block: { kind: "family", id }, result: `${familyName(id)}'s family:\n${txt}${t ? `\nFull tree: /library/family?t=${t.id}&p=${id}` : ""}` };
    }
    case "connect_people": {
      const x = findAnyone(s("a")), y = findAnyone(s("b"));
      if (!x || !y) return { ok: false, label: "Couldn’t find both people", result: `Unknown: ${!x ? s("a") : ""} ${!y ? s("b") : ""}`.trim() };
      const path = connectPath(x, y);
      if (!path) return { ok: true, label: `No family link between ${familyName(x)} and ${familyName(y)}`, result: `The family data has no link between ${familyName(x)} and ${familyName(y)}.` };
      return { ok: true, label: `Connected ${familyName(x)} and ${familyName(y)}`, block: { kind: "chain", steps: path }, result: path.map((p) => `${familyName(p.id)}${p.via ? ` —${p.via} (${formatRef(p.ref!)})→ ` : ""}`).join("") };
    }
    case "draw_diagram": {
      const nodes = (Array.isArray(a.nodes) ? a.nodes : []).slice(0, 12).filter((n): n is { id: string; label: string; person?: string } => !!n && typeof (n as { id?: unknown }).id === "string" && typeof (n as { label?: unknown }).label === "string")
        .map((n) => ({ id: n.id.slice(0, 40), label: n.label.slice(0, 48), person: n.person ? findPerson(n.person) ?? undefined : undefined }));
      const ids = new Set(nodes.map((n) => n.id));
      const edges = (Array.isArray(a.edges) ? a.edges : []).slice(0, 20).filter((e): e is { from: string; to: string; label?: string } => !!e && ids.has((e as { from: string }).from) && ids.has((e as { to: string }).to))
        .map((e) => ({ from: e.from, to: e.to, label: typeof e.label === "string" ? e.label.slice(0, 32) : undefined }));
      if (!nodes.length) return { ok: false, label: "Nothing to draw", result: "No valid nodes." };
      const layout = a.layout === "tree" || a.layout === "circle" ? a.layout : "flow";
      return { ok: true, label: `Drew “${s("title") || "diagram"}”`, block: { kind: "diagram", title: s("title"), nodes, edges, layout }, result: `Drew a diagram with ${nodes.length} boxes and ${edges.length} arrows.` };
    }
    case "open_page": {
      const to = s("path").trim();
      if (!ALLOWED_PATHS.test(to)) return { ok: false, label: `Can’t open ${to}`, result: "That is not a page in this app." };
      ctx.navigate(to);
      return { ok: true, label: `Opened ${to}`, result: `Opened ${to}.` };
    }
    case "add_to_study": {
      // a fresh canvas of its own, unless the user asked to add to the study they have open; several calls in one
      // conversation (e.g. people first, then passages) keep filling the canvas the guide just made.
      // In the Studio, an open study that is empty or shared (Study together) is filled in place instead: making a new
      // one would take the person away from the canvas their group is looking at.
      const recent = guideStudy && Date.now() - guideStudy.at < 10 * 60_000 ? studioStore.get().studies.find((x) => x.id === guideStudy!.id && !x.deletedAt) : undefined;
      const open = location.pathname.startsWith("/studio") ? activeStudy(studioStore.get()) : null;
      const fillOpen = !!open && a.into_current !== true && (open.cards.length === 0 || !!open.shared);
      // a shared study that already has cards: add to it without re-arranging what people placed (unless the guide is
      // the one building it in this conversation)
      const into = a.into_current === true || (fillOpen && open!.cards.length > 0 && recent?.id !== open!.id);
      const title = (s("title").trim() || defaultTitle(a)).slice(0, 60);
      const study = into ? ensureActiveStudy() : fillOpen ? open! : recent ?? newStudy(title);
      if (fillOpen && !into && study.cards.length === 0 && /^(my study|untitled study)$/i.test(study.name.trim())) renameStudy(study.id, title);
      if (!into) { openStudy(study.id); guideStudy = { id: study.id, at: Date.now() }; }
      let cards = 0;
      const missed: string[] = [];
      const people: string[] = [];
      const fam = s("family_of").trim() ? findAnyone(s("family_of")) : null;
      if (fam) { const r = relativesOf(fam); for (const id of [...r.parents.map((x) => x.id), fam, ...r.spouses.map((x) => x.id), ...r.children.map((x) => x.id)]) if (findPerson(id) === id && !people.includes(id)) people.push(id); }
      for (const n of (Array.isArray(a.people) ? a.people : []).slice(0, 12)) { const id = findPerson(String(n)); if (id) { if (!people.includes(id)) people.push(id); } else missed.push(String(n)); }
      for (const id of people.slice(0, 14)) { addPersonCard(study.id, id); cards++; }
      const passageIds: string[] = [];
      for (const r of (Array.isArray(a.passages) ? a.passages : []).slice(0, 8)) { const p = parseRef(String(r)); if (p.ok) { passageIds.push(addPassageCard(study.id, p.ref).card.id); cards++; } else missed.push(String(r)); }
      for (const pr of (Array.isArray(a.prompts) ? a.prompts : []).slice(0, 4) as { kind?: string; text?: string }[]) { const k = (["Read", "Observe", "Discuss", "Reflect"] as PromptKind[]).find((x) => x === pr?.kind) ?? "Reflect"; if (pr?.text) { addPromptCard(study.id, k, String(pr.text).slice(0, 400)); cards++; } }
      let links = a.connect !== false ? await autoConnect(study.id) : 0;
      // passages without people: join them in the order given, so the canvas reads as a path (1 → 2 → 3)
      if (!into && !people.length && passageIds.length > 1) passageIds.slice(1).forEach((id, i) => addLink(study.id, { from: passageIds[i], to: id, label: `${i + 1} → ${i + 2}`, type: "personal", reason: "Reading order chosen by the Study Guide." }));
      if (!into) { pruneLinks(study.id); arrangeStudy(study.id); links = studioStore.get().studies.find((x) => x.id === study.id)?.links.length ?? links; }
      const name = studioStore.get().studies.find((x) => x.id === study.id)?.name ?? study.name;
      ctx.navigate("/studio");
      if (!into) fitStudio();
      return { ok: cards > 0, label: `Added ${cards} card${cards === 1 ? "" : "s"} to “${name}”${links ? `, ${links} connections` : ""}`, block: { kind: "added", studyId: study.id, name, cards, links }, result: `Added ${cards} cards and ${links} connections to ${into ? "the open study" : "a new study"} “${name}”, laid out as a tree, and opened Study Studio.${missed.length ? ` Not recognised: ${missed.join(", ")}.` : ""}` };
    }
    case "create_board": {
      const r = checkBoard({ title: a.title, byGuide: true, cats: (Array.isArray(a.categories) ? a.categories : []).map((c) => { const o = (c ?? {}) as Record<string, unknown>; return { name: o.name, qs: o.questions }; }) });
      if ("problems" in r) return { ok: false, label: "Couldn’t make the board", result: `The board needs exactly 5 categories of 5 questions (100 to 500), each with 2–4 different options, the right one's index and a real passage. Problems: ${r.problems.slice(0, 8).join("; ")}.` };
      const kept = saveBoard(r.board);
      ctx.navigate(`/practice?tab=games&game=board&board=${kept.id}`);
      return { ok: true, label: `Made the board “${kept.title}”`, result: `Created the Bible Board “${kept.title}” with the categories ${kept.cats.map((c) => c.name).join(", ")}. It is saved on this device and open in Practice & Review → Games, ready to play with one to four players.` };
    }
    case "create_quiz": {
      const title = s("title").trim().slice(0, 60), blurb = s("blurb").trim().slice(0, 160);
      if (!title) return { ok: false, label: "Couldn’t make the quiz", result: "A quiz needs a title." };
      const bad: string[] = [];
      const questions: QuizQuestion[] = (Array.isArray(a.questions) ? a.questions : []).slice(0, 15).flatMap((x, i) => {
        const o = (x ?? {}) as Record<string, unknown>;
        const text = typeof o.question === "string" ? o.question.trim().slice(0, 200) : "";
        const options = (Array.isArray(o.options) ? o.options : []).filter((v): v is string => typeof v === "string" && !!v.trim()).map((v) => v.trim().slice(0, 80)).slice(0, 4);
        const answer = typeof o.answer === "number" ? Math.round(o.answer) : -1;
        const r = parseRef(typeof o.ref === "string" ? o.ref : "");
        if (!text || options.length < 2 || answer < 0 || answer >= options.length || new Set(options.map((v) => v.toLowerCase())).size !== options.length || !r.ok) { bad.push(`${i + 1}${r.ok ? "" : ` (reference “${String(o.ref ?? "")}”)`}`); return []; }
        return [{ text, options, answer, ref: formatRef(r.ref), time: 20 }];
      });
      if (questions.length < 3) return { ok: false, label: "Couldn’t make the quiz", result: `Not enough valid questions.${bad.length ? ` Problems with question ${bad.join(", ")}.` : ""} Each needs a question, 3–4 different options, the index of the correct one and a passage like "Ruth 1:16".` };
      const id = `quiz_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      quizzesStore.set((st) => ({ quizzes: [{ id, title, blurb: blurb || `${questions.length} questions by the Study Guide`, cover: quizCover({ cover: "MAT", questions, byGuide: true }), questions, byGuide: true, createdAt: Date.now() }, ...st.quizzes].slice(0, 30) }));
      ctx.navigate(`/practice?tab=huddle&quiz=${id}`);
      return { ok: true, label: `Made the quiz “${title}”`, result: `Created the Huddle quiz “${title}” with ${questions.length} questions (${questions.map((q, i) => `${i + 1}. ${q.text} — ${q.ref}`).join("; ")}). It is saved on this device under My quizzes and open in Practice & Review → Huddle, ready to host: the host presses Host this quiz and players join with the code.${bad.length ? ` Skipped question ${bad.join(", ")} (invalid).` : ""}` };
    }
    case "create_plan": {
      const title = s("title").trim().slice(0, 70), blurb = s("blurb").trim().slice(0, 400), scene = s("scene").trim().slice(0, 900);
      if (!title || !scene) return { ok: false, label: "Couldn’t make the plan", result: "A plan needs a title and a cover scene." };
      const bad: string[] = [];
      const sessions = (Array.isArray(a.sessions) ? a.sessions : []).slice(0, 10).flatMap((x) => {
        const o = (x ?? {}) as Record<string, unknown>, t = (k: string, n: number) => (typeof o[k] === "string" ? (o[k] as string).trim().slice(0, n) : "");
        const r = parseRef(t("ref", 60));
        if (!r.ok || !t("title", 80)) { bad.push(t("ref", 60) || "(no reference)"); return []; }
        return [{ title: t("title", 80), ref: r.ref, objective: t("objective", 300) || "Read the passage slowly and notice what it shows.", prompt: t("prompt", 400) || "What stands out to you in this passage?", reflection: t("reflection", 300) || undefined }];
      });
      if (sessions.length < 2) return { ok: false, label: "Couldn’t make the plan", result: `Not enough valid sessions.${bad.length ? ` Unrecognised references: ${bad.join(", ")}.` : ""} Use references like "Mark 4:35-41".` };
      const level = ["Beginner", "Intermediate", "Advanced", "All levels"].find((x) => x === a.level) ?? "All levels";
      const people = (Array.isArray(a.people) ? a.people : []).map((n) => findPerson(String(n))).filter((x): x is string => !!x).slice(0, 6);
      const plan = addMyPlan({ title, tagline: s("tagline").trim().slice(0, 60) || undefined, coverCaption: s("cover_caption").trim().slice(0, 120) || undefined, blurb: blurb || `${sessions.length} sessions written for you by the Study Guide.`, level, scene, people, sessions });
      void paintCover(plan.id);
      ctx.navigate(`/plans/${plan.id}`);
      return { ok: true, label: `Made the plan “${title}”`, block: { kind: "plan", id: plan.id }, result: `Created the plan “${title}” with ${sessions.length} sessions (${sessions.map((x, i) => `${i + 1}. ${x.title} — ${formatRef(x.ref)}`).join("; ")}). It is saved in Study Plans under “My plans” and is open now; its cover picture is being painted.${bad.length ? ` Skipped unrecognised references: ${bad.join(", ")}.` : ""}` };
    }
    case "add_picture": {
      const caption = s("caption").trim().slice(0, 120) || "Picture";
      const want = s("from_app").trim().toLowerCase(), scene = s("scene").trim().slice(0, 900);
      // the canvas the user has open, or the one the guide just built
      const recent = guideStudy && Date.now() - guideStudy.at < 10 * 60_000 ? studioStore.get().studies.find((x) => x.id === guideStudy!.id && !x.deletedAt) : undefined;
      const study = location.pathname.startsWith("/studio") ? ensureActiveStudy() : recent ?? ensureActiveStudy();
      const words = want.split(/\W+/).filter((w) => w.length > 2 && !["the", "and", "of"].includes(w));
      const sc = want ? SCENES.map((x) => ({ x, hit: words.filter((w) => x.title.toLowerCase().includes(w)).length })).filter((m) => m.hit).sort((a, b) => b.hit - a.hit)[0]?.x : undefined;
      const person = !sc && want ? findPerson(want) : null;
      if (sc || person) {
        const card = addImageCard(study.id, { src: sc ? sceneImg(sc.id) : portrait(person!, "full"), caption });
        if (!location.pathname.startsWith("/studio")) ctx.navigate("/studio");
        return { ok: true, label: `Added the picture “${caption}”`, result: `Added the app's picture ${sc ? `“${sc.title}”` : `of ${getCharacter(person!)?.name}`} to the study “${study.name}” as a picture card (id ${card.id}).` };
      }
      if (scene.length < 20) return { ok: false, label: "No picture to add", result: `No app picture matches “${s("from_app")}”. Give a detailed \`scene\` to paint one, or use a scene title: ${SCENES.map((x) => x.title).join("; ")}.` };
      const card = addImageCard(study.id, { scene, caption });
      void paintImageCard(study.id, card.id);
      if (!location.pathname.startsWith("/studio")) ctx.navigate("/studio");
      return { ok: true, label: `Painting “${caption}”`, result: `Added a picture card “${caption}” to the study “${study.name}”; the picture is being painted now and appears on the card in about a minute.` };
    }
    case "save_note": {
      const p = parseRef(s("ref"));
      if (!p.ok) return { ok: false, label: "Couldn’t save the note", result: `Bad reference: ${p.error}` };
      addNote({ title: s("title").slice(0, 120), body: s("body").slice(0, 4000), ref: p.ref, tags: ["study-guide"] });
      return { ok: true, label: `Saved the note “${s("title")}”`, block: { kind: "note", title: s("title"), ref: p.ref }, result: "Saved in Notes & Saves." };
    }
    case "show_journey": {
      const j = journeyFor(s("who"));
      if (!j) return { ok: false, label: `No journey for “${s("who")}”`, result: `Journeys: ${JOURNEYS.map((x) => x.title).join("; ")}.` };
      return { ok: true, label: `Found ${j.title}`, block: { kind: "journey", id: j.id }, result: `${j.title} (${j.short}). Stops: ${j.stops.map((x, i) => `${i + 1}. ${x.name} — ${formatRef(x.ref)}`).join("; ")}. Map: /atlas?j=${j.id}` };
    }
    case "point_at": {
      const el = findOnPage(s("text"));
      if (!el) return { ok: false, label: `Couldn’t find “${s("text")}” on the page`, result: "Nothing on the page matches that text. Use the visible text from <state>." };
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      await sleep(120); await settle(el); await ensureVisible(el);
      const style = (["circle", "underline", "highlight", "box", "none"] as const).find((x) => x === a.style) ?? "circle";
      await aiDraw({ targets: () => (style === "underline" || style === "highlight" ? [...el.getClientRects()] : [el.getBoundingClientRect()]), style, note: s("note") });
      return { ok: true, label: `Marked “${s("text")}”`, result: `Marked “${(el.innerText || s("text")).slice(0, 60)}” on the page${s("note") ? ` with the note “${s("note")}”` : ""}.` };
    }
    case "mark_verses": {
      const p = parseRef(s("ref"));
      if (!p.ok) return { ok: false, label: `Couldn’t mark “${s("ref")}”`, result: `Bad reference: ${p.error}` };
      const r = p.ref, v1 = r.v1 ?? 1, v2 = r.ch2 ? 999 : r.v2 ?? r.v1 ?? 999;
      const chapterPath = refToPath({ book: r.book, ch: r.ch, ed: r.ed });
      if (!location.pathname.startsWith(chapterPath) || !verseSpans(v1, v1).length) { ctx.navigate(chapterPath); await waitFor(() => verseSpans(v1, v1).length > 0); await sleep(250); }
      const spans = verseSpans(v1, v2);
      if (!spans.length) return { ok: false, label: `Couldn’t find ${formatRef(r)} on the page`, result: "Those verses are not on the page." };
      spans[0].scrollIntoView({ block: "center", behavior: "smooth" });
      await sleep(120); await settle(spans[0]); await ensureVisible(spans[0]);
      const style = (["circle", "underline", "highlight", "box"] as const).find((x) => x === a.style) ?? "underline";
      // "Keep" leaves this drawing on the page: it becomes a note written in the chapter's margin
      const keep = () => { addNote({ title: s("note") || formatRef(r), body: "", ref: { ...r, v1, v2: v2 === 999 ? undefined : v2 }, tags: ["study-guide"], ink: style }); };
      await aiDraw({ targets: () => (style === "circle" || style === "box" ? spans.map((x) => x.getBoundingClientRect()) : spans.flatMap((x) => [...x.getClientRects()])), style, note: s("note"), keep });
      return { ok: true, label: `${style === "highlight" ? "Highlighted" : style === "underline" ? "Underlined" : style === "box" ? "Boxed" : "Circled"} ${formatRef(r)}`, result: `Marked ${formatRef(r)} in the Reader (${style})${s("note") ? ` with the note “${s("note")}”` : ""}.` };
    }
    case "write_margin_notes": {
      type MN = { ref?: unknown; style?: unknown; note?: unknown; explanation?: unknown };
      const list = (Array.isArray(a.notes) ? a.notes : []).slice(0, 10) as MN[];
      const made: string[] = [];
      let chapter: string | null = null;
      for (const n of list) {
        const p = parseRef(String(n.ref ?? ""));
        if (!p.ok) continue;
        const style = (["underline", "circle", "highlight", "box"] as const).find((x) => x === n.style) ?? "underline";
        const note = String(n.note ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
        if (!note) continue;
        chapter ??= refToPath({ book: p.ref.book, ch: p.ref.ch, ed: p.ref.ed });
        addNote({ title: note, body: String(n.explanation ?? "").trim().slice(0, 1200), ref: p.ref, tags: ["study-guide"], ink: style });
        made.push(`${formatRef(p.ref)}: “${note}”`);
      }
      if (!made.length) return { ok: false, label: "Couldn’t write the notes", result: "No valid notes (each needs a reference and a short note)." };
      if (chapter && !location.pathname.startsWith(chapter)) ctx.navigate(chapter);
      return { ok: true, label: `Wrote ${made.length} note${made.length > 1 ? "s" : ""} on the page`, result: `Wrote ${made.length} notes in the margin of the chapter (also saved in Notes & Saves): ${made.join("; ")}.` };
    }
    case "draw_arrow": {
      const pair = findPair(s("from"), s("to"));
      if (!pair) return { ok: false, label: "Couldn’t find both ends on the page", result: `Could not find both “${s("from")}” and “${s("to")}” on the page.` };
      const [f, t] = pair;
      // scroll so the middle of the two ends is in the middle of the screen
      const r1 = f.getBoundingClientRect(), r2 = t.getBoundingClientRect(), mid = (r1.top + r1.bottom + r2.top + r2.bottom) / 4;
      window.scrollBy({ top: mid - window.innerHeight / 2, behavior: "smooth" });
      f.closest(".page")?.scrollBy({ top: mid - window.innerHeight / 2, behavior: "smooth" });
      await sleep(120); await settle(t); await ensureVisible(t);
      await aiDraw({ targets: () => [t.getBoundingClientRect()], from: () => f.getBoundingClientRect(), style: "circle", note: s("note") });
      return { ok: true, label: `Drew an arrow from “${s("from")}” to “${s("to")}”`, result: "Drew the arrow." };
    }
    case "click_on": {
      const el = findOnPage(s("text"));
      const target = el?.closest<HTMLElement>("button, a, [role=tab], summary") ?? null;
      if (!target) return { ok: false, label: `Couldn’t find “${s("text")}” to press`, result: "No button, tab or link with that text." };
      // only approved, harmless targets (F12): destructive or outward-facing controls need the person's own tap
      const allowed = guideMayPress(target, `${target.getAttribute("aria-label") ?? ""} ${target.innerText ?? ""}`);
      if (!allowed.ok) return { ok: false, label: `Left “${s("text")}” for you to press`, result: `Not pressed: ${allowed.reason} Tell the user where it is (point_at) and let them decide.` };
      target.scrollIntoView({ block: "center", behavior: "smooth" });
      await sleep(300);
      await aiDraw({ targets: () => [target.getBoundingClientRect()], style: "circle", note: "" });
      target.click();
      return { ok: true, label: `Pressed “${s("text")}”`, result: `Pressed “${s("text")}”.` };
    }
    case "clear_drawings":
      aiClear();
      return { ok: true, label: "Cleared the drawings", result: "Cleared." };
    default:
      return { ok: false, label: "This page needs a reload to do that", result: `The tool ${name} is not available in this open page (it was updated). Do not try another tool instead: tell the user to reload the page (Ctrl+R) and ask again.` };
  }
}
export const pathOf = (r: Ref) => refToPath(r);
