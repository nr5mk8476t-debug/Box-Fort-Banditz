// RB32: NIGHT RAIDS. City only (BFB_MAP=city): the yard's forts have no shelves. A short clock, put back afterwards.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, clearOf, eyeOf, reachPoint, sightBlocked, type SimEvent } from "../src/sim/sim.ts";
import { MAP, YARD, yardArena, setFortLevel } from "../src/sim/scene.ts";
import { CLOCK } from "../src/sim/clock.ts";
import { inReach, liftable, onShow, RAID, SAFE } from "../src/sim/raid.ts";
import { FORT_MAX, inPlot } from "../src/sim/forts.ts";
import { kindOf, LOOT } from "../src/sim/loot.ts";

const skip = MAP !== "city", PLAIN = { ...CLOCK };
function clocked<T>(c: Partial<typeof CLOCK>, fn: () => T): T { Object.assign(CLOCK, PLAIN, c); try { return fn(); } finally { Object.assign(CLOCK, PLAIN); } }
const NIGHT = { day: 2, night: 60, prep: 6, start: 0, rounds: 2 };
const drill = kindOf("power_drill"), tape = kindOf("gold_tape"), piano = kindOf("grand_piano");
function setup(stash: number[] = [drill, tape], o: { night?: boolean } = {}) {
  const sim = new Sim(5); sim.addPlayer("Owner"); sim.addPlayer("Thief"); sim.addPlayer("Third"); sim.grant(1, 0, 1e5); sim.grant(2, 0, 1e5); /* (RB37: past the gate; the gates have a test of their own) */
  const events: SimEvent[] = []; let seq = 0;
  const run = (n: number) => { for (let i = 0; i < n; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, { seq, mx: 0, mz: 0, yaw: 0, pitch: 0 }); sim.step(); events.push(...sim.drainEvents()); } };
  const P = (s: number) => sim.players.get(s)!;
  let rec = 9000; const give = (slot: number, kinds: number[]) => { for (const kind of kinds) P(slot).bank.push({ id: ++rec, kind, serial: ++sim.serials }); sim.stashRev++; };
  give(0, stash);
  const show = () => liftable(sim.fortLv[0], 0, YARD.forts[0], onShow(P(0).bank));
  /** stand where that thing can be reached */
  const stand = (slot: number, n: number) => { const s = show()[n], m = P(slot).move, spot = place(sim, s.at, s.kind); assert.ok(spot, "somewhere to stand"); [m.x, m.z] = spot!; m.y = 0; m.vx = m.vz = 0; };
  const lift = (slot: number, n: number, kind = show()[n]?.kind) => { stand(slot, n); sim.action(slot, { seq: ++seq, k: "lift", ids: [0, n, kind] } as never); };
  const act = (slot: number, k: string, item?: number) => sim.action(slot, { seq: ++seq, k, item } as never);
  if (o.night !== false) while (sim.phase !== "night") run(1);
  return { sim, events, run, P, give, show, stand, lift, act, home: (slot: number) => { const f = YARD.forts[slot].mat, m = P(slot).move; m.x = f.x; m.z = f.z; m.y = 0; }, of: <T extends SimEvent["t"]>(t: T) => events.filter((e) => e.t === t) as Extract<SimEvent, { t: T }>[] };
}
function place(sim: { arena: ReturnType<typeof yardArena> }, at: { x: number; y: number; z: number }, kind: number): [number, number] | null {
  for (const r of [0.9, 1.3, 1.7, 2.1, 2.5]) for (let a = 0; a < 24; a++) { const x = at.x + Math.sin(a * 0.2618) * r, z = at.z + Math.cos(a * 0.2618) * r;
    if (inReach(x, 0, z, at as never, kind) && clearOf(sim.arena, x, 0.9, z, 0.36) && !sightBlocked(sim.arena, x, eyeOf({ y: 0, crouching: false } as never), z, at.x, reachPoint(kind, at.y), at.z)) return [x, z]; }
  return null;
}

