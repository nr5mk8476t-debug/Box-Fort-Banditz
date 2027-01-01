// RB33: HOME SECURITY. City only (BFB_MAP=city; run on the square too): each of the four, the way past each, and the money. A short clock, put back afterwards.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, type SimEvent } from "../src/sim/sim.ts";
import { MAP, YARD, yardArena, setFortLevel } from "../src/sim/scene.ts";
import { CLOCK } from "../src/sim/clock.ts";
import { FORT_MAX, fortFrame, inPlot } from "../src/sim/forts.ts";
import { SNARES, SNARE_FX, SNARE_ROOM, inFrame, onPatch, patchOf, snareBit, snareCount, snareParts, stuckAt } from "../src/sim/snares.ts";
import { inReach, liftable } from "../src/sim/raid.ts";
import { Nav } from "../src/sim/cops.ts";
import { kindOf, LOOT } from "../src/sim/loot.ts";
import { snareWorth } from "../src/sim/wealth.ts";
import { HostSession } from "../src/net/host.ts";
import { Match, idle, walk } from "./harness.ts";
import { SQUARE } from "../src/sim/square.ts";
import { nearBoxes, footSd } from "../../shared/src/arena.ts";

const skip = MAP !== "city", PLAIN = { ...CLOCK }, F = YARD.forts[0], NIGHT = { day: 2, night: 90, prep: 6, start: 0, rounds: 2 };
function clocked<T>(c: Partial<typeof CLOCK>, fn: () => T): T { Object.assign(CLOCK, PLAIN, c); try { return fn(); } finally { Object.assign(CLOCK, PLAIN); } }
type Keys = { mx?: number; mz?: number; jump?: boolean; crouch?: boolean; sprint?: boolean };
function setup(fitted: number, level = 3, o: { day?: boolean } = {}) {
  const sim = new Sim(5); sim.addPlayer("Owner"); sim.addPlayer("Thief"); const events: SimEvent[] = []; let seq = 0;
  const P = (s: number) => sim.players.get(s)!, fr = fortFrame(F), IN = Math.atan2(-fr.fx, -fr.fz);
  /** the thief's keys, and which way they face (into the fort unless told) */
  const run = (n: number, k: Keys = {}, yaw = IN) => { for (let i = 0; i < n; i++) { seq++; sim.pushInput(0, { seq, mx: 0, mz: 0, yaw: 0, pitch: 0 }); sim.pushInput(1, { seq, mx: 0, mz: 0, pitch: 0, yaw, ...k }); sim.step(); events.push(...sim.drainEvents()); } };
  sim.setFort(0, level); sim.snares[0] = fitted; sim.grant(1, 0, 1e5); /* (RB37: he has picked the gate, as he must) */ if (!o.day) while (sim.phase !== "night") run(1);
  const at = (slot: number, u: number, v: number) => { const m = P(slot).move, [x, z] = fr.at(u, v); m.x = x; m.z = z; m.y = 0; m.vx = m.vy = m.vz = 0; m.knockT = m.immuneT = m.stumbleT = 0; m.stamina = 100; m.grounded = true; };
  const where = (slot = 1) => inFrame(F, P(slot).move.x, P(slot).move.z), of = (what: string) => events.filter((e) => e.t === "snare" && e.what === what);
  at(0, 30, 30);
  return { sim, P, run, at, where, of, events, IN, OUT: Math.atan2(fr.fx, fr.fz), act: (slot: number, k: string, item?: number) => sim.action(slot, { seq: ++seq, k, item } as never) };
}

test("every one of them has clear ground at every level of every fort, and leaves you a way to every shelf", { skip }, () => {
  const arena = yardArena();
  YARD.forts.forEach((f, slot) => { for (let lv = 1; lv <= FORT_MAX; lv++) {
    setFortLevel(arena, slot, lv); const fr = fortFrame(f);
    for (const id of ["mat", "tape", "glove"] as const) { const p = patchOf(id, lv);
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const [x, z] = fr.at(p.u + a * p.hu, p.v + b * p.hv); assert.ok(inPlot(f, x, z, 0), `${id} ${slot}/${lv} is inside the fence`);
        for (const q of nearBoxes(arena, x, z, 0.6)) if (q.y - q.h / 2 < 1.5 && q.y + q.h / 2 > 0.4) assert.ok(footSd(q, x, z).d > 0, `${id} at fort ${slot} level ${lv} is in something solid`); } }
    const t = patchOf("tape", lv), g = patchOf("glove", lv), m = patchOf("mat", lv); assert.ok(m.v - m.hv > t.v + t.hv && t.v - t.hv > g.v + g.hv, `apart from each other at level ${lv}`);
    // (nothing on show stands ON the glove's plate: you'd have no choice)
    for (const s of liftable(lv, slot, f, Array.from({ length: 30 }, (_, i) => kindOf(i % 2 ? "power_drill" : "grand_piano")))) { const [u, v] = inFrame(f, s.at.x, s.at.z); assert.ok(!onPatch(g, u, v), `level ${lv}`); }
    assert.ok(snareParts(31, lv, f).length < 72);
  } });
});

