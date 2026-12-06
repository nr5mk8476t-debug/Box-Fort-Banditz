// RB1: the prototype yard photographed in-engine (a posed scene, day and night), with what it costs to draw.
// Usage: vite preview of rebuild/ on 4183, then: OUT_DIR=screenshots/rb1 node tests/rb-shots.mjs
// CAMS=0,1 limits the cameras. The test box renders in software: frame times are relative only;
// meshes, draws and triangles are exact.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.RB_URL ?? "http://localhost:4183";
const OUT = process.env.OUT_DIR ?? "test-output/rb-shots";
const ALL = ["yard", "bandits", "street", "block", "map", "lane", "screwloose", "screwlooseIn", "screwlooseTop", "plugpray", "plugprayIn", "plugprayTop", "spinsin", "spinsinIn", "spinsinTop", "tickedoff", "tickedoffIn", "tickedoffTop", "poses"];
const cams = (process.env.CAMS ?? ALL.join(",")).split(",");
/** night as well for these (the rest are day only) */
const NIGHT = new Set(["yard", "street", "tickedoffIn"]);
fs.mkdirSync(OUT, { recursive: true });

const exe = process.env.PW_CHROME || (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

const costs = {};
for (const cam of cams) {
  for (const night of NIGHT.has(cam) ? [0, 1] : [0]) {
    const top = /Top$|^map$|^block$/.test(cam);
    await page.goto(`${BASE}/?shot=1&freeze=1&night=${night}&cam=${cam}&hud=${cam === "yard" || cam === "street" ? 1 : 0}${process.env.EXTRA ?? ""}`);
    await page.waitForFunction(() => window.__rb && window.__rb.perf().draws > 0);
    await page.waitForTimeout(top ? 2200 : 1600);
    const file = path.join(OUT, `${cam}-${night ? "night" : "day"}.png`);
    await page.screenshot({ path: file });
    if (cam === "yard" || cam === "street" || cam === "block") {
      await page.waitForTimeout(2500);
      const p = await page.evaluate(() => window.__rb.perf());
      costs[`${cam}-${night ? "night" : "day"}`] = { draws: p.draws, meshes: p.meshes, triangles: p.triangles, mapTris: p.yardTris, banditTris: p.charTris, textures: p.textures, textureMB: +p.textureMB.toFixed(2), geometries: p.geometries, lootModels: p.lootModels, assetLoadMs: +p.assetLoadMs.toFixed(1), buildMs: +p.buildMs.toFixed(1), p50: +p.p50.toFixed(1), p99: +p.p99.toFixed(1), jsMs: +p.jsMs.toFixed(2) };
    }
    console.log("shot", file);
  }
}
fs.writeFileSync(path.join(OUT, "draw-costs.json"), JSON.stringify(costs, null, 2) + "\n");
console.table(costs);
if (errors.length) { console.log("PAGE ERRORS:\n" + errors.join("\n")); process.exitCode = 1; }
await browser.close();
