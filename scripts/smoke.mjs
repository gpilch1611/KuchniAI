import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";

const PORT = 4173;
const HOST = "127.0.0.1";

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: "inherit", shell: true, ...opts });
    p.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(" ")} -> ${code}`))
    );
    p.on("error", reject);
  });
}

async function main() {
  await run("npm", ["run", "build"]);

  const preview = spawn("npm", ["run", "preview", "--", "--host", HOST, "--port", String(PORT)], {
    stdio: "inherit",
    shell: true,
  });

  try {
    await wait(2500);
    const res = await fetch(`http://${HOST}:${PORT}`);
    const html = await res.text();
    const contentType = res.headers.get("content-type") || "";
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (!contentType.toLowerCase().includes("text/html")) {
      throw new Error(`Unexpected content-type: ${contentType || "<missing>"}`);
    }
    if (!html.includes("<title>KuchniAI</title>")) throw new Error("Unexpected HTML title");
    if (!html.includes('id="root"')) throw new Error("Missing root mount point");
    if (!/<script\b[^>]*\bsrc="\/assets\/[^"]+\.js"/i.test(html)) {
      throw new Error("Missing JS asset reference in HTML");
    }
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (!bodyMatch) throw new Error("Missing body element");
    if (bodyMatch[1].trim().length === 0) throw new Error("Body is unexpectedly empty");
    console.log("Smoke OK: build + preview + robust HTML checks");
  } finally {
    preview.kill();
  }
}

main().catch((err) => {
  console.error("Smoke FAIL:", err.message);
  process.exit(1);
});
