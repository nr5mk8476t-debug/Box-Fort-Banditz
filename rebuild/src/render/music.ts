// BASS & DISORDER, the music shop. RB21 (Blake): "a proper, cluttered independent instrument shop... it should feel like
// the owner has spent twenty years finding room for one more instrument", NOT a nightclub: no neon strips, no purple.
// Brick and a dark red timber shopfront outside (his photos: docs/rebuild/refs/music/front), plaster over timber
// skirting inside, honey slatwall behind the guitars, warm boards on the floor, warm-white lamps down the aisles.
// Everything here is decoration drawn from the plan: never solid, and only the OUTLINED loose things can be taken.
import type { Part } from "../sim/scene.js";
import { WALL_T, WALL_H, type Fixture, type PlacedShop } from "../sim/shops.js";
import { INST, MEZZ, FRONT } from "../sim/shops6.js";
import type { Tools } from "./stock.js";

const N: Partial<Part> = { noInk: true }, G: Partial<Part> = { noInk: true, glow: true };
const BLACK = 0x1d1c22, STEEL = 0x8a8f98, CHROME = 0xc4c8cf, GOLD = 0xe8b23a, CREAM = 0xf4efe2, LIME = 0x9fe86a, AMBER = 0xffb347, RED = 0xd0342c, WOOD = 0xa0552f, WALNUT = 0x6a3a22, MAPLE = 0xe3c078;
/** the shop's own materials: honey slatwall and its grooves, timber, dark timber, plaster, the shopfront's oxblood paint, card */
const HONEY = 0xc99a62, GROOVE = 0x9a6f42, TIMBER = 0x8a5f3a, DARKT = 0x5a3a24, PLASTER = 0x7fa596, OX = 0x7a1f1f, CARD = 0xc9a274, LAMP = 0xfff0c8;
const FINISH = [0xd0342c, 0x1f6fa8, 0xf2bd2c, 0x2f9e8f, 0x1d1c22, 0xe8792a, 0x7a4fa8, 0xe98fb0, 0x8a2a3a, 0x2f8f4e, 0xa0552f, 0x3fb6d8];
type Sign = (u: number, v: number, y: number, w: number, h: number, ry: number, text: string, board: string, ink: string, glow?: boolean) => void;
type Add = (shape: "ball" | "cyl" | "hex" | "box" | "cone", u: number, v: number, y: number, w: number, h: number, d: number, color: number, o?: Partial<Part>) => void;

/** A thing against a wall: `a` runs along it, `o` is how far its BACK stands off the wall, `lo` how thick it is. */
class Wall {
  readonly along: boolean; readonly len: number; private dir: number; private back: number;
  constructor(private t: Tools, private f: Fixture, s: PlacedShop, face = 0) {
    this.along = f.w >= f.d; this.len = this.along ? f.w : f.d;
    this.dir = face || (this.along ? (f.v + f.d / 2 > s.plan.D / 2 ? -1 : 1) : f.u + f.w / 2 > s.plan.W / 2 ? -1 : 1);
    this.back = this.along ? (this.dir < 0 ? f.v + f.d : f.v) : this.dir < 0 ? f.u + f.w : f.u;
  }
  b(a: number, o: number, la: number, lo: number, y: number, h: number, color: number, opt: Partial<Part> = N) {
    const q = this.dir < 0 ? this.back - o - lo : this.back + o;
    if (this.along) this.t.box(this.f.u + a - la / 2, q, la, lo, y, h, color, opt); else this.t.box(q, this.f.v + a - la / 2, lo, la, y, h, color, opt);
  }
  /** a disc flat to the wall, its middle at (`a`, `y`), its back `o` off the wall */
  disc(a: number, o: number, y: number, dia: number, thick: number, color: number, opt: Partial<Part> = N, six = true) {
    const q = this.back + this.dir * (o + thick / 2);
    if (this.along) this.t.round(this.f.u + a, q, y, dia, thick, color, "v", opt, six); else this.t.round(q, this.f.v + a, y, dia, thick, color, "u", opt, six);
  }
}
/** a guitar hung by its head on a hook you can see: `y` is the bottom of its body. `kind` 0 electric, 1 acoustic, 2 bass */
function guitar(W: Wall, k: number, a: number, y: number, kind = 0) {
  const o = 0.07, nk = kind === 2 ? 0.74 : kind === 1 ? 0.5 : 0.58;
  let top = y + 0.42;
  if (kind === 1) { // an acoustic: a big round body in a wood colour, a dark sound hole, a bridge, a pale edge
    const c = [0xd9a55a, 0xc8843c, 0x8a4a2a, 0xe3c078, 0x2a2622][k % 5];
    W.disc(a, o, y + 0.2, 0.42, 0.09, c, N, false); W.disc(a, o, y + 0.44, 0.32, 0.09, c, N, false);
    W.disc(a, o + 0.09, y + 0.36, 0.11, 0.006, BLACK, N, false); W.b(a, o + 0.09, 0.16, 0.012, y + 0.13, 0.035, WALNUT); W.b(a + 0.09, o + 0.09, 0.09, 0.006, y + 0.26, 0.12, k % 2 ? BLACK : 0x7a2a1a);
    top = y + 0.56;
  } else {
    const c = FINISH[k % FINISH.length], shape = k % 4, pale = c === BLACK ? CREAM : BLACK;
    if (shape === 3) { W.b(a - 0.09, o, 0.11, 0.045, y, 0.42, c); W.b(a + 0.09, o, 0.11, 0.045, y, 0.42, c); W.b(a, o, 0.2, 0.045, y + 0.3, 0.2, c); } // a pointy one
    else if (shape === 2) { W.b(a, o, 0.3, 0.045, y, 0.36, c); W.b(a - 0.11, o, 0.08, 0.045, y + 0.36, 0.1, c); W.b(a + 0.1, o, 0.08, 0.045, y + 0.36, 0.06, c); W.b(a + 0.03, o + 0.045, 0.14, 0.008, y + 0.08, 0.2, pale === BLACK ? CREAM : 0xe9e4d8); } // a slab with two horns
    else { W.disc(a, o, y + 0.17, 0.34, 0.05, c, N, false); W.disc(a, o, y + 0.36, 0.26, 0.05, c, N, false); if (shape === 1) W.disc(a, o + 0.05, y + 0.22, 0.1, 0.006, BLACK); else W.b(a + 0.05, o + 0.05, 0.1, 0.006, y + 0.1, 0.16, pale); }
    W.b(a, o + 0.045, 0.07, 0.012, y + 0.07, 0.03, CHROME); W.b(a, o + 0.045, 0.06, 0.012, y + 0.2, 0.022, BLACK);
  }
  W.b(a, o + 0.01, 0.045, 0.03, top, nk, k % 3 ? WALNUT : MAPLE);
  W.b(a, o + 0.01, 0.08, 0.03, top + nk, 0.14, kind === 1 ? WALNUT : k % 2 ? FINISH[k % FINISH.length] : BLACK);
  hook(W, a, top + nk - 0.02);
}
/** a wall hook: a plate in a slat's groove and a prong sticking out */
function hook(W: Wall, a: number, y: number) { W.b(a, 0.04, 0.07, 0.012, y - 0.03, 0.1, CHROME); W.b(a, 0.04, 0.025, 0.11, y, 0.025, CHROME); }
/** honey-coloured slatwall behind a section: the board, and the dark grooves across it that the hooks sit in */
function slat(W: Wall, h: number, y0 = 0.16) {
  W.b(W.len / 2, 0, W.len, 0.04, y0, h - y0, HONEY, {});
  for (let y = y0 + 0.22; y < h - 0.1; y += 0.27) W.b(W.len / 2, 0.04, W.len - 0.04, 0.006, y, 0.03, GROOVE);
  W.b(W.len / 2, 0, W.len + 0.06, 0.07, h - 0.03, 0.09, DARKT, {}); for (const a of [0.03, W.len - 0.03]) W.b(a, 0, 0.06, 0.06, y0, h - y0, DARKT);
}
/** a shelf bracket you can see: an upright strip and an arm under the board */
function bracket(W: Wall, a: number, y: number, reach: number) { W.b(a, 0.04, 0.03, 0.012, y - 0.26, 0.26, STEEL); W.b(a, 0.04, 0.03, reach, y - 0.03, 0.03, STEEL); }

