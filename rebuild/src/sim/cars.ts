import { redAhead } from "./signals.js";
// TRAFFIC (RB9 stage 3, Blake: "start getting just some cars going around the roads, just a basic pathing"; a hit is "a
// cartoon splat: you're thrown, drop what you carry, and get up after a second or two... and after you get hit queue a
// fart noise as well").
//
// Basic on purpose. Every car drives one fixed loop at one steady speed, keeping RIGHT (as the old game's traffic
// did, as you SEE it) and going anticlockwise round the roundabout. Where a car is depends only on the match's tick, so every
// player sees the same car in the same place and nothing is sent. The host checks for people in the way.
// (RB18: they brake. RB40: they slow for corners, turn smoothly, and give way to each other where loops cross. They still ignore loose loot.)
import { SQUARE, SQ } from "./square.js";
import { CITY } from "./city.js";

export const CARS = {
  speed: 7.3, // (RB43, Blake: "slightly too slow": it was 6.5)
  /** half its length and width (the old game's car) */
  halfLen: 2.05, halfW: 0.95,
  /** hit: thrown this fast along the car's way and up, floored this long; then safe from cars this long */
  launch: 7.5, up: 6.5, down: 1.6, grace: 3,
  /** (RB40) how much of its speed a car keeps round a right angle, and over how far (m) it slows and picks up again */
  corner: 0.72, ease: 4.5, // (RB43: 0.6)
  /** how far off its centre line a lane runs */
  lane: 1.5,
  /** which side they drive on (the old game kept right). One word to change it. */
  keep: "right" as "right" | "left",
};

/** `at`: how far round the loop each point is, in metres AT FULL SPEED (a metre of a corner counts as more than one: that is how a car is slower there, on every machine, with nothing sent). `yaw`: the way a car faces at each point */
interface Route { pts: [number, number][]; at: number[]; yaw: number[]; len: number; cars: number; phase: number }
const ROUTES: Route[] = [];

