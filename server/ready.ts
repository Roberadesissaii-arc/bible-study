// GET /api/ready — the deploy health check (render.yaml healthCheckPath). Unlike /api/health (which only reports which
// keys exist), this answers 503 when the hosted server can't do its job: Supabase not configured or not reachable.
// Paid features are optional: a missing key or a zero budget switches that feature off but keeps the site up.
import type { IncomingMessage, ServerResponse } from "node:http";
import { createClient } from "@supabase/supabase-js";
import { sendJson as json } from "./http";
import { budgetEnabled } from "./budget";

type Mw = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
let cache: { at: number; ok: boolean } | null = null;

export function mountReady(mount: (path: string, fn: Mw) => void, env: Record<string, string>) {
  mount("/api/ready", (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    void (async () => {
      const secret = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
      const configured = !!(env.SUPABASE_URL && secret);
      let database = false;
      if (configured) {
        if (cache && Date.now() - cache.at < 10_000) database = cache.ok;
        else {
          const db = createClient(env.SUPABASE_URL, secret!, { auth: { persistSession: false } });
          const r = await Promise.race([db.from("plans").select("id").limit(1), new Promise<{ error: Error }>((ok) => setTimeout(() => ok({ error: new Error("timeout") }), 4000))]);
          database = !("error" in r && r.error);
          cache = { at: Date.now(), ok: database };
        }
      }
      const ready = configured && database;
      res.setHeader("Cache-Control", "no-store");
      json(res, ready ? 200 : 503, {
        ready,
        checks: { supabaseConfigured: configured, database },
        features: {
          studyGuide: !!env.DEEPSEEK_API_KEY && budgetEnabled(env, "deepseek"),
          liveVoicesElevenLabs: !!(env.ELEVENLABS_LIVE_API_KEY || env.ELEVENLABS_API_KEY) && budgetEnabled(env, "eleven-live"),
          liveVoicesFish: !!(env.FISH_API_KEY && env.FISH_VOICE_ID) && budgetEnabled(env, "fish-live"),
          pictures: !!env.XAI_API_KEY && budgetEnabled(env, "xai"),
          sharedLimits: !!(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN),
        },
      });
    })().catch(() => json(res, 503, { ready: false }));
  });
}
