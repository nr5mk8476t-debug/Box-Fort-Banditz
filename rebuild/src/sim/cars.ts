import { redAhead } from "./signals.js";
// TRAFFIC (RB9 stage 3, Blake: "start getting just some cars going around the roads, just a basic pathing"; a hit is "a
// cartoon splat: you're thrown, drop what you carry, and get up after a second or two... and after you get hit queue a
// fart noise as well").
//
// Basic on purpose. Every car drives one fixed loop at one steady speed, keeping RIGHT (as the old game's traffic
// did, as you SEE it) and going anticlockwise round the roundabout. Where a car is depends only on the match's tick, so every
// player sees the same car in the same place and nothing is sent. The host checks for people in the way.
// Known and accepted for now: cars don't brake, don't stop for each other where loops cross, and ignore loose loot.
import { SQUARE, SQ } from "./square.js";
import { CITY } from "./city.js";

export const CARS = {
  speed: 6.5,
  /** half its length and width (the old game's car) */
  halfLen: 2.05, halfW: 0.95,
  /** hit: thrown this fast along the car's way and up, floored this long; then safe from cars this long */
  launch: 7.5, up: 6.5, down: 1.6, grace: 3,
  /** how far off its centre line a lane runs */
  lane: 1.5,
  /** which side they drive on (the old game kept right). One word to change it. */
  keep: "right" as "right" | "left",
};

interface Route { pts: [number, number][]; at: number[]; len: number; cars: number; phase: number }
const ROUTES: Route[] = [];

