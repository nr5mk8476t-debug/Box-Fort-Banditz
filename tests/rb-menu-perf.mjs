// A3: what the main menu costs, measured the same way on any build (the old menu has no `__rb.menu`: it is measured
// as it stands). Frame rate over ten seconds of real time, draws and triangles, memory, audio sources, load time.
// Usage: BASE=http://localhost:4183 node tests/rb-menu-perf.mjs <label> [visit ...]
// The test box draws in software: the frame times compare two builds here; they say nothing about a real GPU.
import { chromium } from "playwright";
const BASE = process.env.BASE ?? "http://localhost:4183", label = process.argv[2] ?? "menu", visits = process.argv.slice(3).map(Number);
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--enable-precise-memory-info"] });
const rows = [];
for (const visit of visits.length ? visits : [0]) {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  await page.addInitScript(() => { window.__src = { started: 0, live: new Set() }; for (const proto of [AudioScheduledSourceNode.prototype, AudioBufferSourceNode.prototype]) { const s0 = proto.start; proto.start = function (...a) { window.__src.started++; window.__src.live.add(this); this.addEventListener("ended", () => window.__src.live.delete(this)); return s0.apply(this, a); }; } });
  const t0 = Date.now();
  await page.goto(`${BASE}/?test=1&map=city&visit=${visit}&sky=day`);
  await page.waitForFunction(() => window.__rb && !document.getElementById("title").classList.contains("hidden"), null, { timeout: 120000 });
  const loadMs = Date.now() - t0;
  await page.mouse.click(1200, 450); // (sound on)
  await page.waitForTimeout(4000);
  const m = await page.evaluate(async () => {
    const times = []; let last = performance.now();
    const s0 = window.__src.started;
    await new Promise((done) => { const end = last + 10000; const f = (t) => { times.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
    times.sort((a, b) => a - b);
    const p = window.__rb.perf(), st = window.__rb.menu?.state?.() ?? null;
    return { frames: times.length, mean: times.reduce((a, b) => a + b, 0) / times.length, p50: times[Math.floor(times.length * 0.5)], p99: times[Math.floor(times.length * 0.99)], draws: p.draws, meshes: p.meshes, triangles: p.triangles, heapMB: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0, geometries: p.geometries, textures: p.textures, sources: window.__src.live.size, started: window.__src.started - s0, shot: st?.name ?? "the old circling camera", gag: st?.gagName ?? "" };
  });
  rows.push({ build: label, view: m.shot, "load ms": loadMs, fps: +(m.frames / 10).toFixed(1), "frame ms": +m.mean.toFixed(1), "p99 ms": +m.p99.toFixed(1), draws: m.draws, meshes: m.meshes, triangles: m.triangles, "heap MB": +m.heapMB.toFixed(0), "audio now": m.sources, "audio started /10 s": m.started });
  await page.context().close();
}
console.table(rows);
console.log(JSON.stringify(rows));
await browser.close();
