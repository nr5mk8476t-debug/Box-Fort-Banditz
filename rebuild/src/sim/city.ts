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
//   x to the east, z to the north, metres, the roundabout's centre at (0, 0).
//   A quarter is described in its own (u, v): u out along x, v out along z, both positive away from the middle.

export const CITY = {
  half: 175,
  /** the roundabout, out from its centre: the market plaza, the ring the forts sit in, the kerb, the road's outer edge, the pavement */
  plaza: 12, fortsIn: 14, fortsOut: 33, kerb: 35, roadOut: 44, pavement: 47,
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
export type LotKind = "shop" | "landmark" | "terrace" | "flats" | "shut" | "garage" | "works" | "carpark" | "green" | "allotments" | "playground" | "yard" | "court";
export const OPEN: ReadonlySet<LotKind> = new Set<LotKind>(["carpark", "green", "allotments", "playground", "yard", "court"]);
export interface Plot {
  id: string; name: string; kind: LotKind; tier?: Tier; quarter: string;
  /** its outline (a convex shape, corners in order), its middle and its area (m2) */
  poly: Pt[]; cx: number; cz: number; area: number;
  /** its front door (shops and landmarks) */
  door: { x: number; z: number };
  floors: number;
}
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
  mid: [["bass", "BASS & DISORDER", 18, 16], ["boardsilly", "BOARD SILLY", 16, 16], ["spinsin", "SPIN & SIN LAUNDRETTE", 16, 18], ["bolt", "BOLT FROM THE BLUE", 20, 18]],
  high: [["carat", "CARAT & RUN", 18, 18], ["sofa", "SOFA SO GOOD", 22, 18], ["tickedoff", "TICKED OFF", 14, 18], ["richsounds", "RICH SOUNDS, POOR DECISIONS", 20, 18]],
};
/**
 * The shops with a finished floorplan (rebuild/src/sim/shops.ts). A plan is drawn with its door to the north and
 * can't be turned yet, so each of these gets a plot on the NORTH side of its block, sized to the plan, with the street
 * in front of it. The other eight are shells with their sign up until their plans are drawn.
 */
export const BUILT: ReadonlySet<string> = new Set(["screwloose", "plugpray", "spinsin", "tickedoff"]);
export const SHOP_FLOOR: Record<string, [number, number]> = Object.fromEntries(Object.values(SHOPS).flat().map(([id, , w, d]) => [id, [w, d]]));
/** the four landmarks (Blake: a museum, a bank, a casino, a luxury hotel; "make the names up... really stupid, really goofy") */
const LANDMARKS: [string, string][] = [
  ["museum", "THE DUSTY RELIC"],
  ["bank", "THE BIG PIGGY BANK"],
  ["casino", "LUCKY DUCK CASINO"],
  ["hotel", "HOTEL COST-A-LOT"],
];

/**
 * A street or lane is [kind, at, skew, width, name?]: "H" runs along u at v = `at`; "V" runs along v at u = `at`;
 * `skew` (degrees) tilts it. Wide ones (over 5 m) are streets; the rest are alleys and back lanes.
 */
type Cut = ["H" | "V" | "D" | "C", number, number, number, string?, number?];
/** the two ring streets, at this distance from the middle (the same in every quarter), and the blocks between them */
const RING = [72, 126], SPANS: [number, number][] = [[8, 66], [78, 120], [132, 172]];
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

export interface CityPlan { plots: Plot[]; forts: Fort[]; stalls: Stall[]; roads: Road[]; districts: District[] }

