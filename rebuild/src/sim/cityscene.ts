// TRASHINGTON 350, BUILT (RB6): the plan in city.ts turned into the parts a map is made of: streets, the roundabout
// with the four forts and the market's four stalls, every building as an upright shape on its own irregular outline
// (with windows, doors and a roof), the open places furnished (car parks, greens, allotments, playgrounds, scrapyards,
// ball courts), street lamps and trees, and the four shops whose floorplans exist (the other eight are shells with
// their sign up). Collision is the solid parts; everything else is dressing.
// A first, grey-box-plus pass: it is meant to be WALKED, timed and judged before any of it is refined.
import { grandOutside } from "./fronts43.js"; import { SITES } from "./trouble.js"; import { SMALL_SHOPS, WASHERS } from "./shops7.js"; import { toPlan, toWorld, toYaw } from "./shops.js"; import { FINDS, type FindKind, type FindSpot } from "./finds.js"; import { kindOf } from "./loot.js"; import { DROP } from "./stockroll.js";
import { SQUARE, SQ_ROAD, plotBox, squareGround, squareStands, merchant, padOf, standOf } from "./square.js";
import { BENCH, BENCH_ON, benchBlock } from "./bench.js";
import { facade } from "./facade.js";
import { FUTURE, HALLS, stuffed } from "./future.js";
import { ARCH, RESTYLED, floorsFor, newTown, restyle } from "./archi.js";
/** (RB29) what the restyled buildings got (for the tests and the report) */
export const restyled: { cls: string; kind: string; fronts: number; shops: number; escapes: number; balconies: number; turrets: number }[] = [];
/** what each ordinary building was dealt (for the tests and the report) */
export const designs: { roof: number; front: number; extras: string[] }[] = [];
import { buildCity, classAt, clip, inside, onRoad, CITY, OPEN, BUILT, RIVET_AT, ROADW, ROAD_DROP, type Plot, type Pt } from "./city.js";
import { WALL_T, type PlacedShop } from "./shops.js";
import { ALL_SHOPS } from "./shops2.js";
import { STATION, policeBaysOf } from "./station.js";
import { P, signPart, emitShop, makeOut, type Mat, type Part, type Out, type MapMeta } from "./parts.js";

const R = Math.PI / 180;
function rngOf(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const bounds = (p: Pt[]) => { const xs = p.map((c) => c[0]), zs = p.map((c) => c[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; };
const mid = (p: Pt[]): Pt => { let x = 0, z = 0; for (const c of p) { x += c[0]; z += c[1]; } return [x / p.length, z / p.length]; };
/** a convex outline pulled in by `t` metres on every side */
function inset(p: Pt[], t: number): Pt[] {
  const [cx, cz] = mid(p);
  let out = p;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez);
    if (l < 1e-6) continue;
    let nx = -ez / l, nz = ex / l;
    if (nx * (cx - a[0]) + nz * (cz - a[1]) < 0) { nx = -nx; nz = -nz; }
    out = clip(out, nx, nz, nx * a[0] + nz * a[1] + t);
    if (out.length < 3) return [];
  }
  return out;
}
/** an upright shape on an outline */
function prism(poly: Pt[], y0: number, h: number, mat: Mat, o: Partial<Part> = {}): Part {
  const b = bounds(poly);
  return P("prism", (b.x0 + b.x1) / 2, y0 + h / 2, (b.z0 + b.z1) / 2, b.x1 - b.x0, h, b.z1 - b.z0, mat, { poly, wonk: 0, ...o });
}
const disc = (x: number, z: number, r: number, n = 20): Pt[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r] as Pt);


/** Little businesses on the ground floors of ordinary buildings: cartoon parody names only (many from the old game). */
const BUSINESS = ["BAGELS & BEAGLES", "KNOCK-OFF WATCHES", "SOCKS N STUFF", "DISCOUNT SOUP", "NAIL IT", "PHONE BONES", "WIGS WIGS WIGS", "TOTALLY LEGIT CASH",
  "USED MATTRESS WORLD", "DOLLAR DOLLAR", "CRUMBS BAKERY", "LAUNDRO-MAAAT", "PET ROCKS", "GOLD 4 CASH 4 GOLD", "TAXIDERMY TIM", "SPEEDY KEYS", "THRIFTY THREADS",
  "SHOE GOO", "MANNEQUIN MADNESS", "CHEAP ANTIQUES", "PRETZEL LOGIC", "VIDEO RENTALS (STILL)", "BAIT & TACKLE & CAKE", "FAKE PLANTS", "LOST & FOUND & SOLD", "DENTIST?",
  "TUXEDO RENTALS", "MYSTERY MEAT DELI", "DONUT WORRY", "RAT TRAP DEPOT", "HATS (JUST HATS)", "SECOND-HAND SOAP", "BEANS BEANS BEANS", "A SHOP", "CLOSING DOWN SINCE 1987",
  "THE SPARE BUTTON", "HAIR TODAY", "FRYING TONIGHT", "ODD SOCKS ONLY", "BARGAIN BUCKET", "YE OLDE VAPE", "KEBABYLON", "CUTS BOTH WAYS", "LOAF ACTUALLY"];
const POSTERS = ["LOST: ONE DUCK", "VOTE BIN FOR MAYOR", "NO BALL GAMES", "CASH 4 TAT", "MISSING SOCK", "BIG SALE (ISH)"];
/** (RB39.5) Trashington's by-laws, two lines each */
const BYLAWS = [["NO RUNNING", "BEFORE NOON"], ["PIGEONS MUST", "BE ON A LEAD"], ["DO NOT READ", "THIS SIGN"], ["NO WHISTLING", "AT THE BANK"], ["QUEUE HERE", "FOR NOTHING"], ["WIPE YOUR FEET", "ON LEAVING"]] as const;
const TAGS = ["BANDITZ WOZ ERE", "DUCK 4 MAYOR", "UP THE FORTS", "BIN DAY IS A LIE", "NOT ART", "WET PAINT"];
/** shopfront colours: [fascia board, letters, awning] */
const FRONTS: [string, string, Mat][] = [["#c8351f", "#f4efe2", "canvasRed"], ["#1f6fb5", "#f4efe2", "island"], ["#2f8f5a", "#f4efe2", "leaf"], ["#f2bd2c", "#2a2622", "gold"], ["#2a2622", "#f2bd2c", "canvasWhite"], ["#6b4c9a", "#ffe14a", "sofa"], ["#f4efe2", "#c8351f", "canvasWhite"]];

