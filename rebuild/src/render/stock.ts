// PROPER SHELVING (RB19.1). Blake: "please implement proper shelving, with tools and items on them, I don't want just
// bland shelves and some random colours on them". In a shed (the hardware store, the mechanic's) a shelf is no longer a
// block with coloured squares on it: it is steel shelving (a plinth, end panels, a spine, boards with price strips)
// and each section is stocked with THINGS you can name: hammers and saws hung on pegboard, paint tins, tilted bins of
// screws, boxed power tools, coils of rope and hose, pipes, bags of cement, oil bottles, filters.
// What a section holds comes from its label (`THEME`). Everything here is decoration: no outline, never solid, never
// loot. The things you can take are still the outlined ones, and the stock leaves a gap round each of them.
import type { Part } from "../sim/scene.js";
import { inShop, type Fixture, type PlacedShop } from "../sim/shops.js";
import { hash3 } from "./geo.js";

/** what the dressing lends us: a box and a round thing in plan coordinates, and a way to add any part */
export interface Tools {
  box(u: number, v: number, w: number, d: number, y: number, h: number, color: number, o?: Partial<Part>): void;
  /** a round thing: `axis` y stands up, u lies along the plan's u, v along its v. `six` = six-sided (cheap) */
  round(u: number, v: number, y: number, dia: number, len: number, color: number, axis?: "y" | "u" | "v", o?: Partial<Part>, six?: boolean): void;
}
const STEEL = 0x8a8f98, PALE = 0xc4c8cf, DARK = 0x34323c, WOOD = 0xb5733a, PINE = 0xe3c078, RED = 0xd0342c, YEL = 0xf2bd2c, BLUE = 0x1f6fa8, GREEN = 0x2f8f4e, ORANGE = 0xe8792a, CREAM = 0xf4efe2, BLACK = 0x1d1c22, TEAL = 0x2f9e8f, CARD = 0xc9a274;
const PAINTS = [0xd0342c, 0xf2bd2c, 0x2f8f4e, 0x1f6fa8, 0xf4efe2, 0xe8792a, 0x7a4fa8, 0x2f9e8f, 0xe98fb0, 0x8a5a3c, 0x9bd0e8, 0x34323c];
const N: Partial<Part> = { noInk: true };

type Theme = "peg" | "brush" | "paint" | "bins" | "screws" | "boxed" | "electric" | "pipes" | "coils" | "garden" | "bags" | "trim" | "ladders" | "oils" | "filters" | "offcuts";
const THEME: Record<string, Theme> = {
  "HAND TOOLS": "peg", "MORE TOOLS": "peg", BRUSHES: "brush", PAINT: "paint", FIXINGS: "bins", SCREWS: "screws", "POWER TOOLS": "boxed", ELECTRICAL: "electric",
  PLUMBING: "pipes", "ROPE AND CHAIN": "coils", HOSES: "coils", GARDEN: "garden", "CEMENT AND COMPOST": "bags", "TIMBER TRIM": "trim", LADDERS: "ladders", OFFCUTS: "offcuts",
  OILS: "oils", PLUGS: "filters", FILTERS: "filters", "PARTS BINS": "bins", BINS: "bins",
};

/** One face of a run of shelving: `a` runs along it (0 at one end), `o` goes IN from its front edge. */
class Face {
  constructor(private t: Tools, private f: Fixture, private along: boolean, private dir: number, readonly len: number, readonly depth: number) {}
  private rect(a: number, o: number, la: number, lo: number): [number, number, number, number] {
    const f = this.f;
    return this.along ? [f.u + a - la / 2, this.dir < 0 ? f.v + o : f.v + f.d - o - lo, la, lo] : [this.dir < 0 ? f.u + o : f.u + f.w - o - lo, f.v + a - la / 2, lo, la];
  }
  /** a box `la` along, `lo` deep, `h` tall, its middle at `a`, its front `o` in from the edge, standing on `y` */
  b(a: number, o: number, la: number, lo: number, y: number, h: number, color: number, opt: Partial<Part> = N) { const [u, v, w, d] = this.rect(a, o, la, lo); this.t.box(u, v, w, d, y, h, color, opt); }
  /** a round thing centred at (`a`, `o` in, `y` up): `axis` up, along the shelf, or pointing out of it */
  r(a: number, o: number, y: number, dia: number, len: number, color: number, axis: "up" | "along" | "out" = "up", six = true) {
    const [u, v, w, d] = this.rect(a, o, 0, 0);
    this.t.round(u + w / 2, v + d / 2, y, dia, len, color, axis === "up" ? "y" : (axis === "along") === this.along ? "u" : "v", N, six);
  }
}

