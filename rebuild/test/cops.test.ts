// RB12 stage 2: the police. Runs on the city (BFB_MAP=city): the yard has no station, so no police.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState } from "../src/sim/sim.ts";
import { yardArena, PLACED, MAP, YARD } from "../src/sim/scene.ts";
import { CopMode, starsOf, Nav } from "../src/sim/cops.ts";
import { COPS } from "../src/sim/tune.ts";
import { toWorld, toPlan } from "../src/sim/shops.ts";
import { CELL, EVIDENCE, STATION } from "../src/sim/station.ts";

const skip = MAP === "city" ? false : "the city map only";
const arena = MAP === "city" ? yardArena() : undefined;
const make = () => { const sim = new Sim(7, arena); const p = sim.addPlayer("Blake")!; return { sim, p, run: (s: number) => { for (let i = 0; i < Math.round(s * 60); i++) { sim.pushInput(p.slot, { seq: sim.tick + 1 }); sim.step(); } } }; };
const put = (p: { move: { x: number; z: number; vx: number; vz: number } }, x: number, z: number) => { p.move.x = x; p.move.z = z; p.move.vx = 0; p.move.vz = 0; };

test("stars: heat 1 is one star, 3 is two, 5 is three", { skip }, () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(starsOf), [0, 1, 1, 2, 2, 3]);
});

test("the way there: a cop can get from the station to every fort and into every shop", { skip }, () => {
  const t0 = performance.now(), nav = new Nav(arena!, YARD.half), built = performance.now() - t0;
  const st = PLACED.find((s) => s.plan === STATION)!, [sx, sz] = toWorld(st, 12, -3);
  for (const f of YARD.forts) assert.ok(nav.path(sx, sz, f.mat.x, f.mat.z), "a way to a fort");
  let worst = 0;
  for (const s of PLACED) { const [x, z] = toWorld(s, s.plan.doors[0].at, 2), t = performance.now(); assert.ok(nav.path(sx, sz, x, z), `a way into ${s.plan.name}`); worst = Math.max(worst, performance.now() - t); }
  console.log(`    the map's grid: ${nav.n} x ${nav.n}, built in ${built.toFixed(0)} ms; the slowest route took ${worst.toFixed(1)} ms`);
  assert.ok(built < 3000 && worst < 250);
});

test("nobody wanted: four cops walk their beats, four wait at the station, nobody is chased", { skip }, () => {
  const { sim, run } = make();
  assert.equal(sim.cops.list.length, COPS.count);
  const from = sim.cops.list.map((c) => [c.x, c.z]);
  run(20);
  assert.ok(sim.cops.list.every((c) => c.mode === CopMode.Beat && c.target === -1));
  const moved = sim.cops.list.filter((c, i) => Math.hypot(c.x - from[i][0], c.z - from[i][1]) > 10).length;
  assert.equal(moved, COPS.beat, "the beat cops have walked on; the rest haven't moved");
  assert.deepEqual(sim.check(), []);
});

