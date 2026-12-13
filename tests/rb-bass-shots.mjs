// RB20: BASS & DISORDER, the music shop (the wall of guitars, the amps, the drum corner, the mezzanine of pianos) from
// the player's own eyes and from above, a play check (stairs, instruments, the lights, the big amp, the piano off the
// edge), and what it costs.
// Usage: node tests/rb-bass-shots.mjs <dir>   (preview on 4183; NIGHT=1 for night)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "bass", BASE = process.env.BASE ?? "http://localhost:4183", NIGHT = process.env.NIGHT ? 1 : 0, TAG = NIGHT ? "-night" : "";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errors = [];
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
page.on("pageerror", (e) => errors.push(String(e)));
const open = async (extra = "") => {
  await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=${NIGHT}&name=Blake${extra}`);
  await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
};
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t);
await open();
await adv(30);
const site = await ev(() => window.__rb.shopSite("bass"));
const P = (u, v) => [site.x0 + u * site.ux + v * site.vx, site.z0 + u * site.uz + v * site.vz];
const MY = 3.36;
const at = (u, v, tu, tv, pitch = 0.1, y = 0) => { const [x, z] = P(u, v), [tx, tz] = P(tu, tv); return [x, z, Math.atan2(tx - x, tz - z), pitch, y]; };
const VIEWS = [
  // Blake's three checks first: across the street at an angle; just inside the door, towards the till; the wall and floor by a display
  ["01-across-the-street-at-an-angle", at(-3.5, -11.5, 7.5, 0, 0.2)],
  ["02-just-inside-towards-the-till", at(7, 1.3, 6.8, 12, 0.02)],
  ["03-wall-and-floor-by-the-guitars", at(11.4, 2.6, 13.6, 4.4, -0.42)],
  ["04-the-front-square-on", at(7, -9.5, 7, 0, 0.22)],
  ["05-the-window-from-the-footpath", at(4.6, -3.2, 2.6, 0.4, 0.02)],
  ["06-the-door-and-the-blade-sign", at(9.5, -6.5, 12.6, 0, 0.5)],
  ["07-the-guitar-wall", at(10.9, 4.9, 13.6, 3.2, 0.1)],
  ["08-the-rack-and-second-hand", at(7.4, 1.5, 9.9, 4.2, -0.22)],
  ["09-the-counter", at(6.6, 9.6, 6.6, 13, -0.08)],
  ["10-behind-the-till", at(6.6, 10.9, 7.4, 15.6, -0.12)],
  ["11-the-drum-corner", at(8.4, 9.6, 12, 12, -0.08)],
  ["12-basses-and-keyboards", at(4.6, 9.2, 0.4, 11.4, 0.0)],
  ["13-flyers-and-the-stairs", at(3.4, 1.9, 0.2, 2.6, 0.06)],
  ["14-the-big-amp-and-the-stool", at(10.8, 4.6, 13.2, 6.6, 0.0)],
  ["15-the-mezzanine-and-the-grand", at(3.2, 9.0, 8.5, 12.5, -0.05, MY)],
  ["16-do-not-push-piano", at(7.15, 13.4, 7.15, 11, -0.25, MY)],
  ["17-over-the-rail", at(10.5, 8.7, 5.5, 2.5, -0.5, MY)],
  ["18-out-through-the-window", at(3.4, 3.4, 3.2, 0, 0.0)],
];
const slot = await ev(() => window.__rb.slot()), costs = {};
const stand = async (x, z, yaw, pitch, y = 0) => { await ev(([s, x, z, yw, p, y]) => { window.__rb.place(s, x, z, y); window.__rb.look(yw, p); window.__rb.drive({ yaw: yw, pitch: p }); }, [slot, x, z, yaw, pitch, y]); await adv(30); };
for (const [name, [x, z, yaw, pitch, y]] of VIEWS) {
  await stand(x, z, yaw, pitch, y);
  await page.screenshot({ path: join(OUT, `bass-${name}${TAG}.png`) });
  const p = await ev(() => window.__rb.perf()); costs[name] = { draws: p.draws, triangles: p.triangles };
}
if (!NIGHT) {
  const vOf = (m) => (m.x - site.x0) * site.vx + (m.z - site.z0) * site.vz;
  const go = async (u, v, tu, tv, ticks, y = 0) => { const [x, z, yaw] = at(u, v, tu, tv); await ev(([s, x, z, yw, y]) => { window.__rb.place(s, x, z, y); window.__rb.look(yw, 0); window.__rb.drive({ yaw: yw, pitch: 0, mz: 1 }); }, [slot, x, z, yaw, y]); await adv(ticks); const m = await ev(() => window.__rb.me()); await ev(() => window.__rb.drive({ mz: 0 })); return m; };
  let m = await go(7, -3, 7, 6, 90);
  check(`in at the front door (${vOf(m).toFixed(1)} m in)`, vOf(m) > 1.5);
  m = await go(0.85, 1.6, 0.85, 12, 260);
  check(`up the stairs onto the mezzanine (${m.y.toFixed(2)} m up)`, Math.abs(m.y - MY) < 0.1);
  m = await go(11, 9.6, 11, 0, 120, MY);
  check(`the rail holds you (${m.y.toFixed(2)} m)`, Math.abs(m.y - MY) < 0.1);
  // ---- play the drums
  const spots = (await ev(() => window.__rb.spots())).filter((s) => s.shop === "bass");
  const tp = async (s, pitch = -0.2) => { await ev(([sl, s, p]) => { window.__rb.place(sl, s.x, s.z, s.y); window.__rb.look(0, p); window.__rb.drive({ yaw: 0, pitch: p }); }, [slot, s, pitch]); await adv(20); };
  const prompt = () => ev(() => document.getElementById("prompt")?.textContent ?? "");
  const drums = spots.find((s) => s.kind === "play" && s.what === "drums");
  await tp(drums);
  let pr = await prompt();
  check(`at a drum kit the prompt offers a go ("${pr.slice(0, 26)}")`, /have a go on the drums/i.test(pr));
  await page.keyboard.press("KeyE"); await adv(70);
  check("and E played them: nothing was taken", !(await ev(() => window.__rb.inv())).held);
  // ---- the lights
  const sw = spots.find((s) => s.kind === "lights");
  await tp(sw); pr = await prompt();
  check(`at the switch the prompt offers the lights ("${pr.slice(0, 20)}")`, /LIGHTS OFF/i.test(pr));
  await page.keyboard.press("KeyE"); await adv(20);
  check("E turned the shop's lights off", (await ev(() => window.__rb.dark())).includes("bass"));
  for (const [name, v] of [["19-lights-off-the-shop-floor", at(7, 1.3, 6.8, 12, 0.02)]]) { await stand(...v); await page.screenshot({ path: join(OUT, `bass-${name}.png`) }); }
  await tp(sw); await adv(40); await page.keyboard.press("KeyE"); await adv(20);
  check("and E again turned them back on", !(await ev(() => window.__rb.dark())).includes("bass"));
  // ---- THE BIG AMP
  const amp = spots.find((s) => s.kind === "amp");
  await tp(amp); pr = await prompt();
  check(`at the big amp the prompt offers 11 ("${pr.slice(0, 30)}")`, /up to 11/i.test(pr));
  await page.keyboard.press("KeyE"); await adv(20);
  { const [x, z, yaw, pitch] = at(8.2, 9.2, 12.9, 7.0, 0.1); await ev(([s, x, z, y, p]) => { window.__rb.place(s, x, z, 0); window.__rb.look(y, p); window.__rb.drive({ yaw: y, pitch: p }); }, [slot, x, z, yaw, pitch]); }
  await adv(40);
  await page.screenshot({ path: join(OUT, "bass-20-the-big-amp-goes-off.png") });
  await adv(160);
  // ---- the grand piano: pick it up, carry it to the gap, heave it over
  { const [x, z, yaw] = at(7.15, 9.8, 7.15, 11, 0); await ev(([s, x, z, y, my]) => { window.__rb.place(s, x, z, my); window.__rb.look(y, -0.3); window.__rb.drive({ yaw: y, pitch: -0.3 }); }, [slot, x, z, yaw, MY]); }
  await adv(20); pr = await prompt();
  check(`at the grand the prompt offers it ("${pr.slice(0, 28)}")`, /BABY GRAND/i.test(pr));
  await page.keyboard.press("KeyE"); await adv(70);
  let inv = await ev(() => window.__rb.inv());
  check(`the grand piano is in your hands (${inv.heldName ?? inv.held})`, !!inv.held);
  { const [x, z, yaw] = at(7.15, 8.8, 7.15, 0, 0); await ev(([s, x, z, y, my]) => { window.__rb.place(s, x, z, my); window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0 }); }, [slot, x, z, yaw, MY]); }
  await adv(20);
  await page.screenshot({ path: join(OUT, "bass-21-carrying-the-grand-to-the-gap.png") });
  await page.keyboard.press("KeyF"); await adv(5);
  await page.screenshot({ path: join(OUT, "bass-22-over-it-goes.png") });
  await adv(120);
  inv = await ev(() => window.__rb.inv());
  check("heaved: your hands are empty again", !inv.held);
  { const [x, z, yaw, pitch] = at(4.6, 2.4, 7.15, 5.6, -0.1); await ev(([s, x, z, y, p]) => { window.__rb.place(s, x, z, 0); window.__rb.look(y, p); window.__rb.drive({ yaw: y, pitch: p }); }, [slot, x, z, yaw, pitch]); }
  await adv(30);
  await page.screenshot({ path: join(OUT, "bass-23-the-grand-on-the-shop-floor.png") });
  // ---- the entrance view again with every painted sign hidden: do guitars, pedals, drums and an amp to try still read?
  await open("&signs=0"); await adv(20);
  await stand(...at(7, 1.3, 6.8, 12, 0.02)); await page.screenshot({ path: join(OUT, "bass-25-inside-with-the-signs-hidden.png") });
  await stand(...at(-3.5, -11.5, 7.5, 0, 0.2)); await page.screenshot({ path: join(OUT, "bass-26-across-the-street-signs-hidden.png") });
  // the display window is glass to the eye and a wall to the feet
  { const m = await go(3.2, -3, 3.2, 6, 120); check(`you can't walk in through the window (${vOf(m).toFixed(2)} m)`, vOf(m) < 0); }
  // ---- from above, roofs (and the mezzanine) off
  await open("&roof=0"); await adv(20);
  { const [cx, cz] = P(7, 8); await ev((c) => window.__rb.spectate(c), [cx, 24, cz + 0.6 * (site.vz || 0.01), cx, 0, cz, 50]); await adv(6); }
  await page.screenshot({ path: join(OUT, "bass-24-the-ground-floor-roofs-off.png") });
}
console.log("\nview".padEnd(44) + "draws".padStart(7) + "triangles".padStart(11));
for (const [k, c] of Object.entries(costs)) { console.log(k.padEnd(44) + String(c.draws).padStart(7) + String(c.triangles).padStart(11)); if (c.draws > 250 || c.triangles > 700000) { ok = false; console.log("   ^ OVER BUDGET"); } }
if (errors.length) { ok = false; console.log("page errors:", errors.slice(0, 5)); }
await browser.close();
console.log(ok ? "\nALL OK" : "\nFAILED");
process.exit(ok ? 0 : 1);
