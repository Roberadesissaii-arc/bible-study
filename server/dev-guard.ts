// Keeps the dev server (`npm run dev`, `vite preview`) away from the production Supabase project unless the owner
// asks for it in so many words (audit F23). The owner's .env.local holds production's keys for the scripts that
// publish audio; before this guard, simply starting the dev server synced test data into production and let any
// request from this computer use the owner's paid routes there.
//
//   - production URL (client or server) → the dev server runs "cloud off": the page saves on the device only, and the
//     /api routes get no Supabase URL or secret key, so nothing is read from or written to production;
//   - DEV_ALLOW_PRODUCTION=1 → the old behaviour, on purpose (a warning is printed);
//   - a staging or local Supabase project → used as configured.
// Builds (`vite build`) are not affected: the hosted server is meant to use production.

import { createHash } from "node:crypto";

/** SHA-256 of each production project ref (kept hashed so the repository doesn't name the project). More refs can be
 *  listed in PRODUCTION_SUPABASE_REF (comma-separated, plain). */
export const PRODUCTION_SUPABASE_REF_HASHES = ["5d638e6f7d5853b424ea1bd6fa5fecedcda25d847ba7396376b018d9cbc09ac8"];
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** Server-side variables that reach a Supabase project; removed when the dev server runs cloud off. */
const SUPABASE_SERVER_KEYS = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_DB_URL"];

/** The project ref of a hosted Supabase URL (https://<ref>.supabase.co), else null. */
export function supabaseRef(url: string | undefined): string | null {
  if (!url) return null;
  try { const h = new URL(url).hostname; return h.endsWith(".supabase.co") ? h.split(".")[0] : null; } catch { return null; }
}

export interface DevGuard {
  /** whether the page and the /api routes may use the configured Supabase project */
  cloud: boolean;
  /** whether that project is production */
  production: boolean;
  /** what the /api routes are given */
  serverEnv: Record<string, string>;
  /** printed once when the dev server starts */
  note: string | null;
}

export function devGuard(env: Record<string, string>, mode: string, command: "serve" | "build"): DevGuard {
  const refs = [env.VITE_SUPABASE_URL, env.SUPABASE_URL].map(supabaseRef);
  const extra = (env.PRODUCTION_SUPABASE_REF ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const production = refs.some((r) => !!r && (PRODUCTION_SUPABASE_REF_HASHES.includes(sha256(r)) || extra.includes(r)));
  const off = (note: string | null): DevGuard => {
    const serverEnv: Record<string, string> = { ...env, VITE_CLOUD: "off" };
    for (const k of SUPABASE_SERVER_KEYS) delete serverEnv[k];
    return { cloud: false, production, serverEnv, note };
  };
  // tests and the e2e build never touch the cloud
  if (mode === "test" || mode === "e2e") return off(null);
  if (command === "build") return { cloud: true, production, serverEnv: env, note: null };
  if (production && env.DEV_ALLOW_PRODUCTION !== "1")
    return off("[dev] .env.local points at the PRODUCTION Supabase project, so this dev server runs cloud off: nothing is synced, stored or deleted there. Use a staging project, or set DEV_ALLOW_PRODUCTION=1 to connect on purpose.");
  if (production) return { cloud: true, production, serverEnv: env, note: "[dev] DEV_ALLOW_PRODUCTION=1: this dev server reads and WRITES the production Supabase project." };
  return { cloud: true, production, serverEnv: env, note: null };
}
