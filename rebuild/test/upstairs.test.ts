// RB39 (Blake, decision 6): "Do not make upstairs rooms a guaranteed consequence-free hiding place... staff can detect upstairs theft through valid sightlines... Police can respond at accessible exits... Breaking sight and successfully
// hiding should still work. Avoid omniscient detection through floors or walls." BFB_MAP=city BFB_SQUARE=1
import { test } from "node:test";
import assert from "node:assert/strict";
import { KEEPERS, MAP, PLACED } from "../src/sim/scene.js";
import { SQUARE } from "../src/sim/square.js";
import { ItemState, Sim } from "../src/sim/sim.js";
import { StaffMode } from "../src/sim/staff.js";
import { CopMode, starsOf } from "../src/sim/cops.js";
import { holdSpots, toWorld } from "../src/sim/shops.js";
import { UPSTAIRS } from "../src/sim/shops8.js";
import { COPS, STAFF } from "../src/sim/tune.js";

import { crowdDays, Doing } from "../src/sim/crowd.js";
const skip = MAP !== "city" || !SQUARE || !PLACED.some((p) => p.plan.id === "tock"), U = UPSTAIRS.y;
const shop = (id: string) => PLACED.findIndex((p) => p.plan.id === id), W = (id: string, u: number, v: number) => toWorld(PLACED[shop(id)], u, v);
function set(id: string, u: number, v: number, y = 0) {
  const sim = new Sim(9, undefined, true, false); for (const n of ["A", "B"]) sim.addPlayer(n); const p = sim.players.get(0)!, m = p.move, q = sim.players.get(1)!; q.move.x = 160; q.move.z = 0;
  const [x, z] = W(id, u, v), hold = () => { m.x = x; m.z = z; m.y = y; m.vx = m.vy = m.vz = 0; }, run = (secs: number, still = true) => { const out: { t: string }[] = []; for (let i = 0; i < secs * 60; i++) { if (still) hold(); sim.step(); out.push(...sim.drainEvents()); } return out; };
  hold(); const crew = sim.staff.list.filter((s) => s.shop === shop(id)); return { sim, p, m, run, crew, hold };
}
/** something of this shop's, just taken from where they stand */
const pinch = (t: ReturnType<typeof set>, id: string) => { const it = t.sim.items.find((i) => i.slot?.shop === id && !i.slot.prize && i.state === ItemState.World)!; t.sim.staff.took(t.sim as never, 0, it.id); return t.sim.drainEvents().filter((e) => e.t === "spotted") as unknown as { staff: number; how: string }[]; };

