// RB27.1: INTERIOR STREAMING, checked in a browser: does it keep ahead of someone running flat out, does pacing on the line rebuild anything, does a
// jump across the city ever show an empty shop, does what was taken stay taken, does a lost graphics card come back.
// Usage: node tests/rb-stream.mjs   (preview on 4183)   PART=run|state|card   (default: all)
import { chromium } from "playwright";
const BASE = process.env.BASE ?? "http://localhost:4183", PART = process.env.PART ?? "run,state,card", want = (p) => PART.includes(p);
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-precise-memory-info"] });
const page = await (await b.newContext({ viewport: { width: 320, height: 180 } })).newPage(), bad = []; page.on("pageerror", (e) => bad.push(String(e)));
let fails = 0; const ok = (yes, what, more = "") => { if (!yes) fails++; console.log(`${yes ? "ok  " : "FAIL"} ${what}${more ? "  (" + more + ")" : ""}`); };
await page.goto(`${BASE}/?solo&test=1&map=city&square=${process.env.SQUARE ?? 1}&fort=6&clock=manual&bots=0&rounds=0&hour=10&name=B${process.env.ARCH ? "&arch=" + process.env.ARCH : ""}${process.env.EXTRA ?? ""}`);
await page.waitForFunction(() => window.__rb?.status() === "live" && window.__rb.warmed(), null, { timeout: 160000 });
const R = (f, a) => page.evaluate(f, a);
await R(() => { const rb = window.__rb; window.go = (x, z) => rb.streamAt(x, z); window.state = (key) => rb.stream().zones.find((q) => q.key === key).state; window.new_ = () => { const n = rb.stream().log.length; return () => rb.stream().log.slice(n); }; });
const zones = (await R(() => window.__rb.stream().zones)), shops = zones.filter((z) => z.key.startsWith("shop"));
console.table(zones.map((z) => ({ shop: z.room, piece: z.key, parts: z.parts, radius: +z.r.toFixed(1) })));
if (want("run")) for (const speed of [13, 39]) { // (39 = the same run on a computer managing only 20 frames a second)
  const rows = [];
  for (const z of shops) rows.push(...await R(([z, speed]) => { // in from 100 m out, to the middle, and out the other side: one step a frame at 60 frames a second
    go(z.x - 100 - z.r, z.z); go(z.x - 100 - z.r, z.z); const since = new_(); let blank = 0; // (jumped there first: that is not part of the run)
    for (let d = -100 - z.r; d < 0; d += speed / 60) { go(z.x + d, z.z, z.x, z.z); if (-d < z.r + 34 && state(z.key) !== "in") blank++; }
    for (let d = 0; d < 110 + z.r; d += speed / 60) go(z.x + d, z.z, z.x + d + 9, z.z);
    return since().map((e) => ({ "metres a second": speed, aim: z.room, ...e, blank }));
  }, [z, speed]));
  const loads = rows.filter((r) => r.what === "load"), outs = rows.filter((r) => r.what === "unload"), max = (l, k) => Math.max(0, ...l.map((r) => r[k]));
  if (process.env.LIST) console.table(loads.map((r) => ({ shop: r.shop, triangles: r.triangles, "work ms": +r.ms.toFixed(1), "worst frame ms": +r.worst.toFixed(1), frames: r.frames, "metres to spare": +r.spare.toFixed(1) })));
  ok(loads.length >= shops.length && rows.every((r) => r.blank === 0), `at ${speed} m/s every inside was ready before it could be seen`, `${loads.length} loads, least spare ${Math.min(...loads.map((r) => r.spare)).toFixed(1)} m, worst frame ${max(loads, "worst").toFixed(1)} ms, most frames ${max(loads, "frames")}`);
  ok(outs.length > 0 && max(outs, "worst") < 8, `and was let go afterwards`, `${outs.length} unloads, worst ${max(outs, "worst").toFixed(1)} ms`);
}
if (want("run")) {
  const n = await R((z) => { go(z.x - z.r - 34 - 33, z.z, z.x, z.z); for (let i = 0; i < 400; i++) go(z.x - z.r - 66, z.z, z.x, z.z); const since = new_(); for (let k = 0; k < 40; k++) for (let i = 0; i < 20; i++) go(z.x - z.r - 34 - 34 + Math.sin(i / 20 * Math.PI * 2) * 12, z.z, z.x, z.z); const seen = {}; for (const e of since()) seen[e.shop] = (seen[e.shop] ?? 0) + 1; return Math.max(0, ...Object.values(seen)); }, shops[0]);
  ok(n <= 1, "forty times to and fro over the loading line built and dropped nothing", `at most ${n} event for any one shop`);
  const t = await R((zs) => { const out = []; for (let k = 0; k < 2; k++) for (const z of zs) { go(z.x - 700, z.z, z.x, z.z); const t0 = performance.now(); go(z.x, z.z, z.x + 5, z.z); const s = window.__rb.stream(); out.push({ ready: s.zones.find((q) => q.key === z.key).state === "in", ms: performance.now() - t0, stream: s.frameMs }); } return out; }, shops);
  ok(t.every((x) => x.ready), "a jump straight into a shop finds it finished in the same frame", `longest pause ${Math.max(...t.map((x) => x.stream)).toFixed(0)} ms, hidden by the cut`);
}
if (want("state")) {
  const r = await R(() => { const rb = window.__rb, me = rb.slot(), site = rb.sites().find((s) => s.id === "bass"); rb.spectate(null);
    rb.place(me, site.x, site.z, 0); rb.advance(40); const near = rb.hostSim().items.filter((i) => i.state === 0 && Math.hypot(i.x - site.x, i.z - site.z) < 9).map((i) => i.id);
    const took = near.slice(0, 3), before = rb.hostSim().items.map((i) => i.id).sort((a, b) => a - b).join();
    const dark0 = rb.dark().length; const sw = rb.spots().find((s) => s.kind === "lights"); rb.place(me, sw.x, sw.z, sw.y); rb.advance(20); rb.act("spot", sw.n); rb.advance(30); const dark1 = rb.dark().join();
    const where = () => JSON.stringify(rb.hostSim().items.filter((i) => near.includes(i.id)).map((i) => [i.id, i.state, +i.x.toFixed(2), +i.z.toFixed(2)]));
    rb.place(me, site.x, site.z, 0); rb.advance(20); let inHand = 0; for (const id of near) { const it = rb.hostSim().items.find((i) => i.id === id); if (it.y > 1.8) continue; for (const [a, b] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) { rb.place(me, it.x + a, it.z + b, 0); rb.advance(8); rb.act("grab", id); rb.advance(12); const p = rb.hostSim().players[0]; if (p.held || p.pockets) { inHand = took[0] = id; break; } } if (inHand) break; } const was = where();
    const n = rb.stream().log.length; rb.place(me, 0, -160, 0); rb.advance(90); const gone = rb.stream().zones.filter((z) => z.room === "bass").every((z) => z.state === "out");
    const mid = rb.dark().join(); rb.place(me, site.x, site.z, 0); rb.advance(60); const back = rb.stream().zones.filter((z) => z.room === "bass").every((z) => z.state === "in");
    const ids = rb.hostSim().items.map((i) => i.id).sort((a, b) => a - b); const held = took[0], strip = (s) => JSON.stringify(JSON.parse(s).filter((x) => x[0] !== held));
    return { near: near.length, inHand: !!inHand, gone, back, dark0, dark1, mid, dark2: rb.dark().join(), same: strip(was) === strip(where()), twice: new Set(ids).size !== ids.length, sameSet: ids.join() === before, events: rb.stream().log.length - n }; });
  ok(r.near > 5 && r.inHand, "took something from the music shop and switched its lights off", `${r.near} things near, dark: ${r.dark1 || "none"}`);
  ok(r.gone && r.back, "went far enough for the shop to be unloaded, and came back to it loaded");
  ok(r.dark1 === "bass" && r.mid === "bass" && r.dark2 === "bass", "the lights were still off");
  ok(r.same && r.sameSet && !r.twice, "every other thing was exactly where it was: nothing reset, nothing doubled");
}
if (want("card")) {
  const r = await R(async () => { const rb = window.__rb, s = rb.sites().find((q) => q.id === "rivet"); rb.spectate([s.door[0], 1.7, s.door[1], s.x, 1.5, s.z, 80]); rb.advance(3); const shot = () => { const c = document.getElementById("view"), k = document.createElement("canvas"); k.width = 64; k.height = 36; rb.advance(1); k.getContext("2d").drawImage(c, 0, 0, 64, 36); return [...k.getContext("2d").getImageData(0, 0, 64, 36).data]; };
    const a = shot(), t0 = performance.now(); rb.loseCard(); await new Promise((f) => setTimeout(f, 2500)); rb.advance(5); const c = shot(); let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - c[i]); return { mean: d / a.length, bright: a.reduce((x, y) => x + y, 0) / a.length, held: rb.held() }; });
  ok(r.mean < 6 && r.bright > 90, "the graphics card was lost and given back, and the picture came back the same", `mean difference ${r.mean.toFixed(1)} of 255`);
}
ok(!bad.length, "no page errors", bad.slice(0, 2).join(" | "));
console.log(fails ? `${fails} FAILED` : "ALL OK"); await b.close(); process.exit(fails ? 1 : 0);
