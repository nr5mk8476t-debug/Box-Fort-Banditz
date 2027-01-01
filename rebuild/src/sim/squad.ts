// THE POLICE CARS (RB16). Blake: two of them, "always patrolling"; when you're wanted one "drives to you, cops jump
// out"; "a bit faster than you"; nothing a player does stops one ("it's a hazard"); "flashing lights and a siren".
//
//   ON PATROL: each drives its own loop like the traffic (sim/cars.ts `beatAt`), at the traffic's pace. Where it is
//     comes from the match's tick and one number (how far round it started), so a patrolling car costs nothing to send.
//   A CALL: at two stars the nearest patrolling car is called to you; at three, every car. A car on patrol that SEES
//     a wanted player ahead of it (any stars) goes for them too.
//   THE DASH: lights and siren on, it leaves its loop and takes the ROADS (a little graph of the avenues, the two
//     ring streets and the roundabout) to the nearest bit of road to where you were last seen. It is faster than a
//     sprint, but it can't leave the tarmac: alleys, shops and the green are how you lose it.
//   THE STOP: it pulls up and its crew of two get out on the kerb side and come after you on foot (sim/cops.ts: they
//     are ordinary cops from then on; riot cops if you have three stars). It waits there, lights going.
//   BACK ON PATROL: when its crew have walked back and got in, it drives to its loop and carries on.
//
// The host runs them. A car that is moving knocks people (and trolleys) flying like any other car (Sim.traffic).
import { SQUARE, SQ, onRect } from "./square.js";
import { SIM_DT } from "../../../shared/src/constants.js";
import { CITY } from "./city.js";
import { CARS, CAR_COUNT, NOW, beatAt, beatJoin, beatLen, carsTouch, lineOf, onLine, turnOf, type CarAt, type Line, type Traffic } from "./cars.js";
import { onRoad } from "./city.js";
import { PLACED } from "./scene.js"; import { policeBaysOf } from "./station.js"; import { SQUAD } from "./tune.js"; import { redAhead } from "./signals.js";
import { CopMode, starsOf, unanswered, type Cops, type CopHost } from "./cops.js";

