// RB15 stage 2: DIRTY TRICKS. Runs on the city (BFB_MAP=city): the yard has no alley dealer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState } from "../src/sim/sim.ts";
import { yardArena, MAP, YARD, PLACED } from "../src/sim/scene.ts";
import { GEAR, TRICKS, TRICK_FX } from "../src/sim/gear.ts";
import { LOOT, kindOf } from "../src/sim/loot.ts";
import { CopMode, Nav } from "../src/sim/cops.ts";
import { COPS } from "../src/sim/tune.ts";
import { toWorld } from "../src/sim/shops.ts";
import { STATION } from "../src/sim/station.ts";

const skip = MAP === "city" ? false : "the city map only";
const arena = MAP === "city" ? yardArena() : undefined;
const N = (id: string) => GEAR.length + TRICKS.findIndex((t) => t.id === id) + 1;
const make = (names = ["Blake"]) => {
  const sim = new Sim(5, arena), ps = names.map((n) => sim.addPlayer(n)!), seq = ps.map(() => 0);
  for (const p of ps) { p.cash = 300; sim.ledger.push({ tick: 0, slot: p.slot, rec: 9000 + p.slot, kind: 0, cash: 300, salvaged: false }); }
  const at = (p: (typeof ps)[number], x: number, z: number) => { p.move.x = x; p.move.z = z; p.move.vx = p.move.vz = 0; };
  const act = (p: (typeof ps)[number], a: object) => sim.action(p.slot, { seq: ++seq[p.slot], ...a } as never);
  const run = (s: number, inp: (slot: number, i: number) => object = () => ({})) => { const ev: { t: string }[] = []; for (let i = 0; i < Math.round(s * 60); i++) { for (const p of ps) sim.pushInput(p.slot, { seq: sim.tick + 1, ...inp(p.slot, i) }); sim.step(); ev.push(...sim.drainEvents()); } return ev as ({ t: string } & Record<string, unknown>)[]; };
  const buy = (p: (typeof ps)[number], id: string) => { const pad = YARD.tricksPad!; at(p, pad.x, pad.z); act(p, { k: "buy", item: N(id) }); run(0.1); return sim.item(p.held); };
  return { sim, ps, at, act, run, buy };
};
/** an open stretch of pavement on the plaza, clear of everything */
const OPEN = process.env.BFB_SQUARE ? { x: 19, z: 0 } : { x: 4, z: 4 }; // (RB28: the clock tower stands in the middle of the square)

test("the dealer is down a low-district alley near the roundabout, somewhere you can walk to and stand", { skip }, () => {
  const pad = YARD.tricksPad!, k = YARD.tricksKeeper!;
  assert.ok(Math.max(Math.abs(pad.x), Math.abs(pad.z)) < 72, "in the low district");
  const nav = new Nav(arena!, YARD.half);
  assert.ok(nav.free(pad.x, pad.z), "nothing solid where you stand");
  for (const f of YARD.forts) assert.ok(nav.path(f.mat.x, f.mat.z, pad.x, pad.z), "a way there from every fort");
  assert.ok(Math.hypot(k.x - pad.x, k.z - pad.z) < 1.6);
});

test("buying: it goes in your HANDS (they must be empty), it costs next to nothing, it can't be banked or sold", { skip }, () => {
  const { sim, ps: [p], at, act, run, buy } = make();
  const peel = buy(p, "peel")!;
  assert.equal(LOOT[peel.kind].id, "trick_peel"); assert.equal(peel.state, ItemState.Held);
  assert.equal(p.cash, 300 - TRICKS[0].price); assert.equal(sim.stock[N("peel") - 1], TRICKS[0].stock - 1);
  act(p, { k: "buy", item: N("horn") }); run(0.1);
  assert.equal(p.cash, 300 - TRICKS[0].price, "hands full: nothing bought");
  // home with it: it isn't loot
  const f = YARD.forts[p.slot]; at(p, f.mat.x, f.mat.z); act(p, { k: "bank" }); run(0.1);
  assert.equal(p.held, peel.id); assert.equal(p.bank.length, 0);
  assert.equal(LOOT[peel.kind].cash, 0);
  assert.deepEqual(sim.check(), []);
});

