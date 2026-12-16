// RB22.6: RIVET's forklift you can steal (Blake: punch the driver out, then climb on; "a bit faster than a walk"; one
// big thing on the forks and smaller things on top; "it knocks people flat. And everyone, yes."; it can go anywhere).
// Runs on the city (BFB_MAP=city).
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, forkliftWorld, clearOf, type SimEvent } from "../src/sim/sim.ts";
import { StaffMode } from "../src/sim/staff.ts";
import { MAP, PLACED, YARD, yardArena } from "../src/sim/scene.ts";
import { toWorld, toPlan, inYard } from "../src/sim/shops.ts";
import { RIVET } from "../src/sim/shops4.ts";
import { FORK, FORK_ID, DRIVING } from "../src/sim/gear.ts";
import { STAFF } from "../src/sim/tune.ts";
import { LOOT } from "../src/sim/loot.ts";
import { CLOCK } from "../src/sim/clock.ts";
import { CROWD_COUNT, type WalkerAt } from "../src/sim/crowd.ts";
import { stepPlayer } from "../src/sim/rules.ts";
import { makeMoveState } from "../../shared/src/movement.ts";
import { PLAYER } from "../../shared/src/constants.ts";
import { Match, idle, walk } from "./harness.ts";

const skip = MAP === "city" ? false : "the city map only";
const still = (seq: number, o: object = {}) => ({ seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...o });
function setup(seed = 7) {
  const sim = new Sim(seed), placed = PLACED.find((s) => s.plan.id === "rivet")!;
  sim.addPlayer("A"); sim.addPlayer("B");
  const events: SimEvent[] = []; let seq = 0;
  const input: Record<number, object> = {};
  const run = (ticks: number) => { for (let i = 0; i < ticks; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, still(seq, input[p.slot] ?? {})); sim.step(); events.push(...sim.drainEvents()); } };
  const P = (slot: number) => sim.players.get(slot)!;
  const kev = sim.staff.list.find((s) => s.role === "driver")!, fork = sim.trolleys.find((t) => t.fork)!;
  const act = (slot: number, k: string, item?: number) => sim.action(slot, { seq: ++seq, k, item } as never);
  /** walk up beside KEV and punch him off */
  const punchKev = (slot = 0) => { // (from the SIDE: stand in front of it or behind it while it moves and it runs you over)
    const m = P(slot).move, sx = Math.cos(kev.yaw), sz = -Math.sin(kev.yaw); m.x = kev.x + sx * 1.25; m.z = kev.z + sz * 1.25; m.y = 0; m.vx = m.vz = 0; m.knockT = 0; m.immuneT = 0; P(slot).punchCd = 0;
    const yaw = Math.atan2(-sx, -sz);
    sim.action(slot, { seq: ++seq, k: "punch", yaw, pitch: 0 } as never); input[slot] = { yaw }; run(14); input[slot] = {}; };
  /** knock him off and take the seat */
  const steal = (slot = 0) => { punchKev(slot); const m = P(slot).move; m.x = fork.x + 1.2; m.z = fork.z; m.knockT = 0; act(slot, "push"); run(2); };
  /** the forklift out on the avenue, pointing along it, with this player in the seat */
  const onRoad = (slot = 0, x = -120, z = -2, yaw = Math.PI / 2) => { const m = P(slot).move; m.x = x; m.z = z; m.y = 0; m.yaw = yaw; m.vx = m.vz = 0; input[slot] = { yaw }; run(2); };
  return { sim, placed, events, run, P, kev, fork, act, punchKev, steal, onRoad, input, of: <T extends SimEvent["t"]>(t: T) => events.filter((e) => e.t === t) as Extract<SimEvent, { t: T }>[] };
}

