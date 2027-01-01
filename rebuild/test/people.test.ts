// RB22.5: RIVET HARDWARE's people (Blake: "every NPC punchable" with their own reactions; "npcs from the streets who
// sometimes just path in, browse a bit then exit"; "+1 star if seen"; "If the manager sees you, he will chase you with
// a handsaw"). Runs on the city (BFB_MAP=city): Rivet isn't on the yard map.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, clearOf, type SimEvent } from "../src/sim/sim.ts";
import { StaffMode, type StaffState } from "../src/sim/staff.ts";
import { MAP, PLACED, yardArena, YARD } from "../src/sim/scene.ts";
import { toWorld, toPlan, inShop, inYard } from "../src/sim/shops.ts";
import { RIVET } from "../src/sim/shops4.ts";
import { Crowd, CROWD, CROWD_COUNT, crowdDays, Doing, type WalkerAt } from "../src/sim/crowd.ts";
import { Nav } from "../src/sim/cops.ts";
import { STAFF } from "../src/sim/tune.ts";
import { LOOT } from "../src/sim/loot.ts";

const skip = MAP === "city" ? false : "the city map only";
const still = (seq: number, o: object = {}) => ({ seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...o });
function setup(seed = 7) {
  const sim = new Sim(seed), placed = PLACED.find((s) => s.plan.id === "rivet")!;
  sim.addPlayer("A"); sim.addPlayer("B");
  const events: SimEvent[] = []; let seq = 0;
  const run = (ticks: number) => { for (let i = 0; i < ticks; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, still(seq)); sim.step(); events.push(...sim.drainEvents()); } };
  const P = (slot: number) => sim.players.get(slot)!;
  const put = (slot: number, u: number, v: number) => { const m = P(slot).move, [x, z] = toWorld(placed, u, v); m.x = x; m.z = z; m.y = 0; m.vx = m.vz = 0; m.knockT = 0; m.immuneT = 0; };
  const mine = sim.staff.list.filter((s) => PLACED[s.shop] === placed), who = (role: string) => mine.find((s) => s.role === role)!;
  /** walk up to one of them (a metre in front of where they face is not needed: any side will do) and punch */
  const punch = (slot: number, st: StaffState) => {
    const m = P(slot).move; m.x = st.x; m.z = st.z - 1.1; m.y = 0; m.vx = m.vz = 0; m.knockT = 0;
    P(slot).punchCd = 0;
    sim.action(slot, { seq: ++seq, k: "punch", yaw: 0, pitch: 0 } as never); run(14);
  };
  /** put a thing of Rivet's into their hands where they stand (the taking itself is ownership.test's business) and tell the staff */
  const steal = (slot: number) => { const p = P(slot), it = sim.items.find((i) => i.state === ItemState.World && i.slot?.shop === "rivet" && LOOT[i.kind].carry === "drag")!;
    it.state = ItemState.Held; it.owner = slot; it.rest = false; p.held = it.id; sim.staff.took(sim, slot, it.id); return it; };
  // (no pedestrians or cops as witnesses unless a test wants them: the shop's own staff are what's being tested)
  return { sim, placed, events, run, P, put, punch, steal, who, mine, of: <T extends SimEvent["t"]>(t: T) => events.filter((e) => e.t === t) as Extract<SimEvent, { t: T }>[] };
}

test("Rivet has five staff: the shopkeeper and the cashier at the counter, the manager at the back, the yard hand and the forklift driver outside", { skip }, () => {
  const t = setup();
  assert.deepEqual(t.mine.map((s) => s.role).sort(), ["cashier", "driver", "hand", "keeper", "manager"]);
  for (const st of t.mine) { const [u, v] = toPlan(t.placed, st.homeX, st.homeZ); assert.ok(inShop(RIVET, u, v), st.role); assert.equal(inYard(RIVET, u, v), st.role === "hand" || st.role === "driver"); }
  const nav = new Nav(yardArena(), YARD.half);
  for (const st of t.mine) assert.ok(nav.free(st.homeX, st.homeZ), `${st.role} stands on open floor`);
  // (RB22.6: and KEV the driver, who is wherever his forklift is)
});

