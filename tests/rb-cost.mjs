// What a view costs, mesh by mesh (RB22.1). Usage: node tests/rb-cost.mjs [roundabout|x,y,z,tx,ty,tz,fov]   (preview on 4183)
import { chromium } from "playwright";
const BASE = process.env.BASE ?? "http://localhost:4183", VIEW = process.argv[2] ?? "roundabout";
const cam = VIEW === "roundabout" ? [58, 46, -66, 0, 0, 0, 58] : VIEW.split(",").map(Number);
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=0&name=Blake${process.env.EXTRA ?? ""}`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
await page.evaluate(() => window.__rb.advance(20));
if (process.env.STASH) { await page.evaluate((n) => { for (let i = 0; i < 4; i++) window.__rb.stashGive(i, n); window.__rb.advance(30); }, Number(process.env.STASH)); }
await page.evaluate((c) => window.__rb.spectate(c), cam); await page.evaluate(() => window.__rb.advance(6));
const p = await page.evaluate(() => window.__rb.perf()), ms = await page.evaluate(() => window.__rb.meshes());
const by = new Map(); for (const m of ms) { const k = m.name.replace(/[:#].*/, (x) => (x.startsWith(":") ? ":*" : x)); const e = by.get(k) ?? { tris: 0, n: 0, meshes: 0 }; e.tris += m.tris; e.n += m.n; e.meshes++; by.set(k, e); }
console.log(`${VIEW}: ${p.draws} draws, ${p.triangles} triangles`);
console.log("most draws: " + [...by].sort((a, b) => b[1].meshes - a[1].meshes).slice(0, 8).map(([k, e]) => `${k} ${e.meshes}`).join(", "));
for (const [k, e] of [...by].sort((a, b) => b[1].tris - a[1].tris).slice(0, 22)) console.log(k.padEnd(26) + String(e.tris).padStart(9) + String(e.meshes).padStart(5) + " meshes" + String(e.n).padStart(6) + " inst");
await browser.close();
