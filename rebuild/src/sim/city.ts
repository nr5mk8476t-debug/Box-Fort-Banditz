import { FUTURE } from "./future.js";
import { NOOKS, SMALL_SHOPS, type Facing } from "./shops7.js";
/** how deep a small shop's lot is: its room, its walls, and a hand's breadth */
const nookDepth = (id: string): number => { const p = SMALL_SHOPS.find((q) => q.id === id)!; return p.D + 0.85; };
import { SQUARE, SQ, SQ_ROAD, SQ_OUT, CORNER, fortSpot } from "./square.js";
// TRASHINGTON 350: the plan of the whole city, as DATA (RB6, Blake 2026-12-07). Not yet the map the game loads: this
// is the layout to measure, look at and agree before any of it is built (as the shops' plans were).
//
// Blake's brief: a 350 m map. The four box forts in the middle, round a roundabout that is clearly the heart of the
// map, each with room to grow, and a market of four stalls (BUY, SELL, CRAFT, SCRAP). Loot gets better the further out
// you go: low, then mid, then high. A major landmark in each corner: the top-tier heists. Alleys, back lanes and
// shortcuts everywhere, for chases and a dense feel.
//
// His verdict on the first plan (a mirrored grid): "too boxy... too generated... too mirrored. We need a bit more life
// and a bit more unpredictability", and the empty grey lots near the middle should be "turned into something".
// v2 answered that with four districts on four different street patterns. His verdict: "that's too much angles...
// honestly I was happy with the other one, just add a little bit of irregular stuff, I just don't want every building
// to be square."
// So (v3, this file): v1's streets again (two straight avenues, two straight ring streets, the same in every
// quarter), and the irregularity is in the LOTS: alleys a few degrees off square and never in the same place twice,
// corners cut off, fronts set back, the odd wedge. Lots that aren't buildings are PLACES (a car park, allotments, a
// playground...) you can cut across. Fairness is measured (every fort's trips are compared) and tested.
//
// v4 (after he saw it built: "an empty street and a bit too big... overwhelmed by different sized buildings... tight
// alley ways, back accesses"): the same streets, half as wide; every lot a row of buildings 1 to 12 floors high, each
// with its own set-back; squeeze-through gaps, archways, walk-through ground floors; a few small yards.
//
//   x to the east, z to the north, metres, the roundabout's centre at (0, 0).
//   A quarter is described in its own (u, v): u out along x, v out along z, both positive away from the middle.

export const CITY = {
  half: 175,
  /** the roundabout, out from its centre: the market plaza, the ring the forts sit in, the kerb, the road's outer edge, the pavement */
  plaza: 12, fortsIn: 14, fortsOut: 33, kerb: 35, roadOut: 44, pavement: 46,
  /** the two avenues (N-S and E-W through the middle): half the width of road plus pavements */
  avenue: 8,
  /** the back lane round the edge, inside the boundary wall */
  edgeLane: 3,
  /** the landmark plot's size (m; each district's differs a little) */
  landmark: 44,
};

export type Tier = "low" | "mid" | "high";
export type Pt = [number, number];
/** what a lot is: a shop to rob, a landmark, somewhere people live or work (solid), or an open PLACE you can cross */
export type LotKind = "shop" | "landmark" | "terrace" | "flats" | "shut" | "garage" | "works" | "arcade" | "carpark" | "green" | "allotments" | "playground" | "yard" | "court" | "station" | "nook";
export const OPEN: ReadonlySet<LotKind> = new Set<LotKind>(["carpark", "green", "allotments", "playground", "yard", "court", "arcade"]);
export interface Plot { /** (RB38) a small shop's lot: which way its front looks */ face?: Facing;
  id: string; name: string; kind: LotKind; tier?: Tier; quarter: string;
  /** its outline (a convex shape, corners in order), its middle and its area (m2) */
  poly: Pt[]; cx: number; cz: number; area: number;
  /** its front door (shops and landmarks) */
  door: { x: number; z: number };
  floors: number;
  /** (a shop) its door faces east or west, towards the middle, not north or south */
  faceX?: boolean;
  /** the class of its part of town (by distance out): every building dresses as its class */
  cls: Tier;
}
/** a covered way: a building bridges the gap between two others from head height up */
export interface Arch { poly: Pt[]; floors: number; cls: Tier }
export interface Fort { slot: number; x: number; z: number; r: number; gate: { x: number; z: number } }
export interface Stall { id: "buy" | "sell" | "craft" | "scrap"; name: string; x: number; z: number }
/** a street as drawn: a straight band from a to b */
export interface Road { ax: number; az: number; bx: number; bz: number; w: number; name?: string }
export interface District { id: string; name: string; blurb: string; sx: number; sz: number }

/** Blake's twelve shops (docs/rebuild/shops-plan.md): id, name, and the floor its plan needs (m) */
const SHOPS: Record<Tier, [string, string, number, number][]> = {
  // (in district order: NE, NW, SE, SW. The four shops that are BUILT so far are in the south, because a built shop's
  //  door faces north for now: see BUILT below)
  low: [["wheelie", "WHEELIE DODGY CYCLES", 14, 18], ["rocker", "OFF YOUR ROCKER", 18, 16], ["screwloose", "SCREW LOOSE HARDWARE", 16, 14], ["plugpray", "PLUG & PRAY REPAIRS", 12, 16]],
  mid: [["bass", "BASS & DISORDER", 14, 16], ["boardsilly", "BOARD SILLY", 16, 16], ["spinsin", "SPIN & SIN LAUNDRETTE", 16, 18], ["bolt", "BOLT FROM THE BLUE", 28, 16]],
  high: [["carat", "CARAT & RUN", 18, 18], ["sofa", "SOFA SO GOOD", 22, 18], ["tickedoff", "TICKED OFF", 14, 18], ["richsounds", "RICH SOUNDS, POOR DECISIONS", 20, 18]],
};
/**
 * The shops with a finished floorplan (rebuild/src/sim/shops.ts). A plan is drawn with its door to the north and
 * can't be turned yet, so each of these gets a plot on the NORTH side of its block, sized to the plan, with the street
 * in front of it. The other eight are shells with their sign up until their plans are drawn.
 */
/**
 * RB11 (Blake: a bowling alley, a tattoo parlour "in the medium district", a sports store, a fancy bags store): four
 * more, ONE A QUARTER (district order: NE, NW, SE, SW), each on a block the first twelve don't use:
 *   ring   = the mid block beside Binbag Avenue, facing the first ring street;
 *   avenue = the mid block beside Trolley Road, facing it;
 *   fan    = the piece of the roundabout's block beside Binbag Avenue, facing the avenue (it faces EAST or WEST);
 *   band   = the outer band's side arm, facing the outer ring street (east or west too).
 */
