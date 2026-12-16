// RB8: shop staff reacting, in the browser (the city, solo): take something in the keeper's sight in a LOW shop and
// watch him come; then a MID shop (called in, heat) and a HIGH shop (alarm, the guard).
// Usage: node tests/rb-staff-shots.mjs <dir>   (rebuild preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const OUT = process.argv[2] ?? "staff", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=0&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
const adv = (t) => page.evaluate((x) => window.__rb.advance(x), t);
let fails = 0;
const check = (what, ok, got) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : ": " + JSON.stringify(got)}`); if (!ok) fails++; };
await adv(30);
/** stand at a shop's counter stock (in the keeper's sight) and take the nearest thing to hand; returns what happened */
const rob = async (id, shot) => {
  await page.evaluate(() => window.__rb.act("drop")); await adv(20); // (empty hands first)
  const r = await page.evaluate((shop) => window.__rb.staffTest(shop), id);
  await adv(40);
  await page.screenshot({ path: join(OUT, `${shot}-1-spotted.png`) });
  const mid = await page.evaluate(() => ({ staff: window.__rb.staff(), inv: window.__rb.inv(), heat: document.getElementById("heat").textContent }));
  await adv(90);
  await page.screenshot({ path: join(OUT, `${shot}-2-a-moment-later.png`) });
  return { r, mid };
};
{
  const { r, mid } = await rob("screwloose", "1-low");
  check("LOW (Screw Loose): something was in reach and in the keeper's sight", r.ok, r);
  check("the keeper has left his post and is after you", mid.staff.some((s) => s.mode === 1), mid.staff);
  await adv(60 * 6);
  const after = await page.evaluate(() => ({ inv: window.__rb.inv(), staff: window.__rb.staff() }));
  check("he reached you: your hands are empty", after.inv.held === 0, after.inv);
  await page.screenshot({ path: join(OUT, "1-low-3-knocked-out-of-your-hands.png") });
}
{
  const { r, mid } = await rob("spinsin", "2-mid");
  check("MID (Spin & Sin): spotted", r.ok, r);
  check("nobody chases; your heat shows on the HUD", !mid.staff.some((s) => s.mode === 1) && /^(HEAT|WANTED) ★/.test(mid.heat), mid);
}
{
  const { r, mid } = await rob("tickedoff", "3-high");
  check("HIGH (Ticked Off): spotted", r.ok, r);
  check("the guard is after you and the heat went up by two", mid.staff.some((s) => s.mode === 1) && mid.inv.heat >= 3, { r, heat: mid.inv.heat, crew: mid.staff.filter((s) => s.shop === "tickedoff") });
}
check("no page errors", errors.length === 0, errors);
console.log(fails ? `${fails} FAILED` : "all passed");
await browser.close();
process.exit(fails ? 1 : 0);
