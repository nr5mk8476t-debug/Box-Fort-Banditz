// RB20: BASS & DISORDER, the music shop (Blake: half the mechanic's size, "an open upstairs mezzanine area, and put
// pianos and bigger instruments up there"; the grand piano is SHOVED OFF THE EDGE; play the instruments; the big amp
// stuns; the lights go off). City map only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, type SimEvent } from "../src/sim/sim.ts";
import { StaffMode } from "../src/sim/staff.ts";
import { PLACED, MAP } from "../src/sim/scene.ts";
import { toWorld, toYaw, inShop } from "../src/sim/shops.ts";
import { BASS, MEZZ, AMP, CRUSH } from "../src/sim/shops6.ts";
import { BOLT } from "../src/sim/shops5.ts";
import { analyse } from "../src/sim/shopcheck.ts";
import { LOOT, kindOf } from "../src/sim/loot.ts";
import { ItemState } from "../src/sim/sim.ts";

const skip = MAP !== "city";
const still = (seq: number, o: object = {}) => ({ seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...o });
function setup() {
  const sim = new Sim(11), placed = PLACED.find((s) => s.plan === BASS)!, shop = PLACED.indexOf(placed);
  sim.addPlayer("A"); sim.addPlayer("B");
  const events: SimEvent[] = [];
  let seq = 0;
  const run = (ticks: number, input: (slot: number) => object = () => ({})) => { for (let i = 0; i < ticks; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, still(seq, input(p.slot))); sim.step(); events.push(...sim.drainEvents()); } };
  const put = (slot: number, u: number, v: number, y = 0) => { const m = sim.players.get(slot)!.move, [x, z] = toWorld(placed, u, v); m.x = x; m.z = z; m.y = y; m.vx = m.vy = m.vz = 0; m.knockT = 0; m.immuneT = 0; };
  const act = (slot: number, k: string, item?: number, o: object = {}) => sim.action(slot, { seq: ++seq, k, item, ...o } as never);
  const at = (slot: number) => { const m = sim.players.get(slot)!.move; return m; };
  const spot = (kind: string, n = 0) => { const all = sim.spotAt.map((s, i) => ({ s, i })).filter((x) => x.s.shop === shop && x.s.kind === kind); return all[n]; };
  const yaw = (du: number, dv: number) => toYaw(du, dv, placed);
  // (RB31.2: what stands where is rolled each morning, so the pieces these tests are about are put in their places by hand)
  const set = (u: number, v: number, id: string) => { const [x, z] = toWorld(placed, u, v), it = sim.items.filter((i) => i.state === ItemState.World).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; it.kind = kindOf(id); return it; };
  const piano = set(BASS.centre.u, BASS.centre.v, "grand_piano"); set(13.45, 3.9, "guitar");
  return { sim, placed, shop, events, run, put, act, at, spot, yaw, piano, keeper: sim.staff.list.find((s) => s.shop === shop)!, of: (t: string) => events.filter((e) => e.t === t) };
}

test("the plan: half the mechanic's floor; nothing unreachable downstairs; a mezzanine over the back half with the pianos on it", { skip }, () => {
  const r = analyse(BASS);
  assert.deepEqual(r.problems, []);
  assert.equal(BASS.W * BASS.D, (BOLT.W * BOLT.D) / 2, "half the mechanic's 448 m2");
  for (const l of [...BASS.loot, BASS.centre]) assert.ok(inShop(BASS, l.u, l.v) && LOOT[kindOf(l.item)], l.item);
  assert.equal(BASS.centre.item, "grand_piano");
  assert.equal(LOOT[kindOf("grand_piano")].carry, "drag");
  const up = BASS.fixtures.filter((f) => f.kind === "inst" && (f.y ?? 0) >= MEZZ.y);
  assert.ok(up.length >= 8, `${up.length} big instruments upstairs`);
  for (const f of up) assert.ok(f.v >= MEZZ.edge + 0.3, "nothing hangs over the edge");
  // everything upstairs stands ON the mezzanine, and the way from the top of the stairs to the piano and the gap is clear
  for (const l of BASS.loot.filter((x) => (x.y ?? 0) >= MEZZ.y)) assert.ok(l.v > MEZZ.edge, l.item);
  const clear = (u: number, v: number) => !up.some((f) => u > f.u - 0.5 && u < f.u + f.w + 0.5 && v > f.v - 0.5 && v < f.v + f.d + 0.5);
  for (let u = 1; u <= 7; u += 0.5) assert.ok(clear(u, 8.8), `the walk along the rail is blocked at u = ${u}`);
  for (let v = 8.6; v <= 10.2; v += 0.4) assert.ok(clear((MEZZ.gap[0] + MEZZ.gap[1]) / 2, v), "the way from the piano to the gap is blocked");
  assert.ok(MEZZ.gap[1] - MEZZ.gap[0] >= LOOT[kindOf("grand_piano")].size[0] + 0.6, "the piano fits through the gap in the rail");
});