/** The sections on the walls and the counter. Returns false if this fixture isn't one of them. */
export function musicFixture(t: Tools, s: PlacedShop, f: Fixture, n: number): boolean {
  const p = s.plan;
  const loot = [...p.loot, p.centre].filter((l) => l.u > f.u - 0.25 && l.u < f.u + f.w + 0.25 && l.v > f.v - 0.2 && l.v < f.v + f.d + 0.2);
  if (f.kind === "shelf") {
    const W = new Wall(t, f, s), pos = (l: { u: number; v: number }) => (W.along ? l.u - f.u : l.v - f.v), free = (a: number, y: number, r = 0.4) => !loot.some((l) => Math.abs(pos(l) - a) < r && Math.abs((l.y ?? 0) - y) < 0.75);
    slat(W, f.h);
    if (f.label === "GUITARS") { // little amps along the floor, cases tucked in at the ends, then two STAGGERED rows of electrics and acoustics
      const stood = loot.map(pos);
      [...stood, ...[0.45 + 0.9, 3.5].filter((a) => !stood.some((b) => Math.abs(a - b) < 0.7))].forEach((a, i) => {
        const c = [BLACK, 0xb98a4a, 0x7a1f1f, 0x2a3f5a][i % 4];
        W.b(a, 0.02, 0.62, 0.44, 0, 0.53, c, {}); W.b(a, 0.46, 0.52, 0.012, 0.06, 0.34, c === BLACK ? 0x4a4652 : 0x6a5a3a); W.b(a, 0.46, 0.56, 0.014, 0.42, 0.07, c === BLACK ? CHROME : 0x3a2a20); // the cabinet, its grille cloth, its control strip
        for (let k = 0; k < 4; k++) W.b(a - 0.18 + k * 0.1, 0.474, 0.035, 0.016, 0.435, 0.035, c === BLACK ? BLACK : CREAM); W.b(a + 0.23, 0.474, 0.025, 0.012, 0.44, 0.025, RED, G);
        W.b(a, 0.14, 0.3, 0.1, 0.53, 0.03, BLACK);
      });
      W.b(0.2, 0.03, 0.32, 0.13, 0, 1.12, BLACK, {}); for (const y of [0.3, 0.8]) W.b(0.2, 0.16, 0.06, 0.012, y, 0.04, CHROME); W.b(0.2, 0.16, 0.14, 0.02, 1.0, 0.03, BLACK); // a hard case stood on end
      W.b(W.len - 0.22, 0.03, 0.34, 0.15, 0, 1.05, 0xb98a4a, {}); for (const y of [0.25, 0.75]) W.b(W.len - 0.22, 0.18, 0.06, 0.012, y, 0.04, GOLD); W.b(W.len - 0.22, 0.18, 0.34, 0.006, 0.5, 0.04, WALNUT);
      for (let a = 0.62, i = 0; a < W.len - 0.5; a += 0.46, i++) { if (stood.some((b) => Math.abs(a - b) < 0.36)) continue; guitar(W, i * 5 + n, a, 0.72 + (i % 2) * 0.12, i % 3 === 1 ? 1 : 0); }
      for (let a = 0.34, i = 0; a < W.len - 0.2; a += 0.5, i++) { const y = 1.86 + (i % 2 ? -0.14 : 0);
        if (i === 6) { hook(W, a, y + 0.98); W.b(a, 0.04, 0.2, 0.008, y + 0.5, 0.13, CREAM); W.b(a, 0.048, 0.14, 0.006, y + 0.55, 0.04, RED); continue; } // (sold: the hook, and a card)
        guitar(W, i * 7 + 3 + n, a, y, i % 4 === 2 ? 1 : i % 5 === 4 ? 2 : 0); }
      return true;
    }
    if (f.label === "BASSES") {
      for (let a = 0.42, i = 0; a < W.len - 0.3; a += 0.6, i++) if (free(a, 0.5)) guitar(W, i * 5 + n, a, 0.4 + (i % 2) * 0.1, 2);
      W.b(W.len / 2, 0.04, W.len - 0.1, 0.34, 2.0, 0.035, TIMBER, {});
      for (let a = 0.5, i = 0; a < W.len - 0.3; a += 0.9, i++) { bracket(W, a - 0.45, 2.0, 0.3); W.b(a, 0.08, 0.42, 0.24, 2.035, 0.22 + (i % 3) * 0.05, [0x8a2a3a, 0x2a3f5a, 0x34303c][i % 3]); W.b(a, 0.32, 0.3, 0.008, 2.08, 0.12, CREAM); } // boxed amps on the top shelf, on brackets
      return true;
    }
    if (f.label === "CYMBALS") {
      for (let a = 0.45, i = 0; a < W.len - 0.3; a += 0.66, i++) for (let r = 0; r < 3; r++) {
        const y = 0.72 + r * 0.62 + (i % 2) * 0.1, dia = [0.5, 0.44, 0.36, 0.56][(i + r) % 4];
        if (!free(a, y - 0.3, 0.45)) continue;
        W.disc(a, 0.1, y, dia, 0.014, (i + r) % 5 === 0 ? 0xc9955a : GOLD, N, false); W.disc(a, 0.114, y, dia * 0.26, 0.02, 0xf2cf5a, N, false); W.b(a, 0.04, 0.02, 0.1, y - 0.01, 0.02, CHROME);
      }
      for (let a = 0.5; a < W.len - 0.3; a += 1.3) { W.b(a, 0.04, 0.9, 0.3, 0.16, 0.035, TIMBER, {}); for (let j = 0; j < 4; j++) W.disc(a - 0.3 + j * 0.2, 0.1, 0.32, 0.22, 0.14, [RED, 0x1f6fa8, BLACK, 0x2f9e8f][j], N, false); } // snares and toms on their sides along the bottom
      return true;
    }
    // STRINGS AND THINGS, behind the till: packets of strings on pegs, straps hanging, leads coiled on hooks, and the
    // work top under them with a guitar half restrung on a mat
    for (let r = 0; r < 4; r++) for (let a = 0.22, i = 0; a < W.len - 0.15; a += 0.2, i++) {
      const y = 1.3 + r * 0.29, kind = Math.floor(a / 1.24) % 3;
      if (!free(a, y - 0.3, 0.3) || (i * 7 + r * 3) % 11 === 0) continue;
      if (kind === 2) { W.disc(a, 0.05, y + 0.1, 0.17, 0.035, [BLACK, 0xe8792a, 0x1f6fa8][i % 3], N, false); W.disc(a, 0.06, y + 0.1, 0.07, 0.04, GROOVE); W.b(a, 0.04, 0.02, 0.06, y + 0.17, 0.02, CHROME); } // a coiled lead on its hook
      else if (kind === 1 && r < 2) { if (r === 0) { W.b(a, 0.05, 0.07, 0.02, y, 0.86, [0x7a1f1f, 0x2a3f5a, 0xe8b23a, BLACK, 0x2f8f4e][i % 5]); W.b(a, 0.07, 0.075, 0.012, y + 0.3, 0.05, CREAM); W.b(a, 0.04, 0.02, 0.06, y + 0.84, 0.02, CHROME); } } // a strap, hanging full length
      else if (kind !== 1) { W.b(a, 0.05, 0.15, 0.012 + (i % 3) * 0.012, y, 0.17, [0xf2bd2c, RED, CREAM, 0xe8792a][(i + r) % 4]); W.b(a, 0.075, 0.1, 0.006, y + 0.05, 0.05, BLACK); } // a packet of strings
    }
    W.b(W.len / 2, 0.04, W.len - 0.08, 0.42, 0.12, 0.8, 0x6a4a30, {}); W.b(W.len / 2, 0.03, W.len - 0.04, 0.46, 0.92, 0.05, TIMBER, {}); // cupboards, and the work top
    for (let a = 0.6; a < W.len - 0.3; a += 1.02) { W.b(a, 0.46, 0.9, 0.008, 0.2, 0.64, DARKT); W.b(a + 0.36, 0.47, 0.03, 0.02, 0.5, 0.12, CHROME); }
    { const a = W.len * 0.5 + 0.9, y = 0.97; // the half-restrung guitar, flat on its back on a work mat
      W.b(a, 0.06, 1.3, 0.36, y, 0.012, 0x2f5a4a); W.b(a - 0.3, 0.1, 0.4, 0.3, y + 0.012, 0.05, 0x1f6fa8); W.b(a - 0.3, 0.16, 0.18, 0.1, y + 0.062, 0.008, CREAM); W.b(a + 0.22, 0.21, 0.66, 0.06, y + 0.02, 0.03, MAPLE); W.b(a + 0.6, 0.19, 0.14, 0.1, y + 0.02, 0.03, 0x1f6fa8);
      for (let k = 0; k < 3; k++) W.b(a + 0.1, 0.215 + k * 0.016, 0.9, 0.006, y + 0.052, 0.006, CHROME); W.disc(a - 0.72, 0.2, y + 0.02, 0.2, 0.012, CHROME, N, false); W.b(a - 0.55, 0.3, 0.14, 0.04, y + 0.012, 0.02, RED); // three strings on, the rest in a coil, the cutters
    }
    for (let a = 0.3, i = 0; a < W.len * 0.5; a += 0.34, i++) { if (!free(a, 1.0, 0.36)) continue; if (i % 4 === 1) { W.disc(a, 0.2, 1.06, 0.16, 0.18, 0x5a6068); for (let j = 0; j < 4; j++) W.b(a - 0.04 + j * 0.028, 0.14 + (j % 2) * 0.05, 0.014, 0.014, 1.12, 0.3, MAPLE); } else W.b(a, 0.1, 0.24, 0.2, 0.97, 0.08 + (i % 3) * 0.04, FINISH[(i * 5) % FINISH.length]); }
    return true;
  }
  if (f.kind === "case") { // the counter: a panelled timber front with a glass pedal display let into it, a worn top, a till, a jar of plectrums
    const along = f.w >= f.d, len = along ? f.w : f.d, deep = along ? f.d : f.w;
    const bx = (a: number, o: number, la: number, lo: number, y: number, h: number, col: number, opt: Partial<Part> = N) => (along ? t.box(f.u + a, f.v + o, la, lo, y, h, col, opt) : t.box(f.u + o, f.v + a, lo, la, y, h, col, opt));
    bx(0.03, 0.03, len - 0.06, deep - 0.06, 0, 0.12, DARKT, {}); bx(0, 0, len, deep, 0.12, 0.3, 0x6a4a30, {});
    bx(0.04, 0.04, len - 0.08, deep - 0.08, 0.42, 0.03, 0x3a2a20); bx(0.04, deep * 0.42, len - 0.08, deep * 0.58 - 0.04, 0.68, 0.025, 0x3a2a20); // two steps of display inside
    bx(0.04, deep - 0.05, len - 0.08, 0.02, 0.42, f.h - 0.46, 0x6a4a30); // its back (the front is clear glass: you see straight in)
    bx(-0.03, -0.03, len + 0.06, deep + 0.06, f.h - 0.05, 0.05, TIMBER, {}); bx(len * 0.3, 0.02, len * 0.42, deep * 0.5, f.h + 0.001, 0.004, 0xb08458); // the top, and where twenty years of elbows have rubbed it pale
    for (const a of [0, len - 0.06]) bx(a, 0, 0.06, deep, 0.42, f.h - 0.47, 0x6a4a30, {});
    for (let a = 1.3; a < len - 0.5; a += 1.3) bx(a, 0, 0.05, 0.05, 0.42, f.h - 0.47, DARKT);
    bx(0.08, 0.06, len - 0.16, 0.03, f.h - 0.1, 0.03, LAMP, G); // a warm strip light inside
    for (let a = 0.18, i = 0; a < len - 0.2; a += 0.21, i++) for (let r = 0; r < 2; r++) { const c = FINISH[(i * 3 + r * 5) % FINISH.length], y = 0.45 + r * 0.255, o = 0.1 + r * 0.34; // pedals: a box, a footswitch, two knobs, a label
      bx(a, o, 0.13, 0.2, y, 0.05, c); bx(a + 0.035, o + 0.03, 0.06, 0.06, y + 0.05, 0.014, CHROME); for (const e of [0.022, 0.078]) bx(a + e, o + 0.13, 0.03, 0.03, y + 0.05, 0.02, c === BLACK ? CREAM : BLACK); bx(a + 0.02, o, 0.09, 0.012, y + 0.01, 0.03, CREAM); }
    const clear = (a: number) => !loot.some((l) => Math.abs((along ? l.u - f.u : l.v - f.v) - a) < 0.5);
    if (clear(0.55)) { bx(0.3, 0.2, 0.5, 0.45, f.h, 0.16, BLACK, {}); bx(0.34, 0.26, 0.42, 0.3, f.h + 0.16, 0.2, 0x4a4652); bx(0.38, 0.24, 0.34, 0.02, f.h + 0.2, 0.12, LIME, G); for (let k = 0; k < 6; k++) bx(0.36 + (k % 3) * 0.12, 0.5 + Math.floor(k / 3) * 0.06, 0.08, 0.04, f.h + 0.16, 0.012, CREAM); } // the till
    if (clear(len - 0.5)) { t.round(along ? f.u + len - 0.5 : f.u + deep / 2, along ? f.v + deep / 2 : f.v + len - 0.5, f.h + 0.09, 0.16, 0.18, 0x9bd0e8, "y", N, true); bx(len - 0.95, 0.25, 0.26, 0.34, f.h, 0.02, CREAM); }
    return true;
  }
  if (f.kind === "inst") { instrument(t, f, n); return true; }
  return false;
}

