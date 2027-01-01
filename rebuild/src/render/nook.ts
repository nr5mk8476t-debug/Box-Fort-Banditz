// RB38: THE SMALL BUSINESSES, drawn (their plans are sim/shops7.ts). One kit for all of them: an old timber shopfront (a painted board, a window with things in it, a door folded back, an awning), plaster over a dado,
// a pressed ceiling with two warm lamps, a glass counter, crowded shelves. A shop is its colours, its window, its sign over the pavement and a few things of its own. Nothing here is solid; only the outlined things can be taken.
import { LOOKS43, dress43, fixture43, mine43 } from "./nook43.js"; import { back39, counter39, room39 } from "./nook39.js"; import type { Part } from "../sim/scene.js";
import { WALL_H, WALL_T, type Fixture, type PlacedShop } from "../sim/shops.js";
import { NOOK, WASHERS } from "../sim/shops7.js";
import { nookFun } from "./nookfun.js";
import { fixture8, dress8, LOOKS8 } from "./nook8.js";
import { hash3 } from "./geo.js";
import type { Tools } from "./stock.js";

const N: Partial<Part> = { noInk: true }, G: Partial<Part> = { noInk: true, glow: true }, UP: Partial<Part> = { layer: "loft", noInk: true };
const BLACK = 0x1d1c22, STEEL = 0x8a8f98, PALE = 0xc4c8cf, GOLD = 0xe8b23a, CREAM = 0xf4e6c4, RED = 0xc8351f, WOOD = 0x8a5a34, DARKW = 0x5a3a24, CARD = 0xc48f55, LAMP = 0xffe2a0, BLUE = 0x2f6a86, WHITE = 0xe9ecef;
/** what makes each one itself: the front's paint and its trim, the plaster and the dado under it, the ceiling, the awning's two stripes */
export interface Look { front: number; trim: number; wall: number; dado: number; ceil: number; awning: [number, number]; small: string }
export const LOOKS: Record<string, Look> = { ...LOOKS8, ...LOOKS43,
  pawn: { front: 0x1f4a3a, trim: 0xc9973a, wall: 0x9a7b4f, dado: 0x4a3020, ceil: 0x7d6a50, awning: [0x1f5a45, 0xd9c08a], small: "WE BUY ANYTHING" },
  reel: { front: 0x2b4a86, trim: 0xf2bd2c, wall: 0x7a6aa0, dado: 0x2c3a63, ceil: 0x5a5478, awning: [0x2b4a86, 0xf2bd2c], small: "NEW IN: OLD ONES" },
  grind: { front: 0x1f4a3a, trim: 0xc9973a, wall: 0x9a4f3a, dado: 0x3a2a20, ceil: 0x7d6a50, awning: [0xe6d6b0, 0x1f5a45], small: "HOT. MOSTLY" },
  battery: { front: 0xb8602c, trim: 0x2c4a5a, wall: 0x6f8f8c, dado: 0x3a3f4a, ceil: 0x8a8f94, awning: [0x3a4a5a, 0xd98a4a], small: "FIXED OR WORSE" },
  cheap: { front: 0xa8322a, trim: 0xf2bd2c, wall: 0xb98a4f, dado: 0x7a2a26, ceil: 0x9a8a78, awning: [0xc8351f, 0xf2bd2c], small: "WAS $2. NOW $2" },
  suds: { front: 0x2f6a86, trim: 0xf4e6c4, wall: 0x8fb8b8, dado: 0x3f7f92, ceil: 0x9fb5b2, awning: [0x2f6a86, 0xf0e2c0], small: "OPEN (PROBABLY)" },
};
export type Sign = (u: number, v: number, y: number, w: number, h: number, ry: number, text: string, board: string, ink: string, glow?: boolean) => void;
export type Add = (shape: "ball" | "cyl" | "hex" | "box" | "cone" | "blob", u: number, v: number, y: number, w: number, h: number, d: number, color: number, o?: Partial<Part>) => void;
const cylBox = (t: Tools, u: number, v: number, y: number, d: number, h: number, c: number, o = N) => t.round(u, v, y + h / 2, d, h, c, "y", o, true);

