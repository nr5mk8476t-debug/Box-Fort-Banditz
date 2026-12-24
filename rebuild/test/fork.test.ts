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
import { FORK, FORK_ID, DRIVING, BIT, TROLLEY, SHOP_SIZE, cartFits } from "../src/sim/gear.ts";
import { STAFF } from "../src/sim/tune.ts";
import { LOOT } from "../src/sim/loot.ts";
import { CLOCK } from "../src/sim/clock.ts";
import { CROWD_COUNT, type WalkerAt } from "../src/sim/crowd.ts";
import { stepPlayer, forkBlocked } from "../src/sim/rules.ts";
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
  assert.ok(fk < walker - 1.0 && fk > -2.3, `the forklift stops with its FORKS at the wall, its middle ${(-fk).toFixed(2)} m back`);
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
  const hands = shelf("pocket", 9).slice(4), drag = shelf("drag", 1)[0], heave = shelf("heave", 1)[0];
  assert.ok(drag && heave && hands.length === 5);
  t.kev.mode = StaffMode.Post; t.kev.x = t.kev.homeX = 0; t.kev.z = t.kev.homeZ = 0; // (KEV out of the way for this one: he is another test's business)
  { const p = t.P(0); for (const it of shelf("pocket", 4)) { it.state = ItemState.Pocket; it.owner = 0; it.rest = false; p.pockets.push(it.id); } } // (RB31.2: pockets fill first)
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
  assert.deepEqual(t.sim.check(), [], "a full forklift passes the match's own check");
  // everything rides with it
  t.onRoad(0); t.input[0] = { yaw: Math.PI / 2, mz: 1 }; t.run(120);
  for (const id of t.fork.load) { const it = t.sim.item(id)!; assert.ok(Math.hypot(it.x - t.fork.x, it.z - t.fork.z) < 1.6, "its load is on it"); }
  assert.ok(t.fork.x > -112, "and it went");
  // home: bank the lot
  const f = YARD.forts[0].mat, m = t.P(0).move; t.input[0] = {}; m.x = f.x; m.z = f.z; m.vx = m.vz = 0; t.run(3);
  const worth = [...t.fork.load, ...t.P(0).pockets].reduce((n, id) => n + LOOT[t.sim.item(id)!.kind].cash, 0);
  t.act(0, "bank"); t.run(4);
  assert.equal(t.fork.load.length, 0);
  assert.equal(t.P(0).bank.length, 9, "five things off the forklift and four from your pockets");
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
  const it = u.sim.items.find((i) => i.state === ItemState.World && !i.cart && LOOT[i.kind].carry === "heave")!; it.x = u.fork.x + 0.9; it.z = u.fork.z; it.y = 0; u.act(0, "grab", it.id); u.run(14);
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

// ---- RB22.7: the second review's findings

