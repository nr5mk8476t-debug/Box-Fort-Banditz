// (RB31) The wishlist: what is owned, what could be, and what is still to find are never muddled; and the folder says what the host would.
import { test } from "node:test";
import assert from "node:assert/strict";
import { needsOf, readyFor, bestScrap, wanted, sums, afterBuild, noTrack } from "../src/ui/track.ts";
import { nextStep, type Facts } from "../src/ui/guide.ts";
import { worthOf, spentOn, WEALTH } from "../src/sim/wealth.ts";
import { FORT } from "../src/sim/tune.ts";
import { kindOf, LOOT } from "../src/sim/loot.ts";
import { stuffPage, fortPage, winPage, pays, worthNow, type Stand } from "../src/ui/folder.ts";
import { Sim } from "../src/sim/sim.ts";
const drill = kindOf("power_drill"), plank = kindOf("timber_plank"), gold = kindOf("golden_plunger"), D = LOOT[drill].salvage;
const base: Facts = { phase: "day", rounds: 6, left: 200, walk: 10, cash: 0, level: 1, mats: {}, carried: [], stash: [], full: false, home: false, banking: 0, jail: 0, stars: 0, did: { grab: true, bank: true, sell: true, scrap: true, build: false } };
const at = (o: Partial<Stand> = {}): Stand => ({ cash: 0, level: 1, building: false, mats: {}, pockets: [], cap: 4, held: 0, cart: null, bank: [], gear: 0, sling: false, track: noTrack(), rounds: 6, ...o });
const rec = (kind: number, id: number) => ({ id, kind, serial: id });

