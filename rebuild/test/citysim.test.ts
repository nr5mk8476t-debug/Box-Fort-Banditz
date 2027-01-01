// TRASHINGTON 350 as a map the rules run on (RB6): built from the plan, walked with the real movement code.
// (The city is loaded by BFB_MAP=city; this file runs in its own process with that set: see package.json's "test".)
import type { WalkerAt } from "../src/sim/crowd.js";
import { SQUARE } from "../src/sim/square.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAP, YARD, PLACED, YARD_PARTS, LOOT_SPAWNS, yardArena } from "../src/sim/scene.ts";
import { Sim, ItemState } from "../src/sim/sim.ts";
import { buildCity, OPEN, inside } from "../src/sim/city.ts";
import { CARRY } from "../src/sim/loot.ts";
import { PLAYER } from "../../shared/src/constants.ts";

const city = MAP === "city";
const skip = city ? false : "set BFB_MAP=city";
const still = (seq: number, o: object = {}) => ({ seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...o });

test("the city map: 350 m, four forts and a SELL pad in the middle, four working shops, stock on their shelves", { skip }, () => {
  assert.equal(YARD.half, 175);
  assert.equal(YARD.forts.length, 4);
  for (const f of YARD.forts) assert.ok(Math.hypot(f.x, f.z) < 33, "a fort is on the roundabout");
  assert.ok(Math.hypot(YARD.sellPad.x, YARD.sellPad.z) < 12, "the SELL pad is on the market plaza");
  const shops = ["bass","bearly","bowl","rivet"];
  const small = PLACED.filter((s) => s.plan.nook).map((s) => s.plan.id); assert.deepEqual([...small].sort(), ["backdoor", "battery", "cheap", "crust", "flash", "gilded", "grind", "odds", "pawn", "reel", "snip", "sole", "stan", "suds", "tock", "under"]); // (RB38: and six small ones; RB39: twelve)
  assert.deepEqual(PLACED.filter((s) => !s.plan.nook).map(s=>s.plan.id).sort(), [...shops,"police"].sort());
  assert.deepEqual(buildCity().plots.filter(p=>p.kind==="shop").map(p=>p.id).sort(), shops);
  assert.deepEqual([...new Set(LOOT_SPAWNS.filter(p=>p.shop!=="police" && !small.includes(p.shop)).map(p=>p.shop))].sort(), shops);
  assert.ok(PLACED.some(s=>s.plan.id==="bearly" && s.xEast>0 && s.zFront<0));
  assert.ok(LOOT_SPAWNS.length >= 100, `${LOOT_SPAWNS.length} things on shelves`);
  const arena = yardArena();
  assert.ok(arena.boxes.length > 300 && arena.boxes.some((b) => b.poly), `${arena.boxes.length} solid things, some on angled outlines`);
  assert.ok(YARD_PARTS.length > 5000);
});

test("nothing solid stands in a street, on the roundabout's road or in a doorway to a shop", { skip }, () => {
  const arena = yardArena(), hit = (x: number, z: number) => arena.boxes.some((b) => b.y - b.h / 2 < 1 && b.h > 0.5 && Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2 && (!b.poly || inside(b.poly, x, z)));
  for (let t = -170; t <= 170; t += 2) {
    if (Math.abs(t) > 46) { assert.ok(!hit(0, t) && !hit(t, 0), `the avenues are clear at ${t}`); }
    for (const d of [72, 126]) if (Math.abs(t) < d) for (const s of [1, -1]) assert.ok(!hit(t, s * d) && !hit(s * d, t), `ring street ${d} is clear at ${t}`);
  }
  if (!process.env.BFB_SQUARE) for (let a = 0; a < 360; a += 5) assert.ok(!hit(Math.cos(a) * 39.5, Math.sin(a) * 39.5), "the roundabout's road is clear");
});

