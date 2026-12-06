// One or more loot items, close up, from two sides. Needs the viewer's DEV server: `npx vite --port 4181` in assets/viewer.
//   node assets/shot-item.mjs <out dir> <item id> [<item id> ...]     -> <out dir>/<id>.png (two views side by side)
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const [out, ...ids] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 560, height: 460 } });
p.on("pageerror", (e) => console.log("pageerror:", e.message));
for (const id of ids) {
  const shots = [];
  for (const turn of [0, 1]) {
    await p.goto(`http://localhost:${process.env.PORT || 4181}/?scene=loot&shot=1&item=${id}&turn=${turn}&t=${Date.now()}`);
    await p.waitForFunction("window.__ready === true", null, { timeout: 30000 });
    await p.waitForTimeout(700);
    shots.push((await p.screenshot()).toString("base64"));
  }
  await p.setViewportSize({ width: 1124, height: 460 });
  await p.setContent(`<body style="margin:0;display:flex;gap:4px;background:#111">${shots.map((s) => `<img src="data:image/png;base64,${s}">`).join("")}</body>`);
  await p.screenshot({ path: path.join(out, id + ".png") });
  await p.setViewportSize({ width: 560, height: 460 });
}
await b.close();