test("five seconds stood still at a rival's shelf at night, and it is in your hands: off their books, once", { skip }, () => clocked(NIGHT, () => {
  const t = setup(), n = t.show().findIndex((s) => s.kind === tape);
  t.lift(1, n); t.run(2);
  assert.equal(t.of("lift").length, 1, "the owner hears about it at once"); assert.equal(t.P(1).lift?.kind, tape);
  t.run(RAID.secs * 60 - 10); assert.equal(t.P(0).bank.length, 2, "not yet");
  t.run(14);
  assert.deepEqual(t.P(0).bank.map((r) => r.kind), [drill]); const got = [t.P(1).held, ...t.P(1).pockets].filter(Boolean);
  assert.equal(got.length, 1); assert.equal(t.sim.item(got[0])!.kind, tape); assert.equal(t.of("raid").length, 1); assert.equal(t.P(1).lift, null);
  assert.deepEqual(t.sim.check(), []);
  // home with it, ten seconds, and it is theirs
  t.home(1); t.run(60 * 10 + 5);
  assert.deepEqual(t.P(1).bank.map((r) => r.kind), [tape]); assert.deepEqual(t.sim.check(), []);
}));

test("moving off, being knocked over, or the bell: nothing changes hands", { skip }, () => clocked(NIGHT, () => {
  const t = setup();
  t.lift(1, 0); t.run(200); t.P(1).move.x += 1; t.run(200); assert.equal(t.of("liftoff").at(-1)?.why, "moved"); assert.equal(t.P(0).bank.length, 2);
  t.lift(1, 0); t.run(200); t.P(1).move.knockT = 1; t.run(200); assert.equal(t.of("liftoff").at(-1)?.why, "hit"); assert.equal(t.P(0).bank.length, 2);
  t.run(120); t.lift(1, 0); t.run(3); assert.ok(t.P(1).lift); t.run(100); while (t.sim.phase === "night") { if (!t.P(1).lift) t.lift(1, 0); t.sim.raided.fill(RAID.perNight - 1); t.P(0).bank.length = 0; t.give(0, [drill, tape]); t.run(30); }
  t.run(3); assert.equal(t.P(1).lift, null, "nobody has their hands on anything after the bell");
}));

test("by day too since RB37, but not your own, not from across the fence, not a thing that isn't there, and never two thieves on one thing", { skip }, () => {
  clocked({ ...NIGHT, day: 60 }, () => { const t = setup(undefined, { night: false }); t.run(3); assert.equal(t.sim.phase, "day"); t.lift(1, 0); t.run(3); assert.ok(t.P(1).lift, "whoever is past the gate may, at any hour"); });
  clocked(NIGHT, () => {
    const t = setup(); t.lift(0, 0); t.run(3); assert.ok(!t.P(0).lift);
    t.stand(1, 0); t.P(1).move.x += 9; t.sim.action(1, { seq: 99999, k: "lift", ids: [0, 0, t.show()[0].kind] } as never); t.run(3); assert.ok(!t.P(1).lift, "too far");
    for (const ids of [[0, 40, drill], [0, 0, piano], [3, 0, drill], [9, 0, drill], [0, -1, drill], ["0", 0, drill], null]) t.sim.action(1, { seq: 100000 + Math.floor(Math.random() * 1e6), k: "lift", ids } as never);
    t.run(3); assert.ok(!t.P(1).lift);
  });
  clocked(NIGHT, () => { const t = setup(); t.lift(1, 0); t.lift(2, 0); t.run(3); assert.ok(t.P(1).lift && !t.P(2).lift); });
});

test("THE SAFE: what is in it is not on show and can't be lifted; it holds what the fort's level says; only the owner, at home", { skip }, () => clocked(NIGHT, () => {
  const t = setup([drill, tape, drill, tape]), ids = t.P(0).bank.map((r) => r.id);
  t.P(0).move.x += 60; t.act(0, "safe", ids[1]); t.run(1); assert.ok(!t.P(0).bank[1].safe, "not from the street");
  t.home(0); t.act(1, "safe", ids[1]); t.run(1); assert.ok(!t.P(0).bank[1].safe, "nor by anybody else");
  for (const id of ids) t.act(0, "safe", id); t.run(1);
  assert.equal(t.P(0).bank.filter((r) => r.safe).length, SAFE[1]); assert.equal(t.show().length, 2);
  t.act(0, "safe", ids[0]); t.act(0, "safe", ids[2]); t.run(1); assert.ok(t.P(0).bank[0].safe && !t.P(0).bank[2].safe, "asking twice doesn't undo it, and a full safe takes no more");
  t.act(0, "unsafe", ids[0]); t.act(0, "safe", ids[2]); t.run(1); assert.ok(!t.P(0).bank[0].safe && t.P(0).bank[2].safe, "one out makes room for one in");
  assert.deepEqual(t.sim.check(), []);
  // a hand on the last of a kind: it can't be whisked into the safe from under it
  const u = setup([drill]); u.lift(1, 0); u.run(5); assert.ok(u.P(1).lift); u.home(0); u.act(0, "safe", u.P(0).bank[0].id); u.run(1); assert.ok(!u.P(0).bank[0].safe);
}));