test("at work: KEV rides it round the yard; standing in its way still knocks you flat", { skip }, () => {
  const t = setup();
  assert.ok(t.kev && t.fork, "a driver and a forklift");
  assert.equal(t.sim.fork.mode, 0); assert.equal(t.fork.state, 0, "not a thing you can take while he's on it");
  const seen = new Set<string>();
  for (let i = 0; i < 60 * 30; i++) { t.run(1); const at = forkliftWorld(t.sim.tick)!; assert.ok(Math.hypot(t.kev.x - at.x, t.kev.z - at.z) < 1e-6, "he is where it is"); const [u, v] = toPlan(t.placed, at.x, at.z); assert.ok(inYard(RIVET, u, v)); seen.add(`${Math.round(u)},${Math.round(v)}`); }
  assert.ok(seen.size > 12, "it goes round");
  assert.equal(t.kev.mode, StaffMode.Post);
  // in its way
  let hit = false;
  for (let i = 0; i < 60 * 20 && !hit; i++) { const at = forkliftWorld(t.sim.tick + 20)!; const m = t.P(1).move; if (m.knockT <= 0) { m.x = at.x; m.z = at.z; m.immuneT = 0; } t.run(1); hit = t.of("splat").some((e) => e.p === 1 && e.car === -1); }
  assert.ok(hit, "run over by the forklift");
});

test("punch KEV off: it stops where it was and becomes a thing you can take; R puts you in the seat; he gets up and comes for you", { skip }, () => {
  const t = setup(); t.run(200);
  const before = forkliftWorld(t.sim.tick)!;
  t.punchKev();
  assert.equal(t.kev.mode, StaffMode.Down, "off he goes");
  assert.equal(t.sim.fork.mode, 1);
  assert.equal(t.fork.state, 1);
  assert.ok(Math.hypot(t.fork.x - before.x, t.fork.z - before.z) < 1.0, "stopped where it was");
  assert.ok(Math.hypot(t.kev.x - t.fork.x, t.kev.z - t.fork.z) > 0.9, "he landed beside it, not under it");
  assert.equal(t.of("fork").filter((e) => e.how === "off").length, 1);
  const x0 = t.fork.x, z0 = t.fork.z; t.run(60);
  assert.ok(t.fork.x === x0 && t.fork.z === z0, "and it stays stopped");
  // climb on
  const m = t.P(0).move; m.x = t.fork.x + 1.2; m.z = t.fork.z; t.act(0, "push"); t.run(2);
  assert.equal(t.P(0).pushing, FORK_ID);
  assert.equal(t.sim.fork.mode, 2);
  assert.ok(Math.hypot(m.x - t.fork.x, m.z - t.fork.z) < 0.01, "you are where it is");
  assert.equal(t.of("fork").filter((e) => e.how === "stolen" && e.by === 0).length, 1);
  assert.ok(t.sim.gearOf(t.P(0)) & DRIVING);
  // he gets up and comes for whoever hit him; catching you knocks you out of the seat
  // (sit there and he has you: you have the four seconds he is on the floor to drive away)
  t.run(Math.round(STAFF.down * 60) + 60);
  assert.ok(t.of("nab").some((e) => e.staff === t.kev.id && e.p === 0), "he caught you");
  assert.equal(t.P(0).pushing, 0, "pulled off it");
  // drive away instead and he can't catch it
  const u = setup(); u.run(200); u.steal();
  // (out of the yard's gate onto the ring street, steering for it every tick)
  const gate = toWorld(u.placed, -2.2, 30.5), mu = u.P(0).move; // (the pavement outside: not the road, where a car would have you)
  for (let i = 0; i < Math.round(STAFF.down * 60) + 60 * 3; i++) { u.P(0).heat = 0; /* (the punch was seen: without this the police arrive and nick you, which is cops.test's business) */ u.input[0] = { yaw: Math.atan2(gate[0] - mu.x, gate[1] - mu.z), mz: Math.hypot(gate[0] - mu.x, gate[1] - mu.z) > 1 ? 1 : 0 }; u.run(1); }
  assert.ok(!inYard(RIVET, ...toPlan(u.placed, mu.x, mu.z)), `out of the gate (at ${toPlan(u.placed, mu.x, mu.z).map((n) => n.toFixed(1))})`);
  assert.equal(u.P(0).pushing, FORK_ID, "still in the seat");
  assert.equal(u.of("nab").length, 0);
  assert.deepEqual(t.sim.check(), []);
});

