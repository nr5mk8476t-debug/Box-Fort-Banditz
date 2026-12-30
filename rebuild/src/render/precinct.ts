// RB40: THE OLD PRECINCT. TRASHINGTON POLICE from the street, and the bones of its rooms. Blake's brief: a red-brick American station house of the 1880s to
// 1900s that is still at work in the early 2000s: piers and bays, a stone foot, cream sills and lintels, a cornice, a parapet raised over the door, tall sash
// windows one by one (it had a ribbon of glass across the whole front, like a shop); and, bolted on since, a camera, an intercom, conduit, an aerial.
// The plan (sim/station.ts) is the only thing that is solid: this is all dressing, and nothing here stands further out than the strip in front of the wall, so
// the pavement is clear. What the rooms are furnished with is render/station.ts.
import type { Part } from "../sim/scene.js"; import type { PlacedShop } from "../sim/shops.js"; import { CIVIC_BRICK } from "../sim/parts.js"; import { UP } from "../sim/station.js"; import type { Add, Sign } from "./nook.js"; import type { Tools } from "./stock.js";

export const PRECINCT = { brick: CIVIC_BRICK, pier: 0x68281f, stone: 0xe0cda2, stoneD: 0x8f8069, foot: 0x776d60, green: 0x1f4d3d, greenD: 0x163a2e, gold: 0xd6a23c, cream: 0xe2d3ab, ceil: 0xefe3c2 };
const C = PRECINCT, T = 0.3, H = 3.2, N: Partial<Part> = { noInk: true }, GLOW: Partial<Part> = { noInk: true, glow: true }, R: Partial<Part> = { layer: "roof" };
const BLACK = 0x1d1c22, STEEL = 0x8b9096, STEEL_D = 0x565d66, GLASS = 0x26405a, PANE = 0xbfe0e4, SHINE = 0x5f86a0, LIT = 0xffd98a, BLUE = 0x2f6fe0;
/** a piece that belongs to the ground floor, or (above its ceiling line) to the roofs, which a plan view lifts off */
const at = (y: number, o: Partial<Part> = {}): Partial<Part> => (y >= H - 0.01 ? { ...R, ...o } : o);
/** where the windows are, along the front: the ground floor's are real holes in its wall (the plan's `windows`), and upstairs you can see out of every one */
const BAYS = [1.55, 4.3, 7.05, 16.95, 19.7, 22.45], MID = [10.1, 12, 13.9], UPSILL = UP.y + UP.sill, HEAD = 6.08;
export const SIDE_WINDOWS = [2.3, 5.4]; // (the chief's other side)
const LEDGE = 6.95, W = 24, D = 22;

