// RB28: THE TNN CLOCK TOWER EXCHANGE and the park's furniture, drawn. The plan (sizes, places, what is solid) is
// sim/square.ts; the look is Blake's picture: a Victorian cast-iron market pavilion in deep green and gold, a clock on
// top, four merchants in its four sides, a TV station in its roof.
//
// What it costs: the building is ONE mesh, and each merchant's side and each cut corner is one more that is only drawn
// from where it can be seen (the building itself hides the others); everything painted is on one sheet; the clock's
// eight hands are two instanced draws; the lamps, trees, benches, bins and beds are one instanced draw a kind.
import * as THREE from "three";
import { Geo, farAway, join2, seal, withInk } from "./geo.js";
import { TOWER as T, MERCHANTS, PROPS, SQ, CORNER, type PropKind } from "../sim/square.js";
import { towerArt, type Rect, type TowerArt } from "./towerart.js";
import type { Look } from "./look.js";

const GREEN = 0x1a5445, DEEP = 0x103d32, DARK = 0x10251f, GOLD = 0xd9a542, PALE = 0xf2cb67, CREAM = 0xf4e4bc, WOOD = 0x99572d, WOODD = 0x59341f, BLACK = 0x211923, STONE = 0x9a9490, STEEL = 0xaab2bd, CARD = 0xc79a62;
type V = [number, number, number];
interface O { rx?: number; ry?: number; rz?: number; /** a heavy outline / none */ bold?: boolean; plain?: boolean; glow?: boolean; /** a painted surface (look.ts) */ pat?: number }
const cube = new THREE.BoxGeometry().toNonIndexed(), rod = new THREE.CylinderGeometry(0.5, 0.5, 1, 10).toNonIndexed(), rod6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6).toNonIndexed(), cone = new THREE.CylinderGeometry(0.32, 0.5, 1, 10).toNonIndexed(), orb = new THREE.SphereGeometry(0.5, 10, 7).toNonIndexed(), blob = new THREE.IcosahedronGeometry(0.5, 1), /** a flower, a knob: twenty triangles, and nobody can tell */ bud = new THREE.IcosahedronGeometry(0.5, 0), quad = new THREE.PlaneGeometry(1, 1).toNonIndexed(), disc = new THREE.CircleGeometry(0.5, 28).toNonIndexed(), tri = (() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0.5, 0, 0, -0.5, 0, 0.5, 0.5, 0], 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 0.5, 0, 1, 1], 2)); return g; })();

/** Shapes into one mesh, in whatever frame `at` was last given (x to the right as you look at that side, y up, z out from the middle). */
class Build {
  private thin = new Geo(); private bold = new Geo(); private flat = new Geo(); private art = new Geo();
  private frame = new THREE.Matrix4(); private c = new THREE.Color(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private m = new THREE.Matrix4();
  constructor(readonly sheet: Record<string, Rect>) {}
  /** `n`: the way this side faces (sim x, z); drawn z is the sim's turned round */
  side(n: [number, number]) { const z = new THREE.Vector3(n[0], 0, -n[1]).normalize(), x = new THREE.Vector3(0, 1, 0).cross(z); this.frame.makeBasis(x, new THREE.Vector3(0, 1, 0), z); return this; }
  world() { this.frame.identity(); return this; }
  shape(g: THREE.BufferGeometry, p: V, s: V, col: number, o: O = {}) {
    this.m.compose(new THREE.Vector3(...p), this.q.setFromEuler(this.e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, "YXZ")), new THREE.Vector3(...s)).premultiply(this.frame);
    (o.plain ? this.flat : o.bold ? this.bold : this.thin).add(g, this.m, { color: this.c.setHex(col), alpha: o.glow ? 0 : o.pat ? 1 - o.pat * 0.01 : 1, flat: g !== orb && g !== rod && g !== blob && g !== bud });
  }
  /** a box by its middle; a cylinder, a tapered one, a ball: the same */
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: number, o: O = {}) { this.shape(cube, [x, y, z], [w, h, d], col, o); }
  rod(x: number, y: number, z: number, r: number, h: number, col: number, o: O = {}) { this.shape(r < 0.13 ? rod6 : rod, [x, y, z], [r * 2, h, r * 2], col, o); }
  cone(x: number, y: number, z: number, r: number, h: number, col: number, o: O = {}) { this.shape(cone, [x, y, z], [r * 2, h, r * 2], col, o); }
  ball(x: number, y: number, z: number, r: number, col: number, o: O = {}, sy = 1) { this.shape(r < 0.13 ? bud : orb, [x, y, z], [r * 2, r * 2 * sy, r * 2], col, o); }
  /** a square bar from one point to another */
  bar(a: V, b: V, w: number, h: number, col: number, o: O = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), z = B.clone().sub(A), l = z.length(); if (l < 1e-4) return; z.divideScalar(l); const up = Math.abs(z.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), x = up.clone().cross(z).normalize(), y = z.clone().cross(x);
    this.m.makeBasis(x.multiplyScalar(w), y.multiplyScalar(h), z.multiplyScalar(l)).setPosition(A.add(B).multiplyScalar(0.5)).premultiply(this.frame);
    (o.plain ? this.flat : o.bold ? this.bold : this.thin).add(cube, this.m, { color: this.c.setHex(col), alpha: o.glow ? 0 : o.pat ? 1 - o.pat * 0.01 : 1, flat: true });
  }
  /** a block with any eight corners: the four underneath, then the four on top, both going the same way round */
  block(p: V[], col: number, o: O = {}) {
    const f = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]], pos: number[] = []; const mid = p.reduce((a, q) => [a[0] + q[0] / 8, a[1] + q[1] / 8, a[2] + q[2] / 8] as V, [0, 0, 0] as V);
    for (const q of f) { const [a, b, c] = q.map((i) => new THREE.Vector3(...p[i])), n = b.clone().sub(a).cross(c.clone().sub(a)), out = n.dot(a.clone().sub(new THREE.Vector3(...mid))) >= 0, r = out ? q : [...q].reverse(); for (const i of [r[0], r[1], r[2], r[0], r[2], r[3]]) pos.push(...p[i]); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); this.shape(g, [0, 0, 0], [1, 1, 1], col, o); g.dispose();
  }
  /** a ring (or part of one) standing up, facing out */
  ring(x: number, y: number, z: number, r: number, t: number, col: number, o: O = {}, arc = Math.PI * 2, seg = r < 0.3 ? 12 : 24, spin = 0) { const g = new THREE.TorusGeometry(r, t, r < 0.3 ? 4 : 5, seg, arc); this.shape(g, [x, y, z], [1, 1, 1], col, { ...o, rz: (o.rz ?? 0) + spin }); g.dispose(); }
  /** an outline cut out of plate, `t` thick, standing up and facing out */
  plate(s: THREE.Shape, z: number, t: number, col: number, o: O = {}, seg = 9) { const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: seg }); this.shape(g, [0, 0, z], [1, 1, 1], col, o); g.dispose(); }
  /** something off the painted sheet */
  paint(name: string, x: number, y: number, z: number, w: number, h: number, o: O & { round?: boolean; flag?: boolean } = {}) {
    const r = this.sheet[name]; if (!r) throw new Error("not on the tower's sheet: " + name);
    this.m.compose(new THREE.Vector3(x, y, z), this.q.setFromEuler(this.e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, "YXZ")), new THREE.Vector3(w, h, 1)).premultiply(this.frame);
    this.art.add(o.flag ? tri : o.round ? disc : quad, this.m, { color: this.c.setHex(0xffffff), alpha: o.glow ? 0 : 1, ownUv: r, flat: true });
  }
  /** [the solid mesh, the painted one] */
  done(ink = 0.03, heavy = 0.06): [THREE.BufferGeometry | null, THREE.BufferGeometry | null] {
    let g: THREE.BufferGeometry | null = null; const more = (b: THREE.BufferGeometry) => { g = g ? join2(g, b) : b; };
    // (the thin outline goes last, so it can be left off from far away: `farAway`)
    if (this.flat.triangles) more(this.flat.build()); if (this.bold.triangles) more(withInk(this.bold.build(), heavy)); if (this.thin.triangles) more(withInk(this.thin.build(), ink)); if (g) (g as THREE.BufferGeometry).userData.body = (g as THREE.BufferGeometry).getAttribute("position").count - this.thin.triangles * 3;
    return [g, this.art.triangles ? this.art.build() : null];
  }
}

/** an eight-sided ring of points: a square of half-width `h` with its corners cut so its sides are 2c long; in the drawn frame */
const eight = (h: number, c: number, y: number): V[] => [[c, y, h], [h, y, c], [h, y, -c], [c, y, -h], [-c, y, -h], [-h, y, -c], [-h, y, c], [-c, y, h]];
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const C0 = T.half - T.cut;
/** the four cut corners, as the ways they face (sim x, z): south-east (the podium), south-west, north-west, north-east */
const CUTS: [number, number][] = [[Math.SQRT1_2, -Math.SQRT1_2], [-Math.SQRT1_2, -Math.SQRT1_2], [-Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, Math.SQRT1_2]];