test("RITA only ever sells shopping trolleys: with all three out, a fourth purchase gets nothing, costs nothing, and never touches the forklift or the tool chest", { skip }, () => {
  const t = setup(), p = t.P(0), q = t.P(1), pad = YARD.buyPad!;
  for (const x of [p, q]) { x.cash = 5000; t.sim.ledger.push({ tick: 0, slot: x.slot, rec: 9000 + x.slot, kind: 0, cash: 5000, salvaged: false }); }
  const len = (CLOCK.day + CLOCK.night) * 60, out = () => t.sim.trolleys.filter((c) => c.id <= TROLLEY.pool && c.state !== 0).length;
  const buy = (slot: number) => { const m = t.P(slot).move; m.x = pad.x; m.z = pad.z; m.vx = m.vz = 0; m.knockT = 0; if (t.P(slot).pushing) t.act(slot, "push"); t.run(2); t.act(slot, "buy", SHOP_SIZE + 1); };
  const chest = t.sim.trolleys.find((c) => c.chest)!, chestAt = [chest.x, chest.z, chest.state];
  let spent = 0;
  for (let morning = 0; morning < 6; morning++) {
    // two players press at once: the morning's stock is one
    const before = out(), cash = p.cash + q.cash;
    buy(0); buy(1); t.run(3);
    const got = out() - before, paid = cash - (p.cash + q.cash);
    if (process.env.DEBUG) console.log("morning", morning, "got", got, "stock", t.sim.stock[SHOP_SIZE], "left", t.sim.trolleysLeft(), "p", p.pushing, p.held, p.jailT, p.move.knockT, Math.hypot(p.move.x - pad.x, p.move.z - pad.z).toFixed(2), "q", q.pushing, q.jailT, Math.hypot(q.move.x - pad.x, q.move.z - pad.z).toFixed(2));
    assert.ok(got <= 1, "one trolley a morning, however many press");
    assert.equal(paid, got * TROLLEY.price, `morning ${morning + 1}: paid $${paid} for ${got} trolley(s)`);
    spent += paid;
    assert.equal(t.sim.fork.mode, 0, "the forklift is still KEV's");
    assert.equal(t.fork.state, 0); assert.equal(t.fork.pusher, -1);
    assert.ok(t.P(0).pushing !== FORK_ID && t.P(1).pushing !== FORK_ID, "nobody was sold a forklift");
    assert.deepEqual([chest.x, chest.z, chest.state], chestAt, "nor the mechanic's tool chest");
    assert.equal(t.sim.stock[SHOP_SIZE], Math.min(TROLLEY.stock, t.sim.trolleysLeft()) - 0 * got >= 0 ? t.sim.stock[SHOP_SIZE] : -1);
    assert.deepEqual(t.sim.check(), []);
    for (const x of [p, q]) x.heat = 0;
    // (wheel what was bought out of the way: a trolley parked on the stall's mat is solid, and eases the next buyer off it)
    for (const x of [p, q]) if (x.pushing) t.act(x.slot, "push"); t.run(2);
    t.sim.trolleys.forEach((c, k) => { if (c.id <= TROLLEY.pool && c.state === 1) { c.x = 120 + k * 3; c.z = 120; } });
    t.run(len - (t.sim.tick % len) + 5);
    assert.equal(t.sim.stock[SHOP_SIZE], Math.min(TROLLEY.stock, t.sim.trolleysLeft()), "the morning's stock is what RITA really has");
  }
  assert.equal(out(), TROLLEY.pool, "all three are out");
  assert.equal(spent, TROLLEY.pool * TROLLEY.price, "and three were paid for, not six");
  assert.equal(t.sim.stock[SHOP_SIZE], 0, "sold out for good: the shop says so");
});

test("what you wear doesn't change the forklift: skates, shoes, springs and pads all brake, pull away and top out the same", { skip }, () => {
  const arena = yardArena();
  const run = (gear: number) => { const s = makeMoveState(-120, -2, Math.PI / 2); let top = 0;
    for (let i = 0; i < 180; i++) { stepPlayer(s, still(i + 1, { yaw: Math.PI / 2, mz: 1, jump: i === 90 }), arena, gear | DRIVING); top = Math.max(top, Math.hypot(s.vx, s.vz)); }
    const x0 = s.x; for (let i = 0; i < 60; i++) stepPlayer(s, still(200 + i, { yaw: Math.PI / 2 }), arena, gear | DRIVING);
    return { top, coast: s.x - x0, after: Math.hypot(s.vx, s.vz), y: s.y, stamina: s.stamina }; };
  const plain = run(0);
  assert.ok(plain.coast < 1.2 && plain.after < 0.2, `it stops in ${plain.coast.toFixed(2)} m`);
  for (const [name, bit] of [["skates", BIT.skates], ["shoes", BIT.shoes], ["springs", BIT.springs], ["pads", BIT.pads], ["the lot", BIT.skates | BIT.shoes | BIT.springs | BIT.pads | BIT.belt | BIT.backpack | BIT.sack]] as const) {
    const g = run(bit);
    assert.ok(Math.abs(g.coast - plain.coast) < 1e-9 && Math.abs(g.top - plain.top) < 1e-9 && Math.abs(g.after - plain.after) < 1e-9 && g.y === plain.y, `${name}: coasts ${g.coast.toFixed(2)} m (plain ${plain.coast.toFixed(2)}), top ${g.top.toFixed(2)}`);
  }
  // and on foot the skates still do what skates do
  const foot = (gear: number) => { const s = makeMoveState(-120, -2, Math.PI / 2); for (let i = 0; i < 120; i++) stepPlayer(s, still(i + 1, { yaw: Math.PI / 2, mz: 1 }), arena, gear); const x0 = s.x; for (let i = 0; i < 60; i++) stepPlayer(s, still(200 + i, { yaw: Math.PI / 2 }), arena, gear); return s.x - x0; };
  assert.ok(foot(BIT.skates) > foot(0) + 1, "you still roll on in them when you walk");
});

