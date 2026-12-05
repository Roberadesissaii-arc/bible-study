// The hosted server's storage and accounts, on Supabase (used by server/prod.ts when SUPABASE_URL and
// SUPABASE_SECRET_KEY are set). The secret key stays on the server; it bypasses row-level security, so
// this is the only code that writes usage counts and the server's own records.
//   made audio and pictures → the private `media` bucket
//   daily provider counters → public.server_records
//   each person's daily use → public.usage_daily, through public.increment_usage()
//   who is asking            → the person's Supabase access token (guest or Google)
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Limits, Runtime, UsageField } from "./runtime";
import { s3ConfigFrom, s3Store, type MediaStore } from "./s3-store";

/** when the plan can't be read, allow nothing (fail closed) */
const NONE: Limits = { plan: "none", daily: { guide: 0, voiceChars: 0, pictures: 0 }, perMinute: { guide: 0, voiceChars: 0, pictures: 0 } };
const limitCache = new Map<string, { value: Limits; until: number }>();

const COLUMN: Record<UsageField, string> = { guide: "guide", voiceChars: "voice_chars", pictures: "pictures" };

/** `env` decides where media lives: the Supabase `media` bucket (default), or an S3-compatible bucket such as
 *  Cloudflare R2 when MEDIA_STORE=s3 (server/s3-store.ts). Every caller passes its env, so the server and the upload
 *  scripts always use the same store. */
export function supabaseRuntime(url: string, serviceKey: string, env: Record<string, string | undefined> = {}): Runtime {
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const s3 = s3ConfigFrom(env);
  const toUsage = (r: Record<string, number> | null) => ({ guide: r?.guide ?? 0, voiceChars: r?.voice_chars ?? 0, pictures: r?.pictures ?? 0 });
  return {
    ...(s3 ? s3Store(s3) : supabaseMedia(db)),
    async record<T>(key: string) {
      const { data } = await db.from("server_records").select("value").eq("key", key).maybeSingle();
      return (data?.value as T) ?? null;
    },
    async saveRecord(key, value) {
      const { error } = await db.from("server_records").upsert({ key, value, at: new Date().toISOString() });
      if (error) throw error;
    },
    async who(authorization) {
      const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;
      if (!token) return null;
      const { data, error } = await db.auth.getUser(token);
      return error || !data.user ? null : { uid: data.user.id, guest: !!data.user.is_anonymous };
    },
    requireUser: true,
    async limits(uid) {
      const hit = limitCache.get(uid);
      if (hit && hit.until > Date.now()) return hit.value;
      const { data, error } = await db.rpc("limits_for", { p_user: uid });
      const p = (Array.isArray(data) ? data[0] : data) as Record<string, number | string> | null;
      const value: Limits = error || !p ? NONE : {
        plan: String(p.id),
        daily: { guide: Number(p.guide_daily), voiceChars: Number(p.voice_chars_daily), pictures: Number(p.pictures_daily) },
        perMinute: { guide: Number(p.guide_per_minute), voiceChars: Number(p.voice_per_minute), pictures: Number(p.pictures_per_minute) },
      };
      if (limitCache.size > 10_000) for (const [k, v] of limitCache) if (v.until <= Date.now()) limitCache.delete(k); // never grows without bound
      limitCache.set(uid, { value, until: Date.now() + 60_000 }); // plan changes apply within a minute
      return value;
    },
    async addUsage(uid, day, field, amount) {
      const { data, error } = await db.rpc("increment_usage", { p_user: uid, p_day: day, p_field: COLUMN[field], p_amount: amount });
      if (error) throw error;
      return toUsage(data as Record<string, number>);
    },
    async consume(uid, day, field, amount, limit) {
      const { data, error } = await db.rpc("consume_usage", { p_user: uid, p_day: day, p_field: COLUMN[field], p_amount: amount, p_limit: limit });
      if (error) throw error;
      return data === null || data === undefined ? null : Number(data);
    },
    async reserve(key, amount, limit) {
      const { data, error } = await db.rpc("budget_reserve", { p_key: key, p_amount: Math.ceil(amount), p_limit: Math.floor(limit) });
      if (error) throw error;
      return data === null || data === undefined ? null : Number(data);
    },
    async adjust(key, delta) {
      const { error } = await db.rpc("budget_adjust", { p_key: key, p_delta: Math.round(delta) });
      if (error) throw error;
    },
    async usage(uid, day) {
      const { data } = await db.from("usage_daily").select("guide, voice_chars, pictures").eq("user_id", uid).eq("day", day).maybeSingle();
      return toUsage(data as Record<string, number> | null);
    },
  };
}

/** The Supabase Storage `media` bucket (private). */
export function supabaseMedia(db: { storage: SupabaseClient["storage"] }): MediaStore {
  const media = () => db.storage.from("media");
  return {
    async get(path) {
      const { data, error } = await media().download(path);
      return error || !data ? null : Buffer.from(await data.arrayBuffer());
    },
    async put(path, data, contentType) {
      const body = typeof data === "string" ? Buffer.from(data) : data;
      // a dropped connection must not lose something already paid for: try a few times
      for (let attempt = 0; ; attempt++) {
        const r = await media().upload(path, body, { contentType, upsert: true, cacheControl: "31536000" }).catch((e: Error) => ({ error: e }));
        if (!r.error) return;
        if (attempt >= 3) throw r.error;
        await new Promise((ok) => setTimeout(ok, 1500 * 2 ** attempt));
      }
    },
    async signedUrl(path, seconds) {
      const { data, error } = await media().createSignedUrl(path, seconds);
      return error || !data?.signedUrl ? null : data.signedUrl;
    },
    async remove(paths) {
      for (let i = 0; i < paths.length; i += 500) { const { error } = await media().remove(paths.slice(i, i + 500)); if (error) throw error; }
    },
    async has(path) {
      const slash = path.lastIndexOf("/"), dir = path.slice(0, slash), name = path.slice(slash + 1);
      const { data } = await media().list(dir, { search: name, limit: 1 });
      return !!data?.some((f) => f.name === name);
    },
    async list(dir) {
      const names: string[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await media().list(dir, { limit: 1000, offset });
        if (error || !data?.length) break;
        names.push(...data.map((f) => f.name));
        if (data.length < 1000) break;
      }
      return names;
    },
  };
}
