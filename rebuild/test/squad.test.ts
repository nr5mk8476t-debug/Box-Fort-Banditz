// RB16: police cars, riot cops and tasers. Runs on the city (BFB_MAP=city): the yard has no police.
// Blake: two cars "always patrolling"; a car "drives to you, cops jump out"; "a bit faster than you"; tasers for
// "only 3 star cops... in riot gear", short range and dodgeable; riot cops take two punches and carry a shield.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState } from "../src/sim/sim.ts";
import { yardArena, MAP } from "../src/sim/scene.ts";
import { onRoad } from "../src/sim/city.ts";
import { CopMode, type Cop } from "../src/sim/cops.ts";
import { CarMode, Roads } from "../src/sim/squad.ts";
import { CARS, beatRoutes } from "../src/sim/cars.ts";
import { COPS, SQUAD, TASER } from "../src/sim/tune.ts";
import { LOOT } from "../src/sim/loot.ts";
import { PLAYER } from "../../shared/src/constants.ts";

const skip = MAP === "city" ? false : "the city map only";
const arena = MAP === "city" ? yardArena() : undefined;
type Ev = { t: string; [k: string]: unknown };
const make = () => {
  const sim = new Sim(11, arena), p = sim.addPlayer("Blake")!;
  let input: object = {};
  const run = (s: number, each?: () => void) => {
    const ev: Ev[] = [];
    for (let i = 0; i < Math.round(s * 60); i++) { sim.pushInput(p.slot, { seq: sim.tick + 1, ...input }); sim.step(); ev.push(...(sim.drainEvents() as never[])); each?.(); }
    return ev;
  };
  const put = (x: number, z: number) => { p.move.x = x; p.move.z = z; p.move.y = 0; p.move.vx = p.move.vz = 0; };
  return { sim, p, run, put, drive: (o: object) => { input = o; } };
};
/** a quiet spot well off the roads: the paving in the middle of the roundabout */
const PLAZA = process.env.BFB_SQUARE ? { x: 19, z: 0 } : { x: 3, z: -6 }; // (RB28: the clock tower stands in the middle of the square)
/** make this cop a riot cop chasing this player from here */
const riot = (sim: Sim, c: Cop, slot: number, x: number, z: number) => { c.x = x; c.z = z; c.mode = CopMode.Chase; c.target = slot; c.riot = true; c.armor = 1; c.zapCd = 0; c.rest = 0; c.blind = 0; c.t = 0; c.route = []; void sim; };

test("the roads: every junction and every beat is on tarmac, and there's a way by road between any two", { skip }, () => {
  const roads = new Roads();
  for (const n of roads.nodes) assert.ok(onRoad(n.x, n.z), `a junction off the road at ${n.x.toFixed(0)}, ${n.z.toFixed(0)}`);
  for (const loop of beatRoutes()) for (const [x, z] of loop) assert.ok(onRoad(x, z), `a beat point off the road at ${x.toFixed(0)}, ${z.toFixed(0)}`);
  const far: [number, number][] = [[126, 126], [-126, -126], [0, 100], [-100, 0], [72, -72], [30, 30], [-126, 60]];
  for (const a of far) for (const b of far) {
    const path = roads.path(a[0], a[1], b[0], b[1]);
    assert.ok(path.length >= 1);
    // (every stretch of it is road: sampled along the way)
    let px = roads.nearest(a[0], a[1]).x, pz = roads.nearest(a[0], a[1]).z;
    for (const [x, z] of path) { for (let k = 0; k <= 8; k++) assert.ok(onRoad(px + ((x - px) * k) / 8, pz + ((z - pz) * k) / 8), `off the road between ${a} and ${b}`); px = x; pz = z; }
  }
});

