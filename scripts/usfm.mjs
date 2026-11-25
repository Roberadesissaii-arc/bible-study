// Minimal USFM parser for the eBible.org WEB 66-book files.
// Produces { chapters: [{ n, blocks, notes }] } where blocks preserve paragraph / poetry layout.
// Block kinds: p (prose), m (flush prose), q1..q4 (poetry), b (blank), s (section heading),
// d (psalm superscription), r (parallel ref), ms (major section).

const PARA = /^(p|m|pi\d?|mi|nb|cls|li\d?|pc|pr|q\d?|qr|qc|qm\d?|qa|ph\d?)$/;
const HEAD = { s: "s", s1: "s", s2: "s", s3: "s", s4: "s", ms: "ms", ms1: "ms", ms2: "ms", mr: "r", r: "r", sp: "s", d: "d" };

export function cleanInline(raw, notes) {
  let s = raw;
  // footnotes → token ⟦n⟧, text kept in notes[]
  s = s.replace(/\\f\s+\S+\s+(.*?)\\f\*/g, (_, body) => {
    const ft = body.replace(/^\\fr\s+[^\\]*?(?=\\ft)/, "").replace(/\\ft\s*/g, "").replace(/\\f[a-z]+\s*/g, "");
    const clean = ft.replace(/\\\+?[a-z]+\d?\*?\s?/g, "").replace(/\s+/g, " ").trim();
    const frm = body.match(/\\fr\s+(\S+)/);
    notes.push({ ref: frm ? frm[1].replace(/:$/, "") : "", t: clean });
    return `⟦${notes.length - 1}⟧`;
  });
  s = s.replace(/\\x\s+.*?\\x\*/g, "");
  // word-level attributes: \w word|strong="G1"\w*
  s = s.replace(/\\\+?w\s+([^|\\]*?)(?:\|[^\\]*)?\\\+?w\*/g, "$1");
  // character-style markers: drop markup, keep text
  s = s.replace(/\\\+?[a-z]+\d?\*/g, "");
  s = s.replace(/\\\+?(?:wj|add|nd|qs|sc|em|bd|it|k|tl|pn|ior|sig|bk|ord|dc|w|wh|wg|wa|sup|bdit|no|sls)\s/g, "");
  return s.replace(/\s+/g, " ");
}

export function parseUsfm(text, { unknown = new Map() } = {}) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const chapters = [];
  let ch = null;
  let block = null;
  let curV = 0;
  const meta = {};

  const pushBlock = (k) => {
    block = { k, s: [] };
    ch.blocks.push(block);
  };
  const addText = (t) => {
    if (!t.trim()) return;
    if (!ch) return;
    if (!block) pushBlock("p");
    const last = block.s[block.s.length - 1];
    if (last && last.v === curV) last.t += t;
    else block.s.push({ v: curV, t });
  };

  for (const line of lines) {
    const m = line.match(/^\\([a-z]+\d?)(?:\s+(.*))?$/);
    if (!m) {
      if (line.trim() && ch) addText(cleanInline(line, ch.notes) + " ");
      continue;
    }
    const [, tag, restRaw = ""] = m;
    let rest = restRaw;
    if (tag === "id" || tag === "ide" || tag === "h" || tag === "toc1" || tag === "toc2" || tag === "toc3" || tag === "mt1" || tag === "mt" || tag === "cl" || tag === "cp") {
      if (tag === "h") meta.h = rest.trim();
      if (tag === "toc1") meta.toc1 = rest.trim();
      if (tag === "mt1" || tag === "mt") meta.title = rest.trim();
      continue;
    }
    if (tag === "c") {
      ch = { n: parseInt(rest, 10), blocks: [], notes: [] };
      chapters.push(ch);
      block = null;
      curV = 0;
      continue;
    }
    if (!ch) continue;
    if (HEAD[tag]) {
      const t = cleanInline(rest, ch.notes).trim();
      if (t) ch.blocks.push({ k: HEAD[tag], t });
      block = null;
      continue;
    }
    if (tag === "b") {
      ch.blocks.push({ k: "b" });
      block = null;
      continue;
    }
    if (tag === "v") {
      const vm = rest.match(/^(\d+)(?:[-–](\d+))?[a-z]?\s*(.*)$/s);
      if (!vm) throw new Error("bad verse line: " + line.slice(0, 80));
      curV = parseInt(vm[1], 10);
      if (vm[2]) { // bridged verse: record on the segment so validation can see it
        unknown.set("bridged", (unknown.get("bridged") ?? 0) + 1);
      }
      if (!block) pushBlock("p");
      const t = cleanInline(vm[3], ch.notes);
      block.s.push({ v: curV, t: t ? t : "" });
      continue;
    }
    if (PARA.test(tag)) {
      pushBlock(tag.replace(/^pi\d?$/, "p").replace(/^(mi|nb|pc|pr)$/, "m").replace(/^q$/, "q1").replace(/^li\d?$/, "q1").replace(/^(qr|qc|qm\d?|qa)$/, "q1"));
      const t = cleanInline(rest, ch.notes);
      if (t.trim()) addText(t);
      continue;
    }
    unknown.set(tag, (unknown.get(tag) ?? 0) + 1);
  }

  // tidy: trim segments, drop empty ones, drop empty blocks
  for (const c of chapters) {
    c.blocks = c.blocks
      .map((b) => (b.s ? { ...b, s: b.s.map((x) => ({ v: x.v, t: x.t.replace(/\s+/g, " ") })).filter((x) => x.t.trim() !== "" || x.v > 0) } : b))
      .filter((b) => !b.s || b.s.length > 0);
    for (const b of c.blocks) if (b.s) b.s = b.s.map((x, i, a) => ({ v: x.v, t: i === a.length - 1 ? x.t.trimEnd() : x.t }));
    if (!c.notes.length) delete c.notes;
  }
  return { meta, chapters };
}
