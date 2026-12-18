// A3: the main menu, posed. Every camera shot at its start, middle and end; the three skies; each gag at its beats.
// Usage: node tests/rb-mainmenu-shots.mjs <dir>   (preview on 4183). WHAT=shots|skies|gags|ui picks a part.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "menu", BASE = process.env.BASE ?? "http://localhost:4183", WHAT = (process.env.WHAT ?? "shots,skies,gags,ui").split(",");
const BEATS = process.env.BEATS ? process.env.BEATS.split(",").map(Number) : null, ONLY = process.env.ONLY ? process.env.ONLY.split(",").map(Number) : null;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const W = Number(process.env.W ?? 1600), H = Number(process.env.H ?? 900);
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
const open = async (extra = "") => { await page.goto(`${BASE}/?test=1&map=city&clock=manual&visit=0&sky=day${extra}`); await page.waitForFunction(() => window.__rb?.menu?.state(), null, { timeout: 120000 }); await page.addStyleTag({ content: ".mm-logo{animation:none!important}" }); };
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (n) => ev((n) => window.__rb.advance(n), n);
const shot = (name) => page.screenshot({ path: join(OUT, name + ".png") });
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
await open();
const st = await ev(() => window.__rb.menu.state());
const costs = [];
if (WHAT.includes("shots")) for (let i = 0; i < st.shots; i++) {
  if (ONLY && !ONLY.includes(i)) continue;
  for (const [k, tag] of [[0, "a"], [0.5, "b"], [1, "c"]]) {
    await ev(([i, k]) => window.__rb.menu.hold({ shot: i, k }), [i, k]); await adv(8);
    const name = (await ev(() => window.__rb.menu.state())).name.replace(/[^a-z]+/gi, "-").toLowerCase();
    await shot(`shot-${i}-${name}-${tag}`);
    const p = await ev(() => window.__rb.perf()); costs.push({ shot: i, at: tag, draws: p.draws, triangles: p.triangles });
  }
}
if (WHAT.includes("skies")) for (const sky of ["day", "dusk", "night"]) {
  await ev((s) => { window.__rb.menu.sky(s); window.__rb.menu.hold({ shot: 0, k: 0.35 }); }, sky); await adv(8);
  await shot(`menu-${sky}`);
  await ev(() => window.__rb.menu.hold({ shot: 3, k: 0.5 })); await adv(8); await shot(`menu-${sky}-music-shop`);
}
if (WHAT.includes("gags")) {
  await ev(() => window.__rb.menu.sky("day"));
  for (let g = 0; g < st.gags.length; g++) {
    if (ONLY && !ONLY.includes(g)) continue;
    const sh = [0, 4, 2, 4, 0, 4, 3, 0][g];
    const beats = [[1.6, 2.9, 3.4, 4.6], [2.5, 4.2, 4.7, 6.5], [3, 5.9, 7.2, 8.5], [2.5, 4.4, 5.8], [2, 4, 6.3, 7.9, 8.8], [2, 3.1, 3.7, 4.6], [3, 7, 10.5, 12.2, 13.4], [3, 5.6, 6.6, 8.9, 9.5, 10.2]][g];
    for (const t of BEATS ?? beats) {
      await ev(([g, t, sh]) => window.__rb.menu.hold({ shot: sh, k: 0.5, gag: g, t }), [g, t, sh]); await adv(6);
      // (the pose settles over a few frames at the same moment)
      await ev(([g, t, sh]) => window.__rb.menu.hold({ shot: sh, k: 0.5, gag: g, t }), [g, t, sh]); await adv(10);
      await shot(`gag-${g}-${st.gags[g].replace(/[^a-z]+/gi, "-")}-${String(t).replace(".", "_")}`);
    }
    const p = await ev(() => window.__rb.perf()), s2 = await ev(() => window.__rb.menu.state()); costs.push({ gag: st.gags[g], draws: p.draws, triangles: p.triangles, actors: s2.actors, props: s2.props });
  }
}
console.table(costs);
check("every view inside the budgets (250 draws, 700k triangles)", costs.every((c) => c.draws <= 250 && c.triangles <= 700000));
check("no errors on the page", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 5).join("\n"));
await browser.close();
console.log(ok ? "MENU SHOTS: ALL OK" : "MENU SHOTS: FAILED");
process.exit(ok ? 0 : 1);
