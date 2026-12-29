// RB39.4 (Blake's holiday brief: "polish the existing small shops"; his review of the newest six: "ceilings, counters, shelving, banners, walls" that repeat): the six OLDER small shops had one ceiling, one lamp, one counter and one yellow board
// hung in mid-air between them. Here is each one's own. All of it is part of the room's one mesh: no draws, nothing solid, nothing you can take.
import type { Part } from "../sim/scene.js"; import type { Fixture, PlacedShop } from "../sim/shops.js"; import type { Tools } from "./stock.js";
type Sign = (u: number, v: number, y: number, w: number, h: number, ry: number, text: string, board: string, ink: string, glow?: boolean) => void;
type Add = (shape: "ball" | "cyl" | "hex" | "box" | "cone" | "blob", u: number, v: number, y: number, w: number, h: number, d: number, color: number, o?: Partial<Part>) => void;
const N: Partial<Part> = { noInk: true }, G: Partial<Part> = { noInk: true, glow: true }, BLACK = 0x1d1c22, STEEL = 0x8a8f98, PALE = 0xb9bec6, GOLD = 0xe8b23a, CREAM = 0xf4e6c4, RED = 0xc8351f, WOOD = 0x8a5a34, DARKW = 0x4a3020, CARD = 0xc48f55, LAMP = 0xffe2a0, COPPER = 0xb8683a, GREEN = 0x1f5a45, BLUE = 0x2b4a86, TOP = 3.2;
const has = new Set(["pawn", "suds", "reel", "grind", "battery", "cheap"]); export const own39 = (id: string): boolean => has.has(id);

