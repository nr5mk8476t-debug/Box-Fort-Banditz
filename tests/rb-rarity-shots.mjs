// RB22.3: the loot RARITY highlight, three ways, for Blake to choose between: "A" a thin coloured line outside the
// black outline, "B" a coloured rim on the thing itself, "C" both (stronger the rarer). One of each rarity in a row in
// the street, by day and by night, and the music shop's counter (loot among decoration) the same three ways.
// Usage: node tests/rb-rarity-shots.mjs <dir>   (preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "rarity", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t);
const ROW = ["toolbox", "amplifier", "award_trophy", "hifi_amp", "diamond_pigeon"]; // common .. legendary
const costs = {};
for (const [mode, night] of [["0", 0], ["A", 0], ["B", 0], ["C", 0], ["C", 1]]) {
  await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=${night}&name=Blake&rare=${mode}`);
  await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
  await adv(20);
  const slot = await ev(() => window.__rb.slot()), me = await ev(() => window.__rb.me());
  // a row across the pavement 3.2 m in front of where you stand, facing you
  const x0 = me.x, z0 = me.z, yaw = 0;
  const ids = []; for (let i = 0; i < ROW.length; i++) ids.push(await ev(([k, x, z]) => window.__rb.putItem(k, x, 0, z, Math.PI), [ROW[i], x0 + (i - 3.3) * 1.0, z0 + 3.4]));
  await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, -0.22); window.__rb.drive({ yaw: y, pitch: -0.22 }); }, [slot, x0 - 1.3, z0, yaw]);
  await adv(40);
  const tag = `${mode === "0" ? "0-off" : mode}${night ? "-night" : ""}`;
  await page.screenshot({ path: join(OUT, `rarity-row-${tag}.png`) });
  const p = await ev(() => window.__rb.perf()); costs["row " + tag] = p;
  if (!night) { // from 16 m back: it should have faded most of the way
    await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, -0.08); window.__rb.drive({ yaw: y, pitch: -0.08 }); }, [slot, x0 - 1.3, z0 - 13, yaw]); await adv(30);
    await page.screenshot({ path: join(OUT, `rarity-far-${tag}.png`) });
    const site = await ev(() => window.__rb.shopSite("bass")), P = (u, v) => [site.x0 + u * site.ux + v * site.vx, site.z0 + u * site.uz + v * site.vz];
    const [x, z] = P(6.6, 9.9), [tx, tz] = P(6.6, 13);
    await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, -0.2); window.__rb.drive({ yaw: y, pitch: -0.2 }); }, [slot, x, z, Math.atan2(tx - x, tz - z)]); await adv(30);
    await page.screenshot({ path: join(OUT, `rarity-shop-${tag}.png`) });
    costs["shop " + tag] = await ev(() => window.__rb.perf());
  }
  console.log(mode, night ? "night" : "day", "items placed:", ids.filter(Boolean).length);
}
for (const [k, c] of Object.entries(costs)) console.log(k.padEnd(16), String(c.draws).padStart(5), String(c.triangles).padStart(9));
if (errors.length) console.log("page errors:", errors.slice(0, 4));
await browser.close();
