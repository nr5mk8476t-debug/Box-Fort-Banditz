// THE TRASHINGTON POLICE (RB12 stage 2; the old game's rules, shared/src/police.ts, cut down to Blake's first version:
// "Foot cops, stars 1 to 3"). The host runs them; they are part of the match's rules.
//
//   HEAT -> WANTED STARS: heat 1 = one star, 3 = two, 5 = three. That many cops are sent after you.
//   ON THE BEAT: a few cops walk fixed beats round the mid ring; the rest wait outside the station. They ignore you
//     unless you're wanted.
//   SENT: they jog to where you were last SEEN (or where the crime was reported). When one sees you he runs at you:
//     faster than your walk, slower than your sprint.
//   THE GRAB: in reach he shouts and winds up (a moment to act). Still in reach when it lands, and not mid-dodge (Q)?
//     You're nicked. Otherwise he stumbles past and comes again.
//   LOSING THEM: they need to SEE you. Out of sight for a moment and they go to where they last saw you and look
//     about, then give up. Unseen for a while, your heat cools, a star's worth at a time.
//   PUNCH ONE: he sits down for a few seconds, and your heat jumps.
//   NICKED: what you carry goes to the evidence room, your heat is wiped, and you're in the holding cell for 20 s
//     (Sim.bust). Serve it and you walk out of the front doors.
//
// They find their way on a grid of the whole map (Nav, half-metre squares), so they go round buildings and through
// doors as a player must. No engine imports.
import { footSd, nearBoxes, type ArenaLayout } from "../../../shared/src/arena.js";
import { SIM_DT } from "../../../shared/src/constants.js";
import { PLACED } from "./scene.js";
import { toWorld, holdSpots, UPPER } from "./shops.js";
import { COPS, TASER, RIOT } from "./tune.js";
import { Walks } from "./walks.js";

