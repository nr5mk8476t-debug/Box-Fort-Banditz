// The pieces a map is made of (RB6: split out of scene.ts so the yard and the city can both be built from them):
// what a part is, and how a SHOP is turned from its measured plan into parts, staff posts and stock.
// No engine imports here: the headless tests use this file too.
import { solids, toWorld, toYaw, unturned, swing, swingPart, WALL_H, WALL_T, type PlacedShop, type ShopPlan } from "./shops.js";
import { kindOf } from "./loot.js";

/** A surface, by name. The renderer decides what a name looks like. */
export type Mat =
  | "grass" | "dirt" | "paving" | "road" | "cardboard" | "cardboardDark" | "tape" | "wood" | "woodDark" | "metal"
  | "canvasRed" | "canvasWhite" | "leaf" | "leafDark" | "trunk" | "rubber" | "sofa" | "gold" | "glass"
  | "black" | "white" | "peel" | "flagRed" | "sign"
  // the city (RB6): what buildings and open places are made of
  | "stone" | "clapboard" | "tiles" | "whitewash"
  | "brick" | "brickDark" | "render" | "concrete" | "tin" | "roof" | "tarmac" | "soil" | "sand" | "courtRed" | "kerb" | "window" | "door"
  // the grey-box shops
  | "wallLow" | "wallMid" | "wallHigh" | "floor" | "staffFloor" | "shelf" | "counter" | "bench" | "island" | "machine" | "seat" | "crate";

export interface Part {
  shape: "box" | "cyl" | "cone" | "ball" | "sign" | "prism";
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
  /** (RB17) a HEAVY outline: building silhouettes, roof edges, awnings, big signs (Blake's three weights of line) */
  bold?: boolean;
  /** (RB17) a wall's own colour that KEEPS its material's painted pattern (`color` loses it) */
  hue?: number;
  color?: number; noInk?: boolean; layer?: "roof" | "far"; tag?: string;
  /** a "prism": an upright shape on this outline (world x, z corners of a convex polygon). x, z, w, d are its bounds. */
  poly?: [number, number][];
  /** drawn by the shader as a window (15 dark, 16 lit), a shopfront's glass (17), a door (18) or a striped awning (19); `data` = [its own random number, its style 0..7 / 8, how pale its frame is] */
  pat?: number; data?: [number, number, number];
  /** a sign's words, and its paint: board colour and letter colour */
  text?: string; board?: string; ink?: string;
}
export interface Pool { x: number; z: number; r: number }

export interface KeeperPost { shop: string; name: string; guard: boolean; x: number; z: number; yaw: number }
export interface LootSpawn { kind: number; x: number; y: number; z: number; shop: string; centre: boolean }

export const P = (shape: Part["shape"], x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat, o: Partial<Part> = {}): Part =>
  ({ shape, x, y, z, w, h, d, mat, ...o });


/** Where a map's fixed places are: the same for the yard and the city. */
export interface MapMeta {
  half: number;
  forts: { x: number; z: number; mat: { x: number; z: number; r: number } }[];
  spawns: { x: number; z: number; yaw: number }[];
  sellPad: { x: number; z: number; r: number };
  /** (RB15) the BUY stall: where you stand to buy, and where its keeper stands (none on the yard map) */
  buyPad?: { x: number; z: number; r: number }; buyKeeper?: { x: number; z: number; yaw: number };
  /** (RB15) DIRTY TRICKS, down an alley: where you stand to buy, and where the dealer stands */
  tricksPad?: { x: number; z: number; r: number }; tricksKeeper?: { x: number; z: number; yaw: number };
  duckHome: { x: number; z: number };
  peels: { x: number; z: number }[];
  streetN: number; shopFront: number; laneN: number; south: number; east: number;
}
/** what a map builder collects */
export interface Out { parts: Part[]; pools: Pool[]; keepers: KeeperPost[]; loot: LootSpawn[] }
export const makeOut = (): Out => ({ parts: [], pools: [], keepers: [], loot: [] });
export const signPart = (x: number, y: number, z: number, w: number, h: number, ry: number, text: string, board = "#f1e2b6", ink = "#2a2622", o: Partial<Part> = {}): Part =>
  P("sign", x, y, z, w, h, 0.02, "sign", { ry, text, board, ink, ...o });