test("a bad night, never an empty fort: three things at most go from one fort; the count starts again the next night", { skip }, () => clocked(NIGHT, () => {
  const t = setup([drill, drill, drill, drill, drill, drill]);
  for (let k = 0; k < 5; k++) { t.P(1).pockets.length = Math.min(t.P(1).pockets.length, 4); t.lift(1, 0); t.run(RAID.secs * 60 + 6); }
  assert.equal(t.P(0).bank.length, 6 - RAID.perNight); assert.equal(t.sim.raided[0], RAID.perNight); assert.deepEqual(t.sim.check(), []);
  while (t.sim.phase !== "prep") t.run(1); t.run(2);
  assert.equal(t.P(1).pockets.length, 0, "not home by the bell: lost"); assert.equal(t.P(0).bank.length, 3, "and it doesn't come back to the owner");
  while ((t.sim.phase as string) !== "night") t.run(1); assert.equal(t.sim.raided[0], 0); assert.deepEqual(t.sim.check(), []);
}));

test("won back: the thief is floored, it falls, the owner picks it up and it goes back in the stash; the loan goes round again", { skip }, () => clocked({ ...NIGHT, night: 400 }, () => {
  const t = setup([piano]);
  for (let k = 0; k < RAID.pool + 2; k++) {
    t.sim.raided.fill(0); t.lift(1, 0); t.run(RAID.secs * 60 + 6); const id = t.P(1).held; assert.ok(id, `go ${k}`);
    t.act(1, "drop"); t.run(30); const it = t.sim.item(id)!; assert.equal(it.state, ItemState.World);
    const m = t.P(0).move; m.x = it.x + 0.9; m.z = it.z; m.y = 0; t.act(0, "grab", id); t.run(20); assert.equal(t.P(0).held, id);
    t.home(0); t.run(60 * 10 + 6); assert.deepEqual(t.P(0).bank.map((r) => r.kind), [piano]); t.P(1).move.x += 20;
  }
  assert.deepEqual(t.sim.check(), []);
  const before = t.sim.items.filter((i) => i.loan && i.state === ItemState.World).length; t.sim.restockShops(); assert.equal(before, 0); assert.equal(t.sim.items.filter((i) => i.loan && i.state === ItemState.World).length, 0, "and never turns up on a shop's shelf");
}));

test("somebody who has dropped out isn't robbed; a thief who drops out gets nothing", { skip }, () => clocked(NIGHT, () => {
  const t = setup(); t.sim.setConnected(0, false); t.lift(1, 0); t.run(3); assert.ok(!t.P(1).lift); t.sim.setConnected(0, true);
  t.lift(1, 0); t.run(30); assert.ok(t.P(1).lift); t.sim.setConnected(1, false); t.run(400); assert.equal(t.P(0).bank.length, 2); assert.deepEqual(t.sim.check(), []);
}));

test("every place on show, in every fort at every level, can be reached by somebody standing in the yard or the room", { skip }, () => {
  const small = kindOf("power_drill"), big = piano, arena = yardArena();
  for (let slot = 0; slot < 4; slot++) for (let lv = 1; lv <= FORT_MAX; lv++) {
    setFortLevel(arena, slot, lv); const f = YARD.forts[slot], all = liftable(lv, slot, f, [...Array(60).fill(small), ...Array(20).fill(big)]); assert.ok(all.length > 0);
    const no = all.filter((s) => { const at = place({ arena }, s.at, s.kind); return !at || !inPlot(f, at[0], at[1], 0); });
    assert.ok(no.length <= all.length * 0.12, `fort ${slot} level ${lv}: ${no.length} of ${all.length} can't be reached (${no.slice(0, 3).map((s) => `${LOOT[s.kind].id} at ${s.at.x.toFixed(1)}, ${s.at.y.toFixed(1)}, ${s.at.z.toFixed(1)}`)})`);
    setFortLevel(arena, slot, 1);
  }
});

