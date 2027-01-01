// RB8: shop staff that react, by the shop's class (Blake: low = the keeper chases you, mid = calls it in, high = the
// alarm and the guard). Run on the yard map: Screw Loose (low), Spin & Sin (mid), Ticked Off (high).
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, type SimEvent } from "../src/sim/sim.ts";
import { StaffMode } from "../src/sim/staff.ts";
import { PLACED } from "../src/sim/scene.ts";
import { toWorld, doorPoints } from "../src/sim/shops.ts";
import { analyse, type LootReport } from "../src/sim/shopcheck.ts";
import { LOOT, kindOf } from "../src/sim/loot.ts";
import { STAFF } from "../src/sim/tune.ts";

const still = (seq: number, o: object = {}) => ({ seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...o });
function setup(shopId: string) {
  const sim = new Sim(7), placed = PLACED.find((s) => s.plan.id === shopId)!, rep = analyse(placed.plan);
  sim.addPlayer("A"); sim.addPlayer("B");
  const events: SimEvent[] = [];
  let seq = 0;
  const run = (ticks: number, input: (slot: number) => object = () => ({})) => { for (let i = 0; i < ticks; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, still(seq, input(p.slot))); sim.step(); events.push(...sim.drainEvents()); assert.deepEqual(sim.check(), []); } };
  const put = (slot: number, u: number, v: number) => { const m = sim.players.get(slot)!.move, [x, z] = toWorld(placed, u, v); m.x = x; m.z = z; m.vx = m.vz = 0; };
  /** stand where the plan says you take this from, take it, and wait for the grab to be settled */
  const take = (slot: number, l: LootReport, big = false) => {
    const [x, z] = toWorld(placed, l.spot.u, l.spot.v), kind = kindOf(l.spot.item);
    const it = sim.items.find((i) => i.kind === kind && i.state === ItemState.World && Math.hypot(i.homeX - x, i.homeZ - z) < 0.05)!; if (big) it.kind = kindOf("crt_tv"); // (RB31.2: this old shop has nothing two-handed left, and these are about what is in your hands)
    put(slot, l.stand![0], l.stand![1]);
    sim.action(slot, { seq: ++seq, k: "grab", item: it.id });
    run(30);
    return it;
  };
  const staff = sim.staff.list.filter((s) => PLACED[s.shop] === placed), keeper = staff.find((s) => !s.guard)!, guard = staff.find((s) => s.guard);
  // (the rule is whether they can see YOU where you stand to take it, not the thing on its shelf)
  const canSee = (st: typeof keeper, l: LootReport) => { const [x, z] = toWorld(placed, l.stand![0], l.stand![1]); return (sim.staff as unknown as { canSee(h: unknown, s: typeof st, m: { x: number; y: number; z: number }): boolean }).canSee(sim, st, { x, y: 0, z }); };
  const all = [...rep.loot, rep.centre].map((l) => ({ ...l, seenByKeeper: canSee(keeper, l), seenByGuard: !!guard && canSee(guard, l) }));
  const carried = (l: LootReport) => LOOT[kindOf(l.spot.item)].carry;
  return { sim, placed, rep, events, run, put, take, keeper, guard, all, carried, of: (t: string) => events.filter((e) => e.t === t) };
}

test("a LOW shop: take something the keeper can see and he comes after you; reach you and it's knocked out of your hands; then he walks back to his post", () => {
  const t = setup("screwloose");
  const seen = t.all.find((l) => l.seenByKeeper && l.stand)!;
  const it = t.take(0, seen, true);
  assert.equal(t.sim.players.get(0)!.held, it.id, "you have it");
  const sp = t.of("spotted")[0] as Extract<SimEvent, { t: "spotted" }>;
  assert.deepEqual([sp.p, sp.how, sp.shop, sp.staff], [0, "chase", "screwloose", t.keeper.id]);
  assert.equal(t.keeper.mode, StaffMode.Chase);
  assert.equal(t.sim.players.get(0)!.heat, 0, "a low shop doesn't call anyone");
  t.run(60 * 6); // (you stand there like a lemon)
  assert.equal(t.of("nab").length, 1, "he got to you");
  assert.equal(t.sim.players.get(0)!.held, 0, "and it's out of your hands");
  assert.equal(it.state, ItemState.Gone, "he has it back (RB43), and it isn't on the floor for you to pick up again"); assert.ok(it.sold && !it.serial, "off the market until the morning"); assert.equal((t.of("nab")[0] as { shop?: string }).shop, "screwloose");
  t.run(60 * 12);
  assert.equal(t.keeper.mode, StaffMode.Post);
  assert.ok(Math.hypot(t.keeper.x - t.keeper.homeX, t.keeper.z - t.keeper.homeZ) < 0.01, "back where he stands");
});