/** a tool hung on the pegboard at `a`, its bottom at `y`, flat against the board (`o` in) */
function hung(F: Face, k: number, a: number, o: number, y: number) {
  const T = 0.03;
  switch (k % 9) {
    case 0: F.b(a, o, 0.035, T, y, 0.3, WOOD); F.b(a, o - 0.01, 0.14, 0.05, y + 0.27, 0.065, STEEL); break; // a claw hammer
    case 1: F.b(a + 0.06, o + 0.01, 0.36, 0.012, y + 0.08, 0.12, PALE); F.b(a - 0.17, o, 0.1, T, y + 0.04, 0.17, ORANGE); F.b(a - 0.17, o - 0.004, 0.05, T, y + 0.09, 0.07, DARK); break; // a hand saw
    case 2: F.b(a, o + 0.01, 0.034, 0.012, y + 0.03, 0.27, PALE); F.b(a, o + 0.008, 0.08, 0.014, y + 0.28, 0.06, PALE); F.b(a, o + 0.008, 0.07, 0.014, y, 0.05, PALE); break; // a spanner
    case 3: F.b(a, o, 0.045, 0.04, y + 0.18, 0.12, RED); F.b(a, o + 0.012, 0.015, 0.015, y, 0.18, STEEL); F.b(a, o - 0.002, 0.048, 0.04, y + 0.2, 0.03, BLACK); break; // a screwdriver
    case 4: F.b(a - 0.025, o, 0.022, 0.02, y, 0.17, BLUE); F.b(a + 0.025, o, 0.022, 0.02, y, 0.17, BLUE); F.b(a, o, 0.05, 0.02, y + 0.16, 0.1, STEEL); break; // pliers
    case 5: F.b(a, o - 0.02, 0.1, 0.05, y + 0.08, 0.1, YEL); F.b(a, o - 0.024, 0.04, 0.05, y + 0.11, 0.04, BLACK); F.b(a + 0.06, o - 0.01, 0.03, 0.02, y + 0.09, 0.03, PALE); break; // a tape measure
    case 6: F.b(a, o, 0.05, 0.03, y, 0.44, YEL); F.b(a, o - 0.004, 0.03, 0.03, y + 0.2, 0.05, 0x9fe86a); F.b(a, o - 0.004, 0.03, 0.03, y + 0.36, 0.04, 0x9fe86a); break; // a spirit level
    case 7: F.b(a, o, 0.035, T, y, 0.26, WOOD); F.b(a, o - 0.02, 0.17, 0.09, y + 0.24, 0.09, BLACK); break; // a rubber mallet
    default: F.b(a, o, 0.045, 0.04, y + 0.2, 0.11, YEL); F.b(a, o + 0.012, 0.015, 0.015, y, 0.2, STEEL); F.b(a, o - 0.002, 0.048, 0.04, y + 0.22, 0.03, BLACK); // another screwdriver
  }
}
/** a cardboard box of something on a shelf: a coloured carton with a pale picture panel and a dark band */
function carton(F: Face, a: number, y: number, la: number, h: number, lo: number, col: number) {
  F.b(a, 0.03, la, lo, y, h, col);
  F.b(a - la * 0.12, 0.022, la * 0.5, 0.012, y + h * 0.22, h * 0.5, CREAM);
}
/** a tilted plastic parts bin, its dark open top, a white label */
function bin(F: Face, a: number, y: number, col: number, fill: number) {
  F.b(a, 0.02, 0.2, 0.24, y, 0.11, col);
  F.b(a, 0.03, 0.16, 0.2, y + 0.11, 0.012, fill);
}
const BRANDS = [TEAL, ORANGE, YEL, RED, 0x2a5aa8, 0x3a3e46, GREEN];

