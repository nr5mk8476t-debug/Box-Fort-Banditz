// (RB37) DODGY DAVE'S MODEL OF YOUR NEXT FORT. Blake: "Zoom the camera out. Show the entire building... three-quarter viewing angle... Use the player's actual fort colours... rotation through mouse
// dragging... Avoid constant automatic spinning... avoiding unnecessary continuous rendering." The very fort that will be built (sim/forts.ts, for your own slot), put together in small slices
// so opening the counter never drops a frame, and drawn only when it is new or you turn it.
import * as THREE from "three";
import { material } from "./portraits.js";
export interface FortGeo { geo: THREE.BufferGeometry; signs: THREE.BufferGeometry }
/** how much room each level's building takes: half its width with a margin, and how high its tallest bit goes (m) */
const ROOM: [number, number][] = [[0, 0], [5.6, 3.4], [5.2, 4.6], [6.4, 5.6], [8.2, 8.2], [9.6, 9.4], [11.2, 11.6]];
export const FACE = 0.62;
export class FortView {
  private job: Generator<void, FortGeo> | null = null; private made: FortGeo | null = null; private key = ""; private at = { x: 0, z: 0, front: 0, level: 1 };
  private readonly scene = new THREE.Scene(); private body: THREE.Mesh | null = null; private words: THREE.Mesh | null = null; private readonly mat = material(); private target: THREE.WebGLRenderTarget | null = null;
  private dirty = true; private shot = ""; angle = FACE; /** how many times it has been drawn (a test watches that it rests) */ drawn = 0;
  constructor(private readonly r: THREE.WebGLRenderer, private readonly signs: () => THREE.Material, extra: THREE.Object3D[]) {
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHex(0x86c95e, THREE.LinearSRGBColorSpace) })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = -0.02; this.scene.add(lawn, ...extra); this.lawn = lawn; this.box = extra[0] ?? null;
  }
  private readonly lawn: THREE.Mesh; private readonly box: THREE.Object3D | null;
  /** which fort: its key, how to build it, its middle and which way it faces (drawn coordinates; `front`: the sign of z its gate is on) */
  want(key: string, level: number, build: () => Generator<void, FortGeo>, x: number, z: number, front: number) {
    if (key === this.key) return; this.key = key; this.job = build(); this.at = { x, z, front, level }; this.angle = FACE; this.dirty = true; this.shot = "";
  }
  turn(by: number) { this.angle += by; this.dirty = true; }
  drop() { this.job = null; this.key = ""; for (const m of [this.body, this.words]) if (m) { this.scene.remove(m); m.geometry.dispose(); } this.body = this.words = null; this.made = null; this.target?.dispose(); this.target = null; }
  /** a slice of work: at most `ms` of building; then, if anything has changed, one picture onto `cv` */
  step(cv: HTMLCanvasElement, ms = 3) {
    if (this.job) { const t0 = performance.now(); while (performance.now() - t0 < ms) { const n = this.job.next(); if (n.done) { for (const m of [this.body, this.words]) if (m) { this.scene.remove(m); m.geometry.dispose(); } this.made = n.value; this.body = new THREE.Mesh(this.made.geo, this.mat); this.words = new THREE.Mesh(this.made.signs, this.signs()); this.body.frustumCulled = this.words.frustumCulled = false; this.scene.add(this.body, this.words); this.job = null; this.dirty = true; break; } } if (this.job) return; }
    const tag = `${cv.width}x${cv.height}`; if (!this.made || (!this.dirty && this.shot === tag && cv.dataset.shot === this.key)) return; this.dirty = false; this.shot = tag; cv.dataset.shot = this.key; this.drawn++;
    const { x, z, front, level } = this.at, w = cv.width, h = cv.height, [half, tall] = ROOM[level], cam = new THREE.PerspectiveCamera(26, w / h, 1, 260), look = new THREE.Vector3(x, tall * 0.44, z + front * 1.4), a = this.angle, dir = new THREE.Vector3(Math.sin(a) * front, 0.52, Math.cos(a) * front).normalize();
    this.lawn.position.set(x, -0.02, z); if (this.box) { this.box.visible = level === 1; this.box.position.set(x, 0, z); }
    // as far back as it takes for every corner of the building, its steps and its gate to be in the picture
    let d = 14; const p = new THREE.Vector3(); for (; d < 120; d += 1.5) { cam.position.copy(look).addScaledVector(dir, d); cam.lookAt(look); cam.updateMatrixWorld(); let inside = true; for (let k = 0; k < 8 && inside; k++) { p.set(x + (k & 1 ? half : -half), k & 2 ? tall : 0, z + (k & 4 ? front * 6.6 : -front * 5.4)).project(cam); if (Math.abs(p.x) > 1.02 || Math.abs(p.y) > 0.93) inside = false; } if (inside) break; }
    if (!this.target || this.target.width !== w || this.target.height !== h) { this.target?.dispose(); this.target = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); }
    const was = this.r.getRenderTarget(), col = new THREE.Color(), al = this.r.getClearAlpha(); this.r.getClearColor(col); this.r.setRenderTarget(this.target); this.r.setClearColor(new THREE.Color().setHex(0xb9e0ef, THREE.LinearSRGBColorSpace), 1); this.r.clear(); this.r.render(this.scene, cam); const px = new Uint8Array(w * h * 4); this.r.readRenderTargetPixels(this.target, 0, 0, w, h, px); this.r.setRenderTarget(was); this.r.setClearColor(col, al);
    const g = cv.getContext("2d")!, im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(im, 0, 0);
  }
}