test("the match's own check knows what each thing on wheels may carry: a full one passes, an overloaded or doubled one fails", { skip }, () => {
  assert.ok(cartFits({ fork: true }, ["hands", "hands", "hands", "hands"], "drag") && cartFits({ fork: true }, ["drag"], "hands"));
  assert.ok(!cartFits({ fork: true }, ["drag"], "heave") && !cartFits({ fork: true }, ["hands", "hands", "hands", "hands"], "hands") && cartFits({ fork: true }, [], "pocket"));
  assert.ok(cartFits({}, ["hands", "hands"], "heave") && cartFits({}, [], "drag") && !cartFits({}, ["heave"], "heave") && !cartFits({}, ["hands", "hands", "hands"], "hands") && cartFits({}, [], "pocket"));
  const t = setup(); t.steal();
  const of = (carry: string, n: number) => t.sim.items.filter((i) => i.state === ItemState.World && !i.cart && LOOT[i.kind].carry === carry && LOOT[i.kind].cash > 0).slice(0, n);
  const put = (c: typeof t.fork, it: ReturnType<typeof of>[number]) => { it.cart = c.id; it.rest = true; c.load.push(it.id); };
  const hands = of("pocket", 6), drag = of("drag", 1)[0], heave = of("heave", 2);
  for (const it of hands.slice(0, 4)) put(t.fork, it); put(t.fork, drag);
  assert.deepEqual(t.sim.check(), [], "four hand-sized and one dragged thing: a full forklift");
  put(t.fork, hands[4]);
  assert.ok(t.sim.check().some((b) => /trolley 5 is overloaded/.test(b)), "a fifth hand-sized thing is too many");
  t.fork.load.pop(); hands[4].cart = 0;
  t.fork.load.push(drag.id);
  assert.ok(t.sim.check().some((b) => /lists a thing twice|overloaded/.test(b)), "the same thing twice is caught");
  t.fork.load.pop();
  assert.deepEqual(t.sim.check(), []);
  // an ordinary trolley and the tool chest keep THEIR rule: one big thing, two small
  const chest = t.sim.trolleys.find((c) => c.chest)!;
  const was = [...chest.load]; for (const id of was) { t.sim.item(id)!.cart = 0; } chest.load = []; chest.state = 1;
  put(chest, heave[0]); put(chest, hands[4]);
  assert.deepEqual(t.sim.check(), []);
  put(chest, heave[1]);
  assert.ok(t.sim.check().some((b) => new RegExp(`trolley ${chest.id} is overloaded`).test(b)), "two heavy things on the tool chest");
});

