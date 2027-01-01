// RB12 stage 2: the police. Runs on the city (BFB_MAP=city): the yard has no station, so no police.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState } from "../src/sim/sim.ts";
import { yardArena, PLACED, MAP, YARD } from "../src/sim/scene.ts";
import { CopMode, starsOf, Nav } from "../src/sim/cops.ts";
import { COPS, SQUAD } from "../src/sim/tune.ts";
import { toWorld, toPlan } from "../src/sim/shops.ts";
import { CELL, EVIDENCE, STATION } from "../src/sim/station.ts";

const skip = MAP === "city" ? false : "the city map only";
const arena = MAP === "city" ? yardArena() : undefined;
/** (RB17: every cop patrols now. These tests were written with four waiting outside the station, so they put four there.) */
const stand = (sim: Sim) => { const st = PLACED.find((s) => s.plan === STATION); if (!st) return; for (let i = COPS.beat; i < COPS.count; i++) { const c = sim.cops.list[i], [x, z] = toWorld(st, 6.5 + (i - COPS.beat) * 3.6, -2.2); c.x = x; c.z = z; c.beat = [[x, z]]; c.bi = 1; c.pause = 1e9; c.look = Math.atan2(toWorld(st, 0, -3)[0] - toWorld(st, 0, 0)[0], toWorld(st, 0, -3)[1] - toWorld(st, 0, 0)[1]); c.yaw = c.look; } };
const make = (roam = false) => { const sim = new Sim(7, arena); if (!roam) stand(sim); const p = sim.addPlayer("Blake")!; return { sim, p, run: (s: number) => { for (let i = 0; i < Math.round(s * 60); i++) { sim.pushInput(p.slot, { seq: sim.tick + 1 }); sim.step(); } } }; };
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
  const { sim, run } = make(true);
  // (RB16: and two more ride in each police car, out of the world)
  assert.equal(sim.cops.list.length, COPS.count + COPS.nights + SQUAD.cars * SQUAD.crew); // (RB37: and the night shift, at home by day)
  const from = sim.cops.list.map((c) => [c.x, c.z]);
  run(45); // (long enough that one who stopped twice to look about has still got somewhere)
  assert.ok(sim.cops.list.every((c) => (c.car >= 0 || (c.id >= COPS.count && c.id < COPS.count + COPS.nights) ? c.mode === CopMode.Ride : c.mode === CopMode.Beat) && c.target === -1));
  const moved = sim.cops.list.filter((c, i) => Math.hypot(c.x - from[i][0], c.z - from[i][1]) > 10).length;
  assert.equal(moved, COPS.count, "every cop on foot is out on patrol (RB17): none stands at the station");
  // and no two are walking the same round
  assert.equal(new Set(sim.cops.list.filter((c) => c.car < 0 && c.id < COPS.count).map((c) => c.beat.map((p) => p.join(",")).join(";"))).size, COPS.count);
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
  assert.ok([...EVIDENCE.small, ...EVIDENCE.big].some((q) => Math.abs(q.u - eu) < 0.01 && Math.abs(q.v - ev) < 0.01) && (loot.state as number) === ItemState.World && loot.rest, "the loot is in a place of its own in the evidence room");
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
  run(1); assert.ok(lost || sim.cops.list.every((c) => c.target === -1), "the cop gave up the search"); // (RB43: he goes on looking until your star has cooled, if that is sooner)
  run(40);
  assert.ok(sim.cops.list.every((c) => c.target === -1 && (c.mode === CopMode.Beat || c.mode === CopMode.Back || c.mode === CopMode.Ride)));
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

