// RB40: THE CARS. Trashington's cars of about 1998: a small family of shapes, chunky and outlined like everything else, none of them any real make. Each kind is still ONE mesh (so one draw however many there are): painted panels are white and take the car's
// own colour; what is marked `fixed` keeps the colour given here; `lamp` is lit after dark. Big shapes carry the ink outline, small ones (a door's seam, a grille, a number plate) don't: at five centimetres the ink would swallow them.
// They face +Z and are as long as the thing that hits you says they are (sim/cars.ts), give or take a bumper.
import * as THREE from "three";
import { Geo, tileSteps, trs } from "./geo.js";

const C = (hex: number) => new THREE.Color(hex);
const WHITE = C(0xffffff), SHADE = C(0xe4e4e4), DARK = C(0x1c1720), RUBBER = C(0x17131a), GLASS = C(0x2c4a63), SHINE = C(0x7fb2cf), CHROME = C(0xccd1d8), LAMP = C(0xfff2bd), TAIL = C(0xd8302a), AMBER = C(0xf39a2a), PLATE = C(0xf2e6b8), GREY = C(0x6d7078), WOOD = C(0xb98a55), RUST = C(0x9a5a34);
const FIXED = 0.5, PAINT = 1, LIT = 0;
type V3 = [number, number, number];

