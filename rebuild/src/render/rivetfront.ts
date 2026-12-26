// (RB37, the art direction's phase B) RIVET HARDWARE FROM THE STREET. Blake: "a long-established American hardware business operating inside a converted industrial brick warehouse": dark red brick
// between heavy piers, tall iron windows under stone-topped arches, a bracketed iron cornice, the firm's grandfather still advertising nails on the side wall, a water tank on the roof, and whatever
// came off the last lorry stacked by the door. The name, the orange sign, the giant spanner, the doors and everything you can walk into are as they were. Nothing here is solid, and nothing sticks out
// further than a walker keeps from a wall.
import type { Part } from "../sim/scene.js";
import { WALL_H, WALL_T, type PlacedShop } from "../sim/shops.js";
export const BRICK = 0x7f3a2c, BRICK_D = 0x5f2a22, STONE = 0xb79a74, IRONG = 0x1f4a3b, IRON = 0x2a2e36, RUST = 0x5a3428;
type Box = (u: number, v: number, w: number, d: number, y0: number, h: number, color: number, o?: Partial<Part>) => void;
type Sign = (u: number, v: number, y: number, w: number, h: number, ry: number, text: string, board: string, ink: string, glow?: boolean) => void;
type Cyl = (u: number, v: number, y: number, r: number, t: number, color: number, o?: Partial<Part>) => void;
type Any = (shape: Part["shape"], u: number, v: number, y: number, w: number, h: number, d: number, color: number, o?: Partial<Part>) => void;
const N: Partial<Part> = { noInk: true }, rnd = (i: number, k = 0) => { const x = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return x - Math.floor(x); };

