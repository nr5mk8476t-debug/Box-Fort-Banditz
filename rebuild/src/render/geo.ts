// Geometry is written straight into a few big meshes (RB1). The frame's cost on Blake's PC follows the NUMBER of
// meshes drawn, so: one mesh for the whole static yard, one per Bandit, one per loot item.
// Every mesh follows the asset workshop's rules (assets/README.md): colour in the vertices (alpha 0 = glows at night,
// 0.5 = the player's colour), UVs box-projected in metres for the one shared grain texture.
// The ink outline is not a second mesh or a second draw: `withInk` appends the same triangles pushed out along their
// normals and wound backwards, flagged so the shader paints them ink.
import * as THREE from "three";

export interface AddOpts {
  color: THREE.Color;
  /** 1 = painted, 0.5 = takes the player's colour, 0 = glows at night */
  alpha?: number;
  /** the piece's own 0..1 UVs are kept (signs); otherwise UVs are box-projected in metres */
  ownUv?: [number, number, number, number];
  flat?: boolean;
  /** keep the piece's own 0..1 UVs on every face (windows and doors, which the shader draws: look.ts `glazed`) */
  faceUv?: boolean;
  warp?: (p: THREE.Vector3) => void;
  shade?: (p: THREE.Vector3, c: THREE.Color) => void;
}

const v = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Color();
const nm = new THREE.Matrix3();

export class Geo {
  pos: number[] = []; nrm: number[] = []; uv: number[] = []; col: number[] = [];
  get triangles() { return this.pos.length / 9; }

