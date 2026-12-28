// RB23.1: THE SIX FORT LEVELS, built (Blake: "Build the forts"). His answers: pay cash at your fort to level up;
// banking counts anywhere inside your fence; the gate is always open; everyone starts at level 1; ONE fence, on the
// plot's own line, upgraded with the fort; a room you walk into from level 3. Runs on the city (BFB_MAP=city).
import { kindOf } from "../src/sim/loot.ts";
import { SQUARE } from "../src/sim/square.ts";
import { partsWorth } from "../src/sim/wealth.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, sightBlocked, clearOf, type SimEvent } from "../src/sim/sim.ts";
import { MAP, YARD, yardArena, setFortLevel } from "../src/sim/scene.ts";
import { fortBuild, fortFrame, inPlot, stashLayout, shelfSized, FORT_MAX, FORT_NAMES, PLOT, FORT_SIZE, FORT_BACK } from "../src/sim/forts.ts";
import { FORT, MATCH } from "../src/sim/tune.ts";
import { Nav } from "../src/sim/cops.ts";
import { CLOCK } from "../src/sim/clock.ts";
import { LOOT } from "../src/sim/loot.ts";
import { footSd } from "../../shared/src/arena.ts";
import { Match } from "./harness.ts";

const skip = MAP === "city" ? false : "the city map only";
const still = (seq: number, o: object = {}) => ({ seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...o });
const PLAIN = { ...CLOCK };
function clocked<T>(c: Partial<typeof CLOCK>, fn: () => T): T { Object.assign(CLOCK, PLAIN, c); try { return fn(); } finally { Object.assign(CLOCK, PLAIN); } }
function setup() {
  const sim = new Sim(9); sim.addPlayer("Ann"); sim.addPlayer("Bob");
  const events: SimEvent[] = []; let seq = 0; const input: Record<number, object> = {};
  const run = (ticks: number) => { for (let i = 0; i < ticks; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, still(seq, input[p.slot] ?? {})); sim.step(); events.push(...sim.drainEvents()); } };
  const P = (s: number) => sim.players.get(s)!;
  const act = (slot: number, k: string, item?: number) => sim.action(slot, { seq: ++seq, k, item } as never);
  const put = (slot: number, x: number, z: number) => { const m = P(slot).move; m.x = x; m.z = z; m.y = 0; m.vx = m.vz = 0; };
  return { sim, events, run, P, act, put, input, of: <T extends SimEvent["t"]>(t: T) => events.filter((e) => e.t === t) as Extract<SimEvent, { t: T }>[] };
}

test("six levels, each bigger than the last, with names; every one of them fits its plot", { skip }, () => {
  assert.equal(FORT_NAMES.length, FORT_MAX + 1); assert.equal(FORT.cost.length, FORT_MAX);
  for (let lv = 2; lv < FORT_MAX; lv++) assert.ok(FORT.cost[lv] > FORT.cost[lv - 1], "each level costs more");
  for (let slot = 0; slot < 4; slot++) {
    let last = 0;
    for (let lv = 1; lv <= FORT_MAX; lv++) {
      const b = fortBuild(lv, slot, YARD.forts[slot]);
      assert.ok(b.parts.length > 20, `level ${lv} is drawn`);
      assert.ok(b.parts.length < 1010, /* (RB37: 900 before the fence and gateway were part of the fort; 24,000 triangles at level 6 then, 30,500 now) */ `level ${lv} is ${b.parts.length} parts: keep it cheap`);
      assert.ok(b.solids.length >= last || lv <= 2, `level ${lv} has at least as much that is solid`);
      last = b.solids.length;
      // every solid thing stands on its own plot (the fence is ON its edge)
      for (const s of b.solids) assert.ok(inPlot(YARD.forts[slot], s.x, s.z, -1.2), `level ${lv}: a solid at ${s.x.toFixed(1)}, ${s.z.toFixed(1)} is off the plot`);
    }
    assert.ok(fortBuild(1, slot, YARD.forts[slot]).solids.filter((s) => !s.poly).length <= 4, "the first box, its lid, and the pile: nothing else to walk into (RB37: the box is level 1's own now, the fence is every level's)");
  }
});

