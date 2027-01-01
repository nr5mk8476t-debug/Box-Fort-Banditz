// RB23.0: THE MATCH (Blake, 2026-12-18: "Winnable match first"; "Richest after N rounds"; "3 minute days and 1 minute
// 30 nights"; what you still carry when scavenging stops is "Lost"; banking is ten seconds stood in your fort).
// Runs on both maps with a SHORT clock, so a whole match is a few seconds of simulation.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, type SimEvent } from "../src/sim/sim.ts";
import { YARD, PLACED } from "../src/sim/scene.ts";
import { CLOCK, timeOfDay, clockText, scavengeLeft, frozenAt } from "../src/sim/clock.ts";
import { MATCH } from "../src/sim/tune.ts";
import { GEAR, gearBit } from "../src/sim/gear.ts";
import { LOOT } from "../src/sim/loot.ts";
import { saleValue } from "../src/sim/wealth.ts";
import { toWorld } from "../src/sim/shops.ts";
import { analyse } from "../src/sim/shopcheck.ts";
import { Match, idle, walk } from "./harness.ts";
import { HostSession } from "../src/net/host.ts";

const still = (seq: number, o: object = {}) => ({ seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...o });
const PLAIN = { ...CLOCK };
/** a match on a short clock (seconds): restored afterwards, so the next test starts from the plain one */
function clocked<T>(c: Partial<typeof CLOCK>, fn: () => T): T { Object.assign(CLOCK, PLAIN, c); try { return fn(); } finally { Object.assign(CLOCK, PLAIN); } }
const SHORT = { day: 14, night: 6, prep: 4, start: 1, rounds: 2 };
function setup() {
  const sim = new Sim(5); sim.addPlayer("Ann"); sim.addPlayer("Bob");
  const events: SimEvent[] = []; let seq = 0; const input: Record<number, object> = {};
  const run = (ticks: number) => { for (let i = 0; i < ticks; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, still(seq, input[p.slot] ?? {})); sim.step(); events.push(...sim.drainEvents()); } };
  const P = (s: number) => sim.players.get(s)!;
  const act = (slot: number, k: string, item?: number) => sim.action(slot, { seq: ++seq, k, item } as never);
  const home = (slot: number) => { const f = YARD.forts[slot].mat, m = P(slot).move; m.x = f.x; m.z = f.z; m.y = 0; m.vx = m.vz = 0; };
  /** put a shop's hand-sized thing straight into their hands (the taking is other tests' business) */
  const give = (slot: number, n = 0) => { const it = sim.items.filter((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket" && LOOT[i.kind].shop !== "street" && LOOT[i.kind].cash > 0)[n]; it.state = ItemState.Held; it.owner = slot; it.rest = false; P(slot).held = it.id; return it; };
  const until = (phase: string, most = 60 * 120) => { for (let i = 0; i < most && sim.phase !== phase; i++) run(1); assert.equal(sim.phase, phase); };
  return { sim, events, run, P, act, home, give, until, input, of: <T extends SimEvent["t"]>(t: T) => events.filter((e) => e.t === t) as Extract<SimEvent, { t: T }>[] };
}

test("the clock: a countdown, then rounds of day, night and the news, and OVER when the last night ends; with no rounds it is the plain clock", () => {
  assert.equal(timeOfDay(60 * 200).phase, "night"); assert.equal(timeOfDay(60 * 200).day, 1); assert.equal(clockText(timeOfDay(60 * 10)), "DAY 1 · 2:50");
  assert.equal(frozenAt(10), false, "a plain game never freezes anyone");
  clocked(SHORT, () => {
    const at = (s: number) => timeOfDay(Math.round(s * 60));
    assert.deepEqual([at(0.5).phase, at(1.5).phase, at(16).phase, at(22).phase, at(26).phase, at(40).phase, at(44.9).phase, at(45.1).phase, at(500).phase], ["ready", "day", "night", "prep", "day", "night", "night", "over", "over"]);
    assert.deepEqual([at(2).day, at(22).day, at(26).day], [1, 1, 2]);
    assert.ok(at(22).night, "the news is on in the dark"); assert.ok(frozenAt(60 * 22), "(RB38.1) and everybody stands still for it");
    assert.ok(frozenAt(30) && !frozenAt(120) && frozenAt(60 * 50));
    assert.ok(Math.abs(scavengeLeft(at(5)) - 16) < 0.01 && Math.abs(scavengeLeft(at(18)) - 3) < 0.01 && scavengeLeft(at(22)) === 0);
    assert.equal(clockText(at(5)), "ROUND 1/2 · DAY · 0:10"); assert.equal(clockText(at(22)), "ROUND 1/2 · TNN · 0:03"); assert.equal(clockText(at(99)), "MATCH OVER");
  });
  // the real numbers: 3 minute days, 1 minute 30 nights, 27 seconds of news for four (RB38.1), six rounds
  clocked({ prep: 27, start: 5, rounds: 6 }, () => { let t = 0; while (timeOfDay(t).phase !== "over") t += 60; assert.ok(Math.abs(t / 3600 - 29.3) < 0.2, `a match is ${(t / 3600).toFixed(1)} minutes`); });
});

test("the countdown: nobody moves until GO; then banking is ten seconds stood in your own fort, and stepping out starts the count again", () => clocked({ ...SHORT, day: 60 }, () => {
  const t = setup(), m = t.P(0).move, x0 = m.x, z0 = m.z;
  assert.ok(t.sim.matchOn); assert.equal(t.sim.phase, "ready");
  t.input[0] = { mz: 1, yaw: 1 }; t.run(50);
  assert.ok(Math.hypot(m.x - x0, m.z - z0) < 0.01, "held at the start line");
  t.run(40);
  assert.equal(t.sim.phase, "day");
  assert.ok(Math.hypot(m.x - x0, m.z - z0) > 1, "and off at GO");
  assert.equal(t.of("phase").filter((e) => e.to === "day" && e.round === 1).length, 1);
  t.input[0] = {};
  // E does not bank in a match
  const it = t.give(0); t.home(0); t.run(2); t.act(0, "bank"); t.run(3);
  assert.equal(t.P(0).held, it.id, "E alone banks nothing");
  assert.ok(t.P(0).bankAt > 0, "but the count has started");
  // out at five seconds: the count starts over
  t.run(60 * 5); assert.equal(t.P(0).held, it.id);
  m.x += 30; t.run(3); assert.equal(t.P(0).bankAt, 0);
  t.home(0); t.run(60 * (MATCH.bank - 1)); assert.equal(t.P(0).held, it.id, "nine seconds is not ten");
  t.run(70);
  assert.equal(t.P(0).held, 0); assert.equal(t.P(0).bank.length, 1); assert.equal(it.state, ItemState.Gone);
  assert.equal(t.of("bank").length, 1);
  assert.equal(t.P(0).bankAt, 0);
  // knocked down in your fort: no banking while you are on the floor
  const it2 = t.give(0, 1); t.home(0); t.run(60 * 4); m.knockT = 30; t.run(60 * 8);
  assert.equal(t.P(0).held, it2.id, "not while knocked flat");
  // somebody else's fort doesn't bank your loot
  m.knockT = 0; const f1 = YARD.forts[1].mat; m.x = f1.x; m.z = f1.z; t.run(60 * 11);
  assert.equal(t.P(0).held, it2.id, "a rival's fort is not yours");
  assert.deepEqual(t.sim.check(), []);
}));

test("when scavenging stops: what you still carry is LOST, you are stood back at your fort with no stars, and the thing is back on its shelf in the morning", () => clocked(SHORT, () => {
  const t = setup(); t.until("day");
  const a = t.give(0), home0 = [a.homeX, a.homeZ];
  const pocket = t.sim.items.find((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket" && LOOT[i.kind].shop !== "street")!;
  pocket.state = ItemState.Pocket; pocket.owner = 0; pocket.rest = false; t.P(0).pockets = [pocket.id];
  { const m = t.P(0).move; m.x = YARD.sellPad.x; m.z = YARD.sellPad.z; } // (Ann dawdles at the SELL stall: not her fort, and no traffic)
  const b = t.give(1, 1); t.home(1); // Bob banks in time (the day is 14 s)
  t.until("night"); assert.equal(t.P(1).bank.length, 1, "Bob banked his");
  void b;
  // (two stars on her in the last half second: too late for the police to matter, enough to see them cleared)
  while (timeOfDay(t.sim.tick).left > 0.5) t.run(1);
  t.P(0).heat = 2;
  t.until("prep");
  const ev = t.of("phase").find((e) => e.to === "prep")!;
  assert.deepEqual([ev.lost![0], ev.lost![1]], [2, 0], "Ann lost two things, Bob none");
  assert.equal(ev.took![1], LOOT[b.kind].cash, "and the round's takings are told");
  assert.equal(t.P(0).held, 0); assert.equal(t.P(0).pockets.length, 0); assert.equal(t.P(0).bank.length, 0, "nothing was delivered for her");
  assert.equal(a.state, ItemState.Gone); assert.equal(pocket.state, ItemState.Gone);
  assert.equal(t.P(0).heat, 0);
  const sp = t.sim.arena.spawns[0]; assert.ok(Math.hypot(t.P(0).move.x - sp.x, t.P(0).move.z - sp.z) < 1.5, "back at her own fort");
  // (RB38.1) the news is on: no taking, no fighting, and no trading either. Nothing pressed now is kept for later
  const loose = t.sim.items.find((i) => i.state === ItemState.World && LOOT[i.kind].carry === "drag" && !i.cart)!;
  { const m = t.P(0).move; m.x = loose.x; m.z = loose.z + 0.7; } t.act(0, "grab", loose.id); t.run(20);
  assert.equal(t.P(0).held, 0, "no scavenging while the news is on");
  { const m = t.P(1).move; m.x = YARD.sellPad.x; m.z = YARD.sellPad.z; } t.run(2); t.act(1, "sell", t.P(1).bank[0].id); t.run(3);
  assert.equal(t.P(1).cash, 0, "the counter is shut while the news is on"); assert.equal(t.P(1).bank.length, 1, "and nothing is lost by trying");
  // the morning: her lost thing is on its shelf again
  t.until("day"); t.run(3); // (the restock is the morning's first act)
  assert.equal(a.state, ItemState.World); assert.ok(Math.hypot(a.x - home0[0], a.z - home0[1]) < 0.01, "back where it came from");
  { const m = t.P(1).move; m.x = YARD.sellPad.x; m.z = YARD.sellPad.z; } t.run(2); { const was = saleValue(t.P(1).bank[0]); t.act(1, "sell", t.P(1).bank[0].id); t.run(3); assert.equal(t.P(1).cash, was, "and in the morning PENNY buys it"); }
  assert.deepEqual(t.sim.check(), []);
}));

test("the richest when the last night ends wins: cash in hand plus what the stash would sell for; everyone is held still and it is said once", () => clocked(SHORT, () => {
  const t = setup(); t.until("day");
  const a = t.give(0), b = t.give(1, 1); t.home(0); t.home(1);
  t.until("night"); t.until("prep"); t.until("day");
  // Capture values before the next morning rerolls the shelf slots.
  const annValue = LOOT[a.kind].cash, bobValue = LOOT[b.kind].cash;
  // Bob sells; Ann keeps hers in the stash: both count
  { const m = t.P(1).move; m.x = YARD.sellPad.x; m.z = YARD.sellPad.z; } t.run(2); t.act(1, "sell", t.P(1).bank[0].id); t.run(3);
  t.P(0).cash += 7; t.sim.ledger.push({ tick: 0, slot: 0, rec: 9999, kind: 0, cash: 7, salvaged: false });
  t.until("night"); t.until("over");
  assert.ok(t.sim.over);
  const s = t.sim.over!.scores, va = annValue + 7, vb = bobValue;
  assert.deepEqual(s.map((r) => [r.name, r.cash, r.stash, r.total]).sort(), [["Ann", 7, annValue, va], ["Bob", vb, 0, vb]].sort());
  assert.equal(t.sim.over!.winner, va >= vb ? 0 : 1);
  assert.ok(s[0].total >= s[1].total, "ranked");
  assert.equal(t.of("over").length, 1);
  const m = t.P(0).move, x = m.x, z = m.z; t.input[0] = { mz: 1 }; t.run(120);
  assert.ok(Math.hypot(m.x - x, m.z - z) < 0.01, "nobody moves after the end");
  assert.equal(t.of("over").length, 1, "said once");
  assert.equal(t.sim.phase, "over");
  assert.deepEqual(t.sim.check(), []);
}));

test("over the wire: a player who joins is told the match's clock, sees the same phase as the host, is held at the countdown without corrections, and hears the result (again, if they come late)", () => {
  try {
    const m = new Match(3); m.host = new HostSession({ seed: 3, match: { rounds: 1, day: 8, night: 4, prep: 2, start: 2 } });
    const a = m.join("Ann", 55), b = m.join("Bob", 55);
    m.brains[0] = (c) => walk(c.me.yaw); m.seconds(1.5);
    assert.deepEqual([CLOCK.day, CLOCK.night, CLOCK.rounds], [8, 4, 1]);
    assert.equal(a.stats.corrections, 0, "held still on both machines: nothing to correct");
    const x0 = a.me.x, z0 = a.me.z; m.seconds(2);
    assert.ok(Math.hypot(a.me.x - x0, a.me.z - z0) > 2, "and away at GO");
    m.brains[0] = (c) => idle(c.me.yaw);
    assert.equal(timeOfDay(b.latest!.tick).phase, m.host.sim.phase);
    // Ann stands in her fort with something: her machine is told the count has started
    const sim = m.host.sim, it = sim.items.find((i) => i.state === ItemState.World && LOOT[i.kind].carry === "drag" && LOOT[i.kind].shop !== "street")!;
    it.state = ItemState.Held; it.owner = 0; it.rest = false; sim.players.get(0)!.held = it.id; sim.players.get(0)!.invRev++;
    const f = YARD.forts[0].mat, q = sim.players.get(0)!.move; q.x = f.x; q.z = f.z; q.vx = q.vz = 0; m.seconds(1);
    assert.ok((a.inv.bankAt ?? 0) > 0, "the banking bar has a start to count from");
    m.seconds(14);
    assert.equal(sim.phase, "over");
    assert.ok(a.over && b.over, "both are told who won");
    assert.equal(a.over!.winner, sim.over!.winner);
    const late = m.join("Cy", 55); m.seconds(2);
    assert.ok(late.over, "and so is somebody who turns up afterwards");
    assert.deepEqual(m.problems, []);
  } finally { Object.assign(CLOCK, PLAIN); }
  void PLACED; void toWorld; void analyse;
});

// ---------------------------------------------------------------- RB23.0.1: the review's six (each reproduced, then fixed)
test("a thing dropped just before the bell is swept up with everything else unbanked, and is back on its shelf in the morning", () => clocked(SHORT, () => {
  const t = setup(); t.until("day");
  const it = t.give(0), home = { x: it.homeX, z: it.homeZ };
  // dropped in the street, 30 m from its shelf, well before the bell
  it.state = ItemState.World; it.owner = -1; it.x = it.homeX + 30; it.z = it.homeZ; it.y = 0; it.rest = true; t.P(0).held = 0;
  const shelf = t.sim.items.find((i) => i !== it && i.state === ItemState.World && LOOT[i.kind].shop !== "street" && i.x === i.homeX && i.z === i.homeZ)!;
  t.until("prep");
  assert.equal(it.state, ItemState.Gone, "the dropped thing is gone at the bell");
  assert.equal(shelf.state, ItemState.World, "a thing still on its shelf is left alone");
  assert.ok((t.of("phase").find((e) => e.to === "prep")!.swept ?? 0) >= 1);
  t.until("day"); t.run(5);
  assert.equal(it.state, ItemState.World);
  assert.ok(Math.hypot(it.x - home.x, it.z - home.z) < 0.01, "restocked on its own shelf, not where it was dropped");
}));

test("each thing banks ten seconds after IT reached the fort: one grabbed at nine seconds waits its own ten", () => clocked({ ...SHORT, day: 60 }, () => {
  const t = setup(); t.until("day");
  const a = t.give(0); t.home(0);
  t.run(Math.round(MATCH.bank * 60 - 40));
  // a second thing arrives in their pocket, nine and a bit seconds in
  const b = t.sim.items.filter((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket" && LOOT[i.kind].shop !== "street")[0];
  b.state = ItemState.Pocket; b.owner = 0; t.P(0).pockets.push(b.id);
  t.run(60);
  assert.equal(t.P(0).bank.length, 1, "the first is banked on its ten seconds");
  assert.equal(a.state, ItemState.Gone); assert.equal(b.state, ItemState.Pocket, "the second is still in the pocket");
  assert.ok(t.P(0).bankAt > 0, "and the bar is counting for it");
  t.run(Math.round(MATCH.bank * 60 - 80));
  assert.equal(t.P(0).bank.length, 1, "not yet");
  t.run(60);
  assert.equal(t.P(0).bank.length, 2, "ten seconds after it arrived");
}));

test("a thing carried out of the fort and back starts its ten seconds again", () => clocked({ ...SHORT, day: 60 }, () => {
  const t = setup(); (t.sim as unknown as { trafficEnabled: boolean }).trafficEnabled = false; t.until("day");
  t.give(0); t.home(0); t.run(Math.round(MATCH.bank * 60 - 30));
  const m = t.P(0).move; m.x += 20; t.run(3); t.home(0); t.run(60);
  assert.equal(t.P(0).bank.length, 0);
  t.run(Math.round(MATCH.bank * 60 - 50));
  assert.equal(t.P(0).bank.length, 1);
}));

test("in the preparation a belly slide floors nobody and a banana peel trips nobody; in the day both do", () => clocked({ ...SHORT, prep: 30 }, () => {
  const bowl = (t: ReturnType<typeof setup>) => {
    // from Ann's start line, sliding toward the middle of the map, with Bob stood in the way
    const a = t.P(0).move, b = t.P(1).move, sp = t.sim.arena.spawns[0], d = Math.hypot(sp.x, sp.z) || 1, ux = -sp.x / d, uz = -sp.z / d;
    a.x = sp.x; a.z = sp.z; a.y = 0; b.x = sp.x + ux * 1.3; b.z = sp.z + uz * 1.3; b.y = 0; b.vx = b.vz = 0; b.knockT = 0; b.immuneT = 0; b.slideT = 0;
    a.vx = ux * 9; a.vz = uz * 9; a.yaw = Math.atan2(ux, uz); a.slideT = 0.6; a.grounded = true; b.grounded = true;
    t.run(6);
    return b.knockT > 0;
  };
  const day = setup(); day.until("day");
  assert.ok(bowl(day), "by day a slide takes their legs out");
  const prep = setup(); prep.until("prep");
  assert.equal(prep.sim.truce, true);
  assert.equal(bowl(prep), false, "in the preparation it does not");
  assert.equal(prep.of("bowl").length, 0);
}));

test("level at the top goes to SUDDEN DEATH: the golden duck is in the market, and the first level bandit to hold it in their fort for five seconds wins", () => clocked({ ...SHORT, rounds: 1 }, () => {
  const t = setup(); t.until("sudden");
  assert.equal(t.sim.over, null, "not over yet");
  assert.deepEqual(t.sim.sudden!.tied, [0, 1]);
  assert.equal(t.of("sudden").length, 1);
  assert.equal(timeOfDay(t.sim.tick).phase, "sudden"); assert.equal(frozenAt(t.sim.tick), false, "everybody can move");
  assert.equal(t.sim.truce, false, "and anything goes");
  const duck = t.sim.items.find((i) => LOOT[i.kind].id === "rubber_duck")!;
  assert.equal(duck.state, ItemState.World);
  assert.ok(Math.hypot(duck.x - YARD.duckHome.x, duck.z - YARD.duckHome.z) < 0.01, "the duck is back in the middle");
  // Bob gets it home
  duck.state = ItemState.Pocket; duck.owner = 1; t.P(1).pockets.push(duck.id); t.home(1);
  t.run(Math.round(MATCH.duck * 60 - 30));
  assert.equal(t.sim.over, null, "four and a half seconds is not five");
  t.run(40);
  assert.equal(t.sim.over!.winner, 1); assert.equal(t.sim.over!.duck, true); assert.equal(t.sim.over!.scores[0].slot, 1, "the duck's winner heads the board");
  assert.equal(timeOfDay(t.sim.tick + 2).phase, "over", "and the clock says so");
  const m = t.P(0).move, x = m.x; t.input[0] = { mz: 1 }; t.run(30);
  assert.ok(Math.abs(m.x - x) < 0.01 && t.sim.phase === "over", "nobody moves after the end");
}));

test("sudden death with nobody getting the duck home is a draw after ninety seconds; a dollar ahead never needs it", () => clocked({ ...SHORT, rounds: 1 }, () => {
  const t = setup(); t.until("sudden"); t.until("over", 60 * 100);
  assert.equal(t.sim.over!.winner, -1); assert.deepEqual(t.sim.over!.tied, [0, 1]);
  assert.ok(Math.abs((t.sim.tick - t.of("sudden").length * 0) / 60 - (1 + 14 + 6 + MATCH.sudden)) < 1.5, "ninety seconds of it");
  const u = setup(); u.until("day"); u.P(1).cash = 5; u.until("over");
  assert.equal(u.sim.over!.winner, 1, "a dollar ahead wins outright");
  assert.equal(u.sim.sudden, null); assert.equal(u.of("sudden").length, 0);
}));

test("net worth: parts and worn gear count, so salvaging and buying are not mistakes", () => clocked({ ...SHORT, rounds: 1 }, () => {
  const t = setup(); t.until("day");
  const p = t.P(0);
  p.cash = 100; p.mats.wood = 10; p.mats.luxury = 2; p.owned = gearBit("backpack"); /* (in the drawer or on your back: it is yours) */
  const sc = t.sim.scoreOf(p), bag = GEAR.find((g) => g.id === "backpack")!.price;
  assert.equal(sc.mats, 10 * MATCH.mats.wood + 2 * MATCH.mats.luxury);
  assert.equal(sc.gear, Math.round(bag * MATCH.gear));
  assert.equal(sc.total, 100 + sc.stash + sc.mats + sc.gear);
  t.until("over");
  assert.equal(t.sim.over!.winner, 0, "and it decides the match");
}));
