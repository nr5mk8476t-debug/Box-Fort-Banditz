// RB37: the six forts with a real stash in them. Usage: node tests/rb-fort37-shots.mjs <dir>  (preview on 4183). ONLY=1,2  SLOT=0..3  VIEWS=gate,door,in,high  LOOT=24  W=1280
import { chromium } from "playwright"; import { mkdirSync } from "node:fs"; import { join } from "node:path";
const OUT = process.argv[2] ?? "forts37", ONLY = (process.env.ONLY ?? "1,2,3,4,5,6").split(",").map(Number), SLOT = +(process.env.SLOT ?? 0), VIEWS = (process.env.VIEWS ?? "gate,door,in,high").split(","), LOOT = +(process.env.LOOT ?? 24), W = +(process.env.W ?? 1280); mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), page = await (await browser.newContext({ viewport: { width: W, height: Math.round(W * 9 / 16) } })).newPage(), errs = []; page.on("pageerror", (e) => errs.push(String(e)));
await page.goto(`http://localhost:4183/?solo&test=1&map=city&clock=manual&bots=0&hour=${process.env.HOUR ?? 13}&name=Blake`); await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 }); await page.addStyleTag({ content: "#hud,#perf,#banner,#label,#shop{display:none!important}" });
const ev = (f, a) => page.evaluate(f, a); await ev((n) => window.__rb.quick(n), 20); if (LOOT) await ev(([s, n]) => window.__rb.stashGive(s, n), [SLOT, LOOT]);
for (const L of ONLY) {
  await ev(([s, l]) => window.__rb.fortSet(s, l), [SLOT, L]); await ev(() => window.__rb.quick(90));
  const at = (u, v) => ev(([s, u, v]) => window.__rb.fortAt(s).at(u, v), [SLOT, u, v]);
  const V = { gate: [[7, 1.7 + 1.4, 17], [0, 2.2, 0], 58], door: [[2.6, 2.1, 9.5], [-0.4, 1.8, 0], 62], in: [[1.3, 1.75, 2.9], [-1.2, 1, -2.4], 82], high: [[12, 11, 16], [0, 1.5, -0.5], 50] };
  for (const k of VIEWS) { const [e, t, fov] = V[k], a = await at(e[0], e[2]), b = await at(t[0], t[2]); await ev((c) => window.__rb.spectate(c), [a[0], e[1], a[1], b[0], t[1], b[1], fov]); await ev(() => window.__rb.quick(4)); await page.screenshot({ path: join(OUT, `f${L}-${k}-${SLOT}.png`) }); const p = await ev(() => window.__rb.perf()); console.log(L, k, p.triangles, p.draws); }
}
console.log("errors", errs); await browser.close();
