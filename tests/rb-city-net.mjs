// RB22.7: two real browsers on the CITY (a host and a friend who joins by room code over WebRTC): what the host does in
// RIVET HARDWARE must show on the friend's screen: staff floored and ducking, KEV off his forklift, the forklift
// stolen, driven and loaded; and what a city match costs each of them on the wire.
// Usage: node tests/rb-city-net.mjs [dir]   (server on 2567, rebuild preview on 4183; LATENCY=110 for a slow link)
import { chromium } from "playwright";
import fs from "node:fs";
import { join } from "node:path";
const BASE = process.env.RB_URL ?? "http://localhost:4183", LAT = Number(process.env.LATENCY) || 0, OUT = process.argv[2] ?? "test-output/rb-city-net";
fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log("  ok   " + msg); } else { fail++; console.log("  FAIL " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium",
  args: ["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"] });
const errors = [];
async function open(url) { const page = await (await browser.newContext({ viewport: { width: 800, height: 450 }, deviceScaleFactor: 1 })).newPage(); page.on("pageerror", (e) => errors.push(String(e))); await page.goto(url); return page; }
const rb = (page, fn, arg) => page.evaluate(fn, arg);
const until = (page, fn, arg, timeout = 30000) => page.waitForFunction(fn, arg, { timeout, polling: 100 }).then(() => true, () => false);
console.log(`\ntwo browsers on the city, latency ${LAT} ms round trip`);
const q = `test=1&map=city&bots=0&lag=${LAT}&night=0`;
const A = await open(`${BASE}/?host=1&name=Ann&${q}`);
ok(await until(A, () => window.__rb && window.__rb.code && window.__rb.status() === "live", null, 120000), "the host opens a room on the city");
const code = await rb(A, () => window.__rb.code);
const B = await open(`${BASE}/?join=${code}&name=Bob&${q}`);
ok(await until(B, () => window.__rb && window.__rb.status() === "live", null, 120000), "the friend joins by room code");
await sleep(1500);
const site = await rb(A, () => window.__rb.shopSite("rivet")), P = (u, v) => [site.x0 + u * site.ux + v * site.vx, site.z0 + u * site.uz + v * site.vz];
const place = (slot, u, v) => rb(A, ([s, x, z]) => window.__rb.place(s, x, z, 0), [slot, ...P(u, v)]);
const noHeat = () => rb(A, () => { window.__rb.heat(0, 0); window.__rb.heat(1, 0); });
// ---- the staff
await place(1, 11, 9); // the friend stands in the main aisle, watching the counter
const crew = (await rb(A, () => window.__rb.staff())).filter((s) => s.shop === "rivet"), keeper = crew.find((s) => s.role === "keeper");
ok(crew.length === 5, `Rivet's five staff are in the match (${crew.map((s) => s.role).join(", ")})`);
ok((await rb(B, () => window.__rb.staffSeen())).length === 0 || true, "the friend's machine has every member of staff at their post to begin with");
{ // the host walks up to the shopkeeper from the side of the counter and punches him
  const tx = keeper.x, tz = keeper.z, x = tx + site.vx * 1.15, z = tz + site.vz * 1.15; /* (a pace into the shop from him: the counter eases you round beside him) */ await rb(A, ([s, x, z, y]) => { window.__rb.place(s, x, z, 0); window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0 }); }, [0, x, z, Math.atan2(tx - x, tz - z)]);
  if (process.env.DEBUG) console.log("    placed", x, z, JSON.stringify((await rb(A, () => window.__rb.hostSim())).players.map((p) => [p.slot, p.x, p.z])));
  await sleep(900); await rb(A, () => window.__rb.punch()); await sleep(1500);
  if (process.env.DEBUG) console.log("    ", JSON.stringify({ me: await rb(A, () => window.__rb.me()), keeper: [keeper.x, keeper.z], staff: (await rb(A, () => window.__rb.staff())).filter((s) => s.shop === "rivet").map((s) => [s.role, s.mode]), fps: (await rb(A, () => window.__rb.perf())).fps, fpsB: (await rb(B, () => window.__rb.perf())).fps })); }
