// RB15 stage 3: THE SHOPPING TROLLEY. Runs on the city (BFB_MAP=city): the yard has no BUY stall.
// Blake: you push it and it's a thing in the world; one heavy thing and three hand-sized ride in it; a punch tips it
// over, anyone can wheel it away, it's useless on stairs and grass, cars send it flying.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, type SimItem } from "../src/sim/sim.ts";
import { yardArena, MAP, YARD } from "../src/sim/scene.ts";
import { SHOP_SIZE, TROLLEY } from "../src/sim/gear.ts";
import { LOOT } from "../src/sim/loot.ts";
import { CAR_COUNT } from "../src/sim/cars.ts";
import { CROWD_COUNT } from "../src/sim/crowd.ts";

const skip = MAP === "city" ? false : "the city map only";
const arena = MAP === "city" ? yardArena() : undefined;
const make = (names = ["Blake"], cash = 1000) => {
  const sim = new Sim(7, arena), ps = names.map((n) => sim.addPlayer(n)!), seq = ps.map(() => 0);
  for (const p of ps) { p.cash = cash; sim.ledger.push({ tick: 0, slot: p.slot, rec: 9000 + p.slot, kind: 0, cash, salvaged: false }); }
  const at = (p: (typeof ps)[number], x: number, z: number, yaw = 0) => { p.move.x = x; p.move.z = z; p.move.y = 0; p.move.yaw = yaw; p.move.vx = p.move.vz = 0; };
  const act = (p: (typeof ps)[number], a: object) => sim.action(p.slot, { seq: ++seq[p.slot], ...a } as never);
  const yaws = ps.map(() => 0);
  const run = (s: number, inp: (slot: number, i: number) => object = () => ({})) => {
    const ev: { t: string; [k: string]: unknown }[] = [];
    for (let i = 0; i < Math.round(s * 60); i++) {
      for (const p of ps) { const o = inp(p.slot, i) as { yaw?: number }; if (o.yaw !== undefined) yaws[p.slot] = o.yaw; sim.pushInput(p.slot, { seq: sim.tick + 1, yaw: yaws[p.slot], ...o }); }
      sim.step(); ev.push(...(sim.drainEvents() as never[]));
      assert.deepEqual(sim.check(), []);
    }
    return ev;
  };
  /** buy the trolley at RITA's, then stand somewhere with it */
  const buy = (p: (typeof ps)[number]) => { const pad = YARD.buyPad!; at(p, pad.x, pad.z); act(p, { k: "buy", item: SHOP_SIZE + 1 }); run(0.1); return sim.trolleys.find((t) => t.pusher === p.slot)!; };
  /** some loot of this carry class, put down by this spot */
  const used = new Set<number>();
  const loot = (carry: string, x: number, z: number): SimItem => {
    const it = sim.items.find((i) => i.state === ItemState.World && i.id > 1 && !used.has(i.id) && LOOT[i.kind].carry === carry && LOOT[i.kind].shop !== "dirty_tricks" && LOOT[i.kind].shop !== "police_evidence")!;
    used.add(it.id); it.x = x; it.z = z; it.y = 0; it.rest = true; it.vx = it.vy = it.vz = 0;
    return it;
  };
  /** (RB31.2: small things go in your pockets first, so a test about the basket starts with full ones) */
  const fill = (p: (typeof ps)[number]) => { while (p.pockets.length < 4) { const it = loot("pocket", p.move.x, p.move.z); it.state = ItemState.Pocket; it.owner = p.slot; it.rest = false; p.pockets.push(it.id); } };
  return { sim, ps, at, act, run, buy, loot, yaws, fill };
};
/** an open stretch of paving on the plaza in the middle of the roundabout */
const SQ = !!process.env.BFB_SQUARE;
const OPEN = process.env.BFB_SQUARE ? { x: 19, z: 0 } : { x: 3, z: -6 }; // (RB28: the clock tower stands in the middle of the square)