test("what he can't see he doesn't chase: a thing taken out of sight, and a pocketed thing carried right past him", () => {
  const t = setup("screwloose");
  const hidden = t.all.find((l) => !l.seenByKeeper && !l.seenByGuard)!;
  t.take(0, hidden);
  assert.equal(t.of("spotted").length, 0, `${hidden.name}: taken out of his sight`);
  // a pocket-sized thing he DID see taken sets him off...
  const t2 = setup("screwloose"), small = t2.all.find((l) => t2.carried(l) === "pocket" && !l.seenByKeeper);
  if (small) {
    t2.take(0, small);
    assert.equal(t2.of("spotted").length, 0);
    // ...but one already in your pocket, walked past his counter, is invisible
    const seenSpot = t2.all.find((l) => l.seenByKeeper)!;
    t2.put(0, seenSpot.stand![0], seenSpot.stand![1]);
    t2.run(60);
    assert.equal(t2.of("spotted").length, 0, "pockets are hidden");
  }
  // and something in your HANDS carried into his sight is noticed, though he never saw you take it
  const t3 = setup("screwloose"), big = t3.all.find((l) => !l.seenByKeeper && l.stand)!, seenSpot = t3.all.find((l) => l.seenByKeeper)!;
  t3.take(0, big, true);
  assert.equal(t3.of("spotted").length, 0);
  t3.put(0, seenSpot.stand![0], seenSpot.stand![1]);
  t3.run(30);
  assert.equal(t3.of("spotted").length, 1, "caught carrying it");
});

test("getting away: drop it and he leaves you alone; get out of his shop and he gives up; punch him and he sits down", () => {
  // drop it
  let t = setup("screwloose");
  const pick = (x: ReturnType<typeof setup>) => x.all.find((l) => l.seenByKeeper && l.stand)!;
  t.take(0, pick(t), true);
  assert.equal(t.keeper.mode, StaffMode.Chase);
  t.sim.action(0, { seq: 9001, k: "drop" });
  t.run(60);
  assert.notEqual(t.keeper.mode, StaffMode.Chase, "you dropped it: he's not after you");
  assert.equal(t.of("nab").length, 0);
  // out of the door
  t = setup("screwloose");
  t.take(0, pick(t), true);
  const out = doorPoints(t.placed.plan, t.placed.plan.doors[0]).outside;
  t.put(0, out[0], out[1] - 6);
  t.run(30);
  assert.notEqual(t.keeper.mode, StaffMode.Chase, "you're out: he gives up");
  assert.ok(t.sim.players.get(0)!.held > 0, "and you still have it");
  // a friend with a free fist
  t = setup("screwloose");
  t.take(0, pick(t), true);
  t.run(20);
  const b = t.sim.players.get(1)!.move;
  b.x = t.keeper.x; b.z = t.keeper.z - 1.2; b.vx = b.vz = 0;
  t.sim.action(1, { seq: 9002, k: "punch", yaw: 0, pitch: 0 });
  t.run(12, (slot) => (slot === 1 ? { yaw: 0 } : {}));
  assert.equal(t.of("bop").length, 1, "bopped");
  assert.equal(t.keeper.mode, StaffMode.Down);
  t.run(Math.round(STAFF.down * 60) + 60 * 14);
  assert.equal(t.keeper.mode, StaffMode.Post, "he gets up and goes back");
});

test("a MID shop calls it in (heat +1, nobody chases); a HIGH shop's alarm goes off (heat +2) and the guard comes after you", () => {
  const mid = setup("spinsin");
{ const w = setup("spinsin"); w.take(0, w.all.find((l) => l.seenByKeeper)!); assert.equal((w.of("spotted")[0] as { how: string }).how, "warn", "(RB43) the first small thing is a warning"); assert.equal(w.sim.players.get(0)!.heat, 0); }
  (mid.sim.staff as unknown as { warned: Map<number, number> }).warned.set(PLACED.indexOf(mid.placed) * 4, 0); mid.take(0, mid.all.find((l) => l.seenByKeeper)!);
  const e = mid.of("spotted")[0] as Extract<SimEvent, { t: "spotted" }>;
  assert.equal(e.how, "call");
  assert.equal(mid.sim.players.get(0)!.heat, STAFF.heatCall);
  assert.equal(mid.keeper.mode, StaffMode.Post, "he stays at his counter");
  mid.run(60 * 3);
  assert.equal(mid.of("nab").length, 0);

  const high = setup("tickedoff");
  assert.ok(high.guard, "Ticked Off has a guard");
  high.take(0, high.all.find((l) => (l.seenByKeeper || l.seenByGuard) && high.carried(l) !== "pocket") ?? high.all.find((l) => l.seenByKeeper || l.seenByGuard)!);
  const a = high.of("spotted")[0] as Extract<SimEvent, { t: "spotted" }>;
  assert.equal(a.how, "alarm");
  assert.equal(high.sim.players.get(0)!.heat, STAFF.heatAlarm);
  assert.equal(high.guard!.mode, StaffMode.Chase, "the guard is coming");
  assert.equal(high.keeper.mode, StaffMode.Post, "the consultant is not");
  // heat is capped
  // heat is capped, however many times you set it off
  const more = high.all.filter((l) => (l.seenByKeeper || l.seenByGuard) && high.carried(l) === "pocket");
  for (const l of more) { high.run(Math.round(STAFF.calm * 60) + 30); high.take(0, l); }
  assert.ok(high.sim.players.get(0)!.heat > STAFF.heatAlarm && high.sim.players.get(0)!.heat <= STAFF.heatMax, `heat ${high.sim.players.get(0)!.heat}`);
});