const EXTRA: [Tier, string, string, number, number, "ring" | "avenue" | "fan" | "band"][] = [
  ["mid", "bowl", "BOWL MOVEMENT", 24, 22, "ring"],
  ["high", "handbags", "HANDBAGS AT DAWN", 18, 18, "band"],
  ["low", "ballsup", "BALLS UP SPORTS", 16, 16, "fan"],
  ["mid", "ink", "INKOMPETENT TATTOOS", 12, 16, "avenue"],
];
/**
 * RB12 (Blake: "Mid ring, on an avenue"): the police station. One only, in the north-west quarter's mid block beside
 * Binbag Avenue, its doors facing the avenue (east). The floor its plan needs: sim/station.ts.
 */
const STATION_AT = { quarter: 1, id: "police", name: "TRASHINGTON POLICE", w: 24, d: 22 };
/**
 * RB18 (Blake: "an addition to the building for an outside lumber yard"; "Big warehouse + yard"): RIVET HARDWARE, the
 * first shop that isn't one box. Its site is an L round the back of BELL DELI and LAST STOP VIDEO on the south
 * avenue's west side: the BAY on the avenue (where its front already stood), the HALL behind its two neighbours, and
 * the YARD along the first ring street. It takes the place of four ordinary buildings. The plan: sim/shops4.ts.
 * `x`, `z`: the inside of the plan's front corner (its door faces east); `split`: where its neighbours' lot ends.
 */
export const RIVET_AT = { id: "rivet", name: "RIVET HARDWARE", x: -8.5, z: -64.6, rect: { x0: -47.4, x1: -8, z0: -65, z1: -42.4 } }; // (RB19.1, Blake: "take up the whole block that it's already on": one rectangle on the corner of the avenue and the first ring street)
const RESERVED: ReadonlySet<string> = new Set([...[...Object.values(SHOPS).flat(), ...EXTRA.map(([, id]) => [id])].map(([id]) => id), "bearly", STATION_AT.id, RIVET_AT.id]); // (RB7: all twelve; a plan can be turned, so a shop in the north faces south)
// Keep reserved footprints stable so changing the roster never rerolls the streets.
export const BUILT: ReadonlySet<string> = FUTURE ? RESERVED : new Set(["bass", "bowl", "bearly", RIVET_AT.id, STATION_AT.id]); // (RB29.2: the load test opens them all)
export const SHOP_FLOOR: Record<string, [number, number]> = Object.fromEntries([["bearly",[22,20]], ...Object.values(SHOPS).flat().map(([id, , w, d]) => [id, [w, d]]), ...EXTRA.map(([, id, , w, d]) => [id, [w, d]]), [STATION_AT.id, [STATION_AT.w, STATION_AT.d]], [RIVET_AT.id, [34, 17]]]); // (RIVET: the hall-and-yard strip its plot records; the whole plan is checked by the shop tests)
/** the four landmarks (Blake: a museum, a bank, a casino, a luxury hotel; "make the names up... really stupid, really goofy") */
const LANDMARKS: [string, string][] = [
  ["museum", "THE DUSTY RELIC"],
  ["bank", "THE BIG PIGGY BANK"],
  ["casino", "LUCKY DUCK CASINO"],
  // (Blake's map, 2026-12-08: the grand theatre takes the south-west corner; the hotel moves beside the casino)
  ["ballet", "THE BANKRUPT BALLET"],
];

/**
 * A street or lane is [kind, at, skew, width, name?]: "H" runs along u at v = `at`; "V" runs along v at u = `at`;
 * `skew` (degrees) tilts it. Wide ones (over 5 m) are streets; the rest are alleys and back lanes.
 */
type Cut = ["H" | "V" | "D" | "C", number, number, number, string?, number?];
/** the two ring streets, at this distance from the middle (the same in every quarter), and the blocks between them */
export const RING = [72, 126], STREET = 14, SPANS: [number, number][] = [[8, 65], [79, 119], [133, 172]]; // (RB18, Blake: "widen the footpath... by an extra metre": the buildings stand a metre further back on every street)
/** how wide the tarmac is (the rest of a street is its two raised pavements, 4 m each: RB18) */
export const ROADW = { avenue: 8, street: 6 };
/** the class of a spot, by how far out it is (the same bands the shops' tiers use) */
export const classAt = (x: number, z: number): Tier => { const m = Math.max(Math.abs(x), Math.abs(z)); return m < RING[0] ? "low" : m < RING[1] ? "mid" : "high"; };
/** The four neighbourhoods: the same streets, a different mix of homes and places, their own street names. */
export const DISTRICTS: (District & { streets: [string, string, string, string] })[] = [
  { id: "NE", sx: 1, sz: 1, name: "THE LANES", blurb: "shut shops and market yards", streets: ["Stain Way", "Wonky Row", "Grubb Street", "Mouldy Lane"] },
  { id: "NW", sx: -1, sz: 1, name: "TERRACE ROWS", blurb: "rows of houses, allotments and playgrounds", streets: ["Soggy Road", "Damp Street", "Drizzle Row", "Leaky Avenue"] },
  { id: "SE", sx: 1, sz: -1, name: "THE YARDS", blurb: "sheds, garages and scrapyards", streets: ["Rust Road", "Clank Street", "Oily Way", "Sprocket Lane"] },
  { id: "SW", sx: -1, sz: -1, name: "POSH END", blurb: "flats, greens and the best loot", streets: ["Swanky Crescent", "Fancy Walk", "Upper Crust", "La-Di-Da Lane"] },
];

/** A small seeded generator (the same plan every time for the same seed). */
function rngOf(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ------------------------------------------------------------------------------------------------ shapes
const areaOf = (p: Pt[]) => { let a = 0; for (let i = 0; i < p.length; i++) { const [x0, z0] = p[i], [x1, z1] = p[(i + 1) % p.length]; a += x0 * z1 - x1 * z0; } return Math.abs(a) / 2; };
const centre = (p: Pt[]): Pt => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; };
/** keep the part of a convex shape where nx*x + nz*z >= c */
export function clip(p: Pt[], nx: number, nz: number, c: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], da = nx * a[0] + nz * a[1] - c, db = nx * b[0] + nz * b[1] - c;
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
export function inside(p: Pt[], x: number, z: number): boolean {
  let sign = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, z0] = p[i], [x1, z1] = p[(i + 1) % p.length], cr = (x1 - x0) * (z - z0) - (z1 - z0) * (x - x0);
    if (Math.abs(cr) < 1e-9) continue;
    if (sign === 0) sign = Math.sign(cr); else if (Math.sign(cr) !== sign) return false;
  }
  return true;
}
/**
 * Does a w x d floor fit in this shape with a metre to spare? It may sit square to any of the plot's sides (a shop on
 * an angled street faces that street), either way round, centred on the plot's middle or nudged a little off it.
 */
export function fits(p: Pt[], w: number, d: number): boolean {
  const [cx, cz] = centre(p);
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 4) continue;
    const ex = (b[0] - a[0]) / l, ez = (b[1] - a[1]) / l;
    for (const [fw, fd] of [[w + 1, d + 1], [d + 1, w + 1]]) for (const [ox, oz] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) {
      if ([[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([sa, sb]) => inside(p, cx + ox + (ex * fw * sa - ez * fd * sb) / 2, cz + oz + (ez * fw * sa + ex * fd * sb) / 2))) return true;
    }
  }
  return false;
}

