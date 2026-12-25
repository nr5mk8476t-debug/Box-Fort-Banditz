// RB31.2: the economy's own rules, checked against the numbers in economy.ts (nothing typed in twice).
import { test } from "node:test";
import assert from "node:assert/strict";
import { BONUS, FINAL, FORT_COST, FORT_PARTS, GEAR_PRICE, KEPT, LIST, WIN, WORTH, market, priceOf } from "../src/sim/economy.ts";
import { LOOT, kindOf, autoPocket, partsValue } from "../src/sim/loot.ts";
import { GEAR, cartFits, TROLLEY } from "../src/sim/gear.ts";
import { PRIVATE_SALE, payout, spentOn, worthOf, stepOf } from "../src/sim/wealth.ts";
import { procLoot } from "../src/render/proc.ts";
import { Sim } from "../src/sim/sim.ts";
import { YARD } from "../src/sim/scene.ts";

const of = (id: string) => LOOT[kindOf(id)];
test("every price is inside its rarity's range, and scrapping never beats selling at the final count", () => {
  for (const g of LIST) { const k = of(g.id), [lo, hi] = WORTH[g.rarity]; assert.equal(k.rarity, g.rarity); assert.ok(g.cash >= lo && g.cash <= hi, `${g.id} $${g.cash} is outside ${lo} to ${hi}`);
    assert.ok(partsValue(k) <= g.cash, `${g.id}: its parts count for ${partsValue(k)}, it sells for ${g.cash}`); assert.ok(Object.keys(k.salvage).length, `${g.id} scraps into nothing`); }
  for (const [id, cash] of Object.entries(KEPT)) assert.ok(cash >= WORTH[4][0] && cash <= WORTH[4][1] && !LIST.some((g) => g.id === id), `${id} is kept for the landmarks`);
});
test("what fits a pocket: nearly everything everyday, some epics, a few legendaries; and every new thing has a model", () => {
  const share = (r: number) => { const l = LIST.filter((g) => g.rarity === r); return l.filter((g) => autoPocket(kindOf(g.id))).length / l.length; };
  console.log("  pocketable: " + [0, 1, 2, 3, 4].map((r) => (share(r) * 100).toFixed(0) + "%").join(" / "));
  assert.ok(share(0) >= 0.95 && share(1) >= 0.75 && share(1) <= 0.92 && share(2) >= 0.5 && share(2) <= 0.7 && share(3) >= 0.15 && share(3) <= 0.3);
  for (const g of LIST) if (g.size) assert.ok(procLoot(g.id), `${g.id} has no model`);
});
test("a trolley: one big thing and two small ones, whatever they are", () => {
  assert.ok(cartFits({}, [], "drag") && cartFits({}, [], "heave") && cartFits({}, ["heave"], "pocket")); assert.ok(!cartFits({}, ["heave"], "drag")); assert.ok(!cartFits({}, Array(TROLLEY.hands).fill("pocket"), "pocket"));
});
test("the prices the merchants show are the ones in the economy", () => { for (const g of GEAR) if (GEAR_PRICE[g.id]) assert.equal(g.price, GEAR_PRICE[g.id], g.id); assert.ok(FORT_COST.every((c, i) => !i || c > FORT_COST[i - 1])); assert.ok(FORT_COST.slice(1, 5).reduce((a, b) => a + b, 0) < WIN.cash); });
test("a sale is rounded down once: selling one at a time never pays more; nothing sells for a negative or a fraction", () => {
  const l = LIST.filter((_, i) => i % 9 === 0); for (let lv = 1; lv <= 6; lv++) { const all = payout(l.map((g) => g.cash), lv, l.map((g) => g.rarity)).total, one = l.reduce((n, g) => n + payout([g.cash], lv, [g.rarity]).total, 0); assert.ok(one <= all && Number.isInteger(all) && all >= l.reduce((n, g) => n + g.cash, 0)); }
  assert.ok(BONUS.every((b, i) => !i || b >= BONUS[i - 1]));
});
test("the final count is its parts added up, and a fort counts for what went into it: a last-minute upgrade gains nothing", () => {
  const w = worthOf(500, 300, { wood: 4, luxury: 2 }, 130, spentOn(4)); assert.equal(w.total, w.cash + w.stash + w.mats + w.gear + w.fort);
  for (let lv = 1; lv < 6; lv++) { const mats = FORT_PARTS[lv], cash = FORT_COST[lv] + 50; assert.ok(worthOf(50, 0, {}, 0, spentOn(lv + 1)).total <= worthOf(cash, 0, mats, 0, spentOn(lv)).total + 1, `level ${lv + 1}`); }
  assert.equal(FINAL.fort, 1);
});
test("a market event changes a price everywhere at once, and goes away again", () => {
  const g = LIST.find((x) => x.shop === "bass")!, k = of(g.id), before = k.cash; market.shop = { bass: 1.4 }; assert.equal(k.cash, Math.round(before * 1.4)); assert.equal(of("claw_hammer").cash, LIST.find((x) => x.id === "claw_hammer")!.cash); delete market.shop; assert.equal(k.cash, before); assert.equal(priceOf({ cash: 7, shop: "x", salvage: {} }), 7);
});
test("level 6 sells at its own fort for exactly what Penny pays; level 5 can't, and nobody can at somebody else's", () => {
  const sim = new Sim(5); sim.addPlayer("A"); sim.addPlayer("B"); const p = sim.players.get(0)!; let seq = 0; const f = YARD.forts;
  const go = (at: { x: number; z: number }, lv: number) => { p.bank = [{ id: 900 + seq, kind: kindOf("guitar"), serial: 1 } as never]; p.cash = 0; (sim.fortLv as Record<number, number>)[0] = lv; p.move.x = at.x; p.move.z = at.z; p.move.y = 0; sim.action(0, { seq: ++seq, k: "sell", ids: [p.bank[0].id], confirm: true } as never); return p.cash; };
  assert.equal(go(f[0].mat, PRIVATE_SALE - 1), 0); assert.equal(go(f[1].mat, PRIVATE_SALE), 0);
  const k = of("guitar"); assert.equal(go(f[0].mat, PRIVATE_SALE), payout([k.cash], PRIVATE_SALE, [k.rarity]).total); assert.equal(go(YARD.sellPad, 1), k.cash);
  assert.ok(stepOf(6).gives.some((t) => /home/i.test(t)), "and the card says so");
});
test("RB34: nothing you can carry off is a plain box: everything the city stocks has a model", () => {
  const box = new Set(["confiscated_gear"]); // (a bag: only there after somebody has been nicked)
  for (const k of LOOT) if (k.shop === "police_station" && !box.has(k.id)) assert.ok(procLoot(k.id), `${k.id} has no model`);
});
