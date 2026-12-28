// RB38.2: hauling, the review's four defects and what stands round them. A piano went through a doorway wall (only a line to its MIDDLE was checked); jumping lifted it a metre off the ground; a knock-out snapped it a metre
// toward its owner and threw it in the air. Every one of these tests fails on RB38.1.
import test from "node:test";
import assert from "node:assert/strict";
import { LOOT, kindOf } from "../src/sim/loot.js";
import { footClear, haulReach, hauled, inInto } from "../src/sim/haul.js";
import { ItemState, type SimItem } from "../src/sim/sim.js";
import { PUNCH, SLIP } from "./helpers-haul.js";
import { Gym, GYM, KIND, GX, GZ } from "./gym.js";
const N = 0, E = Math.PI / 2, S = Math.PI, W = -Math.PI / 2, PIANO = kindOf("grand_piano"), MIXER = kindOf("cement_mixer");
const drags = LOOT.map((k, i) => ({ k, i })).filter((x) => hauled(x.i));
/** (the course's doorway is wider than it says: from jamb to jamb) */ const GAP = 2 * 0.975;
const narrow = (i: number) => Math.min(LOOT[i].size[0], LOOT[i].size[2]);
/** in anything solid by more than a hair? (what the eye would see: its whole outline against every wall) */
const inWall = (g: Gym, it: SimItem) => !footClear(g.sim.arena, it.kind, it.x, it.y, it.z, it.yaw, -0.02);
const has = (g: Gym, it: SimItem) => it.state === ItemState.Held && g.sim.players.get(0)!.held === it.id;

