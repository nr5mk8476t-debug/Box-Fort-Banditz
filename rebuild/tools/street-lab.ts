// RB40: THE STREET LAB. The traffic, the police cars on their beats and the pedestrians for so many minutes, with nobody playing, counting what a person would call wrong:
// two cars in one place, a car with a corner off the tarmac, a car (or a whole queue) that never moves again, pedestrians inside each other or spinning on the spot.
//   BFB_MAP=city BFB_SQUARE=1 npx tsx tools/street-lab.ts [minutes]
import { Traffic, carsTouch, CAR_COUNT, CARS, BRAKE, type CarAt } from "../src/sim/cars.js"; import { Crowd, CROWD_COUNT, type WalkerAt } from "../src/sim/crowd.js"; import { onRoad } from "../src/sim/city.js";
const boxes = (a: CarAt, b: CarAt) => carsTouch(a, b, 0.94); // (a shade smaller than drawn: a scraped mirror is not a crash)
export function street(minutes: number) {
  const T = new Traffic(), C = new Crowd(), px = new Float32Array(CROWD_COUNT * 2), pz = new Float32Array(CROWD_COUNT * 2), w: WalkerAt = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 }, at: CarAt[] = Array.from({ length: CAR_COUNT + 2 }, () => ({ x: 0, z: 0, yaw: 0, colour: 0 }));
  const people = Array.from({ length: CROWD_COUNT }, () => ({ x: 0, z: 0, yaw: 0, speed: 0 })), still = new Int32Array(CAR_COUNT); let leaned = 0, crash = 0, off = 0, longest = 0, moving = 0, n = 0, inside = 0, both = 0, hitPed = 0, near = 0; const crashes = new Map<string, number>(), pairs = new Map<string, number>(), where: string[] = [];
  let drove = 0;
  for (let t = 1; t <= minutes * 3600; t++) {
    for (let i = 0; i < CROWD_COUNT; i++) { C.at(i, t, w); px[i * 2] = w.x; pz[i * 2] = w.z; people[i].x = w.x; people[i].z = w.z; people[i].speed = w.speed; C.at(i, t + BRAKE.soon, w); px[i * 2 + 1] = w.x; pz[i * 2 + 1] = w.z; }
    T.decide(t, px, pz, CROWD_COUNT, onRoad); T.step(t);
    for (let i = 0; i < CAR_COUNT; i++) { still[i] = T.v[i] < 0.02 ? still[i] + 1 : 0; longest = Math.max(longest, still[i]); drove += T.v[i]; }
    if (t % 6) continue; n++;
    for (let i = 0; i < CAR_COUNT; i++) { T.at(i, t, at[i]); if (T.v[i] > 0.02) moving++; const c = at[i], fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); for (const a of [-1, 1]) for (const b of [-1, 1]) if (!onRoad(c.x + fx * CARS.halfLen * a + fz * CARS.halfW * b, c.z + fz * CARS.halfLen * a - fx * CARS.halfW * b)) { off++; if (where.length < 4) where.push(`${c.x.toFixed(0)},${c.z.toFixed(0)}`); }
      for (let k = 0; k < CROWD_COUNT; k++) { const dx = people[k].x - c.x, dz = people[k].z - c.z; if (Math.abs(dx * fx + dz * fz) < CARS.halfLen && Math.abs(dx * fz - dz * fx) < CARS.halfW) { if (T.v[i] > 0.25) hitPed++; else leaned++; } } }
    for (let i = 0; i < CAR_COUNT; i++) for (let j = 0; j < i; j++) if (boxes(at[i], at[j])) { crash++; const k = `${j}+${i} @${Math.round(at[i].x / 4) * 4},${Math.round(at[i].z / 4) * 4}`; crashes.set(k, (crashes.get(k) ?? 0) + 1); }
    for (let i = 0; i < CROWD_COUNT; i++) for (let j = 0; j < i; j++) { const d = Math.hypot(people[i].x - people[j].x, people[i].z - people[j].z); if (d < 0.45) { inside++; if (!people[i].speed && !people[j].speed) { both++; const k = `${j}+${i} @${people[i].x.toFixed(0)},${people[i].z.toFixed(0)}`; pairs.set(k, (pairs.get(k) ?? 0) + 1); } } if (d < 0.7) near++; }
  }
  return { minutes, "two cars in one place (car-seconds)": crash / 10, "corners off the tarmac": off, "longest a car stood (s)": longest / 60, "share of the time cars move": +(moving / n / CAR_COUNT).toFixed(3), "average speed (m/s)": +(drove / (minutes * 3600) / CAR_COUNT * CARS.speed).toFixed(2), "a MOVING car on a pedestrian (car-seconds)": hitPed / 10, "a pedestrian walking through a stopped car": leaned / 10, "pedestrians inside each other (pair-seconds)": inside / 10, "... both standing still": both / 10, worst: [...crashes].sort((a, b) => b[1] - a[1]).slice(0, 12), stood: [...pairs].sort((a, b) => b[1] - a[1]).slice(0, 8), where };
}
if (process.argv[1]?.endsWith("street-lab.ts")) console.log(JSON.stringify(street(Number(process.argv[2] ?? 30)), null, 1));
