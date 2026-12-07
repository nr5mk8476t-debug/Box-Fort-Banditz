// TRASHINGTON 350: the plan of the whole city, as DATA (RB6, Blake 2026-12-07). Not yet the map the game loads: this
// is the layout to measure, look at and agree before any of it is built (as the shops' plans were).
//
// Blake's brief: a 350 m map. The four box forts in the middle, round a roundabout that is clearly the heart of the
// map, each with room to grow, and a market of four stalls (BUY, SELL, CRAFT, SCRAP). Loot gets better the further out
// you go: low, then mid, then high. A major landmark in each corner (the museum, the bank, the casino, the luxury
// hotel): the top-tier heists. Alleys, back lanes and shortcuts everywhere, for chases and a dense feel.
//
//   x to the east, z to the north, metres, the roundabout's centre at (0, 0).
//   Four quarters (NE, NW, SE, SW), each the mirror of the others: three rings of blocks out from the middle.
//   In each quarter: a LOW shop in the inner block, a MID shop in the middle block, a HIGH shop beside the corner,
//   and the LANDMARK in the corner block. The other blocks are housing and shut shops with alleys through them.

export const CITY = {
  half: 175,
  /** the roundabout, out from its centre: the market plaza, the ring the forts sit in, the kerb, the road's outer edge, the pavement */
  plaza: 12, fortsIn: 14, fortsOut: 33, kerb: 35, roadOut: 44, pavement: 47,
  /** the two avenues (N-S and E-W through the middle): half the width of road plus pavements */
  avenue: 8,
  /** the two ring streets (square loops), at this distance from the middle; half their width */
  ring: [72, 126] as const, street: 6,
  /** alleys through every block, and the back lane round the edge inside the boundary wall */
  alley: 3.2, edgeLane: 3,
};
/** the three rings of blocks, as spans along each axis (from the middle outward) */
const SPAN: [number, number][] = [[CITY.avenue, CITY.ring[0] - CITY.street], [CITY.ring[0] + CITY.street, CITY.ring[1] - CITY.street], [CITY.ring[1] + CITY.street, CITY.half - CITY.edgeLane]];

export type Tier = "low" | "mid" | "high";
export interface Rect { x0: number; z0: number; x1: number; z1: number }
export interface Plot extends Rect { id: string; name: string; kind: "shop" | "landmark" | "filler"; tier?: Tier; quarter: string;
  /** where its front door is (on the street it faces) */
  door: { x: number; z: number };
  /** storeys (a filler block is 2 to 4; a landmark is tall) */
  floors: number }
export interface Fort { slot: number; x: number; z: number; r: number; gate: { x: number; z: number } }
export interface Stall { id: "buy" | "sell" | "craft" | "scrap"; name: string; x: number; z: number }

const QUARTERS: { id: string; sx: number; sz: number }[] = [{ id: "NE", sx: 1, sz: 1 }, { id: "NW", sx: -1, sz: 1 }, { id: "SE", sx: 1, sz: -1 }, { id: "SW", sx: -1, sz: -1 }];
/** Blake's twelve shops (docs/rebuild/shops-plan.md), one of each tier to a quarter; and his four landmarks */
const SHOPS: Record<Tier, [string, string, number, number][]> = {
  // id, name, and the floor its plan needs (m)
  low: [["screwloose", "SCREW LOOSE HARDWARE", 16, 14], ["plugpray", "PLUG & PRAY REPAIRS", 12, 16], ["wheelie", "WHEELIE DODGY CYCLES", 14, 18], ["rocker", "OFF YOUR ROCKER", 18, 16]],
  mid: [["spinsin", "SPIN & SIN LAUNDRETTE", 16, 18], ["bass", "BASS & DISORDER", 18, 16], ["boardsilly", "BOARD SILLY", 16, 16], ["bolt", "BOLT FROM THE BLUE", 20, 18]],
  high: [["tickedoff", "TICKED OFF", 14, 18], ["carat", "CARAT & RUN", 18, 18], ["sofa", "SOFA SO GOOD", 22, 18], ["richsounds", "RICH SOUNDS, POOR DECISIONS", 20, 18]],
};
/** the floor each shop's plan needs, by id (the plan's tests check every plot against it) */
export const SHOP_FLOOR: Record<string, [number, number]> = Object.fromEntries(Object.values(SHOPS).flat().map(([id, , w, d]) => [id, [w, d]]));
/** (working names: Blake will name them) */
const LANDMARKS: [string, string][] = [["museum", "THE MUSEUM"], ["bank", "THE BANK"], ["casino", "THE CASINO"], ["hotel", "THE LUXURY HOTEL"]];

