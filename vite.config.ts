import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { guideApi } from "./server/guide-api";

export default defineConfig(({ mode }) => {
  // server-only secrets (no VITE_ prefix, so they are never bundled into the page)
  const env = loadEnv(mode, process.cwd(), "");
  return {
    // tests and the e2e build never touch the cloud
    plugins: [react(), guideApi(mode === "test" || mode === "e2e" ? { ...env, VITE_CLOUD: "off" } : env)],
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    test: { environment: "jsdom", include: ["tests/**/*.test.ts"] },
  };
});