const WALLMAT: Record<ShopPlan["tier"], Mat> = { low: "wallLow", mid: "wallMid", high: "wallHigh" };
/** One shop, from its plan: floor, walls and fixtures (grey boxes: the dressing goes on top), signs, staff posts, stock. */
export function emitShop(placed: PlacedShop, out: Out) {
  // (built as if the shop faced north, then swung to where it really stands: see PlacedShop.turn)
  const s = unturned(placed), mine = makeOut();
  buildShop(s, mine);
  const q = ((placed.turn ?? 0) * Math.PI) / 2;
  for (const p of mine.parts) out.parts.push(swingPart(placed, p));
  for (const p of mine.pools) { [p.x, p.z] = swing(placed, p.x, p.z); out.pools.push(p); }
  for (const k of mine.keepers) { [k.x, k.z] = swing(placed, k.x, k.z); k.yaw -= q; out.keepers.push(k); }
  for (const l of mine.loot) { [l.x, l.z] = swing(placed, l.x, l.z); out.loot.push(l); }
}
function buildShop(s: PlacedShop, out: Out) {
  const add = (...p: Part[]) => { out.parts.push(...p); };
  const sign = (...a: Parameters<typeof signPart>) => add(signPart(...a));
  const { pools, keepers, loot } = out;
    const p = s.plan;
    const [cx, cz] = toWorld(s, p.W / 2, p.D / 2);
    add(P("box", cx, 0.017, cz, p.W, 0.012, p.D, "floor", { flat: true, wonk: 0 })); // (its top is 13 mm clear of the yard under it and of the tiles over it)
    for (const r of p.staff) { const [x, z] = toWorld(s, r.u + r.w / 2, r.v + r.d / 2); add(P("box", x, 0.02, z, r.w - 0.1, 0.012, r.d - 0.1, "staffFloor", { flat: true, wonk: 0 })); }
    for (const f of solids(p)) {
      const [x, z] = toWorld(s, f.u + f.w / 2, f.v + f.d / 2);
      const mat: Mat = f.kind === "wall" ? WALLMAT[p.tier] : f.kind === "rack" || f.kind === "case" ? "shelf" : f.kind === "table" ? "bench" : f.kind === "cabinet" ? "machine" : f.kind === "step" ? "floor" : (f.kind as Mat);
      const y0 = f.y ?? 0;
      if (f.kind === "bars" || f.unseen) { add(P("box", x, y0 + f.h / 2, z, f.w, f.h, f.d, "metal", { solid: true, hidden: true, tag: p.id })); continue; } // (a cell's bars: solid, drawn by the dressing)
      add(P("box", x, y0 + f.h / 2, z, f.w, f.h, f.d, mat, { solid: true, wonk: f.kind === "wall" || f.kind === "step" ? 0 : 0.5, tag: p.id, ...(y0 >= 1.9 ? { layer: "roof" as const } : {}) }));
      if (f.label) { // its name, painted on both long sides
        const tall = f.h >= 1.7, alongU = f.w >= f.d, len = Math.min((alongU ? f.w : f.d) - 0.2, 0.3 + f.label.length * 0.2), y = y0 + (tall ? f.h + 0.24 : Math.min(f.h - 0.22, 1.55)), off = tall ? 0.02 : (alongU ? f.d : f.w) / 2 + 0.03; // (tall shelving: an aisle sign standing on top)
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
    sign(cx, WALL_H + 0.75, s.zFront + WALL_T + 0.06, Math.min(p.W + 0.4, 2 + p.name.length * 0.62), 1.3, 0, p.name, p.sign?.board ?? "#f4efe2", p.sign?.ink ?? tierInk, { glow: true });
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