/** the ceiling, what lights the room, and the shop's joke on something that belongs there. `D`: how deep the front room is */
export function room39(t: Tools, s: PlacedShop, D: number, sign: Sign, add: Add, UP: Partial<Part>) {
  const p = s.plan, id = p.id, W = p.W, hang = (u: number, v: number, w: number, d: number, h: number, c: number, o = UP) => t.box(u, v, w, d, TOP - h, h, c, o), cord = (u: number, v: number, y: number) => t.box(u - 0.01, v - 0.01, 0.02, 0.02, y, TOP - y, BLACK, N);
  /** words on both sides of something hanging across the room */
  const f = p.fixtures.find((q) => q.kind === "case")!; // (what is written along the counter)
  if (id === "grind") sign(f.u + f.w / 2, f.v - 0.034, 0.58, 3.3, 0.3, 0, p.joke, "#153f30", "#e8c46a"); else if (id === "battery") sign(f.u + f.w * 0.6, f.v - 0.02, 0.47, 2.0, 0.34, 0, "1.5 VOLTS OF FURY", "#26242c", "#ffb04a"); else if (id === "cheap") for (const [a, y, text] of [[0.6, 0.62, "$2"], [1.8, 0.4, "ALSO $2"], [3.0, 0.62, "WAS FREE"]] as const) sign(f.u + a, f.v + 0.0, y, text.length > 4 ? 0.8 : 0.42, 0.24, 0, text, "#ffe27a", "#c8351f");
  const both = (u: number, v: number, y: number, w: number, h: number, a: string, b: string, board: string, ink: string, d = 0.05, glow = false) => { sign(u, v - d / 2 - 0.016, y, w, h, 0, a, board, ink, glow); sign(u, v + d / 2 + 0.016, y, w, h, Math.PI, b, board, ink, glow); };
  if (id === "pawn") { // old beams gone black, bulbs on a plank, and a board on two chains
    for (let v = 0.75; v < D - 0.1; v += 1.5) hang(0, v, W, 0.17, 0.17, DARKW); hang(W / 2 - 0.13, 0, 0.26, D, 0.28, 0x3a2418);
    for (const [u, v, n] of [[2.1, 1.7, 2], [4.4, 4.0, 3]] as const) { t.box(u - 0.45, v - 0.09, 0.9, 0.18, 2.86, 0.05, WOOD, N); for (const a of [-0.4, 0.4]) cord(u + a, v, 2.9); for (let k = 0; k < n; k++) { const a = u + (k - (n - 1) / 2) * 0.32, y = 2.5 - (k % 2) * 0.16; t.box(a - 0.008, v - 0.008, 0.016, 0.016, y + 0.12, 2.86 - y - 0.12, BLACK, N); t.round(a, v, y + 0.12, 0.09, 0.09, GOLD, "y", N, true); add("blob", a, v, y, 0.17, 0.21, 0.17, LAMP, G); } }
    { const u = 2.35, v = 5.3, y = 2.56; t.box(u - 1.75, v - 0.03, 3.5, 0.06, y - 0.2, 0.4, WOOD); for (const a of [-1.5, 1.5]) for (let k = 0; k < 4; k++) t.box(u + a - 0.018, v - 0.018, 0.036, 0.036, y + 0.22 + k * 0.1, 0.07, k % 2 ? 0x9a7a3a : GOLD, N); both(u, v, y, 3.3, 0.3, p.joke, "BACK SO SOON?", "#3a2418", "#e8c46a", 0.06); }
  } else if (id === "suds") { // the extractor: a fat tin duct that has never extracted anything; the joke is on somebody's bed sheet
    t.box(1.25, 0.25, 0.46, D - 0.3, 2.72, 0.42, PALE, {}); for (let v = 0.9; v < D - 0.3; v += 1.25) t.box(1.22, v, 0.52, 0.06, 2.69, 0.48, STEEL, N); for (const v of [2.15, 4.65]) { t.box(1.3, v - 0.25, 0.36, 0.5, 2.66, 0.05, BLACK, N); for (let k = 0; k < 4; k++) t.box(1.3, v - 0.2 + k * 0.12, 0.36, 0.03, 2.645, 0.03, PALE, N); }
    for (const [v, c] of [[1.35, 0x3f7f92], [5.75, COPPER]] as const) { hang(1.71, v, W - 1.74, 0.09, 0.2, c); for (let u = 3.9; u < W; u += 2.1) hang(u, v - 0.02, 0.07, 0.13, 0.22, STEEL); }
    { const v = 4.72, y = 2.52, c = 0xd98fa8; t.box(2.85, v, W - 2.9, 0.018, 2.86, 0.018, CREAM, N); t.box(3.05, v - 0.012, 4.1, 0.03, y - 0.31, 0.64, c, N); for (const a of [3.12, 4.45, 5.75, 7.0]) t.box(a, v - 0.03, 0.03, 0.06, 2.8, 0.11, WOOD, N); for (const a of [3.05, 6.85]) t.box(a, v - 0.016, 0.3, 0.036, y - 0.36, 0.06, 0xb8708a, N); both(5.1, v, y, 3.7, 0.36, p.joke, "OR WHAT WAS IN THE POCKETS", "#d98fa8", "#3a2030", 0.04); }
  } else if (id === "reel") { // a painted night sky, reels for lamps, and a clapperboard
    for (let k = 0; k < 46; k++) { const u = 0.3 + ((k * 0.618) % 1) * (W - 0.6), v = 0.3 + ((k * 0.7549 + 0.13) % 1) * (D - 0.6), q = k % 7 ? 0.035 : 0.07; t.box(u, v, q, q, TOP - 0.012, 0.012, k % 3 ? 0xf0dca0 : 0x9fc0e0, { ...UP, glow: true }); }
    for (const [u, v] of [[1.6, 2.2], [4.75, 1.5], [7.9, 4.2], [4.75, 7.0]] as const) { cord(u, v, 2.72); t.round(u, v, 2.7, 0.62, 0.045, GOLD, "y", {}, false); t.round(u, v, 2.6, 0.2, 0.18, BLACK, "y", N, true); t.round(u, v, 2.52, 0.62, 0.045, GOLD, "y", {}, false); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; t.round(u + Math.sin(a) * 0.19, v + Math.cos(a) * 0.19, 2.492, 0.15, 0.02, LAMP, "y", G, true); } }
    { const u = 4.75, v = 4.4, y = 2.42; t.box(u - 1.6, v - 0.03, 3.2, 0.06, y - 0.2, 0.4, BLACK); add("box", u - 0.06, v, y + 0.32, 3.2, 0.15, 0.06, CREAM, { rz: 0.05 }); for (let k = 0; k < 6; k++) add("box", u - 1.36 + k * 0.52, v, y + 0.255 + k * 0.026, 0.2, 0.152, 0.064, BLACK, { ...N, rz: 0.05 }); for (const a of [-1.3, 1.3]) cord(u + a, v, y + 0.3); both(u, v, y, 3.0, 0.27, p.joke, "WE HAVE YOUR ADDRESS", "#1d1c22", "#f4e6c4", 0.06); }
  } else if (id === "grind") { // the pressed tin stays: it was always a coffee house's. Copper bells along the counter
    for (let u = 1.1; u < W; u += 1.1) hang(u - 0.02, 0, 0.04, D, 0.03, 0x4a3828); for (let v = 1.1; v < D; v += 1.1) hang(0, v - 0.02, W, 0.04, 0.03, 0x4a3828);
    t.box(1.6, 5.33, 5.6, 0.05, 2.98, 0.05, GOLD, N); for (const u of [1.9, 6.9]) t.box(u, 5.34, 0.03, 0.03, 3.0, 0.2, GOLD, N);
    for (const [u, v, y] of [[2.4, 5.355, 2.46], [3.75, 5.355, 2.46], [5.1, 5.355, 2.46], [6.45, 5.355, 2.46], [2.4, 1.9, 2.36], [6.9, 2.9, 2.5]] as const) { t.box(u - 0.01, v - 0.01, 0.02, 0.02, y + 0.12, (v > 5 ? 2.98 : TOP) - y - 0.12, BLACK, N); add("cone", u, v, y + 0.06, 0.34, 0.24, 0.34, COPPER, {}); t.round(u, v, y - 0.055, 0.37, 0.035, GOLD, "y", N, true); add("blob", u, v, y - 0.09, 0.15, 0.13, 0.15, LAMP, G); }
  } else if (id === "battery") { // cable trays, too full; strip lights, one of them hanging on by a wire; the joke is on a scoreboard nobody remembers buying
    for (const [u, v, w, d] of [[1.3, 0.2, 0.34, D - 0.4], [1.64, 4.75, W - 1.7, 0.34]] as const) { const along = d > w; for (const k of [0, 1]) if (along) t.box(u + k * (w - 0.03), v, 0.03, d, 2.92, 0.09, STEEL, N); else t.box(u, v + k * (d - 0.03), w, 0.03, 2.92, 0.09, STEEL, N); for (let a = 0.3; a < (along ? d : w); a += 0.55) if (along) t.box(u, v + a, w, 0.03, 2.92, 0.025, STEEL, N); else t.box(u + a, v, 0.03, d, 2.92, 0.025, STEEL, N);
      for (const [k, c] of [[0.07, RED], [0.13, BLACK], [0.19, 0x3f6d94], [0.25, GOLD]] as const) if (along) t.box(u + k, v, 0.045, d, 2.945, 0.05, c, N); else t.box(u, v + k, w, 0.045, 2.945, 0.05, c, N); }
    for (const [u, y, c] of [[1.42, 2.4, RED], [1.5, 2.2, 0x3f6d94]] as const) t.box(u, 3.1, 0.02, 0.02, y, 2.94 - y, c, N);
    for (const [u, v] of [[3.6, 1.4], [3.6, 6.7]] as const) { hang(u, v - 0.09, 1.6, 0.18, 0.06, PALE); t.box(u + 0.06, v - 0.05, 1.48, 0.1, TOP - 0.12, 0.055, 0xf4f0dc, G); }
    add("box", 4.5, 3.3, 2.86, 1.6, 0.06, 0.18, PALE, { rz: 0.24 }); add("box", 4.51, 3.3, 2.81, 1.46, 0.05, 0.1, 0x6a6a64, { ...N, rz: 0.24 }); t.box(3.75, 3.29, 0.02, 0.02, 2.7, 0.5, RED, N); // (not today)
    { const u = 4.65, v = 5.25, y = 2.54; t.box(u - 1.5, v - 0.05, 3.0, 0.1, y - 0.19, 0.38, BLACK); t.box(u - 1.53, v - 0.06, 3.06, 0.12, y + 0.19, 0.04, STEEL, N); t.box(u - 1.53, v - 0.06, 3.06, 0.12, y - 0.23, 0.04, STEEL, N); for (const a of [-1.2, 1.2]) t.box(u + a - 0.02, v - 0.02, 0.04, 0.04, y + 0.23, TOP - y - 0.23, STEEL, N); both(u, v, y, 2.84, 0.28, p.joke, "SO DON'T ASK", "#1d1c22", "#ff8a3a", 0.1, true); }
  } else { // CHEAP THRILLS: painted boards in whatever paint was left, paper lanterns, and an arrow cut out of a box
    const paints = [0xa8322a, 0x9a8a78, 0xc9a23a, 0x8a7a6a, 0x4f7f78]; for (let u = 0, k = 0; u < W; u += 0.82, k++) hang(u + 0.01, 0, Math.min(0.8, W - u - 0.01), D, 0.02 + (k % 2) * 0.006, paints[(k * 3) % 5]);
    for (const [u, v, y, c, d] of [[1.7, 1.6, 2.5, 0xffc46a, 0.5], [6.3, 3.6, 2.42, 0xff9a7a, 0.56], [2.2, 5.6, 2.46, 0xffe2a0, 0.52]] as const) { cord(u, v, y + d * 0.4); add("blob", u, v, y, d, d * 0.84, d, c, G); for (const k of [-0.42, 0.42]) t.round(u, v, y + k * d * 0.86, d * 0.34, 0.035, BLACK, "y", N, true); for (const k of [-0.16, 0, 0.16]) t.round(u, v, y + k * d, d * (k ? 0.95 : 1.02), 0.014, RED, "y", N, true); }
    { const u = 0.06, v = 4.0, y = 2.62, w = 4.3; t.box(u, v - w / 2, 0.04, w, y - 0.22, 0.44, CARD); for (let k = 0; k < 5; k++) t.box(u, v - w / 2 - 0.09 - k * 0.09, 0.04, 0.092, y - 0.36 + k * 0.072, 0.72 - k * 0.144, CARD, N); for (const a of [-1.8, 1.8]) t.box(u - 0.005, v + a, 0.05, 0.12, y - 0.225, 0.45, 0xe0c08a, N); sign(u + 0.06, v, y, w - 0.5, 0.32, -Math.PI / 2, p.joke, "#c48f55", "#7a1f1a"); } // (it points at the door)
  }
}