/** stock one level of one face: `y` is the top of its board, `clear` the gap to the board above */
function level(th: Theme, F: Face, y: number, clear: number, li: number, rnd: (k: number) => number, skip: (a: number) => boolean) {
  const L = F.len, D = F.depth;
  const each = (step: number, fn: (a: number, i: number) => void, from = step / 2 + 0.06) => { for (let a = from, i = 0; a < L - step / 2; a += step, i++) { if (skip(a) || rnd(i * 7 + li * 31) < 0.07) continue; fn(a, i); } };
  if (th === "peg" || th === "brush") {
    if (li < 2) { each(0.42, (a, i) => carton(F, a, y, 0.26 + rnd(i) * 0.1, Math.min(clear - 0.06, 0.2 + rnd(i * 3) * 0.14), D * 0.6, BRANDS[(i + li * 2) % BRANDS.length])); return; }
    if (th === "peg") each(0.3, (a, i) => hung(F, i + li * 4 + Math.floor(rnd(i * 5 + li) * 3), a, D - 0.07, y + 0.04));
    else each(0.26, (a, i) => { // paint brushes, and a roller every few
      if (i % 4 === 3) { F.b(a, D - 0.07, 0.025, 0.025, y + 0.03, 0.2, RED); F.r(a, D - 0.1, y + 0.29, 0.07, 0.2, i % 8 === 3 ? YEL : CREAM, "along"); return; }
      const w = 0.05 + (i % 3) * 0.02; F.b(a, D - 0.07, 0.03, 0.025, y + 0.03, 0.15, WOOD); F.b(a, D - 0.075, w, 0.03, y + 0.18, 0.045, PALE); F.b(a, D - 0.075, w, 0.03, y + 0.225, 0.09, BLACK);
    });
    return;
  }
  if (th === "paint") {
    if (li >= 3 && clear > 0.3) { each(0.4, (a, i) => { F.r(a, D * 0.45, y + 0.15, 0.3, 0.3, CREAM); F.r(a, D * 0.45, y + 0.315, 0.31, 0.03, PAINTS[(i * 5 + 2) % PAINTS.length]); F.b(a, 0.03, 0.16, 0.012, y + 0.08, 0.14, PAINTS[(i * 5 + 2) % PAINTS.length]); }); return; }
    each(0.26, (a, i) => { const c = PAINTS[(i + li * 5) % PAINTS.length];
      F.r(a, D * 0.42, y + 0.11, 0.2, 0.22, 0xe9e4d8); F.r(a, D * 0.42, y + 0.228, 0.205, 0.016, PALE); F.b(a, D * 0.42 - 0.1, 0.11, 0.012, y + 0.04, 0.13, c);
});
    return;
  }
  if (th === "bins") { each(0.24, (a, i) => bin(F, a, y, [YEL, RED, BLUE, RED, STEEL][(li * 2 + Math.floor(i / 3)) % 5], [STEEL, DARK, 0xc87f4a, PALE][(i + li) % 4])); return; }
  if (th === "screws") { each(0.2, (a, i) => { const c = [RED, BLUE, GREEN, YEL][(li + Math.floor(i / 4)) % 4], two = rnd(i + li * 9) < 0.45; F.b(a, 0.03, 0.15, 0.13, y, two ? 0.18 : 0.09, CREAM); F.b(a, 0.022, 0.15, 0.012, y + 0.02, two ? 0.13 : 0.045, c); }); return; }
  if (th === "boxed") {
    if (li === 2) { each(0.5, (a, i) => { const c = BRANDS[i % 3]; // a row of display drills, each on its stand
      F.b(a, 0.06, 0.2, 0.16, y, 0.03, DARK); F.b(a, 0.1, 0.07, 0.24, y + 0.16, 0.085, c); F.r(a, 0.06, y + 0.2, 0.05, 0.08, BLACK, "out"); F.b(a, 0.24, 0.06, 0.07, y + 0.03, 0.14, c); F.b(a, 0.22, 0.09, 0.11, y + 0.03, 0.05, BLACK); }); return; }
    each(0.46, (a, i) => carton(F, a, y, 0.3 + rnd(i * 3 + li) * 0.12, Math.min(clear - 0.05, 0.22 + rnd(i + li * 5) * 0.16), D * 0.7, BRANDS[(i + li * 3) % BRANDS.length]));
    return;
  }
  if (th === "electric") {
    if (li % 2) { each(0.34, (a, i) => { const c = [CREAM, BLACK, ORANGE, RED][(i + li) % 4]; F.r(a, D * 0.4, y + 0.14, 0.27, 0.13, c, "along"); F.r(a - 0.075, D * 0.4, y + 0.14, 0.3, 0.02, DARK, "along"); F.r(a + 0.075, D * 0.4, y + 0.14, 0.3, 0.02, DARK, "along"); }); return; } // reels of cable
    each(0.22, (a, i) => { F.b(a, 0.03, 0.15, 0.13, y, 0.17, CREAM); F.b(a, 0.022, 0.08, 0.012, y + 0.04, 0.09, [YEL, 0x9bd0e8, ORANGE][(i + li) % 3]); F.b(a, 0.024, 0.15, 0.012, y + 0.14, 0.03, BLUE); }); // boxed bulbs, sockets and switches
    return;
  }
  if (th === "pipes") {
    if (li === 1) { each(0.11, (a, i) => { const k = (i + Math.floor(i / 6)) % 4, h = Math.min(1.5, 0.9 + ((i * 37) % 7) * 0.09); F.r(a, D * 0.55, y + h / 2, [0.05, 0.08, 0.04, 0.1][k], h, [0xc87f4a, CREAM, 0xc87f4a, 0x6a707a][k]); }); return; } // lengths of pipe stood on end
    if (li >= 2) return; // (the pipes stand through these levels)
    each(0.2, (a, i) => { const c = i % 3 ? 0xc87f4a : CREAM; F.r(a, D * 0.4, y + 0.035, 0.07, 0.07, c); F.r(a, D * 0.4, y + 0.1, 0.07, 0.12, c, "out"); if (i % 2) F.r(a + 0.02, D * 0.7, y + 0.04, 0.1, 0.08, PALE); }); // elbows and couplings
    return;
  }
  if (th === "coils") {
    if (li < 1) { each(0.44, (a, i) => carton(F, a, y, 0.32, Math.min(clear - 0.05, 0.24), D * 0.7, BRANDS[(i + 4) % BRANDS.length])); return; }
    each(0.38, (a, i) => { const c = [0xc9a86a, GREEN, 0x7d838c, BLUE, YEL, 0xc9a86a, 0x2f2d36][(i + li * 3) % 7], yy = y + 0.19; // coils hung flat to the back: rope, hose, chain
      F.r(a, D - 0.1, yy, 0.33, 0.11, c, "out", false); F.r(a, D - 0.105, yy, 0.14, 0.13, DARK, "out", false); F.b(a, D - 0.06, 0.03, 0.05, yy + 0.14, 0.05, STEEL); });
    return;
  }
  if (th === "garden") {
    each(0.42, (a, i) => { const k = (i + li * 2) % 5;
      if (k === 0) { F.r(a, D * 0.45, y + 0.11, 0.2, 0.22, GREEN); F.b(a + 0.15, D * 0.45 - 0.02, 0.16, 0.035, y + 0.14, 0.035, GREEN); F.r(a + 0.24, D * 0.45, y + 0.17, 0.07, 0.03, YEL, "along"); F.b(a - 0.13, D * 0.45 - 0.02, 0.03, 0.035, y + 0.06, 0.14, GREEN); } // a watering can
      else if (k === 1) { F.r(a, D * 0.45, y + 0.08, 0.2, 0.16, 0xb5633a); F.r(a, D * 0.45, y + 0.165, 0.23, 0.025, 0xa0552f); F.r(a + 0.02, D * 0.4, y + 0.2, 0.17, 0.14, 0xb5633a); } // terracotta pots, nested
      else if (k === 2) { F.r(a, D * 0.45, y + 0.12, 0.26, 0.24, [RED, BLUE, YEL][i % 3]); F.r(a, D * 0.45, y + 0.245, 0.28, 0.02, BLACK); } // a bucket
      else if (k === 3) { for (let j = 0; j < 2; j++) { F.b(a, 0.04, 0.3, D * 0.7, y + j * 0.075, 0.07, j ? 0x6a4a2a : GREEN); F.b(a, 0.032, 0.14, 0.012, y + j * 0.075 + 0.015, 0.04, YEL); } } // bags of seed and feed
      else { F.b(a - 0.07, D * 0.5, 0.03, 0.03, y, Math.min(clear - 0.04, 0.4), WOOD); F.b(a - 0.07, D * 0.5 - 0.03, 0.12, 0.02, y, 0.1, STEEL); F.b(a + 0.08, D * 0.5, 0.03, 0.03, y, Math.min(clear - 0.04, 0.4), WOOD); F.b(a + 0.08, D * 0.5 - 0.03, 0.09, 0.02, y, 0.13, GREEN); } }); // a trowel and a fork, stood up
    return;
  }
  if (th === "bags") { each(0.62, (a, i) => { const cement = (i + li) % 2 === 0, n = Math.max(1, Math.min(4, Math.floor((clear - 0.04) / 0.1) - (i % 2)));
    for (let j = 0; j < n; j++) { F.b(a + (j % 2 ? 0.02 : -0.02), 0.04, 0.52, D * 0.78, y + j * 0.1, 0.095, cement ? 0xb9b4a8 : j % 2 ? 0x6a4a2a : 0x2f7d3b); F.b(a + (j % 2 ? 0.02 : -0.02), 0.032, 0.3, 0.012, y + j * 0.1 + 0.02, 0.055, cement ? RED : YEL); } }); return; }
  if (th === "oils") {
    if (li === 0) { each(0.3, (a, i) => { const c = [YEL, BLACK, RED, BLUE][i % 4]; F.b(a, 0.04, 0.2, 0.13, y, 0.26, c); F.b(a - 0.05, 0.05, 0.06, 0.06, y + 0.26, 0.04, DARK); F.b(a, 0.032, 0.13, 0.012, y + 0.06, 0.13, CREAM); }); return; } // five-litre cans
    each(0.15, (a, i) => { const c = [YEL, BLACK, RED, 0x2a5aa8, GREEN][(Math.floor(i / 3) + li) % 5]; F.b(a, 0.05, 0.1, 0.07, y, 0.19, c); F.b(a, 0.07, 0.04, 0.04, y + 0.19, 0.05, c === BLACK ? RED : BLACK); F.b(a, 0.042, 0.085, 0.012, y + 0.05, 0.08, CREAM); }); // one-litre bottles, in rows
    return;
  }
  if (th === "filters") { each(0.19, (a, i) => { const k = (i + li) % 3, c = [ORANGE, CREAM, BLUE][(Math.floor(i / 2) + li) % 3];
    if (k === 0) { F.r(a, D * 0.4, y + 0.065, 0.1, 0.13, c); F.r(a, D * 0.4, y + 0.135, 0.07, 0.015, DARK); } // an oil filter, out of its box
    else { F.b(a, 0.04, 0.13, 0.12, y, 0.14, k === 1 ? CREAM : 0x2a5aa8); F.b(a, 0.032, 0.13, 0.012, y + 0.035, 0.05, k === 1 ? RED : YEL); } }); return; }
}

