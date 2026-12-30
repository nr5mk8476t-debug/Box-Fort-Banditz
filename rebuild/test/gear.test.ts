// RB15: the BUY stall's gear. Runs on the city (BFB_MAP=city): the yard has no BUY stall.
import { test } from "node:test";
import assert from "node:assert/strict";
import { WEAR_SLING, Sim, ItemState, sightBlocked, eyeOf, reachPoint, clearOf } from "../src/sim/sim.ts";
import { yardArena, MAP, PLACED, YARD } from "../src/sim/scene.ts";
import { GEAR, BIT, GEAR_FX, gearBit, pocketsWith, wearNo } from "../src/sim/gear.ts";
import { kindOf, LOOT, POCKETS } from "../src/sim/loot.ts";
import { CLOCK } from "../src/sim/clock.ts";
import { stepPlayer } from "../src/sim/rules.ts";
import { toPlan, toWorld } from "../src/sim/shops.ts";
import { makeMoveState } from "../../shared/src/movement.ts";

const skip = MAP === "city" ? false : "the city map only";
const arena = MAP === "city" ? yardArena() : undefined;
/** stand a player where they can reach a thing: on ITS side of whatever shelf it's on (RB22.4b: not through the shelf) */
const standBy = (sim: Sim, p: { move: { x: number; y: number; z: number } }, it: { x: number; y: number; z: number; kind: number }, r = 0.65) => {
  for (const k of [1, 1.3, 1.6, 2, 2.4]) for (let a = 0; a < 24; a++) {
    p.move.x = it.x + Math.sin(a * Math.PI / 12) * r * k; p.move.z = it.z + Math.cos(a * Math.PI / 12) * r * k; p.move.y = 0;
    if (clearOf(sim.arena, p.move.x, 0.9, p.move.z, 0.36) && !sightBlocked(sim.arena, p.move.x, eyeOf(p.move as never), p.move.z, it.x, reachPoint(it.kind, it.y), it.z)) return;
  }
  throw new Error("nowhere to reach it from");
};
const make = (cash = 0) => {
  const sim = new Sim(11, arena), p = sim.addPlayer("Blake")!;
  let seq = 0;
  // (cash comes from the ledger, so the books still balance)
  if (cash) { p.cash = cash; sim.ledger.push({ tick: 0, slot: p.slot, rec: 9999, kind: 0, cash, salvaged: false }); }
  const at = (x: number, z: number) => { p.move.x = x; p.move.z = z; p.move.vx = p.move.vz = 0; };
  const act = (k: "buy" | "grab", item: number) => sim.action(p.slot, { seq: ++seq, k, item });
  const run = (s: number, inp: object = {}) => { for (let i = 0; i < Math.round(s * 60); i++) { sim.pushInput(p.slot, { seq: sim.tick + 1, ...inp }); sim.step(); } };
  return { sim, p, at, act, run };
};
const N = (id: string) => GEAR.findIndex((g) => g.id === id) + 1;

test("buying: at the stall, with the cash, while stock lasts; the books balance", { skip }, () => {
  const { sim, p, at, act, run } = make(950), pad = YARD.buyPad!, cost = (id: string) => GEAR[N(id) - 1].price; let left = 950;
  act("buy", N("backpack")); run(0.1);
  assert.equal(p.gear, 0, "not at the stall: nothing happens");
  at(pad.x, pad.z);
  act("buy", N("backpack")); run(0.1);
  assert.equal(p.gear, BIT.backpack); assert.equal(p.cash, (left -= cost("backpack")));
  assert.equal(sim.stock[N("backpack") - 1], GEAR[N("backpack") - 1].stock - 1);
  assert.ok(sim.drainEvents().some((e) => e.t === "buy"));
  act("buy", N("backpack")); run(0.1);
  assert.equal(p.cash, left, "you can't buy what you have");
  // one carrying item ON at a time: the belt goes on instead of the backpack, which is still yours; one movement item beside it
  act("buy", N("belt")); act("buy", N("springs")); run(0.1);
  assert.equal(p.gear, BIT.belt | BIT.springs); assert.equal(p.owned, BIT.backpack | BIT.belt | BIT.springs);
  assert.equal(p.cash, (left -= cost("belt") + cost("springs")));
  act("buy", N("shoes")); run(0.1); // the shoes replace the springs
  assert.equal(p.gear, BIT.belt | BIT.shoes); assert.equal(p.cash, (left -= cost("shoes"))); act("buy", N("backpack")); run(0.1); assert.equal(p.cash, left, "what is in your drawer isn't for sale to you again"); assert.ok(left < cost("skates"));
  act("buy", N("skates")); run(0.1);
  assert.equal(p.gear, BIT.belt | BIT.shoes, "not enough cash left: nothing happens");
  assert.deepEqual(sim.check(), []);
});