export class Kit {
  readonly big = new Geo(); readonly small = new Geo();
  put(g: THREE.BufferGeometry, m: THREE.Matrix4, color: THREE.Color, alpha: number, ink: boolean) { (ink ? this.big : this.small).add(g, m, { color, alpha, flat: true }); g.dispose(); }
  /** a block: its size, its middle */
  box(w: number, h: number, d: number, x: number, y: number, z: number, c = WHITE, a = PAINT, ink = true, rx = 0, ry = 0, rz = 0) { this.put(new THREE.BoxGeometry(w, h, d), trs(x, y, z, rx, ry, rz), c, a, ink); }
  /** something small, with no outline: always its own colour */
  bit(w: number, h: number, d: number, x: number, y: number, z: number, c: THREE.Color, a = FIXED, rx = 0) { this.box(w, h, d, x, y, z, c, a, false, rx); }
  /** the same on both sides of the car */
  both(f: (s: 1 | -1) => void) { f(1); f(-1); }
  round(r: number, l: number, x: number, y: number, z: number, c: THREE.Color, axis: "x" | "z" | "y" = "x", ink = true, a = FIXED, n = 14) { this.put(new THREE.CylinderGeometry(r, r, l, n), trs(x, y, z, axis === "z" ? Math.PI / 2 : 0, 0, axis === "x" ? Math.PI / 2 : 0), c, a, ink); }
  /** a block whose top is smaller than its bottom: from (w0 wide, z a..b) at y0 to (w1 wide, z c..d) at y1 */
  taper(w0: number, a: number, b: number, y0: number, w1: number, c: number, d: number, y1: number, col = WHITE, al = PAINT, ink = true) {
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), P = g.getAttribute("position"); for (let i = 0; i < P.count; i++) { const up = P.getY(i) > 0, z = P.getZ(i) > 0; P.setXYZ(i, Math.sign(P.getX(i)) * (up ? w1 : w0) / 2, up ? y1 : y0, up ? (z ? d : c) : z ? b : a); } this.put(g, trs(0, 0, 0), col, al, ink); }
  /** a bar from one place to another */
  strut(p: V3, q: V3, w: number, c = WHITE, a = PAINT, ink = false) { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), m = new THREE.Matrix4().compose(new THREE.Vector3((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); this.put(new THREE.BoxGeometry(w, l, w), m, c, a, ink); }
  mesh(width = 0.045): THREE.BufferGeometry { const g = tileSteps([[this.big, width], [this.small, 0]]); for (;;) { const r = g.next(); if (r.done) return r.value[0]; } }

  // ---- the parts every car has
  /** the black arch a wheel turns in (the wheels themselves are one mesh for every car there is: `wheelModel`) */
  wheels(front: number, back: number, r = 0.4, _cap = "") { this.both((s) => { for (const z of [front, back]) this.put(new THREE.CircleGeometry(r + 0.09, 14), trs(s * 0.957, r + 0.02, z, 0, (s * Math.PI) / 2), DARK, FIXED, false); }); }
  /** bumpers, lamps, grille, plates, an exhaust: `f`, `b` how far the nose and the tail go; `y` the height of the lamps */
  ends(f: number, b: number, y = 0.72, bumper = DARK, wide = 1.96, grille = true) {
    this.box(wide, 0.25, 0.24, 0, 0.42, f + 0.03, bumper, FIXED); this.box(wide, 0.25, 0.24, 0, 0.42, -b - 0.03, bumper, FIXED);
    this.both((s) => { this.box(0.46, 0.27, 0.1, s * 0.66, y, f + 0.01, DARK, FIXED); this.bit(0.27, 0.2, 0.05, s * 0.61, y, f + 0.055, LAMP, LIT); this.bit(0.1, 0.2, 0.05, s * 0.81, y, f + 0.055, AMBER);
      this.box(0.4, 0.28, 0.1, s * 0.72, y + 0.02, -b - 0.01, DARK, FIXED); this.bit(0.32, 0.12, 0.05, s * 0.72, y + 0.08, -b - 0.055, TAIL, LIT); this.bit(0.15, 0.08, 0.05, s * 0.8, y - 0.05, -b - 0.055, AMBER); this.bit(0.15, 0.08, 0.05, s * 0.63, y - 0.05, -b - 0.055, PLATE); });
    if (grille) { this.bit(0.78, 0.22, 0.05, 0, y, f + 0.03, DARK); for (const q of [-0.06, 0, 0.06]) this.bit(0.72, 0.022, 0.06, 0, y + q, f + 0.035, CHROME); }
    for (const [z, s] of [[f + 0.16, 1], [-b - 0.16, -1]] as const) { this.bit(0.52, 0.16, 0.02, 0, 0.43, z, PLATE); for (let k = 0; k < 5; k++) this.bit(0.05, 0.08, 0.02, -0.18 + k * 0.09, 0.43, z + s * 0.006, DARK); }
    this.round(0.06, 0.24, -0.6, 0.24, -b - 0.1, GREY, "z", false, FIXED, 8);
  }
  /** a cabin: dark glass all round, the roof on posts at its corners. Bottom from z `a` to `b`, top from `c` to `d` */
  cabin(a: number, b: number, y0: number, c: number, d: number, y1: number, posts: number[] = [], w0 = 1.72, w1 = 1.42, roof = WHITE, ra = PAINT) {
    this.taper(w0, a, b, y0 - 0.02, w1, c, d, y1, GLASS, FIXED); this.taper(w1 + 0.1, c - 0.06, d + 0.06, y1, w1, c + 0.02, d - 0.04, y1 + 0.11, roof, ra);
    const x0 = w0 / 2 + 0.005, x1 = w1 / 2 + 0.01; this.both((s) => { this.strut([s * x0, y0, b + 0.005], [s * x1, y1, d + 0.005], 0.1, SHADE); this.strut([s * x0, y0, a - 0.005], [s * x1, y1, c - 0.005], 0.12, SHADE);
      for (const p of posts) { const k = (p - a) / (b - a); this.strut([s * x0, y0, p], [s * x1, y1, c + (d - c) * k], 0.1, SHADE); }
      this.box(0.19, 0.15, 0.12, s * (w0 / 2 + 0.16), y0 + 0.14, b - 0.26, WHITE); this.bit(0.13, 0.1, 0.02, s * (w0 / 2 + 0.16), y0 + 0.14, b - 0.325, SHINE); });
    // a streak of sky across the windscreen, and the wipers
    this.box(0.12, (y1 - y0) * 0.8, 0.012, -0.34, (y0 + y1) / 2, (b + d) / 2 + 0.03, SHINE, FIXED, false, -Math.atan2(b - d, y1 - y0), 0, 0.35); for (const x of [-0.3, 0.3]) this.box(0.5, 0.025, 0.025, x, y0 + 0.06, b + 0.02, DARK, FIXED, false, 0, 0, 0.18);
  }
  /** the doors: a seam at each of these places, a handle behind it, a strip along the side */
  doors(seams: number[], y0: number, y1: number, x = 0.952, strip = true) { this.both((s) => { for (const z of seams) this.bit(0.012, y1 - y0, 0.025, s * x, (y0 + y1) / 2, z, DARK); for (const z of seams.slice(0, -1)) this.bit(0.03, 0.045, 0.17, s * (x + 0.012), y1 - 0.1, z + 0.16, CHROME); if (strip) this.bit(0.02, 0.05, seams[seams.length - 1] - seams[0], s * x, y0 + 0.14, (seams[0] + seams[seams.length - 1]) / 2, DARK); }); }
}

