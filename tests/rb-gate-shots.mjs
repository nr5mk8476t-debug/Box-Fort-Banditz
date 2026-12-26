// RB37: a gate, a break-in and the banking card, seen and checked in a real page. Usage: node tests/rb-gate-shots.mjs <dir>  (preview on 4183). W=960
import { chromium } from "playwright"; import { mkdirSync } from "node:fs"; import { join } from "node:path";
const OUT = process.argv[2] ?? "gates", W = +(process.env.W ?? 1280); mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), page = await (await browser.newContext({ viewport: { width: W, height: Math.round(W * 9 / 16) } })).newPage(), errs = []; page.on("pageerror", (e) => errs.push(String(e)));
let bad = 0; const ok = (what, good, more = "") => { console.log(`${good ? "ok  " : "FAIL"} ${what} ${more}`); if (!good) bad++; };
await page.goto(`http://localhost:4183/?solo&test=1&map=city&clock=manual&bots=1&rounds=3&ready=0&day=600&dark=60&name=Blake`); await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
const ev = (f, a) => page.evaluate(f, a), q = (n) => ev((n) => window.__rb.quick(n), n), shot = async (n) => { await q(2); await page.screenshot({ path: join(OUT, n + ".png") }); console.log("  pic", n); }, text = (s) => ev((s) => document.querySelector(s)?.textContent ?? "", s);
const PART = process.env.PART ?? "all";
if (PART !== "bank") {
await q(30); await ev(() => { window.__rb.fortSet(1, 3); window.__rb.stashGive(1, 14); }); await q(60);
const g = await ev(() => window.__rb.gateAt(1)), look = g.out > 0 ? Math.PI : 0;
await ev(([g, look]) => { window.__rb.place(0, g.x, g.z + g.out * 1.4); window.__rb.look(look, 0); }, [g, look]); await q(40);
ok("no pick: it says so", /Requires a lockpick/.test(await text("#prompt")), await text("#prompt")); await shot("1-locked");
await ev(() => window.__rb.picksSet(0, 1)); await q(20); ok("with one: PICK THE LOCK", /PICK THE LOCK/.test(await text("#prompt"))); await page.keyboard.press("KeyE"); await q(10);
ok("the lock comes up, three pins", (await ev(() => window.__rb.lock()?.pins)) === 3); await shot("2-picking");
for (let i = 0; i < 1500; i++) { const l = await ev(() => { const l = window.__rb.lock(); if (!l || l.solved) return null; const want = l.order[l.set]; if (l.sel !== want) window.__rb.lockSelect(want); if (window.__rb.lockGreen(want)) window.__rb.lockPress(); return 1; }); if (!l) break; await ev(() => window.__rb.advance ? window.__rb.quick(2) : 0); }
await q(12); const st = await ev(() => window.__rb.gates()); ok("open, and the pick is spent", st.passes.length === 1 && st.picks === 0, JSON.stringify(st.passes)); ok("a countdown", /Gate unlocked · \d+s/.test(await text("#gatebar")), await text("#gatebar")); await shot("3-open");
await ev((look) => window.__rb.look(look, 0), look); await page.keyboard.down("KeyW"); await q(100); await page.keyboard.up("KeyW"); await shot("4-inside"); await q(60 * 9); ok("time's up: told to go", /Get out/.test(await text("#gatebar")), await text("#gatebar")); await shot("5-get-out"); await q(60 * 7);
const me = await ev(() => window.__rb.me?.() ?? null); ok("put out on the pavement", (await text("#gatebar")) === "", JSON.stringify(me && { x: me.x, z: me.z }));
}
if (PART !== "gate") { // the banking card: three things a second or two apart, then one more thrown in
const y = await ev(() => window.__rb.fortAt(0).yard); await ev((y) => window.__rb.place(0, y.x, y.z), y); for (const [id, n] of [["power_drill", 70], ["claw_hammer", 60], ["claw_hammer", 40], ["gold_tape", 80], ["radio", 10]]) { const r = await ev((id) => window.__rb.pocket(id), id); void r; await q(n); }
ok("the card lists them", (await ev(() => document.querySelectorAll("#bankq li").length)) >= 2, (await text("#bankq")).slice(0, 160)); await shot("6-banking"); await q(60 * 6); await shot("7-banked");
for (const s of [0, 1, 2, 3]) { const G = await ev((s) => window.__rb.gateAt(s), s); await ev(([G]) => window.__rb.spectate([G.x + 3.2, 2.1, G.z + G.out * 7.5, G.x, 1.9, G.z, 60]), [G]); await q(6); await shot(`8-plate-${s}`); }
}
ok("no page errors", !errs.length, errs.join(" | ")); console.log(bad ? `${bad} FAILED` : "ALL OK"); await browser.close(); process.exit(bad ? 1 : 0);
