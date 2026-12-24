// WHAT YOUR HANDS ARE HOLDING UP (RB31.3): the cardboard folder, or the folding map. This owns the first-person presentation: one prop, one clock, one direction.
// Every frame the game says what it WANTS up (nothing, the folder, a till, the map); this moves toward it from wherever it is. So nothing is ever queued, a second
// TAB half way turns round where it stands, and whatever puts the folder away (a punch, the police, the bell) puts the board away with it: no timer can bring it back.
//
// The board is worked out in the window's own pixels, at the distance from the eye where a pixel is a pixel, then the whole lot is shrunk toward the eye (which
// changes nothing you can see) so it never pokes through a wall. Its last frame is flat to the screen: the page laid over it fits to the pixel.
import * as THREE from "three";
import { back, FLUTE, flap, front, shapeOf, type Shape } from "./boardart.js";

export type Prop = "none" | "folder" | "till" | "map";
/** ms: how long each takes to open; to put away; to turn over from one to the other. The steps inside it are in `pose` */
export const HELD = { open: { folder: 210, till: 210, map: 270 } as Record<string, number>, close: 145, turn: 220, /** how near the eye it is really drawn (m) */ depth: 0.33 };
/** how far off the board is for the arms that hold it (m) */
export const ARM = 1.57;
export type HeldSound = "lift" | "hinge" | "fold" | "settle" | "flick" | "away" | "swap";
const clamp = (t: number) => Math.max(0, Math.min(1, t)), smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); }, out = (t: number) => 1 - (1 - clamp(t)) ** 3;
/** 0 to 1 between two times, going a little past and settling back */
const swing = (t: number, a: number, b: number, over: number, settle: number) => t < b ? smooth((t - a) / (b - a)) * (1 + over) : 1 + over * (1 - smooth((t - b) / settle)) * Math.cos(clamp((t - b) / settle) * Math.PI * 0.5);

interface Leaf { node: THREE.Object3D; meshes: THREE.Mesh[] }
class Board {
  readonly root = new THREE.Group(); readonly leaves: Leaf[] = []; readonly flap: THREE.Mesh; private mats: THREE.MeshBasicMaterial[] = []; private tex: THREE.Texture[] = []; readonly bytes: number;
  constructor(readonly s: Shape, readonly kind: Prop, vw: number, vh: number, dpr: number, paper: ((c: CanvasRenderingContext2D, s: Shape) => void) | null) {
    const pic = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; this.tex.push(t); return t; };
    const mat = (o: THREE.MeshBasicMaterialParameters) => { const m = new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, ...o }); this.mats.push(m); return m; };
    const a = front(s, dpr, kind === "map" ? 0 : kind === "till" ? 1 : 3, paper ? (c) => paper(c, s) : undefined), b = back(s, kind === "map"), f = flap(s, dpr); this.bytes = 4 * (a.width * a.height + b.width * b.height + f.width * f.height);
    const F = mat({ map: pic(a), alphaTest: 0.5 }), K = mat({ map: pic(b), alphaTest: 0.5, side: THREE.BackSide }), G = mat({ color: FLUTE }), W = mat({ color: 0xdca866 }), T = mat({ map: pic(f), alphaTest: 0.5, side: THREE.DoubleSide });
    const n = kind === "map" ? 3 : 2, X = (px: number) => s.x + px - vw / 2, Y = (py: number) => vh / 2 - (s.y + py), thick = this.thick = Math.max(7, s.w * 0.009); let parent: THREE.Object3D = this.root, hx = 0;
    for (let i = 0; i < n; i++) {
      const x0 = (s.w * i) / n, x1 = (s.w * (i + 1)) / n, node = new THREE.Group(), left = X(x0); node.position.set(left - hx, 0, i === 0 ? -thick / 2 : i === 1 ? thick / 2 : -thick / 2 - thick); parent.add(node); parent = node; hx = left;
      // (this leaf's pictures, in its own space: x from its hinge. A pixel of overlap hides the join)
      const z = i === 0 ? 0 : i === 1 ? -thick / 2 : thick / 2, meshes: THREE.Mesh[] = [], quad = (m: THREE.Material, a: [number, number, number][], uv: [number, number][]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(a.flat(), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv.flat(), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.name = "board"; node.add(q); meshes.push(q); };
      const o = i ? 1 : 0, e = i < n - 1 ? 0 : 0, l = -o, r = x1 - x0 + e, t = Y(0), bt = Y(s.h), u0 = (x0 - o) / s.w, u1 = (x1 + e) / s.w, zf = z + thick / 2, zb = z - thick / 2;
      quad(F, [[l, bt, zf], [r, bt, zf], [r, t, zf], [l, t, zf]], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]);
      quad(K, [[l, bt, zb], [r, bt, zb], [r, t, zb], [l, t, zb]], [[1 - u0, 0], [1 - u1, 0], [1 - u1, 1], [1 - u0, 1]]);
      // the cut edges: dark, with the paper either side of them (seen for a moment as a leaf swings past)
      const yt = Y(s.top + s.cut), yb = Y(s.top + s.bh - s.cut), edge = (x: number) => { quad(G, [[x, yb, zb], [x, yb, zf], [x, yt, zf], [x, yt, zb]], [[0, 0], [1, 0], [1, 1], [0, 1]]); const h = (yt - yb) / 34; const g = new THREE.BufferGeometry(), p: number[] = []; for (let k = 0; k < 34; k++) { const y = yb + k * h, a = k % 2 ? zb : zf, c = k % 2 ? zf : zb, w = h * 0.36; p.push(x + 0.4, y, a, x + 0.4, y + h, c, x + 0.4, y + h + w, c, x + 0.4, y, a, x + 0.4, y + h + w, c, x + 0.4, y + w, a); } g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); const q = new THREE.Mesh(g, W); q.frustumCulled = false; q.name = "board"; node.add(q); meshes.push(q); };
      edge(i === 0 ? 0 : r); W.side = G.side = THREE.DoubleSide;
      this.leaves.push({ node, meshes });
    }
    { const w = s.rim * 2.5, h = s.rim * 1.15, g = new THREE.PlaneGeometry(w, h); g.translate(w / 2, 0, 0); this.flap = new THREE.Mesh(g, T); this.flap.name = "board"; this.flap.frustumCulled = false; const last = this.leaves[n - 1].node, hinge = X((s.w * (n - 1)) / n);
      this.flap.position.set(X(s.w - s.cut * 1.35) - hinge, Y(s.top + s.cut * 0.62), (n === 2 ? 0 : thick / 2 + 0) + (n === 2 ? 0 : thick / 2) + 1.5); this.flap.rotation.z = 0.62; last.add(this.flap); }
    this.root.visible = false;
  }
  readonly thick: number;
  dispose() { this.root.removeFromParent(); this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); }); for (const m of this.mats) m.dispose(); for (const t of this.tex) t.dispose(); }
}