const rect = (ax: number, az: number, bx: number, bz: number): Rect => ({ x0: Math.min(ax, bx), z0: Math.min(az, bz), x1: Math.max(ax, bx), z1: Math.max(az, bz) });

export interface CityPlan { plots: Plot[]; forts: Fort[]; stalls: Stall[]; alleys: Rect[] }

export function buildCity(): CityPlan {
  const plots: Plot[] = [], alleys: Rect[] = [];
  QUARTERS.forEach((q, qi) => {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      // block (i, j): i rings out along x, j rings out along z (in this quarter's own directions)
      const [u0, u1] = SPAN[i], [v0, v1] = SPAN[j];
      const place = (a0: number, b0: number, a1: number, b1: number) => rect(q.sx * a0, q.sz * b0, q.sx * a1, q.sz * b1);
      const at = (u: number, v: number) => ({ x: q.sx * u, z: q.sz * v });
      if (i === 2 && j === 2) { // the corner: the landmark, the whole block, its doors facing the middle
        const [id, name] = LANDMARKS[qi];
        plots.push({ ...place(u0, v0, u1, v1), id, name, kind: "landmark", quarter: q.id, door: at(u0 - 1, (v0 + v1) / 2), floors: 6 });
        continue;
      }
      // every other block: an alley cross through it (off-centre, so no two blocks line up into one long sight line)
      // (the same rule along both axes and in every quarter, so the four quarters are true mirror images: a fair map)
      const off = (a: number, b: number) => 0.44 + 0.14 * ((a + 2 * b) % 2);
      const ax = u0 + (u1 - u0) * off(i, j), az = v0 + (v1 - v0) * off(j, i), h = CITY.alley / 2;
      const tier: Tier | null = i === 0 && j === 0 ? "low" : i === 1 && j === 1 ? "mid" : (qi % 2 === 0 ? i === 2 && j === 1 : i === 1 && j === 2) ? "high" : null;
      let lots: [number, number, number, number][];
      if (tier) {
        // a shop's block has ONE alley, across the way out from the middle: the shop gets a whole half (room for the
        // biggest floorplan and a yard); the other half is housing, and the alley is the shop's back lane
        const k = 0.55;
        if (i >= j) { const c = u0 + (u1 - u0) * k; alleys.push(place(c - h, v0, c + h, v1)); lots = [[u0, v0, c - h, v1], [c + h, v0, u1, v1]]; }
        else { const c = v0 + (v1 - v0) * k; alleys.push(place(u0, c - h, u1, c + h)); lots = [[u0, v0, u1, c - h], [u0, c + h, u1, v1]]; }
      } else {
        alleys.push(place(ax - h, v0, ax + h, v1), place(u0, az - h, u1, az + h));
        lots = [[u0, v0, ax - h, az - h], [ax + h, v0, u1, az - h], [u0, az + h, ax - h, v1], [ax + h, az + h, u1, v1]];
      }
      // (the inner block's inner lot is cut back clear of the roundabout's pavement)
      if (i === 0 && j === 0) { lots[0][0] = Math.max(lots[0][0], 34); lots[0][1] = Math.max(lots[0][1], 34); }
      // the shop takes the lot nearest the middle of the map that its floorplan fits (with a little to spare)
      let shopLot = -1;
      if (tier) {
        const [, , w, d] = SHOPS[tier][qi], fits = (l: number[]) => { const a = l[2] - l[0], b = l[3] - l[1]; return (a >= w + 1 && b >= d + 1) || (a >= d + 1 && b >= w + 1); };
        const mid = (l: number[]) => Math.hypot((l[0] + l[2]) / 2, (l[1] + l[3]) / 2);
        lots.forEach((l, k) => { if (fits(l) && (shopLot < 0 || mid(l) < mid(lots[shopLot]))) shopLot = k; });
        if (shopLot < 0) throw new Error(`no lot in block ${i},${j} fits ${SHOPS[tier][qi][1]}`);
      }
      lots.forEach(([a0, b0, a1, b1], k) => {
        if (a1 - a0 < 6 || b1 - b0 < 6) return;
        if (tier && k === shopLot) {
          const [id, name] = SHOPS[tier][qi];
          // its front door: in the middle of whichever side is on a street, the one nearest the middle of the map
          const sides: { u: number; v: number }[] = [];
          if (a0 === u0) sides.push({ u: a0 - 1, v: (b0 + b1) / 2 });
          if (b0 === v0) sides.push({ u: (a0 + a1) / 2, v: b0 - 1 });
          if (a1 === u1) sides.push({ u: a1 + 1, v: (b0 + b1) / 2 });
          if (b1 === v1) sides.push({ u: (a0 + a1) / 2, v: b1 + 1 });
          sides.sort((p, q2) => Math.hypot(p.u, p.v) - Math.hypot(q2.u, q2.v));
          plots.push({ ...place(a0, b0, a1, b1), id, name, kind: "shop", tier, quarter: q.id, door: at(sides[0].u, sides[0].v), floors: tier === "high" ? 3 : 2 });
        } else plots.push({ ...place(a0, b0, a1, b1), id: `${q.id}-${i}${j}-${k}`, name: "", kind: "filler", quarter: q.id, door: at(a0, b0), floors: 2 + ((i * 3 + j * 5 + k + qi) % 3) });
      });
    }
  });
  // the four forts: one to a quarter of the roundabout's ring, its gate onto the market plaza
  const fr = (CITY.fortsIn + CITY.fortsOut) / 2, c = Math.SQRT1_2;
  const forts: Fort[] = QUARTERS.map((q, slot) => ({ slot, x: q.sx * fr * c, z: q.sz * fr * c, r: (CITY.fortsOut - CITY.fortsIn) / 2, gate: { x: q.sx * (CITY.plaza + 1) * c, z: q.sz * (CITY.plaza + 1) * c } }));
  // the market: four stalls round the plaza, each facing an avenue
  const sr = CITY.plaza - 4;
  const stalls: Stall[] = [{ id: "sell", name: "SELL", x: 0, z: sr }, { id: "buy", name: "BUY", x: sr, z: 0 }, { id: "craft", name: "CRAFT", x: 0, z: -sr }, { id: "scrap", name: "SCRAP", x: -sr, z: 0 }];
  return { plots, forts, stalls, alleys };
}

