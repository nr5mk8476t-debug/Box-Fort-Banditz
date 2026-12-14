// RB19.1: RIVET HARDWARE (five aisles of proper shelving, the trade counter, the lumber yard, the forklift) from the player's
// own eyes and from above, a play check of the hoists, and what it costs.
// Usage: node tests/rb-rivet-shots.mjs <dir>   (preview on 4183; NIGHT=1 for night)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "rivet", BASE = process.env.BASE ?? "http://localhost:4183", NIGHT = process.env.NIGHT ? 1 : 0, TAG = NIGHT ? "-night" : "";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errors = [];
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
page.on("pageerror", (e) => errors.push(String(e)));
const open = async (extra = "") => {
  await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=${NIGHT}&name=Blake${extra}`);
  await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
};
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t);
await open();
await adv(30);
// where the shop stands: plan (u, v) -> the world
const site = await ev(() => window.__rb.shopSite("rivet"));
const P = (u, v) => [site.x0 + u * site.ux + v * site.vx, site.z0 + u * site.uz + v * site.vz];
const at = (u, v, tu, tv, pitch = 0.1) => { const [x, z] = P(u, v), [tx, tz] = P(tu, tv); return [x, z, Math.atan2(tx - x, tz - z), pitch]; };
const VIEWS = [
  ["01-the-front-on-the-avenue", at(9, -12.5, 9.5, 0, 0.2)],
  ["02-in-at-the-roller-door", at(11, -1.5, 11, 12, 0.08)],
  ["03-aisle-1-the-tool-wall", at(2.2, 1.6, 2.0, 20, 0.04)],
  ["04-hammers-saws-and-spanners", at(2.3, 5.2, 0.2, 6.3, 0.02)],
  ["05-aisle-2-fixings-and-power-tools", at(6.1, 4.6, 6.1, 20, 0.04)],
  ["06-power-tools-up-close", at(6.3, 8.4, 7.9, 9.3, -0.04)],
  ["07-bins-of-fixings", at(5.9, 7.2, 4.4, 8.2, -0.08)],
  ["08-the-main-aisle-and-the-roof", at(11, 3.4, 11, 25, 0.2)],
  ["09-the-paint-wall", at(19.2, 13.2, 21.7, 14.6, 0.02)],
  ["10-plumbing-rope-and-chain", at(15.9, 12.7, 14.1, 16.6, 0.0)],
  ["11-brushes-and-the-garden-aisle", at(15.6, 8.6, 18.5, 7.2, 0.02)],
  ["12-the-trade-counter", at(11.2, 6.2, 15.9, 1.6, 0.02)],
  ["13-the-back-wall-and-the-yard-door", at(11, 17.5, 11, 26, 0.06)],
  ["14-the-yard", at(11, 26.6, 12, 37, 0.14)],
  ["15-the-racks-under-the-tin-roof", at(14.5, 30.5, 21.2, 34, 0.2)],
  ["16-the-gate-from-the-ring-street", at(-10.5, 31.5, 0, 30.5, 0.16)],
  ["17-the-ring-street-side", at(-11, 8, 0, 20, 0.2)],
  ["18-checkout-and-the-golden-spanner", at(15.6, 5.4, 16.3, 0.4, 0.06)],
  ["19-behind-the-counter", at(18.25, 1.7, 17.5, 0.3, -0.12)],
  ["20-the-display-toilet", at(15.7, 3.5, 13.9, 4.9, -0.28)],
  ["21-wall-and-floor-detail", at(16.4, 9.2, 18.6, 3.0, -0.18)],
  ["22-the-managers-office", at(9.8, 13.6, 3.6, 22, 0.42)],
  ["23-the-incident-board", at(13.4, 30.6, 15.9, 25.8, 0.14)],
  ["24-looking-up-ducts-and-fans", at(11, 12.9, 3.5, 8.5, 0.62)],
];
const slot = await ev(() => window.__rb.slot()), costs = {};
const stand = async (x, z, yaw, pitch) => { await ev(([s, x, z, y, p]) => { window.__rb.place(s, x, z); window.__rb.look(y, p); window.__rb.drive({ yaw: y, pitch: p }); }, [slot, x, z, yaw, pitch]); await adv(30); };
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null; // (ONLY=02,18 takes just those views and skips the play check)
for (const [name, [x, z, yaw, pitch]] of VIEWS) {
  if (ONLY && !ONLY.includes(name.slice(0, 2))) continue;
  await stand(x, z, yaw, pitch);
  await page.screenshot({ path: join(OUT, `rivet-${name}${TAG}.png`) });
  const p = await ev(() => window.__rb.perf()); costs[name] = { draws: p.draws, triangles: p.triangles };
}
if (!NIGHT && !ONLY) {
  const go = async (u, v, tu, tv, ticks) => { const [x, z, yaw] = at(u, v, tu, tv); await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0, mz: 1 }); }, [slot, x, z, yaw]); await adv(ticks); const m = await ev(() => window.__rb.me()); await ev(() => window.__rb.drive({ mz: 0 })); return m; };
  const uOf = (m) => (m.x - site.x0) * site.ux + (m.z - site.z0) * site.uz, vOf = (m) => (m.x - site.x0) * site.vx + (m.z - site.z0) * site.vz;
  let m = await go(11, -3, 11, 30, 200);
  check(`in at the roller door and down the main aisle (${vOf(m).toFixed(1)} m in)`, vOf(m) > 9);
  m = await go(11, 22, 11, 40, 130);
  check(`through the back wall's roller door into the yard (${vOf(m).toFixed(1)} m in)`, vOf(m) > 26.5);
  m = await go(3, 30.5, -9, 30.5, 110);
  check(`out of the yard gate onto the ring street (${uOf(m).toFixed(1)} m)`, uOf(m) < -1);
  m = await go(3, 20.4, -9, 20.4, 110);
  check(`out of the trade door onto the ring street (${uOf(m).toFixed(1)} m)`, uOf(m) < -1);
  m = await go(-6, 12, 6, 12, 120);
  check(`the ring-street wall is solid (${uOf(m).toFixed(1)} m)`, uOf(m) < 0);
  m = await go(-6, 36, 6, 36, 120);
  check(`the yard's fence is solid (${uOf(m).toFixed(1)} m)`, uOf(m) < 0);
  m = await go(2.1, 3, 2.1, 6, 40); m = await go(2.1, 8, 9, 8, 90);
  check(`a run of shelving is solid: you can't walk through aisle 1 into aisle 2 (${uOf(m).toFixed(1)} m)`, uOf(m) < 3.7);
  // ---- the forklift: stand in its lane and wait
  { const [x, z] = P(12, 29.2); await ev(([s, x, z]) => { window.__rb.place(s, x, z); }, [slot, x, z]); }
  const [fx, fz] = P(12, 29.2);
  let hit = false;
  for (let i = 0; i < 110 && !hit; i++) { await ev(() => window.__rb.skip(15)); const me = await ev(() => window.__rb.me()); hit = !!(me.knockT > 0 || Math.hypot(me.x - fx, me.z - fz) > 0.6); }
  check("the forklift knocks you flat if you stand in its lane", hit);
  // ---- from above, roofs off
  await open("&roof=0"); await adv(20);
  { const [cx, cz] = P(11, 19.3); await ev((c) => window.__rb.spectate(c), [cx + 0.6 * site.vx, 50, cz + 0.6 * site.vz, cx, 0, cz, 52]); await adv(6); }
  await page.screenshot({ path: join(OUT, "rivet-18-the-plan-roofs-off.png") });
  { const [cx, cz] = P(10, 12), [ex, ez] = P(26, -10); await ev((c) => window.__rb.spectate(c), [ex, 17, ez, cx, 0.5, cz, 58]); await adv(6); }
  await page.screenshot({ path: join(OUT, "rivet-19-the-hall-roofs-off.png") });
}
console.log("  view".padEnd(44), "draws", "triangles");
for (const [name, c] of Object.entries(costs)) console.log("  " + name.padEnd(42), String(c.draws).padEnd(5), String(c.triangles));
check("every view inside the budgets (250 draws, 700k triangles)", Object.values(costs).every((c) => c.draws <= 250 && c.triangles <= 700000));
check("no errors on the page", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 5).join("\n"));
await browser.close();
console.log(ok ? "RIVET: ALL OK" : "RIVET: FAILED");
process.exit(ok ? 0 : 1);