/** the building everybody sees from everywhere: plinth, columns, roof, the station and its clock */
function frame(b: Build) {
  b.world();
  const slab = (h0: number, c0: number, y0: number, h1: number, c1: number, y1: number, col: number, o: O = {}) => { // an eight-sided slab or a slope, one block a side
    const lo = eight(h0, c0, y0), hi = eight(h1, c1, y1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; b.block([lo[i], lo[j], [0, y0, 0], [0, y0, 0], hi[i], hi[j], [0, y1, 0], [0, y1, 0]], col, o); } };
  slab(T.half + 0.32, C0 + 0.14, 0, T.half + 0.32, C0 + 0.14, 0.12, STONE, { pat: 7 }); slab(T.half + 0.12, C0 + 0.05, 0.12, T.half + 0.12, C0 + 0.05, 0.3, 0x7f7a78, { pat: 7 });
  b.box(0, 2.05, 0, T.core * 2, 3.7, T.core * 2, WOODD, { plain: true, pat: 14 }); // the timber room in the middle: every counter's back wall
  slab(T.half - 0.1, C0, 3.62, T.half - 0.1, C0, 3.66, 0x3a2a22, { plain: true }); // the ceiling over the counters
  // the walls between one merchant and the next
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a: [number, number] = [x * T.core, z * T.core], p: [number, number] = [x * (C0 + 0.1), z * (T.half - 0.25)], q: [number, number] = [x * (T.half - 0.25), z * (C0 + 0.1)]; for (const e of [p, q]) b.bar([a[0], 1.95, a[1]], [e[0], 1.95, e[1]], 0.12, 3.4, WOOD, { plain: true, pat: 14 }); }
  // ---- eight corner columns and, on each side, two more that frame the arch: a stepped base, a fluted shaft, a gold capital
  const column = (x: number, z: number, r = 0.17) => { b.rod(x, 0.5, z, r * 1.75, 0.42, DEEP); b.rod(x, 0.76, z, r * 1.5, 0.12, GOLD); b.rod(x, 1.95, z, r, 2.4, GREEN); b.rod(x, 1.15, z, r * 1.28, 0.08, GOLD, { plain: true }); b.rod(x, 2.86, z, r * 1.3, 0.07, GOLD, { plain: true }); b.cone(x, 3.1, z, r * 1.8, 0.34, GOLD, { rx: Math.PI }); b.box(x, 3.32, z, r * 3.3, 0.12, r * 3.3, DEEP); };
  for (const [x, , z] of eight(T.half, C0, 0)) column(x, z);
  for (const m of MERCHANTS) { b.side(m.n); for (const s of [-1, 1]) column(s * (T.counterW / 2 + 0.12), T.half + 0.02, 0.13); }
  // ---- the cornice: three layers, a gold line between them, a gutter; brackets under it
  b.world(); slab(T.half + 0.16, C0 + 0.07, 3.36, T.half + 0.16, C0 + 0.07, 3.6, DEEP); slab(T.half + 0.26, C0 + 0.11, 3.6, T.half + 0.26, C0 + 0.11, 3.67, GOLD, { plain: true }); slab(T.half + 0.42, C0 + 0.17, 3.67, T.half + 0.62, C0 + 0.26, 3.92, GREEN, { bold: true }); slab(T.half + 0.68, C0 + 0.28, 3.92, T.half + 0.68, C0 + 0.28, 4.0, GOLD);
  // ---- the roof: standing-seam sheets in greens that don't quite match, a raised seam between each, a gold cap down every hip
  const roof = (h0: number, c0: number, y0: number, h1: number, c1: number, y1: number, wide: number, cap: number) => {
    const lo = eight(h0, c0, y0), hi = eight(h1, c1, y1), under = 0.1;
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, len = Math.hypot(lo[j][0] - lo[i][0], lo[j][2] - lo[i][2]), n = Math.max(1, Math.round(len / wide));
      for (let k = 0; k < n; k++) { const a = mix(lo[i], lo[j], k / n), c = mix(lo[i], lo[j], (k + 1) / n), d = mix(hi[i], hi[j], k / n), e = mix(hi[i], hi[j], (k + 1) / n), dn = (p: V): V => [p[0] * 0.98, p[1] - under, p[2] * 0.98];
        b.block([dn(a), dn(c), dn(e), dn(d), a, c, e, d], [0x1f5b49, 0x1a5040, 0x236351, 0x1c5646][(i * 3 + k * 5) % 4], { plain: true });
        if (k) b.bar([a[0], a[1] + 0.03, a[2]], [d[0], d[1] + 0.03, d[2]], 0.05, 0.08, 0x2c705b, { plain: true }); }
      b.bar([lo[i][0], lo[i][1] + 0.04, lo[i][2]], [hi[i][0], hi[i][1] + 0.04, hi[i][2]], cap, cap, GOLD); } };
  roof(T.half + 0.74, C0 + 0.3, 4.0, 3.2, 2.0, 5.2, 0.8, 0.12);
  for (const [x, , z] of eight(T.half + 0.6, C0 + 0.25, 0)) { b.rod(x, 4.12, z, 0.15, 0.24, DEEP); b.ball(x, 4.42, z, 0.19, GOLD); b.ball(x, 4.64, z, 0.06, PALE, { plain: true }); }
  // ---- TNN: a square stage with a screen on each side, thick frames, a speaker either side
  const S = T.screen; b.box(0, 6.5, 0, S * 2 - 0.24, 2.7, S * 2 - 0.24, DEEP); b.box(0, 5.2, 0, S * 2 + 0.1, 0.22, S * 2 + 0.1, GOLD); b.box(0, 7.84, 0, S * 2 + 0.24, 0.2, S * 2 + 0.24, GREEN); b.box(0, 7.99, 0, S * 2 + 0.44, 0.12, S * 2 + 0.44, GOLD);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.rod(x * S, 6.5, z * S, 0.2, 2.6, GREEN); b.rod(x * S, 5.44, z * S, 0.27, 0.24, GOLD); b.rod(x * S, 7.62, z * S, 0.27, 0.2, GOLD); b.ball(x * (S + 0.05), 8.28, z * (S + 0.05), 0.24, GOLD); }
  for (const m of MERCHANTS) { b.side(m.n); const z = S + 0.02; b.box(0, 6.5, z - 0.06, 4.96, 2.42, 0.22, BLACK); for (const s of [-1, 1]) { b.box(0, 6.5 + s * 1.16, z + 0.03, 5.0, 0.14, 0.18, GOLD); b.box(s * 2.43, 6.5, z + 0.03, 0.14, 2.46, 0.18, GOLD); b.ball(s * 2.43, 6.5 + 1.16, z + 0.1, 0.12, PALE, { plain: true }); b.ball(s * 2.43, 6.5 - 1.16, z + 0.1, 0.12, PALE, { plain: true }); b.box(s * 1.5, 5.02, S + 0.42, 0.62, 0.34, 0.3, BLACK, { rx: 0.3 }); b.rod(s * 1.5, 5.0, S + 0.58, 0.12, 0.05, 0x4a4650, { rx: Math.PI / 2 + 0.3, plain: true }); } }
  // ---- the belfry's step, then the clock's own house
  b.world(); const sq = (h0: number, y0: number, h1: number, y1: number, col: number, o: O = {}) => { const p = (h: number, y: number): V[] => [[-h, y, h], [h, y, h], [h, y, -h], [-h, y, -h]]; b.block([...p(h0, y0), ...p(h1, y1)], col, o); };
  sq(S + 0.1, 8.05, 2.25, 8.62, 0x1f5b49); sq(2.3, 8.62, 2.3, 8.76, GOLD);
  const K = T.clock; b.box(0, 10.6, 0, K * 2, 3.7, K * 2, DEEP); sq(K + 0.28, 12.4, K + 0.5, 12.74, GREEN, { bold: true }); sq(K + 0.56, 12.74, K + 0.56, 12.84, GOLD);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.rod(x * K, 10.6, z * K, 0.2, 3.5, GREEN); b.rod(x * K, 8.95, z * K, 0.28, 0.34, GOLD); b.rod(x * K, 12.2, z * K, 0.28, 0.3, GOLD); b.rod(x * K, 10.6, z * K, 0.24, 0.1, GOLD, { plain: true }); b.ball(x * (K + 0.42), 13.06, z * (K + 0.42), 0.2, GOLD); }
  for (const m of MERCHANTS) { b.side(m.n); const z = K + 0.04; b.shape(rod, [0, T.dial, z], [T.dialR * 2.24, 0.16, T.dialR * 2.24], DARK, { rx: Math.PI / 2 }); b.ring(0, T.dial, z + 0.1, T.dialR * 1.05, 0.1, GOLD, {}, Math.PI * 2, 30); b.paint("dial", 0, T.dial, z + 0.1, T.dialR * 2, T.dialR * 2, { round: true, glow: true });
    for (const s of [-1, 1]) for (const t of [-1, 1]) { b.ring(s * 1.36, T.dial + t * 1.36, z + 0.06, 0.2, 0.045, GOLD, { plain: true }, Math.PI * 1.4, 10, s * t > 0 ? 0.6 : 2.4); b.ball(s * 1.36, T.dial + t * 1.36, z + 0.08, 0.08, PALE, { plain: true }); }
    // a little pediment over each dial, a gold rose in it
    const g = new THREE.Shape(); g.moveTo(-1.5, 12.62); g.quadraticCurveTo(0, 14.1, 1.5, 12.62); g.closePath(); b.plate(g, K + 0.36, 0.2, GREEN); b.ring(0, 12.98, K + 0.58, 0.2, 0.07, GOLD, {}, Math.PI * 2, 14); b.ball(0, 12.98, K + 0.6, 0.1, PALE, { plain: true }); }
  b.world(); sq(K + 0.42, 12.84, 1.62, 13.9, 0x1f5b49); sq(1.62, 13.9, 0.72, 15.2, 0x1a5040); sq(0.72, 15.2, 0.42, 15.7, 0x236351); sq(1.7, 13.86, 1.7, 13.95, GOLD, { plain: true }); sq(0.5, 15.7, 0.5, 15.84, GOLD);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.bar([x * (K + 0.42), 12.9, z * (K + 0.42)], [x * 1.62, 13.94, z * 1.62], 0.13, 0.13, GOLD); b.bar([x * 1.62, 13.94, z * 1.62], [x * 0.72, 15.24, z * 0.72], 0.11, 0.11, GOLD); }
  b.rod(0, 15.95, 0, 0.2, 0.24, DEEP); b.ball(0, 16.42, 0, 0.42, GOLD); b.rod(0, 17.0, 0, 0.1, 0.5, PALE); b.ball(0, 17.32, 0, 0.17, GOLD); b.rod(0, 17.72, 0, 0.035, 0.7, GOLD);
}

