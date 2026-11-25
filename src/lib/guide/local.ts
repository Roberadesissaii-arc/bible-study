// Built-in understanding for the Study Guide, used when the AI is not available. It turns common requests
// into the same tool calls the AI would make, so the answers still draw families, chains and passages.
import { parseRef } from "@/lib/refs";
import { findPerson } from "./run";

export interface LocalCall { name: string; args: Record<string, unknown> }
export const LOCAL_HELP = "Without the AI I understand: “circle John 3:16”, “point at Play the route”, “Abraham’s family”, “how are Ruth and David related?”, “who was Deborah?”, “read Psalm 23”, “find love your neighbor”, “Moses’ journey”, “take me to the family tree”, “add John 1:1-5 and Peter to my study”.";

const PAGES: [RegExp, string][] = [
  [/family tree/, "/library/family"], [/time ?line/, "/atlas?tab=timeline"], [/\bmaps?\b|atlas|journeys?/, "/atlas"], [/plans?/, "/plans"],
  [/studio|canvas|my study/, "/studio"], [/notes?|saves?/, "/notes"], [/practice|quiz/, "/practice"], [/people/, "/library?tab=people"],
  [/scenes?|pictures?/, "/library?tab=scenes"], [/library/, "/library"], [/reader|bible/, "/read"],
];

export function interpretLocal(text: string): { calls: LocalCall[]; reply?: string } {
  const t = text.trim().replace(/[?!.]+$/, "");
  let low = t.toLowerCase();
  let m: RegExpMatchArray | null;

  if ((m = low.match(/^(?:take me to|go to|open|show me)\s+(?:the\s+)?(.+)/))) {
    const who = findPerson(m[1]);
    const ref = parseRef(m[1]);
    if (ref.ok) return { calls: [{ name: "read_passage", args: { ref: m[1] } }, { name: "open_page", args: { path: `/read/${ref.ref.book}/${ref.ref.ch}` } }] };
    const page = PAGES.find(([re]) => re.test(m![1]));
    if (page) return { calls: [{ name: "open_page", args: { path: page[1] } }] };
    if (who) return { calls: [{ name: "open_page", args: { path: `/library/people/${who}` } }] };
  }
  if ((m = t.match(/^(circle|underline|highlight|box)\s+(.+?)(?:\s+(?:and|with)\s+(?:write|note)\s+["“]?(.+?)["”]?)?$/i)) && parseRef(m[2]).ok)
    return { calls: [{ name: "mark_verses", args: { ref: m[2], style: m[1].toLowerCase(), note: m[3] ?? "" } }] };
  if ((m = t.match(/^(?:point (?:at|to)|where is|show me where)\s+(?:the\s+)?(.+)$/i))) return { calls: [{ name: "point_at", args: { text: m[1], note: "here", style: "circle" } }] };
  if ((m = t.match(/^(?:click|press|tap)(?: on)?\s+(?:the\s+)?(.+)$/i))) return { calls: [{ name: "click_on", args: { text: m[1] } }] };
  if (/^clear (?:the )?drawings?$/i.test(t)) return { calls: [{ name: "clear_drawings", args: {} }] };
  low = low.replace(/^(?:please\s+)?(?:draw|show(?: me)?|display|tell me|give me|can you (?:draw|show)(?: me)?)\s+(?:the\s+)?/, "");

  if ((m = low.match(/(?:how (?:is|are|was|were)\s+)?(.+?)\s+(?:and|&|to)\s+(.+?)\s+(?:related|connected)/)) || (m = low.match(/connect\s+(.+?)\s+(?:and|with|to)\s+(.+)/)))
    return { calls: [{ name: "connect_people", args: { a: m[1].replace(/^(how is|how are)\s+/, ""), b: m[2] } }] };
  if ((m = low.match(/(?:family of|family tree of|parents of|children of|wife of|husband of|sons of)\s+(.+)/)) || (m = low.match(/^(?:show (?:me )?)?(.+?)(?:'s|’s|s’)?\s+(?:family|parents|children|wives|sons|brothers)/)))
    return { calls: [{ name: "show_family", args: { person: m[1] } }] };
  if ((m = low.match(/(.+?)(?:'s|’s)?\s+journey|journey of\s+(.+)|map of\s+(.+)/)))
    return { calls: [{ name: "show_journey", args: { who: m[1] ?? m[2] ?? m[3] } }] };
  if ((m = t.match(/^add\s+(.+?)\s+to\s+(?:my\s+|the\s+)?(?:current\s+)?study/i))) {
    const parts = m[1].split(/\s*(?:,|\band\b)\s*/).filter(Boolean);
    return { calls: [{ name: "add_to_study", args: { passages: parts.filter((x) => parseRef(x).ok), people: parts.filter((x) => !parseRef(x).ok && findPerson(x)), connect: true } }] };
  }
  if ((m = low.match(/^(?:who (?:is|was|were)|tell me about|about)\s+(.+)/))) return { calls: [{ name: "person_profile", args: { person: m[1] } }] };
  const refText = t.replace(/^(?:explain|read|what does|what is|meaning of|help me understand|i don'?t understand)\s+/i, "").replace(/\s+(?:mean|say)s?$/i, "");
  if (parseRef(refText).ok) return { calls: [{ name: "read_passage", args: { ref: refText } }] };
  if ((m = low.match(/^(?:find|search(?: for)?|where does it say)\s+(.+)/))) return { calls: [{ name: "search_bible", args: { query: m[1] } }] };
  const who = findPerson(t);
  if (who) return { calls: [{ name: "person_profile", args: { person: t } }] };
  if (t.split(/\s+/).length <= 6) return { calls: [{ name: "search_bible", args: { query: t } }] };
  return { calls: [], reply: LOCAL_HELP };
}
