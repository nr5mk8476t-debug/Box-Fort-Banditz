// BASS & DISORDER (RB20), the music shop, after Blake's photos (docs/rebuild/refs/music): "a standard music shop, make
// it look cool... full detailed", "dark and neon". Walls of guitars on black slatwall, amp stacks, drum kits on rugs,
// glass counters of pedals, a mezzanine of pianos and the big instruments, a mirror ball, neon.
// Everything here is decoration drawn from the plan: never solid, and only the OUTLINED loose things can be taken.
import type { Part } from "../sim/scene.js";
import { WALL_T, type Fixture, type PlacedShop } from "../sim/shops.js";
import { INST, MEZZ } from "../sim/shops6.js";
import type { Tools } from "./stock.js";

const N: Partial<Part> = { noInk: true }, G: Partial<Part> = { noInk: true, glow: true };
const BLACK = 0x1d1c22, SLAT = 0x26232c, SLAT2 = 0x34303c, STEEL = 0x8a8f98, CHROME = 0xc4c8cf, GOLD = 0xe8b23a, CREAM = 0xf4efe2, PINK = 0xff5ad8, CYAN = 0x3fe0ff, LIME = 0x9fe86a, AMBER = 0xffb347, RED = 0xd0342c, WOOD = 0xa0552f, WALNUT = 0x6a3a22, MAPLE = 0xe3c078;
const FINISH = [0xd0342c, 0x1f6fa8, 0xf2bd2c, 0x2f9e8f, 0x1d1c22, 0xe8792a, 0x7a4fa8, 0xe98fb0, 0x8a2a3a, 0x2f8f4e, 0xa0552f, 0x3fb6d8];
type Sign = (u: number, v: number, y: number, w: number, h: number, ry: number, text: string, board: string, ink: string, glow?: boolean) => void;