/** one merchant's side: the arch, the striped awning, the sign, the counter, and what is on it */
function shopSide(b: Build, i: number) {
  const m = MERCHANTS[i], W = T.counterW, cloth = parseInt(m.cloth.slice(1), 16); b.side(m.n);
  // the arch: a plate of iron with an oval cut out of it and rings pierced in its shoulders; a gold rose at the crown
  const s = new THREE.Shape(), w = W / 2, top = 3.42, spring = 2.5; s.moveTo(-w, spring); s.lineTo(-w, top); s.lineTo(w, top); s.lineTo(w, spring); s.absellipse(0, spring, w, 0.72, 0, Math.PI, false); for (const e of [-1, 1]) { const h = new THREE.Path(); h.absarc(e * (w - 0.34), 3.16, 0.13, 0, Math.PI * 2, true); s.holes.push(h); const k = new THREE.Path(); k.absarc(e * (w - 0.78), 3.28, 0.075, 0, Math.PI * 2, true); s.holes.push(k); }
  b.plate(s, T.half - 0.02, 0.12, GREEN); for (const e of [-1, 1]) { b.ring(e * (w - 0.34), 3.16, T.half + 0.12, 0.15, 0.03, GOLD, { plain: true }, Math.PI * 2, 12); b.ring(e * (w - 0.12), 2.72, T.half + 0.1, 0.16, 0.035, GOLD, { plain: true }, Math.PI * 1.3, 9, e > 0 ? 2.2 : -0.4); }
  // the two side bays: a panelled dado, an iron rail, a smaller arch
  const x0 = w + 0.12, x1 = C0; for (const e of [-1, 1]) { const mx = e * (x0 + x1) / 2, bw = x1 - x0; b.box(mx, 0.72, T.half - 0.12, bw, 0.84, 0.14, WOOD, { pat: 14 }); b.box(mx, 0.72, T.half - 0.03, bw - 0.44, 0.5, 0.05, WOODD, { plain: true }); b.box(mx, 1.17, T.half - 0.08, bw, 0.08, 0.26, GREEN); b.box(mx, 3.2, T.half - 0.02, bw, 0.34, 0.1, GREEN); for (let k = -1; k <= 1; k++) b.ring(mx + k * 0.34, 3.2, T.half + 0.05, 0.1, 0.025, GOLD, { plain: true }, Math.PI * 2, 9); b.box(mx, 1.95, T.half - 0.62, bw, 1.5, 0.06, WOODD, { plain: true, pat: 14 }); b.box(mx, 1.62, T.half - 0.42, bw, 0.05, 0.36, WOOD); b.box(mx, 2.22, T.half - 0.42, bw, 0.05, 0.36, WOOD); }
  // the awning: ten stripes, sloping out, each with its scallop
  const n = 10, aw = W + 0.5, sw = aw / n, y0 = 2.98, y1 = 2.46, z0 = T.half + 0.12, z1 = T.half + 1.16;
  for (let k = 0; k < n; k++) { const xa = -aw / 2 + k * sw, xb = xa + sw, c = k % 2 ? 0xf3e6c8 : cloth, xm = (xa + xb) / 2; b.block([[xa, y1 - 0.05, z1], [xb, y1 - 0.05, z1], [xb, y0 - 0.05, z0], [xa, y0 - 0.05, z0], [xa, y1, z1], [xb, y1, z1], [xb, y0, z0], [xa, y0, z0]], c); b.box(xm, y1 - 0.08, z1, sw, 0.14, 0.035, c); b.shape(rod, [xm, y1 - 0.14, z1 + 0.004], [sw * 0.96, 0.034, sw * 0.5], c, { rx: Math.PI / 2, plain: true }); } b.box(0, y1 - 0.01, z1 + 0.02, aw + 0.02, 0.03, 0.03, BLACK, { plain: true });
  for (const e of [-1, 1]) b.bar([e * aw / 2, y1, z1], [e * aw / 2, y0 - 0.35, z0], 0.04, 0.04, BLACK, { plain: true });
  // the sign: a cream oval in a gold rim, on two short chains from the cornice
  b.shape(rod, [0, 3.3, T.half + 0.42], [2.62, 0.1, 0.98], GOLD, { rx: Math.PI / 2, bold: true }); b.paint(m.word, 0, 3.3, T.half + 0.48, 2.42, 0.82, { round: true, glow: true }); for (const e of [-1, 1]) b.ball(e * 1.36, 3.3, T.half + 0.42, 0.1, PALE, { plain: true });
  // the counter: panelled timber, a thick worn top with a brass edge, a footrail, the merchant's own nameplate
  b.box(0, 0.66, 6.02, W, 0.74, 0.74, WOOD, { pat: 14 }); for (let k = 0; k < 4; k++) { const x = -W / 2 + (k + 0.5) * W / 4; b.box(x, 0.66, 6.4, W / 4 - 0.18, 0.54, 0.05, WOODD, { plain: true }); b.box(x, 0.66, 6.42, W / 4 - 0.4, 0.34, 0.05, 0x7a4423, { plain: true }); } b.box(0, 1.08, 6.04, W + 0.12, 0.1, 0.94, 0xb06a38, { pat: 14 }); b.box(0, 1.08, 6.52, W + 0.14, 0.05, 0.03, GOLD, { plain: true }); b.box(0, 0.38, 6.56, W - 0.2, 0.05, 0.05, GOLD); b.paint(m.name, 0, 0.7, 6.452, 1.9, 0.36);
  for (const e of [-1, 1]) { b.rod(e * 1.75, 2.62, 5.6, 0.02, 0.6, BLACK, { plain: true }); b.cone(e * 1.75, 2.34, 5.6, 0.17, 0.16, DEEP); b.ball(e * 1.75, 2.22, 5.6, 0.09, 0xfff0bf, { plain: true, glow: true }); } // two lamps over it
  const bx = (x: number, y: number, z: number, w2: number, h: number, d: number, col: number, o: O = {}) => b.box(x, y + h / 2, z, w2, h, d, col, o), TOP = 1.13, back = T.core + 0.16;
  for (const y of [1.35, 2.05]) for (const e of [-1, 1]) b.box(e * 1.35, y, back + 0.12, 1.5, 0.05, 0.34, WOOD); // two shelves each side of the merchant, on the back wall
  if (m.id === "sell") {
    // PENNY PINCHER: a brass till, coins in piles, an account book, a glass, an adding machine; a safe behind, and things he says are worthless
    bx(1.35, TOP, 6.0, 0.62, 0.22, 0.5, 0xb98528); b.block([[1.07, TOP + 0.22, 6.2], [1.63, TOP + 0.22, 6.2], [1.63, TOP + 0.22, 5.78], [1.07, TOP + 0.22, 5.78], [1.12, TOP + 0.3, 6.12], [1.58, TOP + 0.3, 6.12], [1.58, TOP + 0.6, 5.84], [1.12, TOP + 0.6, 5.84]], GOLD); bx(1.35, TOP + 0.58, 5.82, 0.42, 0.2, 0.12, 0xb98528); b.paint("cardA", 1.35, TOP + 0.68, 5.885, 0.3, 0.17); for (let k = 0; k < 9; k++) b.rod(1.2 + (k % 3) * 0.15, TOP + 0.33 + Math.floor(k / 3) * 0.085, 6.12 - Math.floor(k / 3) * 0.085, 0.045, 0.05, k % 4 ? CREAM : 0xc8351f, { rx: 0.8, plain: true }); b.rod(1.74, TOP + 0.42, 5.98, 0.025, 0.34, STEEL, { rz: -0.5 }); b.ball(1.83, TOP + 0.58, 5.98, 0.055, BLACK);
    for (const [x, z, n2] of [[0.62, 6.2, 5], [0.78, 6.08, 3], [0.5, 6.05, 7], [-0.35, 6.26, 2]]) for (let k = 0; k < n2; k++) b.rod(x + (k % 2) * 0.012, TOP + 0.018 + k * 0.034, z, 0.062, 0.03, k % 2 ? GOLD : PALE, { plain: k > 0 && k < n2 - 1 });
    b.box(-0.85, TOP + 0.035, 6.08, 0.62, 0.05, 0.42, 0x6b2f2a, { ry: 0.15 }); b.box(-0.85, TOP + 0.07, 6.08, 0.56, 0.03, 0.37, CREAM, { ry: 0.15, plain: true }); for (let k = 0; k < 5; k++) b.box(-0.99, TOP + 0.088, 5.96 + k * 0.06, 0.2, 0.004, 0.012, BLACK, { ry: 0.15, plain: true });
    b.ring(-1.42, TOP + 0.05, 6.12, 0.12, 0.022, GOLD, { rx: -Math.PI / 2 }); b.box(-1.62, TOP + 0.045, 6.22, 0.2, 0.035, 0.035, WOODD, { ry: 0.5 }); bx(-1.9, TOP, 5.95, 0.3, 0.1, 0.36, 0x3a4652, { rx: 0.12 }); for (let k = 0; k < 9; k++) b.box(-1.98 + (k % 3) * 0.08, TOP + 0.125, 6.05 - Math.floor(k / 3) * 0.08, 0.05, 0.03, 0.05, k === 2 ? 0xe07a3a : CREAM, { plain: true });
    bx(2.02, TOP, 6.02, 0.24, 0.2, 0.26, 0x55606e); b.box(2.02, TOP + 0.16, 6.2, 0.14, 0.3, 0.01, CREAM, { rx: -0.5, plain: true }); // the receipt printer
    bx(-1.5, 0.3, back + 0.3, 0.85, 0.9, 0.6, 0x39424e, { bold: true }); b.box(-1.5, 0.76, back + 0.62, 0.68, 0.72, 0.05, 0x4b5664); b.ring(-1.42, 0.78, back + 0.68, 0.13, 0.03, STEEL); for (let k = 0; k < 3; k++) b.box(-1.42, 0.78, back + 0.68, 0.3, 0.03, 0.03, STEEL, { rz: k * 1.05, plain: true }); // the safe
    b.rod(-1.75, 1.52, back + 0.12, 0.09, 0.28, GOLD); b.ball(-1.75, 1.74, back + 0.12, 0.11, GOLD, {}, 0.8); b.rod(-1.1, 1.5, back + 0.12, 0.13, 0.2, 0x3f8fb5); bx(1.15, 1.38, back + 0.12, 0.34, 0.26, 0.05, GOLD, { rx: -0.1 }); b.ball(1.75, 1.52, back + 0.12, 0.14, 0xe24b6b); b.ball(1.75, 1.7, back + 0.12, 0.09, 0xe24b6b); for (const [x, c] of [[-1.8, 0x7a3f9a], [-1.45, 0x2f8f5a], [-1.05, 0xc8351f], [1.0, 0x2b4fa8], [1.4, 0xd9a542], [1.8, 0x7a3f9a]] as const) bx(x, 2.08, back + 0.12, 0.26, 0.2 + (Math.abs(x) % 0.3), 0.24, c);
    b.paint("nochange", 0, 2.55, back + 0.03, 0.62, 0.62, { rz: 0.05 }); b.paint("cardB", -2.0, TOP + 0.2, 6.3, 0.3, 0.3, { rx: -0.25, rz: -0.06 });
    for (const e of [-1, 1]) { b.rod(e * 3.0, 1.78, T.half - 0.4, 0.1, 0.26, e > 0 ? GOLD : 0x8a5ad0); b.ball(e * 3.3, 1.74, T.half - 0.4, 0.09, 0xc8351f); bx(e * 2.75, 2.26, T.half - 0.4, 0.2, 0.26, 0.16, 0xd9a542); b.ball(e * 3.2, 2.36, T.half - 0.4, 0.11, 0x7dc4d8); }
  } else if (m.id === "scrap") {
    // SCRAPPY STEVE: a shredder with its teeth showing, gears, tools; six bins, one for each thing a thing is made of
    bx(1.3, TOP, 6.0, 0.78, 0.36, 0.56, 0x55606e); b.block([[0.95, TOP + 0.36, 6.24], [1.65, TOP + 0.36, 6.24], [1.65, TOP + 0.36, 5.76], [0.95, TOP + 0.36, 5.76], [0.78, TOP + 0.74, 6.36], [1.82, TOP + 0.74, 6.36], [1.82, TOP + 0.74, 5.62], [0.78, TOP + 0.74, 5.62]], 0xf2c230); for (let k = 0; k < 6; k++) b.box(1.0 + k * 0.12, TOP + 0.75, 6.0, 0.05, 0.12, 0.42, STEEL, { rz: 0.2 }); b.ball(1.6, TOP + 0.2, 6.3, 0.06, 0xe23b2b, { plain: true, glow: true }); b.box(1.15, TOP + 0.17, 6.29, 0.34, 0.16, 0.02, BLACK, { plain: true }); b.paint("danger", 1.75, TOP + 0.95, 5.66, 0.4, 0.4, { rz: -0.08 });
    const gear = (x: number, y: number, z: number, r: number, col: number, o: O = {}) => { b.shape(rod, [x, y, z], [r * 1.7, 0.07, r * 1.7], col, { rx: Math.PI / 2, ...o }); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.box(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92, z, r * 0.34, r * 0.34, 0.07, col, { rz: a, plain: true }); } b.shape(rod6, [x, y, z + 0.02], [r * 0.5, 0.08, r * 0.5], BLACK, { rx: Math.PI / 2, plain: true }); };
    gear(-0.5, TOP + 0.2, 6.1, 0.2, GOLD, {}); gear(-0.95, TOP + 0.14, 6.22, 0.14, STEEL); gear(-1.55, 2.62, back + 0.1, 0.32, 0x8a8f98); gear(-1.05, 2.72, back + 0.1, 0.22, GOLD); gear(1.6, 2.68, back + 0.1, 0.28, 0xb5673a);
    b.box(-1.5, TOP + 0.03, 6.1, 0.5, 0.04, 0.07, STEEL, { ry: 0.4 }); b.ring(-1.76, TOP + 0.03, 6.0, 0.07, 0.022, STEEL, { rx: -Math.PI / 2 }); b.box(-1.95, TOP + 0.04, 6.24, 0.36, 0.05, 0.05, 0xc8351f, { ry: -0.3 }); bx(-1.98, TOP, 5.9, 0.3, 0.16, 0.24, 0x2f8f5a); b.box(0.35, TOP + 0.06, 6.24, 0.24, 0.05, 0.1, BLACK); for (const e of [-1, 1]) b.ring(0.35 + e * 0.08, TOP + 0.09, 6.28, 0.06, 0.02, GOLD, { rx: -0.5 });
    ([[0x99572d, 0xc98d4f], [0x7f8794, 0xc3cad4], [0x2f8f5a, 0x5fe08a], [0x34323c, 0x55525e], [0xd4608c, 0xf29ac0], [0xd9a542, 0xf2cb67]] as const).forEach(([c, d], k) => { const x = (k < 3 ? -1.95 : 0.75) + (k % 3) * 0.55; bx(x, 1.38, back + 0.13, 0.46, 0.3, 0.3, c); for (let q = 0; q < 3; q++) b.box(x - 0.12 + q * 0.12, 1.72, back + 0.14, 0.13, 0.13, 0.13, d, { rz: q * 0.9, ry: q, plain: true }); });
    for (let k = 0; k < 4; k++) b.rod(-1.85 + k * 0.28, 2.19, back + 0.14, 0.1, 0.32, [0xc8351f, 0x2b4fa8, 0xf2c230, 0x7a3f9a][k], { rx: Math.PI / 2 }); b.ring(1.05, 2.28, back + 0.2, 0.17, 0.05, 0x2f2c36); b.ring(1.55, 2.28, back + 0.2, 0.17, 0.05, 0xc8351f); b.paint("yields", 0, 2.5, back + 0.03, 0.72, 0.72, { rz: -0.04 });
    for (const e of [-1, 1]) { gear(e * 3.02, 1.86, T.half - 0.36, 0.18, e > 0 ? GOLD : STEEL); bx(e * 3.0, 2.26, T.half - 0.4, 0.62, 0.24, 0.24, WOOD); for (let k = 0; k < 3; k++) b.rod(e * (2.82 + k * 0.17), 2.58, T.half - 0.4, 0.04, 0.3, STEEL, { rz: 0.2 * k, plain: true }); }
  } else if (m.id === "build") {
    // DODGY DAVE: a model fort with a flag, rolled plans, offcuts, his tools; a permit that ran out in 1987
    bx(-1.25, TOP, 5.98, 0.6, 0.34, 0.5, CARD); for (const [x, z] of [[-1.5, 5.78], [-1.0, 5.78], [-1.5, 6.18], [-1.0, 6.18]]) bx(x, TOP + 0.34, z, 0.13, 0.13, 0.13, 0xb98a50); bx(-1.25, TOP, 6.235, 0.18, 0.2, 0.02, BLACK, { plain: true }); bx(-0.88, TOP, 6.1, 0.24, 0.2, 0.26, 0xd9ab70); b.rod(-1.25, TOP + 0.62, 5.98, 0.014, 0.56, WOODD, { plain: true }); b.box(-1.12, TOP + 0.8, 5.98, 0.26, 0.17, 0.02, 0xc8351f);
    b.paint("blueprint", 0.1, TOP + 0.012, 6.1, 0.82, 0.58, { rx: -Math.PI / 2, rz: 0.12 }); for (const [x, z, a] of [[0.72, 5.86, 0.2], [0.66, 5.98, -0.12]]) b.rod(x, TOP + 0.05, z, 0.05, 0.6, 0xdfe9f7, { rz: Math.PI / 2, ry: a });
    b.box(1.3, TOP + 0.05, 6.2, 0.44, 0.06, 0.06, WOOD, { ry: -0.3 }); b.box(1.5, TOP + 0.07, 6.27, 0.13, 0.12, 0.26, 0x6d737d, { ry: -0.3 }); b.box(1.55, TOP + 0.045, 5.92, 0.62, 0.08, 0.1, 0xf2c230, { ry: 0.12 }); b.box(1.55, TOP + 0.09, 5.92, 0.13, 0.02, 0.07, 0x8fe07a, { ry: 0.12, plain: true, glow: true }); b.rod(1.98, TOP + 0.07, 6.2, 0.1, 0.13, 0xe8a02a); b.box(2.08, TOP + 0.02, 6.3, 0.2, 0.012, 0.04, 0xf7e27a, { plain: true });
    for (let k = 0; k < 6; k++) b.box(-1.95 + (k % 3) * 0.19, TOP + 0.05 + Math.floor(k / 3) * 0.09, 6.14, 0.13, 0.08, 0.42 - (k % 2) * 0.12, k % 2 ? 0xc98d4f : WOOD, { ry: 0.1 * k }); // offcuts
    for (let k = 0; k < 5; k++) b.box(-1.9 + k * 0.2, 1.05, back + 0.22, 0.12, 1.5, 0.05, k % 2 ? 0xc98d4f : 0xb0743c, { rx: -0.1, pat: 14 }); // planks leaning on the wall
    bx(1.1, 1.38, back + 0.13, 0.4, 0.26, 0.28, 0xc8351f); b.box(1.1, 1.72, back + 0.13, 0.26, 0.04, 0.04, BLACK); b.ball(1.72, 1.5, back + 0.14, 0.2, 0xf2c230, {}, 0.72); b.shape(rod, [1.72, 1.43, back + 0.18], [0.5, 0.03, 0.54], 0xf2c230, {}); bx(-1.55, 2.08, back + 0.13, 0.5, 0.3, 0.28, CARD); bx(-1.0, 2.08, back + 0.13, 0.32, 0.42, 0.28, 0xb98a50); for (let k = 0; k < 4; k++) b.rod(0.85 + k * 0.17, 2.3, back + 0.14, 0.05, 0.46, k % 2 ? 0xdfe9f7 : 0x2f62b0, { rz: 0.1 * k - 0.15 }); bx(1.75, 2.08, back + 0.13, 0.34, 0.2, 0.26, 0x55606e);
    b.paint("permit", 0, 2.52, back + 0.03, 0.62, 0.62, { rz: 0.17 });
    for (const e of [-1, 1]) { for (let k = 0; k < 3; k++) b.box(e * 3.0, 1.69 + k * 0.09, T.half - 0.4, 0.7 - k * 0.14, 0.07, 0.24, k % 2 ? 0xc98d4f : WOOD); b.rod(e * 2.85, 2.42, T.half - 0.4, 0.13, 0.34, e > 0 ? 0xf7f0e0 : 0x2b4fa8); bx(e * 3.25, 2.26, T.half - 0.4, 0.24, 0.2, 0.22, 0xe8a02a); }
  } else {
    // BIG BACKPACK BARRY: packs in every size, rolled mats, boots, gloves on hooks, a coil of rope
    const pack = (x: number, y: number, z: number, k: number, c: number, d: number) => { bx(x, y, z, 0.42 * k, 0.5 * k, 0.28 * k, c); bx(x, y + 0.06 * k, z + 0.17 * k, 0.3 * k, 0.24 * k, 0.1 * k, d); b.box(x, y + 0.53 * k, z + 0.02, 0.45 * k, 0.12 * k, 0.34 * k, d); b.rod(x, y + 0.68 * k, z, 0.1 * k, 0.56 * k, 0xc8351f, { rz: Math.PI / 2 }); for (const e of [-1, 1]) { b.box(x + e * 0.13 * k, y + 0.4 * k, z + 0.2 * k, 0.045 * k, 0.26 * k, 0.03, 0xf2c230, { plain: true }); b.box(x + e * 0.17 * k, y + 0.68 * k, z, 0.05 * k, 0.22 * k, 0.22 * k, BLACK, { plain: true }); } };
    pack(1.35, TOP, 5.98, 1.05, 0x4f7a3a, 0x3f6430); pack(-1.5, TOP, 5.98, 0.72, 0xc8562a, 0x9a3f1c); pack(-1.45, 1.38, back + 0.16, 0.9, 0x2b6fa8, 0x1f5480); pack(1.1, 1.38, back + 0.16, 0.86, 0x7a3f9a, 0x5a2d74); pack(1.7, 1.38, back + 0.16, 0.6, 0xd9a542, 0xa87a28); pack(-0.9, 1.38, back + 0.16, 0.5, 0xc8351f, 0x94271a);
    for (const e of [-1, 1]) { const x = -0.4 + e * 0.13; b.box(x, TOP + 0.045, 6.14, 0.16, 0.07, 0.38, 0xf7f0e0); b.box(x, TOP + 0.13, 6.06, 0.15, 0.12, 0.24, 0xff5a8a); b.box(x, TOP + 0.13, 6.21, 0.12, 0.04, 0.12, 0x2b4fa8, { plain: true }); } b.ring(0.45, TOP + 0.05, 6.14, 0.17, 0.05, 0xe8c07a, { rx: -Math.PI / 2 }); b.ring(0.45, TOP + 0.13, 6.14, 0.15, 0.045, 0xd9ab60, { rx: -Math.PI / 2 }); b.ring(-0.95, TOP + 0.03, 6.26, 0.05, 0.015, STEEL, { rx: -Math.PI / 2 }, Math.PI * 1.7, 10); b.ring(-1.0, TOP + 0.03, 6.14, 0.05, 0.015, 0xc8351f, { rx: -Math.PI / 2 }, Math.PI * 1.7, 10); bx(2.0, TOP, 6.05, 0.3, 0.2, 0.3, CARD);
    for (let k = 0; k < 4; k++) { const x = (k < 2 ? -1.8 : 1.05) + (k % 2) * 0.55; b.rod(x, 2.2, back + 0.14, 0.13, 0.46, [0x2f8f5a, 0xe07a1f, 0x2b4fa8, 0xc8351f][k], { rz: Math.PI / 2 }); b.rod(x, 2.2, back + 0.14, 0.135, 0.05, BLACK, { rz: Math.PI / 2, plain: true }); }
    b.bar([-2.1, 2.62, 5.75], [2.1, 2.62, 5.75], 0.03, 0.03, BLACK, { plain: true }); for (const [x, c] of [[-1.1, 0xf2c230], [-0.75, 0xf2c230], [0.8, 0xc8351f], [1.15, 0xc8351f]] as const) { b.box(x, 2.47, 5.75, 0.13, 0.2, 0.05, c); b.box(x, 2.36, 5.75, 0.17, 0.1, 0.06, c); } // gloves on a line
    b.paint("packlist", 0, 2.55, back + 0.03, 0.62, 0.62, { rz: -0.05 }); b.paint("sale", 2.02, TOP + 0.4, 6.12, 0.36, 0.36, { rx: -0.1, rz: 0.07 });
    for (const e of [-1, 1]) { pack(e * 3.02, 1.64, T.half - 0.42, 0.62, e > 0 ? 0xc8562a : 0x2f8f5a, e > 0 ? 0x9a3f1c : 0x1f6340); b.rod(e * 3.0, 2.38, T.half - 0.4, 0.12, 0.6, e > 0 ? 0x2b4fa8 : 0xe07a1f, { rz: Math.PI / 2 }); }
  }
}

