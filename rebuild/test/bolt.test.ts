// RB19: BOLT FROM THE BLUE, the mechanic's (Blake: "cool cars on hoists, tool boxes, grime"; a button on each hoist
// DROPS the car; wheels come off the cars; the engine on the pallet is the prize). City map only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, type SimEvent } from "../src/sim/sim.ts";
import { StaffMode } from "../src/sim/staff.ts";
import { PLACED, MAP } from "../src/sim/scene.ts";
import { toWorld, inShop } from "../src/sim/shops.ts";
import { BOLT, BAYS, BAY_V, HOIST, HOIST_CAR, hoistY } from "../src/sim/shops5.ts";
import { analyse } from "../src/sim/shopcheck.ts";
import { LOOT, kindOf } from "../src/sim/loot.ts";

// (RB29 on: the city opens with four shops and the mechanic's isn't one of them yet. These come back by themselves the day it is placed.)
const skip = MAP !== "city" || !PLACED.some((s) => s.plan === BOLT);
const still = (seq: number, o: object = {}) => ({ seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...o });
function setup() {
  const sim = new Sim(7), placed = PLACED.find((s) => s.plan === BOLT)!;
  sim.addPlayer("A"); sim.addPlayer("B");
  const events: SimEvent[] = [];
  let seq = 0;
  const run = (ticks: number, input: (slot: number) => object = () => ({})) => { for (let i = 0; i < ticks; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, still(seq, input(p.slot))); sim.step(); events.push(...sim.drainEvents()); } };
  const put = (slot: number, u: number, v: number) => { const m = sim.players.get(slot)!.move, [x, z] = toWorld(placed, u, v); m.x = x; m.z = z; m.vx = m.vz = 0; };
  const act = (slot: number, k: string, item?: number) => sim.action(slot, { seq: ++seq, k, item } as never);
  const k0 = sim.hoistAt.findIndex((h) => PLACED[h.shop] === placed);
  const press = (slot: number, bay: number) => { put(slot, BAYS[bay] + HOIST.button[0], BAY_V + HOIST.button[1] - 0.4); act(slot, "hoist", k0 + bay); };
  const wheelsOf = (bay: number) => sim.items.filter((it) => it.kind === kindOf("alloy_wheel") && Math.abs(Math.hypot(it.homeX - sim.hoistAt[k0 + bay].x, it.homeZ - sim.hoistAt[k0 + bay].z) - Math.hypot(HOIST_CAR.wheelU, HOIST_CAR.wheelV)) < 0.05);
  const pu = (slot: number) => { const m = sim.players.get(slot)!.move; return m; };
  return { sim, placed, events, run, put, act, press, wheelsOf, k0, pu, staff: sim.staff.list.filter((s) => PLACED[s.shop] === placed), of: (t: string) => events.filter((e) => e.t === t) };
}

test("the plan: a parts shop and three bays; nothing unreachable; six doors; the engine can be dragged out; 12 wheels and the prize", { skip }, () => {
  const r = analyse(BOLT);
  assert.deepEqual(r.problems, []);
  assert.equal(BOLT.doors.length, 6);
  assert.equal(BOLT.hoists!.length, 3);
  assert.ok(r.mainAisle >= 1.9, `the way to the engine is ${r.mainAisle.toFixed(2)} m at its tightest`);
  assert.ok(r.exits.filter((e) => e.bulkyWidth >= r.bulkyNeeds).length >= 4, "the engine fits out of the roller doors and the back");
  assert.equal(BOLT.W * BOLT.D, 448, "twice an ordinary shop's floor (224 m2)");
  for (const l of [...BOLT.loot, BOLT.centre]) assert.ok(inShop(BOLT, l.u, l.v) && LOOT[kindOf(l.item)], l.item);
  assert.equal(BOLT.loot.filter((l) => l.item === "alloy_wheel").length, 12);
  assert.equal(BOLT.centre.item, "crated_engine");
  // the posts leave the aisles between the bays clear, and a car's place is clear of every fixture
  for (const u of BAYS) for (const f of BOLT.fixtures) { if (f.kind === "hoist") continue; assert.ok(f.u > u + HOIST_CAR.halfW + 0.3 || f.u + f.w < u - HOIST_CAR.halfW - 0.3 || f.v > BAY_V + HOIST_CAR.halfLen + 0.2 || f.v + f.d < BAY_V - HOIST_CAR.halfLen - 0.2, `a ${f.kind} at (${f.u}, ${f.v}) is where bay ${u}'s car comes down`); }
});

