// RB18: RIVET HARDWARE, the first shop that isn't one box (Blake: a hardware warehouse with "an outside lumber yard",
// a forklift that is a hazard, a keeper inside and a yard hand outside). City map only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, forkliftWorld, type SimEvent } from "../src/sim/sim.ts";
import { StaffMode } from "../src/sim/staff.ts";
import { PLACED, MAP, YARD_PARTS } from "../src/sim/scene.ts";
import { toWorld, toPlan, inShop, inYard, perimeter, floorRects, solids } from "../src/sim/shops.ts";
import { RIVET, FORKLIFT, forkliftAt } from "../src/sim/shops4.ts";
import { analyse, makeGrid, cellOf, BODY } from "../src/sim/shopcheck.ts";
import { kindOf } from "../src/sim/loot.ts";
import { encodeSnapshot, decodeSnapshot } from "../src/net/codec.ts";

const skip = MAP !== "city";
const still = (seq: number, o: object = {}) => ({ seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...o });
function setup() {
  const sim = new Sim(7), placed = PLACED.find((s) => s.plan === RIVET)!;
  sim.addPlayer("A"); sim.addPlayer("B");
  const events: SimEvent[] = [];
  let seq = 0;
  const run = (ticks: number) => { for (let i = 0; i < ticks; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, still(seq)); sim.step(); events.push(...sim.drainEvents()); } };
  const put = (slot: number, u: number, v: number) => { const m = sim.players.get(slot)!.move, [x, z] = toWorld(placed, u, v); m.x = x; m.z = z; m.vx = m.vz = 0; };
  const take = (slot: number, item: string, yard: boolean) => {
    const rep = analyse(RIVET), l = [...rep.loot, rep.centre].find((r) => r.spot.item === item && inYard(RIVET, r.spot.u, r.spot.v) === yard)!;
    const [x, z] = toWorld(placed, l.spot.u, l.spot.v), it = sim.items.filter((i) => i.state === ItemState.World).sort((a, b) => Math.hypot(a.homeX - x, a.homeZ - z) - Math.hypot(b.homeX - x, b.homeZ - z))[0]; it.kind = kindOf(item); it.x = x; it.z = z; // (RB31.2: the place is rolled each morning)
    put(slot, l.stand![0], l.stand![1]);
    sim.action(slot, { seq: ++seq, k: "grab", item: it.id });
    run(30);
    return it;
  };
  const staff = sim.staff.list.filter((s) => PLACED[s.shop] === placed);
  return { sim, placed, events, run, put, take, keeper: staff.find((s) => !s.yard)!, hand: staff.find((s) => s.yard)!, of: (t: string) => events.filter((e) => e.t === t) };
}

test("the plan: a bay, a hall and a yard with no gaps in the walls; everything can be reached and carried out; three ways out", { skip }, () => {
  const r = analyse(RIVET);
  assert.deepEqual(r.problems, []);
  assert.equal(RIVET.doors.length, 3);
  for (const e of r.exits) assert.ok(e.route.ok && e.route.width >= 2, `${e.door.name}: ${e.route.width.toFixed(1)} m`);
  const rects = floorRects(RIVET), indoors = rects.filter((q) => !q.yard).reduce((a, q) => a + q.w * q.d, 0), yard = rects.filter((q) => q.yard).reduce((a, q) => a + q.w * q.d, 0);
  assert.ok(indoors > 300, `the hall and bay are ${indoors.toFixed(0)} m2: half as big again as an ordinary shop (224 m2)`);
  assert.ok(yard > 180, `the yard is ${yard.toFixed(0)} m2`);
  // the outline is closed: from the floor, the only ways to the outside are the three doors
  const g = makeGrid(RIVET), seen = new Uint8Array(g.w * g.h), q = [cellOf(g, 17.8, 5)];
  seen[q[0]] = 1;
  let leaks = 0;
  while (q.length) { const k = q.pop()!, i = k % g.w, j = Math.floor(k / g.w), u = g.u0 + (i + 0.5) * 0.1, v = g.v0 + (j + 0.5) * 0.1;
    if (!inShop(RIVET, u, v) && !RIVET.doors.some((d) => (d.side === "front" ? Math.hypot(u - d.at, v) : Math.hypot(u, v - d.at)) < d.w / 2 + 2.6)) leaks++;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= g.w || nj >= g.h) continue; const nk = nj * g.w + ni; if (!seen[nk] && g.clear[nk] >= BODY) { seen[nk] = 1; q.push(nk); } } }
  assert.equal(leaks, 0, "nowhere to walk out but the doors");
  assert.ok(perimeter(RIVET).some((f) => f.kind === "fence") && perimeter(RIVET).some((f) => f.kind === "wall"), "walls round the building, a fence round the yard");
  for (const l of [...RIVET.loot, RIVET.centre]) assert.ok(inShop(RIVET, l.u, l.v), `${l.item} is on the shop's own floor`);
});