test("a banana peel: harmless for a second, then whoever steps on it goes over; yours can get you; it's gone once sprung", { skip }, () => {
  const { sim, ps: [a, b], at, act, run, buy } = make(["Blake", "Tyson"]);
  const peel = buy(a, "peel")!;
  at(a, OPEN.x, OPEN.z); at(b, OPEN.x + 20, OPEN.z + 20);
  act(a, { k: "drop" });
  let ev = run(0.5);
  assert.equal(peel.state, ItemState.World);
  assert.ok(!ev.some((e) => e.t === "trap"), "the one who dropped it is safe for a second");
  // Tyson is hurrying past with something in his hands
  const loot = sim.items.find((i) => i.state === ItemState.World && i.id > 1 && LOOT[i.kind].carry === "drag" && LOOT[i.kind].shop !== "dirty_tricks")!;
  loot.state = ItemState.Held; loot.owner = b.slot; b.held = loot.id;
  run(1.2);
  at(b, peel.x, peel.z);
  ev = run(0.2);
  const trap = ev.find((e) => e.t === "trap");
  assert.ok(trap && trap.p === b.slot && trap.by === a.slot && trap.what === "peel");
  assert.ok(b.move.knockT > 0); assert.equal(b.held, 0, "and he spilled what he was carrying");
  assert.equal(peel.state, ItemState.Gone, "one use");
  // your own: buy another, drop it, wait, step on it
  const mine = buy(a, "peel")!; at(a, OPEN.x - 3, OPEN.z); act(a, { k: "drop" }); run(0.3);
  at(a, OPEN.x - 8, OPEN.z); run(1.5); at(a, mine.x, mine.z);
  ev = run(0.2);
  assert.ok(ev.some((e) => e.t === "trap" && e.p === a.slot && e.by === a.slot), "your own peel gets you");
  assert.deepEqual(sim.check(), []);
});

test("a bag of marbles: thrown, it makes a patch that takes everyone who runs over it, for a quarter of a minute", { skip }, () => {
  const { ps: [a, b, c], at, act, run, buy } = make(["Blake", "Tyson", "Mia"]);
  const bag = buy(a, "marbles")!;
  at(a, OPEN.x, OPEN.z); at(b, OPEN.x + 2, OPEN.z + 9); at(c, OPEN.x + 2, OPEN.z - 9); // (all on the plaza: no cars)
  act(a, { k: "drop" }); run(1.8);
  at(a, OPEN.x - 8, OPEN.z + 4);
  // two run through it one after the other; one tiptoes
  const go = (p: typeof a) => { at(p, bag.x - 4, bag.z); return run(1.2, (slot) => (slot === p.slot ? { mz: 1, yaw: Math.PI / 2 } : {})).some((e) => e.t === "trap" && e.p === p.slot && e.what === "marbles"); };
  assert.ok(go(b), "the first runner goes over");
  assert.ok(go(c), "and the second: the marbles are still there");
  assert.equal(bag.state, ItemState.World);
  at(a, bag.x, bag.z);
  assert.ok(!run(0.3).some((e) => e.t === "trap" && e.p === a.slot), "walk over them slowly and you're fine");
  at(a, OPEN.x - 8, OPEN.z + 4);
  run(TRICK_FX.marblesFor);
  assert.equal(bag.state, ItemState.Gone, "swept away after a while");
});

test("the rubber chicken: one swing floors whoever is in front, from further than a fist; then it's gone", { skip }, () => {
  const { sim, ps: [a, b], at, act, run, buy } = make(["Blake", "Tyson"]);
  const chicken = buy(a, "chicken")!;
  at(a, OPEN.x, OPEN.z); at(b, OPEN.x + 1.9, OPEN.z); // (too far for a fist: reach 1.35 m)
  act(a, { k: "use", yaw: Math.PI / 2 });
  const ev = run(0.1);
  assert.ok(ev.some((e) => e.t === "use" && e.what === "chicken" && e.hit === true));
  assert.ok(b.move.knockT > 0, "floored");
  assert.equal(a.held, 0); assert.equal(chicken.state, ItemState.Gone);
  assert.deepEqual(sim.check(), []);
});

