// RB38.2: THE LOOT LOOP (Blake: "I envision filling your pockets with cheap, low-rarity items, then dragging home a good piece of loot"). What a thing is, how it is carried and what it is worth all say the same. Every place, every bin, every kind.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOT, POCKETS, autoPocket, kindOf } from "../src/sim/loot.js";
import { ALSO, FORT_GOODS, FORT_PARTS, LIST, WORTH } from "../src/sim/economy.js";
import { hauled } from "../src/sim/haul.js";
import { DEPTS, fillAll, pool, slotOf } from "../src/sim/stockroll.js";
import { FINDS, FIND_KINDS, findPool } from "../src/sim/finds.js";
import { LOOT_SPAWNS, MAP } from "../src/sim/scene.js";
import { SQUARE } from "../src/sim/square.js";
import { makeRng } from "../src/sim/sim.js";
import { fitsWant } from "../src/sim/wealth.js";
const skip = MAP !== "city" || !SQUARE, mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
/** everything anybody can pick up in a match: any shop's any place, the police's shelves, every bin */
const obtainable = (): number[] => [...new Set([...LOOT_SPAWNS.flatMap((s) => { const g = slotOf(s); return g ? pool(g).flat() : [s.kind]; }), ...FIND_KINDS.flatMap((k) => findPool(k).flat())])];

test("common and uncommon go in a pocket; rare, epic and legendary are hauled: no exceptions, anywhere", { skip }, () => {
  const all = obtainable();
  assert.ok(all.length > 150, `${all.length} kinds`);
  for (const k of all) {
    const L = LOOT[k];
    assert.equal(autoPocket(k), L.rarity <= 1, `${L.id}: rarity ${L.rarity}, carried "${L.carry}"`);
    assert.equal(hauled(k), L.rarity >= 2, L.id);
  }
  for (const r of [2, 3, 4]) assert.ok(all.some((k) => LOOT[k].rarity === r));
});

test("and they look it: nothing pocketed is bigger than a bag would take, nothing hauled is small enough to tuck under an arm", { skip }, () => {
  for (const k of obtainable()) {
    const L = LOOT[k], long = Math.max(...L.size), litres = L.size[0] * L.size[1] * L.size[2] * 1000;
    if (autoPocket(k)) assert.ok((long <= 0.65 && litres <= 60) || L.id === "rubber_chicken", `${L.id}: ${long} m, ${litres.toFixed(0)} litres`);
    else assert.ok(long >= 0.6 && litres >= 75, `${L.id}: ${long} m, ${litres.toFixed(0)} litres`);
  }
});

test("worth: every price in its rarity's range, no two ranges touching, and the least prize is worth more than a pocketful of the best small things", { skip }, () => {
  for (let r = 1; r < 5; r++) assert.ok(WORTH[r][0] > WORTH[r - 1][1]);
  assert.ok(WORTH[2][0] > POCKETS * WORTH[1][1]);
  for (const k of obtainable()) { const L = LOOT[k]; assert.ok(L.cash >= WORTH[L.rarity][0] && L.cash <= WORTH[L.rarity][1], `${L.id} $${L.cash}`); }
});

test("the mix, as the shops really roll it: an ordinary pocketful is a fifth to a third of a rare prize, and a mixed trip earns most of its money from the prize", { skip }, () => {
  const small: number[] = [], prize: number[] = [], rares: number[] = [];
  let places = 0, big = 0;
  for (let s = 1; s <= 60; s++) for (const [at, k] of fillAll(LOOT_SPAWNS, makeRng(s * 77))) {
    places++;
    if (slotOf(at)!.prize) { big++; prize.push(LOOT[k].cash); if (LOOT[k].rarity === 2) rares.push(LOOT[k].cash); } else small.push(LOOT[k].cash);
  }
  const load = POCKETS * mean(small), rare = mean(rares), share = load / rare;
  console.log(`  a full base pocket load $${load.toFixed(0)}; a rare prize $${rare.toFixed(0)}, any prize $${mean(prize).toFixed(0)}: ${(share * 100).toFixed(0)}%; ${(big / 60).toFixed(0)} prize places of ${(places / 60).toFixed(0)}`);
  assert.ok(share >= 0.2 && share <= 0.35, `${(share * 100).toFixed(0)}%`);
  assert.ok(mean(prize) / (mean(prize) + load) > 0.6);
  assert.ok(big / places < 0.25 && big / places > 0.1, "prizes are the few, not the many");
});

test("every shop has both: several small things to a prize, and only a few shops could ever hold a legendary", { skip }, () => {
  const by = new Map<string, { small: number; big: number; leg: boolean }>();
  for (const l of LOOT_SPAWNS) {
    const s = slotOf(l);
    if (!s || s.drop) continue;
    const o = by.get(s.shop) ?? { small: 0, big: 0, leg: false };
    if (s.prize) { o.big++; o.leg ||= pool(s)[4].length > 0; } else o.small++;
    by.set(s.shop, o);
  }
  assert.equal(by.size, 20); for (const id of ["backdoor", "odds", "under"]) { assert.equal(by.get(id)!.big, 0, id); by.delete(id); } // (RB43: the lane's three are pocketfuls only)
  for (const [shop, o] of by) assert.ok(o.big >= 1 && o.small >= o.big * 3, `${shop}: ${o.small} small, ${o.big} big`);
  const leg = [...by.values()].filter((o) => o.leg).length;
  assert.ok(leg >= 1 && leg <= 5, `${leg} shops`);
});

test("the streets too: what is big comes only out of what is big enough to have held it", { skip }, () => {
  for (const k of FIND_KINDS) {
    const p = findPool(k), o = FINDS[k].odds;
    for (let r = 0; r < 5; r++) if (o[r + 1] > 0) assert.ok(p[r].length, `${k} can roll rarity ${r} and has nothing`);
    if (k !== "dumpster" && k !== "crate") assert.equal(o[3] + o[4] + o[5], 0, k);
    assert.ok(Math.abs(o.reduce((a, b) => a + b, 0) - 100) < 0.01);
  }
});

test("a fort can still be built: every material, and everything Dave wants whole, is about in plenty each morning", { skip }, () => {
  for (let s = 1; s <= 20; s++) {
    const stock = [...fillAll(LOOT_SPAWNS, makeRng(s * 131)).values()], sum: Record<string, number> = {};
    for (const k of stock) if (autoPocket(k)) for (const [m, n] of Object.entries(LOOT[k].salvage)) sum[m] = (sum[m] ?? 0) + n;
    for (const parts of FORT_PARTS.slice(1, 5)) for (const [m, n] of Object.entries(parts)) assert.ok((sum[m] ?? 0) >= n!, `seed ${s}: ${sum[m] ?? 0} ${m} in pocket things alone, a level wants ${n}`);
    assert.ok(stock.filter((k) => fitsWant(FORT_GOODS[4][0], k)).length >= 8);
  }
});

test("nothing is listed that isn't there", () => {
  for (const [shop, depts] of Object.entries(ALSO)) for (const [dept, ids] of Object.entries(depts)) {
    assert.ok(DEPTS[shop][dept]);
    for (const id of ids) { assert.ok(LIST.some((g) => g.id === id), `${shop}/${dept}: ${id} is nobody's stock any more`); assert.equal(autoPocket(kindOf(id)), dept !== "prize", id); /* (RB43: the arcade's one prize place borrows other shops') */ }
  }
});
