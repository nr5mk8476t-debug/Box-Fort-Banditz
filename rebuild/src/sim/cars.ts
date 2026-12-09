// TRAFFIC (RB9 stage 3, Blake: "start getting just some cars going around the roads, just a basic pathing"; a hit is "a
// cartoon splat: you're thrown, drop what you carry, and get up after a second or two... and after you get hit queue a
// fart noise as well").
//
// Basic on purpose. Every car drives one fixed loop at one steady speed, keeping RIGHT (as the old game's traffic
// did, as you SEE it) and going anticlockwise round the roundabout. Where a car is depends only on the match's tick, so every
// player sees the same car in the same place and nothing is sent. The host checks for people in the way.
// Known and accepted for now: cars don't brake, don't stop for each other where loops cross, and ignore loose loot.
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
  const out: [number, number][] = [];
  for (let a = from; a <= to + 1e-6; a += 7.5) out.push([Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r]);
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

/** Where car `i` is at this tick (written into `out`). */
export function carAt(i: number, tick: number, out: CarAt): CarAt {
  const c = FLEET[i], rt = ROUTES[c.route];
  let s = (c.off + (tick / 60) * CARS.speed) % rt.len;
  // (which stretch: a binary search of the distances)
  let lo = 0, hi = rt.pts.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (rt.at[m] <= s) lo = m; else hi = m - 1; }
  const a = rt.pts[lo], b = rt.pts[(lo + 1) % rt.pts.length], l = rt.at[lo + 1] - rt.at[lo] || 1, t = (s - rt.at[lo]) / l;
  out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); out.colour = c.colour; out.kind = c.kind;
  return out;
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
