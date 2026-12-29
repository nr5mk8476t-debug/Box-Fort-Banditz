// RB39, the review of RB38.2 (brief 4.5): UPSTAIRS. RB38.2's route test walked every prize home from the ground floor and left out the ones on the music shop's mezzanine ("those come down over the edge": said, not tested).
// Before any more shops get an upstairs, this walks every one of them down both ways, and checks the other things a floor above another can get wrong. City with the square: BFB_MAP=city BFB_SQUARE=1.
//   What it found: over the edge, everything comes down clean. Down the STAIRS, whatever is too wide to turn onto them is let go of there, and it then stood across three steps with part of itself inside the ones above
//   (`stepBig` only knew flat ground and sheer drops). It bumps on down to the bottom now. That test fails on RB38.2.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOT } from "../src/sim/loot.js";
import { facing, pool, slotOf } from "../src/sim/stockroll.js";
import { footClear, hauled } from "../src/sim/haul.js";
import { LOOT_SPAWNS, MAP, PLACED } from "../src/sim/scene.js";
import { SQUARE } from "../src/sim/square.js";
import { ItemState, Sim, type SimItem } from "../src/sim/sim.js";
import { toWorld } from "../src/sim/shops.js";
import { MEZZ } from "../src/sim/shops6.js";

const skip = MAP !== "city" || !SQUARE;
const shop = PLACED.find((s) => s.plan.id === "bass")!;
const all = skip ? [] : LOOT_SPAWNS.filter((l) => slotOf(l)?.prize && l.y >= 2), ups = all.filter((l) => l.shop === "bass"), W = (u: number, v: number) => toWorld(shop, u, v) as [number, number];
const GAP = (MEZZ.gap[0] + MEZZ.gap[1]) / 2, FOOT = MEZZ.edge - MEZZ.steps * MEZZ.run;
function quiet(seed: number): Sim { const sim = new Sim(seed, undefined, true, false); for (const n of ["A", "B", "C", "D"]) sim.addPlayer(n); for (const c of sim.cops.list) { c.x = 170; c.z = 170; } (sim.staff as unknown as { step(): void }).step = () => {}; (sim.cops as unknown as { step(): void }).step = () => {}; sim.step(); return sim; }
const idle = (seq: number, yaw: number, mz = 0, jump = false) => ({ seq, mx: 0, mz, yaw, pitch: 0, sprint: false, jump, crouch: false, dodge: false });
const clear = (sim: Sim, it: SimItem, pad = -0.03) => footClear(sim.arena, it.kind, it.x, Math.max(0, it.y), it.z, it.yaw, pad);
/** a thing of this kind standing in that upstairs place, and a bandit beside it with a hand on it */
function start(l: (typeof ups)[number], k: number) {
  const sim = quiet(3), it = sim.items.find((q) => q.slot?.prize && q.state === ItemState.World)!, p = sim.players.get(0)!, m = p.move;
  it.kind = k; it.x = l.x; it.y = l.y; it.z = l.z; it.yaw = facing(slotOf(l)!, k)!; it.rest = true; it.homeX = 999;
  let seq = p.ackSeq, act = p.actSeq;
  const step = (yaw: number, mz = 0, jump = false) => { sim.pushInput(0, idle(++seq, yaw, mz, jump)); sim.step(); sim.drainEvents(); };
  /** stand somewhere beside it, on its own floor, and take hold */
  const grab = (): boolean => { for (const r of [1.3, 1.6, 1.0, 1.9]) for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; m.x = it.x + Math.sin(a) * r; m.z = it.z + Math.cos(a) * r; m.y = it.y; m.vx = m.vz = m.vy = 0; sim.action(0, { seq: ++act, k: "grab", item: it.id } as never); for (let n = 0; n < 4; n++) step(m.yaw); if (p.held === it.id) return true; } return false; };
  /** walk these points; stops when there, or when hold of it is lost. Says whether any of it was ever in anything on the way */
  const walk = (route: [number, number][], secs = 25): { clean: boolean; there: boolean } => { let ri = 0, clean = true;
    for (let t = 0; t < 60 * secs; t++) { while (ri < route.length - 1 && Math.hypot(route[ri][0] - m.x, route[ri][1] - m.z) < 0.5) ri++;
      const there = ri === route.length - 1 && Math.hypot(route[ri][0] - m.x, route[ri][1] - m.z) < 0.4; step(Math.atan2(route[ri][0] - m.x, route[ri][1] - m.z), there ? 0 : 1);
      if (it.state !== ItemState.Gone && !clear(sim, it)) clean = false; if (there && (p.held === it.id || it.rest)) return { clean, there: true }; if (p.held !== it.id && it.rest) return { clean, there: false }; }
    return { clean, there: false }; };
  const settle = () => { for (let t = 0; t < 60 * 8 && !(it.rest && p.held !== it.id); t++) step(m.yaw); };
  return { sim, it, p, m, step, grab, walk, settle };
}