// ------------------------------------------------------------------------------------------------------- the way there
/** A grid of the map: which half-metre squares a person can stand in, and the shortest way between two of them. */
export class Nav {
  readonly n: number; readonly cell = 0.5;
  readonly blocked: Uint8Array;
  private g!: Float32Array; private from!: Int32Array; private stamp!: Uint32Array; private gen = 0;
  private heap: number[] = []; private f!: Float32Array; private done!: Uint32Array;
  constructor(private readonly arena: ArenaLayout, readonly half: number, r = 0.42) {
    const n = (this.n = Math.ceil((half * 2) / this.cell));
    this.blocked = new Uint8Array(n * n);
    this.stamp1(arena.boxes, r, false);
    this.init();
  }
  private stamp1(boxes: ArenaLayout["boxes"], r: number, clip: boolean, ci0 = 0, ci1 = 0, cj0 = 0, cj1 = 0) {
    const n = this.n;
    for (const b of boxes) {
      // (only what stands in a walker's way: taller than a step, and not overhead; and not a fort level that isn't built)
      if (b.off || b.y + b.h / 2 < 0.45 || b.y - b.h / 2 > 1.5) continue;
      let i0 = Math.max(0, this.ix(b.x - b.w / 2 - r)), i1 = Math.min(n - 1, this.ix(b.x + b.w / 2 + r));
      let j0 = Math.max(0, this.ix(b.z - b.d / 2 - r)), j1 = Math.min(n - 1, this.ix(b.z + b.d / 2 + r));
      if (clip) { i0 = Math.max(i0, ci0); i1 = Math.min(i1, ci1); j0 = Math.max(j0, cj0); j1 = Math.min(j1, cj1); }
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (this.blocked[j * n + i]) continue;
        if (footSd(b, this.at(i), this.at(j)).d < r) this.blocked[j * n + i] = 1;
      }
    }
  }
  /** (RB23.1) a fort changed: work this square of the map out again */
  restamp(arena: ArenaLayout, x0: number, z0: number, x1: number, z1: number, r = 0.42) {
    const n = this.n, i0 = Math.max(0, this.ix(x0)), i1 = Math.min(n - 1, this.ix(x1)), j0 = Math.max(0, this.ix(z0)), j1 = Math.min(n - 1, this.ix(z1));
    for (let j = j0; j <= j1; j++) this.blocked.fill(0, j * n + i0, j * n + i1 + 1);
    this.stamp1(arena.boxes.filter((b) => b.x + b.w / 2 + r > x0 && b.x - b.w / 2 - r < x1 && b.z + b.d / 2 + r > z0 && b.z - b.d / 2 - r < z1), r, true, i0, i1, j0, j1);
    this.job = null; this.label(); // (now, behind the noise of the building going up, not in the middle of the next chase)
  }
  private init() {
    const n = this.n;
    this.g = new Float32Array(n * n); this.f = new Float32Array(n * n); this.from = new Int32Array(n * n); this.stamp = new Uint32Array(n * n); this.done = new Uint32Array(n * n);
  }
  ix(v: number) { return Math.floor((v + this.half) / this.cell); }
  at(i: number) { return -this.half + (i + 0.5) * this.cell; }
  free(x: number, z: number): boolean { const i = this.ix(x), j = this.ix(z); return i >= 0 && j >= 0 && i < this.n && j < this.n && !this.blocked[j * this.n + i]; }
  /** the nearest free square to a point (its index), or -1. `region`: only one that can be walked to from there */
  private nearest(x: number, z: number, region = 0): number {
    const n = this.n, ci = Math.max(0, Math.min(n - 1, this.ix(x))), cj = Math.max(0, Math.min(n - 1, this.ix(z)));
    for (let r = 0; r < (region ? 40 : 12); r++) {
      let best = -1, bd = Infinity;
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= n || j >= n || (Math.abs(i - ci) !== r && Math.abs(j - cj) !== r) || this.blocked[j * n + i] || (region && this.region[j * n + i] !== region)) continue;
        const d = (this.at(i) - x) ** 2 + (this.at(j) - z) ** 2;
        if (d < bd) { bd = d; best = j * n + i; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  /** (RB39.5) is there nothing solid at all between these two places (a wall, a shelf), if you breathed in? `l`: the boxes near enough to matter */
  private open(l: ArenaLayout["boxes"], x0: number, z0: number, x1: number, z1: number): boolean {
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.1));
    for (let k = 0; k <= n; k++) for (const b of l) if (footSd(b, x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n).d < 0.04) return false;
    return true;
  }
  /** (RB39.5) where somebody stood HERE sets off from: the nearest square on his own side of the wall. (It was the nearest square, full stop. A cop leaning on THE UPPER CRUST's window set off from the inside of it, through the glass) */
  private from1(x: number, z: number): number {
    if (this.free(x, z)) return this.ix(z) * this.n + this.ix(x);
    const k = this.nearest(x, z), l = nearBoxes(this.arena, x, z, 3.5).filter((b) => !b.off && b.y + b.h / 2 >= 0.45 && b.y - b.h / 2 <= 1.5); if (k < 0 || this.open(l, x, z, this.at(k % this.n), this.at((k / this.n) | 0))) return k;
    const n = this.n, ci = this.ix(x), cj = this.ix(z); let best = -1, bd = Infinity; for (let j = cj - 4; j <= cj + 4; j++) for (let i = ci - 4; i <= ci + 4; i++) { if (i < 0 || j < 0 || i >= n || j >= n || this.blocked[j * n + i]) continue; const d = (this.at(i) - x) ** 2 + (this.at(j) - z) ** 2; if (d < bd && this.open(l, x, z, this.at(i), this.at(j))) { bd = d; best = j * n + i; } }
    return best >= 0 ? best : k;
  }
  /** (RB39.5) shut in somewhere too tight for the map (between a display and the wall): the nearest place that is part of the city. Null if you are in the city already */
  wayOut(x: number, z: number): [number, number] | null { if (!this.regions) this.label(); const a = this.from1(x, z); if (a >= 0 && this.region[a] === this.main) return null; const k = this.nearest(x, z, this.main); return k < 0 ? null : [this.at(k % this.n), this.at((k / this.n) | 0)]; }
  /** can one be walked to from the other? */
  together(ax: number, az: number, bx: number, bz: number): boolean { if (!this.regions) this.label(); const n = this.n, a = this.region[this.ix(az) * n + this.ix(ax)], b = this.region[this.ix(bz) * n + this.ix(bx)]; return a > 0 && a === b; }
  /** is the straight line between two points clear of everything (for someone walking it)? */
  clearLine(x0: number, z0: number, x1: number, z1: number): boolean {
    const d = Math.hypot(x1 - x0, z1 - z0), steps = Math.max(1, Math.ceil(d / (this.cell * 0.6)));
    for (let k = 0; k <= steps; k++) if (!this.free(x0 + ((x1 - x0) * k) / steps, z0 + ((z1 - z0) * k) / steps)) return false;
    return true;
  }
  /**
   * (RB30) WHICH SQUARES CAN BE WALKED BETWEEN. The map has a few sealed pockets (behind a counter, inside a wall's corner). Asked for the way
   * into one, the search looked at every square in the city before giving up: 70 ms, and it asked again every half second for as long as a
   * wanted player stood there. Now each square knows its region, so nobody ever searches for a way that isn't there.
   */
  private region!: Int32Array; /** the biggest of them: the city */ private main = 0; private regions = false; private todo!: Int32Array;
  private label() {
    const n = this.n, R = (this.region ??= new Int32Array(n * n)), Q = (this.todo ??= new Int32Array(n * n)); R.fill(0);
    let id = 0, most = 0;
    for (let s = 0; s < R.length; s++) {
      if (R[s] || this.blocked[s]) continue;
      id++; let head = 0, tail = 0; Q[tail++] = s; R[s] = id;
      while (head < tail) {
        const k = Q[head++], i = k % n;
        if (i > 0 && !R[k - 1] && !this.blocked[k - 1]) { R[k - 1] = id; Q[tail++] = k - 1; }
        if (i < n - 1 && !R[k + 1] && !this.blocked[k + 1]) { R[k + 1] = id; Q[tail++] = k + 1; }
        if (k >= n && !R[k - n] && !this.blocked[k - n]) { R[k - n] = id; Q[tail++] = k - n; }
        if (k + n < R.length && !R[k + n] && !this.blocked[k + n]) { R[k + n] = id; Q[tail++] = k + n; }
      }
      if (tail > most) { most = tail; this.main = id; }
    }
    this.regions = true;
  }
  /** the search going on (it can be done a little at a time, so no single step pays for all of it) */
  private job: { a: number; b: number; ax: number; az: number; bx: number; bz: number; seen: number } | null = null;
  /** squares looked at by the last search (for the tests and the stutter report) */
  looked = 0;
  private heur(k: number, bi: number, bj: number) { const n = this.n, di = Math.abs((k % n) - bi), dj = Math.abs(((k / n) | 0) - bj); return (Math.max(di, dj) + 0.4142 * Math.min(di, dj)) * 1.3; } // (leaning on the guess: a slightly longer way found much sooner)
  private push(k: number) { const heap = this.heap, f = this.f; heap.push(k); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (f[heap[p]] <= f[heap[c]]) break; const t = heap[p]; heap[p] = heap[c]; heap[c] = t; c = p; } }
  private pop(): number { const heap = this.heap, f = this.f, top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = c * 2 + 1, r = l + 1; let m = c; if (l < heap.length && f[heap[l]] < f[heap[m]]) m = l; if (r < heap.length && f[heap[r]] < f[heap[m]]) m = r; if (m === c) break; const t = heap[m]; heap[m] = heap[c]; heap[c] = t; c = m; } } return top; }
  /** Start looking for the way from a to b. `near`: if b can't be got to, the way to the nearest place to it that can. */
  begin(ax: number, az: number, bx: number, bz: number, near = false) {
    if (!this.regions) this.label();
    const n = this.n, a = this.from1(ax, az); let b = this.nearest(bx, bz, near && a >= 0 ? this.region[a] : 0);
    if (a < 0 || (b >= 0 && this.region[a] !== this.region[b])) b = -1; // (no way there: known at once)
    this.job = { a, b, ax, az, bx, bz, seen: 0 }; this.looked = 0;
    if (b < 0 || a === b) return;
    const gen = ++this.gen; this.heap.length = 0;
    this.stamp[a] = gen; this.g[a] = 0; this.f[a] = this.heur(a, b % n, (b / n) | 0); this.from[a] = -1; this.push(a);
  }
  /** Carry on with it for at most this many squares: the way, null if there is none, or undefined if there is more to do. */
  carryOn(most: number): [number, number][] | null | undefined {
    const J = this.job; if (!J) return null;
    const n = this.n, { a, b, ax, az, bx, bz } = J;
    if (b < 0) { this.job = null; return null; }
    if (a === b) { this.job = null; return [this.free(bx, bz) ? [bx, bz] : [this.at(b % n), this.at((b / n) | 0)]]; }
    const gen = this.gen, heap = this.heap, f = this.f, g = this.g, from = this.from, stamp = this.stamp, blocked = this.blocked, done = this.done, bi = b % n, bj = (b / n) | 0;
    let found = false, left = most;
    while (heap.length) {
      if (left-- <= 0) return undefined;
      J.seen++; this.looked = J.seen;
      const k = this.pop();
      if (k === b) { found = true; break; }
      if (done[k] === gen) continue; // (an old entry for a square already settled)
      done[k] = gen;
      const i = k % n, j = (k / n) | 0, gk = g[k];
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= n || nj >= n) continue;
        const q = nj * n + ni;
        if (blocked[q]) continue;
        if (di && dj && (blocked[j * n + ni] || blocked[nj * n + i])) continue; // (no cutting a corner)
        const ng = gk + (di && dj ? 1.4142 : 1);
        if (stamp[q] === gen && ng >= g[q]) continue;
        stamp[q] = gen; g[q] = ng; f[q] = ng + this.heur(q, bi, bj); from[q] = k; this.push(q);
      }
    }
    this.job = null;
    if (!found) return null;
    const cells: number[] = [];
    for (let k = b; k >= 0; k = from[k]) cells.push(k);
    cells.reverse();
    // only the corners: from each point, the furthest one that can be walked to in a straight line
    const out: [number, number][] = [];
    let cur = 0, cx = ax, cz = az;
    if (!this.free(cx, cz)) { cx = this.at(cells[0] % n); cz = this.at((cells[0] / n) | 0); out.push([cx, cz]); }
    while (cur < cells.length - 1) {
      let next = Math.min(cells.length - 1, cur + 1);
      for (let k = Math.min(cells.length - 1, cur + 40); k > cur + 1; k -= 3) { if (this.clearLine(cx, cz, this.at(cells[k] % n), this.at((cells[k] / n) | 0))) { next = k; break; } }
      cx = this.at(cells[next] % n); cz = this.at((cells[next] / n) | 0);
      out.push([cx, cz]); cur = next;
    }
    // (RB43: the last stride goes to the very spot only if nothing is in the way of it from the corner before. It was swapped in unasked, and a policeman cut the corner of a crate to get to somebody behind it)
    if (this.free(bx, bz)) { const l = out[out.length - 1], q = out.length > 1 ? out[out.length - 2] : [ax, az]; if (this.clearLine(q[0], q[1], bx, bz)) out[out.length - 1] = [bx, bz]; else if (this.clearLine(l[0], l[1], bx, bz)) out.push([bx, bz]); }
    return out;
  }
  /** The way from a to b as corners to walk to (the last is b itself), all at once; null if there isn't one, or it takes looking at more than `most` squares. */
  path(ax: number, az: number, bx: number, bz: number, most = 400000): [number, number][] | null { this.begin(ax, az, bx, bz); const w = this.carryOn(most) ?? null; this.job = null; return w; }
}