test("all four forts are the same fort, turned: as many parts and solids at every level", { skip }, () => {
  for (let lv = 1; lv <= FORT_MAX; lv++) {
    const n = [0, 1, 2, 3].map((s) => fortBuild(lv, s, YARD.forts[s]).solids.length);
    assert.deepEqual(n, [n[0], n[0], n[0], n[0]], `level ${lv}`);
  }
});

test("at every level you can walk in at the gate, reach the UPGRADES board, and (from level 3) walk through the door into the room", { skip }, () => {
  for (let slot = 0; slot < 4; slot++) for (let lv = 1; lv <= FORT_MAX; lv++) {
    const arena = yardArena(); setFortLevel(arena, slot, lv);
    const nav = new Nav(arena, YARD.half), fr = fortFrame(YARD.forts[slot]);
    const [ox, oz] = fr.at(0, 10.5); // outside the gate, toward the market
    assert.ok(nav.free(fr.yard.x, fr.yard.z), `level ${lv}: the front yard is clear`);
    assert.ok(nav.free(fr.pad.x, fr.pad.z), `level ${lv}: you can stand at the board`);
    assert.ok(nav.path(ox, oz, fr.pad.x, fr.pad.z), `fort ${slot} level ${lv}: from the market to the board`);
    if (lv >= 3) {
      // inside the room, just behind the doorway
      const b = fortBuild(lv, slot, YARD.forts[slot]), walls = b.solids.filter((s) => s.h > 2.3);
      assert.ok(walls.length >= 5, "walls");
      const vo = FORT_BACK[lv], D = FORT_SIZE[lv][1];
      const [ix, iz] = fr.at(0, vo + D / 2 - 1.2);
      assert.ok(nav.free(ix, iz), `level ${lv}: room to stand inside the door`);
      assert.ok(nav.path(ox, oz, ix, iz), `fort ${slot} level ${lv}: from the market, through the gate and the door, into the room`);
      // and NOT through the back wall
      const [bx, bz] = fr.at(0, vo - D / 2 - 1.0);
      assert.ok(!nav.clearLine(ix, iz, bx, bz), `level ${lv}: the back wall is in the way`);
    }
  }
});

test("a wall is a wall: at level 1 you walk across the plot, at level 4 the tin wall stops you and the doorway lets you in", { skip }, () => {
  const { sim, run, P, put, input } = setup(), fr = fortFrame(YARD.forts[0]);
  const walkTo = (x: number, z: number, secs: number) => { const m = P(0).move; for (let i = 0; i < secs * 60; i++) { input[0] = Math.hypot(x - m.x, z - m.z) > 0.3 ? { mz: 1, yaw: Math.atan2(x - m.x, z - m.z) } : {}; run(1); } input[0] = {}; };
  const side = fr.at(-9, 2.6), far = fr.at(9, 2.6);
  put(0, side[0], side[1]); walkTo(far[0], far[1], 4);
  { const m = P(0).move, u = (m.x - YARD.forts[0].x) * fr.rx + (m.z - YARD.forts[0].z) * fr.rz; assert.ok(u > 2, `level 1: nothing in the way (u = ${u.toFixed(2)})`); }
  sim.setFort(0, 4);
  put(0, side[0], side[1]); walkTo(far[0], far[1], 4);
  { const m = P(0).move, u = (m.x - YARD.forts[0].x) * fr.rx + (m.z - YARD.forts[0].z) * fr.rz; assert.ok(u < -5 + 0.5, `level 4: stopped at the side wall (u = ${u.toFixed(2)})`); }
  // in by the door: from the front yard straight back
  put(0, fr.yard.x, fr.yard.z); const door = fr.at(0, 2.9), inside = fr.at(2.2, 2.4); walkTo(door[0], door[1], 2.5); walkTo(inside[0], inside[1], 2);
  assert.ok(Math.hypot(P(0).move.x - inside[0], P(0).move.z - inside[1]) < 1.2, "through the doorway into the room");
});

