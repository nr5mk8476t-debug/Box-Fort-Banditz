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
import { BRAKE, CARS, beatAt, beatLen, beatNear, type CarAt } from "./cars.js";
import { SQUAD } from "./tune.js";
import { CopMode, starsOf, unanswered, type Cops, type CopHost } from "./cops.js";

// ------------------------------------------------------------------------------------------------------ the roads
interface Node { x: number; z: number; out: { to: number; cost: number }[] }
/** the streets a car can take: nodes at every junction, an edge along every stretch of road */
export class Roads {
  readonly nodes: Node[] = [];
  readonly edges: [number, number][] = [];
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
  path(ax: number, az: number, bx: number, bz: number): [number, number][] {
    const from = this.nearest(ax, az), to = this.nearest(bx, bz), n = this.nodes.length;
    if (from.edge === to.edge) return [[to.x, to.z]];
    const cost = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    for (const id of this.edges[from.edge]) cost[id] = Math.hypot(this.nodes[id].x - from.x, this.nodes[id].z - from.z);
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && cost[i] < Infinity && (u < 0 || cost[i] < cost[u])) u = i;
      if (u < 0) break;
      done[u] = 1;
      for (const e of this.nodes[u].out) if (cost[u] + e.cost < cost[e.to]) { cost[e.to] = cost[u] + e.cost; prev[e.to] = u; }
    }
    let end = -1, bc = Infinity;
    for (const id of this.edges[to.edge]) { const c = cost[id] + Math.hypot(this.nodes[id].x - to.x, this.nodes[id].z - to.z); if (c < bc) { bc = c; end = id; } }
    const out: [number, number][] = [[to.x, to.z]];
    for (let k = end; k >= 0; k = prev[k]) out.unshift([this.nodes[k].x, this.nodes[k].z]);
    return out;
  }
}

