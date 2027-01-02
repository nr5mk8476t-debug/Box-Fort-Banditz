// RB38.1, stage B: knock-downs that last about four seconds, a moment's protection afterwards that you can't hide behind, and things too big to pick up hauled along the ground (docs/rebuild/RB38.1-brief.md, sections 4 and 5).
import test from "node:test";
import assert from "node:assert/strict";
import { CLOCK } from "../src/sim/clock.js";
import { LOOT } from "../src/sim/loot.js";
import { HAUL, haulReach, haulSide, onWheels } from "../src/sim/haul.js";
import { inPlot } from "../src/sim/forts.js";
import { ItemState } from "../src/sim/sim.js";
import { PUNCH } from "../src/sim/tune.js";

import { Gym, KIND } from "./gym.js";
const N = 0, S = Math.PI, W = -Math.PI / 2;
const at = (g: Gym, a: number, b: number) => { const p = g.move(a), q = g.move(b); return Math.atan2(q.x - p.x, q.z - p.z); };
const kind = (id: string) => LOOT.findIndex((k) => k.id === id);
const drags = LOOT.map((k, i) => ({ k, i })).filter((x) => x.k.carry === "drag" && Math.max(...x.k.size) < 2);
/** everybody but `victim` stands round them and mashes, for `secs`; what happened to the victim, tick by tick */
function gang(n: number, secs: number, fight = false) {
  const g = new Gym(n), log: boolean[] = [], safe: boolean[] = []; let bounced = 0;
  const spot = (i: number) => [Math.sin((i * 2 * Math.PI) / (n - 1)) * 1.1, Math.cos((i * 2 * Math.PI) / (n - 1)) * 1.1];
  g.place(0, 0, 0, N); for (let i = 1; i < n; i++) g.place(i, spot(i)[0], spot(i)[1], S);
  for (let t = 0; t < secs * 60; t++) {
    for (let i = 1; i < n; i++) { const m = g.move(i), [x, z] = spot(i), v = g.move(0); m.x = v.x + x; m.z = v.z + z; m.knockT = 0; g.do(i, { k: "punch", yaw: at(g, i, 0) }); }
    if (fight && g.move(0).knockT <= 0) g.do(0, { k: "punch", yaw: at(g, 0, 1) });
    g.run(1); const v = g.move(0); log.push(v.knockT > 0); safe.push(v.immuneT > 0 && v.knockT <= 0);
  }
  for (const e of g.took("punch") as any[]) if (e.hit === 0 && e.blocked) bounced++;
  assert.deepEqual(g.sim.check(), []); return { g, log, safe, bounced };
}
const runs = (a: boolean[]) => { const out: { on: boolean; n: number }[] = []; for (const x of a) { const l = out[out.length - 1]; if (l && l.on === x) l.n++; else out.push({ on: x, n: 1 }); } return out; };

