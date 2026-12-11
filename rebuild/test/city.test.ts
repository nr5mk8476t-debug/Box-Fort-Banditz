// TRASHINGTON 350 (RB6): the plan's promises, checked. The streets are the same in every quarter but the lots are
// not (Blake: "I just don't want every building to be square"), so fairness is measured: every fort's trips are compared. Also: twelve shops and four landmarks, loot tiers by
// distance from home in every district, everything reachable, plots that fit the shops' floorplans, real alleys.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCity, routes, fits, inside, classAt, CITY, OPEN, SHOP_FLOOR, type Plot } from "../src/sim/city.ts";

const plan = buildCity();
const dests = plan.plots.filter((p) => p.kind === "shop" || p.kind === "landmark");
const table = plan.forts.map((f) => routes(plan, f.gate, dests.map((d) => d.door)));
const near = (p: Plot) => Math.min(...table.map((r) => r[dests.indexOf(p)]));
const Q = plan.districts.map((d) => d.id);

/** the third batch (RB11), one a quarter */
const NEW = ["bowl", "handbags", "ballsup", "ink", "rivet"];
test("the city is 350 m across with four forts, four stalls, seventeen shops and four corner landmarks", () => {
  assert.equal(CITY.half * 2, 350);
  assert.equal(plan.forts.length, 4);
  assert.deepEqual(plan.stalls.map((s) => s.id).sort(), ["buy", "craft", "scrap", "sell"]);
  // (RB11: the first twelve are four a tier; the four new ones are one a quarter: a low, two mid and a high)
  // (RB18: RIVET HARDWARE, a sixth low one, on its own L-shaped site in the south-west)
  for (const [t, n] of [["low", 6], ["mid", 6], ["high", 5]] as const) assert.equal(dests.filter((p) => p.tier === t).length, n, t);
  for (const id of NEW) { const p = dests.find((d) => d.id === id)!; assert.equal(classAt(p.cx, p.cz), p.tier, `${p.name} stands in its own class of street`); }
  const corner = (p: Plot) => p.kind !== "landmark" || p.id !== "hotel";
  const lm = dests.filter((p) => p.kind === "landmark");
  // (v6, Blake's map: the ballet has the south-west corner; the hotel stands beside the casino, a fifth landmark)
  assert.deepEqual(lm.map((p) => p.id).sort(), ["ballet", "bank", "casino", "hotel", "museum"]);
  for (const p of lm) assert.ok(Math.max(Math.abs(p.cx), Math.abs(p.cz)) > 132, `${p.name} is in the outer band`);
  for (const q of Q) assert.deepEqual(dests.filter((p) => p.quarter === q && corner(p)).filter((p) => !NEW.includes(p.id)).map((p) => p.tier ?? "landmark").sort(), ["high", "landmark", "low", "mid"], `district ${q} has one of each`);
  for (const q of Q) assert.equal(dests.filter((p) => p.quarter === q && NEW.includes(p.id) && p.id !== "rivet").length, 1, `district ${q} has one of the four new shops`);
});

test("the further out, the better the loot: in every district low is nearer home than mid, mid than high, high than the landmark", () => {
  for (const q of Q) {
    const d = (t: string) => near(dests.find((p) => p.quarter === q && p.id !== "hotel" && (p.tier ?? "landmark") === t)!);
    assert.ok(d("low") < d("mid") - 10 && d("mid") < d("high") - 10 && d("high") < d("landmark") - 10, `${q}: ${[d("low"), d("mid"), d("high"), d("landmark")].map(Math.round).join(" < ")}`);
  }
  // and each tier is about as far in one district as in another (within 35 m; 60 m for the landmarks: the hotel is the long one, on purpose left as it fell)
  for (const t of ["low", "mid", "high", "landmark"]) {
    const ds = dests.filter((p) => p.id !== "hotel" && !NEW.includes(p.id) && (p.tier ?? "landmark") === t).map(near); // (the hotel is the extra one, nearer in by design)
    assert.ok(Math.max(...ds) - Math.min(...ds) <= (t === "landmark" ? 60 : 35), `${t}: ${ds.map(Math.round).join(", ")} m`);
  }
});

test("fair without being mirrored: every fort's trips add up to within 6% of every other's, and everything can be reached", () => {
  for (const row of table) for (const d of row) assert.ok(Number.isFinite(d), "reachable");
  const total = table.map((r) => r.reduce((a, b) => a + b, 0));
  assert.ok(Math.max(...total) / Math.min(...total) < 1.06, `totals ${total.map(Math.round).join(", ")} m`);
  // each fort also has a low shop close by (nobody starts with a long first trip)
  for (const row of table) { const low = dests.map((p, i) => (p.tier === "low" ? row[i] : Infinity)); assert.ok(Math.min(...low) < 110, `nearest low shop ${Math.round(Math.min(...low))} m`); }
});

test("straight streets, irregular lots: the streets are square to the map, but a good share of the lots are not plain rectangles", () => {
  for (const r of plan.roads) assert.ok(Math.abs(r.ax - r.bx) < 1e-6 || Math.abs(r.az - r.bz) < 1e-6, `${r.name ?? "a street"} is straight and square to the map`);
  const odd = plan.plots.filter((p) => p.poly.length !== 4 || p.poly.some(([x, z], i) => { const [x2, z2] = p.poly[(i + 1) % p.poly.length]; return Math.abs(x - x2) > 0.3 && Math.abs(z - z2) > 0.3; }));
  assert.ok(odd.length / plan.plots.length > 0.15 && odd.length / plan.plots.length < 0.6, `${odd.length} of ${plan.plots.length} lots are not plain rectangles`);
  // and no two quarters are laid out the same inside their blocks
  const counts = Q.map((q) => plan.plots.filter((p) => p.quarter === q).length);
  assert.ok(new Set(counts).size >= 2, `lots per quarter: ${counts.join(", ")}`);
});