/** a closed loop through these corners, each corner rounded off */
function loop(corners: [number, number][], cars: number, phase: number, round = 3.2, into = ROUTES) {
  // (which side of the road: the loops are laid out keeping right; flipped north to south they keep left)
  if (CARS.keep === "left") corners = corners.map(([x, z]) => [x, -z]);
  const pts: [number, number][] = [], slow: number[] = [];
  const n = corners.length;
  for (let i = 0; i < n; i++) {
    const p = corners[(i + n - 1) % n], c = corners[i], q = corners[(i + 1) % n];
    const ax = p[0] - c[0], az = p[1] - c[1], al = Math.hypot(ax, az), bx = q[0] - c[0], bz = q[1] - c[1], bl = Math.hypot(bx, bz);
    const r = Math.min(round, al / 2, bl / 2), cross = ax * bz - az * bx;
    if (Math.abs(cross) < 1e-6 * al * bl || r < 0.05) { pts.push(c); slow.push(1); continue; } // (straight on)
    const a: [number, number] = [c[0] + (ax / al) * r, c[1] + (az / al) * r], b: [number, number] = [c[0] + (bx / bl) * r, c[1] + (bz / bl) * r];
    const turn = Math.PI - Math.acos(Math.max(-1, Math.min(1, (ax * bx + az * bz) / (al * bl)))), keep = 1 - (1 - (r < 3 ? CARS.corner - 0.14 : CARS.corner)) * Math.min(1, turn / (Math.PI / 2));
    for (let k = 0; k <= 6; k++) { const t = k / 6, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); slow.push(keep); }
  }
  for (let i = pts.length - 1; i >= 0; i--) { const q = pts[(i + 1) % pts.length]; if (Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]) < 0.02) { pts.splice(i, 1); slow.splice(i, 1); } } // (two corners back to back share a point, and there is no way to face between a place and itself)
  // (RB40) the straights either side of a corner: a few more places on each, so a car eases down to the corner's speed and up again
  const P: [number, number][] = [], V: number[] = [], m = pts.length;
  for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % m], l = Math.hypot(b[0] - a[0], b[1] - a[1]), va = slow[i], vb = slow[(i + 1) % m]; P.push(a); V.push(va); if (l < 2.5) continue;
    const e = Math.min(CARS.ease, l / 2), put = (d: number) => { P.push([a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l]); V.push(Math.min(1, va + (1 - va) * (d / e), vb + (1 - vb) * ((l - d) / e))); };
    for (const k of [0.34, 0.67, 1]) put(e * k); for (const k of [1, 0.67, 0.34]) if (l - e * k > e + 0.01) put(l - e * k); }
  const at = [0], dir: number[] = [], yaw: number[] = [], M = P.length;
  for (let i = 0; i < M; i++) { const a = P[i], b = P[(i + 1) % M]; at.push(at[i] + Math.hypot(b[0] - a[0], b[1] - a[1]) / ((V[i] + V[(i + 1) % M]) / 2)); dir.push(Math.atan2(b[0] - a[0], b[1] - a[1])); }
  for (let i = 0; i < M; i++) { const d0 = dir[(i + M - 1) % M], d1 = dir[i]; yaw.push(d0 + turnOf(d0, d1) / 2); }
  into.push({ pts: P, at, yaw, len: at[M], cars, phase });
}
/** the short way round from one heading to another */
export function turnOf(a: number, b: number): number { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return d; }
/** the place `s` round a loop, and the way a car faces there (RB40: turning steadily, where it used to jump fifteen degrees at a time) */
function along(rt: Route, s: number, out: CarAt): CarAt {
  s %= rt.len; if (s < 0) s += rt.len;
  let lo = 0, hi = rt.pts.length - 1; // (which stretch: a binary search of the distances)
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (rt.at[m] <= s) lo = m; else hi = m - 1; }
  const n = (lo + 1) % rt.pts.length, a = rt.pts[lo], b = rt.pts[n], t = (s - rt.at[lo]) / (rt.at[lo + 1] - rt.at[lo] || 1);
  out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.yaw = rt.yaw[lo] + turnOf(rt.yaw[lo], rt.yaw[n]) * t;
  return out;
}
/** (RB43) A WAY TO DRIVE that isn't a loop: through these corners, each rounded off, from the first place to the last. `at`: metres along it (real ones); `bend`: how sharp the turn is at each place (1 = a right angle); `yaw`: the way a car faces there */
export interface Line { pts: [number, number][]; at: number[]; yaw: number[]; bend: number[]; len: number }
export function lineOf(corners: [number, number][], round = 3.2): Line {
  const C = corners.filter((c, i) => !i || Math.hypot(c[0] - corners[i - 1][0], c[1] - corners[i - 1][1]) > 0.05), pts: [number, number][] = [C[0]], bend = [0];
  for (let i = 1; i < C.length - 1; i++) { const p = C[i - 1], c = C[i], q = C[i + 1], ax = p[0] - c[0], az = p[1] - c[1], al = Math.hypot(ax, az), bx = q[0] - c[0], bz = q[1] - c[1], bl = Math.hypot(bx, bz), r = Math.min(round, al * (i === 1 ? 0.95 : 0.5), bl * (i === C.length - 2 ? 0.95 : 0.5));
    const turn = Math.PI - Math.acos(Math.max(-1, Math.min(1, (ax * bx + az * bz) / (al * bl)))); if (turn < 0.02) { pts.push(c); bend.push(0); continue; }
    const a = [c[0] + (ax / al) * r, c[1] + (az / al) * r], b = [c[0] + (bx / bl) * r, c[1] + (bz / bl) * r], sharp = Math.min(1, (turn / (Math.PI / 2)) * Math.min(1, 3.2 / Math.max(0.8, r)));
    for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); bend.push(sharp); } }
  if (C.length > 1) { pts.push(C[C.length - 1]); bend.push(0); }
  for (let i = pts.length - 1; i > 0; i--) if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) < 0.02) { pts.splice(i, 1); bend.splice(i, 1); }
  const at = [0], dir: number[] = [], yaw: number[] = []; for (let i = 1; i < pts.length; i++) { at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); dir.push(Math.atan2(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
  for (let i = 0; i < pts.length; i++) { const d0 = dir[Math.max(0, i - 1)] ?? 0, d1 = dir[Math.min(dir.length - 1, i)] ?? 0; yaw.push(d0 + turnOf(d0, d1) / 2); }
  return { pts, at, yaw, bend, len: at[at.length - 1] };
}
export function onLine(l: Line, s: number, out: CarAt): CarAt { const n = l.pts.length; if (n < 2) { out.x = l.pts[0][0]; out.z = l.pts[0][1]; return out; } s = Math.max(0, Math.min(l.len, s)); let k = 1; while (k < n - 1 && l.at[k] < s) k++; const a = l.pts[k - 1], b = l.pts[k], t = (s - l.at[k - 1]) / (l.at[k] - l.at[k - 1] || 1); out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.yaw = l.yaw[k - 1] + turnOf(l.yaw[k - 1], l.yaw[k]) * t; return out; }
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
/** the kinds (the old game's chunky toy cars): 0 a hatchback, 1 a taxi (always yellow), 2 a van, 3 a pickup; (RB40) 4 an estate, 5 a saloon */
ROUTES.forEach((rt, route) => { for (let k = 0; k < rt.cars; k++) { const n = FLEET.length, kind = [0, 2, 5, 1, 3, 4, 1][n % 7]; FLEET.push({ route, off: ((k + rt.phase) / rt.cars) * rt.len, colour: kind === 1 ? 2 : [0, 1, 3, 4, 5][n % 5], kind }); } });
export const CAR_COUNT = FLEET.length;
/** a police car as the traffic sees it: `lit` = lights and siren on; `side`: how far out of its lane it is (m, + to its right) */
export interface PoliceAt extends CarAt { lit?: boolean; side?: number }
export interface CarAt { /** (RB41) its brake lights are on */ brake?: boolean; x: number; z: number; yaw: number; colour: number; kind?: number }

/** Where car `i` is at this tick (written into `out`), if it has never had to stop. */
export function carAt(i: number, tick: number, out: CarAt): CarAt { return carAfter(i, tick / 60, out); }
/** Where car `i` is after this many seconds of driving. */
export function carAfter(i: number, secs: number, out: CarAt): CarAt {
  const c = FLEET[i], rt = ROUTES[c.route];
  along(rt, c.off + secs * CARS.speed, out); out.colour = c.colour; out.kind = c.kind;
  return out;
}
// ---- BRAKING (RB18, Blake: "Cars should always stop for pedestrians"). A car has its own clock, as a pedestrian has:
// it falls behind the match's clock by the time the car has spent slowing and stopped. The HOST decides when a car
// must stop (a pedestrian on the road ahead of it, or a stopped car ahead on the same loop) and tells everyone when
// that changes; every machine then eases the car to a stop and away again in the same way.
// Players are not braked for (his call): run out in front of one and you're still thrown.
export const BRAKE = { /** seconds to stop, or to get going */ time: 0.45, /** (RB43) how long each kind takes to get going again, against that: hatchback, taxi, van, pickup, estate, saloon */ pull: [1, 0.75, 1.9, 1.35, 1.6, 1.1], /** (RB43) easing off: how much of its speed it keeps while something is still a little way ahead, and how near (m along its own road, from its nose) is too near for that */ slow: 0.45, near: 2.6, /** how far ahead of its nose it looks, and how far either side of its middle */ ahead: 6.5, side: 1.45, /** it also looks at where a pedestrian will be in this many ticks */ soon: 40, /** the room it leaves behind a stopped car on its loop */ gap: 3.2, /** (RB40) how far along its own road it looks for other cars; how long two of them glare at each other */ look: 5.6, patience: 4, /** ... and the shortest stop (s) */ dwell: 0.7, /** (RB41) how long it waits for a wardrobe to get out of the way (s) */ fedUp: 6 };
export class Traffic {
  /** seconds each car is behind the clock; its speed now (0..1); whether it may go; the tick these are true at */
  readonly behind = new Float32Array(CAR_COUNT);
  readonly v = new Float32Array(CAR_COUNT).fill(1);
  readonly go = new Uint8Array(CAR_COUNT).fill(1);
  tick = 0;
  /** (RB43, the host) why each car isn't free to go: 0 it is, 1 a red light, 2 a queue, 3 somebody on the road, 4 giving way to another car, 5 something lying in the lane */
  readonly why = new Uint8Array(CAR_COUNT);
  /** the cars whose `go` changed since the host last told everyone */
  news: number[] = [];
/** (RB43.3) the cars that aren't moving, and where they are */
  standing(tick: number): [number, number][] { const l: [number, number][] = [], o: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 }; for (let i = 0; i < CAR_COUNT; i++) if (this.v[i] < 0.1) { this.at(i, tick, o); l.push([o.x, o.z]); } return l; }
  at(i: number, tick: number, out: CarAt): CarAt { return carAfter(i, tick / 60 - this.behind[i] - (1 - this.v[i]) * Math.max(0, tick - this.tick) / 60, out); }
  /** (RB40) where car `i` will be in this many seconds if it keeps on as it is: round its corners, and slower there */
  soon(i: number, tick: number, secs: number, out: CarAt): CarAt { const f = FLEET[i]; return along(ROUTES[f.route], f.off + (tick / 60 - this.behind[i] + secs * this.v[i]) * CARS.speed, out); }
  /** one tick: every car eases toward stopped or toward its speed, and falls behind by what it didn't drive */
  step(tick: number) {
    const dv = 1 / 60 / BRAKE.time;
    for (let i = 0; i < CAR_COUNT; i++) {
      const want = this.go[i] === 2 ? BRAKE.slow : this.go[i] ? 1 : 0, v = this.v[i];
      this.v[i] = want > v ? Math.min(want, v + dv / BRAKE.pull[FLEET[i].kind]) : Math.max(want, v - dv);
      this.behind[i] += (1 - this.v[i]) / 60;
    }
    this.tick = tick;
  }
  /** (the host) may this car go, given where the pedestrians are now and will be in a moment? `px`, `pz`: now then soon, for each. */
  decide(tick: number, px: Float32Array, pz: Float32Array, n: number, onRoad: (x: number, z: number) => boolean, police: readonly PoliceAt[] = [], /** (RB41) things left lying in the road, and trolleys: [x, z, how big round] */ junk: readonly (readonly [number, number, number])[] = [], /** (RB43.1) who is standing waiting for a car to go: it may pass close by them, or the two of them wait for each other till somebody dies */ polite?: Uint8Array) {
    // (RB27.1: where every car is, worked out once: it was done again for every PAIR of cars, most of what the host's whole step cost)
    for (let i = 0; i < CAR_COUNT; i++) { this.at(i, tick, NOW[i]); this.stood[i] = this.v[i] < 0.02 ? this.stood[i] + 1 : 0; }
    for (let i = 0; i < CAR_COUNT; i++) {
      const here = NOW[i];
      let go = redAhead(here.x,here.z,here.yaw,tick) ? 0 : 1, why = go ? 0 : 1;
      // Routes overlap on the ring and roundabout. Queue behind a slower
      // vehicle even when it came from a different avenue.
      const fx0=Math.sin(here.yaw),fz0=Math.cos(here.yaw);
      for(let j=0;go && j<CAR_COUNT;j++){
        if(i===j || FLEET[i].route===FLEET[j].route) continue;
        const other=NOW[j],dx=other.x-here.x,dz=other.z-here.z;
        const ahead=dx*fx0+dz*fz0;
        if(ahead>.1 && ahead<6.8 && Math.abs(dx*fz0-dz*fx0)<1.85 && Math.cos(other.yaw-here.yaw)>.75) { go=0; why=2; }
      }
      // (RB43) PEOPLE: along the road it is really going to drive, round its corner and all. It used to look straight ahead of its nose, twice: half way round a corner that is the crossing it is turning AWAY from, and in 43 corners
      // out of a hundred it stood still in the middle of the turn for somebody it was never going to meet. Somebody a little way off: it eases off. Near: it stops
      if (go) { const me = FLEET[i], rt = ROUTES[me.route], s = me.off + (tick / 60 - this.behind[i]) * CARS.speed, far = CARS.halfLen + BRAKE.ahead; let near = 99;
        for (let k = 0; k < n * 2; k++) { const ex = px[k] - here.x, ez = pz[k] - here.z; if (ex * ex + ez * ez > (far + 1.5) ** 2 || !onRoad(px[k], pz[k])) continue;
          const calm = !!polite && !!polite[k >> 1], by = calm ? 0.1 : 0.3, reach = calm ? CARS.halfW + 0.2 : BRAKE.side - 0.1;
          // (somebody right beside it or squeezing past its tail: it doesn't pull away into them)
          const al = ex * fx0 + ez * fz0, ac = Math.abs(ex * fz0 - ez * fx0); if (al > -CARS.halfLen - 0.3 && al < CARS.halfLen && ac < CARS.halfW + by) { near = 0; break; }
          for (let d = 1; d <= BRAKE.ahead + 0.01; d += 1) { if (d >= near) break; const c = along(rt, s + d, TMP_CAR), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), dx = px[k] - c.x, dz = pz[k] - c.z, a = dx * fx + dz * fz; if (a > -0.4 && a < CARS.halfLen + 0.5 && Math.abs(dx * fz - dz * fx) < reach) near = d; }
        }
        if (near < BRAKE.near) { go = 0; why = 3; } else if (near < 90) { go = 2; why = 3; } }
      // a car stopped or slowing just ahead on the same loop
      if (go) { const me = FLEET[i], rt = ROUTES[me.route], s = me.off + (tick / 60 - this.behind[i]) * CARS.speed;
        for (let j = 0; j < CAR_COUNT && go; j++) { if (j === i || FLEET[j].route !== me.route || this.v[j] > 0.95) continue; let gap = (FLEET[j].off + (tick / 60 - this.behind[j]) * CARS.speed - s) % rt.len; if (gap < 0) gap += rt.len; if (gap < CARS.halfLen * 2 + BRAKE.gap) { go = 0; why = 2; } } }
      // (RB43) lights and a siren coming the other way, out on OUR side of the road round something: stop well short, and leave it room to get back in
      if (go) for (const c of police) { if (!c.lit || (c.side ?? 0) > -0.5) continue; const dx = c.x - here.x, dz = c.z - here.z, al = dx * fx0 + dz * fz0; if (al > 0 && al < 24 && Math.abs(dx * fz0 - dz * fx0) < 2.6 && Math.cos(c.yaw - here.yaw) < -0.5) { go = 0; why = 4; } }
      if (go && !this.clearAhead(i, tick, police)) { go = 0; why = 4; }
      // (RB41) something lying in the lane: it stops, hoots, thinks about it, and then goes over it at a crawl's notice, as you would. One lost wardrobe can't stop a city
      if (go && tick >= this.fedUp[i]) { let hit = false; if (junk.length) { const me = FLEET[i], rt = ROUTES[me.route], s = me.off + (tick / 60 - this.behind[i]) * CARS.speed; for (const [x, z, r] of junk) { if (hit || (x - here.x) ** 2 + (z - here.z) ** 2 > 90) continue; for (const d of [1.5, 3, 4.5]) { const c = along(rt, s + d, TMP_CAR), dx = x - c.x, dz = z - c.z, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), a = dx * fx + dz * fz; if (a > 0 && a < CARS.halfLen + r + 0.6 && Math.abs(dx * fz - dz * fx) < CARS.halfW + r) { hit = true; break; } } } }
        if (hit) { go = 0; why = 5; this.wait[i]++; if (this.wait[i] === 100 || this.wait[i] === 260) this.hoots.push(i); if (this.wait[i] > BRAKE.fedUp * 60) { this.wait[i] = 0; this.fedUp[i] = tick + 240; go = 1; } } else this.wait[i] = 0; }
      // (RB40) once it has stopped it stays stopped for a moment, and wants a little more room before it goes: following something slow, a car twitched between the two several times a second
      if (go && !this.go[i] && tick - this.since[i] < BRAKE.dwell * 60) go = 0;
      if (go === 1 && this.go[i] === 2 && tick - this.since[i] < 20) go = 2;
      if (why) this.why[i] = why; else if (go) this.why[i] = 0;
      if (go !== this.go[i]) { this.since[i] = tick; this.go[i] = go; this.news.push(i); }
    }
  }
  /** (the host) how many ticks each car has been standing */
  readonly stood = new Int32Array(CAR_COUNT); private readonly wait = new Int32Array(CAR_COUNT); private readonly fedUp = new Int32Array(CAR_COUNT); /** (RB41) cars that have just leant on the horn */ hoots: number[] = []; private readonly since = new Int32Array(CAR_COUNT).fill(-999);
  /** (RB40) GIVING WAY. Is the next bit of this car's own loop free of other cars? Loops share corners and cross on the square, and cars used to drive through each other there.
   *  Two looks, along the road it is really going to take: is somebody's car standing in it; and will somebody be in it when this car is? If both are coming, the one already moving faster goes first, or the lower number: always
   *  the same answer from both sides, so they can't wait for each other. Two cars that HAVE stopped nose to nose for `BRAKE.patience` seconds: the lower number edges out. */
  private clearAhead(i: number, tick: number, police: readonly PoliceAt[]): boolean {
    const me = FLEET[i], rt = ROUTES[me.route], here = NOW[i], s = me.off + (tick / 60 - this.behind[i]) * CARS.speed, M = CAR_COUNT + police.length, look = BRAKE.look + (this.go[i] ? 0 : 1.6);
    for (let j = 0; j < M; j++) {
      if (j === i) continue; const o = j < CAR_COUNT ? NOW[j] : police[j - CAR_COUNT], dx = o.x - here.x, dz = o.z - here.z;
      if (dx * dx + dz * dz > 170 || carsTouch(here, o, 1) && dx * Math.sin(here.yaw) + dz * Math.cos(here.yaw) < 0) continue;
      const vj = j < CAR_COUNT ? this.v[j] : 1, first = j >= CAR_COUNT || (vj > this.v[i] + 0.05 ? true : vj < this.v[i] - 0.05 ? false : j < i);
      const waited = j < CAR_COUNT && this.stood[i] > BRAKE.patience * 60 && this.stood[j] > BRAKE.patience * 60 && i < j;
      for (let d = 0.8; d <= look; d += 0.8) {
        along(rt, s + d, TMP_CAR);
        if (!waited && carsTouch(TMP_CAR, o, 1.12)) return false;
        if (first && vj > 0.05) { if (j < CAR_COUNT) { const f = FLEET[j]; along(ROUTES[f.route], f.off + (tick / 60 - this.behind[j]) * CARS.speed + d * vj, TMP_TWO); } else { TMP_TWO.x = o.x + Math.sin(o.yaw) * d; TMP_TWO.z = o.z + Math.cos(o.yaw) * d; TMP_TWO.yaw = o.yaw; } if (carsTouch(TMP_CAR, TMP_TWO, 1.12)) return false; }
      }
    }
    return true;
  }
  /** what to tell everyone about these cars: [car, go, seconds behind, speed] */
  tell(ids: number[]): number[][] { return ids.map((i) => [i, this.go[i], Math.round(this.behind[i] * 1000) / 1000, Math.round(this.v[i] * 100) / 100]); }
  /** (a player's machine) the host's word on some cars */
  hear(list: number[][]) { for (const [i, go, behind, v] of list) if (i >= 0 && i < CAR_COUNT) { this.go[i] = go; this.behind[i] = behind; this.v[i] = v; } }
}
/** (the host) where every car is this tick, as `decide` last worked it out */
export const NOW: CarAt[] = Array.from({ length: CAR_COUNT }, () => ({ x: 0, z: 0, yaw: 0, colour: 0 }));
const TMP_CAR: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 }, TMP_TWO: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 };
/** do two cars stand in the same place? (`k`: how much bigger than they are to count them) */
export function carsTouch(a: CarAt, b: CarAt, k = 1): boolean {
  const L = CARS.halfLen * k, W = CARS.halfW * k, dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 4 * (L * L + W * W)) return false;
  const as = Math.sin(a.yaw), ac = Math.cos(a.yaw), bs = Math.sin(b.yaw), bc = Math.cos(b.yaw), c = Math.abs(as * bs + ac * bc), n = Math.abs(as * bc - ac * bs), far = L + L * c + W * n, wide = W + L * n + W * c;
  return Math.abs(dx * as + dz * ac) < far && Math.abs(dx * ac - dz * as) < wide && Math.abs(dx * bs + dz * bc) < far && Math.abs(dx * bc - dz * bs) < wide;
}
// ---- THE POLICE CARS' BEATS (RB16): each patrols one loop like the traffic does, so on patrol it costs nothing to send.
const BEATS: Route[] = [];
{ const L = CARS.lane, S = 72, X = 126 + L;
  loop([[S - L, S - L], [S - L, -S + L], [-S + L, -S + L], [-S + L, S - L]], 1, 0.33, 3.2, BEATS);
  loop([[X, -X], [X, X], [-X, X], [-X, -X]], 1, 0.36, 3.2, BEATS); }