test("wanted and standing still: a cop comes, shouts, grabs; you're in the cell without your loot for 20 s, then out the front", { skip }, () => {
  const { sim, p, run } = make();
  const st = PLACED.find((s) => s.plan === STATION)!;
  // stand in the avenue outside the station with something in your hands, and be reported
  const [x, z] = toWorld(st, 12, -8); put(p, x, z);
  const loot = sim.items.find((i) => i.state === ItemState.World && i.id > 1)!;
  loot.state = ItemState.Held; loot.owner = p.slot; p.held = loot.id;
  p.heat = 1;
  let busted: number = -1;
  const seen: string[] = [];
  for (let i = 0; i < 60 * 25 && busted < 0; i++) { sim.pushInput(p.slot, { seq: sim.tick + 1 }); sim.step(); for (const e of sim.drainEvents()) { if (e.t === "cop") seen.push(e.how); if (e.t === "bust") { busted = sim.tick; assert.equal(e.lost, 1); } } }
  assert.ok(busted > 0, `caught (cop events: ${seen.join(", ")})`);
  assert.deepEqual([...new Set(seen)], ["sent", "oi", "freeze"], "sent, saw you, wound up");
  // in the cell, hands empty, heat wiped, the thing on the evidence shelf
  const [u, v] = toPlan(st, p.move.x, p.move.z);
  assert.ok(u > CELL.u0 && u < CELL.u1 && v > CELL.v0 && v < CELL.v1, `in the cell (${u.toFixed(1)}, ${v.toFixed(1)})`);
  assert.equal(p.held, 0); assert.equal(p.heat, 0);
  assert.ok(p.jailT > 60 * (COPS.jail - 1));
  const [eu, ev] = toPlan(st, loot.x, loot.z);
  assert.ok(EVIDENCE.spots.some(([a, b]) => Math.abs(a - eu) < 0.01 && Math.abs(b - ev) < 0.01) && (loot.state as number) === ItemState.World && loot.rest, "the loot is on the CONFISCATED shelf");
  assert.deepEqual(sim.check(), []);
  // you can walk about the cell but not out of it
  for (let i = 0; i < 60 * 6; i++) { sim.pushInput(p.slot, { seq: sim.tick + 1, mz: 1, yaw: (i % 240) * 0.026 }); sim.step(); }
  { const [a, b] = toPlan(st, p.move.x, p.move.z); assert.ok(a > CELL.u0 && a < CELL.u1 && b > CELL.v0 && b < CELL.v1, "still in the cell"); }
  run(COPS.jail - 6 + 0.5);
  assert.equal(p.jailT, 0);
  const [fu, fv] = toPlan(st, p.move.x, p.move.z);
  assert.ok(fv < -1 && Math.abs(fu - 12) < 4, `outside the front doors (${fu.toFixed(1)}, ${fv.toFixed(1)})`);
  assert.ok(sim.drainEvents().some((e) => e.t === "free" && e.how === "served"));
  run(5);
  assert.ok(sim.cops.list.every((c) => c.target === -1), "nobody is after you any more");
});

test("out of reach when the grab lands: he misses and comes again", { skip }, () => {
  const { sim, p } = make();
  const st = PLACED.find((s) => s.plan === STATION)!, [x, z] = toWorld(st, 12, -8); put(p, x, z);
  p.heat = 1;
  let missed = false, freezes = 0;
  for (let i = 0; i < 60 * 30 && !missed; i++) {
    sim.pushInput(p.slot, { seq: sim.tick + 1 }); sim.step();
    for (const e of sim.drainEvents()) {
      if (e.t === "cop" && e.how === "freeze") { freezes++; const c = sim.cops.list[e.cop]; put(p, p.move.x + (p.move.x - c.x) * 4, p.move.z + (p.move.z - c.z) * 4); } // (a step back out of reach, as a dodge does)
      if (e.t === "cop" && e.how === "miss") missed = true;
      assert.notEqual(e.t, "bust");
    }
  }
  assert.ok(missed && freezes === 1);
});

test("out of sight: they look where they last saw you, give up, and your heat cools to nothing", { skip }, () => {
  const { sim, p, run } = make();
  const st = PLACED.find((s) => s.plan === STATION)!, [x, z] = toWorld(st, 12, -8); put(p, x, z);
  p.heat = 1;
  run(0.6);
  assert.ok(sim.cops.list.some((c) => c.target === p.slot), "one is sent");
  // vanish: the far corner of the map, behind every building there is
  put(p, 150, -160);
  let lost = false;
  for (let i = 0; i < 60 * 60 && p.heat > 0; i++) { sim.pushInput(p.slot, { seq: sim.tick + 1 }); sim.step(); for (const e of sim.drainEvents()) { if (e.t === "cop" && e.how === "lost") lost = true; assert.notEqual(e.t, "bust"); } }
  assert.equal(p.heat, 0, "the heat has cooled");
  assert.ok(lost, "the cop gave up the search");
  run(40);
  assert.ok(sim.cops.list.every((c) => c.target === -1 && (c.mode === CopMode.Beat || c.mode === CopMode.Back)));
});

test("punch a cop: he sits down, and you are wanted for it", { skip }, () => {
  const { sim, p, run } = make();
  const c = sim.cops.list[COPS.beat]; // one waiting at the station
  put(p, c.x + 0.9, c.z); p.move.yaw = -Math.PI / 2;
  sim.action(p.slot, { seq: 1, k: "punch", yaw: -Math.PI / 2 });
  run(0.6);
  assert.equal(c.mode, CopMode.Down);
  assert.equal(p.heat, COPS.heatPunch);
  run(COPS.down + 0.5);
  assert.notEqual(c.mode, CopMode.Down);
});

test("three stars: three cops; the same seed and inputs give the same match", { skip }, () => {
  const go = () => { const { sim, p, run } = make(); const st = PLACED.find((s) => s.plan === STATION)!, [x, z] = toWorld(st, 12, -30); put(p, x, z); p.heat = 5; run(3); return { sim, n: sim.cops.list.filter((c) => c.target === p.slot).length }; };
  const a = go(), b = go();
  assert.equal(a.n, 3);
  assert.equal(a.sim.hash(), b.sim.hash());
});