test("driving: about 8 m/s on tarmac, faster than a walk and slower than a sprint; no sidestep; slower laden, on grass and in reverse", { skip }, () => {
  const arena = yardArena();
  const go = (gear: number, inp: object, secs = 4, x = -120, z = -2) => { const s = makeMoveState(x, z, Math.PI / 2); let top = 0; for (let i = 0; i < secs * 60; i++) { stepPlayer(s, still(i + 1, { yaw: Math.PI / 2, mz: 1, ...inp }), arena, gear); top = Math.max(top, Math.hypot(s.vx, s.vz)); } return { top, dx: s.x - x, dz: s.z - z }; };
  const drive = go(DRIVING, {}), walk = go(0, {}), sprint = go(0, { sprint: true }, 2);
  assert.ok(Math.abs(drive.top - PLAYER.walkSpeed * FORK.speed) < 0.2, `top speed ${drive.top.toFixed(2)} m/s`);
  assert.ok(drive.top > walk.top + 0.8 && drive.top < sprint.top - 1.5, `walk ${walk.top.toFixed(1)}, forklift ${drive.top.toFixed(1)}, sprint ${sprint.top.toFixed(1)}`);
  assert.ok(Math.abs(go(DRIVING, { sprint: true }).top - drive.top) < 0.05, "SHIFT does nothing");
  const side = go(DRIVING, { mz: 0, mx: 1 }, 2);
  assert.ok(Math.hypot(side.dx, side.dz) < 0.05, "it doesn't go sideways");
  assert.ok(go(DRIVING, { jump: true }).top <= drive.top + 0.05);
  const back = go(DRIVING, { mz: -1 }, 3);
  assert.ok(back.dx < -3 && back.top < drive.top * 0.6, `reverse ${back.top.toFixed(1)} m/s`);
  const laden = go(DRIVING | (1 << 22), {});
  assert.ok(Math.abs(laden.top - drive.top * FORK.laden) < 0.2, `laden ${laden.top.toFixed(2)}`);
});

test("it is wide: it stops further from a wall than a walker does (the narrowest shop door, 1.8 m, still takes it)", { skip }, () => {
  const arena = yardArena(), s = PLACED.find((p) => p.plan.id === "rivet")!;
  // Rivet's trade door on the ring street is 2.2 m wide: a forklift 1.44 m wide goes through; an aisle 1.3 m wide doesn't
  const wideOk = (x: number, z: number) => clearOf(arena, x, 0.9, z, FORK.r);
  // aisle 1 between the wall shelf (u 0.7) and the first run (u 3.6) is 2.9 m: fine. Between a run and a dump bin less.
  const [ax, az] = toWorld(s, 2.15, 10); assert.ok(wideOk(ax, az), "aisle 1 takes it");
  // drive at a wall: it stops with its body clear of the wall, further back than a walker stops
  // straight at Rivet's front wall from the pavement (u = 4: no door there)
  const wallRun = (gear: number) => { const [x, z] = toWorld(s, 4, -5), m = makeMoveState(x, z, 0); const [tx, tz] = toWorld(s, 4, 1); const yaw = Math.atan2(tx - x, tz - z); for (let i = 0; i < 60 * 3; i++) stepPlayer(m, still(i + 1, { yaw, mz: 1 }), arena, gear); return toPlan(s, m.x, m.z)[1]; };
  const fk = wallRun(DRIVING), walker = wallRun(0);
  assert.ok(walker > -1 && walker < 0, `a walker gets to ${walker.toFixed(2)} m from the wall line`);
  assert.ok(fk < walker - 0.25 && fk > -1.6, `the forklift stops further back: ${fk.toFixed(2)} m`);
  // a shop door: Screw-loose-sized doors (about 1.3 m) don't take it. Find the narrowest entrance on the map and try it.
  let tried = 0;
  for (const sh of PLACED) { const d = sh.plan.doors[0]; if (d.w > FORK.r * 2 || sh.plan.id === "rivet") continue; tried++;
    const [x, z] = toWorld(sh, d.at, -3), [tx, tz] = toWorld(sh, d.at, 3), m = makeMoveState(x, z, 0), yaw = Math.atan2(tx - x, tz - z);
    for (let i = 0; i < 60 * 3; i++) stepPlayer(m, still(i + 1, { yaw, mz: 1 }), arena, DRIVING);
    assert.ok(toPlan(sh, m.x, m.z)[1] < 0.3, `${sh.plan.name}: it got in through a ${d.w} m door`); }
  console.log(`  doors too narrow for the forklift (under ${(FORK.r * 2).toFixed(2)} m): ${tried} of ${PLACED.length} shops' front doors; the narrowest front door is ${Math.min(...PLACED.map((p) => p.plan.doors[0].w))} m`);
});

