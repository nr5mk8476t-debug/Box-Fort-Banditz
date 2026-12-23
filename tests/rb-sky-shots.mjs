// RB26.2: every silly cloud and the duck moon, from a rooftop. Usage: node tests/rb-sky-shots.mjs <dir>
import { chromium } from "playwright"; import { mkdirSync } from "node:fs"; import { join } from "node:path";
const OUT = process.argv[2] ?? "sky", BASE = process.env.BASE ?? "http://localhost:4183"; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 960, height: 600 } })).newPage(), bad = []; page.on("pageerror", (e) => bad.push(String(e))); page.on("console", (m) => { if (!/ReadPixels/.test(m.text()) && (m.type() === "error" || /shader|WebGL/i.test(m.text()))) bad.push(m.text().slice(0, 700)); });
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&rounds=0&hour=12&name=Blake`); await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
await page.addStyleTag({ content: "#hud,#perf,#banner,#label,#clock{display:none!important}" }); await page.evaluate(() => window.__rb.advance(20));
const look = async (name, dx, dy, dz, fov) => { await page.evaluate((c) => { window.__rb.spectate(c); window.__rb.advance(3); }, [0, 34, 0, dx * 100, 34 + dy * 100, -dz * 100, fov]); await page.screenshot({ path: join(OUT, name + ".png") }); };
for (let k = 0; k < 6; k++) { const a = (k / 6 + 0.035) * 6.2832, e = 0.44 + 0.09 * Math.sin(k * 2.4); await look("cloud-" + k, Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e), 40); }
await page.evaluate(() => { history.replaceState(null, "", "?hour=23"); window.__rb.hour?.(23); });
await look("moon", -0.42, 0.62, -0.5, 36); await look("moon-wide", -0.42, 0.4, -0.5, 75);
console.log(bad.length ? "ERRORS\n" + [...new Set(bad)].slice(0, 4).join("\n") : "no errors"); await b.close();
