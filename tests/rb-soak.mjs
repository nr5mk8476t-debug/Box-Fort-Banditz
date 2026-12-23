// RB27.1: does going in and out of shops for half an hour leak? A real half hour: round and round every shop, in at a run, out far enough for it to be
// unloaded, the match going on all the while. A reading a minute, each after a forced clean-up. Usage: MINUTES=31 node tests/rb-soak.mjs <out.json>
import { chromium } from "playwright"; import { writeFileSync } from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:4183", MIN = Number(process.env.MINUTES ?? 31);
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-precise-memory-info"] });
const page = await (await b.newContext({ viewport: { width: 160, height: 90 } })).newPage(), bad = []; page.on("pageerror", (e) => bad.push(String(e)));
await page.goto(`${BASE}/?solo&test=1&map=city&square=1&fort=6&clock=manual&bots=3&rounds=0&name=B`); await page.waitForFunction(() => window.__rb?.status() === "live" && window.__rb.warmed(), null, { timeout: 160000 });
const cdp = await page.context().newCDPSession(page), rows = [], t0 = Date.now(); let laps = 0;
const read = async () => { await page.evaluate(() => { window.__rb.place(window.__rb.slot(), 0, 3, 0); window.__rb.advance(10); }); await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage");
  const r = await page.evaluate(() => { const rb = window.__rb, p = rb.perf(), h = rb.held(), l = rb.stream().log, ids = rb.hostSim().items.map((i) => i.id); return { heap: performance.memory.usedJSHeapSize / 1048576, meshesMB: h.buffers / 1048576, picturesMB: h.pictures / 1048576, geometries: p.geometries, textures: p.textures, things: ids.length, doubled: ids.length - new Set(ids).size, lastWorst: Math.max(0, ...l.slice(-40).filter((e) => !e.jump).map((e) => e.worst)) }; });
  rows.push({ minute: +((Date.now() - t0) / 60000).toFixed(1), laps, ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(1)])) }); writeFileSync(process.argv[2], JSON.stringify(rows)); };
await read(); let next = 1;
while (Date.now() - t0 < MIN * 60000) {
  await page.evaluate(() => { const rb = window.__rb, me = rb.slot(); for (const s of rb.sites()) { const dx = s.door[0] - s.x, dz = s.door[1] - s.z, l = Math.hypot(dx, dz); for (let d = 120; d > 0; d -= 13 / 60) rb.streamAt(s.x + (dx / l) * d, s.z + (dz / l) * d); rb.place(me, s.x, s.z, 0); rb.advance(6); rb.skip(120); for (let d = 0; d < 130; d += 1) rb.streamAt(s.x + (dx / l) * d, s.z + (dz / l) * d); } });
  laps++; if (Date.now() - t0 > next * 60000) { await read(); next++; }
}
await read(); console.table(rows.filter((_, i) => i % 5 === 0 || i === rows.length - 1)); const half = rows.slice(Math.floor(rows.length / 2)), avg = (l, k) => l.reduce((a, r) => a + r[k], 0) / l.length, q = Math.floor(half.length / 2);
console.log(`second half: heap ${avg(half.slice(0, q), "heap").toFixed(1)} -> ${avg(half.slice(q), "heap").toFixed(1)} MB; meshes on the card ${avg(half.slice(0, q), "meshesMB").toFixed(1)} -> ${avg(half.slice(q), "meshesMB").toFixed(1)} MB; ${laps} laps, ${bad.length} errors`); await b.close();