/** 0 a hatchback, 1 a taxi (the saloon, with a sign and chequers), 2 a delivery van, 3 a pickup, 4 an estate car with things on its roof, 5 a boxy saloon */
export const CAR_KINDS = 6;
export function carModel(kind: number): THREE.BufferGeometry {
  const k = new Kit();
  if (kind === 0) { // short, tall behind, a sloping nose. One wing has been replaced with one from another car
    k.taper(1.9, -1.95, 2.0, 0.34, 1.86, -1.95, 1.94, 0.74); k.taper(1.86, -1.95, 1.92, 0.74, 1.74, -1.9, 1.7, 0.9); k.cabin(-1.86, 0.78, 0.9, -1.5, 0.12, 1.5, [-0.42]);
    k.ends(1.96, 1.95, 0.68); k.wheels(1.24, -1.24); k.doors([-0.46, 0.7], 0.4, 0.86); k.box(0.02, 0.36, 0.5, 0.945, 0.68, 1.62, GREY, FIXED, false); k.bit(0.5, 0.04, 0.05, 0, 1.36, -1.72, DARK);
  } else if (kind === 1 || kind === 5) { // three boxes in a row, as a child draws one
    k.taper(1.9, -2.1, 2.1, 0.34, 1.88, -2.1, 2.08, 0.78); k.taper(1.86, 0.62, 2.06, 0.78, 1.78, 0.62, 1.98, 0.92); k.taper(1.86, -2.08, -1.1, 0.78, 1.78, -2.02, -1.1, 0.94); k.box(1.8, 0.14, 1.76, 0, 0.85, -0.24, WHITE); k.cabin(-1.32, 0.74, 0.92, -0.98, 0.28, 1.48, [-0.3]);
    k.ends(2.1, 2.1, 0.7, kind === 1 ? DARK : CHROME); k.wheels(1.34, -1.3, 0.4, kind === 1 ? "steel" : "star"); k.doors([-1.12, -0.24, 0.66], 0.4, 0.88, 0.955, kind !== 1); k.bit(0.02, 0.02, 1.1, 0, 0.925, 1.3, DARK); k.bit(0.5, 0.05, 0.03, 0, 0.8, -2.11, CHROME);
    if (kind === 1) { k.box(0.8, 0.24, 0.32, 0, 1.73, -0.36, LAMP, LIT); k.bit(0.62, 0.1, 0.34, 0, 1.73, -0.36, DARK); k.both((s) => { for (let q = 0; q < 14; q++) k.bit(0.014, 0.085, 0.13, s * 0.958, 0.55 + (q % 2) * 0.085, -0.87 + q * 0.13, DARK); }); }
    else { k.round(0.012, 0.75, 0.78, 1.25, 1.0, DARK, "y", false, FIXED, 5); k.box(0.34, 0.1, 0.02, 0.5, 0.56, -2.13, RUST, FIXED, false); }
  } else if (kind === 2) { // a tall box with a short nose, doors at the back, a ladder on top
    k.taper(1.94, -2.2, 2.16, 0.36, 1.94, -2.2, 2.12, 0.96); k.taper(1.94, -2.2, 1.3, 0.96, 1.8, -2.14, 0.72, 2.0); k.taper(1.9, 1.24, 2.1, 0.96, 1.72, 1.24, 1.92, 1.1);
    k.box(1.58, 0.66, 0.05, 0, 1.46, 1.08, GLASS, FIXED, true, -0.51); k.box(0.12, 0.56, 0.012, -0.4, 1.47, 1.125, SHINE, FIXED, false, -0.51, 0, 0.35); k.both((s) => { k.box(0.05, 0.5, 0.74, s * 0.93, 1.42, 0.52, GLASS, FIXED); k.box(0.19, 0.24, 0.12, s * 1.06, 1.3, 1.06, DARK, FIXED); k.bit(0.02, 0.05, 1.5, s * 0.968, 1.06, -1.2, DARK); k.bit(0.02, 0.07, 1.3, s * 0.975, 0.62, -1.1, SHADE, PAINT); });
    k.ends(2.14, 2.2, 0.74); k.wheels(1.4, -1.4, 0.41, "steel"); k.doors([0.06, 1.02], 0.42, 1.12, 0.972, false); k.bit(0.025, 1.4, 0.03, 0, 1.24, -2.2, DARK); for (const x of [-0.12, 0.12]) k.bit(0.04, 0.2, 0.05, x, 1.02, -2.22, CHROME); k.both((s) => k.box(0.5, 0.4, 0.04, s * 0.44, 1.56, -2.17, GLASS, FIXED));
    k.both((s) => k.box(0.06, 0.06, 2.6, s * 0.24 + 0.3, 2.13, -0.75, WOOD, FIXED)); for (let q = 0; q < 6; q++) k.bit(0.44, 0.05, 0.06, 0.3, 2.13, -1.9 + q * 0.46, WOOD);
  } else if (kind === 3) { // high up, a bed with somebody's crate in it, a spare on the back
    k.taper(1.92, -2.18, 2.16, 0.46, 1.9, -2.18, 2.12, 0.92); k.taper(1.88, 0.98, 2.1, 0.92, 1.78, 0.98, 2.02, 1.08); k.cabin(-0.5, 1.06, 1.02, -0.36, 0.66, 1.62, [], 1.76, 1.5); k.box(1.86, 0.14, 1.6, 0, 0.98, 0.28);
    k.both((s) => { k.box(0.12, 0.34, 1.66, s * 0.89, 1.06, -1.34); k.bit(0.03, 0.05, 1.6, s * 0.955, 1.2, -1.34, CHROME); }); k.box(1.9, 0.34, 0.12, 0, 1.06, -2.12); k.bit(1.64, 0.02, 1.5, 0, 0.925, -1.34, DARK); k.box(0.78, 0.6, 0.72, -0.3, 1.24, -1.1, WOOD, FIXED); k.bit(0.8, 0.07, 0.74, -0.3, 1.3, -1.1, RUST); k.box(0.42, 0.34, 0.5, 0.45, 1.1, -1.6, C(0xc9a274), FIXED, true, 0, 0.3);
    k.ends(2.14, 2.18, 0.76, CHROME); k.wheels(1.36, -1.36, 0.46, "steel"); k.doors([-0.46, 0.94], 0.52, 1.0, 0.962, false); k.both((s) => k.box(0.16, 0.08, 1.5, s * 0.98, 0.42, 0.2, DARK, FIXED));
  } else { // the estate: the saloon with its roof carried on to the end, wood down its sides, and a holiday tied to the top
    k.taper(1.9, -2.16, 2.1, 0.34, 1.88, -2.16, 2.08, 0.8); k.taper(1.86, 0.7, 2.06, 0.8, 1.78, 0.7, 1.98, 0.93); k.box(1.82, 0.14, 2.9, 0, 0.86, -0.66); k.cabin(-2.1, 0.82, 0.92, -1.86, 0.32, 1.46, [-1.2, -0.28]);
    k.ends(2.1, 2.16, 0.7, CHROME); k.wheels(1.34, -1.34, 0.4, "disc"); k.doors([-1.14, -0.24, 0.72], 0.4, 0.88, 0.955, false); k.both((s) => { k.bit(0.014, 0.24, 2.9, s * 0.952, 0.64, -0.46, C(0x8a5a34)); for (const y of [0.51, 0.77]) k.bit(0.022, 0.03, 2.94, s * 0.954, y, -0.46, WOOD); k.box(0.05, 0.05, 1.9, s * 0.6, 1.66, -0.8, CHROME, FIXED, false); });
    for (const z of [-1.5, -0.2]) k.bit(1.26, 0.04, 0.06, 0, 1.68, z, CHROME); k.box(0.62, 0.26, 0.8, -0.22, 1.83, -1.1, C(0x7a4a2c), FIXED); k.bit(0.05, 0.28, 0.82, -0.22, 1.835, -1.1, WOOD); k.box(0.4, 0.2, 0.5, 0.36, 1.8, -0.9, C(0x2f6f8a), FIXED, true, 0, 0.25); k.round(0.13, 0.95, -0.02, 1.83, -0.36, C(0xb8323a), "x");
  }
  return k.mesh();
}