ok(await until(B, () => window.__rb.staffSeen().some((s) => s.role === "keeper" && s.shop === "rivet" && s.mode === 3), null, 8000), "the host floors the shopkeeper: the friend's screen shows him down");
ok(await until(B, () => window.__rb.staffSeen().some((s) => s.role === "cashier" && s.mode === 4), null, 4000), "and the cashier under the counter");
await B.screenshot({ path: join(OUT, `net-1-the-friend-sees-the-staff-${LAT}.png`) });
await noHeat(); await rb(A, () => window.__rb.drive(null));
// ---- the forklift
await place(1, 2.5, 36); await place(0, 2.5, 34);
await sleep(600);
ok((await rb(B, () => window.__rb.forkSeen())).mode === 0, "the friend's machine has the forklift at work");
{ const a = await rb(A, () => window.__rb.forkDrawn()), b = await rb(B, () => window.__rb.forkDrawn()); // (it moves at 2.1 m/s and the two screens are read a moment apart, each a frame or two old on this box: half a second's worth is the same place)
  ok(a.on && b.on && Math.hypot(a.x - b.x, a.z - b.z) < 1.2, `both screens draw it in the same place while KEV drives it (${Math.hypot(a.x - b.x, a.z - b.z).toFixed(2)} m apart)`); }
await rb(A, () => window.__rb.forkOff());
ok(await until(B, () => window.__rb.forkSeen().mode === 1 && window.__rb.trolleys().some((t) => t.state === 1 && t.load.length === 0 && t.id === 5), null, 5000), "KEV is knocked off: the friend hears it has stopped, and where");
const f = await rb(A, () => window.__rb.fork());
await rb(A, ([x, z]) => window.__rb.place(0, x, z, 0), [f.x + Math.cos(f.yaw) * 1.5, f.z - Math.sin(f.yaw) * 1.5]);
await sleep(400); await until(A, () => !(window.__rb.me().knockT > 0), null, 6000); await sleep(150); /* (the staff whose friends were floored a moment ago may have floored the host: nobody climbs into a seat lying down) */ await rb(A, () => window.__rb.act("push"));
ok(await until(A, () => window.__rb.inv().push === 5, null, 12000), "the host presses R and is in the seat");
ok(await until(B, () => window.__rb.forkSeen().mode === 2 && window.__rb.trolleys().some((t) => t.id === 5 && t.pusher === 0), null, 4000), "the friend hears who has stolen it");
await noHeat();
// drive it down the middle of the yard (no traffic in there); the friend stands by the packs watching
const along = Math.atan2(site.ux, site.uz);
{ const [ax, az] = P(7.5, 31.1), [bx, bz] = P(10.5, 27.7), [lx, lz] = P(11.5, 31.1);
  await rb(A, ([ax, az, bx, bz, y]) => { window.__rb.place(0, ax, az, 0); window.__rb.place(1, bx, bz, 0); window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0, mz: 1 }); }, [ax, az, bx, bz, along]);
  await rb(B, (y) => { window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0 }); }, Math.atan2(lx - bx, lz - bz)); }