/** Is this point inside a building (or outside the city)? What the route and the checks treat as solid. */
export function blocked(plan: CityPlan, x: number, z: number): boolean {
  if (Math.abs(x) > CITY.half - 0.5 || Math.abs(z) > CITY.half - 0.5) return true;
  for (const p of plan.plots) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) return true;
  return false;
}

/** Shortest walking distance (m) from one point to many, round the buildings: a 1 m grid, 8 directions. */
export function routes(plan: CityPlan, from: { x: number; z: number }, to: { x: number; z: number }[]): number[] {
  const N = CITY.half * 2 + 1, idx = (x: number, z: number) => (Math.round(z) + CITY.half) * N + Math.round(x) + CITY.half;
  const solid = new Uint8Array(N * N), dist = new Float32Array(N * N).fill(Infinity);
  for (let z = -CITY.half; z <= CITY.half; z++) for (let x = -CITY.half; x <= CITY.half; x++) if (blocked(plan, x, z)) solid[idx(x, z)] = 1;
  // a simple bucketed Dijkstra (steps cost 1 or 1.414)
  const start = idx(from.x, from.z);
  dist[start] = 0;
  let frontier = [start];
  const buckets = new Map<number, number[]>();
  const push = (i: number, d: number) => { const b = Math.floor(d * 2); let l = buckets.get(b); if (!l) buckets.set(b, (l = [])); l.push(i); };
  push(start, 0);
  for (let b = 0; buckets.size; b++) {
    frontier = buckets.get(b) ?? [];
    if (!buckets.has(b)) continue;
    buckets.delete(b);
    for (let n = 0; n < frontier.length; n++) {
      const i = frontier[n], d = dist[i];
      if (Math.floor(d * 2) !== b) continue;
      const x = i % N, z = (i - x) / N;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const nx = x + dx, nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const j = nz * N + nx;
        if (solid[j] || (dx && dz && (solid[z * N + nx] || solid[nz * N + x]))) continue; // no cutting corners
        const nd = d + (dx && dz ? Math.SQRT2 : 1);
        if (nd < dist[j] - 1e-4) { dist[j] = nd; if (Math.floor(nd * 2) === b) frontier.push(j); else push(j, nd); }
      }
    }
  }
  return to.map((t) => dist[idx(t.x, t.z)]);
}