/** a loudspeaker's cone: a dark ring, a paler cone, a dust cap. `axis`: which way it faces */
function cone(t: Tools, u: number, v: number, y: number, dia: number, axis: "u" | "v", out: number) {
  const k = axis === "u" ? [out, 0] : [0, out];
  t.round(u, v, y, dia, 0.03, BLACK, axis, N, false); t.round(u + k[0] * 0.012, v + k[1] * 0.012, y, dia * 0.8, 0.03, 0x4a4652, axis, N, false); t.round(u + k[0] * 0.02, v + k[1] * 0.02, y, dia * 0.3, 0.03, 0x1d1c22, axis, N, true);
}
/** a cymbal on a stand */
function cymbalOn(t: Tools, u: number, v: number, y: number, dia: number) {
  t.box(u - 0.012, v - 0.012, 0.024, 0.024, 0, y, CHROME); t.round(u, v, y + 0.01, dia, 0.014, GOLD, "y", N, false); t.round(u, v, y + 0.025, dia * 0.26, 0.02, 0xf2cf5a, "y", N, true);
  for (const [a, b] of [[0.16, 0], [-0.1, 0.13], [-0.1, -0.13]]) t.box(u + Math.min(0, a) - 0.01, v + Math.min(0, b) - 0.01, Math.abs(a) + 0.02, Math.abs(b) + 0.02, 0.02, 0.02, CHROME);
}

