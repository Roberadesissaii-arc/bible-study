import { readFileSync } from "node:fs";
import { join } from "node:path";
import { seedBook, type BookData } from "@/lib/corpus";
import books from "@/data/books.json";

const root = join(__dirname, "..");
export const loadFromDisk = (id: string): BookData => JSON.parse(readFileSync(join(root, "public", "data", "web", `${id}.json`), "utf8"));
export function seedAll() { for (const b of books) seedBook(b.id, loadFromDisk(b.id)); }
