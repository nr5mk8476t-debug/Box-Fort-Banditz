// One step of one player: the shared movement, plus the yard's own rules that depend only on where you are. The host
// and your own machine both run THIS, so a slip is predicted the instant it happens (no rubber-banding into it).
import { stepMovement, type MoveInput, type MoveState } from "../../../shared/src/movement.js";
import type { ArenaLayout } from "../../../shared/src/arena.js";
import { YARD } from "./scene.js";

/** Knockdowns have a budget (M1 proposal 6.3): 1.2 s down, then 2.5 s when nothing can knock you down again. */
export const SLIP = { down: 1.2, immune: 2.5, r: 0.5, skid: 0.6 };

/** Returns true on the step you slip. */
export function stepPlayer(s: MoveState, inp: MoveInput, arena: ArenaLayout): boolean {
  stepMovement(s, inp, arena);
  if (!s.grounded || s.knockT > 0 || s.immuneT > 0 || s.y > 0.3) return false;
  for (const p of YARD.peels) {
    const dx = s.x - p.x, dz = s.z - p.z;
    if (dx * dx + dz * dz < SLIP.r * SLIP.r) {
      s.knockT = SLIP.down; s.immuneT = SLIP.down + SLIP.immune;
      s.vx *= SLIP.skid; s.vz *= SLIP.skid; s.slideT = 0; s.dodgeT = 0;
      return true;
    }
  }
  return false;
}
