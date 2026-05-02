import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const filePath = path.join(root, "KuchniAI.jsx");
let lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);

const cuts = [
  { start1: 3520, end1: 4032 },
  { start1: 2028, end1: 2369 },
  { start1: 1940, end1: 2000 },
].sort((x, y) => y.start1 - x.start1);

for (const { start1, end1 } of cuts) {
  const a = start1 - 1;
  const count = end1 - start1 + 1;
  if (a < 0 || a + count > lines.length) {
    throw new Error(`Invalid range ${start1}-${end1} (file has ${lines.length} lines)`);
  }
  lines.splice(a, count);
}

fs.writeFileSync(filePath, lines.join("\n"), "utf8");
console.log("Wrote", filePath, "new line count", lines.length);
