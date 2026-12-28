// RB22.4 (Blake: "an individual item must never exist in two locations simultaneously... the server should determine
// the final ownership of all collectible items... its shelf should remain depleted until the appropriate restocking
// event... prevent picking up items through shelving or walls"). Run on the yard map (its four shops).
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, sightBlocked, eyeOf, reachPoint, type SimEvent } from "../src/sim/sim.ts";
import { PLACED, YARD, MAP } from "../src/sim/scene.ts";
import { toWorld } from "../src/sim/shops.ts";
import { analyse } from "../src/sim/shopcheck.ts";
import { autoPocket, LOOT, kindOf } from "../src/sim/loot.ts";
import { CLOCK } from "../src/sim/clock.ts";

const still = (seq: number, o: object = {}) => ({ seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...o });
/** (RB29.2) the yard has its old hardware shop; the city has RIVET, whose shelves are rolled: so go by what is really standing there */
function setup(shopId = MAP === "city" ? "rivet" : "screwloose") {
  const sim = new Sim(5), placed = PLACED.find((s) => s.plan.id === shopId)!, rep = analyse(placed.plan);
  sim.addPlayer("A"); sim.addPlayer("B");
  const events: SimEvent[] = [];
  let seq = 0;
  const run = (ticks: number) => { for (let i = 0; i < ticks; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, still(seq)); sim.step(); events.push(...sim.drainEvents()); } };
  const P = (slot: number) => sim.players.get(slot)!;
  const put = (slot: number, u: number, v: number) => { const m = P(slot).move, [x, z] = toWorld(placed, u, v); m.x = x; m.z = z; m.y = 0; m.vx = m.vz = 0; m.knockT = 0; };
  const act = (slot: number, k: string, item?: number, o: object = {}) => sim.action(slot, { seq: ++seq, k, item, ...o } as never);
  /** a thing of this carry tier on its shelf, and where the plan says you stand to take it */
  const pick = (carry: string, n = 0): { l: (typeof rep.loot)[number]; it: (typeof sim.items)[number] } => { if (carry === "drag" && MAP !== "city") { const o = pick("pocket", n + 1); o.it.kind = kindOf("crt_tv"); return o; } // (the yard's old shop has nothing two-handed left)
    const has = rep.loot.flatMap((l) => { if (!l.stand) return []; const [x, z] = toWorld(placed, l.spot.u, l.spot.v), it = sim.items.find((i) => i.state === ItemState.World && Math.hypot(i.homeX - x, i.homeZ - z) < 0.05); return it && (autoPocket(it.kind) ? "pocket" : LOOT[it.kind].carry) === carry ? [{ l, it }] : []; }); return has[n]; };
  const home = (slot: number) => { const f = YARD.forts[slot].mat, m = P(slot).move; m.x = f.x; m.z = f.z; m.y = 0; m.vx = m.vz = 0; };
  /** every individual thing's serial, wherever it is: on a shelf or the ground, in hands, in pockets, in a bank */
  const census = () => { const seen = new Map<number, string[]>(); const add = (s: number, where: string) => { if (s) seen.set(s, [...(seen.get(s) ?? []), where]); };
    for (const it of sim.items) if (it.state !== ItemState.Gone) add(it.serial, `item ${it.id} (state ${it.state})`);
    for (const p of sim.players.values()) for (const r of p.bank) add(r.serial, `${p.name}'s stash`);
    return seen; };
  const unique = (when: string) => { for (const [s, where] of census()) assert.equal(where.length, 1, `${when}: thing ${s} is in two places: ${where.join(" and ")}`); };
  return { sim, placed, rep, events, run, P, put, act, pick, home, census, unique, of: (t: string) => events.filter((e) => e.t === t) };
}

test("taking a thing: it leaves its shelf for everyone, the taker has THAT thing, and hammering E makes no second copy", () => {
  const t = setup(), { l, it } = t.pick("drag");
  const worldBefore = t.sim.items.filter((i) => i.state === ItemState.World).length;
  t.put(0, l.stand![0], l.stand![1]);
  for (let k = 0; k < 12; k++) t.act(0, "grab", it.id);
  t.run(40);
  assert.equal(t.P(0).held, it.id, "the exact thing asked for");
  assert.equal(it.state, ItemState.Held);
  assert.equal(t.sim.items.filter((i) => i.state === ItemState.World).length, worldBefore - 1, "one thing fewer in the world, not more");
  // B, standing in the same place, can't take what is no longer there
  t.put(1, l.stand![0], l.stand![1]); t.act(1, "grab", it.id); t.run(40);
  assert.equal(t.P(1).held, 0);
  t.unique("after the grab");
});

