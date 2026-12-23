// A7: what you stand on (the sound of feet and bellies comes from it). City only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAP, PLACED, YARD } from "../src/sim/scene.ts";
import { surfaceAt } from "../src/sim/surface.ts";
import { toWorld } from "../src/sim/shops.ts";
import { CITY } from "../src/sim/city.ts";

const city = MAP === "city";
const inShop = (id: string, u: number, v: number, y = 0) => { const s = PLACED.find((p) => p.plan.id === id)!; const [x, z] = toWorld(s, u, v); return surfaceAt(x, z, y); };

test("the roundabout: market paving, paths, fort dirt, a cardboard fort, lawn", { skip: !city || !!process.env.BFB_SQUARE }, () => {
  assert.equal(surfaceAt(0, 0), "concrete");
  assert.equal(surfaceAt(20, 0.5), "concrete", "the east path");
  const f = YARD.forts[0];
  assert.equal(surfaceAt(f.x, f.z), "cardboard");
  assert.equal(surfaceAt(f.x + 5, f.z), "dirt");
  assert.equal(surfaceAt(Math.cos(0.4) * (CITY.fortsOut + 1), Math.sin(0.4) * (CITY.fortsOut + 1)), "grass", "the verge inside the kerb");
});
test("streets: tarmac on the road, paving beside it", { skip: !city }, () => {
  assert.equal(surfaceAt(60, 0), "asphalt");
  assert.equal(surfaceAt(60, 6.5), "concrete");
  assert.equal(surfaceAt(CITY.kerb + 4, 1), "asphalt", "the roundabout's road");
});
test("shops: boards in the music shop, a warehouse floor and a gravel yard at RIVET, timber at bowling and concrete at the toy shop", { skip: !city }, () => {
  assert.equal(inShop("bass", 7, 4), "timber");
  assert.equal(inShop("bass", 7, 13, 3.4), "timber", "its mezzanine");
  assert.equal(inShop("rivet", 4, 4), "concrete");
  const rivet = PLACED.find((p) => p.plan.id === "rivet")!, yard = rivet.plan.yards![0];
  assert.equal(inShop("rivet", yard.u + yard.w / 2, yard.v + yard.d / 2), "gravel");
  assert.equal(inShop("bowl", 3, 3), "timber");
  assert.equal(inShop("bearly", 3, 3), "concrete");
  assert.equal(inShop("police", 3, 3, 3.5), "timber", "the station's upper floor");
});
test("every surface has a name the sound code knows", () => {
  for (const [x, z] of [[0, 0], [60, 0], [100, 100], [-60, 7]]) assert.match(surfaceAt(x, z), /^(concrete|asphalt|grass|dirt|gravel|timber|tiles|metal|carpet|cardboard)$/);
});
