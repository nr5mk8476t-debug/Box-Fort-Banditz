// RB23.0: a whole (short) MATCH in the browser, solo on the city: the countdown, the round clock, banking by standing
// in your fort, the warnings, losing what you still carry at the bell, the preparation, and the scoreboard at the end.
// Usage: node tests/rb-match-shots.mjs <dir>   (rebuild preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "match", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
let ok = true; const check = (what, good, got) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}${good || got === undefined ? "" : ": " + JSON.stringify(got)}`); if (!good) ok = false; };
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => { if (x > 8) window.__rb.skip(x - 4); window.__rb.advance(Math.min(x, 4)); }, t), skip = (t) => ev((x) => window.__rb.skip(x), t);
const shot = (name) => page.screenshot({ path: join(OUT, name + ".png") });
// two rounds: a 40 s day, a 20 s night, 12 s to prepare, a 4 s countdown
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&name=Blake&rounds=2&day=40&dark=20&prep=12&ready=4`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
await adv(30);
const text = (id) => ev((i) => document.getElementById(i)?.textContent ?? "", id), M = () => ev(() => window.__rb.match());
const slot = await ev(() => window.__rb.slot()), map = await ev(() => window.__rb.map()), fort = map.forts[slot].mat;
let m = await M();
check(`the match has its clock (${JSON.stringify(m.clock)})`, m.clock.rounds === 2 && m.clock.day === 40 && m.clock.prep === 12);
check(`the countdown: "${await text("clock")}"`, /GET READY/.test(await text("clock")) && m.tod.phase === "ready");
const me0 = await ev(() => window.__rb.me());
await ev(() => window.__rb.drive({ mz: 1 })); await adv(60);
{ const me = await ev(() => window.__rb.me()); check("held at the start line", Math.hypot(me.x - me0.x, me.z - me0.z) < 0.05); }
await adv(70); await shot("match-1-the-countdown");
await adv(60); await ev(() => window.__rb.advance(60)); // (drawn: your own steps are only taken in drawn frames)
{ const me = await ev(() => window.__rb.me()); m = await M(); check(`GO: the day has begun and you are off ("${await text("clock")}")`, m.tod.phase === "day" && Math.hypot(me.x - me0.x, me.z - me0.z) > 2 && /ROUND 1\/2 · DAY/.test(await text("clock"))); }
await ev(() => window.__rb.drive({ mz: 0 }));
// banking: stand in your fort with something
await ev(([s, x, z]) => window.__rb.place(s, x, z, 0), [slot, fort.x, fort.z]); await adv(10);
await ev((s) => window.__rb.give(s, "toolbox"), slot); await adv(40);
check("you have a toolbox", (await ev(() => window.__rb.inv())).held > 0);
await adv(60 * 4);
m = await M(); check("the banking bar is counting", m.bankAt > 0 && !(await ev(() => document.getElementById("bankbar").classList.contains("hidden"))));
await shot("match-2-banking-in-your-fort");
await skip(60 * 6); await adv(60);
{ const inv = await ev(() => window.__rb.inv()); check(`ten seconds: banked (stash ${inv.bank.length})`, inv.held === 0 && inv.bank.length === 1); }
// carry something away and be caught out by the bell
await ev(([s, x, z]) => window.__rb.place(s, x, z, 0), [slot, map.sellPad.x, map.sellPad.z]); await adv(10);
await ev((s) => window.__rb.give(s, "power_drill"), slot); await adv(30);
{ const inv = await ev(() => window.__rb.inv()); check("you are carrying a drill, away from home", inv.held > 0 || inv.pockets.length > 0, inv); }
for (let i = 0; i < 200 && (await M()).tod.phase === "day"; i++) await skip(30);
await adv(8);
m = await M(); check(`night falls ("${await text("clock")}")`, m.tod.phase === "night");
await skip(60 * 10 - 20); await adv(40); await shot("match-3-ten-seconds-left");
for (let i = 0; i < 200 && (await M()).tod.phase === "night"; i++) await skip(20);
await adv(20);
{ const inv = await ev(() => window.__rb.inv()), me = await ev(() => window.__rb.me()); m = await M();
  check(`TIME: the preparation ("${await text("clock")}")`, m.tod.phase === "prep" && /PREPARE/.test(await text("clock")));
  check("the drill you were still carrying is lost", inv.held === 0 && inv.pockets.length === 0 && inv.bank.length === 1, inv);
  check("and you are back at your fort", Math.hypot(me.x - me0.x, me.z - me0.z) < 3); }
await shot("match-4-time-the-preparation");
// sell what was banked, then let the second round run out
await ev(([s, x, z]) => window.__rb.place(s, x, z, 0), [slot, map.sellPad.x, map.sellPad.z]); await adv(20);
await ev(() => { const r = window.__rb.inv().bank[0]; window.__rb.act("sell", r.id); }); await adv(20);
{ const inv = await ev(() => window.__rb.inv()); check(`selling is open in the preparation ($${inv.cash})`, inv.cash > 0 && inv.bank.length === 0); }
for (let i = 0; i < 400 && !(await M()).over; i++) await skip(60);
await adv(40);
m = await M();
check("the match is over and there is a winner", !!m.over && m.over.winner === slot && m.over.scores[0].total > 0, m.over);
await adv(160); check("the scoreboard is on screen", /WIN/.test(await text("results")) && /\$/.test(await text("results")) && /Time ran out/.test(await text("results")));
await shot("match-5-the-scoreboard");
if (errors.length) { ok = false; console.log("page errors:", errors.slice(0, 4)); }
await browser.close();
console.log(ok ? "\nMATCH: ALL OK" : "\nMATCH: FAILED"); process.exit(ok ? 0 : 1);