test("its site: it stands clear of its two neighbours and of every other building; the streets round it are untouched", { skip }, () => {
  const placed = PLACED.find((s) => s.plan === RIVET)!;
  assert.equal(placed.turn, 3, "its roller door faces the avenue (east)");
  const others = YARD_PARTS.filter((p) => p.solid && p.tag !== "rivet" && p.shape === "prism" && p.h > 2.5);
  const inPoly = (poly: number[][], x: number, z: number) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  let bad = 0;
  for (let u = 0.4; u < RIVET.W; u += 0.8) for (let v = 0.4; v < RIVET.D; v += 0.8) {
    if (!inShop(RIVET, u, v)) continue;
    const [x, z] = toWorld(placed, u, v);
    const hit = others.find((p) => p.poly && inPoly(p.poly as number[][], x, z));
    if (hit) { bad++; if (process.env.SHOW) console.log(u.toFixed(1), v.toFixed(1), x.toFixed(1), z.toFixed(1), hit.h, JSON.stringify(hit.poly)); }
  }
  assert.equal(bad, 0, "no other building stands on its floor");
  const [u, v] = toPlan(placed, -12, -55);
  assert.ok(inShop(RIVET, u, v), "RB19.1: the corner BELL DELI and LAST STOP VIDEO stood on is its own now");
  assert.equal(RIVET.cuts?.length, 1, "one rectangle, but for the corner stepped back from the roundabout");
});

test("the forklift: it keeps to the yard's lane, clear of the stacks; stand in its way and you are knocked flat; stand aside and you aren't", { skip }, () => {
  const fx = solids(RIVET);
  for (let t = 0; t < 60 * 60; t += 6) { const f = forkliftAt(t);
    assert.ok(inYard(RIVET, f.u, f.v, -1.2), "in the yard");
    for (const s of fx) assert.ok(f.u < s.u - 0.3 || f.u > s.u + s.w + 0.3 || f.v < s.v - 0.3 || f.v > s.v + s.d + 0.3, `clear of the ${s.kind} at (${s.u}, ${s.v})`); }
  const t = setup(), at = forkliftWorld(0)!;
  assert.ok(at, "the city has one");
  // (stand a few metres along the leg it is about to drive)
  const a = FORKLIFT.loop[0], b = FORKLIFT.loop[1];
  t.put(0, a[0] + (b[0] - a[0]) * 0.6, a[1] + (b[1] - a[1]) * 0.6);
  t.put(1, 2.2, 30.5); // (by the gate, out of the lane)
  t.run(60 * 4);
  const splats = t.of("splat") as Extract<SimEvent, { t: "splat" }>[];
  assert.deepEqual(splats.map((e) => [e.p, e.car]), [[0, -1]], "it got the one in the lane, once");
  assert.ok(t.sim.players.get(1)!.move.knockT <= 0, "and not the one who stood aside");
});

test("two keepers, a half each: the yard hand chases a thief in the yard and stops at the hall; the keeper indoors never comes out for it", { skip }, () => {
  const t = setup();
  assert.ok(t.keeper && t.hand, "a keeper at the trade counter and a hand in the yard");
  const [hu, hv] = toPlan(t.placed, t.hand.homeX, t.hand.homeZ), [ku, kv] = toPlan(t.placed, t.keeper.homeX, t.keeper.homeZ);
  assert.ok(inYard(RIVET, hu, hv) && !inYard(RIVET, ku, kv));
  const it = t.take(0, "lumber_stack", true);
  assert.equal(t.sim.players.get(0)!.held, it.id);
  const sp = t.of("spotted")[0] as Extract<SimEvent, { t: "spotted" }>;
  assert.ok(sp, "the yard hand saw it");
  assert.deepEqual([sp.how, sp.staff], ["call", t.hand.id]); /* (RB43: RIVET is a medium shop now: he rings the police about a whole stack of lumber, and comes after you as well) */
  assert.equal(t.hand.mode, StaffMode.Chase);
  assert.equal(t.keeper.mode, StaffMode.Post, "the keeper stays at his counter");
  // step through the roller door into the hall: the hand gives up at the line
  t.put(0, 11, 22);
  t.run(60 * 2);
  assert.notEqual(t.hand.mode, StaffMode.Chase, "he doesn't follow you indoors");
  const [u, v] = toPlan(t.placed, t.hand.x, t.hand.z);
  assert.ok(inYard(RIVET, u, v, 0.5), "and never left the yard");
  t.run(60 * 20);
  assert.equal(t.hand.mode, StaffMode.Post);
});

test("more than 255 things in a match still cross the wire: item ids and what you hold are two bytes", { skip }, () => {
  const sim = new Sim(3); sim.addPlayer("A");
  const last = sim.items[sim.items.length - 1];
  // Exercise the packet boundary independently of the current store count.
  while (sim.items.length < 256) sim.items.push({ ...last, id: sim.items.length });
  const big = { ...last, id: 300 }; sim.items.push(big); sim.players.get(0)!.held = 300;
  const snap = decodeSnapshot(encodeSnapshot(sim, 0, true))!;
  assert.equal(snap.items.length, sim.items.length);
  assert.ok(snap.items.some((i) => i.id === 300));
  assert.equal(snap.players[0].held, 300);
});