test("stock runs out, and comes back in the morning", { skip }, () => {
  const sim = new Sim(11, arena), pad = YARD.buyPad!, ps = [0, 1, 2].map((i) => sim.addPlayer("P" + i)!);
  for (const p of ps) { p.cash = 1500; sim.ledger.push({ tick: 0, slot: p.slot, rec: 9000 + p.slot, kind: 0, cash: 1500, salvaged: false }); p.move.x = pad.x + (p.slot - 1) * 0.6; p.move.z = pad.z; sim.action(p.slot, { seq: 1, k: "buy", item: N("shoes") }); }
  sim.step();
  assert.deepEqual(ps.map((p) => (p.gear & BIT.shoes) !== 0), [true, true, false], "two pairs a day");
  assert.equal(sim.stock[N("shoes") - 1], 0);
  for (let i = 0; i < (CLOCK.day + CLOCK.night) * 60; i++) sim.step();
  assert.equal(sim.stock[N("shoes") - 1], 2, "restocked at dawn");
  assert.ok(sim.drainEvents().some((e) => e.t === "restock"));
  sim.action(2, { seq: 2, k: "buy", item: N("shoes") }); sim.step();
  assert.ok(ps[2].gear & BIT.shoes);
  assert.deepEqual(sim.check(), []);
});

