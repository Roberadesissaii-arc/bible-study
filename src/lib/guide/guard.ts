// What the Study Guide may press on the page (audit F12). Page text — notes, shared-study cards, other people's names —
// reaches the model and may contain instructions; it must never be able to make the Guide delete, leave, remove, end,
// share or sign out. So click_on presses only:
//   - tabs, links inside the app and "show/open/next/play"-type buttons
//   - never anything whose label sounds destructive or outward-facing, nor anything inside the account, sharing,
//     notification or deletion areas, nor confirm buttons in dialogs
// Those need the person's own tap; the Guide is told to ask them.

const DANGEROUS = /\b(delete|remove|erase|clear|reset|discard|stop sharing|leave|end\b|end for everyone|end game|sign ?out|log ?out|publish|share|invite|new link|copy (?:invite |the )?link|unsubscribe|turn (?:on|off)|notifications?|kick|ban|block|pay|buy|purchase|subscribe|send|post|submit|confirm|yes|ok|accept|allow|grant|upgrade|export|download|reload|restart|replace|overwrite|rename|undo|redo|cancel)\b/i;
const PROTECTED_AREAS = [".st-panel", ".st-btn", ".study-team", ".acct", ".account-menu", ".me-delete", ".me-group", ".push", ".hd-end", "[data-guide-protected]", ".ctx-menu", "form"];

export type ClickDecision = { ok: true } | { ok: false; reason: string };

/** whether the Guide may press this element (exported for the tests) */
export function guideMayPress(el: Element, label: string): ClickDecision {
  const text = label.replace(/\s+/g, " ").trim();
  if (!text) return { ok: false, reason: "It has no visible label." };
  if (DANGEROUS.test(text)) return { ok: false, reason: "It changes or removes something, or shares it, so the person must press it themselves." };
  if (PROTECTED_AREAS.some((sel) => el.closest(sel))) return { ok: false, reason: "It is part of the account, sharing or notification controls, which only the person may use." };
  const dialog = el.closest("[role=dialog], [role=alertdialog], dialog");
  if (dialog && !dialog.closest(".ai-panel")) return { ok: false, reason: "It is inside a dialog; the person should choose there themselves." };
  if (el instanceof HTMLAnchorElement) {
    const href = el.getAttribute("href") ?? "";
    if (!href.startsWith("/") || href.startsWith("//") || el.target === "_blank") return { ok: false, reason: "It leaves the app." };
  }
  if (el instanceof HTMLButtonElement && el.type === "submit" && el.form) return { ok: false, reason: "It submits a form." };
  return { ok: true };
}