/** a closed loop through these corners, each corner rounded off */
function loop(corners: [number, number][], cars: number, phase: number, round = 3.2, into = ROUTES) {
  // (which side of the road: the loops are laid out keeping right; flipped north to south they keep left)
  if (CARS.keep === "left") corners = corners.map(([x, z]) => [x, -z]);
  const pts: [number, number][] = [];
  const n = corners.length;
  for (let i = 0; i < n; i++) {
    const p = corners[(i + n - 1) % n], c = corners[i], q = corners[(i + 1) % n];
    const ax = p[0] - c[0], az = p[1] - c[1], al = Math.hypot(ax, az), bx = q[0] - c[0], bz = q[1] - c[1], bl = Math.hypot(bx, bz);
    const r = Math.min(round, al / 2, bl / 2), cross = ax * bz - az * bx;
    if (Math.abs(cross) < 1e-6 * al * bl || r < 0.05) { pts.push(c); continue; } // (straight on)
    const a: [number, number] = [c[0] + (ax / al) * r, c[1] + (az / al) * r], b: [number, number] = [c[0] + (bx / bl) * r, c[1] + (bz / bl) * r];
    for (let k = 0; k <= 6; k++) { const t = k / 6, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
  }
  const at = [0];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; at.push(at[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  into.push({ pts, at, len: at[pts.length], cars, phase });
}
/** points round the roundabout, anticlockwise from one angle to another (degrees; 0 = east, 90 = north) */
function arc(from: number, to: number, r = (CITY.kerb + CITY.roadOut) / 2): [number, number][] {
  if (SQUARE) { // (round the square: straight sides, its corners a little cut)
    const hx = SQ.park[0] + SQ.road / 2, hz = SQ.park[1] + SQ.road / 2, pts: [number, number][] = [], cut = 3;
    const e = CARS.lane + 0.5, on = (d: number): [number, number] => { const q = ((Math.round(d / 90) % 4) + 4) % 4, off = Math.sign(d - Math.round(d / 90) * 90) * e; return q === 0 ? [hx, off] : q === 1 ? [-off, hz] : q === 2 ? [-hx, -off] : [off, -hz]; };
    pts.push(on(from)); for (let k = Math.ceil((from - 45) / 90); 45 + k * 90 < to; k++) { const q = ((k % 4) + 4) % 4, X = q === 0 || q === 3 ? hx : -hx, Z = q < 2 ? hz : -hz, a: [number, number] = [X, Z - Math.sign(Z) * cut], b: [number, number] = [X - Math.sign(X) * cut, Z]; pts.push(...(q === 0 || q === 2 ? [a, b] : [b, a])); } pts.push(on(to));
    return pts;
  }
  const out: [number, number][] = [];
  for (let a = from; a <= to + 1e-6; a += 7.5) out.push([Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r]);
  // End exactly on the exit lane even when the sweep isn't a multiple of 7.5 degrees.
  const last=out[out.length-1], end=to*Math.PI/180;
  if(Math.hypot(last[0]-r*Math.cos(end),last[1]-r*Math.sin(end))>.001) out.push([r*Math.cos(end),r*Math.sin(end)]);
  return out;
}
{
  const L = CARS.lane, O = 126, I = O - L, X = O + L, S = 72, r = (CITY.kerb + CITY.roadOut) / 2, e = Math.asin((L + 0.5) / r) * 180 / Math.PI;
  // along an avenue, half way round the roundabout, out the far side, then back round the outer ring street
  loop([[I, L + 0.5], ...arc(e, 180 - e), [-I, L + 0.5], [-I, I], [I, I]], 3, 0.1);          // Trolley Road, westbound, by the north
  loop([[-I, -L - 0.5], ...arc(180 + e, 360 - e), [I, -L - 0.5], [I, -I], [-I, -I]], 3, 0.45); // eastbound, by the south
  loop([[-L - 0.5, I], ...arc(90 + e, 270 - e), [-L - 0.5, -I], [-I, -I], [-I, I]], 3, 0.7);   // Binbag Avenue, southbound, by the west
  loop([[L + 0.5, -I], ...arc(270 + e, 450 - e), [L + 0.5, I], [I, I], [I, -I]], 3, 0.25);      // northbound, by the east
  // the outer ring street the other way round, and the first ring street both ways
  loop([[X, -X], [X, X], [-X, X], [-X, -X]], 3, 0.6);
  loop([[S - L, S - L], [S - L, -S + L], [-S + L, -S + L], [-S + L, S - L]], 2, 0.15);
  loop([[S + L, -S - L], [S + L, S + L], [-S - L, S + L], [-S - L, -S - L]], 2, 0.8);
}

/** every car: which loop it drives and how far round it starts */
const FLEET: { route: number; off: number; colour: number; kind: number }[] = [];
/** the kinds (the old game's chunky toy cars): 0 a hatchback, 1 a taxi (always yellow), 2 a van, 3 a pickup */
ROUTES.forEach((rt, route) => { for (let k = 0; k < rt.cars; k++) { const n = FLEET.length, kind = [0, 2, 0, 1, 3, 0, 1][n % 7]; FLEET.push({ route, off: ((k + rt.phase) / rt.cars) * rt.len, colour: kind === 1 ? 2 : [0, 1, 3, 4, 5][n % 5], kind }); } });
export const CAR_COUNT = FLEET.length;
export interface CarAt { x: number; z: number; yaw: number; colour: number; kind?: number }

/** Where car `i` is at this tick (written into `out`), if it has never had to stop. */
export function carAt(i: number, tick: number, out: CarAt): CarAt { return carAfter(i, tick / 60, out); }
/** Where car `i` is after this many seconds of driving. */
export function carAfter(i: number, secs: number, out: CarAt): CarAt {
  const c = FLEET[i], rt = ROUTES[c.route];
  let s = (c.off + secs * CARS.speed) % rt.len; if (s < 0) s += rt.len;
  // (which stretch: a binary search of the distances)
  let lo = 0, hi = rt.pts.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (rt.at[m] <= s) lo = m; else hi = m - 1; }
  const a = rt.pts[lo], b = rt.pts[(lo + 1) % rt.pts.length], l = rt.at[lo + 1] - rt.at[lo] || 1, t = (s - rt.at[lo]) / l;
  out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); out.colour = c.colour; out.kind = c.kind;
  return out;
}
// ---- BRAKING (RB18, Blake: "Cars should always stop for pedestrians"). A car has its own clock, as a pedestrian has:
// it falls behind the match's clock by the time the car has spent slowing and stopped. The HOST decides when a car
// must stop (a pedestrian on the road ahead of it, or a stopped car ahead on the same loop) and tells everyone when
// that changes; every machine then eases the car to a stop and away again in the same way.
// Players are not braked for (his call): run out in front of one and you're still thrown.
export const BRAKE = { /** seconds to stop, or to get going */ time: 0.45, /** how far ahead of its nose it looks, and how far either side of its middle */ ahead: 6.5, side: 1.45, /** it also looks at where a pedestrian will be in this many ticks */ soon: 40, /** the room it leaves behind a stopped car on its loop */ gap: 3.2 };
export class Traffic {
  /** seconds each car is behind the clock; its speed now (0..1); whether it may go; the tick these are true at */
  readonly behind = new Float32Array(CAR_COUNT);
  readonly v = new Float32Array(CAR_COUNT).fill(1);
  readonly go = new Uint8Array(CAR_COUNT).fill(1);
  tick = 0;
  /** the cars whose `go` changed since the host last told everyone */
  news: number[] = [];
  at(i: number, tick: number, out: CarAt): CarAt { return carAfter(i, tick / 60 - this.behind[i] - (1 - this.v[i]) * Math.max(0, tick - this.tick) / 60, out); }
  /** one tick: every car eases toward stopped or toward its speed, and falls behind by what it didn't drive */
  step(tick: number) {
    const dv = 1 / 60 / BRAKE.time;
    for (let i = 0; i < CAR_COUNT; i++) {
      const want = this.go[i] ? 1 : 0, v = this.v[i];
      this.v[i] = want > v ? Math.min(want, v + dv) : Math.max(want, v - dv);
      this.behind[i] += (1 - this.v[i]) / 60;
    }
    this.tick = tick;
  }
  /** (the host) may this car go, given where the pedestrians are now and will be in a moment? `px`, `pz`: now then soon, for each. */
  decide(tick: number, px: Float32Array, pz: Float32Array, n: number, onRoad: (x: number, z: number) => boolean) {
    // (RB27.1: where every car is, worked out once: it was done again for every PAIR of cars, most of what the host's whole step cost)
    for (let i = 0; i < CAR_COUNT; i++) this.at(i, tick, NOW[i]);
    for (let i = 0; i < CAR_COUNT; i++) {
      const here = NOW[i];
      let go = redAhead(here.x,here.z,here.yaw,tick) ? 0 : 1;
      // Routes overlap on the ring and roundabout. Queue behind a slower
      // vehicle even when it came from a different avenue.
      const fx0=Math.sin(here.yaw),fz0=Math.cos(here.yaw);
      for(let j=0;go && j<CAR_COUNT;j++){
        if(i===j || FLEET[i].route===FLEET[j].route) continue;
        const other=NOW[j],dx=other.x-here.x,dz=other.z-here.z;
        const ahead=dx*fx0+dz*fz0;
        if(ahead>.1 && ahead<6.8 && Math.abs(dx*fz0-dz*fx0)<1.85 && Math.cos(other.yaw-here.yaw)>.75) go=0;
      }
      // (RB18: looked at twice: where the car is, and where it will be in under half a second, pointing the way it will
      //  point then. Round a corner its nose swings across people the straight-ahead look never saw.)
      for (const later of [0, 24]) { if (!go) break;
      const c = this.at(i, tick + later * this.v[i], TMP_CAR), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      for (let k = 0; k < n * 2 && go; k++) {
        const dx = px[k] - c.x, dz = pz[k] - c.z, along = dx * fx + dz * fz, across = Math.abs(dx * fz - dz * fx);
        // (RB18: somebody right beside it or squeezing past its tail counts too: it doesn't pull away, or swing round a corner, into them)
        const beside = along > -CARS.halfLen - 0.3 && across < CARS.halfW + 0.3;
        if (!beside && (along < -0.4 || along > CARS.halfLen + BRAKE.ahead || across > BRAKE.side)) continue;
        if (onRoad(px[k], pz[k])) go = 0;
      } }
      // a car stopped or slowing just ahead on the same loop
      if (go) { const me = FLEET[i], rt = ROUTES[me.route], s = me.off + (tick / 60 - this.behind[i]) * CARS.speed;
        for (let j = 0; j < CAR_COUNT && go; j++) { if (j === i || FLEET[j].route !== me.route || this.v[j] > 0.95) continue; let gap = (FLEET[j].off + (tick / 60 - this.behind[j]) * CARS.speed - s) % rt.len; if (gap < 0) gap += rt.len; if (gap < CARS.halfLen * 2 + BRAKE.gap) go = 0; } }
      if (go !== this.go[i]) { this.go[i] = go; this.news.push(i); }
    }
  }
  /** what to tell everyone about these cars: [car, go, seconds behind, speed] */
  tell(ids: number[]): number[][] { return ids.map((i) => [i, this.go[i], Math.round(this.behind[i] * 1000) / 1000, Math.round(this.v[i] * 100) / 100]); }
  /** (a player's machine) the host's word on some cars */
  hear(list: number[][]) { for (const [i, go, behind, v] of list) if (i >= 0 && i < CAR_COUNT) { this.go[i] = go ? 1 : 0; this.behind[i] = behind; this.v[i] = v; } }
}
const NOW: CarAt[] = Array.from({ length: CAR_COUNT }, () => ({ x: 0, z: 0, yaw: 0, colour: 0 }));
const TMP_CAR: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 };
// ---- THE POLICE CARS' BEATS (RB16): each patrols one loop like the traffic does, so on patrol it costs nothing to send.
const BEATS: Route[] = [];
{ const L = CARS.lane, S = 72, X = 126 + L;
  loop([[S - L, S - L], [S - L, -S + L], [-S + L, -S + L], [-S + L, S - L]], 1, 0.33, 3.2, BEATS);
  loop([[X, -X], [X, X], [-X, X], [-X, -X]], 1, 0.36, 3.2, BEATS); }