test("the air horn: everyone near staggers and drops what they hold; it isn't loot for long", { skip }, () => {
  const { sim, ps: [a, b, c], at, act, run, buy } = make(["Blake", "Tyson", "Mia"]);
  buy(a, "horn");
  at(a, OPEN.x, OPEN.z); at(b, OPEN.x + 4, OPEN.z); at(c, OPEN.x + 30, OPEN.z);
  for (const p of [b, c]) { const loot = sim.items.find((i) => i.state === ItemState.World && i.id > 1 && LOOT[i.kind].carry === "drag" && LOOT[i.kind].shop !== "dirty_tricks")!; loot.x = p.move.x + 1.2; loot.z = p.move.z; loot.y = 0; loot.state = ItemState.Held; loot.owner = p.slot; p.held = loot.id; }
  act(a, { k: "use", yaw: 0 });
  const ev = run(0.1);
  assert.ok(ev.some((e) => e.t === "use" && e.what === "horn"));
  assert.equal(b.held, 0, "the near one dropped it"); assert.ok(b.move.stumbleT > 0);
  assert.notEqual(c.held, 0, "the far one didn't hear a thing");
  assert.equal(a.held, 0);
  assert.deepEqual(sim.check(), []);
});

test("they work on the police: a cop goes over on a peel, and the one who laid it is wanted for it", { skip }, () => {
  const { sim, ps: [a], at, act, run, buy } = make();
  const peel = buy(a, "peel")!;
  const st = PLACED.find((s) => s.plan === STATION)!, [x, z] = toWorld(st, 12, -9);
  at(a, x, z); act(a, { k: "drop" }); run(1.6);
  at(a, x + 3, z);
  { const c = sim.cops.list[4]; [c.x, c.z] = toWorld(st, 6.5, -2.2); c.beat = [[c.x, c.z]]; c.bi = 1; c.pause = 1e9; } // (a cop outside the station, as there used to be)
  // be wanted, so a cop comes; he runs straight over the peel on his way
  a.heat = 1;
  let down = false;
  for (let i = 0; i < 60 * 20 && !down; i++) { sim.pushInput(a.slot, { seq: sim.tick + 1 }); sim.step(); for (const e of sim.drainEvents()) if (e.t === "trap" && e.cop >= 0) down = true; if (i % 30 === 0 && peel.state === ItemState.World) { const c = sim.cops.list.find((k) => k.target === a.slot); if (c && c.mode === CopMode.Chase) { peel.x = (c.x + a.move.x) / 2; peel.z = (c.z + a.move.z) / 2; } } }
  assert.ok(down, "a cop went over");
  assert.ok(sim.cops.list.some((c) => c.mode === CopMode.Down));
  assert.equal(a.heat, Math.min(COPS.heatMax, 1 + COPS.heatPunch), "more wanted for it");
  void kindOf;
});

test("pedestrians slip on a peel too (and it's gone)", { skip }, async () => {
  const { CROWD_COUNT } = await import("../src/sim/crowd.ts");
  const { sim, ps: [a], at, act, run, buy } = make();
  const peel = buy(a, "peel")!;
  at(a, OPEN.x, OPEN.z); act(a, { k: "drop" }); run(1.6);
  at(a, -13, -6);
  // put it in front of a pedestrian, a few steps ahead of them
  const w = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0, mood: 0 };
  // (whoever is out walking just now: each pedestrian has a day of their own, and may be stood at a window)
  let who = -1;
  for (let k = 0; k < CROWD_COUNT && who < 0; k++) { sim.crowd.at(k, sim.tick, w); const x0 = w.x, z0 = w.z, s0 = w.speed; sim.crowd.at(k, sim.tick + 90, w); if (s0 > 0 && w.speed > 0 && Math.hypot(w.x - x0, w.z - z0) > 1.5) who = k; }
  assert.ok(who >= 0, "somebody is out walking");
  sim.crowd.at(who, sim.tick + 90, w);
  peel.x = w.x; peel.z = w.z; peel.y = 0;
  const ev = run(2.5);
  assert.ok(ev.some((e) => e.t === "npc" && e.how === "trap" && Number(e.id) >= 0), "a pedestrian went over (them, or whoever got there first)");
  assert.equal(peel.state, ItemState.Gone);
});