test("three against one: down about four seconds a time, up for longer than the protection in between, and never held down", () => {
  const { log, bounced } = gang(4, 40), r = runs(log), downs = r.filter((x) => x.on).slice(0, -1), ups = r.filter((x) => !x.on).slice(1, -1);
  assert.ok(downs.length >= 3, `${downs.length} knock-downs in 40 seconds`);
  for (const d of downs) assert.ok(d.n / 60 >= 3 && d.n / 60 <= 5, `down for ${(d.n / 60).toFixed(2)} s`);
  for (const u of ups) assert.ok(u.n / 60 >= PUNCH.immune, `on their feet for ${(u.n / 60).toFixed(2)} s between them`);
  assert.ok(bounced > 0, "punches landed in the protected time and did nothing");
});
test("three against one who fights back: hitting out ends the protection there and then, and still nobody is held down for good", () => {
  const { log, safe } = gang(4, 40, true), ups = runs(log).filter((x) => !x.on).slice(1, -1), s = runs(safe).filter((x) => x.on);
  assert.ok(s.length && s.every((x) => x.n / 60 < PUNCH.immune - 0.2), `the longest protection was ${Math.max(...s.map((x) => x.n / 60)).toFixed(2)} s`);
  assert.ok(ups.every((x) => x.n / 60 >= PUNCH.steady - 0.05), "always time to do something before the next one");
});
test("you can't be invulnerable for good: knocked down over and over, the protection is never longer than it says", () => {
  const { safe, log } = gang(3, 60); assert.ok(Math.max(...runs(safe).filter((x) => x.on).map((x) => x.n / 60)) <= PUNCH.immune + 0.05);
  assert.ok(log.filter(Boolean).length / log.length < 0.75, "and most of a minute isn't spent on the floor in one go");
});
test("throwing something, or snatching the thing everyone wants, ends your protection as well; walking off with something nobody is near doesn't", () => {
  const g = new Gym(2); g.place(0, 0, 0, N); g.place(1, 0, 20, S); const near = g.give(0, KIND.can); void near;
  g.move(0).immuneT = 2; g.do(0, { k: "throw", yaw: N, pitch: 0, c: 0.5, pocket: true }); g.run(2); assert.equal(g.move(0).immuneT, 0, "a throw");
  const h = new Gym(2); h.place(0, 0, 0, N); h.place(1, 0, 30, S); const a = h.item(KIND.can, 0, 0.8); h.move(0).immuneT = 2; h.do(0, { k: "grab", item: a.id }); h.run(14); assert.equal(a.owner, 0); assert.ok(h.move(0).immuneT > 1, "nobody there: still safe");
  const j = new Gym(2); j.place(0, 0, 0, N); j.place(1, 0, 2.5, S); const b = j.item(KIND.can, 0, 0.8); j.move(0).immuneT = 2; j.do(0, { k: "grab", item: b.id }); j.run(14); assert.equal(b.owner, 0); assert.equal(j.move(0).immuneT, 0, "right under their nose: not");
});
test("four people after one thing: one of them has it, whoever ends up on the floor, and it is never in two places", () => {
  const g = new Gym(4); const it = g.item(KIND.tv, 0, 0); for (let i = 0; i < 4; i++) g.place(i, Math.sin(i * Math.PI / 2) * 1.2, Math.cos(i * Math.PI / 2) * 1.2, S);
  const had = new Set<number>();
  for (let t = 0; t < 60 * 30; t++) { for (let i = 0; i < 4; i++) { const p = g.sim.players.get(i)!; const m = p.move; if (m.knockT <= 0 && !p.held) { if (it.state === ItemState.World) { m.x = it.x + Math.sin(i * Math.PI / 2) * 0.9; m.z = it.z + Math.cos(i * Math.PI / 2) * 0.9; g.do(i, { k: "grab", item: it.id }); } else if (it.owner >= 0 && it.owner !== i) { const o = g.move(it.owner); m.x = o.x + Math.sin(i * Math.PI / 2); m.z = o.z + Math.cos(i * Math.PI / 2); g.do(i, { k: "punch", yaw: at(g, i, it.owner) }); } } }
    g.run(1); if (it.owner >= 0) had.add(it.owner); assert.equal([...g.sim.players.values()].filter((p) => p.held === it.id).length, it.state === ItemState.Held ? 1 : 0); if (t % 60 === 0) assert.deepEqual(g.sim.check(), []); }
  assert.ok(had.size >= 2, `it changed hands: ${[...had]}`);
});
test("whatever is too big to pick up is hauled along the ground at your side: never in the air, never through a wall, never on top of you", () => {
  for (const { i, k } of drags) {
    const g = new Gym(1); g.place(0, 0, 0, N); const it = g.give(0, i); g.run(1); assert.equal(it.state, ItemState.Held, k.id);
    g.hold(0, { mz: 1, yaw: N }); g.seconds(1); g.hold(0, { mz: 1, yaw: W }); g.seconds(2.5);
    const m = g.move(0), d = Math.hypot(it.x - m.x, it.z - m.z); assert.ok(Math.abs(it.y - m.y) < 0.05, `${k.id} is on the ground`); assert.ok(d > haulReach(i) - 0.15 && d < haulReach(i) + HAUL.ahead + 0.15, `${k.id} is ${d.toFixed(2)} m off, wanted ${haulReach(i).toFixed(2)}`);
    const a = Math.atan2(it.x - m.x, it.z - m.z) - m.yaw; assert.ok(Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - haulSide(i)) < 0.2, `${k.id} is ahead of you and to your right`);
  }
});
test("something with wheels goes quicker than something without, and comes round more slowly", () => {
  const go = (i: number) => { const g = new Gym(1); g.place(0, 0, -16, N); g.give(0, i); g.hold(0, { mz: 1, yaw: N }); g.seconds(3); return g.at(0).z + 16; };
  const w = drags.filter((x) => onWheels(x.i)), n = drags.filter((x) => !onWheels(x.i)); if (!w.length) return assert.fail("nothing to haul has wheels");
  assert.ok(go(w[0].i) > go(n[0].i) * 1.15, `${w[0].k.id} ${go(w[0].i).toFixed(1)} m, ${n[0].k.id} ${go(n[0].i).toFixed(1)} m`);
});
test("knocked down while hauling: it stays where it was, whoever is quickest has it next, and it can always be got at", () => {
  const g = new Gym(2), i = drags[0].i; g.place(0, 0, 0, N); g.place(1, 0, 1.2, S); const it = g.give(0, i); g.run(30); const x = it.x, z = it.z;
  for (let n = 0; n < 3; n++) { g.place(0, 0, 0, N); g.place(1, -0.4, 1.1, S); g.do(1, { k: "punch", yaw: at(g, 1, 0) }); g.seconds(PUNCH.cooldown + 0.05); }
  assert.ok(g.move(0).knockT > 0); assert.equal(it.state, ItemState.World); g.seconds(1.5); assert.ok(Math.hypot(it.x - x, it.z - z) < 1.6, `it is ${Math.hypot(it.x - x, it.z - z).toFixed(2)} m from where it was`); assert.ok(it.rest || Math.abs(it.vy) < 0.5);
  g.do(1, { k: "grab", item: it.id }); const m = g.move(1); m.x = it.x + 1.1; m.z = it.z; g.do(1, { k: "grab", item: it.id }); g.run(14); assert.equal(it.owner, 1); assert.deepEqual(g.sim.check(), []);
});
// (RB38.2: the rule itself, all four corners of it: test/hauling.test.ts)
void kind; void inPlot; void CLOCK;