export function buildCityScene(): { plan: ReturnType<typeof buildCity>; meta: MapMeta; placed: PlacedShop[]; out: Out } {
  const wire: [number, number, number, number][] = []; // (RB43.7) every run of chain-link
  newTown(); restyled.length = 0;
  const plan = buildCity(), rng = rngOf(3506), out = makeOut(), { parts, pools } = out;
  const add = (...p: Part[]) => { parts.push(...p); };
  const sign = (...a: Parameters<typeof signPart>) => add(signPart(...a));
  const H = CITY.half, TILE = 58;

  // ---------------------------------------------------------------- the ground (v7): everything stands at one level, and the
  // ROADS are sunk 14 cm into it, so the pavements are raised with a kerb face, as the original game's were. The ground
  // is laid in pieces that leave the roads out: the blocks with their pavements, quarter by quarter.
  const AV = ROADW.avenue, ST = ROADW.street, RD = -ROAD_DROP, OUT = 126 + ST / 2, LINES = [0, 72, -72, 126, -126];
  { const cols: [number, number][] = [[AV / 2, 72 - ST / 2], [72 + ST / 2, 126 - ST / 2], [OUT, H]], gaps: [number, number][] = [[0, AV / 2], [72 - ST / 2, 72 + ST / 2], [126 - ST / 2, OUT]]; // (RB26.1: the last one: past the outer ring street's corners there was no ground at all, and you saw the sky)
    const slab = (sx: number, sz: number, u: [number, number], v: [number, number]) => { for (let a = u[0]; a < u[1] - 0.01; a += TILE) for (let b = v[0]; b < v[1] - 0.01; b += TILE) { const w = Math.min(TILE, u[1] - a), d = Math.min(TILE, v[1] - b); add(P("box", sx * (a + w / 2), -0.05, sz * (b + d / 2), w, 0.1, d, "paving", { flat: true, wonk: 0 }));
        // (its edge down to the tarmac: where no kerb stone stands, at the corners of junctions, this is the kerb's face)
        const x = sx * (a + w / 2), z = sz * (b + d / 2);
        for (const e of [-1, 1]) { add(P("box", x + e * (w / 2 - 0.04), -0.08, z, 0.08, 0.16, d, "kerb", { noInk: true, wonk: 0 })); add(P("box", x, -0.08, z + e * (d / 2 - 0.04), w, 0.16, 0.08, "kerb", { noInk: true, wonk: 0 })); } } };
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      cols.forEach((u, i) => cols.forEach((v, k) => { if (i || k) slab(sx, sz, u, v); }));
      for (const g of gaps) { slab(sx, sz, g, cols[2]); slab(sx, sz, cols[2], g); } // (the outer band runs across the avenues' and the first ring street's lines)
      if (SQUARE) { slab(sx, sz, [SQ_ROAD[0], cols[0][1]], [AV / 2, cols[0][1]]); slab(sx, sz, [AV / 2, SQ_ROAD[0]], [SQ_ROAD[1], cols[0][1]]); continue; } // (RB27.0: an L round the square's road)
      // the block by the roundabout: a fan of pieces from its far corner, round the circle of the roundabout's road
      const c: Pt = [sx * cols[0][1], sz * cols[0][1]], a0 = Math.asin(AV / 2 / CITY.roadOut), n = 14;
      const edge: Pt[] = [[sx * cols[0][1], sz * AV / 2]];
      for (let k = 0; k <= n; k++) { const a = a0 + ((Math.PI / 2 - 2 * a0) * k) / n; edge.push([sx * Math.cos(a) * CITY.roadOut, sz * Math.sin(a) * CITY.roadOut]); }
      edge.push([sx * AV / 2, sz * cols[0][1]]);
      for (let k = 0; k < edge.length - 1; k++) add(prism([c, edge[k], edge[k + 1]], -0.1, 0.1, "paving", { flat: true }));
      // (and its four straight edges down to the tarmac, as the other blocks have)
      { const lo = AV / 2, hi = cols[0][1], r0 = Math.cos(a0) * CITY.roadOut, m1 = (r0 + hi) / 2, l1 = hi - r0, m2 = (lo + hi) / 2, l2 = hi - lo;
        add(P("box", sx * m1, -0.08, sz * (lo + 0.04), l1, 0.16, 0.08, "kerb", { noInk: true, wonk: 0 }), P("box", sx * (lo + 0.04), -0.08, sz * m1, 0.08, 0.16, l1, "kerb", { noInk: true, wonk: 0 }));
        add(P("box", sx * (hi - 0.04), -0.08, sz * m2, 0.08, 0.16, l2, "kerb", { noInk: true, wonk: 0 }), P("box", sx * m2, -0.08, sz * (hi - 0.04), l2, 0.16, 0.08, "kerb", { noInk: true, wonk: 0 })); }
    } }
  // the two avenues and the two ring streets: sunk tarmac, a kerb stone along each edge, a broken white line down the middle
  const road = (ax: number, az: number, bx: number, bz: number, w: number) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 29)), alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k, l = len / n;
      add(P("box", x, RD - 0.05, z, alongX ? l : w, 0.1, alongX ? w : l, "road", { flat: true, wonk: 0 }));
      for (let j = 0; j < Math.floor(l / 6); j++) { const o = (j + 0.5) * 6 - l / 2;
        // Break lane paint at the junction and leave room for each crossing.
        if (LINES.some(c => Math.abs((alongX ? x : z) + o - c) < 8)) continue;
        add(P("box", x + (alongX ? o : 0), RD + 0.006, z + (alongX ? 0 : o), alongX ? 2.4 : 0.16, 0.01, alongX ? 0.16 : 2.4, "gold", { flat: true, wonk: 0, tint: 1.05 })); } // (yellow, as the old game's were)
    }
    // Split both edges exactly at intersecting road boundaries. Sampling
    // a kerb's midpoint used to leave ends poking out across the junction.
    const start=alongX?ax:az, end=alongX?bx:bz;
    const lo=Math.min(start,end), hi=Math.max(start,end);
    const strip=(from:number,to:number)=>{
      if(to-from<.01) return;
      const pieces=Math.ceil((to-from)/4), length=(to-from)/pieces;
      for(let i=0;i<pieces;i++) for(const side of [-1,1]){
        const centre=from+(i+.5)*length, offset=side*(w/2+.14);
        const x=alongX?centre:ax+offset, z=alongX?az+offset:centre;
        add(P("box",x,(RD+.02)/2,z,alongX?length:.28,.02-RD,alongX?.28:length,"kerb",{wonk:0}));
      }
    };
    let cursor=lo;
    for(const crossing of [...LINES].sort((a,b)=>a-b)){
      const half=(crossing===0?AV:ST)/2;
      if(crossing+half<=lo || crossing-half>=hi) continue;
      strip(cursor,crossing-half);
      cursor=crossing+half;
    }
    strip(cursor,hi);
  };
  // (v6: nothing crosses the outer band: the avenues and the first ring street stop at the outer ring street)
  for (const s of [1, -1]) { road(0, s * (SQUARE ? SQ_ROAD[1] : CITY.roadOut), 0, s * OUT, AV); road(s * (SQUARE ? SQ_ROAD[0] : CITY.roadOut), 0, s * OUT, 0, AV); }
  for (const s of [1, -1]) { road(-OUT, s * 72, OUT, s * 72, ST); road(s * 72, -OUT, s * 72, OUT, ST); road(-OUT, s * 126, OUT, s * 126, ST); road(s * 126, -OUT, s * 126, OUT, ST); }
  // (the landmarks' grounds are laid further down, once the lamps, trees and fences exist)

  // ---------------------------------------------------------------- the roundabout: the road, the green, the market plaza
  const RB = 72, ring = (r0: number, r1: number, i: number, n = RB): Pt[] => { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2; return [[Math.cos(a0) * r0, Math.sin(a0) * r0], [Math.cos(a0) * r1, Math.sin(a0) * r1], [Math.cos(a1) * r1, Math.sin(a1) * r1], [Math.cos(a1) * r0, Math.sin(a1) * r0]]; };
  if (SQUARE) squareGround({ P, add, prism, RD, pools });
  else for (let i = 0; i < RB; i++) { // the ring of tarmac (sunk like the streets), with a kerb stone inside and out
    add(prism(ring(CITY.kerb, CITY.roadOut, i), RD - 0.02, 0.02, "road", { flat: true }));
    add(prism(ring(CITY.kerb - 0.28, CITY.kerb, i), RD, 0.03 - RD, "kerb"));
    const a = ((i + 0.5) / RB) * Math.PI * 2, off = Math.min(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) * CITY.roadOut;
    if (off > AV / 2 + 0.4) add(prism(ring(CITY.roadOut, CITY.roadOut + 0.28, i), RD, 0.02 - RD, "kerb")); // (open where the avenues come in)
    if (i % 3 === 0) add(prism(ring((CITY.kerb + CITY.roadOut) / 2 - 0.08, (CITY.kerb + CITY.roadOut) / 2 + 0.08, i * 2, RB * 2), RD + 0.002, 0.008, "white", { flat: true })); // the lane line
  }
  if (!SQUARE) add(prism(disc(0, 0, CITY.kerb - 0.2, RB), -0.1, 0.114, "grass", { flat: true }), prism(disc(0, 0, CITY.plaza, 48), 0, 0.022, "paving", { flat: true, tint: 1.08 }));
  for (let i = 0; i < (SQUARE ? 0 : 4); i++) { // a paved path from each avenue to the market, and a zebra crossing over the roundabout's road
    const a = i * Math.PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), mid = (CITY.plaza + CITY.kerb) / 2, len = CITY.kerb - CITY.plaza + 0.4;
    add(P("box", c * mid, 0.017, s * mid, c ? len : 3.4, 0.012, c ? 3.4 : len, "paving", { flat: true, wonk: 0, tint: 0.93 }));
    for (const e of [-1.82, 1.82]) add(P("box", c * mid + (c ? 0 : e), 0.03, s * mid + (c ? e : 0), c ? len : 0.24, 0.06, c ? 0.24 : len, "kerb", { wonk: 0 }));
    for (let k = 0; k < 8; k++) { const r = CITY.kerb + 0.7 + k * 1.05; add(P("box", c * r, RD + 0.008, s * r, c ? 0.55 : 3.6, 0.01, c ? 3.6 : 0.55, "white", { flat: true, wonk: 0 })); }
  }
  // the forts' plots (room to grow: a worn patch 9 m across), the forts' own collision, their bank mats, a lantern each
  const forts = plan.forts.map((f) => ({ x: f.x, z: f.z, mat: { x: f.x, z: f.z - 2.9, r: 1.9 } }));
  forts.forEach((f, i) => {
    if (!SQUARE) { const mid = Math.atan2(f.z, f.x), n = 10, half = 29 * R; // its slice of the green: from near the plaza out to near the kerb
      for (let k = 0; k < n; k++) { const a0 = mid - half + (2 * half * k) / n, a1 = mid - half + (2 * half * (k + 1)) / n, r0 = CITY.plaza + 3.5, r1 = CITY.kerb - 3.5; add(prism([[Math.cos(a0) * r0, Math.sin(a0) * r0], [Math.cos(a0) * r1, Math.sin(a0) * r1], [Math.cos(a1) * r1, Math.sin(a1) * r1], [Math.cos(a1) * r0, Math.sin(a1) * r0]], 0, 0.06, "dirt", { flat: true })); } }
    // (RB37: the starter box is part of level 1 now, solid walls and all: forts.ts)
    pools.push({ x: f.x - 0.86, z: f.z - 1.7, r: 2.6 });
    // (RB23.1) the fence, the gate, the building and the taped ring are drawn PER LEVEL by sim/forts.ts: here is only what never changes
    const old = (_p: Part) => {}; // (the old fence's planks: still rolled, so the rest of the city's dice fall as they did)
    if (SQUARE) { // (RB37: a new plot has a real fence from the start, by level: forts.ts. This low kerb of a wall stays under it, so what people walk round never changes)
      const b = plotBox(f), front = f.z < 0 ? b.z1 : b.z0, back = f.z < 0 ? b.z0 : b.z1, w = (x0: number, z0: number, x1: number, z1: number) => add(P("box", (x0 + x1) / 2, 0.42, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.14, 0.85, Math.abs(z1 - z0) + 0.14, "wood", { solid: true, hidden: true }));
      w(b.x0, back, b.x1, back); w(b.x0, front, b.x0, back); w(b.x1, front, b.x1, back); w(b.x0, front, f.x - 1.96, front); w(f.x + 1.96, front, b.x1, front);
    } else { // a really trashy little fence round its land (Blake): scrap planks, waist high, no two alike, a gateway to the market
      const mid = Math.atan2(f.z, f.x), half = 29 * R, r0 = CITY.plaza + 3.5, r1 = CITY.kerb - 3.5, at = (a: number, r: number): Pt => [Math.cos(a) * r, Math.sin(a) * r];
      const run = (a: Pt, b: Pt) => {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.5) return;
        const ex = (b[0] - a[0]) / len, ez = (b[1] - a[1]) / len, ry = Math.atan2(-ez, ex), nx = -ez * 0.07, nz = ex * 0.07;
        add(prism([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], 0, 0.85, "wood", { solid: true, hidden: true }));
        old(P("box", (a[0] + b[0]) / 2, 0.5 + (rng() - 0.5) * 0.1, (a[1] + b[1]) / 2, len, 0.09, 0.06, "woodDark", { ry, rz: (rng() - 0.5) * 0.06, wonk: 0 }));
        for (let t = 0.25; t < len - 0.1; t += 0.56 + rng() * 0.16) { if (rng() < 0.08) continue; const h = 0.7 + rng() * 0.5, roll = rng(); old(P("box", a[0] + ex * t, h / 2, a[1] + ez * t, 0.42 + rng() * 0.12, h, 0.05, roll < 0.5 ? "wood" : roll < 0.75 ? "woodDark" : roll < 0.9 ? "cardboard" : "tin", { ry, rz: (rng() - 0.5) * 0.3, wonk: 0, tint: 0.8 + rng() * 0.35 })); }
      };
      const n = 8;
      for (let k = 0; k < n; k++) { const a0 = mid - half + (2 * half * k) / n, a1 = mid - half + (2 * half * (k + 1)) / n; run(at(a0, r1), at(a1, r1)); if (k !== 3 && k !== 4) run(at(a0, r0), at(a1, r0)); }
      run(at(mid - half, r0), at(mid - half, r1)); run(at(mid + half, r0), at(mid + half, r1));
      for (const a of [mid - half / 4, mid + half / 4]) { const [gx, gz] = at(a, r0); add(P("cyl", gx, 0.75, gz, 0.16, 1.5, 0.16, "woodDark", { solid: true, hidden: true })); } // the gateposts
    }
    // (two marker flags in the fort's colour at the front corners of its plot
  });
  // the market: four stalls round the plaza, each with its back to an avenue and its counter to the middle
  const STALL: Record<string, [string, string, Mat]> = { sell: ["SELL", "#c8351f", "canvasRed"], buy: ["BUY", "#1f6fb5", "island"], craft: ["CRAFT", "#8a6a12", "gold"], scrap: ["SCRAP", "#3a3640", "metal"] };
  let sellPad = { x: 0, z: 0, r: 2.3 }, buyPad = { x: 0, z: 0, r: 2.3 }, buyKeeper = { x: 0, z: 0, yaw: 0 };
  if (SQUARE) { sellPad = padOf(merchant("sell")); buyPad = padOf(merchant("gear")); buyKeeper = standOf(merchant("gear")); }
  for (const st of SQUARE ? [] : plan.stalls) {
    const [word, ink, cloth] = STALL[st.id];
    // which way it faces (toward the middle), and a turn of its pieces to match
    const fx = -Math.sign(Math.round(st.x)), fz = -Math.sign(Math.round(st.z)), side = fx !== 0;
    const T = (dx: number, dz: number): [number, number] => (fz < 0 ? [st.x + dx, st.z + dz] : fz > 0 ? [st.x - dx, st.z - dz] : fx < 0 ? [st.x + dz, st.z - dx] : [st.x - dz, st.z + dx]);
    const B = (dx: number, y: number, dz: number, w: number, h: number, d: number, mat: Mat, o: Partial<Part> = {}) => { const [x, z] = T(dx, dz); add(P("box", x, y, z, side ? d : w, h, side ? w : d, mat, o)); };
    B(0, 0.5, 0, 3.6, 1.0, 0.9, "wood", { solid: true });
    B(0, 1.03, 0, 3.9, 0.08, 1.15, "woodDark");
    for (const dx of [-1.85, 1.85]) for (const dz of [-0.55, 0.75]) { const [x, z] = T(dx, dz); add(P("cyl", x, 1.45, z, 0.13, 2.9, 0.13, "woodDark", { solid: true })); }
    for (let i = 0; i < 6; i++) B(-1.75 + i * 0.7, 2.98, 0.05, 0.7, 0.07, 2.3, i % 2 ? "canvasWhite" : cloth);
    B(0, 2.25, -0.59, 2.45, 0.95, 0.05, "woodDark");
    { const [x, z] = T(0, -0.63); sign(x, 2.25, z, 2.3, 0.8, Math.atan2(fx, fz), word, "#f1e2b6", ink, { glow: true }); }
    { const [x, z] = T(1.6, -0.9); add(P("ball", x, 2.2, z, 0.32, 0.36, 0.32, "glass", { glow: true, wonk: 0 })); pools.push({ x, z, r: 3.4 }); }
    const [px, pz] = T(0, -3.2);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; add(P("box", px + Math.cos(a) * 2.3, 0.032, pz + Math.sin(a) * 2.3, 0.75, 0.012, 0.16, i % 2 ? "tape" : cloth, { ry: -a + Math.PI / 2, flat: true, wonk: 0 })); }
    if (st.id === "sell") sellPad = { x: px, z: pz, r: 2.3 };
    if (st.id === "buy") { buyPad = { x: px, z: pz, r: 2.3 }; const [kx, kz] = T(0, 0.95); buyKeeper = { x: kx, z: kz, yaw: Math.atan2(fx, fz) }; }
  }
  // (RB43: no plinth and no golden duck in the square any more: Blake "explicitly dislikes" it. It only ever turns up for SUDDEN DEATH, when the richest are level: `Sim.suddenStart`. The old map without the square keeps its own, for the older tests)
  if (!SQUARE) add(P("box", 0, 0.12, 0, 1.9, 0.24, 1.9, "woodDark", { solid: true }));

  // ---------------------------------------------------------------- street lamps, trees, bins
  let posts = 0;
  const lamp = (x: number, z: number) => {
    if (ARCH && RESTYLED(x, z)) { // (RB29) the square's own lamp-post, simplified: a foot, a green post with brass on it, and a globe
      add(P("cyl", x, 1.6, z, 0.16, 3.2, 0.16, "leafDark", { solid: true, color: 0x1a5445 })); add(P("hex", x, 0.2, z, 0.46, 0.4, 0.46, "leafDark", { color: 0x103d32 })); add(P("hex", x, 0.46, z, 0.34, 0.12, 0.34, "gold", { color: 0xd9a542, noInk: true })); add(P("hex", x, 2.9, z, 0.3, 0.12, 0.3, "gold", { color: 0xd9a542, noInk: true }));
      add(P("ball", x, 3.42, z, 0.54, 0.56, 0.54, "glass", { glow: true, color: 0xffe2a0 })); add(P("hex", x, 3.78, z, 0.2, 0.16, 0.2, "gold", { color: 0xd9a542, noInk: true })); pools.push({ x, z, r: 4.6 });
      if (++posts % 4 === 1) { // (RB39.5) the city's by-laws, on an enamel plate over your head, to be read from either side as you walk by. (Every fourth lamp: a joke on every post is wallpaper)
        const [a, b] = BYLAWS[Math.floor(posts / 4) % BYLAWS.length], up = [0, 72, 126].some((d) => Math.abs(Math.abs(x) - d) < 9), px = up ? 0.72 : 0, pz = up ? 0 : 0.72, [w, d] = up ? [1.16, 0.05] : [0.05, 1.16];
        add(P("box", x + px, 2.42, z + pz, w, 0.56, d, "metal", { color: 0xb8862f, wonk: 0 }));
        for (const q of [1, -1]) for (const [t, y] of [[a, 2.54], [b, 2.3]] as const) sign(x + px + (up ? 0 : q * 0.04), y, z + pz + (up ? q * 0.04 : 0), 1.08, 0.23, up ? (q > 0 ? 0 : Math.PI) : q * Math.PI / 2, t, "#163a2e", "#f0dca0"); }
      return;
    }
    add(P("cyl", x, 1.7, z, 0.16, 3.4, 0.16, "woodDark", { solid: true }));
    add(P("box", x, 3.5, z, 0.42, 0.46, 0.42, "glass", { glow: true, wonk: 0 }));
    pools.push({ x, z, r: 4.6 });
  };
  const tree = (x: number, z: number, s: number) => {
    add(P("cyl", x, 1.1 * s, z, 0.42 * s, 2.2 * s, 0.42 * s, "trunk", { solid: true }));
    add(P("ball", x, 3.0 * s, z, 3.0 * s, 2.3 * s, 3.0 * s, "leaf"));
    add(P("ball", x + 0.8 * s, 3.9 * s, z + 0.3 * s, 2.0 * s, 1.7 * s, 2.0 * s, "leafDark"));
  };
  // (RB38) THINGS YOU CAN SEARCH (finds.ts). With the square they are drawn by the renderer, because a lid that flies open can't be part of the street's one mesh; what is solid about them stays here.
  const oldLook = new Set<Part>(), newLook: Part[] = [], indoors = new Set<FindSpot>(), finds: FindSpot[] = [], findBox = new Map<FindSpot, Part>(), walls: { a: Pt; b: Pt; l: number; mx: number; mz: number; nx: number; nz: number; cls: Plot["cls"] }[] = [];
  const find = (kind: FindKind, x: number, z: number, yaw: number, solid?: [number, number]): boolean => {
    if (!SQUARE) return false; const cls = classAt(x, z); finds.push({ kind, x, z, yaw, cls });
    if (solid) { const b = P("box", x, FINDS[kind].h / 2, z, solid[0], FINDS[kind].h, solid[1], "metal", { solid: true, hidden: true }); add(b); findBox.set(finds[finds.length - 1], b); } return true;
  };
  const bin = (x: number, z: number) => { if (find("bin", x, z, Math.abs(x) > Math.abs(z) ? (z > 0 ? Math.PI : 0) : x > 0 ? -Math.PI / 2 : Math.PI / 2, [0.6, 0.6])) return; add(P("cyl", x, 0.5, z, 0.62, 1.0, 0.62, "leafDark", { solid: true })); add(P("cyl", x, 1.03, z, 0.7, 0.08, 0.7, "roof")); };
  for (const s of [1, -1]) for (let d = 54; d < 120; d += 24) { // down both sides of both avenues
    const side = (Math.round(d / 24) % 2 ? 1 : -1) * 4.45;
    lamp(side, s * d); lamp(s * d, side);
    if (d % 48 < 24) { tree(-side, s * (d + 9), 0.45 + rng() * 0.12); tree(s * (d + 9), -side, 0.45 + rng() * 0.12); }
    else { bin(-side, s * (d + 6)); bin(s * (d + 6), -side); }
  }
  for (const d of [72, 126]) for (const s of [1, -1]) for (let t = -d + 14; t < d - 8; t += 34) { if (Math.abs(t) < 12) continue; lamp(t, s * (d + 3.45)); lamp(s * (d + 3.45), t); }
  if (SQUARE) squareStands({ P, add, prism, RD, pools });
  else for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; lamp(Math.cos(a) * 45.6, Math.sin(a) * 45.6); } // round the roundabout
  // more growing on the green (Blake: "a bit more vegetation like grass and bushes"): bushes and flower beds in the strips
  // between the forts' land and the paths, and a hedge of them just inside the kerb
  let propId = 0;
  const bush = (x: number, z: number, sc: number) => { add(P("ball", x, 0.45 * sc, z, 1.5 * sc, 1.0 * sc, 1.4 * sc, "leafDark", { solid: true, smash: ++propId })); add(P("ball", x + 0.5 * sc, 0.62 * sc, z + 0.3 * sc, 1.0 * sc, 0.8 * sc, 1.0 * sc, "leaf", { smash: propId })); };
  const flowers = (x: number, z: number) => { add(prism(disc(x, z, 0.9, 8), 0.02, 0.05, "soil", { flat: true })); for (let k = 0; k < 6; k++) { const a = k * 1.05 + x, r = 0.25 + (k % 3) * 0.22; add(P("ball", x + Math.cos(a) * r, 0.22, z + Math.sin(a) * r, 0.22, 0.22, 0.22, (["canvasRed", "gold", "canvasWhite", "sofa"] as Mat[])[k % 4], { noInk: true })); add(P("cyl", x + Math.cos(a) * r, 0.1, z + Math.sin(a) * r, 0.04, 0.2, 0.04, "leafDark", { noInk: true })); } };
  const tuft = (x: number, z: number) => { for (let k = 0; k < 4; k++) add(P("cone", x + (k % 2) * 0.16 - 0.08, 0.2, z + ((k >> 1) * 0.16) - 0.08, 0.14, 0.4 + (k % 3) * 0.08, 0.14, k % 2 ? "leaf" : "leafDark", { noInk: true, rz: (k - 1.5) * 0.12 })); };
  for (let i = 0; i < (SQUARE ? 0 : 4); i++) for (const s of [-1, 1]) {
    const ax = i * Math.PI / 2;
    for (const [off, r, what] of [[10.5, 19, "bush"], [9, 24, "flowers"], [11.5, 28.5, "bush"], [13, 16.4, "tuft"], [8.4, 31.6, "tuft"], [12.4, 22, "tuft"], [10, 26.4, "tuft"]] as const) {
      const a = ax + s * off * R, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (what === "bush") bush(x, z, 0.9 + rng() * 0.4); else if (what === "flowers") flowers(x, z);
      else if (off === 10) {
        const smash = ++propId, alongX = i % 2 === 0;
        const plank = (u:number, y:number, v:number, w:number, h:number, d:number, solid=false) =>
          add(P("box", x+(alongX?u:v),y,z+(alongX?v:u),alongX?w:d,h,alongX?d:w,"woodDark",{smash,solid,wonk:0}));
        plank(0,.39,0,1.7,.16,.64);
        for (const u of [-.66,.66]) plank(u,.21,0,.14,.42,.5);
        for (const y of [.65,.84]) plank(0,y,.26,1.7,.14,.1);
        add(P("box",x,.455,z,alongX?1.7:.64,.91,alongX?.64:1.7,"woodDark",{smash,solid:true,hidden:true}));
      } else tuft(x, z);
    }
  }
  for (let a = 0; a < (SQUARE ? 0 : 360); a += 12) { const off = Math.min(a % 90, 90 - (a % 90)); if (off < 8) continue; const r = CITY.kerb - 1.5 + (a % 24 ? 0.25 : -0.2), x = Math.cos(a * R) * r, z = Math.sin(a * R) * r; if (a % 36 === 0) flowers(x, z); else add(P("ball", x, 0.4, z, 1.5, 0.95, 1.3, a % 24 ? "leafDark" : "leaf", {solid:true,smash:++propId})); }
  for (let i = 0; i < (SQUARE ? 0 : 4); i++) { const a = (i + 0.5) * Math.PI / 2; tree(Math.cos(a) * 30.5, Math.sin(a) * 30.5 + (Math.sin(a) > 0 ? 2 : 0), 1); }

  /** (RB38) the floors over a small shop: the same kit as every other building, from the first floor up, solid */
  /** `over`: the flats start this high (RB39: a small shop with an upstairs of its own has their first floor; its front is still dressed as the building's was) */
  function upstairs(pl: Plot, body: Pt[], F: number, over = 3.4, room?: { x0: number; x1: number; z0: number; z1: number }) {
    let seed = (Math.imul(Math.round(pl.cx * 10) + 7919, 2654435761) ^ Math.round(pl.cz * 10)) >>> 0; const dice = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, [cx, cz] = mid(body), y0 = over, H = F * 3 + 0.4 - y0;
    const walls = body.map((a, i) => { const b = body[(i + 1) % body.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez) || 1; let nx = -ez / l, nz = ex / l; if (nx * (cx - a[0]) + nz * (cz - a[1]) > 0) { nx = -nx; nz = -nz; } const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, next = neighbour(mx + nx * 0.7, mz + nz * 0.7, pl);
      return { i, a, b, l, nx, nz, mx, mz, ry: Math.atan2(-ez, ex), face: Math.atan2(nx, nz), over: next ? Math.max(2, (OPEN.has(next.kind) || next.kind === "shop" ? next.floors : floorsFor(next.cls, next.floors)) + 1) : 0, street: !next && !walledIn(mx + nx * 2.2, mz + nz * 2.2, pl), alley: [2, 3.2, 4.6, 6].some((d) => !!neighbour(mx + nx * d, mz + nz * d, pl)) }; }).filter((w) => w.l > 1 && w.over < F);
    const got: Part[] = [], did = restyle({ walls, body, floors: F, h: F * 3 + 0.4, cls: pl.cls, industrial: false, arcade: true, rng: dice, add: (p) => got.push(p), prism, inset, pool: () => {} });
    add(prism(body, y0, H, "townBrick", { solid: true, hue: did.hue }));
    if (room) { const b = bounds(body), h = y0 - 3.4; for (const [x0, z0, x1, z1] of [[b.x0, b.z0, room.x0, b.z1], [room.x1, b.z0, b.x1, b.z1], [room.x0, b.z0, room.x1, room.z0], [room.x0, room.z1, room.x1, b.z1]]) add(P("box", (x0 + x1) / 2, 3.4 + h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0, "townBrick", { solid: true, hue: did.hue, wonk: 0 })); } { const lid = inset(body, 0.22); if (lid.length >= 3) add(prism(lid, F * 3 + 0.4, 0.06, "roof", { flat: true })); } add(...got);
  }
  // ---------------------------------------------------------------- every lot: a building, a place, a shop or a landmark
  const placed: PlacedShop[] = [];
  const solidPlots = plan.plots.filter((p) => !OPEN.has(p.kind));
  /** is this spot inside some building's lot? (a wall right up against the next building gets no windows) */
  /** the building whose lot this spot is in (a wall against a LOWER neighbour still shows above its roof) */
  const neighbour = (x: number, z: number, self?: Plot) => solidPlots.find((p) => p !== self && Math.abs(x - p.cx) < 60 && Math.abs(z - p.cz) < 60 && inside(p.poly, x, z));
  const walledIn = (x: number, z: number, self?: Plot) => solidPlots.some((p) => p !== self && Math.abs(x - p.cx) < 60 && Math.abs(z - p.cz) < 60 && inside(p.poly, x, z));
  const windows = (poly: Pt[], floors: number, base: number, lit: number, ground: "door" | "shut" | "none" | "open", tall = false, self?: Plot, shopSide = -1) => {
    // (RB10: the original game's windows, drawn by the shader: look.ts `glazed`. Each is one flat piece that carries its
    //  own random number, its style and how pale its frame is. The styles go with the class of the street.)
    const cls = self?.cls ?? "mid", frame = cls === "high" ? 0.95 : cls === "mid" ? (rng() < 0.6 ? 0.9 : 0.1) : rng() < 0.3 ? 0.75 : 0.05, wall = floors >= 8 && cls === "high" && rng() < 0.6;
    const styleOf = (): number => { const r = rng(); return wall ? 7 : cls === "low" ? (r < 0.35 ? 0 : r < 0.53 ? 4 : r < 0.66 ? 5 : r < 0.84 ? 2 : 1) : cls === "mid" ? (r < 0.32 ? 3 : r < 0.56 ? 1 : r < 0.76 ? 2 : 0) : tall ? (r < 0.34 ? 6 : r < 0.62 ? 2 : 0) : (r < 0.4 ? 2 : r < 0.6 ? 1 : 0); };
    const [cx, cz] = mid(poly);
    let longest = 0, li = 0;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > longest) { longest = l; li = i; } });
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez);
      if (l < 4.5) return;
      let nx = -ez / l, nz = ex / l;
      if (nx * (cx - a[0]) + nz * (cz - a[1]) > 0) { nx = -nx; nz = -nz; }
      // (RB17, Blake: "just a big brick wall... no windows": a wall against a neighbour is blank only as high as the
      //  neighbour stands. Above its roof the wall is in plain view, so it gets its windows, and some ivy lower down.)
      const next = neighbour((a[0] + b[0]) / 2 + nx * 0.7, (a[1] + b[1]) / 2 + nz * 0.7, self);
      const over = next ? (next.kind === "landmark" ? 99 : Math.max(2, next.floors + 1)) : 0;
      if (over >= floors) return;
      const n = Math.floor(l / 3.3), ry = Math.atan2(-ez, ex);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = a[0] + ex * t + nx * 0.05, z = a[1] + ez * t + nz * 0.05;
        if (over && k % 3 === 1 && rng() < 0.5) { const hgt = 1.6 + rng() * 2.6; add(P("box", x + nx * 0.04, base + over * 3 - 0.2 + hgt / 2, z + nz * 0.04, 1.6 + rng() * 1.4, hgt, 0.16, rng() < 0.5 ? "leafDark" : "leaf", { ry, noInk: true, wonk: 0 })); } // ivy up from the neighbour's roof
        for (let f = Math.max(ground === "none" ? 0 : 1, over); f < floors; f++) {
          const st = styleOf(), on = st !== 4 && st !== 5 && rng() < lit;
          add(P("box", x, base + f * 3 + (tall ? 1.6 : 1.72), z, wall ? 3.2 : tall ? 1.6 : 1.45, wall ? 2.9 : tall ? 2.3 : 1.7, 0.1, "window", { ry, noInk: true, wonk: 0, pat: on ? 16 : 15, data: [rng(), st / 8, frame] }));
          // near eye level the windows get a sill, and now and then an air-con box or a window box of flowers
          if (f <= 2 && !wall) {
            add(P("box", x + nx * 0.08, base + f * 3 + (tall ? 0.4 : 0.82), z + nz * 0.08, tall ? 1.9 : 1.75, 0.12, 0.28, "kerb", { ry, wonk: 0 }));
            const r = rng();
            if (r < 0.07) add(P("box", x + nx * 0.3, base + f * 3 + 0.72, z + nz * 0.3, 0.8, 0.5, 0.55, "metal", { ry, wonk: 0 }));
            else if (r < 0.13) { add(P("box", x + nx * 0.22, base + f * 3 + 1.14, z + nz * 0.22, 1.2, 0.22, 0.3, "wood", { ry, noInk: true, wonk: 0 })); add(P("box", x + nx * 0.22, base + f * 3 + 1.34, z + nz * 0.22, 1.1, 0.22, 0.26, r < 0.1 ? "canvasRed" : "leaf", { ry, noInk: true, wonk: 0 })); }
          }
        }
        if (!over && ground !== "none" && ground !== "open" && i !== shopSide) {
          if (i === li && k === Math.floor(n / 2)) add(P("box", x, base + 1.15, z, 1.2, 2.3, 0.12, "door", { ry, noInk: true, wonk: 0, pat: 18, data: [rng(), 0, frame] }));
          else if (ground === "shut") add(P("box", x, base + 1.45, z, 2.0, 1.7, 0.1, "wood", { ry, noInk: true, wonk: 0, pat: 15, data: [rng(), (k % 3 ? 4 : 5) / 8, frame] })); // boarded up, or dark with a pane out
          else { const st = styleOf(); add(P("box", x, base + 1.6, z, 1.45, 1.6, 0.1, "window", { ry, noInk: true, wonk: 0, pat: st !== 4 && st !== 5 && rng() < lit ? 16 : 15, data: [rng(), st / 8, frame] })); }
        }
      }
    });
  };
  /** a random spot inside an outline, at least `m` metres in from its edge */
  const spot = (poly: Pt[], m: number): Pt | null => {
    const inn = inset(poly, m);
    if (inn.length < 3) return null;
    const b = bounds(inn);
    for (let i = 0; i < 20; i++) { const x = b.x0 + rng() * (b.x1 - b.x0), z = b.z0 + rng() * (b.z1 - b.z0); if (inside(inn, x, z) && !SITES.some((q) => Math.abs(q.x - x) < 7 && Math.abs(q.z - z) < 7)) return [x, z]; } // (RB43: never where a lorry pulls in)
    return null;
  };
  const wallSign = (pl: Plot, body: Pt[], y: number, h: number, text: string, board: string, ink: string, glow: boolean) => {
    // on the side of the building nearest its front door
    let best = 0, bd = Infinity;
    body.forEach((a, i) => { const b = body[(i + 1) % body.length], d = Math.hypot((a[0] + b[0]) / 2 - pl.door.x, (a[1] + b[1]) / 2 - pl.door.z), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 6 && d < bd) { bd = d; best = i; } });
    const a = body[best], b = body[(best + 1) % body.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez), [cx, cz] = mid(body);
    let nx = -ez / l, nz = ex / l;
    if (nx * (cx - a[0]) + nz * (cz - a[1]) > 0) { nx = -nx; nz = -nz; }
    const w = Math.min(l - 1, 1.5 + text.length * h * 0.5);
    // (on a board that stands proud of the wall, so the windows behind it don't show through the words)
    add(P("box", (a[0] + b[0]) / 2 + nx * 0.12, y, (a[1] + b[1]) / 2 + nz * 0.12, w + 0.5, h + 0.4, 0.24, "woodDark", { ry: Math.atan2(-ez, ex), wonk: 0 }));
    sign((a[0] + b[0]) / 2 + nx * 0.26, y, (a[1] + b[1]) / 2 + nz * 0.26, w, h, Math.atan2(nx, nz), text, board, ink, { glow });
    return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, nx, nz, ry: Math.atan2(-ez, ex) };
  };

  for (const pl of plan.plots) {
    if (OPEN.has(pl.kind) && pl.kind !== "arcade") { furnish(pl); continue; }
    if ((pl.kind === "shop" || pl.kind === "station") && BUILT.has(pl.id)) {
      // a shop with a floorplan: stood on the north side of its plot, its door to the street
      // (it faces the street on the side of its block nearest the middle: north in the south of the map, south in the north)
      const own = pl.kind === "station" ? STATION : ALL_SHOPS.find((s) => s.id === pl.id)!, sp = FUTURE && !["station", "bass", "bowl", "bearly", "rivet"].includes(pl.kind === "station" ? "station" : pl.id) ? stuffed(own) : own, b = bounds(pl.poly), mx = (b.x0 + b.x1) / 2;
      if (pl.id === RIVET_AT.id) { // (RB18: its own site, not a strip of a block: see RIVET_AT)
        const s: PlacedShop = { plan: sp, xEast: RIVET_AT.x, zFront: RIVET_AT.z, turn: 3 };
        placed.push(s); emitShop(s, out);
        continue;
      }
      { const yard = inset(pl.poly, -1.6), back = pl.cz < 0 ? b.z0 + 0.5 : b.z1 - 0.5; // (so the strip round a shop reads as its service yard, not as left-over paving)
        if (yard.length >= 3) add(prism(yard, 0, 0.01, "tarmac", { flat: true, tint: 0.84 })); // (kept well under the shop's own floor: two faces at one height flicker)
        for (let k = 0; k < 3; k++) add(P("ball", b.x0 + 0.8 + k * 0.55, 0.28, back, 0.66, 0.56, 0.66, "black", { tint: 1.4 }));
        add(P("box", b.x1 - 0.7, 0.3, back, 0.6, 0.6, 0.6, "crate")); add(P("box", b.x1 - 0.6, 0.82, back, 0.44, 0.44, 0.44, "cardboard")); }
      const mz = (b.z0 + b.z1) / 2;
      const s: PlacedShop = pl.faceX ? (pl.cx > 0 ? { plan: sp, xEast: b.x0 + 1.1 + WALL_T, zFront: mz + sp.W / 2, turn: 1 } : { plan: sp, xEast: b.x1 - 1.1 - WALL_T, zFront: mz - sp.W / 2, turn: 3 }) : pl.cz < 0 ? { plan: sp, xEast: mx + sp.W / 2, zFront: b.z1 - 1.1 - WALL_T } : { plan: sp, xEast: mx - sp.W / 2, zFront: b.z0 + 1.1 + WALL_T, turn: 2 };
      placed.push(s);
      emitShop(s, out); if (RESTYLED(pl.cx, pl.cz) && (pl.id === "bowl" || pl.id === "bearly" || pl.id === "bass")) grandOutside(s, add, prism, (x, y, z, w, h, ry, text, board, ink) => sign(x, y, z, w, h, ry, text, board, ink)); // (RB43)
      if (pl.kind === "station" && SQUARE) for (const b of policeBaysOf(s)) { // (RB43) a police car lives in the driveway on each side: bay lines, a post with a plate, two bollards at the mouth
        const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), rx = fz, rz = -fx, at = (f: number, r: number): [number, number] => [b.x + fx * f + rx * r, b.z + fz * f + rz * r], along = Math.abs(fx) > 0.5, bar = (f: number, r: number, l: number, across: boolean) => { const [x, z] = at(f, r), w = across === along ? 0.1 : l, d = across === along ? l : 0.1; add(P("box", x, 0.035, z, w, 0.012, d, "gold", { flat: true, wonk: 0, noInk: true })); };
        for (const r of [-1.16, 1.16]) bar(0, r, 4.9, false); bar(-2.45, 0, 2.32, true); for (const f of [2.9, 3.5, 4.1]) bar(f, 0, 1.7, true);
        const out = (r: number) => Math.abs(toPlan(s, ...at(0, r))[0] - s.plan.W / 2), side = out(1) > out(-1) ? 1 : -1; // (the side away from the building)
        const [px, pz] = at(3.35, side * 1.42); add(P("cyl", px, 1.15, pz, 0.1, 2.3, 0.1, "metal", { color: 0x1a5445 })); const yaw = b.yaw; add(P("box", px, 2.35, pz, along ? 0.06 : 1.12, 0.66, along ? 1.12 : 0.06, "metal", { color: 0x16244f, wonk: 0 }));
        for (const [t, y] of [["POLICE ONLY", 2.48], ["YES, EVEN YOU", 2.2]] as const) sign(px + fx * 0.045, y, pz + fz * 0.045, 1.02, t === "POLICE ONLY" ? 0.27 : 0.18, yaw, t, "#16244f", "#f6bf2e");
        for (const r of [-1.38, 1.38]) { const [x, z] = at(2.75, r); add(P("hex", x, 0.42, z, 0.17, 0.84, 0.17, "metal", { color: 0x16244f })); add(P("hex", x, 0.72, z, 0.19, 0.12, 0.19, "gold", { noInk: true })); }
      }
      continue;
    }
    // (RB38) A SMALL BUSINESS: its room on the ground, brick round what is left of the lot, and the flats that were always over it
    if (pl.kind === "nook") {
      const plan = SMALL_SHOPS.find((q) => q.id === pl.id)!, b = bounds(pl.poly), T = WALL_T, M = 0.12, flush = !!plan.corner || !!plan.windows?.some((w) => w.side) || plan.doors.some((d) => d.side === "left"), mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2;
      // (a shop with a side of its own, a corner's or a lane's, stands right on that corner of its lot: its left, looking in)
      const s: PlacedShop = pl.face === "N" ? { plan, xEast: flush ? b.x1 - M - T : mx + plan.W / 2, zFront: b.z1 - M - T } : pl.face === "S" ? { plan, xEast: flush ? b.x0 + M + T : mx - plan.W / 2, zFront: b.z0 + M + T, turn: 2 }
        : pl.face === "W" ? { plan, xEast: b.x0 + M + T, zFront: flush ? b.z1 - M - T : mz + plan.W / 2, turn: 1 } : { plan, xEast: b.x1 - M - T, zFront: flush ? b.z0 + M + T : mz - plan.W / 2, turn: 3 };
      placed.push(s); emitShop(s, out);
      const [ax, az] = toWorld(s, -T, -T - M), [bx, bz] = toWorld(s, plan.W + T, plan.D + T), r = { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) };
      for (const [x0, z0, x1, z1] of [[b.x0, b.z0, r.x0, b.z1], [r.x1, b.z0, b.x1, b.z1], [r.x0, b.z0, r.x1, r.z0], [r.x0, r.z1, r.x1, b.z1]].slice(0, plan.through ? 2 : 4)) if (Math.min(x1 - x0, z1 - z0) > (flush ? 0.13 : 0.03)) add(P("box", (x0 + x1) / 2, 1.7, (z0 + z1) / 2, x1 - x0, 3.4, z1 - z0, "townBrick", { solid: true, hue: plan.paint, wonk: 0 }));
      if (plan.id === "gilded") { // (RB43: a gatehouse of three floors over the arch at each end; between them only the glass, render/nook43.ts)
        for (const [z0, z1] of [[b.z1 - 3.9, b.z1], [b.z0, b.z0 + 3.9]]) upstairs(pl, [[b.x0, z0], [b.x1, z0], [b.x1, z1], [b.x0, z1]], 4, 4.4); continue; }
      { const two = !!plan.shed && plan.shed > 5, F = Math.max(two ? 3 : 2, floorsFor(pl.cls, Math.max(2, Math.round(pl.floors)))), [cx0, cz0] = toWorld(s, 0, 0), [cx1, cz1] = toWorld(s, plan.W, plan.D);
        upstairs(pl, pl.poly.map(([x, z]) => [x, z] as Pt), F, two ? plan.shed! + 0.15 : 3.4, two ? { x0: Math.min(cx0, cx1), x1: Math.max(cx0, cx1), z0: Math.min(cz0, cz1), z1: Math.max(cz0, cz1) } : undefined); }
      if (ARCH && RESTYLED(mx, mz) && (pl.id === "battery" || pl.id === "reel")) add(P("art", b.x0 - 0.03, 1.95, (b.z0 + b.z1) / 2 - 0.4, Math.min(4.4, b.z1 - b.z0 - 1.5), 2.6, 0.02, "sign", { ry: -Math.PI / 2, art: pl.id === "battery" ? "adRacc" : "adSoap", wonk: 0 })); // (RB39.4: a bare wall the length of the shop, facing everybody on the pavement: an old advert, as on any other side street)
      if (pl.id === "suds" && SQUARE) for (const k of WASHERS.open) { const [x, z] = toWorld(s, WASHERS.u + k * WASHERS.pitch + 0.39, WASHERS.v + 0.33); finds.push({ kind: "washer", x, z, yaw: toYaw(0, -1, s), cls: pl.cls }); indoors.add(finds[finds.length - 1]); }
      continue;
    }
    // (RB17 stage C) the benchmark block: BELL DELI, LAST STOP VIDEO and RIVET HARDWARE, in the new art direction
    // (RB19.1: RIVET HARDWARE took their corner, so the pair stand one block down the same avenue, across the ring
    //  street: the same two buildings MIRRORED, so the deli still has the corner and the tape still hangs over the avenue)
    if (BENCH_ON && pl.kind !== "landmark" && inside(pl.poly, BENCH.x, BENCH.z)) {
      const b = bounds(pl.poly), M = b.z0 + b.z1, mine: { x: number; z: number; r: number }[] = [];
      const flip = (p: Part) => { p.z = M - p.z; if (p.shape === "sign") p.ry = Math.PI - (p.ry ?? 0); else { if (p.ry) p.ry = -p.ry; if (p.rx) p.rx = -p.rx; } if (p.poly) p.poly = (p.poly as Pt[]).map(([x, z]) => [x, M - z] as Pt).reverse(); add(p); };
      benchBlock(b, flip, prism, mine, rng, true);
      for (const q of mine) pools.push({ x: q.x, z: M - q.z, r: q.r });
      continue;
    }
    { const h = pl.kind === "landmark" ? HALLS.find((q) => q.plan.id === pl.id) : undefined; if (h) { placed.push(h); emitShop(h, out); continue; } } // (RB29.2, the load test only)
    const body = inset(pl.poly, pl.kind === "landmark" ? 1.2 : 0.12);
    if (body.length < 3) continue;
    if (pl.kind === "landmark") {
      const LOOK: Record<string, [Mat, string, string, number]> = { museum: ["stone", "#f1e2b6", "#2a2622", 26], bank: ["concrete", "#1b2040", "#f2bd2c", 44], casino: ["brickDark", "#2a0a14", "#ffd23c", 46], hotel: ["wallHigh", "#f4efe2", "#8a6a12", 54], ballet: ["render", "#5a0f1c", "#f2bd2c", 24] };
      const [mat, board, ink, h] = LOOK[pl.id];
      const hue = ({ museum: 0x5a5048, bank: 0x3a4660, casino: 0x5a2630, hotel: 0x2c3048, ballet: 0x5a2a3c } as Record<string, number>)[pl.id]; // (RB17: dark and rich, like the rest of the city)
      add(prism(body, 0, h, mat, { hue, solid: true }));
      add(prism(inset(body, -0.5), h, 0.7, "roof"));
      add(prism(inset(body, 4), h + 0.7, 6, mat, { hue, tint: 0.9 }));
      { const top = inset(body, 9); if (top.length >= 3) add(prism(top, h + 6.7, 5, mat, { hue, tint: 0.82 })); }
      if (pl.id === "ballet") { // the stage tower at the corner end, and a gold dome over the front of house
        const b = bounds(body), far = Math.abs(b.z0) > Math.abs(b.z1) ? b.z0 : b.z1, sgn = far === b.z0 ? 1 : -1;
        add(prism([[b.x0 + 3, far + sgn * 3], [b.x1 - 3, far + sgn * 3], [b.x1 - 3, far + sgn * 26], [b.x0 + 3, far + sgn * 26]], h, 14, mat, { hue, tint: 0.86 }));
        add(P("ball", (b.x0 + b.x1) / 2, h + 2, far + sgn * (b.z1 - b.z0 - 14), 22, 14, 22, "gold"));
      }
      windows(body, Math.floor(h / 3), 0, 0.45, "door", pl.id !== "bank", pl);
      const at = wallSign(pl, body, 6.2, 2.4, pl.name, board, ink, true);
      // a grand way in: two columns and a canopy, and the word on the door
      for (const o of [-2.9, 2.9]) add(P("cyl", at.x + at.nx * 1.3 + Math.cos(at.ry) * o, 2.2, at.z + at.nz * 1.3 - Math.sin(at.ry) * o, 0.6, 4.4, 0.6, "stone", { solid: true, tint: 1.5 }));
      add(P("box", at.x + at.nx * 1.0, 4.55, at.z + at.nz * 1.0, 7, 0.4, 2.6, "roof", { ry: at.ry }));
      sign(at.x + at.nx * 0.09, 3.3, at.z + at.nz * 0.09, 3.6, 0.8, Math.atan2(at.nx, at.nz), "SHUT (FOR NOW)", "#2a2622", "#f4efe2");
      add(P("box", at.x + at.nx * 0.06, 1.3, at.z + at.nz * 0.06, 2.8, 2.6, 0.14, "door", { ry: at.ry, noInk: true, wonk: 0, pat: 18, data: [0.5, 0, 0.9] }));
      pools.push({ x: at.x + at.nx * 3, z: at.z + at.nz * 3, r: 6 });
      continue;
    }
    if (pl.kind === "shop") {
      // a shop whose floorplan isn't drawn yet: its building and its sign, shut
      const mat: Mat = pl.tier === "low" ? "wallLow" : pl.tier === "mid" ? "wallMid" : "wallHigh", h = pl.floors * 3.2;
      add(prism(body, 0, h, mat, { solid: true }));
      add(prism(inset(body, -0.35), h, 0.35, "roof"));
      windows(body, pl.floors, 0, 0.3, "shut");
      const ink = pl.tier === "low" ? "#c8351f" : pl.tier === "mid" ? "#1f6fb5" : "#8a6a12";
      const at = wallSign(pl, body, 4.1, 1.3, pl.name, "#f4efe2", ink, true);
      sign(at.x + at.nx * 0.09, 2.0, at.z + at.nz * 0.09, 3.4, 0.6, Math.atan2(at.nx, at.nz), "OPENING SOON", "#2a2622", "#ffd23c");
      pools.push({ x: at.x + at.nx * 2.5, z: at.z + at.nz * 2.5, r: 3.6 });
      continue;
    }
    // somewhere people live or work, dressed as its class: LOW worn (dark brick, tin, boarded fronts, few lights),
    // MID tidy (brick and render, awnings, chimneys), HIGH refined (pale stone, tall windows, a gold cornice)
    const cls = pl.cls, f = pl.floors;
    // (RB29) a building in the new architecture is worked out in full the old way first, and all of that but its solid walls thrown away: the city's dice
    // must fall the same, or restyling one building would change every one after it
    const mark = parts.length, poolMark = pools.length, fresh = RESTYLED(pl.cx, pl.cz);
    // (the old game's mix of walls by tier: low = grimy brick, whitewash, tin, concrete, clapboard; mid = render, brick, clapboard, tile; high = stone)
    const mats: Mat[] = cls === "low" ? (pl.kind === "works" || pl.kind === "garage" ? ["tin", "concrete", "tin", "brickDark"] : ["brickDark", "brickDark", "whitewash", "concrete", "clapboard", "brick"]) : cls === "mid" ? ["render", "brick", "clapboard", "tiles", "whitewash", "render", "brick"] : ["stone", "stone", "stone", "concrete", "tiles"];
    const mat = mats[Math.floor(rng() * mats.length)], tint = 0.92 + rng() * 0.16;
    // (RB17, Blake: "I don't want light contrast colors... darker": every building gets its own rich, dark colour, by
    //  what it's made of and the class of its street. No white, cream or pale yellow walls anywhere.)
    const brickish = mat === "brick" || mat === "brickDark" || mat === "whitewash";
    const HUES = cls === "high" ? [0x3c3a46, 0x26304f, 0x3f2a48, 0x1f4a3e, 0x4a3f3c, 0x2c3440, 0x4a2830]
      : brickish ? [0x7a2e2a, 0x8f4a30, 0x6e3a2e, 0x86322c, 0x9a4e34, 0x5a3a36, 0x74402c]
      : mat === "tin" ? [0x3f5f66, 0x4a5568, 0x55606a, 0x3a5a4e]
      : mat === "concrete" ? [0x55525c, 0x4f5560, 0x5e5650]
      : [0x64395e, 0x2f6b6e, 0x2f3f6e, 0x2f5a46, 0x4a5568, 0x7a3a4a, 0x35506a, 0x5c3a5a];
    const hue = HUES[Math.floor(rng() * HUES.length)];
    const arcade = pl.kind === "arcade", y0 = arcade ? 3.4 : 0, h = f * 3 + 0.4 - y0;
    add(prism(body, y0, h, mat, { solid: true, tint, color: hue, bold: true })); // (RB18: plain flat colour, as on the first three shops; facade.ts adds the few brick marks) // (RB17: the heavy outline on every building's silhouette)
    { const lid = inset(body, 0.22); void rng(); if (lid.length >= 3) add(prism(lid, y0 + h, 0.06, "roof", { flat: true })); } // (the roof's tar; the roofline itself is the building's design: facade.ts)
    if (arcade) { // a walk-through ground floor: the building stands on legs
      add(prism(body, 0, 0.024, "paving", { flat: true, tint: 0.88 }));
      const legs = inset(body, 0.55);
      for (const [x, z] of legs) add(P("cyl", x, 1.7, z, 0.6, 3.4, 0.6, cls === "high" ? "stone" : "concrete", { solid: true }));
      const c = mid(body); pools.push({ x: c[0], z: c[1], r: 4 });
      // walls down its two longest sides (you walk through the short ends), strip lights, posters and a stall inside
      const edges = body.map((a, i) => ({ a, b: body[(i + 1) % body.length] })).map((e) => ({ ...e, l: Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) })).sort((p, q) => q.l - p.l).slice(0, 2);
      edges.forEach((e, k) => {
        const ex = (e.b[0] - e.a[0]) / e.l, ez = (e.b[1] - e.a[1]) / e.l;
        let nx = -ez, nz = ex; if (nx * (c[0] - e.a[0]) + nz * (c[1] - e.a[1]) < 0) { nx = -nx; nz = -nz; }
        add(prism([e.a, e.b, [e.b[0] + nx * 0.3, e.b[1] + nz * 0.3], [e.a[0] + nx * 0.3, e.a[1] + nz * 0.3]], 0, 3.4, mat, { solid: true, tint: tint * 0.85, color: hue }));
        const mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[1] + e.b[1]) / 2, face = Math.atan2(nx, nz);
        sign(mx + nx * 0.34 - ex * 2.2, 1.7, mz + nz * 0.34 - ez * 2.2, 1.5, 1.9, face, k ? "LOST: ONE DUCK" : "NO LOITERING", k ? "#ffe27a" : "#c8351f", k ? "#2a2622" : "#f4efe2");
        sign(mx + nx * 0.34 + ex * 2.2, 1.6, mz + nz * 0.34 + ez * 2.2, 1.7, 1.3, face, k ? "CASH 4 TAT" : "BIG SALE (ISH)", "#f4efe2", k ? "#1f6fb5" : "#8a6a12");
        add(P("box", mx + nx * 0.6, 3.3, mz + nz * 0.6, Math.abs(ex) > 0.7 ? e.l * 0.6 : 0.2, 0.08, Math.abs(ex) > 0.7 ? 0.2 : e.l * 0.6, "glass", { glow: true, wonk: 0 }));
        if (k === 0) { // a stall against this wall
          const sx2 = mx + nx * 1.0, sz2 = mz + nz * 1.0, along = Math.abs(ex) > 0.7;
          add(P("box", sx2, 0.5, sz2, along ? 2.4 : 0.8, 1.0, along ? 0.8 : 2.4, "wood", { solid: true })); add(P("box", sx2, 2.2, sz2, along ? 2.8 : 1.4, 0.08, along ? 1.4 : 2.8, "canvasRed"));
          for (let i = 0; i < 4; i++) add(P("box", sx2 + (along ? -0.8 + i * 0.55 : 0), 1.12, sz2 + (along ? 0 : -0.8 + i * 0.55), 0.3, 0.24, 0.3, (["gold", "island", "leaf", "canvasWhite"] as Mat[])[i], { noInk: true }));
        }
      });
    }
    if (f >= 6) { const c = inset(body, 2.2); if (c.length >= 3) add(prism(c, y0 + h + 0.3, 2.6, mat, { tint: tint * 0.9, color: hue, bold: true })); } // a stepped top on the tall ones
    else if (cls !== "high" && rng() < 0.5) { const c = spot(body, 1.6); if (c) add(P("box", c[0], y0 + h + 0.9, c[1], 0.7, 1.4, 0.7, cls === "low" ? "tin" : "brickDark")); } // a chimney or a flue
    if (cls === "high" && f >= 2) add(prism(inset(body, -0.14), 3.3, 0.26, mat, { color: hue, tint: 1.5 })); // a string course over the ground floor
    // ---- the street side (RB9, Blake: "very bland and not lived in... texture and life"): which of its walls face a street
    const sides: { i: number; a: Pt; b: Pt; l: number; nx: number; nz: number; mx: number; mz: number; ry: number; face: number }[] = [];
    { const [cx, cz] = mid(body);
      body.forEach((a, i) => {
        const b = body[(i + 1) % body.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez);
        if (l < 5) return;
        let nx = -ez / l, nz = ex / l;
        if (nx * (cx - a[0]) + nz * (cz - a[1]) > 0) { nx = -nx; nz = -nz; }
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (!walledIn(mx + nx * 0.7, mz + nz * 0.7, pl) && !walledIn(mx + nx * 2.2, mz + nz * 2.2, pl)) sides.push({ i, a, b, l, nx, nz, mx, mz, ry: Math.atan2(-ez, ex), face: Math.atan2(nx, nz) });
      }); }
    sides.sort((p, q) => q.l - p.l);
    const front = sides[0];
    const industrial = pl.kind === "works" || pl.kind === "garage";
    let shopSide = -1;
    if (front && !arcade && !industrial && rng() < (cls === "low" ? 0.6 : cls === "mid" ? 0.85 : 0.7)) {
      // a little business on the ground floor: a fascia with its name, an awning, a lit window of stock, a door
      shopSide = front.i;
      const name = BUSINESS[Math.floor(rng() * BUSINESS.length)];
      const k = name.length % FRONTS.length, [board, ink, cloth] = FRONTS[k];
      const W = Math.min(front.l - 0.8, 9.5), ex = Math.cos(-front.ry), ez = Math.sin(-front.ry) * -1, out = (d: number, t = 0): Pt => [front.mx + front.nx * d + (front.b[0] - front.a[0]) / front.l * t, front.mz + front.nz * d + (front.b[1] - front.a[1]) / front.l * t];
      void ex; void ez;
      { const [x, z] = out(0.14); add(P("box", x, 3.25, z, W, 0.95, 0.22, "woodDark", { ry: front.ry, wonk: 0 })); }
      { const [x, z] = out(0.27); sign(x, 3.25, z, Math.min(W - 0.4, 0.8 + name.length * 0.34), 0.62, front.face, name, board, ink, { glow: cls !== "low" }); }
      // (a striped awning, the glass with its stock along the bottom, and the door: all drawn by the shader, each with its black frame)
      { const [x, z] = out(0.8); add(P("box", x, 2.72, z, W, 0.12, 1.4, cloth, { ry: front.ry, rx: 0, wonk: 0, pat: 19 })); }
      { const [x, z] = out(0.09, -0.7); add(P("box", x, 1.42, z, W - 2.2, 2.0, 0.14, "window", { ry: front.ry, noInk: true, wonk: 0, pat: 17, data: [rng(), 0, cls === "high" ? 0.9 : 0.08] })); }
      { const [x, z] = out(0.09, W / 2 - 0.8); add(P("box", x, 1.2, z, 1.25, 2.4, 0.14, "door", { ry: front.ry, noInk: true, wonk: 0, pat: 18, data: [rng(), 0, cls === "high" ? 0.9 : 0.1] })); }
      { const [x, z] = out(0.2); add(P("box", x, 0.2, z, W + 0.3, 0.4, 0.3, cls === "high" ? "stone" : "concrete", { ry: front.ry, wonk: 0 })); } // the plinth under the glass
      { const [x, z] = out(0.3, W / 2 + 0.2); if (W < front.l - 1.6) add(P("cyl", x, h / 2, z, 0.16, h, 0.16, "metal", { noInk: true })); } // its drainpipe
      pools.push({ x: front.mx + front.nx * 2, z: front.mz + front.nz * 2, r: 3.2 });
    } else if (front && !arcade) { // no shop: a drainpipe, and on the worn streets a poster or a tag
      const [x, z] = [front.a[0] + front.nx * 0.12 + (front.b[0] - front.a[0]) * 0.04, front.a[1] + front.nz * 0.12 + (front.b[1] - front.a[1]) * 0.04];
      add(P("cyl", x, h / 2, z, 0.16, h, 0.16, "metal", { noInk: true }));
    }
    // (RB18) its DESIGN: a roofline, a rhythm to its front and a handful of extras, each one of several (facade.ts)
    if (!arcade) { const d = facade({ body, sides, floors: f, y0, h, cls, hue, industrial, hasShop: shopSide >= 0, brick: brickish, rng, add, prism, inset }); designs.push(d); }
    // posters and tags on the other street walls, bins and crates at the kerb, tanks and aerials on the roofs
    for (const sd of sides.slice(shopSide >= 0 ? 1 : 0, 3)) {
      const r = rng();
      if (cls === "low" && r < 0.4) { const t = TAGS[Math.floor(rng() * TAGS.length)], col = (["#ff5a8a", "#7dff5a", "#2fb6ff", "#ffe14a"] as const)[Math.floor(rng() * 4)]; sign(sd.mx + sd.nx * 0.15, 1.5, sd.mz + sd.nz * 0.15, Math.min(sd.l - 1, 0.6 + t.length * 0.3), 0.8, sd.face, t, col, "#1b1420"); }
      else if (cls !== "high" && r < 0.62) { const t = POSTERS[Math.floor(rng() * POSTERS.length)]; sign(sd.mx + sd.nx * 0.15 + (sd.b[0] - sd.a[0]) / sd.l * 1.4, 1.7, sd.mz + sd.nz * 0.15 + (sd.b[1] - sd.a[1]) / sd.l * 1.4, 1.2, 1.5, sd.face, t, "#f7efdc", "#c8351f"); }
      if (rng() < (cls === "high" ? 0.12 : 0.34)) { const t = (rng() - 0.5) * (sd.l - 2), x = sd.mx + sd.nx * 0.55 + (sd.b[0] - sd.a[0]) / sd.l * t, z = sd.mz + sd.nz * 0.55 + (sd.b[1] - sd.a[1]) / sd.l * t;
        const what = rng() < 0.5; if (SQUARE) { const c = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1; if (!what) rng(); find(what ? "bin" : c < 0.56 ? "crate" : "box", x, z, Math.atan2(sd.nx, sd.nz)); }
        else if (what) { add(P("cyl", x, 0.5, z, 0.6, 1.0, 0.6, cls === "low" ? "black" : "leafDark", { tint: 1.3 })); add(P("cyl", x, 1.03, z, 0.66, 0.07, 0.66, "roof")); }
        else { add(P("box", x, 0.3, z, 0.6, 0.6, 0.6, "crate")); if (rng() < 0.5) add(P("box", x + 0.1, 0.85, z, 0.5, 0.5, 0.5, "cardboard")); } }
    }
    if (SQUARE && !arcade) for (const sd of sides.slice(shopSide >= 0 ? 1 : 0, 3)) if (sd.l >= 5 && (Math.abs(sd.nx) < 0.05 || Math.abs(sd.nz) < 0.05)) walls.push({ ...sd, cls }); // (RB38: for what stands against a wall, once the doors and windows are known)
    if (f >= 3 && rng() < 0.3) { const c = spot(body, 2.2); if (c) { for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) add(P("cyl", c[0] + dx, y0 + h + 0.9, c[1] + dz, 0.12, 1.2, 0.12, "woodDark", { noInk: true })); add(P("cyl", c[0], y0 + h + 2.4, c[1], 1.8, 1.9, 1.8, "wood")); add(P("cone", c[0], y0 + h + 3.6, c[1], 2.0, 0.6, 2.0, "roof")); } } // a water tank
    if (rng() < 0.35) { const c = spot(body, 1.2); if (c) { add(P("cyl", c[0], y0 + h + 1.6, c[1], 0.06, 2.6, 0.06, "black", { noInk: true })); add(P("box", c[0], y0 + h + 2.5, c[1], 1.0, 0.04, 0.04, "black", { noInk: true })); add(P("box", c[0], y0 + h + 2.1, c[1], 0.7, 0.04, 0.04, "black", { noInk: true })); } } // an aerial
    windows(body, f, 0, cls === "low" ? 0.16 : cls === "mid" ? 0.4 : 0.55, arcade ? "open" : cls === "low" || pl.kind === "shut" || pl.kind === "garage" ? "shut" : "door", cls === "high", pl, shopSide);
    if (fresh || SQUARE) { // (RB38: with the old look on, the new one is still worked out and kept to one side, only so that a bin stands in the same place whichever look a player has)
      const mine = fresh ? parts.splice(mark) : parts.slice(mark), arc = pl.kind === "arcade"; if (fresh) pools.length = poolMark; for (const p of mine) if (!p.solid) oldLook.add(p); const base = mine[0]; // (its solid walls: the first thing it added)
      const F = floorsFor(cls, f); let seed = (Math.imul(Math.round(pl.cx * 10) + 7919, 2654435761) ^ Math.round(pl.cz * 10)) >>> 0; const dice = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // (its own dice, from where it stands)
      const [cx, cz] = mid(body), walls = body.map((a, i) => { const b = body[(i + 1) % body.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez) || 1; let nx = -ez / l, nz = ex / l; if (nx * (cx - a[0]) + nz * (cz - a[1]) > 0) { nx = -nx; nz = -nz; }
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, next = neighbour(mx + nx * 0.7, mz + nz * 0.7, pl);
        return { i, a, b, l, nx, nz, mx, mz, ry: Math.atan2(-ez, ex), face: Math.atan2(nx, nz), over: next ? (next.kind === "landmark" ? 99 : Math.max(2, (OPEN.has(next.kind) || next.kind === "shop" || !RESTYLED(next.cx, next.cz) ? next.floors : floorsFor(next.cls, next.floors)) + 1)) : 0, street: !next && !walledIn(mx + nx * 2.2, mz + nz * 2.2, pl), alley: [2, 3.2, 4.6, 6].some((d) => !!neighbour(mx + nx * d, mz + nz * d, pl)) }; }).filter((w) => w.l > 1 && w.over < F);
      const got: Part[] = [], H = F * 3 + 0.4 - y0, did = restyle({ walls, body, floors: F, h: F * 3 + 0.4, cls, industrial: pl.kind === "works" || pl.kind === "garage", arcade: arc, rng: dice, add: (p) => got.push(p), prism, inset, pool: (x, z, r) => { if (fresh) pools.push({ x, z, r }); } });
      for (const p of got) if (!p.solid && p.y < 3) newLook.push(p); if (!fresh) continue;
      restyled.push({ cls, kind: pl.kind, ...did });
      if (arc) { add(...mine.filter((p) => p.y < 3.5)); pools.push({ x: cx, z: cz, r: 4 }); }
      for (const p of mine) if (p.solid && p !== base && !(arc && p.y < 3.5)) add(p);
      add({ ...base, y: y0 + H / 2, h: H, color: undefined, tint: 1, mat: "townBrick", hue: did.hue }); { const lid = inset(body, 0.22); if (lid.length >= 3) add(prism(lid, F * 3 + 0.4, 0.06, "roof", { flat: true })); }
      add(...got);
    }
  }
  // the covered ways: a room or two bridging the gap between two buildings, clear to walk under
  for (const ar of plan.arches) {
    const mat: Mat = ar.cls === "low" ? "brickDark" : ar.cls === "mid" ? "brick" : "wallHigh", h = ar.floors * 3;
    add(prism(ar.poly, 3.3, h, mat, { solid: true, tint: 0.9 }));
    add(prism(ar.poly, 3.3 + h, 0.25, "roof"));
  }

  /** a chain-link fence along a line: posts, three rails, and a thin solid strip you can't walk through */
  function fence(ax: number, az: number, bx: number, bz: number, h = 2.8) {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.8) return; wire.push([ax, az, bx, bz]);
    const ex = (bx - ax) / len, ez = (bz - az) / len, nx = -ez * 0.05, nz = ex * 0.05, n = Math.max(1, Math.round(len / 2));
    const strip: Pt[] = [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]];
    add(prism(strip, 0, h, "metal", { solid: true, hidden: true }));
    for (const y of [0.25, h / 2, h - 0.1]) add(prism(strip, y, 0.07, "metal"));
    for (let i = 0; i <= n; i++) add(P("cyl", ax + ex * (len * i) / n, h / 2, az + ez * (len * i) / n, 0.1, h, 0.1, "metal"));
    // the mesh: thin wires, close enough together to read as chain-link
    for (let t = 0.35; t < len - 0.1; t += 0.35) add(P("box", ax + ex * t, h / 2, az + ez * t, 0.025, h - 0.3, 0.025, "metal", { noInk: true, wonk: 0 }));
  }
  // ---------------------------------------------------------------- the back alleys: grimy, lit by one lamp, and they go right through
  let laneNo = 0; for (const al of plan.alleys) {
    add(prism(al.poly, 0, 0.02, "tarmac", { flat: true, tint: 0.82 }));
    // its long axis (the longest edge), its middle, and how long and wide it is
    let li = 0, ll = 0;
    al.poly.forEach((a, i) => { const b = al.poly[(i + 1) % al.poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > ll) { ll = l; li = i; } });
    const a = al.poly[li], b = al.poly[(li + 1) % al.poly.length], ex = (b[0] - a[0]) / ll, ez = (b[1] - a[1]) / ll, [cx, cz] = mid(al.poly), bb = bounds(al.poly);
    const alongX = Math.abs(ex) > Math.abs(ez), wide = alongX ? bb.z1 - bb.z0 : bb.x1 - bb.x0, side = wide / 2 - 0.85;
    if (ll < 10 || wide > 6) continue;
    const at = (t: number, o: number): Pt => [cx + ex * t - ez * o, cz + ez * t + ex * o];
    for (let t = -ll / 2 + 4, k = 0; t < ll / 2 - 3; t += 5.5 + rng() * 3.5, k++) {
      const o = (k % 2 ? 1 : -1) * Math.max(0.3, side - 0.25), [x, z] = at(t, o), roll = rng();
      if (roll < 0.45) { // a dumpster, lid up
        const [ox, oz] = at(t, 0); if (find("dumpster", x, z, Math.atan2(ox - x, oz - z), alongX ? [1.9, 1.1] : [1.1, 1.9])) continue;
        add(P("box", x, 0.6, z, alongX ? 1.9 : 1.1, 1.2, alongX ? 1.1 : 1.9, k % 3 ? "leafDark" : "island", { solid: true, tint: 0.8 }));
        add(P("box", x, 1.3, z - (alongX ? 0 : 0), alongX ? 1.95 : 1.15, 0.1, alongX ? 1.15 : 1.95, "black", { rx: alongX ? 0.25 : 0, rz: alongX ? 0 : 0.25 }));
      } else if (roll < 0.75) { // bin bags and a crate
        for (let i = 0; i < 3; i++) add(P("ball", x + (rng() - 0.5) * 0.9, 0.3, z + (rng() - 0.5) * 0.9, 0.7, 0.6, 0.7, "black", { tint: 1.4 }));
        { const bx = x + (alongX ? 1.1 : 0), bz = z + (alongX ? 0 : 1.1), [ox, oz] = at(t, 0); if (!find(k % 2 ? "crate" : "box", bx, bz, Math.atan2(ox - x, oz - z))) add(P("box", bx, 0.3, bz, 0.6, 0.6, 0.6, "crate")); }
      } else { // a stack of pallets and a puddle
        for (let i = 0; i < 3; i++) add(P("box", x, 0.09 + i * 0.17, z, 1.1, 0.14, 1.0, "wood", { ry: i * 0.12 }));
        const [px, pz] = at(t + 2, -o * 0.4); add(prism(disc(px, pz, 0.8, 9), 0.018, 0.012, "window", { flat: true, tint: 1.3 }));
      }
    }
    // overhead: a sagging wire with washing on it, and another with a lamp; on one wall a fire escape, on the other a tag and pipes
    for (const [t, y] of [[-ll * 0.3, 5.2], [ll * 0.05, 6.4], [ll * 0.34, 4.8]] as const) {
      const [x0, z0] = at(t, -wide / 2), [x1, z1] = at(t, wide / 2);
      add(P("box", (x0 + x1) / 2, y, (z0 + z1) / 2, alongX ? 0.03 : wide, 0.03, alongX ? wide : 0.03, "black", { noInk: true, wonk: 0 }));
      for (let q = 0; q < 4; q++) { const f2 = (q + 0.7) / 4.6, col = (["canvasWhite", "canvasRed", "island", "gold", "sofa"] as Mat[])[(q + (t > 0 ? 2 : 0)) % 5]; add(P("box", x0 + (x1 - x0) * f2, y - 0.36, z0 + (z1 - z0) * f2, alongX ? 0.03 : 0.5, 0.66, alongX ? 0.5 : 0.03, col, { noInk: true, wonk: 0 })); }
    }
    const aged = RESTYLED(cx, cz); if (!aged) { const [x, z] = at(ll * 0.18, -wide / 2 + 0.5); // the fire escape: two landings and a ladder between
      for (const y of [3.1, 6.1]) { add(P("box", x, y, z, alongX ? 2.6 : 0.9, 0.08, alongX ? 0.9 : 2.6, "metal")); add(P("box", x + (alongX ? 0 : 0.42), y + 0.5, z + (alongX ? 0.42 : 0), alongX ? 2.6 : 0.05, 0.06, alongX ? 0.05 : 2.6, "metal", { noInk: true })); }
      add(P("box", x + (alongX ? 1.0 : 0), 4.6, z + (alongX ? 0 : 1.0), 0.07, 3.0, 0.07, "metal", { noInk: true })); add(P("box", x + (alongX ? 0.6 : 0), 4.6, z + (alongX ? 0 : 0.6), 0.07, 3.0, 0.07, "metal", { noInk: true }));
      for (let y = 3.4; y < 6; y += 0.4) add(P("box", x + (alongX ? 0.8 : 0), y, z + (alongX ? 0 : 0.8), alongX ? 0.4 : 0.05, 0.05, alongX ? 0.05 : 0.4, "metal", { noInk: true })); }
    // (RB43, Blake's brief section 10: "alleyways should have purpose") what sort of alley it is, and what gives it away: a board at each mouth, lamps, and things along the walls. Nothing here is solid or sticks out more than half a metre: you can still run the whole length of it
    { const sort = (["pipes", "trade", "homes", "through"] as const)[laneNo++ % 4], look = (sd: number) => Math.atan2(sd * ez, -sd * ex), half = Math.abs(al.poly.reduce((m, q, i) => { const r = al.poly[(i + 1) % al.poly.length]; return m + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2 / ll / 2 - 0.15 /* (its real width, not its box's: most of them lean) */, wallAt = (t: number, sd: number, out: number) => at(t, sd * (half - out)), put = (t: number, sd: number, out: number, y: number, along: number, h: number, deep: number, mat: Mat, q: Partial<Part> = {}) => { const [x, z] = wallAt(t, sd, out); add(P("box", x, y, z, alongX ? along : deep, h, alongX ? deep : along, mat, { wonk: 0, ...q })); }, col = (t: number, sd: number, out: number, y: number, along: number, h: number, deep: number, color: number, q: Partial<Part> = {}) => put(t, sd, out, y, along, h, deep, "white", { color, ...q });
      const lamp = (t: number, sd: number, c = 0xffe2a0) => { col(t, sd, 0.2, 2.95, 0.08, 0.08, 0.4, 0x1f2a2c, { noInk: true }); { const [x, z] = wallAt(t, sd, 0.42); add(P("cone", x, 2.86, z, 0.42, 0.22, 0.42, "white", { color: 0x1f5a45, wonk: 0 })); add(P("blob", x, 2.7, z, 0.2, 0.18, 0.2, "white", { color: c, glow: true, noInk: true, wonk: 0 })); pools.push({ x, z, r: 2.4 }); } };
      const NAME = { pipes: "HISSING LANE", trade: "PARCEL LANE", homes: "WASHDAY COURT", through: "SHORT CUT (ISH)" }[sort]; for (const e of [-1, 1]) { const t = e * (ll / 2 - 0.5), [x, z] = wallAt(t, e, 0.5), ry = Math.atan2(ex * e, ez * e); add(P("box", x, 3.3, z, alongX ? 0.06 : 1.0, 0.06, alongX ? 1.0 : 0.06, "metal", { noInk: true, wonk: 0 })); sign(x + ex * e * 0.03, 2.98, z + ez * e * 0.03, 1.0, 0.44, ry, NAME, "#1f4a3a", "#f2cb67"); sign(x - ex * e * 0.01, 2.98, z - ez * e * 0.01, 1.0, 0.44, ry + Math.PI, NAME, "#1f4a3a", "#f2cb67"); }
      for (let t = -ll * 0.4, k = 0; t < ll * 0.42; t += 5.2, k++) { const sd = k % 2 ? 1 : -1;
        if (k % 2 === 0) lamp(t, sd);
        if (sort === "pipes") { for (const [y, d, c] of [[2.5, 0.18, 0x8a4a2c], [2.25, 0.1, 0x6a7a6a]] as const) col(t + 2.6, -sd, 0.14, y, 5.0, d, d, c, y > 2.4 ? {} : { noInk: true }); col(t + 1.2, -sd, 0.14, 1.2, 0.14, 2.5, 0.14, 0x8a4a2c, { noInk: true }); col(t + 1.2, -sd, 0.2, 1.5, 0.34, 0.34, 0.1, 0xc8351f); put(t + 3, sd, 0.3, 2.3, 0.95, 0.7, 0.5, "metal", { color: 0x9aa0a6 }); put(t + 3, sd, 0.56, 2.3, 0.6, 0.5, 0.03, "black", { noInk: true }); } // pipes, a wheel, an air-conditioner that drips
        else if (sort === "trade") { if (k % 2) { const [x, z] = wallAt(t + 1.6, sd, 0.1); sign(x, 1.75, z, 0.9, 0.26, look(sd), "DELIVERIES", "#f0e0b8", "#1d2b4a"); } for (const [dt, y, w, c] of [[3.0, 0.24, 0.55, 0xc49058], [3.05, 0.66, 0.42, 0xb07f4a], [3.55, 0.2, 0.44, 0xd0a068]] as const) col(t + dt, sd, 0.32, y, w, 0.42, 0.42, c); col(t + 3.0, sd, 0.535, 0.28, 0.16, 0.14, 0.02, 0xf0e0b8, { noInk: true }); } // yesterday's parcels
        else if (sort === "homes") { for (const dt of [0.4, 1.1, 2.5]) { const [x, z] = wallAt(t + dt, sd, 0.3); add(P("hex", x, 0.2, z, 0.36, 0.4, 0.36, "white", { color: 0xb5562f, wonk: 0 })); add(P("blob", x, 0.58, z, 0.5, 0.5, 0.5, "leafDark", { wonk: 0, ...(k % 2 ? { color: 0x5a8a3f } : {}) })); } if (k % 2 === 0) { for (const e of [-0.42, 0.42]) { const [x, z] = wallAt(t + 3.7 + e, -sd, 0.2); add(P("cyl", x, 0.36, z, 0.66, 0.05, 0.66, "white", { color: 0x232028, wonk: 0, ...(alongX ? { rx: Math.PI / 2 } : { rz: Math.PI / 2 }) })); } col(t + 3.7, -sd, 0.2, 0.6, 0.72, 0.06, 0.05, 0xc8351f, { noInk: true }); col(t + 3.35, -sd, 0.2, 0.82, 0.2, 0.06, 0.12, 0x232028, { noInk: true }); col(t + 4.1, -sd, 0.2, 0.9, 0.05, 0.1, 0.42, 0x8a8f98, { noInk: true }); } } // flowerpots, a bicycle nobody has locked
        else { const [x, z] = wallAt(t + 1.8, sd, 0.06); if (k % 2) sign(x, 1.55, z, 1.3, 0.5, look(sd), "THIS WAY. PROBABLY.", "#c8351f", "#f0e0b8"); else { col(t + 1.8, sd, 0.05, 1.6, 1.5, 1.0, 0.05, 0x3a2f2a); for (const [dt, y, c] of [[1.45, 1.65, 0xf0e0b8], [1.95, 1.75, 0xd98a4a], [2.25, 1.45, 0x7fa3a8]] as const) col(t + dt, sd, 0.085, y, 0.36, 0.5, 0.02, c, { noInk: true }); } } } } // a way through, and somebody else's opinion of it
    { const [x, z] = at(-ll * 0.33, wide / 2 - 0.06), t2 = TAGS[(Math.abs(Math.round(cx * 3 + cz)) % TAGS.length)]; sign(x, 1.5, z, 0.6 + t2.length * 0.3, 0.8, alongX ? Math.PI : -Math.PI / 2, t2, "#7dff5a", "#1b1420"); }
    for (const t of [-ll * 0.44, ll * 0.42]) { const [x, z] = at(t, wide / 2 - 0.12); const o = aged ? { color: 0x6a4438 } : {}; add(P("cyl", x, 3, z, 0.14, 6, 0.14, "metal", { noInk: true, ...o })); add(P("box", x, 0.5, z - (alongX ? 0.1 : 0), 0.3, 0.3, 0.3, "metal", o)); }
    { const [x, z] = at(ll * 0.38, -side * 0.6); add(P("cone", x, 0.35, z, 0.36, 0.7, 0.36, "canvasRed")); add(P("box", x, 0.03, z, 0.5, 0.06, 0.5, "canvasRed")); }
    // a chain-link fence half across it, the gate end left open
    { const [fx, fz] = at(-ll * 0.12, -wide / 2 + 0.1), [gx, gz] = at(-ll * 0.12, wide / 2 - 1.7); fence(fx, fz, gx, gz, 2.6); }
    { const [lx, lz] = at(ll * 0.2, wide / 2 - 0.15); add(P("box", lx, 3.1, lz, 0.3, 0.3, 0.3, "glass", { glow: true, wonk: 0 })); pools.push({ x: lx, z: lz, r: 3.2 }); }
  }

  /** An open place: its ground, and a few things that say what it is. Nothing here blocks the way across. */
  function furnish(pl: Plot) {
    const GROUND: Record<string, Mat> = { carpark: "tarmac", green: "grass", allotments: "soil", playground: "sand", yard: "dirt", court: "courtRed" };
    const area = inset(pl.poly, 0.3);
    if (area.length < 3) return;
    add(prism(area, 0, 0.026, GROUND[pl.kind] ?? "grass", { flat: true }));
    const n = Math.max(1, Math.min(4, Math.floor(pl.area / 110)));
    if (pl.kind === "carpark") {
      const cols: Mat[] = ["canvasRed", "island", "gold", "white", "leaf", "sofa"];
      for (let i = 0; i < n; i++) {
        const c = spot(area, 3); if (!c) continue;
        const turn = rng() < 0.5, col = cols[Math.floor(rng() * cols.length)], w = turn ? 4.1 : 1.8, d = turn ? 1.8 : 4.1;
        add(P("box", c[0], 0.62, c[1], w, 0.8, d, col, { solid: true }));
        add(P("box", c[0], 1.27, c[1], turn ? 2.2 : 1.6, 0.6, turn ? 1.6 : 2.2, "window"));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(P("cyl", c[0] + sx * (turn ? 1.3 : 0.9), 0.32, c[1] + sz * (turn ? 0.9 : 1.3), 0.64, 0.24, 0.64, "black", turn ? { rx: Math.PI / 2 } : { rz: Math.PI / 2 }));
      }
    } else if (pl.kind === "green") {
      for (let i = 0; i < n + 1; i++) { const c = spot(area, 2.5); if (c) tree(c[0], c[1], 0.75 + rng() * 0.45); }
      const c = spot(area, 2); if (c) { add(P("box", c[0], 0.42, c[1], 2.0, 0.1, 0.5, "wood", { solid: true })); add(P("box", c[0], 0.78, c[1] + 0.24, 2.0, 0.5, 0.08, "wood")); }
    } else if (pl.kind === "allotments") {
      for (let i = 0; i < n + 2; i++) { const c = spot(area, 2.5); if (!c) continue; add(P("box", c[0], 0.04, c[1], 3.4, 0.08, 1.2, "leafDark", { flat: true, wonk: 0 })); for (let k = 0; k < 3; k++) add(P("cyl", c[0] - 1.2 + k * 1.2, 0.7, c[1], 0.05, 1.4, 0.05, "wood")); }
      const c = spot(area, 3); if (c) { add(P("box", c[0], 1.1, c[1], 2.0, 2.2, 2.4, "wood", { solid: true })); add(P("box", c[0], 2.3, c[1], 2.3, 0.2, 2.7, "roof", { rz: 0.12 })); }
    } else if (pl.kind === "playground") {
      const c = spot(area, 3.5);
      if (c) { // swings
        for (const sx of [-1.6, 1.6]) for (const sz of [-0.7, 0.7]) add(P("cyl", c[0] + sx, 1.1, c[1] + sz, 0.1, 2.3, 0.1, "canvasRed", { rx: sz > 0 ? -0.3 : 0.3 }));
        add(P("box", c[0], 2.15, c[1], 3.5, 0.12, 0.12, "canvasRed"));
        for (const sx of [-0.7, 0.7]) { add(P("box", c[0] + sx, 0.6, c[1], 0.5, 0.06, 0.25, "gold")); add(P("box", c[0] + sx, 1.4, c[1], 0.04, 1.5, 0.04, "black")); }
      }
      const s = spot(area, 3);
      if (s) { add(P("box", s[0], 0.9, s[1], 1.2, 1.8, 1.2, "island", { solid: true })); add(P("box", s[0] + 1.9, 0.75, s[1], 2.9, 0.1, 0.8, "gold", { rz: -0.52 })); } // a slide
      const r = spot(area, 2.5); if (r) add(P("cyl", r[0], 0.35, r[1], 2.2, 0.2, 2.2, "leaf", { solid: true })); // a roundabout
    } else if (pl.kind === "yard") {
      for (let i = 0; i < n + 1; i++) {
        const c = spot(area, 2.5); if (!c) continue;
        if (rng() < 0.5) { add(P("box", c[0], 0.5, c[1], 1.2, 1, 1.2, "crate", { solid: true })); if (rng() < 0.6) add(P("box", c[0] + 0.15, 1.45, c[1] - 0.1, 1, 0.9, 1, "wood", { solid: true })); add(P("box", c[0] + 1.25, 0.4, c[1] + 0.2, 0.9, 0.8, 0.9, "cardboard", { solid: true })); }
        else for (let k = 0; k < 3; k++) add(P("cyl", c[0] + (k % 2) * 0.15, 0.14 + k * 0.27, c[1], 0.9, 0.27, 0.9, "rubber", { solid: k === 0 }));
      }
      const c = spot(area, 3); if (c) { add(P("box", c[0], 0.75, c[1], 2.6, 1.5, 1.6, "metal", { solid: true })); add(P("box", c[0], 1.55, c[1], 2.8, 0.12, 1.8, "roof")); } // a skip
    } else if (pl.kind === "court") {
      // chain-link all round, with a gateway in its longest side
      let gi = 0, gl = 0;
      area.forEach((a, i) => { const b = area[(i + 1) % area.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > gl) { gl = l; gi = i; } });
      area.forEach((a, i) => {
        const b = area[(i + 1) % area.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (i !== gi || l < 6) { fence(a[0], a[1], b[0], b[1], 3.2); return; }
        const k0 = 0.5 - 1.2 / l, k1 = 0.5 + 1.2 / l;
        fence(a[0], a[1], a[0] + (b[0] - a[0]) * k0, a[1] + (b[1] - a[1]) * k0, 3.2); fence(a[0] + (b[0] - a[0]) * k1, a[1] + (b[1] - a[1]) * k1, b[0], b[1], 3.2);
      });
      { const bb = bounds(area), cx2 = (bb.x0 + bb.x1) / 2, cz2 = (bb.z0 + bb.z1) / 2; add(prism(disc(cx2, cz2, 1.8, 14), 0.03, 0.01, "white", { flat: true })); add(prism(disc(cx2, cz2, 1.62, 14), 0.032, 0.01, "courtRed", { flat: true })); }
      // THE court (Blake: "just add one cool basketball court area"): a hoop at each end, the lines painted, a bench,
      // a floodlight in each corner for the night, the home side's name on the tarmac
      const b = bounds(area), cx2 = (b.x0 + b.x1) / 2, cz2 = (b.z0 + b.z1) / 2, lx = b.x1 - b.x0 > b.z1 - b.z0, L2 = (lx ? b.x1 - b.x0 : b.z1 - b.z0) / 2 - 1.6, W2 = (lx ? b.z1 - b.z0 : b.x1 - b.x0) / 2 - 1.4;
      const C = (t: number, o: number): Pt => (lx ? [cx2 + t, cz2 + o] : [cx2 + o, cz2 + t]);
      const line = (t: number, o: number, lt: number, lo: number) => { const [x, z] = C(t, o); add(P("box", x, 0.036, z, lx ? lt : lo, 0.01, lx ? lo : lt, "white", { flat: true, wonk: 0 })); };
      line(0, 0, 0.14, W2 * 2); line(0, W2, L2 * 2, 0.14); line(0, -W2, L2 * 2, 0.14); line(L2, 0, 0.14, W2 * 2); line(-L2, 0, 0.14, W2 * 2);
      for (const e of [-1, 1]) {
        line(e * (L2 - 2.4), 0, 0.14, 3.6); line(e * (L2 - 1.2), 1.8, 2.4, 0.14); line(e * (L2 - 1.2), -1.8, 2.4, 0.14); // the key
        const [hx, hz] = C(e * (L2 + 0.5), 0), [bx, bz] = C(e * (L2 - 0.1), 0), [rx, rz2] = C(e * (L2 - 0.75), 0);
        add(P("cyl", hx, 1.7, hz, 0.18, 3.4, 0.18, "metal", { solid: true })); add(P("box", (hx + bx) / 2, 3.3, (hz + bz) / 2, lx ? 0.7 : 0.1, 0.1, lx ? 0.1 : 0.7, "metal"));
        add(P("box", bx, 3.3, bz, lx ? 0.08 : 1.8, 1.1, lx ? 1.8 : 0.08, "white")); add(P("box", bx - (lx ? e * 0.05 : 0), 3.15, bz - (lx ? 0 : e * 0.05), lx ? 0.02 : 0.6, 0.45, lx ? 0.6 : 0.02, "canvasRed", { noInk: true }));
        add(P("cyl", rx, 3.0, rz2, 0.5, 0.06, 0.5, "canvasRed")); add(P("cone", rx, 2.72, rz2, 0.46, 0.5, 0.46, "canvasWhite", { rx: Math.PI, noInk: true }));
      }
      { const [x, z] = C(0, W2 + 0.75); add(P("box", x, 0.42, z, lx ? 3 : 0.5, 0.1, lx ? 0.5 : 3, "wood", { solid: true })); add(P("box", x, 0.2, z, lx ? 2.6 : 0.3, 0.4, lx ? 0.3 : 2.6, "woodDark")); }
      for (const e of [-1, 1]) for (const o of [-1, 1]) { const [x, z] = C(e * (L2 + 0.9), o * (W2 + 0.6)); add(P("cyl", x, 3.2, z, 0.16, 6.4, 0.16, "metal", { solid: true })); add(P("box", x - (lx ? e : 0) * 0.3, 6.3, z - (lx ? 0 : e) * 0.3, 0.8, 0.5, 0.8, "glass", { glow: true })); pools.push({ x: x - (lx ? e * 3 : 0), z: z - (lx ? 0 : e * 3), r: 5 }); }
      { const [x, z] = C(0, -W2 * 0.5); sign(x, 0.04, z, 5, 1.1, 0, "TRASHINGTON TIP-OFFS", "#d9714a", "#f7efdc", { rx: -Math.PI / 2 }); }
    }
  }

  // ---------------------------------------------------------------- the landmarks' own grounds (Blake's map: each owns its whole corner)
  for (const g of plan.grounds) {
    const b = bounds(g.poly), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0, sx = Math.sign(cx), sz = Math.sign(cz), longX = w > d;
    const along = (t: number, o = 0): Pt => (longX ? [cx + t, cz + o] : [cx + o, cz + t]);
    if (g.kind === "park") { // the bank's park: lawn, a path down the middle, trees, benches, a pond
      add(prism(g.poly, 0, 0.03, "grass", { flat: true }));
      { const [x, z] = along(0); add(P("box", x, 0.04, z, longX ? w : 3, 0.012, longX ? 3 : d, "paving", { flat: true, wonk: 0, tint: 0.95 })); }
      for (let t = -Math.max(w, d) / 2 + 6; t < Math.max(w, d) / 2 - 4; t += 11) for (const o of [-1, 1]) { const [x, z] = along(t, o * 11); tree(x, z, 0.9 + rng() * 0.4); const [bx, bz] = along(t + 5, o * 3.2); add(P("box", bx, 0.42, bz, longX ? 2 : 0.5, 0.1, longX ? 0.5 : 2, "wood", { solid: true })); }
      { const [x, z] = along(Math.max(w, d) * 0.22, -9); add(prism(disc(x, z, 4.2, 16), 0.03, 0.02, "island", { flat: true, tint: 0.9 })); add(P("cyl", x, 0.2, z, 0.5, 0.4, 0.5, "leafDark")); }
      for (const t of [-0.3, 0.3]) { const [x, z] = along(Math.max(w, d) * t); lamp(x + (longX ? 0 : 2.4), z + (longX ? 2.4 : 0)); }
    } else if (g.kind === "plaza") { // a busy paved square: a fountain or a red carpet, bollards, flagpoles
      add(prism(g.poly, 0, 0.03, "paving", { flat: true, tint: 1.1 }));
      const [x, z] = along(0);
      if (g.id === "bank") {
        add(P("cyl", x, 0.3, z, 7, 0.6, 7, "stone", { solid: true })); add(P("cyl", x, 0.56, z, 6.2, 0.1, 6.2, "island", { noInk: true, wonk: 0 }));
        add(P("cyl", x, 1.3, z, 0.9, 2.0, 0.9, "stone")); add(P("ball", x, 2.9, z, 2.0, 1.5, 1.5, "gold")); add(P("cyl", x + 1.1, 2.85, z, 0.45, 0.45, 0.45, "gold", { rz: Math.PI / 2 }));
        for (const t of [-18, 18]) for (const o of [-10, 10]) { const [fx, fz] = along(t, o); add(P("cyl", fx, 4, fz, 0.16, 8, 0.16, "metal", { solid: true })); add(P("box", fx + 0.7, 7.3, fz, 1.3, 0.9, 0.04, "gold")); }
        for (let t = -22; t <= 22; t += 5.5) { const [qx, qz] = along(t, -12); add(P("cyl", qx, 0.55, qz, 0.2, 1.1, 0.2, "gold")); }
      } else if (g.id === "casino") {
        add(P("box", x, 0.045, z, longX ? w * 0.7 : 4, 0.02, longX ? 4 : d * 0.7, "canvasRed", { flat: true, wonk: 0 }));
        for (let t = -10; t <= 10; t += 4) for (const o of [-2.6, 2.6]) { const [px, pz] = along(t, o); add(P("cyl", px, 0.55, pz, 0.22, 1.1, 0.22, "gold")); }
        { const [dx, dz] = along(-8, 9); add(P("box", dx, 1.2, dz, 2.4, 2.4, 2.4, "white", { solid: true, ry: 0.5 })); for (const [a, c] of [[-0.5, 0.5], [0.5, -0.5], [0, 0]]) add(P("ball", dx + a, 2.42, dz + c, 0.4, 0.1, 0.4, "black", { noInk: true })); }
        { const [dx, dz] = along(7, -9); add(P("cyl", dx, 3, dz, 0.5, 6, 0.5, "gold", { solid: true })); sign(dx, 6.6, dz, 4.5, 1.1, sz > 0 ? Math.PI : 0, "ALL-NIGHT LUCK", "#2a0a14", "#ffd23c", { glow: true }); }
      } else { // the ballet's: a red carpet up to the doors, gold lamp standards, poster boards
        add(P("box", x, 0.045, z, longX ? w * 0.8 : 4.4, 0.02, longX ? 4.4 : d * 0.8, "canvasRed", { flat: true, wonk: 0 }));
        for (let t = -9; t <= 9; t += 6) for (const o of [-3.4, 3.4]) { const [px, pz] = along(t, o); add(P("cyl", px, 1.6, pz, 0.2, 3.2, 0.2, "gold", { solid: true })); add(P("ball", px, 3.4, pz, 0.6, 0.6, 0.6, "glass", { glow: true })); pools.push({ x: px, z: pz, r: 3.4 }); }
        for (const [o, words] of [[-11, "TONIGHT: SWAN PUDDLE"], [11, "NEXT WEEK: THE NUTCRACKED"]] as const) { const [px, pz] = along(-2, o); add(P("box", px, 1.5, pz, longX ? 0.2 : 2.6, 2.6, longX ? 2.6 : 0.2, "woodDark", { solid: true })); sign(px - (longX ? 0.12 * sx : 0), 1.6, pz - (longX ? 0 : 0.12 * sz), 2.3, 2.2, longX ? (sx > 0 ? -Math.PI / 2 : Math.PI / 2) : (sz > 0 ? Math.PI : 0), words, "#5a0f1c", "#f2bd2c"); }
      }
      pools.push({ x, z, r: 7 });
    } else if (g.kind === "dock") { // the museum's goods yard: fenced, a gateway onto the street, a loading bay, crates, a lorry
      add(prism(g.poly, 0, 0.03, "tarmac", { flat: true, tint: 0.9 }));
      // chain-link along the two street sides (toward the middle of the map), with a wide gateway in the long one
      const ix = sx > 0 ? b.x0 : b.x1, iz = sz > 0 ? b.z0 : b.z1;
      fence(ix, b.z0, ix, cz - 4, 3); fence(ix, cz + 4, ix, b.z1, 3);
      fence(b.x0, iz, b.x1, iz, 3);
      sign(ix - sx * 0.2, 3.6, cz, 6, 1.0, sx > 0 ? -Math.PI / 2 : Math.PI / 2, "GOODS IN", "#2a2622", "#f2bd2c");
      add(P("box", ix, 4.2, cz, 0.3, 0.3, 8.4, "metal"));
      // the loading bay against the museum's end: a raised dock, roller doors, a canopy
      const ox = sx > 0 ? b.x1 : b.x0, oz = sz > 0 ? b.z1 : b.z0;
      add(P("box", cx, 0.6, oz - sz * 2.2, w - 6, 1.2, 4.4, "concrete", { solid: true }));
      for (let k = -1; k <= 1; k++) add(P("box", cx + k * 9, 2.8, oz - sz * 0.1, 6, 3.2, 0.2, "metal", { wonk: 0, tint: 0.8 }));
      add(P("box", cx, 4.8, oz - sz * 2.4, w - 4, 0.3, 5, "roof"));
      // a lorry backed up to it, crates and pallets about
      { const lx = cx - 9, lz = oz - sz * 9; add(P("box", lx, 2.0, lz, 2.6, 2.8, 7.5, "canvasWhite", { solid: true })); add(P("box", lx, 1.5, lz - sz * 5, 2.5, 2.2, 2.2, "island", { solid: true })); for (const a of [-1, 1]) for (const c of [-2.6, 2.6, -5]) add(P("cyl", lx + a * 1.3, 0.5, lz + sz * c * -1 * 0 + c * -sz, 1.0, 0.36, 1.0, "black", { rz: Math.PI / 2 })); sign(lx - 1.32, 2.3, lz, 5, 1.0, -Math.PI / 2, "OLD STUFF HAULAGE", "#f7efdc", "#c8351f"); sign(lx + 1.32, 2.3, lz, 5, 1.0, Math.PI / 2, "OLD STUFF HAULAGE", "#f7efdc", "#c8351f"); }
      for (let k = 0; k < 9; k++) { const x = b.x0 + 4 + rng() * (w - 8), z = b.z0 + 4 + rng() * (d - 16) + (sz > 0 ? 0 : 12), big = rng() < 0.5; if (Math.abs(z - cz) < 5 && Math.abs(x - ix) < 12) continue; add(P("box", x, big ? 0.9 : 0.5, z, big ? 1.8 : 1.1, big ? 1.8 : 1.0, big ? 1.8 : 1.1, k % 3 ? "crate" : "wood", { solid: true })); if (big && rng() < 0.5) add(P("box", x + 0.2, 2.3, z - 0.1, 1.2, 1.0, 1.2, "crate")); }
      ox; lamp(cx + 6, cz); lamp(cx - 6, cz + sz * 8);
    } else { // a forecourt: pale paving right up to the building, bollards along the street, and (the hotel) its drop-off
      add(prism(g.poly, 0, 0.028, "paving", { flat: true, tint: 1.06 }));
      const ix = sx > 0 ? b.x0 : b.x1, iz = sz > 0 ? b.z0 : b.z1;
      if (g.id === "hotel") {
        const cab = (x: number, z: number) => { add(P("box", x, 0.62, z, 4.1, 0.8, 1.8, "gold", { solid: true })); add(P("box", x, 1.27, z, 2.2, 0.6, 1.6, "window")); add(P("box", x, 1.66, z, 0.3, 0.2, 0.7, "white", { glow: true })); for (const a of [-1, 1]) for (const c of [-1, 1]) add(P("cyl", x + a * 1.3, 0.32, z + c * 0.9, 0.64, 0.24, 0.64, "black", { rx: Math.PI / 2 })); };
        cab(cx - 10, iz + sz * 2.6); cab(cx - 3.5, iz + sz * 2.6);
        add(P("cyl", cx + 8, 1.4, iz + sz * 1.4, 0.14, 2.8, 0.14, "black", { solid: true })); sign(cx + 8, 2.6, iz + sz * 1.4, 1.3, 0.5, sz > 0 ? Math.PI : 0, "TAXI", "#f2bd2c", "#2a2622", { glow: true });
        for (const o of [-22, 22]) tree(cx + o, iz + sz * 4.5, 0.55);
      } else if (g.id === "museum") { // a statue garden at the open end: someone important, missing their head
        const x = sx > 0 ? b.x0 + 12 : b.x1 - 12, z = cz;
        add(P("box", x, 0.6, z, 2.2, 1.2, 2.2, "stone", { solid: true })); add(P("cyl", x, 2.3, z, 1.1, 2.2, 0.9, "concrete")); add(P("box", x, 3.0, z, 1.9, 0.36, 0.5, "concrete"));
        sign(x, 0.7, z - sz * 1.12, 1.9, 0.45, sz > 0 ? Math.PI : 0, "SOMEONE IMPORTANT", "#2a2622", "#f1e2b6");
        for (const [dx, dz] of [[-7, -9], [7, -9], [-7, 9], [7, 9]]) tree(x + dx, z + dz, 0.8);
        for (const dz of [-14, 14]) { add(P("box", x, 0.42, z + dz, 2, 0.1, 0.5, "wood", { solid: true })); }
        pools.push({ x, z, r: 6 });
      }
      const n = Math.floor((longX ? w : d) / 6);
      for (let k = 0; k <= n; k++) { const t = -((longX ? w : d) / 2) + 1 + k * (((longX ? w : d) - 2) / Math.max(1, n)); const x = longX ? cx + t : ix + sx * 0.6, z = longX ? iz + sz * 0.6 : cz + t; add(P("cyl", x, 0.45, z, 0.3, 0.9, 0.3, "black", { solid: true })); }
    }
  }
  // the casino's glass SKY BRIDGE to the hotel, over the roofs between them (scenery for now)
  { const br = plan.bridge, len = Math.hypot(br.bx - br.ax, br.bz - br.az), mx = (br.ax + br.bx) / 2, mz = (br.az + br.bz) / 2, alongX = Math.abs(br.bx - br.ax) > Math.abs(br.bz - br.az);
    if (len > 1) {
      add(P("box", mx, br.y + br.h / 2, mz, alongX ? len : br.w, br.h, alongX ? br.w : len, "island", { glow: true, wonk: 0, tint: 1.15 }));
      add(P("box", mx, br.y - 0.15, mz, alongX ? len : br.w + 0.4, 0.3, alongX ? br.w + 0.4 : len, "metal", { wonk: 0 }));
      add(P("box", mx, br.y + br.h + 0.15, mz, alongX ? len : br.w + 0.4, 0.3, alongX ? br.w + 0.4 : len, "gold", { wonk: 0 }));
      for (let t = -len / 2 + 3; t < len / 2; t += 6) add(P("box", mx + (alongX ? t : 0), br.y + br.h / 2, mz + (alongX ? 0 : t), alongX ? 0.25 : br.w + 0.1, br.h, alongX ? br.w + 0.1 : 0.25, "gold", { wonk: 0 }));
    } }

  // ---------------------------------------------------------------- the edge of the map: a wall you can't climb, and the rest of the city beyond it
  for (const s of [1, -1]) {
    add(P("box", 0, 3, s * (H + 0.3), H * 2 + 2, 6, 0.6, "concrete", { solid: true, hidden: true }), P("box", s * (H + 0.3), 3, 0, 0.6, 6, H * 2 + 2, "concrete", { solid: true, hidden: true }));
    for (let t = -H; t < H; t += TILE) { const l = Math.min(TILE, H - t); add(P("box", t + l / 2, 2.2, s * (H + 0.2), l, 4.4, 0.5, "brickDark", { wonk: 0, tint: 0.85 }), P("box", s * (H + 0.2), 2.2, t + l / 2, 0.5, 4.4, l, "brickDark", { wonk: 0, tint: 0.85 })); }
  }
  const far: Mat[] = ["brick", "concrete", "render", "tin", "brickDark"];
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2, r = H * 1.42 + (i % 3) * 9, x = Math.cos(a) * r, z = Math.sin(a) * r, x2 = Math.max(-H - 34, Math.min(H + 34, x)), z2 = Math.max(-H - 34, Math.min(H + 34, z));
    add(P("box", x2, 9 + ((i * 7) % 6) * 3.4, z2, 13, 18 + ((i * 7) % 6) * 6.8, 12, far[i % 5], { layer: "far", wonk: 0, tint: 0.8 }));
  }

  // banana peels: on the way out of the middle, and a few further out
  const peels = [{ x: 3.4, z: 50 }, { x: -52, z: -3.2 }, { x: 2.8, z: -58 }, { x: 60, z: 2.6 }, { x: 72, z: 98 }, { x: -100, z: -72 }, { x: 126, z: -40 }, { x: -72, z: 110 }];
  for (const pe of peels) {
    const py = onRoad(pe.x, pe.z) ? -ROAD_DROP : 0;
    add(P("cone", pe.x, py + 0.09, pe.z, 0.3, 0.18, 0.3, "peel", { wonk: 0 }));
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + pe.x; add(P("box", pe.x + Math.cos(a) * 0.22, py + 0.045, pe.z + Math.sin(a) * 0.22, 0.4, 0.05, 0.13, "peel", { ry: -a, wonk: 0 })); }
  }

  // ---------------------------------------------------------------- DIRTY TRICKS (RB15, Blake: "a shady stall in a back alley"
  // ... "a low-district alley near the roundabout"): the low alley nearest the middle, at a spot clear of its bins. A
  // few crates, a suitcase open on one, a board, one dim lamp. None of it is solid: nothing new to get stuck on.
  let tricksPad = { x: 0, z: 0, r: 2.2 }, tricksKeeper = { x: 0, z: 0, yaw: 0 };
  { const low = plan.alleys.filter((al) => al.cls === "low").sort((p, q) => Math.hypot(...mid(p.poly)) - Math.hypot(...mid(q.poly)))[0];
    if (!low) throw new Error("no low-district alley for DIRTY TRICKS");
    let li = 0, ll = 0;
    low.poly.forEach((a, i) => { const b = low.poly[(i + 1) % low.poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > ll) { ll = l; li = i; } });
    const a = low.poly[li], b = low.poly[(li + 1) % low.poly.length], ex = (b[0] - a[0]) / ll, ez = (b[1] - a[1]) / ll, [cx, cz] = mid(low.poly);
    // (along the alley from its middle until there is no dumpster in the way)
    const free = (x: number, z: number) => !parts.some((p) => p.solid && p.shape === "box" && p.y < 2 && Math.abs(p.x - x) < p.w / 2 + 1.5 && Math.abs(p.z - z) < p.d / 2 + 1.5 && p.w < 6 && p.d < 6);
    let t = 0;
    for (const o of [0, 2, -2, 4, -4, 6, -6, 8, -8]) if (free(cx + ex * o, cz + ez * o)) { t = o; break; }
    const px = cx + ex * t, pz = cz + ez * t, kx = px - ez * 1.05, kz = pz + ex * 1.05, yaw = Math.atan2(ez, -ex);
    tricksPad = { x: px, z: pz, r: 2.2 }; tricksKeeper = { x: kx, z: kz, yaw };
    const ry = Math.atan2(-ez, ex);
    for (const [o, h] of [[-0.95, 0.6], [0.95, 0.42]] as const) add(P("box", kx + ex * o + ez * 0.1, h / 2, kz + ez * o - ex * 0.1, 0.62, h, 0.56, "crate", { ry }));
    add(P("box", kx + ex * 0.95 + ez * 0.1, 0.5, kz + ez * 0.95 - ex * 0.1, 0.6, 0.14, 0.42, "sofa", { ry, tint: 0.7 })); // the open suitcase
    add(P("ball", kx + ex * 0.85 + ez * 0.1, 0.63, kz + ez * 0.85 - ex * 0.1, 0.16, 0.12, 0.16, "peel", { wonk: 0 }));
    add(P("box", kx - ez * 0.32, 2.5, kz + ex * 0.32, 1.9, 0.5, 0.06, "woodDark", { ry }));
    sign(kx - ez * 0.27, 2.5, kz + ex * 0.27, 1.8, 0.42, yaw, "DIRTY TRICKS", "#1b1420", "#7dff5a", { glow: true });
    add(P("ball", kx - ex * 1.1, 2.05, kz - ez * 1.1, 0.24, 0.26, 0.24, "glass", { glow: true, wonk: 0, tint: 0.8 }));
    pools.push({ x: px, z: pz, r: 3.2 });
    for (let i = 0; i < 10; i++) { const an = (i / 10) * Math.PI * 2; add(P("box", px + Math.cos(an) * 2.2, 0.034, pz + Math.sin(an) * 2.2, 0.6, 0.012, 0.12, i % 2 ? "black" : "peel", { ry: -an + Math.PI / 2, flat: true, wonk: 0 })); }
  }

  // ---------------------------------------------------------------- FELL OFF A LORRY (RB37, Blake: "correct obvious geographical disadvantages through existing shop access, stock distribution"). Everything Dave
  // asks for whole is in RIVET HARDWARE, in the south, and the two northern forts won half as often. So a little of RIVET's stock never gets there.
  // (RB38.2: it lies in the south now, between the two southern forts, which need it more: see DROP. RB39: on the west avenue, between the two western ones, for the same reason. RB39.2: round the corner of the roundabout, nearer the south-western one.) Nothing about it is solid.
  const drop = SQUARE ? { x: DROP.x, z: DROP.z } : undefined;
  if (drop) { const { x, z } = drop;
    for (const [dx, ry] of [[-0.95, 0.04], [0.95, -0.07]] as const) { for (let k = 0; k < 5; k++) add(P("box", x + dx, 0.13, z + (k - 2) * 0.22, 1.3, 0.04, 0.15, "wood", { ry, noInk: k > 0 && k < 4 })); for (const e of [-0.5, 0, 0.5]) add(P("box", x + dx + e, 0.06, z, 0.1, 0.1, 1.04, "woodDark", { ry })); }
    add(P("box", x - 2.3, 0.42, z - 0.1, 0.8, 0.84, 0.8, "cardboard", { ry: 0.25 })); add(P("box", x - 2.3, 0.42, z - 0.1, 0.82, 0.86, 0.14, "tape", { ry: 0.25, noInk: true }));
    add(P("box", x + 1.86, 0.95, z - 0.5, 0.07, 1.9, 0.07, "woodDark", { rz: 0.04 })); sign(x + 1.86, 1.62, z - 0.44, 1.5, 0.62, 0, "FELL OFF A LORRY", "#8a3a24", "#f2e2b8");
    DROP.places.forEach(([dx, dz, dept], i) => out.loot.push({ kind: kindOf(DROP.first[i]), x: x + dx, y: dept === "heavy" ? 0 : 0.15, z: z + dz, shop: "rivet", centre: false, cls: "low", dept, drop: true }));
  }

  // (RB38) The last of what you can search, now that every door, window and lamp-post is where it is. Nothing stands in front of a door or a shop window, in anything else, or where nobody could get a fist to it.
  if (SQUARE) { const hard = parts.filter((p) => p.solid && p.y - p.h / 2 < 1.6 && p.y + p.h / 2 > 0.4), gone = new Set<Part>(), about = [...new Set([...parts.filter((p) => !oldLook.has(p)), ...newLook])], fronts = about.filter((p) => p.shape === "art" && p.y < 3 && /^(door|shop|shutter)/.test(p.art ?? "")), low = about.filter((p) => !p.solid && p.y < 1.3 && p.h > 0.3 && p.w < 1.3 && p.d < 1.3 && p.shape !== "art" && p.shape !== "sign");
    const reach = (kind: FindKind, x: number, z: number, yaw: number, self?: Part) => { const d = FINDS[kind].r + 0.75, fx = x + Math.sin(yaw) * d, fz = z + Math.cos(yaw) * d; return !walledIn(fx, fz) && !onRoad(x, z) && !hard.some((p) => p !== self && !gone.has(p) && p.shape !== "prism" && Math.abs(p.x - fx) < p.w / 2 + 0.46 && Math.abs(p.z - fz) < p.d / 2 + 0.46); };
    const tidy = (x: number, z: number, r: number, self?: FindSpot) => !low.some((p) => Math.hypot(p.x - x, p.z - z) < r + Math.max(p.w, p.d) / 2) && !finds.some((q) => q !== self && Math.hypot(q.x - x, q.z - z) < r + 0.45);
    const inPile = (x: number, z: number) => !!drop && Math.abs(x - drop.x - 0.6) < 4.2 && Math.abs(z - drop.z) < 1.7;
    for (let i = finds.length - 1; i >= 0; i--) { const f = finds[i], b = findBox.get(f); if (indoors.has(f)) continue; 
      if (inPile(f.x, f.z)) { finds.splice(i, 1); if (b) { gone.add(b); parts.splice(parts.indexOf(b), 1); } continue; } // (RB39: nothing stands in the lorry's pile)
      if (!b && !tidy(f.x, f.z, 0.3, f)) { const s = [1.1, -1.1, 1.9, -1.9].find((t) => tidy(f.x + Math.cos(f.yaw) * t, f.z - Math.sin(f.yaw) * t, 0.3, f)); if (s) { f.x += Math.cos(f.yaw) * s; f.z -= Math.sin(f.yaw) * s; } else { finds.splice(i, 1); continue; } }
      if (reach(f.kind, f.x, f.z, f.yaw, b)) continue; finds.splice(i, 1); if (b) { gone.add(b); parts.splice(parts.indexOf(b), 1); } }
    // vending machines on plain walls, and dumpsters on the worn streets
    for (const w of walls) { const c = Math.abs(Math.sin(w.mx * 7.13 + w.mz * 31.7) * 9631.7) % 1, kind: FindKind | null = c < 0.36 ? "vending" : w.cls === "low" && c < 0.9 ? "dumpster" : null; if (!kind) continue; const v = kind === "vending", half = v ? 0.5 : 0.95, off = v ? 0.52 : 0.76, ax = Math.abs(w.nx) > 0.5;
      for (let k = 0; k < 9; k++) { const t = ((k % 2 ? 1 : -1) * Math.ceil(k / 2) / 4) * (w.l / 2 - half - 0.3), x = w.mx + w.nx * off + ((w.b[0] - w.a[0]) / w.l) * t, z = w.mz + w.nz * off + ((w.b[1] - w.a[1]) / w.l) * t, yaw = Math.atan2(w.nx, w.nz);
        if (inPile(x, z) || fronts.some((p) => Math.abs((p.x - x) * w.nx + (p.z - z) * w.nz) < 1.6 && Math.hypot(p.x - x, p.z - z) < p.w / 2 + half + 0.1) || finds.some((q) => q.kind === kind && Math.hypot(q.x - x, q.z - z) < 24) || !tidy(x, z, half) || hard.some((p) => !gone.has(p) && p.shape !== "prism" && Math.abs(p.x - x) < p.w / 2 + half && Math.abs(p.z - z) < p.d / 2 + half) || !reach(kind, x, z, yaw)) continue;
        find(kind, x, z, yaw, v ? (ax ? [0.8, 1.0] : [1.0, 0.8]) : ax ? [1.1, 1.9] : [1.9, 1.1]); hard.push(parts[parts.length - 1]); break; } } }

  // (RB43) nothing that was painted on, or fixed to, the wall a passage now goes through
  for (const q of placed) { const d = q.plan.nook ? q.plan.doors.find((e) => e.side === "back") : undefined; if (!d) continue; for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; if (p.solid || p.tag || p.y - p.h / 2 > 3.6 || p.y + p.h / 2 < 0.25 || p.layer) continue; const [u, v] = toPlan(q, p.x, p.z), wide = p.shape === "sign" || p.shape === "art" ? p.w / 2 : 0; if (v > q.plan.D - 1.5 && v < q.plan.D + 1.1 && Math.abs(u - d.at) < d.w / 2 + 0.25 + wide) parts.splice(i, 1); } }

  const meta: MapMeta = {
    wire,
    half: H, forts, spawns: forts.map((f) => SQUARE ? { x: f.x, z: f.z - Math.sign(f.z) * 6.9, yaw: f.z < 0 ? 0 : Math.PI } : ({ x: f.x + (f.x < 0 ? 2.6 : -2.6), z: f.z - 2.9, yaw: Math.PI })),
    ...(drop ? { drop } : {}), ...(finds.length ? { finds } : {}), sellPad, buyPad, buyKeeper, tricksPad, tricksKeeper, duckHome: { x: 0, z: SQUARE ? 12.6 : 0 }, peels, ...(SQUARE ? { scrapPad: padOf(merchant("scrap")), buildPad: padOf(merchant("build")) } : {}),
    // (the yard map's street lines: not used here)
    streetN: 0, shopFront: 0, laneN: 0, south: -H, east: H,
  };
  void R;
  return { plan, meta, placed, out };
}