test("every keeper and guard in the game can walk from their post to their shop's front door and back (nobody is walled in behind a counter)", () => {
  const sim = new Sim(3);
  for (const st of sim.staff.list) {
    const placed = PLACED[st.shop], inside = doorPoints(placed.plan, placed.plan.doors[0]).inside, [x, z] = toWorld(placed, inside[0], inside[1]);
    const ok = (sim.staff as unknown as { plan(s: typeof st, x: number, z: number): boolean }).plan(st, x, z);
    assert.ok(ok, `${placed.plan.name}: ${st.guard ? "the guard" : "the keeper"} can reach the door`);
  }
});

// ---- over the wire
import { Match } from "./harness.ts";
test("over the network (110 ms): the thief is told, both players see the keeper leave his post and come back, the heat arrives, and it costs next to nothing to send", () => {
  const m = new Match(1, 120, true);
  const a = m.join("Blake", 55), b = m.join("Tyson", 55);
  m.seconds(1);
  const sim = m.host.sim, placed = PLACED.find((s) => s.plan.id === "screwloose")!, rep = analyse(placed.plan);
  const keeper = sim.staff.list.find((s) => PLACED[s.shop] === placed)!;
  const canSee = (l: LootReport) => { const [x, z] = toWorld(placed, l.stand![0], l.stand![1]); return (sim.staff as unknown as { canSee(h: unknown, s: typeof keeper, m: { x: number; y: number; z: number }): boolean }).canSee(sim, keeper, { x, y: 0, z }); };
  const l = rep.loot.find((x) => x.stand && canSee(x))!;
  const [ix, iz] = toWorld(placed, l.spot.u, l.spot.v), it = sim.items.find((i) => i.kind === kindOf(l.spot.item) && Math.hypot(i.homeX - ix, i.homeZ - iz) < 0.05)!; it.kind = kindOf("crt_tv");
  const mv = sim.players.get(a.slot)!.move; [mv.x, mv.z] = toWorld(placed, l.stand![0], l.stand![1]); mv.vx = mv.vz = 0;
  m.seconds(0.5);
  const out0 = m.host.stats.out;
  a.act("grab", it.id);
  m.seconds(1.5);
  const seen = (c: typeof a, t: string) => c.events.some((e) => e.t === t);
  assert.ok(seen(a, "spotted") && seen(b, "spotted"), "both are told");
  assert.ok(a.staff.has(keeper.id) && b.staff.has(keeper.id), "both see him off his post");
  assert.ok(Math.hypot(a.staff.get(keeper.id)!.x - keeper.x, a.staff.get(keeper.id)!.z - keeper.z) < 1.5, "about where the host has him");
  m.seconds(22);
  assert.ok(seen(a, "nab"), "he got there");
  assert.equal(a.inv.held, 0);
  assert.ok(!a.staff.has(keeper.id) && !b.staff.has(keeper.id), "and both see him back at his post");
  // a whole chase, there and back, for two players: well under a kilobyte a second on top of the usual
  const m2 = new Match(1, 120, true); m2.join("Blake", 55); m2.join("Tyson", 55); m2.seconds(1);
  const base0 = m2.host.stats.out; m2.seconds(23.5);
  const extra = ((m.host.stats.out - out0) - (m2.host.stats.out - base0)) / 23.5 / 1024;
  assert.ok(extra < 1.5, `the chase added ${extra.toFixed(2)} KB/s for two players`);
  // heat, from the laundrette
  const spin = PLACED.find((s) => s.plan.id === "spinsin")!, r2 = analyse(spin.plan), k2 = sim.staff.list.find((s) => PLACED[s.shop] === spin)!;
  const l2 = r2.loot.find((x) => { const [x0, z0] = toWorld(spin, x.stand![0], x.stand![1]); return (sim.staff as unknown as { canSee(h: unknown, s: typeof k2, m: { x: number; y: number; z: number }): boolean }).canSee(sim, k2, { x: x0, y: 0, z: z0 }); })!;
  const [jx, jz] = toWorld(spin, l2.spot.u, l2.spot.v), it2 = sim.items.find((i) => i.kind === kindOf(l2.spot.item) && Math.hypot(i.homeX - jx, i.homeZ - jz) < 0.05)!;
  [mv.x, mv.z] = toWorld(spin, l2.stand![0], l2.stand![1]); mv.vx = mv.vz = 0;
  m.seconds(0.5); (sim.staff as unknown as { warned: Map<number, number> }).warned.set(PLACED.indexOf(spin) * 4 + a.slot, sim.tick); /* (RB43: warned already) */ a.act("grab", it2.id); m.seconds(1.5);
  assert.equal(a.inv.heat, STAFF.heatCall, "your heat reaches you");
  assert.equal(b.inv.heat, 0, "and only you");
});