test("nobody wanted: two cars patrol their beats on the tarmac, at the traffic's pace, with their crews inside", { skip }, () => {
  const { sim, put, run } = make();
  put(PLAZA.x, PLAZA.z);
  assert.equal(sim.squad.cars.length, SQUAD.cars);
  const from = sim.squad.cars.map((c) => [c.x, c.z]);
  let off = 0;
  run(30, () => { for (const c of sim.squad.cars) if (!onRoad(c.x, c.z)) off++; });
  assert.equal(off, 0, "never off the road");
  for (const c of sim.squad.cars) {
    assert.equal(c.mode, CarMode.Patrol);
    assert.ok(c.crew.every((id) => sim.cops.list[id].mode === CopMode.Ride));
  }
  assert.ok(sim.squad.cars.every((c, i) => Math.hypot(c.x - from[i][0], c.z - from[i][1]) > 20), "they've driven on");
  assert.deepEqual(sim.check(), []);
});

test("one star, in the road ahead of a patrol car: it spots you, pulls up short, and its crew of two get out after you", { skip }, () => {
  const { sim, p, put, run } = make();
  put(PLAZA.x, PLAZA.z); run(0.2);
  const car = sim.squad.cars[0];
  put(car.x + Math.sin(car.yaw) * 18, car.z + Math.cos(car.yaw) * 18);
  p.heat = 1;
  const ev: Ev[] = [];
  for (let i = 0; i < 240 && !ev.some((e) => e.t === "pcar" && e.how === "stopped"); i++) ev.push(...run(1 / 60));
  assert.ok(ev.some((e) => e.t === "pcar" && e.how === "spotted" && e.car === 0), "spotted");
  assert.ok(ev.some((e) => e.t === "pcar" && e.how === "stopped"), "pulled up");
  assert.ok(!ev.some((e) => e.t === "splat"), "it didn't run you over: it stopped short");
  const crew = car.crew.map((id) => sim.cops.list[id]);
  assert.ok(crew.every((c) => c.mode !== CopMode.Ride && c.target === p.slot), "both are out and after you");
  assert.ok(crew.every((c) => !c.riot), "ordinary cops at one star");
  // stand there: you're nicked, they walk back, get in, and the car goes back to its beat
  let nicked = false;
  for (let i = 0; i < 40 && !nicked; i++) nicked = run(0.5).some((e) => e.t === "bust");
  assert.ok(nicked, "nicked");
  let left = false, offRoad = 0;
  for (let i = 0; i < 120 && car.mode !== CarMode.Patrol; i++) { if (run(0.5, () => { if (!onRoad(car.x, car.z)) offRoad++; }).some((e) => e.t === "pcar" && e.how === "left")) left = true; }
  assert.ok(left, "the crew got back in and it left");
  assert.equal(car.mode, CarMode.Patrol, "back on its beat");
  assert.equal(offRoad, 0, "by road all the way");
  assert.ok(crew.every((c) => c.mode === CopMode.Ride));
  run(5, () => { if (!onRoad(car.x, car.z)) offRoad++; });
  assert.equal(offRoad, 0);
});

test("two stars, far away: the nearest car is called, comes BY ROAD faster than you can sprint, and stops near you", { skip }, () => {
  const { sim, p, put, run } = make();
  put(-100, 131); // on the pavement of the outer ring street, north-west
  p.heat = 3;
  let ev = run(1);
  const called = ev.filter((e) => e.t === "pcar" && e.how === "called");
  assert.equal(called.length, 1, "one car at two stars");
  const car = sim.squad.cars[called[0].car as number], other = sim.squad.cars[1 - car.id];
  assert.ok(Math.hypot(car.x + 100, car.z - 131) <= Math.hypot(other.x + 100, other.z - 131) + 15, "the nearer one");
  let offRoad = 0, top = 0, px = car.x, pz = car.z, stopped = false;
  for (let i = 0; i < 60 * 60 && !stopped; i++) {
    sim.pushInput(p.slot, { seq: sim.tick + 1 }); sim.step();
    for (const e of sim.drainEvents() as Ev[]) if (e.t === "pcar" && e.how === "stopped") stopped = true;
    if (car.mode === CarMode.Respond) { if (!onRoad(car.x, car.z)) offRoad++; top = Math.max(top, Math.hypot(car.x - px, car.z - pz) * 60); }
    px = car.x; pz = car.z;
    if (p.jailT > 0) break; // (a cop on foot may get there first)
  }
  assert.equal(offRoad, 0, "never off the road");
  assert.ok(top > PLAYER.sprintSpeed && top < PLAYER.sprintSpeed * 1.3, `${top.toFixed(1)} m/s against your ${PLAYER.sprintSpeed} sprint`);
  if (p.jailT <= 0) { assert.ok(stopped, "it got there"); assert.ok(Math.hypot(car.x + 100, car.z - 131) < SQUAD.stopAt + 8, `it pulled up ${Math.hypot(car.x + 100, car.z - 131).toFixed(1)} m away`); }
  assert.equal(other.mode, CarMode.Patrol, "the other car carries on");
  void ev;
});

