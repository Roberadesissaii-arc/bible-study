// Bible Study service worker: caches the app shell so the installed app starts fast.
// It NEVER caches /api/* (the Study Guide, accounts, Scripture Audio, Bible Cinema) or any audio (*.mp3, range
// requests): those always go to the network. Pictures are left to the browser's ordinary HTTP cache.
// The page itself is network-first (a new build shows at once); only when offline does the cached shell answer.
// It also shows phone notifications (push) and opens the page a notification points to.
// Bump VERSION to drop every old cache.
// v2: drops any v1 asset cache, which could hold an HTML page saved under a script's name (audit F02)
const VERSION = "v2";
const SHELL = `bs-shell-${VERSION}`;
const ASSETS = `bs-assets-${VERSION}`;
const MAX_ASSETS = 160;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    const res = await fetch("/", { cache: "no-cache" });
    if (res.ok) {
      const html = await res.clone().text();
      await cache.put("/", res);
      // the hashed scripts, styles and fonts the shell names (immutable: their name changes with their content)
      const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
      const assets = await caches.open(ASSETS);
      for (const f of new Set(files)) {
        const r = await fetch(f, { cache: "no-cache" }).catch(() => null);
        if (r && cacheableAsset(f, r)) await assets.put(f, r);
      }
    }
    await cache.addAll(["/manifest.webmanifest", "/favicon.svg", "/icons/icon-192.png"]).catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith("bs-") && key !== SHELL && key !== ASSETS) await caches.delete(key);
    await self.clients.claim();
  })());
});

/** only real scripts, styles, fonts and pictures are kept: never an HTML page or an error answered for a missing file */
function cacheableAsset(path, res) {
  if (!res.ok || res.status !== 200 || res.type !== "basic") return false;
  const type = (res.headers.get("content-type") || "").toLowerCase();
  if (type.includes("text/html")) return false;
  if (path.endsWith(".js") || path.endsWith(".mjs")) return type.includes("javascript");
  if (path.endsWith(".css")) return type.includes("text/css");
  return type.startsWith("font/") || type.startsWith("image/") || type.startsWith("application/json") || type.startsWith("application/manifest+json") || type.startsWith("application/font");
}

const never = (url, req) =>
  url.pathname.startsWith("/api/") || /\.(mp3|m4a|wav|ogg|webm|mp4)$/i.test(url.pathname) ||
  req.headers.has("range") || req.destination === "audio" || req.destination === "video";

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || never(url, req)) return; // straight to the network, untouched

  if (req.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok && (res.headers.get("content-type") || "").includes("text/html")) {
          const copy = res.clone();
          event.waitUntil(caches.open(SHELL).then((c) => c.put("/", copy)));
        }
        return res;
      } catch {
        return (await caches.match("/", { cacheName: SHELL })) || Response.error();
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith((async () => {
      const cache = await caches.open(ASSETS);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (cacheableAsset(url.pathname, res)) {
        const copy = res.clone();
        event.waitUntil((async () => {
          await cache.put(req, copy);
          const keys = await cache.keys();
          for (const k of keys.slice(0, Math.max(0, keys.length - MAX_ASSETS))) await cache.delete(k);
        })());
      }
      return res;
    })());
  }
  // everything else (pictures, data files): the browser's own cache
});


// Phone notifications: the push and click handlers live in sw-push.js (the dev server registers that file alone).
importScripts("/sw-push.js");
