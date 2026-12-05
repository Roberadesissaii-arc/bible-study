// Media in an S3-compatible bucket (Cloudflare R2 in production, MinIO in tests) instead of Supabase Storage (audit F02).
// Chosen with MEDIA_STORE=s3 plus S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY (S3_REGION: "auto" for
// R2). Same six operations as the Supabase bucket, so routes, holds and the players don't change. No SDK: requests are
// signed with AWS Signature Version 4 using node:crypto. The bucket stays private: the server streams through presigned
// addresses that live 60 minutes and never reach the browser (server/stream.ts).
import { createHash, createHmac } from "node:crypto";

type Env = Record<string, string | undefined>;
export interface MediaStore {
  get(path: string): Promise<Buffer | null>;
  put(path: string, data: Buffer | string, contentType: string): Promise<void>;
  signedUrl(path: string, seconds: number): Promise<string | null>;
  remove(paths: string[]): Promise<void>;
  has(path: string): Promise<boolean>;
  list(dir: string): Promise<string[]>;
}
export interface S3Config { endpoint: string; bucket: string; accessKeyId: string; secretAccessKey: string; region: string }

const sha256 = (d: string | Buffer) => createHash("sha256").update(d).digest("hex");
const hmac = (k: string | Buffer, d: string) => createHmac("sha256", k).update(d).digest();
/** RFC 3986 encoding as SigV4 wants it ('/' kept in paths). */
export const enc = (s: string, keepSlash = false) =>
  encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()).replace(keepSlash ? /%2F/g : /$^/, "/");
const stamp = (d: Date) => d.toISOString().replace(/[:-]|\.\d{3}/g, "");
function signingKey(secret: string, day: string, region: string) {
  return hmac(hmac(hmac(hmac("AWS4" + secret, day), region), "s3"), "aws4_request");
}
function canonicalQuery(q: Record<string, string>) {
  return Object.keys(q).sort().map((k) => `${enc(k)}=${enc(q[k])}`).join("&");
}

/** Signature for a request with the signature in the Authorization header. */
export function signHeaders(c: S3Config, method: string, path: string, query: Record<string, string>, headers: Record<string, string>, payloadHash: string, now = new Date()) {
  const u = new URL(c.endpoint);
  const amz = stamp(now), day = amz.slice(0, 8), scope = `${day}/${c.region}/s3/aws4_request`;
  const h: Record<string, string> = { ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v.trim()])), host: u.host, "x-amz-content-sha256": payloadHash, "x-amz-date": amz };
  const names = Object.keys(h).sort();
  const canonical = [method, path, canonicalQuery(query), names.map((n) => `${n}:${h[n]}\n`).join(""), names.join(";"), payloadHash].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", amz, scope, sha256(canonical)].join("\n");
  const sig = createHmac("sha256", signingKey(c.secretAccessKey, day, c.region)).update(toSign).digest("hex");
  return { ...h, authorization: `AWS4-HMAC-SHA256 Credential=${c.accessKeyId}/${scope}, SignedHeaders=${names.join(";")}, Signature=${sig}` };
}