// --------------------------------------------------------------------------------------------------------------- cops
/** (RB16) Aim: a riot cop levelling his taser. Ride: in a police car (not in the world). */
export const CopMode = { Beat: 0, Sent: 1, Chase: 2, Wind: 3, Search: 4, Down: 5, Back: 6, Aim: 7, Ride: 8 } as const;
export type CopMode = (typeof CopMode)[keyof typeof CopMode];
export interface Cop {
  id: number; x: number; z: number; yaw: number; mode: CopMode;
  /** who he's after (a slot, or -1); seconds in this mode */
  target: number; t: number;
  route: [number, number][]; ri: number; repath: number; /** (RB39.5) the corner of his round he is walking to now (the way there is looked at once) */ leg?: [number, number];
  /** (RB30) where he has asked the way to (x, z), while it is being worked out */
  ask: [number, number] | null;
  /** his beat (the corners he walks round and which he's heading for), or where he waits at the station */
  beat: [number, number][]; bi: number; homeX: number; homeZ: number; homeYaw: number;
  /** seconds since he last saw his target; seconds before he can grab again */
  blind: number; rest: number;
  /** the last tick anything about him changed (what the host needs to send) */
  moved: number;
  /** (RB16) in riot gear (sent after someone with three stars): a helmet that soaks up punches, a shield, a taser */
  riot: boolean; armor: number; zapCd: number;
  /** did his target dodge or slide in the last moments of his aim? */
  ducked: boolean;
  /** the police car he rides in (-1 = he's on foot) */
  car: number;
  /** (RB17) on patrol: seconds left standing and looking about, which way he was facing when he stopped, his own dice */
  pause: number; look: number; seed: number;
}
/** (RB34) somebody who can ask the way */
export interface Walker { x: number; z: number; route: [number, number][]; ri: number; ask: [number, number] | null }
export type CopEvent =
  /** a cop: is sent after you, has seen you ("oi"), is winding up a grab ("freeze"), missed, lost you, was punched */
  | { t: "cop"; cop: number; p: number; how: "sent" | "oi" | "freeze" | "miss" | "lost" | "down" | "clang" | "aim" }
  /** a taser went off: did it get them? */
  | { t: "zap"; cop: number; p: number; hit: boolean }
  /** a police car is called to someone, spots them itself, pulls up (its crew get out), drives off again */
  | { t: "pcar"; car: number; p: number; how: "called" | "spotted" | "stopped" | "left" }
  | { t: "bust"; p: number; cop: number; lost: number; /** (RB39.5) what they took: things, and gear */ kinds?: number[]; gear?: number }
  | { t: "free"; p: number; how: "served" | "picked" };
