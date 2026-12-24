// (RB31) THE FOLDER, hundreds of times over: what opening it, turning a page and looking at a thing cost the page, and whether anything is left behind.
// node tests/rb-folder-perf.mjs [times]      (the rebuild's preview on 4183). Solo, a frozen clock. Script and layout time are real; drawing here is software.
import { chromium } from "playwright";
const N = Number(process.argv[2]) || 150, browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`${process.env.BASE ?? "http://localhost:4183"}/?map=city&test=1&solo=1&clock=manual&rounds=6&ready=1&bots=3`); await page.waitForFunction(() => window.__rb?.warmed(), null, { timeout: 120000 });
const cdp = await page.context().newCDPSession(page); await cdp.send("Performance.enable");
const now = async () => { await cdp.send("HeapProfiler.collectGarbage"); const h = (await cdp.send("Runtime.getHeapUsage")).usedSize / 1048576, d = await cdp.send("Memory.getDOMCounters"); return { heap: +h.toFixed(1), nodes: d.nodes, listeners: d.jsEventListeners, ...(await page.evaluate(() => ({ taken: __rb.portraits().taken, kept: __rb.portraits().kept, meshes: __rb.made().geometries, pictures: __rb.made().textures }))) }; };
await page.evaluate(() => { __rb.skip(90); __rb.advance(2); });
const cost = (what) => page.evaluate(async ([what, N]) => {
  const press = (s) => document.querySelector(s)?.click(), times = [], step = (fn) => { const t = performance.now(); fn(); void document.getElementById("lootbox").getBoundingClientRect().height; for (const e of document.querySelectorAll("#lootbox .bin")) { e.offsetHeight; break; } times.push(performance.now() - t); }, tabs = ["fort", "win", "stuff"];
  if (what !== "open") { __rb.openBox(); __rb.advance(1); }
  for (let i = 0; i < N; i++) {
    if (what === "open") { step(() => { __rb.openBox(); __rb.hudNow(); }); press('[data-do="exit"]'); }
    else if (what === "turn") step(() => press(`#lootbox [data-do="tab:${tabs[i % 3]}"]`));
    else { const l = document.querySelectorAll('#lootbox .bins [data-do^="see:bank"]'); step(() => l[i % l.length].click()); if (i % 25 === 24) await new Promise((r) => setTimeout(r, 60)); }
  }
  if (what !== "open") press('[data-do="exit"]'); await new Promise((r) => setTimeout(r, 200)); times.sort((a, b) => a - b); return { what, median: +times[N >> 1].toFixed(2), worst: +times[N - 1].toFixed(1) };
}, [what, N]);
const rows = []; rows.push({ ...(await cost("open")), stash: 0 });
await page.evaluate(() => { __rb.stashGive(0, 120); __rb.cash(0, 9000); __rb.advance(2); });
for (const w of ["open", "turn", "look"]) rows.push({ ...(await cost(w)), stash: 120 });
await cost("look"); const a = await now(); for (const w of ["open", "turn", "look"]) await cost(w); const b = await now();
console.table(rows); console.table([a, b]); await page.waitForTimeout(300);
const left = await page.evaluate(() => ({ shut: document.getElementById("lootbox").hidden, inside: document.getElementById("lootbox").childElementCount }));
const ok = !errors.length && left.shut && !left.inside && b.heap - a.heap < 5 && b.nodes - a.nodes < 400 && b.listeners <= a.listeners + 2 && b.kept <= 40 && b.meshes <= a.meshes + 1 && b.pictures <= a.pictures + 1 && rows.every((r) => r.median < 16);
console.log(errors.join("\n") + (ok ? "THE FOLDER: ALL OK" : "THE FOLDER: SOMETHING PILES UP, OR IS SLOW")); await browser.close(); process.exit(ok ? 0 : 1);