// ---- RB38.2: the review: "A missed punch left the player protected. The release notes say protection ends when you swing."
test("a punch that hits nobody ends your protection the moment you throw it; one that could never have been thrown costs you nothing", () => {
  const up = (g: Gym) => { g.move(0).immuneT = PUNCH.immune; g.sim.players.get(0)!.steadyT = 0; };
  const g = new Gym(2); g.place(0, 0, 0, N); g.place(1, 0, 30, S); up(g); g.do(0, { k: "punch", yaw: N }); g.run(1); assert.equal(g.move(0).immuneT, 0, "a miss: over at once"); assert.ok(g.sim.players.get(0)!.steadyT > PUNCH.steady - 0.1, "and the second and a bit on your feet still stands"); g.run(20); assert.ok(g.took("punch").every((e: any) => e.hit === -1));
  const h = new Gym(2); h.place(0, 0, 0, N); h.place(1, 0, 1.2, S); up(h); h.do(0, { k: "punch", yaw: N }); h.run(1); assert.equal(h.move(0).immuneT, 0, "one that lands");
  // rejected: still getting over the last one; hands full; flat out; a stagger
  for (const [why, set] of [["too soon after the last", (q: Gym) => { q.sim.players.get(0)!.punchCd = 0.4; }], ["hands full", (q: Gym) => { q.give(0, drags[0].i); up(q); }], ["staggering", (q: Gym) => { q.move(0).stumbleT = 0.4; }]] as const) { const q = new Gym(2); q.place(0, 0, 0, N); q.place(1, 0, 30, S); up(q); set(q); q.do(0, { k: "punch", yaw: N }); q.run(3); assert.ok(q.move(0).immuneT > 1.5, `${why}: nothing thrown, nothing lost`); assert.equal(q.took("swing").length, 0); }
});
test("sliding into somebody, even somebody nobody can floor yet, is going for them; sliding away from everybody isn't", () => {
  for (const [near, safe] of [[true, false], [true, true], [false, false]] as const) { const g = new Gym(2); g.place(0, 0, 0, N); g.place(1, near ? 0 : 15, 4, S); g.seconds(0.6, { 0: () => ({ mz: 1, sprint: true, yaw: N }) }); g.move(0).immuneT = PUNCH.immune; if (safe) g.move(1).immuneT = 5; g.place(1, near ? 0 : 15, g.at(0).z + 2.2, S); if (safe) g.move(1).immuneT = 5; g.run(26, { 0: () => ({ mz: 1, sprint: true, crouch: true, yaw: N }) }); assert.equal(g.move(0).immuneT <= 0, near, `near ${near}, them safe ${safe}`); if (safe) assert.equal(g.move(1).knockT, 0); }
});
test("two of them on one who swings at nothing as fast as they can: hit, but never floored again inside the time to get up and move", () => {
  const { log } = gang(3, 40, true), ups = runs(log).filter((x) => !x.on).slice(1, -1); assert.ok(ups.length > 1 && ups.every((x) => x.n / 60 >= PUNCH.steady - 0.05), `${ups.map((x) => (x.n / 60).toFixed(2))}`);
});