test("three stars: every car is called, and the cops who come are in riot gear", { skip }, () => {
  const { sim, p, put, run } = make();
  put(PLAZA.x, PLAZA.z);
  p.heat = 5;
  const ev = run(1.2);
  assert.equal(ev.filter((e) => e.t === "pcar" && e.how === "called").length, SQUAD.cars);
  const sent = sim.cops.list.filter((c) => c.target === p.slot);
  assert.equal(sent.length, 3, "three on foot straight away");
  assert.ok(sent.every((c) => c.riot && c.armor === 1), "all in riot gear");
  assert.ok(sent.every((c) => c.id >= COPS.beat), "the reserve, not the first four");
});

test("the taser: a second's aim you can see, then flat on your back; a dodge at the end of it, or a wall, and he misses", { skip }, () => {
  { // standing still in the open
    const { sim, p, put, run } = make();
    put(PLAZA.x, PLAZA.z); p.heat = 5; run(0.05);
    const loot = sim.items.find((i) => i.state === ItemState.World && i.id > 1 && LOOT[i.kind].carry === "hands")!;
    loot.state = ItemState.Held; loot.owner = p.slot; p.held = loot.id;
    const c = sim.cops.list[COPS.beat]; riot(sim, c, p.slot, PLAZA.x + 6, PLAZA.z);
    const ev = run(TASER.aim + 0.4);
    const aim = ev.findIndex((e) => e.t === "cop" && e.how === "aim"), zap = ev.findIndex((e) => e.t === "zap");
    assert.ok(aim >= 0 && zap > aim, "he aims, then fires");
    assert.equal(ev[zap].hit, true);
    assert.ok(p.move.knockT > TASER.down - 0.5, "flat on your back"); assert.equal(p.held, 0, "and what you held is on the floor");
    assert.deepEqual(sim.check(), []);
    // he can't fire again straight away
    assert.ok(c.zapCd > TASER.reload - 1);
  }
  { // a dodge (Q) just before it fires
    const { sim, p, put, run, drive } = make();
    put(PLAZA.x, PLAZA.z); p.heat = 5; run(0.05);
    const c = sim.cops.list[COPS.beat]; riot(sim, c, p.slot, PLAZA.x + 6, PLAZA.z);
    let ev = run(0.05);
    for (let i = 0; i < 30 && !ev.some((e) => e.t === "cop" && e.how === "aim"); i++) ev = run(1 / 60);
    run(TASER.aim - 0.2);
    drive({ dodge: true, mx: 1 });
    ev = run(0.4);
    const zap = ev.find((e) => e.t === "zap");
    assert.ok(zap, "he fired"); assert.equal(zap!.hit, false, "and missed");
    assert.ok(p.move.knockT <= 0);
  }
  { // round a corner before he's done aiming: no shot at all
    const { sim, p, put, run } = make();
    put(PLAZA.x, PLAZA.z); p.heat = 5; run(0.05);
    const c = sim.cops.list[COPS.beat]; riot(sim, c, p.slot, PLAZA.x + 6, PLAZA.z);
    let ev = run(0.05);
    for (let i = 0; i < 30 && !ev.some((e) => e.t === "cop" && e.how === "aim"); i++) ev = run(1 / 60);
    put(90, 90); // (as good as round a corner: behind a block of buildings)
    ev = run(TASER.aim + 0.3);
    assert.ok(!ev.some((e) => e.t === "zap"), "no shot");
    assert.notEqual(c.mode, CopMode.Aim);
  }
});

