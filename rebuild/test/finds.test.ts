// RB38: WHAT'S IN THERE? The bins, dumpsters, boxes, crates and vending machines (sim/finds.ts). City with the square only.
import { test } from "node:test"; import assert from "node:assert/strict";
import { Sim, ItemState, type SimEvent } from "../src/sim/sim.ts"; import { MAP, YARD, yardArena } from "../src/sim/scene.ts"; import { SQUARE } from "../src/sim/square.ts"; import { CLOCK } from "../src/sim/clock.ts"; import { LOOT, kindOf } from "../src/sim/loot.ts"; import { makeRng } from "@bfb/shared";
import { FIND, FINDS, FIND_KINDS, GAGS, LIVES, findKinds, findPool, findWorth, packBits, rollFind, unpackBits } from "../src/sim/finds.ts"; import { saleValue } from "../src/sim/wealth.ts"; import { Match } from "./harness.ts"; import { HostSession } from "../src/net/host.ts";
const skip = MAP !== "city" || !SQUARE, PLAIN = { ...CLOCK };
function clocked<T>(c: Partial<typeof CLOCK>, fn: () => T): T { Object.assign(CLOCK, PLAIN, c); try { return fn(); } finally { Object.assign(CLOCK, PLAIN); } }
const C = { day: 60, night: 60, prep: 4, start: 0, rounds: 3 }, finds = YARD.finds ?? [];
function setup(seed = 5) {
  const sim = new Sim(seed, yardArena()); for (const n of ["A", "B"]) sim.addPlayer(n); const ev: SimEvent[] = []; let seq = 0; const P = (s: number) => sim.players.get(s)!, run = (n: number) => { for (let i = 0; i < n; i++) { sim.step(); ev.push(...sim.drainEvents()); } };
  /** stand in front of it, facing it, and swing */ const hit = (s: number, n: number, wait = true) => { const f = finds[n], m = P(s).move, d = FINDS[f.kind].r + 0.75; Object.assign(m, { x: f.x + Math.sin(f.yaw) * d, z: f.z + Math.cos(f.yaw) * d, y: 0, vx: 0, vz: 0, knockT: 0, immuneT: 9 }); P(s).heat = 0; const yaw = Math.atan2(f.x - m.x, f.z - m.z); m.yaw = yaw; P(s).punchCd = 0; sim.action(s, { seq: ++seq, k: "punch", yaw } as never); if (wait) run(30); };
  const until = (ph: string) => { while (sim.phase !== ph) run(1); }, got = () => ev.filter((e) => e.t === "find") as Extract<SimEvent, { t: "find" }>[]; return { sim, ev, P, run, hit, until, got };
}
test("BLAKE'S TABLE, 200,000 dumpsters: every rarity comes up as often as it says, a legendary one time in five hundred; what a search is worth", { skip }, () => {
  const rnd = makeRng(20261226), N = 200000, n = [0, 0, 0, 0, 0, 0]; let cash = 0; for (let i = 0; i < N; i++) { const r = rollFind("dumpster", rnd); if (r.loot < 0) n[0]++; else { n[LOOT[r.loot].rarity + 1]++; cash += LOOT[r.loot].cash; } }
  FINDS.dumpster.odds.forEach((o, r) => { const p = (n[r] / N) * 100, sd = Math.sqrt((o * (100 - o)) / N); assert.ok(Math.abs(p - o) < 4 * sd, `${r}: ${p.toFixed(2)}% for ${o}%`); }); assert.ok(Math.abs(cash / N - findWorth("dumpster")) < 1.5, `${(cash / N).toFixed(1)}`);
  const all = new Set<number>();
  for (const k of FIND_KINDS) { assert.ok(Math.abs(FINDS[k].odds.reduce((a, b) => a + b, 0) - 100) < 1e-9, k); findPool(k).forEach((l, r) => assert.ok(l.length > 0 || FINDS[k].odds[r + 1] === 0, `${k} has nothing of rarity ${r}`)); if (k !== "dumpster") assert.ok(findWorth(k) < findWorth("dumpster"), k); const g = new Set<number>(); for (let i = 0; i < 9000; i++) { const x = rollFind(k, rnd); assert.ok(x.gag < GAGS.length); if (x.gag >= 0) g.add(x.gag); } assert.deepEqual([...g].map((n) => GAGS[n]).sort(), [...new Set(LIVES[k])].sort(), k); g.forEach((n) => all.add(n)); } assert.equal(all.size, GAGS.length, "every surprise lives somewhere");
});
test("they stand all over the city, each with somewhere to stand in front of it, none in the road or in each other", { skip }, () => {
  const sim = setup().sim; assert.ok(finds.length > 120, `${finds.length}`); for (const k of FIND_KINDS) assert.ok(finds.filter((f) => f.kind === k).length >= (k === "washer" ? 4 : 15), k);
  let shut = 0; finds.forEach((f, i) => { const d = FINDS[f.kind].r + 0.75; if (!sim.cops.free(f.x + Math.sin(f.yaw) * d, f.z + Math.cos(f.yaw) * d)) shut++; for (let j = 0; j < i; j++) assert.ok(Math.hypot(f.x - finds[j].x, f.z - finds[j].z) > 0.7, `${f.kind} ${i} in ${finds[j].kind} ${j}`); }); assert.ok(shut <= finds.length * 0.04, `${shut} can't be stood in front of`);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) assert.ok(finds.filter((f) => f.x * sx > 0 && f.z * sz > 0).length >= 25);
});
test("one punch, one thing, once: thrown out in front, then lying there for anybody; empty after that, for everybody, however many fists; two at once get one between them", { skip }, () => clocked(C, () => {
  const t = setup(); t.until("day"); let made = 0; for (let n = 0; n < 24; n++) t.hit(0, n); const first = t.got().filter((e) => !e.again); assert.ok(first.length >= 22, `${first.length} landed`); made = first.filter((e) => e.loot >= 0).length; assert.ok(made > 8);
  t.run(120); const out = t.sim.items.filter((i) => i.find && i.state === ItemState.World); assert.equal(out.length, made); for (const i of out) { assert.ok(i.rest || i.moved > t.sim.tick - 200); assert.ok(!i.taken && !i.night && i.owner === -1); }
  const n = first[0].n; for (let k = 0; k < 6; k++) t.hit(1, n); assert.equal(t.got().filter((e) => e.n === n && !e.again).length, 1); assert.ok(t.got().some((e) => e.n === n && e.again)); assert.equal(t.sim.items.filter((i) => i.find && i.state === ItemState.World).length, made);
  t.hit(0, 40, false); t.hit(1, 40, false); { const f = finds[40], sx = Math.cos(f.yaw), sz = -Math.sin(f.yaw); for (const [s, k] of [[0, -0.6], [1, 0.6]]) { t.P(s).move.x += sx * k; t.P(s).move.z += sz * k; t.P(s).punchYaw = Math.atan2(f.x - t.P(s).move.x, f.z - t.P(s).move.z); } } t.run(30); assert.equal(t.got().filter((e) => e.n === 40 && !e.again).length, 1); assert.deepEqual(t.sim.check(), []);
}));
test("what comes out never knocks down whoever looked, not even the big things", { skip }, () => clocked({ ...C, day: 900 }, () => {
  const sim = new Sim(77); sim.addPlayer("A"); let seq = 0; const step = (yaw: number) => { seq++; sim.pushInput(0, { seq, mx: 0, mz: 0, yaw, pitch: 0 } as never); sim.step(); sim.drainEvents(); }; for (let i = 0; i < 30; i++) step(0);
  const big = findKinds().filter((k) => LOOT[k].carry !== "pocket"); assert.ok(big.length); let n = 0; const m = sim.players.get(0)!.move;
  for (const [i, f] of YARD.finds!.entries()) { if (f.kind !== "dumpster" && f.kind !== "box") continue; m.x = f.x + Math.sin(f.yaw) * 1.4; m.z = f.z + Math.cos(f.yaw) * 1.4; m.y = m.vx = m.vz = m.knockT = m.immuneT = 0; const yaw = Math.atan2(f.x - m.x, f.z - m.z); for (let k = 0; k < 4; k++) step(yaw);
    sim.rig(LOOT[big[n++ % big.length]].id); sim.action(0, { seq: ++seq + 100000, k: "punch", yaw, at: seq } as never); for (let k = 0; k < 100; k++) { step(yaw); assert.equal(m.knockT > 0, false, `${f.kind} ${i}`); } }
}));
test("coins go straight in your hand, and the books know; a morning later most are full again; not in the preparation", { skip }, () => clocked({ ...C, day: 30, night: 5 }, () => {
  const t = setup(9); t.until("day"); finds.forEach((f, n) => { if (f.kind === "vending") t.hit(0, n); }); const paid = t.got().reduce((a, e) => a + e.coins, 0); assert.ok(paid > 0); assert.equal(t.P(0).cash, paid); assert.deepEqual(t.sim.check(), []);
  const was = t.sim.searched.filter(Boolean).length; t.until("prep"); const n = finds.findIndex((f, i) => f.kind === "bin" && !t.sim.searched[i]); t.hit(0, n); assert.ok(!t.sim.searched[n], "shut for the night"); t.until("day"); const left = t.sim.searched.filter(Boolean).length; assert.ok(left < was * (1 - FIND.refill) + 8 && left < was, `${left} of ${was}`); assert.deepEqual(t.sim.check(), []);
}));
test("found at night it pays double like anything else, but never a legendary one; found by day and dropped at night it stays as it was", { skip }, () => clocked({ ...C, day: 1.5, night: 90 }, () => {
  const t = setup(); t.until("night"); t.run(5); const take = (id: string) => { const it = t.sim.items.find((i) => i.find && i.state === ItemState.Gone)!; Object.assign(it, { kind: kindOf(id), state: ItemState.World, x: t.P(0).move.x + 0.6, z: t.P(0).move.z, y: 0, rest: true, owner: -1, taken: false, night: false }); t.sim.action(0, { seq: 5000 + it.id, k: "grab", item: it.id } as never); t.run(30); assert.equal(it.owner, 0, id); return it; };
  Object.assign(t.P(0).move, { x: 0, z: 60, y: 0 }); assert.equal(take("good_watch").night, true); const big = take("mayors_watch"); assert.equal(big.night, false); assert.ok(big.taken); assert.equal(saleValue({ kind: big.kind, night: big.night } as never), LOOT[big.kind].cash);
}));
test("the police: one who hears a vending machine comes to look; one who sees you do it minds", { skip }, () => clocked(C, () => {
  const t = setup(), v = finds.findIndex((f) => f.kind === "vending" && Math.hypot(f.x, f.z) < 130); t.until("day"); const f = finds[v], c = t.sim.cops.list.find((q) => q.car < 0)!; const w = t.sim.cops.walks!, near = w.near(f.x, f.z); c.x = w.nodes[near].x; c.z = w.nodes[near].z; c.pause = 60; c.yaw = Math.atan2(c.x - f.x, c.z - f.z); (c as { look: number }).look = c.yaw; const d = Math.hypot(c.x - f.x, c.z - f.z);
  t.sim.cops.hearken(f.x, f.z, d + 1); assert.equal(c.pause, 0); assert.ok(c.beat.length >= 1); assert.ok(!t.sim.cops.hearken(200, 200, 5));
}));
test("everybody's machine is told which are empty, and so is somebody who comes back", { skip }, () => clocked({ ...C, day: 90 }, () => {
  const b = finds.map((_, i) => i % 3 === 0); assert.deepEqual(unpackBits(packBits(b), b.length), b);
  const m = new Match(3); m.host = new HostSession({ seed: 3, match: { rounds: 1, day: 90, night: 60, prep: 6, start: 0 } }); const a = m.join("A", 40); m.seconds(1); const sim = m.host.sim; (sim.searched as boolean[])[7] = true; sim.findRev++; m.seconds(1); assert.ok(a.finds[7]); assert.ok(!a.finds[8]); const c = m.join("C", 40); m.seconds(2); assert.ok(c.finds[7], "told on arrival");
}));
