// RB26.1, THE SUN'S SHADOWS. Two shadow maps, because almost nothing in Trashington moves:
//   - THE CITY'S: buildings, trees, stalls, forts, shops. Drawn again only when you have walked a good way, the sun has
//     moved a little, or something was built or smashed. It is NOT drawn every frame.
//   - THE PEOPLE'S: players, pedestrians, cops, cars, trolleys, the forklift. Every frame, but small and only near you.
// A third picture, taken straight down with the first, is how high the city stands at each spot: it darkens alleys,
// the feet of walls and the ground under awnings (the soft part of the shading). And a little map of every shop's and
// fort's floor says what is INDOORS, where lamps light things and the sun only comes in by the door and the windows.
import { SQUARE, octagon } from "../sim/square.js";
import * as THREE from "three";
import { paintCovers, type Cover } from "./shelter.js";
import { PLACED, YARD, MAP } from "../sim/scene.js";
import { floorRects, toWorld } from "../sim/shops.js";
import { fortFrame, FORT_SIZE, FORT_BACK } from "../sim/forts.js";

/** the layers a thing is on: 0 = drawn; 1 = casts the city's shadow; 2 = casts a moving one */
export const CAST_CITY = 1, CAST_MOVING = 2;
/** how much each graphics setting spends: the maps' sizes, how often the sun may move the city's shadows (s), how soft */
export const SUN_LEVELS = [
  { on: false, city: 512, moving: 512, every: 1, heights: 256 },
  { on: true, city: 2048, moving: 1024, every: 0.35, heights: 256 },
  { on: true, city: 4096, moving: 2048, every: 0.1, heights: 512 },
];
const REACH = 96, SLACK = 10, NEAR_REACH = 30, INSIDE = 1024;

const DEPTH_VERT = /* glsl */ `
attribute float ink; varying float vY;
#include <common>
#include <skinning_pars_vertex>
void main() {
  #include <skinbase_vertex>
  vec3 transformed = position;
  #include <skinning_vertex>
#ifdef USE_INSTANCING
  transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
#endif
  vec4 w = modelMatrix * vec4(transformed, 1.0); vY = w.y;
  gl_Position = projectionMatrix * viewMatrix * w;
  if (ink > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // (the black outline casts no shadow of its own)
}`;

/** (RB43.1) three.js gives every target a colour picture, and a shadow map has no use for one: 20 MB of the graphics card that nothing ever read. Taken off and given back, once for each time it is made. If a card won't draw without it, it stays. */
const stripped = new WeakSet<object>();
function strip(r: THREE.WebGLRenderer, to: THREE.WebGLRenderTarget) {
  if (!to.depthTexture) return; const P = r.properties as unknown as { get(o: object): { __webglFramebuffer?: object; __webglTexture?: WebGLTexture } }, fb = P.get(to).__webglFramebuffer, t = P.get(to.texture).__webglTexture; if (!fb || !t || stripped.has(fb)) return; stripped.add(fb);
  const gl = r.getContext(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) gl.deleteTexture(t); else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
}
function target(size: number): THREE.WebGLRenderTarget {
  const depth = new THREE.DepthTexture(size, size, THREE.UnsignedShortType);
  depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter;
  return new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: depth, generateMipmaps: false });
}

export class SunShadows {
  private city!: THREE.WebGLRenderTarget; private moving!: THREE.WebGLRenderTarget; private heights!: THREE.WebGLRenderTarget;
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
  private depth = new THREE.ShaderMaterial({ vertexShader: DEPTH_VERT, fragmentShader: "varying float vY; void main() { gl_FragColor = vec4(1.0); }", side: THREE.DoubleSide, colorWrite: false });
  private high = new THREE.ShaderMaterial({ vertexShader: DEPTH_VERT, fragmentShader: "varying float vY; void main() { gl_FragColor = vec4(vY, 0.0, 0.0, 1.0); }", side: THREE.DoubleSide });
  private at = new THREE.Vector3(1e9, 0, 0); private reach = 0; private dir = new THREE.Vector3(); private since = 0; private stale = true;
  private level = -1;
  /** the sun is being swung about by hand (the SKY LAB): the city's shadows keep up every frame */
  rush = false;
  /** (RB43.1) two numbers for each square of the city: how high the roof over it is (shops, forts: this is what makes it dim in there), and how high the awning (shelter.ts: that only keeps the rain off) */
  private indoors = new Uint8Array(INSIDE * INSIDE * 2);
  readonly indoorTex = new THREE.DataTexture(this.indoors, INSIDE, INSIDE, THREE.RGFormat, THREE.UnsignedByteType);
  /** what the last frame's shadows cost, and the last redraw of the city's */
  readonly cost = { draws: 0, triangles: 0, cityDraws: 0, cityTriangles: 0, cityTimes: 0 };
  readonly uniforms = {
    uCityMap: { value: null as THREE.Texture | null }, uCityM: { value: new THREE.Matrix4() }, uCityAt: { value: new THREE.Vector4(0, 0, 1, 1 / 2048) },
    uMoveMap: { value: null as THREE.Texture | null }, uMoveM: { value: new THREE.Matrix4() }, uMoveAt: { value: new THREE.Vector4(0, 0, 1, 1 / 1024) },
    uHighMap: { value: null as THREE.Texture | null }, uShadowOn: { value: 0 }, uInMap: { value: this.indoorTex as THREE.Texture }, uInHalf: { value: YARD.half + 8 },
  };
  constructor() { this.indoorTex.minFilter = this.indoorTex.magFilter = THREE.LinearFilter; this.paintIndoors([]); }

