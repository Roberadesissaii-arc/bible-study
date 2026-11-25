// Finds names of people (who have a page) inside Bible text, so the Reader can link them.
// A name is only linked where it clearly means that person:
//  • well-known names that always mean the same person are linked everywhere they appear;
//  • other names are linked only in books where that person’s own story is told (from their passages);
//  • a few names get explicit scopes (e.g. “Saul” is Paul in Acts; “Mary” is Jesus’ mother in the birth stories).
import { CHARACTERS, type Character } from "./characters";
import { getProfile } from "./profiles";
import type { Ref } from "@/lib/refs";

/** Extra spellings. The character’s own `name` is always used unless listed in NO_PLAIN. */
const ALIASES: Record<string, string[]> = {
  abraham: ["Abram"], sarah: ["Sarai"], peter: ["Peter", "Cephas"], "john-baptist": ["John the Baptizer", "John the Baptist"],
  gideon: ["Jerubbaal"],
};
/** Names that are too ambiguous on their own (only aliases/scopes are used). */
const NO_PLAIN = new Set(["jobs-wife", "john-baptist", "saul", "esau", "james", "john"]);
/** Unambiguous names linked in every book. */
const EVERYWHERE = new Set(["adam", "eve", "cain", "abel", "noah", "abraham", "sarah", "isaac", "jacob", "moses", "aaron", "elijah", "elisha", "isaiah", "david", "solomon", "samuel", "rahab", "gideon", "samson", "job", "paul", "peter", "john-baptist", "goliath", "balaam", "miriam", "hagar", "ishmael", "rebekah", "rachel", "leah", "bathsheba", "absalom", "boaz", "ruth", "naomi", "hannah", "esther", "daniel", "martha", "mary-magdalene", "matthew"]);
/** Explicit scopes "BOOK" or "BOOK a-b" (chapters) that replace the automatic ones. */
const SCOPES: Record<string, { name: string; where: string[] }[]> = {
  saul: [{ name: "Saul", where: ["1SA", "2SA", "1CH 8-12"] }],
  paul: [{ name: "Saul", where: ["ACT 7-13"] }],
  mary: [{ name: "Mary", where: ["MAT 1-2", "LUK 1-2", "ACT 1"] }],
  esau: [{ name: "Esau", where: ["GEN", "MAL 1", "ROM 9", "HEB 11-12", "OBA"] }],
  jonah: [{ name: "Jonah", where: ["JON", "2KI 14", "MAT 12", "MAT 16", "LUK 11"] }],
  lazarus: [{ name: "Lazarus", where: ["JHN 11-12"] }],
  philip: [{ name: "Philip", where: ["JHN", "MAT 10", "MRK 3", "LUK 6", "ACT 1"] }],
  judas: [{ name: "Judas Iscariot", where: ["MAT", "MRK", "LUK", "JHN", "ACT 1"] }],
  thaddaeus: [{ name: "Thaddaeus", where: ["MAT 10", "MRK 3"] }],
  joseph: [{ name: "Joseph", where: ["GEN 30-50", "EXO 1", "EXO 13", "JOS 24", "PSA 105", "ACT 7", "HEB 11"] }],
  judah: [{ name: "Judah", where: ["GEN 29-50"] }],
  dinah: [{ name: "Dinah", where: ["GEN"] }],
  tamar: [{ name: "Tamar", where: ["2SA 13-14"] }],
};
for (const id of ["reuben", "simeon", "levi", "dan", "naphtali", "gad", "asher", "issachar", "zebulun", "benjamin", "manasseh", "ephraim"]) {
  const n = CHARACTERS.find((c) => c.id === id)?.name;
  if (n) SCOPES[id] = [{ name: n, where: id === "manasseh" || id === "ephraim" ? ["GEN 41-50"] : ["GEN 29-50"] }];
}

interface Rule { name: string; id: string; where: string[] | "all" }
const refsOf = (c: Character): Ref[] => [...c.keyRefs.map((k) => k.ref), ...c.speaks.map((s) => s.ref), ...c.storyFrom, ...(getProfile(c.id)?.life.map((l) => l.ref) ?? [])];

let RULES: Rule[] | null = null;
function rules(): Rule[] {
  if (RULES) return RULES;
  const out: Rule[] = [];
  for (const c of CHARACTERS) {
    if (SCOPES[c.id]) { for (const s of SCOPES[c.id]) out.push({ name: s.name, id: c.id, where: s.where }); }
    const books = [...new Set(refsOf(c).map((r) => r.book))];
    const where = EVERYWHERE.has(c.id) ? "all" : books;
    const plain = c.name.replace(/^King /, "");
    const scoped = (n: string) => (SCOPES[c.id] ?? []).some((s) => s.name === n);
    const names = [...(NO_PLAIN.has(c.id) || scoped(plain) ? [] : [plain]), ...(ALIASES[c.id] ?? []).filter((n) => !scoped(n))];
    for (const name of names) out.push({ name, id: c.id, where: c.id === "saul" ? ["1SA", "2SA"] : where });
  }
  return (RULES = out.sort((a, b) => b.name.length - a.name.length));
}

const inScope = (where: Rule["where"], book: string, ch: number) => where === "all" || where.some((w) => {
  const [b, range] = w.split(" ");
  if (b !== book) return false;
  if (!range) return true;
  const [lo, hi] = range.split("-").map(Number);
  return ch >= lo && ch <= (hi || lo);
});

export interface NameMatcher { re: RegExp; idOf: Map<string, string> }
const cache = new Map<string, NameMatcher | null>();
/** A matcher for one chapter, or null when no names apply. */
export function namesFor(book: string, ch: number): NameMatcher | null {
  const key = `${book}.${ch}`;
  if (cache.has(key)) return cache.get(key)!;
  const idOf = new Map<string, string>();
  for (const r of rules()) if (!idOf.has(r.name) && inScope(r.where, book, ch)) idOf.set(r.name, r.id);
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = idOf.size ? { re: new RegExp(`(?<![\\p{L}])(${[...idOf.keys()].map(esc).join("|")})(?![\\p{L}])`, "gu"), idOf } : null;
  cache.set(key, m);
  return m;
}

/** Splits text into plain strings and name hits. */
export function splitNames(text: string, m: NameMatcher | null): (string | { name: string; id: string })[] {
  if (!m) return [text];
  const out: (string | { name: string; id: string })[] = [];
  let last = 0;
  for (const hit of text.matchAll(m.re)) {
    const i = hit.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    out.push({ name: hit[0], id: m.idOf.get(hit[0])! });
    last = i + hit[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