/** something somebody pawned, on a shelf or in a window: about 0.3 m of it, standing on `y` */
function pledge(t: Tools, k: number, u: number, v: number, y: number) {
  switch (k % 9) {
    case 0: t.box(u - 0.15, v - 0.07, 0.3, 0.14, y, 0.2, WOOD, N); t.box(u - 0.12, v - 0.08, 0.13, 0.16, y + 0.05, 0.11, 0xd9b48a, N); t.box(u + 0.05, v - 0.08, 0.05, 0.16, y + 0.1, 0.05, BLACK, N); break; // a wireless
    case 1: t.box(u - 0.09, v - 0.06, 0.18, 0.12, y, 0.3, DARKW, N); t.box(u - 0.06, v - 0.07, 0.12, 0.14, y + 0.15, 0.12, CREAM, N); t.box(u - 0.11, v - 0.07, 0.22, 0.14, y + 0.29, 0.04, DARKW, N); break; // a mantel clock
    case 2: cylBox(t, u, v, y, 0.12, 0.05, GOLD); cylBox(t, u, v, y + 0.05, 0.05, 0.1, GOLD); cylBox(t, u, v, y + 0.15, 0.17, 0.14, GOLD); break; // a cup
    case 3: t.box(u - 0.1, v - 0.05, 0.2, 0.1, y, 0.13, BLACK, N); t.round(u, v - 0.07, y + 0.07, 0.09, 0.08, STEEL, "v", N, true); t.box(u - 0.03, v - 0.04, 0.06, 0.08, y + 0.13, 0.03, PALE, N); break; // a camera
    case 4: cylBox(t, u, v, y, 0.14, 0.2, 0x3f6d94); cylBox(t, u, v, y + 0.2, 0.08, 0.08, 0x3f6d94); break; // a vase
    case 5: t.box(u - 0.14, v - 0.09, 0.28, 0.18, y, 0.05, 0x7a2f28, N); t.box(u - 0.12, v - 0.08, 0.24, 0.16, y + 0.05, 0.05, 0x2f5a45, N); t.box(u - 0.1, v - 0.08, 0.2, 0.16, y + 0.1, 0.04, GOLD, N); break; // books
    case 6: cylBox(t, u, v, y, 0.2, 0.03, BLACK); cylBox(t, u, v, y + 0.03, 0.04, 0.2, GOLD); t.round(u, v, y + 0.28, 0.24, 0.14, 0x2f7a5a, "y", N, true); break; // a banker's lamp
    case 7: t.box(u - 0.17, v - 0.05, 0.34, 0.1, y, 0.24, 0x6e4a30, N); t.box(u - 0.14, v - 0.06, 0.28, 0.12, y + 0.03, 0.18, [0x7fa3a8, 0xb8602c, 0x7f9a4c][k % 3], N); break; // a picture of somewhere
    default: t.box(u - 0.13, v - 0.08, 0.26, 0.16, y, 0.16, CARD, N); t.box(u - 0.04, v - 0.09, 0.08, 0.18, y, 0.165, CREAM, N);
  }
}
/** The fixtures only small shops have, and their own counters and shelves. True if it drew it (else render/stock.ts does) */
export function nookFixture(t: Tools, s: PlacedShop, f: Fixture, n: number): boolean {
  if (mine43(s.plan.id)) return fixture43(t, s, f, n);
  if (LOOKS8[s.plan.id]) return fixture8(t, s, f, n);
  if (counter39(t, s, f)) return true;
  const p = s.plan, rnd = (k: number) => hash3(f.u * 3.1 + k, f.v * 1.7, n, k), taken = [...p.loot, p.centre];
  if (f.kind === "case") { // a glass counter: a dark timber base, a glass front with shelves behind it, brass along the edges
    t.box(f.u, f.v, f.w, f.d, 0, 0.42, DARKW); t.box(f.u + 0.04, f.v + 0.04, f.w - 0.08, f.d - 0.08, 0.42, f.h - 0.46, 0x2c3a40, N); t.box(f.u, f.v, f.w, f.d, f.h - 0.05, 0.05, WOOD);
    for (let a = 0; a <= f.w; a += f.w / 4) for (const v of [f.v, f.v + f.d - 0.03]) t.box(Math.min(f.u + f.w - 0.03, f.u + a), v, 0.03, 0.03, 0.42, f.h - 0.46, GOLD, N);
    for (let a = 0.25, k = 0; a < f.w - 0.1; a += 0.24, k++) { t.box(f.u + a - 0.07, f.v - 0.012, 0.14, 0.012, 0.52 + (k % 2) * 0.2, 0.1, [0x7a1f3a, CREAM, 0x3f6d94][k % 3], N); t.box(f.u + a - 0.025, f.v - 0.02, 0.05, 0.012, 0.54 + (k % 2) * 0.2, 0.05, k % 4 === 1 ? 0xcfeaf5 : GOLD, N); }
    const tu = f.u + 0.25; t.box(tu, f.v + 0.12, 0.46, 0.42, f.h, 0.22, 0x7a5a2c); t.box(tu + 0.04, f.v + 0.3, 0.38, 0.2, f.h + 0.22, 0.2, GOLD, N); t.box(tu + 0.1, f.v + 0.52, 0.26, 0.02, f.h + 0.44, 0.1, CREAM, N); for (let k = 0; k < 6; k++) t.box(tu + 0.07 + (k % 3) * 0.12, f.v + 0.09 - 0.012, 0.07, 0.03, f.h + 0.05 + Math.floor(k / 3) * 0.08, 0.05, CREAM, N); // an old brass till
    return true;
  }
  if (f.kind === "shelf" && f.label === "PLEDGES") { // plain boards on brackets, crammed
    const along = f.w >= f.d, len = along ? f.w : f.d; if (along) t.box(f.u, f.v + f.d - 0.05, f.w, 0.05, 0, f.h, DARKW, N); else t.box(f.u + f.w - 0.05, f.v, 0.05, f.d, 0, f.h, DARKW, N);
    for (const y of [0.53, 0.955, 1.45, 1.95]) { if (y > f.h - 0.1) continue; t.box(f.u, f.v, f.w, f.d, y, 0.04, WOOD); for (let a = 0.2, k = 0; a < len - 0.1; a += 0.36, k++) { const u = along ? f.u + a : f.u + f.w * 0.5, v = along ? f.v + f.d * 0.45 : f.v + a; if (rnd(k + y * 9) < 0.08 || taken.some((l) => Math.abs((l.y ?? 0) - y - 0.04) < 0.2 && Math.hypot(l.u - u, l.v - v) < 0.36)) continue; pledge(t, Math.floor(rnd(k * 3 + y * 7) * 27), u, v, y + 0.04); } } return true;
  }
  if (f.kind === "shelf" && f.label === "VIDEOS") { // tapes, spine out on the tall ones, faces up on the low ones; a gap round anything you can take
    const along = f.w >= f.d, len = along ? f.w : f.d, deep = along ? f.d : f.w; t.box(f.u, f.v, f.w, f.d, 0, 0.1, DARKW, N); if (along) t.box(f.u, f.v + f.d / 2 - 0.02, f.w, 0.04, 0.1, f.h - 0.1, 0x2b4a86); else t.box(f.u + (f.u < 1 ? 0 : f.w / 2 - 0.02), f.v + 0.01, f.u < 1 ? 0.06 : 0.04, f.d - 0.02, 0.1, f.h - 0.11, 0x2b4a86);
    const cols = [0xc8351f, BLACK, 0x3f6d94, GOLD, 0x7a4a6e, CREAM, 0x2f7a5a, 0xb8602c];
    for (const y of [0.12, 0.53, 0.955, 1.45, 1.8]) { if (y > f.h - 0.3) continue; t.box(f.u, f.v, f.w, f.d, y, 0.03, WOOD, N);
      for (let a = 0.08, k = 0; a < len - 0.3; k++) { const n = 2 + Math.floor(rnd(k + y * 7) * 4), w = n * 0.055, mid = a + w / 2; if (!taken.some((l) => Math.abs((l.y ?? 0) - y - 0.04) < 0.2 && Math.abs((along ? l.u - f.u : l.v - f.v) - mid) < 0.24 + w / 2)) { const c = cols[Math.floor(rnd(k * 5 + y * 3) * 8)], h = 0.2 + (k % 3) * 0.02; if (along) t.box(f.u + a, f.v + 0.06, w, deep - 0.12, y + 0.03, h, c, N); else t.box(f.u + 0.06, f.v + a, deep - 0.12, w, y + 0.03, h, c, N); if (k % 2) { if (along) t.box(f.u + a - 0.002, f.v + 0.05, w + 0.004, deep - 0.1, y + 0.1, 0.05, cols[(k + 3) % 8], N); else t.box(f.u + 0.05, f.v + a - 0.002, deep - 0.1, w + 0.004, y + 0.1, 0.05, cols[(k + 3) % 8], N); } } a += w + 0.05; } } return true;
  }
  if (f.kind === "shelf" && (f.label === "THINGS" || f.label === "CUPS" || f.label === "MACHINES")) { // boards: a bright jumble, stacks of cups, or grey boxes with a slot
    const along = f.w >= f.d, len = along ? f.w : f.d, cup = f.label === "CUPS", vcr = f.label === "MACHINES"; if (along) t.box(f.u, f.v + f.d / 2 - 0.015, f.w, 0.03, 0, f.h, cup ? DARKW : 0x8a8f98, N); else t.box(f.u + (f.u < 1 ? 0 : f.w - 0.06), f.v + 0.01, 0.05, f.d - 0.02, 0, f.h - 0.01, cup ? DARKW : 0x8a8f98, N);
    const cols = [0xe8792a, 0x2f7a5a, 0xf2bd2c, 0xc8351f, 0x3f6d94, 0xd86a94, 0x7fbfae];
    for (const y of [0.12, 0.53, 0.955, 1.45, 1.8]) { if (y > f.h - 0.25) continue; t.box(f.u, f.v, f.w, f.d, y, 0.035, cup ? WOOD : 0xb9b2a4, y > 0.9 && y < 1 ? {} : N); if (!cup && !vcr) { if (along) t.box(f.u, f.v - 0.01, f.w, 0.01, y - 0.02, 0.06, 0xf2bd2c, N); else t.box(f.u < 1 ? f.u + f.w : f.u - 0.01, f.v, 0.01, f.d, y - 0.02, 0.06, 0xf2bd2c, N); }
      const step = vcr ? 0.5 : cup ? 0.2 : 0.27; for (let a = step / 2 + 0.03, k = 0; a < len - 0.08; a += step, k++) { const u = along ? f.u + a : f.u + f.w / 2, v = along ? f.v + f.d * 0.42 : f.v + a, r = rnd(k * 3 + y * 11); if (r < 0.08 || taken.some((l) => Math.abs((l.y ?? 0) - y - 0.04) < 0.2 && Math.hypot(l.u - u, l.v - v) < 0.32)) continue; const c = cols[Math.floor(r * 91) % 7], b = y + 0.035;
        if (vcr) { t.box(u - 0.2, v - 0.13, 0.4, 0.26, b, 0.1, k % 2 ? BLACK : 0x6f747c, N); t.box(u - 0.14, v - 0.14, 0.18, 0.01, b + 0.05, 0.03, 0x4a4f58, N); t.box(u + 0.1, v - 0.14, 0.06, 0.01, b + 0.04, 0.03, 0x7dff5a, G); }
        else if (cup) { const n = 1 + (k % 3); for (let j = 0; j < n; j++) cylBox(t, u, v, b + j * 0.085, 0.12, 0.075, [CREAM, 0x1f5a45, 0xb8602c][(k + j) % 3]); }
        else if (k % 4 === 0) { cylBox(t, u, v, b, 0.18, 0.1, c); cylBox(t, u, v, b + 0.1, 0.1, 0.12, cols[(k + 2) % 7]); } else if (k % 4 === 1) t.box(u - 0.1, v - 0.09, 0.2, 0.18, b, 0.14 + r * 0.14, c, N); else if (k % 4 === 2) { cylBox(t, u, v, b, 0.15, 0.24, c); cylBox(t, u, v, b + 0.24, 0.08, 0.04, CREAM); } else { t.box(u - 0.11, v - 0.1, 0.22, 0.2, b, 0.1, c, N); t.box(u - 0.09, v - 0.08, 0.18, 0.16, b + 0.1, 0.09, cols[(k + 4) % 7], N); } } } return true;
  }
  if (f.kind === "table") { // the folding table: a pale top on steel legs, and what somebody has folded
    for (const [a, b] of [[0.06, 0.06], [f.w - 0.12, 0.06], [0.06, f.d - 0.12], [f.w - 0.12, f.d - 0.12]]) t.box(f.u + a, f.v + b, 0.06, 0.06, 0, f.h - 0.05, STEEL, N); t.box(f.u, f.v, f.w, f.d, f.h - 0.06, 0.06, WHITE);
    const col = [0x7a4a6e, 0x3f7f92, CREAM, 0xb8602c]; for (let a = 0.3, k = 0; a < f.w - 0.2; a += 0.42, k++) { const u = f.u + a, v = f.v + 0.28 + (k % 2) * 0.4; if (taken.some((l) => Math.hypot(l.u - u, l.v - v) < 0.42)) continue; for (let j = 0; j < 2 + (k % 3); j++) t.box(u - 0.15, v - 0.12, 0.3, 0.24, f.h + j * 0.055, 0.05, col[(k + j) % 4], N); } return true;
  }
  if (f.kind !== "inst") return false;
  if (f.style === NOOK.bed) { // the window: a boxed-in bed under a cloth, everything they couldn't sell on it
    t.box(f.u, f.v, f.w, f.d, 0, f.h, DARKW); t.box(f.u + 0.03, f.v + 0.03, f.w - 0.06, f.d - 0.02, f.h, 0.02, 0x7a1f2b, N);
    for (let a = 0.22, k = 0; a < f.w - 0.1; a += 0.33, k++) { pledge(t, Math.floor(rnd(k) * 27), f.u + a, f.v + 0.2 + (k % 2) * 0.26, f.h + 0.02); t.box(f.u + a - 0.05, f.v + 0.03, 0.1, 0.01, f.h + 0.02, 0.07, CREAM, N); } return true;
  }
  if (f.style === NOOK.washer) { const k = Math.round((f.u - WASHERS.u) / WASHERS.pitch); if ((WASHERS.open as readonly number[]).includes(k)) return true; // (one you can open is drawn with the bins: render/rummage.ts)
    t.box(f.u, f.v, f.w, f.d, 0, f.h, WHITE); t.box(f.u + 0.03, f.v - 0.012, f.w - 0.06, 0.014, f.h - 0.2, 0.15, BLUE, N); t.round(f.u + f.w / 2, f.v - 0.015, 0.47, 0.5, 0.05, STEEL, "v", N, false); t.round(f.u + f.w / 2, f.v - 0.03, 0.47, 0.38, 0.05, 0x2c4a5a, "v", N, false);
    t.box(f.u + 0.2, f.v - 0.07, 0.38, 0.012, 0.36, 0.24, CREAM, N); t.box(f.u + 0.25, f.v - 0.078, 0.28, 0.012, 0.5, 0.035, RED, N); t.box(f.u + 0.25, f.v - 0.078, 0.2, 0.012, 0.42, 0.03, BLACK, N); return true; }
  if (f.style === NOOK.dryer) { t.box(f.u, f.v + 0.01, f.w, f.d - 0.02, 0, f.h, 0xd5dde0); for (const y of [0.52, 1.42]) { t.round(f.u + f.w + 0.012, f.v + f.d / 2, y, 0.56, 0.05, STEEL, "u", N, false); t.round(f.u + f.w + 0.03, f.v + f.d / 2, y, 0.44, 0.05, y > 1 && n % 2 ? 0xe8a24a : 0x2c4a5a, "u", N, false); t.box(f.u + f.w, f.v + 0.1, 0.014, f.d - 0.2, y + 0.33, 0.08, BLUE, N); } return true; }
  if (f.style === NOOK.chair) { t.box(f.u + 0.04, f.v + 0.08, f.w - 0.08, f.d - 0.1, f.h - 0.05, 0.06, [0xe8792a, 0x3f7f92, 0xe8792a][n % 3]); t.box(f.u + 0.04, f.v + 0.02, f.w - 0.08, 0.06, f.h, 0.42, [0xe8792a, 0x3f7f92, 0xe8792a][n % 3]); for (const [a, b] of [[0.08, 0.1], [f.w - 0.12, 0.1], [0.08, f.d - 0.1], [f.w - 0.12, f.d - 0.1]]) t.box(f.u + a, f.v + b, 0.04, 0.04, 0, f.h - 0.05, STEEL, N); return true; }
  if (f.style === NOOK.tv) { t.box(f.u, f.v, f.w, f.d, 0, 0.5, DARKW); t.box(f.u + 0.03, f.v + 0.04, f.w - 0.06, f.d - 0.06, 0.5, 0.5, 0x3a332e); t.box(f.u + 0.09, f.v + 0.025, f.w - 0.28, 0.02, 0.57, 0.36, 0x9fd4c8, G); for (const y of [0.62, 0.72, 0.82]) t.box(f.u + f.w - 0.15, f.v + 0.022, 0.05, 0.02, y, 0.04, CREAM, N); t.box(f.u + 0.3, f.v + 0.3, 0.02, 0.02, 1.0, 0.35, STEEL, N); return true; }
  if (f.style === NOOK.espresso) { // the machine: a brass boiler with an eagle's worth of pipe, on its own cabinet
    t.box(f.u, f.v, f.w, f.d, 0, 0.92, DARKW); t.box(f.u - 0.03, f.v - 0.03, f.w + 0.06, f.d + 0.03, 0.92, 0.05, 0xd9d2c4); t.box(f.u + 0.2, f.v + 0.08, f.w - 0.4, 0.4, 0.97, 0.12, STEEL); t.round(f.u + f.w / 2, f.v + 0.28, 1.36, 0.42, f.w - 0.5, 0xc98a3a, "u", {}, false); t.box(f.u + 0.3, f.v + 0.1, 0.06, 0.34, 1.05, 0.3, GOLD, N); t.box(f.u + f.w - 0.36, f.v + 0.1, 0.06, 0.34, 1.05, 0.3, GOLD, N);
    for (const a of [0.45, 0.75, 1.05]) { cylBox(t, f.u + a, f.v + 0.08, 1.12, 0.1, 0.06, STEEL); t.box(f.u + a - 0.02, f.v - 0.08, 0.04, 0.16, 1.13, 0.03, BLACK, N); cylBox(t, f.u + a, f.v + 0.08, 0.99, 0.08, 0.07, CREAM); } cylBox(t, f.u + f.w / 2, f.v + 0.28, 1.57, 0.12, 0.12, GOLD); return true; }
  if (f.style === NOOK.cafe) { // a little round table, two chairs drawn up under it (the chairs aren't in your way: they are drawn inside its footprint)
    const u = f.u + f.w / 2, v = f.v + f.d / 2; cylBox(t, u, v, 0, 0.42, 0.04, BLACK); cylBox(t, u, v, 0.04, 0.07, 0.68, BLACK); t.round(u, v, 0.75, 0.8, 0.06, 0xb5733a, "y", {}, false); cylBox(t, u + 0.2, v - 0.16, 0.78, 0.13, 0.015, CREAM); t.box(u - 0.28, v + 0.1, 0.1, 0.07, 0.78, 0.11, 0x1f4a3a, N); return true; }
  if (f.style === NOOK.bin) { // a clearance bin: a wire basket heaped with one of everything
    for (const [a, b] of [[0, 0], [f.w - 0.05, 0], [0, f.d - 0.05], [f.w - 0.05, f.d - 0.05]]) t.box(f.u + a, f.v + b, 0.05, 0.05, 0, f.h, 0x8a2a24); t.box(f.u + 0.02, f.v + 0.02, f.w - 0.04, f.d - 0.04, 0.3, f.h - 0.36, 0xd9a03a); t.box(f.u, f.v, f.w, f.d, f.h - 0.08, 0.07, 0xc8351f, N);
    const cols = [0xe8792a, 0x2f7a5a, 0xf2bd2c, 0x3f6d94, 0xd86a94]; for (let k = 0; k < 9; k++) { const u = f.u + 0.16 + (k % 3) * 0.29, v = f.v + 0.16 + Math.floor(k / 3) * 0.29; if (taken.some((l) => Math.hypot(l.u - u, l.v - v) < 0.2)) continue; if (k % 2) t.box(u - 0.09, v - 0.08, 0.2, 0.17, f.h - 0.03, 0.08 + rnd(k) * 0.1, cols[k % 5], N); else t.round(u, v, f.h + 0.04, 0.2, 0.14, cols[k % 5], "y", N, true); } return true; }
  if (f.style === NOOK.pcs) { // two beige computers back to back on a low table, one of them having a bad day
    t.box(f.u, f.v, f.w, f.d, f.h - 0.06, 0.06, 0x9a938a); for (const [a, b] of [[0.04, 0.04], [f.w - 0.1, 0.04], [0.04, f.d - 0.1], [f.w - 0.1, f.d - 0.1]]) t.box(f.u + a, f.v + b, 0.06, 0.06, 0, f.h - 0.06, STEEL, N);
    const c = 0xcfc3a4; t.box(f.u + 0.62, f.v + 0.14, 0.58, 0.44, f.h, 0.12, c); t.box(f.u + 0.7, f.v + 0.17, 0.42, 0.38, f.h + 0.12, 0.36, c); t.box(f.u + 0.75, f.v + 0.155, 0.32, 0.02, f.h + 0.18, 0.25, 0x2f5fc0, G); for (const y of [0.24, 0.3, 0.36]) t.box(f.u + 0.78, f.v + 0.15, 0.2, 0.01, f.h + y, 0.015, WHITE, G); t.box(f.u + 0.06, f.v + 0.1, 0.18, 0.44, f.h, 0.44, c); t.box(f.u + 0.09, f.v + 0.09, 0.12, 0.012, f.h + 0.3, 0.03, BLACK, N); return true; }
  return false;
}
/** (RB43) each shop's own awning (Blake: "avoid repeated identical awnings throughout an entire street"), most of them well out over the pavement: nothing of it solid, nothing lower than 1.95 m */
const AWNING: Record<string, "stripe" | "scallop" | "solid" | "posh" | "round" | "arms" | "iron" | "panes" | "worn" | "none"> = { pawn: "scallop", suds: "stripe", reel: "round", grind: "arms", battery: "panes", cheap: "worn", sole: "solid", stan: "worn", snip: "stripe", flash: "panes", tock: "iron", crust: "posh", backdoor: "none", odds: "scallop" };
/** THE OLD TIMBER SHOPFRONT, outside: posts, panels under the glass, the board with the name, an awning; round the corner too if the shop has a side window. Returns the plane it stands on and how far along it runs */
export function shopFront(t: Tools, s: PlacedShop, sign: Sign, add: Add): { O: number; a0: number; a1: number } {
  const p = s.plan, L = LOOKS[p.id], T = WALL_T, W = p.W, door = p.doors[0], win = (p.windows ?? []).filter((w) => !w.side), sideWin = (p.windows ?? []).filter((w) => w.side), d0 = door.at - door.w / 2, d1 = door.at + door.w / 2;
  // ---- outside: the timber front, standing a hand's breadth off the wall
  const O = -T - 0.1, F: Partial<Part> = {}; const post = (u: number) => { t.box(u - 0.14, O - 0.06, 0.28, 0.16, 0, 3.0, L.front); t.box(u - 0.18, O - 0.1, 0.36, 0.2, 0, 0.32, L.front, N); t.box(u - 0.17, O - 0.1, 0.34, 0.2, 2.62, 0.1, L.trim, N); };
  const a0 = -T + 0.1, a1 = W + T - 0.1; post(a1 - 0.1); if (p.corner) { post(d1 + 0.16); } else { post(a0 + 0.1); post(d0 - 0.16); if (d1 + 0.5 < a1) post(d1 + 0.16); }
  for (const w of win) { const w0 = w.at - w.w / 2, w1 = w.at + w.w / 2; t.box(w0 - 0.04, O, w1 - w0 + 0.08, 0.1, 0.05, w.sill - 0.05, L.front, F); for (let a = w0 + 0.1; a < w1 - 0.4; a += (w.w - 0.1) / Math.max(2, Math.round(w.w / 1.1))) t.box(a, O - 0.02, (w.w - 0.1) / Math.max(2, Math.round(w.w / 1.1)) - 0.12, 0.02, 0.15, w.sill - 0.26, L.trim, N);
    t.box(w0 - 0.06, O - 0.06, w1 - w0 + 0.12, 0.2, w.sill - 0.02, 0.07, L.trim); const n = Math.max(2, Math.round(w.w / 1.3)); for (let k = 0; k <= n; k++) t.box(w0 + (w.w * k) / n - 0.025, O + 0.02, 0.05, 0.05, w.sill, w.head - w.sill, L.front, N); t.box(w0, O + 0.02, w.w, 0.05, w.head - 0.42, 0.045, L.front, N); }
  // the door, folded back against the wall inside; a step; the board over it all, its cornice, the name
  if (!p.corner) {t.box(d0 - 0.02, 0.05, 0.06, door.w * 0.5, 0.02, 2.24, L.front); t.box(d0 + 0.042, 0.14, 0.01, door.w * 0.5 - 0.2, 1.0, 1.0, 0x9fc4c0, N); t.box(d0 - 0.05, O - 0.12, door.w + 0.1, 0.45, 0, 0.012, 0x9a938a, N); }
  t.box(a0, O - 0.08, a1 - a0, 0.2, 2.7, 0.62, L.front, { bold: true }); t.box(a0 - 0.08, O - 0.2, a1 - a0 + 0.16, 0.34, 3.3, 0.12, L.front, { bold: true }); t.box(a0 - 0.08, O - 0.215, a1 - a0 + 0.16, 0.02, 3.32, 0.05, L.trim, N);
  const nameW = Math.min(a1 - a0 - 0.5, 0.6 + p.name.length * 0.4); sign((a0 + a1) / 2, O - 0.1, 3.0, nameW, 0.5, 0, p.name, p.sign!.board, p.sign!.ink, true);
  // the awning over the window: stripes, a scalloped edge
  const kind = AWNING[p.id] ?? "stripe"; for (const w of win) { const w0 = w.at - w.w / 2 - 0.1, wide = w.w + 0.2, A = L.awning, mid = w0 + wide / 2, slab = (dv: number, y: number, h: number, d: number, c: number, r = 0, o: Partial<Part> = {}) => add("box", mid, O - dv, y, wide, h, d, c, { rx: tilt(s, r), ...o });
    if (kind === "none") continue;
    if (kind === "solid" || kind === "posh") { slab(0.86, 2.52, 0.06, 1.76, A[0], 0.26); slab(1.72, 2.2, 0.24, 0.04, A[0]); slab(1.745, 2.09, 0.05, 0.05, L.trim, 0, N); if (kind === "posh") { for (let k = 0; k < wide / 0.16; k++) t.box(w0 + k * 0.16 + 0.05, O - 1.75, 0.06, 0.03, 1.97, 0.12, L.trim, N); for (const e of [0.08, wide - 0.14]) t.box(w0 + e, O - 1.0, 0.06, 1.0, 2.42, 0.05, L.trim, N); } else sign(mid, O - 1.75, 2.22, Math.min(wide - 0.3, 2.6), 0.2, 0, L.small, "#" + A[0].toString(16).padStart(6, "0"), "#e8c46a"); } // one cloth, gold words along the edge; or a fringe, if you have to ask
    else if (kind === "round") { slab(0.3, 2.66, 0.06, 0.64, A[0], 0.08); slab(0.84, 2.54, 0.06, 0.56, A[1], 0.5); slab(1.1, 2.26, 0.4, 0.05, A[0], -0.12); slab(1.14, 2.07, 0.05, 0.07, L.trim, 0, N); for (const e of [0, wide - 0.05]) t.box(w0 + e, O - 1.02, 0.05, 1.0, 2.1, 0.46, A[0], N); }
    else if (kind === "arms") { const n = Math.max(6, Math.round(wide / 0.42)), k = wide / n; for (let i = 0; i < n; i++) add("box", w0 + (i + 0.5) * k, O - 0.95, 2.5, k + 0.004, 0.05, 1.92, A[i % 2], { rx: tilt(s, 0.2), noInk: true }); t.box(w0 - 0.04, O - 1.96, wide + 0.08, 0.09, 2.24, 0.09, L.front); t.box(w0 - 0.04, O - 0.2, wide + 0.08, 0.16, 2.62, 0.16, BLACK); for (const e of [0.2, wide - 0.25]) { add("box", w0 + e, O - 0.62, 2.34, 0.05, 0.05, 1.0, GOLD, { ...N, rx: tilt(s, -0.35) }); add("box", w0 + e, O - 1.48, 2.36, 0.05, 0.05, 0.94, GOLD, { ...N, rx: tilt(s, 0.28) }); } }
    else if (kind === "iron") { slab(0.84, 2.62, 0.09, 1.66, L.front); slab(0.84, 2.56, 0.02, 1.5, 0x6f9a92, 0, N); slab(1.68, 2.7, 0.18, 0.05, L.trim); for (let k = 0; k <= 4; k++) t.box(w0 + (wide * k) / 4 - 0.025, O - 1.6, 0.05, 1.5, 2.49, 0.05, L.front, N); for (const e of [0.3, wide - 0.3]) add("box", w0 + e, O - 0.8, 3.16, 0.045, 0.045, 1.7, BLACK, { ...N, rx: tilt(s, 0.62) }); }
    else if (kind === "panes") { const n = Math.max(2, Math.round(w.w / 1.3)), k = w.w / n; for (let i = 0; i < n; i++) { const c = w0 + 0.1 + (i + 0.5) * k; add("box", c, O - 0.5, 2.46, k - 0.12, 0.05, 1.0, A[i % 2], { rx: tilt(s, 0.46) }); t.box(c - k / 2 + 0.06, O - 0.97, k - 0.12, 0.04, 2.08, 0.17, A[(i + 1) % 2], N); } }
    else { const n = Math.max(6, Math.round(wide / 0.36)), k = wide / n, sag = kind === "worn"; for (let i = 0; i < n; i++) { const e = i / (n - 1) - 0.5, dip = sag ? 0.16 * (0.25 - e * e) * 4 * 0.5 : 0, gone = sag && i === 2; add("box", w0 + (i + 0.5) * k, O - 0.7, 2.44 - dip, k + 0.004, 0.05, gone ? 0.7 : 1.34, sag && i === n - 3 ? 0x6a7a6a : A[i % 2], { rx: tilt(s, 0.38), noInk: true }); if (kind === "scallop") add("hex", w0 + (i + 0.5) * k, O - 1.32, 2.13, k, 0.03, 0.3, A[i % 2], { rx: Math.PI / 2, noInk: true }); else if (!gone) t.box(w0 + i * k, O - 1.34, k + 0.004, 0.03, 2.0 - dip, 0.17 - (sag ? (i % 3) * 0.04 : 0), A[i % 2], N); } t.box(w0, O - 1.35, wide, 0.05, 2.17, 0.05, L.front); } }
  // a corner shop's other side: the same front again, round the corner
  for (const w of sideWin) { const w0 = w.at - w.w / 2, w1 = w.at + w.w / 2, U = -T - 0.1, postS = (v: number) => { t.box(U - 0.06, v - 0.14, 0.16, 0.28, 0, 3.0, L.front); t.box(U - 0.1, v - 0.17, 0.2, 0.34, 2.62, 0.1, L.trim, N); }; postS(w0 - 0.18); postS(w1 + 0.18);
    t.box(U, w0 - 0.04, 0.1, w.w + 0.08, 0.05, w.sill - 0.05, L.front); t.box(U - 0.06, w0 - 0.06, 0.2, w.w + 0.12, w.sill - 0.02, 0.07, L.trim); const n = Math.max(2, Math.round(w.w / 1.3)); for (let k = 0; k <= n; k++) t.box(U + 0.02, w0 + (w.w * k) / n - 0.025, 0.05, 0.05, w.sill, w.head - w.sill, L.front, N); for (let k = 0; k < n; k++) t.box(U - 0.02, w0 + (w.w * k) / n + 0.12, 0.02, w.w / n - 0.24, 0.15, w.sill - 0.26, L.trim, N);
    t.box(U - 0.08, -T, 0.2, w1 + 0.5 + T, 2.7, 0.62, L.front, { bold: true }); t.box(U - 0.2, -T - 0.1, 0.34, w1 + 0.7 + T, 3.3, 0.12, L.front, { bold: true }); sign(U - 0.1, w.at, 3.0, Math.min(w.w + 0.2, 0.5 + p.name.length * 0.27), 0.44, Math.PI / 2, p.name, p.sign!.board, p.sign!.ink, true);
    const m = Math.round(w.w / 0.36), k = w.w / m; for (let i = 0; i < m; i++) { for (let j = 0; j < 3; j++) t.box(U - 0.36 - j * 0.36, w0 + i * k, 0.37, k + 0.004, 2.52 - j * 0.15, 0.05, L.awning[i % 2], N); t.box(U - 1.1, w0 + i * k, 0.03, k + 0.004, 2.04, 0.2, L.awning[i % 2], N); } t.box(U - 1.12, w0, 0.04, w.w, 2.2, 0.05, L.front); }
  return { O, a0, a1 };
}
/** the room and its front */
export function nookDress(t: Tools, s: PlacedShop, sign: Sign, add: Add) {
  if (mine43(s.plan.id)) { dress43(t, s, sign, add, () => shopFront(t, s, sign, add)); return; }
  if (LOOKS8[s.plan.id]) { dress8(t, s, sign, add); return; }
  const p = s.plan, L = LOOKS[p.id], W = p.W, D = p.front?.d ?? p.D, door = p.doors[0], win = (p.windows ?? []).filter((w) => !w.side), sideWin = (p.windows ?? []).filter((w) => w.side), d0 = door.at - door.w / 2, d1 = door.at + door.w / 2;
  // ---- inside: a dado, a rail, plaster over it; a picture rail; boards or tiles are the plan's
  const skin = (u: number, v: number, w: number, d: number) => { t.box(u, v, w, d, 0, 0.95, L.dado, N); t.box(u - 0.01, v - 0.01, w + 0.02, d + 0.02, 0.95, 0.06, DARKW, N); t.box(u, v, w, d, 1.01, 2.17, L.wall, N); };
  if (!sideWin.length) skin(0, 0, 0.03, D); else { let a = 0; for (const w of sideWin) { skin(0, a, 0.03, w.at - w.w / 2 - a); t.box(0, w.at - w.w / 2, 0.03, w.w, 0, w.sill, L.dado, N); t.box(0, w.at - w.w / 2, 0.03, w.w, w.head, 3.18 - w.head, L.wall, N); a = w.at + w.w / 2; } skin(0, a, 0.03, D - a); }
  skin(W - 0.03, 0, 0.03, D); skin(0, D - 0.03, p.front ? p.front.way[0] : W, 0.03); if (p.front) backRoom(t, s, L, sign, add, skin);
  { let a = 0; for (const [o0, o1] of [...win.map((w) => [w.at - w.w / 2, w.at + w.w / 2]), [d0, d1]].sort((m, n) => m[0] - n[0]).concat([[W, W]])) { if (o0 - a > 0.06) t.box(a, 0, o0 - a, 0.03, 0, 3.18, L.dado, N); a = Math.max(a, o1); } } // (what is left of the front wall between its door and its window)
  if (p.id === "suds" || p.id === "grind" || p.id === "cheap") for (let i = 0; i < Math.floor(W / 0.92); i++) for (let j = 0; j < Math.floor(D / 0.92); j++) if ((i + j) % 2) t.box(i * 0.92, j * 0.92, 0.92, 0.92, 0.024, 0.008, p.id === "suds" ? 0x5f8f98 : p.id === "grind" ? 0x573a28 : [0xa09482, 0x7a8f86, 0x9a7a68][(i * 7 + j * 3) % 3], { noInk: true, flat: true }); // (two blues, worn)
  // the ceiling, and what lights it: (RB39.4) each shop's own
  t.box(-0.02, -0.02, W + 0.04, D + 0.04, 3.2, 0.06, L.ceil, UP); room39(t, s, D, sign, add, UP);
  const { O, a1 } = shopFront(t, s, sign, add);
  if (p.id === "reel") { // posters for films nobody made, a slot for the late ones, a reel on the arm
    const u = a1 - 0.45; t.box(u - 0.03, O - 0.95, 0.06, 0.95, 3.52, 0.06, BLACK); t.round(u, O - 0.6, 3.05, 0.8, 0.12, GOLD, "u", {}, false); for (const [a, b] of [[0.2, 0], [-0.1, 0.17], [-0.1, -0.17]]) t.round(u, O - 0.6 + b, 3.05 + a, 0.2, 0.14, 0x2b4a86, "u", N, true); t.round(u, O - 0.6, 3.05, 0.1, 0.15, BLACK, "u", N, true);
    const film = (a: number, v: number, y: number, c: number, x: number, ry = 0) => { t.box(a - 0.33, v, 0.66, 0.02, y, 0.95, c, N); t.box(a - 0.24, v - 0.012, 0.48, 0.012, y + 0.34, 0.42, x, N); t.box(a - 0.12, v - 0.02, 0.24, 0.012, y + 0.42, 0.24, BLACK, N); t.box(a - 0.28, v - 0.012, 0.56, 0.012, y + 0.12, 0.1, CREAM, N); void ry; };
    film(1.1, O + 0.05, 0.95, 0x7a1f2b, GOLD); film(2.35, O + 0.05, 0.95, 0x1f4a3a, 0xe8792a); film(3.6, O + 0.05, 0.95, 0x2c3a63, 0xd86a94); film(8.55, O - 0.09, 1.2, 0x5a2a4a, 0x7fbfae); t.box(8.25, O - 0.1, 0.6, 0.06, 0.72, 0.24, 0xf2bd2c); t.box(8.33, O - 0.115, 0.44, 0.02, 0.8, 0.07, BLACK, N);
    sign(8.55, O - 0.11, 1.06, 0.66, 0.16, 0, "RETURNS", "#2b4a86", "#ffd23c"); sign(4.1, O - 0.02, 2.1, 1.7, 0.3, 0, L.small, "#ffd23c", "#7a1f2b", true); sign(5.0, D - 0.05, 2.72, 2.2, 0.4, 0, "LATE FEES: YES", "#2b4a86", "#ffd23c");
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) t.box(0.9 + i * 1.5, 0.95 + j * 1.55, 0.34, 0.34, 0.024, 0.008, [0xd98a3a, 0x3f8f8c, 0xb84a6a][(i + j) % 3], { noInk: true, flat: true }); // (that carpet)
    t.box(8.95, 5.1, 0.5, 0.45, 1.0, 0.28, 0x3f6d94, N); // (the returns basket)
  } else if (p.id === "grind") { // a cup on the arm, a board on the pavement, the menu, bare brick
    const u = a1 - 0.45; t.box(u - 0.03, O - 0.95, 0.06, 0.95, 3.52, 0.06, BLACK); add("cyl", u, O - 0.6, 3.05, 0.5, 0.44, 0.5, CREAM, {}); t.box(u + 0.24, O - 0.64, 0.14, 0.07, 2.95, 0.22, CREAM, N); add("blob", u, O - 0.6, 3.27, 0.42, 0.07, 0.42, 0x5a3a24, N);
    t.box(7.9, O - 1.15, 0.7, 0.06, 0, 1.0, DARKW); sign(8.25, O - 1.17, 0.58, 0.58, 0.6, 0, "COFFEE!", "#22302a", "#f4e6c4"); sign(1.6, O - 0.02, 2.05, 1.4, 0.3, 0, L.small, "#f4e6c4", "#7a1f2b"); sign(4.4, D - 0.06, 2.5, 3.6, 0.5, 0, "COFFEE. TEA. REGRET.", "#22302a", "#f4e6c4");
    for (let k = 0; k < 16; k++) t.box(0.3 + ((k * 2.37) % 8.4), D - 0.045, 0.3, 0.02, 1.15 + ((k * 0.61) % 1.9), 0.12, k % 2 ? 0x7f3f2e : 0xb0614a, N);
    for (const a of [2.2, 3.4, 4.6]) { t.round(a, 5.3, 1.09, 0.3, 0.03, CREAM, "y", N, true); t.round(a, 5.3, 1.14, 0.2, 0.08, [0x7a3f24, 0xd86a94, 0xe8b23a][Math.round(a) % 3], "y", N, true); }
    for (const [a, b] of [[1.65, 1.0], [3.4, 2.35], [0.6, 2.7]]) { t.round(a, b, 0.46, 0.34, 0.05, DARKW, "y", N, true); t.box(a - 0.025, b - 0.025, 0.05, 0.05, 0, 0.44, BLACK, N); } // (stools)
  } else if (p.id === "battery") { // a phone the size of a wardrobe, tape on the glass, cables where a cornice ought to be
    const u = a1 - 0.45; t.box(u - 0.03, O - 0.95, 0.06, 0.95, 3.52, 0.06, BLACK); t.box(u - 0.1, O - 0.82, 0.2, 0.46, 2.55, 0.86, 0x3a4a5a); t.box(u - 0.11, O - 0.75, 0.22, 0.32, 3.02, 0.24, 0x9fd46a, G); for (let k = 0; k < 9; k++) t.box(u - 0.11, O - 0.75 + (k % 3) * 0.12, 0.22, 0.08, 2.64 + Math.floor(k / 3) * 0.11, 0.07, CREAM, N); t.box(u - 0.03, O - 0.8, 0.06, 0.07, 3.41, 0.2, BLACK, N);
    sign(4.7, O - 0.02, 2.05, 1.6, 0.3, 0, L.small, "#ffd23c", "#7a1f2b"); sign(5.6, O - 0.02, 0.92, 1.0, 0.3, 0, "NO REFUNDS", "#f4e6c4", "#c8351f"); t.box(3.6, O - 0.005, 0.95, 0.012, 1.62, 0.06, 0xe9dcae, N); t.box(4.0, O - 0.006, 0.06, 0.012, 1.2, 0.9, 0xe9dcae, N); sign(4.7, D - 0.06, 2.45, 3.0, 0.42, 0, "HAVE YOU TRIED HITTING IT", "#3a4a5a", "#ffd23c");
    t.box(W - 0.32, D - 0.5, 0.3, 0.08, 2.86, 0.06, BLACK, UP); t.box(W - 0.62, D - 0.62, 0.36, 0.2, 2.68, 0.18, CREAM, UP); t.box(W - 0.68, D - 0.58, 0.06, 0.12, 2.71, 0.12, BLACK, UP); t.box(W - 0.4, D - 0.63, 0.05, 0.02, 2.8, 0.04, RED, { ...UP, glow: true }); sign(W - 0.05, D - 2.4, 2.4, 1.3, 0.32, Math.PI / 2, "SMILE!", "#ffd23c", "#7a1f2b");
    for (let k = 0; k < 7; k++) { const a = 0.6 + k * 0.95; t.box(a, D - 0.3, 0.03, 0.03, 2.55 + (k % 3) * 0.12, 0.65 - (k % 3) * 0.12, [BLACK, RED, BLUE][k % 3], UP); } t.box(0.4, D - 0.31, 6.1, 0.05, 3.02, 0.05, BLACK, UP); for (const a of [3.4, 4.6, 5.8]) t.box(a, O + 0.03, 0.02, 0.02, 2.2, 0.35, BLACK, N);
    for (const [a, c] of [[2.7, 0x9a938a], [3.9, 0x3a4a5a], [4.9, 0xb8602c]] as const) { t.box(a, D - 0.5, 0.34, 0.24, 0.92, 0.1, c, N); t.box(a + 0.06, D - 0.46, 0.2, 0.14, 1.02, 0.03, 0x2f7a5a, N); }
  } else if (p.id === "cheap") { // price stars, a clearance basket out on the step, promises
    const star = (a: number, v: number, y: number, c: number) => { t.box(a - 0.16, v, 0.32, 0.015, y - 0.16, 0.32, c, N); add("box", a, v - 0.008, y, 0.32, 0.32, 0.015, c, { rz: Math.PI / 4, noInk: true }); };
    for (const [a, y, c] of [[4.1, 1.0, 0xf2bd2c], [5.2, 2.15, 0xe8792a], [6.4, 1.1, 0xf2bd2c], [7.2, 2.1, 0xe8792a]] as const) { star(a, O + 0.0, y, c); sign(a, O - 0.03, y, 0.3, 0.2, 0, ["$1", "$2", "$1?", "HA"][Math.round(a) % 4], c === 0xf2bd2c ? "#f2bd2c" : "#e8792a", "#7a1f2b"); }
    sign(5.6, O - 0.02, 1.62, 2.2, 0.36, 0, L.small, "#ffd23c", "#c8351f", true); t.box(0.15, O - 0.95, 0.75, 0.6, 0.18, 0.46, 0xc8351f); t.box(0.12, O - 0.98, 0.81, 0.66, 0.62, 0.05, GOLD, N); for (let k = 0; k < 5; k++) t.round(0.3 + (k % 3) * 0.2, O - 0.8 + Math.floor(k / 3) * 0.25, 0.7, 0.18, 0.14, [0xf2bd2c, 0x3f6d94, 0xd86a94, 0x2f7a5a, 0xe8792a][k], "y", N, true);
    sign(4.4, 2.88, 2.0, 1.9, 0.44, 0, "BIG LITTLE DEALS", "#c8351f", "#ffd23c"); sign(2.5, D - 0.06, 2.4, 3.4, 0.44, 0, "BACK IN 5 MINS (MONDAY)", "#f4e6c4", "#c8351f"); t.box(4.36, 3.0, 0.05, 0.05, 1.45, 0.4, BLACK, N);
    for (const [a, v] of [[7.1, 6.95], [6.9, 7.45]]) t.box(a, v, 0.5, 0.42, v < 7 ? 0 : 0, 0.42, CARD, N);
  } else if (p.id === "pawn") { // three gold balls on an iron arm; bars; a note or two
    const u = a1 - 0.35; t.box(u - 0.03, O - 1.0, 0.06, 1.0, 3.52, 0.06, BLACK); for (const [du, dv, y] of [[-0.24, -0.8, 3.08], [0.24, -0.8, 3.08], [0, -0.8, 2.72]]) { t.box(u + du - 0.012, O + dv - 0.012, 0.024, 0.024, y + 0.16, 3.54 - y - 0.16, BLACK, N); add("ball", u + du, O + dv, y, 0.38, 0.38, 0.38, GOLD, {}); } t.box(u - 0.27, O - 0.83, 0.54, 0.05, 3.5, 0.05, BLACK, N);
    for (const w of win) for (let a = w.at - w.w / 2 + 0.2; a < w.at + w.w / 2; a += 0.3) t.box(a, O + 0.05, 0.03, 0.03, w.sill, w.head - w.sill, BLACK, N);
    sign(win[0].at - 0.9, O - 0.02, 0.9, 1.1, 0.3, 0, L.small, "#f4e6c4", "#7a1f2b"); sign(d1 + 0.55, O - 0.11, 1.6, 0.6, 0.8, 0, "CASH!", "#e8c46a", "#7a1f2b"); sign(2.4, 6.35, 2.25, 1.9, 0.4, 0, "MR. PENCE", "#1f4a3a", "#e8c46a");
    for (const [u, k] of [[1.0, 0], [3.6, 1]] as const) { t.round(u, D - 0.62, 2.72, 0.34, 0.09, k ? 0x8a2a3a : 0xb8703a, "v", N, false); t.round(u, D - 0.62, 2.95, 0.24, 0.09, k ? 0x8a2a3a : 0xb8703a, "v", N, false); t.box(u - 0.02, D - 0.64, 0.045, 0.04, 2.0, 0.6, DARKW, N); } // two guitars on the wall
  } else if (p.id === "suds") { // bubbles painted on the glass, a tub on the arm, a magazine, a hanging tube light
    const u = a1 - 0.4; t.box(u - 0.03, O - 0.95, 0.06, 0.95, 3.52, 0.06, BLACK); add("cyl", u, O - 0.7, 3.1, 0.56, 0.44, 0.56, BLUE, {}); for (const [a, b, y, r] of [[-0.14, 0, 3.4, 0.26], [0.12, 0.06, 3.42, 0.22], [0, -0.1, 3.5, 0.24]]) add("blob", u + a, O - 0.7 + b, y, r, r, r, WHITE, N); t.box(u - 0.012, O - 0.712, 0.024, 0.024, 3.3, 0.22, BLACK, N);
    for (let k = 0; k < 11; k++) { const a = 0.75 + (k * 0.618 % 1) * 5.0, y = 0.85 + (k * 0.382 % 1) * 1.1, r = 0.12 + (k % 3) * 0.07; add("hex", a, O + 0.0, y, r, 0.012, r, k % 2 ? 0xbfe3ea : WHITE, { rx: Math.PI / 2, noInk: true }); }
    sign(win[0].at + 1.6, O - 0.02, 2.0, 1.3, 0.3, 0, L.small, "#c8351f", "#f4e6c4", true); sign(3.4, D - 0.06, 2.35, 4.4, 0.4, 0, "WASH IT. DRY IT. DENY IT.", "#2f6a86", "#f4e6c4"); sign(0.06, 3.6, 2.45, 2.2, 0.36, -Math.PI / 2, "NO DYEING", "#f4e6c4", "#c8351f");
    t.box(4.9, 3.4, 0.24, 0.32, 0.85, 0.012, RED, N); t.box(1.72, 0.45, 0.22, 0.28, 0.46, 0.012, 0x7a4a6e, N); for (const u of [2.3, 5.4]) t.box(u, 2.0, 1.3, 0.1, 3.08, 0.06, 0xf2fbff, { ...G, layer: "loft" });
    t.box(6.45, D - 0.7, 0.5, 0.6, 1.0, 0.3, CARD, N); // (a box on the last machine)
  }
  nookFun(t, s, sign, add);
}
/** (RB39) THE ROOM BEHIND: plaster and a lamp like the front, and what goes on where the customers aren't meant to look */
function backRoom(t: Tools, s: PlacedShop, L: Look, sign: Sign, add: Add, skin: (u: number, v: number, w: number, d: number) => void) {
  const p = s.plan, W = p.W, v0 = p.front!.d + 0.12, D = p.D, [w0, w1] = p.front!.way; skin(0, v0, 0.03, D - v0); skin(W - 0.03, v0 - 0.12, 0.03, D - v0 + 0.12); skin(0, D - 0.03, W, 0.03); skin(0, v0, w0, 0.03);
  t.box(-0.02, v0 - 0.14, W + 0.04, D - v0 + 0.16, 3.2, 0.06, L.ceil, UP); for (let u = 1.1; u < W; u += 1.1) t.box(u - 0.02, v0, 0.04, D - v0, 3.17, 0.03, L.dado, UP); t.box(w0 - 0.08, v0 - 0.15, w1 - w0 + 0.08, 0.18, 2.42, 0.78, L.wall, N); t.box(w0 - 0.09, v0 - 0.17, 0.12, 0.22, 0, 2.45, DARKW, N); t.box(w0 - 0.09, v0 - 0.17, w1 - w0 + 0.09, 0.22, 2.38, 0.1, DARKW, N);
  const mu = W * 0.42, mv = (v0 + D) / 2; t.box(mu - 0.012, mv - 0.012, 0.024, 0.024, 2.62, 0.56, BLACK, N); add("cone", mu, mv, 2.56, 0.5, 0.2, 0.5, L.front, {}); add("blob", mu, mv, 2.45, 0.2, 0.18, 0.2, LAMP, G); const wm = (w0 + w1) / 2;
  back39(t, s, v0, sign);
  if (p.id === "pawn") { // where MR. PENCE works out what it's worth: a loupe, a scale that leans his way, a price for everything, including you
    sign(wm, v0 - 0.18, 2.68, 1.6, 0.26, 0, "VALUATIONS", "#1f4a3a", "#e8c46a"); sign(1.5, v0 + 0.045, 2.2, 2.5, 0.26, Math.PI, "IT'S WORTH WHAT I SAY", "#f4e6c4", "#c8351f"); sign(2.0, D - 0.05, 2.55, 2.6, 0.26, 0, "SENTIMENTAL VALUE: $0", "#1f4a3a", "#e8c46a");
    t.box(0.05, 8.6, 0.6, 1.2, 0.72, 0.07, WOOD); for (const [a, b] of [[0.08, 8.64], [0.55, 8.64], [0.08, 9.7], [0.55, 9.7]]) t.box(a, b, 0.06, 0.06, 0, 0.72, DARKW, N); cylBox(t, 0.34, 9.2, 0.79, 0.2, 0.03, GOLD); t.box(0.33, 9.19, 0.02, 0.02, 0.82, 0.34, GOLD, N); add("box", 0.34, 9.2, 1.15, 0.02, 0.02, 0.5, GOLD, { ...N, rx: 0.2 }); cylBox(t, 0.34, 8.97, 1.0, 0.17, 0.02, GOLD); cylBox(t, 0.34, 9.43, 0.88, 0.17, 0.02, GOLD); t.box(0.28, 9.38, 0.12, 0.1, 0.9, 0.09, 0xa8482f, N); t.box(0.2, 8.68, 0.3, 0.2, 0.79, 0.03, CREAM, N); t.round(0.45, 9.66, 0.82, 0.09, 0.05, BLACK, "y", N, true);
    for (const [u, y, w, h, c] of [[1.0, 1.5, 0.5, 0.66, GOLD], [1.62, 1.62, 0.4, 0.5, BLACK], [2.14, 1.46, 0.6, 0.74, DARKW], [1.2, 0.98, 0.0, 0.0, RED]] as const) if (w) { t.box(u, D - 0.06, w, 0.03, y, h, c, N); t.box(u + 0.05, D - 0.075, w - 0.1, 0.02, y + 0.05, h - 0.1, [0x7a9ac0, 0xb8a08a, 0x8fb0a0][Math.round(u * 3) % 3], N); t.box(u + w * 0.3, D - 0.085, w * 0.4, 0.012, y + 0.12, h * 0.4, DARKW, N); t.box(u + w - 0.14, D - 0.095, 0.14, 0.012, y - 0.03, 0.1, CREAM, N); } // (three landscapes, all of the same cow)
    for (const [u, v, y, c] of [[5.95, 9.0, 0, CARD], [5.9, 9.55, 0, 0xb07a44], [6.0, 9.25, 0.42, CARD]] as const) { t.box(u - 0.25, v - 0.2, 0.5, 0.42, y, 0.4, c, y ? N : {}); t.box(u - 0.05, v - 0.21, 0.1, 0.44, y, 0.405, CREAM, N); } sign(5.95, 8.79, 0.2, 0.44, 0.16, 0, "PLEASE", "#f4e6c4", "#c8351f"); t.round(W - 0.06, 9.3, 1.9, 0.6, 0.05, GOLD, "u", N, true); t.round(W - 0.09, 9.3, 1.9, 0.48, 0.02, CREAM, "u", N, true); sign(W - 0.11, 9.3, 1.9, 0.44, 0.16, Math.PI / 2, "LATE", "#f4e6c4", "#c8351f");
  } else { // the maintenance room. Nobody has been maintained in here for some time
    sign(wm, v0 - 0.18, 2.68, 1.8, 0.26, 0, "STAFF (HA)", "#f4e6c4", "#c8351f"); sign(3.0, D - 0.05, 2.5, 3.4, 0.28, 0, "IF IT RATTLES, KICK IT", "#2f6a86", "#f4e6c4"); sign(4.4, v0 + 0.045, 2.05, 2.7, 0.24, Math.PI, "LAST SERVICED: ASK YOUR GRAN", "#f4e6c4", "#1d1c22");
    { const u = 5.55, v = 9.55; t.box(u, v, 0.78, 0.65, 0.02, 0.9, WHITE); t.box(u + 0.05, v - 0.02, 0.68, 0.03, 0.06, 0.82, 0x3a4a52, N); for (const [a, y, d, c] of [[0.3, 0.55, 0.42, STEEL], [0.3, 0.55, 0.3, 0x2c3a42], [0.62, 0.25, 0.16, GOLD]] as const) t.round(u + a, v - 0.04 - (d < 0.35 ? 0.02 : 0), y, d, 0.04, c, "v", N, true); t.box(u - 0.35, v - 0.45, 0.62, 0.03, 0.03, 0.5, WHITE, N); for (let k = 0; k < 9; k++) t.box(u - 0.2 + (k * 0.37) % 1.0, v - 0.75 + (k * 0.23) % 0.5, 0.07, 0.05, 0.024, 0.03, [STEEL, GOLD, BLACK][k % 3], N); } // (one with its front off)
    t.box(0.06, 8.0, 0.05, 1.5, 1.3, 0.8, 0x7a6a50, N); for (let k = 0; k < 7; k++) { t.box(0.11, 8.1 + k * 0.2, 0.03, 0.04, 1.42, 0.4, k % 2 ? RED : BLACK, N); t.box(0.1, 8.07 + k * 0.2, 0.05, 0.1, 1.8, 0.08 + (k % 3) * 0.04, STEEL, N); } t.box(0.05, 7.95, 0.62, 1.55, 0.82, 0.07, WOOD); for (const v of [8.0, 9.4]) t.box(0.55, v, 0.06, 0.06, 0, 0.82, DARKW, N); t.box(0.2, 8.5, 0.34, 0.24, 0.89, 0.16, RED, N); t.box(0.25, 8.57, 0.24, 0.05, 1.05, 0.06, BLACK, N);
    for (let k = 0; k < 4; k++) t.box(1.0 + k * 1.4, v0 + 0.1, 1.42, 0.07, 2.62 - k * 0.05, 0.07, k % 2 ? 0xb8703a : 0xa85f2e, N); for (const u of [1.6, 3.9, 6.1]) { t.box(u, v0 + 0.1, 0.07, 0.07, 1.0, 1.6, 0xb8703a, N); t.round(u + 0.035, v0 + 0.2, 1.7, 0.2, 0.05, RED, "v", N, true); } t.box(6.2, 9.2, 0.5, 0.5, 0.02, 0.012, 0x7fb8d8, { noInk: true, flat: true }); cylBox(t, 6.45, 9.45, 0.03, 0.34, 0.3, GOLD); add("blob", 8.7, 8.4, 0.2, 0.7, 0.42, 0.6, 0x7a4a6e, {}); add("blob", 8.8, 8.55, 0.45, 0.5, 0.3, 0.5, BLUE, N); sign(8.7, 8.02, 0.62, 0.7, 0.18, 0, "MYSTERY PILE", "#f4e6c4", "#1d1c22");
  }
}
/** the plan is drawn unturned and swung into place afterwards, tilt and all */
const tilt = (_s: PlacedShop, a: number) => a;
void WALL_H;
