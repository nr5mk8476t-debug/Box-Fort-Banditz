// (RB41) THE NIGHT WATCHMAN. Somebody once saw the city vanish and only the writing left on the screen. It turned out to be the test's own doing, but if it ever happens to a player this
// is here to put it right if it can, and to say what it saw: a camera that has stopped being anywhere (NaN), or a world with nothing drawn in it for two seconds. One look a frame at numbers already in memory.
import type * as THREE from "three";
export interface Sighting { why: "camera" | "nothing drawn"; at: number; times: number; note: string }
export class Watchman {
  readonly seen: Sighting[] = []; private bare = 0; private px = 0; private py = 20; private pz = 0; private qx = 0; private qy = 0; private qz = 0; private qw = 1; private fov = 70;
  private tell(why: Sighting["why"], note: string) { const had = this.seen.find((s) => s.why === why); if (had) { had.times++; return; } this.seen.push({ why, at: Math.round(performance.now()), times: 1, note }); console.warn(`[render] ${why}: ${note}`); }
  /** before drawing: is the camera somewhere? If not, back to the last place it was */
  before(c: THREE.PerspectiveCamera) {
    const p = c.position, q = c.quaternion;
    if (Number.isFinite(p.x + p.y + p.z + q.x + q.y + q.z + q.w + c.fov) && c.fov > 1 && c.fov < 179) { this.px = p.x; this.py = p.y; this.pz = p.z; this.qx = q.x; this.qy = q.y; this.qz = q.z; this.qw = q.w; this.fov = c.fov; return; }
    this.tell("camera", `at ${p.x},${p.y},${p.z} turned ${q.x},${q.y},${q.z},${q.w} fov ${c.fov}`);
    p.set(this.px, this.py, this.pz); q.set(this.qx, this.qy, this.qz, this.qw); c.fov = this.fov; c.updateProjectionMatrix();
  }
  /** after drawing: was there anything? */
  after(draws: number, children: number) { if (draws >= 3) { this.bare = 0; return; } if (++this.bare === 120) this.tell("nothing drawn", `${draws} draws, ${children} things in the scene, camera ${this.px.toFixed(1)},${this.py.toFixed(1)},${this.pz.toFixed(1)}`); }
}
