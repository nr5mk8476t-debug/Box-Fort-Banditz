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
  /** back on their feet, they glare at whoever did it for this long */
  angry: 5,
  /** (RB13) a fright: anyone this near a knock-down hurries off along the pavement this much faster, for this long */
  scareNear: 9, fleeSpeed: 2, flee: 4,
  /** (RB13) hit one where another passer-by this near can see, and it's reported: heat +1, at most once every so many seconds */
  witness: 14, heat: 1, heatEvery: 4,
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
export interface WalkerAt { x: number; z: number; yaw: number; down: boolean; speed: number; look: number; /** how they feel: 0 calm, 1 scared, 2 angry */ mood?: number }

export class Crowd {
  /** seconds each walker's clock is behind (the time they've spent floored), and the tick they're down until */
  private behind = new Float32Array(CROWD_COUNT);
  private downUntil = new Int32Array(CROWD_COUNT);
  private hx = new Float32Array(CROWD_COUNT); private hz = new Float32Array(CROWD_COUNT); private hyaw = new Float32Array(CROWD_COUNT);
  /** a fright: the tick it began (-1 = none), and the seconds of hurrying already behind them */
  private fleeAt = new Int32Array(CROWD_COUNT).fill(-1); private ahead = new Float32Array(CROWD_COUNT);
  private fleeing(i: number, tick: number) { return this.fleeAt[i] >= 0 && tick < this.fleeAt[i] + CROWD.flee * 60; }

  at(i: number, tick: number, out: WalkerAt): WalkerAt {
    const w = WALKERS[i];
    out.look = w.look;
    if (tick < this.downUntil[i]) { out.x = this.hx[i]; out.z = this.hz[i]; out.yaw = this.hyaw[i]; out.down = true; out.speed = 0; out.mood = 1; return out; }
    // (a fright puts their own clock ahead: the extra ground they cover while hurrying)
    const run = this.fleeAt[i] >= 0 ? Math.max(0, Math.min(CROWD.flee, (tick - this.fleeAt[i]) / 60)) * (CROWD.fleeSpeed - 1) : 0, flee = this.fleeing(i, tick);
    out.mood = flee ? 1 : this.downUntil[i] > 0 && tick < this.downUntil[i] + CROWD.angry * 60 ? 2 : 0;
    let s = (w.off + w.v * (tick / 60 - this.behind[i] + this.ahead[i] + run)) % w.len; if (s < 0) s += w.len;
    const a = w.x1 - w.x0, b = w.z1 - w.z0;
    if (s < a) { out.x = w.x0 + s; out.z = w.z0; out.yaw = Math.PI / 2; }
    else if (s < a + b) { out.x = w.x1; out.z = w.z0 + (s - a); out.yaw = 0; }
    else if (s < 2 * a + b) { out.x = w.x1 - (s - a - b); out.z = w.z1; out.yaw = -Math.PI / 2; }
    else { out.x = w.x0; out.z = w.z1 - (s - 2 * a - b); out.yaw = Math.PI; }
    if (w.v < 0) out.yaw += Math.PI;
    out.down = false; out.speed = Math.abs(w.v) * (flee ? CROWD.fleeSpeed : 1);
    return out;
  }
  /** Give walker `i` a fright at this tick (false: on the floor, or already running). The same call on every machine. */
  scare(i: number, tick: number): boolean {
    if (i < 0 || i >= CROWD_COUNT || tick < this.downUntil[i] || this.fleeing(i, tick)) return false;
    if (this.fleeAt[i] >= 0) this.ahead[i] += CROWD.flee * (CROWD.fleeSpeed - 1); // (the last fright's ground is theirs to keep)
    this.fleeAt[i] = tick;
    return true;
  }
  /** Knock walker `i` over at this tick (false: already on the floor). The same call, with the same tick, on every machine. */
  hit(i: number, tick: number): boolean {
    if (i < 0 || i >= CROWD_COUNT || tick < this.downUntil[i]) return false;
    const p = this.at(i, tick, TMP);
    // (a fright cut short: keep only the ground covered so far)
    if (this.fleeAt[i] >= 0) { this.ahead[i] += Math.max(0, Math.min(CROWD.flee, (tick - this.fleeAt[i]) / 60)) * (CROWD.fleeSpeed - 1); this.fleeAt[i] = -1; }
    this.hx[i] = p.x; this.hz[i] = p.z; this.hyaw[i] = p.yaw;
    this.downUntil[i] = tick + Math.round(CROWD.down * 60);
    this.behind[i] += CROWD.down;
    return true;
  }
}
const TMP: WalkerAt = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 };
