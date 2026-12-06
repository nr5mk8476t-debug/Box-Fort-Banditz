// The M2 test yard, as DATA. One list of parts describes both what you bump into (the sim's collision boxes) and what
// you see (the renderer turns the same parts into one merged mesh per art style). No engine imports here: the headless
// tests use this file too.
import type { ArenaLayout, Box } from "../../../shared/src/arena.js";

/** A surface, by name. Each art style decides what a name looks like (a paint swatch on the atlas, a flat colour...). */
export type Mat =
  | "grass" | "dirt" | "paving" | "cardboard" | "cardboardDark" | "tape" | "wood" | "woodDark" | "metal"
  | "canvasRed" | "canvasWhite" | "leaf" | "leafDark" | "trunk" | "rubber" | "sofa" | "gold" | "glass"
  | "signSell" | "signKeepOut" | "black" | "white" | "peel" | "flagRed";

export interface Part {
  shape: "box" | "cyl" | "cone" | "ball" | "sign";
  x: number; y: number; z: number; // centre
  w: number; h: number; d: number; // full sizes
  rx?: number; ry?: number; rz?: number;
  mat: Mat;
  /** brightness, 1 = as painted */
  tint?: number;
  /** blocks movement (axis-aligned boxes only) */
  solid?: boolean;
  /** lit from inside at night (lantern glass, the sign) */
  glow?: boolean;
  /** how wonky this piece may be drawn (0 = straight; default 1) */
  wonk?: number;
  /** collision only: never drawn */
  hidden?: boolean;
  /** ground-level piece: no outline, no ground shading */
  flat?: boolean;
}

/** A warm pool of lantern light painted on the ground at night (no real light). */
export interface Pool { x: number; z: number; r: number; y?: number }

export const YARD = {
  half: 22,
  /** carry a thing here and press E to sell it */
  sellPad: { x: 9, z: 4.6, r: 2.2 },
  duckHome: { x: 0, z: 2.5 },
  fort: { x: -9, z: 9 },
  /** banana peels: step on one and you're flat on your back (the first slapstick rule, and the pratfall cam's demo) */
  peels: [{ x: 1.1, z: -5.2 }, { x: 11.5, z: -3.55 }],
  spawns: [
    { x: -3, z: -11, yaw: 0 }, { x: 3, z: -11, yaw: 0 }, { x: -7, z: -13, yaw: 0 }, { x: 7, z: -13, yaw: 0 },
  ],
};

const P = (shape: Part["shape"], x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat, o: Partial<Part> = {}): Part =>
  ({ shape, x, y, z, w, h, d, mat, ...o });