// ------------------------------------------------------------------------------------------------------ the roads
interface Node { x: number; z: number; out: { to: number; cost: number }[] }
/** the streets a car can take: nodes at every junction, an edge along every stretch of road */
export class Roads {
  readonly nodes: Node[] = [];
  readonly edges: [number, number][] = [];
  /** the nodes round the square or the roundabout: one way, and everybody drives down the middle of it */
  readonly circle = new Set<number>();
  constructor() {
    const S = 72, O = 126, r = (CITY.kerb + CITY.roadOut) / 2;
    const add = (x: number, z: number) => this.nodes.push({ x, z, out: [] }) - 1;
    const join = (a: number, b: number, back = 1) => {
      const l = Math.hypot(this.nodes[a].x - this.nodes[b].x, this.nodes[a].z - this.nodes[b].z);
      this.nodes[a].out.push({ to: b, cost: l }); this.nodes[b].out.push({ to: a, cost: l * back });
      this.edges.push([a, b]);
    };
    // a ring street: its four corners and the four places an avenue crosses it, joined round
    const ring = (h: number) => {
      const ids = ([[h, h], [0, h], [-h, h], [-h, 0], [-h, -h], [0, -h], [h, -h], [h, 0]] as [number, number][]).map(([x, z]) => add(x, z));
      ids.forEach((id, k) => join(id, ids[(k + 1) % ids.length]));
      return { n: ids[1], w: ids[3], s: ids[5], e: ids[7] };
    };
    const inner = ring(S), outer = ring(O);
    // the roundabout: sixteen points round it; going the wrong way round costs three times as much
    const circle: number[] = [];
    for (let k = 0; k < 16; k++) { const [x, z] = SQUARE ? onRect((k * Math.PI) / 8, SQ.park[0] + SQ.road / 2, SQ.park[1] + SQ.road / 2) : [Math.cos((k * Math.PI) / 8) * r, Math.sin((k * Math.PI) / 8) * r]; circle.push(add(x, z)); }
    for (const id of circle) this.circle.add(id);
    circle.forEach((id, k) => join(id, circle[(k + 1) % 16], 3));
    // the avenues: outer ring to inner ring to the roundabout, four ways
    join(outer.e, inner.e); join(inner.e, circle[0]);
    join(outer.n, inner.n); join(inner.n, circle[4]);
    join(outer.w, inner.w); join(inner.w, circle[8]);
    join(outer.s, inner.s); join(inner.s, circle[12]);
  }
  /** the nearest point of any road to (x, z): which edge, and where on it */
  nearest(x: number, z: number): { edge: number; x: number; z: number; d: number } {
    let best = { edge: 0, x: 0, z: 0, d: Infinity };
    this.edges.forEach(([a, b], e) => {
      const A = this.nodes[a], B = this.nodes[b], ux = B.x - A.x, uz = B.z - A.z, l2 = ux * ux + uz * uz;
      const t = Math.max(0, Math.min(1, ((x - A.x) * ux + (z - A.z) * uz) / l2)), px = A.x + ux * t, pz = A.z + uz * t, d = Math.hypot(x - px, z - pz);
      if (d < best.d) best = { edge: e, x: px, z: pz, d };
    });
    return best;
  }
  /** The way by road from one place to another: the points to drive through, ending at the nearest bit of road to (bx, bz). */
  /** (RB43) `yaw`: the way the car is facing. Turning round in the road costs as much as 45 metres: it used to cost nothing, so a car asked again every second and a half which way was shortest went to and fro between two junctions */
  path(ax: number, az: number, bx: number, bz: number, yaw?: number): [number, number][] { return this.way(ax, az, bx, bz, yaw).map((n) => [n.x, n.z]); }
  way(ax: number, az: number, bx: number, bz: number, yaw?: number, round = 45): { x: number; z: number; id: number }[] {
    const from = this.nearest(ax, az), to = this.nearest(bx, bz), n = this.nodes.length;
    const back = (x: number, z: number) => yaw !== undefined && (x - from.x) * Math.sin(yaw) + (z - from.z) * Math.cos(yaw) < -0.5 ? round : 0;
    if (from.edge === to.edge && !back(to.x, to.z)) return [{ x: to.x, z: to.z, id: -1 }];
    const cost = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    for (const id of this.edges[from.edge]) cost[id] = Math.hypot(this.nodes[id].x - from.x, this.nodes[id].z - from.z) + back(this.nodes[id].x, this.nodes[id].z);
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && cost[i] < Infinity && (u < 0 || cost[i] < cost[u])) u = i;
      if (u < 0) break;
      done[u] = 1;
      for (const e of this.nodes[u].out) if (cost[u] + e.cost < cost[e.to]) { cost[e.to] = cost[u] + e.cost; prev[e.to] = u; }
    }
    let end = -1, bc = Infinity;
    for (const id of this.edges[to.edge]) { const c = cost[id] + Math.hypot(this.nodes[id].x - to.x, this.nodes[id].z - to.z); if (c < bc) { bc = c; end = id; } }
    const out = [{ x: to.x, z: to.z, id: -1 }];
    if (from.edge === to.edge && bc > back(to.x, to.z) + Math.hypot(to.x - from.x, to.z - from.z)) return out; // (right behind it: turning round is quicker than going round the block)
    for (let k = end; k >= 0; k = prev[k]) out.unshift({ x: this.nodes[k].x, z: this.nodes[k].z, id: k });
    return out;
  }
}