/** what the cops need from the match (the Sim gives it) */
export interface CopHost {
  tick: number;
  arena: ArenaLayout;
  night: boolean;
  players: Map<number, { slot: number; connected: boolean; heat: number; invRev: number; blame?: string; callAt?: number; jailT: number; move: { x: number; y: number; z: number; knockT: number; dodgeT: number; slideT: number } }>;
  emit(e: CopEvent): void;
  bust(slot: number, cop: number): void;
  /** a taser lands on this player: are they floored? (not if nothing can knock them down just now) */
  zap(slot: number): boolean;
  walled(x0: number, z0: number, x1: number, z1: number, y: number): boolean;
  /** (RB39) anything solid between an eye and a spot, floors and all */
  blocked(ex: number, ey: number, ez: number, tx: number, ty: number, tz: number): boolean;
}
/** (RB39.5) a shop has rung, and the police haven't answered yet: you're wanted, and nobody has been told where to look */
export const unanswered = (p: { callAt?: number }, tick: number): boolean => tick < (p.callAt ?? 0);
export const starsOf = (heat: number): number => (heat >= COPS.stars[2] ? 3 : heat >= COPS.stars[1] ? 2 : heat >= COPS.stars[0] ? 1 : 0);

export class Cops {
  readonly list: Cop[] = [];
  nav: Nav | null = null;
  /** the station's floor (x0, x1, z0, z1) */
  private nick: [number, number, number, number] | null = null;
  /** where each player was last seen (or reported), the tick a cop last saw them, and their heat last tick */
  /** ... which way they were going then, and how many policemen they have hit this match (RB43) */
  readonly known: { x: number; z: number; seen: number; heat: number; cool: number; dx: number; dz: number; hits: number }[] = [0, 1, 2, 3].map(() => ({ x: 0, z: 0, seen: -1e9, heat: 0, cool: 0, dx: 0, dz: 0, hits: 0 }));

