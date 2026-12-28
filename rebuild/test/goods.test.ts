// RB37: forts that want THINGS. BFB_MAP=city BFB_SQUARE=1
import { test } from "node:test"; import assert from "node:assert/strict";
import { Sim, ItemState } from "../src/sim/sim.ts"; import { MAP, YARD, yardArena } from "../src/sim/scene.ts"; import { SQUARE } from "../src/sim/square.ts"; import { FORT, MATCH } from "../src/sim/tune.ts"; import { FORT_GOODS } from "../src/sim/economy.ts"; import { fitsWant, goodsFrom, goodsOf } from "../src/sim/wealth.ts"; import { kindOf, LOOT, MATERIALS } from "../src/sim/loot.ts"; import { bestScrap, costsFort, needsOf, readyFor, starry } from "../src/ui/track.ts"; import { missing } from "../src/ui/guide.ts";
const skip = MAP !== "city" || !SQUARE, K = kindOf;
function rich(level: number, kinds: string[]) {
  const sim = new Sim(7), p = sim.addPlayer("A")!; sim.addPlayer("B"); let seq = 0, rec = 100; sim.setFort(0, level); sim.ledger.push({ tick: 0, slot: 0, cash: 5000, rec: -1, kind: 0, salvaged: false } as never); p.cash = 5000; for (const m of MATERIALS) { p.mats[m] = 60; p.matsUsed[m] = -60; }
  for (const k of kinds) p.bank.push({ id: ++rec, kind: K(k), serial: ++sim.serials }); const run = (n: number) => { for (let i = 0; i < n; i++) sim.step(); }; const pad = YARD.buildPad!; p.move.x = pad.x; p.move.z = pad.z; run(2);
  return { sim, p, run, up: (confirm = false) => sim.action(0, { seq: ++seq, k: "fortUp", confirm } as never) };
}
test("a level that wants a thing takes it whole, once, with the cash and the materials, or takes nothing at all", { skip }, () => {
  const t = rich(2, ["gold_tape", "claw_hammer"]); t.up(); t.run(300); assert.equal(t.sim.fortLv[0], 2, "no drill"); assert.equal(t.p.cash, 5000); assert.equal(t.p.mats.wood, 60);
  t.p.bank.push({ id: 900, kind: K("tool_set"), serial: 900 }, { id: 901, kind: K("power_drill"), serial: 901 }, { id: 902, kind: K("power_drill"), serial: 902 }); const worth = t.sim.scoreOf(t.p).total; for (let i = 0; i < 5; i++) t.up(); t.run(2);
  assert.equal(t.p.cash, 5000 - FORT.cost[2]); assert.deepEqual(t.p.bank.map((r) => r.id).sort(), [101, 102, 900, 902], "the cheapest that fits, and one of it"); for (const m of MATERIALS) assert.equal(t.p.mats[m], 60 - (FORT.parts[2]?.[m] ?? 0)); assert.ok(t.sim.scoreOf(t.p).total >= worth - 2, "nobody is poorer for building"); t.run(400); assert.equal(t.sim.fortLv[0], 3); assert.deepEqual(t.sim.check(), []);
});
test("nothing out of the safe, or marked not for sale, without a yes; nothing somebody is lifting", { skip }, () => {
  for (const how of ["safe", "favourite"] as const) { const t = rich(2, ["power_drill"]); t.p.bank[0][how] = true; t.up(); t.run(300); assert.equal(t.sim.fortLv[0], 2); assert.equal(t.p.bank.length, 1); t.up(true); t.run(300); assert.equal(t.sim.fortLv[0], 3); assert.equal(t.p.bank.length, 0); assert.deepEqual(t.sim.check(), []); }
  const t = rich(2, ["power_drill"]); t.sim.players.get(1)!.lift = { from: 0, n: 0, rec: t.p.bank[0].id, level: 2, kind: K("power_drill"), at: 0, x: 0, z: 0 }; t.up(true); assert.equal(t.p.bank.length, 1);
});
test("two treasures for level 6 are two different things; one will not do for both", { skip }, () => {
  const g = goodsFrom(5, [{ id: 1, kind: K("copper_boiler") }]); assert.equal(g.filter((x) => x.rec).length, 1); const h = goodsFrom(5, [{ id: 1, kind: K("copper_boiler") }, { id: 2, kind: K("cement_mixer") }]); assert.deepEqual(h.map((x) => x.rec?.id).sort(), [1, 2]);
});
test("every want can be met every morning: enough of them in the shops for all four bandits, whatever the seed", { skip }, () => {
  for (let lv = 2; lv < 6; lv++) for (const w of goodsOf(lv)) { if (w.ids) for (const id of w.ids) assert.ok(LOOT.some((k) => k.id === id), id); const n: number[] = []; for (let seed = 1; seed <= 12; seed++) { const sim = new Sim(seed * 31, yardArena()); n.push(sim.items.filter((i) => i.state === ItemState.World && fitsWant(w, i.kind)).length); } assert.ok(Math.min(...n) >= 4, `level ${lv + 1}, ${w.name}: ${n}`); console.log(`# level ${lv + 1} ${w.name}: ${Math.min(...n)} to ${Math.max(...n)} about the city`); }
});
test("the wishlist: stars on the thing itself; banked is done; never told to scrap it; a warning when a sale would cost the fort", { skip }, () => {
  const d = K("power_drill"), mats = Object.fromEntries(MATERIALS.map((m) => [m, 60])); assert.ok(starry(d, needsOf(2, 5000, mats))); assert.ok(!readyFor(needsOf(2, 5000, mats))); assert.ok(readyFor(needsOf(2, 5000, mats, [d]))); assert.ok(!starry(d, needsOf(2, 5000, mats, [d]))); assert.equal(needsOf(2, 5000, mats, [], [d]).at(-1)!.carried, 1);
  assert.notEqual(bestScrap(needsOf(2, 5000, {}, [d]), [d]), d); assert.ok(costsFort([d], [d], 2)); assert.ok(!costsFort([d], [d, d], 2)); assert.ok(!costsFort([K("claw_hammer")], [d, K("claw_hammer")], 2)); assert.equal(missing({ level: 2, cash: 5000, mats, stash: [] }).goods.length, 1); assert.ok(missing({ level: 2, cash: 5000, mats, stash: [d] }).ok); assert.equal(FORT_GOODS.length, 6); void MATCH;
});
import { LOOT_SPAWNS } from "../src/sim/scene.ts"; import { pool, slotOf } from "../src/sim/stockroll.ts"; import { LIST } from "../src/sim/economy.ts";
test("nothing is for sale that can't stand anywhere: every good has a place in its own shop that it fits", { skip }, () => {
  const can = new Set<string>(), open = new Set<string>(); for (const s of LOOT_SPAWNS) { const g = slotOf(s); if (g) { open.add(g.shop); for (const k of pool(g).flat()) can.add(g.shop + "/" + LOOT[k].id); } else can.add(s.shop + "/" + LOOT[s.kind].id); }
  assert.deepEqual(LIST.filter((g) => open.has(g.shop) && !can.has(g.shop + "/" + g.id)).map((g) => g.shop + "/" + g.id), []);
});
