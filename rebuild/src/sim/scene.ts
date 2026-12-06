// The prototype map, as DATA (RB2): the bandits' yard (four box forts, the SELL stall), its gate onto one street, and
// the first four shops along it as grey boxes with alleys and a service lane behind. One list of parts describes both
// what you bump into (the sim's collision boxes) and what you see (the renderer merges the same parts into one mesh).
// No engine imports here: the headless tests use this file too.
//
//            north (+z)
//   +------- the yard (36 x 36 m, tall boards on three sides) -------+
//   |  fort 1        SELL stall         fort 2                       |
//   |               the duck's plinth                                |
//   |  fort 3                           fort 4                       |
//   +---------- low pallet fence, the gate in the middle ------------+
//   ============================ the street ==========================
//   | PLUG & PRAY | SCREW LOOSE | alley | SPIN & SIN | TICKED OFF |
//   ------------------------- the service lane -----------------------
import type { ArenaLayout, Box } from "../../../shared/src/arena.js";
import { SHOPS, solids, toWorld, toYaw, WALL_H, WALL_T, type PlacedShop, type ShopPlan } from "./shops.js";
import { kindOf } from "./loot.js";

/** A surface, by name. The renderer decides what a name looks like. */
export type Mat =
  | "grass" | "dirt" | "paving" | "road" | "cardboard" | "cardboardDark" | "tape" | "wood" | "woodDark" | "metal"
  | "canvasRed" | "canvasWhite" | "leaf" | "leafDark" | "trunk" | "rubber" | "sofa" | "gold" | "glass"
  | "black" | "white" | "peel" | "flagRed" | "sign"
  // the grey-box shops
  | "wallLow" | "wallMid" | "wallHigh" | "floor" | "staffFloor" | "shelf" | "counter" | "bench" | "island" | "machine" | "seat" | "crate";

export interface Part {
  shape: "box" | "cyl" | "cone" | "ball" | "sign";
  x: number; y: number; z: number; // centre
  w: number; h: number; d: number; // full sizes
  rx?: number; ry?: number; rz?: number;
  mat: Mat;
  tint?: number;
  /** blocks movement (axis-aligned boxes only) */
  solid?: boolean;
  /** lit from inside at night */
  glow?: boolean;
  /** how wonky this piece may be drawn (0 = straight; default 1) */
  wonk?: number;
  /** collision only: never drawn */
  hidden?: boolean;
  /** ground-level piece: no ground shading */
  flat?: boolean;
  /** an exact colour instead of the surface's usual one; no outline; which layer it's drawn in; which shop it belongs to */
  color?: number; noInk?: boolean; layer?: "roof" | "far"; tag?: string;
  /** a sign's words, and its paint: board colour and letter colour */
  text?: string; board?: string; ink?: string;
}
export interface Pool { x: number; z: number; r: number }

const FORT_AT: [number, number][] = [[-12, 11], [12, 11], [-12, -8], [12, -8]];
export const YARD = {
  /** the yard's fence line */
  half: 18,
  /** each player's box fort (door to the south), the mat in front of it where loot is BANKED and salvaged, and where they start */
  forts: FORT_AT.map(([x, z]) => ({ x, z, mat: { x, z: z - 2.9, r: 1.9 } })),
  spawns: FORT_AT.map(([x, z]) => ({ x: x + (x < 0 ? 2.6 : -2.6), z: z - 2.9, yaw: Math.PI })),
  /** stand here to SELL what you've banked */
  sellPad: { x: 0, z: 10.2, r: 2.3 },
  duckHome: { x: 0, z: 1 },
  /** banana peels: step on one and you're flat on your back */
  peels: [{ x: 1.1, z: -7 }, { x: -6.5, z: 5.5 }, { x: 4.5, z: -25.5 }, { x: -1, z: -40 }],
  /** the street's edges (z), the shops' front wall line, the service lane, the map's edge */
  streetN: -18.4, shopFront: -30, laneN: -49.2, south: -54, east: 40,
};