/** An instrument standing on the floor, inside its fixture's footprint. */
function instrument(t: Tools, f: Fixture, n: number) {
  const { u, v, w, d, h } = f, cu = u + w / 2, cv = v + d / 2, st = f.style ?? 0;
  if (st === INST.ampStack) { // two speaker cabinets and a head, facing the door (-v) and the back: gold piping, a row of knobs
    const ch = (h - 0.28) / 2;
    for (let k = 0; k < 2; k++) {
      t.box(u, v, w, d, k * ch + 0.02, ch - 0.02, BLACK); t.box(u + 0.06, v - 0.012, w - 0.12, 0.012, k * ch + 0.08, ch - 0.14, 0x3a3640, N); t.box(u + 0.06, v + d, w - 0.12, 0.012, k * ch + 0.08, ch - 0.14, 0x3a3640, N);
      t.box(u + 0.04, v - 0.016, w - 0.08, 0.012, k * ch + ch - 0.06, 0.018, GOLD, N);
      for (const a of [0.27, 0.73]) for (const b of [0.3, 0.72]) cone(t, u + w * a, v - 0.02, k * ch + ch * b, Math.min(0.3, ch * 0.4), "v", -1);
      for (const [a, b] of [[0, 0], [w - 0.07, 0], [0, d - 0.07], [w - 0.07, d - 0.07]]) t.box(u + a - 0.006, v + b - 0.006, 0.082, 0.082, k * ch + 0.02, 0.07, CHROME, N);
    }
    const hy = ch * 2;
    t.box(u + 0.1, v + 0.06, w - 0.2, d - 0.12, hy, 0.26, BLACK); t.box(u + 0.14, v + 0.045, w - 0.28, 0.02, hy + 0.04, 0.1, GOLD, N);
    for (let k = 0; k < 7; k++) t.round(u + 0.24 + k * ((w - 0.48) / 6), v + 0.03, hy + 0.09, 0.05, 0.03, BLACK, "v", N, true);
    t.box(u + w - 0.24, v + 0.04, 0.04, 0.02, hy + 0.17, 0.04, RED, G); t.box(u + w / 2 - 0.2, v + 0.3, 0.4, 0.04, hy + 0.26, 0.03, 0x4a4652, N);
    return;
  }
  if (st === INST.bigAmp) { // THE BIG AMP: a full stack against the wall, facing the room: four big cones, a head with ONE enormous dial
    const out = u + w / 2 > 7 ? -1 : 1, face = out > 0 ? u + w : u, ch = (h - 0.42) / 2, fb = (o: number, t0: number) => (out > 0 ? face + o : face - o - t0);
    for (let k = 0; k < 2; k++) {
      t.box(u, v, w, d, k * ch + 0.03, ch - 0.03, BLACK, { bold: true }); t.box(fb(0, 0.014), v + 0.08, 0.014, d - 0.16, k * ch + 0.1, ch - 0.18, 0x4a4652, N);
      t.box(fb(0.004, 0.014), v + 0.05, 0.014, d - 0.1, k * ch + ch - 0.07, 0.022, GOLD, N);
      for (const a of [0.27, 0.73]) cone(t, face + out * 0.02, v + d * a, k * ch + ch * 0.5, Math.min(0.56, ch * 0.72), "u", out);
    }
    const hy = ch * 2;
    t.box(u + 0.08, v + 0.1, w - 0.16, d - 0.2, hy, 0.4, BLACK, { bold: true }); t.box(fb(-0.07, 0.02), v + 0.16, 0.02, d - 0.32, hy + 0.06, 0.26, GOLD, N);
    t.round(face - out * 0.03, v + d * 0.3, hy + 0.19, 0.24, 0.05, BLACK, "u", {}, false); t.box(fb(-0.01, 0.02), v + d * 0.3 - 0.015, 0.02, 0.03, hy + 0.19, 0.11, CREAM, N); // the dial, and its pointer
    for (let k = 0; k < 4; k++) t.round(face - out * 0.04, v + d * (0.55 + k * 0.1), hy + 0.13, 0.07, 0.04, BLACK, "u", N, true);
    for (let k = 0; k < 3; k++) t.box(fb(-0.05, 0.02), v + d * (0.56 + k * 0.12), 0.02, 0.07, hy + 0.25, 0.05, [RED, AMBER, LIME][k], G);
    t.box(fb(0.03, 0.012), v + d * 0.5 - 0.22, 0.012, 0.44, hy - 0.42, 0.26, CREAM, N); t.box(fb(0.042, 0.006), v + d * 0.5 - 0.17, 0.006, 0.34, hy - 0.3, 0.03, RED, N); t.box(fb(0.042, 0.006), v + d * 0.5 - 0.17, 0.006, 0.26, hy - 0.37, 0.025, BLACK, N); // a hand-written card taped to the grille
    return;
  }
  if (st === INST.pa) { // a PA speaker on a tripod
    t.box(cu - 0.02, cv - 0.02, 0.04, 0.04, 0, h - 0.75, CHROME, N);
    for (const [a, b] of [[0.34, 0], [-0.2, 0.28], [-0.2, -0.28]]) t.box(cu + Math.min(0, a) - 0.015, cv + Math.min(0, b) - 0.015, Math.abs(a) + 0.03, Math.abs(b) + 0.03, 0.03, 0.03, BLACK, N);
    t.box(cu - 0.26, cv - 0.22, 0.52, 0.44, h - 0.78, 0.78, BLACK); cone(t, cu, cv - 0.235, h - 0.5, 0.36, "v", -1); t.box(cu - 0.14, cv - 0.235, 0.28, 0.012, h - 0.2, 0.1, 0x4a4652, N);
    return;
  }
  if (st === INST.drumKit) { // a five-piece kit facing the door: the bass drum, snare, two toms on it, a floor tom, hats, two cymbals, a stool
    const c = [0xc8261e, 0x2f9e8f, 0x7a4fa8][n % 3], rim = CHROME, drum = (x: number, z: number, y: number, dia: number, ht: number) => { t.round(x, z, y + ht / 2, dia, ht, c, "y", {}, false); t.round(x, z, y + ht + 0.008, dia + 0.02, 0.022, rim, "y", N, false); t.round(x, z, y + ht + 0.022, dia - 0.03, 0.01, CREAM, "y", N, false); };
    t.round(cu, v + 0.42, 0.33, 0.6, 0.42, c, "v", {}, false); t.round(cu, v + 0.2, 0.33, 0.62, 0.03, rim, "v", N, false); t.round(cu, v + 0.19, 0.33, 0.54, 0.02, CREAM, "v", N, false); t.round(cu, v + 0.18, 0.33, 0.2, 0.02, BLACK, "v", N, true);
    drum(cu - 0.2, v + 0.46, 0.7, 0.28, 0.2); drum(cu + 0.2, v + 0.46, 0.7, 0.32, 0.22); t.box(cu - 0.02, v + 0.44, 0.04, 0.04, 0.62, 0.12, CHROME, N);
    drum(cu - 0.52, v + 0.92, 0.5, 0.36, 0.14); for (const a of [-0.1, 0.1]) t.box(cu - 0.52 + a - 0.012, v + 0.9, 0.024, 0.024, 0, 0.5, CHROME, N);
    drum(cu + 0.56, v + 0.98, 0.26, 0.42, 0.36); for (const a of [-0.17, 0.17]) t.box(cu + 0.56 + a - 0.012, v + 0.98, 0.024, 0.024, 0, 0.3, CHROME, N);
    cymbalOn(t, cu - 0.72, v + 0.5, 0.86, 0.34); t.round(cu - 0.72, v + 0.5, 0.83, 0.34, 0.014, GOLD, "y", N, false);
    cymbalOn(t, cu - 0.4, v + 0.16, 1.16, 0.44); cymbalOn(t, cu + 0.62, v + 0.3, 1.2, 0.52);
    t.round(cu, v + d - 0.16, 0.5, 0.34, 0.08, BLACK, "y", {}, false); t.box(cu - 0.025, v + d - 0.185, 0.05, 0.05, 0, 0.46, CHROME, N);
    for (const [a, b] of [[0.2, 0], [-0.12, 0.16], [-0.12, -0.16]]) t.box(cu + Math.min(0, a) - 0.012, v + d - 0.16 + Math.min(0, b) - 0.012, Math.abs(a) + 0.024, Math.abs(b) + 0.024, 0.02, 0.025, CHROME, N); // the throne's feet
    t.box(cu - 0.06, v + 0.62, 0.12, 0.3, 0.012, 0.03, CHROME, N); t.box(cu - 0.045, v + 0.66, 0.09, 0.22, 0.045, 0.02, BLACK, N); t.box(cu - 0.012, v + 0.62, 0.024, 0.024, 0.03, 0.26, CHROME, N); t.round(cu, v + 0.66, 0.27, 0.07, 0.06, CREAM, "v", N, true); // the kick pedal and its beater
    t.round(cu + 0.72, v + d - 0.2, 0.15, 0.2, 0.3, 0x5a6068, "y", {}, true); for (let k = 0; k < 5; k++) t.box(cu + 0.67 + (k % 3) * 0.04, v + d - 0.25 + (k % 2) * 0.07, 0.014, 0.014, 0.2, 0.3 + (k % 2) * 0.05, MAPLE, N); // a bucket of sticks
    return;
  }
  if (st === INST.keyboard) { // a keyboard on an X stand, its keys to the +u side
    for (const b of [0.1, d - 0.14]) { t.box(u + 0.2, v + b, 0.05, 0.04, 0, h - 0.1, BLACK, { noInk: true, rz: 0 }); t.box(u + w - 0.25, v + b, 0.05, 0.04, 0, h - 0.1, BLACK, N); t.box(u + 0.2, v + b, w - 0.4, 0.04, h * 0.45, 0.04, BLACK, N); }
    t.box(u, v - 0.04, w, d + 0.08, h - 0.1, 0.1, BLACK); t.box(u + 0.04, v + d * 0.35, w - 0.08, d * 0.65, h, 0.012, CREAM, N);
    for (let k = 0, c = Math.floor((w - 0.1) / 0.07); k < c; k++) { if (k % 7 === 2 || k % 7 === 6) continue; t.box(u + 0.07 + k * 0.07, v + d * 0.35, 0.035, d * 0.36, h + 0.012, 0.012, BLACK, N); }
    t.box(u + w / 2 - 0.14, v, 0.28, 0.1, h, 0.012, 0x9bd0e8, G); for (let k = 0; k < 5; k++) t.round(u + 0.12 + k * 0.08, v + 0.06, h + 0.012, 0.04, 0.024, n % 2 ? RED : CHROME, "y", N, true);
    return;
  }
  if (st === INST.upright) { // an upright piano against the back wall, its keys towards the room (-v)
    const c = [0x1d1c22, WALNUT, 0x7a1f2a][n % 3], kd = 0.26;
    t.box(u, v + kd, w, d - kd, 0, h, c); t.box(u - 0.03, v + kd - 0.03, w + 0.06, d - kd + 0.06, h, 0.04, c);
    t.box(u, v, w, kd + 0.02, 0.6, 0.14, c); t.box(u + 0.06, v + 0.01, w - 0.12, kd - 0.03, 0.74, 0.012, CREAM, N);
    for (let k = 0, m = Math.floor((w - 0.14) / 0.075); k < m; k++) { if (k % 7 === 2 || k % 7 === 6) continue; t.box(u + 0.09 + k * 0.075, v + 0.1, 0.035, kd - 0.12, 0.752, 0.012, BLACK, N); }
    for (const a of [0.04, w - 0.12]) t.box(u + a, v + 0.02, 0.08, 0.1, 0, 0.6, c, N);
    t.box(u + w / 2 - 0.3, v + kd - 0.02, 0.6, 0.02, 0.86, 0.28, c === 0x1d1c22 ? 0x34303c : shadeOf(c, 0.8), N); t.box(u + w / 2 - 0.2, v + kd - 0.035, 0.4, 0.012, 0.9, 0.2, CREAM, N); // the desk, and a page on it
    for (const a of [-0.1, 0.06]) t.box(u + w / 2 + a, v + kd - 0.1, 0.045, 0.1, 0.03, 0.02, GOLD, N);
    return;
  }
  if (st === INST.harp) { // a gold concert harp: the pillar, the curved neck, the slanting soundboard, the strings
    t.box(cu - 0.3, cv - 0.2, 0.6, 0.4, 0, 0.1, GOLD); t.box(cu - 0.34, cv - 0.05, 0.09, 0.1, 0.1, h - 0.2, GOLD); t.box(cu - 0.37, cv - 0.07, 0.15, 0.14, h - 0.14, 0.14, 0xf2cf5a);
    t.box(cu - 0.3, cv - 0.04, 0.7, 0.08, h - 0.36, 0.1, GOLD, { rz: 0 }); t.box(cu + 0.22, cv - 0.04, 0.2, 0.08, h - 0.52, 0.2, GOLD, N);
    t.box(cu + 0.06, cv - 0.07, 0.14, 0.14, 0.1, h * 0.62, WOOD, { rz: -0.34 });
    for (let k = 0; k < 9; k++) t.box(cu - 0.22 + k * 0.055, cv - 0.005, 0.01, 0.01, 0.3 + k * 0.08, h - 0.66 - k * 0.075, k % 4 === 0 ? RED : CREAM, N);
    return;
  }
  if (st === INST.doubleBass) { // a double bass leaning on its stand, its front to the room (-u)
    const fu = u - 0.02;
    t.round(fu + 0.2, cv, 0.5, 0.6, 0.2, WOOD, "u", {}, false); t.round(fu + 0.2, cv, 0.98, 0.46, 0.2, WOOD, "u", {}, false); t.box(fu + 0.1, cv - 0.2, 0.2, 0.4, 0.6, 0.3, WOOD, N);
    t.box(fu + 0.06, cv - 0.035, 0.05, 0.07, 0.5, h - 0.62, BLACK, N); t.box(fu + 0.08, cv - 0.045, 0.1, 0.09, h - 0.24, 0.24, WALNUT); t.box(fu + 0.05, cv - 0.07, 0.05, 0.14, 0.62, 0.03, MAPLE, N); t.box(fu + 0.07, cv - 0.04, 0.04, 0.08, 0.2, 0.3, BLACK, N);
    t.box(fu + 0.18, cv - 0.012, 0.024, 0.024, 0, 0.2, CHROME, N); t.box(u + 0.3, v + 0.04, 0.3, d - 0.08, 0, 0.04, BLACK, N);
    return;
  }
  if (st === INST.timpani) { // two copper kettle drums on legs
    for (const a of [0.25, 0.75]) { const x = u + w * a, dia = w * 0.44;
      t.round(x, cv, h - 0.24, dia, 0.4, 0xc87f4a, "y", {}, false); t.round(x, cv, h - 0.5, dia * 0.7, 0.14, 0xb56a3a, "y", N, false); t.round(x, cv, h - 0.03, dia + 0.03, 0.03, CHROME, "y", N, false); t.round(x, cv, h - 0.01, dia - 0.03, 0.012, CREAM, "y", N, false);
      for (const [p, q] of [[0.3, 0], [-0.16, 0.26], [-0.16, -0.26]]) t.box(x + p - 0.02, cv + q - 0.02, 0.04, 0.04, 0, h - 0.5, BLACK, N); }
    return;
  }
  if (st === INST.marimba) { // a marimba down the left wall: a frame on wheels, wooden bars getting shorter, gold pipes under them
    for (const b of [0.06, d - 0.12]) for (const a of [0.06, w - 0.12]) t.box(u + a, v + b, 0.06, 0.06, 0, h - 0.08, BLACK, N);
    t.box(u + 0.04, v + 0.04, w - 0.08, d - 0.08, h - 0.12, 0.05, BLACK);
    const c = Math.floor((d - 0.2) / 0.105);
    for (let k = 0; k < c; k++) { const l = (w - 0.16) * (1 - (k / c) * 0.5); t.box(u + 0.1, v + 0.12 + k * 0.105, l, 0.085, h - 0.06, 0.03, k % 2 ? 0x8a3a22 : WOOD, N); if (k % 2 === 0) t.round(u + 0.1 + l * 0.5, v + 0.16 + k * 0.105, h - 0.3 - (0.4 - (k / c) * 0.26) / 2, 0.08, 0.4 - (k / c) * 0.26, GOLD, "y", N, true); }
    return;
  }
  if (st === INST.stool) { // a round stool somebody was just sitting on
    t.round(cu, cv, h - 0.04, w, 0.08, 0x7a1f1f, "y", {}, false);
    for (const [a, b] of [[0.14, 0.14], [-0.14, 0.14], [0.14, -0.14], [-0.14, -0.14]]) t.box(cu + a - 0.02, cv + b - 0.02, 0.04, 0.04, 0, h - 0.08, CHROME, N);
    t.round(cu, cv, 0.2, w * 0.9, 0.02, CHROME, "y", N, true);
    return;
  }
  if (st === INST.rack) { // a low two-sided floor rack: guitars stood in padded slots down both sides, spare stock in boxes underneath
    const lng = d >= w, len = lng ? d : w, bx = (a: number, o: number, la: number, lo: number, y: number, hh: number, col: number, opt: Partial<Part> = N) => (lng ? t.box(u + o, v + a, lo, la, y, hh, col, opt) : t.box(u + a, v + o, la, lo, y, hh, col, opt));
    bx(0, 0, len, w, 0, 0.1, DARKT, {}); bx(0.04, w / 2 - 0.03, len - 0.08, 0.06, 0.1, h - 0.1, TIMBER, {}); // the base, and the spine
    for (const a of [0, len - 0.06]) bx(a, 0.06, 0.06, w - 0.12, 0.1, h * 0.55, DARKT, {});
    bx(0, 0.02, len, 0.05, 0.42, 0.05, BLACK); bx(0, w - 0.07, len, 0.05, 0.42, 0.05, BLACK); // the padded rails the bodies lean on
    for (let a = 0.26, i = 0; a < len - 0.2; a += 0.34, i++) for (const side of [0, 1]) {
      const k = i * 3 + side * 5 + n;
      if (k % 9 === 4) { bx(a - 0.06, side ? w - 0.2 : 0.12, 0.12, 0.08, 0.5, 0.012, CREAM); continue; } // (one has sold: its slot is empty, a card where it stood)
      const c = FINISH[k % FINISH.length], o = side ? w - 0.33 : 0.09;
      const q = side ? w - 0.2 : 0.2, rd = (y: number, dia: number, col: number, th = 0.07) => (lng ? t.round(u + q, v + a, y, dia, th, col, "u", N, false) : t.round(u + a, v + q, y, dia, th, col, "v", N, false));
      rd(0.3, 0.34, c); rd(0.5, 0.25, c); rd(0.36, 0.1, k % 2 ? BLACK : CREAM, 0.08); // the body, stood on its end, its face to the aisle
      bx(a - 0.025, q - 0.025, 0.05, 0.05, 0.6, h - 0.5, k % 3 ? WALNUT : MAPLE); bx(a - 0.04, q - 0.03, 0.08, 0.06, h + 0.1, 0.13, k % 2 ? c : BLACK); void o; // the neck and the head, over the rack's top
    }
    return;
  }
  if (st === INST.secondHand) { // the end display: a scuffed table of second-hand gear, more of it boxed underneath, a hand-written card on a stick
    for (const [a, b] of [[0.04, 0.04], [w - 0.1, 0.04], [0.04, d - 0.1], [w - 0.1, d - 0.1]]) t.box(u + a, v + b, 0.06, 0.06, 0, h - 0.05, DARKT, N);
    t.box(u, v, w, d, h - 0.05, 0.05, TIMBER); t.box(u + 0.05, v + 0.05, w - 0.1, d - 0.1, 0.16, 0.03, DARKT, N);
    t.box(u + 0.08, v + 0.1, 0.5, 0.4, 0.19, 0.3, CARD); t.box(u + 0.62, v + 0.12, 0.46, 0.36, 0.19, 0.24, 0xb08a5a); t.box(u + 0.3, v + 0.52, 0.5, 0.3, 0.19, 0.2, CARD); t.box(u + 0.12, v + 0.28, 0.42, 0.012, 0.32, 0.06, CREAM, N); // spare stock in boxes underneath
    t.box(u + 0.06, v + 0.08, 0.44, 0.32, h, 0.2, BLACK, {}); t.box(u + 0.1, v + 0.07, 0.36, 0.012, h + 0.03, 0.12, 0x4a4652, N); t.box(u + 0.1, v + 0.1, 0.36, 0.05, h + 0.2, 0.02, GOLD, N); // a little practice amp
    t.box(u + 0.08, v + 0.52, 0.4, 0.26, h, 0.07, 0x5a6068, {}); for (let k = 0; k < 4; k++) t.round(u + 0.15 + k * 0.09, v + 0.6, h + 0.085, 0.04, 0.03, k % 2 ? RED : BLACK, "y", N, true); // an old tape echo
    for (let k = 0; k < 3; k++) { const c = [0x2f8f4e, 0xe8792a, 0x7a4fa8][k]; t.box(u + 0.6, v + 0.08 + k * 0.17, 0.13, 0.13, h, 0.05, c); t.box(u + 0.64, v + 0.1 + k * 0.17, 0.05, 0.05, h + 0.05, 0.012, CHROME, N); t.round(u + 0.69, v + 0.19 + k * 0.17, h + 0.06, 0.03, 0.02, BLACK, "y", N, true); } // three tired pedals
    t.box(u + 0.84, v + 0.5, 0.3, 0.3, h, 0.012, BLACK, N); t.round(u + 0.99, v + 0.65, h + 0.02, 0.26, 0.016, BLACK, "y", N, false); t.round(u + 0.99, v + 0.65, h + 0.03, 0.09, 0.012, RED, "y", N, true); // a record, out of its sleeve
    t.box(u + w - 0.05, v + d / 2 - 0.012, 0.024, 0.024, h, 0.5, DARKT, N); t.box(u + w - 0.07, v + d / 2 - 0.22, 0.03, 0.44, h + 0.5, 0.28, CREAM); t.box(u + w - 0.076, v + d / 2 - 0.17, 0.008, 0.34, h + 0.66, 0.05, RED, N); t.box(u + w - 0.076, v + d / 2 - 0.17, 0.008, 0.24, h + 0.57, 0.035, BLACK, N); t.box(u + w - 0.04, v + d / 2 - 0.17, 0.008, 0.34, h + 0.66, 0.05, RED, N);
    return;
  }
  if (st === INST.windowBed) { // a window display: a boarded platform level with the sill, panelled towards the shop
    t.box(u, v, w, d, 0, h - 0.04, 0x6a4a30, {}); t.box(u - 0.02, v, w + 0.04, d + 0.03, h - 0.04, 0.04, HONEY, {}); t.box(u + 0.1, v + 0.06, w - 0.2, d - 0.14, h, 0.006, 0xe0b070, G); // (its top catches the display lights: it is what shows from across the road at night)
    for (let a = 0.15; a < w - 0.4; a += 1.06) t.box(u + a, v + d + 0.001, 0.9, 0.012, 0.14, h - 0.3, 0x5a3a24, N);
    return;
  }
}

