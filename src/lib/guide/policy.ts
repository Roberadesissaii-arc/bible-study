// What the Study Guide may do on its own, and what needs the person's own yes (audit F12).
// The model reads page text, notes, shared-study cards and passages, any of which may contain instructions written by
// someone else. Those can never authorize anything. Only the person's OWN message (what they typed, never the page
// context appended to it) counts as a request. Every tool has a risk class:
//   read      looks something up or shows it in the chat (read_passage, person_profile, diagrams…)      → runs
//   view      changes only what is on screen right now (navigation, pencil marks, pointing)              → runs
//   press     presses a control on the page (click_on: limited further by guard.ts)                     → runs if allowed
//   write     saves something to the person's own data (notes, plans, quizzes, boards, a private canvas) → runs only
//             when their own message asked for that kind of thing; otherwise they are asked first
//   shared    changes a study other people share                                                         → always asked
//   paid      spends a paid generation (painting a picture)                                              → always asked
// Anything not listed is refused. Sharing, inviting, deleting and resetting have no tool at all.

export type Risk = "read" | "view" | "press" | "write" | "shared" | "paid";
export const TOOL_RISK: Record<string, Risk> = {
  read_passage: "read", search_bible: "read", person_profile: "read", show_family: "read", connect_people: "read",
  draw_diagram: "read", show_journey: "read",
  open_page: "view", point_at: "view", mark_verses: "view", draw_arrow: "view", clear_drawings: "view",
  click_on: "press",
  save_note: "write", write_margin_notes: "write", create_plan: "write", create_quiz: "write", create_board: "write",
  add_to_study: "write", add_picture: "write",
};

/** what the person's own words must mention for each kind of saving to run without asking */
const INTENT: Record<string, RegExp> = {
  save_note: /\b(save|note|notes|write (it|this|that|them)? ?down|jot|remember|keep (it|this|that))\b/i,
  write_margin_notes: /\b(notes?|annotate|annotations?|margin|write on)\b/i,
  create_plan: /\b(plan|plans|course|reading schedule|schedule)\b/i,
  create_quiz: /\b(quiz|huddle|kahoot|trivia|game)\b/i,
  create_board: /\b(board|game|jeopardy|categor(y|ies))\b/i,
  add_to_study: /\b(study|studio|canvas|board|lay (it|them)? ?out|map (it|them)? ?out|connect|put (it|this|that|them)? ?(on|in))\b/i,
  add_picture: /\b(picture|pictures|image|images|illustration|photo|paint|painting|draw)\b/i,
};

export type Decision = { action: "run" } | { action: "confirm"; summary: string } | { action: "deny"; reason: string };
export interface PolicyContext {
  /** what the person typed in this turn (NOT the page context or tool results) */
  userText: string;
  /** the study the action would change is shared with other people */
  sharedTarget: boolean;
}

const arg = (args: Record<string, unknown>, k: string) => (typeof args[k] === "string" ? (args[k] as string).trim() : "");
const short = (s: string, n = 60) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

/** a plain sentence for the confirmation card */
export function describe(name: string, args: Record<string, unknown>): string {
  switch (name) {
    case "save_note": return `Save a note${arg(args, "title") ? ` “${short(arg(args, "title"))}”` : ""}${arg(args, "ref") ? ` on ${arg(args, "ref")}` : ""} in your Notes & Saves`;
    case "write_margin_notes": return `Write notes in the margin${arg(args, "ref") ? ` of ${arg(args, "ref")}` : ""}`;
    case "create_plan": return `Create a study plan${arg(args, "title") ? ` “${short(arg(args, "title"))}”` : ""}`;
    case "create_quiz": return `Create a Huddle quiz${arg(args, "title") ? ` “${short(arg(args, "title"))}”` : ""}`;
    case "create_board": return `Create a Bible Board${arg(args, "title") ? ` “${short(arg(args, "title"))}”` : ""}`;
    case "add_to_study": return `Add cards to a Study Studio canvas${arg(args, "title") ? ` (“${short(arg(args, "title"))}”)` : ""}`;
    case "add_picture": return arg(args, "scene").length >= 20 && !arg(args, "from_app") ? "Paint a new picture (uses one of today’s pictures)" : `Add a picture${arg(args, "caption") ? ` “${short(arg(args, "caption"))}”` : ""} to your canvas`;
    default: return `Use “${name}”`;
  }
}

export function decide(name: string, rawArgs: string, ctx: PolicyContext): Decision {
  const risk = TOOL_RISK[name];
  if (!risk) return { action: "deny", reason: `The tool ${name} is not available.` };
  if (risk === "read" || risk === "view" || risk === "press") return { action: "run" };
  let args: Record<string, unknown> = {};
  try { const a = JSON.parse(rawArgs || "{}"); if (a && typeof a === "object") args = a as Record<string, unknown>; } catch { /* runTool reports bad arguments */ }
  const summary = describe(name, args);
  // painting costs money: always the person's explicit yes
  if (name === "add_picture" && arg(args, "scene").length >= 20 && !arg(args, "from_app")) return { action: "confirm", summary };
  // other people's work: always ask
  if (ctx.sharedTarget && (name === "add_to_study" || name === "add_picture")) return { action: "confirm", summary: `${summary} — a study you share with others` };
  // the person's own words asked for this kind of thing: go ahead; otherwise ask
  return INTENT[name]?.test(ctx.userText) ? { action: "run" } : { action: "confirm", summary };
}
