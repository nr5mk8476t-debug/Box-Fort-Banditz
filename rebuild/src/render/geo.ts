// Geometry is written straight into a few big meshes (RB1). The frame's cost on Blake's PC follows the NUMBER of
// meshes drawn, so: one mesh for the whole static yard, one per Bandit, one per loot item.
// Every mesh follows the asset workshop's rules (assets/README.md): colour in the vertices (alpha 0 = glows at night,
// 0.5 = the player's colour), UVs box-projected in metres for the one shared grain texture.
// The ink outline is not a second mesh or a second draw: `withInk` appends the same triangles pushed out along their
// normals and wound backwards, flagged so the shader paints them ink.
import * as THREE from "three";

/** Two meshes with the same attributes, as one (both are thrown away). */
export function join2(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  for (const name of Object.keys(a.attributes)) { const A = a.getAttribute(name), B = b.getAttribute(name), arr = new Float32Array(A.array.length + B.array.length); arr.set(A.array as Float32Array, 0); arr.set(B.array as Float32Array, A.array.length); out.setAttribute(name, new THREE.BufferAttribute(arr, A.itemSize)); }
  a.dispose(); b.dispose(); out.computeBoundingSphere(); out.computeBoundingBox(); return out;
}
/** (RB28) Put a loose mesh's thin outline at the end of it, so that far away (where the line is thinner than a pixel) it can be left off: see `farAway`. */
export function inkLast(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const ink = g.getAttribute("ink"), n = g.getAttribute("position").count, order: number[] = []; if (!ink || g.index) return g;
  for (const last of [false, true]) for (let t = 0; t < n; t += 3) if (ink.getX(t) > 0.5 === last) order.push(t);
  for (const name of Object.keys(g.attributes)) { const A = g.getAttribute(name) as THREE.BufferAttribute, k = A.itemSize, from = A.array, to = from.slice(); order.forEach((t, i) => { for (let j = 0; j < 3 * k; j++) to[i * 3 * k + j] = from[t * k + j]; }); A.array.set(to); }
  { let b = 0; for (let i = 0; i < n; i++) if (ink.getX(i) < 0.5) b++; g.userData.body = b; }
  return g;
}
/** the corners from `a` up to `b` of a mesh, as a mesh of their own */
export function cutOut(g: THREE.BufferGeometry, a: number, b: number): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry(); for (const name of Object.keys(g.attributes)) { const A = g.getAttribute(name) as THREE.BufferAttribute; out.setAttribute(name, new THREE.BufferAttribute(A.array.slice(a * A.itemSize, b * A.itemSize), A.itemSize, A.normalized)); } return out;
}
/** leave the outline off a mesh made with `inkLast`, or put it back */
export const farAway = (g: THREE.BufferGeometry, far: boolean) => { if (g.userData.body) g.setDrawRange(0, far ? g.userData.body : Infinity); };
/** from here on (m) an ordinary outline (0.052 m) is under a pixel wide on a 1920-wide screen at the usual 90 degrees; and a heavy one */
export const LINE_GONE = 52, HEAVY_GONE = 100;
/** (RB29) a block of the city from `d` metres off: past LINE_GONE a thin outline is under a pixel wide at 1080p, past 100 m so are the heavy ones and the trims */
export const thinOut = (g: THREE.BufferGeometry, d: number) => g.setDrawRange(0, d > HEAVY_GONE ? g.userData.far : d > LINE_GONE ? g.userData.body : Infinity);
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

