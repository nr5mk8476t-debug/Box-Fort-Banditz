// RB15: the BUY stall in the browser: the stall and RITA, the shop card, a purchase, the gear on the HUD.
// Usage: node tests/rb-shop-shots.mjs <dir>   (preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "shop", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=0&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t);
await adv(30);
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
const map = await ev(() => window.__rb.map()), slot = await ev(() => window.__rb.slot());
check("the map has a BUY stall", !!map.buyPad);
const pad = map.buyPad, kp = map.buyKeeper;
// stand on the pad, looking at the stall
const yaw = Math.atan2(kp.x - pad.x, kp.z - pad.z);
await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0 }); }, [slot, pad.x, pad.z, yaw]);
await adv(30);
await page.screenshot({ path: join(OUT, "shop-1-the-stall.png") });
check("the prompt offers the stall", /RITA/.test(await page.locator("#prompt").textContent()));
await ev(() => window.__rb.shop(true)); await adv(4);
await page.screenshot({ path: join(OUT, "shop-2-the-card-skint.png") });
await ev(([s]) => window.__rb.cash(s, 500), [slot]); await adv(12);
await page.screenshot({ path: join(OUT, "shop-3-the-card-with-cash.png") });
await ev(() => window.__rb.act("buy", 1)); await adv(20);
await ev(() => window.__rb.act("buy", 5)); await adv(20);
const inv = await ev(() => window.__rb.inv());
check("bought the backpack and the spring boots", inv.gear === (1 | 16) && inv.cash === 500 - 180 - 280);
await page.screenshot({ path: join(OUT, "shop-4-bought.png") });
check("the card says YOURS", /YOURS/.test(await page.locator("#shop").textContent()));
check("six pockets on the HUD", !(await page.locator("#wrap-5").getAttribute("class")).includes("hidden"));
// walk away: the card shuts
await ev(([s]) => window.__rb.place(s, 0, 0), [slot]); await adv(20);
check("the card shuts when you leave", (await page.locator("#shop").getAttribute("class")).includes("hidden"));
// spring boots: a jump from the plaza
await ev(() => window.__rb.drive({ jump: true })); await adv(8); await ev(() => window.__rb.drive({ jump: false }));
let top = 0; for (let i = 0; i < 12; i++) { await adv(4); top = Math.max(top, (await ev(() => window.__rb.me())).y); }
check(`spring boots: a ${top.toFixed(2)} m jump`, top > 1.9);
// the gear shows on you: seen from behind and from the side on the plaza
await ev(() => window.__rb.act("buy", 1)); // (nothing: you're not at the stall. The backpack and springs are on already)
await ev(([s]) => window.__rb.place(s, 7, 7), [slot]); await adv(20);
{ const me0 = await ev(() => window.__rb.me());
  await ev((c) => window.__rb.spectate(c), [me0.x + 1.6, 1.3, me0.z - 2.4, me0.x, 0.85, me0.z, 40]); await adv(20);
  await page.screenshot({ path: join(OUT, "shop-5-gear-on-your-back.png") });
  await ev(() => window.__rb.spectate(null)); await adv(4); }
// ---- DIRTY TRICKS, down the alley
check("the map has DIRTY TRICKS", !!map.tricksPad);
{ const tp = map.tricksPad, tk = map.tricksKeeper, y2 = Math.atan2(tk.x - tp.x, tk.z - tp.z);
  // from along the alley first, to see the stall in its place
  await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0, jump: false }); }, [slot, tp.x, tp.z, y2]);
  await adv(40);
  await page.screenshot({ path: join(OUT, "tricks-1-the-dealer.png") });
  check("the prompt offers the dealer", /man in the coat/.test(await page.locator("#prompt").textContent()));
  await ev(() => window.__rb.shop(true, "tricks")); await adv(6);
  await page.screenshot({ path: join(OUT, "tricks-2-the-card.png") });
  await ev(() => window.__rb.act("buy", 7 + 3)); await adv(20);
  const inv2 = await ev(() => window.__rb.inv());
  check("a rubber chicken in your hands for $15", inv2.held > 0 && inv2.cash === 40 - 15);
  await ev(() => window.__rb.shop(false)); await adv(6);
  await page.screenshot({ path: join(OUT, "tricks-3-chicken-in-hand.png") });
  check("the prompt says how to use it", /wallop/.test(await page.locator("#prompt").textContent()));
  await ev(() => window.__rb.use()); await adv(20);
  check("one swing and it's gone", (await ev(() => window.__rb.inv())).held === 0);
}
check("no page errors", errors.length === 0);
if (errors.length) console.log(errors);
await browser.close();
process.exit(ok ? 0 : 1);
