// RB15 stage 3: the shopping trolley in the browser: buying it, pushing it, loading it, banking from it, tipping it.
// Usage: node tests/rb-trolley-shots.mjs <dir>   (preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "trolley", BASE = process.env.BASE ?? "http://localhost:4183";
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
const pad = map.buyPad, kp = map.buyKeeper, yaw0 = Math.atan2(kp.x - pad.x, kp.z - pad.z);
const stand = async (x, z, yaw) => { await ev(([s, x, z, y]) => { window.__rb.place(s, x, z); window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0 }); }, [slot, x, z, yaw]); await adv(20); };
const carts = () => ev(() => window.__rb.trolleys().filter((t) => t.id <= 3)); // (not the mechanic's roller tool chest, which is a trolley too since RB19)
const prompt = async () => (await page.locator("#prompt").textContent()) ?? "";
const side = async (name, dx = 2.6, dz = -2.2, h = 1.7) => {
  const me = await ev(() => window.__rb.me()), t = (await carts())[0];
  await ev((c) => window.__rb.spectate(c), [t.x + dx, h, t.z + dz, (t.x + me.x) / 2, 0.8, (t.z + me.z) / 2, 42]); await adv(6);
  await page.screenshot({ path: join(OUT, name) });
  await ev(() => window.__rb.spectate(null)); await adv(2);
};

// ---- buy it
await stand(pad.x, pad.z, yaw0);
await ev(([s]) => window.__rb.cash(s, 400), [slot]); await adv(12);
await ev(() => window.__rb.shop(true)); await adv(6);
check("RITA's card lists the trolley", /SHOPPING TROLLEY/.test(await page.locator("#shop").textContent()));
await page.screenshot({ path: join(OUT, "trolley-1-on-the-card.png") });
await page.keyboard.press("Digit8"); await adv(20);
let inv = await ev(() => window.__rb.inv()), ts = await carts();
check("bought for $300, and your hands are on it", inv.cash === 100 && inv.push > 0 && ts.length === 1 && ts[0].pusher === slot);
await ev(() => window.__rb.shop(false)); await adv(4);

// ---- push it across the plaza
await stand(-4, -6, 0);
await ev(() => window.__rb.drive({ mz: 1, yaw: 0, pitch: -0.25 })); await adv(50);
await page.screenshot({ path: join(OUT, "trolley-2-pushing-first-person.png") });
{ const me = await ev(() => window.__rb.me()); ts = await carts();
  const d = Math.hypot(ts[0].x - me.x, ts[0].z - me.z);
  check(`it rolls ahead of you (${d.toFixed(2)} m)`, d > 0.6 && d < 1.6);
  check("the prompt says R lets go", /let go of the trolley/.test(await prompt())); }
await ev(() => window.__rb.drive({ mz: 0, yaw: 0, pitch: -0.25 })); await adv(20);

// ---- load it: E on loot goes straight in the basket
{ const me = await ev(() => window.__rb.me());
  const ids = [];
  for (const [carry, dx] of [["hands", 0.9], ["hands", -0.9], ["heave", 1.0], ["hands", -1.0]]) {
    const id = await ev(([c, x, z]) => window.__rb.lootAt(c, x, z), [carry, me.x + dx, me.z + 0.5]);
    await adv(8);
    await ev((i) => window.__rb.act("grab", i), id); await adv(30);
    ids.push(id);
  }
  ts = await carts(); inv = await ev(() => window.__rb.inv());
  check("three hand-sized things and a heavy one are in the basket, hands still on the handle", ts[0].load.length === 4 && inv.held === 0 && inv.push > 0);
  await page.screenshot({ path: join(OUT, "trolley-3-loaded-first-person.png") });
  await side("trolley-4-loaded-from-the-side.png");
  const id5 = await ev(([c, x, z]) => window.__rb.lootAt(c, x, z), ["hands", me.x + 0.9, me.z + 0.5]); await adv(8);
  check("a fourth hand-sized thing won't go in", id5 > 0 && !/take/.test(await prompt()));
}

// ---- wheel it round: the load rides with it
await ev(() => window.__rb.drive({ mz: 1, yaw: 1.2, pitch: -0.2 })); await adv(60);
await ev(() => window.__rb.drive({ mz: 0, yaw: 1.2, pitch: -0.2 })); await adv(10);
{ ts = await carts(); const items = await ev(() => window.__rb.view().items);
  const far = ts[0].load.map((id) => items.find((i) => i.id === id)).filter((i) => !i || Math.hypot(i.x - ts[0].x, i.z - ts[0].z) > 1.2);
  check("the load came along", far.length === 0); }

// ---- let go, lift one thing out, put it back with R
await ev(() => window.__rb.trolleyKey()); await adv(20);
inv = await ev(() => window.__rb.inv()); ts = await carts();
check("R lets go: it stays where you left it, still loaded", inv.push === 0 && ts[0].pusher === -1 && ts[0].load.length === 4);
check("the prompt offers the handle again", /push the trolley/.test(await prompt()));
await side("trolley-5-parked.png", 2.2, 2.4, 1.5);

// ---- home: push it onto your fort's mat and bank the lot
await ev(() => window.__rb.trolleyKey()); await adv(20);
{ const f = map.forts[slot]; await stand(f.mat.x, f.mat.z, 0); await adv(10);
  check("the prompt offers to bank", /BANK/.test(await prompt()));
  await ev(() => window.__rb.act("bank")); await adv(20);
  inv = await ev(() => window.__rb.inv()); ts = await carts();
  check("all four banked from the trolley", inv.bank.length === 4 && ts[0].load.length === 0 && inv.push > 0); }

// ---- tipped over: the load goes everywhere
await stand(4, -6, 0);
{ const me = await ev(() => window.__rb.me());
  for (const dx of [0.9, -0.9]) { const id = await ev(([c, x, z]) => window.__rb.lootAt(c, x, z), ["hands", me.x + dx, me.z + 0.5]); await adv(8); await ev((i) => window.__rb.act("grab", i), id); await adv(30); }
  ts = await carts();
  check("two more things in it", ts[0].load.length === 2);
  await ev((id) => window.__rb.tipCart(id), ts[0].id); await adv(14);
  await side("trolley-6-tipped.png", 2.4, -2.4, 1.6);
  ts = await carts(); inv = await ev(() => window.__rb.inv());
  check("it's on its side, empty, and you've lost your grip", ts[0].state === 2 && ts[0].load.length === 0 && inv.push === 0);
  await adv(60 * 4 + 30);
  ts = await carts();
  check("it's stood up again after a few seconds", ts[0].state === 1);
}
const perf = await ev(() => window.__rb.perf());
console.log(`  draws ${perf.draws}, triangles ${perf.triangles}`);
check("no errors on the page", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 5).join("\n"));
await browser.close();
console.log(ok ? "TROLLEY: ALL OK" : "TROLLEY: FAILED");
process.exit(ok ? 0 : 1);