test("there ARE prize places upstairs, and whatever one rolls stands clear ON the mezzanine", { skip }, () => {
  assert.ok(ups.length >= 3, `${ups.length} upstairs`);
  for (const l of ups) { assert.ok(Math.abs(l.y - MEZZ.y) < 0.02); for (const k of pool(slotOf(l)!).flat()) { assert.ok(hauled(k)); const t = start(l, k); assert.ok(clear(t.sim, t.it, 0), `${LOOT[k].id} stands in something up there`); } }
});
test("over the edge at the gap in the rail: everything from every upstairs place comes down, never in anything, and stands on the shop floor for anybody", { skip }, () => {
  for (const l of ups) for (const k of pool(slotOf(l)!).flat()) {
    const t = start(l, k), id = LOOT[k].id; assert.ok(t.grab(), `${id}: took hold of it upstairs`);
    // (among the pianos it may catch once on the way to the gap, as anywhere: you take hold again. Twice is too often.)
    let r = t.walk([W(GAP, MEZZ.edge + 1.6), W(GAP, MEZZ.edge - 0.2), W(GAP, MEZZ.edge - 3)]), snags = 0; t.settle();
    while (t.it.y > 1 && snags < 2) { snags++; assert.ok(t.grab(), `${id}: took hold again`); const again = t.walk([W(GAP, MEZZ.edge + 1.6), W(GAP, MEZZ.edge - 0.2), W(GAP, MEZZ.edge - 3)]); r = { clean: r.clean && again.clean, there: again.there }; t.settle(); }
    assert.ok(snags <= 1, `${id} caught ${snags} times on the way to the gap`);
    assert.ok(r.clean, `${id} was in something on its way down`);
    assert.ok(t.it.rest && t.it.y < 0.05, `${id} ended at ${t.it.y.toFixed(2)} m`); assert.ok(clear(t.sim, t.it, 0), `${id} landed in something`);
    assert.ok(t.m.y < 0.05, "and so did you"); for (let n = 0; n < 200 && t.m.knockT > 0; n++) t.step(t.m.yaw);
    assert.ok(t.grab(), `${id} can be taken hold of again downstairs`);
  }
});
test("down the stairs: what fits comes down in your hands; what doesn't is let go of, and ends up standing LEVEL somewhere you can get at it (not across three steps, inside two of them)", { skip }, () => {
  let carried = 0, slid = 0, stayed = 0;
  for (const l of ups) for (const k of pool(slotOf(l)!).flat()) {
    const t = start(l, k), id = LOOT[k].id; assert.ok(t.grab(), id);
    t.walk([W(MEZZ.wide / 2, MEZZ.edge + 1.2), W(MEZZ.wide / 2, FOOT - 1.5), W(4, 1.5)]);
    if (t.p.held === t.it.id) { carried++; assert.ok(t.it.y < 0.05 && t.m.y < 0.05, `${id} came down with you`); assert.ok(clear(t.sim, t.it), `${id} is in something at the bottom`); continue; }
    t.settle();
    assert.ok(t.it.rest, `${id} never came to rest`); assert.ok(clear(t.sim, t.it, 0), `${id} is left in something at ${t.it.x.toFixed(2)}, ${t.it.y.toFixed(2)}, ${t.it.z.toFixed(2)}`);
    const onFloor = t.it.y < 0.3, onMezz = Math.abs(t.it.y - MEZZ.y) < 0.05; assert.ok(onFloor || onMezz, `${id} is left on the stairs, ${t.it.y.toFixed(2)} m up`); // (the bottom step counts as the bottom)
    if (onFloor) slid++; else stayed++;
    assert.ok(t.grab(), `${id} can be taken hold of where it ended up`);
  }
  assert.ok(carried >= 4, `${carried} came down held`); assert.ok(slid + stayed >= 2, "and the wide ones were tried");
});
test("up the stairs with something from downstairs: it climbs with you, a step at a time", { skip }, () => {
  const l = ups[0], k = pool(slotOf(l)!).flat().sort((a, b) => Math.max(LOOT[a].size[0], LOOT[a].size[2]) - Math.max(LOOT[b].size[0], LOOT[b].size[2]))[0], t = start(l, k), [x, z] = W(4, 3);
  t.it.x = x; t.it.z = z; t.it.y = 0; assert.ok(clear(t.sim, t.it, 0)); assert.ok(t.grab());
  const r = t.walk([W(MEZZ.wide / 2, FOOT - 1.2), W(MEZZ.wide / 2, MEZZ.edge + 1.5), W(4, MEZZ.edge + 2)]);
  assert.equal(t.p.held, t.it.id, `${LOOT[k].id} was lost on the way up`); assert.ok(r.clean, "in nothing on the way"); assert.ok(Math.abs(t.m.y - MEZZ.y) < 0.05 && Math.abs(t.it.y - MEZZ.y) < 0.05, `you ${t.m.y.toFixed(2)}, it ${t.it.y.toFixed(2)}`);
});
test("nothing is taken through a floor: not from underneath, not from above", { skip }, () => {
  for (const l of ups) { const k = pool(slotOf(l)!).flat()[0], t = start(l, k);
    t.m.x = l.x + 0.9; t.m.z = l.z; t.m.y = 0; t.sim.action(0, { seq: t.p.actSeq + 1, k: "grab", item: t.it.id } as never); for (let n = 0; n < 6; n++) t.step(0);
    assert.equal(t.p.held, 0, `${LOOT[k].id} was taken through the mezzanine's floor`); assert.ok(Math.abs(t.it.y - MEZZ.y) < 0.02 && t.it.state === ItemState.World); }
  // (and the other way: stood on the mezzanine over something on the shop floor)
  const t = start(ups[0], pool(slotOf(ups[0])!).flat()[0]), [x, z] = W(GAP, MEZZ.edge + 2); t.it.x = x; t.it.z = z; t.it.y = 0;
  t.m.x = x + 0.6; t.m.z = z; t.m.y = MEZZ.y; t.sim.action(0, { seq: t.p.actSeq + 1, k: "grab", item: t.it.id } as never); for (let n = 0; n < 6; n++) t.step(0);
  assert.equal(t.p.held, 0, "taken through the floor from above");
});
test("a bandit on the stairs, the mezzanine and its edge: knocked flat half way up, jumping at the rail, stepping off the gap. Never in anything, never left anywhere they can't walk out of", { skip }, () => {
  const sim = quiet(7), p = sim.players.get(0)!, m = p.move; let seq = p.ackSeq;
  const step = (yaw: number, mz = 0, jump = false) => { sim.pushInput(0, idle(++seq, yaw, mz, jump)); sim.step(); sim.drainEvents(); };
  const stuck = () => (sim as unknown as { stuck(x: number, y: number, z: number, r: number, tall?: number): boolean }).stuck(m.x, m.y + 0.5, m.z, 0.12, 1); // (their middle, from the knee up: on a staircase the next step is always at their toes)
  const to = (u: number, v: number, secs = 8) => { const [x, z] = W(u, v); for (let t = 0; t < 60 * secs && Math.hypot(x - m.x, z - m.z) > 0.35; t++) step(Math.atan2(x - m.x, z - m.z), 1); return Math.hypot(x - m.x, z - m.z) <= 0.35; };
  // half way up, knocked flat: they lie on the stairs, get up, and can still go either way
  { const [x, z] = W(MEZZ.wide / 2, FOOT - 1); m.x = x; m.z = z; m.y = 0; } assert.ok(to(MEZZ.wide / 2, FOOT + 6 * MEZZ.run), "half way up");
  const half = m.y; assert.ok(half > 1 && half < 2.6, `${half.toFixed(2)} m up`); m.knockT = 1.2; for (let t = 0; t < 150; t++) { step(m.yaw); assert.ok(!stuck(), `knocked flat, in something at ${m.x.toFixed(2)}, ${m.y.toFixed(2)}, ${m.z.toFixed(2)} (tick ${t}, was ${half.toFixed(2)} up)`); assert.ok(m.y > half - 0.6, "they don't fall through the stairs"); }
  assert.ok(m.knockT <= 0); assert.ok(to(MEZZ.wide / 2, MEZZ.edge + 1.2), "and on up to the top"); assert.ok(Math.abs(m.y - MEZZ.y) < 0.05);
  // jumping at the rail (away from the gap): a running jump clears it (it is a rail, not a wall). Wherever that lands them, a moment later they are on their feet, in nothing, and can walk out
  const out = () => { for (let t = 0; t < 400 && (m.knockT > 0 || t < 90); t++) step(m.yaw); assert.ok(!stuck(), `left in something at ${m.x.toFixed(2)}, ${m.y.toFixed(2)}, ${m.z.toFixed(2)}`); const d = shop.plan.doors[0]; assert.ok(walkOut(d.at, 1.2), `and can't get to the front door from ${m.x.toFixed(2)}, ${m.y.toFixed(2)}, ${m.z.toFixed(2)}`); };
  /** (down off a counter or a crate if that is where they landed, then to the door: by the shop's own route finder, as a person would go round the furniture) */
  const walkOut = (u: number, v: number): boolean => { const [x, z] = W(u, v), nav = sim.cops.nav!; for (let n = 0; n < 60 && m.y > 0.05; n++) step(m.yaw + 2.4, 1); const route = nav.path(m.x, m.z, x, z); if (!route) return false; let ri = 0;
    for (let t = 0; t < 60 * 30; t++) { while (ri < route.length - 1 && Math.hypot(route[ri][0] - m.x, route[ri][1] - m.z) < 0.5) ri++; if (Math.hypot(x - m.x, z - m.z) < 0.6) return true; step(Math.atan2(route[ri][0] - m.x, route[ri][1] - m.z), 1); } return false; };
  assert.ok(to(MEZZ.gap[1] + 2, MEZZ.edge + 1.6)); for (let t = 0; t < 240 && m.y > 1; t++) { const [x, z] = W(MEZZ.gap[1] + 2, MEZZ.edge - 3); step(Math.atan2(x - m.x, z - m.z), 1, t % 30 < 4); }
  if (m.y < 1) { out(); const [x, z] = W(MEZZ.wide / 2, FOOT - 1); m.x = x; m.z = z; m.y = 0; assert.ok(to(MEZZ.wide / 2, MEZZ.edge + 1.2, 12), "back up the stairs"); }
  // WALKING at the rail never gets over it
  assert.ok(to(MEZZ.gap[1] + 2, MEZZ.edge + 1.6)); for (let t = 0; t < 200; t++) { const [x, z] = W(MEZZ.gap[1] + 2, MEZZ.edge - 3); step(Math.atan2(x - m.x, z - m.z), 1); } assert.ok(Math.abs(m.y - MEZZ.y) < 0.05, "walked through the rail");
  // off the gap: down on the shop floor, and out of the front door afterwards
  assert.ok(to(GAP, MEZZ.edge + 1)); to(GAP, MEZZ.edge - 2.5, 5); for (let t = 0; t < 300 && m.y > 1; t++) step(m.yaw);
  assert.ok(m.y < 1.2, "came down"); out();
});