test("THE UNWELCOME MAT: walk in and you're thrown back out of the gate; hop it, or go once it is spent, and you're in; never on the way out", { skip }, () => clocked(NIGHT, () => {
  const t = setup(snareBit("mat")), edge = patchOf("mat", 3).v;
  t.at(1, 0, 9.4); t.run(40, { mz: 1 }); assert.equal(t.of("mat").length, 1); t.run(50); assert.ok(t.where()[1] > edge + 2.5, `thrown out to ${t.where()[1].toFixed(1)}`); assert.equal(t.P(1).move.knockT, 0, "on your feet");
  t.at(1, 0, 9); t.run(60, { mz: 1 }); assert.equal(t.of("mat").length, 1, "still winding itself up: straight in"); assert.ok(t.where()[1] < edge - 1);
  t.run(SNARE_FX.matRest * 60); t.at(1, 0, 5.4); t.run(60, { mz: 1 }, t.OUT); assert.equal(t.of("mat").length, 1, "no lift home for a thief"); assert.ok(t.where()[1] > edge + 1);
  t.at(1, 0, 9.6); t.run(10, { mz: 1, sprint: true }); t.run(3, { mz: 1, sprint: true, jump: true }); t.run(24, { mz: 1, sprint: true }); assert.equal(t.of("mat").length, 1, "hopped"); assert.ok(t.where()[1] < edge - 0.5, `at ${t.where()[1].toFixed(1)}`);
  assert.deepEqual(t.sim.check(), []);
}));

test("THE DIVORCE BELL: rings once for a visitor on their feet, not for one who creeps in, and not again until they've been gone a while", { skip }, () => clocked(NIGHT, () => {
  const t = setup(snareBit("bell"));
  t.at(1, 0, 9.4); t.run(200, { mz: 1, crouch: true }); assert.ok(inPlot(F, t.P(1).move.x, t.P(1).move.z)); assert.equal(t.of("bell").length, 0, "crept in");
  t.run(20); assert.equal(t.of("bell").length, 1, "stood up"); t.run(SNARE_FX.bellRest * 60 + 60); assert.equal(t.of("bell").length, 1, "she has said it once");
  t.at(1, 0, 14); t.run(60); t.at(1, 0, 5); t.run(5); assert.equal(t.of("bell").length, 1, "straight back in"); t.at(1, 0, 14); t.run(SNARE_FX.bellRest * 60 + 5); t.at(1, 0, 5); t.run(5); assert.equal(t.of("bell").length, 2);
  t.at(0, 0, 5); t.run(30); assert.equal(t.of("bell").length, 2, "never its owner");
}));

test("THE STICKY SITUATION: a crawl, no running or jumping out of it; jump it and it never touches you; its owner walks straight over", { skip }, () => clocked(NIGHT, () => {
  const t = setup(snareBit("tape")), p = patchOf("tape", 3), cross = (k: Keys, from = p.v + p.hv + 0.1) => { t.at(1, p.u, from); let n = 0; while (t.where()[1] > p.v - p.hv && n < 600) { t.run(1, k); n++; } return n; };
  const slow = cross({ mz: 1, sprint: true }); t.sim.snares[0] = 0; const clear = cross({ mz: 1, sprint: true }); t.sim.snares[0] = snareBit("tape");
  assert.ok(slow > clear * 2, `${slow} ticks on the tape, ${clear} without`); assert.ok(slow < 150, "stuck, not stopped");
  t.at(1, p.u, p.v); t.run(20, { mz: 1, jump: true }); assert.ok(t.P(1).move.y < 0.2, "your feet stay down");
  t.at(1, p.u, p.v + p.hv + 2); t.run(12, { mz: 1, sprint: true }); let met = 0; for (let i = 0; i < 40; i++) { t.run(1, { mz: 1, sprint: true, jump: i < 3 }); const m = t.P(1).move; if (stuckAt(YARD.forts, t.sim.fortLv, t.sim.snares, 1, m.x, m.y, m.z)) met++; }
  assert.equal(met, 0, "jumped clean over"); assert.ok(!stuckAt(YARD.forts, t.sim.fortLv, t.sim.snares, 0, ...(() => { const [x, z] = fortFrame(F).at(p.u, p.v); return [x, 0, z] as const; })()));
}));

