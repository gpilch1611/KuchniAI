import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    // Playwright używa *.spec.js — bez wykluczenia Vitest je „widzi” i wywołuje test.describe() poza runnerem Playwright.
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "tests/e2e/**",
      "**/tests/e2e/**",
      ".claude/**",
      "**/.claude/**",
    ],
  },
  server: {
    port: 8080,
    host: "localhost"
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("@supabase")) return "supabase";
          if (id.includes("react")) return "react-vendor";
          return "vendor";
        },
      },
    },
  },
});