type Side = "f" | "l" | "r" | "b";
export function precinctFront(t: Tools, s: PlacedShop, sign: Sign, add: Add) {
  const door = s.plan.doors[0].at, back = s.plan.doors[1], BRICK: Partial<Part> = { color: undefined, mat: "townBrick", hue: C.brick, noInk: true }, PIER: Partial<Part> = { color: undefined, mat: "townBrick", hue: C.pier };
  /** a block on the outside of a wall: `a` its middle along that wall, `from` how far out it starts (below 0: let into the wall), `out` how far it stands out from there */
  const on = (side: Side, a: number, w: number, y: number, h: number, out: number, c: number, o: Partial<Part> = {}, from = 0) => {
    const q = at(y, o), z = T + from;
    if (side === "f") t.box(a - w / 2, -z - out, w, out, y, h, c, q); else if (side === "b") t.box(a - w / 2, D + z, w, out, y, h, c, q);
    else if (side === "l") t.box(-z - out, a - w / 2, out, w, y, h, c, q); else t.box(W + z, a - w / 2, out, w, y, h, c, q);
  };
  /** a pier, foot to cornice (in two, so a plan view can lift the roof off) */
  const pier = (side: Side, a: number, w = 0.6, out = 0.15) => { on(side, a, w + 0.14, 0, 0.62, out + 0.09, C.foot); on(side, a, w, 0.62, H - 0.62, out, 0, PIER); on(side, a, w, H, LEDGE - H - 0.2, out, 0, PIER); on(side, a, w + 0.12, LEDGE - 0.5, 0.16, out + 0.08, C.stone); };
  /** stone round a window: a sill on two blocks; and over it either a flat lintel (`arch` false) or a low arch, with a keystone */
  const stone = (side: Side, a: number, w: number, y0: number, y1: number, arch: boolean, blocks = true) => {
    on(side, a, w + 0.34, y0 - 0.15, 0.15, 0.2, C.stone); if (blocks) for (const q of [-1, 1]) on(side, a + q * (w / 2), 0.14, y0 - 0.29, 0.14, 0.12, C.stoneD, N);
    if (!arch || side !== "f") { on(side, a, w + 0.36, y1, 0.24, 0.1, C.stone); on(side, a, 0.24, y1 - 0.03, 0.36, 0.17, C.stone); return; }
    for (let k = -2; k <= 2; k++) { const r = (k * 0.3); if (k) add("box", a + k * (w / 4.1), -T - 0.06, y1 + 0.17 - Math.abs(k) * Math.abs(k) * 0.036, w / 3.9, 0.26, 0.12, C.stone, at(y1, { rz: r * 0.42 })); }
    on(side, a, 0.24, y1 + 0.0, 0.42, 0.18, C.stone);
  };
  /** a sash window's woodwork: a frame, the rail where the two halves meet, a bar down the middle. `glass`: what is behind it (nothing: you can see through) */
  const sash = (side: Side, a: number, w: number, y0: number, y1: number, inset: number, glass?: number, glow = false) => {
    const h = y1 - y0, f = 0.085, b = (x: number, bw: number, y: number, bh: number, th: number, c: number, o: Partial<Part>, dz = 0) => on(side, a + x, bw, y, bh, th, c, o, -inset + dz);
    for (const q of [-1, 1]) b(q * (w / 2 - f / 2), f, y0, h, 0.09, C.green, N); b(0, w, y0, f, 0.09, C.green, N); b(0, w, y1 - f, f, 0.09, C.green, N);
    b(0, w - f, y0 + h * 0.5 - 0.035, 0.09, 0.09, C.green, N, 0.02); b(0, 0.05, y0 + f, h - f * 2, 0.05, C.green, N);
    if (glass !== undefined) { b(0, w - 0.02, y0 + 0.02, h - 0.04, 0.02, glass, glow ? GLOW : N, -0.01); if (!glow) add("box", ...spot(side, a - w * 0.2, -inset + 0.016), y0 + h * 0.74, side === "f" || side === "b" ? 0.1 : 0.01, h * 0.3, side === "f" || side === "b" ? 0.01 : 0.1, SHINE, at(y0, { ...N, ...(side === "f" || side === "b" ? { rz: 0.5 } : { rx: 0.5 }) })); }
  };
  const spot = (side: Side, a: number, out: number): [number, number] => side === "f" ? [a, -T - out] : side === "b" ? [a, D + T + out] : side === "l" ? [-T - out, a] : [W + T + out, a];

  // ---------------------------------------------------------------- THE FRONT
  // the upstairs wall: brick, the whole thickness of it, with a hole for each window (its bottom half is the plan's own sill, clad)
  { const holes = [...BAYS.map((a) => [a, 1.3] as const), ...MID.map((a) => [a, 1.15] as const)].sort((p, q) => p[0] - q[0]); let u = -T;
    const wall = (a: number, b: number, y: number, y1: number, d = 0.5) => { if (b - a > 0.01) t.box(a, -T, b - a, d, y, y1 - y, 0, { ...BRICK, ...R }); };
    wall(-T, W + T, H, UPSILL, T); wall(-T, W + T, HEAD, LEDGE);
    for (const [a, w] of holes) { wall(u, a - w / 2, UPSILL, HEAD); u = a + w / 2; stone("f", a, w, UPSILL, HEAD, true, w > 1.2); sash("f", a, w, UPSILL, HEAD, 0.3); } wall(u, W + T, UPSILL, HEAD); }
  // (the ground floor's glass is frosted, as a station's is: light comes through it and faces don't)
  for (const a of BAYS) { stone("f", a, 1.3, 1.0, 2.5, false); sash("f", a, 1.3, 1.0, 2.5, 0.2, PANE, true); on("f", a, 0.92, 0.66, 0.05, 0.03, 0x5a2119, N); }
  for (const a of [-0.02, 2.92, 5.68, 18.32, 21.08, 24.02]) pier("f", a); for (const a of [8.5, 15.5]) pier("f", a, 0.8, 0.26);
  // the stone foot, the string course between the floors (it stops for the arch), a band of darker brick over the ground-floor windows
  for (const [a, b] of [[-T, door - 1.9], [door + 1.9, W + T]] as const) { const m = (a + b) / 2, w = b - a; on("f", m, w, 0, 0.55, 0.11, C.foot, N); on("f", m, w, 0.55, 0.08, 0.15, C.stoneD); on("f", m, w, H - 0.02, 0.2, 0.2, C.stone); }
  // THE WAY IN: a broad stone arch on two stone posts, glass in the arch, and green doors folded back into the thickness of the wall
  { const Y = 2.38, rx = 1.52, ry = 0.94; for (const q of [-1, 1]) { on("f", door + q * 1.6, 0.6, 0, 0.5, 0.3, C.stoneD); on("f", door + q * 1.6, 0.5, 0.5, Y - 0.72, 0.24, C.stone); on("f", door + q * 1.6, 0.62, Y - 0.24, 0.2, 0.31, C.stone); }
    for (let k = 0; k < 5; k++) { const h = 0.17, w = 2 * 1.36 * Math.sqrt(Math.max(0, 1 - ((k + 0.35) / 5) ** 2)); on("f", door, w, Y + k * h, h, 0.05, LIT, { ...GLOW, layer: undefined }); }
    on("f", door, 2.7, Y - 0.1, 0.12, 0.14, C.green); for (const a of [-0.75, 0, 0.75]) add("box", door + a * 0.55, -T - 0.075, Y + 0.38, 0.06, 0.8 - Math.abs(a) * 0.12, 0.05, C.green, { ...N, rz: a * 0.75 });
    const n = 9; for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI, x = Math.cos(a) * rx, y = Math.sin(a) * ry, tilt = Math.atan2(Math.sin(a) * rx, Math.cos(a) * ry) - Math.PI / 2, key = k === 4; add("box", door + x, -T - (key ? 0.17 : 0.12), Y + y + (key ? 0.05 : 0), key ? 0.42 : 0.55, key ? 0.56 : 0.4, key ? 0.34 : 0.24, key ? C.stone : k % 2 ? C.stone : 0xd2bd90, { rz: -tilt, layer: undefined }); }
    on("f", door, 3.9, 0, 0.035, 0.75, C.stoneD, N); // (a worn slab, level with the pavement: nothing to trip on)
    for (const q of [-1, 1]) for (const [v, d] of [[-0.52, 0.5], [0.0, 0.5]] as const) { const u = door + q * 1.25 - 0.035; t.box(u, v, 0.07, d, 0.03, 2.24, C.greenD); t.box(u - 0.012, v + 0.08, 0.094, d - 0.16, 1.05, 1.0, LIT, GLOW); t.box(u - 0.016, v + d / 2 - 0.02, 0.102, 0.04, 1.05, 1.0, C.greenD, N); t.box(u - 0.014, v + 0.08, 0.098, d - 0.16, 0.2, 0.55, C.green, N); t.box(u - 0.02, v + 0.1, 0.11, d - 0.2, 0.84, 0.06, C.gold, N); }
    // the pair of blue lamps, on iron brackets
    for (const q of [-1, 1]) { const u = door + q * 2.42; on("f", u, 0.16, 2.0, 0.5, 0.05, C.greenD); on("f", u, 0.07, 2.36, 0.07, 0.36, C.greenD, N); const v = -T - 0.36; add("cyl", u, v, 2.14, 0.24, 0.08, 0.24, C.greenD); add("ball", u, v, 2.36, 0.42, 0.44, 0.42, BLUE, { glow: true }); add("cyl", u, v, 2.6, 0.26, 0.08, 0.26, C.greenD); add("ball", u, v, 2.68, 0.09, 0.11, 0.09, C.gold, N); } }
  on("f", door, 6.56, 3.62, 0.8, 0.07, C.gold); on("f", door, 6.44, 3.68, 0.68, 0.09, C.greenD, N); // (what the name is painted on; the name itself is in sim/parts.ts, as every shop's is)
  // the cornice: corbels, a cream shelf, a parapet, and the middle of it built up into a stepped gable with the badge on
  for (let a = 0.3; a < W; a += 0.78) on("f", a, 0.26, LEDGE - 0.28, 0.28, 0.285, C.stoneD); on("f", W / 2, W + 1.0, LEDGE, 0.26, 0.44, C.stone, { bold: true }); on("f", W / 2, W + 0.76, LEDGE + 0.26, 0.1, 0.32, C.stoneD);
  const top = (a: number, w: number, y: number, h: number, th = 0.34) => { t.box(a - w / 2, -T - 0.06, w, th, y, h, 0, { ...PIER, ...R, hue: C.brick, bold: true }); t.box(a - w / 2 - 0.09, -T - 0.15, w + 0.18, th + 0.18, y + h, 0.16, C.stone, R); };
  top(12, 24.6, LEDGE + 0.34, 0.6); top(12, 7.7, LEDGE + 0.94, 0.66, 0.36); top(12, 4.9, LEDGE + 1.6, 0.66, 0.38); for (const a of [-0.02, 8.4, 15.6, 24.02]) { t.box(a - 0.3, -T - 0.14, 0.6, 0.52, LEDGE + 0.33, a > 1 && a < 23 ? 1.61 : 0.96, 0, { ...PIER, ...R }); t.box(a - 0.38, -T - 0.22, 0.76, 0.68, LEDGE + (a > 1 && a < 23 ? 1.94 : 1.29), 0.18, C.stone, R); }
  badge(add, 12, -T - 0.1, LEDGE + 1.42, 1.5, R);
  for (const q of [-1, 1]) sign(12 + q * 2.9, -T - 0.09, LEDGE + 1.18, 1.1, 0.42, 0, q < 0 ? "18" : "92", "#e0cda2", "#5a2a1c");
  // ---- and what a hundred years have hung on it
  { // the opening hours, the intercom, the camera and its wire
    on("f", 14.79, 0.62, 1.1, 0.86, 0.05, C.gold); sign(14.79, -T - 0.07, 1.8, 0.56, 0.15, 0, "OPEN", "#163a2e", "#f0dca0"); sign(14.79, -T - 0.07, 1.62, 0.56, 0.15, 0, "24 HOURS", "#163a2e", "#f0dca0"); sign(14.79, -T - 0.07, 1.36, 0.56, 0.12, 0, "(NOT IN A ROW)", "#163a2e", "#f0dca0"); on("f", 14.79, 0.56, 1.15, 0.12, 0.062, C.greenD, N);
    on("f", 14.2, 0.2, 1.24, 0.36, 0.07, STEEL); on("f", 14.2, 0.13, 1.44, 0.1, 0.08, BLACK, N); on("f", 14.2, 0.07, 1.31, 0.07, 0.09, 0xd0342c, N);
    on("f", 8.98, 0.1, 2.92, 0.1, 0.34, STEEL_D, N); { const v = -T - 0.48; add("box", 9.0, v, 2.9, 0.2, 0.19, 0.5, 0xe8e4d8, { ry: 0.35, rx: 0.2 }); add("box", 9.09, v - 0.24, 2.84, 0.13, 0.12, 0.05, BLACK, { ...N, ry: 0.35 }); on("f", 8.98, 0.035, 0.6, 2.3, 0.035, STEEL_D, N); on("f", 8.98, 0.17, 0.62, 0.26, 0.09, STEEL_D); }
    // the noticeboard, behind a bit of glass
    on("f", 9.95, 0.02, 1.2, 0.02, 0.02, C.greenD, N); t.box(9.32, -T - 0.09, 0.0 + 0.72, 0.09, 1.12, 1.0, C.greenD); on("f", 9.68, 0.6, 1.18, 0.88, 0.1, 0xb98a55, N); for (const [a, y, w, h, c] of [[9.52, 1.62, 0.24, 0.32, 0xf4efe2], [9.82, 1.7, 0.2, 0.24, 0xf2bd2c], [9.55, 1.24, 0.28, 0.26, 0xf08fb0], [9.83, 1.26, 0.2, 0.32, 0xf4efe2]] as const) on("f", a, w, y, h, 0.108, c, N); on("f", 9.82, 0.1, 1.77, 0.09, 0.114, 0xb98a55, N);
    // the chief's air conditioner, propped in his window; the drip under it; downpipes in the corners by the middle
    on("f", 19.7, 0.8, UPSILL + 0.05, 0.5, 0.42, 0xd6d1c2, {}, -0.1); on("f", 19.7, 0.62, UPSILL + 0.12, 0.34, 0.335, STEEL_D, N); for (let k = 0; k < 4; k++) on("f", 19.7, 0.62, UPSILL + 0.15 + k * 0.08, 0.03, 0.345, 0xd6d1c2, N); on("f", 19.7, 0.07, 3.5, 0.95, 0.012, 0x4f1c16, N);
    for (const a of [7.98, 16.02]) { on("f", a, 0.12, 0.3, H - 0.3, 0.12, C.greenD); on("f", a, 0.12, H, 3.2, 0.12, C.greenD); on("f", a, 0.3, 6.3, 0.28, 0.26, C.greenD); }
    // a bin that is mostly doughnut boxes, and two cones guarding nothing
    add("cyl", 5.68, -0.86, 0.42, 0.52, 0.84, 0.52, C.green); add("cyl", 5.68, -0.86, 0.87, 0.58, 0.09, 0.58, C.greenD); add("box", 5.7, -0.84, 0.96, 0.36, 0.12, 0.32, 0xf08fb0, { rz: 0.2, ry: 0.5 });
    for (const [a, v, r] of [[18.05, -0.8, 0], [18.62, -0.74, 0.1]] as const) { t.box(a - 0.2, v - 0.2, 0.4, 0.4, 0, 0.05, 0x2a2622); add("cone", a, v, 0.34, 0.32, 0.6, 0.32, 0xe8792a, { rz: r }); add("cyl", a, v, 0.32, 0.215, 0.1, 0.215, 0xf4efe2, { ...N, rz: r }); } }
  // ---------------------------------------------------------------- THE SIDES AND THE BACK: the same brick, plainer
  // (upstairs, the outer face of the two rooms' side walls; the rest of the storey is a closed block)
  t.box(-T, 0.2, T, 7.8, H, LEDGE - H, 0, { ...BRICK, ...R });
  { let v = 0.2; const wall = (a: number, b: number, y: number, y1: number) => t.box(W - 0.2, a, T + 0.2, b - a, y, y1 - y, 0, { ...BRICK, ...R }); t.box(W, 0.2, T, 7.8, H, UPSILL - H, 0, { ...BRICK, ...R }); wall(0.2, 8, HEAD, LEDGE); for (const a of SIDE_WINDOWS) { wall(v, a - 0.65, UPSILL, HEAD); v = a + 0.65; stone("r", a, 1.3, UPSILL, HEAD, false); sash("r", a, 1.3, UPSILL, HEAD, 0.3); } wall(v, 8, UPSILL, HEAD); }
  for (const q of ["l", "r"] as const) { on(q, D / 2, D + 0.6, 0, 0.55, 0.1, C.foot, N); on(q, D / 2, D + 0.62, H - 0.02, 0.18, 0.145, C.stoneD); on(q, D / 2, D + 1.0, LEDGE, 0.24, 0.26, C.stone); for (const a of [0.02, 7.5, 14.6, 21.98]) pier(q, a, 0.6, 0.12);
    for (const a of [9.9, 12.2, 17.1, 19.5]) { stone(q, a, 1.1, UPSILL, HEAD, false); sash(q, a, 1.1, UPSILL, HEAD, -0.06, (a * 7) % 2 > 1 ? LIT : GLASS, (a * 7) % 2 > 1); }
    t.box(q === "l" ? -T - 0.04 : W + 0.0, 0, T + 0.04, D + T, LEDGE + 0.24, 0.55, 0, { ...PIER, ...R, hue: C.brick }); t.box(q === "l" ? -T - 0.12 : W - 0.06, 0, T + 0.18, D + T + 0.08, LEDGE + 0.79, 0.13, C.stoneD, R); }
  on("l", 1.9, 0.5, 0.9, 0.8, 0.2, STEEL_D); on("l", 2.6, 0.4, 1.0, 0.55, 0.16, STEEL); on("l", 1.9, 0.06, 1.7, 1.45, 0.05, STEEL_D, N); on("l", 2.6, 0.06, 1.55, 1.6, 0.05, STEEL_D, N);
  { for (const [a, b] of [[-T, back.at - back.w / 2 - 0.3], [back.at + back.w / 2 + 0.3, W + T]] as const) on("b", (a + b) / 2, b - a, 0, 0.55, 0.1, C.foot, N); on("b", W / 2, W + 0.6, LEDGE, 0.24, 0.2, C.stone); for (const a of [3, 6.3, 16, 19.5]) { stone("b", a, 1.1, UPSILL, HEAD, false); sash("b", a, 1.1, UPSILL, HEAD, -0.06, a > 10 ? LIT : GLASS, a > 10); }
    for (const q of [-1, 1]) on("b", back.at + q * (back.w / 2 + 0.13), 0.26, 0, 2.3, 0.1, C.green); on("b", back.at, back.w + 0.52, 2.3, 0.75, 0.13, C.green); on("b", back.at, 0.3, 3.1, 0.09, 0.34, C.greenD); on("b", back.at, 0.22, 3.05, 0.05, 0.3, LIT, GLOW);
    t.box(-T, D, W + T * 2, T, LEDGE + 0.24, 0.55, 0, { ...PIER, ...R, hue: C.brick }); }
  // ---- the roof: a flat one with a hatch on it, two chimneys, the aerial and the big grey box that hums
  for (const [u, v] of [[2.2, 10.6], [20.6, 13.5]] as const) { t.box(u, v, 0.9, 1.3, LEDGE + 0.2, 2.1, 0, { ...PIER, ...R }); t.box(u - 0.1, v - 0.1, 1.1, 1.5, LEDGE + 2.3, 0.2, C.stoneD, R); for (const k of [0.35, 0.95]) add("cyl", u + 0.45, v + k, LEDGE + 2.75, 0.34, 0.5, 0.34, 0xb5563a, R); }
  { const u = 6.0, v = 5.2, y = LEDGE + 0.3; t.box(u - 0.05, v - 0.05, 0.1, 0.1, y, 3.4, STEEL_D, R); for (const [k, w] of [[2.0, 1.5], [2.5, 1.15], [3.0, 0.8]] as const) t.box(u - w / 2, v - 0.03, w, 0.06, y + k, 0.06, STEEL_D, R); t.box(u - 0.035, v - 0.7, 0.07, 1.4, y + 2.9, 0.06, STEEL_D, R); add("ball", u, v, y + 3.46, 0.18, 0.18, 0.18, 0xe0452f, { ...R, glow: true });
    t.box(15.8, 9.6, 2.4, 1.8, y, 1.2, STEEL, R); t.box(16.0, 9.56, 2.0, 0.05, y + 0.25, 0.7, STEEL_D, { ...R, noInk: true }); add("cyl", 17.0, 10.5, y + 1.26, 1.2, 0.12, 1.2, STEEL_D, R); }
}

