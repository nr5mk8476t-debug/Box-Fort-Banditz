// Screenshots of the loot: the line-up (day and night) and a sheet of every item close up.
// Start `npx vite preview --port 4180` in assets/viewer first.   node assets/shots-loot.mjs <out dir>
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const out = path.resolve(process.argv[2] || "shots");
fs.mkdirSync(out, { recursive: true });
const table = JSON.parse(fs.readFileSync(new URL("./viewer/public/models/loot/loot.json", import.meta.url)));
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on("pageerror", (e) => console.log("pageerror:", e.message));
const go = async (query, file, size) => {
  if (size) await p.setViewportSize(size);
  await p.goto(`http://localhost:4180/?scene=loot&shot=1${query}`);
  await p.waitForFunction("window.__ready === true", null, { timeout: 30000 });
  await p.waitForTimeout(900);
  await p.screenshot({ path: file });
};
await go("", `${out}/loot-lineup.png`);
await go("&night=1", `${out}/loot-lineup-night.png`);
const tmp = fs.mkdtempSync(path.join(out, ".items-"));
for (const id of Object.keys(table)) await go(`&item=${id}`, `${tmp}/${id}.png`, { width: 480, height: 400 });
fs.writeFileSync(`${tmp}/s.html`, `<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(4,480px);gap:4px">${
  Object.keys(table).map((id) => `<img src="${id}.png">`).join("")}</body>`);
await p.setViewportSize({ width: 4 * 480 + 12, height: 400 });
await p.goto(`file://${tmp}/s.html`);
await p.screenshot({ path: `${out}/loot-sheet.png`, fullPage: true });
fs.rmSync(tmp, { recursive: true });
await b.close();
