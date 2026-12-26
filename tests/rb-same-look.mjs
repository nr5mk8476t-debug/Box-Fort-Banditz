// RB27.1: does a change to how things are STORED change how they LOOK? The same fixed views from two builds, for comparing pixel by pixel.
// Usage: BASE=http://localhost:4183 node tests/rb-same-look.mjs <dir>   then: python3 -I tests/rb-same-look.py <dirA> <dirB>
import { chromium } from "playwright"; import { mkdirSync } from "node:fs"; import { join } from "node:path";
const OUT = process.argv[2], BASE = process.env.BASE ?? "http://localhost:4183"; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(), bad = []; page.on("pageerror", (e) => bad.push(String(e))); page.on("console", (m) => { if (m.type() === "error") bad.push(m.text().slice(0, 200)); });
await page.goto(`${BASE}/?solo&test=1&map=city&square=${process.env.SQUARE ?? 1}&fort=6&clock=manual&bots=0&rounds=0&hour=${process.env.HOUR ?? 10}&night=${process.env.HOUR > 20 ? 1 : 0}&name=B`);
await page.waitForFunction(() => window.__rb?.status() === "live" && window.__rb.warmed(), null, { timeout: 160000 });
await page.addStyleTag({ content: "#hud,#perf,#banner,#label,#clock,#hint{display:none!important}" });
const S = { rivet: [], bass: [], bowl: [], bearly: [] }, views = [["square", [0, 40, -58, 0, 2, -2, 60]], ["plan", [0, 92, 0, 0, 0, 0, 58]], ["street", [45, 5.6, -2.5, 95, 2, 3, 56]]];
for (const id of Object.keys(S)) { const s = await page.evaluate((id) => window.__rb.shopSite(id), id), at = (u, v) => [s.x0 + s.ux * u + s.vx * v, s.z0 + s.uz * u + s.vz * v]; const [ax, az] = at(3, 1.2), [bx, bz] = at(8, 9), [cx, cz] = at(6, -9), [dx, dz] = at(6, 4); views.push([id + "-in", [ax, 1.7, az, bx, 1.2, bz, 75]], [id + "-front", [cx, 2, cz, dx, 1.8, dz, 65]]); }
for (let i = 0; i < 12; i++) { await page.evaluate(() => window.__rb.advance(30)); await page.waitForTimeout(60); } // (the four forts go up a few thousandths of a second at a time, and wobble for a second when they land)
if (process.env.VIEWS) views.splice(0, views.length, ...views.filter(([n]) => process.env.VIEWS.split(",").includes(n)));
for (const [n, c] of views) { await page.evaluate((c) => { window.__rb.spectate(c); }, c); await page.evaluate(() => window.__rb.advance(1)); await page.screenshot({ path: join(OUT, n + ".png") }); }
console.log(views.length, "views", bad.length ? "ERRORS " + [...new Set(bad)].slice(0, 4).join(" | ") : "no errors"); await b.close();
