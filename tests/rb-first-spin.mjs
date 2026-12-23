// RB26.2: the hitch when you first look round. Starts a solo match and turns on the spot twice, timing every frame: the
// first turn meets everything for the first time, the second has seen it all. (Software renderer: compare turn 1 with turn 2.)
import { chromium } from "playwright";
const BASE = process.env.BASE ?? "http://localhost:4183";
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage();
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&rounds=0&hour=12&name=Blake${process.env.COLD ? "&warm=0" : ""}`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
if (!process.env.COLD) await page.waitForFunction(() => window.__rb.warmed?.() !== false, null, { timeout: 60000 });
const turn = () => page.evaluate(() => { const t = []; for (let i = 0; i < 72; i++) { const y = (i / 72) * Math.PI * 2; window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0 }); const a = performance.now(); window.__rb.advance(1); t.push(performance.now() - a); } t.sort((x, y) => x - y); return { total: Math.round(t.reduce((p, c) => p + c, 0)), median: +t[36].toFixed(1), worst: t.slice(-5).reverse().map((v) => Math.round(v)) }; });
const first = await page.evaluate(() => { const a = performance.now(); window.__rb.advance(1); return Math.round(performance.now() - a); });
console.log("first frame", first, "ms"); console.log("turn 1", JSON.stringify(await turn())); console.log("turn 2", JSON.stringify(await turn()));
console.log("heap", await page.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1048576)), "MB");
await b.close();
