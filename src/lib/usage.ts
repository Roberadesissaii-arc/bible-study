// Usage tracking: page views and a few named actions are recorded in the `events` table, so the owner can see how
// the app is used (which pages, how often the Study Guide, voices and pictures are used). No personal content —
// never the text of notes, questions or passages — is sent; only event names, the page and small labels.
// Events are queued and sent in small batches; nothing is sent when the cloud is not configured.
import { getAccount } from "./account";
import { supabase } from "./supabase";

type Params = Record<string, string | number | boolean | undefined>;
const queue: { name: string; page: string; props: Params }[] = [];
let timer = 0;

async function flush() {
  timer = 0;
  if (!supabase || !getAccount().uid || !queue.length) { if (queue.length) timer = window.setTimeout(flush, 5000); return; }
  const rows = queue.splice(0, 50).map((e) => ({ name: e.name.slice(0, 64), page: e.page.slice(0, 200), props: e.props }));
  const { error } = await supabase.from("events").insert(rows);
  if (error && queue.length < 200) queue.unshift(...rows.map((r) => ({ name: r.name, page: r.page, props: r.props as Params }))); // try again later
  if (queue.length) timer = window.setTimeout(flush, 5000);
}

export function track(name: string, props: Params = {}) {
  if (!supabase) return;
  queue.push({ name, page: location.pathname.replace(/\/(my-[a-z0-9-]+)/g, "/my-plan"), props });
  if (!timer) timer = window.setTimeout(flush, 3000);
}

/** A page view (the app is a single page, so each route change is reported). */
export function trackPage(path: string, title: string) { void path; track("page_view", { title }); }

if (typeof window !== "undefined") window.addEventListener("pagehide", () => { if (queue.length) void flush(); });