function build(): { parts: Part[]; pools: Pool[] } {
  const parts: Part[] = [];
  const pools: Pool[] = [];
  const add = (...p: Part[]) => { parts.push(...p); };
  const H = YARD.half;

  // ---- ground: grass, a dirt track, a paved apron in front of the stall
  add(P("box", 0, -0.05, 0, H * 2, 0.1, H * 2, "grass", { flat: true, wonk: 0 }));
  add(P("box", 0, 0.005, -4, 5, 0.01, 22, "dirt", { flat: true, wonk: 0 }));
  add(P("box", -4.5, 0.006, 5.2, 6, 0.01, 3.2, "dirt", { flat: true, wonk: 0, ry: 0.5 }));
  add(P("box", 9, 0.008, 5, 7, 0.016, 5.4, "paving", { flat: true, wonk: 0 }));

  // ---- the box fort (north-west): the asset workshop's level-1 fort (assets/src/fort.py), door to the south.
  // Only its collision is here: the big box, and the second box sat on its lid (you can climb both).
  const fx = YARD.fort.x, fz = YARD.fort.z;
  add(P("box", fx, 0.725, fz, 1.6, 1.45, 2.1, "cardboard", { solid: true, hidden: true }));
  add(P("box", fx + 0.1, 1.84, fz + 0.42, 0.74, 0.78, 0.8, "cardboard", { solid: true, hidden: true }));
  // a KEEP OUT board on a stake beside the door
  add(P("cyl", fx + 2.0, 0.55, fz - 1.5, 0.07, 1.1, 0.07, "woodDark", { rz: 0.06 }));
  add(P("box", fx + 2.0, 1.15, fz - 1.5, 1.5, 0.6, 0.05, "wood", { rz: -0.07 }));
  add(P("sign", fx + 2.0, 1.15, fz - 1.535, 1.4, 0.52, 0.02, "signKeepOut", { ry: Math.PI, rz: 0.07 }));
  // ---- the SELL stall (north-east): counter, posts, a striped canopy, the board, two lanterns
  const sx = 9, sz = 8;
  add(P("box", sx, 0.5, sz, 3.6, 1.0, 0.9, "wood", { solid: true }));
  add(P("box", sx, 1.03, sz, 3.9, 0.08, 1.15, "woodDark"));
  for (const dx of [-1.85, 1.85]) for (const dz of [-0.55, 0.75])
    add(P("cyl", sx + dx, 1.45, sz + dz, 0.13, 2.9, 0.13, "woodDark", { solid: true }));
  for (let i = 0; i < 6; i++)
    add(P("box", sx - 1.75 + i * 0.7, 2.98, sz + 0.05, 0.7, 0.07, 2.3, i % 2 ? "canvasWhite" : "canvasRed", { rx: 0.2, wonk: 0.4 }));
  for (let i = 0; i < 6; i++)
    add(P("cone", sx - 1.75 + i * 0.7, 2.56, sz - 1.07, 0.7, 0.34, 0.06, i % 2 ? "canvasWhite" : "canvasRed", { rx: Math.PI, wonk: 0 }));
  add(P("sign", sx, 2.25, sz - 0.62, 2.3, 0.8, 0.02, "signSell", { ry: Math.PI, glow: true }));
  add(P("box", sx, 2.25, sz - 0.59, 2.45, 0.95, 0.05, "woodDark"));
  add(P("box", sx - 1.1, 1.25, sz, 0.5, 0.35, 0.4, "metal")); // cashbox
  add(P("box", sx + 1.0, 1.3, sz + 0.1, 0.7, 0.45, 0.6, "cardboard", { ry: 0.3 }));
  for (const dx of [-1.6, 1.6]) {
    add(P("cyl", sx + dx, 2.52, sz - 0.9, 0.03, 0.4, 0.03, "black", { wonk: 0 }));
    add(P("ball", sx + dx, 2.2, sz - 0.9, 0.32, 0.36, 0.32, "glass", { glow: true, wonk: 0 }));
    pools.push({ x: sx + dx, z: sz - 1.6, r: 3.4 });
  }
  // the sell pad: a painted ring of tape on the paving
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r = YARD.sellPad.r;
    add(P("box", YARD.sellPad.x + Math.cos(a) * r, 0.022, YARD.sellPad.z + Math.sin(a) * r, 0.75, 0.012, 0.16, i % 2 ? "tape" : "canvasRed", { ry: -a + Math.PI / 2, flat: true, wonk: 0 }));
  }

  // ---- crates to climb (south of the middle), pallets, the duck's plinth
  add(P("box", -5, 0.5, -4, 1, 1, 1, "wood", { solid: true }));
  add(P("box", -6.05, 0.5, -4.1, 1, 1, 1, "cardboard", { solid: true }));
  add(P("box", -5.5, 1.5, -4.05, 1, 1, 1, "cardboardDark", { solid: true }));
  add(P("box", -4.2, 0.35, -5.3, 0.7, 0.7, 0.7, "cardboard", { solid: true, ry: 0 }));
  add(P("box", 5.5, 0.09, -5, 1.3, 0.18, 1.1, "woodDark", { solid: true }));
  add(P("box", 5.6, 0.27, -4.95, 1.3, 0.18, 1.1, "wood", { solid: true }));
  add(P("box", YARD.duckHome.x, 0.12, YARD.duckHome.z, 1.9, 0.24, 1.9, "woodDark", { solid: true }));

  // ---- a battered sofa, tyres, a bin with a banana peel beside it
  add(P("box", -12.5, 0.32, 1, 1.0, 0.44, 2.3, "sofa", { solid: true }));
  add(P("box", -13.0, 0.75, 1, 0.3, 0.9, 2.3, "sofa"));
  add(P("box", -12.5, 0.62, -0.05, 1.0, 0.36, 0.26, "sofa"));
  add(P("box", -12.5, 0.62, 2.05, 1.0, 0.36, 0.26, "sofa"));
  add(P("cyl", -12.2, 0.14, -2.4, 0.86, 0.28, 0.86, "rubber", { wonk: 0.3 }));
  add(P("cyl", -12.05, 0.4, -2.3, 0.86, 0.28, 0.86, "rubber", { wonk: 0.3, rx: 0.12 }));
  add(P("cyl", 12.5, 0.55, -3, 0.8, 1.1, 0.8, "metal", { solid: true }));
  add(P("cyl", 12.5, 1.13, -3, 0.9, 0.08, 0.9, "metal", { rx: 0.25 }));
  for (const pl of YARD.peels) {
    add(P("cone", pl.x, 0.09, pl.z, 0.3, 0.18, 0.3, "peel", { wonk: 0 }));
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + pl.x; add(P("box", pl.x + Math.cos(a) * 0.22, 0.035, pl.z + Math.sin(a) * 0.22, 0.4, 0.05, 0.13, "peel", { ry: -a, wonk: 0 })); }
  }

  // ---- the pallet fence round the yard, with a gate in the south
  const fenceRun = (ax: number, az: number, bx: number, bz: number) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 2.2), alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    add(P("box", (ax + bx) / 2, 0.6, (az + bz) / 2, alongX ? len : 0.14, 1.2, alongX ? 0.14 : len, "wood", { solid: true, hidden: true })); // collision only
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k, seg = len / n;
      for (let j = 0; j < 5; j++) {
        const o = (j - 2) * (seg / 5), hh = 1.05 + ((i * 7 + j * 3) % 5) * 0.06;
        add(P("box", x + (alongX ? o : 0), hh / 2, z + (alongX ? 0 : o), alongX ? seg / 5 - 0.07 : 0.05, hh, alongX ? 0.05 : seg / 5 - 0.07, (i + j) % 4 === 0 ? "woodDark" : "wood", { rz: alongX ? ((i + j) % 3 - 1) * 0.03 : 0, rx: alongX ? 0 : ((i + j) % 3 - 1) * 0.03 }));
      }
      add(P("box", x, 0.35, z, alongX ? seg : 0.09, 0.1, alongX ? 0.09 : seg, "woodDark"));
      add(P("box", x, 0.85, z, alongX ? seg : 0.09, 0.1, alongX ? 0.09 : seg, "woodDark"));
    }
  };
  const F = H - 4;
  fenceRun(-F, F, F, F); fenceRun(-F, -F, -F, F); fenceRun(F, -F, F, F);
  fenceRun(-F, -F, -2.2, -F); fenceRun(2.2, -F, F, -F);
  for (const gx of [-2.2, 2.2]) {
    add(P("cyl", gx, 1.3, -F, 0.2, 2.6, 0.2, "woodDark", { solid: true }));
    add(P("ball", gx, 2.72, -F, 0.36, 0.4, 0.36, "glass", { glow: true, wonk: 0 }));
    pools.push({ x: gx, z: -F + 0.4, r: 3.2 });
  }
  // bunting over the gate
  for (let i = 0; i < 9; i++) {
    const k = i / 8, x = -2.2 + 4.4 * k, y = 2.5 - Math.sin(k * Math.PI) * 0.45;
    add(P("cone", x, y - 0.16, -F, 0.3, 0.32, 0.03, (["canvasRed", "gold", "canvasWhite"] as Mat[])[i % 3], { rx: Math.PI, wonk: 0 }));
  }

  // ---- trees (angular crowns) and a bush or two
  const tree = (x: number, z: number, s: number) => {
    add(P("cyl", x, 1.1 * s, z, 0.42 * s, 2.2 * s, 0.42 * s, "trunk", { solid: true }));
    add(P("ball", x, 3.0 * s, z, 3.0 * s, 2.3 * s, 3.0 * s, "leaf"));
    add(P("ball", x + 0.8 * s, 3.9 * s, z + 0.3 * s, 2.0 * s, 1.7 * s, 2.0 * s, "leafDark"));
    add(P("ball", x - 0.9 * s, 3.5 * s, z - 0.5 * s, 1.8 * s, 1.5 * s, 1.8 * s, "leaf", { tint: 1.1 }));
  };
  tree(-14, -9, 1); tree(14, 13, 1.15); tree(1, 14.5, 0.9); tree(15, -12, 0.85);
  add(P("ball", -15.5, 0.5, 13, 2.2, 1.2, 1.8, "leafDark"));
  add(P("ball", 6, 0.4, -15.5, 1.8, 1.0, 1.5, "leaf"));
  // a lamp by the fort
  add(P("cyl", -6.2, 1.35, 6.4, 0.12, 2.7, 0.12, "woodDark", { solid: true }));
  add(P("box", -6.2, 2.72, 6.4, 0.34, 0.4, 0.34, "glass", { glow: true, wonk: 0 }));
  add(P("cone", -6.2, 3.02, 6.4, 0.6, 0.24, 0.6, "metal"));
  pools.push({ x: -6.2, z: 6.4, r: 3.8 });
  return { parts, pools };
}

const built = build();
export const YARD_PARTS: Part[] = built.parts;
export const YARD_POOLS: Pool[] = built.pools;

/** The collision the sim uses: the solid parts as the shared movement code's boxes. */
export function yardArena(): ArenaLayout {
  const boxes: Box[] = [];
  for (const p of YARD_PARTS) {
    if (!p.solid) continue;
    boxes.push({ x: p.x, y: p.y, z: p.z, w: p.w, h: p.h, d: p.d, kind: "crate" });
  }
  return { halfSize: YARD.half - 4.2, boxes, spawns: YARD.spawns };
}
