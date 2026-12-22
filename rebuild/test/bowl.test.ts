import { test } from "node:test";
import assert from "node:assert/strict";
import { procLoot } from "../src/render/proc.ts";
import { bowlDress } from "../src/render/bowl.ts";
import { PLACED } from "../src/sim/scene.ts";
import type { Part } from "../src/sim/parts.ts";

test("bowling loot models have finite, nonempty geometry", () => {
  for (const id of ["bowling_ball", "bowling_pin", "the_golden_pin", "arcade_cabinet"]) {
    const model = procLoot(id);
    assert.ok(model, id);
    model.computeBoundingSphere();
    const radius = model.boundingSphere!.radius;
    assert.ok(radius > 0 && Number.isFinite(radius), id);
    model.dispose();
  }
});

const alley = PLACED.find(s => s.plan.id === "bowl");
test("Bowl Movement dressing leaves the floorplan and single trophy intact", {skip: !alley}, () => {
  const parts: Part[] = [];
  bowlDress(alley!, parts);
  assert.ok(parts.some(p => p.text === "SHOE HIRE"));
  assert.ok(parts.every(p => !p.solid));
  const { centre, loot } = alley!.plan;
  assert.equal(centre.item, "the_golden_pin");
  assert.equal(centre.u, 7);
  assert.ok(!loot.some(l => l.item === centre.item));
});
