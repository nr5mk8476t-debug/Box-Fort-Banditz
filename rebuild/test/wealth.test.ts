// (RB30) FILTHY RICH: the rules of the pathway, checked on the host's own match. BFB_MAP=city only.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { Sim, type SimEvent, type SimPlayer } from "../src/sim/sim.ts";
import { YARD, MAP } from "../src/sim/scene.ts";
import { CLOCK, timeOfDay, frozenAt, holding } from "../src/sim/clock.ts";
import { FORT } from "../src/sim/tune.ts";
import { LOOT, MATERIALS, kindOf } from "../src/sim/loot.ts";
import { FORT_COST } from "../src/sim/economy.ts";
import { WEALTH, partsWorth, payout, partsShort, wealthOf, stepOf, pathOf } from "../src/sim/wealth.ts";
import { awards, newTally } from "../src/sim/tally.ts";
import { FORT_MAX, FORT_NAMES } from "../src/sim/forts.ts";
import { HostSession } from "../src/net/host.ts";
import { ClientSession } from "../src/net/client.ts";
import { memoryPair } from "../src/net/transport.ts";
import { yardArena } from "../src/sim/scene.ts";

const was = { ...CLOCK }; after(() => Object.assign(CLOCK, was));
const skip = MAP !== "city";
let seq = 1000;
function game(n = 2, clock: Partial<typeof CLOCK> = {}) {
  Object.assign(CLOCK, { day: 180, night: 90, prep: 60, start: 0, rounds: 6, sudden: 0, end: 0, ...clock });
  const sim = new Sim(5); for (let i = 0; i < n; i++) sim.addPlayer("P" + i);
  const events: SimEvent[] = [], step = (k = 1) => { for (let i = 0; i < k; i++) { sim.step(); events.push(...sim.drainEvents()); } };
  step(2);
  const act = (p: SimPlayer, k: string, more: object = {}) => sim.action(p.slot, { seq: ++seq, k, ...more } as never);
  const stand = (p: SimPlayer, at: { x: number; z: number }) => { p.move.x = at.x; p.move.z = at.z; p.move.vx = p.move.vz = 0; };
  /** money that balances the books, as a sale would */
  const cash = (p: SimPlayer, c: number) => { sim.ledger.push({ tick: 0, slot: p.slot, rec: 1e6 + sim.ledger.length, kind: 0, cash: c - p.cash, salvaged: false }); p.cash = c; p.invRev++; };
  const parts = (p: SimPlayer) => { for (const m of MATERIALS) { p.mats[m] += 60; p.matsUsed[m] -= 60; } };
  return { sim, P: [...sim.players.values()], events, step, act, stand, cash, parts };
}
const give = (sim: Sim, p: SimPlayer, ids: string[]) => { for (const id of ids) p.bank.push({ id: (sim as any).nextRec++, kind: kindOf(id), serial: 0 }); };