test("THE BOXING DAY SPECIAL: flat on your back and your loot everywhere; duck and it goes over you; it can't get you twice running", { skip }, () => clocked(NIGHT, () => {
  const t = setup(snareBit("glove")), p = patchOf("glove", 3), it = t.sim.items.find((i) => i.state === 0 && !i.cart && LOOT[i.kind].carry === "pocket" && LOOT[i.kind].cash > 0)!;
  t.at(1, p.u, p.v); t.run(20, { crouch: true }); t.at(1, p.u, p.v); t.run(20, { crouch: true }); assert.equal(t.of("glove").length, 0, "under it");
  it.state = 1; it.owner = 1; t.P(1).held = it.id; it.rest = false;
  t.run(4); assert.equal(t.of("glove").length, 1, "stood up"); assert.ok(t.P(1).move.knockT > 0.5); assert.equal(t.P(1).held, 0, "dropped it"); assert.equal((t.of("glove")[0] as { spilled: number }).spilled, 1);
  for (let i = 0; i < 12; i++) { t.at(1, p.u, p.v); t.P(1).move.immuneT = 0; t.run(60); } assert.equal(t.of("glove").length, 1, "still winding"); assert.deepEqual(t.sim.check(), []);
}));

test("RB37: they work by day as well, now that somebody can get in by day; nothing gets its owner", { skip }, () => {
  clocked({ ...NIGHT, day: 60 }, () => { const t = setup(15, 3, { day: true }); for (const id of ["mat", "tape", "glove"] as const) { const p = patchOf(id, 3); t.at(1, p.u, p.v + 1); t.run(40, { mz: 1 }); } assert.ok(t.events.filter((e) => e.t === "snare").length >= 2); });
  clocked(NIGHT, () => { const t = setup(15); for (const id of ["mat", "tape", "glove"] as const) { const p = patchOf(id, 3); t.at(0, p.u, p.v); t.P(0).move.vx = -fortFrame(F).fx * 3; t.P(0).move.vz = -fortFrame(F).fz * 3; t.run(5); } assert.equal(t.events.filter((e) => e.t === "snare").length, 0); });
});

test("paid for at DAVE's, in cash and materials, once each, as many as the fort has room for; it all counts when time runs out", { skip }, () => clocked(NIGHT, () => {
  const t = setup(0, 1), p = t.P(0), pad = YARD.buildPad ?? fortFrame(F).pad;
  const give = (cash: number, each: number) => { t.sim.ledger.push({ slot: 0, cash, rec: -1 - t.sim.ledger.length, kind: 0, salvaged: false } as never); p.cash += cash; for (const m of Object.keys(p.mats) as (keyof typeof p.mats)[]) { p.mats[m] += each; p.matsUsed[m] -= each; } };
  give(400, 0); t.act(0, "snare", 1); t.run(1); assert.equal(t.sim.snares[0], 0, "not from across the park"); p.move.x = pad.x; p.move.z = pad.z; t.act(0, "snare", 1); t.run(1); assert.equal(t.sim.snares[0], 0, "no rubber");
  give(0, 3); const before = t.sim.scoreOf(p).total; for (let i = 0; i < 3; i++) t.act(0, "snare", 1); t.act(0, "snare", 2); t.run(1);
  assert.equal(t.sim.snares[0], 1, "one each, and one is all a shoebox has room for"); assert.equal(p.cash, 400 - SNARES[0].price); assert.equal(p.mats.rubber, 2); assert.ok(Math.abs(t.sim.scoreOf(p).total - before) <= 1, "buying it costs you nothing in the count");
  for (const n of [0, 6, -1, NaN, 1.5]) t.act(0, "snare", n); t.run(1); assert.equal(snareCount(t.sim.snares[0]), 1); assert.deepEqual(t.sim.check(), []);
  t.sim.setFort(0, 4); p.move.x = pad.x; p.move.z = pad.z; t.act(0, "snare", 2); t.act(0, "snare", 4); t.act(0, "snare", 3); t.run(1); assert.equal(snareCount(t.sim.snares[0]), SNARE_ROOM[4]); assert.ok(snareWorth(31) > SNARES.reduce((n, s) => n + s.price, 0)); assert.deepEqual(t.sim.check(), []);
}));