test("anyone on the staff can be punched at their post; seen by the others it is +1 star, and the shopkeeper gets up and comes for you", { skip }, () => {
  const t = setup(), keeper = t.who("keeper"), p = t.P(0);
  assert.equal(keeper.mode, StaffMode.Post);
  t.punch(0, keeper);
  assert.equal(keeper.mode, StaffMode.Down, "down he goes, though he wasn't chasing anyone");
  assert.equal(t.of("bop").length, 1);
  const seen = t.of("seen");
  assert.equal(seen.length, 1, "the cashier beside him saw it");
  assert.equal(seen[0].why, "hit");
  assert.equal(p.heat, 1);
  // he gets up angry: after you though your hands are empty, and catching you puts you on the floor
  p.heat = 0; /* (RB43: or the police have you first) */ t.put(0, 11, 8); t.run(Math.round(STAFF.down * 60) + 8);
  assert.equal(keeper.mode, StaffMode.Chase, "up, and after the one who hit him");
  assert.equal(keeper.target, 0);
  assert.equal(p.held, 0);
  t.run(60 * 5);
  assert.ok(t.of("nab").some((e) => e.staff === keeper.id), "he caught you");
  // and he doesn't chase for ever: run for it and he gives up after his temper does
  const t2 = setup(), k2 = t2.who("keeper");
  t2.punch(0, k2); t2.put(0, 11, 8); t2.run(Math.round(STAFF.down * 60) + 8);
  for (let i = 0; i < 60 * (STAFF.grudge + 2); i++) { const m = t2.P(0).move, [x, z] = toWorld(t2.placed, 11, 8 + ((i % 240) / 240) * 10); if (Math.hypot(m.x - k2.x, m.z - k2.z) < 3) { m.x = x; m.z = z + (m.z > k2.z ? -9 : 9) * 0; t2.put(0, 2, i % 480 < 240 ? 3 : 20); } t2.run(1); }
  assert.notEqual(k2.mode, StaffMode.Chase, "his temper has run out");
});

test("out of everyone's sight a punch costs no star", { skip }, () => {
  const t = setup(), hand = t.who("hand");
  // the yard hand, out in the yard: the keeper and the manager are indoors behind a wall, the cashier too
  let alone = false;
  for (let seed = 1; seed < 40 && !alone; seed++) {
    const s = setup(seed), h = s.who("hand");
    s.run(seed * 83); // (pedestrians keep to the clock, whatever the seed)
    s.sim.staff.floor(s.sim, s.who("driver"), -1); // (KEV works out here too: he'd see)
    s.punch(0, h);
    if (s.of("bop").filter((e) => e.by === 0).length !== 1) continue;
    const w: WalkerAt = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 };
    let near = false; for (let i = 0; i < CROWD_COUNT; i++) { s.sim.crowd.at(i, s.sim.tick, w); if (Math.hypot(w.x - h.x, w.z - h.z) < CROWD.witness + 2) near = true; }
    if (near) continue; // (a pedestrian happened to be by the yard gate on this seed: not this test's case)
    alone = true;
    assert.equal(s.of("seen").length, 0, "nobody saw");
    assert.equal(s.P(0).heat, 0);
  }
  assert.ok(alone, "a seed with nobody near the yard");
  void hand; void t;
});