test("BACKPACK: six pockets. SWAG SACK: eight, and slower for each thing past the fourth", { skip }, () => {
  const { sim, p, act, run } = make();
  const small = sim.items.filter((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket" && ["cheap", "suds"].includes(i.slot?.shop ?? "")).slice(0, 7); // (nobody minds those two)
  const hands = sim.items.filter((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket" && ["cheap", "suds"].includes(i.slot?.shop ?? "")).slice(7, 10);
  const take = (it: (typeof small)[number]) => { it.y = Math.min(it.y, 1.5); standBy(sim, p, it); act("grab", it.id); run(0.6); };
  for (const it of small.slice(0, 5)) take(it);
  assert.equal(p.pockets.length, POCKETS, "four without the backpack");
  p.gear = p.owned = BIT.backpack;
  for (const it of small.slice(4, 7)) take(it);
  assert.equal(p.pockets.length, GEAR_FX.pockets, "six with it");
  assert.deepEqual(sim.check(), []);
  // the sack
  p.gear = p.owned = BIT.sack; // (swapping gear by hand here: put the extra two back)
  while (p.pockets.length > POCKETS) { const id = p.pockets.pop()!, it = sim.item(id)!; it.state = ItemState.World; it.owner = -1; it.rest = true; }
  { const it = sim.item(p.held)!; it.state = ItemState.World; it.owner = -1; it.rest = true; p.held = 0; }
  take(hands[0]); assert.equal(p.held, 0);
  assert.ok(p.pockets.includes(hands[0].id) && p.pockets.length === POCKETS + 1, "a fifth went in the sack");
  assert.ok(Math.abs(p.move.carryMul - (1 - GEAR_FX.sackSlow)) < 1e-9, "a little slower");
  take(hands[1]);
  assert.ok(Math.abs(p.move.carryMul - (1 - GEAR_FX.sackSlow * 2)) < 1e-9, "and a little slower again"); assert.equal(pocketsWith(p.gear), GEAR_FX.sackPockets);
  assert.deepEqual(sim.check(), []);
});

test("LIFTING BELT: a heavy load slows you half as much, and you can sprint with a heave", { skip }, () => {
  for (const belt of [false, true]) {
    const { sim, p, act, run } = make();
    if (belt) p.gear = p.owned = BIT.belt;
    const heave = sim.items.find((i) => i.state === ItemState.World && i.y < 1.5 && LOOT[i.kind].carry === "pocket" && i.slot?.shop === "cheap")!; heave.kind = kindOf("tool_set"); /* (RB38.2: no shop has anything two-handed now, but the wanted thing is) */
    standBy(sim, p, heave, 0.7); act("grab", heave.id); run(0.6);
    assert.equal(p.held, heave.id);
    assert.ok(Math.abs(p.move.carryMul - (belt ? 0.89 : 0.78)) < 1e-9, `carry ${p.move.carryMul}`);
    assert.equal(p.move.carryHeavy, !belt);
  }
});

test("the movement gear, with the real movement: shoes sprint further, springs jump higher, pads slide further, skates are quicker on tarmac", { skip }, () => {
  const a = arena!;
  // a long straight: Trolley Road, eastbound lane, from the roundabout's edge
  const go = (gear: number, secs: number, inp: object, x0 = process.env.BFB_SQUARE ? -148 : -120) => { const s = makeMoveState(x0, -2, Math.PI / 2); let top = 0; for (let i = 0; i < secs * 60; i++) { stepPlayer(s, { seq: i + 1, mx: 0, mz: 1, yaw: Math.PI / 2, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...(typeof inp === "function" ? (inp as (i: number) => object)(i) : inp) }, a, gear); top = Math.max(top, s.y); } return { s, top }; };
  // RUNNING SHOES: further on one lungful
  const secs = process.env.BFB_SQUARE ? 12 : 14, plain = go(0, secs, { sprint: true }).s.x, shod = go(BIT.shoes, secs, { sprint: true }).s.x; // (the clock tower is at the end of the square's run)
  assert.ok(shod > plain + 4, `sprinting for 14 s: ${plain.toFixed(1)} m without, ${shod.toFixed(1)} m with`);
  // SPRING BOOTS: higher
  const hop = go(0, 1.2, (i: number) => ({ mz: 0, jump: i > 5 && i < 12 })).top, boing = go(BIT.springs, 1.2, (i: number) => ({ mz: 0, jump: i > 5 && i < 12 })).top;
  assert.ok(boing > hop * 1.6, `a jump: ${hop.toFixed(2)} m without, ${boing.toFixed(2)} m with`);
  // KNEE PADS: a longer dive
  const dive = (gear: number) => go(gear, 4, (i: number) => ({ sprint: i < 100, crouch: i >= 100 && i < 104, mz: i < 104 ? 1 : 0 })).s.x;
  assert.ok(dive(BIT.pads) > dive(0) + 2, `a dive: ${dive(0).toFixed(1)} m without, ${dive(BIT.pads).toFixed(1)} m with`);
  // ROLLER SKATES: quicker on the road, and you roll on
  const walk = go(0, 4, {}).s.x, skate = go(BIT.skates, 4, {}).s.x;
  assert.ok(skate > walk + 3, `4 s on tarmac: ${walk.toFixed(1)} m on foot, ${skate.toFixed(1)} m on skates`);
  const stop = (gear: number) => { const r = go(gear, 3, (i: number) => ({ mz: i < 90 ? 1 : 0 })); return r.s.x; };
  assert.ok(stop(BIT.skates) - stop(0) > 3, "rolling on after you stop pushing");
  assert.equal(gearBit("nothing"), 0);
});

test("nicked: your gear is bagged up on the evidence shelf, and whoever takes the bag puts it on", { skip }, () => {
  const sim = new Sim(11, arena), a = sim.addPlayer("Blake")!, b = sim.addPlayer("Tyson")!;
  a.gear = BIT.backpack | BIT.skates; b.gear = BIT.sack;
  sim.bust(a.slot, 0);
  assert.equal(a.gear, 0, "the police took it");
  const bag = sim.items.find((i) => i.state === ItemState.World && LOOT[i.kind].id === "confiscated_gear")!;
  assert.ok(bag && bag.gear === (BIT.backpack | BIT.skates), "a bag of it is on the shelf");
  { const st = PLACED.find((s) => s.plan.id === "police")!, [u, v] = toPlan(st, bag.x, bag.z), [x, z] = toWorld(st, u + 0.9, v); b.move.x = x; b.move.z = z; b.move.y = 0; } // (in front of the lockers)
  sim.action(b.slot, { seq: 1, k: "grab", item: bag.id });
  for (let i = 0; i < 40; i++) { sim.pushInput(b.slot, { seq: sim.tick + 1 }); sim.step(); }
  assert.equal(b.gear, BIT.backpack | BIT.skates, "the rival is wearing it now (the backpack replaced his sack)");
  assert.equal(b.held, 0); assert.equal(bag.state, ItemState.Gone);
  assert.ok(sim.drainEvents().some((e) => e.t === "regear" && e.by === b.slot));
  assert.deepEqual(sim.check(), []);
});

// ---------------------------------------------------------------------------------------------- RB37: ON AND OFF
const loot = (sim: Sim, p: { slot: number; pockets: number[]; invRev: number }, n: number) => { for (const it of sim.items.filter((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket" && LOOT[i.kind].cash > 0).slice(0, n)) { it.state = ItemState.Pocket; it.owner = p.slot; it.rest = false; p.pockets.push(it.id); } p.invRev++; };
test("RB37: gear comes off and goes back on, for nothing, for ever; and is never doubled", { skip }, () => {
  const { sim, p, at, run } = make(2000), pad = YARD.buyPad!; let seq = 500; const wear = (k: "wear" | "unwear" | "buy", item: number) => { sim.action(0, { seq: ++seq, k, item }); run(0.05); };
  wear("wear", N("backpack")); assert.equal(p.gear, 0, "not yours"); at(pad.x, pad.z); wear("buy", N("backpack")); wear("buy", N("shoes")); const cash = p.cash, at0 = [sim.stock.join()];
  for (let i = 0; i < 12; i++) { wear("unwear", N("backpack")); assert.equal(p.gear, BIT.shoes); assert.equal(sim.pocketsOf(p), POCKETS); wear("unwear", N("backpack")); wear("wear", N("backpack")); assert.equal(p.gear, BIT.shoes | BIT.backpack); }
  assert.equal(p.cash, cash); assert.equal(p.owned, BIT.shoes | BIT.backpack); assert.deepEqual([sim.stock.join()], at0); wear("buy", N("belt")); assert.equal(p.gear, BIT.shoes | BIT.belt); wear("wear", N("backpack")); assert.equal(p.gear, BIT.shoes | BIT.backpack, "one bag or belt on at a time"); assert.ok(p.owned & BIT.belt);
  p.move.knockT = 1; sim.action(0, { seq: ++seq, k: "unwear", item: N("shoes") }); sim.step(); assert.ok(p.gear & BIT.shoes, "not flat on your back"); assert.deepEqual(sim.check(), []);
});
test("RB37: a bag won't come off with more in it than you have pockets for: nothing is dropped, lost or doubled, and it says how many to empty", { skip }, () => {
  const { sim, p, at, run } = make(2000), pad = YARD.buyPad!; let seq = 500; const wear = (k: "wear" | "unwear" | "buy", item: number) => { sim.action(0, { seq: ++seq, k, item }); run(0.05); };
  at(pad.x, pad.z); wear("buy", N("backpack")); loot(sim, p, 6); const had = [...p.pockets]; wear("unwear", N("backpack")); assert.deepEqual(p.pockets, had); assert.ok(p.gear & BIT.backpack);
  assert.equal(wearNo(p.gear, 6, "backpack", false), "Empty 2 pockets before removing your backpack."); assert.equal(wearNo(p.gear, 5, "belt", true), "Empty 1 pocket before swapping your backpack."); assert.equal(wearNo(p.gear, 4, "backpack", false), "");
  wear("buy", N("belt")); assert.ok(p.owned & BIT.belt && !(p.gear & BIT.belt), "bought, and waiting: the pockets are too full to change over"); assert.deepEqual(p.pockets, had);
  wear("buy", N("sack")); assert.ok(p.gear & BIT.sack, "a bigger bag goes on"); wear("wear", N("backpack")); assert.ok(p.gear & BIT.backpack, "six still fit"); assert.deepEqual(p.pockets, had); assert.deepEqual(sim.check(), []);
});
test("RB37: the sling saves your breath and nothing else, so over a long way it wins; the belt is the quick one", { skip }, () => {
  const walk = (gear: number, secs: number) => { const s = makeMoveState(process.env.BFB_SQUARE ? -148 : -120, -2, Math.PI / 2), x = s.x, belt = (gear & BIT.belt) !== 0; s.carryMul = belt ? 0.89 : 0.78; s.carryHeavy = !belt; for (let i = 0; i < secs * 60; i++) stepPlayer(s, { seq: i + 1, mx: 0, mz: 1, yaw: Math.PI / 2, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false } as never, arena!, gear); return { left: s.stamina, far: s.x - x, winded: s.winded }; }, SL = 1 << 10;
  const bare = walk(0, 8), sling = walk(SL, 8), belt = walk(BIT.belt, 8); assert.ok(bare.left < 0.6 && bare.left > 0.3, `${bare.left}`); assert.ok(sling.left > 0.8 && Math.abs(sling.far - bare.far) < 0.3, "no quicker"); assert.ok(belt.far > bare.far + 3, "quicker"); assert.equal(belt.left, 1);
  const long = walk(0, 22), longSling = walk(SL, 22); assert.ok(long.winded && !longSling.winded && longSling.far > long.far + 4, `${long.far} ${longSling.far}`); void WEAR_SLING;
});
test("RB37: nicked, you lose what you had ON; what was in the drawer is safe", { skip }, () => {
  const { sim, p, at, run } = make(2000), pad = YARD.buyPad!; let seq = 500; at(pad.x, pad.z); for (const id of ["belt", "backpack", "shoes"]) { sim.action(0, { seq: ++seq, k: "buy", item: N(id) }); run(0.05); }
  sim.bust(0, 0); run(0.1); assert.equal(p.gear, 0); assert.equal(p.owned, BIT.belt); assert.deepEqual(sim.check(), []);
});
