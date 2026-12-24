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
import { SHOPS, WALL_T, type PlacedShop } from "./shops.js";
import { P, emitShop, type Mat, type Part, type Pool, type KeeperPost, type LootSpawn, type MapMeta } from "./parts.js";
import { polyBox, setBoxOff } from "../../../shared/src/arena.js";
import { fortBuild, FORT_MAX } from "./forts.js";
import { buildCityScene } from "./cityscene.js";
export type { Mat, Part, Pool, KeeperPost, LootSpawn } from "./parts.js";

const FORT_AT: [number, number][] = [[-12, 11], [12, 11], [-12, -8], [12, -8]];
const YARD_MAP: MapMeta = {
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
const YARD_PLACED: PlacedShop[] = [
  { plan: SHOPS[0], xEast: -23.1, zFront: YARD_MAP.shopFront - WALL_T },
  { plan: SHOPS[1], xEast: -3.0, zFront: YARD_MAP.shopFront - WALL_T },
  { plan: SHOPS[2], xEast: 17.1, zFront: YARD_MAP.shopFront - WALL_T },
  { plan: SHOPS[3], xEast: 35.2, zFront: YARD_MAP.shopFront - WALL_T },
];

function build() {
  const parts: Part[] = [];
  const pools: Pool[] = [];
  const keepers: KeeperPost[] = [];
  const loot: LootSpawn[] = [];
  const add = (...p: Part[]) => { parts.push(...p); };
  const H = YARD_MAP.half, E = YARD_MAP.east;
  const sign = (x: number, y: number, z: number, w: number, h: number, ry: number, text: string, board = "#f1e2b6", ink = "#2a2622", o: Partial<Part> = {}) =>
    add(P("sign", x, y, z, w, h, 0.02, "sign", { ry, text, board, ink, ...o }));

  // ---------------------------------------------------------------- ground
  add(P("box", 0, -0.05, 0, H * 2 + 1, 0.1, H * 2 + 1, "grass", { flat: true, wonk: 0 }));
  add(P("box", 0, 0.005, -8, 4.6, 0.01, 20, "dirt", { flat: true, wonk: 0 }));
  add(P("box", 0, 0.008, 10.4, 8, 0.016, 6, "paving", { flat: true, wonk: 0 }));
  const sN = YARD_MAP.streetN, sS = YARD_MAP.shopFront;
  add(P("box", 0, -0.04, (sN + sS) / 2, E * 2 + 1, 0.1, sN - sS, "paving", { flat: true, wonk: 0 })); // pavements
  add(P("box", 0, 0.012, (sN + sS) / 2, E * 2 + 1, 0.01, 6, "road", { flat: true, wonk: 0 }));
  add(P("box", 0, -0.045, (sS + YARD_MAP.south) / 2 - 0.3, E * 2 + 1, 0.1, sS - YARD_MAP.south + 0.6, "dirt", { flat: true, wonk: 0 })); // alleys, yards, the lane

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
  fenceRun(-E, YARD_MAP.south, -E, sN, true); fenceRun(E, YARD_MAP.south, E, sN, true); fenceRun(-E, YARD_MAP.south, E, YARD_MAP.south, true);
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
  YARD_MAP.forts.forEach((f, i) => {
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
    const a = (i / 12) * Math.PI * 2, r = YARD_MAP.sellPad.r;
    add(P("box", YARD_MAP.sellPad.x + Math.cos(a) * r, 0.022, YARD_MAP.sellPad.z + Math.sin(a) * r, 0.75, 0.012, 0.16, i % 2 ? "tape" : "canvasRed", { ry: -a + Math.PI / 2, flat: true, wonk: 0 }));
  }

  // ---------------------------------------------------------------- yard clutter: crates to climb, the plinth, a sofa, a bin, trees
  add(P("box", -5, 0.5, -1, 1, 1, 1, "wood", { solid: true }));
  add(P("box", -6.05, 0.5, -1.1, 1, 1, 1, "cardboard", { solid: true }));
  add(P("box", -5.5, 1.5, -1.05, 1, 1, 1, "cardboardDark", { solid: true }));
  add(P("box", -4.2, 0.35, -2.3, 0.7, 0.7, 0.7, "cardboard", { solid: true }));
  add(P("box", 5.5, 0.09, -3, 1.3, 0.18, 1.1, "woodDark", { solid: true }));
  add(P("box", 5.6, 0.27, -2.95, 1.3, 0.18, 1.1, "wood", { solid: true }));
  add(P("box", YARD_MAP.duckHome.x, 0.12, YARD_MAP.duckHome.z, 1.9, 0.24, 1.9, "woodDark", { solid: true }));
  add(P("box", -16.4, 0.32, 2, 1.0, 0.44, 2.3, "sofa", { solid: true }));
  add(P("box", -16.9, 0.75, 2, 0.3, 0.9, 2.3, "sofa"));
  add(P("box", -16.4, 0.62, 0.95, 1.0, 0.36, 0.26, "sofa"));
  add(P("box", -16.4, 0.62, 3.05, 1.0, 0.36, 0.26, "sofa"));
  add(P("cyl", -16.2, 0.14, -1.4, 0.86, 0.28, 0.86, "rubber", { wonk: 0.3 }));
  add(P("cyl", -16.05, 0.4, -1.3, 0.86, 0.28, 0.86, "rubber", { wonk: 0.3, rx: 0.12 }));
  add(P("cyl", 16.3, 0.55, 1, 0.8, 1.1, 0.8, "metal", { solid: true }));
  add(P("cyl", 16.3, 1.13, 1, 0.9, 0.08, 0.9, "metal", { rx: 0.25 }));
  for (const pl of YARD_MAP.peels) {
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

  for (const s of YARD_PLACED) emitShop(s, { parts, pools, keepers, loot });
  // street lamps
  for (const lx of [-30, -11, 9, 28]) {
    add(P("cyl", lx, 1.6, YARD_MAP.streetN - 1.2, 0.14, 3.2, 0.14, "woodDark", { solid: true }));
    add(P("box", lx, 3.3, YARD_MAP.streetN - 1.2, 0.4, 0.45, 0.4, "glass", { glow: true, wonk: 0 }));
    pools.push({ x: lx, z: YARD_MAP.streetN - 1.6, r: 4.2 });
  }
  return { parts, pools, keepers, loot };
}

/**
 * WHICH MAP (RB6). "yard" is the prototype yard and its one street: the test bed every automated test is written
 * against. "city" is TRASHINGTON 350. People get the city; tests and the posed screenshots get the yard unless they
 * ask (`?map=city` or `?map=yard` in the browser; BFB_MAP in the headless tests).
 */
export const MAP: "yard" | "city" = (() => {
  const g = globalThis as any;
  if (typeof g.location?.search === "string") { const q = new URLSearchParams(g.location.search), m = q.get("map"); return m === "city" || m === "yard" ? m : q.has("test") || q.has("shot") ? "yard" : "city"; }
  return g.process?.env?.BFB_MAP === "city" ? "city" : "yard";
})();
const city = MAP === "city" ? buildCityScene() : null;
export const CITY_PLAN = city?.plan;
const built = city ? city.out : build();
/** the map's fixed places (the name is the yard's: it was the only map) */
export const YARD: MapMeta = city ? city.meta : YARD_MAP;
/** the shops with floorplans, where they stand */
export const PLACED: PlacedShop[] = city ? city.placed : YARD_PLACED;
export const YARD_PARTS: Part[] = built.parts;
export const YARD_POOLS: Pool[] = built.pools;
export const KEEPERS: KeeperPost[] = built.keepers;
export const LOOT_SPAWNS: LootSpawn[] = built.loot;

/** The collision the sim uses: the solid parts as the shared movement code's boxes. */
export const props = YARD_PARTS.filter(p => p.solid && p.smash);
const propIndex = new Map<number,number>();
export function removeProp(arena:ArenaLayout, id:number) {
  const index = propIndex.get(id);
  if (index !== undefined) setBoxOff(arena,index,true);
}
/** (RB30) a new match: every smashed thing whole again, every fort a shoebox */
export function resetArena(arena: ArenaLayout) {
  for (const i of propIndex.values()) setBoxOff(arena, i, false);
  if (MAP === "city") YARD.forts.forEach((_, slot) => setFortLevel(arena, slot, 1));
}
export function yardArena(): ArenaLayout {
  const boxes: Box[] = [];
  for (const p of YARD_PARTS) {
    if (!p.solid) continue;
    if (p.smash) propIndex.set(p.smash,boxes.length);
    if (p.shape === "prism" && p.poly) boxes.push(polyBox(p.poly, p.h, "crate", p.y - p.h / 2)); // (an angled building: the shared code's prism)
    else boxes.push({ x: p.x, y: p.y, z: p.z, w: p.w, h: p.h, d: p.d, kind: "crate" });
  }
  // (RB23.1) THE FORTS' WALLS AND FENCES, every level of every fort, all in the list from the start: a level is
  // switched on by `setFortLevel` (the shared code's `off` flag), so the host and each player's own machine hold the
  // same boxes at the same places in the list and only have to agree on a number.
  let off = 0;
  if (MAP === "city") YARD.forts.forEach((f, slot) => {
    FORT_BOX[slot] = [];
    for (let lv = 1; lv <= FORT_MAX; lv++) { const from = boxes.length; for (const b of fortBuild(lv, slot, f).solids) { boxes.push({ ...b, off: lv !== 1 }); if (lv !== 1) off++; } FORT_BOX[slot][lv] = [from, boxes.length]; }
  });
  const arena: ArenaLayout = { halfSize: YARD.east + 0.5, southZ: YARD.south - 0.5, boxes, spawns: YARD.spawns };
  if (off) { arena.offCount = off; arena.offGen = 1; }
  return arena;
}
/** where each fort level's boxes are in the arena's list: [slot][level] = [from, to) */
const FORT_BOX: [number, number][][] = [];
/** make this fort's solid walls and fence those of `level` (in an arena from `yardArena`) */
export function setFortLevel(arena: ArenaLayout, slot: number, level: number) {
  const of = FORT_BOX[slot]; if (!of) return;
  for (let lv = 1; lv <= FORT_MAX; lv++) { const [a, b] = of[lv]; for (let i = a; i < b; i++) setBoxOff(arena, i, lv !== level); }
}
