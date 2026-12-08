// TRASHINGTON 350, BUILT (RB6): the plan in city.ts turned into the parts a map is made of: streets, the roundabout
// with the four forts and the market's four stalls, every building as an upright shape on its own irregular outline
// (with windows, doors and a roof), the open places furnished (car parks, greens, allotments, playgrounds, scrapyards,
// ball courts), street lamps and trees, and the four shops whose floorplans exist (the other eight are shells with
// their sign up). Collision is the solid parts; everything else is dressing.
// A first, grey-box-plus pass: it is meant to be WALKED, timed and judged before any of it is refined.
import { buildCity, clip, inside, CITY, OPEN, BUILT, type Plot, type Pt } from "./city.js";
import { WALL_T, type PlacedShop } from "./shops.js";
import { ALL_SHOPS } from "./shops2.js";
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
const CHINATOWN = ["WOK THIS WAY", "DIM SUM & THEN SOME", "NOODLE ME THIS", "LUCKY CAT TAT", "TEA FOR TWO-FIFTY", "FORTUNE FAKERY", "DUMPLING DUNGEON", "BAO WOW", "THE GOLDEN CHOPSTICK", "RICE TO MEET YOU"];
const LITTLE_ITALY = ["PASTA LA VISTA", "PIZZA BY THE INCH", "GELATO GOOD TO BE TRUE", "MAMMA'S MEATBALLS", "ESPRESSO YOURSELF", "CANNOLI HOPE", "THE LEANING TOWER OF PIZZA", "PENNE FOR YOUR THOUGHTS", "TIRAMISU TOO", "NONNA'S KNOCK-OFFS"];
const POSTERS = ["LOST: ONE DUCK", "VOTE BIN FOR MAYOR", "NO BALL GAMES", "CASH 4 TAT", "MISSING SOCK", "BIG SALE (ISH)"];
const TAGS = ["BANDITZ WOZ ERE", "DUCK 4 MAYOR", "UP THE FORTS", "BIN DAY IS A LIE", "NOT ART", "WET PAINT"];
/** shopfront colours: [fascia board, letters, awning] */
const FRONTS: [string, string, Mat][] = [["#c8351f", "#f4efe2", "canvasRed"], ["#1f6fb5", "#f4efe2", "island"], ["#2f8f5a", "#f4efe2", "leaf"], ["#f2bd2c", "#2a2622", "gold"], ["#2a2622", "#f2bd2c", "canvasWhite"], ["#6b4c9a", "#ffe14a", "sofa"], ["#f4efe2", "#c8351f", "canvasWhite"]];

