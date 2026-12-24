// (RB30) The stutter recorder: the sums it does, what it blames, and that it can't grow. And the police finding their way without a freeze.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FrameCounter } from "../src/framestats.ts";
import { Stutter, reason } from "../src/stutter.ts";
import { MAP } from "../src/sim/scene.ts";
import { Sim } from "../src/sim/sim.ts";
import { COPS } from "../src/sim/tune.ts";

test("the frame counter agrees with sorting every frame", () => {
  const c = new FrameCounter(), all: number[] = []; let seed = 7;
  for (let i = 0; i < 20000; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; const r = seed / 4294967296, ms = r > 0.999 ? 40 + r * 60 : r > 0.99 ? 18 + r * 10 : 3 + r * 2; all.push(ms); c.add(ms); }
  const s = c.summary()!, up = [...all].sort((a, b) => a - b), q = (p: number) => up[Math.ceil(p * up.length) - 1], low = (n: number) => { const k = up.slice(-Math.ceil(up.length / n)); return 1000 / (k.reduce((a, b) => a + b, 0) / k.length); };
  for (const [got, want] of [[s.median, q(0.5)], [s.p95, q(0.95)], [s.p99, q(0.99)]]) assert.ok(Math.abs(got - want) < 0.11, `${got} against ${want}`);
  assert.equal(s.worst, up[up.length - 1]); assert.ok(Math.abs(s.low1 - low(100)) < 0.5 && Math.abs(s.low01 - low(1000)) < 0.5);
  assert.deepEqual(s.over, [16.67, 33.33, 50, 100].map((t) => all.filter((x) => x > t).length)); assert.equal(s.frames, 20000);
});
test("it says MEASURED only for what it measured", () => {
  const b = { host: 0, steps: 1, hostWorst: 0, npc: 0, game: 1, draw: 2, stream: 0, ui: 0, shaders: 0, meshes: 0, pictures: 0, shadow: 0, messages: 0, wait: 0 };
  assert.deepEqual(reason({ ...b, host: 45, npc: 44 }, 50, 0), { why: "the host's step (police and staff)", sure: true });
  assert.equal(reason({ ...b, draw: 500, shaders: 12 }, 520, 0).sure, true); assert.match(reason({ ...b, draw: 500, shaders: 12 }, 520, 0).why, /shaders/);
  assert.equal(reason(b, 90, 0).sure, false); assert.match(reason(b, 90, 0).why, /outside/); assert.match(reason(b, 90, 40).why, /memory/);
});
test("two hours of a bad connection to a bad computer still fit in the same space", () => {
  const s = new Stutter(); let now = 1;
  for (let i = 0; i < 200000; i++) { now += i % 50 ? 4 : 40 + (i % 977); s.bag.draw = 3; s.frame(now, () => ({ tick: i, x: 0, z: 0, doing: "running" })); }
  assert.ok(s.worst.length <= 60 && s.recent.length <= 60); for (let i = 1; i < s.worst.length; i++) assert.ok(s.worst[i - 1].ms >= s.worst[i].ms);
  const text = s.report({ version: "test" }); assert.ok(text.length < 12000 && /1% low/.test(text) && /SUSPECTED/.test(text));
});
test("a wanted player somewhere the police can't reach doesn't freeze the host", { skip: MAP !== "city" }, () => {
  const sim = new Sim(5) as any; for (let i = 0; i < 4; i++) sim.addPlayer("P" + i);
  const nav = sim.cops.nav, n = nav.n, size: Record<number, number> = {}; for (const r of nav.region) size[r] = (size[r] ?? 0) + 1;
  const shut: number[] = []; for (let s = 0; s < n * n && shut.length < 2; s += 977) if (nav.region[s] && size[nav.region[s]] < 5000) shut.push(s);
  assert.ok(shut.length, "there is a sealed pocket on the map to try"); let most = 0;
  const on = nav.carryOn.bind(nav); nav.carryOn = (k: number) => { const was = nav.looked, r = on(k); most = Math.max(most, nav.looked - was); return r; };
  for (let i = 0; i < 1200; i++) { [...sim.players.values()].forEach((p: any, j) => { p.heat = 6; p.jailT = 0; p.move.knockT = 0; const s = shut[j]; if (s !== undefined) { p.move.x = nav.at(s % n); p.move.z = nav.at((s / n) | 0); p.move.y = 0; } }); sim.step(); sim.drainEvents(); }
  assert.ok(most <= COPS.squares, `no step looked at more than its share (${most})`);
  assert.equal(nav.path(0, 30, nav.at(shut[0] % n), nav.at((shut[0] / n) | 0)), null, "no way in");
});
