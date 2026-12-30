// RB39.5: POLICE COMEDY, on your own screen only: nothing here is sent, and nothing here changes what a policeman does. Flatten one and his hat goes up in the air (there is nothing under it); stood about on his beat, he finds time for a
// doughnut or a coffee; and when he has lost somebody he stands there working out how.
import { kindOf } from "./sim/loot.js"; import type { DrawItem } from "./render/view.js";
interface Hat { x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number; tilt: number; spin: number; rest: boolean }
const HAT = kindOf("police_hat"), SNACKS = [kindOf("box_of_doughnuts"), kindOf("coffee_pot")];
export class CopGags {
  private hats = new Map<number, Hat>(); private stood = new Map<number, number>(); private puzzled = new Map<number, number>();
  /** he has just been flattened, by somebody over there: off it comes */
  floored(id: number, x: number, z: number, fromX: number, fromZ: number) { const a = Math.atan2(x - fromX, z - fromZ) + (Math.random() - 0.5) * 1.2; this.hats.set(id, { x, y: 1.6, z, vx: Math.sin(a) * 1.9, vy: 4.6, vz: Math.cos(a) * 1.9, yaw: Math.random() * 6, tilt: 0, spin: 9 + Math.random() * 6, rest: false }); if (this.hats.size > 6) this.hats.delete(this.hats.keys().next().value!); }
  lost(id: number, now: number) { this.puzzled.set(id, now + 2600); }
  /** is he without it at the moment? */
  bare(id: number, down: boolean): boolean { if (!down) this.hats.delete(id); return this.hats.has(id); }
  confused(id: number, now: number): boolean { return (this.puzzled.get(id) ?? 0) > now; }
  clear() { this.hats.clear(); this.stood.clear(); this.puzzled.clear(); }
  /** one policeman this frame: `still`: on his beat and not walking. True: he has something in his hands */
  snack(id: number, still: boolean, x: number, z: number, yaw: number, now: number, items: DrawItem[]): boolean {
    if (!still) { this.stood.delete(id); return false; } let t = this.stood.get(id); if (t === undefined) this.stood.set(id, (t = now)); if (id % 3 === 2 || now - t < 900) return false; // (one in three is conscientious)
    const bite = Math.max(0, Math.sin((now - t) / 380)) ** 3 * 0.22; items.push({ id: -(910000 + id), kind: SNACKS[id % 3], x: x + Math.sin(yaw) * 0.42, y: 0.86 + bite, z: z + Math.cos(yaw) * 0.42, yaw, hidden: false, inMyHands: false, prop: true }); return true;
  }
  step(dt: number, items: DrawItem[]) {
    for (const [id, h] of this.hats) { if (!h.rest) { h.vy -= 14 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt; h.yaw += h.spin * dt; h.tilt = Math.sin(h.yaw * 1.3) * 0.7; if (h.y < 0.02 && h.vy < 0) { h.y = 0.02; if (h.vy < -2.2) { h.vy *= -0.38; h.vx *= 0.5; h.vz *= 0.5; h.spin *= 0.5; } else { h.rest = true; h.tilt = 0; } } }
      items.push({ id: -(900000 + id), kind: HAT, x: h.x, y: h.y, z: h.z, yaw: h.yaw, hidden: false, inMyHands: false, tilt: h.tilt, prop: true }); }
  }
}