/** A thing against a wall: `a` runs along it, `o` is how far its BACK stands off the wall, `lo` how thick it is. */
class Wall {
  readonly along: boolean; readonly len: number; private dir: number; private back: number;
  constructor(private t: Tools, private f: Fixture, s: PlacedShop) {
    this.along = f.w >= f.d; this.len = this.along ? f.w : f.d;
    this.dir = this.along ? (f.v + f.d / 2 > s.plan.D / 2 ? -1 : 1) : f.u + f.w / 2 > s.plan.W / 2 ? -1 : 1;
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
/** a guitar hung by its head: `y` is the bottom of its body. `k` picks its shape and finish; `bass` = longer */
function guitar(W: Wall, k: number, a: number, y: number, bass = false) {
  const c = FINISH[k % FINISH.length], shape = k % 4, o = 0.07, nk = bass ? 0.74 : 0.6, pale = c === BLACK ? CREAM : BLACK;
  if (shape === 3) { // a pointy one: a V
    W.b(a - 0.09, o, 0.11, 0.045, y, 0.42, c, { noInk: true, rz: 0 }); W.b(a + 0.09, o, 0.11, 0.045, y, 0.42, c); W.b(a, o, 0.2, 0.045, y + 0.3, 0.2, c);
  } else if (shape === 2) { // a slab with two horns
    W.b(a, o, 0.3, 0.045, y, 0.36, c); W.b(a - 0.11, o, 0.08, 0.045, y + 0.36, 0.1, c); W.b(a + 0.1, o, 0.08, 0.045, y + 0.36, 0.06, c); W.b(a + 0.03, o + 0.045, 0.14, 0.008, y + 0.08, 0.2, pale === BLACK ? CREAM : 0xe9e4d8);
  } else { // round-bodied
    W.disc(a, o, y + 0.17, 0.34, 0.05, c); W.disc(a, o, y + 0.36, 0.26, 0.05, c);
    if (shape === 1) W.disc(a, o + 0.05, y + 0.22, 0.1, 0.006, BLACK); else W.b(a + 0.05, o + 0.05, 0.1, 0.006, y + 0.1, 0.16, pale);
  }
  W.b(a, o + 0.045, 0.07, 0.012, y + 0.07, 0.03, CHROME); W.b(a, o + 0.045, 0.06, 0.012, y + 0.2, 0.022, BLACK);
  W.b(a, o + 0.01, 0.045, 0.03, y + 0.42, nk, k % 3 ? WALNUT : MAPLE);
  W.b(a, o + 0.01, 0.075, 0.03, y + 0.42 + nk, 0.14, shape === 2 ? MAPLE : c);
  W.b(a, 0.0, 0.03, 0.08, y + 0.42 + nk - 0.02, 0.03, CHROME); // the hanger
}
/** black slatwall behind a section: a board, and the slots across it */
function slat(W: Wall, h: number, y0 = 0.12) {
  W.b(W.len / 2, 0, W.len, 0.04, y0, h - y0, SLAT, {});
  for (let y = y0 + 0.3; y < h - 0.1; y += 0.42) W.b(W.len / 2, 0.04, W.len - 0.06, 0.006, y, 0.025, SLAT2);
}

/** The sections on the walls and the glass counter. Returns false if this fixture isn't one of them. */
export function musicFixture(t: Tools, s: PlacedShop, f: Fixture, n: number): boolean {
  const p = s.plan;
  const loot = [...p.loot, p.centre].filter((l) => l.u > f.u - 0.2 && l.u < f.u + f.w + 0.2 && l.v > f.v - 0.2 && l.v < f.v + f.d + 0.2);
  if (f.kind === "shelf") {
    const W = new Wall(t, f, s), pos = (l: { u: number; v: number }) => (W.along ? l.u - f.u : l.v - f.v), free = (a: number, y: number, r = 0.4) => !loot.some((l) => Math.abs(pos(l) - a) < r && Math.abs((l.y ?? 0) - y) < 0.75);
    slat(W, f.h);
    W.b(W.len / 2, 0, W.len + 0.06, 0.1, f.h - 0.02, 0.1, BLACK, {}); // the top rail
    W.b(W.len / 2, 0.02, W.len - 0.1, 0.03, f.h - 0.16, 0.04, n % 2 ? PINK : CYAN, G); // a line of neon under it
    if (f.label === "GUITARS" || f.label === "BASSES") {
      const bass = f.label === "BASSES", step = bass ? 0.62 : 0.56;
      for (let a = 0.38, i = 0; a < W.len - 0.3; a += step, i++) {
        if (free(a, 0.5)) guitar(W, i * 5 + n, a, bass ? 0.42 : 0.5, bass);
        if (!bass && f.h > 2.6) guitar(W, i * 7 + 3 + n, a + 0.02, 1.68);
      }
      if (bass) for (let a = 0.5, i = 0; a < W.len - 0.3; a += 0.9, i++) { W.b(a, 0.04, 0.5, 0.3, 2.02, 0.03, SLAT2); W.b(a, 0.08, 0.4, 0.22, 2.05, 0.22 + (i % 3) * 0.05, [0x8a2a3a, 0x2a3f8a, 0x34303c][i % 3]); W.b(a, 0.3, 0.3, 0.008, 2.09, 0.12, CREAM); } // boxed amps on a top shelf
      return true;
    }
    if (f.label === "CYMBALS") {
      for (let a = 0.45, i = 0; a < W.len - 0.3; a += 0.66, i++) for (let r = 0; r < 3; r++) {
        const y = 0.62 + r * 0.66, dia = [0.5, 0.44, 0.36, 0.56][(i + r) % 4];
        if (!free(a, y - 0.3, 0.45)) continue;
        W.disc(a, 0.1, y, dia, 0.014, (i + r) % 5 === 0 ? 0xc9955a : GOLD, N, false); W.disc(a, 0.114, y, dia * 0.26, 0.02, 0xf2cf5a, N, false); W.b(a, 0.04, 0.02, 0.1, y - 0.01, 0.02, CHROME);
      }
      for (let a = 0.4; a < W.len - 0.2; a += 1.3) { W.b(a, 0.04, 0.9, 0.26, 0.12, 0.03, SLAT2); for (let j = 0; j < 4; j++) W.disc(a - 0.3 + j * 0.2, 0.08, 0.27, 0.22, 0.14, [RED, 0x1f6fa8, BLACK, 0x2f9e8f][j], N, false); } // snares and toms on their sides along the bottom
      return true;
    }
    // STRINGS AND THINGS: packets of strings on pegs, leads coiled on hooks, sticks in a tub, a row of little boxed things
    for (let r = 0; r < 4; r++) for (let a = 0.22, i = 0; a < W.len - 0.15; a += 0.2, i++) {
      const y = 1.22 + r * 0.3;
      if (!free(a, y - 0.3, 0.3) || (i * 7 + r * 3) % 11 === 0) continue;
      const kind = Math.floor(a / 1.24) % 3;
      if (kind === 2) { W.disc(a, 0.05, y + 0.1, 0.17, 0.035, [BLACK, 0xe8792a, 0x1f6fa8][i % 3], N, false); W.disc(a, 0.06, y + 0.1, 0.07, 0.04, SLAT); }
      else W.b(a, 0.05, 0.15, 0.012 + (i % 3) * 0.012, y, 0.17, kind ? [0x1f6fa8, 0x2f9e8f, 0x7a4fa8][(i + r) % 3] : [0xf2bd2c, RED, CREAM, 0xe8792a][(i + r) % 4]);
    }
    W.b(W.len / 2, 0.04, W.len - 0.08, 0.36, 0.98, 0.035, SLAT2, {});
    for (let a = 0.3, i = 0; a < W.len - 0.2; a += 0.34, i++) { if (!free(a, 1.0, 0.36)) continue; if (i % 4 === 1) { W.disc(a, 0.2, 1.1, 0.16, 0.18, 0x7a4fa8); for (let j = 0; j < 4; j++) W.b(a - 0.04 + j * 0.028, 0.14 + (j % 2) * 0.05, 0.014, 0.014, 1.16, 0.3, MAPLE); } else W.b(a, 0.1, 0.24, 0.2, 1.015, 0.08 + (i % 3) * 0.04, FINISH[(i * 5) % FINISH.length]); }
    W.b(W.len / 2, 0.04, W.len - 0.08, 0.42, 0.12, 0.8, 0x2e2a34, {}); // cupboards under it
    for (let a = 0.6; a < W.len - 0.3; a += 1.02) { W.b(a, 0.46, 0.9, 0.008, 0.2, 0.64, SLAT2); W.b(a + 0.36, 0.47, 0.03, 0.02, 0.5, 0.12, CHROME); }
    return true;
  }
  if (f.kind === "case") { // the glass counter: a black plinth, lit glass, rows of pedals under it, a till, a jar of plectrums
    const along = f.w >= f.d, len = along ? f.w : f.d, deep = along ? f.d : f.w;
    const bx = (a: number, o: number, la: number, lo: number, y: number, h: number, col: number, opt: Partial<Part> = N) => (along ? t.box(f.u + a, f.v + o, la, lo, y, h, col, opt) : t.box(f.u + o, f.v + a, lo, la, y, h, col, opt));
    bx(0.03, 0.03, len - 0.06, deep - 0.06, 0, 0.12, BLACK, {}); bx(0, 0, len, deep, 0.12, 0.34, 0x2e2a34, {});
    bx(0.04, 0.04, len - 0.08, deep - 0.08, 0.46, 0.03, 0x34303c); bx(0.04, deep * 0.42, len - 0.08, deep * 0.58 - 0.04, 0.7, 0.025, 0x34303c); // two steps of display inside
    bx(0.04, deep - 0.05, len - 0.08, 0.02, 0.46, f.h - 0.5, 0x2e2a34); // its back (the front is clear glass: you see straight in)
    bx(0, 0, len, deep, f.h - 0.04, 0.04, 0xbfe4f2, {}); // the glass top
    for (const a of [0, len - 0.05]) bx(a, 0, 0.05, deep, 0.46, f.h - 0.5, BLACK);
    for (let a = 1.3; a < len - 0.5; a += 1.3) bx(a, 0, 0.04, 0.05, 0.46, f.h - 0.5, BLACK);
    bx(0.06, 0.05, len - 0.12, 0.03, f.h - 0.09, 0.03, PINK, G); // a strip light inside
    for (let a = 0.18, i = 0; a < len - 0.2; a += 0.21, i++) for (let r = 0; r < 2; r++) { const c = FINISH[(i * 3 + r * 5) % FINISH.length]; bx(a, 0.1 + r * 0.34, 0.13, 0.2, 0.49 + r * 0.235, 0.05, c); bx(a + 0.03, 0.2 + r * 0.34, 0.07, 0.07, 0.54 + r * 0.235, 0.012, c === BLACK ? CHROME : BLACK); bx(a + 0.02, 0.1 + r * 0.34, 0.09, 0.012, 0.5 + r * 0.235, 0.03, CREAM); }
    const clear = (a: number) => !loot.some((l) => Math.abs((along ? l.u - f.u : l.v - f.v) - a) < 0.5);
    if (clear(0.55)) { bx(0.3, 0.2, 0.5, 0.45, f.h, 0.16, BLACK, {}); bx(0.34, 0.26, 0.42, 0.3, f.h + 0.16, 0.2, 0x34303c); bx(0.38, 0.24, 0.34, 0.02, f.h + 0.2, 0.12, LIME, G); } // the till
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
  if (st === INST.bigAmp) { // THE BIG AMP: a wall of cabinets as tall as the room is, facing across the shop (+u): six cones, a head with ONE enormous dial
    const ch = (h - 0.5) / 3, face = u + w;
    for (let k = 0; k < 3; k++) {
      t.box(u, v, w, d, k * ch + 0.03, ch - 0.03, BLACK, { bold: true }); t.box(face, v + 0.08, 0.014, d - 0.16, k * ch + 0.1, ch - 0.18, 0x3a3640, N);
      t.box(face + 0.004, v + 0.05, 0.014, d - 0.1, k * ch + ch - 0.07, 0.022, GOLD, N);
      for (const a of [0.27, 0.73]) cone(t, face + 0.02, v + d * a, k * ch + ch * 0.5, Math.min(0.62, ch * 0.78), "u", 1);
    }
    const hy = ch * 3;
    t.box(u + 0.1, v + 0.1, w - 0.16, d - 0.2, hy, 0.46, BLACK, { bold: true }); t.box(face - 0.07, v + 0.16, 0.02, d - 0.32, hy + 0.06, 0.3, GOLD, N);
    t.round(face - 0.03, v + d * 0.3, hy + 0.21, 0.26, 0.05, BLACK, "u", {}, false); t.box(face - 0.01, v + d * 0.3 - 0.015, 0.02, 0.03, hy + 0.21, 0.12, CREAM, N); // the dial, and its pointer
    for (let k = 0; k < 4; k++) t.round(face - 0.04, v + d * (0.55 + k * 0.1), hy + 0.14, 0.07, 0.04, BLACK, "u", N, true);
    for (let k = 0; k < 3; k++) t.box(face - 0.05, v + d * (0.56 + k * 0.12), 0.02, 0.07, hy + 0.27, 0.06, [RED, AMBER, LIME][k], G);
    for (let k = 0; k < 4; k++) t.box(u + 0.3, v + 0.3 + k * ((d - 0.7) / 3), 0.1, 0.1, hy + 0.46, 0.14, AMBER, G); // valves glowing on top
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
    return;
  }
  if (st === INST.keyboard) { // a keyboard on an X stand, its keys to the +u side
    for (const b of [0.1, d - 0.14]) { t.box(u + 0.2, v + b, 0.05, 0.04, 0, h - 0.1, BLACK, { noInk: true, rz: 0 }); t.box(u + w - 0.25, v + b, 0.05, 0.04, 0, h - 0.1, BLACK, N); t.box(u + 0.2, v + b, w - 0.4, 0.04, h * 0.45, 0.04, BLACK, N); }
    t.box(u, v - 0.04, w, d + 0.08, h - 0.1, 0.1, BLACK); t.box(u + 0.04, v + d * 0.35, w - 0.08, d * 0.65, h, 0.012, CREAM, N);
    for (let k = 0, c = Math.floor((w - 0.1) / 0.07); k < c; k++) { if (k % 7 === 2 || k % 7 === 6) continue; t.box(u + 0.07 + k * 0.07, v + d * 0.35, 0.035, d * 0.36, h + 0.012, 0.012, BLACK, N); }
    t.box(u + w / 2 - 0.14, v, 0.28, 0.1, h, 0.012, CYAN, G); for (let k = 0; k < 5; k++) t.round(u + 0.12 + k * 0.08, v + 0.06, h + 0.012, 0.04, 0.024, n % 2 ? RED : CHROME, "y", N, true);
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
}
const shadeOf = (hex: number, k: number) => (Math.min(255, Math.round(((hex >> 16) & 255) * k)) << 16) | (Math.min(255, Math.round(((hex >> 8) & 255) * k)) << 8) | Math.min(255, Math.round((hex & 255) * k));

/**
 * Everything else: the dark front with its neon name and the giant guitar, the windows, and indoors the mezzanine's
 * rail and stairs, the lighting truss, the mirror ball, the neon signs, the posters.
 * `up` draws a box in the roof layer (hidden in plan views).
 */
export function bassDress(t: Tools, s: PlacedShop, sign: Sign, add: (shape: "ball" | "cyl" | "hex" | "box", u: number, v: number, y: number, w: number, h: number, d: number, color: number, o?: Partial<Part>) => void) {
  const p = s.plan, H = p.shed!, O = -WALL_T, R: Partial<Part> = { layer: "roof" }, L: Partial<Part> = { layer: "loft" }, door = p.doors[0], PLUM = 0x2a2038, INKY = 0x16121c;
  // ---- outside: a black fascia right across, the name in pink neon, a dark coping, a strip of cyan under it
  t.box(-WALL_T - 0.05, O - 0.16, p.W + WALL_T * 2 + 0.1, 0.16, 3.25, 1.25, INKY, { ...R, bold: true });
  sign(5.6, O - 0.18, 3.9, 8.6, 0.95, 0, "BASS & DISORDER", "#16121c", "#ff5ad8", true);
  t.box(-WALL_T, O - 0.19, p.W + WALL_T * 2, 0.03, 3.3, 0.05, CYAN, { ...R, noInk: true, glow: true });
  t.box(-WALL_T - 0.12, O - 0.14, p.W + WALL_T * 2 + 0.24, 0.5, H, 0.28, INKY, { ...R, bold: true });
  sign(5.6, O - 0.02, 5.4, 6.6, 0.56, 0, "LOUD THINGS. BOUGHT, SOLD, REGRETTED.", "#2a2038", "#3fe0ff");
  { // THE GIANT GUITAR: standing up the front of the building, taller than the roof
    const gu = 11.9, gv = O - 0.32, c = PINK;
    add("cyl", gu, gv, 3.5, 1.7, 0.3, 1.7, c, { rx: Math.PI / 2, bold: true, layer: "roof" }); add("cyl", gu, gv, 4.55, 1.25, 0.3, 1.25, c, { rx: Math.PI / 2, bold: true, layer: "roof" });
    add("cyl", gu, gv - 0.17, 3.75, 0.5, 0.04, 0.5, INKY, { rx: Math.PI / 2, noInk: true, layer: "roof" });
    t.box(gu - 0.3, gv - 0.2, 0.6, 0.05, 3.0, 0.14, CHROME, { ...R, noInk: true }); t.box(gu - 0.34, gv - 0.2, 0.68, 0.05, 4.3, 0.1, INKY, { ...R, noInk: true });
    t.box(gu - 0.17, gv - 0.1, 0.34, 0.16, 5.0, 2.5, WALNUT, { ...R, bold: true }); t.box(gu - 0.26, gv - 0.1, 0.52, 0.16, 7.5, 0.7, c, { ...R, bold: true });
    for (let k = 0; k < 7; k++) t.box(gu - 0.17, gv - 0.12, 0.34, 0.02, 5.2 + k * 0.33, 0.03, CHROME, { ...R, noInk: true });
    for (let k = 0; k < 4; k++) t.box(gu - 0.1 + k * 0.066, gv - 0.2, 0.014, 0.014, 3.05, 4.6, CREAM, { ...R, noInk: true, glow: true });
    for (let k = 0; k < 3; k++) for (const e of [-1, 1]) add("hex", gu + e * 0.32, gv - 0.02, 7.62 + k * 0.2, 0.1, 0.12, 0.1, CHROME, { rz: Math.PI / 2, noInk: true, layer: "roof" });
  }
  // the windows either side of the door: guitars on stands under coloured light, a frame, a sill
  for (const [a, b] of [[0.7, door.at - door.w / 2 - 0.6], [door.at + door.w / 2 + 0.6, p.W - 0.7]] as [number, number][]) {
    t.box(a, O - 0.05, b - a, 0.05, 0.7, 1.9, 0x3a2f5a, { noInk: true, glow: true });
    t.box(a - 0.1, O - 0.1, b - a + 0.2, 0.12, 0.56, 0.14, INKY); t.box(a - 0.1, O - 0.1, b - a + 0.2, 0.12, 2.6, 0.14, INKY);
    for (const m of [a - 0.1, (a + b) / 2 - 0.05, b]) t.box(m, O - 0.1, 0.1, 0.1, 0.7, 1.9, INKY);
    for (let m = a + 0.5, i = 0; m < b - 0.3; m += 0.85, i++) { const c = FINISH[(i * 3 + Math.round(a)) % FINISH.length];
      add("hex", m, O - 0.09, 1.12, 0.36, 0.05, 0.36, c, { rx: Math.PI / 2, noInk: true }); add("hex", m, O - 0.09, 1.34, 0.27, 0.05, 0.27, c, { rx: Math.PI / 2, noInk: true });
      t.box(m - 0.025, O - 0.1, 0.05, 0.03, 1.4, 0.66, MAPLE, N); t.box(m - 0.04, O - 0.1, 0.08, 0.03, 2.06, 0.14, c, N); t.box(m - 0.12, O - 0.1, 0.24, 0.04, 0.84, 0.1, BLACK, N); }
  }
  for (const k of [-1, 1]) t.box(door.at + k * (door.w / 2 + 0.08) - 0.08, O - 0.1, 0.16, 0.14, 0, 2.6, INKY);
  t.box(door.at - door.w / 2 - 0.3, O - 1.3, door.w + 0.6, 1.3, 2.62, 0.14, INKY, { bold: true }); t.box(door.at - door.w / 2 - 0.3, O - 1.33, door.w + 0.6, 0.03, 2.64, 0.08, PINK, G);
  sign(door.at, O - 1.34, 2.9, 1.5, 0.4, 0, "OPEN LATE", "#16121c", "#9fe86a", true);
  // gig posters pasted on the piers
  [[0.15, 1.1, RED], [0.15, 1.75, 0xf2bd2c], [p.W - 0.6, 1.3, CYAN]].forEach(([a, y, c], i) => { t.box(a, O - 0.02, 0.44, 0.02, y, 0.58, c, N); t.box(a + 0.05, O - 0.03, 0.34, 0.02, y + 0.36, 0.14, i % 2 ? BLACK : CREAM, N); });

  // ---- indoors. The mezzanine: a steel beam under its edge with a line of neon, posts down to the floor, the rail
  const E = MEZZ.edge, Y = MEZZ.y;
  t.box(0, E - 0.06, p.W, 0.16, Y - 0.42, 0.24, INKY, L); t.box(0.1, E - 0.075, p.W - 0.2, 0.02, Y - 0.3, 0.05, PINK, { ...L, noInk: true, glow: true });
  for (const a of [MEZZ.wide + 0.02, 5.4, 9.0, p.W - 0.3]) t.box(a, E - 0.02, 0.16, 0.16, 0, Y - 0.42, INKY);
  const rail = (a: number, b: number) => { t.box(a, E + 0.02, b - a, 0.07, Y + MEZZ.rail - 0.06, 0.06, CHROME, L); for (const y of [0.3, 0.62]) t.box(a, E + 0.04, b - a, 0.025, Y + y, 0.025, STEEL, { ...L, noInk: true });
    for (let k = 0, c = Math.max(1, Math.round((b - a) / 1.3)); k <= c; k++) t.box(a + ((b - a - 0.06) * k) / c, E + 0.025, 0.06, 0.06, Y, MEZZ.rail - 0.06, INKY, L); };
  rail(MEZZ.wide, MEZZ.gap[0]); rail(MEZZ.gap[1], p.W);
  for (const a of [MEZZ.gap[0] - 0.03, MEZZ.gap[1] - 0.03]) t.box(a - 0.02, E, 0.1, 0.1, Y + MEZZ.rail, 0.16, 0xf2bd2c, L); // yellow caps either side of the gap
  sign((MEZZ.gap[0] + MEZZ.gap[1]) / 2, E - 0.08, Y - 0.62, 2.3, 0.36, 0, "DO NOT PUSH PIANO", "#f2bd2c", "#1d1c22");
  // the stairs: a handrail up their open side, and a lit strip on every other tread
  { const foot = E - MEZZ.steps * MEZZ.run, rise = Y / MEZZ.steps;
    for (let k = 0; k <= MEZZ.steps; k += 3) { const v = foot + Math.min(MEZZ.steps - 0.2, k) * MEZZ.run, y = Math.min(MEZZ.steps, k + 1) * rise; t.box(MEZZ.wide - 0.02, v, 0.06, 0.06, y, 0.95, INKY, y > 2.6 ? L : {}); }
    for (let k = 0; k < MEZZ.steps; k++) { const y = (k + 1) * rise; t.box(MEZZ.wide - 0.015, foot + k * MEZZ.run, 0.05, MEZZ.run + 0.02, y + 0.92 + rise * 0.5, 0.05, CHROME, { noInk: true, ...(y > 2 ? { layer: "loft" as const } : {}) });
      t.box(MEZZ.wide - 0.005, foot + k * MEZZ.run + MEZZ.run / 2 - 0.015, 0.03, 0.03, y, 0.92 + rise * 0.5, INKY, { noInk: true, ...(y > 2 ? { layer: "loft" as const } : {}) });
      if (k % 2 === 0) t.box(0.06, foot + k * MEZZ.run - 0.012, MEZZ.wide - 0.12, 0.012, y - 0.06, 0.035, k % 4 ? CYAN : PINK, { noInk: true, glow: true, ...(y > 2.6 ? { layer: "loft" as const } : {}) }); }
    sign(MEZZ.wide + 0.03, foot + 2.4, 1.9, 2.6, 0.4, -Math.PI / 2, "PIANOS AND BIG STUFF UPSTAIRS", "#16121c", "#ffb347", true);
  }
  // downlights under the mezzanine, warm, over the counter and the drums
  for (const [a, b] of [[3, 10], [6.5, 10], [10, 10], [3, 13.6], [6.5, 13.6], [10.5, 13.6]]) add("cyl", a, b, Y - 0.2, 0.3, 0.04, 0.3, 0xffe2a8, { noInk: true, glow: true, layer: "loft" });
  // ---- the roof's steel, a lighting truss across the front half with coloured cans, and THE MIRROR BALL
  for (const v of [2.4, 5.6]) { t.box(0, v, p.W, 0.12, H - 0.24, 0.14, 0x34303c, L); t.box(0, v, p.W, 0.12, H - 0.9, 0.1, 0x34303c, L); for (let a = 0.7; a < p.W; a += 1.8) t.box(a, v + 0.02, 0.07, 0.07, H - 0.8, 0.56, 0x34303c, { ...L, noInk: true }); }
  for (let a = 1.6, i = 0; a < p.W - 1; a += 1.55, i++) for (const v of [2.4, 5.6]) { const c = [PINK, CYAN, AMBER, LIME, 0x9a6aff][(i + (v > 3 ? 2 : 0)) % 5];
    add("hex", a, v + 0.06, H - 1.12, 0.26, 0.3, 0.26, BLACK, { layer: "loft" }); add("hex", a, v + 0.06, H - 1.28, 0.22, 0.03, 0.22, c, { noInk: true, glow: true, layer: "loft" }); }
  t.box(6.98, 3.98, 0.04, 0.04, 5.75, H - 5.75, CHROME, { ...L, noInk: true }); add("ball", 7, 4, 5.35, 0.85, 0.85, 0.85, 0xdfe6ee, { layer: "loft" });
  for (let k = 0; k < 10; k++) { const a = k * 0.63, y = 5.35 + Math.sin(k * 1.9) * 0.28, r = 0.44 * Math.cos(Math.asin(Math.sin(k * 1.9) * 0.62)); add("box", 7 + Math.sin(a * 3) * r, 4 + Math.cos(a * 3) * r, y, 0.09, 0.09, 0.09, [CREAM, CYAN, PINK][k % 3], { noInk: true, glow: true, layer: "loft", ry: a * 3 }); }
  // ---- neon and posters on the walls
  sign(0.03, 5.3, 5.3, 4.2, 0.9, -Math.PI / 2, "LOUD", "#2a2038", "#ff5ad8", true);
  sign(7, p.D - 0.03, 5.7, 5.2, 0.8, 0, "TICKLE THE IVORIES", "#2a2038", "#3fe0ff", true);
  sign(p.W - 0.56, 4.0, 3.7, 4.4, 0.6, Math.PI / 2, "TWANG CO.", "#2a2038", "#9fe86a", true);
  sign(11.7, p.D - 0.03, 2.5, 3.0, 0.4, 0, "NO STAIRWAY", "#16121c", "#ffb347", true);
  sign(p.W - 0.03, 12, 5.2, 4.6, 0.7, Math.PI / 2, "MARSHMALLOW AMPS", "#2a2038", "#ffb347", true);
  [[0.02, 0.5, 1.5, RED, 1], [0.02, 1.15, 2.2, 0xf2bd2c, 1], [0.02, 1.8, 1.4, CYAN, 1], [0.02, 9.3, Y + 1.4, PINK, 1], [0.02, 12.9, Y + 1.5, 0xf2bd2c, 1], [0.02, 14.6, Y + 1.2, LIME, 1]].forEach(([a, b, y, c], i) => {
    t.box(a, b, 0.02, 0.5, y, 0.68, c, { noInk: true, ...(y > 3 ? { layer: "loft" as const } : {}) }); t.box(a + 0.012, b + 0.06, 0.012, 0.38, y + 0.42, 0.16, i % 2 ? BLACK : CREAM, { noInk: true, ...(y > 3 ? { layer: "loft" as const } : {}) }); });
  // the lights: a fuse box on the back wall with one big red lever
  { const l = p.spots?.find((x) => x.kind === "lights"); if (l) { t.box(l.u - 0.22, p.D - 0.14, 0.44, 0.14, 1.05, 0.6, 0x5a6068); t.box(l.u - 0.04, p.D - 0.2, 0.08, 0.08, 1.3, 0.3, RED); t.box(l.u - 0.16, p.D - 0.15, 0.32, 0.012, 1.1, 0.1, 0xf2bd2c, N); sign(l.u, p.D - 0.03, 1.9, 1.0, 0.3, 0, "LIGHTS", "#16121c", "#f4efe2"); } }
  // leads snaking across the floor from the big amp, and a foot switch
  for (const [a, b, w, d] of [[1.45, 1.3, 1.2, 0.04], [2.62, 1.3, 0.04, 1.5], [2.62, 2.78, 0.9, 0.04]]) t.box(a, b, w, d, 0.045, 0.02, BLACK, N);
  t.box(1.75, 0.95, 0.5, 0.32, 0.045, 0.07, 0x34303c); t.box(1.82, 1.0, 0.1, 0.1, 0.115, 0.03, RED, G);
  void PLUM; void SLAT;
}