test("the cashier ducks: for a punch nearby and for a theft that's seen; nobody can hit her under the counter; she comes back up", { skip }, () => {
  const t = setup(), doreen = t.who("cashier"), keeper = t.who("keeper");
  t.punch(0, keeper);
  assert.equal(doreen.mode, StaffMode.Duck, "trouble at the counter: under it she goes");
  assert.equal(t.of("duck").length, 1);
  const before = t.of("bop").length;
  t.punch(1, doreen);
  assert.equal(t.of("bop").length, before, "you can't reach her down there");
  t.run(Math.round(STAFF.duck * 60) + 30);
  assert.equal(doreen.mode, StaffMode.Post, "and back up when it's quiet");
  // punched herself (from her post): down, and when she gets up she goes straight under the counter, not after you
  t.punch(1, doreen);
  assert.equal(doreen.mode, StaffMode.Down);
  t.run(Math.round(STAFF.down * 60) + 4);
  assert.equal(doreen.mode, StaffMode.Duck);
  // a theft the shopkeeper sees
  const u = setup(), d2 = u.who("cashier");
  u.put(0, 15.6, 4.4); u.steal(0); u.run(1);
  assert.equal(u.of("spotted").length, 1, "the shopkeeper saw it");
  assert.equal(d2.mode, StaffMode.Duck);
});

test("the manager: he sees a theft and comes with his handsaw; caught, you are floored and lose what you carry; punching him only delays him; he gives up in the end and goes back", { skip }, () => {
  const t = setup(), boss = t.who("manager"), p = t.P(0);
  // in his sight: down aisle 1 from where he stands
  const [mu, mv] = toPlan(t.placed, boss.homeX, boss.homeZ);
  t.put(0, mu + 0.3, mv - 6); const it = t.steal(0); t.run(1);
  const out = t.of("outrage");
  assert.equal(out.length, 1, "he saw it");
  assert.equal(boss.mode, StaffMode.Chase); assert.equal(boss.target, 0);
  t.run(60 * 3);
  const nab = t.of("nab").find((e) => e.staff === boss.id);
  assert.ok(nab && nab.saw, "caught with the handsaw");
  assert.ok(p.move.knockT > 0 || t.of("nab").length > 0);
  assert.equal(p.held, 0, "and it's out of your hands");
  t.run(60 * 5); assert.equal(it.state, ItemState.Gone, "and back in the shop's hands (RB43)");
  // punch him as he comes: he sits down, gets up and comes again
  const u = setup(), b2 = u.who("manager"), [u0, v0] = toPlan(u.placed, b2.homeX, b2.homeZ);
  u.put(0, u0 + 0.3, v0 - 7); u.steal(0);
  assert.equal(b2.mode, StaffMode.Chase);
  u.run(20); u.punch(1, b2);
  assert.equal(b2.mode, StaffMode.Down);
  u.put(0, u0 + 0.3, v0 - 12); u.put(1, 18, 22);
  u.run(Math.round(STAFF.down * 60) + 6);
  assert.equal(b2.mode, StaffMode.Chase, "he's never done");
  assert.equal(b2.target, 1, "and now it's the one who hit him he wants");
  // leave his shop and (RB43) he comes a little way down the street after you; get right away and he walks back to his post
  const door = toWorld(u.placed, 11, -60); for (const q of [u.P(0).move, u.P(1).move]) { q.x = door[0]; q.z = door[1]; }
  u.run(60);
  assert.notEqual(b2.mode, StaffMode.Chase);
  u.run(60 * 25);
  assert.equal(b2.mode, StaffMode.Post);
  assert.ok(Math.hypot(b2.x - b2.homeX, b2.z - b2.homeZ) < 0.01);
  // keep away from him inside the shop and his rage still runs out
  const w = setup(), b3 = w.who("manager"), [u3, v3] = toPlan(w.placed, b3.homeX, b3.homeZ);
  w.put(0, u3 + 0.3, v3 - 6); w.steal(0);
  let ticks = 0;
  while (b3.mode === StaffMode.Chase && ticks < 60 * 40) { const q = w.P(0).move; if (Math.hypot(q.x - b3.x, q.z - b3.z) < 4) { const [bu, bv] = toPlan(w.placed, b3.x, b3.z); w.put(0, bu < 11 ? 19.5 : 2, bv < 12 ? 22 : 3); } w.run(1); ticks++; }
  assert.ok(ticks < 60 * (STAFF.sawGiveUp + 3), `he gave up after ${(ticks / 60).toFixed(1)} s`);
  assert.equal(w.of("nab").length, 0);
});

