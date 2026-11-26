// Makes an account an admin (it can open the usage dashboard at /admin and change plans).
//   npm run db:admin -- you@example.com
// The account must already exist (create it in the app first). Uses the server key from .env.local; prints no keys.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
const email = process.argv[2]?.trim().toLowerCase();
if (!email) { console.error("Usage: npm run db:admin -- you@example.com"); process.exit(1); }
const t = readFileSync(".env.local", "utf8"), g = (k) => (t.match(new RegExp(`^${k}=(.*)$`, "m")) ?? [])[1]?.trim() ?? "";
const db = createClient(g("SUPABASE_URL"), g("SUPABASE_SECRET_KEY"), { auth: { persistSession: false } });
const { data, error } = await db.from("profiles").update({ role: "admin", plan: "admin" }).ilike("email", email).select("id, email");
if (error) { console.error(error.message); process.exit(1); }
console.log(data.length ? `${data[0].email} is now an admin (Admin plan).` : `No account with the email ${email} yet — create it in the app first, then run this again.`);