test("RITA sells it: dear, one a day, wheeled out with your hands on it", { skip }, () => {
  const { sim, ps: [p, q], at, act, run, buy } = make(["Blake", "Tyson"]);
  at(q, OPEN.x, OPEN.z);
  const t = buy(p);
  assert.ok(t, "a trolley, and Blake is pushing it");
  assert.equal(t.state, 1); assert.equal(p.pushing, t.id);
  assert.equal(p.cash, 1000 - TROLLEY.price); assert.equal(sim.stock[SHOP_SIZE], 0);
  const d = Math.hypot(t.x - p.move.x, t.z - p.move.z);
  assert.ok(d > 0.3 && d <= TROLLEY.ahead + 0.01, `it's just ahead of you (${d.toFixed(2)} m)`);
  // sold out for today
  at(q, YARD.buyPad!.x, YARD.buyPad!.z); act(q, { k: "buy", item: SHOP_SIZE + 1 }); run(0.1);
  assert.equal(q.cash, 1000); assert.equal(q.pushing, 0);
});

test("pushing: a bit slower than walking free, no jumping, hopeless on grass, and it goes where you go", { skip }, () => {
  const walk = (push: boolean, x: number, z: number, yaw: number) => {
    const { ps: [p], at, act, run, buy, sim } = make();
    const t = push ? buy(p) : null;
    at(p, x, z, yaw); run(0.3, () => ({ yaw }));
    const x0 = p.move.x, z0 = p.move.z;
    run(1.5, () => ({ mz: 1, yaw, jump: push }));
    if (t) { assert.equal(p.pushing, t.id, "still on the handle"); assert.ok(Math.hypot(t.x - p.move.x, t.z - p.move.z) <= TROLLEY.ahead + 0.01); assert.ok(p.move.y < 0.05, "no jumping with a trolley"); }
    void act; void sim;
    return Math.hypot(p.move.x - x0, p.move.z - z0);
  };
  const free = walk(false, -6, -6, 0), hard = walk(true, -6, -6, 0);
  assert.ok(hard < free * 0.95 && hard > free * 0.7, `on paving: ${hard.toFixed(2)} m against ${free.toFixed(2)} m free`);
  const grass = walk(true, 22, 22, Math.PI / 4 + Math.PI); // on the roundabout's green, heading for the middle
  assert.ok(grass < hard * 0.6, `on grass: ${grass.toFixed(2)} m against ${hard.toFixed(2)} m on paving`);
});

test("loading: E puts loot straight in the basket; it holds one heavy thing and two small ones; it all rides along", { skip }, () => {
  const { sim, ps: [p], at, act, run, buy, loot, fill } = make();
  const t = buy(p);
  at(p, OPEN.x, OPEN.z); run(0.2);
  const hands = [0, 1, 2, 3].map(() => loot("pocket", OPEN.x + 0.8, OPEN.z)), heavy = [0, 1].map(() => loot("drag", OPEN.x - 0.8, OPEN.z));
  { const one = loot("pocket", OPEN.x + 0.6, OPEN.z + 0.4); act(p, { k: "grab", item: one.id }); run(0.5); assert.equal(one.state, ItemState.Pocket, "a small thing goes in your pocket while there is room"); }
  fill(p);
  for (const it of [hands[0], hands[1], heavy[0]]) { act(p, { k: "grab", item: it.id }); run(0.5); assert.equal(it.cart, t.id, `${LOOT[it.kind].name} is in the trolley`); assert.equal(it.state, ItemState.World); }
  assert.equal(p.held, 0, "your hands stay on the handle"); assert.equal(t.load.length, 3);
  // full: no third small thing, no second heavy one
  assert.equal(sim.canTake(p, hands[3]), false); assert.equal(sim.canTake(p, heavy[1]), false);
  act(p, { k: "grab", item: hands[3].id }); run(0.5); assert.equal(t.load.length, 3);
  // off we go: everything is still in the basket at the other end
  run(2, () => ({ mz: 1, yaw: Math.PI }));
  for (const id of t.load) { const it = sim.item(id)!; assert.ok(Math.hypot(it.x - t.x, it.z - t.z) < 0.5 && it.y > 0.3, "riding in the basket"); }
  // let go (R): it stays put, loaded, and R with something in your hands puts that in a parked one
  act(p, { k: "push" }); run(0.1);
  assert.equal(p.pushing, 0); assert.equal(t.pusher, -1); assert.equal(t.load.length, 3);
  act(p, { k: "grab", item: hands[0].id }); run(0.5);
  assert.equal(p.held, hands[0].id, "lifted out again"); assert.equal(t.load.length, 2); assert.ok(!hands[0].cart);
  act(p, { k: "push" }); run(0.1);
  assert.equal(p.held, 0); assert.equal(hands[0].cart, t.id); assert.equal(p.pushing, 0, "that R loaded it; it didn't take the handle");
});