/** THE BADGE of the Trashington Police (RB40): a gold shield, a blue middle, a dustbin on it with its lid at an angle. On the gable, and on everything else that is theirs. Faces the street (-v) */
export function badge(add: Add, u: number, v: number, y: number, k: number, o: Partial<Part> = {}) {
  const b = (du: number, dy: number, w: number, h: number, out: number, c: number, q: Partial<Part> = {}) => add("box", u + du * k, v - out * k, y + dy * k, w * k, h * k, 0.06 * k, c, { ...o, ...q });
  b(0, 0.06, 0.74, 0.62, 0.03, C.gold); add("box", u, v - 0.028 * k, y - 0.24 * k, 0.525 * k, 0.525 * k, 0.056 * k, C.gold, { ...o, rz: Math.PI / 4 }); b(0, 0.42, 0.3, 0.16, 0.03, C.gold); for (const q of [-1, 1]) b(q * 0.33, 0.38, 0.16, 0.16, 0.03, C.gold);
  b(0, 0.06, 0.6, 0.5, 0.05, 0x24479e, N); add("box", u, v - 0.048 * k, y - 0.2 * k, 0.42 * k, 0.42 * k, 0.056 * k, 0x24479e, { ...o, ...N, rz: Math.PI / 4 });
  b(0, -0.08, 0.27, 0.32, 0.08, C.gold, N); for (const q of [-0.07, 0, 0.07]) b(q, -0.08, 0.025, 0.26, 0.09, 0x24479e, N); b(0.02, 0.15, 0.36, 0.07, 0.085, C.gold, { ...N, rz: 0.2 }); b(0.0, 0.215, 0.1, 0.06, 0.085, C.gold, { ...N, rz: 0.2 });
}