test("(found while testing) nobody gets out over the top of the walls: the outer walls are 3.2 m, the mezzanine 3.36, and a jump from it used to land you in the street", { skip }, () => {
  const sim = quiet(7), p = sim.players.get(0)!, m = p.move, P = shop.plan; let seq = p.ackSeq;
  for (const [name, from, to] of [["west", [3, 12], [-4, 12]], ["east", [P.W - 3, 12], [P.W + 4, 12]], ["back", [GAP, P.D - 2], [GAP, P.D + 4]], ["the top of the stairs", [0.9, MEZZ.edge - 0.3], [-4, MEZZ.edge - 0.3]]] as [string, [number, number], [number, number]][]) {
    const [x, z] = W(...from), [tx, tz] = W(...to); m.x = x; m.z = z; m.y = MEZZ.y; m.vx = m.vz = m.vy = 0; m.knockT = 0;
    for (let t = 0; t < 300; t++) { sim.pushInput(0, idle(++seq, Math.atan2(tx - m.x, tz - m.z), 1, t % 30 < 3)); sim.step(); sim.drainEvents(); }
    const [iu, iv] = [Math.abs(m.x - W(P.W / 2, 0)[0]), Math.abs(m.z - W(0, P.D / 2)[1])];
    assert.ok(iu < P.W / 2 && iv < P.D / 2, `over the ${name} wall: ended ${m.x.toFixed(1)}, ${m.y.toFixed(1)}, ${m.z.toFixed(1)}`);
  }
});
test("(found while testing) nor is a piano walked out along the top of a wall: hauled about the mezzanine for a minute, all of it stays inside the shop", { skip }, () => {
  const l = ups[0], P = shop.plan; for (const k of pool(slotOf(l)!).flat().slice(0, 3)) { const t = start(l, k); assert.ok(t.grab()); let seed = 5 + k; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let yaw = 0; for (let n = 0; n < 60 * 60; n++) { if (n % 45 === 0) yaw = rnd() * 7; if (t.p.held !== t.it.id && n % 30 === 0 && t.it.rest && t.it.y > 3) t.grab(); t.step(yaw, 1);
      const S = LOOT[k].size, half = Math.min(S[0], S[2]) / 2 - 0.05, du = Math.abs(t.it.x - W(P.W / 2, 0)[0]), dv = Math.abs(t.it.z - W(0, P.D / 2)[1]);
      assert.ok(du + half <= P.W / 2 + 0.02 && dv + half <= P.D / 2 + 0.02, `${LOOT[k].id} is in or over a wall at ${t.it.x.toFixed(2)}, ${t.it.y.toFixed(2)}, ${t.it.z.toFixed(2)}`); if (t.m.y < 1) break; } }
});

