import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { guideApi } from "./server/guide-api";

export default defineConfig(({ mode }) => {
  // server-only secrets (no VITE_ prefix, so they are never bundled into the page)
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), guideApi(env)],
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    test: { environment: "jsdom", include: ["tests/**/*.test.ts"] },
  };
});
