// RB12 stage 2: the police in the browser. A wanted player outside the station: the chase, the grab, the cell, the release.
// Usage: node tests/rb-cop-shots.mjs <dir>   (preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "cops", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=0&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t);
await adv(30);
const st = (await ev(() => window.__rb.map())).shops.find((s) => s.id === "police"), slot = await ev(() => window.__rb.slot());
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
// stand in the avenue outside the station, looking at it, and be wanted
const x = st.door[0] + 7, z = st.door[1];
await ev(([s, a, b]) => { window.__rb.place(s, a, b); window.__rb.look(-Math.PI / 2, 0); window.__rb.drive({ yaw: -Math.PI / 2, pitch: 0 }); }, [slot, x, z]);
await adv(20);
check("eight police on foot, and four more riding in the two cars", (await ev(() => window.__rb.cops())).filter((c) => c.car < 0).length === 8 && (await ev(() => window.__rb.cops())).filter((c) => c.car >= 0).length === 4);
await page.screenshot({ path: join(OUT, "cops-1-outside-the-station.png") });
await ev(([s]) => window.__rb.heat(s, 3), [slot]);
await adv(45);
check("two stars: two cops sent", (await ev(() => window.__rb.cops())).filter((c) => c.target === slot).length === 2);
let shot = false;
for (let i = 0; i < 60 * 20 && !(await ev((s) => window.__rb.jail(s), slot)); i += 6) {
  await adv(6);
  const near = (await ev(() => window.__rb.cops())).filter((c) => c.target === slot && Math.hypot(c.x - x, c.z - z) < 5);
  if (near.length && !shot) { shot = true; await page.screenshot({ path: join(OUT, "cops-2-here-they-come.png") }); }
}
check("nicked", (await ev((s) => window.__rb.jail(s), slot)) > 0);
await ev(() => { window.__rb.look(Math.PI / 2, 0); window.__rb.drive({ yaw: Math.PI / 2, pitch: 0 }); });
await adv(30);
await page.screenshot({ path: join(OUT, "cops-3-in-the-cell.png") });
check("the HUD says so", /IN THE CELL/.test(await page.locator("#jailed").textContent()));
await adv(60 * 20);
check("let out after 20 s", (await ev((s) => window.__rb.jail(s), slot)) === 0);
await adv(20);
await page.screenshot({ path: join(OUT, "cops-4-time-served.png") });
// ---- again, and this time pick the lock
await ev(([s, a, b]) => { window.__rb.place(s, a, b); window.__rb.heat(s, 1); }, [slot, x, z]);
for (let i = 0; i < 60 * 25 && !(await ev((s) => window.__rb.jail(s), slot)); i += 6) await adv(6);
check("nicked again", (await ev((s) => window.__rb.jail(s), slot)) > 0);
await ev(() => window.__rb.act("pickStart"));
await adv(12);
check("E opens the lock", !!(await ev(() => window.__rb.lock())));
await page.screenshot({ path: join(OUT, "cops-5-picking-the-lock.png") });
let solved = false;
for (let i = 0; i < 60 * 14 && !solved; i++) {
  await adv(1);
  const l = await ev(() => window.__rb.lock());
  if (!l) { solved = true; break; }
  const pin = l.order[Math.min(l.set, l.pins - 1)];
  if (l.sel !== pin) await ev((n) => window.__rb.lockSelect(n), pin);
  else if (await ev((n) => window.__rb.lockGreen(n), pin)) { await ev(() => window.__rb.lockPress()); if (l.set === 2) await page.screenshot({ path: join(OUT, "cops-6-three-pins-set.png") }); }
}
await adv(20);
check("the lock opened: out of the cell", (await ev((s) => window.__rb.jail(s), slot)) === 0);
const me = await ev(() => window.__rb.me());
check("out the back of the station", me.x < st.door[0] - 22);
check("still wanted", /WANTED/.test(await page.locator("#heat").textContent()));
await page.screenshot({ path: join(OUT, "cops-7-out-the-back.png") });
const p = await ev(() => window.__rb.perf());
console.log(`  draws ${p.draws}, triangles ${p.triangles}`);
check("no page errors", errors.length === 0);
if (errors.length) console.log(errors);
await browser.close();
process.exit(ok ? 0 : 1);