test("a run with the real movement code: from your fort, round the roundabout, down the avenue and in through Bearly Legal's front door", { skip }, () => {
  const sim = new Sim(4, undefined, true);
  sim.addPlayer("A"); sim.addPlayer("B"); sim.addPlayer("C");
  const p = sim.players.get(2)!, m = p.move; // (the south-east fort)
  const shop = PLACED.find((s) => s.plan.id === "bearly")!, door = shop.plan.doors.find((d) => d.kind === "entrance")!;
  const doorX = shop.xEast - door.at, way: [number, number][] = [[11, -11], [9, -2], [39,-2], [36,-15], [28,-28], [15,-36], [3,-40], [3,-72], [doorX,-72], [doorX, shop.zFront - 3]]; // (follow the roundabout to the south avenue, then east along the first ring to the toy store)
  let seq = 0, leg = 0, ticks = 0;
  while (leg < way.length && ticks < 60 * 40) {
    const [tx, tz] = way[leg];
    if (Math.hypot(tx - m.x, tz - m.z) < 1.2) { leg++; continue; }
    sim.pushInput(2, still(++seq, { mz: 1, sprint: true, yaw: Math.atan2(tx - m.x, tz - m.z) }));
    sim.step(); ticks++;
    assert.deepEqual(sim.check(), []);
  }
  assert.equal(leg, way.length, `got to leg ${leg} of ${way.length} (at ${m.x.toFixed(1)}, ${m.z.toFixed(1)})`);
  assert.ok(ticks / 60 < 25, `fort to inside the shop in ${(ticks / 60).toFixed(1)} s`);
  assert.ok(m.z < shop.zFront - 1, "inside the shop");
  // something on a shelf is in reach of somewhere you can stand
  const near = sim.items.filter((i) => i.state === ItemState.World && Math.hypot(i.x - m.x, i.z - m.z) < 12);
  assert.ok(near.length > 3, `${near.length} things within 12 m`);
});

test("the open places really are open: no building stands on a yard, and you can run under an archway and through a walk-through ground floor", { skip }, () => {
  const plan = buildCity(), arena = yardArena();
  const open = plan.plots.filter((p) => OPEN.has(p.kind) && p.kind !== "arcade");
  assert.ok(open.length >= 12);
  let crossed = 0;
  for (const pl of open) {
    // (a place has furniture: a tree, a parked car. Crossing means getting from one side to the other, round it.)
    const big = arena.boxes.filter((b) => b.h > 2.5 && b.w > 6 && b.d > 6 && (b.poly ? inside(b.poly, pl.cx, pl.cz) : Math.abs(pl.cx - b.x) < b.w / 2 && Math.abs(pl.cz - b.z) < b.d / 2));
    if (!big.length) crossed++;
  }
  assert.equal(crossed, open.length, "no building stands on an open place");
  // head height is clear under every archway and every arcade (their solid part starts above you)
  const low = (x: number, z: number) => arena.boxes.some((b) => b.h > 2.5 && b.w > 1.4 && b.d > 1.4 && b.y - b.h / 2 < 2 && (b.poly ? inside(b.poly, x, z) : Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2));
  for (const a of plan.arches) { const x = a.poly.reduce((s, c) => s + c[0], 0) / a.poly.length, z = a.poly.reduce((s, c) => s + c[1], 0) / a.poly.length; assert.ok(!low(x, z), "an archway is clear underneath"); }
  for (const a of plan.plots.filter((p) => p.kind === "arcade")) { assert.ok(!low(a.cx, a.cz), "an arcade is clear underneath"); assert.ok(arena.boxes.some((b) => b.poly && b.y - b.h / 2 > 3 && inside(b.poly, a.cx, a.cz)), "and its upper floors are overhead"); }
  // and really: run through the first arcade with the real movement code
  // (it has walls down its two long sides now: you go in one short end and out of the other)
  const ar = plan.plots.find((p) => p.kind === "arcade")!;
  let ll = 0, ex = 1, ez = 0;
  ar.poly.forEach((a, k) => { const b = ar.poly[(k + 1) % ar.poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > ll) { ll = l; ex = (b[0] - a[0]) / l; ez = (b[1] - a[1]) / l; } });
  const sim = new Sim(4, undefined, true); sim.addPlayer("A");
  const m = sim.players.get(0)!.move, half = ll / 2 - 1.8; m.x = ar.cx - ex * half; m.z = ar.cz - ez * half; m.vx = m.vz = 0;
  const along = () => (m.x - ar.cx) * ex + (m.z - ar.cz) * ez;
  for (let i = 1; i <= 60 * 6 && along() < half; i++) { sim.pushInput(0, still(i, { mz: 1, sprint: true, yaw: Math.atan2(ex, ez) })); sim.step(); }
  assert.ok(along() >= half, `ran through the covered passage: ${along().toFixed(1)} of ${half.toFixed(1)} m`);
  void CARRY; void PLAYER;
});

