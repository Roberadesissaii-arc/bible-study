// Phone notifications (web push) for Bible Study: shows a message the send command (scripts/push.mts) sent, and
// opens the page it points to when tapped. Loaded by sw.js in the published app (importScripts), and registered on
// its own by the dev server (src/main.tsx), so notifications can be tried on http://localhost without the offline cache.
self.addEventListener("push", (event) => {
  let m = {};
  try { m = event.data ? event.data.json() : {}; } catch { m = { body: event.data ? event.data.text() : "" }; }
  const url = typeof m.url === "string" && m.url.startsWith("/") ? m.url : "/";
  event.waitUntil(self.registration.showNotification(m.title || "Bible Study", {
    body: m.body || "", tag: m.tag || undefined, icon: "/icons/icon-192.png", badge: "/icons/badge-96.png", data: { url },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const win = wins.find((w) => new URL(w.url).origin === self.location.origin);
    if (win) { await win.focus(); if ("navigate" in win) await win.navigate(url).catch(() => {}); return; }
    await self.clients.openWindow(url);
  })());
});