// ---------------------------------------------------------------- THE POLICE CAR: the boxy saloon in the uniform's own blue, white doors with the badge and the word on them, a push bar, a searchlight, a whip of an aerial. `lit`: 0 no lights, 1 the red one, 2 the blue
export const POLICE_BLUE = 0x2456c4, POLICE_NAVY = 0x16244f, POLICE_GOLD = 0xf6bf2e;
/** letters out of bars (each 3 wide and 5 high): [x, y, w, h] */
const LETTER: Record<string, [number, number, number, number][]> = { P: [[0, 0, 1, 5], [1, 4, 2, 1], [2, 3, 1, 1], [1, 2, 2, 1]], O: [[0, 0, 1, 5], [2, 0, 1, 5], [1, 4, 1, 1], [1, 0, 1, 1]], L: [[0, 0, 1, 5], [1, 0, 2, 1]], I: [[1, 0, 1, 5]], C: [[0, 0, 1, 5], [1, 4, 2, 1], [1, 0, 2, 1]], E: [[0, 0, 1, 5], [1, 4, 2, 1], [1, 2, 1.6, 1], [1, 0, 2, 1]],
  T: [[1, 0, 1, 4], [0, 4, 3, 1]], R: [[0, 0, 1, 5], [1, 4, 2, 1], [2, 3, 1, 1], [1, 2, 1.7, 1], [2, 0, 1, 2]], A: [[0, 0, 1, 5], [2, 0, 1, 5], [1, 4, 1, 1], [1, 2, 1, 1]], S: [[0, 0, 3, 1], [2, 1, 1, 1], [0, 2, 3, 1], [0, 3, 1, 1], [0, 4, 3, 1]], H: [[0, 0, 1, 5], [2, 0, 1, 5], [1, 2, 1, 1]], N: [[0, 0, 1, 5], [2, 0, 1, 5], [1, 2.4, 1, 1.6]], G: [[0, 0, 1, 5], [1, 4, 2, 1], [1, 0, 2, 1], [2, 1, 1, 1.4]], B: [[0, 0, 1, 5], [1, 4, 1.6, 1], [1, 2, 1.6, 1], [1, 0, 1.6, 1], [2, 3, 0.8, 1], [2, 1, 1, 1]], D: [[0, 0, 1, 5], [1, 4, 1, 1], [1, 0, 1, 1], [2, 0.7, 1, 3.6]], Y: [[0, 3, 1, 2], [2, 3, 1, 2], [0, 2, 3, 1], [1, 0, 1, 2]], V: [[0, 1, 1, 4], [2, 1, 1, 4], [1, 0, 1, 1.5]], M: [[0, 0, 1, 5], [2, 0, 1, 5], [1, 2.6, 1, 1.3]], F: [[0, 0, 1, 5], [1, 4, 2, 1], [1, 2, 1.6, 1]], U: [[0, 0, 1, 5], [2, 0, 1, 5], [1, 0, 1, 1]], " ": [], ".": [[1, 0, 1, 1]], "1": [[1, 0, 1, 5], [0.2, 3.4, 0.8, 0.9]], "3": [[2, 0, 1, 5], [0, 4, 2, 1], [0.6, 2, 1.4, 1], [0, 0, 2, 1]] };