test("a raised car's wheels are out of reach; the button brings it down in a blink; then they come off; send it back up and the rest ride with it", { skip }, () => {
  const t = setup(), ws = t.wheelsOf(0);
  assert.equal(ws.length, 4);
  assert.ok(ws.every((w) => w.y === HOIST.top), "the red car starts up");
  assert.ok(t.wheelsOf(2).every((w) => w.y === 0) && t.wheelsOf(2).length === 3, "the black car starts down, a wheel short");
  const [ux, uz] = [BAYS[0] - HOIST_CAR.wheelU - 0.9, BAY_V - HOIST_CAR.wheelV];
  t.put(0, ux, uz); t.act(0, "grab", ws.find((w) => Math.hypot(w.x - toWorld(t.placed, ux + 0.9, uz)[0], w.z - toWorld(t.placed, ux + 0.9, uz)[1]) < 0.1)!.id); t.run(40);
  assert.equal(t.sim.players.get(0)!.held, 0, "can't reach a wheel 2.3 m up");
  // the button: not from across the shop
  t.put(0, 2, 2); t.act(0, "hoist", t.k0); t.run(5);
  assert.equal(t.sim.hoists[t.k0].up, true, "too far from the button");
  t.press(0, 0); t.run(1);
  assert.equal(t.sim.hoists[t.k0].up, false);
  t.act(0, "hoist", t.k0); t.run(5);
  assert.equal(t.sim.hoists[t.k0].up, false, "pressing it again while it moves does nothing");
  t.run(Math.round((HOIST.drop + HOIST.warn) * 60) + 2);
  assert.equal(hoistY(t.sim.hoists[t.k0], t.sim.tick), 0);
  assert.ok(ws.every((w) => w.y === 0), "its wheels came down with it");
  const hev = t.of("hoist") as Extract<SimEvent, { t: "hoist" }>[];
  assert.deepEqual(hev.map((e) => [e.n, e.up, e.by]), [[t.k0, false, 0]]);
  const w0 = ws.find((w) => Math.hypot(w.x - toWorld(t.placed, ux + 0.9, uz)[0], w.z - toWorld(t.placed, ux + 0.9, uz)[1]) < 0.1)!;
  t.put(0, ux, uz); t.act(0, "grab", w0.id); t.run(40);
  assert.equal(t.sim.players.get(0)!.held, w0.id, "now it comes off");
  t.act(0, "drop"); t.run(30);
  t.press(0, 0); t.run(Math.round(HOIST.rise * 60) + 3);
  assert.equal(t.sim.hoists[t.k0].up, true);
  assert.ok(ws.filter((w) => w !== w0).every((w) => w.y === HOIST.top), "the three still on it went back up");
  assert.ok(w0.y < 0.5, "the one you took stayed on the floor");
});

test("stand under a car when it is dropped and you are flattened (once) and spat out; the mechanic under it goes down too; nobody beside it is hurt", { skip }, () => {
  const t = setup(), mech = t.staff.find((s) => s.yard)!;
  assert.ok(mech, "there is a mechanic");
  assert.ok(Math.abs(mech.x - t.sim.hoistAt[t.k0].x) < HOIST_CAR.halfW && Math.abs(mech.z - t.sim.hoistAt[t.k0].z) < HOIST_CAR.halfLen, "he works under the red car");
  t.put(1, BAYS[0] + 0.3, BAY_V + 1.0); // B is under it
  t.press(0, 0); // A is at the button, beside it
  t.run(Math.round((HOIST.drop + HOIST.warn) * 60) + 6);
  const sp = t.of("splat") as Extract<SimEvent, { t: "splat" }>[];
  assert.deepEqual(sp.map((e) => [e.p, e.car]), [[1, -2]]);
  assert.ok(t.pu(1).knockT > 0, "B is on the floor");
  assert.ok(t.pu(0).knockT <= 0, "A, at the button, is fine");
  assert.equal(mech.mode, StaffMode.Down, "and so is the mechanic");
  t.run(90);
  const b = t.pu(1), h = t.sim.hoistAt[t.k0], fx = Math.sin(h.yaw), fz = Math.cos(h.yaw);
  assert.ok(Math.abs((b.x - h.x) * fz - (b.z - h.z) * fx) > HOIST_CAR.halfW, "B ended up out from under it");
});

test("a car on the floor is in your way; a car in the air isn't", { skip }, () => {
  const t = setup(), m = t.pu(0);
  /** walk straight down a bay from its door: how near the car's middle you got, and how far in */
  const walk = (bay: number) => {
    t.put(0, BAYS[bay], 1.0);
    const [x1, z1] = toWorld(t.placed, BAYS[bay], 30), [cx, cz] = toWorld(t.placed, BAYS[bay], BAY_V), [dx, dz] = toWorld(t.placed, BAYS[bay], 1.0), yaw = Math.atan2(x1 - m.x, z1 - m.z);
    let near = 99, deep = 0;
    for (let i = 0; i < 240; i++) { t.run(1, (s) => (s === 0 ? { mz: 1, yaw } : {})); near = Math.min(near, Math.hypot(m.x - cx, m.z - cz)); deep = Math.max(deep, Math.hypot(m.x - dx, m.z - dz)); }
    return { near, deep };
  };
  const under = walk(1);
  assert.ok(under.near < 0.3 && under.deep > 10, `straight through bay 2, under the blue car (${under.near.toFixed(2)} m from its middle, ${under.deep.toFixed(1)} m in)`);
  const blocked = walk(2);
  assert.ok(blocked.near > 0.9, `the black car is down: you never got nearer its middle than ${blocked.near.toFixed(2)} m`);
});

