// PEOPLE IN THE STREET (RB6): Trashington's passers-by. Decoration for now: they stroll the pavements round each
// block, and that's all. They are not in the rules (you can't punch them, they don't see you steal), and they cost
// nothing to send: where each one is depends only on the match's clock, so every player sees the same person in the
// same place. Only the ones near the camera are drawn (a bean is the costly thing in a frame).
import type { DrawPlayer } from "./render/view.js";
import type { Outfit } from "./render/bean.js";

/** the blocks' spans along each axis (sim/city.ts SPANS), and how far inside a block's line the pavement runs */
const SPANS: [number, number][] = [[7, 66], [78, 120], [132, 172]], IN = -1.9; // (out from the wall, past any stall, on the 3 m pavement)
const OUTFITS: Outfit[] = ["keeper", "repair", "attendant", "posh", "keeper", "attendant"];
interface Walker { id: number; x0: number; z0: number; x1: number; z1: number; len: number; off: number; v: number; outfit: Outfit; slot: number }
const walkers: Walker[] = [];
{ let n = 0;
  for (const sx of [1, -1]) for (const sz of [1, -1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if (i === 0 && j === 0) continue; // (the inner block wraps the roundabout: its pavement isn't a rectangle)
    const [u0, u1] = SPANS[i], [v0, v1] = SPANS[j];
    const x0 = Math.min(sx * u0, sx * u1) + IN, x1 = Math.max(sx * u0, sx * u1) - IN, z0 = Math.min(sz * v0, sz * v1) + IN, z1 = Math.max(sz * v0, sz * v1) - IN;
    const len = 2 * (x1 - x0 + z1 - z0);
    for (let k = 0; k < 5; k++) { walkers.push({ id: n, x0, z0, x1, z1, len, off: ((n * 0.37 + k * 0.2) % 1) * len, v: (1.25 + (n % 5) * 0.14) * (n % 2 ? 1 : -1), outfit: OUTFITS[n % OUTFITS.length], slot: n % 4 }); n++; }
  }
}
/** how many are drawn at once, and from how far */
export const AMBIENT = { most: 12, reach: 70, count: walkers.length };
const near: { d: number; w: Walker; x: number; z: number; yaw: number }[] = [];

/** Add the passers-by near (cx, cz) at match time `t` (seconds) to the list of people to draw. */
export function ambient(t: number, cx: number, cz: number, into: DrawPlayer[], flags: number) {
  near.length = 0;
  for (const w of walkers) {
    let s = (w.off + w.v * t) % w.len; if (s < 0) s += w.len;
    const a = w.x1 - w.x0, b = w.z1 - w.z0, dir = Math.sign(w.v);
    let x: number, z: number, yaw: number;
    if (s < a) { x = w.x0 + s; z = w.z0; yaw = Math.PI / 2; }
    else if (s < a + b) { x = w.x1; z = w.z0 + (s - a); yaw = 0; }
    else if (s < 2 * a + b) { x = w.x1 - (s - a - b); z = w.z1; yaw = -Math.PI / 2; }
    else { x = w.x0; z = w.z1 - (s - 2 * a - b); yaw = Math.PI; }
    if (dir < 0) yaw += Math.PI;
    const d = Math.hypot(x - cx, z - cz);
    if (d < AMBIENT.reach) near.push({ d, w, x, z, yaw });
  }
  near.sort((p, q) => p.d - q.d);
  for (let i = 0; i < Math.min(AMBIENT.most, near.length); i++) {
    const n = near[i];
    into.push({ slot: n.w.slot, x: n.x, y: 0, z: n.z, yaw: n.yaw, pitch: 0, speed: Math.abs(n.w.v), flags, held: 0, me: false, connected: true, outfit: n.w.outfit, key: 1000 + n.w.id });
  }
}