/** the four cut corners: the podium, a newsstand, the council's noticeboard, the door the staff use */
function corner(b: Build, i: number) {
  b.side(CUTS[i]); const z = T.podium, w = 3.1;
  b.box(0, 0.75, z - 0.14, w, 0.9, 0.16, WOOD, { pat: 14 }); b.box(0, 1.23, z - 0.1, w, 0.08, 0.24, GREEN); b.box(0, 3.12, z - 0.12, w, 0.4, 0.14, GREEN); b.box(0, 2.1, z - 0.2, w, 1.7, 0.1, DEEP); for (let k = -2; k <= 2; k++) b.ring(k * 0.5, 3.12, z - 0.03, 0.14, 0.03, GOLD, { plain: true }, Math.PI * 2, 10);
  b.shape(rod, [0, 3.42, z + 0.34], [0.62, 0.12, 0.62], GOLD, { rx: Math.PI / 2 }); b.ring(0, 3.42, z + 0.42, 0.18, 0.05, PALE, { plain: true }, Math.PI * 2, 12); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.ball(Math.cos(a) * 0.36, 3.42 + Math.sin(a) * 0.36, z + 0.36, 0.09, GOLD, { plain: true }); } // the gold rose over each corner
  if (i === 0) { // ---- THE PODIUM: three round steps, a lectern with the city's arms, a microphone, a brass rail, bunting, two speakers
    const half = (r: number, h: number, y0: number, col: number) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.absarc(0, 0, r, Math.PI, 0, true); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 18 }); b.shape(g, [0, y0 + h, z], [1, 1, 1], col, { rx: Math.PI / 2, pat: 7 }); g.dispose(); };
    let y = 0; T.steps.forEach(([r, h], k) => { half(r, h - y, y, [0x8d8783, 0x9a9490, 0xa8a19c][k]); y = h; });
    const s = new THREE.Shape(); s.moveTo(-0.8, 0.5); s.lineTo(-0.8, 2.1); s.absarc(0, 2.1, 0.8, Math.PI, 0, true); s.lineTo(0.8, 0.5); s.closePath(); b.plate(s, z - 0.1, 0.1, WOODD); for (const e of [-1, 1]) { b.box(e * 0.38, 1.5, z + 0.02, 0.7, 1.9, 0.04, 0x7a4423, { pat: 14 }); b.ball(e * 0.1, 1.5, z + 0.07, 0.05, GOLD, { plain: true }); } b.ring(0, 2.1, z + 0.03, 0.84, 0.05, GOLD, {}, Math.PI, 16);
    const lz = z + 0.95; b.box(0, 0.56, lz, 1.02, 0.1, 0.72, WOODD); b.box(0, 1.08, lz, 0.84, 0.96, 0.54, WOOD, { pat: 14, bold: true }); b.paint("emblem", 0, 1.12, lz + 0.285, 0.56, 0.62); b.block([[-0.52, 1.56, lz + 0.34], [0.52, 1.56, lz + 0.34], [0.52, 1.56, lz - 0.34], [-0.52, 1.56, lz - 0.34], [-0.52, 1.64, lz + 0.34], [0.52, 1.64, lz + 0.34], [0.52, 1.82, lz - 0.34], [-0.52, 1.82, lz - 0.34]], 0xb06a38); b.rod(0, 1.92, lz - 0.05, 0.02, 0.34, BLACK, { rx: 0.2 }); b.ball(0, 2.12, lz, 0.085, 0x4a4650, {}, 1.2); b.rod(0, 2.04, lz - 0.01, 0.055, 0.06, STEEL, { rx: 0.2, plain: true });
    for (const e of [-1, 1]) { const p = [[1.62, 0.3], [1.38, 1.02], [0.98, 1.44]].map(([x, d]) => [e * x, 0.51, z + d] as V); p.forEach((q) => { b.rod(q[0], 0.92, q[2], 0.035, 0.84, GOLD); b.ball(q[0], 1.38, q[2], 0.07, PALE, { plain: true }); }); for (let k = 0; k < 2; k++) b.bar([p[k][0], 1.28, p[k][2]], [p[k + 1][0], 1.28, p[k + 1][2]], 0.05, 0.05, GOLD); b.box(e * 1.3, 2.62, z + 0.12, 0.42, 0.6, 0.34, BLACK, { rx: 0.15 }); for (const dy of [-0.13, 0.14]) b.shape(rod, [e * 1.3, 2.62 + dy, z + 0.3], [dy < 0 ? 0.28 : 0.17, 0.03, dy < 0 ? 0.28 : 0.17], 0x5a5560, { rx: Math.PI / 2 + 0.15, plain: true }); }
    for (let k = 0; k < 9; k++) b.paint("flag" + (k % 3), -1.24 + k * 0.31, 2.98 - Math.sin((k + 0.5) / 9 * Math.PI) * 0.12, z + 0.06, 0.29, 0.34, { flag: true }); b.paint("podium", 0, 0.34, z + 2.32, 1.0, 0.3, { rx: -0.05 });
  } else if (i === 1) { // the newsstand: today's DAILY SCRAP on a rack, a paper box, a plate for the TV station upstairs
    b.box(0, 1.9, z - 0.1, 1.9, 1.3, 0.06, WOOD, { pat: 14 }); for (let k = 0; k < 6; k++) b.paint("newspaper", -0.62 + (k % 3) * 0.62, 2.2 - Math.floor(k / 3) * 0.62, z - 0.05, 0.52, 0.56, { rz: (k % 2 ? 1 : -1) * 0.03 }); b.box(-0.95, 0.5, z + 0.24, 0.52, 0.9, 0.42, 0x2b4fa8); b.box(-0.95, 0.97, z + 0.24, 0.56, 0.08, 0.46, 0xc8351f); b.paint("newspaper", -0.95, 0.66, z + 0.456, 0.38, 0.42); b.paint("tnnplate", 0.62, 0.82, z - 0.04, 0.9, 0.45); for (let k = 0; k < 4; k++) b.box(0.55, 0.36 + k * 0.05, z + 0.2, 0.44, 0.05, 0.34, k % 2 ? CREAM : 0xd9ceb6, { ry: k * 0.08 });
  } else if (i === 2) { // the council's noticeboard: under its own little roof, lit
    b.box(0, 1.92, z - 0.08, 2.5, 1.36, 0.1, WOODD); b.box(0, 1.92, z - 0.03, 2.3, 1.18, 0.05, 0xb98a50, { plain: true }); b.paint("council1", -0.74, 2.02, z + 0.004, 0.62, 0.7, { rz: 0.03 }); b.paint("council2", 0.02, 1.86, z + 0.006, 0.56, 0.62, { rz: -0.06 }); b.paint("council3", 0.74, 2.04, z + 0.004, 0.58, 0.64, { rz: 0.04 }); b.paint("raccoons", 0.74, 1.5, z + 0.012, 0.42, 0.32, { rz: -0.05 }); b.block([[-1.4, 2.62, z + 0.4], [1.4, 2.62, z + 0.4], [1.4, 2.74, z - 0.1], [-1.4, 2.74, z - 0.1], [-1.4, 2.68, z + 0.4], [1.4, 2.68, z + 0.4], [1.4, 2.82, z - 0.1], [-1.4, 2.82, z - 0.1]], GREEN); for (const e of [-1, 1]) b.ball(e * 0.7, 2.56, z + 0.24, 0.06, 0xfff0bf, { plain: true, glow: true });
  } else { // the staff door, a meter, a drainpipe, a mop
    b.box(0, 1.35, z - 0.08, 1.0, 2.1, 0.08, GREEN); b.box(0, 1.35, z - 0.03, 0.8, 1.86, 0.05, 0x236351, { plain: true }); b.paint("staffonly", 0, 1.9, z + 0.004, 0.6, 0.38); b.ball(0.32, 1.3, z + 0.03, 0.06, GOLD); b.box(-1.0, 1.75, z - 0.02, 0.5, 0.66, 0.2, 0x8a8f98); b.shape(rod, [-1.0, 1.88, z + 0.09], [0.26, 0.03, 0.26], CREAM, { rx: Math.PI / 2, plain: true }); b.rod(1.18, 1.8, z + 0.02, 0.07, 3.2, DEEP); b.box(1.18, 0.34, z + 0.1, 0.16, 0.16, 0.3, DEEP); b.rod(0.82, 1.2, z + 0.1, 0.025, 1.7, WOOD, { rz: -0.12 }); b.rod(0.92, 0.42, z + 0.16, 0.16, 0.26, 0x7f8794);
  }
  // a gutter pipe down one side of every corner
  if (i !== 3) { b.rod(1.48, 1.95, z - 0.02, 0.06, 3.0, DEEP); b.box(1.48, 1.3, z - 0.02, 0.18, 0.06, 0.16, GOLD, { plain: true }); b.box(1.48, 2.5, z - 0.02, 0.18, 0.06, 0.16, GOLD, { plain: true }); }
}