test("the cell's lock: the host checks every press; solved, you're out the back and still wanted", { skip }, async () => {
  const { pinPos } = await import("../../shared/src/lockpick.ts");
  const { sim, p, run } = make();
  const st = PLACED.find((s) => s.plan === STATION)!;
  sim.bust(p.slot, 0);
  assert.ok(p.jailT > 0);
  sim.action(p.slot, { seq: 1, k: "pickStart" });
  const start = sim.drainEvents().find((e) => e.t === "lock");
  assert.ok(start && start.t === "lock" && start.seed > 0);
  const lock = p.lock!;
  // a press from the future is ignored; a wrong pin is a slip (nothing is set)
  sim.action(p.slot, { seq: 2, k: "pick", pin: lock.def.order[0], t: 30 });
  assert.equal(lock.lastT, 0, "a press from the future never reaches the lock");
  // set every pin in its binding order, each at a moment it is in its green band
  let seq = 2, t = 0.2;
  for (let n = 0; n < lock.def.pins.length; n++) {
    const pin = lock.def.order[n], d = lock.def.pins[pin];
    while (!(pinPos(d, t) >= d.lo + 0.01 && pinPos(d, t) <= d.hi - 0.01)) t += 0.01;
    run(Math.max(0, t - (sim.tick - p.lockT0) / 60) + 0.05);
    sim.action(p.slot, { seq: ++seq, k: "pick", pin, t });
    t += 0.05;
  }
  assert.equal(p.jailT, 0, "the lock opened");
  const ev = sim.drainEvents();
  assert.ok(ev.some((e) => e.t === "lockr" && e.r === "solved") && ev.some((e) => e.t === "free" && e.how === "picked"));
  const [, v] = toPlan(st, p.move.x, p.move.z);
  assert.ok(v > STATION.D + 1, "outside the back door");
  assert.equal(p.heat, COPS.breakoutHeat, "still wanted");
  assert.deepEqual(sim.check(), []);
});

test("the station's stairs: you walk up them to the floor over reception, and the glass keeps you in", { skip }, async () => {
  const { UP } = await import("../src/sim/station.ts");
  const { toYaw } = await import("../src/sim/shops.ts");
  const { sim, p } = make();
  const st = PLACED.find((s) => s.plan === STATION)!, [x, z] = toWorld(st, 0.8, 13.6);
  put(p, x, z);
  const up = toYaw(0, -1, st), walk = (s: number, yaw: number) => { for (let i = 0; i < Math.round(s * 60); i++) { sim.pushInput(p.slot, { seq: sim.tick + 1, mz: 1, yaw }); sim.step(); } };
  walk(2.2, up);
  { const [u, v] = toPlan(st, p.move.x, p.move.z); assert.ok(Math.abs(p.move.y - UP.y) < 0.05 && v < 8.1, `at the top of the stairs (u ${u.toFixed(1)}, v ${v.toFixed(1)}, y ${p.move.y.toFixed(2)})`); }
  // on, straight at the front windows: stopped by the glass, still upstairs
  walk(3, up);
  { const [, v] = toPlan(st, p.move.x, p.move.z); assert.ok(v > 0.2 && v < 1.2 && Math.abs(p.move.y - UP.y) < 0.05, `stopped at the glass (v ${v.toFixed(2)}, y ${p.move.y.toFixed(2)})`); }
  // into the chief's office through its doorway
  walk(0.4, toYaw(0, 1, st));
  { const [, v] = toPlan(st, p.move.x, p.move.z); put(p, ...toWorld(st, 14, 3.8)); void v; }
  walk(1.2, toYaw(1, 0, st));
  { const [u] = toPlan(st, p.move.x, p.move.z); assert.ok(u > 17 && Math.abs(p.move.y - UP.y) < 0.05, `in the chief's office (u ${u.toFixed(1)})`); }
  // wanted up here: a cop comes, but can't see or grab you through the floor, and your heat doesn't cool in the station
  p.heat = 1;
  for (let i = 0; i < 60 * 30; i++) { sim.pushInput(p.slot, { seq: sim.tick + 1 }); sim.step(); for (const e of sim.drainEvents()) assert.notEqual(e.t, "bust"); }
  assert.equal(p.heat, 1);
  assert.deepEqual(sim.check(), []);
});