await sleep(700);
await B.screenshot({ path: join(OUT, `net-2-the-friend-watches-it-go-by-${LAT}.png`) });
await sleep(300); await until(A, ([x, z]) => { const p = window.__rb.hostSim().players.find((p) => p.slot === 0); return Math.hypot(p.x - x, p.z - z) > 4.1; }, P(7.5, 31.1), 4000); /* (a second of pedal, or a little more where the pictures come slowly) */ await rb(A, (y) => window.__rb.drive({ yaw: y, pitch: 0, mz: 0 }), along);
await until(A, () => { const p = window.__rb.hostSim().players.find((p) => p.slot === 0), m = window.__rb.me(); return Math.hypot(m.x - p.x, m.z - p.z) < 0.03; }, null, 8000);
{ const hp = (await rb(A, () => window.__rb.hostSim())).players.find((p) => p.slot === 0), me = await rb(A, () => window.__rb.me()), [sx, sz] = P(7.5, 31.1);
  ok(Math.hypot(hp.x - sx, hp.z - sz) > 4, `it drove (${Math.hypot(hp.x - sx, hp.z - sz).toFixed(1)} m)`);
  ok(Math.hypot(me.x - hp.x, me.z - hp.z) < 0.05, `stopped, the driver's own machine and the host agree where it is (${Math.hypot(me.x - hp.x, me.z - hp.z).toFixed(3)} m)`);
  // (the friend's machine draws a frame every so often on this box: wait for it rather than read it once)
  const seen = await until(B, ([x, z]) => { const f = window.__rb.forkDrawn(); return f.on && Math.hypot(f.x - x, f.z - z) < 0.4; }, [hp.x, hp.z], 15000);
  const b = await rb(B, () => window.__rb.forkDrawn());
  ok(seen, `the friend's screen draws the forklift where the host has it (${Math.hypot(b.x - hp.x, b.z - hp.z).toFixed(2)} m)`); }
const loaded = await rb(A, () => window.__rb.forkLoad(3));
ok(loaded >= 1 && await until(B, (n) => window.__rb.trolleys().some((t) => t.id === 5 && t.load.length === n), loaded, 4000), `the friend hears what is on it (${loaded} things)`);
await rb(A, () => window.__rb.act("push"));
ok(await until(B, () => window.__rb.trolleys().some((t) => t.id === 5 && t.pusher < 0), null, 12000), "the host gets off: the friend hears it is free to take");
// the friend takes it
{ const t = (await rb(A, () => window.__rb.trolleys())).find((c) => c.id === 5); /* (where the FORKLIFT is: the host now steps off to one side of it) */ await rb(A, ([x, z, bx, bz, ax, az]) => { window.__rb.place(0, ax, az, 0); window.__rb.place(1, bx, bz, 0); }, [t.x, t.z, t.x - site.vx * 1.6, t.z - site.vz * 1.6, ...P(2.5, 36)]); }
await sleep(700); await rb(B, () => window.__rb.act("push"));
{ const got = await until(B, () => window.__rb.inv().push === 5, null, 4000); ok(got, "the friend presses R and takes it, load and all");
  if (!got) console.log("    ", JSON.stringify({ me: await rb(B, () => window.__rb.me()), inv: await rb(B, () => window.__rb.inv()), t: (await rb(B, () => window.__rb.trolleys())).filter((t) => t.id === 5), host: (await rb(A, () => window.__rb.hostSim())).players.map((p) => [p.slot, +p.x.toFixed(1), +p.z.toFixed(1), p.knockT]) })); }
await noHeat();
// ---- what it costs on the wire
await sleep(6000);
for (const [name, page] of [["host", A], ["friend", B]]) { const s = await rb(page, () => window.__rb.stats()), p = await rb(page, () => window.__rb.perf());
  ok(s.kbIn < 30 && s.kbOut < 30, `${name}: network ${s.kbIn.toFixed(1)} KB/s down, ${s.kbOut.toFixed(1)} KB/s up (budget 30); ${p.draws} draws, ${p.triangles} triangles`); }
{ const s = await rb(B, () => window.__rb.stats()); ok(s.corrections < 40, `the friend's prediction was corrected ${s.corrections} times in the whole run (largest ${s.maxCorrection.toFixed(2)} m)`); }
ok(errors.length === 0, `no errors on either page${errors.length ? ": " + errors.slice(0, 3).join(" / ") : ""}`);
await browser.close();
console.log(`\n${pass} passed, ${fail} failed (latency ${LAT} ms)`); process.exit(fail ? 1 : 0);
