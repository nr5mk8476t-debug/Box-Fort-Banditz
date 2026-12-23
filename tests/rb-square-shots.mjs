// RB27.0: Central Square's grey-box: from overhead, at player height, by night, and what each view costs.
// Usage: node tests/rb-square-shots.mjs <dir>   ONLY=plan,centre  LEVEL=6  HOUR=11
import { chromium } from "playwright"; import { mkdirSync } from "node:fs"; import { join } from "node:path";
const OUT = process.argv[2] ?? "square", BASE = process.env.BASE ?? "http://localhost:4183", ONLY = process.env.ONLY?.split(","), HOUR = process.env.HOUR ?? "10", LEVEL = process.env.LEVEL ?? "6"; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), bad = [], costs = []; page.on("pageerror", (e) => bad.push(String(e))); page.on("console", (m) => { if (!/ReadPixels/.test(m.text()) && (m.type() === "error" || /sign sheet|shader/i.test(m.text()))) bad.push(m.text().slice(0, 300)); });
await page.goto(`${BASE}/?solo&test=1&map=city&square=${process.env.OLD ? 0 : 1}&fort=${LEVEL}&clock=manual&bots=0&rounds=0&hour=${HOUR}&night=${HOUR > 20 || HOUR < 5 ? 1 : 0}&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 }); await page.waitForFunction(() => window.__rb.warmed(), null, { timeout: 60000 }); await page.addStyleTag({ content: "#hud,#perf,#banner,#label,#clock{display:none!important}" }); await page.evaluate(() => window.__rb.advance(40));
const shot = async (n) => { await page.screenshot({ path: join(OUT, `${n}${HOUR > 20 ? "-night" : ""}.png`) }); const p = await page.evaluate(() => window.__rb.perf()); costs.push({ view: n, draws: p.draws, triangles: p.triangles, "+shadow draws": p.shadowDraws, heapMB: Math.round(p.heapMB) }); };
const cam = async (n, c) => { if (ONLY && !ONLY.includes(n)) return; await page.evaluate((c) => { window.__rb.spectate(c); window.__rb.advance(4); }, c); await shot(n); };
const eyes = async (n, x, z, yaw, pitch = 0) => { if (ONLY && !ONLY.includes(n)) return; await page.evaluate(([x, z, yaw, pitch]) => { window.__rb.spectate(null); window.__rb.place(window.__rb.slot(), x, z, 0); window.__rb.look(yaw, pitch); window.__rb.drive({ yaw, pitch }); window.__rb.advance(40); }, [x, z, yaw, pitch]); await shot(n); };
await cam("plan", [0, 92, 0, 0, 0, 0, 58]); await cam("concept-angle", [0, 40, -58, 0, 2, -2, 60]);
await eyes("from-your-gate", 21.5, 12.6, Math.PI + 0.75, 0.12); await eyes("centre", 8.5, 0, -Math.PI / 2, 0.22); await eyes("merchants-west", -7, 0, -Math.PI / 2 - 0.05, 0.08); await eyes("south-way-in", 0, -39, 0, 0.12); await eyes("in-your-fort", 21.6, 24, Math.PI + 0.35, 0.02);
await cam("across-four-forts", [-33, 9, -13, 20, 3, 16, 70]);
console.table(costs); console.log(bad.length ? "ERRORS\n" + [...new Set(bad)].slice(0, 5).join("\n") : "no errors"); await b.close();
