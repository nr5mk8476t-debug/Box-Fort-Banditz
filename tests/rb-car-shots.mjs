// RB10: pictures of the traffic from above and from the kerb (which lane, which way round). Usage: node tests/rb-car-shots.mjs <dir>
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto("http://localhost:4183/?solo&test=1&map=city&clock=manual&bots=0&hud=0&night=0&name=Blake");
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
const D = process.argv[2];
const shot = async (name, cam, ticks) => { await page.evaluate((x) => window.__rb.skip(x), ticks); await page.evaluate((x) => window.__rb.spectate(x), cam); await page.evaluate(() => window.__rb.advance(4)); await page.screenshot({ path: `${D}/${name}.png` }); };
await shot("cars-east-avenue-from-above", [85, 40, -0.1, 85, 0, 0, 60], 300);
await shot("cars-roundabout-from-above", [0, 95, -0.1, 0, 0, 0, 62], 200);
await shot("cars-street-level", [70, 2.2, -14, 62, 1.0, 20, 70], 150);
console.log("errors", errors);
await browser.close();
