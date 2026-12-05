import { describe, expect, it } from "vitest";
import { enc, presign, s3ConfigFrom, s3Store, signHeaders, type S3Config } from "../server/s3-store";

// AWS's own published SigV4 examples (S3 docs, "Signature Calculations for the Authorization Header" and
// "Query String Authentication"): the same keys, date and requests must give the same signatures.
const AWS: S3Config = { endpoint: "https://examplebucket.s3.amazonaws.com", bucket: "examplebucket", accessKeyId: "AKIAIOSFODNN7EXAMPLE", secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY", region: "us-east-1" };
const DAY = new Date("2013-05-24T00:00:00Z");
const EMPTY = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

describe("SigV4 signing", () => {
  it("signs a GET with a Range header like AWS's example", () => {
    const h = signHeaders(AWS, "GET", "/test.txt", {}, { Range: "bytes=0-9" }, EMPTY, DAY);
    expect(h.authorization).toBe("AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41");
  });
  it("presigns a GET like AWS's example", () => {
    const url = presign(AWS, "/test.txt", 86400, DAY);
    expect(url).toContain("X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404");
    expect(url.startsWith("https://examplebucket.s3.amazonaws.com/test.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256&")).toBe(true);
  });
  it("encodes keys the way S3 expects", () => {
    expect(enc("cinema/JOB-1/v3/a b(1).mp3", true)).toBe("cinema/JOB-1/v3/a%20b%281%29.mp3");
    expect(enc("a/b")).toBe("a%2Fb");
  });
});

describe("store settings", () => {
  const full = { MEDIA_STORE: "s3", S3_ENDPOINT: "https://acct.r2.cloudflarestorage.com/", S3_BUCKET: "media", S3_ACCESS_KEY_ID: "id", S3_SECRET_ACCESS_KEY: "secret" };
  it("stays on Supabase unless asked", () => {
    expect(s3ConfigFrom({})).toBeNull();
    expect(s3ConfigFrom({ MEDIA_STORE: "supabase" })).toBeNull();
  });
  it("reads a complete S3 setting, region auto for R2", () => {
    expect(s3ConfigFrom(full)).toEqual({ endpoint: "https://acct.r2.cloudflarestorage.com", bucket: "media", accessKeyId: "id", secretAccessKey: "secret", region: "auto" });
  });
  it("refuses an incomplete or unsafe setting instead of falling back", () => {
    expect(() => s3ConfigFrom({ ...full, S3_SECRET_ACCESS_KEY: "" })).toThrow(/S3_SECRET_ACCESS_KEY/);
    expect(() => s3ConfigFrom({ ...full, MEDIA_STORE: "r3" })).toThrow();
    expect(() => s3ConfigFrom({ ...full, S3_ENDPOINT: "http://example.com" })).toThrow(/https/);
    expect(s3ConfigFrom({ ...full, S3_ENDPOINT: "http://127.0.0.1:9000" })?.endpoint).toBe("http://127.0.0.1:9000");
  });
});

describe("store operations (stand-in fetch)", () => {
  const cfg: S3Config = { endpoint: "http://127.0.0.1:9000", bucket: "media", accessKeyId: "id", secretAccessKey: "secret", region: "auto" };
  const calls: { method: string; url: string }[] = [];
  const fake = (handler: (method: string, url: URL) => Response) => (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input)); calls.push({ method: init?.method ?? "GET", url: url.toString() });
    return handler(init?.method ?? "GET", url);
  }) as typeof fetch;

  it("get answers null for a missing file and the bytes for a present one", async () => {
    const s = s3Store(cfg, fake((_m, u) => u.pathname.endsWith("/no.mp3") ? new Response("", { status: 404 }) : new Response("abc")));
    expect(await s.get("drama/no.mp3")).toBeNull();
    expect((await s.get("drama/yes.mp3"))?.toString()).toBe("abc");
  });
  it("has uses HEAD; a server error is an error, not 'missing'", async () => {
    const s = s3Store(cfg, fake((_m, u) => new Response(null, { status: u.pathname.endsWith("a") ? 200 : u.pathname.endsWith("b") ? 404 : 500 })));
    expect(await s.has("x/a")).toBe(true);
    expect(await s.has("x/b")).toBe(false);
    await expect(s.has("x/c")).rejects.toThrow(/500/);
  });
  it("list follows continuation pages and returns names inside the folder", async () => {
    calls.length = 0;
    const page = (keys: string[], next?: string) => `<ListBucketResult>${keys.map((k) => `<Contents><Key>${k}</Key></Contents>`).join("")}<IsTruncated>${next ? "true" : "false"}</IsTruncated>${next ? `<NextContinuationToken>${next}</NextContinuationToken>` : ""}</ListBucketResult>`;
    const s = s3Store(cfg, fake((_m, u) => new Response(u.searchParams.get("continuation-token") === "t/2" ? page(["voice/c.mp3"]) : page(["voice/a.mp3", "voice/b&amp;c.mp3"], "t/2"))));
    expect(await s.list("voice")).toEqual(["a.mp3", "b&c.mp3", "c.mp3"]);
    expect(calls.map((c) => new URL(c.url).searchParams.get("prefix"))).toEqual(["voice/", "voice/"]);
  });
  it("listAll decodes ETags whichever way the server escapes the quotes", async () => {
    const body = `<ListBucketResult><Contents><Key>a/b.mp3</Key><Size>3</Size><ETag>&#34;abc&#34;</ETag></Contents><Contents><Key>a/c&#x26;d.mp3</Key><Size>4</Size><ETag>&quot;def&quot;</ETag></Contents><IsTruncated>false</IsTruncated></ListBucketResult>`;
    const s = s3Store(cfg, fake(() => new Response(body)));
    expect(await s.listAll()).toEqual([{ path: "a/b.mp3", size: 3, etag: "abc" }, { path: "a/c&d.mp3", size: 4, etag: "def" }]);
  });
  it("remove deletes each file and ignores ones already gone", async () => {
    calls.length = 0;
    const s = s3Store(cfg, fake(() => new Response(null, { status: 404 })));
    await s.remove(["voice/a.mp3", "voice/b.mp3"]);
    expect(calls.map((c) => c.method)).toEqual(["DELETE", "DELETE"]);
  });
  it("signed addresses are presigned GETs on the bucket path, capped at 7 days", async () => {
    const s = s3Store(cfg, fake(() => new Response("")));
    const u = new URL((await s.signedUrl("cinema/JOB-1/v3/JOB-1.mp3", 3600))!);
    expect(u.pathname).toBe("/media/cinema/JOB-1/v3/JOB-1.mp3");
    expect(u.searchParams.get("X-Amz-Expires")).toBe("3600");
    expect(new URL((await s.signedUrl("a", 30 * 86400))!).searchParams.get("X-Amz-Expires")).toBe(String(7 * 86400));
  });
});
