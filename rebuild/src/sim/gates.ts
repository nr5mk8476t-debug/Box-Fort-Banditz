// (RB37) PRIVATE PROPERTY. Blake: "A player's entire fort property should be private and protected by default... Other players should require a lockpick to obtain temporary access...
// Do not allow another player to simply follow the owner through... Never permanently trap somebody inside." Day and night, in a match on the city map.
//
// How it holds: each fort's plot is a line on the ground (a hand's width outside the fence). `keepOut` runs inside every player's step, on the host AND in each player's own prediction:
// if a step takes you over that line into a plot that is LOCKED to you, you are put back on it. It looks at where you were and where you are, never at how: a jump, a slide, a shove, a trolley,
// a forklift and an open gate with its owner halfway through it all come to the same. Going OUT is never stopped. So nobody follows an owner in and nobody is ever shut in.
import type { MoveState } from "../../../shared/src/movement.js";
import { makeLock, newLockRun, type LockRun } from "../../../shared/src/lockpick.js";
import { plotBox, SQUARE } from "./square.js";
import { MAP, YARD } from "./scene.js";

export const GATES = {
  /** seconds the gate stays open to whoever picked it; then seconds to walk out (nothing new can be taken); then you're put out on the pavement */ open: 10, leave: 6,
  /** the lock: pins, and with a REINFORCED LOCK fitted; seconds the owner's gate stays bothered after a failed go; seconds one go may last */ pins: 3, tough: 5, retry: 8, go: 30,
  /** how near the gate you stand to work on it (m), how far you may shuffle */ reach: 2.3, drift: 0.7,
  /** LOCKPICKS: the most on you; what SHIFTY PETE wants, and how many he has a day; how many lie about the shops each morning */ carry: 2, price: 120, stock: 2, found: 2,
  /** what SCRAPPY STEVE wants to make one */ craft: { metal: 3, electronics: 1 } as const,
  /** how far outside the plot's edge the line is (m) */ line: 0.36,
} as const;
export const LOCKPICK = "lockpick";
/** told to `stepPlayer`: fort `n` is locked to these feet (bits 26 to 29) */
export const LOCKED = (n: number): number => 1 << (26 + n);
const ALL = 0b1111 << 26;
/** which forts are locked to this player: every one but their own and the one they have just picked */
export const lockedTo = (own: number, open: number): number => { let m = 0; for (let n = 0; n < Math.min(4, YARD.forts.length); n++) if (n !== own && n !== open) m |= LOCKED(n); return m; };
/** over the line of this plot? */
export function overLine(n: number, x: number, z: number): boolean { const b = plotBox(YARD.forts[n]), p = GATES.line; return x > b.x0 - p && x < b.x1 + p && z > b.z0 - p && z < b.z1 + p; }
/** after a step from (x0, z0): put back on the line of any plot it had no business crossing. True if it was */
export function keepOut(s: MoveState, x0: number, z0: number, gear: number): boolean {
  if (!(gear & ALL) || !SQUARE || MAP !== "city") return false;
  for (let n = 0; n < YARD.forts.length; n++) {
    if (!(gear & LOCKED(n)) || !overLine(n, s.x, s.z) || overLine(n, x0, z0)) continue;
    const b = plotBox(YARD.forts[n]), p = GATES.line, lx = b.x0 - p, hx = b.x1 + p, lz = b.z0 - p, hz = b.z1 + p;
    // back out over the side it came in by (both, at a corner)
    if (x0 <= lx) { s.x = lx; if (s.vx > 0) s.vx = 0; } else if (x0 >= hx) { s.x = hx; if (s.vx < 0) s.vx = 0; }
    if (z0 <= lz) { s.z = lz; if (s.vz > 0) s.vz = 0; } else if (z0 >= hz) { s.z = hz; if (s.vz < 0) s.vz = 0; }
    s.mantleT = 0; return true;
  }
  return false;
}
/** the middle of a fort's gateway, and which way is out (toward the market) */
export function gateAt(n: number): { x: number; z: number; out: number } { const f = YARD.forts[n], b = plotBox(f), up = f.z < 0; return { x: f.x, z: up ? b.z1 : b.z0, out: up ? 1 : -1 }; }
/** where somebody who has to be put out is stood: on the pavement, a step or two clear of the gate, beside whoever else is there */
export const putOut = (n: number, k = 0): { x: number; z: number } => { const g = gateAt(n); return { x: g.x + ((k % 4) - 1.5) * 0.8, z: g.z + g.out * 1.5 }; };
/** stood at the OUTSIDE of this gate? */
export const atGate = (n: number, x: number, z: number): boolean => { const g = gateAt(n), d = (z - g.z) * g.out; return d > 0.1 && Math.hypot(x - g.x, z - g.z) < GATES.reach; };
/** the lock on a gate: the cell's own lock with fewer pins, the same on every machine from the same seed */
export function gateLock(seed: number, tough: boolean): LockRun {
  const run = newLockRun(seed), n = tough ? GATES.tough : GATES.pins, more = makeLock(seed + 7);
  const pins = [...run.def.pins, ...more.pins].slice(0, n), order = [...run.def.order.filter((i) => i < n)]; for (let i = 0; i < n; i++) if (!order.includes(i)) order.push(i);
  run.def = { seed, pins, order, tension: 6 + n * 2 }; return run;
}
/** somebody's way in: which fort, open until this tick */
export interface Pass { fort: number; until: number }