/** the soft shadow under each thumb */
function shade(): THREE.Mesh {
  const c = document.createElement("canvas"); c.width = 64; c.height = 32; const x = c.getContext("2d")!; x.scale(1, 0.5); const g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, "rgba(50,22,8,.5)"); g.addColorStop(1, "rgba(50,22,8,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.frustumCulled = false; m.name = "board"; return m;
}

export class HeldUp {
  readonly node = new THREE.Group();
  /** what is up now (or on its way up or down), and how far along (ms) */
  kind: Prop = "none"; t = 0;
  /** 0..1: how much of the page laid over the board may be seen */
  reveal = 0;
  /** for the arms: how much the board has each glove, and where on it (camera space at arm's length) */
  readonly hold = { w: 0, l: new THREE.Vector3(), r: new THREE.Vector3(), tiltL: 0, tiltR: 0, pull: 0 };
  onSound: (what: HeldSound) => void = () => {};
  /** what the pictures need first: the lettering, the little drawings */
  when: Promise<unknown> = Promise.resolve();
  /** the map's paper, painted by whoever knows the streets */
  paper: ((c: CanvasRenderingContext2D, s: Shape) => void) | null = null;
  private boards = new Map<Prop, Board>(); private size = ""; /** 0..1 while it turns over from one to the other */ turn = 0; private next: Prop = "none"; private flick = 9; private said = new Set<string>(); private vw = 1; private vh = 1; private closing = false; 
  constructor() { this.node.name = "held"; this.node.visible = false; }
  private readonly shades = [shade(), shade()];
  get bytes() { let n = 0; for (const b of this.boards.values()) n += b.bytes; return n; }
  /** (the pictures are thrown away when the window changes size, and drawn again when next wanted) */
  private board(kind: Prop): Board {
    const dpr = Math.min(2, devicePixelRatio || 1), size = `${innerWidth}x${innerHeight}@${dpr}`; if (size !== this.size) { for (const b of this.boards.values()) b.dispose(); this.boards.clear(); this.size = size; this.vw = innerWidth; this.vh = innerHeight; }
    let b = this.boards.get(kind); if (!b) { b = new Board(shapeOf(this.vw, this.vh), kind, this.vw, this.vh, dpr, kind === "map" ? this.paper : null); this.boards.set(kind, b); this.node.add(b.root); } return b;
  }
  /** draw a board before it is first wanted (behind the menu) */
  ready(kind: Prop, r?: THREE.WebGLRenderer) { const b = this.board(kind), n = b.leaves.length; b.leaves[0].node.add(this.shades[0]); b.leaves[n - 1].node.add(this.shades[1]); if (r) { b.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (m?.map) r.initTexture(m.map); }); } }
  /** drawn once, for real, in one corner pixel behind the menu: a graphics card does its last work on a thing the first time it is drawn */
  warm(r: THREE.WebGLRenderer, camera: THREE.Camera) {
    const was = r.getScissorTest(), box = r.getScissor(new THREE.Vector4()), s = new THREE.Scene(), home = this.node.parent, hold = r.autoClear; for (const b of this.boards.values()) b.root.visible = true; this.node.visible = true; s.add(this.node); s.background = null;
    r.setScissorTest(true); r.setScissor(0, 0, 1, 1); r.autoClear = false; r.render(s, camera); r.autoClear = hold; r.setScissor(box); r.setScissorTest(was); home?.add(this.node); for (const b of this.boards.values()) b.root.visible = false; this.node.visible = false;
  }
  /** the map's paper has changed */
  forget(kind: Prop) { this.boards.get(kind)?.dispose(); this.boards.delete(kind); }
  /** gone, now, whatever it was doing */
  drop() { this.kind = "none"; this.t = this.turn = this.reveal = 0; this.next = "none"; this.said.clear(); this.closing = false; }
  private say(what: HeldSound, key: string = what) { if (this.said.has(key)) return; this.said.add(key); this.onSound(what); }

  /** One frame. `want`: what the game wants up. Returns true while there is anything in view. */
  update(dtS: number, want: Prop, camera: THREE.PerspectiveCamera, reduced: boolean): boolean {
    const dt = dtS * 1000;
    if (this.kind === "none") { if (want === "none") { if (this.node.visible) this.node.visible = false; this.hold.w = 0; this.reveal = 0; return false; } this.kind = want; this.t = 0; this.closing = false; this.flick = 9; }
    let T = HELD.open[this.kind];
    if (want !== "none" && want !== this.kind && !this.next.length) this.next = "none";
    if (want !== "none" && want !== this.kind) {
      // from one to the other: the board stays up and turns over (hardly up yet: it simply is the other one)
      if (reduced || this.t < T * 0.45) { this.t = (this.t / T) * HELD.open[want]; this.kind = want; this.turn = 0; T = HELD.open[want]; }
      else if (this.turn === 0) { this.turn = 0.0001; this.next = want; this.onSound("swap"); }
      else if (this.turn < 0.5) this.next = want;
      else { this.turn = 1 - this.turn; this.next = want; } // (changed their mind again: back the way it came)
    } else if (this.turn > 0 && this.turn < 0.5 && want === this.kind) { this.turn = Math.max(0, this.turn - (2 * dt) / HELD.turn); if (this.turn === 0) this.next = "none"; }
    if (this.turn > 0) { this.turn += dt / HELD.turn; if (this.turn >= 0.5 && this.next !== "none") { this.kind = this.next; this.next = "none"; T = this.t = HELD.open[this.kind]; } if (this.turn >= 1) { this.turn = 0; } }
    const up = want !== "none";
    if (reduced) { this.t = up ? T : 0; } else if (up) { if (this.closing) this.closing = false; this.t = Math.min(T, this.t + dt); } else { if (!this.closing) { this.closing = true; if (this.t > T * 0.4) this.onSound("away"); } this.t = Math.max(0, this.t - (dt * T) / HELD.close); }
    if (up && !reduced) { const m = this.kind === "map"; this.say("lift"); if (this.t > (m ? 55 : 60)) this.say(m ? "fold" : "hinge", "one"); if (m && this.t > 140) this.say("fold", "two"); if (this.t > T - 35) this.say("settle"); if (this.t >= T && !this.said.has("flick")) { this.said.add("flick"); this.flick = 0; this.onSound("flick"); } }
    if (this.t <= 0 && !up) { this.drop(); this.node.visible = false; this.hold.w = 0; return false; }
    this.flick += dtS;
    const b = this.board(this.kind); this.node.visible = true; for (const [k, o] of this.boards) o.root.visible = k === this.kind;
    this.pose(b, this.t, T, camera, reduced);
    const r = this.turn > 0 ? 0 : reduced ? this.reveal + dt / 60 : (this.t - (T - 52)) / 40; this.reveal = clamp(up || !reduced ? r : 0); if (this.closing) this.reveal = clamp((this.t - T * 0.8) / (T * 0.2));
    return true;
  }

  private pose(b: Board, t: number, T: number, camera: THREE.PerspectiveCamera, reduced: boolean) {
    const s = b.s, D = this.vh / 2 / Math.tan((camera.fov * Math.PI) / 360), k = HELD.depth / D, map = b.kind === "map", n = b.leaves.length, W = s.w / n;
    // ---- the leaves: shut (each lying on the one before) to flat, with one small overshoot
    const open = [1, map ? swing(t, 50, 165, 0.02, 40) : swing(t, 55, 145, 0.028, 45), map ? swing(t, 120, 232, 0.028, 34) : 1], done = t >= T; if (done) open[1] = open[2] = 1;
    b.leaves[1].node.rotation.y = -Math.PI * (1 - open[1]); if (map) b.leaves[2].node.rotation.y = Math.PI * (1 - open[2]);
    const flat = map ? (clamp(open[1]) + clamp(open[2])) / 2 : clamp(open[1]);
    // ---- the whole thing: up from below, a little further off while it's folded, turning over between one prop and the next
    const lift = out(t / 75), q = this.turn, spin = q > 0 ? (q < 0.5 ? -smooth(q * 2) : smooth((1 - q) * 2)) * Math.PI * 0.5 : 0, far = 0.62 * (1 - smooth(flat)) + 0.75 * Math.abs(Math.sin(spin));
    b.root.position.set((1 - flat) * W * (map ? 1 : 0.5), done ? 0 : -(1 - lift) * this.vh * 1.15, -far * D); b.root.rotation.set(done ? 0 : 0.5 * (1 - lift), spin, done ? 0 : -0.07 * (1 - smooth(flat)));
    // (the flap of tape: one flick as it settles, then it hangs there not quite stuck)
    { const f = this.flick, a = reduced || f > 1.2 ? 0 : Math.sin(Math.min(1, f / 0.09) * Math.PI * 0.5) * Math.exp(-f * 6) * Math.cos(f * 26); b.flap.rotation.y = -0.16 - 1.1 * a; }
    this.node.position.set(0, 0, -HELD.depth); this.node.scale.setScalar(k); b.root.updateMatrixWorld(true);
    // ---- the gloves: the left on the first leaf's lower corner, the right on the free edge of the last
    const g = this.hold, arm = ARM / D, y = this.vh / 2 - (s.y + s.top + s.bh * 0.845), at = (o: THREE.Vector3, leaf: THREE.Object3D, x: number) => { o.set(x, y, 0).applyMatrix4(leaf.matrixWorld); this.node.worldToLocal(o); o.z -= D; o.multiplyScalar(arm); if (o.z < -ARM - 0.17) o.multiplyScalar((-ARM - 0.17) / o.z); };
    this.node.updateMatrixWorld(true);
    for (const [i, x] of [s.rim * 1.15, W - s.rim * 1.15].entries()) { const m = this.shades[i], leaf = b.leaves[i ? n - 1 : 0]; if (m.parent !== leaf.node) leaf.node.add(m); m.scale.set(s.rim * 3, s.rim * 1.7, 1); m.position.set(x, y - s.rim * 0.42, (map && i ? b.thick : i && !map ? 0 : b.thick / 2) + 1); m.rotation.z = i ? -0.4 : 0.4; }
    at(g.l, b.leaves[0].node, 2); at(g.r, b.leaves[n - 1].node, W - 2);
    g.w = reduced ? 1 : this.closing ? smooth(t / (T * 0.55)) : smooth(t / 80); g.pull = t < T * 0.72 ? 1 - smooth((t - T * 0.6) / (T * 0.12)) : 0; g.tiltL = spin; g.tiltR = spin + (map ? 0 : -(1 - flat) * 0.9);
  }
  /** where things are, for tests */
  look() { return { kind: this.kind, t: Math.round(this.t), turn: this.turn, reveal: this.reveal, visible: this.node.visible, boards: this.boards.size, mb: this.bytes / 1048576 }; }
}
