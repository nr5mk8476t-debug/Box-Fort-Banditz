// RB37: FELL OFF A LORRY, the pile of RIVET's goods on the west avenue's pavement (RB39: see DROP). City with the square only.
import { test } from "node:test"; import assert from "node:assert/strict";
import { Sim, ItemState } from "../src/sim/sim.ts"; import { MAP, YARD, yardArena } from "../src/sim/scene.ts"; import { SQUARE } from "../src/sim/square.ts"; import { goodsOf, fitsWant } from "../src/sim/wealth.ts"; import { DROP } from "../src/sim/stockroll.ts";
const skip = MAP !== "city" || !SQUARE, pile = (sim: Sim) => sim.items.filter((i) => i.slot?.drop && i.state === ItemState.World), has = (sim: Sim, level: number) => pile(sim).some((i) => goodsOf(level).some((w) => fitsWant(w, i.kind)));
test("the pile is between the two western forts, whose streets have least in them (RB39), nearer both than either eastern one, out in the open, and full every match, with a drill and something for level 4 in it", { skip }, () => {
  const d = YARD.forts.map((f) => Math.hypot(f.x - DROP.x, f.z - DROP.z)); assert.ok(Math.max(d[0], d[3]) < Math.min(d[1], d[2]) - 15); assert.ok(d[3] < d[0], "a little nearer the south-western one, which has least"); assert.ok(d[0] - d[3] < 15);
  for (let seed = 1; seed <= 20; seed++) { const sim = new Sim(seed * 17, yardArena()); assert.equal(pile(sim).length, DROP.places.length); assert.ok(has(sim, 2) && has(sim, 3), `seed ${seed}`); for (const i of pile(sim)) assert.ok(sim.cops.free(i.x, i.z + 0.9), "somewhere to stand"); }
});
test("picked up like anything else, no shop to mind it; what was banked is replaced in the morning, the wanted things first", { skip }, () => {
  const sim = new Sim(5, yardArena()); const p = sim.addPlayer("A")!; sim.step(); const it = pile(sim).find((i) => goodsOf(2).some((w) => fitsWant(w, i.kind)))!; Object.assign(p.move, { x: it.x, z: it.z + 0.9, y: 0 }); sim.step(); sim.action(p.slot, { seq: 1, k: "grab", item: it.id }); for (let i = 0; i < 40; i++) sim.step();
  assert.equal(it.owner, p.slot); assert.equal(p.heat, 0, "nobody's shop, nobody's business");
  for (const i of pile(sim)) { i.sold = true; i.state = ItemState.Gone; } assert.equal(pile(sim).length, 0); sim.restockShops(); assert.equal(pile(sim).length, DROP.places.length - 1, "all but the one still in a pocket");
  p.pockets = []; p.held = 0; it.owner = -1; for (const i of [it, ...pile(sim)]) { i.sold = true; i.state = ItemState.Gone; } sim.restockShops(); assert.equal(pile(sim).length, DROP.places.length); assert.ok(has(sim, 2) && has(sim, 3), "(what DAVE wants whole is always in it)");
});