test("cargo: one big thing on the forks and four hand-sized on the roof, by E from the seat; a fifth and a second big thing don't fit; banked at your fort all at once", { skip }, () => {
  const t = setup(); t.steal();
  assert.equal(t.P(0).pushing, FORK_ID);
  const shelf = (carry: string, n: number) => t.sim.items.filter((i) => i.state === ItemState.World && !i.cart && LOOT[i.kind].carry === carry && LOOT[i.kind].cash > 0).slice(0, n);
  const load = (it: ReturnType<typeof shelf>[number]) => { it.x = t.fork.x + 0.9; it.z = t.fork.z; it.y = 0; it.rest = true; t.P(0).move.knockT = 0; t.act(0, "grab", it.id); t.run(14); };
  const hands = shelf("hands", 5), drag = shelf("drag", 1)[0], heave = shelf("heave", 1)[0];
  assert.ok(drag && heave && hands.length === 5);
  t.kev.mode = StaffMode.Post; t.kev.x = t.kev.homeX = 0; t.kev.z = t.kev.homeZ = 0; // (KEV out of the way for this one: he is another test's business)
  for (const it of hands.slice(0, 4)) load(it);
  assert.equal(t.fork.load.length, 4, "four hand-sized things on the roof");
  load(hands[4]);
  assert.equal(t.fork.load.length, 4, "a fifth doesn't fit");
  assert.equal(hands[4].state, ItemState.World);
  load(drag);
  assert.ok(t.fork.load.includes(drag.id), "a thing you'd have to drag rides on the forks");
  load(heave);
  assert.ok(!t.fork.load.includes(heave.id), "one big thing only");
  assert.equal(t.P(0).held, 0, "hands on the wheel throughout");
  assert.ok(t.sim.gearOf(t.P(0)) & (1 << 22), "laden");
  // everything rides with it
  t.onRoad(0); t.input[0] = { yaw: Math.PI / 2, mz: 1 }; t.run(120);
  for (const id of t.fork.load) { const it = t.sim.item(id)!; assert.ok(Math.hypot(it.x - t.fork.x, it.z - t.fork.z) < 1.6, "its load is on it"); }
  assert.ok(t.fork.x > -112, "and it went");
  // home: bank the lot
  const f = YARD.forts[0].mat, m = t.P(0).move; t.input[0] = {}; m.x = f.x; m.z = f.z; m.vx = m.vz = 0; t.run(3);
  const worth = t.fork.load.reduce((n, id) => n + LOOT[t.sim.item(id)!.kind].cash, 0);
  t.act(0, "bank"); t.run(4);
  assert.equal(t.fork.load.length, 0);
  assert.equal(t.P(0).bank.length, 5, "five things in the stash");
  assert.equal(t.P(0).bank.reduce((n, r) => n + LOOT[r.kind].cash, 0), worth);
  assert.deepEqual(t.sim.check(), []);
});

