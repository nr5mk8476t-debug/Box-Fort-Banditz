// RB6: pictures of TRASHINGTON 350 as built, and what each view costs to draw (meshes, draws, triangles).
// Usage: node tests/rb-city-shots.mjs <dir>   (rebuild preview on 4183)
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";
const SPOTS = JSON.parse(execSync("npx tsx tools/city-spots.ts", { cwd: new URL("../rebuild/", import.meta.url) }).toString());

const OUT = process.argv[2] ?? "city", BASE = process.env.BASE ?? "http://localhost:4183", NIGHT = process.env.NIGHT === "1" ? 1 : 0;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error" || /sign sheet/.test(m.text())) errors.push(m.text()); });
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&hud=0&night=${NIGHT}&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
const adv = (t) => page.evaluate((x) => window.__rb.advance(x), t);
await adv(60);
const costs = {};
/** a fixed camera: [x, y, z, look at x, y, z, view angle] */
const cam = async (name, c) => {
  await page.evaluate((x) => window.__rb.spectate(x), c);
  await adv(4);
  await page.screenshot({ path: join(OUT, `${name}${NIGHT ? "-night" : ""}.png`) });
  const p = await page.evaluate(() => window.__rb.perf());
  costs[name] = { meshes: p.meshes, draws: p.draws, triangles: p.triangles };
};
/** your own eyes, standing at (x, z) looking along `yaw` */
const eyes = async (name, x, z, yaw, pitch = 0) => {
  await page.evaluate(() => window.__rb.spectate(null));
  await page.evaluate(([a, b, y, p]) => { window.__rb.place(window.__rb.slot(), a, b); window.__rb.look(y, p); window.__rb.drive({ yaw: y, pitch: p }); }, [x, z, yaw, pitch]);
  await adv(40);
  await page.screenshot({ path: join(OUT, `${name}${NIGHT ? "-night" : ""}.png`) });
  const p = await page.evaluate(() => window.__rb.perf());
  costs[name] = { meshes: p.meshes, draws: p.draws, triangles: p.triangles };
};
const N = 0, E = Math.PI / 2, S = Math.PI, W = -Math.PI / 2;
await cam("01-whole-city", [0, 330, -1, 0, 0, 0, 62]);
await cam("02-over-the-roundabout", [58, 46, -66, 0, 0, 0, 58]);
await cam("03-the-market", [14, 7, -17, 0, 1.5, 0, 60]);
await eyes("04-from-your-fort", 14, -19.5, -0.6, 0);
await eyes("05-trolley-road-east", 50, -3, E);
await eyes("06-screw-loose", 57, -3.5, S - 0.25);
await eyes("07-rust-road", 20, -72, E);
await eyes("08-an-archway", SPOTS.arch.x, SPOTS.arch.z, SPOTS.arch.yaw);
await eyes("08b-a-walk-through", SPOTS.arcade.x, SPOTS.arcade.z, E, 0.25);
await eyes("08c-a-tucked-away-yard", SPOTS.yard.x, SPOTS.yard.z, SPOTS.yard.yaw);
await eyes("08d-looking-up-at-the-middle", 0, -40, N, 0.5);
await cam("08e-the-basketball-court", [SPOTS.court.x + 2, 34, SPOTS.court.z - 9, SPOTS.court.x, 0, SPOTS.court.z, 55]);
await eyes("08f-a-back-alley", SPOTS.alley.x, SPOTS.alley.z, SPOTS.alley.yaw, 0.08);
await cam("08g-a-fort-and-its-fence", [30, 9, -34, 16, 1, -17, 60]);
await eyes("09-damp-street", -72, 30, N);
await eyes("09b-east-ring-street", 126, -60, N, 0.12);
await eyes("09c-west-ring-street", -126, -60, N, 0.12);
await eyes("09d-a-low-street", 60, 0, W, 0.1);
await eyes("09e-a-mid-street", 100, 72, W, 0.1);
await eyes("09f-a-high-street", 40, 126, E + 0.3, 0.15);
await cam("10-casino-sky-bridge-hotel", [60, 70, -40, 95, 8, -150, 62]);
await eyes("10b-under-the-sky-bridge", 100, -126, E - 0.5, 0.35);
await cam("11-the-dusty-relic-and-its-dock", [60, 75, 60, 135, 5, 125, 62]);
await eyes("11b-the-goods-yard-gate", 126, 100, E, 0.1);
// every shop: from the street in front of its door, and from just inside it
{ const shops = (await page.evaluate(() => window.__rb.map())).shops;
  for (const sh of shops) {
    const dx = sh.centre[0] - sh.door[0], dz = sh.centre[1] - sh.door[1], l = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
    // (straight out from the door: the plot's front, a few metres back)
    const out = Math.abs(dz) > Math.abs(dx) ? [sh.door[0], sh.door[1] - Math.sign(dz) * 5] : [sh.door[0] - Math.sign(dx) * 5, sh.door[1]];
    const face = Math.abs(dz) > Math.abs(dx) ? (dz > 0 ? 0 : Math.PI) : (dx > 0 ? Math.PI / 2 : -Math.PI / 2);
    await eyes(`shop-${sh.id}-front`, out[0], out[1], face, 0.12);
    await eyes(`shop-${sh.id}-inside`, sh.door[0] + (dx / l) * 3.2, sh.door[1] + (dz / l) * 3.2, yaw, -0.12);
  } }
