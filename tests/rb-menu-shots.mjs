// RB4: screenshots of the title, HOW TO PLAY, SETTINGS, an invite link, first person with loot, and the pause card.
// Usage: node tests/rb-menu-shots.mjs <dir> (rebuild preview on 4183).
import { chromium } from "playwright";
const OUT = process.argv[2], BASE = "http://localhost:4183";
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });

await page.goto(BASE + "/");
await page.waitForSelector("#title:not(.hidden)");
await page.waitForTimeout(2500);
await shot("01-title");
await page.click("#btn-how"); await page.waitForTimeout(300); await shot("02-how-to-play");
await page.click("#btn-how-close");
await page.click("#btn-settings"); await page.waitForTimeout(300); await shot("03-settings");
await page.click("#btn-settings-close");
await page.goto(BASE + "/?room=ABCDE"); await page.waitForTimeout(1500); await shot("04-invite");

// in play (test mode: no mouse capture needed)
await page.goto(BASE + "/?solo&test=1");
await page.waitForFunction(() => window.__rb?.status() === "live");
await page.waitForTimeout(1200);
const map = await page.evaluate(() => window.__rb.map());
const me = await page.evaluate(() => window.__rb.me());
// walk to the duck and take it
const duck = map.duckHome;
const yawTo = (x, z, m) => Math.atan2(x - m.x, z - m.z);
await page.evaluate(([y]) => window.__rb.drive({ yaw: y, mz: 1, sprint: true }), [yawTo(duck.x, duck.z, me)]);
await page.waitForTimeout(700);
await shot("05-sprint");
for (let i = 0; i < 40; i++) {
  const m = await page.evaluate(() => window.__rb.me());
  if (Math.hypot(m.x - duck.x, m.z - duck.z) < 1.6) break;
  await page.evaluate(([y]) => window.__rb.drive({ yaw: y, mz: 1 }), [yawTo(duck.x, duck.z, m)]);
  await page.waitForTimeout(120);
}
await page.evaluate(() => window.__rb.drive({ mz: 0 }));
await page.waitForTimeout(400);
await shot("06-at-duck");
await page.evaluate(() => window.__rb.interact());
await page.waitForTimeout(900);
await shot("07-carrying");
await page.evaluate(() => { window.__rb.look(0.4, -0.1); window.__rb.drive({ yaw: 0.4, mz: 1 }); });
await page.waitForTimeout(600);
await shot("08-carrying-walk");
console.log("stats", JSON.stringify(await page.evaluate(() => { const p = window.__rb.perf(); return { fov: null, meshes: p.meshes, draws: p.draws, tris: p.triangles }; })));

// the pause card (a real visit: headless can't capture the mouse, so the card comes up)
await page.goto(BASE + "/?solo");
await page.waitForTimeout(2500);
await shot("09-pause");
console.log("errors", errs);
await b.close();