test("it knocks everyone flat: a rival, a pedestrian, a member of staff, a cop; crawling along it hurts nobody", { skip }, () => {
  const t = setup(); t.steal();
  t.kev.mode = StaffMode.Post; t.kev.x = t.kev.homeX = 0; t.kev.z = t.kev.homeZ = 0;
  const w: WalkerAt = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 };
  // a rival standing in the road
  t.onRoad(0); const b = t.P(1).move; b.x = -112; b.z = -2; b.y = 0; b.knockT = 0; b.immuneT = 0;
  t.input[0] = { yaw: Math.PI / 2, mz: 1 }; t.run(90);
  assert.ok(t.of("splat").some((e) => e.p === 1 && e.car === -1), "the rival went flying");
  assert.ok(b.knockT > 0 || t.of("splat").length > 0);
  assert.equal(t.P(0).pushing, FORK_ID, "and you're still in the seat");
  // a pedestrian: drive at wherever one is walking on a pavement
  let got = false;
  for (let k = 0; k < CROWD_COUNT && !got; k++) {
    t.sim.crowd.at(k, t.sim.tick + 30, w); if (w.down || w.speed <= 0) continue;
    const before = t.of("npc").length, m = t.P(0).move;
    m.x = w.x - 2.6; m.z = w.z; m.y = 0; m.vx = m.vz = 0; m.knockT = 0; t.input[0] = { yaw: Math.PI / 2, mz: 1 }; t.run(1);
    if (t.P(0).pushing !== FORK_ID) break;
    for (let i = 0; i < 70 && !got; i++) { t.run(1); got = t.of("npc").length > before; }
  }
  assert.ok(got, "a pedestrian was bowled over");
  // a member of staff: the yard hand at his post (from whichever side there is room to drive at him)
  { const s2 = setup(); s2.steal(); s2.kev.mode = StaffMode.Post; s2.kev.x = s2.kev.homeX = 0; s2.kev.z = s2.kev.homeZ = 0;
    const hand = s2.sim.staff.list.find((s) => s.role === "hand")!, m = s2.P(0).move, arena = s2.sim.arena;
    let yaw = NaN;
    for (let a = 0; a < 8 && Number.isNaN(yaw); a++) { const y = (a * Math.PI) / 4; let ok = true; for (let d = 0.9; d <= 3; d += 0.3) if (!clearOf(arena, hand.x - Math.sin(y) * d, 0.9, hand.z - Math.cos(y) * d, FORK.r)) ok = false; if (ok) yaw = y; }
    assert.ok(!Number.isNaN(yaw), "room to drive at him");
    m.x = hand.x - Math.sin(yaw) * 3; m.z = hand.z - Math.cos(yaw) * 3; m.vx = m.vz = 0; m.knockT = 0; s2.input[0] = { yaw, mz: 1 }; s2.run(50);
    assert.ok(s2.of("bop").some((e) => e.staff === hand.id), "the yard hand went down"); }
  // a cop
  { const s3 = setup(); s3.steal(); s3.kev.mode = StaffMode.Post; s3.kev.x = s3.kev.homeX = 0; s3.kev.z = s3.kev.homeZ = 0;
    const cop = s3.sim.cops.list[0]; s3.onRoad(0, -104, -2); cop.x = -100; cop.z = -2; cop.mode = 0 as never; (cop as { pause?: number }).pause = 600;
    s3.input[0] = { yaw: Math.PI / 2, mz: 1 }; let down = false;
    for (let i = 0; i < 60 && !down; i++) { cop.x = -100; cop.z = -2; s3.run(1); down = cop.mode === 3 || s3.events.some((e) => e.t === "cop" && (e as { how?: string }).how === "down"); }
    assert.ok(down, `the cop went down (mode ${cop.mode})`); }
  // at a crawl nobody is hurt
  const u = setup(); u.steal(); u.kev.mode = StaffMode.Post; u.kev.x = u.kev.homeX = 0; u.kev.z = u.kev.homeZ = 0;
  u.onRoad(0); const c = u.P(1).move; c.x = -119.2; c.z = -2; c.knockT = 0; c.immuneT = 0; u.run(30);
  assert.equal(u.of("splat").length, 0, "parked beside someone: nothing happens");
});

test("recovery: left where it stopped, KEV climbs back on and it carries on round its loop from where it was; left anywhere else it is back in the yard by morning; while it's being driven it stays stolen", { skip }, () => {
  // left alone
  const t = setup(); t.run(137); t.punchKev();
  const stopAt = { x: t.fork.x, z: t.fork.z };
  t.P(0).move.x = 0; t.P(0).move.z = 0; // (gone: no one to chase)
  t.run(60 * 30);
  assert.equal(t.sim.fork.mode, 0, "back at work");
  assert.equal(t.fork.state, 0);
  assert.equal(t.kev.mode, StaffMode.Post);
  assert.equal(t.of("fork").filter((e) => e.how === "back").length, 1);
  assert.ok(t.sim.fork.lag > 60 * 2, "it lost the time it stood still");
  // it carried on from where it stopped: no jump
  const t2 = setup(); t2.run(137); t2.punchKev(); t2.P(0).move.x = 0; t2.P(0).move.z = 0;
  let prev = { x: t2.fork.x, z: t2.fork.z }, worst = 0, backAt = 0;
  for (let i = 0; i < 60 * 30; i++) { t2.run(1); const at = t2.sim.fork.mode === 0 ? forkliftWorld(t2.sim.tick - t2.sim.fork.lag)! : t2.fork; if (t2.sim.fork.mode === 0 && !backAt) backAt = i; worst = Math.max(worst, Math.hypot(at.x - prev.x, at.z - prev.z)); prev = { x: at.x, z: at.z }; }
  assert.ok(backAt > 0 && worst < 0.2, `it never jumps (${worst.toFixed(2)} m in a tick)`);
  void stopAt;
  // driven off and abandoned across the city: back by morning, its load left where it stood
  const u = setup(); u.steal(); u.onRoad(0, 100, -2);
  const it = u.sim.items.find((i) => i.state === ItemState.World && !i.cart && LOOT[i.kind].carry === "hands")!; it.x = u.fork.x + 0.9; it.z = u.fork.z; it.y = 0; u.act(0, "grab", it.id); u.run(14);
  assert.ok(u.fork.load.includes(it.id));
  u.act(0, "push"); u.run(2);
  assert.equal(u.P(0).pushing, 0); assert.equal(u.sim.fork.mode, 2);
  assert.ok(Math.abs(u.fork.x - 100) < 1, "it stays where you left it");
  u.P(0).move.x = 150; u.P(0).move.z = 150;
  const len = (CLOCK.day + CLOCK.night) * 60; u.run(len - (u.sim.tick % len) + 5);
  assert.equal(u.sim.fork.mode, 0, "back in the yard with the morning");
  assert.equal(it.cart ?? 0, 0); assert.ok(Math.abs(it.x - 100) < 4, "what was on it is where it was left");
  // being driven at the day change: still yours
  const v = setup(); v.steal(); v.kev.mode = StaffMode.Post; { const f = YARD.forts[0].mat; v.onRoad(0, f.x, f.z); } // (parked on your own mat: nothing to run you over)
  v.run(len - (v.sim.tick % len) + 5);
  assert.equal(v.P(0).pushing, FORK_ID); assert.equal(v.sim.fork.mode, 2);
});