/** a back alley: the strip a lane cuts through one lot (it runs right through to the streets at both ends) */
export interface Alley { poly: Pt[]; cls: Tier }
/** a piece of a landmark's own land (v6, Blake's map: each landmark owns its whole corner): open ground you can cross */
export interface Ground { id: string; kind: "plaza" | "park" | "dock" | "forecourt"; poly: Pt[] }
/** the casino's glass sky bridge to the hotel: a box in the air from a to b (scenery for now) */
export interface Bridge { ax: number; az: number; bx: number; bz: number; y: number; w: number; h: number }
export interface CityPlan { plots: Plot[]; forts: Fort[]; stalls: Stall[]; roads: Road[]; districts: District[]; arches: Arch[]; alleys: Alley[]; grounds: Ground[]; bridge: Bridge }

export function buildCity(seed = 350): CityPlan {
  const rng = rngOf(seed);
  const plots: Plot[] = [], roads: Road[] = [], arches: Arch[] = [], alleys: Alley[] = [], grounds: Ground[] = [];
  let bridge: Bridge = { ax: 0, az: 0, bx: 0, bz: 0, y: 0, w: 0, h: 0 };
  const H = CITY.half - CITY.edgeLane, A = CITY.avenue, R = Math.PI / 180;
  // the avenues (they are simply where no quarter builds)
  // (v6: they stop at the outer ring street. Nothing crosses the outer band: Blake's red lines)
  const OUT = RING[1] + STREET / 2;
  roads.push({ ax: 0, az: -OUT, bx: 0, bz: OUT, w: 8, name: "Binbag Avenue" }, { ax: -OUT, az: 0, bx: OUT, bz: 0, w: 8, name: "Trolley Road" });

  DISTRICTS.forEach((q, qi) => {
    const W = (u: number, v: number): Pt => [q.sx * u, q.sz * v];
    const add = (p: Pt[], id: string, name: string, kind: LotKind, door: Pt, floors: number, tier?: Tier) => {
      const poly = p.map(([u, v]) => W(u, v)), [cx, cz] = centre(poly), dr = W(door[0], door[1]);
      plots.push({ id, name, kind, tier, quarter: q.id, poly, cx, cz, area: areaOf(poly), door: { x: dr[0], z: dr[1] }, floors, cls: kind === "landmark" ? "high" : tier ?? classAt(cx, cz) });
    };
    // ---- v6, from Blake's map. The outer band (beyond the outer ring street) has no streets across it. Each landmark
    // owns its whole corner of it: the corner itself and an arm or two, as far as the line of the first ring street.
    // What isn't its building is its GROUNDS. The rest of the band is unbroken high-end frontage.
    const B = RING[1] + STREET / 2, IN = RING[1] - STREET / 2, M = RING[0] - STREET / 2, T = H;
    const rect = (u0: number, v0: number, u1: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    const ground = (id: string, kind: Ground["kind"], r: Pt[]) => grounds.push({ id, kind, poly: r.map(([u, v]) => W(u, v)) });
    const [lid, lname] = LANDMARKS[qi];
    const outer: Pt[][] = [rect(B, 0, T, M)]; // the side band, from the avenue's line to the first ring street's
    if (qi === 0) { // THE DUSTY RELIC: a long museum across the top, its goods yard down the side
      add(rect(92, B + 3, T - 2, T - 2), lid, lname, "landmark", [(92 + T - 2) / 2, B + 1.2], 9);
      ground(lid, "forecourt", rect(M, B, T, T)); ground(lid, "dock", rect(B, M, T, B));
      outer.push(rect(0, B, M, T));
    } else if (qi === 1) { // THE BIG PIGGY BANK: the corner, a busy plaza down one side and a park along the other
      add(rect(B + 3, B + 3, T - 2, T - 2), lid, lname, "landmark", [(B + 3 + T - 2) / 2, B + 1.2], 14);
      ground(lid, "forecourt", rect(B, B, T, T)); ground(lid, "plaza", rect(B, M, T, B)); ground(lid, "park", rect(M, B, B, T));
      outer.push(rect(0, B, M, T));
    } else if (qi === 2) { // LUCKY DUCK CASINO, and HOTEL COST-A-LOT along the bottom, joined by the sky bridge
      add(rect(B + 3, 103, T - 2, T - 2), lid, lname, "landmark", [(B + 3 + T - 2) / 2, 101.2], 15);
      ground(lid, "forecourt", rect(B, 100, T, T)); ground(lid, "plaza", rect(B, M, T, 100));
      add(rect(9, B + 8, M - 5, T - 2), "hotel", "HOTEL COST-A-LOT", "landmark", [(9 + M - 5) / 2, B + 6.2], 17);
      ground("hotel", "forecourt", rect(0, B, M, T));
      outer.push(rect(M, B, B, T));
      const a = W(M - 5, 152), b = W(B + 3, 152);
      bridge = { ax: a[0], az: a[1], bx: b[0], bz: b[1], y: 13, w: 3.6, h: 3.4 };
    } else { // THE BANKRUPT BALLET: a long theatre down the side, the stage end in the corner
      add(rect(B + 3, 99, T - 2, T - 2), lid, lname, "landmark", [(B + 3 + T - 2) / 2, 97.2], 10);
      ground(lid, "forecourt", rect(B, 96, T, T)); ground(lid, "plaza", rect(B, M, T, 96));
      outer.push(rect(0, B, M, T), rect(M, B, B, T));
    }
    // the rest of the quarter: everything inside the outer ring street, and the outer band's own lots
    let lots: Pt[][] = [rect(A, A, IN, IN), ...outer];
    // the streets and lanes: every one splits whatever it crosses
    // the streets are the same everywhere and dead straight; the alleys are where it stops being a grid: two or three
    // through each band of blocks, each in its own place and a few degrees off square
    const cuts: Cut[] = [["H", RING[0], 0, STREET, q.streets[0]], ["V", RING[0], 0, STREET, q.streets[1]]];
    roads.push({ ax: 0, az: q.sz * RING[1], bx: q.sx * OUT, bz: q.sz * RING[1], w: ROADW.street, name: q.streets[2] }, { ax: q.sx * RING[1], az: 0, bx: q.sx * RING[1], bz: q.sz * OUT, w: ROADW.street, name: q.streets[3] });
    for (const type of ["H", "V"] as const) for (const [a, b] of SPANS) {
      // (v5, Blake: "there's a gap between every single building... you walk past maybe 5 to 8... then a really cool
      //  alleyway": ONE alley across a block at most, and only on some rows of blocks, so most street fronts are unbroken)
      const k = SPANS.findIndex((s) => s[0] === a);
      if (k === 2 || (type === "H" ? k === 1 : k !== 1)) continue;
      cuts.push([type, a + (b - a) * (0.5 + (rng() - 0.5) * 0.3), rng() < 0.5 ? 0 : (rng() - 0.5) * 7, 3.4 + rng() * 0.5]);
    }
    // each tier keeps to its own band of blocks, as in the first plan: low inside the first ring street, mid in the
    // middle block, high in a block beside the landmark
    const mid2 = (v: number) => v > RING[0] && v < RING[1];
    const inBand = (tier: Tier, p: Pt[]) => { const [cu, cv] = centre(p); return tier === "low" ? cu < RING[0] && cv < RING[0] : tier === "mid" ? mid2(cu) && mid2(cv) : (cv > RING[1] && (qi === 2 ? cu > M : cu < M)); };
    const shopLot = new Map<Tier, Pt[]>();
    let bearLot: Pt[] = [], extraLot: Pt[] = [], stationLot: Pt[] = [];
    /** Once the streets are in (the blocks exist) and before the alleys: each shop takes a piece of its block big enough for its floor and a yard. */
    const reserve = () => {
      // the inner block wraps round the roundabout: it becomes three pieces fanned round it, each cut straight
      // across where the roundabout's pavement is (lots are convex shapes, and a bite out of a corner isn't)
      { const k = lots.findIndex((p) => inBand("low", p)), blk = lots[k], fan: Pt[][] = [];
        for (const [a0, a1] of [[0, 33], [33, 57], [57, 90]]) { // (the two beside the avenues are the wider: each holds a shop)
          let p = clip(blk, -Math.sin(a0 * R), Math.cos(a0 * R), 0);
          p = clip(p, Math.sin(a1 * R), -Math.cos(a1 * R), 0);
          p = clip(p, Math.cos((a0 + a1) / 2 * R), Math.sin((a0 + a1) / 2 * R), CITY.pavement);
          if (p.length >= 3) fan.push(p);
        }
        lots.splice(k, 1, ...fan); }
      const angle = (p: Pt[]) => { const [cu, cv] = centre(p); return Math.atan2(cv, cu) / R; };
      for (const tier of ["low", "mid", "high"] as Tier[]) {
        const [id, name, w, d] = SHOPS[tier][qi], built = RESERVED.has(id);
        // (the low shop: a built one sits beside the avenue, the others in the middle piece of the fan)
        const k = lots.findIndex((p) => inBand(tier, p) && (tier !== "low" || (built ? angle(p) < 30 : angle(p) > 30 && angle(p) < 60)));
        if (k < 0) throw new Error(`${q.name}: no block for ${name}`);
        const block = lots[k], us = block.map((p) => p[0]), vs = block.map((p) => p[1]);
        const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
        // which way the shop's strip runs: across the way out from the middle (it alternates, so no two quarters match)
        // (a built shop: a strip along the block's north side (v0, in the south of the map), its width the plan's)
        const alongU = built ? false : tier === "high" ? u0 > RING[1] : (qi + (tier === "mid" ? 1 : 0)) % 2 === 0;
        const deep = built ? d + 3.6 : Math.min(w, d) + 4 + rng() * 2, wide = built ? w + (tier === "low" ? 1.2 : 2.4) : Math.max(w, d) + 5 + rng() * 5, lane = 1.7; // (RB18: the low shops' blocks lost a metre to the footpaths, so their side strips are thinner)
        // the strip (the low shop's is the far half of its block: the near half is cut off by the roundabout)
        const s0 = built ? v0 : tier === "low" ? (alongU ? u1 : v1) - deep : alongU ? u0 : v0, s1 = s0 + deep;
        // (the high shop stands on the outer ring street, well along from the avenue: further out than the mid one)
        const c0 = tier === "low" ? (alongU ? v1 : u1) - wide - (built ? 0 : rng() * 6) : tier === "high" ? (qi === 2 ? u0 + 3 : u1 - wide - 3) : (alongU ? v0 : u0) + (built ? (w > 24 ? 0.4 : 3) : 0), c1 = c0 + wide; // (RB19: a long shop, the mechanic's, starts at its block's corner so it is no further from home)
        const band = (p: Pt[], lo: number, hi: number, u: boolean) => clip(clip(p, u ? 1 : 0, u ? 0 : 1, lo), u ? -1 : 0, u ? 0 : -1, -hi);
        const strip = band(block, s0, s1, alongU), plot = band(strip, c0, c1, !alongU);
        if (plot.length < 3 || !fits(plot, w, d)) throw new Error(`${q.name}: ${name} does not fit its block`);
        shopLot.set(tier, plot);
        // what's left of the block goes back in the pool (with a back lane's width off the shop)
        const rest = [band(block, -1e9, s0 - lane, alongU), band(block, s1 + lane, 1e9, alongU), band(strip, -1e9, c0 - lane, !alongU), band(strip, c1 + lane, 1e9, !alongU)];
        lots.splice(k, 1, ...rest.filter((p) => p.length >= 3 && areaOf(p) > 60));
      }
      const extras: { tier: Tier; name: string; w: number; d: number; where: "ring" | "avenue" | "fan" | "band" | "station"; into: (p: Pt[]) => void }[] = [{ tier: EXTRA[qi][0], name: EXTRA[qi][2], w: EXTRA[qi][3], d: EXTRA[qi][4], where: EXTRA[qi][5], into: (p) => { extraLot = p; } }];
      if (qi === 2) extras.push({tier:"mid",name:"BEARLY LEGAL",w:22,d:20,where:"ring",into:p=>{bearLot=p;}});
      if (qi === STATION_AT.quarter) extras.push({ tier: "mid", name: STATION_AT.name, w: STATION_AT.w, d: STATION_AT.d, where: "station", into: (p) => { stationLot = p; } });
      for (const { tier, name, w, d, where, into } of extras) { // RB11: this quarter's extra shop (see EXTRA): a strip on the side of its block that faces the middle
        const k = lots.findIndex((p) => { const [cu, cv] = centre(p); return where === "ring" || where === "station" ? cu < RING[0] && mid2(cv) : where === "avenue" ? mid2(cu) && cv < RING[0] : where === "band" ? cu > RING[1] && cv < RING[0] : cu < RING[0] && cv < RING[0] && angle(p) > 60; });
        if (k < 0) throw new Error(`${q.name}: no block for ${name}`);
        const block = lots[k], us = block.map((p) => p[0]), vs = block.map((p) => p[1]);
        const u0 = Math.min(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
        const alongU = where === "band" || where === "fan" || where === "station", deep = d + 3.6, wide = w + (tier === "low" ? 1.6 : 2.4), lane = 1.7;
        const s0 = alongU ? u0 : v0, s1 = s0 + deep;
        const c0 = where === "fan" ? v1 - wide : where === "station" ? v0 + 7 : where === "band" ? v0 + 24 : Math.max(...us) - wide - 3, c1 = c0 + wide; // (the mid ones: the far end of the block, so they are a mid shop's distance from home)
        const band = (p: Pt[], lo: number, hi: number, u: boolean) => clip(clip(p, u ? 1 : 0, u ? 0 : 1, lo), u ? -1 : 0, u ? 0 : -1, -hi);
        const strip = band(block, s0, s1, alongU), plot = band(strip, c0, c1, !alongU);
        if (plot.length < 3 || !fits(plot, w, d)) throw new Error(`${q.name}: ${name} does not fit its block`);
        into(plot);
        const rest = [band(block, -1e9, s0 - lane, alongU), band(block, s1 + lane, 1e9, alongU), band(strip, -1e9, c0 - lane, !alongU), band(strip, c1 + lane, 1e9, !alongU)];
        lots.splice(k, 1, ...rest.filter((p) => p.length >= 3 && areaOf(p) > 60));
      }
    };
    let nCut = 0;
    for (const [type, at, skew, width, name, span] of cuts) {
      if (nCut++ === 2) reserve();
      const ang = skew * R;
      // (a crescent's piece only cuts the lots in its own slice)
      const mine = (p: Pt[]) => { if (!span) return true; const [cu, cv] = centre(p), a = Math.atan2(cv, cu) / R; return Math.abs(a - skew) <= span; };
      let pu: number, pv: number, du: number, dv: number; // a point on the line and its direction, in (u, v)
      if (type === "H") { pu = 90; pv = at; du = Math.cos(ang); dv = Math.sin(ang); }
      else if (type === "V") { pu = at; pv = 90; du = Math.sin(ang); dv = Math.cos(ang); }
      else if (type === "D") { du = Math.cos(ang); dv = Math.sin(ang); pu = -dv * at; pv = du * at; }
      else { pu = at * Math.cos(ang); pv = at * Math.sin(ang); du = -Math.sin(ang); dv = Math.cos(ang); }
      const nu = -dv, nv = du, c = nu * pu + nv * pv, h = width / 2;
      const next: Pt[][] = [];
      for (const p of lots) {
        if (!mine(p) || Math.max(...centre(p)) > IN) { next.push(p); continue; } // (nothing cuts the outer band)
        const a = clip(p, nu, nv, c + h), b = clip(p, -nu, -nv, -c + h);
        const keep = [a, b].filter((s) => s.length >= 3 && areaOf(s) > 60);
        // (a lane isn't driven through a lot it would only shave a sliver off; a street always goes through)
        if (keep.length === 2 || width > 5) next.push(...keep); else next.push(p);
        if (keep.length === 2 && width <= 5) { const strip = clip(clip(p, nu, nv, c - h), -nu, -nv, -c - h); if (strip.length >= 3) { const poly = strip.map(([u, v]) => W(u, v)), [ax, az] = centre(poly); alleys.push({ poly, cls: classAt(ax, az) }); } }
      }
      lots = next;
      if (width > 5) {
        // drawn only inside its own quarter (from the avenue to the edge), and not across the roundabout
        let t0 = -400, t1 = 400;
        const lim = (p0: number, d: number, lo: number, hi: number) => { if (Math.abs(d) < 1e-9) return; let a = (lo - p0) / d, b = (hi - p0) / d; if (a > b) { const t = a; a = b; b = t; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); };
        lim(pu, du, 0, B); lim(pv, dv, 0, B);
        if (span) { const reach = at * Math.tan(span * R) + width / 2; t0 = Math.max(t0, -reach); t1 = Math.min(t1, reach); }
        // (step in from the end nearest the middle until clear of the roundabout)
        const clear = (t: number) => Math.hypot(pu + du * t, pv + dv * t) >= CITY.roadOut - 1;
        while (t0 < t1 && !clear(t0)) t0 += 1;
        while (t1 > t0 && !clear(t1)) t1 -= 1;
        if (t1 - t0 > 10) roads.push({ ax: q.sx * (pu + du * t0), az: q.sz * (pv + dv * t0), bx: q.sx * (pu + du * t1), bz: q.sz * (pv + dv * t1), w: ROADW.street, name });
      }
    }
    // not every lot a perfect rectangle: a corner cut off here, a front set back there, the odd one tapered
    lots = lots.map((p) => {
      const roll = rng(), [cu, cv] = centre(p);
      if (areaOf(p) < 220 || roll > 0.1) return p; // (v7: a cut corner now and then, nothing else: no pointless juts)
      const k = Math.floor(rng() * p.length), c0 = p[k];
      let out = p;
      if (roll < 0.22) { // a corner cut off (3 to 7 m)
        const dx = cu - c0[0], dz = cv - c0[1], l = Math.hypot(dx, dz) || 1, cutBy = 3 + rng() * 4;
        out = clip(p, dx / l, dz / l, (c0[0] * dx + c0[1] * dz) / l + cutBy);
      } else if (roll < 0.3) { // one side set back (2 to 4 m)
        const a = p[k], b = p[(k + 1) % p.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez) || 1;
        let nx = -ez / l, nz = ex / l;
        if (nx * (cu - a[0]) + nz * (cv - a[1]) < 0) { nx = -nx; nz = -nz; }
        out = clip(p, nx, nz, nx * a[0] + nz * a[1] + 2 + rng() * 2);
      } else { // one side on a slant (a taper of 4 to 8 degrees)
        const a = p[k], b = p[(k + 1) % p.length], t = (4 + rng() * 4) * R * (rng() < 0.5 ? 1 : -1), ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez) || 1;
        const rx = (ex * Math.cos(t) - ez * Math.sin(t)) / l, rz2 = (ex * Math.sin(t) + ez * Math.cos(t)) / l;
        let nx = -rz2, nz = rx;
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (nx * (cu - mx) + nz * (cv - mz) < 0) { nx = -nx; nz = -nz; }
        out = clip(p, nx, nz, nx * mx + nz * mz + Math.abs(Math.sin(t)) * l / 2);
      }
      return out.length >= 3 && areaOf(out) > areaOf(p) * 0.7 ? out : p;
    });
    const pick = (tier: Tier) => {
      const [id, name] = SHOPS[tier][qi];
      const p = shopLot.get(tier)!, [cu, cv] = centre(p);
      // the front door: the middle of the long side nearest home
      let door: Pt = [cu, cv], dd = Infinity;
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length], m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 8) continue;
        const ox = m[0] - cu, oz = m[1] - cv, ol = Math.hypot(ox, oz) || 1, out: Pt = [m[0] + (ox / ol) * 1.8, m[1] + (oz / ol) * 1.8], dh = Math.hypot(out[0], out[1]);
        if (dh < dd) { dd = dh; door = out; }
      }
      if (RESERVED.has(id)) { const us = p.map((c) => c[0]), vs = p.map((c) => c[1]); door = [(Math.min(...us) + Math.max(...us)) / 2, Math.min(...vs) - 1.8];
        if (SHOP_FLOOR[id][0] > 24) door[0] = Math.min(...us) + 5; } // (RB19: a long shop's way in is at its near end: the mechanic's parts door, not the middle of its three bays)
      add(p, id, name, "shop", door, tier === "high" ? 3 : 2, tier);
    };
    pick("low"); pick("mid"); pick("high");
    { const [tier, id, name, , , where] = EXTRA[qi], us = extraLot.map((c) => c[0]), vs = extraLot.map((c) => c[1]), faceX = where === "band" || where === "fan";
      const door: Pt = faceX ? [Math.min(...us) - 1.8, (Math.min(...vs) + Math.max(...vs)) / 2] : [(Math.min(...us) + Math.max(...us)) / 2, Math.min(...vs) - 1.8];
      add(extraLot, id, name, "shop", door, tier === "high" ? 3 : 2, tier);
      if (faceX) plots[plots.length - 1].faceX = true; }
    if (bearLot.length) {
      const us=bearLot.map(p=>p[0]),vs=bearLot.map(p=>p[1]);
      add(bearLot,"bearly","BEARLY LEGAL","shop",[(Math.min(...us)+Math.max(...us))/2,Math.min(...vs)-1.8],2,"mid");
    }
    if (stationLot.length) { const us = stationLot.map((c) => c[0]), vs = stationLot.map((c) => c[1]);
      add(stationLot, STATION_AT.id, STATION_AT.name, "station", [Math.min(...us) - 1.8, (Math.min(...vs) + Math.max(...vs)) / 2], 2);
      plots[plots.length - 1].faceX = true; }
    // everything else. Each lot is a ROW of buildings, not one: split along its length into fronts 9 to 16 m wide,
    // mostly wall to wall, now and then with a squeeze-through gap (1.5 m) or a lane (3 m) between, some of those
    // bridged over as an archway. A deep lot is split again back to back. Then each building steps back from its
    // line by its own amount, and gets its own height: 1 to 12 floors, mixed everywhere (Blake: "overwhelmed by
    // different sized buildings... tight alley ways, back accesses").
    const band = (p: Pt[], lo: number, hi: number, u: boolean) => clip(clip(p, u ? 1 : 0, u ? 0 : 1, lo), u ? -1 : 0, u ? 0 : -1, -hi);
    const ext = (p: Pt[]) => { const us = p.map((c) => c[0]), vs = p.map((c) => c[1]); return { u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) }; };
    const gaps: Pt[][] = [];
    const row = (p: Pt[], alongU: boolean, front: number, gapOdds: number): Pt[][] => {
      const e = ext(p), lo = alongU ? e.u0 : e.v0, hi = alongU ? e.u1 : e.v1, len = hi - lo;
      const n = Math.max(1, Math.round(len / front));
      if (n < 2) return [p];
      const outp: Pt[][] = [];
      let at = lo;
      for (let k = 0; k < n; k++) {
        const end = k === n - 1 ? hi : lo + (len * (k + 1 + (rng() - 0.5) * 0.3)) / n;
        const g = k < n - 1 && rng() < gapOdds ? (rng() < 0.3 ? 3 : 1.5) : 0;
        const piece = band(p, at, end - g, alongU);
        if (piece.length >= 3 && areaOf(piece) > 28) outp.push(piece);
        if (g) { const gp = band(p, end - g, end, alongU); if (gp.length >= 3) gaps.push(gp); }
        at = end;
      }
      return outp;
    };
    const HOMES: Record<Tier, LotKind[]> = { low: ["shut", "works", "garage", "terrace", "shut"], mid: ["terrace", "terrace", "flats", "shut", "terrace"], high: ["flats", "flats", "terrace", "flats", "flats"] };
    const PLACES: Record<Tier, LotKind[]> = { low: ["yard", "yard", "carpark", "green"], mid: ["green", "playground", "allotments", "carpark"], high: ["green", "green", "green", "carpark"] };
    const floorsFor = (area: number) => {
      const r = rng();
      let f = r < 0.12 ? 1 : r < 0.3 ? 2 : r < 0.48 ? 3 : r < 0.62 ? 4 : r < 0.74 ? 5 + Math.floor(rng() * 2) : r < 0.88 ? 7 + Math.floor(rng() * 3) : 10 + Math.floor(rng() * 3);
      if (area < 45) f = Math.min(f, 4); else if (area < 75) f = Math.min(f, 8);
      return f;
    };
    const built: { p: Pt[]; f: number }[] = [];
    { const halved: Pt[][] = [];
      const halve = (p: Pt[]) => { const e = ext(p), du = e.u1 - e.u0, dv = e.v1 - e.v0; if (Math.max(du, dv) < 44) { halved.push(p); return; } const u = du >= dv, m = (u ? e.u0 + du / 2 : e.v0 + dv / 2) + (rng() - 0.5) * 6; for (const h of [band(p, -1e9, m, u), band(p, m, 1e9, u)]) if (h.length >= 3 && areaOf(h) > 30) halve(h); };
      lots.forEach(halve); lots = halved; }
    lots.forEach((lot, li) => {
      const e = ext(lot), sq = Math.abs(e.u1 - e.u0 - (e.v1 - e.v0)) < 8, alongU = sq ? li % 2 === 0 : e.u1 - e.u0 >= e.v1 - e.v0;
      for (const piece of row(lot, alongU, 8 + rng() * 10, 0.04)) {
        const pe = ext(piece), depth = alongU ? pe.v1 - pe.v0 : pe.u1 - pe.u0;
        for (let b of depth > 24 ? row(piece, !alongU, depth / 2 + 1, 0.1) : [piece]) {
          // its own set-back: one side pulled in by up to 3 m (over half of them)
          if (rng() < 0) { // (v7, Blake: "little juts everywhere that are just not being used": buildings stand square on their line)
            const be = ext(b), side = Math.floor(rng() * 4), by = 0.8 + rng() * 2.2;
            const c = side === 0 ? band(b, be.u0 + by, 1e9, true) : side === 1 ? band(b, -1e9, be.u1 - by, true) : side === 2 ? band(b, be.v0 + by, 1e9, false) : band(b, -1e9, be.v1 - by, false);
            if (c.length >= 3 && areaOf(c) > 40) b = c;
          }
          { const [bu, bv] = centre(b), under = qi === 2 && bv > B && bu > M && bu < B; // (under the sky bridge: nothing tall)
            // (round the roundabout a good share stand tall: you spawn among towers, as Blake asked)
            const f0 = floorsFor(areaOf(b)), f = Math.hypot(bu, bv) < 85 && areaOf(b) > 60 && rng() < 0.2 ? 7 + Math.floor(rng() * 6) : f0;
            built.push({ p: b, f: under ? Math.min(3, f) : f }); }
        }
      }
    });
    // a few of them are open instead: small YARDS and courts tucked inside the blocks (four a quarter), and
    // ARCADES: buildings whose ground floor is a walk-through (two a quarter)
    const order = built.map((_, k) => k).sort((a, b2) => ((a * 7919 + qi * 13) % 101) - ((b2 * 7919 + qi * 13) % 101));
    const place = new Map<number, LotKind>();
    let yards = 0, arcades = 0;
    for (const k of order) {
      const a = areaOf(built[k].p), [cu, cv] = centre(built[k].p);
      if (yards < 3 && a > 110 && a < 420) { place.set(k, PLACES[classAt(cu, cv)][Math.floor(rng() * 4)]); yards++; }
      else if (arcades < 1 && a > 110 && a < 320) { place.set(k, "arcade"); arcades++; built[k].f = Math.max(3, Math.min(6, built[k].f)); }
    }
    // ONE ball court in the whole city (v7, Blake: "just add one cool basketball court area"): in the low district of the
    // north-west quarter, on the biggest lot there that suits one
    if (qi === 1) { let best = -1; built.forEach((b, k) => { const [cu, cv] = centre(b.p), a = areaOf(b.p), e2 = ext(b.p); if (!place.has(k) && classAt(cu, cv) === "low" && a > 200 && a < 560 && Math.min(e2.u1 - e2.u0, e2.v1 - e2.v0) > 10 && (best < 0 || a > areaOf(built[best].p))) best = k; }); if (best >= 0) place.set(best, "court"); }
    built.forEach(({ p, f }, k) => {
      const [cu, cv] = centre(p), cls = classAt(cu, cv), kind = place.get(k) ?? HOMES[cls][Math.floor(rng() * 5)];
      const open = OPEN.has(kind) && kind !== "arcade";
      add(p, `${q.id}-${k}`, "", kind, centre(p), open ? 0 : kind === "works" || kind === "garage" ? Math.min(f, 3) : f);
    });
    // the gaps between buildings: four in ten are bridged over (an archway, or a covered ginnel)
    for (const g of gaps) if (rng() < 0.4) { const poly = g.map(([u, v]) => W(u, v)), [cx, cz] = centre(poly); arches.push({ poly, floors: 1 + Math.floor(rng() * 3), cls: classAt(cx, cz) }); }
  });

  // the four forts: one to a quarter of the roundabout's ring, its gate onto the market plaza
  const fr = (CITY.fortsIn + CITY.fortsOut) / 2, c = Math.SQRT1_2;
  // (RB27.0) THE SQUARE: its corners reach past the old circle, so ordinary buildings standing there are cut back to its
  // pavement, or go if there's nothing worth keeping. No shop, landmark or the station is touched (tested).
  if (SQUARE) for (let i = plots.length - 1; i >= 0; i--) {
    const p = plots[i], [ox, oz] = SQ_OUT; if (p.kind === "shop" || p.kind === "landmark" || p.kind === "station") continue;
    const sx = Math.sign(p.cx), sz = Math.sign(p.cz), xs = p.poly.map((q) => q[0] * sx), zs = p.poly.map((q) => q[1] * sz); if (Math.min(...xs) >= ox - 0.01 || Math.min(...zs) >= oz - 0.01) continue;
    const size = (q: Pt[]) => { let t = 0; q.forEach((c, k) => { const d = q[(k + 1) % q.length]; t += c[0] * d[1] - c[1] * d[0]; }); return Math.abs(t) / 2; };
    const A = clip(p.poly, sx, 0, ox), B = clip(p.poly, 0, sz, oz), best = size(A) >= size(B) ? A : B;
    const bx = best.map((q) => q[0]), bz = best.map((q) => q[1]);
    if (best.length < 3 || size(best) < 30 || Math.max(...bx) - Math.min(...bx) < 4.5 || Math.max(...bz) - Math.min(...bz) < 4.5) plots.splice(i, 1);
    else { p.poly = best; [p.cx, p.cz] = centre(best); }
  }
  const forts: Fort[] = DISTRICTS.map((q, slot) => ({ slot, x: SQUARE ? fortSpot(...CORNER[slot])[0] : q.sx * fr * c, z: SQUARE ? fortSpot(...CORNER[slot])[1] : q.sz * fr * c, r: (CITY.fortsOut - CITY.fortsIn) / 2, gate: { x: q.sx * (CITY.plaza + 1) * c, z: q.sz * (CITY.plaza + 1) * c } }));
  const sr = CITY.plaza - 4;
  const stalls: Stall[] = [{ id: "sell", name: "SELL", x: 0, z: sr }, { id: "buy", name: "BUY", x: sr, z: 0 }, { id: "craft", name: "CRAFT", x: 0, z: -sr }, { id: "scrap", name: "SCRAP", x: -sr, z: 0 }];
  // ---- RB18 / RB19.1: RIVET HARDWARE's site (see RIVET_AT): the whole corner. Every ordinary building on it goes; one
  //      that only overlaps it (the building behind) keeps the part beyond its north wall.
  { const R = RIVET_AT.rect;
    for (let i = plots.length - 1; i >= 0; i--) {
      const p = plots[i];
      if (p.kind === "shop" || p.kind === "landmark" || p.kind === "station") continue;
      const xs = p.poly.map((c) => c[0]), zs = p.poly.map((c) => c[1]);
      if (Math.max(...xs) < R.x0 + 0.5 || Math.min(...xs) > R.x1 - 0.5 || Math.max(...zs) < R.z0 + 0.5 || Math.min(...zs) > R.z1 - 0.5) continue;
      const rest = clip(p.poly, 0, 1, R.z1);
      if (rest.length >= 3 && areaOf(rest) > 60) { p.poly = rest; [p.cx, p.cz] = centre(rest); p.area = areaOf(rest); } else plots.splice(i, 1);
    }
    // (its corner by the roundabout is cut off, as the block's always was: the pavement curves in there)
    const poly: Pt[] = [[R.x0, R.z0], [R.x1, R.z0], [R.x1, -45.6], [-19, R.z1], [R.x0, R.z1]], [cx, cz] = centre(poly);
    plots.push({ id: RIVET_AT.id, name: RIVET_AT.name, kind: "shop", tier: "low", quarter: "SW", poly, cx, cz, area: areaOf(poly), door: { x: -6.2, z: -53.6 }, floors: 2, faceX: true, cls: "low" }); }
  // ---- (RB38) the small businesses' lots, each cut out of the building that stands there (shops7.ts): its flats stay over it, and what is left of the building beside and behind it goes on being a building
  for (const n of NOOKS) {
    if (n.rect) { const [x0, z0, x1, z1] = n.rect, poly: Pt[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [cx, cz] = centre(poly); let was: Plot | null = null, k = 0; // (RB43)
      for (let i = plots.length - 1; i >= 0; i--) { const p = plots[i]; if (p.kind === "shop" || p.kind === "landmark" || p.kind === "station" || p.kind === "nook") continue; const mid = clip(clip(p.poly, 1, 0, x0), -1, 0, -x1), hit = clip(clip(mid, 0, 1, z0), 0, -1, -z1); if (hit.length < 3 || areaOf(hit) < 0.5) continue; if (!was || areaOf(hit) > areaOf(was.poly)) was = { ...p, poly: hit };
        const size = (q: Pt[]) => { const xs = q.map((c) => c[0]), zs = q.map((c) => c[1]); return Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)); }, rest = [clip(p.poly, -1, 0, -x0), clip(p.poly, 1, 0, x1), clip(mid, 0, -1, -z0), clip(mid, 0, 1, z1)].filter((q) => q.length >= 3 && areaOf(q) > 9 && size(q) > 1.5); plots.splice(i, 1, ...rest.map((q) => { const [ax, az] = centre(q); return { ...p, id: `${p.id}-${n.id}${k++}`, poly: q, cx: ax, cz: az, area: areaOf(q) }; })); }
      if (!was) throw new Error(`no building for ${n.name}`); plots.push({ ...was, id: n.id, name: n.name, kind: "nook", face: n.face, poly, cx, cz, area: areaOf(poly), floors: Math.max(2, was.floors), door: { x: cx, z: n.face === "N" ? z1 + 1.8 : z0 - 1.8 } }); continue; }
    const i = plots.findIndex((p) => inside(p.poly, n.at[0], n.at[1])), p = plots[i]; if (!p || p.poly.length !== 4) throw new Error(`no building for ${n.name}`);
    const xs = p.poly.map((c) => c[0]), zs = p.poly.map((c) => c[1]), b = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }, alongX = n.face === "N" || n.face === "S", d = nookDepth(n.id), lot = { ...b };
    if (n.end) { if (alongX) { if (n.end < 0) lot.x1 = b.x0 + n.w; else lot.x0 = b.x1 - n.w; } else if (n.end < 0) lot.z1 = b.z0 + n.w; else lot.z0 = b.z1 - n.w; }
    const deep = (alongX ? b.z1 - b.z0 : b.x1 - b.x0) - d > 4; if (deep) { if (n.face === "N") lot.z0 = b.z1 - d; else if (n.face === "S") lot.z1 = b.z0 + d; else if (n.face === "E") lot.x0 = b.x1 - d; else lot.x1 = b.x0 + d; }
    const box = (x0: number, z0: number, x1: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], rest = [...(alongX ? [box(b.x0, b.z0, lot.x0, b.z1), box(lot.x1, b.z0, b.x1, b.z1), box(lot.x0, b.z0, lot.x1, lot.z0), box(lot.x0, lot.z1, lot.x1, b.z1)] : [box(b.x0, b.z0, b.x1, lot.z0), box(b.x0, lot.z1, b.x1, b.z1), box(b.x0, lot.z0, lot.x0, lot.z1), box(lot.x1, lot.z0, b.x1, lot.z1)])].filter((q) => q[1][0] - q[0][0] > 1.5 && q[2][1] - q[1][1] > 1.5);
    const mk = (poly: Pt[]) => { const [cx, cz] = centre(poly); return { ...p, poly, cx, cz, area: areaOf(poly) }; };
    plots.splice(i, 1, { ...mk(box(lot.x0, lot.z0, lot.x1, lot.z1)), id: n.id, name: n.name, kind: "nook", face: n.face, door: { x: alongX ? (lot.x0 + lot.x1) / 2 : n.face === "E" ? lot.x1 + 1.8 : lot.x0 - 1.8, z: alongX ? (n.face === "N" ? lot.z1 + 1.8 : lot.z0 - 1.8) : (lot.z0 + lot.z1) / 2 } }, ...rest.map((q, k) => ({ ...mk(q), id: `${p.id}-${n.id}${k}` })));
  }
  // Retired stores use the same solid residential facades as neighbouring blocks.
  for (const [index, plot] of plots.entries()) {
    if (plot.kind !== "shop" || BUILT.has(plot.id)) continue;
    const { tier, faceX, ...block } = plot;
    plots[index] = { ...block, id: "housing-" + index, name: "", kind: tier === "low" ? "terrace" : "flats" };
  }
  return { plots, forts, stalls, roads, arches, alleys, grounds, bridge, districts: DISTRICTS.map(({ id, name, blurb, sx, sz }) => ({ id, name, blurb, sx, sz })) };
}