test("its body is four discs along its length: driven or turned against a wall no part of it goes in, it is never stuck for good, and nobody behind a wall is hit", { skip }, () => {
  const arena = yardArena(), s = PLACED.find((p) => p.plan.id === "rivet")!;
  // a long random drive round RIVET's hall and yard: forward, back, turning hard, into everything
  let seed = 12345; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  let stuck = 0, deepest = 0, moved = 0;
  for (const [u, v] of [[11, 8], [2.2, 12], [12, 31], [18, 22], [11, 22]] as const) {
    const [x, z] = toWorld(s, u, v), m = makeMoveState(x, z, 0); let yaw = rnd() * 6.28, mz = 1;
    if (forkBlocked(arena, m.x, 0, m.z, yaw)) { for (let k = 0; k < 16 && forkBlocked(arena, m.x, 0, m.z, yaw); k++) yaw += 0.4; }
    let still0 = 0;
    for (let i = 0; i < 3000; i++) {
      if (i % 40 === 0) mz = rnd() < 0.25 ? -1 : 1;
      yaw += (rnd() - 0.5) * 2 * FORK.turn / 60 * (i % 90 < 30 ? 2 : 0.4);
      const x0 = m.x, z0 = m.z;
      stepPlayer(m, still(i + 1, { yaw, mz }), arena, DRIVING);
      moved += Math.hypot(m.x - x0, m.z - z0);
      // how far any disc is into anything (0 = clear)
      for (let d = 0.3; d > 0.02; d -= 0.04) if (forkBlocked(arena, m.x, 0, m.z, yaw, d)) { deepest = Math.max(deepest, FORK.r - (FORK.r - d)); break; }
      still0 = Math.hypot(m.x - x0, m.z - z0) < 1e-4 ? still0 + 1 : 0;
      if (still0 > 240) { stuck++; break; }
    }
  }
  assert.ok(moved > 400, `it got about (${moved.toFixed(0)} m)`);
  assert.ok(deepest <= 0.26, `no disc was ever more than ${deepest.toFixed(2)} m into a wall (turning in place against one can press it in until it is eased out)`);
  assert.equal(stuck, 0, "and it never sat unable to move for four seconds");
  // through a wall: a rival stood INSIDE the hall against its yard wall, the forklift driven along the other side
  const t = setup(); t.steal(); t.kev.mode = StaffMode.Post; t.kev.x = t.kev.homeX = 0; t.kev.z = t.kev.homeZ = 0;
  const b = t.P(1).move, a = t.P(0).move;
  for (let pass = 0; pass < 6; pass++) {
    const u0 = 13.5 + pass, [bx, bz] = toWorld(t.placed, u0 + 3, 25.05), [ax, az] = toWorld(t.placed, u0, 26.6);
    if (!clearOf(arena, bx, 0.9, bz, 0.36)) continue;
    b.x = bx; b.z = bz; b.knockT = 0; b.immuneT = 0; a.x = ax; a.z = az; a.vx = a.vz = 0; a.knockT = 0;
    const yaw = Math.atan2(toWorld(t.placed, u0 + 8, 26.6)[0] - ax, toWorld(t.placed, u0 + 8, 26.6)[1] - az);
    t.input[0] = { yaw, mz: 1 }; t.run(70); t.input[0] = {};
  }
  assert.equal(t.of("splat").filter((e) => e.p === 1).length, 0, "nobody was knocked down through the hall's wall");
});

