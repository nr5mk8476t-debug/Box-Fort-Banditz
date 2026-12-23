// RB26.1: the new light in a real, running solo match: no errors, the sky follows the match clock, F4 flips old and new,
// every graphics setting works, and what each costs. (Software renderer: compare the numbers with each other only.)
import { chromium } from "playwright";
const BASE = process.env.BASE ?? "http://localhost:4183"; let ok = true;
const check = (w, g) => { console.log(`  ${g ? "ok  " : "FAIL"} ${w}`); if (!g) ok = false; };
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(), errors = [];
page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (!/ReadPixels/.test(m.text()) && (m.type() === "error" || /shader|WebGL/i.test(m.text()))) errors.push(m.text().slice(0, 400)); });
const ev = (f, a) => page.evaluate(f, a);
await page.goto(`${BASE}/?solo&test=1&map=city&bots=0&rounds=2&ready=1&day=8&dark=6&prep=3&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
const seen = [];
for (let i = 0; i < 11; i++) { await page.waitForTimeout(1700); seen.push(await ev(() => { const l = window.__rb.light(); return { hour: +l.hour.toFixed(1), night: +l.night.toFixed(2), phase: window.__rb.match()?.tod.phase }; })); }
console.log("  " + seen.map((s) => `${s.phase} ${s.hour}h`).join(" | "));
check("the sun crosses the sky by day", seen.some((s) => s.phase === "day" && s.night < 0.05)); check("and it gets dark at night", seen.some((s) => s.phase === "night" && s.night > 0.7));
const cost = async () => { const t0 = await ev(() => window.__rb.light().city.cityTimes); await page.waitForTimeout(2500); return ev((t0) => { const p = window.__rb.perf(), l = window.__rb.light(); return { ms: +p.p50.toFixed(0), draws: p.draws, tris: p.triangles, movingDraws: p.shadowDraws, movingTris: p.shadowTriangles, cityDraws: l.city.cityDraws, cityTris: l.city.cityTriangles, cityRedraws: l.city.cityTimes - t0, on: l.on }; }, t0); };
const rows = [];
for (const g of [2, 1, 0]) { await ev((g) => window.__rb.setting({ graphics: g }), g); rows.push({ setting: ["Performance", "Balanced", "High"][g], ...(await cost()) }); }
await ev(() => window.__rb.setting({ graphics: 2 }));
await page.keyboard.press("F4"); rows.push({ setting: "High, OLD look (F4)", ...(await cost()) }); check("F4 turns it off", !rows.at(-1).on);
await page.keyboard.press("F4"); await page.waitForTimeout(500); check("F4 turns it back on", await ev(() => window.__rb.light().on));
console.table(rows);
check("no errors on the page", errors.length === 0); if (errors.length) console.log([...new Set(errors)].slice(0, 5).join("\n"));
await b.close(); console.log(ok ? "LIGHT: ALL OK" : "LIGHT: FAILED"); process.exit(ok ? 0 : 1);