/** Is there floor a step out from this side of a fixture (so the side is a shelf front, not a back against a wall)? */
function open(s: PlacedShop, f: Fixture, along: boolean, dir: number): boolean {
  const p = s.plan, u = along ? f.u + f.w / 2 : dir < 0 ? f.u - 0.5 : f.u + f.w + 0.5, v = along ? (dir < 0 ? f.v - 0.5 : f.v + f.d + 0.5) : f.v + f.d / 2;
  if (!inShop(p, u, v)) return false;
  return !p.fixtures.some((g) => g !== f && g.h > 1.2 && u > g.u - 0.05 && u < g.u + g.w + 0.05 && v > g.v - 0.05 && v < g.v + g.d + 0.05);
}

/**
 * Draw one piece of a shed's furniture properly. Returns false if this isn't one of ours (the old dressing does it).
 * `n` is the fixture's number in its plan (for its own bit of randomness); `trim` the shop's accent colour.
 */
export function stockFixture(t: Tools, s: PlacedShop, f: Fixture, n: number, trim: number): boolean {
  const p = s.plan, along = f.w >= f.d, len = along ? f.w : f.d, deep = along ? f.d : f.w;
  const rnd = (k: number) => hash3(f.u * 3.1 + k, f.v * 1.7, n, k);
  if (f.kind === "shelf" || (f.kind === "rack" && THEME[f.label ?? ""] !== "offcuts")) {
    const th = THEME[f.label ?? ""] ?? "boxed", faces = [-1, 1].filter((d) => open(s, f, along, d)), both = faces.length === 2, D = both ? deep / 2 - 0.02 : deep - 0.04;
    const pegs = th === "peg" || th === "brush" || th === "coils", spine = pegs ? 0xc8a66a : 0x5a6472, frame = 0x3f4652;
    const box = (a0: number, o0: number, la: number, lo: number, y: number, h: number, col: number, opt: Partial<Part> = {}) => { if (along) t.box(f.u + a0, f.v + o0, la, lo, y, h, col, opt); else t.box(f.u + o0, f.v + a0, lo, la, y, h, col, opt); };
    box(0, 0, len, deep, 0, 0.1, frame); // the plinth
    box(0, both ? deep / 2 - 0.02 : faces[0] === -1 ? deep - 0.04 : 0, len, 0.04, 0.1, f.h - 0.1, spine, { noInk: true }); // the spine (pegboard where things hang)
    for (const a of [0, len - 0.04]) box(a, 0, 0.04, deep, 0.1, f.h - 0.1, frame); // end panels
    box(-0.02, both ? deep / 2 - 0.1 : faces[0] === -1 ? deep - 0.14 : -0.04, len + 0.04, 0.18, f.h - 0.02, 0.2, 0x1f4fa8); // the header the section's name stands on
    const ys = th === "ladders" || th === "trim" ? [0.1] : pegs ? [0.1, 0.5, 0.92, 1.4, 1.88].filter((y) => y < f.h - 0.4) : [0.1, 0.52, 0.94, 1.36, 1.78].filter((y) => y < f.h - 0.36);
    // (leave a gap round anything you can take)
    const loot = [...p.loot, p.centre].filter((l) => l.u > f.u - 0.05 && l.u < f.u + f.w + 0.05 && l.v > f.v - 0.05 && l.v < f.v + f.d + 0.05);
    for (const dir of faces.length ? faces : [1]) {
      const F = new Face(t, f, along, dir, len, D);
      ys.forEach((y, li) => {
        const top = y + 0.035, clear = (ys[li + 1] ?? f.h - 0.05) - top, hang = pegs && li >= 2;
        if (li > 0 && !hang) { F.b(len / 2, 0, len - 0.06, D, y, 0.035, 0xb9bec6); F.b(len / 2, -0.012, len - 0.06, 0.012, y - 0.03, 0.06, li % 2 ? CREAM : YEL); } // a board, and its price strip
        const skip = (a: number) => loot.some((l) => Math.abs((l.y ?? 0) - top) < 0.25 && Math.abs((along ? l.u - f.u : l.v - f.v) - a) < 0.34 && ((dir < 0) === ((along ? l.v - f.v : l.u - f.u) < deep / 2) || !both));
        if (th === "ladders") { for (let a = 0.5, i = 0; a < len - 0.3; a += 0.75, i++) { const h = 1.7 + (i % 3) * 0.2; for (const e of [-0.19, 0.19]) F.b(a + e, D * 0.5, 0.04, 0.05, 0.1, h, i % 2 ? PALE : 0xe8792a); for (let k = 0; k < 6; k++) F.b(a, D * 0.5, 0.36, 0.03, 0.34 + k * (h - 0.4) / 5.4, 0.03, i % 2 ? PALE : 0xe8792a); } return; }
        if (th === "trim") { for (let a = 0.16, i = 0; a < len - 0.1; a += 0.13 + (i % 3) * 0.04, i++) F.b(a, D * (0.3 + (i % 4) * 0.12), 0.05 + (i % 3) * 0.025, 0.04, 0.1, 1.5 + ((i * 7) % 6) * 0.13, [PINE, 0xf0d9a0, 0xc9955a, 0xe3c078][i % 4]); F.b(len / 2, 0.02, len - 0.1, 0.03, 0.9, 0.05, frame); return; }
        level(th, F, hang ? y : top, clear, li, (k) => rnd(k + dir * 13 + li * 101), skip);
      });
    }
    return true;
  }
  if (f.kind === "rack") { // offcuts: steel uprights with arms, lengths of timber lying on them, ends showing
    for (let a = 0; a <= len + 0.01; a += len / 3) { const b = Math.min(len - 0.08, a); if (along) t.box(f.u + b, f.v + 0.04, 0.08, deep - 0.08, 0, f.h, 0x3f4652); else t.box(f.u + 0.04, f.v + b, deep - 0.08, 0.08, 0, f.h, 0x3f4652); }
    [0.45, 1.15, 1.85].forEach((y, li) => {
      if (along) t.box(f.u, f.v + 0.06, f.w, deep - 0.12, y, 0.05, 0x3f4652, N); else t.box(f.u + 0.06, f.v, deep - 0.12, f.d, y, 0.05, 0x3f4652, N);
      for (let i = 0, c = Math.floor((deep - 0.2) / 0.14); i < c; i++) for (let j = 0; j < 2; j++) {
        if (rnd(i * 5 + li * 11 + j) < 0.2) continue;
        const l = len * (0.45 + rnd(i * 3 + li * 7 + j) * 0.5), a0 = rnd(i + li + j * 3) * (len - l) * 0.3, col = [PINE, 0xc9955a, 0xf0d9a0, 0x9a5a3c][(i + li + j) % 4];
        if (along) t.box(f.u + a0, f.v + 0.1 + i * 0.14, l, 0.12, y + 0.05 + j * 0.09, 0.08, col, N); else t.box(f.u + 0.1 + i * 0.14, f.v + a0, 0.12, l, y + 0.05 + j * 0.09, 0.08, col, N);
      }
    });
    return true;
  }
  if (f.kind === "crate") { // a wire dump bin at the end of an aisle, heaped, with a price card on a pole
    for (const [a, b] of [[0, 0], [f.w - 0.05, 0], [0, f.d - 0.05], [f.w - 0.05, f.d - 0.05]]) t.box(f.u + a, f.v + b, 0.05, 0.05, 0, f.h, DARK);
    t.box(f.u, f.v, f.w, f.d, 0.12, 0.05, DARK); t.box(f.u, f.v, f.w, f.d, f.h - 0.05, 0.05, DARK, N);
    for (const [a, b, w, d] of [[0.02, 0, f.w - 0.04, 0.02], [0.02, f.d - 0.02, f.w - 0.04, 0.02], [0, 0.02, 0.02, f.d - 0.04], [f.w - 0.02, 0.02, 0.02, f.d - 0.04]]) t.box(f.u + a, f.v + b, w, d, 0.17, f.h * 0.5, trim, N);
    for (let i = 0; i < 9; i++) { const u = f.u + 0.14 + rnd(i) * (f.w - 0.4), v = f.v + 0.14 + rnd(i * 3 + 1) * (f.d - 0.4), y = f.h * 0.62 + rnd(i * 5) * 0.2;
      if (i % 3 === 0) t.round(u + 0.1, v + 0.1, y + 0.1, 0.2, 0.2, PAINTS[i % PAINTS.length], "y", N, true); else t.box(u, v, 0.2 + rnd(i * 7) * 0.1, 0.16, y, 0.14, BRANDS[i % BRANDS.length], N); }
    t.box(f.u + f.w / 2 - 0.02, f.v + f.d / 2 - 0.02, 0.04, 0.04, f.h, 0.75, DARK, N); t.box(f.u + f.w / 2 - 0.3, f.v + f.d / 2 - 0.025, 0.6, 0.05, f.h + 0.75, 0.42, YEL); t.box(f.u + f.w / 2 - 0.3, f.v + f.d / 2 - 0.03, 0.6, 0.06, f.h + 1.05, 0.12, RED, N);
    return true;
  }
  if (f.kind === "counter") { // a proper counter: a kick board, a panelled front, a worktop, a till, a bell, the paperwork
    const col = shadeOf(trim, 0.86);
    t.box(f.u + 0.03, f.v + 0.03, f.w - 0.06, f.d - 0.06, 0, 0.1, DARK); t.box(f.u, f.v, f.w, f.d, 0.1, f.h - 0.14, col);
    for (let a = 0.12; a < len - 0.5; a += 0.9) { if (along) for (const v of [f.v - 0.012, f.v + f.d]) t.box(f.u + a, v, 0.7, 0.012, 0.2, f.h - 0.4, shadeOf(trim, 0.7), N); else for (const u of [f.u - 0.012, f.u + f.w]) t.box(u, f.v + a, 0.012, 0.7, 0.2, f.h - 0.4, shadeOf(trim, 0.7), N); }
    t.box(f.u - 0.05, f.v - 0.05, f.w + 0.1, f.d + 0.1, f.h - 0.04, 0.06, 0x2a2c33);
    const at = (k: number): [number, number] => (along ? [f.u + len * k, f.v + f.d * 0.3] : [f.u + f.w * 0.3, f.v + len * k]), y = f.h + 0.02;
    { const [u, v] = at(0.72); t.box(u, v, 0.42, 0.36, y, 0.2, 0x4a4652); t.box(u + 0.04, v + 0.02, 0.34, 0.1, y + 0.2, 0.2, DARK); t.box(u + 0.08, v + 0.03, 0.26, 0.03, y + 0.24, 0.12, 0x7dff5a, { glow: true, noInk: true }); }
    { const [u, v] = at(0.3); t.round(u, v + 0.1, y + 0.03, 0.16, 0.06, YEL, "y", {}, true); t.box(u + 0.3, v, 0.3, 0.22, y, 0.05, CREAM, N); t.box(u + 0.32, v + 0.02, 0.3, 0.22, y + 0.05, 0.04, 0x9bd0e8, N); t.round(u - 0.3, v + 0.12, y + 0.06, 0.1, 0.12, RED, "y", N, true); }
    { const [u, v] = at(0.5); t.box(u, v + 0.05, 0.16, 0.1, y, 0.03, DARK, N); t.box(u + 0.2, v + 0.02, 0.07, 0.07, y, 0.11, CREAM, N); }
    return true;
  }
  return false;
}
const shadeOf = (hex: number, k: number) => { const r = Math.min(255, Math.round(((hex >> 16) & 255) * k)), g = Math.min(255, Math.round(((hex >> 8) & 255) * k)), b = Math.min(255, Math.round((hex & 255) * k)); return (r << 16) | (g << 8) | b; };
export { BLACK, CARD, WOOD, STEEL, PALE, DARK, RED, YEL, BLUE, GREEN, ORANGE, CREAM, PINE };

/** a strip of pegboard tools on a wall that isn't a shelf (over the mechanic's bench): `u0`..`u0 + len` along the back wall at `v`, hung from `y0` */
export function pegTools(t: Tools, u0: number, v: number, len: number, y0: number, rows: number) {
  const f: Fixture = { kind: "shelf", u: u0, v: v - 0.1, w: len, d: 0.1, h: 2 }, F = new Face(t, f, true, -1, len, 0.1);
  for (let r = 0; r < rows; r++) for (let a = 0.2, i = 0; a < len - 0.15; a += 0.3, i++) hung(F, i * 2 + r * 5, a, 0.07, y0 + r * 0.5);
}