test("home: banking at your fort banks what's in the trolley you're pushing too", { skip }, () => {
  const { sim, ps: [p], at, act, run, buy, loot, fill } = make();
  const t = buy(p);
  at(p, OPEN.x, OPEN.z); run(0.2);
  fill(p); const a = loot("pocket", OPEN.x + 0.8, OPEN.z), b = loot("drag", OPEN.x - 0.8, OPEN.z);
  for (const it of [a, b]) { act(p, { k: "grab", item: it.id }); run(0.5); }
  assert.equal(t.load.length, 2);
  const f = YARD.forts[p.slot]; at(p, f.mat.x, f.mat.z); run(0.1);
  act(p, { k: "bank" }); run(0.1);
  assert.equal(p.bank.length, 2 + 4, "and your pockets"); assert.equal(t.load.length, 0);
  assert.equal(a.state, ItemState.Gone); assert.ok(!a.cart);
  assert.equal(p.pushing, t.id, "and you still have the trolley");
  void sim;
});

test("a punch tips it over: the load spills, the pusher staggers, and once it's back on its wheels ANYONE can wheel it off", { skip }, () => {
  const { sim, ps: [a, b], at, act, run, buy, loot, fill } = make(["Blake", "Tyson"]);
  at(b, OPEN.x + 30, OPEN.z);
  const t = buy(a);
  at(a, OPEN.x, OPEN.z); run(0.2);
  fill(a); const l1 = loot("pocket", OPEN.x + 0.8, OPEN.z), l2 = loot("drag", OPEN.x - 0.8, OPEN.z);
  for (const it of [l1, l2]) { act(a, { k: "grab", item: it.id }); run(0.5); }
  // Tyson steps up beside the trolley and thumps it
  at(b, t.x + 0.9, t.z); const yaw = Math.atan2(t.x - b.move.x, t.z - b.move.z);
  act(b, { k: "punch", yaw, at: 0 });
  const ev = run(0.6, (s) => (s === b.slot ? { yaw } : {}));
  assert.ok(ev.some((e) => e.t === "tip" && e.by === b.slot && e.car === false), "tipped");
  assert.equal(t.state, 2); assert.equal(t.load.length, 0); assert.equal(a.pushing, 0);
  assert.ok(!l1.cart && !l2.cart && l1.state === ItemState.World, "the load is on the ground");
  assert.ok(Math.hypot(l1.x - t.x, l1.z - t.z) > 0.2, "and has gone flying");
  // nobody can take a trolley that's on its side
  at(b, t.x + 0.9, t.z); act(b, { k: "push" }); run(0.1); assert.equal(b.pushing, 0);
  run(TROLLEY.tipped);
  assert.equal(t.state, 1, "it's stood up again");
  at(b, t.x + 0.9, t.z); act(b, { k: "push" }); run(0.1);
  assert.equal(b.pushing, t.id, "Tyson wheels Blake's trolley away"); assert.equal(t.pusher, b.slot);
  // and Blake can't take it while Tyson has it
  at(a, t.x - 0.9, t.z); act(a, { k: "push" }); run(0.1); assert.equal(a.pushing, 0);
  void sim;
});