// ------------------------------------------------------------------------------------------------------- the cars
export const CarMode = { Patrol: 0, Respond: 1, Stopped: 2, Return: 3 } as const;
export type CarMode = (typeof CarMode)[keyof typeof CarMode];
export interface PoliceCar {
  id: number; mode: CarMode; x: number; z: number; yaw: number;
  /** on patrol: how far round its beat it was at tick 0 (so anyone can work out where it is now) */
  off: number;
  /** who it's been called to (a slot, or -1); seconds in this mode */
  target: number; t: number;
  route: [number, number][]; ri: number; replan: number;
  /** where it was when it was given this route (the first leg's lane is worked out from here) */
  sx: number; sz: number;
  /** its crew (ids in Cops.list) */
  crew: number[];
  /** (RB40) on its beat: how much of its speed it is doing (0 = held up), and for how long (s) it has been stood there */
  v: number; held: number;
  /** the last tick it changed in a way the players must be told */
  moved: number;
}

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
      this.cars.push({ id: i, mode: CarMode.Patrol, x: a.x, z: a.z, yaw: a.yaw, off, target: -1, t: 0, route: [], ri: 0, replan: 0, sx: a.x, sz: a.z, crew, v: 1, held: 0, moved: 0 });
    }
  }
  /** is this car moving (and so a danger to anyone in the road)? */
  static rolling(c: PoliceCar): boolean { return c.mode !== CarMode.Stopped; }

  private send(h: CopHost, c: PoliceCar, slot: number, how: "called" | "spotted") {
    c.mode = CarMode.Respond; c.target = slot; c.t = 0; c.route = []; c.ri = 0; c.replan = 0; c.moved = h.tick;
    h.emit({ t: "pcar", car: c.id, p: slot, how });
  }
  /** drive along its route at this speed, keeping to the right of the road's middle; true when there's no more of it */
  private drive(h: CopHost, c: PoliceCar, speed: number): boolean {
    let step = speed * SIM_DT;
    while (c.ri < c.route.length && step > 0) {
      const [wx, wz] = c.route[c.ri], last = c.ri === c.route.length - 1;
      // (the lane: to the right of the line from the last point to this one)
      const [px, pz] = c.ri > 0 ? c.route[c.ri - 1] : [c.sx, c.sz], sl = Math.hypot(wx - px, wz - pz) || 1, nx = (wz - pz) / sl, nz = -(wx - px) / sl;
      const lane = last && c.mode === CarMode.Return ? 0 : CARS.lane, tx = wx + nx * lane, tz = wz + nz * lane;
      const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
      if (d < 0.05) { c.ri++; continue; }
      c.yaw = Math.atan2(dx, dz);
      if (d <= step) { c.x = tx; c.z = tz; step -= d; c.ri++; } else { c.x += (dx / d) * step; c.z += (dz / d) * step; step = 0; }
    }
    c.moved = h.tick;
    return c.ri >= c.route.length;
  }

  /** `blocked`: is there something in the road of a car on its beat, this far round it? */
  step(h: CopHost, blocked?: (c: PoliceCar, s: number) => boolean) {
    if (!this.cars.length) return;
    const known = this.cops.known;
    // ---- calls: at two stars the nearest patrolling car; at three, all of them
    if (h.tick % 30 === 7) for (const p of h.players.values()) {
      const stars = p.connected && p.jailT <= 0 && !unanswered(p, h.tick) ? starsOf(p.heat) : 0;
      if (stars < SQUAD.callAt) continue;
      const want = stars >= SQUAD.allAt ? this.cars.length : 1, on = this.cars.filter((c) => c.target === p.slot).length;
      for (let need = want - on; need > 0; need--) {
        let best: PoliceCar | null = null, bd = Infinity;
        for (const c of this.cars) { if (c.mode !== CarMode.Patrol) continue; const d = Math.hypot(c.x - known[p.slot].x, c.z - known[p.slot].z); if (d < bd) { bd = d; best = c; } }
        if (!best) break;
        this.send(h, best, p.slot, "called");
      }
    }
    for (const c of this.cars) {
      c.t += SIM_DT;
      if (c.mode === CarMode.Patrol) {
        // (RB40) it waits for whatever is in its road, as the traffic does. Its place comes from the clock, so waiting is falling behind: `off` is what it has lost, and that is what is sent
        if (blocked) { const s = c.off + (h.tick / 60) * CARS.speed, want = blocked(c, s) && c.held < 9 ? 0 : 1; c.v = want > c.v ? Math.min(1, c.v + SIM_DT / BRAKE.time) : Math.max(want, c.v - SIM_DT / BRAKE.time); c.held = c.v < 0.02 ? c.held + SIM_DT : c.v > 0.98 ? 0 : c.held; if (c.v < 1) { const len = beatLen(c.id); c.off = (((c.off - (1 - c.v) * CARS.speed * SIM_DT) % len) + len) % len; c.moved = h.tick; } }
        const a = beatAt(c.id, c.off + (h.tick / 60) * CARS.speed, this.at);
        c.x = a.x; c.z = a.z; c.yaw = a.yaw;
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
        if (--c.replan <= 0 || c.ri >= c.route.length) { c.replan = SQUAD.replan; c.route = this.roads.path(c.x, c.z, k.x, k.z); c.ri = 0; c.sx = c.x; c.sz = c.z; }
        const arrived = this.drive(h, c, SQUAD.fast);
        if (arrived || Math.hypot(k.x - c.x, k.z - c.z) < SQUAD.stopAt) {
          c.mode = CarMode.Stopped; c.t = 0; c.route = []; c.moved = h.tick;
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
      if (this.drive(h, c, CARS.speed)) {
        const near = beatNear(c.id, c.x, c.z), len = beatLen(c.id);
        c.mode = CarMode.Patrol; c.t = 0; c.v = 1; c.held = 0; c.route = []; c.moved = h.tick;
        c.off = (((near.s - (h.tick / 60) * CARS.speed) % len) + len) % len;
      }
    }
  }
  private goHome(h: CopHost, c: PoliceCar) {
    const near = beatNear(c.id, c.x, c.z);
    c.mode = CarMode.Return; c.target = -1; c.t = 0; c.moved = h.tick;
    c.route = this.roads.path(c.x, c.z, near.x, near.z); c.ri = 0; c.sx = c.x; c.sz = c.z;
    // (the last leg is the beat itself, so it joins in its lane)
    const on = beatNear(c.id, c.route[c.route.length - 1][0], c.route[c.route.length - 1][1]);
    c.route.push([on.x, on.z]);
  }
}