test("two players go for the same thing on the same tick: exactly one gets it", () => {
  const t = setup(), { l, it } = t.pick("drag");
  t.put(0, l.stand![0], l.stand![1]); t.put(1, l.stand![0] + 0.2, l.stand![1] + 0.1);
  t.act(0, "grab", it.id); t.act(1, "grab", it.id); t.run(60);
  assert.equal([t.P(0).held, t.P(1).held].filter((h) => h === it.id).length, 1);
  t.unique("after the contest");
});

test("banked: a record of that very thing; its shelf stays EMPTY (no 45 second refill) until the morning's restock brings a NEW one", () => {
  const t = setup(), { l, it } = t.pick("drag");
  const serial = it.serial, [hx, hz] = [it.homeX, it.homeZ];
  t.put(0, l.stand![0], l.stand![1]); t.act(0, "grab", it.id); t.run(40);
  t.home(0); t.run(2); t.act(0, "bank"); t.run(4);
  assert.equal(t.P(0).bank.length, 1);
  assert.equal(t.P(0).bank[0].serial, serial, "the record is of the thing that was taken");
  assert.equal(it.state, ItemState.Gone);
  t.run(60 * 60); // a whole minute later
  assert.equal(it.state, ItemState.Gone, "still an empty shelf");
  assert.equal(t.sim.items.filter((i) => i.state === ItemState.World && Math.hypot(i.x - hx, i.z - hz) < 0.3).length, 0, "nothing else has appeared in its place");
  // to the next morning
  const toMorning = (CLOCK.day + CLOCK.night) * 60 - t.sim.tick + 5;
  t.run(toMorning);
  assert.equal(it.state, ItemState.World, "restocked in the morning");
  assert.ok(it.serial && it.serial !== serial, "and it is a different thing");
  assert.equal(t.of("stocked").length, 1);
  t.unique("after the restock"); // (the stash's record and the shelf's new stock are two things)
});

test("a record is spent ONCE: sold, it can't be salvaged too; and selling twice pays once", () => {
  const t = setup(), { l, it } = t.pick("drag");
  t.put(0, l.stand![0], l.stand![1]); t.act(0, "grab", it.id); t.run(40);
  t.home(0); t.run(2); t.act(0, "bank"); t.run(4);
  const rec = t.P(0).bank[0].id, m = t.P(0).move;
  m.x = YARD.sellPad.x; m.z = YARD.sellPad.z; t.run(2);
  t.act(0, "sell", rec); t.act(0, "sell", rec); t.run(4);
  assert.equal(t.P(0).cash, LOOT[it.kind].cash);
  t.home(0); t.run(2); t.act(0, "salvage", rec); t.run(4);
  assert.equal(t.of("salvage").length, 0, "nothing left to salvage");
  assert.equal(t.P(0).bank.length, 0);
});

test("you can't reach through a wall: a thing on a shelf against the shop's outside wall can't be taken from the street", () => {
  const t = setup();
  // any thing within arm's reach of a spot OUTSIDE the shop, with the shop's wall between
  let tried = 0;
  for (const l of t.rep.loot) {
    const [x, z] = toWorld(t.placed, l.spot.u, l.spot.v), it = t.sim.items.find((i) => i.state === ItemState.World && Math.hypot(i.homeX - x, i.homeZ - z) < 0.05); if (!it) continue; // (a rolled shelf can be bare)
    for (const [u, v] of [[-1.0, l.spot.v], [t.placed.plan.W + 1.0, l.spot.v], [l.spot.u, t.placed.plan.D + 1.0]]) {
      const [px, pz] = toWorld(t.placed, u, v);
      if (Math.hypot(px - it.x, pz - it.z) > 2.2) continue;
      tried++;
      const m = t.P(0).move; m.x = px; m.z = pz; m.y = 0;
      assert.ok(sightBlocked(t.sim.arena, px, eyeOf(m), pz, it.x, reachPoint(it.kind, it.y), it.z), `${l.spot.item} can be seen through the wall`);
      t.act(0, "grab", it.id); t.run(40);
      assert.equal(t.P(0).held, 0, `${l.spot.item} was taken through the wall`);
      assert.equal(t.P(0).pockets.length, 0);
    }
  }
  assert.ok(tried > 0, "the shop has stock within reach of an outside wall to try");
  // and from where the plan says you stand, every thing in every shop CAN be seen
  for (const s of PLACED) { const rep = analyse(s.plan);
    for (const l of [...rep.loot, rep.centre]) { if (!l.stand) continue; const [x, z] = toWorld(s, l.spot.u, l.spot.v), [px, pz] = toWorld(s, l.stand[0], l.stand[1]), kind = kindOf(l.spot.item), y = l.spot.y ?? 0;
      if (y >= 1.9) continue;
      assert.ok(!sightBlocked(t.sim.arena, px, 1.55, pz, x, reachPoint(kind, y), z), `${s.plan.name}: ${l.spot.item} can't be reached from where you stand to take it`); } }
});

