import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";
import { fileURLToPath } from "node:url";
import { guideApi } from "./server/guide-api";
import { listenFiles } from "./server/listen-plugin";

export default defineConfig(({ mode }) => {
  // server-only secrets (no VITE_ prefix, so they are never bundled into the page)
  const env = loadEnv(mode, process.cwd(), "");
  return {
    // tests and the e2e build never touch the cloud
    // `npm run dev:https` (mode "https"): the same app over https with a self-signed certificate, for phones on the
    // Wi-Fi, because a browser only lets a secure page cast to a Chromecast (Huddle on the TV)
    plugins: [react(), listenFiles(), guideApi(mode === "test" || mode === "e2e" ? { ...env, VITE_CLOUD: "off" } : env), ...(mode === "https" ? [basicSsl({ name: "bible-study-dev" })] : [])],
    // the per-chapter listening files are fetched as /listen/…?v=<this build>, so a new deploy is never hidden by a cache
    define: { __LISTEN_VERSION__: JSON.stringify(Date.now().toString(36)) },
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    test: { environment: "jsdom", include: ["tests/**/*.test.ts"] },
  };
});
