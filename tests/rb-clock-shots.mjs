// RB8: the day and night clock in the city, checked in the browser: day at the start, night after three minutes,
// morning again a minute and a half later. Usage: node tests/rb-clock-shots.mjs <dir>   (rebuild preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const OUT = process.argv[2] ?? "clock", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
const state = async () => page.evaluate(() => ({ text: document.getElementById("clock").textContent, night: document.getElementById("clock").classList.contains("night"), tick: window.__rb.hostSim().tick }));
const skip = (n) => page.evaluate((x) => { window.__rb.skip(x); window.__rb.advance(30); }, n);
let fails = 0;
const check = (what, ok, got) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : ": " + JSON.stringify(got)}`); if (!ok) fails++; };
await page.evaluate(() => window.__rb.advance(60));
let s = await state();
check("it starts in daylight on day 1", /^DAY 1 · [23]:/.test(s.text) && !s.night, s);
await page.screenshot({ path: join(OUT, "1-day.png") });
await skip(180 * 60 - s.tick + 30);
s = await state();
check("after three minutes it is night 1", /^NIGHT 1 · [01]:/.test(s.text) && s.night, s);
await page.screenshot({ path: join(OUT, "2-night-falls.png") });
await skip(90 * 60);
s = await state();
check("a minute and a half later it is day 2", /^DAY 2 · [23]:/.test(s.text) && !s.night, s);
await page.screenshot({ path: join(OUT, "3-morning.png") });
check("no page errors", errors.length === 0, errors);
console.log(fails ? `${fails} FAILED` : "all passed");
await browser.close();
process.exit(fails ? 1 : 0);