/** A presigned GET address (only the host header is signed, so a Range header may be added when fetching it). */
export function presign(c: S3Config, path: string, seconds: number, now = new Date()) {
  const u = new URL(c.endpoint);
  const amz = stamp(now), day = amz.slice(0, 8), scope = `${day}/${c.region}/s3/aws4_request`;
  const q: Record<string, string> = { "X-Amz-Algorithm": "AWS4-HMAC-SHA256", "X-Amz-Credential": `${c.accessKeyId}/${scope}`, "X-Amz-Date": amz, "X-Amz-Expires": String(seconds), "X-Amz-SignedHeaders": "host" };
  const canonical = ["GET", path, canonicalQuery(q), `host:${u.host}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", amz, scope, sha256(canonical)].join("\n");
  const sig = createHmac("sha256", signingKey(c.secretAccessKey, day, c.region)).update(toSign).digest("hex");
  return `${u.origin}${path}?${canonicalQuery(q)}&X-Amz-Signature=${sig}`;
}

const xml = (s: string) => s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[0-9a-f]+);/gi, (_m, e: string) =>
  e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ({ lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" } as Record<string, string>)[e.toLowerCase()]);

export interface S3Object { path: string; size: number; etag: string }
/** The bucket's six media operations, plus `stat` and `listAll` for the migration script (scripts/media-migrate.mts). */
export function s3Store(c: S3Config, fetchImpl: typeof fetch = (...a) => fetch(...a)): MediaStore & { stat(path: string): Promise<S3Object | null>; listAll(prefix?: string): Promise<S3Object[]> } {
  const keyPath = (key: string) => `/${enc(c.bucket)}/${enc(key, true)}`;
  const call = async (method: string, path: string, opt: { query?: Record<string, string>; headers?: Record<string, string>; body?: Buffer } = {}) => {
    const q = opt.query ?? {};
    const headers = signHeaders(c, method, path, q, opt.headers ?? {}, opt.body ? sha256(opt.body) : sha256(""));
    const qs = canonicalQuery(q);
    return fetchImpl(`${new URL(c.endpoint).origin}${path}${qs ? "?" + qs : ""}`, { method, headers, body: opt.body ? new Uint8Array(opt.body) : undefined, signal: AbortSignal.timeout(60_000) });
  };
  return {
    async get(path) {
      const r = await call("GET", keyPath(path));
      if (r.status === 404) { await r.body?.cancel().catch(() => {}); return null; }
      if (!r.ok) throw new Error(`media get ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    },
    async put(path, data, contentType) {
      const body = typeof data === "string" ? Buffer.from(data) : data;
      // a dropped connection must not lose something already paid for: try a few times
      for (let attempt = 0; ; attempt++) {
        const r = await call("PUT", keyPath(path), { body, headers: { "content-type": contentType, "cache-control": "max-age=31536000" } }).catch((e: Error) => e);
        if (!(r instanceof Error) && r.ok) { await r.body?.cancel().catch(() => {}); return; }
        if (!(r instanceof Error)) await r.body?.cancel().catch(() => {});
        if (attempt >= 3) throw r instanceof Error ? r : new Error(`media put ${r.status}`);
        await new Promise((ok) => setTimeout(ok, 1500 * 2 ** attempt));
      }
    },
    async signedUrl(path, seconds) { return presign(c, keyPath(path), Math.min(seconds, 7 * 24 * 3600)); },
    async remove(paths) {
      for (const p of paths) {
        const r = await call("DELETE", keyPath(p));
        await r.body?.cancel().catch(() => {});
        if (!r.ok && r.status !== 404) throw new Error(`media remove ${r.status}`);
      }
    },
    async has(path) {
      const r = await call("HEAD", keyPath(path));
      await r.body?.cancel().catch(() => {});
      if (r.status === 404) return false;
      if (!r.ok) throw new Error(`media head ${r.status}`);
      return true;
    },
    async stat(path) {
      const r = await call("HEAD", keyPath(path));
      await r.body?.cancel().catch(() => {});
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`media head ${r.status}`);
      return { path, size: Number(r.headers.get("content-length") ?? -1), etag: (r.headers.get("etag") ?? "").replace(/"/g, "") };
    },
    async listAll(prefix = "") {
      // every object under `prefix`, at any depth
      const out: S3Object[] = [];
      let token = "";
      for (;;) {
        const r = await call("GET", `/${enc(c.bucket)}`, { query: { "list-type": "2", ...(prefix ? { prefix } : {}), "max-keys": "1000", ...(token ? { "continuation-token": token } : {}) } });
        if (!r.ok) throw new Error(`media list ${r.status}`);
        const body = await r.text();
        for (const m of body.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
          const tag = (t: string) => xml(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`).exec(m[1])?.[1] ?? "");
          out.push({ path: tag("Key"), size: Number(tag("Size")), etag: tag("ETag").replace(/"/g, "") });
        }
        token = /<IsTruncated>true<\/IsTruncated>/.test(body) ? xml(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/.exec(body)?.[1] ?? "") : "";
        if (!token) return out;
      }
    },
    async list(dir) {
      // the files directly in `dir` (like the Supabase bucket's list), every page of them
      const prefix = dir.replace(/\/+$/, "") + "/", names: string[] = [];
      let token = "";
      for (;;) {
        const r = await call("GET", `/${enc(c.bucket)}`, { query: { "list-type": "2", prefix, delimiter: "/", "max-keys": "1000", ...(token ? { "continuation-token": token } : {}) } });
        if (!r.ok) throw new Error(`media list ${r.status}`);
        const body = await r.text();
        for (const m of body.matchAll(/<Key>([\s\S]*?)<\/Key>/g)) names.push(xml(m[1]).slice(prefix.length));
        token = /<IsTruncated>true<\/IsTruncated>/.test(body) ? xml(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/.exec(body)?.[1] ?? "") : "";
        if (!token) return names;
      }
    },
  };
}

/** The S3 settings, when MEDIA_STORE=s3. Throws when it is asked for but incomplete, so media never silently goes to
 *  the other store. Returns null when MEDIA_STORE is unset or "supabase". */
export function s3ConfigFrom(env: Env): S3Config | null {
  const mode = (env.MEDIA_STORE ?? "").trim().toLowerCase();
  if (!mode || mode === "supabase") return null;
  if (mode !== "s3") throw new Error(`MEDIA_STORE must be "s3" or "supabase", not "${mode}"`);
  const need = ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"].filter((k) => !env[k]);
  if (need.length) throw new Error(`MEDIA_STORE=s3 needs ${need.join(", ")}`);
  const endpoint = env.S3_ENDPOINT!.replace(/\/+$/, "");
  if (!/^https:\/\//.test(endpoint) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(endpoint)) throw new Error("S3_ENDPOINT must be https (or a local test address)");
  return { endpoint, bucket: env.S3_BUCKET!, accessKeyId: env.S3_ACCESS_KEY_ID!, secretAccessKey: env.S3_SECRET_ACCESS_KEY!, region: env.S3_REGION || "auto" };
}
