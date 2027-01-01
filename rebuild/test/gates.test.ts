// RB37: PRIVATE PROPERTY. Only with the square and the city: BFB_MAP=city BFB_SQUARE=1
import { test } from "node:test"; import assert from "node:assert/strict";
import { Sim, ItemState, type SimEvent } from "../src/sim/sim.ts"; import { MAP, YARD } from "../src/sim/scene.ts"; import { SQUARE, plotBox } from "../src/sim/square.ts"; import { CLOCK } from "../src/sim/clock.ts";
import { atGate, gateAt, gateLock, GATES, LOCKPICK, overLine } from "../src/sim/gates.ts"; import { bindingPin, pinPos } from "../../shared/src/lockpick.ts"; import { kindOf, LOOT } from "../src/sim/loot.ts"; import { liftable, onShow, RAID } from "../src/sim/raid.ts"; import { fortFrame, inPlot } from "../src/sim/forts.ts"; import { SHOP_SIZE, BIT } from "../src/sim/gear.ts"; import { snareBit } from "../src/sim/snares.ts";
import { Match, idle, walk } from "./harness.ts"; import { HostSession } from "../src/net/host.ts";
const skip = MAP !== "city" || !SQUARE, PLAIN = { ...CLOCK }, DAY = { day: 300, night: 60, prep: 6, start: 0, rounds: 2 };
function clocked<T>(c: Partial<typeof CLOCK>, fn: () => T): T { Object.assign(CLOCK, PLAIN, c); try { return fn(); } finally { Object.assign(CLOCK, PLAIN); } }
const drill = kindOf("power_drill"), tape = kindOf("gold_tape");
type Keys = { mx?: number; mz?: number; yaw?: number; jump?: boolean; sprint?: boolean; crouch?: boolean; dodge?: boolean };
function setup() {
  const sim = new Sim(5); for (const n of ["Owner", "Thief", "Third"]) sim.addPlayer(n); const ev: SimEvent[] = []; let seq = 0, keys: Record<number, Keys> = {};
  const run = (n: number, k: Record<number, Keys> = keys) => { keys = k; for (let i = 0; i < n; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, { seq, mx: 0, mz: 0, yaw: 0, pitch: 0, ...(k[p.slot] ?? {}) } as never); sim.step(); ev.push(...sim.drainEvents()); } };
  const P = (s: number) => sim.players.get(s)!, act = (slot: number, k: string, o: object = {}) => sim.action(slot, { seq: ++seq, k, ...o } as never), put = (s: number, x: number, z: number) => { const m = P(s).move; m.x = x; m.z = z; m.y = 0; m.vx = m.vz = m.vy = 0; m.grounded = true; };
  const g = gateAt(0), atG = (s: number) => put(s, g.x, g.z + g.out * 1.2), IN = g.out > 0 ? Math.PI : 0; run(2);
  /** pick it, the way a careful player would */
  const crack = (s: number) => { for (let i = 0; i < 60 * 25 && P(s).lockOn; i++) { const p = P(s), l = p.lock!, t = (sim.tick - p.lockT0) / 60, pin = l.def.pins[bindingPin(l)], h = pinPos(pin, t); if (h > pin.lo + 0.02 && h < pin.hi - 0.02 && i % 20 === 0 || (h > pin.lo + 0.02 && h < pin.hi - 0.02)) act(s, "pick", { pin: bindingPin(l), t }); run(1); } };
  let rec = 5000; const give = (s: number, kinds: number[]) => { for (const kind of kinds) P(s).bank.push({ id: ++rec, kind, serial: ++sim.serials }); sim.stashRev++; };
  return { sim, ev, run, P, act, put, g, atG, IN, crack, give, of: (t: string) => ev.filter((e) => e.t === t) as never as Record<string, unknown>[] };
}
test("nobody gets in: walking, sprinting, sliding, jumping, with spring boots, off a roof, shoved, from every side, or close behind the owner", { skip }, () => clocked(DAY, () => {
  const t = setup(), b = plotBox(YARD.forts[0]), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  for (const how of [{}, { sprint: true }, { sprint: true, crouch: true }, { sprint: true, jump: true }, { sprint: true, dodge: true }] as Keys[]) for (let k = 0; k < 16; k++) {
    const a = k * 0.3927, x = cx + Math.sin(a) * 19, z = cz + Math.cos(a) * 19; if (how.jump) t.P(1).owned = t.P(1).gear = BIT.springs; t.put(1, x, z); if (how.jump && k % 2) { t.P(1).move.y = 4; t.P(1).move.grounded = false; }
    for (let i = 0; i < 150; i++) { const m = t.P(1).move; t.run(1, { 1: { mz: 1, yaw: Math.atan2(cx - m.x, cz - m.z), ...how, jump: how.jump && i % 20 < 4, crouch: how.crouch && i > 40, dodge: how.dodge && i % 40 === 0 } }); if (i % 30 === 10) { m.vx += Math.sin(Math.atan2(cx - m.x, cz - m.z)) * 9; m.vz += Math.cos(Math.atan2(cx - m.x, cz - m.z)) * 9; } assert.ok(!inPlot(YARD.forts[0], m.x, m.z, 0), `in by ${JSON.stringify(how)} from ${k}`); }
  }
  // at the owner's heels
  t.atG(0); t.put(1, t.g.x, t.g.z + t.g.out * 2.1); t.run(90, { 0: { mz: 1, yaw: t.IN }, 1: { mz: 1, yaw: t.IN, sprint: true } });
  assert.ok(inPlot(YARD.forts[0], t.P(0).move.x, t.P(0).move.z), "the owner walks straight in"); assert.ok(!inPlot(YARD.forts[0], t.P(1).move.x, t.P(1).move.z, 0)); assert.deepEqual(t.sim.check(), []);
}));
test("a lockpick, three pins, ten seconds: in, five seconds at the shelf by DAY, the pick is spent, the owner is told; then the gate shuts and nobody else gets in", { skip }, () => clocked(DAY, () => {
  const t = setup(); t.give(0, [drill, tape]); t.atG(1); t.act(1, "gate", { item: 0 }); t.run(2); assert.ok(!t.P(1).lockOn, "no pick, no go");
  t.P(1).picks = 1; t.act(1, "gate", { item: 0 }); t.run(2); assert.ok(t.P(1).lockOn); assert.equal(t.P(1).lock!.def.pins.length, GATES.pins); t.crack(1);
  assert.equal(t.of("gate").filter((e) => e.how === "open").length, 1); assert.equal(t.P(1).picks, 0); assert.ok(t.sim.letIn(t.P(1), 0) && !t.sim.letIn(t.P(2), 0));
  const f = YARD.forts[0], show = liftable(1, 0, f, onShow(t.P(0).bank)), at = show[0].at; for (let i = 0; i < 200 && Math.hypot(at.x - t.P(1).move.x, at.z - t.P(1).move.z) > 1.5; i++) t.run(1, { 1: { mz: 1, sprint: true, yaw: Math.atan2(at.x - t.P(1).move.x, at.z - t.P(1).move.z) } }); t.run(6, {});
  t.act(1, "lift", { ids: [0, 0, show[0].kind] }); t.run(RAID.secs * 60 + 4); assert.equal(t.of("raid").length, 1, "one thing, inside the ten seconds"); assert.equal(t.P(0).bank.length, 1);
  t.run(GATES.open * 60); assert.ok(!t.sim.letIn(t.P(1), 0)); assert.equal(t.of("gate").filter((e) => e.how === "shut").length, 1); assert.deepEqual(t.sim.check(), []);
}));
test("time's up: no new theft, the one under way is dropped, and he can still walk out; if he won't, he is stood on the pavement. Never trapped", { skip }, () => clocked(DAY, () => {
  const t = setup(), f = YARD.forts[0]; t.give(0, [drill, tape]); const [ix, iz] = fortFrame(f).at(0, 5.5); t.put(1, ix, iz); t.sim.grant(1, 0, 3);
  const s = liftable(1, 0, f, onShow(t.P(0).bank))[0]; t.put(1, s.at.x + 1.1, s.at.z); t.act(1, "lift", { ids: [0, 0, s.kind] }); t.run(20); const had = !!t.P(1).lift; t.run(200); assert.ok(!t.P(1).lift); if (had) assert.ok(t.of("liftoff").some((e) => e.why === "shut")); assert.equal(t.P(0).bank.length, 2);
  t.act(1, "lift", { ids: [0, 0, s.kind] }); t.run(2); assert.ok(!t.P(1).lift, "too late to start");
  t.put(1, ix, iz); t.run(80, { 1: { mz: 1, yaw: t.IN + Math.PI } }); assert.ok(!overLine(0, t.P(1).move.x, t.P(1).move.z), "out by himself"); assert.equal(t.of("gate").filter((e) => e.how === "out").length, 0);
  t.put(1, ix, iz); t.run(GATES.leave * 60 + 5, {}); assert.equal(t.of("gate").filter((e) => e.how === "out").length, 1); assert.ok(!overLine(0, t.P(1).move.x, t.P(1).move.z)); assert.ok(atGate(0, t.P(1).move.x, t.P(1).move.z)); t.run(60); assert.deepEqual(t.sim.check(), []);
}));
test("making a mess of it: three slips jam it, the pick is kept, and it is eight seconds before another go; a punch or a step stops it; a PROPER PADLOCK has five pins", { skip }, () => clocked(DAY, () => {
  const t = setup(); t.P(1).picks = 2; t.atG(1); t.act(1, "gate", { item: 0 }); t.run(30); for (let i = 0; i < 3; i++) { const l = t.P(1).lock; if (!l) break; t.act(1, "pick", { pin: (bindingPin(l) + 1) % 3, t: (t.sim.tick - t.P(1).lockT0) / 60 }); t.run(10); }
  assert.equal(t.of("gate").filter((e) => e.how === "fail").length, 1); assert.equal(t.P(1).picks, 2); for (let i = 0; i < 20; i++) t.act(1, "gate", { item: 0 }); t.run(2); assert.ok(!t.P(1).lockOn, "let it settle"); t.run(GATES.retry * 60); t.sim.snares[0] = snareBit("lock"); t.act(1, "gate", { item: 0 }); t.run(1); assert.equal(t.P(1).lock!.def.pins.length, GATES.tough);
  t.P(1).move.x += 1.2; t.run(2); assert.ok(!t.P(1).lockOn); t.atG(1); t.act(1, "gate", { item: 0 }); t.run(1); assert.ok(t.P(1).lockOn); t.P(1).move.knockT = 1; t.run(2); assert.ok(!t.P(1).lockOn);
  t.run(120); t.atG(1); t.sim.setConnected(0, false); t.act(1, "gate", { item: 0 }); t.run(1); assert.ok(!t.P(1).lockOn, "nobody's home for good: nothing there to take");
  for (let s = 1; s < 40; s++) for (const tough of [false, true]) { const l = gateLock(s, tough).def; assert.equal(l.pins.length, tough ? 5 : 3); assert.deepEqual([...l.order].sort(), l.pins.map((_, i) => i)); }
}));
test("where they come from: SHIFTY PETE's two a day, SCRAPPY STEVE's bench, the floor of a shop; two on you at the most; the books balance", { skip }, () => clocked(DAY, () => {
  const t = setup(), p = t.P(1); t.sim.ledger.push({ tick: 0, slot: 1, cash: 900, rec: -1, kind: 0, salvaged: false } as never); p.cash += 900; const pad = YARD.tricksPad!; t.act(1, "buy", { item: SHOP_SIZE + 2 }); t.run(1); assert.equal(p.picks, 0, "not from over here"); t.put(1, pad.x, pad.z); for (let i = 0; i < 4; i++) { t.act(1, "buy", { item: SHOP_SIZE + 2 }); t.run(1); } assert.equal(p.picks, 2); assert.equal(p.cash, 900 - 2 * GATES.price); assert.equal(t.sim.stock[SHOP_SIZE + 1], 0);
  p.picks = 0; t.put(1, YARD.scrapPad!.x, YARD.scrapPad!.z); t.act(1, "craft"); t.run(1); assert.equal(p.picks, 0); p.mats.metal += 3; p.matsUsed.metal -= 3; p.mats.electronics += 1; p.matsUsed.electronics -= 1; t.act(1, "craft"); t.run(1); assert.equal(p.picks, 1); assert.equal(p.mats.metal, 0);
  const lying = t.sim.items.filter((i) => LOOT[i.kind].id === LOCKPICK && i.state === ItemState.World); assert.equal(lying.length, GATES.found); t.put(1, lying[0].x + 0.6, lying[0].z); t.act(1, "grab", { item: lying[0].id }); t.run(30); assert.equal(p.picks, 2, "straight onto your belt"); assert.equal(p.held + p.pockets.length, 0); t.put(1, lying[1].x + 0.6, lying[1].z); t.act(1, "grab", { item: lying[1].id }); t.run(30); assert.equal(p.picks, 2); assert.deepEqual(t.sim.check(), []);
}));
test("a knock shakes the stolen thing out first, however many cheap ones were picked up since; half a minute later it's like any other", { skip }, () => clocked(DAY, () => {
  for (const late of [false, true]) { const t = setup(), p = t.P(1), its = t.sim.items.filter((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket").slice(0, 3); its.forEach((i) => { i.state = ItemState.Pocket; i.owner = 1; i.rest = false; p.pockets.push(i.id); }); its[0].stolen = { from: 0, by: 1, at: t.sim.tick }; t.put(1, 0, 60); t.run(late ? RAID.fresh * 60 + 5 : 5); t.sim.shove(1, 1); assert.equal(p.pockets.includes(its[0].id), late); assert.deepEqual(t.sim.check(), []); }
}));
test("over the line's edge: loose loot on a rival's grass can't be reached through the fence; the owner's own can", { skip }, () => clocked(DAY, () => {
  const t = setup(), it = t.sim.items.find((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket")!, [x, z] = fortFrame(YARD.forts[0]).at(0.4, 6.9); it.x = x; it.z = z; it.y = 0; it.moved = t.sim.tick; t.atG(1); t.act(1, "grab", { item: it.id }); t.run(30); assert.equal(it.owner, -1); t.put(0, x + 0.6, z); t.act(0, "grab", { item: it.id }); t.run(30); assert.equal(it.owner, 0);
}));
test("two machines at 110 ms agree at the gate: walking into it is predicted, not corrected; the queue of what is banking reaches its owner", { skip }, () => clocked({ ...DAY, day: 100 }, () => {
  const m = new Match(3); m.host = new HostSession({ seed: 3, match: { rounds: 1, day: 100, night: 60, prep: 6, start: 0 } }); const a = m.join("Owner", 55), b = m.join("Thief", 55), sim = m.host.sim, g = gateAt(0), IN = g.out > 0 ? Math.PI : 0; m.seconds(0.8); const B = sim.players.get(1)!; B.move.x = g.x; B.move.z = g.z + g.out * 4; m.brains[1] = () => idle(IN); m.seconds(0.8); const c0 = b.stats.corrections;
  m.brains[1] = () => ({ ...walk(IN), sprint: true }); m.seconds(2); assert.ok(!inPlot(YARD.forts[0], b.me.x, b.me.z, 0) && !inPlot(YARD.forts[0], B.move.x, B.move.z, 0)); assert.ok(b.stats.corrections - c0 <= 2, `${b.stats.corrections - c0} corrections`);
  sim.grant(1, 0, 5); m.seconds(1.2); assert.ok(inPlot(YARD.forts[0], b.me.x, b.me.z, 0), "and in, when it opens"); assert.equal(a.passes.length, 1, "everyone sees whose gate is open");
  const its = sim.items.filter((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket").slice(0, 2), A = sim.players.get(0)!, y = fortFrame(YARD.forts[0]).yard; A.move.x = y.x; A.move.z = y.z; its.forEach((i, k) => { i.state = ItemState.Pocket; i.owner = 0; i.rest = false; A.pockets.push(i.id); m.seconds(k ? 0.1 : 2.5); }); m.seconds(0.4);
  assert.equal(a.inv.banking.length, 2); assert.ok(a.inv.banking[1][2] - a.inv.banking[0][2] > 120, "each its own count");
}));

test("sudden death: every gate stands open, so nobody can shut themselves in with the duck", { skip }, () => clocked({ day: 2, night: 1, prep: 1, start: 0, rounds: 1 }, () => {
  const t = setup(); t.P(0).cash = t.P(1).cash = 500; for (const s of [0, 1]) t.sim.ledger.push({ tick: 0, slot: s, cash: 500, rec: -5 - s, kind: 0, salvaged: false } as never); for (let i = 0; i < 60 * 9 && t.sim.phase !== "sudden"; i++) t.run(1, {}); assert.equal(t.sim.phase, "sudden"); assert.ok(!t.sim.locksOn); t.atG(1); t.run(60, { 1: { mz: 1, yaw: t.IN } }); assert.ok(inPlot(YARD.forts[0], t.P(1).move.x, t.P(1).move.z)); t.run(60 * 8, {}); assert.equal(t.of("gate").filter((e) => e.how === "out").length, 0);
}));
