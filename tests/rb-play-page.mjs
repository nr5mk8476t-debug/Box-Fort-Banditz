// RB26.1: the packed play page, inside a sandboxed frame with a strict content policy, played through the MENU as a person would.
import { chromium } from "playwright";
const URL_ = process.argv[2] ?? "http://localhost:4190/frame", OUT = process.argv[3] ?? "play-page.png";
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), bad = [];
page.on("pageerror", (e) => bad.push("page: " + e)); page.on("console", (m) => { if (m.type() === "error") bad.push(m.text().slice(0, 300)); });
await page.goto(URL_); const f = page.frames()[1] ?? page.mainFrame();
await f.waitForSelector("#btn-play, [data-card=play], #title button", { timeout: 60000 }); await page.waitForTimeout(6000);
await page.screenshot({ path: OUT.replace(".png", "-menu.png") });
console.log("buttons:", await f.evaluate(() => [...document.querySelectorAll("#title button")].filter((x) => x.offsetParent).map((x) => `${x.id}:${x.textContent.trim().slice(0, 24)}`).join(" | ")));
await f.evaluate(() => { const p = [...document.querySelectorAll("#title button")].find((x) => /^\s*play\b/i.test(x.textContent) && x.offsetParent); p?.click(); }); await page.waitForTimeout(1200);
await f.evaluate(() => document.getElementById("solo")?.click());
await page.waitForTimeout(22000); await page.keyboard.down("w"); await page.waitForTimeout(3000); await page.keyboard.up("w"); await page.screenshot({ path: OUT });
console.log("state:", await f.evaluate(() => ({ title: !document.getElementById("title")?.classList.contains("hidden"), clock: document.getElementById("clock")?.textContent, hud: !!document.getElementById("hud")?.offsetParent })));
console.log(bad.length ? "ERRORS\n" + [...new Set(bad)].slice(0, 10).join("\n") : "no errors"); await b.close();