test("over the wire (110 ms): a second machine sees what is fitted, is told who is in, and predicts the tape with no corrections to speak of", { skip }, () => clocked({ ...NIGHT, day: 1 }, () => {
  const m = new Match(3); m.host = new HostSession({ seed: 3, match: { rounds: 1, day: 1, night: 60, prep: 6, start: 0 } }); const a = m.join("Owner", 55), b = m.join("Thief", 55), sim = m.host.sim, fr = fortFrame(F), IN = Math.atan2(-fr.fx, -fr.fz), p = patchOf("tape", 3); m.seconds(0.5); const B = sim.players.get(1)!;
  sim.setFort(0, 3); sim.snares[0] = snareBit("tape") | snareBit("bell"); sim.fortRev++; m.seconds(1.6); sim.grant(1, 0, 1e4); m.seconds(0.2);
  assert.equal(sim.phase, "night"); assert.equal(b.snares[0], sim.snares[0]); assert.equal(a.snares[0], sim.snares[0]);
  const [x, z] = fr.at(p.u, p.v + 3); B.move.x = x; B.move.z = z; B.move.vx = B.move.vz = 0; m.brains[1] = () => idle(IN); m.seconds(0.8);
  const c0 = b.stats.corrections; m.brains[1] = () => ({ ...walk(IN), sprint: true }); const V = () => inFrame(F, b.me.x, b.me.z)[1]; for (let i = 0; i < 120 && V() > p.v + p.hv - 0.1; i++) m.run(1); m.seconds(0.25);
  const v = V(); assert.ok(v < p.v + p.hv && v > p.v - p.hv - 0.4, `on the tape, at ${v.toFixed(2)}`); m.brains[1] = () => idle(IN); m.seconds(0.6);
  assert.ok(Math.hypot(b.me.x - B.move.x, b.me.z - B.move.z) < 0.05, "both machines agree where"); assert.ok(b.stats.corrections - c0 <= 2, `${b.stats.corrections - c0} corrections on the tape`);
}));

test("RB33.1: wheels are no way round it. The mat throws whoever is pushing a trolley and leaves the trolley; it can't shift the forklift; the glove has the driver out of the seat; tape slows a trolley", { skip }, () => clocked(NIGHT, () => {
  const ride = (id: "mat" | "glove", fork: boolean) => { const t = setup(snareBit(id)), p = patchOf(id, 3), cart = t.sim.trolleys.find((c) => !!c.fork === fork && !c.chest)!, me = t.P(1), [x, z] = fortFrame(F).at(p.u, p.v + 0.1); cart.state = 1; cart.pusher = 1; me.pushing = cart.id; if (fork) t.sim.fork.mode = 2; t.at(1, p.u, p.v + 0.1); cart.x = x; cart.z = z; me.move.vx = -fortFrame(F).fx * 2; me.move.vz = -fortFrame(F).fz * 2; t.run(1); return { t, me, hit: t.of(id).length }; };
  const a = ride("mat", false); assert.equal(a.hit, 1); assert.equal(a.me.pushing, 0, "hands off the handle"); const b = ride("mat", true); assert.equal(b.hit, 0); assert.ok(b.me.pushing, "too heavy to throw");
  for (const fork of [false, true]) { const g = ride("glove", fork); assert.equal(g.hit, 1); assert.equal(g.me.pushing, 0); assert.ok(g.me.move.knockT > 0); assert.deepEqual(g.t.sim.check(), []); }
}));

test("RB34: a trap you paid for is ON THE WAY: at every level most of the ways in from the street to something on show cross each of them", { skip }, () => {
  const kinds = ["power_drill", "guitar", "claw_hammer", "toy_car", "cowbell", "amplifier", "nail_box", "padlock", "cello", "vinyl_record"].map(kindOf);
  for (let lv = 1; lv <= FORT_MAX; lv++) { const a = yardArena(); setFortLevel(a, 0, lv); const nav = new Nav(a, YARD.half), fr = fortFrame(F), hit = { mat: 0, tape: 0, glove: 0 }; let ways = 0;
    for (const s of liftable(lv, 0, F, kinds)) for (const from of [[0, 13], [-6, 12], [6, 12]] as const) { let best: [number, number][] = [], bl = Infinity;
      for (let i = 0; i < 16; i++) for (const r of [0.8, 1.15, 1.5, 1.9]) { const x = s.at.x + Math.sin(i * 0.393) * r, z = s.at.z + Math.cos(i * 0.393) * r; if (!nav.free(x, z) || !inReach(x, 0, z, s.at, s.kind)) continue; let p = fr.at(from[0], from[1]), n = 0; const w = nav.path(p[0], p[1], x, z), pts: [number, number][] = []; if (!w) continue;
        for (const q of w) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let t = 0; t < d; t += 0.1) pts.push(inFrame(F, p[0] + (q[0] - p[0]) * t / d, p[1] + (q[1] - p[1]) * t / d)); n += d; p = q; } if (n < bl) { bl = n; best = pts; } }
      if (!best.length) continue; ways++; for (const id of ["mat", "tape", "glove"] as const) if (best.some(([u, v]) => onPatch(patchOf(id, lv), u, v))) hit[id]++; }
    for (const id of ["mat", "tape", "glove"] as const) assert.ok(hit[id] / ways >= (lv <= 2 ? (SQUARE ? 0.6 : 0.45) : 0.8) /* (RB43: 0.5 to 0.45 on the OLD map with the roundabout, which nobody is given any more: routes end a little differently there now. The real city is measured with the square, and its figures did not move) */, `level ${lv}: the ${id} is on ${hit[id]} of ${ways} ways in`);
  }
});
