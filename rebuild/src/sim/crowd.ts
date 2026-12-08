// THE PASSERS-BY (RB6; hittable from RB10, Blake: "I also want NPCs to be able to be hit"). They stroll the pavements
// round each block. Where each one is comes from the match's tick, so every player sees the same person in the same
// place and nothing is sent... until one is HIT: the host says who and when (one small event), and from then on that
// walker's own clock is behind by the time they spent on the floor, the same on every machine.
// Still to come (with the cops): a walker who's been hit, or who sees a theft, calling it in.

/** the blocks' spans along each axis (sim/city.ts SPANS), and how far out from a block's wall they walk (past any stall) */
const SPANS: [number, number][] = [[7, 66], [78, 120], [132, 172]], OUT = 1.9;
export const CROWD = {
  /** floored for this long, then up and on their way */
  down: 3.5,
  /** how near a sliding player has to pass to take their legs out */
  bowl: 0.95,
};
interface Walker { x0: number; z0: number; x1: number; z1: number; len: number; off: number; v: number; look: number }
const WALKERS: Walker[] = [];
{ let n = 0;
  for (const sx of [1, -1]) for (const sz of [1, -1]) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    if (i === 0 && j === 0) continue; // (the inner block wraps the roundabout: its pavement isn't a rectangle)
    const [u0, u1] = SPANS[i], [v0, v1] = SPANS[j];
    const x0 = Math.min(sx * u0, sx * u1) - OUT, x1 = Math.max(sx * u0, sx * u1) + OUT, z0 = Math.min(sz * v0, sz * v1) - OUT, z1 = Math.max(sz * v0, sz * v1) + OUT;
    const len = 2 * (x1 - x0 + z1 - z0);
    for (let k = 0; k < 9; k++) { WALKERS.push({ x0, z0, x1, z1, len, off: ((n * 0.37 + k * 0.11) % 1) * len, v: (1.25 + (n % 5) * 0.14) * (n % 2 ? 1 : -1), look: n }); n++; }
  }
}
export const CROWD_COUNT = WALKERS.length;
export interface WalkerAt { x: number; z: number; yaw: number; down: boolean; speed: number; look: number }

export class Crowd {
  /** seconds each walker's clock is behind (the time they've spent floored), and the tick they're down until */
  private behind = new Float32Array(CROWD_COUNT);
  private downUntil = new Int32Array(CROWD_COUNT);
  private hx = new Float32Array(CROWD_COUNT); private hz = new Float32Array(CROWD_COUNT); private hyaw = new Float32Array(CROWD_COUNT);

  at(i: number, tick: number, out: WalkerAt): WalkerAt {
    const w = WALKERS[i];
    out.look = w.look;
    if (tick < this.downUntil[i]) { out.x = this.hx[i]; out.z = this.hz[i]; out.yaw = this.hyaw[i]; out.down = true; out.speed = 0; return out; }
    let s = (w.off + w.v * (tick / 60 - this.behind[i])) % w.len; if (s < 0) s += w.len;
    const a = w.x1 - w.x0, b = w.z1 - w.z0;
    if (s < a) { out.x = w.x0 + s; out.z = w.z0; out.yaw = Math.PI / 2; }
    else if (s < a + b) { out.x = w.x1; out.z = w.z0 + (s - a); out.yaw = 0; }
    else if (s < 2 * a + b) { out.x = w.x1 - (s - a - b); out.z = w.z1; out.yaw = -Math.PI / 2; }
    else { out.x = w.x0; out.z = w.z1 - (s - 2 * a - b); out.yaw = Math.PI; }
    if (w.v < 0) out.yaw += Math.PI;
    out.down = false; out.speed = Math.abs(w.v);
    return out;
  }
  /** Knock walker `i` over at this tick (false: already on the floor). The same call, with the same tick, on every machine. */
  hit(i: number, tick: number): boolean {
    if (i < 0 || i >= CROWD_COUNT || tick < this.downUntil[i]) return false;
    const p = this.at(i, tick, TMP);
    this.hx[i] = p.x; this.hz[i] = p.z; this.hyaw[i] = p.yaw;
    this.downUntil[i] = tick + Math.round(CROWD.down * 60);
    this.behind[i] += CROWD.down;
    return true;
  }
}
const TMP: WalkerAt = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 };