test("pedestrians come in off the street, walk round Rivet's shelves, stop to look at a few and leave: never through a shelf", { skip }, () => {
  // (checked against the shop's real boxes, every 10 cm, for a body 20 cm round: the half-metre grid the ways are found
  //  on is too coarse to say whether a corner was really clipped)
  const days = crowdDays(), arena = yardArena(), s = PLACED.find((p) => p.plan.id === "rivet")!;
  const nav = { clearLine: (x0: number, z0: number, x1: number, z1: number) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.1)); for (let k = 0; k <= n; k++) if (!clearOf(arena, x0 + ((x1 - x0) * k) / n, 0.9, z0 + ((z1 - z0) * k) / n, 0.2)) return false; return true; } };
  const inside = (x: number, z: number) => { const [u, v] = toPlan(s, x, z); return inShop(RIVET, u, v); };
  let visits = 0, looks = 0; const spots = new Set<string>();
  for (const segs of days) {
    let here = false;
    for (const g of segs) {
      const inn = inside(g.x0, g.z0) && inside(g.x1, g.z1);
      if (inn && !here) visits++;
      here = inn;
      if (!inn) continue;
      assert.ok(nav.clearLine(g.x0, g.z0, g.x1, g.z1), `a stretch inside Rivet goes through something: ${g.x0.toFixed(1)},${g.z0.toFixed(1)} to ${g.x1.toFixed(1)},${g.z1.toFixed(1)}`);
      if (g.doing === Doing.Shop) { looks++; spots.add(`${g.x0.toFixed(1)},${g.z0.toFixed(1)}`); const [, v] = toPlan(s, g.x0, g.z0); assert.ok(!inYard(RIVET, ...toPlan(s, g.x0, g.z0)) && v > 1.2, "browsing indoors, past the door"); }
    }
  }
  assert.ok(visits >= 12, `${visits} visits in everyone's day`);
  assert.ok(looks >= visits * 1.5 && spots.size >= 10, `${looks} looks at ${spots.size} different shelves`);
  // how many are in there at once, over a 35 minute match
  const c = new Crowd(), w: WalkerAt = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 };
  let sum = 0, n = 0, most = 0, empty = 0;
  for (let tick = 0; tick < 60 * 60 * 35; tick += 120) { let k = 0; for (let i = 0; i < CROWD_COUNT; i++) { c.at(i, tick, w); if (inside(w.x, w.z)) k++; } sum += k; n++; most = Math.max(most, k); if (!k) empty++; }
  console.log(`  customers in Rivet over 35 minutes: ${(sum / n).toFixed(1)} on average, ${most} at most, nobody in ${((empty / n) * 100).toFixed(0)}% of the time`);
  assert.ok(sum / n > 1 && sum / n < 6, "a few at a time");
});

test("a punch in the shop frightens the customers, and one who saw it is a witness", { skip }, () => {
  // find a moment when a pedestrian is browsing in sight of the counter
  const c = new Crowd(), w: WalkerAt = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 }, s = PLACED.find((p) => p.plan.id === "rivet")!;
  let at = -1;
  for (let tick = 600; tick < 60 * 60 * 20 && at < 0; tick += 60) for (let i = 0; i < CROWD_COUNT; i++) { c.at(i, tick, w); const [u, v] = toPlan(s, w.x, w.z); if (inShop(RIVET, u, v) && !inYard(RIVET, u, v) && w.doing === Doing.Shop && Math.hypot(u - RIVET.keeper.u, v - RIVET.keeper.v) < 6) { at = tick; break; } } // (RB38: near the keeper, as this always said: which customer comes first changes whenever a shop opens)
  assert.ok(at > 0, "somebody browses in the first twenty minutes");
  const t = setup(); t.sim.tick = at - 20; t.run(20);
  // the yard hand is the staff member furthest from the other staff: but the customer indoors must be near, so use the keeper
  t.punch(0, t.who("keeper"));
  assert.ok(t.of("scare").length >= 1, "the customers take fright");
  assert.equal(t.P(0).heat, 1);
});