/** THE ROOMS' OWN WALLS AND CEILINGS: cream plaster over a green dado downstairs in the public rooms and the lounge, bare brick left in the cell and the evidence room; a boarded ceiling on dark beams (the ceiling used to be the same stone as the walls) */
export function precinctRooms(t: Tools, add: Add) {
  const k = 0.012, y0 = 1.13, c = C.cream, skin = (u: number, v: number, w: number, d: number, y = y0, h = H - y0 - 0.03) => { t.box(u, v, w, d, y, h, c, at(y, N)); if (y === y0 && h > 1.5) t.box(u, v, w, d, 0.03, y0 - 0.03, 0x24573f, N); };
  // the front wall, inside, round its windows
  { let u = 0.0; const run = (a: number, b: number, y: number, y1: number) => { if (b > a) skin(a, 0, b - a, k, y, y1 - y); }; const holes = [...BAYS.map((a) => [a - 0.65, a + 0.65, 2.5] as const), [10.7, 13.3, 2.3] as const].sort((a, b) => a[0] - b[0]); for (const [a, b, head] of holes) { run(u, a, y0, H - 0.03); if (head > 2.4) t.box(a, 0, b - a, k, 0.03, 0.97, 0x24573f, N); run(a, b, head, H - 0.03); u = b; } run(u, W, y0, H - 0.03); }
  for (const a of BAYS) { for (const q of [-1, 1]) t.box(a + q * 0.71 - 0.06, 0, 0.12, 0.05, 0.94, 1.68, 0x3b2417, N); t.box(a - 0.77, 0, 1.54, 0.06, 2.5, 0.14, 0x3b2417, N); t.box(a - 0.8, 0, 1.6, 0.14, 0.93, 0.07, 0x3b2417, N); }
  skin(0, 0, k, 7.4); skin(W - k, 0, k, 7.4); for (const [a, w] of [[0, 2], [4, 15], [21.5, 2.5]] as const) { skin(a, 7.4 - k, w, k); skin(a, 7.6, w, k); } // reception's walls, and the back of the one behind the desk
  skin(1.6, 7.6, 0.4, k); skin(14 - k, 7.6, k, 2.4); skin(14 - k, 12, k, 4.6); skin(14 - k, 19.1, k, 2.9); skin(8.2, D - k, 1.6, k); skin(12.2, D - k, 1.8, k); // booking
  skin(14.2, 7.6, k, 2.4); skin(14.2, 12, k, 2.5); skin(14.2, 14.5 - k, 6.2, k); skin(22.9, 14.5 - k, 1.1, k); skin(W - k, 7.6, k, 6.9); // the lounge
  // the ceiling: boards, and the beams they are nailed to
  t.box(0, 0, W, 7.4, H - 0.03, 0.028, C.ceil, N); for (let u = 0; u < W; u += 0.8) t.box(u, 0, 0.03, 7.4, H - 0.036, 0.008, 0xb7a67e, N);
  for (const u of [3.95, 7.95, 15.95, 19.95]) { t.box(u - 0.1, 0.0, 0.2, 7.4, H - 0.2, 0.17, 0x4b2f1d); } t.box(0, 0.0, W, 0.1, H - 0.14, 0.11, 0x4b2f1d, N); t.box(0, 7.3, W, 0.1, H - 0.14, 0.11, 0x4b2f1d, N);
  for (const v of [10.0, 13.9, 17.6]) t.box(2.0, v, W - 2.0, 0.2, H - 0.2, 0.15, 0x4b2f1d);
  // THE CELL is part of the building: a brick kerb under its bars and a brick head over them, a pier at the corner and at each end; and a gate with a big square lock
  { const B: Partial<Part> = { color: undefined, mat: "townBrick", hue: C.brick }, b = (u: number, v: number, w: number, d: number, y: number, h: number) => t.box(u, v, w, d, y, h, 0, B); b(0, 13.98, 8.2, 0.24, 0, 0.3); b(7.98, 14.2, 0.24, 7.8, 0, 0.3); b(0, 13.98, 8.2, 0.24, 2.82, 0.36); b(7.98, 14.2, 0.24, 7.8, 2.82, 0.36); b(7.88, 13.88, 0.44, 0.44, 0, H - 0.02); b(7.92, 21.62, 0.36, 0.38, 0, H - 0.02); b(1.62, 13.92, 0.3, 0.36, 0, H - 0.02); b(7.92, 17.95, 0.36, 0.36, 0, H - 0.02);
    const g = 0x34323c; for (const a of [4.0, 5.44]) t.box(a, 13.95, 0.1, 0.3, 0.02, 2.8, g); t.box(4.0, 13.95, 1.54, 0.3, 2.3, 0.1, g); t.box(4.0, 13.95, 1.54, 0.3, 1.15, 0.1, g); t.box(5.12, 13.9, 0.34, 0.4, 1.02, 0.36, STEEL_D); t.box(5.24, 13.885, 0.08, 0.43, 1.14, 0.12, BLACK, N); }
  // ---- UPSTAIRS: boards underfoot, cream over the brick, a green sill
  const F = UP.y, S = (u: number, v: number, w: number, d: number, y: number, h: number, col: number, o: Partial<Part> = N) => t.box(u, v, w, d, y, h, col, { layer: "roof", ...(o === N ? { ...N, clean: true } : o) });
  S(0.2, 0.2, 23.6, 7.6, F, 0.006, 0, { mat: "wood", color: undefined, hue: 0x8a5f3c, noInk: true, clean: true });
  S(0.2, 0.2, 23.6, k, F + 0.95, UP.sill - 0.95, c); S(0.2, 0.2, 23.6, 0.03, F, 0.95, C.green); S(0.2, 0.2, 23.6, 0.05, F + 0.95, 0.05, C.gold); S(0.2, 0.0, 23.6, 0.3, F + UP.sill - 0.01, 0.05, 0x3b2417);
  { let u = 0.2; for (const [a, w] of [...BAYS.map((q) => [q, 1.3] as const), ...MID.map((q) => [q, 1.15] as const)].sort((p, q) => p[0] - q[0])) { S(u, 0.2, a - w / 2 - u, k, UPSILL, HEAD - UPSILL, c); u = a + w / 2; } S(u, 0.2, 23.8 - u, k, UPSILL, HEAD - UPSILL, c); S(0.2, 0.2, 23.6, k, HEAD, UP.top - HEAD - 0.05, c); }
  S(23.8 - 0.03, 0.2, 0.03, 7.6, F, 0.95, C.green); S(23.8 - k, 0.2, k, 7.6, F + 0.95, UP.sill - 0.95, c); S(23.7, 0.2, 0.3, 7.6, F + UP.sill - 0.01, 0.05, 0x3b2417); S(23.8 - k, 0.2, k, 7.6, HEAD, UP.top - HEAD - 0.05, c); { let v = 0.2; for (const a of SIDE_WINDOWS) { S(23.8 - k, v, k, a - 0.65 - v, UPSILL, HEAD - UPSILL, c); v = a + 0.65; } S(23.8 - k, v, k, 7.8 - v, UPSILL, HEAD - UPSILL, c); }
  for (const [a, w] of [[2.0, 13.8], [16.0, 7.8]] as const) { S(a, 7.8 - k, w, k, F + 0.95, UP.top - F - 1.0, c); S(a, 7.77, w, 0.03, F, 0.95, C.green); } S(0.2, 0.2, k, 13.6, F + 0.95, UP.top - F - 1.0, c); S(0.2, 0.2, 0.03, 7.6, F, 0.95, C.green);
  for (const [v, d] of [[0.2, 2.8], [4.6, 3.2]] as const) for (const q of [15.8 - k, 16.0]) { S(q, v, k, d, F + 0.95, UP.top - F - 1.0, c); S(q > 15.9 ? 16 : 15.77, v, 0.03, d, F, 0.95, C.green); } S(15.76, 2.96, 0.28, 1.68, F + 2.3, 0.12, 0x3b2417, {}); S(15.8, 3.0, 0.2, 1.6, F + 2.42, UP.top - F - 2.47, c);
  for (const u of [4, 8, 12, 20]) S(u - 0.09, 0.2, 0.18, 7.6, UP.top - 0.22, 0.17, 0x4b2f1d, {});
  // the chief is asleep. (These were three blank white blocks)
  for (const [u, y, k] of [[19.85, 2.05, 0.5], [20.45, 2.5, 0.38], [20.95, 2.85, 0.26]] as const) { const q: Partial<Part> = { layer: "roof" }, v = 4.5, z = 0xf7f2e6; add("box", u, v, F + y + k * 0.42, k, k * 0.2, 0.07, z, q); add("box", u, v, F + y - k * 0.42, k, k * 0.2, 0.07, z, q); add("box", u, v, F + y, k * 0.22, k * 0.95, 0.06, z, { ...q, rz: -0.72 }); }
}
