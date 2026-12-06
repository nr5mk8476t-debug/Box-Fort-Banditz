// The yard, drawn (RB1): every hand-placed part of the scene goes into ONE merged mesh in the chosen look (painted
// cardboard), plus one small mesh for the two signs. The sim's z axis points the other way from three.js's (the
// shared movement code came from a left-handed engine), so everything drawn is mirrored in z here and nowhere else:
// use `rz()` for positions and `ryaw()` for headings.
import * as THREE from "three";
import { YARD_PARTS, YARD_POOLS, type Mat, type Part } from "../sim/scene.js";
import { Geo, hash3, trs } from "./geo.js";

export const rz = (z: number) => -z;
/** a model faces +z; this turns it to face the sim's heading */
export const ryaw = (yaw: number) => Math.PI - yaw;

/** The yard's paint, chosen to sit with the workshop's fort (assets/src/fort.py) and ground. */
const PAINT: Record<Mat, number> = {
  grass: 0x7ba24f, dirt: 0xa98a5c, paving: 0xb9ad98, road: 0x77736f, cardboard: 0xc9995c, cardboardDark: 0xa97c46, tape: 0xe6d7b4, wood: 0x9a6638, woodDark: 0x7a4c26,
  metal: 0x8b9aa3, canvasRed: 0xc8402c, canvasWhite: 0xefe6cf, leaf: 0x6a9a3e, leafDark: 0x4d7c36, trunk: 0x74502f, rubber: 0x3a3840, sofa: 0x8f5574,
  gold: 0xe9b62c, glass: 0xffd27a, black: 0x2a2622, white: 0xf3eee0, peel: 0xf0cd3a, flagRed: 0xb8362c, sign: 0xffffff,
  // the grey-box shops: walls tinted by tier (low: worn brick red, mid: blue-grey, high: cream), fixtures in plain greys
  wallLow: 0xb08a78, wallMid: 0x8fa3b0, wallHigh: 0xd9d0b8, floor: 0xc4c0b6, staffFloor: 0xb3a3c4,
  shelf: 0xa8a294, counter: 0x8a6f58, bench: 0x9a9284, island: 0x9fc0cc, machine: 0xd0d4d8, seat: 0xc08a8a, crate: 0xc09a68,
};
const WONK = 0.045, LEAN = 0.022, VARY = 0.09, GROUND_SHADE = 0.24, CELL = 3;

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function patch(x: number, z: number): number { // soft low-frequency blotches
  const f = (gx: number, gz: number) => hash3(gx, 0, gz, 7);
  const sx = x / 5, sz = z / 5, x0 = Math.floor(sx), z0 = Math.floor(sz), tx = smooth(0, 1, sx - x0), tz = smooth(0, 1, sz - z0);
  return (f(x0, z0) * (1 - tx) + f(x0 + 1, z0) * tx) * (1 - tz) + (f(x0, z0 + 1) * (1 - tx) + f(x0 + 1, z0 + 1) * tx) * tz;
}

export function buildYard(signRect: (p: Part) => [number, number, number, number]): { yard: THREE.BufferGeometry; signs: THREE.BufferGeometry } {
  const geo = new Geo(), signs = new Geo();
  const col = new THREE.Color();
  const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 9), cone = new THREE.ConeGeometry(0.5, 1, 6), ball = new THREE.IcosahedronGeometry(0.5, 1), plane = new THREE.PlaneGeometry(1, 1);
  YARD_PARTS.forEach((p: Part, idx: number) => {
    if (p.hidden) return;
    const h = (s: number) => hash3(p.x, p.y, p.z, idx * 7 + s);
    const wonkK = p.wonk ?? 1, flat = !!p.flat;
    const lean = flat || !wonkK ? 0 : LEAN * wonkK;
    col.setHex(PAINT[p.mat]).multiplyScalar((p.tint ?? 1) * (1 + (h(1) - 0.5) * 2 * VARY));
    const shade = (v: THREE.Vector3, c: THREE.Color) => {
      if (flat) { c.multiplyScalar(0.86 + 0.28 * patch(v.x, v.z)); return; }
      if (!p.glow) c.multiplyScalar(1 - GROUND_SHADE * (1 - smooth(0, 1.4, v.y))); // painted grime towards the ground
      c.multiplyScalar(1 + (hash3(v.x, v.y, v.z, 3) - 0.5) * VARY);
    };
    const base = { color: col, alpha: p.glow ? 0 : 1, shade };
    const m = trs(p.x, p.y, rz(p.z), -(p.rx ?? 0) + (h(4) - 0.5) * lean, p.shape === "sign" ? Math.PI - (p.ry ?? 0) : -(p.ry ?? 0), (p.rz ?? 0) + (h(5) - 0.5) * lean);
    if (p.shape === "sign") {
      signs.add(plane, m.clone().scale(new THREE.Vector3(p.w, p.h, 1)), { color: col.setHex(0xffffff), alpha: p.glow ? 0 : 1, ownUv: signRect(p) });
      return;
    }
    if (p.shape === "box" && flat && (p.w > CELL * 1.2 || p.d > CELL * 1.2)) {
      // a ground sheet: its top only, cut into cells so the painted blotches have vertices to live in
      const nx = Math.ceil(p.w / CELL), nz = Math.ceil(p.d / CELL);
      const top = new THREE.PlaneGeometry(p.w, p.d, nx, nz).rotateX(-Math.PI / 2);
      geo.add(top, m.clone().multiply(trs(0, p.h / 2, 0)), base);
      top.dispose();
      return;
    }
    if (p.shape === "box") {
      const g = new THREE.BoxGeometry(p.w, p.h, p.d);
      const amp = WONK * wonkK, ax = Math.min(amp, p.w * 0.16), ay = Math.min(amp, p.h * 0.16), az = Math.min(amp, p.d * 0.16);
      const warp = amp > 0 && !flat ? (v: THREE.Vector3) => {
        const c = (v.x > 0 ? 1 : 0) + (v.y > 0 ? 2 : 0) + (v.z > 0 ? 4 : 0);
        v.x += (h(10 + c) - 0.5) * 2 * ax; v.y += (h(20 + c) - 0.5) * 2 * ay; v.z += (h(30 + c) - 0.5) * 2 * az;
      } : undefined;
      geo.add(g, m, { ...base, flat: true, warp });
      g.dispose();
      return;
    }
    geo.add(p.shape === "cyl" ? cyl : p.shape === "cone" ? cone : ball, m.clone().scale(new THREE.Vector3(p.w, p.h, p.d)), { ...base, flat: true });
  });
  cyl.dispose(); cone.dispose(); ball.dispose(); plane.dispose();
  return { yard: geo.build(), signs: signs.build() };
}

