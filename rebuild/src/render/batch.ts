// RB29.2: MANY PIECES, ONE DRAW. The streets, the painted fronts and the roofs are each cut into pieces so that what can't be seen is left out. As a mesh apiece that was
// over a hundred draws; here the pieces lie end to end in one buffer, and one call says which stretches of it to draw (WEBGL_multi_draw; three.js falls back
// to a loop without it). Nearest first, so what is hidden costs the graphics card as little as possible.
import * as THREE from "three";
import { HEAVY_GONE, LINE_GONE, pack } from "./geo.js";

interface Piece { at: number; far: number; body: number; all: number; box: THREE.Box3; ball: THREE.Sphere; d: number }
/** what a batch is made of: every piece's numbers copied into one geometry, and where each one starts */
export function layEnd(list: THREE.BufferGeometry[]): { geo: THREE.BufferGeometry; pieces: Piece[] } {
  let total = 0; for (const g of list) total += g.getAttribute("position").count;
  const geo = new THREE.BufferGeometry(), pieces: Piece[] = [], to: Record<string, THREE.TypedArray> = {}; let at = 0;
  for (const g of list) {
    g.computeBoundingBox(); const box = g.boundingBox!.clone(), n = g.getAttribute("position").count; pack(g);
    for (const name of Object.keys(g.attributes)) { const A = g.getAttribute(name) as THREE.BufferAttribute;
      if (!to[name]) { const K = A.array.constructor as new (n: number) => THREE.TypedArray, arr = (to[name] = new K(total * A.itemSize)); geo.setAttribute(name, (A as unknown as { isFloat16BufferAttribute?: boolean }).isFloat16BufferAttribute ? new THREE.Float16BufferAttribute(arr as unknown as number[], A.itemSize) : new THREE.BufferAttribute(arr, A.itemSize, A.normalized)); if ((A as unknown as { isFloat16BufferAttribute?: boolean }).isFloat16BufferAttribute) to[name] = (geo.getAttribute(name) as THREE.BufferAttribute).array; }
      to[name].set(A.array as unknown as ArrayLike<number>, at * A.itemSize); }
    pieces.push({ at, far: g.userData.far ?? n, body: g.userData.body ?? n, all: n, box, ball: box.getBoundingSphere(new THREE.Sphere()), d: 0 }); at += n; g.dispose(); for (const name of Object.keys(g.attributes)) g.deleteAttribute(name); // (RB34: copied, so let go of: the originals were 75 MB nobody would ever look at again)
  }
  return { geo, pieces };
}

export class Batch extends THREE.Mesh<THREE.BufferGeometry, THREE.Material> {
  // (what three.js looks for: its own BatchedMesh with nothing to move or colour, since every piece is already where it belongs)
  readonly isBatchedMesh = true; readonly _multiDrawStarts: Int32Array; readonly _multiDrawCounts: Int32Array; _multiDrawCount = 0;
  readonly _matricesTexture = null; readonly _indirectTexture = null; readonly _colorsTexture = null;
  private readonly order: Piece[];
  constructor(geo: THREE.BufferGeometry, readonly pieces: Piece[], material: THREE.Material, name: string) {
    super(geo, material); this.name = name; this.frustumCulled = false; this.order = [...pieces]; this._multiDrawStarts = new Int32Array(pieces.length); this._multiDrawCounts = new Int32Array(pieces.length);
  }
  /** how many pieces were drawn last, and their triangles */
  get drawn() { return this._multiDrawCount; }
  get triangles() { let n = 0; for (let i = 0; i < this._multiDrawCount; i++) n += this._multiDrawCounts[i]; return n / 3; }
  /** choose the pieces for this frame: within `far` of the eye, and `seen` */
  pick(eye: THREE.Vector3, far: number, seen: (b: THREE.Box3) => boolean) {
    let k = 0; for (const p of this.order) p.d = p.box.distanceToPoint(eye); this.order.sort((a, b) => a.d - b.d);
    for (const p of this.order) { if (p.ball.center.distanceTo(eye) - p.ball.radius > far || !seen(p.box)) continue; this._multiDrawStarts[k] = p.at; this._multiDrawCounts[k++] = p.d > HEAVY_GONE ? p.far : p.d > LINE_GONE ? p.body : p.all; }
    this._multiDrawCount = k; this.visible = k > 0;
  }
  // (three.js calls these on a real one)
  override onBeforeRender() { /* the pieces are chosen in `pick` */ }
}