// ---------------------------------------------------------------------------------------------- RB13: stage 4
test("hit a passer-by with another one near: the other takes fright and runs, and you're reported; alone, nobody knows", { skip }, async () => {
  const { CROWD, CROWD_COUNT } = await import("../src/sim/crowd.ts");
  const { sim, p } = make();
  const w = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0, mood: 0 }, o = { ...w };
  const far = (x: number, z: number) => sim.cops.list.every((c) => Math.hypot(c.x - x, c.z - z) > 40);
  // run the clock until two passers-by are close together, well away from any cop
  let a = -1, b = -1;
  for (let t = 0; t < 60 * 240 && a < 0; t++) {
    sim.step();
    if (sim.tick % 20) continue;
    for (let i = 0; i < CROWD_COUNT && a < 0; i++) { sim.crowd.at(i, sim.tick, w); if (!far(w.x, w.z) || !w.speed) continue; for (let j = 0; j < CROWD_COUNT; j++) { if (j === i) continue; sim.crowd.at(j, sim.tick, o); const d = Math.hypot(o.x - w.x, o.z - w.z); if (d > 2.5 && d < 6 && o.speed > 0 && sim.crowd.at(j, sim.tick + 70, { ...o }).speed > 0 && !sim.walled(w.x, w.z, o.x, o.z, 1.3)) { a = i; b = j; break; } } }
  }
  assert.ok(a >= 0, "two passers-by near each other");
  sim.crowd.at(a, sim.tick, w);
  put(p, w.x + 0.8, w.z); sim.drainEvents();
  sim.action(p.slot, { seq: 1, k: "punch", yaw: -Math.PI / 2 });
  const ev: { t: string }[] = [];
  for (let i = 0; i < 30; i++) { sim.pushInput(p.slot, { seq: sim.tick + 1 }); sim.step(); ev.push(...sim.drainEvents()); }
  assert.ok(ev.some((e) => e.t === "npc"), "the passer-by went down");
  const scare = ev.find((e) => e.t === "scare") as { ids: number[]; tick: number } | undefined;
  assert.ok(scare && scare.ids.includes(b), "the other one took fright");
  assert.ok(ev.some((e) => e.t === "seen"), "and it was reported");
  assert.equal(p.heat, CROWD.heat);
  sim.crowd.at(b, sim.tick, o);
  assert.equal(o.mood, 1); assert.ok(o.speed > 2.1, `hurrying (${o.speed.toFixed(1)} m/s)`); // (RB17: everyone has their own pace, 1.1 to 1.75 m/s; a fright doubles it)
  sim.crowd.at(a, sim.tick, w); assert.equal(w.mood, 1, "the one on the floor looks shocked");
  // every machine agrees where the frightened one is: a fresh crowd told the same things at the same ticks
  const other = new (await import("../src/sim/crowd.ts")).Crowd();
  for (const e of ev as { t: string; id?: number; tick?: number; ids?: number[] }[]) { if (e.t === "npc") other.hit(e.id!, e.tick!); if (e.t === "scare") for (const id of e.ids!) other.scare(id, e.tick!); }
  for (const t of [sim.tick, sim.tick + 100, sim.tick + 900]) { const m = sim.crowd.at(b, t, { ...w }), n = other.at(b, t, { ...w }); assert.ok(Math.abs(m.x - n.x) < 1e-6 && Math.abs(m.z - n.z) < 1e-6); }
  // back on their feet: angry for a while, then calm
  for (let i = 0; i < 60 * (CROWD.down + 1); i++) sim.step();
  sim.crowd.at(a, sim.tick, w); assert.equal(w.mood, 2, "up again, and angry");
  for (let i = 0; i < 60 * (CROWD.angry + 1); i++) sim.step();
  sim.crowd.at(a, sim.tick, w); assert.equal(w.mood, 0);
});

test("a cop who only SEES you carrying shop goods does nothing (Blake: cops come when a shop calls it in, or your heat is up)", { skip }, () => {
  const { sim, p, run } = make();
  const st = PLACED.find((s) => s.plan === STATION)!, [x, z] = toWorld(st, 12, -7); // in front of the cops waiting outside the station
  put(p, x, z);
  const loot = sim.items.find((i) => i.state === ItemState.World && i.id > 1 && sim.staff.shopAt(i.homeX, i.homeZ, 0.4) >= 0)!;
  loot.state = ItemState.Held; loot.owner = p.slot; p.held = loot.id;
  run(3);
  assert.equal(p.heat, 0);
  assert.ok(sim.cops.list.every((c) => c.target === -1));
});

test("knock the loot out of a rival's hands in front of a cop: you are wanted for it", { skip }, () => {
  const sim = new Sim(7, arena), a = sim.addPlayer("Blake")!, b = sim.addPlayer("Tyson")!;
  stand(sim);
  const st = PLACED.find((s) => s.plan === STATION)!, [x, z] = toWorld(st, 12, -7);
  put(a, x, z); put(b, x - 0.9, z);
  const loot = sim.items.find((i) => i.state === ItemState.World && i.id > 1)!;
  loot.state = ItemState.Held; loot.owner = b.slot; b.held = loot.id; b.heat = 1; b.seenT = 1e9; // (the rival is already wanted: this is about the puncher)
  const ev: { t: string; why?: string; p?: number }[] = [];
  for (let i = 0; i < 150 && b.held; i++) { // (it takes PUNCH.count hits, one after another)
    if (i % 34 === 0) { put(a, x, z); put(b, x - 0.9, z); a.punchCd = 0; sim.action(a.slot, { seq: 1 + i, k: "punch", yaw: -Math.PI / 2 }); } sim.pushInput(a.slot, { seq: sim.tick + 1 }); sim.pushInput(b.slot, { seq: sim.tick + 1 }); sim.step(); ev.push(...sim.drainEvents()); }
  assert.equal(b.held, 0, "it was knocked out of their hands");
  assert.ok(ev.some((e) => e.t === "seen" && e.why === "rob" && e.p === a.slot));
  assert.equal(a.heat, 1);
  assert.deepEqual(sim.check(), []);
});