const shadeOf = (hex: number, k: number) => (Math.min(255, Math.round(((hex >> 16) & 255) * k)) << 16) | (Math.min(255, Math.round(((hex >> 8) & 255) * k)) << 8) | Math.min(255, Math.round((hex & 255) * k));
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * Everything that isn't a fixture. OUTSIDE, after Blake's photos: brick above, a dark signboard with fat red letters
 * under a dentil cornice, a red strip of small print, a display window either side of a recessed door in dark red
 * timber with lettered stall risers, piano keys painted on the pavement, an A-board, and a blade sign with a giant
 * yellow guitar through it. INSIDE: plaster over timber skirting, beams and warm lamps, the mezzanine's timber and
 * rail, gig flyers by the stairs, daylight on the boards by the windows, worn patches where people stand.
 */
export function bassDress(t: Tools, s: PlacedShop, sign: Sign, add: Add) {
  const p = s.plan, H = p.shed!, O = -WALL_T, R: Partial<Part> = { layer: "roof" }, L: Partial<Part> = { layer: "loft" }, LN: Partial<Part> = { layer: "loft", noInk: true };
  const door = p.doors[0], d0 = door.at - door.w / 2, d1 = door.at + door.w / 2, BRICK = p.paint ?? 0x8f6a45, CHAR = 0x2a2622, FASCIA = 0xc8261e, YEL = 0xf2bd2c;
  const wins: [number, number][] = [FRONT.left, FRONT.right], SILL = FRONT.sill, HEAD = FRONT.head, BED = FRONT.bed, X0 = -WALL_T, X1 = p.W + WALL_T;

  // ================================================================ OUTSIDE
  // ---- the red strip of small print over the windows, the signboard above it, corbels at its ends, the cornice and its dentils
  t.box(X0 - 0.06, O - 0.16, X1 - X0 + 0.12, 0.16, HEAD + 0.06, 0.4, FASCIA, { bold: true });
  sign(p.W / 2, O - 0.18, HEAD + 0.26, 9.6, 0.28, 0, "STRINGS - REPAIRS - EXCHANGE - EXCUSES", "#c8261e", "#f4efe2");
  t.box(X0 - 0.08, O - 0.26, X1 - X0 + 0.16, 0.26, HEAD + 0.46, 1.2, CHAR, { bold: true });
  for (const y of [HEAD + 0.5, HEAD + 1.56]) t.box(X0 + 0.25, O - 0.28, X1 - X0 - 0.5, 0.02, y, 0.05, OX, N);
  sign(p.W / 2, O - 0.285, HEAD + 1.06, 10.6, 0.95, 0, "BASS & DISORDER", "#2a2622", "#ff6a3c", true);
  for (const u of [X0 - 0.16, X1 - 0.14]) { t.box(u, O - 0.34, 0.3, 0.34, HEAD + 0.0, 1.75, OX, { bold: true }); t.box(u - 0.03, O - 0.38, 0.36, 0.38, HEAD + 1.5, 0.14, CHAR); }
  t.box(X0 - 0.2, O - 0.4, X1 - X0 + 0.4, 0.4, HEAD + 1.66, 0.14, CHAR, { bold: true });
  for (let a = X0 + 0.24; a < X1 - 0.3; a += 0.29) t.box(a, O - 0.34, 0.13, 0.08, HEAD + 1.53, 0.12, CREAM, N);
  // ---- the brick above: the odd darker and paler brick, four sash windows in pale surrounds, a dark coping
  for (let i = 0; i < 44; i++) { const u = X0 + 0.3 + rnd(i) * (X1 - X0 - 1), y = HEAD + 1.95 + rnd(i, 1) * (H - HEAD - 2.3); t.box(u, O - 0.012, 0.42, 0.012, y, 0.13, shadeOf(BRICK, i % 3 ? 0.84 : 1.14), { ...R, noInk: true }); }
  [2.0, 5.3, 8.7, 12.0].forEach((u, i) => { const y0 = HEAD + 2.2, hh = 1.75, w = 1.25;
    add("box", u, O - 0.035, y0 + hh / 2, w, hh, 0.06, 0xffffff, { ...R, noInk: true, pat: i % 2 ? 16 : 15, data: [rnd(i, 3), 0, 0.9] });
    t.box(u - w / 2 - 0.14, O - 0.07, 0.14, 0.07, y0 - 0.04, hh + 0.2, CREAM, R); t.box(u + w / 2, O - 0.07, 0.14, 0.07, y0 - 0.04, hh + 0.2, CREAM, R);
    t.box(u - w / 2 - 0.2, O - 0.1, w + 0.4, 0.1, y0 + hh, 0.2, CREAM, R); t.box(u - w / 2 - 0.22, O - 0.22, w + 0.44, 0.22, y0 - 0.14, 0.12, CREAM, R); });
  t.box(X0 - 0.12, O - 0.14, X1 - X0 + 0.24, 0.5, H, 0.28, CHAR, { ...R, bold: true });
  t.box(5.0, O - 0.38, 0.8, 0.3, HEAD + 1.8, 0.22, 0x6a4a30, {}); for (let k = 0; k < 6; k++) t.box(5.1 + k * 0.11, O - 0.26, 0.02, 0.02, HEAD + 2.0, 0.24 + rnd(k, 5) * 0.2, 0x4a3a2a, N); // a window box of dead twigs on the cornice
  // ---- each display window: the lettered stall riser under it, a deep sill, jambs, two mullions, a transom, a head
  wins.forEach(([a, b], wi) => {
    t.box(a - 0.14, O - 0.1, b - a + 0.28, 0.1, 0, 0.14, CHAR); t.box(a - 0.12, O - 0.07, b - a + 0.24, 0.07, 0.14, SILL - 0.16, OX, {});
    sign((a + b) / 2, O - 0.085, 0.14 + (SILL - 0.16) / 2, wi ? 3.9 : 3.0, 0.38, 0, wi ? "DISORDER" : "BASS &", "#7a1f1f", "#f4efe2");
    t.box(a - 0.18, O - 0.18, b - a + 0.36, WALL_T + 0.22, SILL - 0.03, 0.07, OX, {}); // the sill: right through the wall
    t.box(a - 0.14, O - 0.1, b - a + 0.28, WALL_T + 0.12, HEAD - 0.04, 0.12, OX, {});
    for (const u of [a - 0.07, b - 0.07]) t.box(u, O - 0.08, 0.14, WALL_T + 0.1, SILL + 0.04, HEAD - SILL - 0.08, OX, {});
    for (const k of [1, 2]) t.box(a + ((b - a) * k) / 3 - 0.045, O + 0.06, 0.09, 0.16, SILL + 0.04, HEAD - SILL - 0.08, OX, {});
    t.box(a, O + 0.08, b - a, 0.12, 2.22, 0.07, OX, N);
    for (let k = 0; k < 3; k++) { const m = a + ((b - a) * (k + 0.5)) / 3; t.box(m + 0.2, O + 0.14, 0.4, 0.004, 1.95, 0.02, 0xe6f2f4, N); t.box(m + 0.32, O + 0.14, 0.26, 0.004, 1.88, 0.02, 0xe6f2f4, N); } // a glint on each pane
    // inside the window: a warm strip under the head (it is what you see from across the road at night), and two little spots
    t.box(a + 0.1, 0.03, b - a - 0.2, 0.06, HEAD - 0.14, 0.05, LAMP, G);
    for (const k of [0.25, 0.75]) add("hex", a + (b - a) * k, 0.3, HEAD - 0.2, 0.14, 0.16, 0.14, BLACK, N);
  });
  // ---- the way in: a boarded ramp, a mat let into the floor of the recess, the door frame at the back of it, both leaves folded back
  t.box(d0 - 0.1, O - 0.55, door.w + 0.2, 0.55 + WALL_T, 0.03, 0.045, 0x9a7a52, {});
  for (let k = 1; k < 5; k++) t.box(d0 - 0.1, O - 0.55 + k * 0.11, door.w + 0.2, 0.012, 0.076, 0.004, 0x6a5236, N);
  t.box(d0 - 0.12, 0.0, door.w + 0.24, BED, 0.03, 0.006, DARKT, { noInk: true, flat: true }); t.box(d0, 0.06, door.w, BED - 0.14, 0.04, 0.012, 0x4f463a, { noInk: true }); for (let k = 0; k < 7; k++) t.box(d0 + 0.05, 0.12 + k * 0.1, door.w - 0.1, 0.02, 0.052, 0.004, 0x3a332a, N);
  for (const u of [d0 - 0.15, d1 + 0.03]) { t.box(u, BED - 0.07, 0.12, 0.14, 0, 2.3, OX, {}); t.box(u + 0.03, 0, 0.06, BED, 2.2, 0.08, OX, N); t.box(u + 0.03, 0, 0.06, BED, SILL - 0.03, 0.07, OX, N); }
  t.box(d0 - 0.15, BED - 0.07, door.w + 0.3, 0.14, 2.3, 0.14, OX, {}); t.box(d0 - 0.03, BED - 0.03, door.w + 0.06, 0.06, 2.44, WALL_H - 2.44, OX, N); t.box(d0 + 0.2, BED - 0.04, door.w - 0.4, 0.012, 2.56, 0.4, 0xbfe0ea, N);
  for (const [u0, face] of [[d0 - 0.1, 1], [d1 + 0.05, -1]] as [number, number][]) { // each leaf: opened back flat along the side of the recess (edge-on from the street)
    const g = face > 0 ? u0 + 0.05 : u0 - 0.006;
    t.box(u0, 0.02, 0.05, BED - 0.12, 0.04, 2.2, OX, {}); t.box(g, 0.12, 0.006, BED - 0.32, 1.0, 1.05, 0xbfe0ea, N); t.box(g, 0.12, 0.006, BED - 0.32, 0.2, 0.62, 0x5a1616, N);
    t.box(face > 0 ? g : g - 0.002, 0.06, 0.008, BED - 0.2, 0.06, 0.1, GOLD, N); t.box(face > 0 ? g : g - 0.034, 0.12, 0.04, 0.05, 1.0, 0.2, GOLD, N); }
  // ---- piano keys painted across the pavement in front of the shop (worn), and the A-board
  t.box(X0, O - 1.5, X1 - X0, 1.38, 0.032, 0.006, 0xd3ccbb, { noInk: true, flat: true });
  for (let k = 0, a = X0; a < X1 - 0.05; a += 0.3, k++) { t.box(a - 0.01, O - 1.5, 0.02, 1.38, 0.046, 0.004, 0x4a4640, { noInk: true, flat: true }); if (k % 7 !== 2 && k % 7 !== 6 && a + 0.3 < X1 - 0.1 && !(a + 0.3 > d0 - 0.2 && a + 0.3 < d1 + 0.2)) t.box(a + 0.3 - 0.085, O - 0.95, 0.17, 0.83, 0.048, 0.004, rnd(k, 9) < 0.2 ? 0x4a4640 : CHAR, { noInk: true, flat: true }); }
  { const u = 3.9, v = O - 2.3; t.box(u, v, 0.66, 0.09, 0.03, 1.05, CHAR, {}); for (const e of [0, 0.6]) t.box(u + e, v - 0.14, 0.06, 0.36, 0, 0.05, CHAR, N);
    sign(u + 0.33, v - 0.012, 0.82, 0.58, 0.17, 0, "START A BAND NOW", "#2a2622", "#f4efe2"); sign(u + 0.33, v - 0.012, 0.56, 0.5, 0.12, 0, "NO TALENT REQUIRED", "#2a2622", "#f2bd2c");
    sign(u + 0.33, v + 0.1, 0.82, 0.58, 0.17, Math.PI, "START A BAND NOW", "#2a2622", "#f4efe2"); for (let k = 0; k < 3; k++) t.box(u + 0.14, v - 0.008, 0.38, 0.008, 0.26 + k * 0.08, 0.025, 0x8a8478, N); }
  // ---- the blade sign at the corner (his second photo): a board on iron arms, a lit marquee under it, and a giant yellow guitar through the lot
  { const bu = 13.3, far = O - 3.0, by = 5.55;
    for (const y of [by + 0.2, by + 0.75]) t.box(bu + 0.04, far + 0.2, 0.06, 2.8, y, 0.06, CHAR, { ...R, noInk: true });
    t.box(bu, far, 0.14, 2.6, by, 1.0, OX, { bold: true }); for (const [du, ry] of [[-0.012, Math.PI / 2], [0.152, -Math.PI / 2]]) sign(bu + du, far + 1.3, by + 0.5, 2.4, 0.62, ry, "BASS & DISORDER", "#7a1f1f", "#f4efe2", true);
    t.box(bu - 0.06, O - 1.32, 0.26, 1.2, by - 1.0, 0.86, 0xf4e8d0, { glow: true });
    ["LIVE NOISE", "COLD TEA", "NO REFUNDS"].forEach((txt, k) => { for (const [du, ry] of [[-0.075, Math.PI / 2], [0.215, -Math.PI / 2]]) sign(bu + du, O - 0.72, by - 0.3 - k * 0.26, 1.05, 0.22, ry, txt, "#f4e8d0", "#c8261e", true); });
    const gu = bu + 0.07, gv = O - 2.15, gy = by - 0.75, dv = 0.6, dy = 0.8, ang = Math.atan2(dv, dy), at = (k: number): [number, number] => [gv + dv * k, gy + dy * k];
    const disc = (k: number, dia: number, thick: number, col: number, o: Partial<Part> = {}) => { const [v, y] = at(k); add("cyl", gu, v, y, dia, thick, dia, col, { rz: Math.PI / 2, ...o }); };
    disc(0, 1.5, 0.32, YEL, { bold: true }); disc(0.68, 1.12, 0.32, YEL, { bold: true }); disc(0.42, 0.44, 0.36, 0x7a2a1a, N);
    { const [v, y] = at(-0.22); add("box", gu, v, y, 0.38, 0.1, 0.5, 0x7a2a1a, { rx: ang, noInk: true }); }
    { const [v, y] = at(2.2); add("box", gu, v, y, 0.16, 2.3, 0.22, 0xe8792a, { rx: ang, bold: true }); }
    { const [v, y] = at(3.55); add("box", gu, v, y, 0.2, 0.62, 0.36, 0xe8792a, { rx: ang, bold: true }); }
    for (let k = 0; k < 6; k++) { const [v, y] = at(1.35 + k * 0.33); add("box", gu, v, y, 0.2, 0.025, 0.24, CREAM, { rx: ang, noInk: true }); }
  }

  // ================================================================ INSIDE
  // ---- the walls: plaster on every one (up to the roof), timber skirting carried round and stopped at the door frames, a picture rail
  const E = MEZZ.edge, Y = MEZZ.y, back = p.doors.find((d) => d.side === "back")!, b0 = back.at - back.w / 2, b1 = back.at + back.w / 2;
  const plaster = (u: number, v: number, w: number, d: number, y: number, h: number) => { if (y < WALL_H - 0.01) t.box(u, v, w, d, y, Math.min(h, WALL_H - y), PLASTER, N); if (y + h > WALL_H) t.box(u, v, w, d, Math.max(y, WALL_H), y + h - Math.max(y, WALL_H), PLASTER, LN); };
  plaster(0, 0, 0.025, p.D, 0, H); plaster(p.W - 0.025, 0, 0.025, p.D, 0, H);
  plaster(0, p.D - 0.025, b0, 0.025, 0, H); plaster(b1, p.D - 0.025, p.W - b1, 0.025, 0, H); plaster(b0, p.D - 0.025, back.w, 0.025, 2.3, H - 2.3);
  for (const [a, b] of [[0, wins[0][0]], [wins[0][1], d0], [d1, wins[1][0]], [wins[1][1], p.W]]) plaster(a, 0, b - a, 0.025, 0, H);
  for (const [a, b] of wins) plaster(a, 0, b - a, 0.025, HEAD + 0.08, H - HEAD - 0.08); plaster(d0, 0, door.w, 0.025, 2.3, H - 2.3);
  const SK = 0.17;
  t.box(0.025, BED, 0.04, p.D - BED, 0, SK, DARKT, {}); t.box(p.W - 0.065, BED, 0.04, p.D - BED, 0, SK, DARKT, {});
  t.box(b1 + 0.1, p.D - 0.065, p.W - b1 - 0.1, 0.04, 0, SK, DARKT, {}); if (b0 > 0.2) t.box(0, p.D - 0.065, b0 - 0.1, 0.04, 0, SK, DARKT, {});
  for (const u of [b0 - 0.12, b1 + 0.02]) { t.box(u, p.D - 0.08, 0.1, 0.08, 0, 2.3, DARKT, {}); t.box(u - 0.01, p.D - 0.09, 0.12, 0.09, 0, SK + 0.05, DARKT, N); } t.box(b0 - 0.12, p.D - 0.08, back.w + 0.24, 0.08, 2.3, 0.1, DARKT, {});
  for (const u of [0.025, p.W - 0.06]) t.box(u, BED, 0.035, E - BED, WALL_H - 0.12, 0.07, DARKT, N); // the picture rail down the front half
  // ---- the roof: two timber beams across the front half, a green enamel lamp on a cord under each, three to a beam
  for (const v of [2.3, 5.4]) { t.box(0, v - 0.1, p.W, 0.2, H - 0.3, 0.3, TIMBER, L);
    for (const u of [2.6, 7.0, 11.4]) { t.box(u - 0.012, v - 0.012, 0.024, 0.024, 4.05, H - 4.35, BLACK, LN); add("cone", u, v, 3.92, 0.62, 0.3, 0.62, 0x2f5a4a, L); add("ball", u, v, 3.74, 0.2, 0.2, 0.2, LAMP, { ...LN, glow: true }); } }
  // ---- the mezzanine: a timber beam under its edge on timber posts, joists and a pale ceiling under it with warm lights, an iron rail with a timber top
  t.box(0, E - 0.06, p.W, 0.18, Y - 0.44, 0.26, DARKT, L);
  for (const a of [MEZZ.wide + 0.02, 5.4, 9.0, p.W - 0.3]) { t.box(a, E - 0.02, 0.16, 0.16, 0, Y - 0.44, TIMBER, {}); t.box(a - 0.03, E - 0.05, 0.22, 0.22, 0, 0.14, DARKT, N); }
  t.box(0.03, E + 0.12, p.W - 0.06, p.D - E - 0.15, Y - 0.2, 0.02, 0xdcc9a2, LN);
  for (let v = E + 1.5; v < p.D - 0.5; v += 1.6) t.box(0.03, v, p.W - 0.06, 0.1, Y - 0.32, 0.12, TIMBER, LN);
  for (const [a, b] of [[3, 9.7], [6.6, 9.7], [10.6, 9.7], [5.2, 11.3], [8.0, 11.3], [3, 13.9], [6.6, 13.9], [11.4, 13.5]]) { t.box(a - 0.5, b - 0.14, 1.0, 0.28, Y - 0.25, 0.05, LAMP, { ...LN, glow: true }); t.box(a - 0.54, b - 0.18, 1.08, 0.36, Y - 0.22, 0.03, 0x8a8478, LN); }
  const rail = (a: number, b: number) => { t.box(a, E + 0.0, b - a, 0.1, Y + MEZZ.rail - 0.07, 0.07, TIMBER, L); for (const y of [0.32, 0.64]) t.box(a, E + 0.04, b - a, 0.025, Y + y, 0.025, BLACK, LN);
    for (let k = 0, c = Math.max(1, Math.round((b - a) / 1.3)); k <= c; k++) t.box(a + ((b - a - 0.06) * k) / c, E + 0.025, 0.06, 0.06, Y, MEZZ.rail - 0.07, BLACK, L); };
  rail(MEZZ.wide, MEZZ.gap[0]); rail(MEZZ.gap[1], p.W);
  for (const a of [MEZZ.gap[0] - 0.03, MEZZ.gap[1] - 0.03]) t.box(a - 0.02, E, 0.1, 0.1, Y + MEZZ.rail, 0.16, YEL, L); // yellow caps either side of the gap
  // ---- the stairs: a pale nosing on every tread, a baluster on each, a timber handrail, and a hand-painted board
  { const foot = E - MEZZ.steps * MEZZ.run, rise = Y / MEZZ.steps;
    for (let k = 0; k < MEZZ.steps; k++) { const y = (k + 1) * rise, up: Partial<Part> = y > 2 ? { layer: "loft" } : {};
      t.box(0.03, foot + k * MEZZ.run - 0.015, MEZZ.wide - 0.03, 0.05, y - 0.035, 0.04, 0xc99a62, { ...up, noInk: true });
      t.box(MEZZ.wide - 0.02, foot + k * MEZZ.run - 0.01, 0.06, MEZZ.run + 0.02, y + 0.9 + rise * 0.5, 0.06, TIMBER, { ...up, noInk: true });
      t.box(MEZZ.wide - 0.005, foot + k * MEZZ.run + MEZZ.run / 2 - 0.015, 0.03, 0.03, y, 0.9 + rise * 0.5, BLACK, { ...up, noInk: true }); }
    t.box(MEZZ.wide - 0.03, foot - 0.08, 0.1, 0.1, 0, 1.1, DARKT, {});
    sign(MEZZ.wide + 0.03, foot + 2.5, 1.5, 2.5, 0.36, -Math.PI / 2, "PIANOS AND BIG STUFF UPSTAIRS", "#eadfc4", "#3a2a20");
  }
  // ---- gig flyers by the foot of the stairs: twenty years of them, one over another
  for (let i = 0; i < 18; i++) { const w = 0.24 + rnd(i, 11) * 0.16, h = 0.32 + rnd(i, 12) * 0.2, v = BED + 0.12 + rnd(i, 13) * (1.55 - w), y = 0.95 + rnd(i, 14) * (1.5 - h), o = 0.026 + i * 0.0015, c = [0xf2bd2c, 0xe8792a, CREAM, 0x9bd0e8, 0xe98fb0, 0xd0342c, 0x9fe86a, 0xeadfc4][i % 8];
    t.box(o, v, 0.0015, w, y, h, c, N); t.box(o + 0.0015, v + 0.03, 0.001, w - 0.06, y + h * 0.62, h * 0.24, i % 3 ? BLACK : 0x7a1f1f, N); for (const k of [0.18, 0.34]) t.box(o + 0.0015, v + 0.04, 0.001, w * (0.5 + rnd(i, k) * 0.3), y + h * k, 0.02, 0x4a4640, N); t.box(o + 0.0015, v + w / 2 - 0.012, 0.004, 0.024, y + h - 0.04, 0.024, RED, N); }
  // ---- the floor: daylight lying on the boards inside each window, the pale patch where customers stand at the till, stool scuffs
  for (const [a, b] of wins) { t.box(a + 0.25, BED + 0.1, b - a - 0.5, 1.7, 0.03, 0.004, 0xc79460, { noInk: true, flat: true }); for (const k of [1, 2]) t.box(a + ((b - a) * k) / 3 - 0.06, BED + 0.1, 0.12, 1.7, 0.036, 0.003, 0xa87548, { noInk: true, flat: true }); }
  t.box(d0 + 0.1, BED + 0.02, door.w - 0.2, 2.2, 0.03, 0.004, 0xc79460, { noInk: true, flat: true });
  { const c = p.fixtures.find((f) => f.kind === "case"); if (c) { t.box(c.u + 0.9, c.v - 0.95, c.w - 1.8, 0.9, 0.03, 0.004, 0xbb8a58, { noInk: true, flat: true }); t.box(c.u + 1.5, c.v - 1.25, c.w - 3.0, 0.5, 0.036, 0.003, 0xbb8a58, { noInk: true, flat: true }); } }
  { const st = p.fixtures.find((f) => f.kind === "inst" && f.style === INST.stool); if (st) { const cu = st.u + st.w / 2, cv = st.v + st.d / 2;
      for (let k = 0; k < 6; k++) { const a = -0.9 + k * 0.42, r = 0.42 + (k % 2) * 0.07; add("box", cu - Math.cos(a) * r, cv + Math.sin(a) * r, 0.034, 0.03, 0.004, 0.2, 0x6f4a2c, { ry: a, noInk: true, flat: true }); }
      // a lead from where they sat to the little amp the guitar is leaning on
      t.box(st.u + st.w, cv - 0.015, 0.2, 0.03, 0.03, 0.02, BLACK, N); t.box(st.u + st.w + 0.18, cv - 0.015, 0.03, 0.5, 0.03, 0.02, BLACK, N); t.box(st.u + st.w + 0.18, cv + 0.47, 0.22, 0.03, 0.03, 0.02, BLACK, N); } }
  // ---- the window displays, dressed from inside: a few instruments on stands facing the street with room to see past them, and price cards
  const show = (bed: Fixture, items: [number, number, number][]) => { const W = new Wall(t, { ...bed, v: 0.36, d: 0.3 }, s, -1);
    for (const [a, k, kind] of items) { if (p.loot.some((l) => l.v < BED && Math.abs(l.u - bed.u - a) < 0.5)) continue;
      W.b(a, 0.0, 0.34, 0.26, SILL, 0.05, BLACK); W.b(a, 0.02, 0.03, 0.03, SILL, 1.25, BLACK); guitar(W, k, a, SILL + 0.1, kind);
      W.b(a + 0.3, 0.2, 0.2, 0.012, SILL, 0.14, CREAM); W.b(a + 0.3, 0.214, 0.14, 0.004, SILL + 0.07, 0.04, RED); W.b(a + 0.3, 0.214, 0.1, 0.004, SILL + 0.025, 0.02, BLACK); } }; // (a hand-written price card at its foot)
  const beds = p.fixtures.filter((f) => f.kind === "inst" && f.style === INST.windowBed);
  if (beds[0]) { show(beds[0], [[1.1, 4, 1], [2.5, 0, 0], [3.7, 2, 2]]); const u = beds[0].u + 4.2; t.box(u, 0.25, 0.5, 0.4, SILL, 0.46, 0xb98a4a, {}); t.box(u + 0.04, 0.24, 0.42, 0.012, SILL + 0.05, 0.3, 0x6a5a3a, N); t.box(u + 0.02, 0.24, 0.46, 0.014, SILL + 0.38, 0.05, 0x3a2a20, N); } // and a little tweed amp
  if (beds[1]) { show(beds[1], [[1.0, 1, 0], [2.6, 3, 1], [4.6, 5, 0]]); const u = beds[1].u + 3.5, v = 0.5; // and a snare on a stand, with a pair of sticks
    t.round(u, v, SILL + 0.62, 0.38, 0.15, 0xc8261e, "y", {}, false); t.round(u, v, SILL + 0.7, 0.4, 0.02, CHROME, "y", N, false); t.round(u, v, SILL + 0.715, 0.35, 0.01, CREAM, "y", N, false); t.box(u - 0.015, v - 0.015, 0.03, 0.03, SILL, 0.55, CHROME, N);
    for (const k of [0, 1]) t.box(u - 0.14 + k * 0.05, v - 0.16 + k * 0.03, 0.014, 0.34, SILL + 0.722, 0.014, MAPLE, N); }
  // ---- the lights: a fuse box on the back wall with one big red lever
  { const l = p.spots?.find((x) => x.kind === "lights"); if (l) { t.box(l.u - 0.22, p.D - 0.16, 0.44, 0.14, 1.05, 0.6, 0x5a6068, {}); t.box(l.u - 0.04, p.D - 0.22, 0.08, 0.08, 1.3, 0.3, RED); t.box(l.u - 0.16, p.D - 0.17, 0.32, 0.012, 1.1, 0.1, YEL, N); sign(l.u, p.D - 0.03, 1.9, 0.9, 0.26, 0, "LIGHTS", "#eadfc4", "#3a2a20"); } }
  void STEEL; void WOOD; void HONEY; void GROOVE; void CARD;
}
