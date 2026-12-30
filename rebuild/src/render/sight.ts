// RB29.2: WHAT THE BUILDINGS HIDE. Trashington is dense: from a pavement most of the city stands behind the houses across the road, and all of it was being drawn.
//
// How it works: the city is a height map. From the eye, a ray goes out in every direction and remembers the steepest roofline it has passed. Whatever stands
// further along that ray and doesn't rise above that line can't be seen. It is worked out again each time you've moved a hand's breadth (about a millisecond).
//
// It only ever errs towards drawing too much:
//   - only solid ordinary buildings and landmarks hide things, never shops you can enter (you see through their windows), passages, forts, trees or fences;
//   - a building hides things only by its middle: a metre in from its edges doesn't count, so a corner you are about to come round is already drawn;
//   - what might be hidden is taken as a bit taller than it is.
// Shadows are not affected (render/sun.ts draws from its own list), and neither is anything in the simulation. `?sight=0` turns it off, to compare.
import * as THREE from "three";
import type { Part } from "../sim/parts.js";
import { toWorld, WALL_H, type PlacedShop } from "../sim/shops.js";

/** a shop, for looking into: its outline and its openings (sim coordinates; `n` = which way an opening faces, 0 0 = both) */
export interface Room { x0: number; x1: number; z0: number; z1: number; /** the top of its openings (m) */ high: number; /** (RB39.5) its ceiling: above that you aren't in it, whatever the plan says */ roof: number; ops: { ax: number; az: number; bx: number; bz: number; nx: number; nz: number }[] }
/** shops with more glass than their plan says: these whole sides count as openings, up to the eaves */
const GLASSY: Record<string, string[]> = { bowl: ["front"], bearly: ["front"], police: ["front", "back", "left", "right"] };
export function roomsOf(placed: readonly PlacedShop[]): Room[] {
  return placed.map((s) => {
    const p = s.plan, c = [toWorld(s, 0, 0), toWorld(s, p.W, p.D)], ops: Room["ops"] = [], m = 0.4;
    const open = (u0: number, v0: number, u1: number, v1: number, du: number, dv: number) => { const [ax, az] = toWorld(s, u0, v0), [bx, bz] = toWorld(s, u1, v1), [ox, oz] = toWorld(s, 0, 0), [nx, nz] = toWorld(s, du, dv); ops.push({ ax, az, bx, bz, nx: nx - ox, nz: nz - oz }); };
    const side = (w: string, a: number, b: number) => w === "front" ? open(a, 0, b, 0, 0, -1) : w === "back" ? open(a, p.D, b, p.D, 0, 1) : w === "left" ? open(0, a, 0, b, -1, 0) : open(p.W, a, p.W, b, 1, 0);
    for (const d of p.doors) side(d.side, d.at - d.w / 2 - m, d.at + d.w / 2 + m);
    for (const w of p.windows ?? []) side(w.side ?? "front", w.at - w.w / 2 - m, w.at + w.w / 2 + m);
    for (const w of GLASSY[p.id] ?? []) side(w, -m, (w === "front" || w === "back" ? p.W : p.D) + m);
    for (const y of [...(p.yards ?? []), ...(p.cuts ?? [])]) { open(y.u, y.v, y.u + y.w, y.v, 0, 0); open(y.u, y.v + y.d, y.u + y.w, y.v + y.d, 0, 0); open(y.u, y.v, y.u, y.v + y.d, 0, 0); open(y.u + y.w, y.v, y.u + y.w, y.v + y.d, 0, 0); } // (a yard is open to the sky, and its fence is only wire)
    return { x0: Math.min(c[0][0], c[1][0]), x1: Math.max(c[0][0], c[1][0]), z0: Math.min(c[0][1], c[1][1]), z1: Math.max(c[0][1], c[1][1]), high: GLASSY[p.id] ? 9 : 3.3, roof: Math.max(p.upper?.top ?? 0, p.shed ?? 0, WALL_H) + 0.3, ops };
  });
}

