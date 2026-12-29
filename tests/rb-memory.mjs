// RB27.1: where the memory goes, four budgets kept apart: the JavaScript heap (after a forced clean-up), the part of it that is
// mesh data, what has been handed to the graphics card (buffers), and its pictures. Works on any build.
// Usage: node tests/rb-memory.mjs [label]   BASE=http://localhost:4183  SQUARE=1  LEVEL=6
import { chromium } from "playwright";
const BASE = process.env.BASE ?? "http://localhost:4183", label = process.argv[2] ?? "now";
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-precise-memory-info"] });
const page = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(), bad = []; page.on("pageerror", (e) => bad.push(String(e)));
await page.addInitScript(() => { // count what the page gives the graphics card
  // (RB39.2: by the size its format really takes. It used to charge 4 bytes a pixel for everything: the sun's shadow pictures are 1 and 2, and it read 104 MB too high)
  const per = (f) => ({ 33321: 1, 33323: 2, 33189: 2, 33325: 2, 34842: 8, 34836: 16 }[f] ?? 4);
  const G = WebGL2RenderingContext.prototype, buf = new Map(), tex = new Map(), rb = new Map(), bound = {}; let vao = null; const eab = new Map(); let tx = null, r = null; const M = (window.__gpu = { buffers: 0, textures: 0, targets: 0 });
  const put = (map, k, o, n) => { M[k] += n - (map.get(o) ?? 0); map.set(o, n); }, wrap = (n, f) => { const old = G[n]; G[n] = function (...a) { f.apply(this, a); return old.apply(this, a); }; };
  wrap("bindVertexArray", (v) => { vao = v; }); wrap("bindBuffer", (t, o) => { if (t === 34963) eab.set(vao, o); else bound[t] = o; });
  wrap("bufferData", (t, d) => put(buf, "buffers", t === 34963 ? eab.get(vao) : bound[t], typeof d === "number" ? d : d?.byteLength ?? 0));
  wrap("deleteBuffer", (o) => { M.buffers -= buf.get(o) ?? 0; buf.delete(o); });
  wrap("bindTexture", (t, o) => { tx = o; }); wrap("texStorage2D", (t, l, f, w, h) => put(tex, "textures", tx, Math.round(w * h * per(f) * (l > 1 ? 4 / 3 : 1)))); wrap("texImage2D", function (...a) { if (a.length >= 9 && a[1] === 0) put(tex, "textures", tx, a[3] * a[4] * per(a[2])); });
  wrap("deleteTexture", (o) => { M.textures -= tex.get(o) ?? 0; tex.delete(o); });
  wrap("bindRenderbuffer", (t, o) => { r = o; }); wrap("renderbufferStorageMultisample", (t, s, f, w, h) => put(rb, "targets", r, w * h * 4 * Math.max(1, s))); wrap("renderbufferStorage", (t, f, w, h) => put(rb, "targets", r, w * h * 4)); wrap("deleteRenderbuffer", (o) => { M.targets -= rb.get(o) ?? 0; rb.delete(o); });
});
const cdp = await page.context().newCDPSession(page);
const read = async (at) => { await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage"); const h = await cdp.send("Runtime.getHeapUsage"); const m = await page.evaluate(() => ({ g: window.__gpu, pm: performance.memory.usedJSHeapSize })); const mb = (n) => +(n / 1048576).toFixed(1);
  return { at, "heap (as the browser reports it)": mb(m.pm), "of which objects": mb(h.usedSize), "of which array data": mb(h.backingStorageSize ?? 0), "GPU buffers": mb(m.g.buffers), "GPU pictures": mb(m.g.textures), "GPU targets": mb(m.g.targets) }; };
await page.goto(`${BASE}/?solo&test=1&map=city&square=${process.env.SQUARE ?? 1}&fort=${process.env.LEVEL ?? 6}&clock=manual&bots=0&rounds=0&hour=10&name=B`);
await page.waitForFunction(() => window.__rb?.status() === "live" && window.__rb.warmed(), null, { timeout: 160000 });
await page.evaluate(() => window.__rb.advance(30)); const rows = [await read("in the square")];
const shops = await page.evaluate(() => window.__rb.sites?.() ?? []);
for (const s of shops) { await page.evaluate((s) => { window.__rb.place(window.__rb.slot(), s.x, s.z, 0); window.__rb.advance(30); }, s); rows.push(await read(s.id)); }
console.log(label); console.table(rows); if (bad.length) console.log("ERRORS", bad.slice(0, 4)); 
if (process.env.LIST) { const l = await page.evaluate(() => { const g = window.__rb.scene?.(); return g; }); console.log(JSON.stringify(l)); }
await b.close();
