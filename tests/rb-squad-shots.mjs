// RB16: police cars, riot cops and the taser, in the browser.
// Usage: node tests/rb-squad-shots.mjs <dir>   (preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "squad", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=${process.env.NIGHT ? 1 : 0}&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t), skip = (t) => ev((x) => window.__rb.skip(x), t);
await adv(30);
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
const slot = await ev(() => window.__rb.slot());
const cars = () => ev(() => window.__rb.pcars()), cops = () => ev(() => window.__rb.cops());
const place = async (x, z, yaw = 0) => { await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0 }); }, [slot, x, z, yaw]); await adv(6); };
const look = async (name, cam) => { await ev((c) => window.__rb.spectate(c), cam); await adv(4); await page.screenshot({ path: join(OUT, name) }); await ev(() => window.__rb.spectate(null)); await adv(2); };

// ---- on patrol
await place(3, -6); await adv(60);
let cs = await cars();
check("two police cars, both on patrol", cs.length === 2 && cs.every((c) => c.mode === 0));
{ const c = cs[0], fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  await look("squad-1-on-patrol.png", [c.x + fx * 7 + fz * 4, 2.6, c.z + fz * 7 - fx * 4, c.x, 0.9, c.z, 45]); }
const before = cs.map((c) => [c.x, c.z]);
await skip(300); await adv(2);
cs = await cars();
check("they drive on", cs.every((c, i) => Math.hypot(c.x - before[i][0], c.z - before[i][1]) > 15));

// ---- two stars on the outer ring street's pavement: the nearest car is called and pulls up
await place(-100, 131, Math.PI);
await ev(([s]) => window.__rb.heat(s, 3), [slot]); await adv(40);
cs = await cars();
const called = cs.find((c) => c.mode === 1);
check("one car is called to you", !!called && cs.filter((c) => c.mode === 1).length === 1);
// (toasts fade on the real clock, which this slow test box outruns: not checked here)
let stopped = null;
for (let i = 0; i < 120 && !stopped; i++) {
  await skip(20); await adv(1);
  // (stay un-nicked for the picture: keep the cops on foot off you)
  stopped = (await cars()).find((c) => c.mode === 2) ?? null;
  if ((await ev(([s]) => window.__rb.jail(s), [slot])) > 0) break;
}
check("it pulls up near you", !!stopped && Math.hypot(stopped.x + 100, stopped.z - 131) < 20);
if (stopped) {
  await adv(8);
  const out = (await cops()).filter((c) => c.car === stopped.id && c.mode !== 8);
  check("its crew of two are out", out.length === 2);
  const fx = Math.sin(stopped.yaw), fz = Math.cos(stopped.yaw);
  await look("squad-2-pulled-up.png", [stopped.x + fx * 8 + fz * 6, 3, stopped.z + fz * 8 - fx * 6, stopped.x, 0.9, stopped.z, 48]);
  await page.screenshot({ path: join(OUT, "squad-3-from-your-eyes.png") });
}

// ---- three stars on the plaza: riot gear and the taser
await ev(([s]) => window.__rb.heat(s, 0), [slot]); await skip(120);
await ev(([s]) => { window.__rb.place(s, 3, -6); }, [slot]); await skip(60 * 25); await adv(4); // (wait out any cell time and the chase)
if ((await ev(([s]) => window.__rb.jail(s), [slot])) > 0) { await skip(60 * 21); await adv(4); }
await place(3, -6, Math.PI / 2);
await ev(([s]) => window.__rb.heat(s, 5), [slot]);
await ev(([s]) => window.__rb.riotAt(4, s, 9, -6), [slot]);
let aiming = false;
for (let i = 0; i < 40 && !aiming; i++) { await adv(2); aiming = (await cops()).some((c) => c.id === 4 && c.mode === 7); }
check("the riot cop aims his taser", aiming);
await adv(20);
await page.screenshot({ path: join(OUT, "squad-4-taser-aimed-at-you.png") });
await look("squad-5-riot-cop.png", [7.2, 1.5, -3.6, 8.6, 1.0, -6, 34]);
let zapped = false;
for (let i = 0; i < 40 && !zapped; i++) { await adv(3); zapped = (await ev(() => window.__rb.me())).knockT > 0; }
check("standing still: zapped flat", zapped);
await adv(10);
await page.screenshot({ path: join(OUT, "squad-6-zapped.png") });

const perf = await ev(() => window.__rb.perf());
console.log(`  draws ${perf.draws}, triangles ${perf.triangles}`);
check("no errors on the page", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 5).join("\n"));
await browser.close();
console.log(ok ? "SQUAD: ALL OK" : "SQUAD: FAILED");
process.exit(ok ? 0 : 1);
