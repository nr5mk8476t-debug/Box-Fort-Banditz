// RIVET HARDWARE's own dressing (RB22.2). Blake: "a proper, established American hardware warehouse from the early
// 2000s... slightly worn, industrial, cluttered and full of character", to the music shop's standard: walls that were
// built (block, tin, columns, girts, kick plates, conduit, ducts, fans), a floor that has been driven on (slabs and
// joints, safety lines, tyre marks, patches, sawdust), a ceiling with things hanging from it, and the store's own
// jokes. Everything here is decoration drawn from the plan: never solid. The shelving and its stock are
// render/stock.ts; the outside he approved is still in render/dress.ts.
import type { Part } from "../sim/scene.js";
import { WALL_H, type Fixture, type PlacedShop } from "../sim/shops.js";
import { PROP } from "../sim/shops4.js";
import type { Tools } from "./stock.js";

const N: Partial<Part> = { noInk: true }, G: Partial<Part> = { noInk: true, glow: true }, FL: Partial<Part> = { noInk: true, flat: true };
const STEEL = 0x6a707a, DARK = 0x34323c, INKY = 0x1d1c22, YEL = 0xf2bd2c, ORANGE = 0xe8792a, RED = 0xd0342c, CREAM = 0xf4efe2, GOLD = 0xe8b23a, BLOCK = 0x4f8588, BLOCK_D = 0x3f6f72, TIN = 0x8a9ba0, GALV = 0xa9b4ba, CONC = 0x8b8e94, WOOD = 0xb5733a, GREEN = 0x2f8f4e;
type Sign = (u: number, v: number, y: number, w: number, h: number, ry: number, text: string, board: string, ink: string, glow?: boolean) => void;
type Add = (shape: "ball" | "cyl" | "hex" | "box" | "cone", u: number, v: number, y: number, w: number, h: number, d: number, mat: number | string, o?: Partial<Part>) => void;
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** RIVET's own props (the trophy cabinet, the display toilet, the staff coffee machine). False if it isn't one of them. */
export function rivetFixture(t: Tools, s: PlacedShop, f: Fixture): boolean {
  if (f.kind !== "prop") return false;
  const { u, v, w, d, h } = f;
  if (f.style === PROP.trophy) { // a ridiculous trophy cabinet: mahogany, a gold frame, red velvet, a lamp in its roof; the spanner lies on the velvet
    t.box(u, v, w, d, 0, 0.9, 0x5a2a18, {}); t.box(u - 0.04, v - 0.04, w + 0.08, d + 0.08, 0.9, 0.08, GOLD, {}); t.box(u + 0.06, v + 0.06, w - 0.12, d - 0.12, 0.98, 0.06, 0x8a1f2e);
    for (const [a, b] of [[0, 0], [w - 0.07, 0], [0, d - 0.07], [w - 0.07, d - 0.07]]) t.box(u + a, v + b, 0.07, 0.07, 0.98, h - 1.1, GOLD, N);
    t.box(u - 0.05, v - 0.05, w + 0.1, d + 0.1, h - 0.14, 0.14, 0x5a2a18, {}); t.box(u - 0.08, v - 0.08, w + 0.16, d + 0.16, h, 0.06, GOLD, {});
    t.box(u + 0.1, v + 0.1, w - 0.2, d - 0.2, h - 0.17, 0.03, 0xfff0c8, G);
    for (const a of [0.14, w - 0.3]) { t.round(u + a + 0.08, v + d - 0.16, 1.1, 0.12, 0.12, GOLD, "y", N, true); t.round(u + a + 0.08, v + d - 0.16, 1.22, 0.16, 0.1, GOLD, "y", N, true); } // two lesser trophies at the back
    t.box(u + 0.2, v - 0.045, w - 0.4, 0.012, 0.3, 0.3, GOLD, N);
    return true;
  }
  if (f.style === PROP.toilet) { // a display toilet on a little plinth
    t.box(u - 0.06, v - 0.06, w + 0.12, d + 0.12, 0, 0.08, ORANGE, {});
    t.box(u + 0.14, v + 0.02, w - 0.28, 0.22, 0.08, h - 0.08, CREAM, {}); t.box(u + 0.1, v, w - 0.2, 0.26, h, 0.05, CREAM, N); t.box(u + w / 2 - 0.05, v + 0.08, 0.1, 0.03, h + 0.05, 0.03, GALV, N);
    t.round(u + w / 2, v + 0.5, 0.26, 0.4, 0.36, CREAM, "y", {}, false); t.round(u + w / 2, v + 0.5, 0.455, 0.44, 0.04, CREAM, "y", N, false); t.round(u + w / 2, v + 0.5, 0.48, 0.28, 0.02, 0x9bd0e8, "y", N, false);
    t.box(u + w / 2 - 0.21, v + 0.24, 0.42, 0.03, 0.47, 0.44, CREAM, N); // the lid, up
    return true;
  }
  if (f.style === PROP.coffee) { // the staff coffee machine: tall, dented, a lit panel, a drip tray, mugs, a note taped to it
    const face = u + w; // (it stands against the left wall and faces the room)
    t.box(u, v, w, d, 0, h, 0x4a3a32, {}); t.box(face, v + 0.08, 0.012, d - 0.16, h - 0.62, 0.5, 0xc8261e, N); t.box(face + 0.006, v + 0.16, 0.012, d - 0.32, h - 0.5, 0.26, CREAM, N);
    t.box(face, v + 0.12, 0.012, 0.3, 0.9, 0.3, INKY, N); t.box(face + 0.006, v + 0.16, 0.012, 0.22, 0.96, 0.08, 0x9fe86a, G);
    for (let k = 0; k < 4; k++) t.box(face, v + 0.5 + (k % 2) * 0.16, 0.014, 0.1, 0.92 + Math.floor(k / 2) * 0.16, 0.1, [RED, YEL, CREAM, 0x1f6fa8][k], N);
    t.box(face, v + 0.14, 0.2, d - 0.28, 0.6, 0.04, STEEL, {}); for (const b of [0.26, 0.52]) t.round(face + 0.1, v + b, 0.7, 0.09, 0.11, b > 0.4 ? CREAM : ORANGE, "y", N, true);
    t.box(face + 0.002, v + 0.2, 0.01, 0.34, 0.2, 0.26, YEL, N); t.box(face + 0.012, v + 0.24, 0.004, 0.26, 0.36, 0.03, INKY, N); t.box(face + 0.012, v + 0.24, 0.004, 0.2, 0.29, 0.025, INKY, N);
    return true;
  }
  return false;
}