export const beatLen = (i: number): number => BEATS[i % BEATS.length].len;
/** where police car `i` is, `s` metres round its beat */
export function beatAt(i: number, s: number, out: CarAt): CarAt {
  const rt = BEATS[i % BEATS.length];
  return along(rt, s, out);
}
/** how far round its beat the nearest point to (x, z) is, and where that is */
export function beatNear(i: number, x: number, z: number): { s: number; x: number; z: number } {
  const rt = BEATS[i % BEATS.length];
  let best = 0, bd = Infinity;
  for (let k = 0; k < rt.pts.length; k++) { const d = (rt.pts[k][0] - x) ** 2 + (rt.pts[k][1] - z) ** 2; if (d < bd) { bd = d; best = k; } }
  return { s: rt.at[best], x: rt.pts[best][0], z: rt.pts[best][1] };
}
/** (RB43) the nearest place on a beat that is on a straight, for a car to join it */
export function beatJoin(i: number, x: number, z: number): { s: number; x: number; z: number; yaw: number } { const near = beatNear(i, x, z), o: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 }; for (let d = 0; d < 24; d += 2) { beatAt(i, near.s + d, o); const a = beatAt(i, near.s + d + 4, { ...o }); if (Math.abs(turnOf(o.yaw, a.yaw)) < 0.01 && Math.min(Math.abs(Math.sin(o.yaw)), Math.abs(Math.cos(o.yaw))) < 0.01) return { s: near.s + d, x: o.x, z: o.z, yaw: o.yaw }; } beatAt(i, near.s, o); return { s: near.s, x: o.x, z: o.z, yaw: o.yaw }; }
export const beatRoutes = (): [number, number][][] => BEATS.map((r) => r.pts);
/** every point of every loop (the tests check they are all on tarmac) */
export const carRoutes = (): [number, number][][] => ROUTES.map((r) => r.pts);