test("riot gear: the helmet soaks up one punch; the shield turns a thrown thing from the front, not from behind; a peel still works", { skip }, () => {
  const { sim, p, put, run } = make();
  put(PLAZA.x, PLAZA.z); run(0.05);
  const c = sim.cops.list[COPS.beat]; riot(sim, c, p.slot, PLAZA.x + 1.2, PLAZA.z); c.zapCd = 99; c.rest = 99;
  sim.cops.floor(sim, c, p.slot);
  assert.notEqual(c.mode, CopMode.Down, "the first punch shakes him"); assert.equal(c.armor, 0);
  assert.ok((sim.drainEvents() as Ev[]).some((e) => e.t === "cop" && e.how === "clang"));
  sim.cops.floor(sim, c, p.slot);
  assert.equal(c.mode, CopMode.Down, "the second floors him");
  // a thrown thing: at his shield, then at his back
  const fling = (cop: Cop, fromX: number) => {
    const it = sim.items.find((i) => i.state === ItemState.World && i.rest && i.id > 1 && LOOT[i.kind].carry === "hands" && LOOT[i.kind].shop !== "dirty_tricks")!;
    it.x = cop.x + fromX; it.z = cop.z; it.y = 0.9; it.vx = -Math.sign(fromX) * 12; it.vz = 0; it.vy = 1; it.rest = false; it.by = p.slot; it.air = 0;
    return run(0.4);
  };
  const d = sim.cops.list[COPS.beat + 1]; riot(sim, d, p.slot, PLAZA.x - 8, PLAZA.z + 6); d.zapCd = 99; d.rest = 99; d.yaw = Math.PI / 2; // facing +x
  d.mode = CopMode.Wind; d.t = -99; // (stood still, facing that way)
  let ev = fling(d, 1.5);
  assert.ok(ev.some((e) => e.t === "cop" && e.how === "clang"), "it bounced off the shield"); assert.equal(d.armor, 1); assert.notEqual(d.mode, CopMode.Down);
  // an ordinary cop has no shield: the same throw floors him
  const o = sim.cops.list[COPS.beat + 2]; o.x = PLAZA.x - 8; o.z = PLAZA.z - 8; o.mode = CopMode.Wind; o.t = -99; o.target = p.slot; o.yaw = Math.PI / 2; o.rest = 99;
  ev = fling(o, 1.5);
  assert.equal(o.mode, CopMode.Down, "an ordinary cop goes down to a thrown thing");
  // a banana peel under a riot cop: no helmet helps
  const e2 = sim.cops.list[COPS.beat + 3]; riot(sim, e2, p.slot, PLAZA.x + 9, PLAZA.z + 9);
  sim.cops.floor(sim, e2, p.slot, true);
  assert.equal(e2.mode, CopMode.Down);
});

test("a police car on the move knocks you flying like any car; one that has pulled up doesn't", { skip }, () => {
  const { sim, p, put, run } = make();
  put(PLAZA.x, PLAZA.z); run(0.2);
  const car = sim.squad.cars[1];
  // stand in its lane a little way ahead (not wanted: it doesn't stop for you)
  put(car.x + Math.sin(car.yaw) * 6, car.z + Math.cos(car.yaw) * 6);
  let ev = run(2);
  assert.ok(ev.some((e) => e.t === "splat"), "run over");
  run(8);
  // pulled up: walk into it and nothing happens
  car.mode = CarMode.Stopped; car.t = -1e9;
  p.move.knockT = 0; p.move.immuneT = 0; put(car.x, car.z);
  ev = run(1);
  assert.ok(!ev.some((e) => e.t === "splat"));
  void CARS;
});
