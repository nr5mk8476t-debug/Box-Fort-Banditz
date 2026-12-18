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
  else { await cam("front", [f.x + fx * 21 + rx * 9, 8.5, f.z + fz * 21 + rz * 9, f.x + fx * 1.0, 2.2, f.z + fz * 1.0, 50]); await cam("side", [f.x + rx * 20 - fx * 2 , 8, f.z + rz * 20 - fz * 2, f.x, 1.8, f.z, 52]); await cam("door", [f.x + fx * 9.6 + rx * 1.2, 1.7, f.z + fz * 9.6 + rz * 1.2, f.x - fx * 1, 1.5, f.z - fz * 1, 70]); if (lv === 6 || lv === 0) await cam("roundabout", [58, 46, -66, 0, 0, 0, 58]); }
  if (lv === 0) { // the PLAY check: pay at your own board, two seconds of hammering, and the next level stands
    const pad = await ev(() => window.__rb.fortAt(0).pad), mine = await ev(() => window.__rb.forts()[0]);
    await ev(() => window.__rb.cash(0, 1000)); await ev((p) => window.__rb.place(0, p.x, p.z, 0), pad); await ev(() => window.__rb.advance(30));
    const prompt = await page.evaluate(() => document.querySelector("#prompt")?.textContent ?? "");
    check(`at the board the prompt offers the next level ("${prompt.slice(0, 60)}")`, /BUILD THE HUMBLE DUMP/.test(prompt));
    await ev(() => window.__rb.act("fortUp")); await ev(() => window.__rb.advance(50));
    const n = Math.hypot(mine.x, mine.z), gx = -mine.x / n, gz = -mine.z / n;
    await ev((c) => window.__rb.spectate(c), [mine.x + gx * 14 + gz * 6, 6, mine.z + gz * 14 - gx * 6, mine.x, 1.6, mine.z, 50]); await ev(() => window.__rb.advance(4));
    await page.screenshot({ path: join(OUT, "fort-being-built.png") });
    check("not built until the hammering stops", (await ev(() => window.__rb.fortLv()[0])) === 1);
    await ev(() => window.__rb.advance(120));
    check("then it stands at level 2", (await ev(() => window.__rb.fortLv()[0])) === 2);
    await ev(() => window.__rb.fortSet(0, 4)); await ev(() => window.__rb.advance(20));
    const inside = await ev(() => { const f = window.__rb.fortAt(0); return f.at(2.2, 2.4); });
    await ev((p) => window.__rb.place(0, p[0], p[1], 0), inside); await ev(() => window.__rb.spectate(null)); await ev(() => window.__rb.advance(20));
    await page.screenshot({ path: join(OUT, "fort-4-from-inside.png") });
    // (RB23.2) THE STASH ON DISPLAY: 30 banked things at level 4, seen from the doorway; then the same stash at level 1 (most of it in crates)
    await ev(() => window.__rb.stashGive(0, 30)); await ev(() => window.__rb.advance(40));
    await ev((p) => window.__rb.place(0, p.x, p.z, 0), pad);
    const fr = await ev(() => { const f = window.__rb.fortAt(0); return { door: f.at(3.4, 2.6), back: f.at(-2.2, -2.4), yard: f.at(-6, 6.5), mid: f.at(0, 0) }; });
    await ev((c) => window.__rb.spectate(c), [fr.door[0], 1.75, fr.door[1], fr.back[0], 1.0, fr.back[1], 80]); await ev(() => window.__rb.advance(6));
    await page.screenshot({ path: join(OUT, "stash-4-shelves.png") });
    const s4 = await ev(() => window.__rb.stashShown(0));
    check(`level 4 shows the stash on its shelves and floor (${JSON.stringify(s4)})`, s4 && s4.shown + s4.over === 30 && s4.shown >= 20);
    await ev(() => window.__rb.fortSet(0, 1)); await ev(() => window.__rb.advance(30));
    await ev((c) => window.__rb.spectate(c), [fr.yard[0], 4.5, fr.yard[1], fr.mid[0], 0.6, fr.mid[1], 60]); await ev(() => window.__rb.advance(6));
    await page.screenshot({ path: join(OUT, "stash-1-pile-and-crates.png") });
    const s1 = await ev(() => window.__rb.stashShown(0));
    check(`level 1 shows a few and crates the rest (${JSON.stringify(s1)})`, s1 && s1.shown <= 8 && s1.crates > 0 && s1.shown + s1.over === 30);
    // the worst case for cost: four mansions, each with 60 things banked, seen across the park
    for (let k = 0; k < 4; k++) { await ev((k) => window.__rb.fortSet(k, 6), k); }
    await ev(() => window.__rb.stashGive(0, 30));
    await ev(() => window.__rb.advance(30));
    await cam("full-mansions-across-the-park", [-34, 12, -40, 4, 1.5, 2, 52]);
    await cam("full-mansion-close", [mine.x + gx * 13 + gz * 5, 3.2, mine.z + gz * 13 - gx * 5, mine.x, 1.6, mine.z, 60]);
  }
  await page.context().close();
}
console.table(costs);
check("every view inside the budgets (250 draws, 700k triangles)", costs.every((c) => c.draws <= 250 && c.triangles <= 700000));
check("no errors on the page", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 4).join("\n"));
await browser.close();
console.log(ok ? "FORTS: ALL OK" : "FORTS: FAILED");
process.exit(ok ? 0 : 1);
