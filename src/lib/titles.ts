// A page title for every route (WCAG 2.4.2, audit F18): "John 3 · Bible Study", "Notes & Saves · Bible Study"…
// The Shell sets it whenever the address changes, so browser tabs, history and screen readers name the page.
import { useEffect } from "react";
import { bookFromSlug } from "./refs";

const APP = "Bible Study";
const FIXED: [RegExp, string][] = [
  [/^\/$/, "Home"],
  [/^\/read\/?$/, "Reader"],
  [/^\/plans\/?$/, "Study Plans"],
  [/^\/plans\/.+/, "Study Plan"],
  [/^\/studio(\/.*)?$/, "Study Studio"],
  [/^\/notes\/?$/, "Notes & Saves"],
  [/^\/library\/people\/.+/, "Person"],
  [/^\/library\/scenes\/.+/, "Scene"],
  [/^\/library\/family\/?$/, "Family trees"],
  [/^\/library\/tools\/.+/, "Study tool"],
  [/^\/library\/?$/, "Library"],
  [/^\/atlas\/?$/, "Maps & Timelines"],
  [/^\/practice\/?$/, "Practice & Review"],
  [/^\/play(\/.*)?$/, "Huddle"],
  [/^\/tv\/?$/, "Huddle on the TV"],
  [/^\/admin\/?$/, "Usage dashboard"],
  [/^\/me\/?$/, "Profile"],
  [/^\/check\/?$/, "System check"],
  [/^\/privacy\/?$/, "Privacy (draft)"],
  [/^\/terms\/?$/, "Terms (draft)"],
];

/** The title for a path (exported for the tests). */
export function titleFor(pathname: string): string {
  const read = /^\/read\/([^/]+)(?:\/(\d+))?/.exec(pathname);
  if (read) {
    const book = bookFromSlug(decodeURIComponentSafe(read[1]));
    if (book) return `${book.name}${read[2] ? ` ${read[2]}` : ""} · ${APP}`;
  }
  const guide = /^\/library\/([a-z0-9-]+)\/?$/.exec(pathname);
  if (guide && !["people", "scenes", "family", "tools"].includes(guide[1])) {
    const book = bookFromSlug(guide[1]);
    if (book) return `${book.name} guide · ${APP}`;
  }
  for (const [re, name] of FIXED) if (re.test(pathname)) return `${name} · ${APP}`;
  return `Page not found · ${APP}`;
}
function decodeURIComponentSafe(s: string) { try { return decodeURIComponent(s); } catch { return s; } }

export function usePageTitle(pathname: string) {
  useEffect(() => { document.title = titleFor(pathname); }, [pathname]);
}
