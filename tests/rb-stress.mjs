// RB27.1: runs the game's own stress test (?benchmark=1) to the end and saves its report. Usage: node tests/rb-stress.mjs <out.json> [extra query]
// This box draws in software: compare two runs from the SAME box, never with a real graphics card.
import { chromium } from "playwright"; import { writeFileSync } from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:4183", b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-precise-memory-info"] });
const ctx = await b.newContext({ viewport: { width: 480, height: 270 } }), page = await ctx.newPage(), bad = []; page.on("pageerror", (e) => bad.push(String(e)));
await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
await page.goto(`${BASE}/?map=city&benchmark=1${process.argv[3] ?? ""}`); await page.click("#run241", { timeout: 90000 });
if (process.env.SHOTS) for (const [i, at] of (process.env.SHOTAT ?? "124.6,129.6,134.6,139.6").split(",").map(Number).entries()) { await page.waitForFunction((t) => (document.getElementById("bar241")?.value ?? 0) > t, at, { timeout: 200000 }); await page.screenshot({ path: `${process.env.SHOTS}-${i}.png` }); }
await page.waitForSelector("#copy241", { timeout: 260000 }); await page.click("#copy241"); await page.waitForTimeout(500);
const text = await page.evaluate(() => navigator.clipboard.readText()); const json = JSON.parse(text.slice(text.indexOf("{"))); writeFileSync(process.argv[2], JSON.stringify(json, null, 1)); await page.screenshot({ path: process.argv[2].replace(".json", ".png"), fullPage: true });
const o = json.overall; console.log(json.game, json.valid ? "VALID" : "INVALID " + json.issues, "| fps", o.fps.toFixed(1), "1% low", o.low1.toFixed(1), "p99 ms", o.p99.toFixed(0), "worst", o.worstMs.toFixed(0), "| calls", o.calls.peak, "tris", o.triangles.peak, "| heap peak", o.heapMiB.peak.toFixed(0), "| host tick ms", o.meanHostTickMs.toFixed(2)); console.log(json.observations.join("\n")); if (bad.length) console.log("ERRORS", bad.slice(0, 3)); await b.close();