test("you can walk up the stairs onto the mezzanine, and the rail stops you walking off it (except at the gap)", { skip }, () => {
  const t = setup();
  t.put(0, 0.85, 2.0);
  t.run(300, (s) => (s === 0 ? { mz: 1, yaw: t.yaw(0, 1) } : {}));
  assert.ok(Math.abs(t.at(0).y - MEZZ.y) < 0.05, `walked up to ${t.at(0).y.toFixed(2)} m`);
  // along the mezzanine, then at the rail: held
  t.put(0, 11, 9.5, MEZZ.y);
  t.run(120, (s) => (s === 0 ? { mz: 1, yaw: t.yaw(0, -1), sprint: true } : {}));
  assert.ok(Math.abs(t.at(0).y - MEZZ.y) < 0.05, "the rail holds");
  // at the gap: over you go
  t.put(0, 7.15, 9.5, MEZZ.y);
  t.run(120, (s) => (s === 0 ? { mz: 1, yaw: t.yaw(0, -1), sprint: true } : {}));
  assert.ok(t.at(0).y < 0.1, "through the gap and down");
});

test("the grand piano: picked up upstairs, heaved through the gap, it lands on the shop floor and flattens whoever is under it", { skip }, () => {
  const t = setup();
  assert.ok(Math.abs(t.piano.y - MEZZ.y) < 0.01, "it starts up on the mezzanine");
  const [px, pz] = [BASS.centre.u, BASS.centre.v];
  t.put(0, px, pz - 1.3, MEZZ.y); t.act(0, "grab", t.piano.id); t.run(60);
  assert.equal(t.sim.players.get(0)!.held, t.piano.id, "it can be picked up (a drag)");
  // B stands below the gap; A has it at the edge, end on, stands behind it and shoves (RB38.2: it isn't carried in front of you: it is on the floor, and goes over as itself)
  let landed = -1;
  for (let dv = 4.2; dv <= 7.4 && landed < 0; dv += 0.4) { // (find where it comes down, once)
    const s = setup();
    { const [x, z] = toWorld(s.placed, 7.15, 9.1); s.piano.x = x; s.piano.z = z; s.piano.yaw = s.yaw(0, -1); } s.put(0, 7.15, 10.7, MEZZ.y); s.put(1, 7.15, dv); s.act(0, "grab", s.piano.id); for (let i = 0; i < 20 && s.sim.players.get(0)!.held !== s.piano.id; i++) s.run(1); assert.equal(s.sim.players.get(0)!.held, s.piano.id);
    s.act(0, "throw", 0, { yaw: s.yaw(0, -1), pitch: 0, c: 1, at: 0 }); s.run(150);
    assert.equal(s.piano.state, ItemState.World);
    assert.ok(s.piano.y < 0.2, `it ends on the shop floor (y ${s.piano.y.toFixed(2)})`);
    if (s.of("splat").some((e) => e.t === "splat" && e.p === 1 && e.car === -3)) { landed = dv; assert.ok(s.events.some((e) => e.t === "thud" && e.kind === kindOf("grand_piano")), "and it lands with a crash"); }
  }
  assert.ok(landed > 0, "somebody standing where it comes down is flattened");
  // dropped from your hands on the ordinary floor, it flattens nobody
  const g = setup();
  g.piano.x = toWorld(g.placed, 6, 5)[0]; g.piano.z = toWorld(g.placed, 6, 5)[1]; g.piano.y = 0; g.piano.homeY = 0;
  g.put(0, 6, 3.8); g.act(0, "grab", g.piano.id); g.run(60); g.put(1, 6, 1.6); g.run(2);
  g.act(0, "throw", 0, { yaw: g.yaw(0, -1), pitch: 0, c: 1, at: 0 }); g.run(120);
  assert.equal(g.of("splat").length, 0, "a heave across the floor isn't a falling piano");
  assert.ok(CRUSH.speed >= 4.5);
});

test("a thing put down upstairs stays upstairs", { skip }, () => {
  const t = setup();
  t.put(0, BASS.centre.u, BASS.centre.v - 1.3, MEZZ.y); t.act(0, "grab", t.piano.id); t.run(60);
  t.put(0, 4, 10.5, MEZZ.y); t.run(2); t.act(0, "drop"); t.run(120);
  assert.ok(Math.abs(t.piano.y - MEZZ.y) < 0.06, `put down at ${t.piano.y.toFixed(2)} m`);
});

