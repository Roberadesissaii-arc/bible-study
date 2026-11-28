// Tool calls the model sometimes writes into its reply as text (<point_at text="2" style="circle"/>) instead of
// calling the tool — and then repeats. The Guide panel hides them and runs each distinct one once.
import { RUNNABLE } from "./run";

const TOOL_LIST = (RUNNABLE as readonly string[]).join("|");
const TEXT_CALL = new RegExp(`<(${TOOL_LIST})\\b([^<>]*?)\\/?>(?:\\s*</\\1>)?`, "gi");
const TEXT_CALL_OPEN = new RegExp(`<(?:${TOOL_LIST})\\b[^<>]*$`, "i");

export interface TextCall { name: string; args: Record<string, string> }

/** the reply without written-out tool calls (also one still streaming in), and each distinct call once, in order */
export function splitTextCalls(t: string): { body: string; calls: TextCall[] } {
  const calls: TextCall[] = [], seen = new Set<string>();
  const body = t.replace(TEXT_CALL, (_, name: string, attrs: string) => {
    const args = Object.fromEntries([...attrs.matchAll(/([a-z_]+)\s*=\s*"([^"]*)"/gi)].map((m) => [m[1], m[2]]));
    const key = `${name.toLowerCase()} ${JSON.stringify(args)}`;
    if (!seen.has(key)) { seen.add(key); calls.push({ name: name.toLowerCase(), args }); }
    return "";
  }).replace(TEXT_CALL_OPEN, "").replace(/\n[ \t]*(?=\n)/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return { body, calls };
}
