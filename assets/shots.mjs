// Screenshots of the viewer. Start `npx vite preview --port 4180` in assets/viewer first.
//   node assets/shots.mjs <out dir> [look,look] [view,view]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs";
const out = process.argv[2] || "shots";
const looks = (process.argv[3] || "toy,card,comic").split(",");
const views = (process.argv[4] || "wide,bandit,duck,fort").split(",");
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: Number(process.env.DSF || 1) });
p.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text()); });
p.on("pageerror", (e) => console.log("pageerror:", e.message));
for (const look of looks) for (const view of views) for (const night of [0, 1]) {
  if (night && view !== "wide" && !process.env.ALL_NIGHT) continue;
  await p.goto(`http://localhost:4180/?look=${look}&view=${view}&night=${night}&shot=1&team=${process.env.TEAM ?? 1}`);
  await p.waitForFunction("window.__ready === true", null, { timeout: 30000 });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/${look}-${view}${night ? "-night" : ""}${process.env.TEAM ? "-team" + process.env.TEAM : ""}.png` });
}
await b.close();
