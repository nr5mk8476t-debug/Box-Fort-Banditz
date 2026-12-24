// THE PROPS for the folder's photographs and drawings, built from round shapes: the money bag, coins, notes, a glove. The bandit in the photographs is the game's own (render/bean.ts).
import * as THREE from "three";
import type { Studio } from "./ink.js";
export type V = [number, number, number];
export const FINE = 0.5, MARK = 0.75;
export const v3 = (p: V) => new THREE.Vector3(...p);
export const M = (p: V = [0, 0, 0], r: V = [0, 0, 0], s: V | number = 1) => new THREE.Matrix4().compose(v3(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new THREE.Vector3(s, s, s) : v3(s));
/** shapes that share one line round them */
export class Thing {
  private list: THREE.BufferGeometry[] = [];
  constructor(private st: Studio, readonly at = new THREE.Matrix4(), private line = 0) {}
  put(g: THREE.BufferGeometry, hex: number, m = new THREE.Matrix4()) { const o = g.index ? g.toNonIndexed() : g.clone(), n = o.getAttribute("position").count, c = new THREE.Color(hex), col = new Float32Array(n * 4); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b, 1], i * 4); o.setAttribute("color", new THREE.Float32BufferAttribute(col, 4)); for (const k of Object.keys(o.attributes)) if (!["position", "normal", "color"].includes(k)) o.deleteAttribute(k); o.applyMatrix4(m); this.list.push(o); return this; }
  box(w: number, h: number, d: number, hex: number, p: V = [0, 0, 0], r: V = [0, 0, 0]) { return this.put(new THREE.BoxGeometry(w, h, d), hex, M(p, r)); }
  ball(rx: number, ry: number, rz: number, hex: number, p: V = [0, 0, 0], r: V = [0, 0, 0]) { return this.put(new THREE.SphereGeometry(1, 40, 28), hex, M(p, r, [rx, ry, rz])); }
  cyl(r0: number, r1: number, h: number, hex: number, p: V = [0, 0, 0], r: V = [0, 0, 0]) { return this.put(new THREE.CylinderGeometry(r1, r0, h, 40), hex, M(p, r)); }
  pipe(pts: V[], r: number, hex: number, closed = false) { const c = pts.length === 2 ? new THREE.LineCurve3(v3(pts[0]), v3(pts[1])) : new THREE.CatmullRomCurve3(pts.map(v3), closed); this.put(new THREE.TubeGeometry(c as THREE.Curve<THREE.Vector3>, pts.length * 14, r, 18, closed), hex); if (!closed) for (const p of [pts[0], pts[pts.length - 1]]) this.ball(r, r, r, hex, p); return this; }
  slab(shape: THREE.Shape, d: number, hex: number, m = new THREE.Matrix4()) { return this.put(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 24 }), hex, m); }
  /** into the picture, as one thing. `line` (above): 0 = its own ink line, FINE = a thin one, MARK = none */
  done(id = this.st.next(this.line)) { let n = 0; for (const g of this.list) n += g.getAttribute("position").count; const out = new THREE.BufferGeometry(); for (const [k, s] of [["position", 3], ["normal", 3], ["color", 4]] as const) { const a = new Float32Array(n * s); let o = 0; for (const g of this.list) { a.set(g.getAttribute(k).array as Float32Array, o); o += g.getAttribute(k).array.length; } out.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); } return this.st.add(out, { at: this.at, id }); }
}
const CARD = 0xc98f52, CARDD = 0xa8713c, DARK = 0x2a2730, WHITE = 0xf7f3ea;
export const COL = { CARD, CARDD, DARK, WHITE, GOLD: 0xf4b81f, GREEN: 0x1c7a35, LEAF: 0x3fae4a, RED: 0xd23a2c, SACK: 0xc99a5c, STEEL: 0x8f99a3 };
/** a cartoon glove at the end of an arm: `m` puts the wrist, fingers along -y, the back of the hand toward +z */
export function glove(st: Studio, m: THREE.Matrix4, side: 1 | -1, how: "flat" | "grip" | "fist" = "flat") {
  const t = new Thing(st, m); t.ball(0.092, 0.095, how === "flat" ? 0.05 : 0.07, WHITE, [0, -0.11, 0]);
  if (how === "flat") for (let i = -1; i <= 1; i++) t.pipe([[i * 0.05, -0.15, 0], [i * 0.075, -0.225, 0.005], [i * 0.092, -0.28, 0]], 0.036, WHITE);
  else for (let i = -1; i <= 1; i++) t.pipe([[i * 0.056, -0.15, 0.03], [i * 0.058, -0.21, -0.01], [i * 0.056, -0.18, how === "fist" ? -0.07 : -0.08]], 0.034, WHITE);
  t.pipe([[0.06 * side, -0.07, 0], [0.125 * side, -0.11, 0.015], [0.145 * side, -0.165, 0.01]], 0.034, WHITE); t.done();
  const c = new Thing(st, m); c.put(new THREE.TorusGeometry(0.062, 0.03, 16, 32), WHITE, M([0, -0.01, 0], [Math.PI / 2, 0, 0])); c.done();
}
/** an arm or a leg through these points */
export const limb = (st: Studio, pts: V[], r: number, hex: number) => { const t = new Thing(st); t.pipe(pts, r, hex); t.done(); };
/** THE MONEY BAG, sat on the ground at `m`, about 1.6 across at size 1 */
export function bag(st: Studio, m: THREE.Matrix4, dollar = true, lumps = 0.03) {
  const R = 0.8, prof: [number, number][] = [[0.0, 0.0], [0.5, 0.0], [0.72, 0.1], [0.82, 0.34], [0.78, 0.62], [0.6, 0.88], [0.36, 1.06], [0.19, 1.15], [0.155, 1.2], [0.19, 1.27], [0.3, 1.4], [0.35, 1.47], [0.3, 1.45], [0.0, 1.32]];
  const c = new THREE.CatmullRomCurve3(prof.map(([x, y]) => new THREE.Vector3(x, y, 0))), lath = new THREE.LatheGeometry(c.getPoints(90).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 96), P = lath.getAttribute("position");
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), top = Math.max(0, y - 1.0), f = 1 + (y > 1.2 ? 0.13 * Math.sin(a * 7) : 0) + lumps * Math.sin(a * 3 + 1.3) * Math.sin(y * 5) + (y > 0.85 && y <= 1.2 ? 0.05 * Math.sin(a * 9) : 0); P.setXYZ(i, x * f, y + (y > 1.36 ? 0.05 * Math.sin(a * 5 + 1) : 0) + top * 0, z * f); }
  lath.computeVertexNormals(); { const N = lath.getAttribute("normal"), w = 91; for (let j = 0; j < w; j++) { const k = 96 * w + j, x = N.getX(j) + N.getX(k), y = N.getY(j) + N.getY(k), z = N.getZ(j) + N.getZ(k), l = Math.hypot(x, y, z) || 1; N.setXYZ(j, x / l, y / l, z / l); N.setXYZ(k, x / l, y / l, z / l); } }
  const t = new Thing(st, m); t.put(lath, COL.SACK); t.done(); const s = new Thing(st, m); s.put(new THREE.TorusGeometry(0.17, 0.035, 14, 40), 0xd98a1e, M([0, 1.2, 0], [Math.PI / 2 + 0.06, 0, 0])); s.put(new THREE.TorusGeometry(0.165, 0.03, 14, 40), 0xd98a1e, M([0, 1.15, 0], [Math.PI / 2 - 0.05, 0, 0])); s.done();
  if (!dollar) return; const mesh = new THREE.Mesh(lath, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(); mesh.updateMatrixWorld();
  const on = (x: number, y: number): V => { ray.set(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1)); const h = ray.intersectObject(mesh)[0]; return h ? [h.point.x, h.point.y, h.point.z + 0.012] : [x, y, R]; };
  const cy = 0.66, S = ([[0.17, 0.17], [0.09, 0.235], [-0.05, 0.24], [-0.155, 0.17], [-0.14, 0.075], [-0.03, 0.02], [0.08, -0.03], [0.16, -0.1], [0.14, -0.2], [0.03, -0.25], [-0.1, -0.235], [-0.18, -0.16]] as const).map(([x, y]) => on(x * 1.08, cy + y));
  const d = new Thing(st, m, FINE); d.pipe(S, 0.047, COL.GREEN); for (const [a, b] of [[0.24, 0.35], [-0.35, -0.25]]) d.pipe([on(0, cy + a), on(0, cy + (a + b) / 2), on(0, cy + b)], 0.04, COL.GREEN); d.done();
}
export function coin(st: Studio, m: THREE.Matrix4, r = 0.13) { const t = new Thing(st, m); t.cyl(r, r, r * 0.34, COL.GOLD); t.done(); const u = new Thing(st, m, FINE); u.cyl(r * 0.68, r * 0.68, 0.01, 0xffd65a, [0, r * 0.17 + 0.004, 0]); u.done(); }
/** a wad of notes with a paper band, its middle on `m` */
export function wad(st: Studio, m: THREE.Matrix4, w = 0.6, h = 0.13, d = 0.32) {
  const t = new Thing(st, m); t.box(w, h, d, COL.LEAF); t.done(); const e = new Thing(st, m, FINE); e.box(w * 0.8, 0.006, d * 0.68, 0x2d8a3b, [0, h / 2, 0]); e.done(); const f = new Thing(st, m, FINE); f.box(w * 0.7, 0.01, d * 0.54, 0x5cc564, [0, h / 2, 0]); f.done(); const b = new Thing(st, m, FINE); b.box(w * 0.2, h + 0.018, d + 0.018, 0xf0d6a2, [0, 0, 0]); b.done();
}
export function note(st: Studio, m: THREE.Matrix4, w = 0.5, d = 0.25) { const t = new Thing(st, m); t.box(w, 0.014, d, COL.LEAF); t.done(); const f = new Thing(st, m, FINE); f.box(w * 0.82, 0.018, d * 0.7, 0x5cc564); f.done(); const o = new Thing(st, m, FINE); o.cyl(d * 0.22, d * 0.22, 0.024, 0x2d8a3b); o.done(); }
/** a sheet of cardboard with its cut edge */
export function sheet(st: Studio, m: THREE.Matrix4, w: number, h: number, hex = CARD, t = 0.05) { const a = new Thing(st, m); a.box(w, h, t, hex); a.done(); const b = new Thing(st, m, MARK); for (let i = 0; i < 3; i++) b.box(w * (0.1 + 0.09 * i), 0.008, t + 0.004, CARDD, [w * (-0.3 + i * 0.27), h * (0.25 - 0.23 * i), 0]); b.done(); }
export function strip(st: Studio, m: THREE.Matrix4, w: number, h = 0.12, duct = true) { const a = new Thing(st, m, FINE); a.box(w, h, 0.012, duct ? 0xa9adb3 : 0xe9d8ac); a.done(); }
export function star(r: number, k = 0.45) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * k : r; if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; }