/** v7, raised pavements (Blake: "have sidewalks slightly raised higher than the road", as the original game had): the
 * tarmac is drawn this far below everything else. The RULES stay flat; the picture drops whatever stands on a road. */
export const ROAD_DROP = 0.14;
export function onRoad(x: number, z: number): boolean {
  const ax = Math.abs(x), az = Math.abs(z), r = Math.hypot(x, z);
  if (SQUARE) { if (ax < SQ_ROAD[0] && az < SQ_ROAD[1]) return ax > SQ.park[0] || az > SQ.park[1]; }
  else if (r < CITY.roadOut) return r > CITY.kerb;
  const out = RING[1] + ROADW.street / 2, a = ROADW.avenue / 2, s = ROADW.street / 2;
  if (ax > out || az > out) return false;
  return ax < a || az < a || Math.abs(ax - RING[0]) < s || Math.abs(az - RING[0]) < s || Math.abs(ax - RING[1]) < s || Math.abs(az - RING[1]) < s;
}
/** Is this point inside a building (or outside the city)? Open places can be walked across. */
export function blocked(plan: CityPlan, x: number, z: number): boolean {
  if (Math.abs(x) > CITY.half - 0.5 || Math.abs(z) > CITY.half - 0.5) return true;
  for (const p of plan.plots) if (!OPEN.has(p.kind) && Math.abs(x - p.cx) < 45 && Math.abs(z - p.cz) < 45 && inside(p.poly, x, z)) return true;
  return false;
}

