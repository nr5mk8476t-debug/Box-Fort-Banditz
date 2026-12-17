// RB22.6: RIVET's forklift you can steal, in the browser (the city, solo): KEV riding it round the yard; knocked off;
// the view from the seat; loaded and out on the street; back at work.
// Usage: node tests/rb-fork-shots.mjs <dir>   (rebuild preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "fork", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
let ok = true; const check = (what, good, got) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}${good || got === undefined ? "" : ": " + JSON.stringify(got)}`); if (!good) ok = false; };
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t);
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=${process.env.NIGHT ? 1 : 0}&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
await adv(20);
const site = await ev(() => window.__rb.shopSite("rivet")), P = (u, v) => [site.x0 + u * site.ux + v * site.vx, site.z0 + u * site.uz + v * site.vz];
const slot = await ev(() => window.__rb.slot());
const shot = (name) => page.screenshot({ path: join(OUT, name + ".png") });
const perf = async () => { const p = await ev(() => window.__rb.perf()); return `${p.draws} draws, ${p.triangles} triangles`; };
// a camera in the yard, looking at a spot of the plan
const cam = async (u, v, h, tu, tv, th = 1, fov = 60) => { const [x, z] = P(u, v), [tx, tz] = P(tu, tv); await ev((c) => window.__rb.spectate(c), [x, h, z, tx, th, tz, fov]); };
const kevAt = async () => { const k = (await ev(() => window.__rb.staff())).find((s) => s.role === "driver"); const dx = k.x - site.x0, dz = k.z - site.z0; return { ...k, u: dx * site.ux + dz * site.uz, v: dx * site.vx + dz * site.vz }; };
await ev(([s, x, z]) => window.__rb.place(s, x, z, 0), [slot, ...P(2.5, 36)]); // (you: out of its way in the yard's corner)
// 1. at work
let k = await kevAt();
check("KEV is at work on his forklift", (await ev(() => window.__rb.fork())).mode === 0 && k.mode === 0, k);
await cam(k.u - 3.6, k.v + 4.2, 2.2, k.u, k.v, 1.1); await adv(2); await shot("fork-1-kev-at-work"); console.log("    " + await perf());
// 2. knocked off
await ev(() => window.__rb.forkOff()); await adv(8);
let f = await ev(() => window.__rb.fork()); k = await kevAt();
check("knocked off: the forklift has stopped and is a thing you can take", f.mode === 1 && k.mode === 3, { f, k });
const fu = (() => { const dx = f.x - site.x0, dz = f.z - site.z0; return [dx * site.ux + dz * site.uz, dx * site.vx + dz * site.vz]; })();
await cam(fu[0] - 3.4, fu[1] + 4.0, 2.4, fu[0], fu[1], 0.9); await adv(2); await shot("fork-2-kev-knocked-off");
// 3. climb on: the prompt, then the view from the seat
await ev((c) => window.__rb.spectate(c), null);
{ const [x, z] = P(fu[0] + 0.2, fu[1] + 1.7), [tx, tz] = P(fu[0], fu[1]); await ev(([s, x, z, y]) => { window.__rb.place(s, x, z, 0); window.__rb.look(y, -0.15); window.__rb.drive({ yaw: y, pitch: -0.15 }); }, [slot, x, z, Math.atan2(tx - x, tz - z)]); }
await adv(22); // (the HUD's prompt is redrawn four times a second)
const prompt = await ev(() => document.getElementById("prompt")?.textContent ?? "");
check(`the prompt offers the forklift ("${prompt.slice(0, 40)}")`, /forklift/i.test(prompt));
if (process.env.DEBUG) console.log(JSON.stringify(await ev(() => ({ me: window.__rb.me(), t: window.__rb.trolleys().map((t) => [t.id, t.state, t.x, t.z, t.pusher]), f: window.__rb.fork(), inv: window.__rb.inv(), html: document.getElementById("prompt").innerHTML.slice(-160) }))));
await shot("fork-3-r-to-drive");
await ev(() => window.__rb.act("push")); await adv(12);
const inv = await ev(() => window.__rb.inv());
f = await ev(() => window.__rb.fork());
check("R: you are in the seat and it is stolen", inv.push > 0 && f.mode === 2, { push: inv.push, f });
await ev((s) => window.__rb.heat(s, 0), slot);
// load it and drive out onto the avenue (placed there: the drive itself is the unit tests' business)
const n = await ev(() => window.__rb.forkLoad(3)); await adv(6);
check(`loaded: ${n} things on it`, n >= 3);
{ const yaw = Math.PI / 2; await ev(([s, y]) => { window.__rb.place(s, -110, -2, 0); window.__rb.look(y, -0.08); window.__rb.drive({ yaw: y, pitch: -0.08, mz: 1 }); }, [slot, yaw]); }
await adv(50);
const me = await ev(() => window.__rb.me());
check(`it drives: you are at x ${me.x.toFixed(1)}`, me.x > -108);
await shot("fork-4-from-the-seat"); console.log("    " + await perf());
// 4. the same, from the pavement
{ const m = await ev(() => window.__rb.me()); await ev((c) => window.__rb.spectate(c), [m.x + 4.6, 2.0, m.z + 4.4, m.x + 0.6, 1.1, m.z, 55]); }
await adv(2); await shot("fork-5-loaded-on-the-avenue"); console.log("    " + await perf());
const carts = (await ev(() => window.__rb.trolleys())).find((t) => t.load.length >= 3);
check("everyone is told what is on it", !!carts, await ev(() => window.__rb.trolleys()));
// 5. get off; the morning puts it back in the yard
await ev(() => window.__rb.drive({ mz: 0 })); await adv(20);
await ev(() => window.__rb.act("push")); await adv(10);
check("R again: you are off it", (await ev(() => window.__rb.inv())).push === 0);
await ev((c) => window.__rb.spectate(c), null);
await ev(([s, x, z]) => window.__rb.place(s, x, z, 0), [slot, ...P(2.5, 36)]);
await ev((s) => window.__rb.heat(s, 0), slot);
for (let i = 0; i < 40 && (await ev(() => window.__rb.fork())).mode !== 0; i++) { await ev(() => window.__rb.skip(600)); await ev((s) => window.__rb.heat(s, 0), slot); }
f = await ev(() => window.__rb.fork());
check("by morning it is back at work in the yard", f.mode === 0, f);
await adv(30); k = await kevAt();
await cam(k.u - 3.6, k.v + 4.2, 2.2, k.u, k.v, 1.1); await adv(2); await shot("fork-6-back-at-work");
if (errors.length) { ok = false; console.log("page errors:", errors.slice(0, 4)); }
await browser.close();
console.log(ok ? "\nFORKLIFT: ALL OK" : "\nFORKLIFT: FAILED"); process.exit(ok ? 0 : 1);