/** one of each piece of park furniture, its foot at the origin, facing +z */
function furniture(kind: PropKind, sheet: Record<string, Rect>): THREE.BufferGeometry {
  const b = new Build(sheet);
  if (kind === "lamp") { b.rod(0, 0.12, 0, 0.27, 0.24, DEEP); b.rod(0, 0.32, 0, 0.19, 0.18, DEEP); b.rod(0, 0.44, 0, 0.21, 0.06, GOLD); b.rod(0, 1.75, 0, 0.075, 2.6, GREEN); b.rod(0, 1.0, 0, 0.11, 0.1, GOLD); b.rod(0, 2.9, 0, 0.12, 0.1, GOLD); b.bar([-0.3, 2.78, 0], [0.3, 2.78, 0], 0.05, 0.05, GREEN); b.cone(0, 3.1, 0, 0.16, 0.24, DEEP, { rx: Math.PI }); b.ball(0, 3.5, 0, 0.3, 0xfff1c4, { glow: true }); b.rod(0, 3.82, 0, 0.09, 0.1, GOLD); b.ball(0, 3.94, 0, 0.07, GOLD, { plain: true }); }
  else if (kind === "bench") { for (const e of [-1, 1]) { b.box(e * 0.82, 0.22, 0, 0.09, 0.44, 0.5, GREEN); b.box(e * 0.82, 0.66, -0.24, 0.09, 0.56, 0.08, GREEN, { rx: -0.18 }); b.box(e * 0.82, 0.64, 0.02, 0.1, 0.07, 0.5, DEEP); b.ball(e * 0.82, 0.66, 0.27, 0.07, GOLD, { plain: true }); } for (let k = 0; k < 4; k++) b.box(0, 0.45, -0.17 + k * 0.125, 1.86, 0.05, 0.1, k % 2 ? 0xa8632f : WOOD); for (let k = 0; k < 3; k++) b.box(0, 0.62 + k * 0.14, -0.23 - k * 0.026, 1.86, 0.1, 0.05, k % 2 ? 0xa8632f : WOOD, { rx: -0.18 }); }
  else if (kind === "bin") { b.rod(0, 0.42, 0, 0.27, 0.8, DEEP); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; b.box(Math.cos(a) * 0.29, 0.42, Math.sin(a) * 0.29, 0.05, 0.74, 0.05, GREEN, { ry: -a, plain: true }); } b.rod(0, 0.84, 0, 0.32, 0.07, GOLD); b.ball(0.05, 0.86, 0, 0.2, 0x34323c, {}, 0.5); b.box(-0.08, 0.98, 0.05, 0.2, 0.18, 0.14, CARD, { rz: 0.4, ry: 0.5 }); }
  else if (kind === "bush") { for (const [x, y, z, r, c] of [[0, 0.36, 0, 0.5, 0x3a8f3e], [0.42, 0.3, 0.1, 0.38, 0x4fae45], [-0.4, 0.3, 0.06, 0.4, 0x4fae45], [0.05, 0.62, -0.05, 0.34, 0x6cc24a]] as const) b.shape(blob, [x, y, z], [r * 2, r * 1.7, r * 2], c); for (let k = 0; k < 7; k++) b.ball(Math.cos(k * 2.4) * 0.5, 0.4 + (k % 3) * 0.16, Math.sin(k * 2.4) * 0.42, 0.055, k % 2 ? 0xffffff : 0xffd6e6, { plain: true }); }
  else if (kind === "planter") { // a round stone tub with a seat round it, a clipped tree and flowers
    b.rod(0, 0.22, 0, 1.25, 0.44, 0x8d8783, { pat: 7 }); b.rod(0, 0.46, 0, 1.32, 0.07, WOOD, { pat: 14 }); b.rod(0, 0.62, 0, 0.82, 0.3, 0x9a9490, { pat: 7 }); b.rod(0, 0.78, 0, 0.76, 0.04, 0x5a3b26, { plain: true }); b.rod(0, 1.5, 0, 0.09, 1.5, 0x80542e); for (const [x, y, z, r, c] of [[0, 2.65, 0, 0.78, 0x4fae45], [0.42, 2.35, 0.1, 0.5, 0x3f9a40], [-0.4, 2.4, -0.1, 0.52, 0x46a443], [0.1, 3.12, 0, 0.5, 0x6cc24a]] as const) b.shape(blob, [x, y, z], [r * 2, r * 1.8, r * 2], c);
    for (let k = 0; k < 11; k++) { const a = k * 0.571, r = 0.56; b.shape(bud, [Math.cos(a) * r, 0.88, Math.sin(a) * r], [0.3, 0.24, 0.3], k % 2 ? 0x4fae45 : 0x3a8f3e, { plain: true }); b.ball(Math.cos(a) * r, 1.02, Math.sin(a) * r, 0.08, [0xffd23a, 0xe5483a, 0xffffff, 0xf29ac0][k % 4]); } }
  else if (kind === "bed") { b.box(0, 0.12, 0, 1.9, 0.24, 0.8, 0x8d8783, { pat: 7 }); b.box(0, 0.25, 0, 1.7, 0.04, 0.6, 0x5a3b26, { plain: true }); for (let k = 0; k < 12; k++) { const x = -0.75 + (k % 6) * 0.3, z = k < 6 ? -0.15 : 0.16; b.shape(bud, [x, 0.36, z], [0.32, 0.26, 0.3], k % 3 ? 0x4fae45 : 0x3a8f3e, { plain: true }); b.ball(x + 0.03, 0.52, z, 0.085, [0xe5483a, 0xffd23a, 0xf29ac0, 0xffffff][k % 4]); } }
  else { for (let k = 0; k < 11; k++) { const a = k * 2.4, r = 0.55 + (k % 5) * 0.34; b.box(Math.cos(a) * r, 0.074 + (k % 3) * 0.006, Math.sin(a) * r, 0.26, 0.016, 0.15, [0xc9762b, 0xa8502a, 0xd9a036][k % 3], { ry: a * 1.7, plain: true }); } /* (RB43.7: what has come down. You can hear it underfoot) */ b.cone(0, 1.15, 0, 0.3, 2.3, 0x80542e); for (const [x, z, a] of [[0.5, 0.1, -0.7], [-0.45, 0.2, 0.7]] as const) b.rod(x, 2.35, z, 0.09, 1.0, 0x80542e, { rz: a }); for (const [x, y, z, r, c] of [[0, 3.6, 0, 1.45, 0x4fae45], [1.05, 3.1, 0.3, 0.95, 0x3f9a40], [-1.05, 3.2, 0.2, 1.0, 0x46a443], [0.2, 3.1, -0.95, 0.95, 0x3a8f3e], [0.1, 3.0, 1.0, 0.85, 0x5cba48], [0.35, 4.5, 0.1, 0.95, 0x6cc24a], [-0.55, 4.25, -0.2, 0.85, 0x5cba48]] as const) b.shape(blob, [x, y, z], [r * 2, r * 1.75, r * 2], c); }
  return b.done(kind === "tree" ? 0.07 : 0.028)[0]!;
}