test("E at your board: it costs cash, takes two seconds of hammering, and what you paid still counts toward your worth", { skip }, () => {
  const pay = (n: number) => YARD.buildPad ?? fortFrame(YARD.forts[n]).pad; // (RB28: on the square you pay DODGY DAVE, whoever you are)
  const { sim, run, P, put, act, of } = setup(), fr = fortFrame(YARD.forts[0]);
  put(0, pay(0).x, pay(0).z); for (const n of [0, 1]) for (const m of ["wood", "metal", "electronics", "fabric", "rubber", "luxury"] as const) { P(n).mats[m] += 50; P(n).matsUsed[m] -= 50; } // (RB30: a fort takes materials too: test/wealth.test.ts)
  act(0, "fortUp"); run(2);
  assert.equal(of("fort").length, 0, "no money, no fort");
  P(0).cash = 1000;
  const worth = sim.scoreOf(P(0)).total;
  put(0, fr.yard.x + 6, fr.yard.z); act(0, "fortUp"); run(2);
  assert.equal(of("fort").length, 0, "not from across the yard");
  put(0, pay(0).x, pay(0).z); act(0, "fortUp"); run(2);
  assert.equal(of("fort").length, 1); assert.equal(of("fort")[0].to, 2); assert.equal(P(0).cash, 1000 - FORT.cost[1]);
  act(0, "fortUp"); run(2);
  assert.equal(of("fort").length, 1, "one job at a time"); assert.equal(sim.fortLv[0], 1, "not built yet");
  run(Math.round(FORT.build * 60) + 2);
  assert.equal(sim.fortLv[0], 2); assert.deepEqual(of("fortup").map((e) => [e.slot, e.level]), [[0, 2]]);
  const went = FORT.cost[1] + partsWorth(1); assert.equal(sim.scoreOf(P(0)).fort, Math.round(went * FORT.worth)); assert.ok(Math.abs(sim.scoreOf(P(0)).total - (worth + went * (FORT.worth - 1))) <= 1, "(RB30) a fort counts for half as much again as went into it");
  // Bob can't build Ann's fort, and can build his own
  P(1).cash = 5000;
  if (!YARD.buildPad) { put(1, pay(0).x, pay(0).z); act(1, "fortUp"); run(2); assert.equal(of("fort").length, 1, "only at your OWN board"); }
  put(1, pay(1).x, pay(1).z); act(1, "fortUp"); run(Math.round(FORT.build * 60) + 4);
  assert.equal(sim.fortLv[1], 2); assert.equal(sim.fortLv[0], 2);
  // all the way up
  P(0).cash = 99999; put(0, pay(0).x, pay(0).z); ["power_drill", "angle_grinder", "table_saw", "cement_mixer", "copper_boiler"].forEach((id, k) => P(0).bank.push({ id: 7000 + k, kind: kindOf(id), serial: 7000 + k })); // (RB37: the things Dave wants whole)
  for (let lv = 2; lv < FORT_MAX; lv++) { act(0, "fortUp"); run(Math.round(FORT.build * 60) + 4); assert.equal(sim.fortLv[0], lv + 1); assert.ok(YARD.buildPad || Math.hypot(P(0).move.x - fr.pad.x, P(0).move.z - fr.pad.z) < 1.6, `level ${lv + 1} did not move its builder off the board`); }
  const cash = P(0).cash; act(0, "fortUp"); run(200);
  assert.equal(P(0).cash, cash, "nothing above the mansion"); assert.equal(sim.fortLv[0], FORT_MAX);
});

test("nobody and nothing is left inside a wall when a fort is built up", { skip }, () => {
  const { sim, run, P, put } = setup(), f = YARD.forts[0], fr = fortFrame(f);
  const wallAt = fr.at(-5, 2.0); // where level 4's side wall will stand
  put(1, wallAt[0], wallAt[1]);
  const it = sim.items.find((i) => i.state === ItemState.World && LOOT[i.kind].carry === "drag")!;
  it.x = wallAt[0]; it.z = wallAt[1]; it.y = 0; it.rest = true; it.cart = 0;
  sim.setFort(0, 4); run(2);
  const m = P(1).move, wall = (x: number, z: number) => sim.arena.boxes.some((b) => !b.off && b.h > 2 && footSd(b, x, z).d < 0.3);
  assert.ok(!wall(m.x, m.z), "the player is clear of the walls"); assert.ok(inPlot(f, m.x, m.z, 0), "and still on the plot");
  assert.ok(!wall(it.x, it.z) || Math.hypot(it.x - wallAt[0], it.z - wallAt[1]) > 0.5, "and so is the loot");
  assert.deepEqual(sim.check(), []);
});