export function policeModel(lit: 0 | 1 | 2): THREE.BufferGeometry {
  const k = new Kit(), BLUE = C(POLICE_BLUE), NAVY = C(POLICE_NAVY), GOLD = C(POLICE_GOLD), PALE = C(0xf6f3ea);
  k.taper(1.9, -2.1, 2.1, 0.34, 1.88, -2.1, 2.08, 0.78, BLUE, FIXED); k.taper(1.86, 0.62, 2.06, 0.78, 1.78, 0.62, 1.98, 0.92, BLUE, FIXED); k.taper(1.86, -2.08, -1.1, 0.78, 1.78, -2.02, -1.1, 0.94, BLUE, FIXED); k.box(1.8, 0.14, 1.76, 0, 0.85, -0.24, PALE, FIXED);
  k.taper(1.72, -1.32, 0.74, 0.9, 1.42, -0.98, 0.28, 1.48, GLASS, FIXED); k.taper(1.52, -1.04, 0.34, 1.48, 1.42, -0.96, 0.24, 1.59, PALE, FIXED); k.both((s) => { k.strut([s * 0.865, 0.92, 0.745], [s * 0.72, 1.48, 0.285], 0.1, PALE, FIXED); k.strut([s * 0.865, 0.92, -1.325], [s * 0.72, 1.48, -0.985], 0.12, PALE, FIXED); k.strut([s * 0.865, 0.92, -0.3], [s * 0.72, 1.48, -0.36], 0.1, PALE, FIXED); k.box(0.19, 0.15, 0.12, s * 1.02, 1.06, 0.48, NAVY, FIXED); });
  k.box(0.12, 0.45, 0.012, -0.34, 1.2, 0.545, SHINE, FIXED, false, -0.69, 0, 0.35);
  k.both((s) => { // the doors: white, the word along them, the badge behind it, a gold line under it all
    k.bit(0.016, 0.54, 1.86, s * 0.951, 0.63, -0.22, PALE); k.bit(0.02, 0.04, 4.1, s * 0.953, 0.4, 0, GOLD); const u = 0.052, w0 = 6 * 3.7 * u - 0.7 * u; [..."POLICE"].forEach((ch, i) => { for (const [x, y, w, h] of LETTER[ch]) k.bit(0.02, h * u, w * u, s * 0.956, 0.53 + (y + h / 2) * u, -0.23 - s * (-w0 / 2 + (i * 3.7 + x + w / 2) * u), NAVY); });
    // (RB41) whose police they are, under it; and which car this is, big, on the back wing (thirteen: nobody else would have it)
    const small = (word: string, u: number, y0: number, z0: number, c: THREE.Color) => { const w = word.length * 3.7 * u - 0.7 * u; [...word].forEach((ch, i) => { for (const [x, y, a, h] of LETTER[ch]) k.bit(0.02, h * u, a * u, s * 0.9565, y0 + (y + h / 2) * u, z0 - s * (-w / 2 + (i * 3.7 + x + a / 2) * u), c); }); }; small("TRASHINGTON", 0.0185, 0.426, -0.24 - s * 1.6 * 0.0185, NAVY); small("13", 0.056, 0.55, -1.86, GOLD);
    for (const z of [-1.15, 0.71]) k.bit(0.02, 0.5, 0.025, s * 0.954, 0.64, z, DARK); k.bit(0.02, 0.5, 0.02, s * 0.9545, 0.64, -0.24, DARK);
    // the badge (the one on the station's gable and on every officer): a gold shield, a blue middle, a dustbin
    const z = 0.5, y = 0.68; k.bit(0.02, 0.24, 0.27, s * 0.956, y + 0.03, z, GOLD); k.box(0.02, 0.19, 0.19, s * 0.956, y - 0.09, z, GOLD, FIXED, false, Math.PI / 4); k.bit(0.026, 0.17, 0.19, s * 0.957, y + 0.03, z, BLUE); k.bit(0.032, 0.11, 0.09, s * 0.958, y + 0.0, z, GOLD); k.bit(0.032, 0.025, 0.13, s * 0.958, y + 0.075, z, GOLD);
  });
  k.ends(2.1, 2.1, 0.7, NAVY, 1.98); k.wheels(1.34, -1.3, 0.41, "steel");
  // the push bar, the searchlight by the driver, the aerial, and the big daft light bar
  for (const x of [-0.42, 0.42]) k.box(0.1, 0.5, 0.1, x, 0.62, 2.32, DARK, FIXED); for (const y of [0.52, 0.8]) k.box(1.1, 0.08, 0.09, 0, y, 2.34, DARK, FIXED);
  k.round(0.11, 0.16, 0.98, 1.24, 0.72, CHROME, "z"); k.round(0.085, 0.02, 0.98, 1.24, 0.81, LAMP, "z", false, LIT); k.round(0.014, 0.95, -0.6, 1.4, -1.75, DARK, "y", false, FIXED, 5); k.round(0.035, 0.07, -0.6, 1.9, -1.75, C(0xe0452f), "y", false, FIXED, 6);
  k.box(1.36, 0.09, 0.4, 0, 1.65, -0.34, DARK, FIXED); k.box(0.5, 0.25, 0.36, -0.42, 1.82, -0.34, lit === 1 ? C(0xff3b2a) : C(0x8e231d), lit === 1 ? LIT : FIXED); k.box(0.5, 0.25, 0.36, 0.42, 1.82, -0.34, lit === 2 ? C(0x4a8cff) : C(0x1d3f9a), lit === 2 ? LIT : FIXED); k.box(0.3, 0.2, 0.32, 0, 1.79, -0.34, PALE, FIXED);
  { const z = 1.36, y = 0.93; k.bit(0.5, 0.02, 0.4, 0, y, z - 0.06, GOLD); k.box(0.37, 0.02, 0.37, 0, y, z + 0.13, GOLD, FIXED, false, 0, Math.PI / 4); k.bit(0.36, 0.028, 0.28, 0, y, z - 0.05, BLUE); k.box(0.26, 0.028, 0.26, 0, y, z + 0.09, BLUE, FIXED, false, 0, Math.PI / 4); k.bit(0.17, 0.036, 0.2, 0, y, z + 0.04, GOLD); k.bit(0.24, 0.036, 0.045, 0, y, z - 0.1, GOLD); } // the badge again, on the bonnet
  // the roof says so too (for whoever is up on one)
  { const u = 0.05, w0 = 6 * 3.7 * u - 0.7 * u; [..."POLICE"].forEach((ch, i) => { for (const [x, y, w, h] of LETTER[ch]) k.bit(w * u, 0.02, h * u, w0 / 2 - (i * 3.7 + x + w / 2) * u, 0.945, -1.72 + (y + h / 2) * u, PALE); }); }
  return k.mesh();
}