// ------------------------------------------------------------------------------------------------------- the cars
export const CarMode = { Patrol: 0, Respond: 1, Stopped: 2, Return: 3, /** (RB43) in its bay outside the station, its crew indoors */ Parked: 4 } as const;
export type CarMode = (typeof CarMode)[keyof typeof CarMode];
export interface PoliceCar {
  id: number; mode: CarMode; x: number; z: number; yaw: number;
  /** on patrol: how far round its beat it was at tick 0 (so anyone can work out where it is now) */
  off: number;
  /** who it's been called to (a slot, or -1); seconds in this mode */
  target: number; t: number;
  /** (RB43) the way it is driving (smooth, in its lane), how far along it is (m), where that way goes, and when it thinks again */
  line: Line | null; s: number; gx: number; gz: number; replan: number;
  /** (RB43) how far out of its lane it is (m, + to its right), and how far it means to be; it is squeezing past because nothing else worked */
  side: number; out: number; squeeze: boolean;
  /** lights and siren */
  lit: boolean;
  /** (RB43) the bay it lives in, if it isn't a patrol car; it is backing into it */
  bay?: { x: number; z: number; yaw: number }; back: boolean;
  /** its crew (ids in Cops.list) */
  crew: number[];
  /** how fast it is going (m/s), and for how long (s) something has held it up */
  v: number; held: number;
  /** the last tick it changed in a way the players must be told */
  moved: number;
}

/** (RB43) the bays: one in the driveway on each side of the station, its nose to the street */
export function policeBays(): { x: number; z: number; yaw: number }[] { const s = PLACED.find((q) => q.plan.id === "police"); return s && SQUARE ? policeBaysOf(s) : []; }
/** what you bump into where a police car stands: three circles along it */
export const policeSolids = (c: { x: number; z: number; yaw: number }, into: { x: number; z: number; r?: number }[]): void => { for (const d of [-1.25, 0, 1.25]) into.push({ x: c.x + Math.sin(c.yaw) * d, z: c.z + Math.cos(c.yaw) * d, r: 0.92 }); };