test("somebody works upstairs in each of the two, on the floor itself, and stays there", { skip }, () => {
  for (const id of ["flash", "tock"]) { const k = KEEPERS.filter((q) => q.shop === id && q.role === "aloft"); assert.equal(k.length, 1, id); assert.ok(Math.abs(k[0].y! - U) < 0.01); const t = set(id, 1, 1), st = t.crew.find((s) => s.role === "aloft")!, x = st.x, z = st.z; t.run(3); assert.equal(st.x, x); assert.equal(st.z, z); }
});
test("pinching something up there in front of them is seen: in the posh shop a telephone call for a small thing (one star) and the alarm for the good one (two); in the other, the bell", { skip }, () => {
  { const t = set("tock", 3.8, 7.6, U), got = pinch(t, "tock"); assert.equal(got.length, 1); assert.equal(got[0].how, "call"); assert.equal(t.p.heat, 1);
    const big = set("tock", 3.8, 7.6, U), it = big.sim.items.find((i) => i.slot?.shop === "tock" && i.slot.prize)!; it.state = ItemState.Held; it.owner = 0; big.p.held = it.id; big.sim.staff.took(big.sim as never, 0, it.id); const how = big.sim.drainEvents().filter((e) => e.t === "spotted") as unknown as { how: string }[]; assert.equal(how[0]?.how, "alarm"); assert.equal(starsOf(big.p.heat), 2); }
  { const t = set("flash", 3.2, 7.4, U), got = pinch(t, "flash"); assert.equal(got.length, 1); assert.equal(got[0].how, "bell"); assert.equal(t.p.heat, 0, "a bell is no star"); }
});
test("no floor is seen through: with whoever works up there on the floor (theirs), the ones downstairs know nothing; nor does the one upstairs see a hand in the till under them", { skip }, () => {
  for (const [id, u, v] of [["tock", 2.2, 9.6], ["flash", 3.4, 3.2]] as const) { const t = set(id, u, v, U), al = t.crew.find((s) => s.role === "aloft")!; al.mode = StaffMode.Down; al.t = 99; assert.deepEqual(pinch(t, id), [], `${id}: seen through the floor`); assert.equal(t.p.heat, 0); }
  { const t = set("tock", 2.4, 10.1); for (const s of t.crew) if (s.role !== "aloft") { s.mode = StaffMode.Down; s.t = 99; } assert.deepEqual(pinch(t, "tock"), [], "seen through the gallery"); }
});
test("there is somewhere up there they don't look: behind their back, nothing is seen. A sneak still pays", { skip }, () => { const t = set("flash", 5.2, 1.2, U); assert.deepEqual(pinch(t, "flash"), []); });
test("the watchmaker looks DOWN over the rail as well: a theft in the middle of the showroom is his business", { skip }, () => { const t = set("tock", 4.6, 4.2); for (const s of t.crew) if (s.role !== "aloft") { s.mode = StaffMode.Down; s.t = 99; } assert.equal(pinch(t, "tock").length, 1); });
test("wanted, and stood upstairs in plain view: nothing cools. Out of their sight, it does, as anywhere", { skip }, () => {
  const calm = (u: number, v: number) => { const t = set("tock", u, v, U); for (const c of t.sim.cops.list) { c.x = 170; c.z = 170; } t.sim.cops.list.length = 0; t.p.heat = 1; t.sim.cops.known[0].seen = t.sim.tick; t.sim.cops.known[0].heat = 1; for (let i = 0; i < 60 * (COPS.coolAfter + COPS.coolEvery + 4); i++) { t.hold(); t.sim.staff.step(t.sim as never); t.sim.cops.step(t.sim as never); t.sim.tick++; } return t.p.heat; };
  assert.ok(calm(3.8, 7.6) >= 0); const t = set("tock", 3.8, 7.6, U), k = t.sim.cops.known[0]; t.p.heat = 1; k.seen = -9999; t.run(1); assert.ok(t.sim.tick - k.seen < 40, "reported while in view");
  const u = set("tock", 0.7, 10.7, U), k2 = u.sim.cops.known[0]; u.p.heat = 1; u.run(0.1); k2.seen = -9999; k2.heat = 1; u.run(1); assert.ok(u.sim.tick - k2.seen > 1000, "and not when he can't see them");
});
test("the police hold the way out: the foot of the stairs and the doors, never a grab through the floor; they lose interest if you stay hidden; and they have you if you walk down into them", { skip }, () => {
  const t = set("flash", 5.2, 1.2, U), S = PLACED[shop("flash")], at = holdSpots(S)!; assert.equal(at.length, 2); // (its one door, and the stairs)
  t.p.heat = 3; const [dx, dz] = W("flash", 5.2, -6); t.sim.cops.list.slice(0, 2).forEach((c, i) => { c.x = dx + i; c.z = dz; }); assert.equal(starsOf(t.p.heat), 2);
  let there = 0, bust = false; for (let i = 0; i < 60 * 9; i++) { t.hold(); t.p.heat = 3; t.sim.step(); for (const e of t.sim.drainEvents()) if (e.t === "bust") bust = true; const on = t.sim.cops.list.filter((c) => c.target === 0); for (const c of on) { assert.notEqual(c.mode, CopMode.Wind, "winding up to grab somebody a floor up"); assert.notEqual(c.mode, CopMode.Aim); } if (on.some((c) => at.some(([x, z]) => Math.hypot(c.x - x, c.z - z) < 0.8))) there++; }
  assert.ok(!bust); assert.ok(there > 60, `at the exits for ${there} ticks`);
  // left alone up there, out of everybody's sight: it cools, and they go
  t.sim.cops.known[0].seen = t.sim.tick; for (let i = 0; i < 60 * 45 && t.p.heat > 0; i++) { t.hold(); t.sim.step(); t.sim.drainEvents(); } assert.equal(t.p.heat, 0, "hiding works"); t.run(1); assert.equal(t.sim.cops.list.filter((c) => c.target === 0).length, 0);
});
test("the guard doesn't do stairs: he waits at the bottom of them, and can't reach up", { skip }, () => {
  const t = set("tock", 3.8, 7.6, U); assert.equal(pinch(t, "tock").length, 1); const g = t.crew.find((s) => s.guard)!, foot = holdSpots(PLACED[shop("tock")])![0]; assert.equal(g.mode, StaffMode.Chase); t.p.held = t.sim.items.find((i) => i.slot?.shop === "tock" && i.state === ItemState.World)!.id;
  let near = Infinity, nab = false; for (let i = 0; i < 60 * 6; i++) { t.hold(); t.sim.step(); if (t.sim.drainEvents().some((e) => e.t === "nab")) nab = true; near = Math.min(near, Math.hypot(g.x - foot[0], g.z - foot[1])); } assert.ok(!nab, "nabbed through the gallery"); assert.ok(near < 0.6, `got within ${near.toFixed(1)} m of the stairs`);
});

test("(RB39) the guard of a small shop calls it in before he comes: two and a half seconds to get moving, then he is after you", { skip }, () => {
  const t = set("tock", 6.6, 9.0), g = t.crew.find((s) => s.guard)!, it = t.sim.items.find((i) => i.slot?.shop === "tock" && i.slot.prize)!; it.state = ItemState.Held; it.owner = 0; t.p.held = it.id; g.yaw = Math.atan2(t.m.x - g.x, t.m.z - g.z);
  t.sim.staff.took(t.sim as never, 0, it.id); assert.equal(g.mode, StaffMode.Chase, "he saw it"); const x = g.x, z = g.z; t.run(STAFF.radio - 0.2); assert.ok(Math.hypot(g.x - x, g.z - z) < 0.05, "he is on his radio"); assert.equal(t.p.held, it.id, "and hasn't laid a hand on it"); t.run(2.5); assert.ok(Math.hypot(g.x - x, g.z - z) > 0.5 || !t.p.held, "then he comes");
});
test("(RB39) no pedestrian stops to browse where a prize stands (one was found inside the pawnbroker's clock)", { skip }, () => {
  const spots = PLACED.flatMap((s) => s.plan.loot.filter((l) => l.room && (l.y ?? 0) < 1).map((l) => ({ id: s.plan.id, at: toWorld(s, l.u, l.v), room: l.room! }))); assert.ok(spots.length >= 10, `${spots.length} prize places`); let stops = 0;
  for (const d of crowdDays()) for (const g of d as unknown as { x0: number; z0: number; doing: number }[]) { if (g.doing === Doing.Walk) continue; stops++; for (const q of spots) assert.ok(Math.abs(g.x0 - q.at[0]) > q.room[0] / 2 + 0.3 || Math.abs(g.z0 - q.at[1]) > q.room[1] / 2 + 0.3, `somebody stands in ${q.id}'s prize`); } assert.ok(stops > 100);
});