/** The counter: four that aren't a jeweller's. True if it drew it (the pawnbroker keeps the glass one) */
export function counter39(t: Tools, s: PlacedShop, f: Fixture): boolean {
  const id = s.plan.id; if (f.kind !== "case" || id === "pawn" || !has.has(id)) return false; const u = f.u, v = f.v, w = f.w, d = f.d, h = f.h;
  const till = (a: number, b: number, c: number, turn = false) => { if (turn) { t.box(a, b, 0.42, 0.44, h, 0.16, c); t.box(a + 0.16, b + 0.04, 0.22, 0.36, h + 0.16, 0.2, BLACK, N); t.box(a + 0.145, b + 0.08, 0.02, 0.28, h + 0.22, 0.1, 0x7fe0a0, G); } else { t.box(a, b, 0.44, 0.42, h, 0.16, c); t.box(a + 0.04, b + 0.04, 0.36, 0.22, h + 0.16, 0.2, BLACK, N); t.box(a + 0.08, b + 0.25, 0.28, 0.02, h + 0.22, 0.1, 0x7fe0a0, G); } };
  if (id === "grind") { // tongue and groove under a marble top, a brass rail for your feet, and what they think of decaf in gold along the front
    t.box(u, v, w, d, 0, h - 0.06, GREEN); t.box(u - 0.03, v - 0.05, w + 0.06, d + 0.08, h - 0.06, 0.06, 0xd8cfc0); for (let a = 0.16; a < w; a += 0.16) t.box(u + a, v - 0.008, 0.014, 0.01, 0.16, h - 0.36, 0x153f30, N); t.box(u, v - 0.02, w, 0.024, 0, 0.14, 0x123428, N); t.box(u, v - 0.024, w, 0.026, h - 0.18, 0.05, GOLD, N);
    t.box(u + 0.1, v - 0.15, w - 0.2, 0.035, 0.17, 0.035, GOLD, N); for (let a = 0.3; a < w; a += (w - 0.6) / 3) t.box(u + a - 0.02, v - 0.14, 0.04, 0.15, 0.17, 0.035, GOLD, N); t.box(u + w / 2 - 1.75, v - 0.02, 3.5, 0.02, 0.4, 0.36, 0x153f30, N); till(u + 0.2, v + 0.15, 0x7a5a2c); return true;
  }
  if (id === "reel") { // three stripes, 1986
    t.box(u, v, w, d, 0, h - 0.06, BLUE); t.box(u - 0.04, v - 0.03, w + 0.06, d + 0.06, h - 0.06, 0.06, BLACK); [RED, 0xe8792a, GOLD].forEach((c, k) => t.box(u - 0.012, v, 0.014, d, 0.62 - k * 0.12, 0.09, c, N)); for (let b = 0.08; b < d - 0.06; b += 0.2) for (const y of [0.1, 0.82]) t.box(u - 0.012, v + b, 0.014, 0.09, y, 0.055, CREAM, N); till(u + 0.18, v + 0.3, 0x5a5f68, true); return true;
  }
  if (id === "battery") { // the counter IS a battery: a copper end, a black body, and which way up it goes
    t.box(u, v, w, d, 0, h - 0.06, 0x26242c); t.box(u, v - 0.012, w * 0.26, 0.014, 0, h - 0.06, COPPER, N); t.box(u + w * 0.26, v - 0.016, 0.05, 0.018, 0, h - 0.06, GOLD, N); t.box(u - 0.03, v - 0.04, w + 0.03, d + 0.06, h - 0.06, 0.06, 0x5a5f68); const c = u + w * 0.13; t.box(c - 0.17, v - 0.024, 0.34, 0.014, 0.42, 0.09, CREAM, N); t.box(c - 0.045, v - 0.024, 0.09, 0.014, 0.295, 0.34, CREAM, N); t.box(u + w - 0.62, v - 0.012, 0.34, 0.014, 0.42, 0.09, CREAM, N);
    till(u + 0.3, v + 0.14, 0x8a8f98); return true;
  }
  if (id === "cheap") { // two crates and a door, with a price on every bit of it
    t.box(u, v, w, d, h - 0.07, 0.07, 0x4f7f78); for (const [a, c] of [[0.05, RED], [w / 2 - 0.55, GOLD], [w - 1.15, 0x3f6d94]] as const) { t.box(u + a, v + 0.04, 1.1, d - 0.08, 0, h - 0.07, c); for (let k = 0; k < 4; k++) t.box(u + a + 0.08, v + 0.02, 0.94, 0.022, 0.1 + k * 0.22, 0.1, BLACK, N); } till(u + w - 0.7, v + 0.14, 0xe8792a); return true;
  }
  return false;
}
/** the wall you see on the way out of the room behind: bare plaster until now */
export function back39(t: Tools, s: PlacedShop, v0: number, sign: Sign) {
  const v = v0 + 0.045; if (s.plan.id === "pawn") { // a ticket for everything he is keeping safe for somebody
    t.box(0.5, v, 3.9, 0.02, 1.0, 0.92, DARKW, N); for (let k = 0; k < 24; k++) { const u = 0.62 + (k % 8) * 0.475, y = 1.66 - Math.floor(k / 8) * 0.28; if (k === 11 || k === 18) continue; t.box(u, v + 0.02, 0.22, 0.012, y, 0.17, [CREAM, 0xd9b88a, 0xb8c8a8][k % 3], N); t.box(u + 0.095, v + 0.03, 0.03, 0.012, y + 0.15, 0.03, RED, N); if (k % 3 === 0) t.round(u + 0.11, v + 0.04, y - 0.05, 0.07, 0.02, GOLD, "v", N, true); }
  } else if (s.plan.id === "suds") { // lost property, on hooks; none of it asked for
    t.box(1.9, v + 0.02, 4.0, 0.03, 1.8, 0.09, WOOD, N); for (const [u, c, long] of [[2.05, 0x7a4a6e, 0], [2.75, GREEN, 1], [3.45, 0xe8792a, 0], [4.15, 0x3f6d94, 1], [4.85, RED, 0], [5.45, CREAM, 0]] as const) { t.box(u + 0.19, v + 0.05, 0.03, 0.05, 1.78, 0.05, BLACK, N); t.box(u, v + 0.05, 0.42, 0.07, 1.72 - (long ? 0.9 : 0.62), long ? 0.9 : 0.62, c, N); if (!long) t.box(u - 0.1, v + 0.05, 0.62, 0.06, 1.5, 0.22, c, N); else t.box(u + 0.19, v + 0.045, 0.04, 0.08, 0.82, 0.55, 0x26242c, N); } sign(3.0, v + 0.1, 0.66, 1.9, 0.2, Math.PI, "LOST PROPERTY. FINDERS KEEPERS.", "#f4e6c4", "#1d1c22");
  }
}