  setLevel(level: number) {
    if (level === this.level) return;
    this.level = level; const L = SUN_LEVELS[level];
    for (const t of [this.city, this.moving, this.heights]) if (t) { t.depthTexture?.dispose(); t.dispose(); }
    this.city = target(L.city); this.moving = target(L.moving);
    this.heights = new THREE.WebGLRenderTarget(L.heights, L.heights, { format: THREE.RedFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    const u = this.uniforms; u.uCityMap.value = this.city.depthTexture; u.uMoveMap.value = this.moving.depthTexture; u.uHighMap.value = this.heights.texture;
    u.uCityAt.value.w = 1 / L.city; u.uMoveAt.value.w = 1 / L.moving; u.uShadowOn.value = L.on ? 1 : 0;
    this.stale = true; this.fresh = false;
  }
  /** (RB30) build the shadows' own shaders now, for every kind of thing that casts one, not at the first shadow */
  shaders(r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    const all: THREE.Mesh[] = []; scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) all.push(o as THREE.Mesh); });
    const was = all.map((m) => m.material), old = r.getRenderTarget();
    for (const [mat, to] of [[this.depth, this.city], [this.high, this.heights]] as const) { for (const m of all) m.material = mat; r.setRenderTarget(to); r.compile(scene, camera); }
    all.forEach((m, i) => { m.material = was[i]; }); r.setRenderTarget(old);
  }
  private fresh = false;
  /** the maps must exist on the graphics card even when nothing is drawn in them: every material looks at them (Performance, the old look) */
  ready(r: THREE.WebGLRenderer) { if (!this.fresh) { for (const t of [this.city, this.moving, this.heights]) r.initRenderTarget(t); this.fresh = true; } }
  /** something that stands still was built, smashed or moved */
  changed() { this.stale = true; }

  /** which floors are under a roof, and how high it is (sixteenths of a metre): every shop, and the forts that have a room */
  paintIndoors(levels: number[]) {
    const N = INSIDE, H = YARD.half + 8, px = (v: number) => ((v + H) / (2 * H)) * N, D = this.indoors; for (let i = 0; i < D.length; i += 2) D[i] = 0;
    const quad = (q: [number, number][], high: number) => { // (a convex outline, in sim coordinates)
      const xs = q.map((p) => px(p[0])), ys = q.map((p) => px(p[1])), v = Math.min(255, Math.round(high * 16));
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(N - 1, Math.max(...ys)); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(N - 1, Math.max(...xs)); x++) {
        let pos = true, neg = true;
        for (let i = 0; i < q.length; i++) { const j = (i + 1) % q.length, c = (xs[j] - xs[i]) * (y + 0.5 - ys[i]) - (ys[j] - ys[i]) * (x + 0.5 - xs[i]); if (c < 0) pos = false; if (c > 0) neg = false; }
        if (pos || neg) D[(y * N + x) * 2] = v;
      }
    };
    for (const s of PLACED) for (const r of floorRects(s.plan)) if (!r.yard) quad([toWorld(s, r.u, r.v), toWorld(s, r.u + r.w, r.v), toWorld(s, r.u + r.w, r.v + r.d), toWorld(s, r.u, r.v + r.d)], s.plan.shed ?? (s.plan.upper ? 7.4 : 3.6));
    if (SQUARE && MAP === "city") quad(octagon(0.35), 3.55); // (RB28: under the clock tower's eaves, where the merchants are: their own warm lamps, day and night)
    if (MAP === "city") YARD.forts.forEach((f, i) => { const lv = levels[i] ?? 1; if (lv < 3) return; const fr = fortFrame(f), [w, d] = FORT_SIZE[lv], v = FORT_BACK[lv]; quad([fr.at(-w / 2, v - d / 2), fr.at(w / 2, v - d / 2), fr.at(w / 2, v + d / 2), fr.at(-w / 2, v + d / 2)], 3.4); });
    this.indoorTex.needsUpdate = true;
  }
  /** the awnings, once: they don't move */
  hang(l: readonly Cover[]) { paintCovers(l, this.indoors, INSIDE, this.uniforms.uInHalf.value); this.indoorTex.needsUpdate = true; }
  /** is there something over your head here, lower than this (m)? 0 = no: open sky */
  over(x: number, z: number): number { const h = this.uniforms.uInHalf.value, i = Math.floor(((x + h) / (2 * h)) * INSIDE), j = Math.floor(((z + h) / (2 * h)) * INSIDE); return i < 0 || j < 0 || i >= INSIDE || j >= INSIDE ? 0 : this.indoors[(j * INSIDE + i) * 2 + 1] / 16; }

  private aim(dir: THREE.Vector3, x: number, y: number, z: number, reach: number, size: number, m: THREE.Matrix4) {
    const c = this.cam, back = 260;
    c.left = c.bottom = -reach; c.right = c.top = reach; c.near = 1; c.far = 480; c.updateProjectionMatrix();
    c.up.set(0, 1, 0); if (Math.abs(dir.y) > 0.99) c.up.set(0, 0, -1);
    c.position.set(x, y, z).addScaledVector(dir, back); c.lookAt(x, y, z); c.updateMatrixWorld();
    // held to whole texels, so the edges don't swim as you walk
    const t = (2 * reach) / size, o = SunShadows.V.set(0, 0, 0).applyMatrix4(c.matrixWorldInverse), ox = o.x - Math.round(o.x / t) * t, oy = o.y - Math.round(o.y / t) * t;
    c.position.addScaledVector(SunShadows.R.setFromMatrixColumn(c.matrixWorld, 0), ox).addScaledVector(SunShadows.R.setFromMatrixColumn(c.matrixWorld, 1), oy); c.updateMatrixWorld();
    m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  }
  private static V = new THREE.Vector3(); private static R = new THREE.Vector3(); private static DOWN = new THREE.Vector3(0, 1, 0); private static NO = new THREE.Matrix4();

  /** Before the frame is drawn. `cityThings`: what may cast the city's shadow (their own `visible` is about the view, not the sun). */
  update(r: THREE.WebGLRenderer, scene: THREE.Scene, eye: THREE.Vector3, dir: THREE.Vector3, dt: number, cityThings: THREE.Object3D[], shown: (o: THREE.Object3D) => boolean, whole?: (on: boolean) => void) {
    const L = SUN_LEVELS[this.level], c = this.cost; c.draws = c.triangles = 0;
    if (!L?.on) return;
    this.since += dt;
    const reach = eye.y > 30 ? 230 : REACH, far = Math.hypot(eye.x - this.at.x, eye.z - this.at.z), moved = this.dir.angleTo(dir);
    const again = this.stale || reach !== this.reach || far > SLACK * (reach / REACH) || (moved > 0.0008 && (this.rush || this.since > L.every));
    const oldTarget = r.getRenderTarget(), oldBg = scene.background, oldMat = scene.overrideMaterial, oldAuto = scene.matrixWorldAutoUpdate;
    scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; scene.background = null;
    const draw = (to: THREE.WebGLRenderTarget, layer: number, mat: THREE.Material) => { scene.overrideMaterial = mat; this.cam.layers.set(layer); r.setRenderTarget(to); strip(r, to); r.clear(); r.render(scene, this.cam); };
    if (again) {
      const nearer = far > SLACK * (reach / REACH) || reach !== this.reach; if (nearer) this.at.set(eye.x, 0, eye.z);
      const was = cityThings.map((o) => o.visible); cityThings.forEach((o) => { o.visible = shown(o); }); whole?.(true); // (RB28: the kept shadow needs what is behind you too)
      this.aim(dir, this.at.x, 0, this.at.z, reach, L.city, this.uniforms.uCityM.value);
      draw(this.city, CAST_CITY, this.depth);
      c.cityDraws = r.info.render.calls; c.cityTriangles = r.info.render.triangles; c.cityTimes++;
      if (this.stale || nearer) { // (from straight above: only when what stands there changed, not when the sun moved)
        this.aim(SunShadows.DOWN, this.at.x, 0, this.at.z, reach, L.heights, SunShadows.NO);
        this.uniforms.uCityAt.value.set(this.at.x, this.at.z, reach, 1 / L.city);
        const old = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha(); r.setClearColor(0x000000, 1); draw(this.heights, CAST_CITY, this.high); r.setClearColor(old, oa);
      }
      cityThings.forEach((o, i) => { o.visible = was[i]; }); whole?.(false);
      this.dir.copy(dir); this.reach = reach; this.since = 0; this.stale = false;
    }
    this.aim(dir, eye.x, 0, eye.z, eye.y > 30 ? 90 : NEAR_REACH, L.moving, this.uniforms.uMoveM.value);
    this.uniforms.uMoveAt.value.set(eye.x, eye.z, eye.y > 30 ? 90 : NEAR_REACH, 1 / L.moving);
    draw(this.moving, CAST_MOVING, this.depth);
    c.draws = r.info.render.calls; c.triangles = r.info.render.triangles;
    scene.overrideMaterial = oldMat; scene.background = oldBg; scene.matrixWorldAutoUpdate = oldAuto; r.setRenderTarget(oldTarget);
  }
}