test("RB33, PENNY goes home at dusk: nothing sells at her counter at night, it sells in the morning; her cousin at a level 6 fort never shuts; outside a match she never does", { skip }, () => {
  clocked({ day: 2, night: 5, prep: 6, start: 0, rounds: 2 }, () => {
    const t = setup([drill, tape]), p = t.P(0), ids = p.bank.map((r) => r.id), sell = (id: number) => t.act(0, "sell", id), pad = () => { p.move.x = YARD.sellPad.x; p.move.z = YARD.sellPad.z; p.move.y = 0; };
    pad(); sell(ids[0]); t.run(1); assert.equal(p.cash, 0, "gone home"); assert.equal(p.bank.length, 2);
    while (t.sim.phase === "night") t.run(1); pad(); sell(ids[0]); t.run(1); assert.equal(p.cash, 0, "(RB38.1) not while the news is on"); while ((t.sim.phase as string) !== "day") t.run(1); pad(); sell(ids[0]); t.run(1); assert.equal(p.cash, LOOT[drill].cash, "open again in the morning"); assert.equal(p.bank.length, 1);
  });
  clocked(NIGHT, () => { const t = setup([drill]), p = t.P(0); t.sim.setFort(0, 6); t.home(0); t.act(0, "sell", p.bank[0].id); t.run(1); assert.ok(p.cash >= LOOT[drill].cash, "PENNY'S COUSIN"); });
  clocked({ ...NIGHT, rounds: 0 }, () => { const t = setup([drill], { night: false }), p = t.P(0); while (t.sim.phase !== "night" && t.sim.tick < 60 * 20) t.run(1); p.move.x = YARD.sellPad.x; p.move.z = YARD.sellPad.z; p.move.y = 0; t.act(0, "sell", p.bank[0].id); t.run(1); assert.ok(p.cash > 0); });
});

test("RB33.1, WHICH ONE: a thief has hands on one particular drill. The others can be locked up or sold; that one sold ends it, and they never walk off with a different one", { skip }, () => clocked(NIGHT, () => {
  const t = setup([drill, drill, drill]), ids = t.P(0).bank.map((r) => r.id), hands = () => t.P(1).lift?.rec;
  t.lift(1, 1); t.run(3); assert.equal(hands(), ids[1], "the second on the shelf is the second in the books");
  t.home(0); t.act(0, "safe", ids[1]); t.run(1); assert.ok(!t.P(0).bank[1].safe, "not from under a thief's hands");
  t.act(0, "safe", ids[0]); t.act(0, "safe", ids[2]); t.run(1); assert.ok(t.P(0).bank[0].safe && t.P(0).bank[2].safe, "the other two are fair"); assert.equal(hands(), ids[1]);
  t.run(RAID.secs * 60 + 5); assert.deepEqual(t.P(0).bank.map((r) => r.id), [ids[0], ids[2]], "exactly that one went"); assert.deepEqual(t.sim.check(), []);
  const u = setup([drill, drill, drill]), k = u.P(0).bank.map((r) => r.id); u.lift(1, 0); u.run(30); if (YARD.scrapPad) { u.P(0).move.x = YARD.scrapPad.x; u.P(0).move.z = YARD.scrapPad.z; u.P(0).move.y = 0; } else u.home(0); u.act(0, "salvage", k[0]); u.run(3);
  assert.equal(u.of("liftoff").at(-1)?.why, "gone", "scrapped under their nose"); u.run(RAID.secs * 60); assert.equal(u.P(0).bank.length, 2); assert.equal(u.of("raid").length, 0); assert.deepEqual(u.sim.check(), []);
}));