test("leaving the match with loot in your hands and pockets: it is put down where you stood, once", () => {
  const t = setup(), a = t.pick("drag"), b = t.pick("pocket");
  t.put(0, b.l.stand![0], b.l.stand![1]); t.act(0, "grab", b.it.id); t.run(40); // (the small thing first: put down across the shop, you'd lose hold of a big one)
  t.put(0, a.l.stand![0], a.l.stand![1]); t.act(0, "grab", a.it.id); t.run(40);
  assert.ok(t.P(0).held === a.it.id && t.P(0).pockets.includes(b.it.id));
  t.sim.removePlayer(0); t.run(120);
  assert.equal(a.it.state, ItemState.World); assert.equal(b.it.state, ItemState.World);
  t.unique("after they left");
  // B walks over and takes one: still one of each
  const m = t.P(1).move; m.x = a.it.x; m.z = a.it.z - 0.6; m.y = 0; t.act(1, "grab", a.it.id); t.run(40);
  assert.equal(t.P(1).held, a.it.id);
  t.unique("after B picked it up");
});

test("a long mess of grabbing, dropping, throwing and banking by two players: every thing is in exactly one place throughout", () => {
  const t = setup();
  const things = t.rep.loot.flatMap((l) => { const [x, z] = toWorld(t.placed, l.spot.u, l.spot.v), it = l.stand && t.sim.items.find((i) => i.state === ItemState.World && Math.hypot(i.homeX - x, i.homeZ - z) < 0.05); return it && LOOT[it.kind].carry !== "drag" ? [{ l, it }] : []; }).slice(0, 10);
  let r = 12345; const rnd = () => ((r = (r * 1103515245 + 12345) >>> 0) / 4294967296);
  const total = () => t.census().size;
  const start = total();
  for (let step = 0; step < 220; step++) {
    const slot = step % 2, th = things[Math.floor(rnd() * things.length)], what = rnd();
    if (what < 0.45) { t.put(slot, th.l.stand![0], th.l.stand![1]); t.act(slot, "grab", th.it.id); t.act(1 - slot, "grab", th.it.id); }
    else if (what < 0.6) t.act(slot, "drop");
    else if (what < 0.75) t.act(slot, "throw", 0, { yaw: rnd() * 6, pitch: 0.2, c: rnd(), at: 0, pocket: rnd() < 0.5 });
    else if (what < 0.9) { t.home(slot); t.run(1); t.act(slot, "bank"); }
    else { const p = t.P(slot); if (p.bank.length) { p.move.x = YARD.sellPad.x; p.move.z = YARD.sellPad.z; t.run(1); t.act(slot, "sell", p.bank[0].id); } }
    t.run(8 + Math.floor(rnd() * 20));
    t.unique(`step ${step}`);
  }
  // nothing was conjured: every thing still about was there at the start, or is one record in a stash
  assert.ok(total() <= start, `${total()} things now, ${start} at the start`);
});

// ---- RB22.4b: the source review's findings
import { clearOf } from "../src/sim/sim.ts";
import { nearBoxes } from "../../shared/src/arena.ts";
import { encodeSnapshot, decodeSnapshot } from "../src/net/codec.ts";
import { GRAB_REACH } from "../src/sim/sim.ts";