/** Night: warm pools of lantern light painted on the ground (one additive mesh, no real lights). */
export function buildPools(extra: { x: number; z: number; r: number }[] = []): THREE.Mesh {
  const pos: number[] = [], colr: number[] = [];
  const warm = new THREE.Color(0xffb85a).multiplyScalar(0.5);
  for (const p of [...YARD_POOLS, ...extra]) {
    const N = 20, y = 0.03;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
      pos.push(p.x, y, rz(p.z), p.x + Math.cos(a1) * p.r, y, rz(p.z + Math.sin(a1) * p.r), p.x + Math.cos(a0) * p.r, y, rz(p.z + Math.sin(a0) * p.r));
      colr.push(warm.r, warm.g, warm.b, 0, 0, 0, 0, 0, 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colr, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide }));
  mesh.renderOrder = 2;
  return mesh;
}

/** The sky: one dome with the gradient in its vertices, plus cut-out clouds by day, stars and a moon by night. */
export function buildSky(topC: THREE.Color, hor: THREE.Color, night: boolean): THREE.Mesh {
  const g = new THREE.SphereGeometry(380, 24, 12).toNonIndexed();
  const P = g.getAttribute("position"), c = new THREE.Color();
  const pos: number[] = [], colr: number[] = [];
  for (let i = 0; i < P.count; i++) {
    c.copy(hor).lerp(topC, smooth(-0.02, 0.5, P.getY(i) / 380));
    pos.push(P.getX(i), P.getY(i), P.getZ(i)); colr.push(c.r, c.g, c.b);
  }
  g.dispose();
  const blob = (az: number, el: number, w: number, hgt: number, colour: THREE.Color, sides = 7) => {
    const R = 360, cx = Math.cos(el) * Math.sin(az) * R, cy = Math.sin(el) * R, cz = Math.cos(el) * Math.cos(az) * R;
    const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), up = new THREE.Vector3(-Math.sin(el) * Math.sin(az), Math.cos(el), -Math.sin(el) * Math.cos(az));
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
      const pt = (a: number) => [cx + right.x * Math.cos(a) * w + up.x * Math.sin(a) * hgt, cy + up.y * Math.sin(a) * hgt, cz + right.z * Math.cos(a) * w + up.z * Math.sin(a) * hgt];
      pos.push(cx, cy, cz, ...pt(a0), ...pt(a1));
      for (let k = 0; k < 3; k++) colr.push(colour.r, colour.g, colour.b);
    }
  };
  if (!night) {
    const cloud = new THREE.Color(0xfbf3dc);
    for (let i = 0; i < 16; i++) {
      const az = i * 0.4 + hash3(i, 0, 0, 1) * 0.3, el = 0.1 + hash3(i, 1, 0, 2) * 0.34, w = 22 + hash3(i, 2, 0, 3) * 26;
      blob(az, el, w, w * 0.34, cloud); blob(az + 0.07, el + 0.035, w * 0.6, w * 0.3, cloud, 6); blob(az - 0.08, el + 0.015, w * 0.55, w * 0.26, cloud, 6);
    }
  } else {
    const star = new THREE.Color(0xfff6d0), moon = new THREE.Color(0xfff2c8);
    for (let i = 0; i < 170; i++) { const s = 0.6 + hash3(i, 7, 0, 6) * 0.8; blob(hash3(i, 5, 0, 4) * Math.PI * 2, 0.05 + hash3(i, 6, 0, 5) * 1.3, s, s, star, 4); }
    blob(Math.PI - 0.42, 0.36, 17, 17, moon, 9);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colr, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}