/** The shops on the street, west to east. Each has an alley beside it or the block's end. */
export const PLACED: PlacedShop[] = [
  { plan: SHOPS[0], xEast: -23.1, zFront: YARD.shopFront - WALL_T },
  { plan: SHOPS[1], xEast: -3.0, zFront: YARD.shopFront - WALL_T },
  { plan: SHOPS[2], xEast: 17.1, zFront: YARD.shopFront - WALL_T },
  { plan: SHOPS[3], xEast: 35.2, zFront: YARD.shopFront - WALL_T },
];

export interface KeeperPost { shop: string; name: string; guard: boolean; x: number; z: number; yaw: number }
export interface LootSpawn { kind: number; x: number; y: number; z: number; shop: string; centre: boolean }

const P = (shape: Part["shape"], x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat, o: Partial<Part> = {}): Part =>
  ({ shape, x, y, z, w, h, d, mat, ...o });

function build() {
  const parts: Part[] = [];
  const pools: Pool[] = [];
  const keepers: KeeperPost[] = [];
  const loot: LootSpawn[] = [];
  const add = (...p: Part[]) => { parts.push(...p); };
  const H = YARD.half, E = YARD.east;
  const sign = (x: number, y: number, z: number, w: number, h: number, ry: number, text: string, board = "#f1e2b6", ink = "#2a2622", o: Partial<Part> = {}) =>
    add(P("sign", x, y, z, w, h, 0.02, "sign", { ry, text, board, ink, ...o }));

  // ---------------------------------------------------------------- ground
  add(P("box", 0, -0.05, 0, H * 2 + 1, 0.1, H * 2 + 1, "grass", { flat: true, wonk: 0 }));
  add(P("box", 0, 0.005, -8, 4.6, 0.01, 20, "dirt", { flat: true, wonk: 0 }));
  add(P("box", 0, 0.008, 10.4, 8, 0.016, 6, "paving", { flat: true, wonk: 0 }));
  const sN = YARD.streetN, sS = YARD.shopFront;
  add(P("box", 0, -0.04, (sN + sS) / 2, E * 2 + 1, 0.1, sN - sS, "paving", { flat: true, wonk: 0 })); // pavements
  add(P("box", 0, 0.012, (sN + sS) / 2, E * 2 + 1, 0.01, 6, "road", { flat: true, wonk: 0 }));
  add(P("box", 0, -0.045, (sS + YARD.south) / 2 - 0.3, E * 2 + 1, 0.1, sS - YARD.south + 0.6, "dirt", { flat: true, wonk: 0 })); // alleys, yards, the lane

  // ---------------------------------------------------------------- fences and the map's edge
  // (a run of boards: `tall` ones can't be climbed, so they are the edge of the map; the low pallet fence can be vaulted)
  const fenceRun = (ax: number, az: number, bx: number, bz: number, tall: boolean) => {
    const len = Math.hypot(bx - ax, bz - az), alongX = Math.abs(bx - ax) > Math.abs(bz - az), n = Math.max(1, Math.round(len / (tall ? 3 : 2.2)));
    const h0 = tall ? 2.7 : 1.05, per = tall ? 4 : 5;
    for (let s = 0, m = Math.ceil(len / 8); s < m; s++) { // collision, in pieces (one box per ~8 m)
      const k0 = s / m, k1 = (s + 1) / m, cx = ax + (bx - ax) * (k0 + k1) / 2, cz = az + (bz - az) * (k0 + k1) / 2, l = len / m;
      add(P("box", cx, (h0 + 0.15) / 2, cz, alongX ? l : 0.14, h0 + 0.15, alongX ? 0.14 : l, "wood", { solid: true, hidden: true }));
    }
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k, seg = len / n;
      for (let j = 0; j < per; j++) {
        const o = (j - (per - 1) / 2) * (seg / per), hh = h0 + ((i * 7 + j * 3) % 5) * (tall ? 0.09 : 0.06);
        add(P("box", x + (alongX ? o : 0), hh / 2, z + (alongX ? 0 : o), alongX ? seg / per - 0.05 : 0.05, hh, alongX ? 0.05 : seg / per - 0.05, (i + j) % 4 === 0 ? "woodDark" : "wood",
          { rz: alongX ? ((i + j) % 3 - 1) * 0.025 : 0, rx: alongX ? 0 : ((i + j) % 3 - 1) * 0.025 }));
      }
      for (const ry of tall ? [0.5, 1.4, 2.3] : [0.35, 0.85]) add(P("box", x, ry, z, alongX ? seg : 0.09, 0.1, alongX ? 0.09 : seg, "woodDark"));
    }
  };
  fenceRun(-H, H, H, H, true); fenceRun(-H, -H, -H, H, true); fenceRun(H, -H, H, H, true); // the yard: tall on three sides
  fenceRun(-H, -H, -2.2, -H, false); fenceRun(2.2, -H, H, -H, false); // low to the street, with the gate
  fenceRun(-E, sN, -H, sN, true); fenceRun(H, sN, E, sN, true); // the street's north side beyond the yard
  fenceRun(-E, YARD.south, -E, sN, true); fenceRun(E, YARD.south, E, sN, true); fenceRun(-E, YARD.south, E, YARD.south, true);
  for (const gx of [-2.2, 2.2]) {
    add(P("cyl", gx, 1.3, -H, 0.2, 2.6, 0.2, "woodDark", { solid: true }));
    add(P("ball", gx, 2.72, -H, 0.36, 0.4, 0.36, "glass", { glow: true, wonk: 0 }));
    pools.push({ x: gx, z: -H - 0.6, r: 3.4 });
  }
  for (let i = 0; i < 9; i++) { // bunting over the gate
    const k = i / 8, x = -2.2 + 4.4 * k, y = 2.5 - Math.sin(k * Math.PI) * 0.45;
    add(P("cone", x, y - 0.16, -H, 0.3, 0.32, 0.03, (["canvasRed", "gold", "canvasWhite"] as Mat[])[i % 3], { rx: Math.PI, wonk: 0 }));
  }

  // ---------------------------------------------------------------- the forts (the workshop's model; collision only here) and their mats
  YARD.forts.forEach((f, i) => {
    add(P("box", f.x, 0.725, f.z, 1.6, 1.45, 2.1, "cardboard", { solid: true, hidden: true }));
    add(P("box", f.x + 0.1, 1.84, f.z + 0.42, 0.74, 0.78, 0.8, "cardboard", { solid: true, hidden: true }));
    for (let k = 0; k < 10; k++) { // the bank mat: a taped ring
      const a = (k / 10) * Math.PI * 2, r = f.mat.r;
      add(P("box", f.mat.x + Math.cos(a) * r, 0.02, f.mat.z + Math.sin(a) * r, 0.8, 0.012, 0.14, k % 2 ? "tape" : "cardboardDark", { ry: -a + Math.PI / 2, flat: true, wonk: 0 }));
    }
    pools.push({ x: f.x - 0.86, z: f.z - 1.7, r: 2.6 }); // its tin-can lantern
    if (i === 0) {
      add(P("cyl", f.x + 2.3, 0.55, f.z - 0.6, 0.07, 1.1, 0.07, "woodDark", { rz: 0.06 }));
      add(P("box", f.x + 2.3, 1.15, f.z - 0.6, 1.5, 0.6, 0.05, "wood", { rz: -0.07 }));
      sign(f.x + 2.3, 1.15, f.z - 0.635, 1.4, 0.52, Math.PI, "KEEP OUT! (please)", "#d9b27a", "#2a2622", { rz: 0.07 });
    }
  });

  // ---------------------------------------------------------------- the SELL stall (north, in the middle)
  const sx = 0, sz = 14;
  add(P("box", sx, 0.5, sz, 3.6, 1.0, 0.9, "wood", { solid: true }));
  add(P("box", sx, 1.03, sz, 3.9, 0.08, 1.15, "woodDark"));
  for (const dx of [-1.85, 1.85]) for (const dz of [-0.55, 0.75]) add(P("cyl", sx + dx, 1.45, sz + dz, 0.13, 2.9, 0.13, "woodDark", { solid: true }));
  for (let i = 0; i < 6; i++) add(P("box", sx - 1.75 + i * 0.7, 2.98, sz + 0.05, 0.7, 0.07, 2.3, i % 2 ? "canvasWhite" : "canvasRed", { rx: 0.2, wonk: 0.4 }));
  for (let i = 0; i < 6; i++) add(P("cone", sx - 1.75 + i * 0.7, 2.56, sz - 1.07, 0.7, 0.34, 0.06, i % 2 ? "canvasWhite" : "canvasRed", { rx: Math.PI, wonk: 0 }));
  add(P("box", sx, 2.25, sz - 0.59, 2.45, 0.95, 0.05, "woodDark"));
  sign(sx, 2.25, sz - 0.63, 2.3, 0.8, Math.PI, "SELL", "#f1e2b6", "#c8351f", { glow: true });
  add(P("box", sx - 1.1, 1.25, sz, 0.5, 0.35, 0.4, "metal"));
  add(P("box", sx + 1.0, 1.3, sz + 0.1, 0.7, 0.45, 0.6, "cardboard", { ry: 0.3 }));
  for (const dx of [-1.6, 1.6]) {
    add(P("cyl", sx + dx, 2.52, sz - 0.9, 0.03, 0.4, 0.03, "black", { wonk: 0 }));
    add(P("ball", sx + dx, 2.2, sz - 0.9, 0.32, 0.36, 0.32, "glass", { glow: true, wonk: 0 }));
    pools.push({ x: sx + dx, z: sz - 1.8, r: 3.4 });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r = YARD.sellPad.r;
    add(P("box", YARD.sellPad.x + Math.cos(a) * r, 0.022, YARD.sellPad.z + Math.sin(a) * r, 0.75, 0.012, 0.16, i % 2 ? "tape" : "canvasRed", { ry: -a + Math.PI / 2, flat: true, wonk: 0 }));
  }

  // ---------------------------------------------------------------- yard clutter: crates to climb, the plinth, a sofa, a bin, trees
  add(P("box", -5, 0.5, -1, 1, 1, 1, "wood", { solid: true }));
  add(P("box", -6.05, 0.5, -1.1, 1, 1, 1, "cardboard", { solid: true }));
  add(P("box", -5.5, 1.5, -1.05, 1, 1, 1, "cardboardDark", { solid: true }));
  add(P("box", -4.2, 0.35, -2.3, 0.7, 0.7, 0.7, "cardboard", { solid: true }));
  add(P("box", 5.5, 0.09, -3, 1.3, 0.18, 1.1, "woodDark", { solid: true }));
  add(P("box", 5.6, 0.27, -2.95, 1.3, 0.18, 1.1, "wood", { solid: true }));
  add(P("box", YARD.duckHome.x, 0.12, YARD.duckHome.z, 1.9, 0.24, 1.9, "woodDark", { solid: true }));
  add(P("box", -16.4, 0.32, 2, 1.0, 0.44, 2.3, "sofa", { solid: true }));
  add(P("box", -16.9, 0.75, 2, 0.3, 0.9, 2.3, "sofa"));
  add(P("box", -16.4, 0.62, 0.95, 1.0, 0.36, 0.26, "sofa"));
  add(P("box", -16.4, 0.62, 3.05, 1.0, 0.36, 0.26, "sofa"));
  add(P("cyl", -16.2, 0.14, -1.4, 0.86, 0.28, 0.86, "rubber", { wonk: 0.3 }));
  add(P("cyl", -16.05, 0.4, -1.3, 0.86, 0.28, 0.86, "rubber", { wonk: 0.3, rx: 0.12 }));
  add(P("cyl", 16.3, 0.55, 1, 0.8, 1.1, 0.8, "metal", { solid: true }));
  add(P("cyl", 16.3, 1.13, 1, 0.9, 0.08, 0.9, "metal", { rx: 0.25 }));
  for (const pl of YARD.peels) {
    add(P("cone", pl.x, 0.09, pl.z, 0.3, 0.18, 0.3, "peel", { wonk: 0 }));
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + pl.x; add(P("box", pl.x + Math.cos(a) * 0.22, 0.035, pl.z + Math.sin(a) * 0.22, 0.4, 0.05, 0.13, "peel", { ry: -a, wonk: 0 })); }
  }
  const tree = (x: number, z: number, s: number) => {
    add(P("cyl", x, 1.1 * s, z, 0.42 * s, 2.2 * s, 0.42 * s, "trunk", { solid: true }));
    add(P("ball", x, 3.0 * s, z, 3.0 * s, 2.3 * s, 3.0 * s, "leaf"));
    add(P("ball", x + 0.8 * s, 3.9 * s, z + 0.3 * s, 2.0 * s, 1.7 * s, 2.0 * s, "leafDark"));
    add(P("ball", x - 0.9 * s, 3.5 * s, z - 0.5 * s, 1.8 * s, 1.5 * s, 1.8 * s, "leaf", { tint: 1.1 }));
  };
  tree(-6, 15.8, 1); tree(6.5, 15.6, 1.1); tree(15.5, -14.5, 0.85); tree(-15.5, -15, 0.9);
  add(P("ball", 16, 0.5, 16, 2.2, 1.2, 1.8, "leafDark"));
  add(P("ball", -16, 0.4, 16.2, 1.8, 1.0, 1.5, "leaf"));

  // ---------------------------------------------------------------- the shops: grey boxes from their plans
  const WALLMAT: Record<ShopPlan["tier"], Mat> = { low: "wallLow", mid: "wallMid", high: "wallHigh" };
  for (const s of PLACED) {
    const p = s.plan;
    const [cx, cz] = toWorld(s, p.W / 2, p.D / 2);
    add(P("box", cx, 0.01, cz, p.W, 0.012, p.D, "floor", { flat: true, wonk: 0 }));
    for (const r of p.staff) { const [x, z] = toWorld(s, r.u + r.w / 2, r.v + r.d / 2); add(P("box", x, 0.02, z, r.w - 0.1, 0.012, r.d - 0.1, "staffFloor", { flat: true, wonk: 0 })); }
    for (const f of solids(p)) {
      const [x, z] = toWorld(s, f.u + f.w / 2, f.v + f.d / 2);
      const mat: Mat = f.kind === "wall" ? WALLMAT[p.tier] : f.kind === "rack" || f.kind === "case" ? "shelf" : f.kind === "table" ? "bench" : (f.kind as Mat);
      add(P("box", x, f.h / 2, z, f.w, f.h, f.d, mat, { solid: true, wonk: f.kind === "wall" ? 0 : 0.5, tag: p.id }));
      if (f.label) { // its name, painted on both long sides
        const tall = f.h >= 1.7, alongU = f.w >= f.d, len = Math.min((alongU ? f.w : f.d) - 0.2, 0.3 + f.label.length * 0.2), y = tall ? f.h + 0.24 : Math.min(f.h - 0.22, 1.55), off = tall ? 0.02 : (alongU ? f.d : f.w) / 2 + 0.03; // (tall shelving: an aisle sign standing on top)
        if (alongU) { sign(x, y, z + off, len, 0.32, 0, f.label, "#f4efe2", "#3a3640"); sign(x, y, z - off, len, 0.32, Math.PI, f.label, "#f4efe2", "#3a3640"); }
        else { sign(x + off, y, z, len, 0.32, Math.PI / 2, f.label, "#f4efe2", "#3a3640"); sign(x - off, y, z, len, 0.32, -Math.PI / 2, f.label, "#f4efe2", "#3a3640"); }
      }
    }
    // a lintel over every doorway, the shop's name over the entrance, a word over the other doors
    for (const d of p.doors) {
      const along = d.side === "front" || d.side === "back";
      const [u, v] = d.side === "front" ? [d.at, -WALL_T / 2] : d.side === "back" ? [d.at, p.D + WALL_T / 2] : d.side === "left" ? [-WALL_T / 2, d.at] : [p.W + WALL_T / 2, d.at];
      const [x, z] = toWorld(s, u, v);
      add(P("box", x, 2.75, z, along ? d.w : WALL_T, WALL_H - 2.3, along ? WALL_T : d.w, WALLMAT[p.tier], { wonk: 0, tag: p.id }));
      if (d.kind !== "entrance") {
        const word = d.kind === "loading" || d.kind === "roller" ? "LOADING" : d.kind === "staff" ? "STAFF ONLY" : "SIDE DOOR";
        const o = WALL_T / 2 + 0.03;
        if (d.side === "back") sign(x, 2.75, z - o, 1.5, 0.4, Math.PI, word, "#3a3640", "#f4efe2");
        else if (d.side === "left") sign(x + o, 2.75, z, 1.5, 0.4, Math.PI / 2, word, "#3a3640", "#f4efe2");
        else if (d.side === "right") sign(x - o, 2.75, z, 1.5, 0.4, -Math.PI / 2, word, "#3a3640", "#f4efe2");
      }
    }
    const tierInk = p.tier === "low" ? "#c8351f" : p.tier === "mid" ? "#1f6fb5" : "#8a6a12";
    sign(cx, WALL_H + 0.75, s.zFront + WALL_T + 0.06, Math.min(p.W + 0.4, 2 + p.name.length * 0.62), 1.3, 0, p.name, "#f4efe2", tierInk, { glow: true });
    add(P("box", cx, WALL_H + 0.75, s.zFront + WALL_T / 2, Math.min(p.W + 0.6, 2.3 + p.name.length * 0.62), 1.5, 0.12, "woodDark", { wonk: 0.3 }));
    pools.push({ x: toWorld(s, p.doors[0].at, 0)[0], z: s.zFront + 2.2, r: 3.6 });
    // the centrepiece's joke, on a board above it
    const [jx, jz] = toWorld(s, p.centre.u, p.centre.v);
    sign(jx, 2.55, jz, 0.5 + p.joke.length * 0.17, 0.42, 0, p.joke, "#ffe27a", "#2a2622");
    sign(jx, 2.55, jz - 0.01, 0.5 + p.joke.length * 0.17, 0.42, Math.PI, p.joke, "#ffe27a", "#2a2622");
    // who stands where, and what's on the shelves
    for (const post of [p.keeper, p.guard]) {
      if (!post) continue;
      const [x, z] = toWorld(s, post.u, post.v);
      keepers.push({ shop: p.id, name: post.name, guard: post === p.guard, x, z, yaw: toYaw(post.face[0], post.face[1]) });
    }
    for (const l of [...p.loot, p.centre]) { const [x, z] = toWorld(s, l.u, l.v); loot.push({ kind: kindOf(l.item), x, y: l.y ?? 0, z, shop: p.id, centre: l === p.centre }); }
  }
  // street lamps
  for (const lx of [-30, -11, 9, 28]) {
    add(P("cyl", lx, 1.6, YARD.streetN - 1.2, 0.14, 3.2, 0.14, "woodDark", { solid: true }));
    add(P("box", lx, 3.3, YARD.streetN - 1.2, 0.4, 0.45, 0.4, "glass", { glow: true, wonk: 0 }));
    pools.push({ x: lx, z: YARD.streetN - 1.6, r: 4.2 });
  }
  return { parts, pools, keepers, loot };
}

const built = build();
export const YARD_PARTS: Part[] = built.parts;
export const YARD_POOLS: Pool[] = built.pools;
export const KEEPERS: KeeperPost[] = built.keepers;
export const LOOT_SPAWNS: LootSpawn[] = built.loot;

/** The collision the sim uses: the solid parts as the shared movement code's boxes. */
export function yardArena(): ArenaLayout {
  const boxes: Box[] = [];
  for (const p of YARD_PARTS) if (p.solid) boxes.push({ x: p.x, y: p.y, z: p.z, w: p.w, h: p.h, d: p.d, kind: "crate" });
  return { halfSize: YARD.east + 0.5, southZ: YARD.south - 0.5, boxes, spawns: YARD.spawns };
}