test("the bonus: one rounding, on the whole sale, never better one at a time; and premium trade", () => {
  assert.deepEqual(payout([330], 2), { base: 330, bonus: 0, premium: 0, total: 330, rate: 0 });
  assert.equal(payout([330], 3).total, 346); assert.equal(payout([330, 55], 4).total, 423); assert.equal(payout([1000], 5).total, 1150); assert.equal(payout([1000], 6, [0]).total, 1200);
  assert.equal(payout([1000, 1000], 6, [3, 1]).total, 2000 + 400 + 250, "a quarter more on the epic one only");
  for (let lv = 1; lv <= 6; lv++) for (let n = 1; n < 40; n++) { const list = Array.from({ length: n }, (_, i) => 5 * (1 + ((i * 7 + n) % 30))); assert.ok(payout(list, lv).total >= list.reduce((t, c) => t + payout([c], lv).total, 0), "selling in bits never pays more"); }
});
test("six levels, each with a name, something to give, and a cost; two of them before any pathway", () => {
  assert.equal(FORT_MAX, 6); for (let l = 1; l <= 6; l++) { assert.ok(stepOf(l).gives.length && stepOf(l).name); assert.equal(FORT_NAMES[l].toUpperCase(), stepOf(l).name); }
  assert.equal(pathOf(2), null); assert.equal(pathOf(3)?.id, "wealth"); assert.deepEqual(FORT.cost, FORT_COST); assert.deepEqual(WEALTH.bonus.slice(1), [0, 0, 0.05, 0.1, 0.15, 0.2]);
});
test("PENNY pays the fort's bonus once, on what the host has in the stash, and the books balance", { skip }, () => {
  const g = game(1), [p] = g.P; g.sim.setFort(0, 4); give(g.sim, p, ["power_drill", "guitar", "claw_hammer"]); g.stand(p, YARD.sellPad);
  const ids = p.bank.map((r) => r.id), base = p.bank.reduce((n, r) => n + LOOT[r.kind].cash, 0), want = base + Math.floor(base * 0.1);
  g.act(p, "sell", { ids, confirm: true }); g.act(p, "sell", { ids, confirm: true }); g.step();
  assert.equal(p.cash, want); assert.deepEqual(g.events.filter((e) => e.t === "trade").map((e: any) => [e.cash, e.bonus]), [[want, want - base]]); assert.deepEqual(g.sim.check(), []);
});
test("DAVE wants the cash AND the materials, takes both once, and never for two levels at a time", { skip }, () => {
  const g = game(1), [p] = g.P; g.stand(p, YARD.buildPad!); g.cash(p, 1000);
  g.act(p, "fortUp"); g.step(); assert.equal(p.cash, 1000, "no wood, no cottage"); assert.deepEqual(partsShort(1, p.mats), FORT.parts[1]);
  g.parts(p); g.act(p, "fortUp"); g.act(p, "fortUp"); g.act(p, "fortUp"); g.step(); assert.equal(p.cash, 1000 - FORT_COST[1]); assert.equal(p.mats.wood, 60 - FORT.parts[1]!.wood!);
  g.step(FORT.build * 60 + 2); assert.equal(g.sim.fortLv[0], 2); assert.equal(g.events.filter((e) => e.t === "fortup").length, 1); assert.deepEqual(g.sim.check(), []);
  give(g.sim, p, ["power_drill"]); g.act(p, "fortUp"); g.step(FORT.build * 60 + 2); assert.equal(g.sim.fortLv[0], 3); assert.equal(p.cash, 1000 - FORT_COST[1] - FORT_COST[2]); g.cash(p, 150);
  g.act(p, "fortUp"); g.step(); assert.equal(p.cash, 150, "and not on credit");
});
test("FILTHY RICH needs both, at once; stash, materials, gear and the fort's own worth don't count", { skip }, () => {
  const g = game(2), [a, b] = g.P;
  g.cash(a, WEALTH.cash - 1); g.sim.setFort(0, 5); a.gear = 1; for (let i = 0; i < 30; i++) give(g.sim, a, ["grand_piano"]); g.step(5); assert.equal(g.sim.over, null, "a dollar short");
  g.cash(b, WEALTH.cash * 1.6); g.sim.setFort(1, 4); g.step(5); assert.equal(g.sim.over, null, "rich, in the wrong house");
  g.sim.setFort(1, 5); g.step(); const o = g.sim.over!; assert.ok(o); assert.equal(o.how, "rich"); assert.equal(o.winner, 1); assert.equal(o.scores[0].slot, 1, "the winner heads the board");
  assert.ok(o.scores[1].total > o.scores[0].total, "(even over someone worth more)"); assert.equal(g.events.filter((e) => e.t === "over").length, 1);
  assert.equal(timeOfDay(g.sim.tick + 1).phase, "over"); assert.ok(frozenAt(g.sim.tick + 1));
  g.stand(a, YARD.sellPad); g.act(a, "sell", { ids: [a.bank[0].id], confirm: true }); g.act(b, "buy", { item: 1 }); g.step(200); assert.equal(a.cash, WEALTH.cash - 1, "no more business once it's won"); assert.equal(g.sim.over, o); assert.equal(g.events.filter((e) => e.t === "over").length, 1);
});
test("a sale that crosses the line wins at that very step; so does the hammering finishing", { skip }, () => {
  const g = game(1), [p] = g.P; g.sim.setFort(0, 5); g.cash(p, WEALTH.cash - 20); give(g.sim, p, ["guitar"]); g.stand(p, YARD.sellPad); g.act(p, "sell", { ids: [p.bank[0].id] }); g.step(); assert.equal(g.sim.over?.how, "rich");
  const h = game(1), [q] = h.P; h.sim.setFort(0, 4); h.cash(q, WEALTH.cash + FORT_COST[4]); h.parts(q); give(h.sim, q, ["tool_set"]); h.stand(q, YARD.buildPad!); h.act(q, "fortUp"); h.step(); assert.equal(q.cash, WEALTH.cash); assert.ok(!h.sim.over); h.step(FORT.build * 60 + 1); assert.equal((h.sim.over as unknown as { how: string } | null)?.how, "rich");
});
test("two in the same sixtieth of a second: more cash, then the higher fort; dead level, whoever gets a dollar ahead (never the seat)", { skip }, () => {
  for (const [cash, lv, want] of [[[WEALTH.cash, WEALTH.cash + 1], [5, 5], 1], [[WEALTH.cash + 9, WEALTH.cash + 9], [5, 6], 1]] as [number[], number[], number][]) {
    const g = game(2); g.P.forEach((p, i) => { g.cash(p, cash[i]); g.sim.setFort(i, lv[i]); }); g.step(); assert.equal(g.sim.over?.winner, want);
  }
  const g = game(2); g.P.forEach((p, i) => { g.cash(p, WEALTH.cash); g.sim.setFort(i, 5); }); g.step(30); assert.equal(g.sim.over, null); assert.equal(g.events.filter((e) => e.t === "deadheat").length, 1, "said once"); g.cash(g.P[1], WEALTH.cash + 1); g.step(); assert.equal((g.sim.over as unknown as { winner: number }).winner, 1);
});
test("not in the lobby, not after the last bell, and never in a game with no rounds", { skip }, () => {
  const g = game(1, { rounds: 0 }); g.cash(g.P[0], 99_999); g.sim.setFort(0, 6); g.step(3); assert.equal(g.sim.over, null);
  const h = game(1, { start: 50 }); h.cash(h.P[0], 99_999); h.sim.setFort(0, 6); h.step(3); assert.equal(h.sim.over, null);
});
test("the news gets each milestone once, only the highest when several are passed, and not again after spending", { skip }, () => {
  const g = game(1), [p] = g.P, marks = () => g.events.filter((e) => e.t === "rich").map((e: any) => e.mark);
  g.cash(p, WEALTH.cash * 0.26); g.step(3); g.cash(p, WEALTH.cash * 0.76); g.step(3); g.cash(p, WEALTH.cash * 0.08); g.step(3); g.cash(p, WEALTH.cash * 0.52); g.step(3); g.cash(p, WEALTH.cash); g.step(3); assert.deepEqual(marks(), [1, 3, 5]);
  assert.equal(wealthOf(WEALTH.cash, 4).won, false); assert.equal(wealthOf(WEALTH.cash, 5).won, true);
});
test("time runs out: the richest wins, a fort counts for exactly what went into it", { skip }, () => {
  const g = game(2, { day: 2, night: 1, prep: 1, rounds: 1 }), [a, b] = g.P; g.cash(a, 3000); g.cash(b, 2990); g.parts(a); g.parts(b); g.stand(a, YARD.buildPad!); g.act(a, "fortUp"); g.step(240);
  const o = g.sim.over!; assert.equal(o.how, "time"); assert.equal(o.scores.find((s) => s.slot === 0)!.fort, FORT_COST[1] + partsWorth(1)); assert.equal(o.scores[0].total, o.scores[1].total + 10);
});
test("the results count what happened: sales, scrap, knock-downs, arrests; and the awards are only for real things", { skip }, () => {
  const g = game(2), [a, b] = g.P; give(g.sim, a, ["guitar", "power_drill", "claw_hammer"]); g.stand(a, YARD.sellPad); g.act(a, "sell", { ids: a.bank.slice(0, 2).map((r) => r.id), confirm: true }); g.step();
  g.stand(a, YARD.scrapPad!); g.act(a, "salvage", { ids: a.bank.map((r) => r.id) }); g.step(); g.sim.bust(1, 0); g.step();
  g.cash(a, WEALTH.cash * 1.2); g.sim.setFort(0, 5); g.step(); const t = g.sim.over!.tally; assert.equal(t[0].sold, 2); assert.equal(t[0].scrapped, 1); assert.equal(t[1].arrests, 1); assert.equal(t[0].earned, LOOT[kindOf("guitar")].cash + LOOT[kindOf("power_drill")].cash); void b;
  const won = awards([0, 1].map((slot) => ({ slot, tally: t[slot] }))); assert.deepEqual(won.map((w) => [w.slot, w.why]), [[1, "Nicked 1 time"]]);
  assert.deepEqual(awards([{ slot: 0, tally: newTally() }, { slot: 1, tally: newTally() }]), [], "nothing done, nothing won");
});
test("REMATCH: the same people in the same seats, and nothing of the last match left; the lobby waits for START", { skip }, () => {
  const host = new HostSession({ seed: 3, match: { rounds: 6, start: 5 } }), arena = yardArena();
  const join = (name: string) => { const [m, t] = memoryPair(); host.accept(t); const box = { s: null as unknown as ClientSession, made: 0 }; const make = () => { box.made++; box.s = new ClientSession(m, arena, { name }, () => 0); box.s.onRematch = make; }; make(); return box; };
  const one = join("Ann"), two = join("Bob"); for (let i = 0; i < 330; i++) host.tick();
  const p = host.sim.players.get(0)!; p.cash = WEALTH.cash + 9; p.gear = 5; p.bank.push({ id: 1, kind: 3, serial: 0 }); p.heat = 4; host.sim.setFort(0, 5); for (let i = 0; i < 65; i++) host.tick();
  assert.equal(one.s.over?.how, "rich"); assert.equal(two.s.over?.winner, 0); assert.equal(timeOfDay(host.sim.tick).phase, "over");
  host.rematch(true); for (let i = 0; i < 70; i++) host.tick();
  assert.equal(one.made, 2); assert.equal(one.s.slot, 0); assert.equal(two.s.slot, 1); assert.deepEqual(two.s.roster.map((r) => r.name), ["Ann", "Bob"]);
  for (const c of [one, two]) { assert.equal(c.s.over, null); assert.equal(c.s.inv.cash, 0); assert.equal(c.s.inv.gear, 0); assert.deepEqual(c.s.forts, [1, 1, 1, 1]); assert.equal(c.s.status, "live"); }
  assert.ok(holding() && !frozenAt(host.sim.tick), "you can run about in the lobby"); assert.equal(host.sim.players.get(0)!.bank.length, 0); assert.deepEqual(host.sim.check(), []);
  host.begin(); host.tick(); assert.ok(!holding() && frozenAt(host.sim.tick)); for (let i = 0; i < 60 * 5 + 5; i++) host.tick(); assert.equal(host.sim.phase, "day"); assert.equal(timeOfDay(host.sim.tick).day, 1);
  for (let k = 0; k < 3; k++) { host.rematch(); for (let i = 0; i < 20; i++) host.tick(); } assert.equal(one.made, 5); assert.equal(host.sim.players.size, 2);
});
