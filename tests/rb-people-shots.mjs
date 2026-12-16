// RB22.5: RIVET HARDWARE's people, in the browser (the city, solo): the shopkeeper and the cashier at the counter; a
// punch on the shopkeeper (the cashier ducks, a star if seen); the manager under his office; the manager coming with
// his handsaw; pedestrians browsing the aisles.
// Usage: node tests/rb-people-shots.mjs <dir>   (rebuild preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "people", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
let ok = true; const check = (what, good, got) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}${good || got === undefined ? "" : ": " + JSON.stringify(got)}`); if (!good) ok = false; };
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t);
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=0&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
await adv(20);
const site = await ev(() => window.__rb.shopSite("rivet")), P = (u, v) => [site.x0 + u * site.ux + v * site.vx, site.z0 + u * site.uz + v * site.vz];
const toPlan = (x, z) => { const dx = x - site.x0, dz = z - site.z0; return [dx * site.ux + dz * site.uz, dx * site.vx + dz * site.vz]; };
const slot = await ev(() => window.__rb.slot());
const stand = async (u, v, tu, tv, ty = 1.2, wait = 12) => { const [x, z] = P(u, v), [tx, tz] = P(tu, tv), d = Math.hypot(tx - x, tz - z), pitch = Math.atan2(ty - 1.55, d);
  await ev(([s, x, z, y, p]) => { window.__rb.place(s, x, z, 0); window.__rb.look(y, p); window.__rb.drive({ yaw: y, pitch: p }); }, [slot, x, z, Math.atan2(tx - x, tz - z), pitch]); await adv(wait); };
const staff = async () => (await ev(() => window.__rb.staff())).filter((s) => s.shop === "rivet");
const shot = (name) => page.screenshot({ path: join(OUT, name + ".png") });
const perf = async () => { const p = await ev(() => window.__rb.perf()); return `${p.draws} draws, ${p.triangles} triangles`; };
let crew = await staff();
const post = Object.fromEntries(crew.map((s) => [s.role, toPlan(s.x, s.z)]));
check("Rivet has a shopkeeper, a cashier, a manager and a yard hand", ["cashier", "hand", "keeper", "manager"].every((r) => post[r]), crew);

// 1. the counter: the shopkeeper and DOREEN on the till
await stand(15.0, 5.6, 15.0, 1.1, 1.25); await shot("people-1-the-counter"); console.log("    " + await perf());
// 2. the manager under his office, with his saw
await stand(post.manager[0] + 0.5, post.manager[1] - 4.2, post.manager[0], post.manager[1], 1.1); await shot("people-2-the-manager"); console.log("    " + await perf());
// 3. punch the shopkeeper: he goes down, DOREEN goes under the counter, and it was seen
await stand(post.keeper[0], post.keeper[1] + 1.15, post.keeper[0], post.keeper[1], 1.1);
await ev(() => window.__rb.punch()); await adv(26);
crew = await staff();
check("the shopkeeper is on the floor", crew.find((s) => s.role === "keeper").mode === 3, crew);
check("the cashier is under the counter", crew.find((s) => s.role === "cashier").mode === 4, crew);
const inv = await ev(() => window.__rb.inv());
check(`it was seen: one star (heat ${inv.heat})`, inv.heat >= 1);
await ev((s) => window.__rb.heat(s, 0), slot); // (or the police come for you while the pictures are being taken)
await stand(15.4, 5.4, 15.0, 1.1, 1.0, 4); await shot("people-3-floored-and-ducked");
// 4. he gets up and comes for you
await adv(Math.round(4.2 * 60));
crew = await staff();
check("the shopkeeper is up and after you", crew.find((s) => s.role === "keeper").mode === 1 || crew.find((s) => s.role === "keeper").mode === 2, crew);
await shot("people-4-the-shopkeeper-comes-for-you");
await adv(60 * 8); // (and it all calms down)
// 5. the manager: punch him, and stand back down the aisle as he gets up
await ev((s) => window.__rb.heat(s, 0), slot);
await stand(post.manager[0], post.manager[1] - 1.15, post.manager[0], post.manager[1], 1.1);
await ev(() => window.__rb.punch()); await adv(26);
crew = await staff();
check("the manager is on the floor", crew.find((s) => s.role === "manager").mode === 3, crew);
await stand(post.manager[0] + 0.1, post.manager[1] - 12, post.manager[0], post.manager[1], 1.2, 4);
for (let k = 0; k < 100; k++) { crew = await staff(); if (crew.find((s) => s.role === "manager").mode === 1) break; await adv(4); }
await adv(26);
crew = await staff();
check("the manager is up and coming with his saw", crew.find((s) => s.role === "manager").mode === 1, crew);
if (process.env.DEBUG) console.log(JSON.stringify(crew.map((c) => ({ r: c.role, m: c.mode, t: c.target, p: toPlan(c.x, c.z).map((n) => +n.toFixed(1)) }))), JSON.stringify(await ev(() => window.__rb.me())), toPlan(...Object.values(await ev(() => ({ x: window.__rb.me().x, z: window.__rb.me().z })))));
await shot("people-5-the-manager-and-his-handsaw"); console.log("    " + await perf());
for (let k = 0; k < 10; k++) { await adv(10); if (process.env.DEBUG) { const c = (await staff()).find((s) => s.role === "manager"), m = await ev(() => window.__rb.me()); console.log(k, "manager", c.mode, c.target, toPlan(c.x, c.z).map((n) => +n.toFixed(1)), "me", toPlan(m.x, m.z).map((n) => +n.toFixed(1)), m.knockT); } if (k === 3) await shot("people-6-he-is-on-you"); }
const after = await ev(() => ({ knock: window.__rb.me().knockT, prompt: document.getElementById("toasts")?.textContent ?? "" }));
check("he caught you: you are on the floor", after.knock > 0 || /GRIMSHAW/.test(after.prompt), after);
await shot("people-7-sawn-off");
await ev(() => window.__rb.skip(60 * 22));
// 6. pedestrians browsing: skip ahead to a moment when two or more are indoors
let found = 0;
for (let k = 0; k < 120 && found < 2; k++) {
  await ev(() => window.__rb.skip(300));
  const ws = await ev(() => window.__rb.walkers());
  found = ws.filter((w) => { const [u, v] = toPlan(w.x, w.z); return u > 0.8 && u < 21 && v > 3 && v < 25; }).length;
}
check(`pedestrians are browsing in the shop (${found})`, found >= 2);
const ws = (await ev(() => window.__rb.walkers())).map((w) => ({ ...w, p: toPlan(w.x, w.z) })).filter((w) => w.p[0] > 0.8 && w.p[0] < 21 && w.p[1] > 3 && w.p[1] < 25);
if (ws.length) { const w = ws[0], back = w.p[1] > 12 ? -4.5 : 4.5; await stand(Math.min(20, Math.max(1.6, w.p[0] + 0.9)), w.p[1] + back, w.p[0], w.p[1], 1.1, 6); await shot("people-8-a-customer-browsing"); console.log("    " + await perf()); }
await stand(11, 3.2, 11, 20, 1.3, 6); await shot("people-9-the-main-aisle-with-customers"); console.log("    " + await perf());
if (errors.length) { ok = false; console.log("page errors:", errors.slice(0, 4)); }
await browser.close();
console.log(ok ? "\nPEOPLE: ALL OK" : "\nPEOPLE: FAILED"); process.exit(ok ? 0 : 1);