// ---------------------------------------------------------------- (RB41) WHEELS THAT GO ROUND, and brake lights: one mesh each for every car in the city, so a turning wheel costs one draw and no more triangles than a painted-on one
/** where each kind's wheels are: front, back, how big; and its brake lights: how far back, how high. The last is the police car */
export const RUNNING: { f: number; b: number; r: number; z: number; y: number; }[] = [{ f: 1.24, b: -1.24, r: 0.4, z: -2.02, y: 0.78 }, { f: 1.34, b: -1.3, r: 0.4, z: -2.17, y: 0.8 }, { f: 1.4, b: -1.4, r: 0.41, z: -2.27, y: 0.84 }, { f: 1.36, b: -1.36, r: 0.46, z: -2.25, y: 0.86 }, { f: 1.34, b: -1.34, r: 0.4, z: -2.23, y: 0.8 }, { f: 1.34, b: -1.3, r: 0.4, z: -2.17, y: 0.8 }, { f: 1.34, b: -1.3, r: 0.41, z: -2.17, y: 0.8 }];
export const POLICE_KIND = 6;
/** one wheel, lying on its axle along x, its hubcap on +x, a metre across the radius of 0.4 it is drawn at */
export function wheelModel(): THREE.BufferGeometry {
  const big = new Geo(), small = new Geo(), put = (g: THREE.BufferGeometry, m: THREE.Matrix4, color: THREE.Color, to: Geo) => { to.add(g, m, { color, alpha: FIXED, flat: true }); g.dispose(); }, r = 0.4, disc = (rad: number, x: number, y: number, z: number, c: THREE.Color, n: number) => put(new THREE.CircleGeometry(rad, n), trs(x, y, z, 0, Math.PI / 2), c, small);
  put(new THREE.CylinderGeometry(r, r, 0.3, 12), trs(0, 0, 0, 0, 0, Math.PI / 2), RUBBER, big); disc(r * 0.62, 0.154, 0, 0, CHROME, 12); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; put(new THREE.BoxGeometry(0.004, r * 0.46, 0.075), trs(0.157, Math.cos(a) * r * 0.33, Math.sin(a) * r * 0.33, a), DARK, small); } disc(r * 0.2, 0.161, 0, 0, GREY, 8);
  const g = tileSteps([[big, 0.045], [small, 0]]); for (;;) { const q = g.next(); if (q.done) return q.value[0]; }
}
/** (RB43) the same wheel from across the street: no outline, no spokes, a quarter of the triangles. There are about a hundred and forty of them round the square */
export function farWheelModel(): THREE.BufferGeometry { const k = new Kit(); k.round(0.42, 0.33, 0, 0, 0, RUBBER, "x", false, FIXED, 9); k.round(0.25, 0.345, 0, 0, 0, CHROME, "x", false, FIXED, 6); return k.mesh(); }
export function brakeModel(): THREE.BufferGeometry { const g = new Geo(), b = new THREE.BoxGeometry(0.34, 0.15, 0.03); g.add(b, trs(0, 0, 0), { color: C(0xff4030), alpha: LIT, flat: true }); b.dispose(); const q = tileSteps([[g, 0]]); for (;;) { const k = q.next(); if (k.done) return k.value[0]; } }
// (RB43: the flat face behind the glass is gone: Blake didn't like it. The windscreens are dark glass with a streak of sky on them, as they were)