export const beatLen = (i: number): number => BEATS[i % BEATS.length].len;
/** where police car `i` is, `s` metres round its beat */
export function beatAt(i: number, s: number, out: CarAt): CarAt {
  const rt = BEATS[i % BEATS.length];
  s = ((s % rt.len) + rt.len) % rt.len;
  let lo = 0, hi = rt.pts.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (rt.at[m] <= s) lo = m; else hi = m - 1; }
  const a = rt.pts[lo], b = rt.pts[(lo + 1) % rt.pts.length], l = rt.at[lo + 1] - rt.at[lo] || 1, t = (s - rt.at[lo]) / l;
  out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  return out;
}
/** how far round its beat the nearest point to (x, z) is, and where that is */
export function beatNear(i: number, x: number, z: number): { s: number; x: number; z: number } {
  const rt = BEATS[i % BEATS.length];
  let best = 0, bd = Infinity;
  for (let k = 0; k < rt.pts.length; k++) { const d = (rt.pts[k][0] - x) ** 2 + (rt.pts[k][1] - z) ** 2; if (d < bd) { bd = d; best = k; } }
  return { s: rt.at[best], x: rt.pts[best][0], z: rt.pts[best][1] };
}
export const beatRoutes = (): [number, number][][] => BEATS.map((r) => r.pts);
/** every point of every loop (the tests check they are all on tarmac) */
export const carRoutes = (): [number, number][][] => ROUTES.map((r) => r.pts);