export class Tower {
  readonly root = new THREE.Group();
  /** what throws a shadow that moves with the sun, for the city's own shadow map */
  readonly cast: THREE.Object3D[] = [];
  readonly art: TowerArt; triangles = 0;
  private park: { im: THREE.InstancedMesh; all: Float32Array; at: THREE.Sphere[]; n: number; /** not worth drawing from another street */ small: boolean }[] = []; private solid: THREE.Mesh[] = []; private off = false; private way = false;
  private sides: { mesh: THREE.Object3D[]; n: THREE.Vector3 }[] = []; private hands: THREE.InstancedMesh[] = []; private shown = -1;
  private readonly m = new THREE.Matrix4(); private readonly basis: THREE.Matrix4[];
  constructor(look: Look, screen: THREE.Texture) {
    const art = (this.art = towerArt()), paint = look.material(), sheet = look.sheet(art.texture); this.root.name = "tower";
    const add = (b: Build, name: string, to: THREE.Object3D[] | null) => { const [g, a] = b.done(); for (const [geo, mat] of [[g, paint], [a, sheet]] as const) if (geo) { this.triangles += geo.getAttribute("position").count / 3; const mesh = new THREE.Mesh(seal(geo), mat); mesh.name = name; this.root.add(mesh); to?.push(mesh); if (mat === paint) { this.cast.push(mesh); this.solid.push(mesh); } } };
    { const b = new Build(art.at); frame(b); this.bunting(b); this.ground(b); add(b, "the clock tower", null); }
    MERCHANTS.forEach((mc, i) => { const b = new Build(art.at), mesh: THREE.Object3D[] = []; shopSide(b, i); add(b, "counter " + mc.word, mesh); this.sides.push({ mesh, n: new THREE.Vector3(mc.n[0], 0, -mc.n[1]) }); });
    CUTS.forEach((n, i) => { const b = new Build(art.at), mesh: THREE.Object3D[] = []; corner(b, i); add(b, "corner " + i, mesh); this.sides.push({ mesh, n: new THREE.Vector3(n[0], 0, -n[1]) }); });
    this.basis = MERCHANTS.map((mc) => { const z = new THREE.Vector3(mc.n[0], 0, -mc.n[1]), x = new THREE.Vector3(0, 1, 0).cross(z); return new THREE.Matrix4().makeBasis(x, new THREE.Vector3(0, 1, 0), z); });
    // the four screens: one mesh, one picture between them (tnn.ts paints it)
    { const g = new Geo(), c = new THREE.Color(1, 1, 1); this.basis.forEach((q) => g.add(quad, new THREE.Matrix4().compose(new THREE.Vector3(0, 6.5, T.screen + 0.1), new THREE.Quaternion(), new THREE.Vector3(4.72, 2.18, 1)).premultiply(q), { color: c, alpha: 0, ownUv: [0, 0, 1, 1], flat: true })); const s = new THREE.Mesh(g.build(), look.sheet(screen)); s.name = "TNN"; this.root.add(s); }
    // the hands: the big one goes round once a ROUND; the little one once a MATCH
    for (const [len, w] of [[1.24, 0.15], [0.72, 0.2]]) { const b = new Build(art.at); b.world(); b.block([[-w / 2, -0.28, 0], [w / 2, -0.28, 0], [w / 2, -0.28, 0.05], [-w / 2, -0.28, 0.05], [-w * 0.36, len * 0.72, 0], [w * 0.36, len * 0.72, 0], [w * 0.36, len * 0.72, 0.05], [-w * 0.36, len * 0.72, 0.05]], BLACK, { plain: true }); b.block([[-w * 0.95, len * 0.7, 0], [w * 0.95, len * 0.7, 0], [w * 0.95, len * 0.7, 0.05], [-w * 0.95, len * 0.7, 0.05], [-0.01, len, 0], [0.01, len, 0], [0.01, len, 0.05], [-0.01, len, 0.05]], BLACK, { plain: true }); b.shape(rod, [0, 0, 0.04], [0.32, 0.1, 0.32], GOLD, { rx: Math.PI / 2, plain: true });
      const h = new THREE.InstancedMesh(b.done()[0]!, paint, 4); h.frustumCulled = false; h.name = "clock hand"; this.hands.push(h); this.root.add(h); }
    this.time(0, 0);
    // the park's furniture
    for (const kind of ["lamp", "tree", "bench", "bin", "bush", "bed", "planter"] as const) { const list = PROPS.filter((p) => p.kind === kind), geo = furniture(kind, art.at), im = new THREE.InstancedMesh(seal(geo), paint, list.length), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); list.forEach((p, i) => im.setMatrixAt(i, this.m.compose(new THREE.Vector3(p.x, 0, -p.z), q.setFromAxisAngle(up, Math.PI - p.yaw), new THREE.Vector3(p.s, p.s, p.s)))); im.name = "park " + kind; im.computeBoundingSphere(); im.frustumCulled = false; { const all = (im.instanceMatrix.array as Float32Array).slice(), r = kind === "tree" ? 8 : kind === "lamp" || kind === "planter" ? 5 : 3; this.park.push({ im, all, at: list.map((p) => new THREE.Sphere(new THREE.Vector3(p.x, 1.5, -p.z), r * Math.max(1, p.s))), n: -1, small: kind === "bed" || kind === "bin" || kind === "bush" || kind === "bench" }); } this.triangles += (geo.getAttribute("position").count / 3) * list.length; this.root.add(im); this.cast.push(im); this.solid.push(im); }
  }
  /** strings of flags from the eaves out to the lamps at the four corners of the paving */
  private bunting(b: Build) {
    b.world(); let f = 0; const string = (a: V, c: V, n: number, sag: number) => { const at = (t: number): V => { const p = mix(a, c, t); return [p[0], p[1] - Math.sin(t * Math.PI) * sag, p[2]]; }, ry = Math.atan2(-(c[2] - a[2]), c[0] - a[0]); for (let k = 0; k < n; k++) { const p = at(k / n), q = at((k + 1) / n), m = at((k + 0.5) / n); b.bar(p, q, 0.02, 0.02, BLACK, { plain: true }); for (const turn of [0, Math.PI]) b.paint("flag" + (f % 3), m[0], m[1] - 0.2, m[2], 0.34, 0.4, { flag: true, ry: ry + turn }); f++; } };
    for (const [sx, sz] of CORNER) { const lx = sx * 9.6, lz = -sz * 11.2; string([sx * 4.1, 3.95, -sz * 6.95], [lx, 3.45, lz], 14, 0.45); string([sx * 6.95, 3.95, -sz * 4.1], [lx, 3.45, lz], 14, 0.45); }
    // (none across the ways in: from the street they hung exactly over the station's name)
  }
  /** chalk on the bricks, a newspaper, a flattened box or two */
  private ground(b: Build) {
    b.world(); const flat = (name: string, x: number, z: number, w: number, h: number, a: number, y = 0.022) => b.paint(name, x, y, -z, w, h, { rx: -Math.PI / 2, ry: a });
    flat("hopscotch", -11.2, 7.4, 1.5, 2.1, 0.5); flat("chalkduck", 12.8, -7.2, 1.8, 1.8, -0.4); flat("arrow", 13.2, 6.6, 1.7, 1.5, 0.3); flat("newspaper", -9.4, -6.6, 0.5, 0.62, 0.9, 0.03); flat("newspaper", 4.6, 17.2, 0.5, 0.62, -0.5, 0.03); flat("council2", -4.2, -21.4, 0.34, 0.4, 1.9, 0.03);
    for (const [x, z, a] of [[10.6, -9.9, 0.4], [-20.2, 2.6, 1.2], [3.9, -14.4, 2.2]]) { b.box(x, 0.03, -z, 0.7, 0.02, 0.5, CARD, { ry: a, plain: true }); b.box(x + 0.3, 0.05, -z + 0.2, 0.3, 0.02, 0.34, 0xb98a50, { ry: a + 0.5, rz: 0.12, plain: true }); }
    void SQ;
  }
  /** every tree and lamp, wherever you're looking: for the city's shadow, which is drawn once and kept */
  everything() { for (const p of this.park) { (p.im.instanceMatrix.array as Float32Array).set(p.all); p.im.count = p.at.length; p.im.visible = true; p.im.instanceMatrix.needsUpdate = true; p.n = -1; } }
  /** `round`: how far through the round (0..1); `match`: how far through the match */
  time(round: number, match: number) {
    const key = Math.round(round * 7200) * 10000 + Math.round(match * 2000); if (key === this.shown) return; this.shown = key; this.art.dial();
    this.hands.forEach((h, k) => { this.basis.forEach((q, i) => h.setMatrixAt(i, this.m.makeRotationZ(-(k ? match : round) * Math.PI * 2).setPosition(0, T.dial, T.clock + (k ? 0.2 : 0.27)).premultiply(q))); h.instanceMatrix.needsUpdate = true; });
  }
  /** only the sides you could see from here: the building hides the rest of itself */
  update(cam: THREE.Vector3, view: Pick<THREE.Frustum, "intersectsSphere">) {
    const far = cam.x * cam.x + cam.z * cam.z > 130 * 130 && cam.y < 45; this.root.visible = !far; if (far) return;
    { const out = Math.max(Math.abs(cam.x) - SQ.park[0], Math.abs(cam.z) - SQ.park[1], cam.y - 20), off = out > 28; this.way = out > 45; if (off !== this.off) { this.off = off; for (const m of this.solid) farAway(m.geometry, off); } } // (the thin outlines are under a pixel from here)
    for (const p of this.park) { if (this.way && p.small) { p.im.visible = false; p.n = -1; continue; } let n = 0, key = 0; p.at.forEach((s, i) => { if (view.intersectsSphere(s)) { n++; key = key * 31 + i + 1; key %= 1e9; } }); if (key === p.n) continue; p.n = key; const to = p.im.instanceMatrix.array as Float32Array; let k = 0; p.at.forEach((s, i) => { if (view.intersectsSphere(s)) to.set(p.all.subarray(i * 16, i * 16 + 16), 16 * k++); }); p.im.count = n; p.im.visible = n > 0; p.im.instanceMatrix.needsUpdate = true; }
    for (const s of this.sides) { const on = cam.x * s.n.x + cam.z * s.n.z > 4.6; for (const m of s.mesh) m.visible = on; }
  }
}