export class Sight {
  private readonly n: number; private readonly m: number;
  private readonly wall: Float32Array; private readonly top: Float32Array; private readonly see: Uint8Array; /** ... and which of them at street level (below 3.4 m), not only a rooftop */ private readonly low: Uint8Array; /** how high (m) the building is at each half-metre spot: a camera lower than that is inside it */ private readonly solid: Uint8Array;
  private readonly at = new THREE.Vector3(1e9, 0, 0);
  /** false = everything counts as seen (high up, inside something solid, or switched off) */
  private on = false;
  enabled = true;
  /** how long the last look round took (ms), and how many there have been */
  ms = 0; looks = 0;
  /** `half`: half the city's width; `tall`: places that may grow (forts): [x, z, radius, height] in sim coordinates */
  constructor(parts: readonly Part[], private readonly half: number, tall: [number, number, number, number][]) {
    const n = this.n = Math.ceil(half * 2), m = this.m = Math.ceil((half * 2) / 4), N = n * 2 + 1, fine = new Float32Array(N * N);
    this.wall = new Float32Array(n * n); this.top = new Float32Array(m * m).fill(3.4); this.see = new Uint8Array(m * m); this.low = new Uint8Array(m * m);
    const lift = (x0: number, x1: number, z0: number, z1: number, h: number) => { const c = (v: number) => Math.max(0, Math.min(m - 1, Math.floor((v + half) / 4))); for (let j = c(z0); j <= c(z1); j++) for (let i = c(x0); i <= c(x1); i++) if (this.top[j * m + i] < h) this.top[j * m + i] = h; };
    for (const p of parts) {
      if (p.layer === "far") continue;
      if (p.shape === "prism" && p.poly) {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of p.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
        lift(x0 - 0.2, x1 + 0.2, z0 - 0.2, z1 + 0.2, p.y + p.h / 2 + 0.4);
        if (!p.solid || p.hidden || p.tag || p.h < 5 || p.y - p.h / 2 > 0.3) continue;
        const h = p.y + p.h / 2 - 0.1, P = p.poly, f = (v: number) => Math.round((v + half) * 2);
        for (let j = Math.max(0, f(z0)); j <= Math.min(N - 1, f(z1)); j++) for (let i = Math.max(0, f(x0)); i <= Math.min(N - 1, f(x1)); i++) { if (fine[j * N + i] >= h) continue; const x = i / 2 - half, z = j / 2 - half; let inn = false;
          for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > z) !== (P[b][1] > z) && x < ((P[b][0] - P[a][0]) * (z - P[a][1])) / (P[b][1] - P[a][1]) + P[a][0]) inn = !inn;
          if (inn) fine[j * N + i] = h; }
      } else { const r = p.ry || p.rx || p.rz ? Math.hypot(p.w, p.h, p.d) / 2 : 0, w = r || p.w / 2, d = r || p.d / 2; lift(p.x - w, p.x + w, p.z - d, p.z + d, p.y + (r && (p.rx || p.rz) ? r : p.h / 2) + 0.4); }
    }
    this.solid = Uint8Array.from(fine, (h) => Math.min(255, Math.ceil(h)));
    for (const [x, z, r, h] of tall) lift(x - r, x + r, z - r, z + r, h);
    // a cell counts as a wall only if everything within half a metre of it is wall too
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { let h = Infinity; for (let b = -1; b <= 3 && h; b++) for (let a = -1; a <= 3; a++) { const v = fine[(j * 2 + b) * N + i * 2 + a]; if (v < h) h = v; if (!h) break; } this.wall[j * n + i] = h; }
  }
  private static readonly RAYS = 1080;
  private static readonly DIR = Float32Array.from({ length: Sight.RAYS * 2 }, (_, i) => (i % 2 ? Math.cos : Math.sin)(((i >> 1) / Sight.RAYS) * Math.PI * 2));
  /** Look round from here (drawn coordinates). Does nothing if you've hardly moved. */
  look(eye: THREE.Vector3, roofs = true) {
    if (!this.enabled || !roofs) { // (a plan view with the roofs off: everything)
      this.on = false; this.at.x = 1e9; return; }
    if (Math.abs(eye.x - this.at.x) + Math.abs(eye.z - this.at.z) < 0.2 && Math.abs(eye.y - this.at.y) < 0.2) return;
    this.at.copy(eye); const t0 = performance.now(), { n, m, half, wall, top, see } = this, D = Sight.DIR, ex = eye.x + half, ez = -eye.z + half, y = eye.y, i0 = Math.floor(ex), j0 = Math.floor(ez);
    if (i0 < 1 || j0 < 1 || i0 >= n - 1 || j0 >= n - 1 || this.solid[Math.round(ez * 2) * (n * 2 + 1) + Math.round(ex * 2)] > y) { this.on = false; return; }
    const { low } = this; this.on = true; see.fill(0); low.fill(0);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = (ex >> 2) + i, b = (ez >> 2) + j; if (a >= 0 && b >= 0 && a < m && b < m) see[b * m + a] = low[b * m + a] = 1; }
    // inside a shop, the street is only seen through its doors and windows: any other ray stops at its walls
    const X = eye.x, Z = -eye.z, R = y < 8 ? this.rooms.find((q) => y < q.roof && X > q.x0 && X < q.x1 && Z > q.z0 && Z < q.z1) : undefined;
    for (let k = 0; k < Sight.RAYS; k++) {
      const dx = D[k * 2], dz = D[k * 2 + 1]; let line = -Infinity, stop = Infinity;
      if (R && !R.ops.some((o) => { const ux = o.bx - o.ax, uz = o.bz - o.az, q = dx * uz - dz * ux; if (Math.abs(q) < 1e-6) return false; const px = o.ax - X, pz = o.az - Z, t = (px * uz - pz * ux) / q, s = (px * dz - pz * dx) / q; return t > -0.5 && s >= -0.02 && s <= 1.02; }))
        stop = Math.min(dx > 0 ? (R.x1 - X) / dx : dx < 0 ? (R.x0 - X) / dx : Infinity, dz > 0 ? (R.z1 - Z) / dz : dz < 0 ? (R.z0 - Z) / dz : Infinity) + 1.5;
      for (let r = 1; ; r += r < 70 ? 1 : 2) {
        const x = ex + dx * r, z = ez + dz * r; if (r > stop || x < 0 || z < 0 || x >= n || z >= n) break;
        const c = (z >> 2) * m + (x >> 2), t = top[c] - y; if (!see[c] && t / (t > 0 ? Math.max(1, r - 1.5) : r + 1.5) > line) see[c] = 1;
        const f = 3.5 - y; if (!low[c] && f / (f > 0 ? Math.max(1, r - 1.5) : r + 1.5) > line) low[c] = 1;
        const w = wall[(z | 0) * n + (x | 0)]; if (w > 0) { const s = (w - y) / (w > y ? r + 0.8 : Math.max(0.5, r - 0.8)); if (s > line) line = s; }
      }
    }
    this.ms = performance.now() - t0; this.looks++;
  }
  /** is a camera here jammed up against a building (drawn coordinates)? For the tests: nobody's eyes can be */
  jammed(x: number, z: number): boolean { const N = this.n * 2 + 1, i = Math.round((x + this.half) * 2), j = Math.round((-z + this.half) * 2); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (this.solid[(j + b) * N + i + a]) return true; return false; }
  /** might something about a person's height, standing here (drawn coordinates), be seen? */
  spot(x: number, z: number): boolean { if (!this.on) return true; const i = (x + this.half) >> 2, j = (-z + this.half) >> 2; return i < 0 || j < 0 || i >= this.m || j >= this.m || this.low[j * this.m + i] === 1; }
  /** might any of what is in this box (drawn coordinates) be seen? */
  box(b: THREE.Box3): boolean {
    if (!this.on) return true; const { half, m } = this, see = b.max.y < 3.45 ? this.low : this.see; if (b.min.x < -half || b.max.x > half || b.min.z < -half || b.max.z > half) return true;
    const i0 = (b.min.x + half) >> 2, i1 = Math.min(m - 1, (b.max.x + half) >> 2), j0 = (-b.max.z + half) >> 2, j1 = Math.min(m - 1, (-b.min.z + half) >> 2);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (see[j * m + i]) return true; return false;
  }
  // ---------------------------------------------------------------- shops: you only see into one through its doors and windows
  private rooms: Room[] = [];
  setRooms(r: Room[]) { this.rooms = r; }
  /** from the eye, might this box (drawn coordinates) inside shop `room` be seen? Yes if you are in there with it, or it lies in the wedge you see through one of the openings. */
  into(room: number, x0: number, x1: number, z0: number, z1: number): boolean {
    const R = this.rooms[room], e = this.at; if (!this.on || !R) return true;
    const ez = -e.z; if (e.x > R.x0 - 0.8 && e.x < R.x1 + 0.8 && ez > R.z0 - 0.8 && ez < R.z1 + 0.8) return true;
    const mx = (x0 + x1) / 2, mz = -(z0 + z1) / 2, mid = Math.atan2(mx - e.x, mz - ez), turn = (a: number) => { a = (a - mid) % (Math.PI * 2); return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
    let lo = 0, hi = 0; for (const x of [x0, x1]) for (const z of [-z0, -z1]) { const t = turn(Math.atan2(x - e.x, z - ez)); lo = Math.min(lo, t); hi = Math.max(hi, t); }
    for (const o of R.ops) {
      if ((o.nx || o.nz) && (e.x - o.ax) * o.nx + (ez - o.az) * o.nz < -0.3) continue; // (you are behind that wall)
      if ((o.nx || o.nz) && e.y > R.high + 0.5) { // (from above, the lintel only lets you see so far in across the floor)
        const off = (e.x - o.ax) * o.nx + (ez - o.az) * o.nz, deep = (R.high * Math.max(0, off)) / (e.y - R.high); let near = Infinity; for (const x of [x0, x1]) for (const z of [-z0, -z1]) near = Math.min(near, -((x - o.ax) * o.nx + (z - o.az) * o.nz)); if (near > deep + 0.6) continue; }
      if (!this.spot((o.ax + o.bx) / 2, -(o.az + o.bz) / 2) && !this.spot(o.ax, -o.az) && !this.spot(o.bx, -o.bz)) continue;
      const a = turn(Math.atan2(o.ax - e.x, o.az - ez)), b = turn(Math.atan2(o.bx - e.x, o.bz - ez));
      if (Math.abs(a - b) > Math.PI || (Math.max(a, b) >= lo && Math.min(a, b) <= hi)) return true;
    }
    return false;
  }
  /** might something small standing here (drawn coordinates) be seen, as far as the walls of the shop it is in go? */
  peek(x: number, z: number): boolean { for (let i = 0; i < this.rooms.length; i++) { const R = this.rooms[i]; if (x > R.x0 && x < R.x1 && -z > R.z0 && -z < R.z1) return this.into(i, x - 1.2, x + 1.2, z - 1.2, z + 1.2); } return true; }
  /** how much of the city can be seen from here (0..1), for the reports */
  get share() { if (!this.on) return 1; let k = 0; for (const v of this.see) k += v; return k / this.see.length; }
}
