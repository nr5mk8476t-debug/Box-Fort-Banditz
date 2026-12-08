// Where to stand for the city's pictures (tests/rb-city-shots.mjs): an archway, a walk-through ground floor, a
// tucked-away yard and a squeeze-through gap, found in the plan so the pictures survive a change to it.
import { buildCity, OPEN, type Pt } from "../src/sim/city.ts";
const plan = buildCity();
const mid = (p: Pt[]) => { let x = 0, z = 0; for (const c of p) { x += c[0]; z += c[1]; } return [x / p.length, z / p.length]; };
/** stand at one end of a gap looking along it */
const along = (p: Pt[]) => {
  const xs = p.map((c) => c[0]), zs = p.map((c) => c[1]), w = Math.max(...xs) - Math.min(...xs), d = Math.max(...zs) - Math.min(...zs), [cx, cz] = mid(p);
  return w > d ? { x: Math.min(...xs) - 3, z: cz, yaw: Math.PI / 2 } : { x: cx, z: Math.min(...zs) - 3, yaw: 0 };
};
const by = (a: { cx: number; cz: number }, b: { cx: number; cz: number }) => Math.hypot(a.cx, a.cz) - Math.hypot(b.cx, b.cz);
const arch = plan.arches.map((a) => ({ a, c: mid(a.poly) })).sort((p, q) => Math.hypot(...p.c) - Math.hypot(...q.c))[0];
const arcade = plan.plots.filter((p) => p.kind === "arcade").sort(by)[0];
const yard = plan.plots.filter((p) => OPEN.has(p.kind) && p.kind !== "arcade").sort(by)[0];
const court = plan.plots.find((p) => p.kind === "court")!, alley = plan.alleys.map((a) => ({ a, c: mid(a.poly) })).sort((p, q) => Math.hypot(...p.c) - Math.hypot(...q.c))[0];
console.log(JSON.stringify({ court: { x: court.cx, z: court.cz }, alley: along(alley.a.poly), arch: along(arch.a.poly), arcade: { x: arcade.cx, z: arcade.cz, yaw: Math.atan2(-arcade.cx, -arcade.cz) + Math.PI }, yard: { x: yard.cx, z: yard.cz, yaw: Math.atan2(-yard.cx, -yard.cz) } }));