// ---- RB9: traffic
import { CARS, CAR_COUNT, carAt, carRoutes } from "../src/sim/cars.ts";
test("the cars keep to the tarmac: no loop passes through anything solid, and all of them fit between the kerbs", { skip }, () => {
  const arena = yardArena(), hit = (x: number, z: number) => arena.boxes.some((b) => b.y - b.h / 2 < 1 && b.h > 0.5 && Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2 && (!b.poly || inside(b.poly, x, z)));
  assert.ok(CAR_COUNT >= 12 && CAR_COUNT <= 32, `${CAR_COUNT} cars`);
  for (const pts of carRoutes()) for (const [x, z] of pts) {
    assert.ok(!hit(x, z) && !hit(x + 0.95, z) && !hit(x - 0.95, z) && !hit(x, z + 0.95) && !hit(x, z - 0.95), `a car's way is clear at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    const onRoad = Math.hypot(x, z) < 45 || [0, 72, 126].some((c) => Math.abs(Math.abs(x) - c) < (c ? 3 : 4) || Math.abs(Math.abs(z) - c) < (c ? 3 : 4));
    assert.ok(onRoad, `on a road at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  // they do their one speed on a straight and ease off for a corner (RB40), never faster and never at a crawl; they turn steadily, a few degrees at a time; and where a car is depends only on the tick
  { let fast = 0, slow = 99, jerk = 0, was = carAt(0, 0, { x: 0, z: 0, yaw: 0, colour: 0 }); for (let t = 1; t < 60 * 120; t++) { const c = carAt(0, t, { x: 0, z: 0, yaw: 0, colour: 0 }), v = Math.hypot(c.x - was.x, c.z - was.z) * 60, d = Math.abs(Math.atan2(Math.sin(c.yaw - was.yaw), Math.cos(c.yaw - was.yaw))); fast = Math.max(fast, v); slow = Math.min(slow, v); jerk = Math.max(jerk, d); was = c; }
    assert.ok(fast > CARS.speed - 0.05 && fast < CARS.speed + 0.05, `at most ${fast.toFixed(2)} m/s`); assert.ok(slow > CARS.speed * (CARS.corner - 0.14) - 0.4 && slow < CARS.speed * 0.75, `slowest ${slow.toFixed(2)} m/s`); assert.ok(jerk < 0.15, `turned ${((jerk * 180) / Math.PI).toFixed(1)} degrees in a sixtieth of a second`); }
  assert.deepEqual(carAt(3, 12345, { x: 0, z: 0, yaw: 0, colour: 0 }), carAt(3, 12345, { x: 0, z: 0, yaw: 0, colour: 0 }));
});
test("stand in the road and a car sends you flying: thrown, floored, your loot on the tarmac; on the pavement you're safe", { skip }, () => {
  const sim = new Sim(4, undefined, true);
  sim.addPlayer("A"); sim.addPlayer("B");
  const a = sim.players.get(0)!, b = sim.players.get(1)!;
  // A stands where car 0 will be in a second and a half, holding the duck; B stands on the pavement beside that spot
  const there = carAt(0, sim.tick + 90, { x: 0, z: 0, yaw: 0, colour: 0 }), fx = Math.sin(there.yaw), fz = Math.cos(there.yaw);
  const duck = sim.items[0];
  a.move.x = duck.x; a.move.z = duck.z - 1; sim.action(0, { seq: 1, k: "grab", item: duck.id });
  for (let i = 0; i < 30; i++) { sim.pushInput(0, still(i + 1)); sim.step(); }
  assert.equal(a.held, duck.id);
  a.move.x = there.x; a.move.z = there.z; a.move.vx = a.move.vz = 0;
  b.move.x = there.x + fz * 3.4; b.move.z = there.z - fx * 3.4; b.move.vx = b.move.vz = 0;
  const events: string[] = [];
  let far = 0;
  for (let i = 0; i < 60 * 4; i++) { sim.pushInput(0, still(100 + i)); sim.pushInput(1, still(100 + i)); sim.step(); for (const e of sim.drainEvents()) events.push(e.t + ":" + ("p" in e ? e.p : "")); far = Math.max(far, Math.hypot(a.move.x - there.x, a.move.z - there.z)); assert.deepEqual(sim.check(), []); }
  assert.ok(events.includes("splat:0"), "A was run over");
  assert.ok(!events.includes("splat:1"), "B, on the pavement, was not");
  assert.equal(a.held, 0, "the duck is out of A's hands");
  assert.ok(far > 2.5, `thrown ${far.toFixed(1)} m`);
  assert.equal(events.filter((e) => e === "splat:0").length, 1, "once: the next car doesn't hit someone still on the floor");
});

// ---- RB10: the passers-by can be knocked over
import { Crowd, CROWD, CROWD_COUNT, crowdDays, Doing } from "../src/sim/crowd.ts";
import { Nav } from "../src/sim/cops.ts";
import { onRoad } from "../src/sim/city.ts";
test("pedestrians have days of their own (RB17): different routes, stops, shops and pairs; never through a wall", { skip }, () => {
  const days = crowdDays(), nav = new Nav(yardArena(), YARD.half);
  assert.equal(days.length, CROWD_COUNT);
  let stretches = 0, grazes = 0;
  const time = [0, 0, 0, 0, 0, 0, 0]; let up = 0; const sat = (d: unknown[], k: number) => [d[k - 1], d[k], d[k + 1]].some((q) => (q as { doing: number } | undefined)?.doing === Doing.Sit);
  for (const d of days) for (const [k, s] of (d as unknown as { t0: number; t1: number; x0: number; z0: number; x1: number; z1: number; doing: number }[]).entries()) {
    stretches++; time[s.doing] += s.t1 - s.t0;
    if (sat(d as unknown as unknown[], k)) { up++; assert.ok(Math.hypot(s.x1 - s.x0, s.z1 - s.z0) < 1.2 || s.doing === Doing.Walk); continue; } // (RB41: up onto a bench, sat on it, and off again)
    if (s.doing === Doing.Walk ? !nav.clearLine(s.x0, s.z0, s.x1, s.z1) : !nav.free(s.x0, s.z0)) grazes++;
  }
  // (a handful of long stretches clip the corner of a lamp post's square on the grid: under a tenth of one in a hundred)
  assert.ok(grazes <= stretches * 0.002, `${grazes} of ${stretches} stretches touch something solid`);
  const all = time.reduce((a, b) => a + b, 0);
  assert.ok(time[Doing.Walk] / all < 0.85 && time[Doing.Walk] / all > 0.5, `walking ${(100 * time[Doing.Walk] / all).toFixed(0)}% of the time`);
  for (const k of [Doing.Stand, Doing.Window, Doing.Shop, Doing.Chat, Doing.Read, ...(SQUARE ? [Doing.Sit] : [])]) assert.ok(time[k] > 0, `somebody does thing ${k}`);
  // no two days are the same length (so the street never repeats), bar the pairs, who share one
  const lens = days.map((d) => (d as unknown as { t1: number }[])[d.length - 1].t1.toFixed(2));
  assert.ok(new Set(lens).size >= CROWD_COUNT - 14, "everyone's day is their own");
  // not in a line: at one moment, they're heading every which way and some are stood still
  const c = new Crowd(), w = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 }, heads = new Set<number>();
  let still = 0, onRoadNow = 0;
  for (let i = 0; i < CROWD_COUNT; i++) { c.at(i, 9000, w); heads.add(Math.round(w.yaw * 2)); if (!w.speed) still++; if (onRoad(w.x, w.z)) onRoadNow++; }
  assert.ok(heads.size >= 6, `${heads.size} different headings`);
  assert.ok(still >= 5, `${still} are stood doing something`);
  assert.ok(onRoadNow < CROWD_COUNT * 0.25, `${onRoadNow} are crossing a road`);
});

test("passers-by keep to the pavements, and a punch or a belly slide puts one on the floor for a few seconds; then they walk on from where they fell", { skip }, () => {
  const arena = yardArena(), hit = (x: number, z: number) => arena.boxes.some((b) => b.y - b.h / 2 < 1 && b.h > 1.2 && Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2 && (!b.poly || inside(b.poly, x, z)));
  const free = new Crowd(), w = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 };
  assert.ok(CROWD_COUNT >= 60, `${CROWD_COUNT} passers-by`);
  for (let i = 0; i < CROWD_COUNT; i++) for (const t of [0, 777, 5000, 20011]) { free.at(i, t, w); assert.ok(!hit(w.x, w.z), `walker ${i} is not inside a building at tick ${t} (${w.x.toFixed(1)}, ${w.z.toFixed(1)})`); }
  // a punch
  const sim = new Sim(4, undefined, true); sim.addPlayer("A");
  const a = sim.players.get(0)!;
  // (somebody walking in the open, with room to stand a metre south of them)
  const open = (from: number) => { for (let i = from; i < CROWD_COUNT; i++) { sim.crowd.at(i, sim.tick + 7, w); if (w.speed > 0 && !hit(w.x, w.z) && !hit(w.x, w.z - 1) && !hit(w.x, w.z - 0.5)) return i; } return -1; };
  const who = open(0);
  sim.crowd.at(who, sim.tick + 7, w);
  a.move.x = w.x; a.move.z = w.z - 1.0; a.move.vx = a.move.vz = 0;
  sim.action(0, { seq: 1, k: "punch", yaw: 0, pitch: 0 });
  const got: Extract<ReturnType<Sim["drainEvents"]>[number], { t: "npc" }>[] = [];
  for (let i = 0; i < 14; i++) { sim.pushInput(0, still(i + 1)); sim.step(); for (const e of sim.drainEvents()) if (e.t === "npc") got.push(e); }
  assert.equal(got.length, 1, "one passer-by went down");
  assert.deepEqual([got[0].id, got[0].by, got[0].how], [who, 0, "punch"]);
  const fell = { ...sim.crowd.at(who, sim.tick, w) };
  assert.ok(fell.down, "on the floor");
  sim.crowd.at(who, got[0].tick + Math.round(CROWD.down * 60) - 2, w); assert.ok(w.down && Math.hypot(w.x - fell.x, w.z - fell.z) < 1e-6, "still there, still down");
  sim.crowd.at(who, got[0].tick + Math.round(CROWD.down * 60) + 1, w); assert.ok(!w.down && Math.hypot(w.x - fell.x, w.z - fell.z) < 0.2, "up, and walking on from the same spot");
  // another machine that hears the same event has them in the same place
  const other = new Crowd(); other.hit(got[0].id, got[0].tick);
  for (const t of [got[0].tick + 30, got[0].tick + 400, got[0].tick + 5000]) { const p = { ...sim.crowd.at(who, t, w) }, q = other.at(who, t, w); assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 1e-6 && p.down === q.down, "the same on every machine"); }
  // a belly slide
  sim.crowd.at(open(who + 1), sim.tick + 1, w);
  a.move.x = w.x; a.move.z = w.z; a.move.slideT = 0.6; a.move.vx = 0; a.move.vz = 9;
  let slid = 0;
  for (let i = 0; i < 3; i++) { sim.pushInput(0, still(100 + i, { crouch: true })); sim.step(); for (const e of sim.drainEvents()) if (e.t === "npc" && e.how === "slide") slid++; }
  assert.ok(slid >= 1, "bowled over");
});