// ---------------------------------------------------------------- (RB42) THE LORRIES that turn up in sim/trouble.ts: a cab, a tall box with its back open, and whose it is written down both sides. DODGY DELIVERIES ("EVENTUALLY.") and MOST OF IT REMOVALS. Its back is at -z
export function lorryModel(kind: "dodgy" | "moving"): THREE.BufferGeometry {
  const k = new Kit(), BODY = C(kind === "dodgy" ? 0xb5651d : 0x2a7f86), PALE = C(0xf4e4bc), INKY = C(0x2a1a1c), RED = C(0xc8351f), IN = C(0x4a3626);
  k.box(1.9, 0.22, 4.9, 0, 0.52, 0, DARK, FIXED); k.taper(1.95, 1.35, 2.5, 0.42, 1.9, 1.35, 2.42, 1.15, RED, FIXED); k.taper(1.86, 1.35, 2.4, 1.15, 1.66, 1.42, 2.02, 1.92, GLASS, FIXED); k.box(1.76, 0.12, 0.86, 0, 1.96, 1.74, RED, FIXED); k.box(0.1, 0.8, 0.1, 0.88, 1.52, 1.44, RED, FIXED); k.box(0.1, 0.8, 0.1, -0.88, 1.52, 1.44, RED, FIXED);
  k.both((s) => { k.round(0.13, 0.06, s * 0.68, 0.78, 2.5, LAMP, "z", true, LIT); k.box(0.12, 0.34, 0.16, s * 1.06, 1.5, 2.1, DARK, FIXED); }); k.box(1.96, 0.18, 0.16, 0, 0.5, 2.54, CHROME, FIXED); k.bit(0.9, 0.24, 0.04, 0, 0.88, 2.5, DARK);
  // the box: a floor, two sides, a front and a roof. The back is open, and one door has given up
  k.box(2.1, 0.1, 3.7, 0, 0.72, -0.62, IN, FIXED); k.both((s) => k.box(0.07, 1.95, 3.7, s * 1.03, 1.7, -0.62, BODY, FIXED)); k.box(2.1, 1.95, 0.07, 0, 1.7, 1.2, IN, FIXED); k.box(2.2, 0.09, 3.8, 0, 2.7, -0.62, PALE, FIXED);
  k.box(0.06, 1.9, 0.98, 1.1, 1.7, -2.92, BODY, FIXED, true, 0, 0.12); k.box(0.06, 1.9, 0.98, -1.12, 1.5, -2.95, BODY, FIXED, true, 0.18, 0.3); k.box(1.1, 0.06, 1.5, 0.1, 0.38, -3.05, C(0x8a8f98), FIXED, true, -0.42);
  k.box(0.7, 0.55, 0.6, -0.55, 1.05, -0.4, C(0xc9a274), FIXED); k.box(0.55, 0.45, 0.5, -0.5, 1.56, -0.42, C(0xb98a55), FIXED, true, 0, 0.3); k.box(0.6, 0.7, 0.6, 0.55, 1.12, 0.3, C(0xc9a274), FIXED, true, 0, -0.2);
  const word = (t: string, u: number, y0: number, c: THREE.Color, s: number) => { const w = t.length * 3.7 * u - 0.7 * u; [...t].forEach((ch, i) => { for (const [x, y, a, h] of LETTER[ch] ?? []) k.bit(0.02, h * u, a * u, s * 1.075, y0 + (y + h / 2) * u, -0.62 - s * (-w / 2 + (i * 3.7 + x + a / 2) * u), c); }); };
  k.both((s) => { k.bit(0.015, 1.5, 3.4, s * 1.068, 1.74, -0.62, PALE); word(kind === "dodgy" ? "DODGY" : "MOST OF IT", kind === "dodgy" ? 0.115 : 0.078, kind === "dodgy" ? 1.78 : 1.9, INKY, s); word(kind === "dodgy" ? "DELIVERIES" : "REMOVALS", kind === "dodgy" ? 0.072 : 0.092, 1.3, RED, s); word(kind === "dodgy" ? "EVENTUALLY." : "PROBABLY", 0.034, 1.06, INKY, s); });
  for (const z of [1.72, -1.55]) k.both((s) => { k.round(0.46, 0.3, s * 0.84, 0.46, z, RUBBER, "x"); k.round(0.24, 0.02, s * 1.0, 0.46, z, CHROME, "x", false, FIXED, 8); });
  return k.mesh();
}
/** the water: a fat column with a mushroom on top, in two blues, a metre and a half across. And the hole in the road */
export function geyserModel(): THREE.BufferGeometry { const k = new Kit(), A = C(0x9fd8ee), B = C(0xe8f8ff), W = C(0x5fb0d8); k.round(0.34, 2.2, 0, 1.1, 0, A, "y"); k.round(0.2, 2.5, 0.08, 1.3, 0.08, B, "y", false); k.round(0.72, 0.22, 0, 2.3, 0, B, "y"); k.round(0.95, 0.16, 0, 2.08, 0, A, "y"); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; k.box(0.16, 0.6, 0.16, Math.sin(a) * 0.98, 1.7, Math.cos(a) * 0.98, i % 2 ? A : B, FIXED, false, Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); } k.round(1.7, 0.02, 0, 0.015, 0, W, "y", false, FIXED, 18); return k.mesh(); }
/** an umbrella, open, its handle at the hand: painted white, so it can be anybody's colour */
/** (RB43, Blake: "pedestrian umbrellas could be improved") a domed canopy of eight panels over the HEAD, its stick leaning down to the hand it is held in, a hook below the hand. The origin is the hand. `pattern`: 0 plain, 1 every other panel cream, 2 spots */
export function brollyModel(pattern = 0): THREE.BufferGeometry {
  const k = new Kit(), TOP: V3 = [0.24, 1.02, -0.2], R = 0.7, N = 8, CREAM = C(0xf2ecd8), dome = (from: number, n: number, c: THREE.Color, a: number) => { const g = new THREE.SphereGeometry(R, n, 3, (from / N) * Math.PI * 2, (n / N) * Math.PI * 2, 0, Math.PI * 0.44); k.put(g, trs(TOP[0], TOP[1] - R * 0.62, TOP[2], 0, 0, 0, 1, 0.62, 1), c, a, true); };
  if (pattern === 1) for (let q = 0; q < N; q++) dome(q, 1, q % 2 ? CREAM : WHITE, q % 2 ? FIXED : PAINT); else dome(0, N, WHITE, PAINT);
  if (pattern === 2) for (let q = 0; q < 12; q++) { const a = q * 2.4, t = 0.35 + ((q * 7) % 12) / 12 * 0.85, d = new THREE.CircleGeometry(0.075, 7), n = new THREE.Vector3(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)), m = new THREE.Matrix4().compose(new THREE.Vector3(TOP[0] + n.x * R * 1.045, TOP[1] - R * 0.62 + n.y * R * 0.66, TOP[2] + n.z * R * 1.045), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(n.x, n.y / 0.62, n.z).normalize()), new THREE.Vector3(1, 1, 1)); k.put(d, m, CREAM, FIXED, false); }
  k.strut([0, -0.14, 0], [TOP[0], TOP[1] + 0.06, TOP[2]], 0.03, DARK, FIXED); k.round(0.05, 0.05, 0.0, -0.17, 0.02, WOOD, "x", false, FIXED, 7); k.round(0.018, 0.11, TOP[0], TOP[1] + 0.05, TOP[2], DARK, "y", false, FIXED, 5); return k.mesh(0.035);
}