/** (RB27.1) a list of numbers that grows as one typed array: no boxed numbers, and nothing for the clean-up to chase */
/** (RB43.8) the working arrays, used again. A shop's inside is put together in lists that double as they grow, and every one they grew out of was thrown away: as much as 25 MB a shop, which the browser leaves lying about for a minute at a time (only four to six full clean-ups in five minutes: docs/rebuild/RB43.8-you-can-hear-it-coming.md, section 6). Sizes are powers of two; no more than `most` bytes are kept in hand. What comes out of here has old numbers in it: whoever takes one writes before they read */
export const SCRATCH = { most: 8 * 1048576, held: 0, reused: 0, made: 0 }; type Nums = Float32Array | Int32Array | Int8Array | Uint16Array; type Kind<T> = { new (n: number): T; name: string }; const spare = new Map<string, Nums[]>(), lent = new WeakSet<object>();
/** `exact`: this long and no longer (it is going to the graphics card); otherwise the next power of two */
function borrow<T extends Nums>(K: Kind<T>, n: number, exact = false): T { let size = n; if (!exact) { size = 256; while (size < n) size *= 2; } const got = spare.get(K.name + size)?.pop() as T | undefined; if (got) { SCRATCH.held -= got.byteLength; SCRATCH.reused += got.byteLength; lent.add(got); return got; } const a = new K(size); SCRATCH.made += a.byteLength; lent.add(a); return a; }
/** only what was borrowed, and only once */
function giveBack(a: Nums) { if (!lent.delete(a) || a.byteLength < 8192 || SCRATCH.held + a.byteLength > SCRATCH.most) return; const k = a.constructor.name + a.length, l = spare.get(k); if (l) l.push(a); else spare.set(k, [a]); SCRATCH.held += a.byteLength; }
class Floats {
  a: Float32Array; n = 0;
  constructor() { this.a = borrow(Float32Array, 256); }
  room(more: number) { if (this.n + more > this.a.length) { const was = this.a, b = borrow(Float32Array, Math.max(was.length * 2, this.n + more)); b.set(was.subarray(0, this.n)); this.a = b; giveBack(was); } }
  clear() { const was = this.a; this.a = NONE; this.n = 0; giveBack(was); }
} const NONE = new Float32Array(0);

export class Geo {
  readonly pos = new Floats(); readonly nrm = new Floats(); readonly uv = new Floats(); readonly col = new Floats();
  get triangles() { return this.pos.n / 9; }

  add(src: THREE.BufferGeometry, m: THREE.Matrix4, o: AddOpts) {
    const g = src.index ? src.toNonIndexed() : src;
    const P = g.getAttribute("position"), N = g.getAttribute("normal"), U = g.getAttribute("uv"), count = P.count;
    nm.getNormalMatrix(m);
    this.pos.room(count * 3); this.nrm.room(count * 3); this.uv.room(count * 2); this.col.room(count * 4);
    const pos = this.pos.a, nrm = this.nrm.a, uv = this.uv.a, col = this.col.a, start = this.pos.n, uv0 = this.uv.n;
    let c4 = this.col.n;
    for (let i = 0; i < count; i++) {
      v.fromBufferAttribute(P, i);
      if (o.warp) o.warp(v);
      v.applyMatrix4(m);
      const at = start + i * 3, ut = uv0 + i * 2;
      pos[at] = v.x; pos[at + 1] = v.y; pos[at + 2] = v.z;
      if (N) { n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nrm[at] = n.x; nrm[at + 1] = n.y; nrm[at + 2] = n.z; } else { nrm[at] = 0; nrm[at + 1] = 1; nrm[at + 2] = 0; }
      if (o.ownUv) { uv[ut] = o.ownUv[0] + U.getX(i) * (o.ownUv[2] - o.ownUv[0]); uv[ut + 1] = o.ownUv[1] + (1 - U.getY(i)) * (o.ownUv[3] - o.ownUv[1]); } else if (o.faceUv && U) { uv[ut] = U.getX(i); uv[ut + 1] = U.getY(i); } else uv[ut] = uv[ut + 1] = 0;
      c.copy(o.color);
      if (o.shade) o.shade(v, c);
      col[c4++] = c.r; col[c4++] = c.g; col[c4++] = c.b; col[c4++] = o.alpha ?? 1;
    }
    const end = start + count * 3;
    this.pos.n = this.nrm.n = end; this.uv.n = uv0 + count * 2; this.col.n = c4;
    const flat = o.flat || !N || !!o.warp;
    for (let i = start; i < end; i += 9) {
      a.set(pos[i + 3] - pos[i], pos[i + 4] - pos[i + 1], pos[i + 5] - pos[i + 2]);
      b.set(pos[i + 6] - pos[i], pos[i + 7] - pos[i + 1], pos[i + 8] - pos[i + 2]);
      n.crossVectors(a, b).normalize();
      if (flat) for (let k = 0; k < 9; k += 3) { nrm[i + k] = n.x; nrm[i + k + 1] = n.y; nrm[i + k + 2] = n.z; }
      if (!o.ownUv && !o.faceUv) {
        // box projection in metres, by the face's dominant direction (the same rule as the asset kit)
        const ax = Math.abs(n.x) > Math.abs(n.y) && Math.abs(n.x) > Math.abs(n.z) ? 0 : Math.abs(n.y) > Math.abs(n.z) ? 1 : 2, t = (i / 9) * 6;
        for (let k = 0; k < 3; k++) {
          const x = pos[i + k * 3], y = pos[i + k * 3 + 1], z = pos[i + k * 3 + 2];
          uv[t + k * 2] = ax === 0 ? z : x; uv[t + k * 2 + 1] = ax === 1 ? z : y;
        }
      }
    }
    if (g !== src) g.dispose();
  }

