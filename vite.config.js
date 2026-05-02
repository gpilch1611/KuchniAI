import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    // Jawny include (jak domyślny Vitest), żeby CI nie raportował „No test files found”.
    // Playwright: tests/e2e/*.spec.js — wyłączone poniżej (Vitest nie może ich uruchamiać).
    include: ["**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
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
    host: "localhost",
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
