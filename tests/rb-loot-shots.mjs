// RB22.4: the loot card and aim-based pickup, in the music shop: aim at one of two neighbouring things and E takes THAT
// one; the shelf before and after; hands full; a thing behind you is not offered.
// Usage: node tests/rb-loot-shots.mjs <dir>   (preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "loot", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
let ok = true; const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t);
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=0&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
await adv(20);
const site = await ev(() => window.__rb.shopSite("bass")), P = (u, v) => [site.x0 + u * site.ux + v * site.vx, site.z0 + u * site.uz + v * site.vz];
const slot = await ev(() => window.__rb.slot());
const card = () => ev(() => document.querySelector("#prompt .lootcard")?.innerText ?? document.getElementById("prompt")?.textContent ?? "");
// stand at the counter and aim at a point of the plan at a height
const aim = async (u, v, tu, tv, ty) => { const [x, z] = P(u, v), [tx, tz] = P(tu, tv), d = Math.hypot(tx - x, tz - z), pitch = Math.atan2(ty - 1.55, d);
  await ev(([s, x, z, y, p]) => { window.__rb.place(s, x, z, 0); window.__rb.look(y, p); window.__rb.drive({ yaw: y, pitch: p }); }, [slot, x, z, Math.atan2(tx - x, tz - z), pitch]); await adv(20); };
// the counter's three things are at u 4.9, 6.6 (pedals) and 8.3 (the mixer), v 12.0, on top at 1.03 m
await aim(5.8, 10.7, 4.9, 12.0, 1.08);
let c = await card(); check(`aiming at the left pedal: the card is a pedal's ("${c.split("\n")[0]}")`, /PEDAL/i.test(c) && /COMMON|UNCOMMON|RARE|EPIC|LEGENDARY/.test(c) && /Worth about/.test(c));
await page.screenshot({ path: join(OUT, "loot-1-the-card-and-the-shelf-before.png") });
await aim(7.4, 10.7, 8.3, 12.0, 1.08);
c = await card(); check(`turn to the mixer beside it and the card changes ("${c.split("\n")[0]}")`, /MIX/i.test(c));
await page.screenshot({ path: join(OUT, "loot-2-aim-at-its-neighbour.png") });
await page.keyboard.press("KeyE"); await adv(50);
let inv = await ev(() => window.__rb.inv());
check(`E took the thing aimed at (${inv.heldName ?? inv.held})`, /MIX/i.test(String(inv.heldName ?? "")) || inv.held > 0);
await aim(7.4, 10.7, 8.3, 12.0, 1.08); await page.screenshot({ path: join(OUT, "loot-3-the-shelf-after.png") });
c = await card(); check(`its place on the counter is empty: nothing is offered there ("${c.split("\n")[0].slice(0, 24)}")`, !/MIX/i.test(c));
// hands full, aiming at a guitar on the wall (a hand-sized thing)
await aim(12.2, 3.9, 13.45, 3.9, 1.0);
c = await card(); check(`hands full says so on the card ("${c.replace(/\n/g, " | ").slice(0, 60)}")`, /HANDS FULL/.test(c));
await page.screenshot({ path: join(OUT, "loot-4-hands-full.png") });
// back to the wall: nothing behind you is offered
await aim(12.2, 3.9, 9.0, 3.9, 1.0); c = await card(); check("with your back to it, the guitar is not offered", !/GUITAR/i.test(c));
// through the front wall from the pavement: the window guitar is not offered and E does nothing
await ev(() => window.__rb.act("drop")); await adv(40);
await aim(5.2, -1.1, 5.2, 0.5, 0.9); c = await card(); check(`from the pavement the guitar in the window is not offered ("${c.slice(0, 20)}")`, !/GUITAR/i.test(c));
await page.screenshot({ path: join(OUT, "loot-5-not-through-the-window.png") });
// (RB22.4b) more than twelve of one thing in view: every one is drawn (there was a fixed room for 12, and the rest vanished)
await aim(7, 3, 7, 12, 1.0);
const made = await ev(() => window.__rb.allOf("effects_pedal", 30)); await adv(30);
const drawn = await ev(() => window.__rb.meshes().find((m) => /^loot:effects_pedal/.test(m.name))?.n ?? 0);
check(`${made} effects pedals near you: ${drawn} drawn`, made === 30 && drawn === 30);
await page.screenshot({ path: join(OUT, "loot-6-thirty-of-one-thing.png") });
if (errors.length) { ok = false; console.log("page errors:", errors.slice(0, 4)); }
await browser.close();
console.log(ok ? "\nALL OK" : "\nFAILED"); process.exit(ok ? 0 : 1);
