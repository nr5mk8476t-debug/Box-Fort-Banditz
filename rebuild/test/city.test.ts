// TRASHINGTON 350 (RB6): the plan's promises, checked: twelve shops and four landmarks, loot tiers by distance from
// home, the same deal for every fort, everything reachable on foot, plots big enough for the shops' floorplans.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCity, routes, CITY, SHOP_FLOOR, type Plot } from "../src/sim/city.ts";

const plan = buildCity();
const dests = plan.plots.filter((p) => p.kind !== "filler");
const table = plan.forts.map((f) => routes(plan, f.gate, dests.map((d) => d.door)));
const near = (p: Plot) => Math.min(...table.map((r) => r[dests.indexOf(p)]));
const NEED = SHOP_FLOOR;

test("the city is 350 m across with four forts, four stalls, twelve shops (four a tier) and four corner landmarks", () => {
  assert.equal(CITY.half * 2, 350);
  assert.equal(plan.forts.length, 4);
  assert.deepEqual(plan.stalls.map((s) => s.id).sort(), ["buy", "craft", "scrap", "sell"]);
  for (const t of ["low", "mid", "high"]) assert.equal(dests.filter((p) => p.tier === t).length, 4, t);
  const lm = dests.filter((p) => p.kind === "landmark");
  assert.deepEqual(lm.map((p) => p.id).sort(), ["bank", "casino", "hotel", "museum"]);
  for (const p of lm) assert.ok(Math.abs(p.x0) > 120 || Math.abs(p.x1) > 120, "in a corner");
  for (const q of ["NE", "NW", "SE", "SW"]) assert.deepEqual(dests.filter((p) => p.quarter === q).map((p) => p.tier ?? "landmark").sort(), ["high", "landmark", "low", "mid"], `quarter ${q} has one of each`);
});

test("the further out, the better the loot: in every quarter low is nearer home than mid, mid than high, high than the landmark", () => {
  for (const q of ["NE", "NW", "SE", "SW"]) {
    const d = (t: string) => near(dests.find((p) => p.quarter === q && (p.tier ?? "landmark") === t)!);
    assert.ok(d("low") < d("mid") - 15 && d("mid") < d("high") - 15 && d("high") < d("landmark") - 15, `${q}: ${[d("low"), d("mid"), d("high"), d("landmark")].map(Math.round).join(" < ")}`);
  }
});

test("every fort gets the same deal, and everything can be walked to from every fort", () => {
  for (const row of table) for (const d of row) assert.ok(Number.isFinite(d), "reachable");
  const per = table.map((row) => row.slice().sort((a, b) => a - b));
  for (let k = 0; k < dests.length; k++) {
    const col = per.map((r) => r[k]);
    assert.ok(Math.max(...col) - Math.min(...col) < 8, `the ${k + 1}th nearest place is the same distance for every fort (${col.map(Math.round).join(", ")})`);
  }
});

test("each shop's plot fits its floorplan with room behind for a yard; alleys are wide enough to drag loot down", () => {
  for (const p of dests.filter((d) => d.kind === "shop")) {
    const [w, d] = NEED[p.id], a = p.x1 - p.x0, b = p.z1 - p.z0;
    assert.ok((a >= w + 0.6 && b >= d + 0.6) || (a >= d + 0.6 && b >= w + 0.6), `${p.name}: plot ${a.toFixed(0)} x ${b.toFixed(0)} m for a ${w} x ${d} m shop`);
  }
  for (const a of plan.alleys) assert.ok(Math.min(a.x1 - a.x0, a.z1 - a.z0) >= 3, "an alley is at least 3 m");
  for (const a of plan.plots) for (const b of plan.plots) if (a !== b) assert.ok(a.x1 <= b.x0 + 1e-6 || b.x1 <= a.x0 + 1e-6 || a.z1 <= b.z0 + 1e-6 || b.z1 <= a.z0 + 1e-6, `${a.id} and ${b.id} overlap`);
});