import { FORT_LINE, nice, quip, QUIPPED } from "../src/ui/quips.js";
test("a drill in the stash is not metal: it could be, and it says so", () => {
  const P = FORT.parts[2] as Record<string, number>, n = needsOf(2, FORT.cost[2], { ...P, metal: 1 }, [drill], [plank]), metal = n.find((x) => x.id === "metal")!;
  assert.deepEqual([metal.have, metal.want, metal.left, metal.done], [1, P.metal, P.metal - 1, false]); assert.equal(metal.stash, Math.min(P.metal - 1, D.metal!)); assert.equal(metal.carried, 0); assert.equal(readyFor(n), false);
  assert.equal(readyFor(needsOf(2, FORT.cost[2], P, [drill])), true); assert.equal(needsOf(2, 99999, { wood: 9, metal: 9, fabric: 9 }, [drill, drill]).every((x) => x.left === 0), true, "never less than nothing");
  assert.deepEqual(needsOf(6, 0, {}), []); assert.equal(readyFor([]), false, "nothing to build isn't ready to build");
});
test("which thing to scrap: what covers most, the cheapest of those, and never a legendary", () => {
  const n = needsOf(2, 0, { wood: 9, fabric: 9 }); assert.equal(bestScrap(n, [plank, drill]), drill); assert.equal(bestScrap(n, []), -1); assert.equal(bestScrap(needsOf(5, 0, {}), [gold]), -1);
  assert.deepEqual(wanted(drill, n), ["metal"]); assert.deepEqual(wanted(drill, needsOf(2, 0, { wood: 9, metal: 9, fabric: 9 })), [], "enough of it: no star");
});
test("Steve's sums", () => { const s = sums({ metal: 1 }, { metal: 4, electronics: 2 }, needsOf(2, 0, { metal: 1 })); assert.deepEqual(s[0], { id: "metal", have: 1, plus: 4, total: 5, want: FORT.parts[2]!.metal!, finishes: true }); assert.equal(s[1].finishes, false); });
test("tracking carries on to the next fort, and turns to the money once the winning level is up", () => {
  const t = { ...noTrack(), fort: true }; assert.equal(afterBuild(t, 3).fort, true); assert.deepEqual([afterBuild(t, WEALTH.level).fort, afterBuild(t, WEALTH.level).goal], [false, true]); assert.equal(afterBuild(noTrack(), 5).goal, false);
});
test("the guide follows what is tracked and the way asked for, but danger comes first", () => {
  const tr = (o: object) => ({ fort: false, goal: false, errand: null, ...o });
  assert.equal(nextStep({ ...base, track: tr({ errand: "barry" }) })!.go, "barry"); assert.equal(nextStep({ ...base, jail: 5, track: tr({ errand: "barry" }) })!.id, "jail"); assert.equal(nextStep({ ...base, stars: 3, track: tr({ errand: "penny" }) })!.id, "hide");
  assert.equal(nextStep({ ...base, carried: [drill], left: 12, track: tr({ errand: "shop" }) })!.urgent, true);
  assert.equal(nextStep({ ...base, level: 2, stash: [drill], mats: { wood: 3 }, did: { ...base.did, scrap: true } })!.id, "sell"); assert.equal(nextStep({ ...base, level: 2, stash: [drill], mats: { wood: 3 }, track: tr({ fort: true }) })!.id, "scrap", "tracked: what the fort needs isn't sold");
  const near = { ...base, level: WEALTH.level }; assert.match(nextStep({ ...near, cash: WEALTH.cash - 350 })!.title, /\$350 TO GO/); assert.equal(nextStep({ ...near, cash: WEALTH.cash - 350, stash: [gold], stashPay: 3000 })!.id, "winning");
});
test("what you're worth: the folder counts as the host does", () => {
  const sim = new Sim(5), q = sim.addPlayer("T")!; q.cash = 700; q.mats.metal = 4; q.gear = q.owned = 1; const mine = sim.scoreOf(q), w = worthNow(at({ cash: 700, mats: { ...q.mats }, gear: 1 }));
  assert.equal(w.total, mine.total); assert.equal(w.gear, mine.gear); assert.equal(spentOn(1), 0); assert.ok(spentOn(3) >= FORT.cost[1] + FORT.cost[2]); assert.equal(worthOf(1, 2, {}, 0, 0).total, 3);
});
test("the three pages, everywhere a match can stand: no NaN, no undefined, nothing below nothing, no level seven", () => {
  for (let level = 1; level <= 6; level++) for (const cash of [0, 640, WEALTH.cash]) for (const bank of [[], [drill, drill, gold].map((k, i) => rec(k, i + 1))]) {
    const s = at({ level, cash, bank, pockets: bank.length ? [drill] : [], held: bank.length ? kindOf("grand_piano") : 0, gear: 1, mats: { metal: 2 } });
    for (const h of [stuffPage(s, null, "cash"), stuffPage(s, { from: "bank", id: drill }, "need"), stuffPage(s, { from: "gear", id: "backpack" }, "cash"), ...[0, 1, 2, 3, 4, 5, 6].map((p) => fortPage(s, p)), winPage(s, false), winPage(s, true)]) { assert.doesNotMatch(h, /NaN|undefined|null|>-\d|\$-|LEVEL 7/i); }
  }
  assert.match(fortPage(at({ level: 6 }), 0), /Maximum fort level/); assert.match(fortPage(at({ level: 2, cash: 600, mats: { wood: 9, metal: 9, fabric: 9 }, bank: [rec(drill, 1)] }), 0), /Upgrade ready!/);
  assert.match(fortPage(at({ level: 2, cash: 600, mats: { wood: 9, metal: 1, fabric: 9 }, bank: [rec(drill, 1), rec(drill, 2)] }), 0), /Scrap your Power Drill/);
  assert.match(winPage(at(), false), new RegExp("\\$" + WEALTH.cash.toLocaleString("en-AU"))); assert.equal((winPage(at(), false).match(/data-do="soon"/g) ?? []).length, 3);
  assert.match(stuffPage(at(), null, "cash"), /that's embarrassing/); assert.equal(pays([drill], 3).total, Math.floor(LOOT[drill].cash * 1.05));
});

test("the small print: names read as you'd say them, and every line is about a real thing", () => {
  assert.equal(nice("PENNY PINCHER'S PALACE"), "Penny Pincher’s Palace"); assert.equal(nice("REEL OF CABLE"), "Reel of Cable"); assert.equal(nice("PORTABLE CD PLAYER"), "Portable CD Player"); assert.equal(nice("Sir Honks-a-Lot"), "Sir Honks-a-Lot");
  const ids = new Set(LOOT.map((k) => k.id)); for (const id of QUIPPED) assert.ok(ids.has(id), id); for (let k = 0; k < LOOT.length; k++) assert.ok(quip(k).length < 64, LOOT[k].id); assert.equal(FORT_LINE.length, 7);
});

/* RB35.1 (Blake's review, part 14): what a later fort costs is said nowhere */
import { inspect, needs as needList } from "../src/ui/folder.ts"; import { daveHtml } from "../src/ui/counter.ts"; import { WIN } from "../src/sim/economy.ts";
test("RB35.1: at every level, on every page, at Dave's and in the guide: the next fort's price and list, and never a word of the ones after", () => {
  const cost = (l: number) => FORT.cost[l], text = (h: string) => h.replace(/<[^>]+>/g, " "), stash = LOOT.map((_, i) => i).filter((i) => LOOT[i].cash > 0).slice(0, 24).map((kind, i) => ({ id: i + 1, kind, serial: i }));
  for (let level = 1; level < 6; level++) for (const fort of [true, false]) for (const building of [true, false]) {
    const s: Stand = { cash: 7, level, building, mats: {}, pockets: [], cap: 4, held: 0, cart: null, bank: stash, gear: 0, sling: false, track: { fort, goal: true, folded: false, errand: null }, rounds: 6 };
    const said = [stuffPage(s, null, "need"), ...stash.map((r) => inspect(s, { from: "bank", id: r.kind }, needList(s))), ...[0, 1, 2, 3, 4, 5, 6].map((p) => fortPage(s, p)), winPage(s, false), winPage(s, true), daveHtml({ cash: 7, level, building, mats: {}, gear: 0, owned: 0, hands: true, pushing: false, stock: [], snares: 0 })].map(text).join(" | ");
    for (let later = level + 1; later < 6; later++) { const n = cost(later); if (n === cost(level) || n === WIN.cash) continue; assert.ok(!new RegExp(`\\$${n.toLocaleString("en-AU")}(?!\\d)`).test(said), `level ${level} is told that level ${later + 1} costs $${n}`); }
    const g = nextStep({ phase: "day", rounds: 6, left: 200, walk: 5, cash: 7, level, building, mats: {}, carried: [], stash: stash.map((r) => r.kind), full: false, home: false, banking: 0, jail: 0, stars: 0, did: { grab: true, bank: true, sell: true, scrap: true, build: true }, track: { fort, goal: true, errand: null } }); for (let later = level + 1; later < 6; later++) assert.ok(!g || !(g.title + g.line).includes("$" + cost(later).toLocaleString("en-AU")));
  }
});