  add(src: THREE.BufferGeometry, m: THREE.Matrix4, o: AddOpts) {
    const g = src.index ? src.toNonIndexed() : src;
    const P = g.getAttribute("position"), N = g.getAttribute("normal"), U = g.getAttribute("uv");
    nm.getNormalMatrix(m);
    const start = this.pos.length;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      if (o.warp) o.warp(v);
      v.applyMatrix4(m);
      this.pos.push(v.x, v.y, v.z);
      if (N) { n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.nrm.push(n.x, n.y, n.z); } else this.nrm.push(0, 1, 0);
      if (o.ownUv) this.uv.push(o.ownUv[0] + U.getX(i) * (o.ownUv[2] - o.ownUv[0]), o.ownUv[1] + (1 - U.getY(i)) * (o.ownUv[3] - o.ownUv[1])); else if (o.faceUv && U) this.uv.push(U.getX(i), U.getY(i)); else this.uv.push(0, 0);
      c.copy(o.color);
      if (o.shade) o.shade(v, c);
      this.col.push(c.r, c.g, c.b, o.alpha ?? 1);
    }
    const flat = o.flat || !N || !!o.warp;
    for (let i = start; i < this.pos.length; i += 9) {
      a.set(this.pos[i + 3] - this.pos[i], this.pos[i + 4] - this.pos[i + 1], this.pos[i + 5] - this.pos[i + 2]);
      b.set(this.pos[i + 6] - this.pos[i], this.pos[i + 7] - this.pos[i + 1], this.pos[i + 8] - this.pos[i + 2]);
      n.crossVectors(a, b).normalize();
      if (flat) for (let k = 0; k < 9; k += 3) { this.nrm[i + k] = n.x; this.nrm[i + k + 1] = n.y; this.nrm[i + k + 2] = n.z; }
      if (!o.ownUv && !o.faceUv) {
        // box projection in metres, by the face's dominant direction (the same rule as the asset kit)
        const ax = Math.abs(n.x) > Math.abs(n.y) && Math.abs(n.x) > Math.abs(n.z) ? 0 : Math.abs(n.y) > Math.abs(n.z) ? 1 : 2, t = (i / 9) * 6;
        for (let k = 0; k < 3; k++) {
          const x = this.pos[i + k * 3], y = this.pos[i + k * 3 + 1], z = this.pos[i + k * 3 + 2];
          this.uv[t + k * 2] = ax === 0 ? z : x; this.uv[t + k * 2 + 1] = ax === 1 ? z : y;
        }
      }
    }
    if (g !== src) g.dispose();
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 4));
    g.setAttribute("ink", new THREE.Float32BufferAttribute(new Float32Array(this.pos.length / 3), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

/**
 * The same geometry with its ink outline built in: every triangle again, pushed out `width` metres along the
 * average normal at each point (so a faceted shape's outline doesn't split at its edges), wound backwards.
 * One mesh, one draw, twice the triangles. Skin weights, if any, are carried over.
 */
export function withInk(src: THREE.BufferGeometry, width: number): THREE.BufferGeometry {
  const g = src.index ? src.toNonIndexed() : src.clone();
  const names = Object.keys(g.attributes).filter((k) => k !== "ink");
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), count = P.count;
  const acc = new Map<string, [number, number, number]>();
  const key = (i: number) => `${Math.round(P.getX(i) * 400)},${Math.round(P.getY(i) * 400)},${Math.round(P.getZ(i) * 400)}`;
  for (let i = 0; i < count; i++) { const k = key(i), e = acc.get(k); if (e) { e[0] += N.getX(i); e[1] += N.getY(i); e[2] += N.getZ(i); } else acc.set(k, [N.getX(i), N.getY(i), N.getZ(i)]); }
  const out = new THREE.BufferGeometry();
  for (const name of names) {
    const A = g.getAttribute(name), size = A.itemSize;
    const Ctor = name === "skinIndex" ? Uint16Array : Float32Array;
    const arr = new Ctor(count * 2 * size);
    for (let i = 0; i < count; i++) for (let k = 0; k < size; k++) arr[i * size + k] = A.getComponent(i, k);
    for (let t = 0; t < count; t += 3) {
      [0, 2, 1].forEach((srcK, dstK) => {
        const i = t + srcK, o = (count + t + dstK) * size;
        for (let k = 0; k < size; k++) arr[o + k] = A.getComponent(i, k);
        if (name === "position") { const e = acc.get(key(i))!, l = Math.hypot(e[0], e[1], e[2]) || 1; arr[o] += (e[0] / l) * width; arr[o + 1] += (e[1] / l) * width; arr[o + 2] += (e[2] / l) * width; }
      });
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  const ink = new Float32Array(count * 2);
  ink.fill(1, count);
  out.setAttribute("ink", new THREE.BufferAttribute(ink, 1));
  g.dispose();
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}

/**
 * (RB22.3) The ink outline PLUS a third shell for a loot thing's RARITY halo: the same inverted hull again, lying on
 * the black one, whose `normal` is the way out (not a normal) and whose `ink` is 2. The shader pushes it out by each
 * instance's own halo width, so it shows as a thin coloured line OUTSIDE the black outline, or (width 0) not at all.
 */
export function withInkHalo(src: THREE.BufferGeometry, width: number): THREE.BufferGeometry {
  const srcN = (src.index ? src.index.count : src.getAttribute("position").count), a = withInk(src, width), out = new THREE.BufferGeometry();
  const count = srcN, P = a.getAttribute("position");
  for (const name of Object.keys(a.attributes)) {
    const A = a.getAttribute(name), size = A.itemSize, arr = new Float32Array(count * 3 * size);
    arr.set(A.array as Float32Array, 0);
    arr.set((A.array as Float32Array).subarray(count * size, count * 2 * size), count * 2 * size);
    if (name === "ink") arr.fill(2, count * 2);
    if (name === "normal") for (let t = 0; t < count; t += 3) [0, 2, 1].forEach((srcK, dstK) => { const i = t + srcK, j = count + t + dstK, o = (count * 2 + t + dstK) * 3;
      const dx = P.getX(j) - P.getX(i), dy = P.getY(j) - P.getY(i), dz = P.getZ(j) - P.getZ(i), l = Math.hypot(dx, dy, dz) || 1; arr[o] = dx / l; arr[o + 1] = dy / l; arr[o + 2] = dz / l; });
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  a.dispose();
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}

/** A position-seeded random number in 0..1 (the same wonk every load, and the same on every machine). */
export function hash3(x: number, y: number, z: number, s = 0): number {
  let h = Math.imul(Math.round(x * 97) | 0, 374761393) ^ Math.imul(Math.round(y * 97) | 0, 668265263) ^ Math.imul(Math.round(z * 97) | 0, 2147483647) ^ Math.imul(s + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function trs(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): THREE.Matrix4 {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(sx, sy, sz));
}