export class Squad {
  readonly cars: PoliceCar[] = [];
  readonly roads = new Roads();
  private at: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 };
  /** `cops`: the force. Each car's crew are added to it. With no police on the map there are no police cars. */
  constructor(private cops: Cops) {
    if (!cops.list.length) return;
    for (let i = 0; i < SQUAD.cars; i++) {
      const off = beatLen(i) * (i === 0 ? 0.33 : 0.36), a = beatAt(i, off, this.at);
      const crew: number[] = [];
      for (let k = 0; k < SQUAD.crew; k++) crew.push(cops.enlist(i, a.x, a.z));
      this.cars.push({ id: i, mode: CarMode.Patrol, x: a.x, z: a.z, yaw: a.yaw, off, target: -1, t: 0, line: null, s: 0, gx: 0, gz: 0, replan: 0, side: 0, out: 0, squeeze: false, lit: false, back: false, crew, v: CARS.speed, held: 0, moved: 0 });
    }
    policeBays().slice(0, SQUAD.parked).forEach((bay, k) => { const id = SQUAD.cars + k, crew: number[] = []; for (let n = 0; n < SQUAD.crew; n++) crew.push(cops.enlist(id, bay.x, bay.z));
      this.cars.push({ id, mode: CarMode.Parked, x: bay.x, z: bay.z, yaw: bay.yaw, off: 0, target: -1, t: 0, line: null, s: 0, gx: 0, gz: 0, replan: 0, side: 0, out: 0, squeeze: false, lit: false, bay, back: false, crew, v: 0, held: 0, moved: 0 }); });
  }
  /** the cars that are out on the road, for the traffic to see */
  onRoad(): PoliceCar[] { return this.cars.filter((c) => c.mode !== CarMode.Parked); }
  /** is this car moving (and so a danger to anyone in the road)? */
  static rolling(c: PoliceCar): boolean { return c.mode !== CarMode.Stopped && c.mode !== CarMode.Parked && c.v > 1; }

  private send(h: CopHost, c: PoliceCar, slot: number, how: "called" | "spotted") {
    c.mode = CarMode.Respond; c.target = slot; c.t = 0; c.line = null; c.replan = 0; c.held = 0; c.moved = h.tick;
    h.emit({ t: "pcar", car: c.id, p: slot, how });
  }
  /** (RB43) work out a way by road from where it is, pointing as it is, to the nearest bit of road to a spot; and turn that into something a car can drive: in its lane, its corners rounded off, turning round in the road only when it must. `to`: join a beat there, facing that way. */
  private plan(c: PoliceCar, gx: number, gz: number, yaw?: number, past = 0) {
    // (turning round that would take it over the kerb, or through a lamp post: it goes on and round the block instead)
    let l = this.layOut(c, gx, gz, yaw, 45, past); if (!this.tarmac(l, c)) { const m = this.layOut(c, gx, gz, yaw, 900, past); if (this.tarmac(m, c)) l = m; }
    c.line = l; c.s = 0; c.side = 0; c.out = 0; c.gx = gx; c.gz = gz; c.moved = this.now;
  }
  private tarmac(l: Line, c: PoliceCar): boolean { const ok = onRoad(c.x, c.z); for (let d = 1; d < Math.min(40, l.len); d += 1) { onLine(l, d, this.at); if (!onRoad(this.at.x, this.at.z) && (ok || d > 10)) return false; } return true; }
  private layOut(c: PoliceCar, gx: number, gz: number, yaw: number | undefined, round: number, past = 0): Line {
    const L = CARS.lane, from = this.roads.nearest(c.x, c.z), way = this.roads.way(c.x, c.z, gx, gz, c.yaw, round), N = [{ x: from.x, z: from.z, id: -1 }, ...way].filter((n, i, a) => !i || Math.hypot(n.x - a[i - 1].x, n.z - a[i - 1].z) > 0.6), P: [number, number][] = [[c.x, c.z]], fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const dir = (i: number): [number, number] => { const a = N[i], b = N[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); return [(b.x - a.x) / l, (b.z - a.z) / l]; }, lane = (i: number) => (this.roads.circle.has(N[i].id) && this.roads.circle.has(N[i + 1].id) ? 0 : L), R = (d: [number, number], k: number): [number, number] => [d[1] * k, -d[0] * k];
    if (N.length > 1) {
      const d0 = dir(0); if (!onRoad(c.x, c.z)) { const o = R(d0, L); P.push([from.x + o[0] - d0[0] * 0.5, from.z + o[1] - d0[1] * 0.5]); } /* (RB43: out of its driveway: straight out to its lane, and round) */ else if (d0[0] * fx + d0[1] * fz < -0.3) { // (`w`: how far across to the lane that goes the other way, from where it is now)
        const w = (c.x - from.x) * fz - (c.z - from.z) * fx + L, at = (f: number, r: number): [number, number] => [c.x + fx * f + fz * r, c.z + fz * f - fx * r]; if (w > 2) P.push(at(3.2, 0), at(3.2, -w), at(-2, -w)); else P.push(at(3.5, 3 - w), at(7, 3 - w), at(7, -w), at(1.5, -w)); } // (round in the road, to the other side of it)
      else if (d0[0] * fx + d0[1] * fz < 0.97) P.push([c.x + fx * 1.6, c.z + fz * 1.6]);
      for (let i = 1; i < N.length; i++) { const n = N[i], a = dir(i - 1), la = lane(i - 1); if (i === N.length - 1) { const o = R(a, la); P.push([n.x + o[0], n.z + o[1]]); break; }
        const b = dir(i), lb = lane(i), dot = a[0] * b[0] + a[1] * b[1], oa = R(a, la), ob = R(b, lb);
        if (la !== lb || dot < -0.7) { P.push([n.x + oa[0], n.z + oa[1]], [n.x + ob[0] + b[0] * 2.5, n.z + ob[1] + b[1] * 2.5]); } else P.push([n.x + (oa[0] + ob[0]) / (1 + dot), n.z + (oa[1] + ob[1]) / (1 + dot)]); }
    }
    if (past && P.length > 1) { const e = P[P.length - 1], q = P[P.length - 2], l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1; P.push([e[0] + ((e[0] - q[0]) / l) * past, e[1] + ((e[1] - q[1]) / l) * past]); }
    if (yaw !== undefined) { const e = P[P.length - 1], q = P[P.length - 2] ?? [c.x - fx, c.z - fz], ex = e[0] - q[0], ez = e[1] - q[1], l = Math.hypot(ex, ez) || 1, bx = Math.sin(yaw), bz = Math.cos(yaw), dot = (ex * bx + ez * bz) / l; // (and onto its beat, facing the way the beat goes)
      if (dot < -0.5) P.push([e[0] + (ex / l) * 3, e[1] + (ez / l) * 3], [gx - bx * 3, gz - bz * 3], [gx, gz]); else if (dot > 0.9) P[P.length - 1] = [gx, gz]; else P.push([gx, gz]); }
    return lineOf(P);
  }
  private now = 0; private bare = 0;
  /** where it would be `d` metres on, if it is this far out of its lane now and means to be `out` */
  private ahead(c: PoliceCar, d: number, out: number, into: CarAt): CarAt { if (c.line) onLine(c.line, c.s + d, into); else beatAt(c.id, c.off + (this.now / 60) * CARS.speed + d, into); this.bare = into.yaw; const k = d * 0.62, side = c.side < out ? Math.min(out, c.side + k) : Math.max(out, c.side - k); into.x += Math.cos(into.yaw) * side; into.z -= Math.sin(into.yaw) * side; if (side !== out) into.yaw += Math.sign(out - c.side) * 0.5; return into; }
  /** how far on the first thing in its way is (m; 99 = nothing within `look`), and what: 1 a car that is moving or waiting its turn, 2 one that is just standing there, 3 somebody on foot, 4 something lying in the road, 5 no road */
  private first(c: PoliceCar, out: number, look: number, road: RoadView | undefined): { d: number; what: number } {
    const A = this.at, past = Math.abs(out - c.side) > 0.3 ? -5 : 0; /* (changing lanes, a car beside it matters as well) */ for (let d = 0.6; d <= look; d += 0.8) { this.ahead(c, d, out, A); const fx = Math.sin(A.yaw), fz = Math.cos(A.yaw);
      if (out < -0.5 && (!onRoad(A.x, A.z) || Math.abs(Math.sin(this.bare) * Math.cos(this.bare)) > 0.06)) return { d, what: 5 };
      for (const o of this.cars) if (o !== c && o.mode !== CarMode.Parked && carsTouch(A, o as unknown as CarAt, 1.1)) { if ((o.x - c.x) * Math.sin(c.yaw) + (o.z - c.z) * Math.cos(c.yaw) < past) continue; return { d, what: o.v < 0.3 ? 2 : 1 }; }
      if (!road) continue; const T = road.cars;
      for (let i = 0; i < CAR_COUNT; i++) { const o = NOW[i], ex = o.x - c.x, ez = o.z - c.z; if (ex * ex + ez * ez > 900 || ex * Math.sin(c.yaw) + ez * Math.cos(c.yaw) < past) continue; let hit = carsTouch(A, o, 1.1); if (!hit && T.v[i] > 0.1) hit = carsTouch(A, T.soon(i, this.now, d / Math.max(5, c.v), TMP), 1.1); // (and where it will be by the time this car is there)
        if (hit) return { d, what: T.v[i] < 0.05 && T.why[i] !== 1 && T.why[i] !== 2 && T.why[i] !== 3 && T.stood[i] > 90 ? 2 : 1 }; }
      if (d <= 9) for (let k = 0; k < road.n * 2; k++) { const dx = road.px[k] - A.x, dz = road.pz[k] - A.z; if (dx * dx + dz * dz > 9) continue; const a = dx * fx + dz * fz; if (a > -0.4 && a < CARS.halfLen + 0.5 && Math.abs(dx * fz - dz * fx) < 1.3 && (onRoad(road.px[k], road.pz[k]) || !onRoad(c.x, c.z))) return { d, what: 3 }; }
      for (const [x, z, r] of road.junk) { const dx = x - A.x, dz = z - A.z; if (dx * dx + dz * dz > 16) continue; if (Math.abs(dx * fx + dz * fz) < CARS.halfLen + r && Math.abs(dx * fz - dz * fx) < CARS.halfW + r) return { d, what: 4 }; }
    } return { d: 99, what: 0 }; }
  /** (RB43) ONE STEP AT THE WHEEL, whatever it is doing: as fast as `top` lets it and the next corner allows; short of whatever is in the way; round it on the other side of the road if that is clear. `lit`: lights and siren. True when it has come to the end of its way. */
  private drive(h: CopHost, c: PoliceCar, top: number, lit: boolean, road: RoadView | undefined, halt = false): boolean {
    c.lit = lit; const D = SQUAD.drive, brake = lit ? D.brakeLit : D.brake; let want = halt ? 0 : top;
    if (c.line) { const l = c.line; for (let i = 0; i < l.pts.length; i++) { const d = l.at[i] - c.s; if (d < -0.5 || d > 16 || !l.bend[i]) continue; const v = top + (Math.min(top, lit ? D.cornerLit : D.corner) - top) * Math.min(1, l.bend[i]); if (c.side < -0.3 && d < 8) want = Math.min(want, 4.5); want = Math.min(want, Math.sqrt(v * v + 2 * brake * 0.7 * Math.max(0, d))); } if (lit) want = Math.min(want, Math.sqrt(2 * brake * 0.8 * Math.max(0, l.len - c.s)) + 0.4); }
    const look = Math.min(24, 7.5 + (c.v * c.v) / (2 * brake) + (lit ? 5 : 0)); let f = this.first(c, c.out, look, road);
    if (c.squeeze) { if (f.d > 3.5) c.squeeze = false; else f = { d: 99, what: 0 }; }
    // back into its lane as soon as there is room for it there
    if (c.out < 0 && Math.abs(c.side - c.out) < 0.05) { const back = this.first(c, 0, lit ? 18 : 12.5, road); if (back.d > 90) { c.out = 0; f = this.first(c, 0, look, road); } }
    // something it can go round: anything with the siren on, only what is really just standing there without
    else if (Math.abs(c.side) < 0.05 && f.what && f.what !== 3 && f.what !== 5 && (lit || f.what === 2 || (f.what === 4 && c.held > 1)) && f.d < (lit ? 15 : 9)) { const o = this.first(c, -CARS.lane * 2, Math.min(20, f.d + 13), road); if (o.d > 90) { c.out = -CARS.lane * 2; f = o; } }
    if (f.what) want = Math.min(want, Math.sqrt(2 * brake * 0.7 * Math.max(0, f.d - (f.what === 3 ? 1.6 : D.gap))));
    if (want < (c.v < 0.05 ? 1.2 : 0.25)) want = 0;
    c.v = want > c.v ? Math.min(want, c.v + (lit ? D.pullLit : D.pull) * SIM_DT) : Math.max(want, c.v - brake * SIM_DT); c.held = c.v < 0.3 && !halt ? c.held + SIM_DT : c.v > 2 ? 0 : c.held;
    if (c.held > (lit ? D.fedUpLit : D.fedUp) && f.what !== 3) { c.squeeze = true; c.held = 0; this.squeezes++; }
    const step = c.v * SIM_DT, ds = Math.min(Math.abs(c.out - c.side), step * 0.62 * Math.max(0.15, Math.min(1, Math.abs(c.out - c.side) / 0.9))); c.side += Math.sign(c.out - c.side) * ds;
    if (c.line) { c.s += step; onLine(c.line, c.s, this.at); } else { const len = beatLen(c.id); if (c.v < CARS.speed - 1e-6) c.off = (((c.off - (CARS.speed - c.v) * SIM_DT) % len) + len) % len; beatAt(c.id, c.off + (h.tick / 60) * CARS.speed, this.at); }
    const a = this.at, lean = ds && step > 1e-6 ? Math.atan2(Math.sign(c.out - c.side || c.out || 1) * ds, step) : 0, face = a.yaw + lean; c.x = a.x + Math.cos(a.yaw) * c.side; c.z = a.z - Math.sin(a.yaw) * c.side; const dy = turnOf(c.yaw, face), most = Math.min(0.16, c.v * 0.03); c.yaw += Math.max(-most, Math.min(most, dy));
    if (c.line || c.v < CARS.speed - 1e-6 || c.side || ds || Math.abs(dy) > 0.02) c.moved = h.tick;
    return !!c.line && c.s >= c.line.len - 0.05;
  }
  /** how often a car has had to push through because nothing else worked (the labs count it) */
  squeezes = 0;

  /** `road`: what else is on it (the host's) */
  step(h: CopHost, road?: RoadView) {
    if (!this.cars.length) return; this.now = h.tick;
    const known = this.cops.known;
    // ---- calls: at two stars the nearest patrolling car; at three, all of them
    if (h.tick % 30 === 7) for (const p of h.players.values()) {
      const stars = p.connected && p.jailT <= 0 && !unanswered(p, h.tick) ? starsOf(p.heat) : 0;
      if (stars < SQUAD.callAt) continue;
      const want = stars >= SQUAD.allAt ? Math.min(SQUAD.most, this.cars.length) : 1, on = this.cars.filter((c) => c.target === p.slot).length;
      for (let need = want - on; need > 0; need--) {
        let best: PoliceCar | null = null, bd = Infinity;
        for (const c of this.cars) { if (c.mode !== CarMode.Patrol && c.mode !== CarMode.Parked && !(c.mode === CarMode.Return && !c.back)) continue; const d = Math.hypot(c.x - known[p.slot].x, c.z - known[p.slot].z); if (d < bd) { bd = d; best = c; } }
        if (!best) break;
        this.send(h, best, p.slot, "called");
      }
    }
    for (const c of this.cars) {
      c.t += SIM_DT;
      if (c.mode === CarMode.Parked) continue;
      if (c.mode === CarMode.Patrol) {
        c.line = null; this.drive(h, c, CARS.speed, false, road, redAhead(c.x, c.z, c.yaw, h.tick)); // (RB43: and it stops at a red light, like anybody else)
        // a wanted player in the road ahead? (a look four times a second)
        if ((h.tick + c.id * 7) % 15 === 0) for (const p of h.players.values()) {
          if (!p.connected || p.jailT > 0 || starsOf(p.heat) < 1 || unanswered(p, h.tick) || p.move.y > 2.4 || this.cars.some((o) => o.target === p.slot)) continue;
          const dx = p.move.x - c.x, dz = p.move.z - c.z, d = Math.hypot(dx, dz);
          if (d > SQUAD.sight || dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw) < 0 || h.walled(c.x, c.z, p.move.x, p.move.z, 1.3)) continue;
          known[p.slot].x = p.move.x; known[p.slot].z = p.move.z; known[p.slot].seen = h.tick;
          this.send(h, c, p.slot, "spotted");
          break;
        }
        continue;
      }
      if (c.mode === CarMode.Respond) {
        const p = h.players.get(c.target);
        if (!p || !p.connected || p.jailT > 0 || p.heat <= 0) { this.goHome(h, c); continue; }
        const k = known[p.slot];
        // (RB43) a new way only when where you were last seen has really changed, and always on from where the car is pointing
        if (!c.line || (!c.side && !c.out && (--c.replan <= 0 && Math.hypot(k.x - c.gx, k.z - c.gz) > 5) || (c.s >= c.line.len - 0.05 && Math.hypot(k.x - c.gx, k.z - c.gz) > 2))) { c.replan = SQUAD.replan; this.plan(c, k.x, k.z); }
        const near = Math.hypot(k.x - c.x, k.z - c.z) < SQUAD.stopAt + (c.v * c.v) / (2 * SQUAD.drive.brakeLit) * 0.5, arrived = this.drive(h, c, SQUAD.fast, true, road, near);
        if (arrived || (near && c.v < 0.3) || (c.held > 1.6 && Math.hypot(k.x - c.x, k.z - c.z) < 30)) {
          c.mode = CarMode.Stopped; c.t = 0; c.v = 0; c.line = null; c.moved = h.tick;
          // the crew get out on the kerb side, one ahead of the other
          const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = fz, rz = -fx;
          c.crew.forEach((id, i) => {
            const along = (i - (c.crew.length - 1) / 2) * SQUAD.doorGap;
            this.cops.deploy(h, id, c.x + rx * SQUAD.doorOut + fx * along, c.z + rz * SQUAD.doorOut + fz * along, c.x, c.z, p.slot);
          });
          h.emit({ t: "pcar", car: c.id, p: p.slot, how: "stopped" });
        }
        continue;
      }
      if (c.mode === CarMode.Stopped) {
        // everyone back in? then off it goes
        if (c.t > 1.5 && c.crew.every((id) => this.cops.list[id].mode === CopMode.Ride)) { h.emit({ t: "pcar", car: c.id, p: c.target, how: "left" }); this.goHome(h, c); }
        continue;
      }
      // ---- back to its beat
      if (!c.line) this.goHome(h, c);
      if (c.bay) { // (RB43) a station car: along the avenue, a little past its driveway, and backwards into it
        if (c.back) { c.s += 2.6 * SIM_DT; c.v = 2.6; onLine(c.line!, c.s, this.at); c.x = this.at.x; c.z = this.at.z; c.yaw = this.at.yaw + Math.PI; c.moved = h.tick; if (c.s >= c.line!.len) { Object.assign(c, { mode: CarMode.Parked, back: false, line: null, v: 0, s: 0, lit: false, x: c.bay.x, z: c.bay.z, yaw: c.bay.yaw }); } continue; }
        if (this.drive(h, c, CARS.speed, false, road, redAhead(c.x, c.z, c.yaw, h.tick)) || (c.s > c.line!.len - 1 && c.v < 0.5)) { const b = c.bay, l = (c.x - b.x) * Math.sin(b.yaw) + (c.z - b.z) * Math.cos(b.yaw); c.line = lineOf([[c.x, c.z], [b.x + Math.sin(b.yaw) * l, b.z + Math.cos(b.yaw) * l], [b.x, b.z]], 4); c.s = 0; c.side = c.out = 0; c.back = true; }
        continue;
      }
      if (this.drive(h, c, CARS.speed, false, road, redAhead(c.x, c.z, c.yaw, h.tick))) {
        const len = beatLen(c.id);
        c.mode = CarMode.Patrol; c.t = 0; c.held = 0; c.line = null; c.moved = h.tick;
        c.off = (((this.join(c) - (h.tick / 60) * CARS.speed) % len) + len) % len;
      }
    }
  }
  private join(c: PoliceCar): number { return beatJoin(c.id, c.gx, c.gz).s; }
  private goHome(h: CopHost, c: PoliceCar) {
    c.mode = CarMode.Return; c.target = -1; c.t = 0; c.held = 0; c.back = false; c.moved = h.tick; if (c.bay) { const r = this.roads.nearest(c.bay.x + Math.sin(c.bay.yaw) * 9, c.bay.z + Math.cos(c.bay.yaw) * 9); this.plan(c, r.x, r.z, undefined, 4.6); return; } const b = beatJoin(c.id, c.x + Math.sin(c.yaw) * 6, c.z + Math.cos(c.yaw) * 6); this.plan(c, b.x, b.z, b.yaw);
  }
}
/** (RB43) what else is on the road: the traffic, the people (where each is now, and will be in a moment), and things lying about */
export interface RoadView { cars: Traffic; n: number; px: Float32Array; pz: Float32Array; junk: readonly (readonly [number, number, number])[] }
const TMP: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 };
