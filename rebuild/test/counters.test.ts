// RB28: what the clock tower's four merchants DO (the host's rules), and what the newsroom lets out.
// Run: BFB_MAP=city BFB_SQUARE=1
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim } from "../src/sim/sim.ts";
import { yardArena, YARD } from "../src/sim/scene.ts";
import { SQUARE, MERCHANTS, padOf, atCounter } from "../src/sim/square.ts";
import { fortFrame } from "../src/sim/forts.ts";
import { FORT } from "../src/sim/tune.ts";
import { LOOT } from "../src/sim/loot.ts";
import { GEAR, TRICKS } from "../src/sim/gear.ts";
import { COST, SLING } from "../src/sim/claw.ts";
import { Newsroom, DESK, type Story } from "../src/tnn.ts";

const skip = SQUARE ? false : "only with BFB_SQUARE=1", pad = (id: string) => padOf(MERCHANTS.find((m) => m.id === id)!);
const make = (cash = 0) => {
  const sim = new Sim(11, yardArena()), p = sim.addPlayer("Blake")!; let seq = 0, rec = 5000;
  if (cash) { p.cash = cash; sim.ledger.push({ tick: 0, slot: 0, rec: 9999, kind: 0, cash, salvaged: false }); }
  const at = (q: { x: number; z: number }) => { p.move.x = q.x; p.move.z = q.z; p.move.vx = p.move.vz = 0; };
  const act = (a: object) => sim.action(0, { seq: ++seq, ...a } as never), run = (n = 6) => { for (let i = 0; i < n; i++) { sim.pushInput(0, { seq: sim.tick + 1 } as never); sim.step(); } };
  const give = (k: number) => { const id = ++rec; p.bank.push({ id, kind: k } as never); return id; };
  return { sim, p, at, act, run, give };
};
const plain = LOOT.findIndex((l) => l.cash > 20 && l.rarity < 3 && Object.keys(l.salvage).length > 0);

test("PENNY buys and nobody else does; a thing is sold once, however often you press", { skip }, () => {
  const { p, at, act, run, give } = make(), id = give(plain);
  for (const m of ["scrap", "build", "gear"]) { at(pad(m)); act({ k: "sell", ids: [id] }); run(); assert.equal(p.cash, 0, `${m} is not a till`); }
  at(pad("sell")); act({ k: "sell", ids: [id] }); act({ k: "sell", ids: [id] }); act({ k: "sell", item: id }); run();
  assert.equal(p.cash, LOOT[plain].cash); assert.equal(p.bank.length, 0);
});
test("RB37: STEVE scraps, and nobody else: not PENNY, not your own fort", { skip }, () => {
  const { p, at, act, run, give } = make(), a = give(plain), b = give(plain);
  at(pad("sell")); act({ k: "salvage", ids: [a] }); run(); assert.equal(p.bank.length, 2, "not at the till");
  at(pad("scrap")); act({ k: "salvage", ids: [a] }); act({ k: "salvage", ids: [a] }); run(); const once = { ...p.mats }; assert.equal(p.bank.length, 1);
  for (const [m, n] of Object.entries(LOOT[plain].salvage)) assert.equal(once[m as never], n);
  at(YARD.forts[0].mat); act({ k: "salvage", ids: [b] }); run(); assert.deepEqual({ ...p.mats }, once, "not at home"); assert.equal(p.bank.length, 1); at(pad("scrap")); act({ k: "salvage", ids: [b] }); run(); for (const [m, n] of Object.entries(LOOT[plain].salvage)) assert.equal(p.mats[m as never], n! * 2);
});
test("STEVE sews the padded sling for the arcade's price, once", { skip }, () => {
  const { sim, p, at, act, run } = make(), n = sim.spotAt.findIndex((s) => s.what === "sling"); assert.ok(n >= 0);
  p.mats.fabric = COST * 2; at(pad("gear")); act({ k: "spot", item: n }); run(); assert.equal(p.gear & SLING, 0, "not at Barry's");
  at(pad("scrap")); run(60); act({ k: "spot", item: n }); run(90); act({ k: "spot", item: n }); run(); assert.ok(p.gear & SLING); assert.equal(p.mats.fabric, COST, "paid once");
});
test("DAVE is paid at his counter, once, and the building happens at your fort", { skip }, () => {
  const cost = FORT.cost[1], { sim, p, at, act, run } = make(cost * 3); for (const m of ["wood", "metal"] as const) { p.mats[m] += 9; p.matsUsed[m] -= 9; }
  at(fortFrame(YARD.forts[0]).pad); act({ k: "fortUp" }); run(); assert.equal(p.cash, cost * 3, "the board at home only tells you");
  at(pad("build")); act({ k: "fortUp" }); act({ k: "fortUp" }); run(); assert.equal(p.cash, cost * 2, "two presses, one bill"); assert.equal(sim.fortLv[0], 1, "still hammering");
  run(Math.round(FORT.build * 60) + 5); assert.equal(sim.fortLv[0], 2); assert.deepEqual([...sim.fortLv].slice(1), [1, 1, 1], "nobody else's");
});
test("BARRY sells everything Rita did, and the trolley", { skip }, () => {
  const { sim, p, at, act, run } = make(3000); at(pad("gear")); act({ k: "buy", item: 1 }); run(); assert.ok(p.gear); assert.deepEqual(sim.check(), []);
  assert.ok(sim.trolleys.length > 0); assert.ok(YARD.tricksPad && Math.hypot(YARD.tricksPad.x, YARD.tricksPad.z) > 40, "the dealer keeps to his alley");
});
test("a banana skin at a counter does nothing; two steps outside it does", { skip }, () => {
  const n = GEAR.length + TRICKS.findIndex((t) => t.id === "peel") + 1;
  const go = (x: number, z: number) => { const { p, at, act, run } = make(500); at(YARD.tricksPad!); act({ k: "buy", item: n }); run(); assert.ok(p.held, "bought one"); at({ x, z }); act({ k: "drop" }); run(30); at({ x: x + 5, z }); run(90); assert.equal(p.held, 0); for (let k = 0; k < 12 && !p.move.knockT; k++) { at({ x: x + (k - 6) * 0.2, z }); run(8); at({ x, z: z + (k - 6) * 0.2 }); run(8); } return p.move.knockT > 0; };
  const g = pad("gear"); assert.ok(atCounter(g.x, g.z)); assert.equal(go(g.x, g.z), false, "safe at Barry's"); assert.equal(go(-16, 3), true, "not on the open paving");
});
test("the newsroom: 45 seconds between stories, big news jumps the queue, small news is dropped, nothing twice", () => {
  const out: string[] = [], n = new Newsroom((s) => { if (s) out.push(s.head); }), s = (head: string): Story => ({ head, sub: "", says: "", icon: "clock" });
  n.report(s("a"), 1, 0); n.report(s("a"), 1, 0); n.step(0); assert.deepEqual(out, ["a"]);
  n.report(s("small"), 0, 1); n.report(s("b"), 1, 1); for (let t = 1; t < DESK.onAir + DESK.gap - 1; t++) n.step(t); assert.deepEqual(out, ["a"], "too soon");
  n.report(s("BIG"), 2, 50); for (let t = 50; t < 54; t++) n.step(t); assert.deepEqual(out, ["a", "BIG"]);
  for (let t = 54; t < 200; t++) n.step(t); assert.ok(!out.includes("small")); assert.equal(new Set(out).size, out.length);
});
