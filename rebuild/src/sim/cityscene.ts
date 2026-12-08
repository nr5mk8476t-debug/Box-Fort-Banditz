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
  // the two avenues and the two ring streets: tarmac, a broken white line down the middle, in pieces
  const road = (ax: number, az: number, bx: number, bz: number, w: number) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 29)), alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k, l = len / n;
      add(P("box", x, 0.006, z, alongX ? l : w, 0.012, alongX ? w : l, "road", { flat: true, wonk: 0 }));
      for (let j = 0; j < Math.floor(l / 6); j++) { const o = (j + 0.5) * 6 - l / 2; add(P("box", x + (alongX ? o : 0), 0.016, z + (alongX ? 0 : o), alongX ? 2.4 : 0.16, 0.01, alongX ? 0.16 : 2.4, "white", { flat: true, wonk: 0 })); }
    }
  };
  for (const s of [1, -1]) { road(0, s * CITY.roadOut, 0, s * H, 5.6); road(s * CITY.roadOut, 0, s * H, 0, 5.6); }
  for (const d of [72, 126]) for (const s of [1, -1]) { road(-d - 2, s * d, d + 2, s * d, 4); road(s * d, -d - 2, s * d, d + 2, 4); }
  for (const lm of plan.plots.filter((p) => p.kind === "landmark")) { // the short streets along each landmark's two inner sides
    const b = bounds(lm.poly), sx = Math.sign(lm.cx), sz = Math.sign(lm.cz), ix = sx > 0 ? b.x0 : b.x1, iz = sz > 0 ? b.z0 : b.z1;
    road(ix - sx * 3, iz - sz * 3, ix - sx * 3, sz * H, 3.6); road(ix - sx * 3, iz - sz * 3, sx * H, iz - sz * 3, 3.6);
  }

  // ---------------------------------------------------------------- the roundabout: the road, the green, the market plaza
  for (let i = 0; i < 28; i++) { // the ring of tarmac, as wedges
    const a0 = (i / 28) * Math.PI * 2, a1 = ((i + 1) / 28) * Math.PI * 2, r0 = CITY.kerb, r1 = CITY.roadOut;
    add(prism([[Math.cos(a0) * r0, Math.sin(a0) * r0], [Math.cos(a0) * r1, Math.sin(a0) * r1], [Math.cos(a1) * r1, Math.sin(a1) * r1], [Math.cos(a1) * r0, Math.sin(a1) * r0]], 0, 0.012, "road", { flat: true }));
  }
  add(prism(disc(0, 0, CITY.kerb, 28), 0, 0.014, "grass", { flat: true }));
  add(prism(disc(0, 0, CITY.plaza, 20), 0, 0.022, "paving", { flat: true, tint: 1.08 }));
  for (let i = 0; i < 4; i++) { // paths from the plaza out to each avenue
    const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    add(P("box", c * 24, 0.016, s * 24, Math.abs(c) > 0.5 ? 24 : 4, 0.012, Math.abs(c) > 0.5 ? 4 : 24, "dirt", { flat: true, wonk: 0 }));
  }
  // the forts' plots (room to grow: a worn patch 9 m across), the forts' own collision, their bank mats, a lantern each
  const forts = plan.forts.map((f) => ({ x: f.x, z: f.z, mat: { x: f.x, z: f.z - 2.9, r: 1.9 } }));
  forts.forEach((f, i) => {
    add(prism(disc(f.x, f.z - 0.6, 9, 14), 0, 0.02, "dirt", { flat: true }));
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
  for (const s of [1, -1]) for (let d = 54; d < H - 6; d += 24) { // down both sides of both avenues
    const side = (Math.round(d / 24) % 2 ? 1 : -1) * 3.8;
    lamp(side, s * d); lamp(s * d, side);
    if (d % 48 < 24) { tree(-side, s * (d + 9), 0.45 + rng() * 0.12); tree(s * (d + 9), -side, 0.45 + rng() * 0.12); }
    else { bin(-side, s * (d + 6)); bin(s * (d + 6), -side); }
  }
  for (const d of [72, 126]) for (const s of [1, -1]) for (let t = -d + 14; t < d - 8; t += 34) { if (Math.abs(t) < 12) continue; lamp(t, s * (d + 2.75)); lamp(s * (d + 2.75), t); }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; lamp(Math.cos(a) * 45.6, Math.sin(a) * 45.6); } // round the roundabout
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; tree(Math.cos(a) * 30.5, Math.sin(a) * 30.5 + (Math.sin(a) > 0 ? 2 : 0), 1); }

  // ---------------------------------------------------------------- every lot: a building, a place, a shop or a landmark
  const placed: PlacedShop[] = [];
  const solidPlots = plan.plots.filter((p) => !OPEN.has(p.kind));
  /** is this spot inside some building's lot? (a wall right up against the next building gets no windows) */
  const walledIn = (x: number, z: number) => solidPlots.some((p) => Math.abs(x - p.cx) < 40 && Math.abs(z - p.cz) < 40 && inside(p.poly, x, z));
  const windows = (poly: Pt[], floors: number, base: number, lit: number, ground: "door" | "shut" | "none" | "open", tall = false) => {
    const [cx, cz] = mid(poly);
    let longest = 0, li = 0;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > longest) { longest = l; li = i; } });
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez);
      if (l < 4.5) return;
      let nx = -ez / l, nz = ex / l;
      if (nx * (cx - a[0]) + nz * (cz - a[1]) > 0) { nx = -nx; nz = -nz; }
      if (walledIn((a[0] + b[0]) / 2 + nx * 0.7, (a[1] + b[1]) / 2 + nz * 0.7)) return;
      const n = Math.floor(l / 3.3), ry = Math.atan2(-ez, ex);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = a[0] + ex * t + nx * 0.05, z = a[1] + ez * t + nz * 0.05;
        for (let f = ground === "none" ? 0 : 1; f < floors; f++) {
          const on = rng() < lit;
          add(P("box", x, base + f * 3 + (tall ? 1.6 : 1.75), z, tall ? 1.5 : 1.25, tall ? 2.2 : 1.4, 0.1, on ? "glass" : "window", { ry, noInk: true, glow: on, wonk: 0 }));
        }
        if (ground !== "none" && ground !== "open") {
          if (i === li && k === Math.floor(n / 2)) add(P("box", x, base + 1.05, z, 1.1, 2.1, 0.12, "door", { ry, noInk: true, wonk: 0 }));
          else if (ground === "shut") add(P("box", x, base + 1.4, z, 2.2, 1.7, 0.1, k % 2 ? "wood" : "metal", { ry, noInk: true, wonk: 0 })); // boarded up, or a shutter
          else add(P("box", x, base + 1.6, z, 1.25, 1.3, 0.1, "window", { ry, noInk: true, wonk: 0 }));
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
      const LOOK: Record<string, [Mat, string, string, number]> = { museum: ["render", "#f1e2b6", "#2a2622", 40], bank: ["concrete", "#1b2040", "#f2bd2c", 44], casino: ["brickDark", "#2a0a14", "#ffd23c", 46], hotel: ["wallHigh", "#f4efe2", "#8a6a12", 52] };
      const [mat, board, ink, h] = LOOK[pl.id];
      add(prism(body, 0, h, mat, { solid: true }));
      add(prism(inset(body, -0.5), h, 0.7, "roof"));
      add(prism(inset(body, 4), h + 0.7, 6, mat, { tint: 0.9 }));
      add(prism(inset(body, 9), h + 6.7, 5, mat, { tint: 0.82 }));
      windows(body, Math.floor(h / 3), 0, 0.45, "door");
      const at = wallSign(pl, body, 6.2, 2.4, pl.name, board, ink, true);
      // a grand way in: two columns and a canopy, and the word on the door
      for (const o of [-2.9, 2.9]) add(P("cyl", at.x + at.nx * 1.3 + Math.cos(at.ry) * o, 2.2, at.z + at.nz * 1.3 - Math.sin(at.ry) * o, 0.6, 4.4, 0.6, "white", { solid: true }));
      add(P("box", at.x + at.nx * 1.0, 4.55, at.z + at.nz * 1.0, 7, 0.4, 2.6, "roof", { ry: at.ry }));
      sign(at.x + at.nx * 0.09, 3.3, at.z + at.nz * 0.09, 3.6, 0.8, Math.atan2(at.nx, at.nz), "SHUT (FOR NOW)", "#2a2622", "#f4efe2");
      add(P("box", at.x + at.nx * 0.06, 1.2, at.z + at.nz * 0.06, 2.6, 2.4, 0.14, "door", { ry: at.ry, wonk: 0 }));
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
    const mats: Mat[] = cls === "low" ? (pl.kind === "works" || pl.kind === "garage" ? ["tin", "concrete", "tin"] : ["brickDark", "brickDark", "concrete", "brick"]) : cls === "mid" ? ["brick", "render", "brick", "wallLow"] : ["wallHigh", "wallHigh", "render", "white"];
    const mat = mats[Math.floor(rng() * mats.length)], tint = cls === "low" ? 0.74 + rng() * 0.2 : cls === "mid" ? 0.96 + rng() * 0.16 : 0.97 + rng() * 0.08;
    const arcade = pl.kind === "arcade", y0 = arcade ? 3.4 : 0, h = f * 3 + 0.4 - y0;
    add(prism(body, y0, h, mat, { solid: true, tint }));
    add(prism(inset(body, -0.3), y0 + h, 0.3, cls === "high" ? "gold" : "roof", { tint: 0.9 + rng() * 0.2 }));
    if (arcade) { // a walk-through ground floor: the building stands on legs
      add(prism(body, 0, 0.024, "paving", { flat: true, tint: 0.88 }));
      const legs = inset(body, 0.55);
      for (const [x, z] of legs) add(P("cyl", x, 1.7, z, 0.6, 3.4, 0.6, cls === "high" ? "white" : "concrete", { solid: true }));
      const c = mid(body); pools.push({ x: c[0], z: c[1], r: 4 });
    }
    if (f >= 6) { const c = inset(body, 2.2); if (c.length >= 3) add(prism(c, y0 + h + 0.3, 2.6, mat, { tint: tint * 0.9 })); } // a stepped top on the tall ones
    else if (cls !== "high" && rng() < 0.5) { const c = spot(body, 1.6); if (c) add(P("box", c[0], y0 + h + 0.9, c[1], 0.7, 1.4, 0.7, cls === "low" ? "tin" : "brickDark")); } // a chimney or a flue
    if (cls === "high" && f >= 2) add(prism(inset(body, -0.14), 3.3, 0.26, "white")); // a string course over the ground floor
    if (cls === "mid" && !arcade && rng() < 0.6) { // an awning over the longest open side
      let li = -1, ll = 5;
      body.forEach((a, i) => { const b = body[(i + 1) % body.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > ll) { ll = l; li = i; } });
      if (li >= 0) {
        const a = body[li], b = body[(li + 1) % body.length], ex = b[0] - a[0], ez = b[1] - a[1], [cx, cz] = mid(body);
        let nx = -ez / ll, nz = ex / ll;
        if (nx * (cx - a[0]) + nz * (cz - a[1]) > 0) { nx = -nx; nz = -nz; }
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (!walledIn(mx + nx * 0.7, mz + nz * 0.7)) add(P("box", mx + nx * 0.5, 2.95, mz + nz * 0.5, Math.min(ll - 1.2, 7), 0.12, 1.0, (["canvasRed", "island", "canvasWhite", "leaf"] as Mat[])[Math.floor(rng() * 4)], { ry: Math.atan2(-ez, ex), wonk: 0 }));
      }
    }
    windows(body, f, 0, cls === "low" ? 0.16 : cls === "mid" ? 0.4 : 0.55, arcade ? "open" : cls === "low" || pl.kind === "shut" || pl.kind === "garage" ? "shut" : "door", cls === "high");
  }
  // the covered ways: a room or two bridging the gap between two buildings, clear to walk under
  for (const ar of plan.arches) {
    const mat: Mat = ar.cls === "low" ? "brickDark" : ar.cls === "mid" ? "brick" : "wallHigh", h = ar.floors * 3;
    add(prism(ar.poly, 3.3, h, mat, { solid: true, tint: 0.9 }));
    add(prism(ar.poly, 3.3 + h, 0.25, "roof"));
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
      const c = spot(area, 2.5);
      if (c) { add(P("cyl", c[0], 1.6, c[1], 0.14, 3.2, 0.14, "metal", { solid: true })); add(P("box", c[0] + 0.5, 3.0, c[1], 0.08, 1.0, 1.5, "white")); add(P("cyl", c[0] + 0.85, 2.7, c[1], 0.55, 0.05, 0.55, "canvasRed")); }
      const b = bounds(area); add(P("box", (b.x0 + b.x1) / 2, 0.034, (b.z0 + b.z1) / 2, Math.min(8, (b.x1 - b.x0) * 0.6), 0.01, 0.14, "white", { flat: true, wonk: 0 }));
    }
  }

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