export function rivetWarehouse(s: PlacedShop, b: Box, sign: Sign, cyl: Cyl, any: Any) {
  const p = s.plan, H = p.shed!, R: Partial<Part> = { layer: "roof" }, RN: Partial<Part> = { layer: "roof", noInk: true }, O = -WALL_T, Y0 = p.yards![0].v, door = p.doors[0], a1 = p.cuts![0].u + WALL_T, up = (y: number, o: Partial<Part> = {}): Partial<Part> => (y >= WALL_H ? { ...R, ...o } : o);
  /** a block standing out from a wall: `side` f = the avenue (runs along u), l = the ring street (runs along v). `t`: its middle along the wall; `out`: how far it stands out */
  const on = (side: "f" | "l", t: number, w: number, y: number, h: number, out: number, color: number, o: Partial<Part> = {}, from = 0) => side === "f" ? b(t - w / 2, O - from - out, w, out, y, h, color, up(y, o)) : b(O - from - out, t - w / 2, out, w, y, h, color, up(y, o));
  /** a pier, floor to cornice: stone foot, brick, a stone cap (drawn in two, so a plan view can lift the roof off) */
  const pier = (side: "f" | "l", t: number, w = 0.62) => { on(side, t, w + 0.12, 0, 0.55, 0.24, STONE); on(side, t, w, 0.55, WALL_H - 0.55, 0.17, BRICK_D, { bold: true }); on(side, t, w, WALL_H, H - WALL_H - 0.62, 0.17, BRICK_D, { bold: true }); on(side, t, w + 0.14, H - 0.72, 0.16, 0.25, STONE); for (const y of [1.5, 2.6, 4.0, 5.0]) on(side, t + (y > 2 ? 0.08 : -0.1), 0.24, y, 0.08, 0.012, 0x45201a, N, 0.17); };
  /** a tall iron window: small panes, a stone sill, and a flat arch of three stones with a key in the middle */
  const win = (side: "f" | "l", t: number, w: number, y0: number, y1: number, lit: number) => {
    const y = (y0 + y1) / 2, glass = up(y0, { noInk: true, pat: lit ? 16 : 15, data: [rnd(t * 3, y0), 0, 0.1] as [number, number, number] });
    if (side === "f") any("box", t, O - 0.04, y, w, y1 - y0, 0.09, 0xffffff, glass); else any("box", O - 0.04, t, y, 0.09, y1 - y0, w, 0xffffff, glass);
    const cols = Math.max(2, Math.round(w / 0.62)), rows = Math.max(2, Math.round((y1 - y0) / 0.62)); for (let k = 0; k <= cols; k++) on(side, t - w / 2 + (w * k) / cols, k % cols ? 0.05 : 0.1, y0, y1 - y0, 0.05, IRON, N, 0.08); for (let k = 0; k <= rows; k++) on(side, t, w, y0 + ((y1 - y0) * k) / rows - 0.03, 0.055, 0.05, IRON, N, 0.08);
    on(side, t, w + 0.4, y0 - 0.2, 0.2, 0.27, STONE); const n = 5; for (let k = 0; k < n; k++) { const q = (k + 0.5) / n - 0.5, lift = 0.2 * (1 - 4 * q * q), kw = (w + 0.36) / n; if (side === "f") any("box", t + q * (w + 0.36), O - 0.09, y1 + 0.13 + lift, kw + 0.03, 0.34, 0.18, k === 2 ? 0xcbb18a : STONE, up(y1, { rz: q * 0.85 })); else any("box", O - 0.09, t + q * (w + 0.36), y1 + 0.13 + lift, 0.18, 0.34, kw + 0.03, k === 2 ? 0xcbb18a : STONE, up(y1, { rx: -q * 0.85 })); }
  };
  // ---- the avenue
  const d0 = door.at - door.w / 2, d1 = door.at + door.w / 2; for (const u of [0.15, 4.45, d0 - 0.75, d1 + 0.75, a1 - 0.35]) pier("f", u);
  for (const [u, w] of [[2.3, 2.7], [6.35, 2.3], [15.85, 3.3]] as const) win("f", u, w, 3.75, 5.0, u > 6 && u < 7 ? 0 : 1);
  // the cornice: iron, painted green so often the ends of the brackets have gone round, and one gold line along it
  const cornice = (side: "f" | "l", t0: number, t1: number) => { const m = (t0 + t1) / 2, w = t1 - t0; on(side, m, w, H - 0.5, 0.2, 0.26, IRONG, { bold: true }); on(side, m, w + 0.16, H - 0.3, 0.3, 0.44, IRONG, { bold: true }); on(side, m, w + 0.18, H - 0.1, 0.05, 0.02, 0xc9973a, N, 0.44); for (let k = 0, n = Math.round(w / 0.86); k <= n; k++) on(side, t0 + 0.12 + ((w - 0.24) * k) / n, 0.15, H - 0.78, 0.48, 0.3, IRONG, N); };
  cornice("f", O - 0.05, d0 - 1.15); cornice("f", d1 + 1.15, a1 + 0.1); cornice("l", O, Y0 + 0.2);
  // ---- the ring street: the same bays, a dead firm's advertisement, and the manager's own way out
  const trade = p.doors[1]; for (const v of [0.1, 4.3, 8.5, 12.7, trade.at - trade.w / 2 - 0.62, trade.at + trade.w / 2 + 0.62, Y0 - 0.1]) pier("l", v);
  for (const [v, lit] of [[2.2, 1], [6.4, 0], [10.6, 1]] as const) win("l", v, 2.6, 1.9, 4.5, lit); win("l", 15.7, 2.6, 3.6, 4.6, 1);
  sign(O - 0.02, 15.8, 2.35, 4.6, 0.62, Math.PI / 2, "GRIMSHAW & SONS", "#6d3226", "#c4a483"); sign(O - 0.02, 15.8, 1.75, 4.6, 0.42, Math.PI / 2, "NAILS. SINCE 1893.", "#6d3226", "#a98a6c");
  { const v = 23.6, y = 3.35; any("art", O - 0.03, v, y + 1.25, 1.35, 2.35, 0.02, 0xffffff, { ...R, mat: "sign", art: "doorLow", ry: Math.PI / 2 } as Partial<Part>); // up to the office: a landing, rails, a ladder down
    any("box", O - 0.62, v - 0.3, y, 1.24, 0.09, 2.9, RUST, { ...R, bold: true }); for (let k = 0; k <= 8; k++) any("box", O - 1.2, v - 1.7 + k * 0.35, y + 0.52, 0.04, 0.95, 0.04, RUST, RN); for (const h of [0.5, 1.0]) { any("box", O - 1.2, v - 0.3, y + h, 0.05, 0.05, 2.9, RUST, R); for (const e of [-1.72, 1.12]) any("box", O - 0.62, v + e, y + h, 1.2, 0.05, 0.05, RUST, RN); }
    for (const e of [0, 0.42]) any("box", O - 0.98, v - 1.95 - e, 2.35, 0.05, 2.5, 0.05, RUST, e ? N : {}); for (let k = 0; k < 7; k++) any("box", O - 0.98, v - 2.16, 1.3 + k * 0.33, 0.04, 0.04, 0.42, RUST, N); for (const e of [-1.5, 0.9]) any("box", O - 0.5, v + e, y - 0.42, 0.06, 1.05, 0.06, RUST, { ...N, rz: -0.95 }); }
  // ---- pipes down the brick, a lamp over the way in, an old bell box, air bricks
  for (const [side, t] of [["f", 4.95], ["l", 12.2], ["l", 8.95]] as const) { on(side, t, 0.12, 0.2, WALL_H - 0.2, 0.13, 0x4a4f55); on(side, t, 0.12, WALL_H, H - WALL_H - 0.8, 0.13, 0x4a4f55); for (const y of [0.9, 2.4, 4.4]) on(side, t, 0.2, y, 0.07, 0.16, IRON, N); on(side, t, 0.3, H - 0.98, 0.26, 0.24, 0x4a4f55); }
  for (const u of [d0 - 0.75, d1 + 0.75]) { any("box", u, O - 0.42, 3.05, 0.05, 0.05, 0.5, IRONG, N); any("cone", u, O - 0.66, 3.02, 0.36, 0.2, 0.36, IRONG, {}); any("ball", u, O - 0.66, 2.88, 0.18, 0.18, 0.18, 0xffe2a0, { noInk: true, glow: true }); }
  // ---- on the roof: the water tank on its legs, a stub of chimney, three extractors
  { const u = 4.6, v = 18.6, y = H + 0.16; for (const a of [-0.8, 0.8]) for (const c of [-0.8, 0.8]) b(u + a - 0.07, v + c - 0.07, 0.14, 0.14, y, 1.5, 0x4a2f22, R); for (const c of [-0.8, 0.8]) any("box", u, v + c, y + 0.75, 2.0, 0.08, 0.08, 0x4a2f22, { ...RN, rz: 0.7 }); any("cyl", u, v, y + 2.55, 2.2, 2.1, 2.2, 0x7a4c30, { ...R, bold: true }); for (const h of [1.8, 2.6, 3.3]) any("cyl", u, v, y + h, 2.26, 0.07, 2.26, IRON, RN); any("cone", u, v, y + 3.95, 2.5, 0.75, 2.5, 0x3a3f48, { ...R, bold: true }); }
  b(17.4, 12.4, 1.1, 0.9, H + 0.1, 2.1, BRICK, { ...R, bold: true }); b(17.3, 12.3, 1.3, 1.1, H + 2.2, 0.2, STONE, R); for (const k of [0, 1]) cyl(17.72 + k * 0.45, 12.85, H + 2.65, 0.3, 0.5, 0xa8553a, R);
  for (const [u, v] of [[9.3, 5.4], [13.4, 15.4], [2.6, 8.4]] as const) { cyl(u, v, H + 0.6, 0.6, 0.9, 0x8d949c, R); any("cone", u, v, H + 1.25, 1.0, 0.4, 1.0, 0x6a717a, R); }
  // ---- by the door, against the wall: cement on a pallet, buckets nobody ordered, a broom rack, a board with a boast on it
  for (const du of [0, 0.55]) b(1.0 + du * 1.1, O - 0.62, 0.5, 0.5, 0, 0.12, 0xa8733f, N); for (let k = 0; k < 6; k++) any("box", 1.25 + (k % 2) * 0.62, O - 0.38, 0.22 + Math.floor(k / 2) * 0.17, 0.6, 0.17, 0.42, [0xc9b48c, 0xbfa87e, 0xd2bf98][k % 3], { ry: (rnd(k) - 0.5) * 0.12, noInk: k > 3 });
  for (let k = 0; k < 5; k++) any("cyl", 6.0 + (k < 4 ? 0 : 0.42), O - 0.34, 0.16 + (k < 4 ? k * 0.12 : 0), 0.34, 0.3, 0.34, k % 2 ? 0xc8581f : 0xe8b23a, { noInk: k > 0 && k < 3 }); for (let k = 0; k < 4; k++) { any("box", 14.7 + k * 0.17, O - 0.2, 0.86, 0.035, 1.5, 0.035, 0xb5733a, { ...N, rx: 0.12 }); any("box", 14.7 + k * 0.17, O - 0.3, 0.18, 0.13, 0.3, 0.1, [0xe8b23a, 0xc8261e, 0x2f8f4e, 0xe8b23a][k], {}); }
  sign(16.7, O - 0.36, 0.62, 0.86, 0.9, 0, "BUCKETS!", "#23302b", "#f2e2b8"); any("box", 16.7, O - 0.31, 0.6, 0.96, 1.06, 0.05, 0x5e3b2a, {});
}
