// A7: what someone is standing on, for the sound of their feet and their belly. Worked out from the map's own plan
// (roads, the roundabout's rings, each shop's floor), with no drawing data and no table to keep in step.
import { SQUARE, SQ, LAWNS } from "./square.js";
import { MAP, PLACED, YARD } from "./scene.js";
import { CITY, onRoad } from "./city.js";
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
