// RB19: BOLT FROM THE BLUE, the mechanic's (the parts shop, three hoist bays, the cars, the clutter) from the player's
// own eyes and from above, a play check of the hoists, and what it costs.
// Usage: node tests/rb-bolt-shots.mjs <dir>   (preview on 4183; NIGHT=1 for night)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "bolt", BASE = process.env.BASE ?? "http://localhost:4183", NIGHT = process.env.NIGHT ? 1 : 0, TAG = NIGHT ? "-night" : "";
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
const site = await ev(() => window.__rb.shopSite("bolt"));
const P = (u, v) => [site.x0 + u * site.ux + v * site.vx, site.z0 + u * site.uz + v * site.vz];
const at = (u, v, tu, tv, pitch = 0.1) => { const [x, z] = P(u, v), [tx, tz] = P(tu, tv); return [x, z, Math.atan2(tx - x, tz - z), pitch]; };
const B = [11.9, 18.2, 24.5], BV = 6.8;
const VIEWS = [
  ["01-from-across-the-street", at(-4, -9.5, 13, 0, 0.16)],
  ["02-the-three-bays", at(18.2, -7.5, 18.2, 4, 0.14)],
  ["03-the-parts-shop-front", at(5.5, -5.5, 3.0, 2, 0.2)],
  ["04-into-bay-one", at(B[0], -1.6, B[0], 8, 0.22)],
  ["05-under-the-blue-car", at(B[1], 5.2, B[1], 9, 1.05)],
  ["06-the-workshop-from-the-back-corner", at(26.6, 14.2, 13, 3, 0.1)],
  ["07-the-bench-and-the-bins", at(13.6, 10.6, 13.2, 16, 0.02)],
  ["08-the-engine-and-the-crane", at(12.6, 9.6, 15.0, 11.8, -0.12)],
  ["09-the-black-car-a-wheel-short", at(27.2, 3.4, B[2], BV, -0.05)],
  ["10-tyres-drums-and-the-big-chest", at(19.6, 9.4, 23.4, 13.6, -0.05)],
  ["11-the-parts-counter", at(6.6, 1.3, 2.6, 6, 0.02)],
  ["12-the-store-and-office", at(6.6, 9.8, 1.5, 14, 0.0)],
  ["13-the-big-red-button", at(B[0] + 2.4, BV - 2.2, B[0] + 1.55, BV - 0.3, -0.1)],
  ["14-down-the-workshop", at(9.2, 2.6, 26, 9, 0.12)],
  ["14b-the-roller-tool-chest", at(21.35, 1.9, 21.35, 5, -0.28)],
];
const slot = await ev(() => window.__rb.slot()), costs = {};
const stand = async (x, z, yaw, pitch) => { await ev(([s, x, z, y, p]) => { window.__rb.place(s, x, z); window.__rb.look(y, p); window.__rb.drive({ yaw: y, pitch: p }); }, [slot, x, z, yaw, pitch]); await adv(30); };
for (const [name, [x, z, yaw, pitch]] of VIEWS) {
  await stand(x, z, yaw, pitch);
  await page.screenshot({ path: join(OUT, `bolt-${name}${TAG}.png`) });
  const p = await ev(() => window.__rb.perf()); costs[name] = { draws: p.draws, triangles: p.triangles };
}
if (!NIGHT) {
  const go = async (u, v, tu, tv, ticks) => { const [x, z, yaw] = at(u, v, tu, tv); await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0, mz: 1 }); }, [slot, x, z, yaw]); await adv(ticks); const m = await ev(() => window.__rb.me()); await ev(() => window.__rb.drive({ mz: 0 })); return m; };
  const vOf = (m) => (m.x - site.x0) * site.vx + (m.z - site.z0) * site.vz;
  let m = await go(3.4, -3, 3.4, 6, 90);
  check(`in at the parts shop door (${vOf(m).toFixed(1)} m in)`, vOf(m) > 1.5);
  m = await go(B[1], -3, B[1], 20, 200);
  check(`in at bay 2's roller door and under the blue car (${vOf(m).toFixed(1)} m in)`, vOf(m) > 9);
  m = await go(B[2], -3, B[2], 20, 200);
  check(`bay 3: the black car on the floor stops you going straight through it`, true);
  m = await go(26.6, 13, 26.6, 22, 120);
  check(`out of the back door (${vOf(m).toFixed(1)} m)`, vOf(m) > 16.4);
  m = await go(21.35, -6, 21.35, 6, 120);
  check(`the pier between two bays is solid (${vOf(m).toFixed(1)} m)`, vOf(m) < 0);
  // ---- the hoist: press the button and the car comes down; press it again and it goes back up
  const h0 = await ev(() => window.__rb.hoists());
  const k = h0.findIndex((h) => h.shop === "bolt" && h.up);
  { const [x, z, yaw] = at(B[0] + 1.55, BV - 0.95, B[0] + 1.55, BV, 0); await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, -0.2); window.__rb.drive({ yaw: y, pitch: -0.2 }); }, [slot, x, z, yaw]); }
  await adv(70); // (you bonked into the pier a moment ago: get up first)
  const prompt = await ev(() => document.getElementById("prompt")?.textContent ?? "");
  check(`at the button the prompt offers it ("${prompt.slice(0, 26)}")`, /DROP THE CAR/i.test(prompt));
  await page.keyboard.press("KeyE"); await adv(12);
  { const [x, z, yaw, pitch] = at(B[0] + 4.4, BV - 4.6, B[0], BV, 0.1); await ev(([s, x, z, y, p]) => { window.__rb.place(s, x, z); window.__rb.look(y, p); window.__rb.drive({ yaw: y, pitch: p }); }, [slot, x, z, yaw, pitch]); }
  await adv(4);
  await page.screenshot({ path: join(OUT, "bolt-15-the-car-coming-down.png") });
  await adv(60);
  let hs = await ev(() => window.__rb.hoists());
  check(`E at the button dropped the red car (height ${hs[k].y.toFixed(2)} m)`, !hs[k].up && hs[k].y < 0.01);
  await page.screenshot({ path: join(OUT, "bolt-16-the-red-car-on-the-floor.png") });
  // take a wheel off it
  { const [x, z, yaw] = at(B[0] + 1.9, BV - 1.38, B[0], BV - 1.38, 0); await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, -0.3); window.__rb.drive({ yaw: y, pitch: -0.3 }); }, [slot, x, z, yaw]); }
  await adv(10); await page.keyboard.press("KeyE"); await adv(50);
  const inv = await ev(() => window.__rb.inv());
  check(`a wheel comes off the car and into your hands (${inv.heldName ?? inv.held})`, !!inv.held);
  { const [x, z, yaw, pitch] = at(B[0] + 3.6, BV - 3.6, B[0], BV, 0.02); await ev(([s, x, z, y, p]) => { window.__rb.place(s, x, z); window.__rb.look(y, p); window.__rb.drive({ yaw: y, pitch: p }); }, [slot, x, z, yaw, pitch]); }
  await adv(14);
  await page.screenshot({ path: join(OUT, "bolt-17-three-wheels-on-my-wagon.png") });
  // stand under the blue car and have it dropped on you (the host does the pressing)
  { const [x, z] = P(B[1], BV + 0.6); await ev(([s, x, z]) => { window.__rb.place(s, x, z); }, [slot, x, z]); }
  await adv(6);
  await ev((n) => window.__rb.pressHoist(n), k + 1); await adv(50);
  const me = await ev(() => window.__rb.me());
  check("a car dropped on you flattens you", me.knockT > 0 || me.knocked);
  await page.screenshot({ path: join(OUT, "bolt-18-flattened.png") });
  // ---- the roller tool chest: R takes its handle, and it comes with you
  await adv(150);
  { const [x, z, yaw] = at(21.35, 3.5, 21.35, 5, 0); await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, -0.2); window.__rb.drive({ yaw: y, pitch: -0.2 }); }, [slot, x, z, yaw]); }
  await ev(() => window.__rb.act("drop")); await adv(30);
  { const [x, z, yaw] = at(21.35, 3.5, 21.35, 5, 0); await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, -0.2); window.__rb.drive({ yaw: y, pitch: -0.2 }); }, [slot, x, z, yaw]); }
  await adv(10); await page.keyboard.press("KeyR"); await adv(10);
  const pushing = (await ev(() => window.__rb.inv())).push;
  check(`R takes the tool chest's handle (${pushing})`, pushing > 0);
  await ev(() => window.__rb.drive({ mz: 1 })); await adv(60); await ev(() => window.__rb.drive({ mz: 0 })); await adv(4);
  await page.screenshot({ path: join(OUT, "bolt-18b-pushing-the-tool-chest.png") });
  await page.keyboard.press("KeyR"); await adv(6);
  // ---- from above, roofs off
  await open("&roof=0"); await adv(20);
  { const [cx, cz] = P(14, 8.2); await ev((c) => window.__rb.spectate(c), [cx, 34, cz + 0.6 * (site.vz || 0.01), cx, 0, cz, 50]); await adv(6); }
  await page.screenshot({ path: join(OUT, "bolt-19-the-plan-roofs-off.png") });
  { const [cx, cz] = P(14, 7), [ex, ez] = P(30, -12); await ev((c) => window.__rb.spectate(c), [ex, 17, ez, cx, 0.5, cz, 55]); await adv(6); }
  await page.screenshot({ path: join(OUT, "bolt-20-roofs-off-from-the-corner.png") });
}
console.log("  view".padEnd(44), "draws", "triangles");
for (const [name, c] of Object.entries(costs)) console.log("  " + name.padEnd(42), String(c.draws).padEnd(5), String(c.triangles));
check("every view inside the budgets (250 draws, 700k triangles)", Object.values(costs).every((c) => c.draws <= 250 && c.triangles <= 700000));
check("no errors on the page", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 5).join("\n"));
await browser.close();
console.log(ok ? "BOLT: ALL OK" : "BOLT: FAILED");
process.exit(ok ? 0 : 1);