test("in a match your loot banks anywhere inside your own fence, and nowhere in someone else's", { skip }, () => {
  clocked({ day: 40, night: 6, prep: 4, start: 1, rounds: 1 }, () => {
    const { sim, run, P, put, of } = setup(), fr = fortFrame(YARD.forts[0]), fb = fortFrame(YARD.forts[1]);
    for (let i = 0; i < 400 && sim.phase !== "day"; i++) run(1);
    const give = (slot: number, n: number) => { const it = sim.items.filter((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket" && LOOT[i.kind].shop !== "street" && LOOT[i.kind].cash > 0)[n]; it.state = ItemState.Held; it.owner = slot; it.rest = false; P(slot).held = it.id; P(slot).invRev++; return it; };
    give(0, 0); give(1, 1);
    put(0, fr.pad.x, fr.pad.z); // by the board: well off the old mat
    put(1, fr.yard.x, fr.yard.z); // Bob, in ANN's yard
    run(Math.round(MATCH.bank * 60) + 30);
    assert.equal(P(0).bank.length, 1, "banked from the front yard"); assert.equal(P(1).bank.length, 0, "not in a rival's fort");
    put(1, fb.yard.x, fb.yard.z); run(Math.round(MATCH.bank * 60) + 30);
    assert.equal(P(1).bank.length, 1); assert.equal(of("bank").length, 2);
  });
});

test("sight and reach go by a wall's real outline: across the yard is clear, through the tin fence is not", { skip }, () => {
  const arena = yardArena(), fr = fortFrame(YARD.forts[0]); setFortLevel(arena, 0, 4);
  assert.equal(sightBlocked(arena, fr.yard.x, 1.5, fr.yard.z, fr.pad.x, 0.3, fr.pad.z), false, "from the front yard to the board");
  const [sx, sz] = fr.at(-8, 5), [tx, tz] = fr.at(-7, 2); // down the side of the house, outside it
  assert.equal(sightBlocked(arena, sx, 1.5, sz, tx, 0.3, tz), false, "along the side of the house (inside the square round its slanted walls)");
  assert.ok(clearOf(arena, tx, 0.5, tz, 0.4), "and a trolley fits there");
  const [ox, oz] = fr.at(4, 10.5);
  assert.equal(sightBlocked(arena, ox, 1.6, oz, fr.pad.x, 1.3, fr.pad.z), true, "the tin fence is 1.8 m: no reaching over it");
  const a1 = yardArena();
  if (SQUARE) assert.equal(sightBlocked(a1, ox, 1.6, oz, fr.pad.x, 1.3, fr.pad.z), true, "RB37: on the square every level's fence is over head height"); else
  assert.equal(sightBlocked(a1, ox, 1.6, oz, fr.pad.x, 1.3, fr.pad.z), false, "the scrap fence is waist high: you can reach over it");
  assert.equal(sightBlocked(a1, ox, 1.6, oz, fr.pad.x, 0.2, fr.pad.z), true, "but not through it to something on the ground behind it");
});

test("the host says the level and every player's own walls follow", { skip }, () => {
  const m = new Match(3); const a = m.join("Ann"), b = m.join("Bob"); m.seconds(1);
  assert.deepEqual(a.forts, [1, 1, 1, 1]);
  m.host.sim.setFort(1, 5); m.seconds(1.2);
  assert.deepEqual(a.forts, [1, 5, 1, 1]); assert.deepEqual(b.forts, [1, 5, 1, 1]);
  // a machine with its own copy of the map ends up with the same walls as the host
  const mine = yardArena(); setFortLevel(mine, 1, 5);
  const on = (ar: { boxes: { off?: boolean }[] }) => ar.boxes.map((x, i) => (x.off ? -1 : i)).filter((i) => i >= 0).length;
  assert.equal(on(mine), on(m.host.sim.arena)); assert.equal(mine.boxes.length, m.host.sim.arena.boxes.length);
  assert.deepEqual(m.problems, []);
  assert.ok(PLOT.r1 > PLOT.r0);
});

// ---- RB23.2: THE STASH ON DISPLAY (Blake: real models on shelves; overflow into crates; everyone sees it)
test("a bigger fort shows more: places on shelves and floor grow with every level, and all of them are on the plot", { skip }, () => {
  for (let slot = 0; slot < 4; slot++) {
    let last = 0;
    for (let lv = 1; lv <= FORT_MAX; lv++) {
      const s = fortBuild(lv, slot, YARD.forts[slot]).slots;
      assert.ok(s.small.length > last, `level ${lv} has more shelf room than level ${lv - 1} (${s.small.length} against ${last})`);
      last = s.small.length;
      assert.ok(s.big.length >= 2 && s.crates.length === 8, `level ${lv}: floor places and a crate stack`);
      for (const p of [...s.small, ...s.big, ...s.crates]) assert.ok(inPlot(YARD.forts[slot], p.x, p.z, 0.3), `level ${lv}: a place at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} is off the plot`);
      // no two things in the same place
      const seen = new Set([...s.small, ...s.big, ...s.crates].map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`));
      assert.equal(seen.size, s.small.length + s.big.length + s.crates.length, `level ${lv}: every place is its own`);
    }
  }
});

test("the dearest things get the room; shelf-sized on shelves, big things on the floor; the rest is crates, and nothing is lost count of", { skip }, () => {
  const f = YARD.forts[0], small = LOOT.map((_k, i) => i).filter((i) => shelfSized(i) && LOOT[i].cash > 0), big = LOOT.map((_k, i) => i).filter((i) => !shelfSized(i) && LOOT[i].cash > 0);
  assert.ok(small.length > 20 && big.length > 10, "the loot table has both sorts");
  const s1 = fortBuild(1, 0, f).slots;
  // more than level 1 can show
  const kinds = [...small.slice(0, 10), ...big.slice(0, 5)], lay = stashLayout(1, 0, f, kinds);
  assert.equal(lay.shown.length + lay.over, kinds.length);
  assert.equal(lay.shown.filter((d) => shelfSized(d.kind)).length, s1.small.length); assert.equal(lay.shown.filter((d) => !shelfSized(d.kind)).length, s1.big.length);
  assert.equal(lay.over, 10 - s1.small.length + 5 - s1.big.length); assert.equal(lay.crates.length, Math.min(8, Math.ceil(lay.over / 2)));
  const shownSmall = lay.shown.filter((d) => shelfSized(d.kind)).map((d) => LOOT[d.kind].cash), hidden = small.slice(0, 10).map((k) => LOOT[k].cash).sort((a, b) => b - a).slice(s1.small.length);
  assert.ok(Math.min(...shownSmall) >= Math.max(...hidden), "what is hidden in crates is worth no more than what is shown");
  // the same stash in a mansion: all of it out, no crates
  const top = stashLayout(6, 0, f, kinds);
  assert.equal(top.over, 0); assert.equal(top.crates.length, 0); assert.equal(top.shown.length, kinds.length);
  // the same on every machine, whatever order the records come in
  assert.deepEqual(stashLayout(3, 0, f, [...kinds].reverse()).shown.map((d) => d.kind), stashLayout(3, 0, f, kinds).shown.map((d) => d.kind));
  assert.deepEqual(stashLayout(4, 0, f, []), { shown: [], crates: [], over: 0 });
});

test("everyone is told what is in everyone's fort, when it changes", { skip }, () => {
  const m = new Match(4); const a = m.join("Ann"), b = m.join("Bob"); m.seconds(1);
  const sim = m.host.sim, ann = sim.players.get(0)!;
  assert.deepEqual(b.stash[0] ?? [], []);
  ann.bank.push({ id: 1, kind: 5, serial: 0 }, { id: 2, kind: 9, serial: 0 }); sim.stashRev++; m.seconds(0.5);
  assert.deepEqual(b.stash[0], [5, 9]); assert.deepEqual(a.stash[0], [5, 9]); assert.deepEqual(b.stash[1], []);
  const rev = b.stashRev; m.seconds(2);
  assert.equal(b.stashRev, rev, "not sent again while nothing changes (but for the five-second repeat)");
});