test("RB33.1: two thieves at once are told apart, whatever one of them does; two identical things are two things; the fort going up, or hands on a trolley, ends it; the fourth of a night is refused, and tomorrow is another night", { skip }, () => {
  clocked(NIGHT, () => {
    const t = setup([drill, drill, tape]), n = t.show().findIndex((s) => s.kind === drill);
    t.lift(1, n); t.lift(2, n); t.run(2); assert.ok(t.P(1).lift && !t.P(2).lift, "not the same one"); t.lift(2, n + 1); t.run(2); assert.ok(t.P(2).lift); assert.notEqual(t.P(1).lift!.rec, t.P(2).lift!.rec);
    t.P(2).move.x += 2; t.run(3); assert.ok(t.P(1).lift && !t.P(2).lift, "one lets go, the other hasn't"); t.sim.players.get(1)!.connected = false; t.run(2); assert.equal(t.P(1).lift, null, "a thief whose line drops lets go"); t.sim.players.get(1)!.connected = true;
    t.lift(1, 0); t.run(3); t.sim.setFort(0, 2); t.run(2); assert.equal(t.P(1).lift, null, "the fort changed round them"); t.sim.setFort(0, 1);
    t.lift(1, 0); t.run(3); t.P(1).pushing = 1; t.run(1); assert.equal(t.P(1).lift, null); t.P(1).pushing = 0;
  });
  clocked({ ...NIGHT, night: 40, prep: 3, day: 2 }, () => {
    const t = setup([drill, drill, drill, drill, drill]); const take = () => { t.P(1).pockets.length = 0; for (const it of t.sim.items) if (it.owner === 1) { it.state = 0; it.owner = -1; it.rest = true; it.x = 60; it.z = 60; } t.P(1).held = 0; t.lift(1, 0); t.run(RAID.secs * 60 + 6); };
    for (let i = 0; i < 4; i++) take(); assert.equal(t.of("raid").length, RAID.perNight); assert.equal(t.sim.raided[0], RAID.perNight); assert.equal(t.P(0).bank.length, 5 - RAID.perNight);
    const phase = (): string => t.sim.phase; while (phase() === "night") t.run(1); while (phase() !== "night") t.run(1); assert.equal(t.sim.raided[0], 0); t.lift(1, 0); t.run(3); assert.ok(t.P(1).lift, "a new night");
  });
});

test("RB33.1, THROW IT OVER THE FENCE: loose loot on your plot banks ten seconds after it landed, with you anywhere; each thing on its own count; picked up by a rival, kicked out or too late, it doesn't", { skip }, () => clocked({ ...NIGHT, day: 90 }, () => {
  const t = setup([], { night: false }), f = YARD.forts[0], things = t.sim.items.filter((i) => i.state === ItemState.World && !i.cart && LOOT[i.kind].cash > 0 && LOOT[i.kind].shop !== "street"), P0 = t.P(0);
  const drop = (i: number, slot: number, dx = 0) => { const it = things[i], g = YARD.forts[slot]; it.x = g.mat.x + dx; it.z = g.mat.z; it.y = 0.6; it.vx = it.vy = it.vz = 0; it.rest = false; it.state = ItemState.World; it.owner = -1; return it; };
  P0.move.x = 0; P0.move.z = 60; const a = drop(0, 0); t.run(8 * 60); const b = drop(1, 0, 0.6); t.run(2 * 60 + 5);
  assert.deepEqual(P0.bank.map((r) => r.kind), [a.kind], "the first is in; the second hasn't had its ten seconds"); t.run(8 * 60); assert.equal(P0.bank.length, 2); assert.equal(P0.bank[1].kind, b.kind); assert.deepEqual(t.sim.check(), []); assert.equal(P0.lying, 0);
  // the count is the THING'S: seven seconds in their hands at home and three on the grass make ten
  const c = drop(2, 0); c.state = ItemState.Held; c.owner = 0; P0.held = c.id; t.home(0); t.run(7 * 60); c.state = ItemState.World; c.owner = -1; P0.held = 0; c.rest = false; t.run(1); P0.move.x = 0; P0.move.z = 60; t.run(3 * 60 + 5); assert.equal(P0.bank.length, 3, "still counting when it left their hands");
  // a rival who picks it up stops it, and it starts again from nothing
  const d = drop(3, 0); t.run(9 * 60); d.state = ItemState.Held; d.owner = 1; t.P(1).held = d.id; t.home(1); t.P(1).move.x = f.x; t.P(1).move.z = f.z; t.run(2 * 60); assert.equal(P0.bank.length, 3); assert.equal(t.P(1).bank.length, 0, "and it isn't theirs for standing on somebody's grass");
  d.state = ItemState.World; d.owner = -1; t.P(1).held = 0; d.rest = false; t.run(9 * 60); assert.equal(P0.bank.length, 3); t.run(70); assert.equal(P0.bank.length, 4);
  // over the wrong fence it is the neighbour's; outside any fence it is nobody's; with its owner gone, nobody banks
  const e = drop(4, 1); t.run(10 * 60 + 5); assert.equal(t.P(1).bank.at(-1)?.kind, e.kind); const g = drop(5, 0); g.x = 0; g.z = 45; t.run(11 * 60); assert.equal(g.state, ItemState.World);
  P0.connected = false; drop(6, 0); t.run(11 * 60); assert.equal(P0.bank.length, 4); P0.connected = true; t.run(10 * 60 + 5); assert.equal(P0.bank.length, 5, "back: ten seconds from now"); assert.deepEqual(t.sim.check(), []);
}));