export function buildCityScene(): { meta: MapMeta; placed: PlacedShop[]; out: Out } {
  const plan = buildCity(), rng = rngOf(3506), out = makeOut(), { parts, pools } = out;
  const add = (...p: Part[]) => { parts.push(...p); };
  const sign = (...a: Parameters<typeof signPart>) => add(signPart(...a));
  const H = CITY.half, TILE = 58;

  // ---------------------------------------------------------------- the ground, in tiles (each is drawn only when it's in view)
  for (let x = -H; x < H; x += TILE) for (let z = -H; z < H; z += TILE) {
    const w = Math.min(TILE, H - x), d = Math.min(TILE, H - z);
    add(P("box", x + w / 2, -0.05, z + d / 2, w, 0.1, d, "paving", { flat: true, wonk: 0 }));
  }
  // the two avenues and the two ring streets: tarmac between KERBS, a broken white line down the middle, in pieces
  const AV = 8, ST = 6, LINES = [0, 72, -72, 126, -126];
  /** is this spot on some OTHER street's tarmac (a junction), or on the roundabout? No kerb is laid across those. */
  const junction = (x: number, z: number, alongX: boolean) => Math.hypot(x, z) < CITY.roadOut + 0.6 || LINES.some((c) => Math.abs((alongX ? x : z) - c) < (c === 0 ? AV : ST) / 2 + 0.5);
  const road = (ax: number, az: number, bx: number, bz: number, w: number) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 29)), alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k, l = len / n;
      add(P("box", x, 0.006, z, alongX ? l : w, 0.012, alongX ? w : l, "road", { flat: true, wonk: 0 }));
      for (let j = 0; j < Math.floor(l / 6); j++) { const o = (j + 0.5) * 6 - l / 2; add(P("box", x + (alongX ? o : 0), 0.016, z + (alongX ? 0 : o), alongX ? 2.4 : 0.16, 0.01, alongX ? 0.16 : 2.4, "white", { flat: true, wonk: 0 })); }
    }
    // the kerbs: a low stone edge either side, left out across junctions
    const m = Math.max(1, Math.round(len / 4)), kl = len / m;
    for (let i = 0; i < m; i++) for (const side of [1, -1]) {
      const k = (i + 0.5) / m, x = ax + (bx - ax) * k + (alongX ? 0 : side * (w / 2 + 0.11)), z = az + (bz - az) * k + (alongX ? side * (w / 2 + 0.11) : 0);
      if (junction(alongX ? ax + (bx - ax) * k : x, alongX ? z : az + (bz - az) * k, alongX)) continue;
      add(P("box", x, 0.07, z, alongX ? kl : 0.22, 0.14, alongX ? 0.22 : kl, "kerb", { wonk: 0 }));
    }
  };
  // (v6: nothing crosses the outer band: the avenues and the first ring street stop at the outer ring street)
  const OUT = 126 + ST / 2;
  for (const s of [1, -1]) { road(0, s * CITY.roadOut, 0, s * OUT, AV); road(s * CITY.roadOut, 0, s * OUT, 0, AV); }
  for (const s of [1, -1]) { road(-OUT, s * 72, OUT, s * 72, ST); road(s * 72, -OUT, s * 72, OUT, ST); road(-OUT, s * 126, OUT, s * 126, ST); road(s * 126, -OUT, s * 126, OUT, ST); }
  // (the landmarks' grounds are laid further down, once the lamps, trees and fences exist)

  // ---------------------------------------------------------------- the roundabout: the road, the green, the market plaza
  const RB = 72, ring = (r0: number, r1: number, i: number, n = RB): Pt[] => { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2; return [[Math.cos(a0) * r0, Math.sin(a0) * r0], [Math.cos(a0) * r1, Math.sin(a0) * r1], [Math.cos(a1) * r1, Math.sin(a1) * r1], [Math.cos(a1) * r0, Math.sin(a1) * r0]]; };
  for (let i = 0; i < RB; i++) { // the ring of tarmac, in enough wedges to be round, with a kerb inside and out
    add(prism(ring(CITY.kerb, CITY.roadOut, i), 0, 0.012, "road", { flat: true }));
    add(prism(ring(CITY.kerb - 0.24, CITY.kerb, i), 0, 0.14, "kerb"));
    const a = ((i + 0.5) / RB) * Math.PI * 2, off = Math.min(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) * CITY.roadOut;
    if (off > AV / 2 + 0.4) add(prism(ring(CITY.roadOut, CITY.roadOut + 0.24, i), 0, 0.14, "kerb")); // (open where the avenues come in)
    if (i % 3 === 0) add(prism(ring((CITY.kerb + CITY.roadOut) / 2 - 0.08, (CITY.kerb + CITY.roadOut) / 2 + 0.08, i * 2, RB * 2), 0.004, 0.012, "white", { flat: true })); // the lane line
  }
  add(prism(disc(0, 0, CITY.kerb - 0.2, RB), 0, 0.014, "grass", { flat: true }));
  add(prism(disc(0, 0, CITY.plaza, 48), 0, 0.022, "paving", { flat: true, tint: 1.08 }));
  for (let i = 0; i < 4; i++) { // a paved path from each avenue to the market, and a zebra crossing over the roundabout's road
    const a = i * Math.PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), mid = (CITY.plaza + CITY.kerb) / 2, len = CITY.kerb - CITY.plaza + 0.4;
    add(P("box", c * mid, 0.017, s * mid, c ? len : 3.4, 0.012, c ? 3.4 : len, "paving", { flat: true, wonk: 0, tint: 0.93 }));
    for (const e of [-1.82, 1.82]) add(P("box", c * mid + (c ? 0 : e), 0.03, s * mid + (c ? e : 0), c ? len : 0.24, 0.06, c ? 0.24 : len, "kerb", { wonk: 0 }));
    for (let k = 0; k < 8; k++) { const r = CITY.kerb + 0.7 + k * 1.05; add(P("box", c * r, 0.02, s * r, c ? 0.55 : 3.6, 0.01, c ? 3.6 : 0.55, "white", { flat: true, wonk: 0 })); }
  }
  // the forts' plots (room to grow: a worn patch 9 m across), the forts' own collision, their bank mats, a lantern each
  const forts = plan.forts.map((f) => ({ x: f.x, z: f.z, mat: { x: f.x, z: f.z - 2.9, r: 1.9 } }));
  forts.forEach((f, i) => {
    { const mid = Math.atan2(f.z, f.x), n = 10, half = 29 * R; // its slice of the green: from near the plaza out to near the kerb
      for (let k = 0; k < n; k++) { const a0 = mid - half + (2 * half * k) / n, a1 = mid - half + (2 * half * (k + 1)) / n, r0 = CITY.plaza + 3.5, r1 = CITY.kerb - 3.5; add(prism([[Math.cos(a0) * r0, Math.sin(a0) * r0], [Math.cos(a0) * r1, Math.sin(a0) * r1], [Math.cos(a1) * r1, Math.sin(a1) * r1], [Math.cos(a1) * r0, Math.sin(a1) * r0]], 0, 0.06, "dirt", { flat: true })); } }
    add(P("box", f.x, 0.725, f.z, 1.6, 1.45, 2.1, "cardboard", { solid: true, hidden: true }));
    add(P("box", f.x + 0.1, 1.84, f.z + 0.42, 0.74, 0.78, 0.8, "cardboard", { solid: true, hidden: true }));
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = f.mat.r; add(P("box", f.mat.x + Math.cos(a) * r, 0.03, f.mat.z + Math.sin(a) * r, 0.8, 0.012, 0.14, k % 2 ? "tape" : "cardboardDark", { ry: -a + Math.PI / 2, flat: true, wonk: 0 })); }
    pools.push({ x: f.x - 0.86, z: f.z - 1.7, r: 2.6 });
    const post = (dx: number, dz: number) => { add(P("cyl", f.x + dx, 0.5, f.z + dz, 0.12, 1.0, 0.12, "woodDark", { solid: true })); add(P("box", f.x + dx, 1.05, f.z + dz, 0.5, 0.3, 0.04, (["flagRed", "island", "gold", "staffFloor"] as Mat[])[i])); };
    post(5.5, -5); post(-5.5, -5); // two marker flags in the fort's colour at the front corners of its plot
  });
  // the market: four stalls round the plaza, each with its back to an avenue and its counter to the middle
  const STALL: Record<string, [string, string, Mat]> = { sell: ["SELL", "#c8351f", "canvasRed"], buy: ["BUY", "#1f6fb5", "island"], craft: ["CRAFT", "#8a6a12", "gold"], scrap: ["SCRAP", "#3a3640", "metal"] };
  let sellPad = { x: 0, z: 0, r: 2.3 };
  for (const st of plan.stalls) {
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
  }
  add(P("box", 0, 0.12, 0, 1.9, 0.24, 1.9, "woodDark", { solid: true })); // THE GOLDEN DUCK's plinth, in the very middle

  // ---------------------------------------------------------------- street lamps, trees, bins
  const lamp = (x: number, z: number) => {
    add(P("cyl", x, 1.7, z, 0.16, 3.4, 0.16, "woodDark", { solid: true }));
    add(P("box", x, 3.5, z, 0.42, 0.46, 0.42, "glass", { glow: true, wonk: 0 }));
    pools.push({ x, z, r: 4.6 });
  };
  const tree = (x: number, z: number, s: number) => {
    add(P("cyl", x, 1.1 * s, z, 0.42 * s, 2.2 * s, 0.42 * s, "trunk", { solid: true }));
    add(P("ball", x, 3.0 * s, z, 3.0 * s, 2.3 * s, 3.0 * s, "leaf"));
    add(P("ball", x + 0.8 * s, 3.9 * s, z + 0.3 * s, 2.0 * s, 1.7 * s, 2.0 * s, "leafDark"));
  };
  const bin = (x: number, z: number) => { add(P("cyl", x, 0.5, z, 0.62, 1.0, 0.62, "leafDark", { solid: true })); add(P("cyl", x, 1.03, z, 0.7, 0.08, 0.7, "roof")); };
  for (const s of [1, -1]) for (let d = 54; d < 120; d += 24) { // down both sides of both avenues
    const side = (Math.round(d / 24) % 2 ? 1 : -1) * 4.95;
    lamp(side, s * d); lamp(s * d, side);
    if (d % 48 < 24) { tree(-side, s * (d + 9), 0.45 + rng() * 0.12); tree(s * (d + 9), -side, 0.45 + rng() * 0.12); }
    else { bin(-side, s * (d + 6)); bin(s * (d + 6), -side); }
  }
  for (const d of [72, 126]) for (const s of [1, -1]) for (let t = -d + 14; t < d - 8; t += 34) { if (Math.abs(t) < 12) continue; lamp(t, s * (d + 3.75)); lamp(s * (d + 3.75), t); }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; lamp(Math.cos(a) * 45.6, Math.sin(a) * 45.6); } // round the roundabout
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; tree(Math.cos(a) * 30.5, Math.sin(a) * 30.5 + (Math.sin(a) > 0 ? 2 : 0), 1); }

  // ---------------------------------------------------------------- every lot: a building, a place, a shop or a landmark
  const placed: PlacedShop[] = [];
  const solidPlots = plan.plots.filter((p) => !OPEN.has(p.kind));
  /** is this spot inside some building's lot? (a wall right up against the next building gets no windows) */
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
      if (walledIn((a[0] + b[0]) / 2 + nx * 0.7, (a[1] + b[1]) / 2 + nz * 0.7, self)) return;
      const n = Math.floor(l / 3.3), ry = Math.atan2(-ez, ex);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = a[0] + ex * t + nx * 0.05, z = a[1] + ez * t + nz * 0.05;
        for (let f = ground === "none" ? 0 : 1; f < floors; f++) {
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
        if (ground !== "none" && ground !== "open" && i !== shopSide) {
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
    for (let i = 0; i < 20; i++) { const x = b.x0 + rng() * (b.x1 - b.x0), z = b.z0 + rng() * (b.z1 - b.z0); if (inside(inn, x, z)) return [x, z]; }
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
    if (pl.kind === "shop" && BUILT.has(pl.id)) {
      // a shop with a floorplan: stood on the north side of its plot, its door to the street
      // (it faces the street on the side of its block nearest the middle: north in the south of the map, south in the north)
      const sp = ALL_SHOPS.find((s) => s.id === pl.id)!, b = bounds(pl.poly), mx = (b.x0 + b.x1) / 2;
      const s: PlacedShop = pl.cz < 0 ? { plan: sp, xEast: mx + sp.W / 2, zFront: b.z1 - 1.1 - WALL_T } : { plan: sp, xEast: mx - sp.W / 2, zFront: b.z0 + 1.1 + WALL_T, turn: 2 };
      placed.push(s);
      emitShop(s, out);
      continue;
    }
    const body = inset(pl.poly, pl.kind === "landmark" ? 1.2 : 0.12);
    if (body.length < 3) continue;
    if (pl.kind === "landmark") {
      const LOOK: Record<string, [Mat, string, string, number]> = { museum: ["stone", "#f1e2b6", "#2a2622", 26], bank: ["concrete", "#1b2040", "#f2bd2c", 44], casino: ["brickDark", "#2a0a14", "#ffd23c", 46], hotel: ["wallHigh", "#f4efe2", "#8a6a12", 54], ballet: ["render", "#5a0f1c", "#f2bd2c", 24] };
      const [mat, board, ink, h] = LOOK[pl.id];
      add(prism(body, 0, h, mat, { solid: true }));
      add(prism(inset(body, -0.5), h, 0.7, "roof"));
      add(prism(inset(body, 4), h + 0.7, 6, mat, { tint: 0.9 }));
      { const top = inset(body, 9); if (top.length >= 3) add(prism(top, h + 6.7, 5, mat, { tint: 0.82 })); }
      if (pl.id === "ballet") { // the stage tower at the corner end, and a gold dome over the front of house
        const b = bounds(body), far = Math.abs(b.z0) > Math.abs(b.z1) ? b.z0 : b.z1, sgn = far === b.z0 ? 1 : -1;
        add(prism([[b.x0 + 3, far + sgn * 3], [b.x1 - 3, far + sgn * 3], [b.x1 - 3, far + sgn * 26], [b.x0 + 3, far + sgn * 26]], h, 14, mat, { tint: 0.86 }));
        add(P("ball", (b.x0 + b.x1) / 2, h + 2, far + sgn * (b.z1 - b.z0 - 14), 22, 14, 22, "gold"));
      }
      windows(body, Math.floor(h / 3), 0, 0.45, "door", pl.id !== "bank", pl);
      const at = wallSign(pl, body, 6.2, 2.4, pl.name, board, ink, true);
      // a grand way in: two columns and a canopy, and the word on the door
      for (const o of [-2.9, 2.9]) add(P("cyl", at.x + at.nx * 1.3 + Math.cos(at.ry) * o, 2.2, at.z + at.nz * 1.3 - Math.sin(at.ry) * o, 0.6, 4.4, 0.6, "white", { solid: true }));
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
    // (the old game's mix of walls by tier: low = grimy brick, whitewash, tin, concrete, clapboard; mid = render, brick, clapboard, tile; high = stone)
    const mats: Mat[] = cls === "low" ? (pl.kind === "works" || pl.kind === "garage" ? ["tin", "concrete", "tin", "brickDark"] : ["brickDark", "brickDark", "whitewash", "concrete", "clapboard", "brick"]) : cls === "mid" ? ["render", "brick", "clapboard", "tiles", "whitewash", "render", "brick"] : ["stone", "stone", "stone", "concrete", "tiles"];
    const mat = mats[Math.floor(rng() * mats.length)], tint = cls === "low" ? 0.74 + rng() * 0.2 : cls === "mid" ? 0.96 + rng() * 0.16 : 0.97 + rng() * 0.08;
    const arcade = pl.kind === "arcade", y0 = arcade ? 3.4 : 0, h = f * 3 + 0.4 - y0;
    add(prism(body, y0, h, mat, { solid: true, tint }));
    add(prism(inset(body, -0.3), y0 + h, 0.3, cls === "high" ? "gold" : "roof", { tint: 0.9 + rng() * 0.2 }));
    if (cls === "high") { const lid = inset(body, 0.25); if (lid.length >= 3) add(prism(lid, y0 + h + 0.3, 0.06, "roof", { flat: true })); } // (a gold cornice round a tar roof, not a gold roof)
    if (arcade) { // a walk-through ground floor: the building stands on legs
      add(prism(body, 0, 0.024, "paving", { flat: true, tint: 0.88 }));
      const legs = inset(body, 0.55);
      for (const [x, z] of legs) add(P("cyl", x, 1.7, z, 0.6, 3.4, 0.6, cls === "high" ? "white" : "concrete", { solid: true }));
      const c = mid(body); pools.push({ x: c[0], z: c[1], r: 4 });
      // walls down its two longest sides (you walk through the short ends), strip lights, posters and a stall inside
      const edges = body.map((a, i) => ({ a, b: body[(i + 1) % body.length] })).map((e) => ({ ...e, l: Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) })).sort((p, q) => q.l - p.l).slice(0, 2);
      edges.forEach((e, k) => {
        const ex = (e.b[0] - e.a[0]) / e.l, ez = (e.b[1] - e.a[1]) / e.l;
        let nx = -ez, nz = ex; if (nx * (c[0] - e.a[0]) + nz * (c[1] - e.a[1]) < 0) { nx = -nx; nz = -nz; }
        add(prism([e.a, e.b, [e.b[0] + nx * 0.3, e.b[1] + nz * 0.3], [e.a[0] + nx * 0.3, e.a[1] + nz * 0.3]], 0, 3.4, mat, { solid: true, tint: tint * 0.85 }));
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
    if (f >= 6) { const c = inset(body, 2.2); if (c.length >= 3) add(prism(c, y0 + h + 0.3, 2.6, mat, { tint: tint * 0.9 })); } // a stepped top on the tall ones
    else if (cls !== "high" && rng() < 0.5) { const c = spot(body, 1.6); if (c) add(P("box", c[0], y0 + h + 0.9, c[1], 0.7, 1.4, 0.7, cls === "low" ? "tin" : "brickDark")); } // a chimney or a flue
    if (cls === "high" && f >= 2) add(prism(inset(body, -0.14), 3.3, 0.26, "white")); // a string course over the ground floor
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
    // CHINATOWN (the east ring street) and LITTLE ITALY (the west one), between the first ring streets: Blake's map
    const theme = front && Math.abs(Math.abs(front.mx) - 126) < 6.5 && Math.abs(front.mz) < 72 && Math.abs(front.nx) > 0.7 ? (front.mx > 0 ? "china" : "italy") : "";
    const industrial = pl.kind === "works" || pl.kind === "garage";
    let shopSide = -1;
    if (front && !arcade && (theme || (!industrial && rng() < (cls === "low" ? 0.6 : cls === "mid" ? 0.85 : 0.7)))) {
      // a little business on the ground floor: a fascia with its name, an awning, a lit window of stock, a door
      shopSide = front.i;
      const name = theme === "china" ? CHINATOWN[Math.floor(rng() * CHINATOWN.length)] : theme === "italy" ? LITTLE_ITALY[Math.floor(rng() * LITTLE_ITALY.length)] : BUSINESS[Math.floor(rng() * BUSINESS.length)];
      const k = name.length % FRONTS.length, [board, ink, cloth] = theme === "china" ? ["#b3201c", "#f2bd2c", "canvasRed"] as const : theme === "italy" ? ["#f4efe2", "#2f8f5a", "leaf"] as const : FRONTS[k];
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
      if (theme === "china") for (const t of [-W / 2 + 0.5, W / 2 - 0.5]) { const [x, z] = out(1.3, t); add(P("ball", x, 2.2, z, 0.5, 0.62, 0.5, "canvasRed", { glow: true })); add(P("cyl", x, 1.82, z, 0.1, 0.16, 0.1, "gold", { noInk: true })); }
      if (theme === "italy" && rng() < 0.6) { const [x, z] = out(1.5, -1); add(P("cyl", x, 0.38, z, 0.8, 0.06, 0.8, "canvasWhite")); add(P("cyl", x, 0.19, z, 0.1, 0.38, 0.1, "black", { noInk: true })); for (const o of [-0.7, 0.7]) { const [cx2, cz2] = out(1.5, -1 + o); add(P("box", cx2, 0.25, cz2, 0.36, 0.5, 0.36, "wood", { noInk: true })); } }
    } else if (front && !arcade) { // no shop: a drainpipe, and on the worn streets a poster or a tag
      const [x, z] = [front.a[0] + front.nx * 0.12 + (front.b[0] - front.a[0]) * 0.04, front.a[1] + front.nz * 0.12 + (front.b[1] - front.a[1]) * 0.04];
      add(P("cyl", x, h / 2, z, 0.16, h, 0.16, "metal", { noInk: true }));
    }
    // posters and tags on the other street walls, bins and crates at the kerb, tanks and aerials on the roofs
    for (const sd of sides.slice(shopSide >= 0 ? 1 : 0, 3)) {
      const r = rng();
      if (cls === "low" && r < 0.4) { const t = TAGS[Math.floor(rng() * TAGS.length)], col = (["#ff5a8a", "#7dff5a", "#2fb6ff", "#ffe14a"] as const)[Math.floor(rng() * 4)]; sign(sd.mx + sd.nx * 0.15, 1.5, sd.mz + sd.nz * 0.15, Math.min(sd.l - 1, 0.6 + t.length * 0.3), 0.8, sd.face, t, col, "#1b1420"); }
      else if (cls !== "high" && r < 0.62) { const t = POSTERS[Math.floor(rng() * POSTERS.length)]; sign(sd.mx + sd.nx * 0.15 + (sd.b[0] - sd.a[0]) / sd.l * 1.4, 1.7, sd.mz + sd.nz * 0.15 + (sd.b[1] - sd.a[1]) / sd.l * 1.4, 1.2, 1.5, sd.face, t, "#f7efdc", "#c8351f"); }
      if (rng() < (cls === "high" ? 0.12 : 0.34)) { const t = (rng() - 0.5) * (sd.l - 2), x = sd.mx + sd.nx * 0.55 + (sd.b[0] - sd.a[0]) / sd.l * t, z = sd.mz + sd.nz * 0.55 + (sd.b[1] - sd.a[1]) / sd.l * t;
        if (rng() < 0.5) { add(P("cyl", x, 0.5, z, 0.6, 1.0, 0.6, cls === "low" ? "black" : "leafDark", { tint: 1.3 })); add(P("cyl", x, 1.03, z, 0.66, 0.07, 0.66, "roof")); }
        else { add(P("box", x, 0.3, z, 0.6, 0.6, 0.6, "crate")); if (rng() < 0.5) add(P("box", x + 0.1, 0.85, z, 0.5, 0.5, 0.5, "cardboard")); } }
    }
    if (f >= 3 && rng() < 0.3) { const c = spot(body, 2.2); if (c) { for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) add(P("cyl", c[0] + dx, y0 + h + 0.9, c[1] + dz, 0.12, 1.2, 0.12, "woodDark", { noInk: true })); add(P("cyl", c[0], y0 + h + 2.4, c[1], 1.8, 1.9, 1.8, "wood")); add(P("cone", c[0], y0 + h + 3.6, c[1], 2.0, 0.6, 2.0, "roof")); } } // a water tank
    if (rng() < 0.35) { const c = spot(body, 1.2); if (c) { add(P("cyl", c[0], y0 + h + 1.6, c[1], 0.06, 2.6, 0.06, "black", { noInk: true })); add(P("box", c[0], y0 + h + 2.5, c[1], 1.0, 0.04, 0.04, "black", { noInk: true })); add(P("box", c[0], y0 + h + 2.1, c[1], 0.7, 0.04, 0.04, "black", { noInk: true })); } } // an aerial
    windows(body, f, 0, cls === "low" ? 0.16 : cls === "mid" ? 0.4 : 0.55, arcade ? "open" : cls === "low" || pl.kind === "shut" || pl.kind === "garage" ? "shut" : "door", cls === "high", pl, shopSide);
  }
  // ---------------------------------------------------------------- CHINATOWN and LITTLE ITALY: a gateway at each end, and things strung across the street
  for (const side of [1, -1]) {
    const x = side * 126, china = side > 0, name = china ? "CHINATOWN" : "LITTLE ITALY", post: Mat = china ? "canvasRed" : "leaf";
    for (const zz of [-66, 66]) { // the gateways, just inside the first ring streets
      for (const o of [-3.7, 3.7]) { add(P("cyl", x + o, 3.2, zz, 0.5, 6.4, 0.5, post, { solid: true })); add(P("box", x + o, 0.3, zz, 0.9, 0.6, 0.9, "stone")); }
      add(P("box", x, 6.5, zz, 9.4, 0.5, 0.7, post)); add(P("box", x, 7.25, zz, 8.2, 1.0, 0.4, china ? "gold" : "canvasWhite"));
      if (china) { add(P("box", x, 8.0, zz, 10.6, 0.3, 1.5, "roof", { tint: 0.7 })); add(P("box", x, 8.3, zz, 7.5, 0.3, 1.1, "canvasRed")); }
      else add(P("box", x, 7.95, zz, 8.2, 0.4, 0.44, "canvasRed"));
      for (const f2 of [0, Math.PI]) sign(x, 7.25, zz + (f2 ? -0.22 : 0.22), 6.8, 0.8, f2, name, china ? "#f2bd2c" : "#f7efdc", china ? "#b3201c" : "#2f8f5a", { glow: true });
      pools.push({ x, z: zz, r: 5 });
    }
    for (let zz = -56, k = 0; zz <= 56; zz += 8, k++) { // lanterns (or bunting) across the street
      add(P("box", x, 6.0, zz, 8.6, 0.04, 0.04, "black", { noInk: true, wonk: 0 }));
      for (let t = -3.5; t <= 3.5; t += 1) {
        if (china) add(P("ball", x + t, 5.62, zz, 0.5, 0.6, 0.5, (t + k) % 2 ? "canvasRed" : "gold", { glow: true, noInk: true }));
        else add(P("cone", x + t, 5.76, zz, 0.04, 0.44, 0.4, (["leaf", "canvasWhite", "canvasRed"] as Mat[])[(((t + 3.5) | 0) + k) % 3], { rx: Math.PI, noInk: true, wonk: 0 }));
      }
    }
    for (const zz of [-40, -8, 24, 52]) { // street food: a stall on the pavement, steam or a striped umbrella
      const sx2 = x + side * 3.75 * (zz % 16 ? 1 : -1);
      add(P("box", sx2, 0.5, zz, 0.8, 1.0, 2.0, "wood", { solid: true })); add(P("box", sx2, 2.25, zz, 1.5, 0.08, 2.6, china ? "canvasRed" : "leaf")); for (const o of [-1.1, 1.1]) add(P("cyl", sx2, 1.15, zz + o, 0.08, 2.3, 0.08, "woodDark", { noInk: true }));
      for (let q = 0; q < 3; q++) add(P(china ? "cyl" : "ball", sx2, 1.12, zz - 0.6 + q * 0.6, 0.34, china ? 0.22 : 0.3, 0.34, china ? "wood" : (["canvasRed", "gold", "leaf"] as Mat[])[q], { noInk: true }));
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
    if (len < 0.8) return;
    const ex = (bx - ax) / len, ez = (bz - az) / len, nx = -ez * 0.05, nz = ex * 0.05, n = Math.max(1, Math.round(len / 2));
    const strip: Pt[] = [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]];
    add(prism(strip, 0, h, "metal", { solid: true, hidden: true }));
    for (const y of [0.25, h / 2, h - 0.1]) add(prism(strip, y, 0.07, "metal"));
    for (let i = 0; i <= n; i++) add(P("cyl", ax + ex * (len * i) / n, h / 2, az + ez * (len * i) / n, 0.1, h, 0.1, "metal"));
    // the mesh: thin wires, close enough together to read as chain-link
    for (let t = 0.35; t < len - 0.1; t += 0.35) add(P("box", ax + ex * t, h / 2, az + ez * t, 0.025, h - 0.3, 0.025, "metal", { noInk: true, wonk: 0 }));
  }
  // ---------------------------------------------------------------- the back alleys: grimy, lit by one lamp, and they go right through
  for (const al of plan.alleys) {
    add(prism(al.poly, 0, 0.02, "tarmac", { flat: true, tint: 0.82 }));
    // its long axis (the longest edge), its middle, and how long and wide it is
    let li = 0, ll = 0;
    al.poly.forEach((a, i) => { const b = al.poly[(i + 1) % al.poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > ll) { ll = l; li = i; } });
    const a = al.poly[li], b = al.poly[(li + 1) % al.poly.length], ex = (b[0] - a[0]) / ll, ez = (b[1] - a[1]) / ll, [cx, cz] = mid(al.poly), bb = bounds(al.poly);
    const alongX = Math.abs(ex) > Math.abs(ez), wide = alongX ? bb.z1 - bb.z0 : bb.x1 - bb.x0, side = wide / 2 - 0.85;
    if (ll < 10 || wide > 6) continue;
    const at = (t: number, o: number): Pt => [cx + ex * t - ez * o, cz + ez * t + ex * o];
    for (let t = -ll / 2 + 5, k = 0; t < ll / 2 - 4; t += 9 + rng() * 5, k++) {
      const o = (k % 2 ? 1 : -1) * Math.max(0.3, side - 0.25), [x, z] = at(t, o), roll = rng();
      if (roll < 0.45) { // a dumpster, lid up
        add(P("box", x, 0.6, z, alongX ? 1.9 : 1.1, 1.2, alongX ? 1.1 : 1.9, k % 3 ? "leafDark" : "island", { solid: true, tint: 0.8 }));
        add(P("box", x, 1.3, z - (alongX ? 0 : 0), alongX ? 1.95 : 1.15, 0.1, alongX ? 1.15 : 1.95, "black", { rx: alongX ? 0.25 : 0, rz: alongX ? 0 : 0.25 }));
      } else if (roll < 0.75) { // bin bags and a crate
        for (let i = 0; i < 3; i++) add(P("ball", x + (rng() - 0.5) * 0.9, 0.3, z + (rng() - 0.5) * 0.9, 0.7, 0.6, 0.7, "black", { tint: 1.4 }));
        add(P("box", x + (alongX ? 1.1 : 0), 0.3, z + (alongX ? 0 : 1.1), 0.6, 0.6, 0.6, "crate"));
      } else { // a stack of pallets and a puddle
        for (let i = 0; i < 3; i++) add(P("box", x, 0.09 + i * 0.17, z, 1.1, 0.14, 1.0, "wood", { ry: i * 0.12 }));
        const [px, pz] = at(t + 2, -o * 0.4); add(prism(disc(px, pz, 0.8, 9), 0.018, 0.012, "window", { flat: true, tint: 1.3 }));
      }
    }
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
      const c = spot(area, 2.5);
      if (c) { add(P("cyl", c[0], 1.6, c[1], 0.14, 3.2, 0.14, "metal", { solid: true })); add(P("box", c[0] + 0.5, 3.0, c[1], 0.08, 1.0, 1.5, "white")); add(P("cyl", c[0] + 0.85, 2.7, c[1], 0.55, 0.05, 0.55, "canvasRed")); }
      const b = bounds(area); add(P("box", (b.x0 + b.x1) / 2, 0.034, (b.z0 + b.z1) / 2, Math.min(8, (b.x1 - b.x0) * 0.6), 0.01, 0.14, "white", { flat: true, wonk: 0 }));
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
    add(P("cone", pe.x, 0.09, pe.z, 0.3, 0.18, 0.3, "peel", { wonk: 0 }));
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + pe.x; add(P("box", pe.x + Math.cos(a) * 0.22, 0.045, pe.z + Math.sin(a) * 0.22, 0.4, 0.05, 0.13, "peel", { ry: -a, wonk: 0 })); }
  }

  const meta: MapMeta = {
    half: H, forts, spawns: forts.map((f) => ({ x: f.x + (f.x < 0 ? 2.6 : -2.6), z: f.z - 2.9, yaw: Math.PI })),
    sellPad, duckHome: { x: 0, z: 0 }, peels,
    // (the yard map's street lines: not used here)
    streetN: 0, shopFront: 0, laneN: 0, south: -H, east: H,
  };
  void R;
  return { meta, placed, out };
}
