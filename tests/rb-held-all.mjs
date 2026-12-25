// RB35.1: EVERYTHING you can hold, in your hands, in one sheet; and how much of each the gloves hide.
// Usage: node tests/rb-held-all.mjs <dir>   (preview on 4183; needs ffmpeg). JOBS=3 pages side by side; THINGS=a,b to look at a few; SIZE=400x225
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const OUT = process.argv[2] ?? "held-all", BASE = process.env.BASE ?? "http://localhost:4183", JOBS = Number(process.env.JOBS ?? 3), [w, h] = (process.env.SIZE ?? "400x225").split("x").map(Number); mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), report = {}, errors = [];
await Promise.all(Array.from({ length: JOBS }, async (_, j) => {
  const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage(); page.setDefaultTimeout(120000); page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("bfb.rb.settings.v1", JSON.stringify({ fov: 90, guide: 0, graphics: 0, sunlight: false })));
  await page.goto(`${BASE}/?solo&test=1&clock=manual&bots=0&hud=0&name=Blake&map=city&hour=11`); await page.waitForFunction(() => window.__rb?.status() === "live"); const ev = (f, a) => page.evaluate(f, a);
  await page.addStyleTag({ content: "#hud > *, #toasts, #crosshair { visibility: hidden !important }" });
  await ev(() => { __rb.advance(30); __rb.place(0, 19, 0); __rb.look(2.2, 1.1); __rb.give(0, "cement_mixer"); __rb.advance(40); });
  const all = process.env.THINGS?.split(",") ?? await ev(() => __rb.stocked()), mine = all.filter((_, i) => i % JOBS === j);
  for (const id of mine) { await ev((id) => { __rb.heldKind(id); __rb.look(2.2, 1.1); __rb.advance(26); }, id); await page.screenshot({ path: `${OUT}/${id}.png` }); report[id] = await ev(() => __rb.seenShare()); }
}));
const low = Object.entries(report).filter(([, r]) => r && r.seen < 0.75).sort((a, b) => a[1].seen - b[1].seen); writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));
console.log(`${Object.keys(report).length} things; under 75% in view: ${low.map(([k, r]) => `${k} ${(r.seen * 100).toFixed(0)}%`).join(", ") || "none"}`); console.log(errors.length ? "ERRORS " + errors.slice(0, 3).join(" | ") : "done"); await browser.close();