test("a thing on one side of a double-sided shelf can't be taken from the other aisle, and can from its own", () => {
  const sim = new Sim(5), p = sim.addPlayer("A")!;
  let seq = 0, far = 0, near = 0;
  const run = (n: number) => { for (let i = 0; i < n; i++) { sim.pushInput(p.slot, still(++seq)); sim.step(); } };
  for (const it of sim.items) {
    if (it.state !== ItemState.World || it.y >= 1.9 || it.cart) continue;
    const ty = reachPoint(it.kind, it.y);
    // the shelf it is IN, and how far it sits from each long face
    const b = nearBoxes(sim.arena, it.x, it.z, 0.5).find((b) => Math.abs(it.x - b.x) < b.w / 2 && Math.abs(it.z - b.z) < b.d / 2 && ty > b.y - b.h / 2 && ty < b.y + b.h / 2 - 0.02);
    if (!b) continue;
    const alongZ = b.d > b.w, half = (alongZ ? b.w : b.d) / 2, off = alongZ ? it.x - b.x : it.z - b.z;
    if (Math.abs(off) < 0.12 || half * 2 > 1.6) continue; // (in the middle, or not a shelf)
    const side = Math.sign(off), spot = (s: number): [number, number] => alongZ ? [b.x + s * (half + 0.42), it.z] : [it.x, b.z + s * (half + 0.42)];
    for (const s of [side, -side]) {
      const [x, z] = spot(s);
      if (!clearOf(sim.arena, x, 0.9, z, 0.36) || Math.hypot(x - it.x, z - it.z) >= GRAB_REACH) continue;
      if (nearBoxes(sim.arena, x, z, 1).some((o) => o !== b && sightBlocked({ ...sim.arena, boxes: [o] } as never, x, 1.55, z, it.x, ty, it.z))) continue; // (something else is in the way: not this test's case)
      p.move.x = x; p.move.z = z; p.move.y = 0; p.move.vx = p.move.vz = 0;
      const blocked = sightBlocked(sim.arena, x, eyeOf(p.move), z, it.x, ty, it.z);
      if (s === side) { near++; assert.ok(!blocked, `${LOOT[it.kind].id} can't be reached from its own aisle`); }
      else {
        far++; assert.ok(blocked, `${LOOT[it.kind].id} at ${off.toFixed(2)} m off the middle of a ${(half * 2).toFixed(1)} m shelf can be reached from the far aisle`);
        sim.action(p.slot, { seq: ++seq, k: "grab", item: it.id } as never); run(30);
        assert.equal(p.held, 0); assert.equal(p.pockets.length, 0, `${LOOT[it.kind].id} was taken through its shelf`);
      }
    }
  }
  // (the yard map's four shops happen to have nothing off the middle of a shelf with an aisle behind it: the city has plenty)
  assert.ok(near > 0 && (far > 0 || MAP !== "city"), `the map has double-sided shelves to try (${near} near, ${far} far)`);
  if (process.env.COUNTS) console.log(`shelf sides tried: ${near} near, ${far} far`);
});

test("what's in a trolley gets the same check as anything else: not through a wall", () => {
  const t = setup();
  let tried = 0;
  for (const l of t.rep.loot) {
    const [x, z] = toWorld(t.placed, l.spot.u, l.spot.v), it = t.sim.items.find((i) => i.state === ItemState.World && Math.hypot(i.homeX - x, i.homeZ - z) < 0.05); if (!it) continue; // (a rolled shelf can be bare)
    for (const [u, v] of [[-1.0, l.spot.v], [t.placed.plan.W + 1.0, l.spot.v], [l.spot.u, t.placed.plan.D + 1.0]]) {
      const [px, pz] = toWorld(t.placed, u, v);
      if (Math.hypot(px - it.x, pz - it.z) > 2.2) continue;
      tried++;
      it.cart = 1; // (as if it were riding in trolley 1, parked against the inside of the wall)
      const m = t.P(0).move; m.x = px; m.z = pz; m.y = 0;
      t.act(0, "grab", it.id); t.run(40);
      it.cart = undefined;
      assert.equal(t.P(0).held, 0, `${l.spot.item} was taken out of a trolley through the wall`);
      assert.equal(t.P(0).pockets.length, 0);
    }
  }
  assert.ok(tried > 0);
});

test("a grab is checked again when it is awarded: step behind a wall in those 150 ms and you don't get it", () => {
  const t = setup(), { l, it } = t.pick("drag");
  t.put(0, l.stand![0], l.stand![1]); t.act(0, "grab", it.id);
  // find a spot within the award's reach from which the thing is out of sight
  const m = t.P(0).move; let hid = false;
  for (let a = 0; a < 16 && !hid; a++) for (const r of [1.6, 2.0, 2.4]) {
    const x = it.x + Math.sin(a * Math.PI / 8) * r, z = it.z + Math.cos(a * Math.PI / 8) * r;
    if (clearOf(t.sim.arena, x, 0.9, z, 0.36) && sightBlocked(t.sim.arena, x, 1.55, z, it.x, reachPoint(it.kind, it.y), it.z)) { m.x = x; m.z = z; hid = true; break; }
  }
  assert.ok(hid, "somewhere near it is out of its sight");
  t.run(40);
  assert.equal(t.P(0).held, 0, "not awarded from behind the shelf");
  assert.equal(it.state, ItemState.World);
  t.put(0, l.stand![0], l.stand![1]); t.act(0, "grab", it.id); t.run(40);
  assert.equal(t.P(0).held, it.id, "and from in front of it, as before");
});

test("the snapshot carries a loot kind as two bytes: kind 300 survives the trip", () => {
  const sim = new Sim(5); sim.addPlayer("A");
  const it = sim.items.find((i) => i.state === ItemState.World)!, was = it.kind;
  it.kind = 300;
  const snap = decodeSnapshot(encodeSnapshot(sim, 0))!;
  it.kind = was;
  assert.equal(snap.items.find((i) => i.id === it.id)!.kind, 300);
});
