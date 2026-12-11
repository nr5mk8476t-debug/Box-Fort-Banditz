// RB18: RIVET HARDWARE (the bay, the hall, the lumber yard, the forklift) from the player's own eyes, from above, and
// what it costs. Usage: node tests/rb-rivet-shots.mjs <dir>   (preview on 4183; NIGHT=1 for night)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "rivet", BASE = process.env.BASE ?? "http://localhost:4183", NIGHT = process.env.NIGHT ? 1 : 0, TAG = NIGHT ? "-night" : "";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errors = [];
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
const W = -Math.PI / 2;
const VIEWS = [
  ["01-the-front-on-the-avenue", 5.5, -46.8, W, 0.2],
  ["02-in-at-the-roller-door", -6.4, -46.75, W, 0.06],
  ["03-the-bay-into-the-hall", -12.5, -46.2, W - 0.35, 0.08],
  ["04-down-the-middle-aisle", -24.3, -44.4, Math.PI, 0.1],
  ["05-the-roof-and-the-signs", -21.0, -46.5, Math.PI - 0.35, 0.5],
  ["06-the-trade-counter", -20.8, -53.0, -0.6, 0.08],
  ["07-the-paint-wall-and-the-yard-door", -24.0, -52.0, W - 0.25, 0.06],
  ["08-out-into-the-yard", -30.0, -56.6, W, 0.1],
  ["09-the-yard-from-the-gate", -38.6, -63.2, -0.5, 0.12],
  ["10-the-racks-under-the-tin-roof", -36.5, -60.5, 0.2, 0.22],
  ["11-the-packs-and-the-saw-bench", -40.0, -58.5, W - 0.5, 0.05],
  ["12-the-gate-from-the-ring-street", -37.0, -75.5, -0.12, 0.16],
  ["13-the-ring-street-side", -17.5, -76.5, -0.75, 0.2],
];
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
page.on("pageerror", (e) => errors.push(String(e)));
const open = async (extra = "") => {
  await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=${NIGHT}&name=Blake${extra}`);
  await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
};
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t);
await open();
await adv(30); await ev(() => window.__rb.skip(200));
const slot = await ev(() => window.__rb.slot()), costs = {};
for (const [name, x, z, yaw, pitch] of VIEWS) {
  await ev(([s, x, z, y, p]) => { window.__rb.place(s, x, z); window.__rb.look(y, p); window.__rb.drive({ yaw: y, pitch: p }); }, [slot, x, z, yaw, pitch]);
  await adv(14);
  await page.screenshot({ path: join(OUT, `rivet-${name}${TAG}.png`) });
  const p = await ev(() => window.__rb.perf());
  costs[name] = { draws: p.draws, triangles: p.triangles };
}
// from above: the whole site, then the plan with the roofs off
for (const [name, cam] of [["14-the-whole-site", [4, 44, -18, -27, 1, -56, 58]], ["15-the-yard-from-above", [-52, 20, -78, -38, 1, -57, 58]]]) {
  await ev((c) => window.__rb.spectate(c), cam); await adv(6);
  await page.screenshot({ path: join(OUT, `rivet-${name}${TAG}.png`) });
  const p = await ev(() => window.__rb.perf()); costs[name] = { draws: p.draws, triangles: p.triangles };
}
await ev(() => window.__rb.spectate(null));
if (!NIGHT) {
  // ---- can you walk it? in at the roller door, through the hall, out to the yard, out of the gate
  const go = async (x, z, yaw, ticks) => { await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0, mz: 1 }); }, [slot, x, z, yaw]); await adv(ticks); const m = await ev(() => window.__rb.me()); await ev(() => window.__rb.drive({ mz: 0 })); return m; };
  let m = await go(-5, -46.75, W, 150);
  check(`in at the roller door and on into the hall (x ${m.x.toFixed(1)})`, m.x < -14);
  m = await go(-27, -56.6, W, 120);
  check(`through the hall's roller door into the yard (x ${m.x.toFixed(1)})`, m.x < -32);
  m = await go(-39.1, -61, Math.PI, 110);
  check(`out of the yard gate onto the ring street (z ${m.z.toFixed(1)})`, m.z < -66);
  m = await go(-28.1, -62, Math.PI, 110);
  check(`out of the trade door onto the ring street (z ${m.z.toFixed(1)})`, m.z < -66);
  m = await go(-4.5, -55, W, 90);
  check(`the video shop next door is still solid (x ${m.x.toFixed(1)})`, m.x > -8.0);
  m = await go(-25, -75, 0, 120);
  check(`the hall's ring-street wall is solid (z ${m.z.toFixed(1)})`, m.z < -65.0);
  m = await go(-44, -75, 0, 120);
  check(`the yard's fence is solid (z ${m.z.toFixed(1)})`, m.z < -65.0);
  // ---- the forklift: stand in its lane and wait
  await ev(([s]) => { window.__rb.place(s, -34.9, -57.0); }, [slot]);
  let hit = false;
  for (let i = 0; i < 90 && !hit; i++) { await ev(() => window.__rb.skip(15)); const me = await ev(() => window.__rb.me()); hit = !!(me.knocked || me.knockT > 0 || Math.hypot(me.x + 34.9, me.z + 57.0) > 0.6); }
  check("the forklift knocks you flat if you stand in its lane", hit);
  await adv(4);
  await page.screenshot({ path: join(OUT, "rivet-16-run-over-by-the-forklift.png") });
  // ---- the plan, roofs off
  await open("&roof=0"); await adv(20);
  await ev((c) => window.__rb.spectate(c), [-27.8, 52, -54.2, -27.8, 0, -53.6, 50]); await adv(6);
  await page.screenshot({ path: join(OUT, "rivet-17-the-plan-roofs-off.png") });
}
console.log("  view".padEnd(44), "draws", "triangles");
for (const [name, c] of Object.entries(costs)) console.log("  " + name.padEnd(42), String(c.draws).padEnd(5), String(c.triangles));
check("every view inside the budgets (250 draws, 700k triangles)", Object.values(costs).every((c) => c.draws <= 250 && c.triangles <= 700000));
check("no errors on the page", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 5).join("\n"));
await browser.close();
console.log(ok ? "RIVET: ALL OK" : "RIVET: FAILED");
process.exit(ok ? 0 : 1);