test("THE BIG AMP: a whine, then everyone in front of it goes over (not whoever turned it up, not anyone upstairs); then it needs a rest", { skip }, () => {
  const t = setup(), amp = t.spot("amp");
  const s = BASS.spots!.find((x) => x.kind === "amp")!;
  const fl = Math.hypot(s.face![0], s.face![1]), fu = s.face![0] / fl, fv = s.face![1] / fl, ahead = (d: number): [number, number] => [s.u + fu * d, s.v + fv * d];
  t.put(0, s.u, s.v); t.put(1, ...ahead(5));
  // the keeper is brought in front of it too
  const [kx, kz] = toWorld(t.placed, ...ahead(3)); t.keeper.x = kx; t.keeper.z = kz;
  t.act(0, "spot", amp.i); t.run(2);
  assert.equal(t.of("amp").length, 1);
  assert.equal(t.at(1).knockT, 0, "not yet: the whine first");
  t.run(Math.round(AMP.warn * 60) + 2);
  assert.ok(t.at(1).knockT > 0, "the blast floors whoever is in front");
  assert.equal(t.at(0).knockT, 0, "but not the one with their hand on the dial");
  assert.equal(t.keeper.mode, StaffMode.Down, "and the bored rocker goes over");
  assert.deepEqual((t.of("blast")[0] as { hit: number[] }).hit, [1]);
  // again at once: nothing
  t.run(60); t.act(0, "spot", amp.i); t.run(5);
  assert.equal(t.of("amp").length, 1, "it needs a rest");
  t.run(Math.round(AMP.again * 60)); { const a = t.sim.players.get(0)!; a.jailT = 0; a.heat = 0; } t.put(0, s.u, s.v); // (that racket gets you nicked if you hang about: not what this is about)
  // B is upstairs this time, and behind the amp's back is safe
  t.put(1, 7, 12, MEZZ.y); t.act(0, "spot", amp.i); t.run(Math.round(AMP.warn * 60) + 4);
  assert.equal(t.of("amp").length, 2);
  assert.equal(t.at(1).knockT, 0, "the mezzanine is out of it");
  // from across the shop you can't reach the dial
  const far = setup(); far.put(0, 10, 10); far.act(0, "spot", amp.i); far.run(5);
  assert.equal(far.of("amp").length, 0);
});

test("the lights: off, the keeper misses a theft he'd have seen with them on; instruments play", { skip }, () => {
  const steal = (dark: boolean) => {
    const t = setup(), sw = t.spot("lights"), s = BASS.spots!.find((x) => x.kind === "lights")!;
    if (dark) { t.put(0, s.u, s.v); t.act(0, "spot", sw.i); t.run(50); assert.equal(t.sim.dark[t.shop], true); }
    // a guitar off the guitar wall: in the keeper's view, about 11 m from him
    const g = t.sim.items.find((it) => it.kind === kindOf("guitar") && Math.hypot(it.x - toWorld(t.placed, 13.45, 3.9)[0], it.z - toWorld(t.placed, 13.45, 3.9)[1]) < 0.9)!;
    t.put(0, 12.5, 4.4); t.act(0, "grab", g.id); t.run(60);
    assert.equal(t.sim.players.get(0)!.held, g.id);
    return t.of("spotted").length;
  };
  assert.equal(steal(false), 1, "lights on: he sees it");
  assert.equal(steal(true), 0, "lights off: he doesn't");
  const t = setup(), d = t.spot("play"), s = BASS.spots!.find((x) => x.kind === "play")!;
  t.put(0, s.u, s.v); t.act(0, "spot", d.i); t.act(0, "spot", d.i); t.run(3);
  assert.equal(t.of("play").length, 1, "one go at a time");
  t.sim.dark[t.shop] = false;
});

test("RB21 the front: two display windows either side of the door, glass to the eye and a wall to the feet; the big amp faces the room", { skip }, () => {
  const d = BASS.doors[0], wins = BASS.windows!;
  assert.equal(wins.length, 2);
  for (const w of wins) { assert.ok(w.at + w.w / 2 < d.at - d.w / 2 - 0.3 || w.at - w.w / 2 > d.at + d.w / 2 + 0.3, "a window clear of the door"); assert.ok(w.at - w.w / 2 > 0.5 && w.at + w.w / 2 < BASS.W - 0.5, "solid wall at each end"); assert.ok(w.sill >= 0.5 && w.head <= 2.9); }
  const t = setup();
  for (const w of wins) { // run at each window from the pavement: you stay outside
    t.put(0, w.at, -2.5); t.run(120, (s) => (s === 0 ? { mz: 1, yaw: t.yaw(0, 1), sprint: true } : {}));
    const m = t.at(0), [, z0] = toWorld(t.placed, w.at, -0.3), [, z1] = toWorld(t.placed, w.at, 0.2);
    assert.ok(Math.abs(m.z - z0) < Math.abs(m.z - z1) + 0.6 && t.sim.staff.shopAt(m.x, m.z, 0) !== t.shop, "the window is solid");
  }
  // and in at the door you get past the window displays into the shop
  t.put(0, d.at, -2.5); t.run(150, (s) => (s === 0 ? { mz: 1, yaw: t.yaw(0, 1) } : {}));
  assert.equal(t.sim.staff.shopAt(t.at(0).x, t.at(0).z, 0), t.shop, "the door lets you in");
  // nothing tall stands between the door and the counter (you see the till from the way in)
  for (const f of BASS.fixtures) if (!f.y && f.kind !== "step" && f.v + f.d > 1 && f.v < 11.5 && f.u < 8.6 && f.u + f.w > 5.4) assert.ok(f.h <= 1.3, `a ${f.kind} ${f.h} m tall is in the way`);
});
