import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Append client debug payloads to workspace NDJSON (Cursor debug session). */
function debugAgentIngestPlugin() {
  return {
    name: "debug-agent-ingest",
    configureServer(server) {
      server.middlewares.use("/__debug_agent_ingest", (req, res, next) => {
        if (req.method !== "POST") return next();
        const chunks = [];
        req.on("data", (c) => chunks.push(c));
        req.on("end", () => {
          try {
            const raw = Buffer.concat(chunks).toString("utf8").trim();
            if (!raw) {
              res.statusCode = 204;
              res.end();
              return;
            }
            const logPath = path.join(__dirname, "debug-3fbb47.log");
            fs.appendFileSync(logPath, `${raw}\n`, "utf8");
          } catch (e) {
            console.error("[debug-agent-ingest]", e);
          }
          res.statusCode = 204;
          res.end();
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), debugAgentIngestPlugin()],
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
