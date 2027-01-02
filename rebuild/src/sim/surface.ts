// A7: what someone is standing on, for the sound of their feet and their belly. Worked out from the map's own plan
// (roads, the roundabout's rings, each shop's floor), with no drawing data and no table to keep in step.
import { SQUARE, SQ, LAWNS } from "./square.js";
import { MAP, PLACED, YARD } from "./scene.js";
import { CITY, onRoad, type Pt } from "./city.js"; import { CITY_PLAN } from "./scene.js"; import { FORT_SIZE, fortFrame } from "./forts.js"; import { PROPS } from "./square.js";
import { toPlan } from "./shops.js";

export type Surface = "concrete" | "asphalt" | "grass" | "dirt" | "gravel" | "timber" | "tiles" | "metal" | "carpet" | "cardboard";
export const SURFACES: Surface[] = ["concrete", "asphalt", "grass", "dirt", "gravel", "timber", "tiles", "metal", "carpet", "cardboard"];
/** shops with a soft floor */
const CARPET = new Set(["sofa", "handbags", "carat", "tickedoff"]);
/** shops with a boarded floor that the plan doesn't already say (`boards`) */
const TIMBER = new Set(["bowl", "boardsilly", "rocker"]);

/** (RB43) ... and one that rings underfoot, shed or not */
const TILED = new Set(["gilded", "suds", "snip", "crust"]);

/** the surface under (x, z); `y` = how high their feet are (an upper floor or a mezzanine is boards or steel) */
export function surfaceAt(x: number, z: number, y = 0): Surface {
  for (const s of PLACED) {
    const [u, v] = toPlan(s, x, z), p = s.plan;
    if (u < 0 || v < 0 || u > p.W || v > p.D) continue;
    if (p.cuts?.some((c) => u >= c.u && u <= c.u + c.w && v >= c.v && v <= c.v + c.d)) continue;
    if (p.yards?.some((c) => u >= c.u && u <= c.u + c.w && v >= c.v && v <= c.v + c.d)) return "gravel";
    if (y > 1.9) return p.shed ? (p.boards ? "timber" : "metal") : "timber";
    if (p.boards || TIMBER.has(p.id)) return "timber";
    if (CARPET.has(p.id)) return "carpet";
    if (TILED.has(p.id)) return "tiles";
    return p.shed ? "concrete" : "tiles";
  }
  if (MAP !== "city") return "concrete";
  const r = Math.hypot(x, z);
  if (SQUARE) { const ax = Math.abs(x), az = Math.abs(z); return ax < SQ.park[0] && az < SQ.park[1] ? ((ax > SQ.gap && az > SQ.band) || LAWNS.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) ? "grass" : "concrete") : onRoad(x, z) ? "asphalt" : "concrete"; }
  if (r < CITY.plaza) return "concrete";
  if (r < CITY.kerb) {
    // the four paths out from the market run along the axes; the forts sit in the quarters between them
    if (Math.min(Math.abs(x), Math.abs(z)) < 1.9) return "concrete";
    for (const f of YARD.forts) { const d = Math.hypot(x - f.x, z - f.z); if (d < 2.2) return "cardboard"; if (d < 9.5) return "dirt"; }
    return r > CITY.fortsOut ? "grass" : r < CITY.fortsIn ? "concrete" : "grass";
  }
  return onRoad(x, z) ? "asphalt" : "concrete";
}

/** (RB43.7) WHAT IT SOUNDS LIKE, which is more particular than what it slides like. `surfaceAt` is the rules' (how far a belly goes: both machines must agree on it, so it stays as it is); this one is only ever heard. It knows the city's own greens, allotments, playgrounds and yards, the landmarks' lawns, a fort's floor, and the leaves under the square's trees. `levels`: each fort's level */
export type Underfoot = Surface | "leaves";
const OPEN: Record<string, Surface> = { green: "grass", allotments: "dirt", playground: "gravel", yard: "dirt", court: "concrete", carpark: "asphalt", park: "grass" };
const FLOORS: Record<string, Surface> = { cheap: "tiles", grind: "tiles", bearly: "tiles", reel: "carpet" };
interface Lot { poly: readonly Pt[]; x0: number; x1: number; z0: number; z1: number; on: Surface }
let lots: Lot[] | null = null; const inside = (p: readonly Pt[], x: number, z: number) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const open = (): Lot[] => (lots ??= [...(CITY_PLAN?.plots ?? []), ...(CITY_PLAN?.grounds ?? [])].filter((p) => OPEN[p.kind]).map((p) => { const xs = p.poly.map((q) => q[0]), zs = p.poly.map((q) => q[1]); return { poly: p.poly, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), on: OPEN[p.kind] }; }));
/** how far from a tree in the square its leaves lie (m, times the tree's size) */ export const LEAVES = 2.1; const TREES = PROPS.filter((p) => p.kind === "tree"), SOFT = PROPS.filter((p) => p.kind === "bush" || p.kind === "bed");
export function underfoot(x: number, z: number, y = 0, levels: readonly number[] = []): Underfoot {
  const on = surfaceAt(x, z, y); if (MAP !== "city") return on; for (const s of PLACED) { const [u, v] = toPlan(s, x, z); if (u >= 0 && v >= 0 && u <= s.plan.W && v <= s.plan.D) return y < 1.9 && on !== "gravel" && FLOORS[s.plan.id] ? FLOORS[s.plan.id] : on; }
  if (y > 1) return on === "grass" ? "timber" : on; if (SQUARE) for (const t of TREES) if ((x - t.x) ** 2 + (z - t.z) ** 2 < (LEAVES * t.s) ** 2) return "leaves";
  for (let i = 0; i < YARD.forts.length; i++) { const f = YARD.forts[i], L = levels[i] ?? 1, [S, D] = FORT_SIZE[L] ?? [0, 0]; if (!S || Math.abs(x - f.x) > 16 || Math.abs(z - f.z) > 16) continue; const q = fortFrame(f), dx = x - f.x, dz = z - f.z, u = dx * q.rx + dz * q.rz, v = dx * q.fx + dz * q.fz; if (Math.abs(u) < S / 2 && Math.abs(v) < D / 2) return "timber"; }
  for (const l of open()) if (x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 && inside(l.poly, x, z)) return l.on; return on;
}
/** are they pushing through something with leaves on it? (The square's bushes and flower beds: nothing solid about them) */
export const inFoliage = (x: number, z: number): boolean => SQUARE && MAP === "city" && SOFT.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (0.85 * p.s) ** 2);
