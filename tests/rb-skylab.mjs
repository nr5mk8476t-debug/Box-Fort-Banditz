// RB26.2: THE SKY LAB, opened from the menu as a person would, in the packed page inside its sandboxed frame.
import { chromium } from "playwright"; import { mkdirSync } from "node:fs"; import { join } from "node:path";
const URL_ = process.env.PLAY ?? "http://localhost:4190/frame", OUT = process.argv[2] ?? "skylab"; mkdirSync(OUT, { recursive: true }); let ok = true;
const check = (w, g) => { console.log(`  ${g ? "ok  " : "FAIL"} ${w}`); if (!g) ok = false; };
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), bad = []; page.on("pageerror", (e) => bad.push(String(e))); page.on("console", (m) => { if (!/ReadPixels|404/.test(m.text()) && (m.type() === "error" || /shader|WebGL|warm-up/i.test(m.text()))) bad.push(m.text().slice(0, 300)); });
await page.goto(URL_); const f = page.frames()[1] ?? page.mainFrame(); await f.waitForSelector("#m-play", { timeout: 60000 }); await page.waitForTimeout(2500);
await f.locator("#m-play").click(); await f.locator("#skylab-go").waitFor({ state: "visible" }); await page.waitForTimeout(700); await page.screenshot({ path: join(OUT, "play-card.png") }); await f.locator("#skylab-go").click();
const pressed = Date.now();
await f.waitForFunction(() => document.getElementById("skylab") && document.getElementById("title").classList.contains("hidden") && document.getElementById("loading").classList.contains("hidden"), null, { timeout: 60000 });
console.log(`  (from the button to playing: ${((Date.now() - pressed) / 1000).toFixed(1)} s in software)`); await page.waitForTimeout(1200);
// (only what a player can see: the panel itself)
const lab = () => f.evaluate(() => ({ hour: Number(document.getElementById("sl-hour").value), name: document.getElementById("sl-name").textContent, mouse: document.getElementById("skylab").classList.contains("free"), shown: !document.getElementById("skylab").classList.contains("hidden"), paused: !document.getElementById("pause").classList.contains("hidden") }));
const a = await lab(); await page.waitForTimeout(3000); const c = await lab(); check(`the panel is up and the day runs by itself (${a.hour.toFixed(1)} to ${c.hour.toFixed(1)})`, c.shown && c.hour !== a.hour && !c.paused);
await page.mouse.move(640, 500); await page.mouse.wheel(0, 100); await page.mouse.wheel(0, 100); await page.waitForTimeout(700); const d = await lab(); await page.waitForTimeout(1200); const e = await lab(); check(`the wheel moves the sun, and holds it there (${d.hour.toFixed(2)})`, d.hour !== c.hour && d.hour === e.hour);
await page.keyboard.press("t"); await page.waitForTimeout(700); check("T frees the mouse without pausing", (await lab()).mouse && !(await lab()).paused);
const box = await f.locator("#sl-hour").boundingBox(); await page.mouse.move(box.x + 10, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width * (17.8 / 24), box.y + box.height / 2, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(1200); const g = await lab(); check(`dragging the slider sets the sun (${g.hour.toFixed(1)}, ${g.name})`, Math.abs(g.hour - 17.8) < 0.8); await page.screenshot({ path: join(OUT, "slider-golden.png") });
await f.locator("#sl-jumps button", { hasText: "Duck moon" }).click(); await page.waitForTimeout(1200); check("the Duck moon button", (await lab()).name === "DUCK MOON"); await page.screenshot({ path: join(OUT, "slider-night.png") });
await page.keyboard.press("t"); await page.waitForTimeout(1200); check("T again goes back to looking round, not paused", !(await lab()).mouse && !(await lab()).paused);
await page.keyboard.press("y"); await page.waitForTimeout(300); const y0 = await lab(); await page.waitForTimeout(1500); check("Y sets it running again", (await lab()).hour !== y0.hour);
check("no errors", bad.length === 0); if (bad.length) console.log([...new Set(bad)].slice(0, 5).join("\n")); await b.close(); console.log(ok ? "SKY LAB: ALL OK" : "SKY LAB: FAILED"); process.exit(ok ? 0 : 1);