// ---- RB18: cars always stop for pedestrians (Blake); pedestrians never stop on a road
import { Traffic } from "../src/sim/cars.ts";
test("cars brake for pedestrians and never drive through one; nobody stands still on a road; a player's machine agrees where the cars are", { skip }, () => {
  const sim = new Sim(9, undefined, true); sim.addPlayer("A");
  const a = sim.players.get(0)!; a.move.x = 3; a.move.z = -6;
  const w: WalkerAt = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 }, c = { x: 0, z: 0, yaw: 0, colour: 0 }, c2 = { x: 0, z: 0, yaw: 0, colour: 0 };
  const far = new Traffic(), post: { at: number; c: number[][] }[] = [];
  const start = Array.from({ length: CAR_COUNT }, (_, i) => { const p = sim.cars.at(i, 0, c); return [p.x, p.z]; });
  let through = 0, stops = 0, stoodOnRoad = 0, worst = 0, moved = new Float32Array(CAR_COUNT);
  for (let t = 0; t < 60 * 240; t++) {
    sim.pushInput(0, still(t + 1)); sim.step(); sim.drainEvents();
    // (what the host would send: news at once, everything once a second; it arrives 6 ticks late)
    if (sim.cars.news.length) { stops += sim.cars.news.filter((i) => !sim.cars.go[i]).length; post.push({ at: sim.tick + 6, c: sim.cars.tell(sim.cars.news) }); sim.cars.news.length = 0; }
    if (sim.tick % 60 === 30) post.push({ at: sim.tick + 6, c: sim.cars.tell(Array.from({ length: CAR_COUNT }, (_, i) => i)) });
    while (post.length && post[0].at <= sim.tick) far.hear(post.shift()!.c);
    far.step(sim.tick);
    for (let i = 0; i < CAR_COUNT; i++) {
      const p = sim.cars.at(i, sim.tick, c), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      if (sim.tick > 120) { const q = far.at(i, sim.tick, c2); worst = Math.max(worst, Math.hypot(q.x - p.x, q.z - p.z)); }
      if (sim.tick % 600 === 0) { moved[i] += Math.hypot(p.x - start[i][0], p.z - start[i][1]); start[i] = [p.x, p.z]; }
      if (sim.cars.v[i] < 0.2) continue; // (stopped: whoever walks past its bumper is safe)
      for (let k = 0; k < CROWD_COUNT; k++) { sim.crowd.at(k, sim.tick, w); const dx = w.x - p.x, dz = w.z - p.z; if (Math.abs(dx * fx + dz * fz) < CARS.halfLen - 0.1 && Math.abs(dx * fz - dz * fx) < CARS.halfW - 0.1) through++; }
    }
    if (sim.tick % 30 === 0) for (let k = 0; k < CROWD_COUNT; k++) { sim.crowd.at(k, sim.tick, w); if (!w.speed && !w.down && !w.wait && onRoad(w.x, w.z)) stoodOnRoad++; } // (RB43.1: but for somebody held up by a car that has stopped on their crossing: test/crossing.test.ts has those)
  }
  assert.ok(stops > 10, `cars stopped ${stops} times in four minutes`);
  assert.equal(through, 0, "no moving car ever overlapped a pedestrian");
  assert.equal(stoodOnRoad, 0, "nobody stands still on a road");
  assert.ok([...moved].every((m) => m > 120), `every car keeps getting round (the slowest went ${Math.min(...moved).toFixed(0)} m)`);
  assert.ok(worst < 1.2, `a player's machine has each car within ${worst.toFixed(2)} m of where the host has it`);
});

