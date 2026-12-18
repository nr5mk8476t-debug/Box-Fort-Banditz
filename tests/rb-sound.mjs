// A6: the sound engine, measured (nobody here can hear it). The SOUND TEST page, direction, the voice limit.
// Usage: node tests/rb-sound.mjs <dir>   (preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "sound", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--autoplay-policy=no-user-gesture-required"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
await page.goto(`${BASE}/?sounds&test=1`);
await page.waitForSelector("#st-list button");
const n = await page.locator("#st-list button").count();
check(`the page lists every sound (${n} buttons)`, n >= 60);
await page.mouse.click(800, 20); // (the first click turns the sound on)
await page.waitForTimeout(300);
const ears = () => page.evaluate(() => window.__rb.ears());
// the loudest each ear gets over a short while, as a sound plays
const listen = async (ms = 500) => { let l = 0, r = 0; const t = Date.now(); while (Date.now() - t < ms) { const e = await ears(); l = Math.max(l, e.l); r = Math.max(r, e.r); await page.waitForTimeout(25); } return { l, r }; };
const from = async (dx) => { await page.waitForTimeout(700); await page.evaluate((dx) => window.__rb.soundAt("alarm", dx, 0.01, "shop", 1), dx); return listen(); };
const mid = await from(0), left = await from(-8), right = await from(8);
console.log("  ears (left, right): middle", mid.l.toFixed(3), mid.r.toFixed(3), "| from the left", left.l.toFixed(3), left.r.toFixed(3), "| from the right", right.l.toFixed(3), right.r.toFixed(3));
check("a sound in front is heard", mid.l > 0.005 && mid.r > 0.005);
check("a sound in front is the same in both ears", Math.abs(mid.l - mid.r) < 0.25 * Math.max(mid.l, mid.r));
check("a sound to the left is louder in the left ear", left.l > left.r * 1.5);
check("a sound to the right is louder in the right ear", right.r > right.l * 1.5);
await page.waitForTimeout(900);
await page.click("#st-storm");
const storm = await ears(); let peak = 0;
for (let i = 0; i < 20; i++) { const e = await ears(); peak = Math.max(peak, e.l, e.r); await page.waitForTimeout(25); }
console.log("  sixty at once:", storm.voices, "playing,", storm.dropped, "dropped, loudest ear", peak.toFixed(3));
check("sixty sounds at once: no more than the limit play", storm.voices <= 64 && storm.dropped > 0);
check("sixty sounds at once: the output stays below full scale", peak < 0.7);
await page.screenshot({ path: join(OUT, "sound-test-page.png") });
// every sound plays without an error
await page.waitForTimeout(1500);
const played = await page.evaluate(async () => { const b = [...document.querySelectorAll("#st-list button")]; let n = 0; for (const x of b) { x.click(); n++; await new Promise((r) => setTimeout(r, 60)); } return n; });
check(`every sound plays without an error (${played})`, played === n && errors.length === 0);
if (errors.length) console.log(errors.slice(0, 5).join("\n"));
await browser.close();
console.log(ok ? "SOUND: ALL OK" : "SOUND: FAILED");
process.exit(ok ? 0 : 1);
