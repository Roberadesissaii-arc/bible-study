// Prints an episode's script as a review document (Markdown), straight from the data — so the reviewed script is
// exactly the script the engine uses.   npm run cinema:script -- JOS-2 > script.md
import { EPISODES } from "../../src/content/cinema";
import { voiceEntry } from "../../src/content/cast";
import { estimate } from "../../src/lib/cinema/estimate";

const ep = EPISODES.find((e) => e.id === process.argv[2]);
if (!ep) { console.error(`Which episode? ${EPISODES.map((e) => e.id).join(", ")}`); process.exit(1); }
const CLS: Record<string, string> = { "scripture-exact": "**E**", "scripture-paraphrase": "P", dramatized: "D", "action-stated": "A-s", "action-interpreted": "A-i", atmosphere: "—" };
const cell = (s = "") => s.replace(/\|/g, "/").replace(/\n/g, " ");
const sound = (id?: string) => ep.sounds.find((s) => s.id === id);
const who = (k?: string) => (k ? voiceEntry(ep.cast[k])?.name ?? k : "");
const out: string[] = [];
out.push(`**${ep.title}** · ${ep.refs.join(", ")} · script version ${ep.version} · status: ${ep.status}`, "", `*${ep.disclaimer}*`, "", ep.synopsis, "");
out.push("**Cast:** " + Object.entries(ep.cast).map(([k, id]) => { const v = voiceEntry(id); return `${who(k)} — ${v?.voiceName} (${v?.status}${v?.references ? ", approved take reused" : ""})`; }).join("; ") + ".", "");
out.push("Key: **E** Scripture exact (checked word for word) · P paraphrase · D dramatized · A-s action stated in Scripture · A-i action interpreted by the production. *Take* = an approved recording reused as is.", "");
for (const sc of ep.scenes) {
  out.push(`### ${sc.title} · ${sc.ref}`, "", `${sc.purpose} *Space: ${sc.preset}.*`, "");
  if (sc.beds.length) out.push("Layers running underneath: " + sc.beds.map((b) => `${b.layer} — ${sound(b.sound)?.note ?? (sound(b.sound)?.prompt ?? b.sound).split(/[.:]/)[0]} (${sound(b.sound)?.provenance}, ${b.gain} dB${b.duck ? ", ducked under speech" : ""})`).join("; ") + ".", "");
  out.push("| # | Who / what | Line or sound | Class | Ref | Why it is faithful |", "|---|---|---|---|---|---|");
  for (const b of sc.beats) {
    const what = b.kind === "sfx" ? `*${sound(b.sound)?.provenance === "local" ? "local sound design" : sound(b.sound)?.provenance === "reused" ? "reused asset" : "to generate"}: ${cell(sound(b.sound)?.prompt ?? sound(b.sound)?.note ?? b.sound)}*` + (b.at ? ` (at ${b.at}${b.offset ? ` ${b.offset > 0 ? "+" : ""}${b.offset}s` : ""})` : "")
      : b.kind === "silence" ? `*silence, ${b.seconds} s*` : `${cell(b.text)}${b.take ? " *(approved take — words unverified)*" : ""}`;
    const w = b.kind === "line" || b.kind === "narration" ? who(b.who) : b.kind === "sfx" ? "SFX" : "—";
    out.push(`| ${b.id} | ${w} | ${what} | ${CLS[b.cls]} | ${b.ref ?? ""} | ${cell(b.why)} |`);
  }
  out.push("");
}
const beats = ep.scenes.flatMap((s) => s.beats);
const n = (c: string) => beats.filter((b) => (b.kind === "line" || b.kind === "narration") && b.cls === c).length;
out.push(`**Spoken lines:** ${n("scripture-exact")} exact Scripture, ${n("scripture-paraphrase")} paraphrase, ${n("dramatized")} dramatized · ${beats.filter((b) => b.take).length} approved takes reused · ${beats.filter((b) => b.kind === "sfx").length} sound cues.`);
const e = estimate(ep);
out.push(`**Credit estimate (whole episode, before the Gate 2 sample):** ${e.total.published} at published rates / ${e.total.observed} at observed rates (including retakes).`);
console.log(out.join("\n"));