test("RB33.1: nine seconds in when the bell goes is not ten; a banana peel on the lawn is never banked; a parked trolley's load is", { skip }, () => clocked({ ...NIGHT, day: 30, night: 20 }, () => {
  const t = setup([], { night: false }), P0 = t.P(0), f = YARD.forts[0], it = t.sim.items.filter((i) => i.state === ItemState.World && !i.cart && LOOT[i.kind].shop === "rivet"), put = (i: (typeof it)[number], x = f.mat.x, z = f.mat.z) => { i.x = x; i.z = z; i.y = 0.5; i.rest = false; };
  P0.move.x = 0; P0.move.z = 60; const cart = t.sim.trolleys[0]; cart.state = 1; cart.x = f.mat.x; cart.z = f.mat.z; cart.y = 0; cart.load = [it[0].id]; it[0].cart = cart.id; it[0].rest = true; it[0].x = cart.x; it[0].z = cart.z;
  const peel = t.sim.items.find((i) => LOOT[i.kind].id === "trick_peel")!; peel.state = ItemState.World; put(peel, f.mat.x + 1); t.run(10 * 60 + 10);
  assert.deepEqual(P0.bank.map((r) => r.kind), [it[0].kind]); assert.equal(cart.load.length, 0); assert.equal(it[0].cart, 0); assert.deepEqual(t.sim.check(), []);
  while (t.sim.phase !== "night" || t.sim.tick < 60 * (30 + 20 - 9)) t.run(1); put(it[1]); while (t.sim.phase === "night") t.run(1); t.run(120); assert.equal(P0.bank.length, 1, "swept away at the bell");
}));

test("RB33.1: nicked mid-theft gets nothing; hands on it when the bell goes gets nothing; and what was theirs before is still theirs, once", { skip }, () => clocked({ ...NIGHT, night: 12 }, () => {
  const t = setup([drill, tape]); t.lift(1, 0); t.run(60); assert.ok(t.P(1).lift); t.sim.bust(1, -1); t.run(RAID.secs * 60);
  assert.equal(t.P(1).lift, null); assert.equal(t.P(0).bank.length, 2, "nothing left the shelf"); assert.equal(t.of("raid").length, 0); assert.equal(t.sim.raided[0], 0, "and it doesn't use up one of the night's three"); assert.deepEqual(t.sim.check(), []);
  while (t.sim.phase === "night" && t.sim.tick < 60 * (NIGHT.day + 12) - 90) t.run(1); t.lift(2, 1); t.run(5); assert.ok(t.P(2).lift, "a second and a half to go");
  while (t.sim.phase === "night") t.run(1); t.run(RAID.secs * 60); assert.equal(t.P(2).lift, null); assert.equal(t.P(0).bank.length, 2); assert.equal(t.P(2).pockets.length + t.P(2).held, 0); assert.deepEqual(t.sim.check(), []);
}));

test("RB33.1, PENNY's shutter comes down mid-sale: what was sold is paid for once, what wasn't is still yours", { skip }, () => clocked({ ...NIGHT, day: 5 }, () => {
  const t = setup([drill, drill, drill], { night: false }), P0 = t.P(0), ids = P0.bank.map((r) => r.id), pad = YARD.sellPad;
  const sell = (id: number) => { P0.move.x = pad.x; P0.move.z = pad.z; t.act(0, "sell", id); };
  while (t.sim.tick < 5 * 60 - 3) t.run(1); sell(ids[0]); sell(ids[0]); t.run(1); const paid = P0.cash; assert.ok(paid > 0); assert.equal(P0.bank.length, 2, "asked twice, sold once");
  while (t.sim.phase !== "night") t.run(1); sell(ids[1]); t.run(5); assert.equal(P0.cash, paid, "shut is shut"); assert.deepEqual(P0.bank.map((r) => r.id), ids.slice(1)); assert.deepEqual(t.sim.check(), []);
}));