  /** throw its numbers away (what was built from it has its own) */
  clear() { for (const f of [this.pos, this.nrm, this.uv, this.col]) f.clear(); }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), put = (name: string, f: Floats, size: number) => g.setAttribute(name, new THREE.BufferAttribute(f.a.slice(0, f.n), size));
    put("position", this.pos, 3); put("normal", this.nrm, 3); put("uv", this.uv, 2); put("color", this.col, 4);
    g.setAttribute("ink", new THREE.BufferAttribute(new Float32Array(this.pos.n / 3), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

/** Every point's way out: the average of the normals of all the corners that meet there. `of[i]` is the corner whose place in
 *  `acc` holds corner i's sum. It can be done a bit at a time (it yields every couple of thousand corners). */
export function* outlineSteps(pos: ArrayLike<number>, nrm: ArrayLike<number>, count: number): Generator<void, { of: Int32Array; acc: Float32Array }> {
  let cap = 64; while (cap < count * 2) cap *= 2;
  const table = borrow(Int32Array, cap).fill(0), of = borrow(Int32Array, count), acc = borrow(Float32Array, count * 3).fill(0), mask = table.length - 1; // (the caller gives the last two back: `doneWith`)
  for (let i = 0; i < count; i++) {
    const p = i * 3, x = Math.round(pos[p] * 400), y = Math.round(pos[p + 1] * 400), z = Math.round(pos[p + 2] * 400);
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ (h >>> 15)) & mask;
    let e = table[h];
    while (e) { const q = (e - 1) * 3; if (Math.round(pos[q] * 400) === x && Math.round(pos[q + 1] * 400) === y && Math.round(pos[q + 2] * 400) === z) break; h = (h + 1) & mask; e = table[h]; }
    if (!e) table[h] = e = i + 1;
    const r = (of[i] = e - 1) * 3;
    acc[r] += nrm[p]; acc[r + 1] += nrm[p + 1]; acc[r + 2] += nrm[p + 2];
    if ((i & 2047) === 2047) yield;
  }
  giveBack(table); return { of, acc };
}
const doneWith = (w: { of: Int32Array; acc: Float32Array } | null) => { if (w) { giveBack(w.of); giveBack(w.acc); } };
/** run a job that can be done in steps, all at once */
export function finish<T>(job: Generator<void, T>): T { let r = job.next(); while (!r.done) r = job.next(); return r.value; }

/**
 * The same geometry with its ink outline built in: every triangle again, pushed out `width` metres along the
 * average normal at each point (so a faceted shape's outline doesn't split at its edges), wound backwards.
 * One mesh, one draw, twice the triangles. Skin weights, if any, are carried over.
 */
export function* inkSteps(src: THREE.BufferGeometry, width: number): Generator<void, THREE.BufferGeometry> {
  const g = src.index ? src.toNonIndexed() : src; // (RB43.8: only ever read, so not copied first. three.js copies twice over to do that)
  const names = Object.keys(g.attributes).filter((k) => k !== "ink");
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), count = P.count;
  const plain = (A: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => { if (!(A as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && !A.normalized) return A.array; const out = new Float32Array(count * 3); for (let i = 0; i < count; i++) { out[i * 3] = A.getX(i); out[i * 3 + 1] = A.getY(i); out[i * 3 + 2] = A.getZ(i); } return out; };
  const { of, acc } = yield* outlineSteps(plain(P), plain(N), count);
  const out = new THREE.BufferGeometry();
  for (const name of names) {
    const A = g.getAttribute(name), size = A.itemSize;
    const Ctor = name === "skinIndex" ? Uint16Array : Float32Array;
    const arr = new Ctor(count * 2 * size);
    for (let i = 0; i < count; i++) { if (i % 8192 === 8191) yield; for (let k = 0; k < size; k++) arr[i * size + k] = A.getComponent(i, k); }
    for (let t = 0; t < count; t += 3) { if (t % 6144 === 6141) yield; for (let dstK = 0; dstK < 3; dstK++) {
      const i = t + (dstK === 0 ? 0 : 3 - dstK), o = (count + t + dstK) * size;
      for (let k = 0; k < size; k++) arr[o + k] = A.getComponent(i, k);
      if (name === "position") { const e = of[i] * 3, l = Math.hypot(acc[e], acc[e + 1], acc[e + 2]) || 1; arr[o] += (acc[e] / l) * width; arr[o + 1] += (acc[e + 1] / l) * width; arr[o + 2] += (acc[e + 2] / l) * width; }
    } }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  const ink = new Float32Array(count * 2);
  ink.fill(1, count);
  out.setAttribute("ink", new THREE.BufferAttribute(ink, 1));
  doneWith({ of, acc }); if (g !== src) g.dispose();
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}
/** ... all at once */
export const withInk = (src: THREE.BufferGeometry, width: number): THREE.BufferGeometry => finish(inkSteps(src, width));

// ---- (RB27.1) PACKING AND SEALING. A mesh that never changes needs its numbers only until they have been sent to the graphics
// card. three.js keeps them in ordinary memory as well, for ever: that was 216 of the 242 MB the game was measured at.
const EMPTY = new Float32Array(0), half = THREE.DataUtils.toHalfFloat;
function drop(this: THREE.BufferAttribute) { giveBack(this.array as unknown as Nums); this.array = EMPTY as unknown as THREE.TypedArray; }
/** (RB43.8) half-size numbers, as they are. (three.js's own class for these copies the list it is given) */
export const halves = (a: Uint16Array, size: number): THREE.BufferAttribute => { const A = Object.setPrototypeOf(new THREE.BufferAttribute(a, size), THREE.Float16BufferAttribute.prototype) as THREE.Float16BufferAttribute & { isFloat16BufferAttribute: boolean }; A.isFloat16BufferAttribute = true; return A; };
/** Smaller number formats for what doesn't need 32 bits (a normal in 4 bytes, not 12; a colour in 8, not 16): 36 bytes a corner, not 52 (and 32 once it is sealed). */
export function pack(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const N = g.getAttribute("normal") as THREE.BufferAttribute | undefined, C = g.getAttribute("color") as THREE.BufferAttribute | undefined;
  if (N && N.array instanceof Float32Array && N.itemSize === 3) { const s = N.array, d = new Int8Array(N.count * 4); for (let i = 0, j = 0; i < s.length; i += 3, j += 4) { d[j] = Math.round(s[i] * 127); d[j + 1] = Math.round(s[i + 1] * 127); d[j + 2] = Math.round(s[i + 2] * 127); } g.setAttribute("normal", new THREE.BufferAttribute(d, 4, true)); }
  if (C && C.array instanceof Float32Array && C.itemSize === 4) { const s = C.array, d = new Uint16Array(s.length); for (let i = 0; i < s.length; i++) d[i] = half(s[i]); g.setAttribute("color", halves(d, 4)); }
  return g;
}
/** (RB43.1) "Is this corner part of the outline?" had four bytes of its own, beside a normal whose fourth byte was empty. Now it is in there: 32 bytes a corner, not 36, and nothing looks different. One buffer, which the shader reads as two things. */
function tuck(g: THREE.BufferGeometry) {
  const N = g.getAttribute("normal") as THREE.BufferAttribute | undefined, I = g.getAttribute("ink") as THREE.BufferAttribute | undefined; if (!N || !I || !(N.array instanceof Int8Array) || N.itemSize !== 4 || !(I.array instanceof Float32Array) || I.count !== N.count) return;
  const a = N.array; for (let i = 0; i < I.count; i++) a[i * 4 + 3] = I.array[i]; const both = new THREE.InterleavedBuffer(a, 4); both.onUpload(drop as unknown as () => void);
  g.setAttribute("normal", new THREE.InterleavedBufferAttribute(both, 3, 0, true)); g.setAttribute("ink", new THREE.InterleavedBufferAttribute(both, 1, 3, false));
}
/** Pack a mesh that will never change, and let go of its numbers once the graphics card has them. After that it can be drawn, moved and thrown
 *  away, but not read or re-sent: whoever seals one must be able to make it again if the card loses everything (View.restore). */
export function seal(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!g.boundingSphere) g.computeBoundingSphere();
  if (!g.boundingBox) g.computeBoundingBox();
  pack(g); tuck(g);
  for (const name of Object.keys(g.attributes)) { const A = g.getAttribute(name) as THREE.BufferAttribute & { isInstancedBufferAttribute?: boolean; isInterleavedBufferAttribute?: boolean }; if (!A.isInstancedBufferAttribute && !A.isInterleavedBufferAttribute) A.onUpload(drop); }
  return g;
}

/** how many triangles one piece of a streamed mesh holds: about 2 MB, small enough to send in one frame */
export const TILE = 20000;
/** Loose pieces turned into finished, sealed meshes a bit at a time: [these pieces with an outline this wide, or 0 for none]. */
export function* tileSteps(layers: [Geo, number][]): Generator<void, THREE.BufferGeometry[]> {
  let left = 0; for (const [g, w] of layers) left += g.triangles * (w ? 2 : 1);
  const out: THREE.BufferGeometry[] = [];
  let pos!: Float32Array, nrm!: Int8Array, uv!: Float32Array, col!: Uint16Array, ink!: Float32Array, at = 0, size = 0;
  const lo = new THREE.Vector3(), hi = new THREE.Vector3();
  const open = () => { size = Math.min(TILE, left) * 3; at = 0; pos = borrow(Float32Array, size * 3, true); nrm = borrow(Int8Array, size * 4, true); uv = borrow(Float32Array, size * 2, true); col = borrow(Uint16Array, size * 4, true); ink = borrow(Float32Array, size, true).fill(0); lo.setScalar(Infinity); hi.setScalar(-Infinity); };
  const close = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nrm, 4, true)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setAttribute("color", halves(col, 4)); g.setAttribute("ink", new THREE.BufferAttribute(ink, 1));
    g.boundingBox = new THREE.Box3(lo.clone(), hi.clone()); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    out.push(seal(g)); giveBack(ink); /* (it is in the normals' fourth byte now) */ left -= size / 3;
  };
  for (const [g, width] of layers) {
    const n = g.pos.n / 3, P = g.pos.a, N = g.nrm.a, U = g.uv.a, C = g.col.a;
    if (!n) continue;
    const way = width ? yield* outlineSteps(P, N, n) : null;
    for (let pass = 0; pass < (way ? 2 : 1); pass++) for (let t = 0; t < n; t += 3) {
      if (at === size) { if (size) close(); open(); }
      for (let k = 0; k < 3; k++, at++) {
        const i = t + (pass && k ? 3 - k : k), a3 = at * 3, i3 = i * 3;
        let x = P[i3], y = P[i3 + 1], z = P[i3 + 2];
        if (pass) { const e = way!.of[i] * 3, A = way!.acc, l = Math.hypot(A[e], A[e + 1], A[e + 2]) || 1; x += (A[e] / l) * width; y += (A[e + 1] / l) * width; z += (A[e + 2] / l) * width; ink[at] = 1; }
        pos[a3] = x; pos[a3 + 1] = y; pos[a3 + 2] = z;
        if (x < lo.x) lo.x = x; if (x > hi.x) hi.x = x; if (y < lo.y) lo.y = y; if (y > hi.y) hi.y = y; if (z < lo.z) lo.z = z; if (z > hi.z) hi.z = z;
        for (let q = 0; q < 3; q++) nrm[at * 4 + q] = Math.round(N[i3 + q] * 127);
        uv[at * 2] = U[i * 2]; uv[at * 2 + 1] = U[i * 2 + 1];
        for (let q = 0; q < 4; q++) col[at * 4 + q] = half(C[i * 4 + q]);
      }
      if ((t / 3) % 512 === 511) yield;
    }
    doneWith(way);
  }
  if (size) close();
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

/** (RB38) a box something can be buried in: its middle, half sizes, and which way it is turned (drawn coordinates; `c`, `s` = the cosine and sine of the turn) */
export interface Lump { x: number; y: number; z: number; w: number; h: number; d: number; c: number; s: number }
/**
 * (RB38) A mesh without the triangles nobody can ever see: the undersides of what stands on the ground, and the ends of planks that are inside a post. A triangle goes only if all of it, moved 2 mm out from its own
 * surface, is inside ONE thing (or under the ground). Its outline goes by the same rule, separately, so a line that shows is never lost. Nothing looks different; there is just less of it.
 */
export function* unbury(g: THREE.BufferGeometry, lumps: readonly Lump[] = []): Generator<void, THREE.BufferGeometry> {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), I = g.getAttribute("ink"), count = P.count, keep: number[] = [], cells = new Map<string, Lump[]>(), C = 1.5;
  for (const l of lumps) { const r = Math.hypot(l.w, l.d); for (let i = Math.floor((l.x - r) / C); i <= Math.floor((l.x + r) / C); i++) for (let k = Math.floor((l.z - r) / C); k <= Math.floor((l.z + r) / C); k++) { const at = i + "," + k, q = cells.get(at); if (q) q.push(l); else cells.set(at, [l]); } }
  const within = (l: Lump, x: number, y: number, z: number) => { if (Math.abs(y - l.y) > l.h) return false; const dx = x - l.x, dz = z - l.z; return Math.abs(dx * l.c + dz * l.s) <= l.w && Math.abs(dz * l.c - dx * l.s) <= l.d; };
  const px = [0, 0, 0], py = [0, 0, 0], pz = [0, 0, 0];
  for (let t = 0; t < count; t += 3) {
    if ((t & 4095) < 3) yield;
    const line = I.getX(t) > 0.5, out = line ? 0 : 0.002; let low = true;
    for (let j = 0; j < 3; j++) { px[j] = P.getX(t + j) + N.getX(t + j) * out; py[j] = P.getY(t + j) + N.getY(t + j) * out; pz[j] = P.getZ(t + j) + N.getZ(t + j) * out; }
    // (level, and either facing down at the ground, or the line round such a face, just under the pavement or just under the road, which lies 14 cm lower)
    if (Math.abs(py[0] - py[1]) < 0.004 && Math.abs(py[0] - py[2]) < 0.004) low = line ? (py[0] < -0.03 && py[0] > -0.1) || py[0] < -0.17 : py[0] < -0.0005 && N.getY(t) < -0.5; else low = false;
    if (low) continue;
    const near = lumps.length ? cells.get(Math.floor(px[0] / C) + "," + Math.floor(pz[0] / C)) : undefined;
    if (near && near.some((l) => within(l, px[0], py[0], pz[0]) && within(l, px[1], py[1], pz[1]) && within(l, px[2], py[2], pz[2]))) continue;
    keep.push(t);
  }
  return only(g, keep);
}
/** (RB38) an outlined mesh (its triangles, then the same again as its line) without the faces that lie flat on the ground, nor the line round those: the shapes, and the lines, apart */
export function skim(g: THREE.BufferGeometry, ground: boolean): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), n = P.count / 2, keep: number[] = []; for (let t = 0; t < n; t += 3) { const y = P.getY(t); if (!(ground && y < 0.0015 && N.getY(t) < -0.5 && Math.abs(P.getY(t + 1) - y) < 0.004 && Math.abs(P.getY(t + 2) - y) < 0.004)) keep.push(t); }
  return [only(cutOut(g, 0, n), keep), only(cutOut(g, n, n * 2), keep)];
}
/** just these triangles of it (each named by its first corner) */
function only(g: THREE.BufferGeometry, keep: number[]): THREE.BufferGeometry {
  if (keep.length * 3 === g.getAttribute("position").count) return g;
  for (const name of Object.keys(g.attributes)) { const A = g.getAttribute(name) as THREE.BufferAttribute, k = A.itemSize, from = A.array, to = new (from.constructor as Float32ArrayConstructor)(keep.length * 3 * k); keep.forEach((t, i) => { for (let j = 0; j < 3 * k; j++) to[i * 3 * k + j] = from[t * k + j]; }); g.setAttribute(name, new THREE.BufferAttribute(to, k, A.normalized)); }
  return g;
}