test("over the wire (110 ms): the driver's own machine predicts the driving with no corrections to speak of; a second machine sees the forklift stop, go and come back", { skip }, () => {
  const m = new Match(), a = m.join("A", 55), b = m.join("B", 55);
  m.seconds(1);
  const sim = m.host.sim, kev = sim.staff.list.find((s) => s.role === "driver")!, fork = sim.trolleys.find((t) => t.fork)!, P = sim.players.get(0)!;
  assert.equal(b.fork.mode, 0);
  // floor KEV (the punch itself is the other tests' business) and climb on
  sim.staff.floor(sim, kev, 0); kev.grudge = -1; m.seconds(0.5);
  assert.equal(b.fork.mode, 1, "B hears it has stopped");
  const seen = b.trolleys.get(FORK_ID)!;
  assert.ok(seen && Math.hypot(seen.x - fork.x, seen.z - fork.z) < 0.05, "and where");
  P.move.x = fork.x + 1.2; P.move.z = fork.z; m.seconds(0.4);
  a.act("push"); m.seconds(0.6);
  assert.equal(a.inv.push, FORK_ID, "A is in the seat");
  assert.equal(b.fork.mode, 2); assert.equal(b.trolleys.get(FORK_ID)!.pusher, 0);
  // out on the avenue: drive, turn, drive, with the host and A's own machine both running the forklift's rules
  P.move.x = -120; P.move.z = -2; P.move.vx = P.move.vz = 0; P.heat = 0; m.seconds(0.8);
  const c0 = a.stats.corrections; let yaw = Math.PI / 2;
  m.brains[0] = () => walk(yaw); m.seconds(2); yaw = Math.PI / 2 + 0.5; m.seconds(1); yaw = Math.PI / 2; m.seconds(1.5);
  m.brains[0] = () => idle(yaw); m.seconds(0.6);
  assert.ok(a.me.x > -100, `it went (${a.me.x.toFixed(1)})`);
  assert.ok(Math.hypot(a.me.x - P.move.x, a.me.z - P.move.z) < 0.05, "A's machine and the host agree where it is");
  assert.ok(a.stats.corrections - c0 <= 2, `${a.stats.corrections - c0} corrections while driving`);
  const tb = b.trolleys.get(FORK_ID)!;
  assert.ok(Math.hypot(tb.x - P.move.x, tb.z - P.move.z) < 0.6, "B sees it where A has driven it");
  // A gets off; next morning it is back at work on B's machine too
  a.act("push"); m.seconds(0.5);
  assert.equal(a.inv.push, 0);
  P.move.x = 150; P.move.z = 150; P.heat = 0;
  sim.restockShops(); m.seconds(1.5);
  assert.equal(sim.fork.mode, 0);
  assert.equal(b.fork.mode, 0, "B hears it is back at work");
  assert.ok(!b.trolleys.has(FORK_ID));
  assert.equal(b.fork.lag, sim.fork.lag, "and how far behind the clock its loop now is");
});