const grids = new WeakMap<CityPlan, Uint8Array>();
function solidGrid(plan: CityPlan): Uint8Array {
  let g = grids.get(plan);
  if (g) return g;
  const N = CITY.half * 2 + 1;
  g = new Uint8Array(N * N);
  for (let z = -CITY.half; z <= CITY.half; z++) for (let x = -CITY.half; x <= CITY.half; x++) if (blocked(plan, x, z)) g[(z + CITY.half) * N + x + CITY.half] = 1;
  grids.set(plan, g);
  return g;
}

/** Shortest walking distance (m) from one point to many, round the buildings: a 1 m grid, 8 directions. */
export function routes(plan: CityPlan, from: { x: number; z: number }, to: { x: number; z: number }[]): number[] {
  const N = CITY.half * 2 + 1, clampI = (v: number) => Math.max(0, Math.min(N - 1, Math.round(v) + CITY.half)), idx = (x: number, z: number) => clampI(z) * N + clampI(x);
  const solid = solidGrid(plan), dist = new Float32Array(N * N).fill(Infinity);
  const start = idx(from.x, from.z);
  dist[start] = 0;
  const buckets = new Map<number, number[]>();
  const push = (i: number, d: number) => { const b = Math.floor(d * 2); let l = buckets.get(b); if (!l) buckets.set(b, (l = [])); l.push(i); };
  push(start, 0);
  for (let b = 0; buckets.size; b++) {
    const frontier = buckets.get(b);
    if (!frontier) continue;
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
  // (a door can land on a wall's grid cell: take the best of the cells round it)
  return to.map((t) => { let best = Infinity; for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) best = Math.min(best, dist[idx(t.x + dx, t.z + dz)] + Math.hypot(dx, dz)); return best; });
}
