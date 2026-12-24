// (RB30) WHAT IS BUILT TOO LATE: after the menu's warm-up says it is done, which shaders, meshes and pictures still get made in play?
// node tests/rb-firstuse.mjs   (the game's preview on 4183). Every line printed under "made in play" is a possible first-look freeze.
import { chromium } from "playwright";
const BASE = process.env.BASE ?? "http://localhost:4183", b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 480, height: 270 } })).newPage(), bad = []; page.on("pageerror", (e) => bad.push(String(e)));
await page.goto(`${BASE}/?map=city&test=1&solo=1&clock=manual&bots=1${process.env.EXTRA ?? ""}`);
await page.waitForFunction(() => window.__rb?.warmed(), null, { timeout: 120000 });
const count = () => page.evaluate(() => window.__rb.made());
let was = await count(); const first = was;
console.log(`ready: ${was.programs.length} shaders, ${was.geometries} meshes, ${was.textures} pictures`);
const steps = [
  ["the first frame", () => window.__rb.advance(3)],
  ["walking off", () => { window.__rb.drive({ mz: 1, sprint: true }); window.__rb.advance(40); }],
  ["a wanted player, police and staff", () => { window.__rb.heat(0, 6); window.__rb.advance(60); }],
  ["a punch, a throw, stars", () => { window.__rb.drive({ mz: 0 }); window.__rb.punch(); window.__rb.advance(10); window.__rb.give(0, "power_drill"); window.__rb.advance(10); window.__rb.throwIt(1); window.__rb.advance(20); }],
  ["every fort at level six, full", () => { for (let s = 0; s < 4; s++) { window.__rb.fortSet(s, 6); window.__rb.stashGive(s, 60); } window.__rb.advance(30); }],
  ["down the shops", () => { for (const s of window.__rb.sites()) { window.__rb.place(0, s.x, s.z); window.__rb.advance(4); } }],
  ["dusk and night", () => { for (let h = 17; h < 24; h++) { window.__rb.hour(h); window.__rb.advance(2); } }],
  ["high above", () => { window.__rb.spectate([0, 90, -60, 0, 0, 0, 90]); window.__rb.advance(3); window.__rb.spectate(null); window.__rb.advance(2); }],
];
for (const [name, fn] of steps) {
  await page.evaluate(fn); const is = await count(), fresh = is.programs.filter((p) => !was.programs.includes(p));
  console.log(`${name}: +${fresh.length} shaders, +${is.geometries - was.geometries} meshes, +${is.textures - was.textures} pictures`); for (const f of fresh) console.log("    " + f);
  was = is;
}
const late = was.programs.length - first.programs.length; console.log(late ? `MADE IN PLAY: ${late} shaders` : "no shader was built in play", bad.length ? "ERRORS " + bad : ""); await b.close(); process.exit(late > (Number(process.env.ALLOW) || 0) || bad.length ? 1 : 0);