test("the big roller tool chest: it starts in the workshop with three tools on its lid; R takes its handle and it comes with you, tools and all", { skip }, async () => {
  const { CHEST_ID, CHEST_LIFT } = await import("../src/sim/gear.ts");
  const t = setup(), chest = t.sim.trolleys.find((c) => c.id === CHEST_ID)!;
  assert.ok(chest && chest.chest && chest.state === 1, "it is there, on its wheels");
  const [cx, cz] = toWorld(t.placed, BOLT.chest!.u, BOLT.chest!.v);
  assert.ok(Math.hypot(chest.x - cx, chest.z - cz) < 0.01);
  assert.equal(chest.load.length, 3);
  const load = chest.load.map((id) => t.sim.items.find((i) => i.id === id)!);
  assert.deepEqual(load.map((i) => LOOT[i.kind].id).sort(), ["impact_wrench", "impact_wrench", "toolbox"]);
  assert.ok(load.every((i) => i.y > CHEST_LIFT + 0.3), "they sit on its lid, not inside it");
  // take the handle from the street side and wheel it out of bay 2's door
  t.put(0, BOLT.chest!.u, BOLT.chest!.v - 1.1);
  t.pu(0).yaw = Math.atan2(chest.x - t.pu(0).x, chest.z - t.pu(0).z);
  t.act(0, "push"); t.run(3);
  assert.equal(t.sim.players.get(0)!.pushing, CHEST_ID);
  const [ox, oz] = toWorld(t.placed, BAYS[1], -6), yaw = Math.atan2(ox - t.pu(0).x, oz - t.pu(0).z);
  t.run(60 * 6, (s) => (s === 0 ? { mz: 1, yaw } : {}));
  const [u1, v1] = [chest.x, chest.z];
  assert.ok(Math.hypot(u1 - cx, v1 - cz) > 6, `it has gone ${Math.hypot(u1 - cx, v1 - cz).toFixed(1)} m`);
  assert.equal(chest.load.length, 3, "nothing fell off");
  assert.ok(load.every((i) => Math.hypot(i.x - chest.x, i.z - chest.z) < 0.6), "the tools came with it");
  t.act(0, "push"); t.run(3);
  assert.equal(t.sim.players.get(0)!.pushing, 0, "R again lets go");
});

test("RB19.1: a buzzer's warning before the drop; the last wheel off a car on the floor makes it sag; the mechanic comes after a thief he sees", { skip }, () => {
  let t = setup();
  t.press(0, 0); t.run(Math.round(HOIST.warn * 60) - 2);
  assert.equal(hoistY(t.sim.hoists[t.k0], t.sim.tick), HOIST.top, "it hasn't moved yet: that's the buzzer");
  t.run(Math.round(HOIST.drop * 60) + 6);
  assert.equal(hoistY(t.sim.hoists[t.k0], t.sim.tick), 0);
  // the black car has three wheels on: take them all (a fresh match: nobody has dropped a car on the mechanic)
  t = setup();
  const ws = t.wheelsOf(2);
  assert.equal(t.sim.wheelsOn(t.k0 + 2), 3);
  const mech0 = t.staff.find((s) => s.yard)!; let chased = false, nabbed = false;
  for (const w of ws) { const [u, v] = [w.homeX, w.homeZ]; const m = t.pu(1); m.x = u + (u > t.sim.hoistAt[t.k0 + 2].x ? 1 : -1) * 0.9; m.z = v; t.act(1, "grab", w.id); for (let i = 0; i < 40; i++) { t.run(1); chased ||= mech0.mode === StaffMode.Chase; } if (t.of("nab").length) nabbed = true; if (!nabbed) assert.equal(t.sim.players.get(1)!.held, w.id); if (w !== ws[ws.length - 1]) { t.act(1, "drop"); t.run(20); w.x += 3; } }
  assert.equal(t.sim.wheelsOn(t.k0 + 2), 0);
  assert.deepEqual((t.of("sag") as { n: number }[]).map((e) => e.n), [t.k0 + 2], "it sagged once, on the last one");
  const sp = t.of("spotted") as Extract<SimEvent, { t: "spotted" }>[];
  assert.ok(sp.length > 0, "somebody saw all that");
  assert.equal(sp[0].how, "call", "a mid shop: the police are called");
  assert.ok(t.sim.players.get(1)!.heat >= 1);
  assert.ok(chased || nabbed, "and the mechanic comes after you himself");
});
