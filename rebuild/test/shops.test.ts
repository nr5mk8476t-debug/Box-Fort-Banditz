// The four shops' floorplans, measured (Blake's rules: docs/rebuild/shops-plan.md). Run before anything is decorated.
import { test } from "node:test";
import assert from "node:assert/strict";
import { solids, doorPoints } from "../src/sim/shops.ts";
import { analyse, path, cellOf, BODY, TWO_ABREAST } from "../src/sim/shopcheck.ts";
import { PLACED, YARD, yardArena, LOOT_SPAWNS, KEEPERS, MAP } from "../src/sim/scene.ts";
import { LOOT, MATERIALS, kindOf, carryRadius } from "../src/sim/loot.ts";
import { walkRoute } from "./walk.ts";

// (the yard map has the first four; the city, run with BFB_MAP=city, has all twelve, some of them turned round)
const yardOnly = MAP === "yard" ? false : "the yard map only";
for (const plan of PLACED.map((s) => s.plan)) {
  const rep = analyse(plan);
  test(`${plan.name}: every loot spot can be reached, nothing required is a dead end, the main aisle takes two abreast`, () => {
    assert.deepEqual(rep.problems, []);
    for (const l of [...rep.loot, rep.centre]) assert.ok(l.reachable && l.width >= BODY * 2 + 0.3, `${l.name}: ${l.width.toFixed(2)} m`);
    assert.ok(rep.mainAisle >= TWO_ABREAST, `main aisle ${rep.mainAisle.toFixed(2)} m`);
  });
  test(`${plan.name}: a second door, reachable from the entrance; the centrepiece fits out of at least one`, () => {
    assert.ok(plan.doors.length >= (plan.nook ? 1 : 2)); // (RB38, Blake: a small business has "one entrance": you can see the door from everywhere in it)
    for (const e of rep.exits) assert.ok(e.route.ok, e.door.name);
    const need = carryRadius(LOOT[kindOf(plan.centre.item)]) * 2;
    assert.ok(rep.exits.some((e) => e.bulkyWidth >= need), `needs ${need} m; exits give ${rep.exits.map((e) => e.bulkyWidth.toFixed(2))}`);
  });
  test(`${plan.name}: walked with the real movement: in for the centrepiece and out with it by every door it fits, without getting stuck`, () => {
    const g = rep.grid, ep = doorPoints(plan, plan.doors[0]), start = cellOf(g, ep.outside[0], ep.outside[1]);
    const stand = cellOf(g, rep.centre.stand![0], rep.centre.stand![1]);
    const tier = LOOT[kindOf(plan.centre.item)].carry, r = carryRadius(LOOT[kindOf(plan.centre.item)]);
    const inTime = walkRoute(plan, g, path(g, start, stand, BODY + 0.07).cells, null);
    assert.ok(inTime > 0 && inTime < 30, `in: ${inTime}`);
    let outs = 0;
    for (const e of rep.exits) {
      if (e.bulkyWidth < r * 2) continue;
      const dp = doorPoints(plan, e.door), route = path(g, stand, cellOf(g, dp.outside[0], dp.outside[1]), Math.max(BODY + 0.07, r - 0.25));
      const t = walkRoute(plan, g, route.cells, tier);
      assert.ok(t > 0 && t < 60, `out by the ${e.door.name}: ${t}`);
      outs++;
    }
    assert.ok(outs >= 1);
  });
  test(`${plan.name}: the keeper can see the centrepiece's way out or the counter stock, but not everything`, { skip: plan.unmanned && "nobody minds it (RB38)" }, () => {
    const all = [...rep.loot, rep.centre], seen = all.filter((l) => l.seenByKeeper || l.seenByGuard);
    assert.ok(seen.length >= 2, `staff see ${seen.length} of ${all.length}`);
    assert.ok(seen.length < all.length, "something is out of sight (a reason to sneak)");
  });
  test(`${plan.name}: no fixture pokes through a wall or sits in a doorway`, () => {
    for (const f of plan.fixtures) assert.ok(f.u >= -1e-6 && f.v >= -1e-6 && f.u + f.w <= plan.W + 1e-6 && f.v + f.d <= plan.D + 1e-6, `${f.kind} ${f.label ?? ""} at ${f.u},${f.v}`);
    for (const d of plan.doors) { const dp = doorPoints(plan, d); assert.ok(rep.grid.clear[cellOf(rep.grid, dp.inside[0], dp.inside[1])] >= BODY, `the ${d.name} is blocked inside`); }
    assert.ok(solids(plan).length > plan.fixtures.length);
  });
}

test("the street: shops don't overlap, they sit inside the map, and every material can be found in the first batch", { skip: yardOnly }, () => {
  const spans = PLACED.map((s) => [s.xEast - s.plan.W - 0.3, s.xEast + 0.3]).sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < spans.length; i++) assert.ok(spans[i][0] - spans[i - 1][1] >= 3, `an alley of at least 3 m between shops (${(spans[i][0] - spans[i - 1][1]).toFixed(1)})`);
  assert.ok(spans[0][0] > -YARD.east + 3 && spans[spans.length - 1][1] < YARD.east - 3);
  for (const s of PLACED) assert.ok(s.zFront - s.plan.D - 0.3 > YARD.laneN, `${s.plan.name} leaves the service lane clear`);
  const found = new Set<string>();
  for (const l of LOOT_SPAWNS) for (const m of MATERIALS) if (LOOT[l.kind].salvage[m]) found.add(m);
  assert.deepEqual([...found].sort(), [...MATERIALS].sort());
  assert.equal(KEEPERS.length, 5, "four keepers and Ticked Off's guard");
  assert.ok(yardArena().boxes.length > 100);
});

test("cash and salvage are separate decisions: the best seller isn't the best builder", { skip: yardOnly }, () => {
  const perCash = [...LOOT].sort((a, b) => b.cash - a.cash)[0];
  const total = (k: (typeof LOOT)[number]) => (k.salvage.wood ?? 0) + (k.salvage.metal ?? 0) + (k.salvage.electronics ?? 0) + (k.salvage.rubber ?? 0);
  const perBuild = [...LOOT].sort((a, b) => total(b) - total(a))[0];
  assert.notEqual(perCash.id, perBuild.id);
  const watch = LOOT[kindOf("rolecks_watch")], timber = LOOT[kindOf("timber_offcuts")];
  assert.ok(watch.cash > timber.cash * 4 && total(timber) > total(watch), "watch " + watch.cash + ", timber " + timber.cash);
  // luxury scrap: none in the low and mid shops of this batch
  for (const l of LOOT_SPAWNS) if (LOOT[l.kind].shop !== "ticked_off") assert.ok(!LOOT[l.kind].salvage.luxury, LOOT[l.kind].name);
});
