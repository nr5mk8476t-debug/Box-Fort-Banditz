// (RB30) Match after match in one window: does anything pile up? Wins, REMATCH, ten times; memory after a forced clean-up, meshes, pictures, shaders, listeners' work, page elements.
// node tests/rb-again.mjs [times]    (the rebuild's preview on 4183)
import { chromium } from "playwright";
const N = Number(process.argv[2]) || 10, browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } }), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`${process.env.BASE ?? "http://localhost:4183"}/?map=city&test=1&solo=1&clock=manual&rounds=6&ready=1&bots=3`); await page.waitForFunction(() => window.__rb?.warmed(), null, { timeout: 120000 });
const cdp = await page.context().newCDPSession(page), rows = [];
for (let i = 0; i <= N; i++) {
  await page.evaluate(() => { __rb.skip(120); __rb.advance(4); });
  await cdp.send("HeapProfiler.collectGarbage"); const heap = (await cdp.send("Runtime.getHeapUsage")).usedSize / 1048576;
  rows.push(await page.evaluate((heap) => ({ heap: +heap.toFixed(1), meshes: __rb.made().geometries, pictures: __rb.made().textures, shaders: __rb.made().programs.length, elements: document.querySelectorAll("*").length }), heap));
  if (i === N) break;
  await page.evaluate(() => { __rb.fortSet(0, 5); __rb.cash(0, 26000); __rb.skip(5); __rb.advance(3); __rb.skipParty(); __rb.advance(2); });
  if (!(await page.evaluate(() => !document.getElementById("results").classList.contains("hidden")))) errors.push(`match ${i + 1}: no results`);
  await page.evaluate(() => { __rb.rematch(false); __rb.advance(3); });
}
console.table(rows); await page.waitForTimeout(1500);
const bar = await page.evaluate(() => { __rb.advance(2); const e = document.querySelector("#me-card .bar, #me-card [class*=bar]"), i = e?.querySelector("i,b,span"); return e && { bar: Math.round(e.getBoundingClientRect().width), full: i ? Math.round(i.getBoundingClientRect().width) : null, html: e.outerHTML.slice(0, 200), text: document.getElementById("me-card").textContent.slice(0, 80) }; }); console.log(JSON.stringify(bar));
const a = rows[2], z = rows[rows.length - 1], ok = !errors.length && z.heap - a.heap < 15 && z.meshes - a.meshes < 10 && z.pictures - a.pictures < 5 && z.elements - a.elements < 20;
console.log(errors.join("\n")); console.log(ok ? "AGAIN AND AGAIN: ALL OK" : "SOMETHING PILES UP"); await browser.close(); process.exit(ok ? 0 : 1);