// ---- RB18: the new look, spread through the city with many designs
import { designs } from "../src/sim/cityscene.ts";
import { DESIGNS } from "../src/sim/facade.ts";
test("every ordinary building is dealt a design, and the city uses every roofline, every kind of front and plenty of extras", { skip }, () => {
  assert.ok(designs.length >= 190, `${designs.length} buildings dressed`);
  const live = designs.filter((d) => d.roof !== 5 || d.front !== 0 || !d.extras.includes("roller door"));
  for (let r = 0; r < DESIGNS.roof; r++) assert.ok(designs.filter((d) => d.roof === r).length >= 8, `roofline ${r} is used`);
  for (let fr = 0; fr < DESIGNS.front; fr++) assert.ok(live.filter((d) => d.front === fr).length >= 12, `front ${fr} is used`);
  const extras = new Set(designs.flatMap((d) => d.extras));
  for (const e of ["fire escape", "lintels", "roof garden", "billboard", "stair head", "stoop", "balconies", "brick marks", "painted sign", "roller door", "saw-tooth roof"]) assert.ok(extras.has(e), `somebody has ${e}`);
  // not the same thing over and over: at least forty different combinations of roofline, front and extras
  assert.ok(new Set(designs.map((d) => `${d.roof}|${d.front}|${d.extras.join(",")}`)).size >= 40, "plenty of different combinations");
  // no pale walls: every building's own colour is dark (Blake: no white or yellow buildings)
  for (const p of YARD_PARTS) if (p.shape === "prism" && p.solid && p.color !== undefined) { const r = (p.color >> 16) & 255, g = (p.color >> 8) & 255, b = p.color & 255; assert.ok((r * 0.3 + g * 0.59 + b * 0.11) * (p.tint ?? 1) < 150, `a building is too pale: #${p.color.toString(16)}`); }
});