export function buildCity(seed = 350): CityPlan {
  const rng = rngOf(seed);
  const plots: Plot[] = [], roads: Road[] = [];
  const H = CITY.half - CITY.edgeLane, A = CITY.avenue, R = Math.PI / 180;
  // the avenues (they are simply where no quarter builds)
  roads.push({ ax: 0, az: -CITY.half, bx: 0, bz: CITY.half, w: 8, name: "Binbag Avenue" }, { ax: -CITY.half, az: 0, bx: CITY.half, bz: 0, w: 8, name: "Trolley Road" });

  DISTRICTS.forEach((q, qi) => {
    const W = (u: number, v: number): Pt => [q.sx * u, q.sz * v];
    const add = (p: Pt[], id: string, name: string, kind: LotKind, door: Pt, floors: number, tier?: Tier) => {
      const poly = p.map(([u, v]) => W(u, v)), [cx, cz] = centre(poly), dr = W(door[0], door[1]);
      plots.push({ id, name, kind, tier, quarter: q.id, poly, cx, cz, area: areaOf(poly), door: { x: dr[0], z: dr[1] }, floors });
    };
    // the landmark's plot: the corner, a different size in each district, its front corner cut off to face the middle
    const L = CITY.landmark + [4, -2, 6, 0][qi], l0 = H - L, gap = 9, ch = [0, 8, 16, 11][qi];
    const lm: Pt[] = ch ? [[l0 + ch, l0], [H, l0], [H, H], [l0, H], [l0, l0 + ch]] : [[l0, l0], [H, l0], [H, H], [l0, H]];
    const [lid, lname] = LANDMARKS[qi];
    add(lm, lid, lname, "landmark", [l0 + ch / 2 - 1.2, l0 + ch / 2 - 1.2], 6);
    roads.push({ ax: q.sx * (l0 - gap / 2), az: q.sz * (l0 - gap / 2), bx: q.sx * (l0 - gap / 2), bz: q.sz * H, w: 6 }, { ax: q.sx * (l0 - gap / 2), az: q.sz * (l0 - gap / 2), bx: q.sx * H, bz: q.sz * (l0 - gap / 2), w: 6 });
    // the rest of the quarter: three convex pieces round the landmark (a street's width off it), cut back from the roundabout
    const e = l0 - gap;
    let lots: Pt[][] = [[[A, A], [H, A], [H, e], [A, e]], [[A, e], [e, e], [e, H], [A, H]]];
    lots = lots.filter((p) => p.length >= 3);
    // the streets and lanes: every one splits whatever it crosses
    // the streets are the same everywhere and dead straight; the alleys are where it stops being a grid: two or three
    // through each band of blocks, each in its own place and a few degrees off square
    const cuts: Cut[] = [["H", RING[0], 0, 12, q.streets[0]], ["V", RING[0], 0, 12, q.streets[1]], ["H", RING[1], 0, 12, q.streets[2]], ["V", RING[1], 0, 12, q.streets[3]]];
    for (const type of ["H", "V"] as const) for (const [a, b] of SPANS) {
      const n = b - a > 50 ? 2 : 1;
      for (let k = 0; k < n; k++) cuts.push([type, a + (b - a) * ((k + 0.5) / n + (rng() - 0.5) * 0.24), (rng() - 0.5) * 11, 3.2 + rng() * 0.8]);
    }
    // each tier keeps to its own band of blocks, as in the first plan: low inside the first ring street, mid in the
    // middle block, high in a block beside the landmark
    const mid2 = (v: number) => v > RING[0] && v < RING[1];
    const inBand = (tier: Tier, p: Pt[]) => { const [cu, cv] = centre(p); return tier === "low" ? cu < RING[0] && cv < RING[0] : tier === "mid" ? mid2(cu) && mid2(cv) : (qi % 2 === 0 ? cu > RING[1] && mid2(cv) : cv > RING[1] && mid2(cu)); };
    const shopLot = new Map<Tier, Pt[]>();
    /** Once the streets are in (the blocks exist) and before the alleys: each shop takes a piece of its block big enough for its floor and a yard. */
    const reserve = () => {
      // the inner block wraps round the roundabout: it becomes three pieces fanned round it, each cut straight
      // across where the roundabout's pavement is (lots are convex shapes, and a bite out of a corner isn't)
      { const k = lots.findIndex((p) => inBand("low", p)), blk = lots[k], fan: Pt[][] = [];
        for (const [a0, a1] of [[0, 30], [30, 60], [60, 90]]) {
          let p = clip(blk, -Math.sin(a0 * R), Math.cos(a0 * R), 0);
          p = clip(p, Math.sin(a1 * R), -Math.cos(a1 * R), 0);
          p = clip(p, Math.cos((a0 + a1) / 2 * R), Math.sin((a0 + a1) / 2 * R), CITY.pavement);
          if (p.length >= 3) fan.push(p);
        }
        lots.splice(k, 1, ...fan); }
      const angle = (p: Pt[]) => { const [cu, cv] = centre(p); return Math.atan2(cv, cu) / R; };
      for (const tier of ["low", "mid", "high"] as Tier[]) {
        const [id, name, w, d] = SHOPS[tier][qi], built = BUILT.has(id);
        // (the low shop: a built one sits beside the avenue, the others in the middle piece of the fan)
        const k = lots.findIndex((p) => inBand(tier, p) && (tier !== "low" || (built ? angle(p) < 30 : angle(p) > 30 && angle(p) < 60)));
        if (k < 0) throw new Error(`${q.name}: no block for ${name}`);
        const block = lots[k], us = block.map((p) => p[0]), vs = block.map((p) => p[1]);
        const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
        // which way the shop's strip runs: across the way out from the middle (it alternates, so no two quarters match)
        // (a built shop: a strip along the block's north side (v0, in the south of the map), its width the plan's)
        const alongU = built ? false : tier === "high" ? u0 > RING[1] : (qi + (tier === "mid" ? 1 : 0)) % 2 === 0;
        const deep = built ? d + 3.6 : Math.min(w, d) + 4 + rng() * 2, wide = built ? w + 2.4 : Math.max(w, d) + 5 + rng() * 5, lane = 1.7;
        // the strip (the low shop's is the far half of its block: the near half is cut off by the roundabout)
        const s0 = built ? v0 : tier === "low" ? (alongU ? u1 : v1) - deep : alongU ? u0 : v0, s1 = s0 + deep;
        const c0 = tier === "low" ? (alongU ? v1 : u1) - wide - (built ? 0 : rng() * 6) : (alongU ? v0 : u0) + (built ? 3 : 0), c1 = c0 + wide;
        const band = (p: Pt[], lo: number, hi: number, u: boolean) => clip(clip(p, u ? 1 : 0, u ? 0 : 1, lo), u ? -1 : 0, u ? 0 : -1, -hi);
        const strip = band(block, s0, s1, alongU), plot = band(strip, c0, c1, !alongU);
        if (plot.length < 3 || !fits(plot, w, d)) throw new Error(`${q.name}: ${name} does not fit its block`);
        shopLot.set(tier, plot);
        // what's left of the block goes back in the pool (with a back lane's width off the shop)
        const rest = [band(block, -1e9, s0 - lane, alongU), band(block, s1 + lane, 1e9, alongU), band(strip, -1e9, c0 - lane, !alongU), band(strip, c1 + lane, 1e9, !alongU)];
        lots.splice(k, 1, ...rest.filter((p) => p.length >= 3 && areaOf(p) > 60));
      }
    };
    let nCut = 0;
    for (const [type, at, skew, width, name, span] of cuts) {
      if (nCut++ === 4) reserve();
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
        if (!mine(p)) { next.push(p); continue; }
        const a = clip(p, nu, nv, c + h), b = clip(p, -nu, -nv, -c + h);
        const keep = [a, b].filter((s) => s.length >= 3 && areaOf(s) > 60);
        // (a lane isn't driven through a lot it would only shave a sliver off; a street always goes through)
        if (keep.length === 2 || width > 5) next.push(...keep); else next.push(p);
      }
      lots = next;
      if (width > 5) {
        // drawn only inside its own quarter (from the avenue to the edge), and not across the roundabout
        let t0 = -400, t1 = 400;
        const lim = (p0: number, d: number, lo: number, hi: number) => { if (Math.abs(d) < 1e-9) return; let a = (lo - p0) / d, b = (hi - p0) / d; if (a > b) { const t = a; a = b; b = t; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); };
        lim(pu, du, 0, CITY.half); lim(pv, dv, 0, CITY.half);
        if (span) { const reach = at * Math.tan(span * R) + width / 2; t0 = Math.max(t0, -reach); t1 = Math.min(t1, reach); }
        // (step in from the end nearest the middle until clear of the roundabout)
        const clear = (t: number) => Math.hypot(pu + du * t, pv + dv * t) >= CITY.roadOut - 1;
        while (t0 < t1 && !clear(t0)) t0 += 1;
        while (t1 > t0 && !clear(t1)) t1 -= 1;
        if (t1 - t0 > 10) roads.push({ ax: q.sx * (pu + du * t0), az: q.sz * (pv + dv * t0), bx: q.sx * (pu + du * t1), bz: q.sz * (pv + dv * t1), w: width - 3, name });
      }
    }
    // not every lot a perfect rectangle: a corner cut off here, a front set back there, the odd one tapered
    lots = lots.map((p) => {
      const roll = rng(), [cu, cv] = centre(p);
      if (areaOf(p) < 220 || roll > 0.62) return p;
      const k = Math.floor(rng() * p.length), c0 = p[k];
      let out = p;
      if (roll < 0.34) { // a corner cut off (3 to 7 m)
        const dx = cu - c0[0], dz = cv - c0[1], l = Math.hypot(dx, dz) || 1, cutBy = 3 + rng() * 4;
        out = clip(p, dx / l, dz / l, (c0[0] * dx + c0[1] * dz) / l + cutBy);
      } else if (roll < 0.5) { // one side set back (2 to 4 m)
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
    const used = new Set<number>(), dist = (p: Pt[]) => Math.hypot(...centre(p));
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
      if (BUILT.has(id)) { const us = p.map((c) => c[0]), vs = p.map((c) => c[1]); door = [(Math.min(...us) + Math.max(...us)) / 2, Math.min(...vs) - 1.8]; }
      add(p, id, name, "shop", door, tier === "high" ? 3 : 2, tier);
    };
    pick("low"); pick("mid"); pick("high");
    // everything else: homes and businesses by the district's character, and PLACES where a building would be dull
    const HOMES: LotKind[][] = [["shut", "terrace", "shut", "flats"], ["terrace", "terrace", "terrace", "flats"], ["works", "garage", "works", "shut"], ["flats", "terrace", "flats", "flats"]];
    const PLACES: LotKind[][] = [["yard", "green", "carpark", "court"], ["allotments", "green", "playground", "carpark"], ["yard", "carpark", "yard", "court"], ["green", "green", "playground", "carpark"]];
    lots.forEach((p, k) => {
      if (used.has(k)) return;
      const a = areaOf(p), d = dist(p), roll = rng();
      // near the roundabout half the lots are places; odd little lots always are
      const open = a < 150 || roll < (d < 85 ? 0.5 : d < 125 ? 0.26 : 0.16);
      const kind = open ? PLACES[qi][Math.floor(rng() * 4)] : HOMES[qi][Math.floor(rng() * 4)];
      add(p, `${q.id}-${k}`, "", kind, centre(p), open ? 0 : kind === "flats" ? 3 + Math.floor(rng() * 3) : kind === "works" ? 1 + Math.floor(rng() * 2) : 2 + Math.floor(rng() * 2));
    });
  });

  // the four forts: one to a quarter of the roundabout's ring, its gate onto the market plaza
  const fr = (CITY.fortsIn + CITY.fortsOut) / 2, c = Math.SQRT1_2;
  const forts: Fort[] = DISTRICTS.map((q, slot) => ({ slot, x: q.sx * fr * c, z: q.sz * fr * c, r: (CITY.fortsOut - CITY.fortsIn) / 2, gate: { x: q.sx * (CITY.plaza + 1) * c, z: q.sz * (CITY.plaza + 1) * c } }));
  const sr = CITY.plaza - 4;
  const stalls: Stall[] = [{ id: "sell", name: "SELL", x: 0, z: sr }, { id: "buy", name: "BUY", x: sr, z: 0 }, { id: "craft", name: "CRAFT", x: 0, z: -sr }, { id: "scrap", name: "SCRAP", x: -sr, z: 0 }];
  return { plots, forts, stalls, roads, districts: DISTRICTS.map(({ id, name, blurb, sx, sz }) => ({ id, name, blurb, sx, sz })) };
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