/** Everything else inside RIVET HARDWARE and in its yard. */
export function rivetDress(t: Tools, s: PlacedShop, sign: Sign, add: Add) {
  const p = s.plan, H = p.shed!, R: Partial<Part> = { layer: "loft" }, RN: Partial<Part> = { layer: "loft", noInk: true };
  const notch = p.cuts![0], NU = notch.u, NV = notch.d, Y0 = p.yards![0].v, W = p.W, D = p.D;
  const door = p.doors[0], d0 = door.at - door.w / 2, d1 = door.at + door.w / 2, trade = p.doors[1], t0 = trade.at - trade.w / 2, t1 = trade.at + trade.w / 2;
  const yd0 = 9.4, yd1 = 12.6; // (the doorway from the hall to the yard)
  /** a wall's inside face, from `a` to `b` along it, between two heights: `side` l/r run along v, f/b along u */
  const face = (side: "l" | "r" | "n" | "f" | "b" | "c", a: number, b: number, y: number, h: number, mat: number | string, o: Partial<Part> = N, th = 0.03) => {
    if (b - a < 0.02 || h < 0.02) return;
    const up: Partial<Part> = y + h / 2 > WALL_H ? { layer: "loft" } : {};
    if (side === "l") add("box", th / 2, (a + b) / 2, y + h / 2, th, h, b - a, mat, { ...o, ...up });
    else if (side === "r") add("box", W - th / 2, (a + b) / 2, y + h / 2, th, h, b - a, mat, { ...o, ...up });
    else if (side === "n") add("box", NU - th / 2, (a + b) / 2, y + h / 2, th, h, b - a, mat, { ...o, ...up });
    else if (side === "f") add("box", (a + b) / 2, th / 2, y + h / 2, b - a, h, th, mat, { ...o, ...up });
    else if (side === "c") add("box", (a + b) / 2, NV + th / 2, y + h / 2, b - a, h, th, mat, { ...o, ...up });
    else add("box", (a + b) / 2, Y0 - th / 2, y + h / 2, b - a, h, th, mat, { ...o, ...up });
  };
  // ================================================================ THE WALLS
  // ---- painted block to door height (two tones: a darker dado), corrugated tin above it, a steel girt between and another higher up
  const runs: ["l" | "r" | "n" | "f" | "b" | "c", number, number][] = [["l", 0, t0], ["l", t1, Y0], ["r", NV, Y0], ["n", 0, NV], ["f", 0, d0], ["f", d1, NU], ["c", NU, W], ["b", 0, yd0], ["b", yd1, W]];
  for (const [side, a, b] of runs) { face(side, a, b, 0, 1.1, "brick", { noInk: true, hue: BLOCK_D }); face(side, a, b, 1.1, WALL_H - 1.1, "brick", { noInk: true, hue: BLOCK }); face(side, a, b, 1.06, 0.07, 0xf2e6c8, N, 0.036); }
  face("l", t0, t1, 2.3, WALL_H - 2.3, "brick", { noInk: true, hue: BLOCK }); face("f", d0, d1, 3.0, WALL_H - 3.0, "brick", { noInk: true, hue: BLOCK }); face("b", yd0, yd1, 2.9, WALL_H - 2.9, "brick", { noInk: true, hue: BLOCK });
  for (const [side, a, b] of [["l", 0, Y0], ["r", NV, Y0], ["n", 0, NV], ["f", 0, NU], ["c", NU, W], ["b", 0, W]] as ["l" | "r" | "n" | "f" | "b" | "c", number, number][]) {
    face(side, a, b, WALL_H, H - WALL_H, "tin", { noInk: true, hue: TIN });
    face(side, a, b, WALL_H - 0.09, 0.18, STEEL, {}, 0.09); face(side, a, b, 4.72, 0.14, STEEL, N, 0.07);
  }
  // ---- steel columns up the walls, a hazard band round each foot
  const column = (u: number, v: number) => { t.box(u - 0.1, v - 0.12, 0.2, 0.24, 0, WALL_H, DARK, {}); t.box(u - 0.1, v - 0.12, 0.2, 0.24, WALL_H, H - WALL_H, DARK, R); t.box(u - 0.14, v - 0.16, 0.28, 0.32, 0, 0.1, STEEL, N);
    for (let k = 0; k < 3; k++) t.box(u - 0.105, v - 0.125, 0.21, 0.25, 0.16 + k * 0.24, 0.12, k % 2 ? INKY : YEL, N); };
  for (const v of [0.22, 5.1, 9.2, 13.4, 17.3, 21.85, Y0 - 0.2]) column(0.13, v);
  for (const v of [NV + 0.2, 18.3, Y0 - 0.2]) column(W - 0.13, v);
  for (const v of [0.22, 4.0, NV - 0.25]) column(NU - 0.13, v);
  // ---- kick plates (dented checker plate) where the wall is bare; scuffs and tyre rubber round the doors that get driven through
  for (const [side, a, b] of [["f", 0.3, d0 - 0.3], ["f", d1 + 0.3, 13.4], ["n", 0.9, 4.0], ["r", 17.8, 18.8], ["c", NU + 0.2, W - 0.2], ["b", 8.2, yd0], ["b", yd1, 13.4]] as ["l" | "r" | "n" | "f" | "b" | "c", number, number][]) {
    face(side, a, b, 0, 0.34, GALV, {}, 0.05); for (let k = a + 0.2; k < b - 0.1; k += 0.45) face(side, k, k + 0.05, 0.05, 0.24, STEEL, N, 0.056); }
  for (const [side, a] of [["b", yd0 - 0.5], ["b", yd1 + 0.08], ["f", d0 - 0.5], ["f", d1 + 0.08]] as ["b" | "f", number][]) for (let k = 0; k < 4; k++) face(side, a + rnd(k, 3) * 0.3, a + 0.14 + rnd(k, 3) * 0.3 + rnd(k, 4) * 0.2, 0.36 + k * 0.3 + rnd(k, 5) * 0.1, 0.06 + rnd(k, 6) * 0.05, 0x2a2c33, N, 0.04);
  // ---- trims round the openings: an orange steel frame at the trade door, hazard-striped posts at the doorway to the yard, the roller door's guides
  for (const v of [t0 - 0.12, t1]) t.box(0, v, 0.1, 0.12, 0, 2.3, ORANGE, {}); t.box(0, t0 - 0.12, 0.1, trade.w + 0.24, 2.3, 0.14, ORANGE, {});
  for (const u of [yd0 - 0.16, yd1]) { t.box(u, Y0 - 0.14, 0.16, 0.5, 0, 2.9, DARK, {}); for (let k = 0; k < 6; k++) t.box(u - 0.004, Y0 - 0.145, 0.168, 0.51, 0.1 + k * 0.4, 0.2, k % 2 ? INKY : YEL, N); }
  t.box(yd0 - 0.16, Y0 - 0.14, yd1 - yd0 + 0.32, 0.5, 2.9, 0.2, DARK, {});
  for (const u of [d0 - 0.1, d1]) t.box(u, 0.0, 0.1, 0.14, 0, 3.0, STEEL, {});
  // ---- conduit: a run round the walls at head height with drops to two switchboards and to the trade door's switch
  const cy = 2.72;
  face("f", 0.3, d0 - 0.2, cy, 0.04, GALV, N, 0.06); face("f", d1 + 0.2, NU - 0.2, cy, 0.04, GALV, N, 0.06); face("n", 0.3, NV - 0.3, cy, 0.04, GALV, N, 0.06); face("r", NV + 0.3, Y0 - 0.3, cy, 0.04, GALV, N, 0.06); face("l", 0.3, Y0 - 0.3, cy + 0.3, 0.04, GALV, N, 0.06);
  const board = (side: "f" | "r", a: number) => { face(side, a, a + 0.04, 1.9, cy - 1.9, GALV, N, 0.06); face(side, a - 0.3, a + 0.34, 1.0, 0.9, 0x5a6068, {}, 0.14); face(side, a - 0.24, a + 0.28, 1.08, 0.74, 0x6a707a, N, 0.15);
    face(side, a - 0.1, a + 0.14, 1.5, 0.2, YEL, N, 0.156); face(side, a - 0.03, a + 0.07, 1.54, 0.12, INKY, N, 0.16); face(side, a + 0.16, a + 0.22, 1.2, 0.2, RED, N, 0.17); };
  board("f", 6.9); board("r", 18.3);
  face("l", t1 + 0.3, t1 + 0.34, 1.3, cy + 0.3 - 1.3, GALV, N, 0.06); face("l", t1 + 0.22, t1 + 0.42, 1.2, 0.16, CREAM, N, 0.07);
  // ---- three wall fans, high up: a cage, a hub, three blades
  const fan = (side: "l" | "r", v: number) => { const u = side === "l" ? 0.2 : W - 0.2, o = side === "l" ? 1 : -1;
    add("cyl", u + o * 0.06, v, 4.15, 0.95, 0.16, 0.95, DARK, { rz: Math.PI / 2, layer: "loft" }); add("cyl", u + o * 0.15, v, 4.15, 0.84, 0.03, 0.84, 0x7d858f, { rz: Math.PI / 2, noInk: true, layer: "loft" });
    add("cyl", u + o * 0.17, v, 4.15, 0.2, 0.06, 0.2, ORANGE, { rz: Math.PI / 2, noInk: true, layer: "loft" });
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + v; add("box", u + o * 0.172, v + Math.sin(a) * 0.22, 4.15 + Math.cos(a) * 0.22, 0.02, 0.36, 0.14, CREAM, { rx: -a, noInk: true, layer: "loft" }); }
    t.box(u - 0.2 + (o > 0 ? 0 : 0.26), v - 0.04, 0.14, 0.08, 3.5, 0.3, DARK, RN); };
  fan("l", 7.2); fan("l", 15.6); fan("r", 14.6);
  // ---- department displays on the walls above the shelving: paint chips over PAINT, a giant saw over the tools, a hose reel over GARDEN's end
  for (let k = 0; k < 16; k++) add("box", W - 0.05, 11.6 + k * 0.38, 2.78, 0.02, 0.5, 0.3, [0xd0342c, 0xe8792a, 0xf2bd2c, 0x9fe86a, 0x2f8f4e, 0x2f9e8f, 0x1f6fa8, 0x7a4fa8, 0xe98fb0, 0xf4efe2, 0x8a5a3c, 0x34323c][k % 12], N);
  add("box", W - 0.05, 14.6, 2.52, 0.02, 0.04, 6.3, CREAM, N);
  { const v0 = 2.2; t.box(0.045, v0, 0.03, 3.6, 2.66, 0.44, GALV, {}); for (let k = 0; k < 17; k++) t.box(0.045, v0 + 0.1 + k * 0.2, 0.03, 0.1, 2.56, 0.1, GALV, N); t.box(0.04, v0 + 3.6, 0.07, 0.7, 2.64, 0.5, ORANGE, {}); t.box(0.075, v0 + 3.8, 0.04, 0.3, 2.76, 0.24, BLOCK, N); }
  // ---- posters and advertisements (few, on bare wall), a pinboard over the coffee machine
  const poster = (side: "n" | "f" | "c" | "b", a: number, y: number, w: number, h: number, col: number) => { face(side, a, a + w, y, h, col, N, 0.045); face(side, a + 0.05, a + w - 0.05, y + h - 0.2, 0.14, INKY, N, 0.05); for (const k of [0.16, 0.3]) face(side, a + 0.06, a + w * 0.7, y + h * k, 0.03, DARK, N, 0.05); };
  poster("n", 1.2, 1.4, 0.8, 1.1, YEL); poster("n", 2.3, 1.5, 0.7, 0.95, 0xe98fb0); poster("c", NU + 0.9, 1.4, 0.9, 1.2, ORANGE); poster("c", NU + 2.0, 1.5, 0.7, 1.0, 0x9bd0e8);
  sign(NU - 0.056, 1.6, 2.32, 0.66, 0.13, Math.PI / 2, "SAFETY THIRD", "#f2bd2c", "#1d1c22"); sign(NU + 1.35, NV + 0.056, 2.42, 0.76, 0.13, Math.PI, "BIG HAMMER WEEK", "#e8792a", "#f4efe2");
  { const v0 = 17.45; add("box", 0.05, v0 + 0.55, 2.4, 0.03, 0.8, 1.2, 0xa87548, {}); for (let k = 0; k < 9; k++) add("box", 0.07, v0 + 0.14 + (k % 3) * 0.36 + rnd(k, 7) * 0.06, 2.12 + Math.floor(k / 3) * 0.22 + rnd(k, 8) * 0.06, 0.004, 0.2 + rnd(k) * 0.06, 0.26, [CREAM, YEL, 0x9bd0e8, 0xe98fb0][k % 4], N); }
  // ================================================================ THE FLOOR
  // ---- big slabs with expansion joints, a few slabs a different grey, patches where it has been dug up and mended
  for (let v = 4.2; v < Y0 - 1; v += 4.2) t.box(0.7, v, (v < NV ? NU : W) - 0.7, 0.05, 0.034, 0.003, 0x5f6268, FL);
  for (let u = 4.4; u < W - 1; u += 4.4) t.box(u, u > NU ? NV + 0.1 : 0.1, 0.05, (u > NU ? Y0 - NV : Y0) - 0.2, 0.034, 0.003, 0x5f6268, FL);
  for (const [u, v, k] of [[4.4, 4.2, 0], [13.2, 8.4, 1], [8.8, 16.8, 0], [0.7, 12.6, 1], [13.2, 21.0, 0]]) t.box(u + 0.04, v + 0.04, 4.32, 4.12, 0.027, 0.003, k ? 0x94979d : 0x82858b, FL);
  for (const [u, v, w, d, c] of [[9.6, 6.2, 1.5, 1.1, 0x74777d], [11.2, 17.4, 1.1, 1.7, 0x9a9da3], [5.2, 12.2, 1.3, 0.9, 0x74777d], [15.6, 12.4, 0.9, 1.2, 0x9a9da3]]) { t.box(u, v, w, d, 0.03, 0.003, c, FL); t.box(u - 0.03, v - 0.03, w + 0.06, 0.03, 0.036, 0.002, 0x4a4d52, FL); t.box(u - 0.03, v + d, w + 0.06, 0.03, 0.036, 0.002, 0x4a4d52, FL); }
  // ---- worn yellow lines down the main aisle (broken where they've rubbed off), zebra crossings at the cross aisle and at the yard door
  for (const u of [9.05, 12.85]) for (let v = 3.2, k = 0; v < Y0 - 0.6; v += 1.9, k++) { if (rnd(k, u) < 0.22) continue; const l = 1.2 + rnd(k, u + 1) * 0.6; t.box(u, v, 0.1, l, 0.04, 0.003, rnd(k, u + 2) < 0.3 ? 0xc9a23c : YEL, FL); }
  for (let k = 0; k < 6; k++) { t.box(9.3 + k * 0.62, 11.75, 0.36, 1.8, 0.04, 0.003, k % 3 === 1 ? 0xd9d2c0 : CREAM, FL); t.box(9.5 + k * 0.52, Y0 - 1.5, 0.3, 1.2, 0.04, 0.003, YEL, FL); }
  // ---- the forklift's tyre marks: pairs of dark lines down the main aisle and swinging out through the yard door
  for (const [u, v, l] of [[10.2, 13.8, 6.6], [10.6, 2.2, 4.4], [11.5, 19.6, 5.4]]) for (const e of [0, 0.86]) t.box(u + e, v, 0.16, l, 0.044, 0.002, 0x55585e, FL);
  for (let k = 0; k < 7; k++) { const a = -0.2 - k * 0.2; for (const r of [1.6, 2.46]) add("box", 12.0 + Math.sin(a) * r - 1.9, Y0 - 3.4 + Math.cos(a) * r * 0.9 + 1.4, 0.046, 0.16, 0.002, 0.7, 0x55585e, { ry: a, noInk: true, flat: true }); }
  // ---- where things get dragged and stood on: dark strips along the shelves' feet, the pale patch at the trade counter, mats at the doors
  for (const f of p.fixtures) if (f.kind === "shelf" && !f.y && f.w < f.d && f.u > 1 && f.u < W - 2) for (const e of [-0.3, f.w + 0.04]) t.box(f.u + e, f.v + 0.2, 0.26, f.d - 0.4, 0.03, 0.002, 0x7b7e84, FL);
  t.box(13.4, 3.0, 4.2, 1.5, 0.03, 0.003, 0x9da0a6, FL); t.box(14.2, 3.2, 2.4, 1.0, 0.036, 0.002, 0xa9acb1, FL);
  for (let k = 0; k < 8; k++) t.box(9.3, 0.42 + k * 0.18, 3.4, 0.05, 0.054, 0.004, 0x55535e, N); // (ribs on the mat inside the roller door)
  t.box(0.2, t0 + 0.2, 1.2, trade.w - 0.4, 0.04, 0.012, 0x5a2a22, N);
  // ---- sawdust where timber gets cut and stacked (TIMBER TRIM, the offcuts, the saw bench in the yard)
  const dust = (u: number, v: number, n: number, seed: number) => { for (let k = 0; k < n; k++) t.box(u + rnd(k, seed) * 2.2, v + rnd(k, seed + 1) * 1.3, 0.14 + rnd(k, seed + 2) * 0.3, 0.1 + rnd(k, seed + 3) * 0.24, 0.03, 0.003, k % 3 ? 0xd9bf82 : 0xc9a86a, FL); };
  dust(14.2, 23.2, 16, 11); dust(19.0, 20.0, 12, 21); dust(6.6, 33.4, 18, 31); dust(8.4, 35.6, 10, 41);
  // ================================================================ THE YARD'S FLOOR: outdoor concrete, joints, drains, oil, a puddle, weeds at the fence
  for (let v = Y0 + 3.3; v < D - 1; v += 3.3) t.box(0.4, v, W - 0.8, 0.07, 0.034, 0.003, 0x6a6c70, FL);
  for (let u = 5.5; u < W - 1; u += 5.5) t.box(u, Y0 + 0.4, 0.07, D - Y0 - 0.8, 0.034, 0.003, 0x6a6c70, FL);
  for (const [u, v, w, d, c] of [[5.6, Y0 + 3.4, 5.4, 3.2, 0xa19c8e], [11.1, Y0 + 6.7, 5.4, 3.2, 0x8f8a7c], [0.5, Y0 + 9.9, 4.9, 2.6, 0xa19c8e]]) t.box(u, v, w, d, 0.027, 0.003, c, FL);
  for (const [u, v] of [[11.6, 31.0], [4.4, 30.4]]) { t.box(u, v, 0.9, 0.5, 0.04, 0.012, 0x2f2d36, {}); for (let k = 0; k < 6; k++) t.box(u + 0.08 + k * 0.13, v + 0.06, 0.05, 0.38, 0.053, 0.003, 0x55585e, N); t.box(u - 0.5, v + 0.15, 0.5, 0.2, 0.03, 0.003, 0x7a7868, FL); }
  for (const [u, v, r] of [[9.2, 30.2, 0.7], [15.6, 32.6, 0.5], [13.0, 27.6, 0.4]]) add("cyl", u, v, 0.03, r * 2, 0.004, r * 1.5, 0x4a4840, { noInk: true, flat: true });
  add("cyl", 16.6, 35.2, 0.032, 2.2, 0.004, 1.3, 0x7f93a3, { noInk: true, flat: true }); add("cyl", 16.9, 35.3, 0.036, 1.2, 0.003, 0.7, 0x9bb2c2, { noInk: true, flat: true });
  for (let k = 0; k < 26; k++) { const a = 0.6 + rnd(k, 51) * (W - 1.2), far = k % 2; t.box(far ? W - 0.42 : a, far ? Y0 + 0.6 + rnd(k, 52) * (D - Y0 - 1.2) : D - 0.42, 0.1 + rnd(k, 53) * 0.12, 0.1, 0, 0.12 + rnd(k, 54) * 0.2, k % 3 ? 0x5f9a4a : 0x7ab85a, N); }
  // ================================================================ OVERHEAD
  // ---- the tin roof's underside, a duct down the hall with outlets, a branch over the back aisles, a cable tray, hangers
  add("box", NU / 2, NV / 2, H - 0.012, NU - 0.2, 0.02, NV - 0.1, "tin", { noInk: true, hue: 0x77858c, layer: "loft" }); add("box", W / 2, (NV + Y0) / 2, H - 0.012, W - 0.2, 0.02, Y0 - NV - 0.1, "tin", { noInk: true, hue: 0x77858c, layer: "loft" });
  add("cyl", NU / 2 - 0.3, 8.9, 5.0, 0.62, NU - 2.2, 0.62, GALV, { rz: Math.PI / 2, layer: "loft" });
  for (let u = 2.6; u < NU - 1.2; u += 3.6) { t.box(u - 0.03, 8.87, 0.06, 0.06, 5.3, H - 5.5, DARK, RN); add("cyl", u + 1.2, 8.9, 5.0, 0.66, 0.08, 0.66, STEEL, { rz: Math.PI / 2, noInk: true, layer: "loft" }); t.box(u + 0.5, 8.66, 0.6, 0.48, 4.6, 0.12, DARK, R); }
  add("cyl", 16.0, 17.2, 5.0, 0.5, 15.4, 0.5, GALV, { rx: Math.PI / 2, layer: "loft" }); for (const v of [12.4, 17.4, 22.4]) { t.box(15.97, v, 0.06, 0.06, 5.25, H - 5.45, DARK, RN); t.box(15.76, v + 1.2, 0.48, 0.6, 4.68, 0.1, DARK, R); }
  t.box(5.7, 0.6, 0.34, Y0 - 1.2, 5.3, 0.05, DARK, R); for (const e of [0, 0.3]) t.box(5.7 + e, 0.6, 0.04, Y0 - 1.2, 5.3, 0.14, DARK, RN); for (let v = 2; v < Y0 - 1; v += 4.6) t.box(5.85, v, 0.04, 0.04, 5.44, H - 5.6, DARK, RN);
  for (let k = 0; k < 5; k++) t.box(5.78 + (k % 3) * 0.08, 0.6, 0.05, Y0 - 1.2, 5.35, 0.04, [RED, INKY, 0x1f6fa8, YEL, INKY][k], RN);
  // ---- lit EXIT boxes over every way out, and the yard's floodlights on the hall's back wall
  sign(door.at, 0.06, 3.22, 0.9, 0.3, Math.PI, "EXIT", "#1f7a3e", "#f4efe2", true); sign(0.06, trade.at, 2.62, 0.9, 0.3, -Math.PI / 2, "EXIT", "#1f7a3e", "#f4efe2", true); sign((yd0 + yd1) / 2, Y0 - 0.2, 3.3, 0.9, 0.3, 0, "EXIT", "#1f7a3e", "#f4efe2", true);
  for (const u of [3.5, 18.5]) { t.box(u - 0.3, Y0 + 0.3, 0.6, 0.3, 4.6, 0.26, DARK, {}); t.box(u - 0.24, Y0 + 0.56, 0.48, 0.05, 4.63, 0.2, 0xfff6d0, G); t.box(u - 0.04, Y0 + 0.3, 0.08, 0.1, 4.86, 0.3, DARK, N); }
  // ================================================================ THE STORE'S OWN CHARACTER
  // ---- BIG HAMMER WEEK: an oversized promotional hammer slung from the trusses over the way in, and its banner
  { const hu = 11, hv = 4.3, hy = 4.25; t.box(hu - 1.7, hv - 0.11, 2.9, 0.22, hy - 0.11, 0.22, WOOD, { ...R, bold: true }); t.box(hu + 1.05, hv - 0.36, 0.8, 0.72, hy - 0.42, 0.84, 0x7d838c, { ...R, bold: true }); t.box(hu + 1.0, hv - 0.4, 0.14, 0.8, hy - 0.46, 0.92, STEEL, R); t.box(hu + 1.76, hv - 0.4, 0.14, 0.8, hy - 0.46, 0.92, STEEL, R);
    t.box(hu - 1.72, hv - 0.13, 0.7, 0.26, hy - 0.13, 0.26, RED, RN); for (const a of [-1.2, 1.4]) t.box(hu + a, hv - 0.012, 0.024, 0.024, hy + 0.1, H - hy - 0.3, INKY, RN);
    t.box(hu - 2.3, hv + 0.5, 4.6, 0.03, 3.35, 0.56, ORANGE, R); sign(hu, hv + 0.48, 3.63, 4.2, 0.44, 0, "BIG HAMMER WEEK", "#e8792a", "#f4efe2"); sign(hu, hv + 0.54, 3.63, 4.2, 0.44, Math.PI, "IT IS VERY BIG", "#e8792a", "#f4efe2"); for (const a of [-2.1, 2.1]) t.box(hu + a, hv + 0.5, 0.02, 0.02, 3.9, H - 4.1, INKY, RN); }
  // ---- behind the trade counter: EMPLOYEE OF THE MONTH, twelve months, one employee; the bell; the golden spanner's plaque
  { const a0 = 13.6, y0 = 1.42; face("f", a0, a0 + 3.1, y0, 1.56, 0x7a4a2a, {}, 0.05); sign(a0 + 1.55, 0.09, y0 + 1.36, 2.7, 0.24, Math.PI, "EMPLOYEE OF THE MONTH", "#7a4a2a", "#f2bd2c");
    for (let k = 0; k < 12; k++) { const u = a0 + 0.18 + (k % 6) * 0.48, y = y0 + 0.12 + Math.floor(k / 6) * 0.58; face("f", u, u + 0.38, y, 0.48, CREAM, N, 0.058); face("f", u + 0.03, u + 0.35, y + 0.09, 0.36, 0x9bd0e8, N, 0.062);
      face("f", u + 0.1, u + 0.28, y + 0.12, 0.2, 0xe9b48a, N, 0.066); face("f", u + 0.08, u + 0.3, y + 0.3, 0.09, ORANGE, N, 0.07); face("f", u + 0.12, u + 0.26, y + 0.17, 0.035, 0x3a2418, N, 0.07); face("f", u + 0.06, u + 0.32, y + 0.025, 0.045, GOLD, N, 0.066); } }
  { const c = p.fixtures.find((f) => f.kind === "counter"); if (c) { const bu = (p.spots?.[0]?.u ?? c.u + 1.5), bv = c.v + c.d - 0.25; t.round(bu, bv, c.h + 0.02, 0.2, 0.03, DARK, "y", N, true); t.round(bu, bv, c.h + 0.07, 0.16, 0.08, GOLD, "y", {}, false); t.round(bu, bv, c.h + 0.125, 0.04, 0.04, GOLD, "y", N, true);
      t.box(bu + 0.2, bv - 0.1, 0.34, 0.012, c.h, 0.16, CREAM, N); t.box(bu + 0.24, bv - 0.11, 0.26, 0.004, c.h + 0.09, 0.03, RED, N); } }
  { const f = p.fixtures.find((x) => x.kind === "prop" && x.style === PROP.trophy); if (f) sign(f.u + f.w / 2, f.v - 0.06, 0.46, 0.86, 0.2, 0, "THE CEREMONIAL SPANNER", "#e8b23a", "#5a2a18"); }
  { const f = p.fixtures.find((x) => x.kind === "prop" && x.style === PROP.toilet); if (f) { t.box(f.u + f.w + 0.06, f.v + 0.3, 0.03, 0.03, 0, 1.15, DARK, N); t.box(f.u + f.w - 0.2, f.v + 0.29, 0.56, 0.05, 1.15, 0.4, YEL, {});
      sign(f.u + f.w + 0.08, f.v + 0.285, 1.42, 0.52, 0.14, 0, "DISPLAY ONLY.", "#f2bd2c", "#1d1c22"); sign(f.u + f.w + 0.08, f.v + 0.285, 1.26, 0.52, 0.14, 0, "SERIOUSLY.", "#f2bd2c", "#d0342c"); } }
  { const b = p.fixtures.find((x) => x.kind === "crate"); if (b) sign(b.u + b.w / 2, b.v - 0.035, b.h + 0.96, 0.58, 0.17, 0, "QUESTIONABLE ITEMS", "#f2bd2c", "#1d1c22"); }
  // ---- the manager's office, hung off the back-left corner of the hall and looking down it: a lit window, the blinds half down, a shape at the glass
  { const u0 = 0.2, u1 = 7.0, v0 = 21.9, y0 = 3.35, y1 = 5.6;
    t.box(u0, v0, u1 - u0, Y0 - v0 - 0.1, y0, 0.16, DARK, { ...R, bold: true }); t.box(u0, v0, u1 - u0, 0.12, y0 + 0.16, y1 - y0 - 0.16, 0x3f6f72, R); t.box(u1 - 0.12, v0, 0.12, Y0 - v0 - 0.1, y0 + 0.16, y1 - y0 - 0.16, 0x3f6f72, R); t.box(u0 - 0.05, v0 - 0.08, u1 - u0 + 0.1, Y0 - v0, y1, 0.14, DARK, R);
    t.box(u0 + 0.5, v0 - 0.02, u1 - u0 - 1.0, 0.05, y0 + 0.9, 1.0, 0xffe2a8, { ...RN, glow: true }); for (let k = 0; k < 4; k++) t.box(u0 + 0.5, v0 - 0.035, u1 - u0 - 1.0, 0.02, y0 + 1.84 - k * 0.11, 0.07, CREAM, RN);
    for (const a of [u0 + 0.44, (u0 + u1) / 2 - 0.04, u1 - 0.56]) t.box(a, v0 - 0.04, 0.08, 0.06, y0 + 0.86, 1.08, DARK, RN); t.box(u0 + 0.44, v0 - 0.05, u1 - u0 - 0.92, 0.07, y0 + 0.82, 0.07, DARK, RN);
    add("ball", 4.9, v0 - 0.03, y0 + 1.3, 0.5, 0.56, 0.04, 0x2a2622, RN); add("ball", 4.9, v0 - 0.03, y0 + 1.66, 0.34, 0.34, 0.04, 0x2a2622, RN); // the manager, watching
    for (const a of [1.2, 5.8]) add("box", a, v0 + 1.7, y0 - 0.5, 0.1, 1.5, 0.1, DARK, { rx: 0.9, noInk: true, layer: "loft" });
    sign((u0 + u1) / 2, v0 - 0.02, y0 + 0.5, 3.6, 0.3, 0, "MANAGER (KNOCK, THEN LEAVE)", "#34323c", "#f4efe2"); }
  // ---- in the yard, on the hall's back wall: the incident board, and what's left of the forklift safety poster
  { const u = 14.4, v = Y0 + 0.34; t.box(u, v, 3.0, 0.06, 1.5, 1.5, YEL, { bold: true }); sign(u + 1.5, v + 0.07, 2.72, 2.7, 0.2, Math.PI, "DAYS SINCE LAST", "#f2bd2c", "#1d1c22"); sign(u + 1.5, v + 0.07, 1.72, 2.7, 0.2, Math.PI, "FORKLIFT INCIDENT", "#f2bd2c", "#1d1c22");
    t.box(u + 1.05, v + 0.06, 0.9, 0.03, 1.98, 0.66, CREAM, {}); sign(u + 1.5, v + 0.1, 2.31, 0.5, 0.56, Math.PI, "0", "#f4efe2", "#d0342c");
    for (let k = 0; k < 3; k++) t.box(u + 1.1 + k * 0.05, v + 0.05, 0.8, 0.012, 1.93 - k * 0.012, 0.03, 0xd9d2c0, N); } // (a thick pad of used cards behind the 0)
  { const u = 5.2, v = Y0 + 0.34; t.box(u, v, 0.9, 0.012, 1.5, 0.5, 0x9bd0e8, N); t.box(u, v, 0.34, 0.012, 2.0, 0.7, 0x9bd0e8, N); t.box(u + 0.06, v + 0.004, 0.2, 0.012, 2.5, 0.12, INKY, N); t.box(u + 0.25, v + 0.004, 0.7, 0.014, 1.6, 0.12, 0x3a3640, { noInk: true, rz: 0.5 }); t.box(u + 0.5, v - 0.3, 0.4, 0.3, 0.03, 0.004, 0x9bd0e8, FL); }
  void GREEN; void CONC;
}
