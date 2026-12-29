// RB39: the six newest small shops, to look at: across the road, walking up, in at the door, back towards it, upstairs, the other way out. node tests/rb-shops39-shots.mjs <dir>  ONLY=sole,stan  VIEWS=street,in  NIGHT=1  W= H= SCALE=  (preview on 4183, or BASE=)
import { chromium } from "playwright"; import { mkdirSync } from "node:fs"; import { join } from "node:path";
const OUT = process.argv[2] ?? "shops39", BASE = process.env.BASE ?? "http://localhost:4183", ONLY = (process.env.ONLY ?? "sole,stan,snip,flash,tock,crust").split(","), NIGHT = !!process.env.NIGHT, V = process.env.VIEWS?.split(","); mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), errs = [];
const page = await (await b.newContext({ viewport: { width: +(process.env.W ?? 960), height: +(process.env.H ?? 540) }, deviceScaleFactor: +(process.env.SCALE ?? 1) })).newPage(); page.setDefaultTimeout(90000); page.on("pageerror", (e) => errs.push(String(e)));
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&rivals=0&name=Blake${process.env.EXTRA ?? ""}&${NIGHT ? "night=1" : "hour=13"}`); await page.waitForFunction(() => window.__rb?.status() === "live"); await page.addStyleTag({ content: "#hud,#perf,#banner,#label,#prompt,#tnn,#toasts,#pop{visibility:hidden!important}" });
const UP = 3.36, ev = (f, a) => page.evaluate(f, a), go = (n) => ev((n) => __rb.quick(n), n);
/** each view: eye [u, v, y], looking at [u, v, y], width of view; `in`: where the bandit stands meanwhile (so the inside is loaded) */
const CAMS = {
  sole: { in: [[4.8, 1.7, 1.65], [1.6, 4.6, 1.1], 92], back: [[3.2, 4.3, 1.65], [3.6, 0, 1.3], 92], work: [[3.6, 5.0, 1.65], [1.4, 8.9, 0.9], 92] },
  stan: { street: [[1.2, -8.0, 2.0], [4.2, 0, 2.6], 74], walk: [[-0.8, -4.6, 1.65], [4.6, 0, 1.9], 80], in: [[6.5, 1.6, 1.65], [2.6, 5.6, 1.0], 95], back: [[3.7, 5.0, 1.75], [5.6, 0, 1.0], 95], store: [[3.9, 5.5, 1.7], [4.9, 9.6, 1.0], 95], rear: [[-1.2, 3.6, 1.7], [0.2, 8.6, 1.2], 85] },
  snip: { in: [[1.6, 1.2, 1.65], [6.6, 4.4, 1.2], 92], back: [[7.6, 4.2, 1.7], [1.2, 0.9, 1.3], 92], staff: [[8.7, 4.7, 1.7], [9.5, 0.2, 1.0], 95] },
  flash: { in: [[4.9, 1.7, 1.65], [2.2, 7.5, 1.4], 92], back: [[2.2, 8.4, 1.7], [4.6, 0, 1.5], 92], up: [[1.9, 6.6, UP + 1.65], [5.4, 0.8, UP + 1.1], 95], upback: [[3.2, 1.0, UP + 1.65], [3.0, 9.6, UP + 1.0], 95] },
  tock: { in: [[1.9, 0.6, 1.65], [3.6, 7.6, 2.5], 95], back: [[3.2, 7.4, 1.7], [3.0, 0, 2.7], 95], up: [[6.8, 7.4, UP + 1.65], [2.0, 10.8, UP + 0.9], 95], over: [[4.6, 7.8, UP + 1.7], [2.4, 1.0, 1.4], 95] },
  // (and the older six, improved)
  pawn: { in: [[5.0, 1.8, 1.65], [2.2, 6.4, 1.2], 92], room: [[5.6, 8.7, 1.7], [1.2, 10.2, 1.0], 95], roomback: [[2.6, 10.2, 1.7], [4.6, 8.2, 1.4], 95] },
  suds: { in: [[7.6, 0.7, 1.65], [4.4, 7.4, 1.2], 92], room: [[7.6, 8.0, 1.7], [3.0, 10.2, 1.0], 95], roomback: [[1.2, 9.6, 1.7], [7.0, 8.0, 1.2], 95] },
  reel: { in: [[6.7, 1.8, 1.65], [2.2, 7.4, 1.4], 92], back: [[4.6, 7.4, 1.7], [0.6, 2.0, 1.6], 95] }, grind: { in: [[6.0, 1.8, 1.65], [1.4, 5.6, 1.1], 92], back: [[7.8, 5.0, 1.7], [0.4, 2.0, 1.0], 95] },
  battery: { in: [[1.6, 0.7, 1.65], [4.6, 7.4, 1.5], 92] }, cheap: { in: [[2.2, 0.8, 1.65], [6.2, 7.2, 1.2], 92], back: [[4.2, 6.6, 1.7], [6.0, 1.0, 1.4], 95] },
  crust: { in: [[1.5, 1.2, 1.65], [7.4, 3.6, 1.1], 92], back: [[7.2, 3.4, 1.75], [1.2, 1.2, 1.2], 92], kitchen: [[9.6, 5.6, 1.75], [2.6, 7.0, 0.9], 95], rear: [[-5.2, 9.2, 1.8], [0, 5.6, 1.6], 72] },
};
for (const id of ONLY) { const q = await ev((id) => __rb.shopSite(id), id), at = (u, v) => [q.x0 + q.ux * u + q.vx * v, q.z0 + q.uz * u + q.vz * v], corner = id === "snip" || id === "crust";
  const all = { street: corner ? [[-7.5, -8.5, 2.3], [3.2, 0.5, 2.6], 72] : [[q.W * 0.72, -9.5, 2.2], [q.W / 2, 0, 3.0], 72], walk: [[corner ? q.W + 1.5 : q.door + 4.2 > q.W + 2 ? -2.2 : q.W + 2.2, -3.6, 1.65], [corner ? 2.5 : q.W * 0.45, 0, 1.9], 80], ...CAMS[id] };
  for (const [n, [e, t, fov]] of Object.entries(all)) { if (V && !V.includes(n)) continue; const [x, z] = at(e[0], e[1]), [a, c] = at(t[0], t[1]), out = n === "street" || n === "walk" || n === "rear", L = Math.hypot(x - a, z - c), [px, pz] = out ? [x + (x - a) * 0.4, z + (z - c) * 0.4] : at(Math.max(0.6, Math.min(q.W - 0.6, e[0] - ((t[0] - e[0]) / Math.hypot(t[0] - e[0], t[1] - e[1])) * 1.6)), Math.max(0.6, Math.min(q.D - 0.6, e[1] - ((t[1] - e[1]) / Math.hypot(t[0] - e[0], t[1] - e[1])) * 1.6))); void L;
    await ev(([x, z, y]) => __rb.place(0, x, z, y), [px, pz, e[2] > UP ? UP + 0.02 : 0]); await go(2); await ev((c) => __rb.spectate(c), [x, e[2], z, a, t[2], c, fov]); let p; for (let k = 0; k < 4; k++) { await go(20); await page.screenshot({ path: join(OUT, `${id}-${n}${NIGHT ? "-night" : ""}.png`) }); p = await ev(() => __rb.perf()); if (p.triangles > 3000) break; } /* (now and then a frame comes back empty here: again) */ console.log(id, n, p.triangles, "triangles", p.draws, "draws"); } }
console.log(errs.length ? "ERRORS " + errs.slice(0, 2) : "no page errors"); await b.close();
