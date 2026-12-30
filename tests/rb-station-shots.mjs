// RB12: pictures of the police station: the front, and each room. Usage: node tests/rb-station-shots.mjs <dir>  (preview on 4183; NIGHT=1 for night)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "station", BASE = process.env.BASE ?? "http://localhost:4183", NIGHT = process.env.NIGHT === "1" ? 1 : 0;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error" || /sign sheet/.test(m.text())) errors.push(m.text()); });
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&hud=0&night=${NIGHT}&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
await page.waitForFunction(() => window.__rb.warmed(), null, { timeout: 180000, polling: 200 }); // (RB40: until it is, getting ready draws small pictures of its own between ours, and one in ten of these came out empty)
const adv = (t) => page.evaluate((x) => window.__rb.advance(x), t);
await adv(30);
const st = (await page.evaluate(() => window.__rb.map())).shops.find((s) => s.id === "police");
if (!st) throw new Error("no police station on the map");
// the station's own plan coordinates (u along the front, v into the building) -> the world: it faces east onto Binbag Avenue
const X = (v) => st.door[0] - 1.5 - v + 0, Z = (u) => st.door[1] + (u - 12);
const FILL = process.env.FILL?.split(",").map(Number); // FILL=6,16,3: so many big things, small things and this gear confiscated first
if (FILL) { console.log("on the books:", await page.evaluate(([a, b, g]) => window.__rb.confiscate(0, a, b, g), FILL)); await page.evaluate(() => window.__rb.skip(50)); await adv(4); if (process.env.CELL) { await page.screenshot({ path: join(OUT, "station-0-the-slip.png") }); } await page.evaluate(() => window.__rb.skip(1300)); await adv(6); }
const ONLY = process.env.ONLY?.split(",");
const eyes = async (name, u, v, tu, tv, pitch = 0, up = 0) => {
  if (ONLY && !ONLY.some((o) => name.startsWith(`station-${o}-`))) return;
  const x = X(v), z = Z(u), yaw = Math.atan2(X(tv) - x, Z(tu) - z);
  await page.evaluate(([a, b, y, p, h]) => { window.__rb.place(window.__rb.slot(), a, b, h); window.__rb.look(y, p); window.__rb.drive({ yaw: y, pitch: p }); }, [x, z, yaw, pitch, up]);
  await adv(24);
  const to = { path: join(OUT, `${name}${NIGHT ? "-night" : ""}.png`), timeout: 60000 }; await page.screenshot(to).catch(() => page.screenshot(to)); // (software drawing can miss one)
  const p = await page.evaluate(() => window.__rb.perf());
  console.log(name, "draws", p.draws, "triangles", p.triangles);
};
await eyes("station-1-front", 12, -11, 12, 0, 0.2);
await eyes("station-1b-oblique", 27, -13, 11, 2, 0.16);
await eyes("station-1c-the-way-in", 12, -4.2, 12, 5, 0.1);
await eyes("station-1d-oblique-left", -5, -10, 9, 0, 0.12);
await eyes("station-1e-the-back", 6, 25, 13, 22, 0.1);
await eyes("station-2-reception", 12, 0.8, 12, 6, -0.05);
await eyes("station-3-booking-and-cell", 11.5, 9.2, 4, 18, -0.05);
await eyes("station-4-the-cell-bars", 9.6, 17, 3, 18, -0.05);
await eyes("station-5-coffee-lounge", 14.9, 9.0, 21, 12, -0.12);
await eyes("station-6-evidence-room", 15.2, 17.9, 22, 18.5, -0.05);
await eyes("station-6b-exhibits", 22.0, 20.6, 17.5, 15.2, -0.05);
await eyes("station-6c-lockers-and-hatch", 19.6, 19.0, 14.4, 20.4, -0.08);
await eyes("station-3b-copier-and-wanted", 10.2, 13.0, 12.6, 7.6, 0);
await eyes("station-2b-way-out", 9.0, 7.0, 15.5, 0.2, 0);
await eyes("station-2c-employee", 7.5, 3.6, 7.2, 7.4, 0.12);
await eyes("station-7-the-stairs", 3.4, 13.0, 0.8, 9, 0.25);
await eyes("station-8-upstairs-detectives", 1.2, 6.8, 12, 2, -0.1, 3.38);
await eyes("station-9-the-chiefs-office", 16.6, 6.6, 21, 2.5, -0.12, 3.38);
await eyes("station-10-the-chief-overlooks-the-avenue", 22, 6.4, 19.5, -6, -0.2, 3.38);

if (errors.length) console.log("page errors:", errors); else console.log("no page errors");
await browser.close();
