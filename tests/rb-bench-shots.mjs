// RB17 stage C: the benchmark block (BELL DELI, LAST STOP VIDEO, RIVET HARDWARE) from the player's own eyes, and what
// it costs. Usage: node tests/rb-bench-shots.mjs <dir>   (preview on 4183; NIGHT=1 for night)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "bench", BASE = process.env.BASE ?? "http://localhost:4183", NIGHT = process.env.NIGHT ? 1 : 0;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errors = [];
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
const VIEWS = [
  ["1-across-the-road", 6.4, -55, -Math.PI / 2, 0.16],
  ["2-across-the-road-from-the-corner", 6.5, -71, -Math.PI / 2 + 0.75, 0.2],
  ["3-along-the-pavement-toward-the-signs", -4.2, -37, Math.PI + 0.12, 0.16],
  ["4-under-the-giant-tape", -4.4, -50.5, Math.PI + 0.25, 0.55],
  ["5-into-the-hardware-bay", -3.6, -47.2, -Math.PI / 2 - 0.12, 0.04],
  ["6-the-deli-corner", -2.5, -70.5, -Math.PI / 2 + 0.7, 0.14],
  ["7-from-the-ring-street", -22, -71, Math.PI / 2 - 0.9, 0.2],
];
const run = async (query, tag) => {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=${NIGHT}&name=Blake${query}`);
  await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
  const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t);
  await adv(30); await ev(() => window.__rb.skip(260)); // (a moment when no car is passing the block)
  const slot = await ev(() => window.__rb.slot()), costs = {};
  for (const [name, x, z, yaw, pitch] of VIEWS) {
    await ev(([s, x, z, y, p]) => { window.__rb.place(s, x, z); window.__rb.look(y, p); window.__rb.drive({ yaw: y, pitch: p }); }, [slot, x, z, yaw, pitch]);
    await adv(14);
    if (tag !== null) await page.screenshot({ path: join(OUT, `bench-${name}${tag}.png`) });
    const p = await ev(() => window.__rb.perf());
    costs[name] = { draws: p.draws, triangles: p.triangles };
  }
  // can you step into the hardware bay, and are the shops' walls solid?
  if (tag !== null) {
    await ev(([s]) => { window.__rb.place(s, -4.5, -47.2); window.__rb.look(-Math.PI / 2, 0); window.__rb.drive({ yaw: -Math.PI / 2, pitch: 0, mz: 1 }); }, [slot]); await adv(90);
    const inBay = await ev(() => window.__rb.me());
    check(`you can walk in at the hardware store's roller door (x ${inBay.x.toFixed(1)})`, inBay.x < -8.6); // (RB18: it is a real shop now, so you carry on in)
    await ev(([s]) => { window.__rb.place(s, -4.5, -55); window.__rb.drive({ yaw: -Math.PI / 2, pitch: 0, mz: 1 }); }, [slot]); await adv(90);
    const atWall = await ev(() => window.__rb.me());
    check(`the video shop's front is solid (x ${atWall.x.toFixed(1)})`, atWall.x > -8.0);
    await ev(() => window.__rb.drive({ mz: 0 }));
  }
  await page.close();
  return costs;
};
const now = await run("", NIGHT ? "-night" : "");
const before = NIGHT ? null : await run("&bench=0", null);
console.log("  view".padEnd(44), "draws", "triangles", before ? "(the plain building that was there)" : "");
for (const [name] of VIEWS) console.log("  " + name.padEnd(42), String(now[name].draws).padEnd(5), String(now[name].triangles).padEnd(9), before ? `${before[name].draws} / ${before[name].triangles}  (+${now[name].triangles - before[name].triangles})` : "");
check("every view inside the budgets (250 draws, 700k triangles)", Object.values(now).every((c) => c.draws <= 250 && c.triangles <= 700000));
check("no errors on the page", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 5).join("\n"));
await browser.close();
console.log(ok ? "BENCH: ALL OK" : "BENCH: FAILED");
process.exit(ok ? 0 : 1);