// ---- (RB39) the two SMALL shops with an upstairs: no gap in the rail there, so everything has to come down the stairs, and go out of the front door
import { UPSTAIRS } from "../src/sim/shops8.js";
const SMALL: Record<string, { via: [number, number][]; foot: [number, number]; door: [number, number]; over: [number, number][] }> = {
  flash: { via: [[2.6, 5.4], [2.6, 7.3], [0.75, 7.5]], foot: [0.75, 1.0], door: [5.2, -2.2], over: [[2.2, 4.6], [0.7, 4.6]] },
  tock: { via: [[2.2, 8.5], [5.6, 8.6], [6.85, 8.0]], foot: [6.85, 1.15], door: [1.95, -2.2], over: [[3, 7.6], [3, 5.6]] },
};
const smallUps = all.filter((l) => l.shop !== "bass");
test("(RB39) FLASH IN THE PAN and TICKED OFF: every prize that can stand upstairs stands clear, comes down the stairs and goes out of the front door, caught at most a couple of times on the way", { skip }, () => {
  assert.deepEqual([...new Set(smallUps.map((l) => l.shop))].sort(), ["flash", "tock"]); let worst = 0;
  for (const l of smallUps) { const s = PLACED.find((q) => q.plan.id === l.shop)!, G = SMALL[l.shop], w = (q: [number, number]) => toWorld(s, q[0], q[1]) as [number, number]; assert.ok(Math.abs(l.y - UPSTAIRS.y) < 0.02);
    for (const k of pool(slotOf(l)!).flat()) { const t = start(l, k), id = LOOT[k].id; assert.ok(clear(t.sim, t.it, 0), `${id} stands in something up there`); let snags = -1, clean = true, out = false;
      while (snags < 5 && !out) { snags++; assert.ok(t.grab(), `${l.shop} ${id}: took hold (${snags}) at ${t.it.y.toFixed(2)} m`); const up = t.it.y > 2, r = t.walk([...(up ? G.via.map(w) : []), ...(t.it.y > 0.4 ? [w(G.foot)] : []), w([G.door[0], 1.3]), w(G.door)]); clean &&= r.clean; out = r.there && t.p.held === t.it.id; if (!out) { t.settle(); assert.ok(t.it.rest, `${id} never came to rest`); assert.ok(clear(t.sim, t.it, 0), `${id} left in something at ${t.it.y.toFixed(2)} m`); } }
      worst = Math.max(worst, snags); assert.ok(out, `${l.shop}: ${id} never got out of the door (at ${t.it.x.toFixed(1)}, ${t.it.y.toFixed(2)}, ${t.it.z.toFixed(1)})`); assert.ok(clean, `${id} was in something on the way`); assert.ok(snags <= 2, `${l.shop}: ${id} caught ${snags} times`); } }
  console.log(`  the worst caught ${worst} times`);
});
test("(RB39) nobody gets out of a small shop's upstairs but by its stairs: running jumps at every wall, and over the rail, all end on its own floors", { skip }, () => {
  for (const l of smallUps) { const s = PLACED.find((q) => q.plan.id === l.shop)!, p = s.plan, t = start(l, pool(slotOf(l)!).flat()[0]), m = t.p.move, [ax, az] = toWorld(s, 0, 0), [bx, bz] = toWorld(s, p.W, p.D), inside = () => m.x > Math.min(ax, bx) - 0.05 && m.x < Math.max(ax, bx) + 0.05 && m.z > Math.min(az, bz) - 0.05 && m.z < Math.max(az, bz) + 0.05;
    for (let a = 0; a < 24; a++) for (const [u, v] of [[1, 9], [p.W - 1, 8.2], [p.W / 2, 7.6]]) { const [x, z] = toWorld(s, u, v); m.x = x; m.z = z; m.y = UPSTAIRS.y + 0.02; m.vx = m.vy = m.vz = 0; const yaw = (a * Math.PI) / 12;
      for (let n = 0; n < 90; n++) { t.step(yaw, 1, n % 20 < 8); assert.ok(m.y < 0.8 || inside(), `${l.shop}: out of the wall at ${m.x.toFixed(1)}, ${m.y.toFixed(1)}, ${m.z.toFixed(1)} going ${a}`); assert.ok(m.y < UPSTAIRS.roof, "through the roof"); } } }
});