await cam("12-the-big-piggy-bank", [-60, 75, 60, -135, 5, 125, 62]);
await eyes("12b-the-bank-plaza", -126, 100, W, 0.15);
await cam("13-the-bankrupt-ballet", [-60, 70, -50, -150, 5, -125, 62]);
await eyes("13b-the-ballet-forecourt", -126, -80, W - 0.4, 0.2);
// ---- and the game still works here: take THE GOLDEN DUCK from the market, bank it at your fort, sell it at the stall
{
  const ev = (fn, arg) => page.evaluate(fn, arg);
  await ev(() => window.__rb.spectate(null));
  const map = await ev(() => window.__rb.map()), slot = await ev(() => window.__rb.slot());
  await ev(([s, x, z]) => window.__rb.place(s, x, z), [slot, map.duckHome.x, map.duckHome.z - 1.4]); await adv(30);
  const t = await ev(() => window.__rb.target());
  await ev(() => { const d = window.__rb.hostSim().items.find((i) => i.kind === "rubber_duck"); window.__rb.act("grab", d?.id); }); await adv(40);
  const held = (await ev(() => window.__rb.inv())).held;
  const f = map.forts[slot];
  await ev(([s, x, z]) => window.__rb.place(s, x, z), [slot, f.mat.x, f.mat.z]); await adv(30);
  await ev(() => window.__rb.act("bank")); await adv(20);
  const banked = (await ev(() => window.__rb.inv())).bank.length;
  await ev(([s, x, z]) => window.__rb.place(s, x, z), [slot, map.sellPad.x, map.sellPad.z]); await adv(30);
  await ev(() => window.__rb.act("sell")); await adv(20);
  const cash = (await ev(() => window.__rb.inv())).cash, bad = (await ev(() => window.__rb.hostSim())).problems;
  console.log(`play check: saw ${t?.k ?? "nothing"} at the plinth; holding ${held ? "the duck" : "NOTHING"}; banked ${banked}; sold for $${cash}; rule problems: ${bad.length}`);
  if (!held || banked !== 1 || cash !== 150 || bad.length) { console.log("PLAY CHECK FAILED"); process.exitCode = 1; }
}
writeFileSync(join(OUT, `costs${NIGHT ? "-night" : ""}.json`), JSON.stringify(costs, null, 2) + "\n");
console.table(costs);
if (errors.length) console.log("page errors:", errors);
await browser.close();
