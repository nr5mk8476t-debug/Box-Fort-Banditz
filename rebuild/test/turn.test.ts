// RB7: a shop's plan is drawn facing north, and can stand facing any of the four ways. Two separate routes to the
// same place are compared: the plan's own points sent through toWorld, and the built pieces after they are swung.
import { test } from "node:test";
import assert from "node:assert/strict";
import { solids, toWorld, toYaw, type PlacedShop } from "../src/sim/shops.ts";
import { ALL_SHOPS as SHOPS } from "../src/sim/shops2.ts";
import { emitShop, makeOut } from "../src/sim/parts.ts";

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
for (const turn of [0, 1, 2, 3] as const) test(`every shop stands facing ${["north", "west", "south", "east"][turn]}: walls, stock and staff land where the plan says`, () => {
  for (const plan of SHOPS) {
    const s: PlacedShop = { plan, xEast: 40, zFront: -25, turn }, out = makeOut();
    emitShop(s, out);
    const solid = out.parts.filter((p) => p.solid);
    for (const f of solids(plan)) {
      const [x0, z0] = toWorld(s, f.u, f.v), [x1, z1] = toWorld(s, f.u + f.w, f.v + f.d);
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = Math.abs(x1 - x0), d = Math.abs(z1 - z0);
      assert.ok(solid.some((p) => near(p.x, cx) && near(p.z, cz) && near(p.w, w) && near(p.d, d) && !p.ry), `${plan.name}: a ${f.kind} at plan (${f.u}, ${f.v})`);
    }
    // the way in opens onto the side the shop faces
    const [dx, dz] = toWorld(s, plan.doors[0].at, -2), [ix, iz] = toWorld(s, plan.doors[0].at, 0);
    assert.deepEqual([Math.round(dx - ix), Math.round(dz - iz)], [[0, 2], [-2, 0], [0, -2], [2, 0]][turn]);
    assert.equal(out.loot.length, plan.loot.length + 1);
    for (const l of out.loot) { const [a, b] = toWorld(s, 0, 0), [c, e] = toWorld(s, plan.W, plan.D); assert.ok(l.x >= Math.min(a, c) - 0.01 && l.x <= Math.max(a, c) + 0.01 && l.z >= Math.min(b, e) - 0.01 && l.z <= Math.max(b, e) + 0.01, "stock is inside the shop"); }
    out.keepers.forEach((k) => { const post = k.role === "cashier" ? plan.cashier! : k.role === "manager" ? plan.manager! : k.role === "driver" ? plan.driver! : k.guard ? plan.guard! : k.yard ? plan.hand! : plan.keeper, [x, z] = toWorld(s, post.u, post.v); assert.ok(near(k.x, x) && near(k.z, z)); assert.ok(near(Math.sin(k.yaw), Math.sin(toYaw(post.face[0], post.face[1], s))) && near(Math.cos(k.yaw), Math.cos(toYaw(post.face[0], post.face[1], s)))); });
    // the name over the door faces the street
    if (plan.shed) continue; // (a shed's name is hung by its dressing: render/dress.ts)
    const name = out.parts.find((p) => p.shape === "sign" && p.text === plan.name);
    if (!name) { assert.equal(plan.id, "bowl", `${plan.name} has its name over the door`); continue; } // (BOWL MOVEMENT hangs its own giant pin: render/)
    assert.ok(near(Math.sin(name.ry ?? 0), [0, -1, 0, 1][turn]) && near(Math.cos(name.ry ?? 0), [1, 0, -1, 0][turn]), "the sign faces out");
  }
});