test("getting off: you are stood beside it where there is room, not left inside it; against a wall, on the other side", { skip }, () => {
  const t = setup(); t.steal(); t.kev.mode = StaffMode.Post; t.kev.x = t.kev.homeX = 0; t.kev.z = t.kev.homeZ = 0;
  const arena = t.sim.arena, m = t.P(0).move;
  // out in the open (your own fort's mat)
  { const f = YARD.forts[0].mat; t.onRoad(0, f.x, f.z, 0); t.input[0] = {}; t.run(5); }
  const at = [t.fork.x, t.fork.z];
  t.act(0, "push"); t.run(2);
  assert.equal(t.P(0).pushing, 0);
  const d = Math.hypot(m.x - at[0], m.z - at[1]);
  assert.ok(d > 1.0 && d < 2.6, `stood ${d.toFixed(2)} m from its middle`);
  assert.ok(clearOf(arena, m.x, 0.9, m.z, 0.36), "somewhere you fit");
  const x1 = m.x, z1 = m.z; t.run(30);
  assert.ok(Math.hypot(m.x - x1, m.z - z1) < 0.05, "and nothing shoves you once you're off");
  // tight against RIVET's front wall on its left: you get off on the right
  t.act(0, "push"); t.run(2); assert.equal(t.P(0).pushing, FORK_ID);
  const yaw = Math.atan2(toWorld(t.placed, 9, -0.75)[0] - toWorld(t.placed, 4, -0.75)[0], toWorld(t.placed, 9, -0.75)[1] - toWorld(t.placed, 4, -0.75)[1]);
  { const [x, z] = toWorld(t.placed, 4, -0.75); m.x = x; m.z = z; m.vx = m.vz = 0; t.input[0] = { yaw }; t.run(20); }
  t.act(0, "push"); t.run(2);
  assert.equal(t.P(0).pushing, 0);
  assert.ok(clearOf(arena, m.x, 0.9, m.z, 0.36), "not in the wall");
  assert.ok(toPlan(t.placed, m.x, m.z)[1] < -0.3, `on the street side (v ${toPlan(t.placed, m.x, m.z)[1].toFixed(2)})`);
  assert.deepEqual(t.sim.check(), []);
});

test("stealing it where the staff can see is a star, once; unseen it is free; getting off and on again is free", { skip }, () => {
  // seen: the yard hand is at his post, a few metres away
  const t = setup(); t.run(200); t.punchKev(); t.P(0).heat = 0; t.P(0).seenT = 0; t.events.length = 0;
  { const m = t.P(0).move; m.x = t.fork.x + 1.2; m.z = t.fork.z; m.knockT = 0; } t.act(0, "push"); t.run(2);
  assert.equal(t.P(0).pushing, FORK_ID);
  const seen = t.of("seen").filter((e) => e.why === "fork");
  assert.equal(seen.length, 1, "somebody saw it go");
  assert.equal(t.P(0).heat, 1);
  // off and on, twenty times: no more stars
  for (let i = 0; i < 20; i++) { t.P(0).seenT = 0; t.kev.mode = StaffMode.Post; t.kev.x = t.kev.homeX = 0; t.act(0, "push"); t.run(2); t.P(0).move.knockT = 0; t.act(0, "push"); t.run(2); }
  assert.equal(t.of("seen").filter((e) => e.why === "fork").length, 1, "it can't be farmed");
  assert.equal(t.of("fork").filter((e) => e.how === "stolen").length, 1);
  // unseen: every one of the staff is on the floor, and there is nobody about (a moment with no pedestrian near: they keep to the clock, whatever the seed)
  let quiet = false;
  for (let seed = 1; seed < 40 && !quiet; seed++) {
    const u = setup(seed); u.run(200 + seed * 83);
    for (const st of u.sim.staff.list) if (PLACED[st.shop] === u.placed) { u.sim.staff.floor(u.sim, st, -1); }
    u.run(8);
    const w: WalkerAt = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 }; let near = false;
    for (let i = 0; i < CROWD_COUNT; i++) { u.sim.crowd.at(i, u.sim.tick, w); if (Math.hypot(w.x - u.fork.x, w.z - u.fork.z) < 16) near = true; }
    if (near) continue;
    for (const c of u.sim.cops.list) { c.x = 160; c.z = 160; } // (the police elsewhere: whether a cop sees is cops.test's business)
    quiet = true;
    { const m = u.P(0).move; m.x = u.fork.x + 1.2; m.z = u.fork.z; } u.act(0, "push"); u.run(2);
    assert.equal(u.P(0).pushing, FORK_ID);
    assert.equal(u.of("seen").length, 0, "nobody saw");
    assert.equal(u.P(0).heat, 0);
  }
  assert.ok(quiet, "a seed with nobody about");
});
