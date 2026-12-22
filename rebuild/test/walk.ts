// Walk a planned route with the REAL movement code, in the real map's collision (the plan says it fits; this checks
// the game agrees), and time it.
import { stepMovement, makeMoveState } from "../../shared/src/movement.js";
import { PLACED, yardArena, props, removeProp } from "../src/sim/scene.ts";
import { toWorld, type ShopPlan } from "../src/sim/shops.ts";
import { posOf, type Grid } from "../src/sim/shopcheck.ts";
import { CARRY, type CarryTier } from "../src/sim/loot.ts";

const arena = yardArena();
// Route clearance measures extraction after the grate has been broken.
// The closed grate and the actual punch are exercised separately in retail.test.ts.
for(const p of props) if(p.smash!>=10000) removeProp(arena,p.smash!);
/** Returns the seconds taken, or -1 if the walker got stuck. `sprint` is ignored for loads that forbid it. */
export function walkRoute(plan: ShopPlan, g: Grid, cells: number[], tier: CarryTier | null, sprint = false): number {
  const placed = PLACED.find((s) => s.plan.id === plan.id)!;
  const pts = cells.filter((_, i) => i % 4 === 0 || i === cells.length - 1).map((k) => toWorld(placed, ...posOf(g, k)));
  const s = makeMoveState(pts[0][0], pts[0][1], 0);
  if (tier) { s.carryMul = CARRY[tier].speed; s.carryHeavy = CARRY[tier].noSprint; s.handsFull = true; }
  let i = 1, ticks = 0, seq = 0;
  while (i < pts.length && ticks < 60 * 120) {
    while (i < pts.length - 1 && Math.hypot(pts[i][0] - s.x, pts[i][1] - s.z) < 0.5) i++;
    const dx = pts[i][0] - s.x, dz = pts[i][1] - s.z;
    if (i === pts.length - 1 && Math.hypot(dx, dz) < 0.35) break;
    stepMovement(s, { seq: ++seq, mx: 0, mz: 1, yaw: Math.atan2(dx, dz), pitch: 0, sprint, jump: false, crouch: false, dodge: false }, arena);
    ticks++;
  }
  return ticks >= 60 * 120 ? -1 : ticks / 60;
}