test("every big thing there is, up to a doorway, through it and back: no corner of it is ever in the wall, and whatever fits gets through", () => {
  for (const { k, i } of drags) for (const [from, yaw] of [[-5, E], [5, W]] as const) {
    const g = new Gym(1); g.place(0, GYM.doorX + from, 0.1, yaw); const it = g.give(0, i); g.hold(0, { mz: 1, yaw });
    for (let t = 0; t < 60 * 6; t++) { g.run(1); assert.ok(!inWall(g, it), `${k.id} is in the wall at tick ${t}, ${(it.x - GX).toFixed(2)}, ${(it.z - GZ).toFixed(2)}`); }
    const through = Math.sign(it.x - GX - GYM.doorX) === -Math.sign(from);
    if (narrow(i) < GAP - 0.15) assert.ok(through && has(g, it), `${k.id} (${narrow(i)} m) goes through a ${GAP} m door`);
    else if (narrow(i) > GAP) { assert.ok(!through, `${k.id} doesn't fit`); assert.equal(it.state, ItemState.World, "and you lose hold of it, there"); assert.ok(g.took("snag").length === 1); }
  }
});
test("round corners, along walls, any way you like for a minute: never in anything, never far from you, never on top of a wall", () => {
  for (const { i } of drags.filter((_, n) => n % 3 === 0 || narrow(PIANO) === narrow(n))) {
    const g = new Gym(1); let seed = 7 + i; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; g.place(0, 0, 0, N); let it = g.give(0, i), lost = 0;
    for (let t = 0; t < 60 * 60; t++) { if (t % 40 === 0) g.hold(0, { mz: 1, yaw: rnd() * 7, jump: rnd() < 0.2 }); if (!has(g, it) && t % 30 === 0) { lost++; const m = g.move(0); m.x = GX + rnd() * 6; m.z = GZ + rnd() * 6; it = g.give(0, i); }
      g.run(1); assert.ok(!inWall(g, it), `${LOOT[i].id}, tick ${t}: ${(it.x - GX).toFixed(2)}, ${it.y.toFixed(2)}, ${(it.z - GZ).toFixed(2)}`); if (has(g, it)) { const m = g.move(0); assert.ok(Math.hypot(it.x - m.x, it.z - m.z) < haulReach(i) + 1.2); } }
    assert.ok(lost < 20, `lost hold of the ${LOOT[i].id} ${lost} times`);
  }
});
test("angled walls count too: the outline of a turned box, not its middle", () => {
  const b = { x: 0, y: 1, z: 0, w: 2, h: 2, d: 2, kind: "crate", poly: [[0, -1], [1, 0], [0, 1], [-1, 0]] } as never;
  assert.equal(inInto(b, 1.2, 1.2, 0, 0.5, 0.5), 0); assert.ok(inInto(b, 0.9, 0.9, 0, 0.5, 0.5) > 0); assert.ok(inInto(b, 1.02, 1.02, Math.PI / 4, 0.5, 0.8) > 0);
});
test("jump as much as you like: the piano stays on the floor", () => {
  for (const i of [PIANO, MIXER]) { const g = new Gym(1); g.place(0, 0, 0, N); const it = g.give(0, i); g.run(30); let up = 0; for (let t = 0; t < 240; t++) { g.hold(0, { mz: t > 100 ? 1 : 0, yaw: N, jump: t % 50 < 5 }); g.run(1); up = Math.max(up, g.move(0).y); assert.ok(it.y < 0.01, `${LOOT[i].id} at ${it.y.toFixed(2)} m while you are at ${g.move(0).y.toFixed(2)}`); } assert.ok(up > 0.7, "you did jump"); assert.ok(has(g, it)); }
});
test("a kerb and a flight of steps: it goes up them and down them on whatever is under it; off a high ledge it falls, and stands where it lands", () => {
  const g = new Gym(1); g.place(0, 0, GYM.kerbZ + 4, S); const it = g.give(0, MIXER); g.hold(0, { mz: 1, yaw: S }); g.seconds(2); assert.ok(has(g, it)); assert.ok(Math.abs(it.y - GYM.kerbH) < 0.01, `on the kerb: ${it.y}`);
  g.hold(0, { mz: 1, yaw: N }); g.seconds(4); assert.ok(it.y < 0.01 && has(g, it), "and off it");
  const s = new Gym(1); s.place(0, GYM.stepsX - 3, 0, E); const c = s.give(0, MIXER); s.hold(0, { mz: 1, yaw: E }); let up = 0; for (let t = 0; t < 60 * 4 && has(s, c); t++) { s.run(1); up = Math.max(up, c.y); assert.ok(!inWall(s, c)); } assert.ok(up > GYM.stepRise * GYM.steps - 0.02, `up to ${up.toFixed(2)} m`);
  const f = new Gym(1); f.sim.arena.boxes.push({ x: GX, y: 1.5, z: GZ + 40, w: 6, h: 3, d: 6, kind: "crate" } as never); const m = f.move(0); f.place(0, 0, 38.5, N); m.y = 3; const p = f.sim.addItem(PIANO, GX, 3, GZ + 40); f.do(0, { k: "grab", item: p.id }); f.run(14); assert.ok(has(f, p)); f.hold(0, { mz: 1, yaw: N }); f.seconds(5);
  assert.equal(p.state, ItemState.World); assert.ok(p.rest && p.y < 0.01, `it is on the ground: ${p.y.toFixed(2)}`); assert.ok(f.took("snag").some((e: any) => e.why === "fell")); assert.ok(!inWall(f, p));
});
/** what a piano does when its owner stops holding it, by each way of making them: how far it went, how high */
const goes = (how: string, what: (g: Gym) => void, setup = (g: Gym) => { g.place(1, 0, 1.2, S); }) => {
  for (const i of [PIANO, MIXER]) { const g = new Gym(2); g.place(0, 0, 0, N); g.place(1, 0, 30, S); const it = g.give(0, i); g.run(40); setup(g); const pocket = [g.sim.addItem(KIND.can, g.move(0).x, 0, g.move(0).z), g.sim.addItem(KIND.can, g.move(0).x, 0, g.move(0).z), g.sim.addItem(KIND.can, g.move(0).x, 0, g.move(0).z)]; for (const q of pocket) { g.do(0, { k: "grab", item: q.id }); g.run(12); }
    assert.equal(g.sim.players.get(0)!.pockets.length, 3); assert.ok(has(g, it)); what(g); let x = it.x, z = it.z, yaw = it.yaw, high = 0, far = 0, was = true;
    for (let t = 0; t < 90; t++) { if (has(g, it)) { x = it.x; z = it.z; yaw = it.yaw; } else was = false; g.run(1); if (!has(g, it)) { high = Math.max(high, it.y); far = Math.max(far, Math.hypot(it.x - x, it.z - z)); } }
    assert.ok(!was && it.state === ItemState.World && it.owner === -1, `${how}: let go of`); assert.ok(far < 0.25, `${how}: ${LOOT[i].id} moved ${far.toFixed(2)} m`); assert.ok(high < 0.02, `${how}: ${LOOT[i].id} went ${high.toFixed(2)} m up`); assert.ok(Math.abs(Math.sin(it.yaw - yaw)) < 0.1, `${how}: still facing the way it did`); assert.ok(it.rest); assert.deepEqual(g.sim.check(), []);
    // and somebody else can have it
    const m = g.move(1); m.knockT = 0; m.x = it.x + haulReach(i); m.z = it.z; g.do(1, { k: "grab", item: it.id }); g.run(14); assert.equal(it.owner, 1, `${how}: anybody can pick it up`); }
};
const punches = (g: Gym) => { for (let n = 0; n < 3; n++) { const a = g.move(0), b = g.move(1); b.x = a.x; b.z = a.z - 1.1; g.do(1, { k: "punch", yaw: N }); if (n < 2) g.seconds(PUNCH.cooldown + 0.05); } g.run(4); };
test("three punches: the piano stays put; two small things fly out of the pockets, no more", () => {
  goes("a knock-out", punches);
  const g = new Gym(2); g.place(0, 0, 0, N); g.place(1, 0, -5, N); g.give(0, PIANO); for (let i = 0; i < 4; i++) { const m = g.move(0), q = g.sim.addItem(KIND.can, m.x, 0, m.z); g.do(0, { k: "grab", item: q.id }); g.run(12); } punches(g); g.run(10); assert.ok(g.move(0).knockT > 0); assert.equal(g.sim.players.get(0)!.pockets.length, 4 - PUNCH.spill); assert.equal(g.sim.players.get(0)!.held, 0);
});
test("floored by something thrown, a slip, a fall of one's own, a lost line, and simply letting go: the same", () => {
  goes("three thrown tins", (g) => { const p = g.sim.players.get(0)!; p.hits = PUNCH.count - 1; p.hitT = 5; const a = g.move(0), t = g.sim.addItem(KIND.drill, a.x, 1, a.z - 1.2) as SimItem; t.rest = false; t.by = 1; t.vz = 14; g.run(12); assert.ok(a.knockT > 0, "floored"); });
  goes("knocked over", (g) => { (g.sim as any).knock(g.sim.players.get(0)!, SLIP.down); });
  goes("a lost line", (g) => { g.sim.setConnected(0, false); });
  goes("put down", (g) => { g.do(0, { k: "drop" }); });
});
test("a shove (throw) sends it a little way along the ground, never through a wall", () => {
  const g = new Gym(1); g.place(0, 0, GYM.wallZ - 4.5, N); const it = g.give(0, PIANO); g.run(30); const z = it.z; g.do(0, { k: "throw", yaw: N, pitch: 0.4, c: 1 }); let high = 0; for (let t = 0; t < 120; t++) { g.run(1); high = Math.max(high, it.y); assert.ok(!inWall(g, it)); } assert.ok(it.z - z > 0.1 && it.z - z < 1.6, `${(it.z - z).toFixed(2)} m`); assert.ok(high < 0.25, `${high.toFixed(2)} m up`);
});
test("full pockets, and something small in your hand as well: you can still take hold of the piano, and nothing is lost", () => {
  for (const spare of [0, 1]) { const g = new Gym(1); g.place(0, 0, 0, N); const l: SimItem[] = []; for (let i = 0; i < 5 - spare; i++) { const m = g.move(0), q = g.sim.addItem(KIND.can, m.x, 0, m.z + 0.3); g.do(0, { k: "grab", item: q.id }); g.run(12); l.push(q); } const p = g.sim.players.get(0)!; assert.equal(p.pockets.length, 4);
    const it = g.sim.addItem(PIANO, GX, 0, GZ + 2); g.do(0, { k: "grab", item: it.id }); g.run(14); assert.equal(p.held, it.id); assert.equal(p.pockets.length, 4); assert.equal(l.filter((q) => q.state === ItemState.World).length, 1 - spare, "what was in the hand is on the floor"); assert.deepEqual(g.sim.check(), []); }
});
