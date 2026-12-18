// RB23.1: the six fort levels, each on the same plot from the same two cameras, and four different ones across the
// park, with what each costs to draw. For Blake's comparison sheet.
// Usage: node tests/rb-fort-shots.mjs <dir>   (preview on 4183). ONLY=3,6 takes just those levels.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "forts", BASE = process.env.BASE ?? "http://localhost:4183", ONLY = process.env.ONLY ? process.env.ONLY.split(",").map(Number) : null;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errors = [], costs = [];
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
for (const lv of [0, 1, 2, 3, 4, 5, 6, 9]) {
  if (ONLY && !ONLY.includes(lv)) continue;
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=0&name=Blake&fort=${lv}`);
  await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
  await page.addStyleTag({ content: "#hud,#perf,#banner,#label,#shop{display:none!important}" });
  const ev = (fn, a) => page.evaluate(fn, a);
  await ev(() => window.__rb.advance(20));
  const f = await ev(() => window.__rb.forts()[1]), n = Math.hypot(f.x, f.z), fx = -f.x / n, fz = -f.z / n, rx = fz, rz = -fx;
  const cam = async (name, c) => { await ev((c) => window.__rb.spectate(c), c); await ev(() => window.__rb.advance(6)); await page.screenshot({ path: join(OUT, `fort-${lv}-${name}.png`) }); const p = await ev(() => window.__rb.perf()); costs.push({ level: lv, view: name, draws: p.draws, triangles: p.triangles }); };
  if (lv === 9) { await cam("across-the-park", [-34, 12, -40, 4, 1.5, 2, 52]); await cam("from-above", [0.1, 62, 0.1, 0, 0, 0, 58]); }
  else { await cam("front", [f.x + fx * 15.5 + rx * 7, 5.6, f.z + fz * 15.5 + rz * 7, f.x + fx * 1.5, 1.8, f.z + fz * 1.5, 46]); await cam("side", [f.x + rx * 13 - fx * 3, 6, f.z + rz * 13 - fz * 3, f.x, 1.4, f.z, 50]); if (lv === 6 || lv === 0) await cam("roundabout", [58, 46, -66, 0, 0, 0, 58]); }
  await page.context().close();
}
console.table(costs);
check("every view inside the budgets (250 draws, 700k triangles)", costs.every((c) => c.draws <= 250 && c.triangles <= 700000));
check("no errors on the page", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 4).join("\n"));
await browser.close();
console.log(ok ? "FORTS: ALL OK" : "FORTS: FAILED");
process.exit(ok ? 0 : 1);
