import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";
import { fileURLToPath } from "node:url";
import { guideApi } from "./server/guide-api";
import { listenFiles } from "./server/listen-plugin";
import { devGuard } from "./server/dev-guard";

export default defineConfig(({ mode, command }) => {
  // server-only secrets (no VITE_ prefix, so they are never bundled into the page)
  const env = loadEnv(mode, process.cwd(), "");
  // tests and the e2e build never touch the cloud; the dev server never touches PRODUCTION unless told to (F23)
  const guard = devGuard(env, mode, command);
  if (guard.note) console.warn(guard.note);
  return {
    // `npm run dev:https` (mode "https"): the same app over https with a self-signed certificate, for phones on the
    // Wi-Fi, because a browser only lets a secure page cast to a Chromecast (Huddle on the TV)
    plugins: [react(), listenFiles(), guideApi(guard.serverEnv), ...(mode === "https" ? [basicSsl({ name: "bible-study-dev" })] : [])],
    // the per-chapter listening files are fetched as /listen/…?v=<this build>, so a new deploy is never hidden by a cache
    // __CLOUD_OFF__: the page keeps everything on the device (see src/lib/supabase.ts)
    define: { __LISTEN_VERSION__: JSON.stringify(Date.now().toString(36)), __CLOUD_OFF__: JSON.stringify(!guard.cloud) },
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    test: { environment: "jsdom", include: ["tests/**/*.test.ts"] },
  };
});