test("the lots that aren't buildings are places you can cut across, most of all near the middle", () => {
  // (v4, Blake: "it just seems like an empty street... congest the player more": a few small yards tucked inside the blocks)
  const open = plan.plots.filter((p) => OPEN.has(p.kind) && p.kind !== "arcade");
  assert.ok(open.length >= 12 && open.length <= 20, `${open.length} open places`);
  for (const p of open) assert.ok(p.area < 420, `a yard is small (${Math.round(p.area)} m2)`);
});

test("v4, dense and tall: narrow streets, buildings of every height mixed everywhere, covered ways and walk-throughs", () => {
  // (v5, after Blake played it: "the roads feel a bit too small. I can't see how cars are going to fit": 12 m and 9 m)
  // (v7: and a 3 m raised pavement each side, so a stall and a walker both fit: 14 m and 12 m wall to wall)
  // (RB18, Blake: "widen the footpath even a little bit more, by an extra metre": 4 m pavements, so 16 m and 14 m wall to wall)
  assert.ok(CITY.avenue * 2 >= 15.5 && CITY.avenue * 2 <= 16.5, `an avenue is ${CITY.avenue * 2} m wall to wall`);
  const b = plan.plots.filter((p) => !OPEN.has(p.kind) && p.kind !== "shop" && p.kind !== "landmark");
  assert.ok(b.length >= 210, `${b.length} buildings`); // (RB18: 217 now: every block is a metre shallower on each street side, for the wider footpaths) // (v5 and v6: wider buildings, and the landmarks own their corners)
  for (const [name, set] of [["within 85 m of the middle", b.filter((p) => Math.hypot(p.cx, p.cz) < 85)], ["beyond", b.filter((p) => Math.hypot(p.cx, p.cz) >= 85)]] as const) {
    assert.ok(set.filter((p) => p.floors >= 7).length >= 8 && set.filter((p) => p.floors <= 2).length >= 8, `${name}: tall and low side by side`);
    assert.ok(Math.max(...set.map((p) => p.floors)) <= 12);
  }
  // (the bank, the casino and the hotel tower over everything; the museum and the theatre are the long, grand, lower ones)
  for (const lm of plan.plots.filter((p) => p.kind === "landmark")) assert.ok(["museum", "ballet"].includes(lm.id) ? lm.floors >= 8 : lm.floors > 12, `${lm.name}: ${lm.floors} floors`);
  // every building is dressed as the class of its ring (the same bands as the shops' tiers)
  for (const p of b) assert.equal(p.cls, Math.max(Math.abs(p.cx), Math.abs(p.cz)) < 72 ? "low" : Math.max(Math.abs(p.cx), Math.abs(p.cz)) < 126 ? "mid" : "high");
  // (v5: "literally there's a gap between every single building": street fronts are unbroken runs now, with a few
  //  proper back alleys that go right through a block, and one covered passage a quarter)
  assert.ok(plan.arches.length <= 10, `${plan.arches.length} bridged gaps`);
  assert.ok(plan.alleys.length >= 8 && plan.alleys.length <= 60, `${plan.alleys.length} alley pieces`);
  assert.equal(plan.plots.filter((p) => p.kind === "arcade").length, 4, "one covered passage a quarter");
  { const courts = plan.plots.filter((p) => p.kind === "court"); assert.equal(courts.length, 1, "ONE ball court"); assert.equal(courts[0].cls, "low"); assert.ok(Math.hypot(courts[0].cx, courts[0].cz) < 100, "near the roundabout"); }
  assert.ok(plan.grounds.length >= 9, "every landmark has its own grounds");
  // nothing crosses the outer band (his red lines): no street reaches past the outer ring street
  for (const r of plan.roads) assert.ok(Math.max(Math.abs(r.ax), Math.abs(r.az), Math.abs(r.bx), Math.abs(r.bz)) <= 126 + 7 + 1e-6, `${r.name} stops at the outer ring street`);
  assert.ok(Math.hypot(plan.bridge.bx - plan.bridge.ax, plan.bridge.bz - plan.bridge.az) > 40 && plan.bridge.y >= 12, "the sky bridge");
  assert.equal(plan.roads.filter((r) => !r.name).length, 0, "no streets to nowhere");
});

test("each shop's plot fits its floorplan; no two lots overlap; nothing is built on the roundabout or the avenues", () => {
  for (const p of dests.filter((d) => d.kind === "shop")) { const [w, d] = SHOP_FLOOR[p.id]; assert.ok(fits(p.poly, w, d), `${p.name}: a ${w} x ${d} m floor fits its plot (${Math.round(p.area)} m2)`); }
  for (const a of plan.plots) {
    assert.ok(Math.hypot(a.cx, a.cz) > CITY.pavement, "clear of the roundabout");
    // (the avenues stop at the outer ring street: the outer band is built right across their line)
    for (const [x, z] of a.poly) assert.ok(Math.max(Math.abs(x), Math.abs(z)) >= 132 - 1e-6 || (Math.abs(x) >= CITY.avenue - 1e-6 && Math.abs(z) >= CITY.avenue - 1e-6 && Math.hypot(x, z) >= CITY.pavement - 1e-6), `${a.id} keeps off the avenues and the roundabout`);
    for (const b of plan.plots) if (a !== b) assert.ok(!inside(b.poly, a.cx, a.cz), `${a.id}'s middle is inside ${b.id}`);
  }
});