  /** `half`: the map's half width. With no police station on the map there are no police. */
  constructor(private arena: ArenaLayout, private half: number) {
    const st = PLACED.find((s) => s.plan.id === "police");
    if (!st) return;
    { const [ax, az] = toWorld(st, 0, 0), [bx, bz] = toWorld(st, st.plan.W, st.plan.D); this.nick = [Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz)]; }
    // (RB17, Blake: "the cops just stand at the front... they need to be roaming around... observing people":
    //  EVERY cop patrols. Each starts somewhere of his own, picks a place to walk to, goes by the pavements and the
    //  crossings, stops now and then to look up and down the street, and picks again. No two walk the same round.)
    this.walks = new Walks(this.grid());
    const live = this.walks.live;
    for (let i = 0; i < COPS.count; i++) {
      const n = this.walks.nodes[live[(i * 37 + 11) % live.length]];
      this.list.push({ id: i, x: n.x, z: n.z, yaw: i * 1.3, mode: CopMode.Beat, target: -1, t: 0, route: [], ri: 0, repath: 0, ask: null, beat: [[n.x, n.z]], bi: 1, homeX: n.x, homeZ: n.z, homeYaw: 0, blind: 0, rest: 0, moved: 0, riot: false, armor: 0, zapCd: 0, ducked: false, car: -1, pause: 0, look: 0, seed: (i * 2654435761 + 12345) >>> 0 });
    }
    for (let k = 0; k < COPS.nights; k++) { const i = COPS.count + k, n = this.walks.nodes[live[0]];
      this.list.push({ id: i, x: n.x, z: n.z, yaw: i * 1.3, mode: CopMode.Ride, target: -1, t: 0, route: [], ri: 0, repath: 0, ask: null, beat: [[n.x, n.z]], bi: 1, homeX: n.x, homeZ: n.z, homeYaw: 0, blind: 0, rest: 0, moved: 0, riot: false, armor: 0, zapCd: 0, ducked: false, car: -1, pause: 0, look: 0, seed: (i * 2654435761 + 12345) >>> 0 }); this.shift.push(i); }
  }
  /** (RB37) THE NIGHT SHIFT. By day these are off home (not in the world, like a car's crew). At dusk each turns up somewhere on the pavements well out of anybody's sight; after dawn each slips off
   *  once nobody is near and they have nobody to chase. Between them the streets have a bit over twice the police after dark */
  private readonly shift: number[] = []; private onDuty = false;
  private clockOn(h: CopHost) {
    if (h.tick % 15 !== 3 || (!h.night && !this.onDuty)) return; const near = (x: number, z: number, r: number) => { for (const p of h.players.values()) if (p.connected && Math.hypot(p.move.x - x, p.move.z - z) < r) return true; return false; };
    let out = 0; const live = this.walks!.live;
    for (const id of this.shift) { const c = this.list[id];
      if (h.night && c.mode === CopMode.Ride) { const n = this.walks!.nodes[live[(id * 53 + (h.tick / 15 | 0) * 7) % live.length]]; if (!near(n.x, n.z, 42) && this.free(n.x, n.z)) { c.x = c.homeX = n.x; c.z = c.homeZ = n.z; c.beat = [[n.x, n.z]]; c.bi = 1; c.mode = CopMode.Beat; c.target = -1; c.t = 0; c.route = []; c.ask = null; c.moved = h.tick; } }
      else if (!h.night && c.mode === CopMode.Beat && c.target < 0 && !near(c.x, c.z, 45)) { c.mode = CopMode.Ride; c.route = []; c.ask = null; c.moved = h.tick; }
      if (c.mode !== CopMode.Ride) out++; }
    this.onDuty = h.night || out > 0;
  }
  /** how many are about on foot now */
  get about(): number { return this.list.reduce((n, c) => n + Number(c.mode !== CopMode.Ride), 0); }
  /** A cop who rides in a police car (RB16): he isn't in the world until the car stops and he gets out. His id. */
  enlist(car: number, x: number, z: number): number {
    const id = this.list.length;
    this.list.push({ id, x, z, yaw: 0, mode: CopMode.Ride, target: -1, t: 0, route: [], ri: 0, repath: 0, ask: null, beat: [], bi: 0, homeX: x, homeZ: z, homeYaw: 0, blind: 0, rest: 0, moved: 0, riot: false, armor: 0, zapCd: 0, ducked: false, car, pause: 0, look: 0, seed: id + 1 });
    return id;
  }
  /** He gets out of his car at (x, z) and goes after this player; (cx, cz) is where he walks back to. */
  deploy(h: CopHost, id: number, x: number, z: number, cx: number, cz: number, slot: number) {
    const c = this.list[id], nav = this.grid(), p = h.players.get(slot), k = this.known[slot];
    if (nav.free(x, z)) { c.x = x; c.z = z; } else { c.x = cx; c.z = cz; }
    c.homeX = c.x; c.homeZ = c.z;
    c.target = slot; c.mode = CopMode.Sent; c.t = 0; c.blind = 0; c.rest = 0.4; c.moved = h.tick;
    this.kit(c, !!p && starsOf(p.heat) >= 3);
    this.plan(c, k.x, k.z);
    h.emit({ t: "cop", cop: c.id, p: slot, how: "sent" });
  }
  /** riot gear on (or off) */
  private kit(c: Cop, riot: boolean) { c.riot = riot; c.armor = riot ? RIOT.armor : 0; c.zapCd = riot ? 1 : 0; c.ducked = false; }
  /** A thrown thing has reached this cop from this direction (its velocity). Does it bounce off a riot shield? */
  shielded(c: Cop, vx: number, vz: number): boolean {
    if (!c.riot || c.mode === CopMode.Down) return false;
    let a = Math.atan2(-vx, -vz) - c.yaw; // (where it came FROM, against where he faces)
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return Math.abs(a) < RIOT.shield;
  }
  private grid(): Nav { return (this.nav ??= new Nav(this.arena, this.half)); }
  /** (RB23.1) the map changed in this square (a fort was built up) */
  refit(x0: number, z0: number, x1: number, z1: number) { this.finding = -1; this.nav?.restamp(this.arena, x0, z0, x1, z1); }
  /** the pavements' map (RB17) */
  walks: Walks | null = null;
  private dice(c: Cop): number { c.seed = (Math.imul(c.seed, 1664525) + 1013904223) >>> 0; return c.seed / 4294967296; }
  /** somewhere new to walk to: a place 40 to 170 m off, by the pavements */
  private newRound(c: Cop) {
    const w = this.walks!, from = w.near(c.x, c.z);
    let to = from;
    for (let k = 0; k < 8; k++) { const q = w.live[Math.floor(this.dice(c) * w.live.length)], d = Math.hypot(w.nodes[q].x - c.x, w.nodes[q].z - c.z); if (d > 40 && d < 170) { to = q; break; } }
    c.beat = w.route(from, to).map((n) => [w.nodes[n].x, w.nodes[n].z] as [number, number]);
    c.bi = Math.hypot(c.beat[0][0] - c.x, c.beat[0][1] - c.z) < 0.5 && c.beat.length > 1 ? 1 : 0;
  }

  private walk(h: CopHost, c: Cop, tx: number, tz: number, speed: number): boolean {
    const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz), step = speed * SIM_DT;
    if (d < 1e-4) return true;
    c.yaw = Math.atan2(dx, dz); c.moved = h.tick;
    if (d <= step) { c.x = tx; c.z = tz; return true; }
    c.x += (dx / d) * step; c.z += (dz / d) * step;
    return false;
  }
  private follow(h: CopHost, c: Cop, speed: number): boolean {
    if (c.ri >= c.route.length) return !c.ask; // (he hasn't arrived if he is still working out the way)
    const [x, z] = c.route[c.ri];
    if (this.walk(h, c, x, z, speed)) c.ri++;
    return c.ri >= c.route.length && !c.ask;
  }
  /** He asks the way. It is worked out in turn, a few hundred squares a step (RB30): he carries on the way he was going until it comes. */
  private plan(c: Cop, x: number, z: number, keep = false) { c.ask = [x, z]; if (!keep) { c.route = []; c.ri = 0; } if (this.finding === c.id) this.finding = -1; }
  /** whose way is being worked out (-1: nobody's), and who had the last turn */
  private finding = -1; private turn = 0;
  /** (RB34) others who find their way about the same map: the rival bandits. They wait their turn with the cops, so a search costs the same whoever it is for */
  readonly guests: Walker[] = []; private sought: [number, number] = [0, 0]; private setOff: [number, number] = [0, 0];
  private findWays() {
    let left = COPS.squares; const nav = this.grid(), C = this.list.length, N = C + this.guests.length, at = (i: number): Walker => (i < C ? this.list[i] : this.guests[i - C]);
    const may = (i: number) => { if (i >= C) return !!at(i).ask; const c = this.list[i]; return !!c.ask && c.mode !== CopMode.Ride && c.mode !== CopMode.Down; };
    for (let tries = 0; tries <= N && left > 0; tries++) {
      // (RB36: a rival who has changed their mind since the search began: that way leads to where they no longer want to go. A few steps' difference is only somebody walking)
      if (this.finding >= C && this.finding < N) { const w = at(this.finding).ask; if (w && Math.hypot(w[0] - this.sought[0], w[1] - this.sought[1]) > 4) this.finding = -1; }
      if (this.finding < 0 || this.finding >= N || !at(this.finding).ask) {
        this.finding = -1;
        for (let k = 1; k <= N; k++) { const i = (this.turn + k) % N; if (may(i)) { const c = at(i); this.finding = this.turn = i; this.setOff = [c.x, c.z]; nav.begin(c.x, c.z, c.ask![0], c.ask![1], true); this.sought = [c.ask![0], c.ask![1]]; break; } }
        if (this.finding < 0) return;
      }
      const c = at(this.finding), was = nav.looked, r = nav.carryOn(left);
      left -= nav.looked - was + 60; // (and a little for the straightening-out at the end)
      if (r === undefined) return;
      const out = r ? null : nav.wayOut(c.x, c.z); c.route = r ?? (out ? [out] : []); c.ri = 0; c.ask = null; this.finding = -1;
      while (c.route.length > 1 && c.ri < c.route.length - 1 && nav.clearLine(c.x, c.z, c.route[c.ri + 1][0], c.route[c.ri + 1][1])) c.ri++; // (he has walked on while it was being worked out)
      // (RB39.5: ... round a corner, even, so that the start of it is on the other side of something: he stops and thinks again)
      if (r && this.list.includes(c as Cop) && Math.hypot(c.x - this.setOff[0], c.z - this.setOff[1]) > 0.06 && !nav.clearLine(c.x, c.z, c.route[c.ri][0], c.route[c.ri][1])) { c.ask = [...this.sought]; c.route = []; }
    }
  }
  /** nothing in the way between here and there, for somebody walking it? */
  clear(ax: number, az: number, bx: number, bz: number): boolean { return this.grid().clearLine(ax, az, bx, bz); }
  /** can one be walked to from the other? */
  together(ax: number, az: number, bx: number, bz: number): boolean { return this.grid().together(ax, az, bx, bz); }
  /** can somebody stand here? */
  free(x: number, z: number): boolean { return this.grid().free(x, z); }
  /** A horn goes off: cops this near can't grab for a while, and they all know where it came from. Was one near? */
  deafen(h: CopHost, x: number, z: number, r: number, secs: number, slot: number): boolean {
    let any = false;
    for (const c of this.list) if (c.mode !== CopMode.Down && c.mode !== CopMode.Ride && Math.hypot(c.x - x, c.z - z) < r) { c.rest = Math.max(c.rest, secs); c.zapCd = Math.max(c.zapCd, secs); if (c.mode === CopMode.Wind || c.mode === CopMode.Aim) { c.mode = CopMode.Chase; c.t = 0; } c.moved = h.tick; any = true; }
    const k = this.known[slot];
    if (k) { k.x = x; k.z = z; k.seen = h.tick; }
    return any;
  }
  /** (RB38) a bang down the road: the nearest one on his beat, if he's this near, goes to have a look. (He walks there by the pavements like anywhere else: nothing is worked out on the big map) */
  hearken(x: number, z: number, r: number): boolean {
    let c: Cop | null = null, bd = r; for (const q of this.list) { if (q.mode !== CopMode.Beat || q.car >= 0) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; c = q; } }
    if (!c || !this.walks) return false; const w = this.walks; c.beat = w.route(w.near(c.x, c.z), w.near(x, z)).map((n) => [w.nodes[n].x, w.nodes[n].z] as [number, number]); c.bi = c.beat.length > 1 ? 1 : 0; c.pause = 0; return true;
  }
  /** (RB39) THEY DON'T DO STAIRS, so they hold the way out: with somebody up in a shop, the first of them goes to the foot of its stairs and the others to its doors. Null: that player isn't upstairs anywhere they could do that */
  private holds: { x0: number; x1: number; z0: number; z1: number; at: [number, number][] }[] | null = null;
  private hold(c: Cop, p: { slot: number; move: { x: number; y: number; z: number } }): [number, number] | null {
    if (p.move.y <= UPPER) return null;
    this.holds ??= PLACED.flatMap((s) => { const at = holdSpots(s); if (!at) return []; const [ax, az] = toWorld(s, 0, 0), [bx, bz] = toWorld(s, s.plan.W, s.plan.D); return [{ x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz), at }]; });
    const m = p.move, q = this.holds.find((r) => m.x > r.x0 && m.x < r.x1 && m.z > r.z0 && m.z < r.z1); if (!q) return null;
    return q.at[this.list.filter((o) => o.target === p.slot && o.id < c.id).length % q.at.length];
  }
  /** can any cop who is on his feet see this player right now? (his id, or -1) */
  anySees(h: CopHost, p: { move: { x: number; y: number; z: number } }): number {
    for (const c of this.list) if (c.mode !== CopMode.Down && c.mode !== CopMode.Ride && this.sees(h, c, p)) return c.id;
    return -1;
  }
  /** can this cop see that player right now? */
  private sees(h: CopHost, c: Cop, p: { move: { x: number; y: number; z: number } }): boolean {
    const dx = p.move.x - c.x, dz = p.move.z - c.z, d = Math.hypot(dx, dz);
    if (d > (h.night ? COPS.sightNight : COPS.sight)) return false;
    if (d > COPS.near) {
      let a = Math.atan2(dx, dz) - c.yaw;
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      if (Math.abs(a) > COPS.fov / 2) return false;
    }
    if (p.move.y > UPPER) return !h.blocked(c.x, 1.55, c.z, p.move.x, p.move.y + 1.15, p.move.z); // (RB39: up on a gallery, over its rail, in plain view: yes. Through a floor: no)
    return !h.walled(c.x, c.z, p.move.x, p.move.z, 1.3);
  }
  /** A punch landed on him: down he goes, and whoever did it is wanted for it. */
  floor(h: CopHost, c: Cop, by: number, slipped = false) {
    if (c.mode === CopMode.Ride) return;
    if (c.riot && c.armor > 0 && !slipped) { // (the helmet takes it: he's shaken, not floored, and you're wanted for it all the same)
      c.armor--; c.rest = Math.max(c.rest, RIOT.shaken); c.zapCd = Math.max(c.zapCd, RIOT.shaken); c.moved = h.tick;
      if (c.mode === CopMode.Wind || c.mode === CopMode.Aim) { c.mode = CopMode.Chase; c.t = 0; }
      this.assault(h, c, by);
      h.emit({ t: "cop", cop: c.id, p: by, how: "clang" });
      return;
    }
    c.mode = CopMode.Down; c.t = 0; c.route = []; c.ask = null; c.moved = h.tick;
    this.assault(h, c, by);
    h.emit({ t: "cop", cop: c.id, p: by, how: "down" });
  }
  /** (RB43) SOMEBODY HIT A POLICEMAN (or floored him with whatever they threw, rolled or left lying about). They are wanted for it at once, the police know where they are, and HE is after them as soon as he is up. He used to get up and carry on with his round: nobody
   *  had told him who it was; the one who was sent instead jogged over from wherever he was, and the stars had often gone before he got there (Blake, playing: "deliberately punched police officers and sometimes received little or no meaningful pursuit") */
  private assault(h: CopHost, c: Cop, by: number) {
    const p = h.players.get(by); if (!p) return; const k = this.known[by];
    p.heat = Math.min(COPS.heatMax, p.heat + COPS.heatPunch); p.blame = "cop"; p.callAt = 0; p.invRev++;
    k.x = p.move.x; k.z = p.move.z; k.seen = h.tick; k.cool = 0; k.hits++;
    if (p.connected && p.jailT <= 0) c.target = by;
  }
  /** (RB43) you have gone from where he last saw you. Where would you be by now? On the way you were going; else somewhere on the pavements and in the alleys round about. Never where you really are: he doesn't know that */
  private hunch(c: Cop, k: { x: number; z: number; dx: number; dz: number }): [number, number] {
    const w = this.walks!, l = Math.hypot(k.dx, k.dz), ax = k.x + (l > 0.2 ? (k.dx / l) * COPS.lead : 0), az = k.z + (l > 0.2 ? (k.dz / l) * COPS.lead : 0); let best: [number, number] = [k.x, k.z], bd = Infinity;
    for (let i = 0; i < 10; i++) { const n = w.nodes[w.live[Math.floor(this.dice(c) * w.live.length)]], d = Math.hypot(n.x - ax, n.z - az) + (Math.hypot(n.x - c.x, n.z - c.z) < 5 ? 40 : 0); if (d < bd) { bd = d; best = [n.x, n.z]; } }
    return bd < COPS.comb ? best : this.dice(c) < 0.6 ? [ax, az] : [k.x + (this.dice(c) - 0.5) * COPS.comb, k.z + (this.dice(c) - 0.5) * COPS.comb];
  }
  private release(h: CopHost, c: Cop) { if (c.mode === CopMode.Ride) { c.target = -1; return; } c.mode = CopMode.Back; c.target = -1; c.route = []; c.ask = null; c.t = 0; c.moved = h.tick; }
  /** every cop after this player stands down (they've been nicked, or they've left) */
  callOff(h: CopHost, slot: number) { for (const c of this.list) if (c.target === slot && c.mode !== CopMode.Down) this.release(h, c); else if (c.target === slot) c.target = -1; }

  step(h: CopHost) {
    if (!this.list.length) return;
    this.clockOn(h);
    // ---- heat: a fresh report says where you are; unseen for long enough, it cools
    for (const p of h.players.values()) {
      const k = this.known[p.slot];
      if (p.heat > k.heat) { k.x = p.move.x; k.z = p.move.z; k.seen = h.tick; k.cool = 0; }
      // (nobody cools off INSIDE the police station: hiding upstairs from the police isn't a way out)
      const inNick = this.nick && p.move.x > this.nick[0] && p.move.x < this.nick[1] && p.move.z > this.nick[2] && p.move.z < this.nick[3];
      if (p.heat > 0 && p.jailT <= 0 && !inNick && h.tick - k.seen > COPS.coolAfter * 60) {
        if ((k.cool += SIM_DT) >= COPS.coolEvery * (1 + COPS.grudge * Math.min(4, k.hits))) { k.cool = 0; p.heat--; p.invRev++; }
      } else k.cool = 0;
      k.heat = p.heat;
    }
    // ---- who is sent after whom (twice a second)
    if (h.tick % 30 === 0) for (const p of h.players.values()) {
      const want = p.connected && p.jailT <= 0 && !unanswered(p, h.tick) ? starsOf(p.heat) * COPS.perStar : 0;
      const on = this.list.filter((c) => c.target === p.slot && (!want || c.mode !== CopMode.Down)); // (RB43: one on the floor isn't after anybody)
      if (on.length > want) { if (!want) this.callOff(h, p.slot); continue; }
      const k = this.known[p.slot];
      for (let need = want - on.length; need > 0; need--) {
        let best: Cop | null = null, bd = Infinity;
        // (three stars: the riot squad comes from the station if anyone's there, not off a beat)
        const riot = starsOf(p.heat) >= 3;
        for (const c of this.list) { if (c.target >= 0 || c.car >= 0 || (c.mode !== CopMode.Beat && c.mode !== CopMode.Back)) continue; const d = Math.hypot(c.x - k.x, c.z - k.z) + (riot && c.id < COPS.beat ? 1000 : 0); if (d < bd) { bd = d; best = c; } }
        if (!best) break;
        this.kit(best, riot);
        best.target = p.slot; best.mode = CopMode.Sent; best.t = 0; best.blind = 0; best.rest = 0; best.moved = h.tick;
        this.plan(best, k.x, k.z);
        h.emit({ t: "cop", cop: best.id, p: p.slot, how: "sent" });
      }
    }
    this.findWays();
    for (const c of this.list) {
      if (c.mode === CopMode.Ride) continue;
      c.t += SIM_DT;
      if (c.rest > 0) c.rest -= SIM_DT;
      if (c.zapCd > 0) c.zapCd -= SIM_DT;
      if (c.mode === CopMode.Down) { if (c.t >= COPS.down) { c.t = 0; c.mode = c.target >= 0 ? CopMode.Search : CopMode.Back; c.route = []; c.moved = h.tick; if (c.target >= 0) { const k = this.known[c.target]; this.plan(c, k.x, k.z); } } continue; }
      if (c.mode === CopMode.Beat) {
        if (c.riot) { this.kit(c, false); c.moved = h.tick; }
        if (c.pause > 0) { // stood looking up and down the street
          c.pause -= SIM_DT; c.yaw = c.look + Math.sin(c.t * 1.3) * 1.1;
          if (h.tick % 6 === 0) c.moved = h.tick;
          continue;
        }
        if (c.bi >= c.beat.length) this.newRound(c);
        const leg = c.beat[c.bi], [x, z] = leg;
        // (RB39.5: from where he happens to be, the next corner of his round may be on the other side of a building: he goes round it. He used to go through)
        if (c.leg !== leg) { c.leg = leg; c.route = []; c.ri = 0; c.ask = null; if (!this.grid().clearLine(c.x, c.z, x, z)) this.plan(c, x, z); }
        if (c.ask || c.ri < c.route.length ? this.follow(h, c, COPS.walk) : this.walk(h, c, x, z, COPS.walk)) {
          c.bi++;
          const end = c.bi >= c.beat.length, r = this.dice(c);
          if (end || r < 0.3) { c.pause = end ? 3 + r * 4 : 1.5 + r * 8; c.look = c.yaw; c.t = 0; }
        }
        continue;
      }
      if (c.mode === CopMode.Back) {
        const [hx, hz] = c.beat.length ? c.beat[Math.min(c.bi, c.beat.length - 1)] : [c.homeX, c.homeZ];
        if (!c.route.length && !c.ask) this.plan(c, hx, hz);
        if (this.follow(h, c, COPS.jog)) { c.mode = c.car >= 0 ? CopMode.Ride : CopMode.Beat; if (c.car >= 0) this.kit(c, false); c.route = []; if (!c.beat.length) c.yaw = c.homeYaw; c.moved = h.tick; }
        continue;
      }
      const p = h.players.get(c.target);
      if (!p || !p.connected || p.jailT > 0) { this.release(h, c); continue; }
      const k = this.known[p.slot];
      // (a look every few ticks; while winding up he is looking straight at you anyway)
      const look = (h.tick + c.id * 2) % 4 === 0;
      const visible = look ? this.sees(h, c, p) : c.blind === 0;
      if (look) { if (visible) { c.blind = 0; if (h.tick - k.seen < 30) { const f = 0.35; k.dx += (Math.max(-1, Math.min(1, (p.move.x - k.x) * 3)) - k.dx) * f; k.dz += (Math.max(-1, Math.min(1, (p.move.z - k.z) * 3)) - k.dz) * f; } k.x = p.move.x; k.z = p.move.z; k.seen = h.tick; } else c.blind += SIM_DT * 4; }
      const d = Math.hypot(p.move.x - c.x, p.move.z - c.z);
      if (c.mode === CopMode.Wind) {
        c.yaw = Math.atan2(p.move.x - c.x, p.move.z - c.z); c.moved = h.tick;
        if (c.t < COPS.windup) continue;
        if (d <= COPS.grabReach && p.move.dodgeT <= 0 && Math.abs(p.move.y) < 1.6 && !h.walled(c.x, c.z, p.move.x, p.move.z, 1.0)) { const id = c.id; h.bust(p.slot, id); continue; }
        c.mode = CopMode.Chase; c.t = 0; c.rest = COPS.grabRest; c.repath = 0;
        h.emit({ t: "cop", cop: c.id, p: p.slot, how: "miss" });
        continue;
      }
      if (c.mode === CopMode.Aim) { // the taser: a second of aiming that everyone can see, then it fires
        c.yaw = Math.atan2(p.move.x - c.x, p.move.z - c.z); c.moved = h.tick;
        const hidden = h.walled(c.x, c.z, p.move.x, p.move.z, 1.0) || p.move.y > UPPER;
        if (c.t >= TASER.aim - TASER.duck && (p.move.dodgeT > 0 || p.move.slideT > 0)) c.ducked = true;
        if (hidden && c.t < TASER.aim) { c.mode = CopMode.Chase; c.t = 0; c.zapCd = TASER.lostAim; c.repath = 0; continue; } // (round a corner: no shot)
        if (c.t < TASER.aim) continue;
        const hit = !hidden && !c.ducked && d <= TASER.range + TASER.slack && p.move.knockT <= 0 && h.zap(p.slot);
        h.emit({ t: "zap", cop: c.id, p: p.slot, hit });
        c.mode = CopMode.Chase; c.t = 0; c.zapCd = TASER.reload; c.repath = 0;
        continue;
      }
      // (RB39) gone upstairs: whoever knows it holds the exits, and looks up. Seen from there, you are still wanted; out of sight long enough, they give up as they would anywhere
      const post = (visible || c.t < COPS.hold) && Math.hypot(k.x - p.move.x, k.z - p.move.z) < 14 ? this.hold(c, p) : null;
      if (post) {
        if (c.mode === CopMode.Sent && Math.hypot(c.x - p.move.x, c.z - p.move.z) > 14) { this.follow(h, c, COPS.jog); continue; }
        if (visible && look && c.mode !== CopMode.Chase) { c.mode = CopMode.Chase; h.emit({ t: "cop", cop: c.id, p: p.slot, how: "oi" }); }
        if (visible) c.t = 0;
        if (Math.hypot(post[0] - c.x, post[1] - c.z) < 0.6) { c.route = []; c.ask = null; c.yaw = Math.atan2(p.move.x - c.x, p.move.z - c.z); if (h.tick % 6 === 0) c.moved = h.tick; continue; }
        if (this.grid().clearLine(c.x, c.z, post[0], post[1])) { c.route = []; c.ask = null; this.walk(h, c, post[0], post[1], COPS.jog); }
        else { if (--c.repath <= 0 && !c.ask) { c.repath = COPS.repathEvery * 3; this.plan(c, post[0], post[1], true); } this.follow(h, c, COPS.jog); }
        continue;
      }
      if (c.mode === CopMode.Sent || c.mode === CopMode.Search) {
        if (visible && look) { c.mode = CopMode.Chase; c.t = 0; c.repath = 0; c.moved = h.tick; h.emit({ t: "cop", cop: c.id, p: p.slot, how: "oi" }); continue; }
        if (c.mode === CopMode.Sent) { if (this.follow(h, c, COPS.rush)) { c.mode = CopMode.Search; c.t = 0; c.moved = h.tick; } }
        else { // looking about where you were last seen
          if (c.t <= COPS.search && !this.follow(h, c, COPS.rush)) continue;
          if (c.pause > 0) c.pause -= SIM_DT; else if (c.t < COPS.search - 2 && this.walks) { c.pause = 0.7; const q = this.hunch(c, k); this.plan(c, q[0], q[1]); } // (RB43: a look round, then on to somewhere else you might have gone)
          c.yaw += SIM_DT * 2.2; c.moved = h.tick;
          if (c.t > COPS.search) { h.emit({ t: "cop", cop: c.id, p: p.slot, how: "lost" }); this.release(h, c); }
        }
        continue;
      }
      // ---- the chase
      if (c.blind > COPS.lose) { c.mode = CopMode.Search; c.t = 0; c.pause = 0; c.moved = h.tick; this.plan(c, k.x, k.z); continue; }
      if (d <= COPS.grabRange && c.rest <= 0 && p.move.y < 1.6 && p.move.knockT <= 0) { c.mode = CopMode.Wind; c.t = 0; c.route = []; c.ask = null; c.moved = h.tick; h.emit({ t: "cop", cop: c.id, p: p.slot, how: "freeze" }); continue; }
      if (c.riot && c.zapCd <= 0 && visible && p.move.y <= UPPER && d <= TASER.range && d >= TASER.min && p.move.knockT <= 0) { c.mode = CopMode.Aim; c.t = 0; c.ducked = false; c.route = []; c.ask = null; c.moved = h.tick; h.emit({ t: "cop", cop: c.id, p: p.slot, how: "aim" }); continue; }
      if (d < 0.7) continue;
      const nav = this.grid();
      if (nav.clearLine(c.x, c.z, p.move.x, p.move.z)) { c.route = []; c.ask = null; this.walk(h, c, p.move.x, p.move.z, COPS.run); }
      else {
        if (--c.repath <= 0 || (c.ri >= c.route.length && !c.ask && c.repath < COPS.repathEvery - 6)) { c.repath = COPS.repathEvery; this.plan(c, p.move.x, p.move.z, true); }
        this.follow(h, c, COPS.run);
      }
    }
  }
}
