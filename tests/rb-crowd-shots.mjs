// RB17: the pedestrians' days, in the browser: a street at one moment, a pair chatting, somebody looking in a window,
// somebody browsing in a shop. Usage: node tests/rb-crowd-shots.mjs <dir>   (preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "crowd", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=0&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t), skip = (t) => ev((x) => window.__rb.skip(x), t);
await adv(30);
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
const slot = await ev(() => window.__rb.slot());
const people = () => ev(() => window.__rb.walkers());
const shot = async (name, cam) => { await ev((c) => window.__rb.spectate(c), cam); await adv(5); await page.screenshot({ path: join(OUT, name) }); await ev(() => window.__rb.spectate(null)); await adv(1); };
await skip(60 * 40); await adv(2);
let ps = await people();
const count = (k) => ps.filter((p) => p.doing === k).length;
console.log(`  ${ps.length} pedestrians: ${count(0)} walking, ${count(1)} stood about, ${count(2)} at a window, ${count(3)} in a shop, ${count(4)} chatting`);
check("most are walking, some are doing something else", count(0) > ps.length * 0.5 && ps.length - count(0) >= 5);
check("they head every which way", new Set(ps.map((p) => Math.round(p.yaw * 2))).size >= 6);
// the busiest stretch of pavement right now, from across the road
{ let best = ps[0], bn = 0;
  for (const p of ps) { const n = ps.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 22).length; if (n > bn) { bn = n; best = p; } }
  await ev(([s, x, z]) => window.__rb.place(s, x, z), [slot, best.x + 3, best.z + 3]); await adv(8);
  await shot("crowd-1-a-busy-corner.png", [best.x + 9, 30, best.z + 11, best.x, 1, best.z, 58]);
  await skip(60 * 6); await adv(2);
  await shot("crowd-2-the-same-corner-six-seconds-on.png", [best.x + 9, 30, best.z + 11, best.x, 1, best.z, 58]);
  console.log(`  ${bn} within 22 m of the busiest spot`); }
// one of each thing they do, close up
for (const [k, name] of [[4, "chatting"], [2, "at-a-window"], [3, "in-a-shop"], [1, "stood-about"]]) {
  let who = null;
  for (let tries = 0; tries < 40 && !who; tries++) { ps = await people(); who = ps.find((p) => p.doing === k) ?? null; if (!who) { await skip(120); await adv(1); } }
  check(`somebody is ${name.replace(/-/g, " ")}`, !!who);
  if (!who) continue;
  await ev(([s, x, z]) => window.__rb.place(s, x, z), [slot, who.x + 4, who.z + 4]); await adv(8);
  const fx = Math.sin(who.yaw), fz = Math.cos(who.yaw);
  await shot(`crowd-${name}.png`, k === 3 ? [who.x - fx * 3.2 + fz * 1.2, 1.7, who.z - fz * 3.2 - fx * 1.2, who.x, 1.0, who.z, 55] : [who.x + fx * 1.5 + fz * 4.2, 1.7, who.z + fz * 1.5 - fx * 4.2, who.x, 1.0, who.z, 48]);
}
const perf = await ev(() => window.__rb.perf());
console.log(`  draws ${perf.draws}, triangles ${perf.triangles}`);
check("no errors on the page", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 5).join("\n"));
await browser.close();
console.log(ok ? "CROWD: ALL OK" : "CROWD: FAILED");
process.exit(ok ? 0 : 1);