test("a car sends it flying, load and all", { skip }, () => {
  const { sim, ps: [p], at, act, run, buy, loot, fill } = make();
  const t = buy(p);
  at(p, OPEN.x, OPEN.z); run(0.2);
  fill(p); const l1 = loot("pocket", OPEN.x + 0.8, OPEN.z);
  act(p, { k: "grab", item: l1.id }); run(0.5);
  act(p, { k: "push" }); run(0.1);
  // (RB41: a car that sees one in time waits for it; this one is shoved out under its nose)
  // park it where a car will be in a moment (Blake stays on the plaza): a car that's rolling, with no pedestrian
  // anywhere near to make it brake first (which car that is depends on the pedestrians' days)
  const w = { x: 0, z: 0 } as never as { x: number; z: number };
  const clear = (i: number) => { const q = sim.cars.at(i, sim.tick + 32, { x: 0, z: 0, yaw: 0, colour: 0 }); if (!sim.cars.go[i] || sim.cars.v[i] < 1) return false;
    for (let k = 0; k < CROWD_COUNT; k++) { sim.crowd.at(k, sim.tick, w as never); if (Math.hypot(w.x - q.x, w.z - q.z) < 25) return false; } return true; };
  const car = Array.from({ length: CAR_COUNT }, (_, i) => i).find(clear)!;
  assert.ok(car !== undefined, "a car with a clear road");
  const c = sim.cars.at(car, sim.tick + 32, { x: 0, z: 0, yaw: 0, colour: 0 });
  t.x = c.x; t.z = c.z; const x0 = t.x, z0 = t.z;
  const ev = run(3);
  assert.ok(ev.some((e) => e.t === "tip" && e.car === true), "run into");
  assert.ok(Math.hypot(t.x - x0, t.z - z0) > 1.5, `it went ${Math.hypot(t.x - x0, t.z - z0).toFixed(1)} m`);
  assert.equal(t.load.length, 0); assert.ok(!l1.cart);
  t.x = OPEN.x + 2; t.z = OPEN.z; // (off the road: the next car along would have it over again)
  run(TROLLEY.tipped + 2);
  assert.equal(t.state, 1);
});

test("you lose your grip when you're knocked down, nicked, or on the stairs", { skip }, () => {
  const { sim, ps: [p], at, act, run, buy } = make();
  const t = buy(p);
  at(p, OPEN.x, OPEN.z); run(0.2);
  p.move.y = 1.2; p.move.grounded = false; run(0.05); // (as if up a few steps)
  assert.equal(p.pushing, 0, "let go on the stairs"); assert.equal(t.pusher, -1);
  run(1);
  at(p, t.x - 0.9, t.z); act(p, { k: "push" }); run(0.1); assert.equal(p.pushing, t.id);
  p.move.knockT = 1; run(0.05);
  assert.equal(p.pushing, 0, "let go when floored");
  run(4);
  at(p, t.x - 0.9, t.z); act(p, { k: "push" }); run(0.1); assert.equal(p.pushing, t.id);
  sim.bust(p.slot, 0); run(0.1);
  assert.equal(p.pushing, 0, "let go when nicked"); assert.ok(p.jailT > 0);
});

test("the same seed and the same play end in the same place", { skip }, () => {
  const go = () => {
    const { sim, ps: [p], at, act, run, buy, loot } = make();
    buy(p); at(p, OPEN.x, OPEN.z); run(0.2);
    const l = loot("pocket", OPEN.x + 0.8, OPEN.z); act(p, { k: "grab", item: l.id }); run(0.5);
    run(2, (_, i) => ({ mz: 1, yaw: i * 0.01 }));
    return sim.hash();
  };
  assert.equal(go(), go());
});

test("it's solid: you can't walk through a parked one (your own you push), and a fast belly slide tips it", { skip }, () => {
  const { sim, ps: [a, b], at, act, run, buy } = make(["Blake", "Tyson"]);
  at(b, OPEN.x + 30, OPEN.z);
  const t = buy(a);
  at(a, SQ ? 14 : -6, SQ ? -4.5 : -6, 0); run(0.2);
  act(a, { k: "push" }); run(0.1); // parked, dead ahead of Blake (north of him)
  assert.equal(t.pusher, -1);
  // Tyson walks straight at it from the far side: he stops against it
  at(b, t.x, t.z + 3, Math.PI);
  run(2, (s) => (s === b.slot ? { mz: 1, yaw: Math.PI } : {}));
  assert.ok(Math.hypot(b.move.x - t.x, b.move.z - t.z) > 0.6, `he's against it, not in it (${Math.hypot(b.move.x - t.x, b.move.z - t.z).toFixed(2)} m)`);
  assert.ok(b.move.z > t.z - 0.2, "and hasn't gone through");
  assert.equal(t.state, 1, "walking into it doesn't tip it");
  // now he takes a run-up and belly-slides into it
  at(b, t.x, t.z + 9, Math.PI);
  const ev = [...run(1.1, (s) => (s === b.slot ? { mz: 1, sprint: true, yaw: Math.PI } : {})), ...run(1.2, (s) => (s === b.slot ? { mz: 1, sprint: true, crouch: true, yaw: Math.PI } : {}))];
  assert.ok(ev.some((e) => e.t === "tip" && e.by === b.slot), "the slide tipped it");
  assert.equal(t.state, 2);
  void sim;
});
