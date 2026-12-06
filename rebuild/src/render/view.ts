// Everything drawn (RB1): the yard (one mesh), the sky (one), each bandit (one each), each loot item (one each), all
// the blob shadows (one instanced draw), the night's light pools (one). It also keeps the numbers the overlay shows.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Look, paintSigns } from "./look.js";
import { buildYard, buildPools, buildSky, rz, ryaw } from "./world.js";
import { Bandit, rigBandit, type Pose } from "./bandit.js";
import { withInk } from "./geo.js";
import { FLAG } from "../net/codec.js";
import { YARD } from "../sim/scene.js";
import { PLAYER_COLORS } from "../../../shared/src/constants.js";
// the asset workshop's models and grain sheet (assets/, look B "card"): used where they're built, not copied
import banditUrl from "../../../assets/viewer/public/models/options/card/bandit.glb?url";
import duckUrl from "../../../assets/viewer/public/models/options/card/duck.glb?url";
import fortUrl from "../../../assets/viewer/public/models/options/card/fort.glb?url";
import grainUrl from "../../../assets/viewer/public/tex/grain.png?url";

/** the outline's width (m): the workshop's look B has it on people and loot only */
const INK = 0.011;

export interface DrawPlayer { slot: number; x: number; y: number; z: number; yaw: number; pitch: number; speed: number; flags: number; held: number; me: boolean; connected: boolean }
export interface DrawItem { id: number; x: number; y: number; z: number; yaw: number; hidden: boolean; inMyHands: boolean }
export interface Eye { x: number; y: number; z: number; yaw: number; pitch: number; knocked: boolean; speed: number }
export interface Perf { fps: number; p50: number; p99: number; draws: number; meshes: number; triangles: number; geometries: number; textures: number; programs: number; heapMB: number; textureMB: number; yardTris: number; charTris: number; assetLoadMs: number; buildMs: number }

const MAX_BLOBS = 256;

async function loadGeometry(loader: GLTFLoader, url: string): Promise<THREE.BufferGeometry> {
  const gltf = await loader.loadAsync(url);
  let geo: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && !geo) geo = (o as THREE.Mesh).geometry; });
  if (!geo) throw new Error("no mesh in " + url);
  return geo;
}

export class View {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(76, 1, 0.08, 800);
  night = false;
  /** 0 = first person .. 1 = the pratfall cam (third person) */
  pratfall = 0;
  private look!: Look;
  private sky!: THREE.Mesh;
  private pools!: THREE.Mesh;
  private chars = new Map<number, Bandit>();
  private items = new Map<number, THREE.Mesh>();
  private banditGeo!: THREE.BufferGeometry;
  private duckGeo!: THREE.BufferGeometry;
  private blobs!: THREE.InstancedMesh;
  private frames: number[] = [];
  private yardTris = 0;
  private buildMs = 0;
  private loadMs = 0;
  private textureBytes = 0;
  private bob = 0;
  private eyeH = 1.55;
  private m4 = new THREE.Matrix4();

  private constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  }

  static async create(canvas: HTMLCanvasElement, night: boolean): Promise<View> {
    const v = new View(canvas);
    const t0 = performance.now();
    const loader = new GLTFLoader();
    const [bandit, duck, fort, grain] = await Promise.all([loadGeometry(loader, banditUrl), loadGeometry(loader, duckUrl), loadGeometry(loader, fortUrl), new THREE.TextureLoader().loadAsync(grainUrl)]);
    v.loadMs = performance.now() - t0;
    const t1 = performance.now();
    const signs = paintSigns();
    v.textureBytes = Math.round((grain.image.width * grain.image.height + 1024 * 512) * 4 * 1.33);
    v.look = new Look(grain, signs.texture);
    const yard = buildYard(signs.rects);
    v.yardTris = yard.yard.getAttribute("position").count / 3;
    const yardMesh = new THREE.Mesh(yard.yard, v.look.material());
    yardMesh.name = "yard";
    const signMesh = new THREE.Mesh(yard.signs, v.look.material("#ffffff", true));
    // the fort: the workshop's model, as it is (no outline: buildings have none in look B)
    fort.setAttribute("ink", new THREE.BufferAttribute(new Float32Array(fort.getAttribute("position").count), 1));
    const fortMesh = new THREE.Mesh(fort, v.look.material());
    fortMesh.name = "fort";
    fortMesh.position.set(YARD.fort.x, 0, rz(YARD.fort.z));
    v.scene.add(yardMesh, signMesh, fortMesh);
    v.banditGeo = withInk(rigBandit(bandit), INK);
    v.duckGeo = withInk(duck, INK * 1.3);
    v.pools = buildPools([{ x: YARD.fort.x - 0.86, z: YARD.fort.z - 1.7, r: 2.6 }]); // the fort's tin-can lantern
    v.scene.add(v.pools);
    const blobGeo = new THREE.CircleGeometry(0.5, 14).rotateX(-Math.PI / 2);
    v.blobs = new THREE.InstancedMesh(blobGeo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26, depthWrite: false, fog: false }), MAX_BLOBS);
    v.blobs.frustumCulled = false;
    v.blobs.renderOrder = 1;
    v.scene.add(v.blobs);
    v.sky = new THREE.Mesh();
    v.setNight(night);
    v.resize();
    v.buildMs = performance.now() - t1;
    return v;
  }

  setNight(on: boolean) {
    this.night = on;
    this.look.setTime(this.scene, on);
    this.scene.remove(this.sky);
    this.sky.geometry.dispose();
    this.sky = buildSky(this.look.sky.top, this.look.sky.horizon, on);
    this.scene.add(this.sky);
    this.pools.visible = on;
    (this.blobs.material as THREE.MeshBasicMaterial).opacity = on ? 0.38 : 0.26;
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private character(key: number, colourSlot: number): Bandit {
    let c = this.chars.get(key);
    if (!c) {
      c = new Bandit(this.banditGeo, this.look.material(PLAYER_COLORS[colourSlot % 4]));
      this.chars.set(key, c);
      this.scene.add(c.mesh);
    }
    return c;
  }

  /**
   * Draw one frame. `eye` is your own predicted player (null = a free camera: call `lookFrom` first).
   * `extras` are bandits that aren't players (the showcase's posed ones, the stress test's crowd): key >= 100.
   */
  frame(dt: number, eye: Eye | null, players: DrawPlayer[], items: DrawItem[], pratfallOn: boolean, extras: (DrawPlayer & { pose?: Partial<Pose> })[] = []) {
    const now = performance.now();
    let nBlob = 0;
    const blob = (x: number, y: number, z: number, r: number) => {
      if (nBlob >= MAX_BLOBS) return;
      this.m4.makeScale(r, 1, r).setPosition(x, y + 0.025, rz(z));
      this.blobs.setMatrixAt(nBlob++, this.m4);
    };
    // ---- the camera
    const want = eye && eye.knocked && pratfallOn ? 1 : 0;
    this.pratfall += (want - this.pratfall) * Math.min(1, dt * (want ? 9 : 5));
    if (this.pratfall < 0.002) this.pratfall = 0;
    if (eye) {
      this.bob += dt * eye.speed * 1.6;
      const fx = Math.sin(eye.yaw), fz = Math.cos(eye.yaw);
      const bobY = Math.sin(this.bob) * 0.035 * Math.min(1, eye.speed / 6);
      this.camera.position.set(eye.x, eye.y + this.eyeH + bobY, rz(eye.z));
      this.camera.fov = 76; this.camera.updateProjectionMatrix();
      this.camera.rotation.set(eye.pitch, -eye.yaw, 0, "YXZ");
      if (this.pratfall > 0) {
        const k = this.pratfall * this.pratfall * (3 - 2 * this.pratfall);
        const q1 = this.camera.quaternion.clone(), p1 = this.camera.position.clone();
        this.camera.position.set(eye.x - fx * 4.2 + fz * 1.6, eye.y + 3.0, rz(eye.z - fz * 4.2 - fx * 1.6));
        this.camera.lookAt(eye.x - fx * 0.4, eye.y + 0.3, rz(eye.z - fz * 0.4));
        this.camera.position.lerpVectors(p1, this.camera.position, k);
        this.camera.quaternion.slerpQuaternions(q1, this.camera.quaternion, k);
      }
    }
    // ---- bandits
    const seen = new Set<number>();
    const place = (key: number, p: DrawPlayer, pose?: Partial<Pose>) => {
      const c = this.character(key, p.slot);
      seen.add(key);
      const show = !p.me || this.pratfall > 0.03 || !eye;
      c.mesh.visible = show;
      if (!show) return;
      c.mesh.position.set(p.x, p.y, rz(p.z));
      c.mesh.rotation.y = ryaw(p.yaw);
      c.update(dt, {
        speed: p.speed, grounded: (p.flags & FLAG.grounded) !== 0, crouching: (p.flags & FLAG.crouching) !== 0, sliding: (p.flags & FLAG.sliding) !== 0,
        knocked: (p.flags & FLAG.knocked) !== 0, mantling: (p.flags & FLAG.mantling) !== 0, carrying: p.held > 0, pitch: p.me ? 0 : p.pitch, ...pose,
      });
      blob(p.x, p.y > 0.05 && (p.flags & FLAG.grounded) ? p.y : 0, p.z, (p.flags & FLAG.knocked) ? 1.5 : 0.95);
    };
    for (const p of players) place(p.slot, p);
    for (let i = 0; i < extras.length; i++) place(100 + i, extras[i], extras[i].pose);
    for (const [key, c] of this.chars) if (!seen.has(key)) { this.scene.remove(c.mesh); c.mesh.skeleton.dispose(); this.chars.delete(key); }
    // ---- loot
    for (const it of items) {
      let m = this.items.get(it.id);
      if (!m) { m = new THREE.Mesh(this.duckGeo, this.look.material()); m.name = "loot"; this.items.set(it.id, m); this.scene.add(m); }
      m.visible = !it.hidden;
      if (it.hidden) continue;
      if (it.inMyHands && eye && this.pratfall < 0.5) {
        const fx = Math.sin(eye.yaw), fz = Math.cos(eye.yaw);
        // a 1.2 m duck in your arms: held low and to the right, so you can still see where you're going
        m.position.set(eye.x + fx * 1.05 + fz * 0.78, eye.y + 0.02 + Math.sin(this.bob) * 0.03, rz(eye.z + fz * 1.05 - fx * 0.78));
        m.rotation.y = ryaw(eye.yaw);
      } else {
        m.position.set(it.x, it.y, rz(it.z));
        m.rotation.y = ryaw(it.yaw);
        blob(it.x, 0, it.z, 1.25);
      }
    }
    this.blobs.count = nBlob;
    this.blobs.instanceMatrix.needsUpdate = true;
    this.sky.position.copy(this.camera.position);
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
    // (the frame's cost, for the overlay: the time between frames, and this frame's own work)
    this.frames.push(now);
    if (this.frames.length > 400) this.frames.shift();
  }

  /** A free camera (the showcase, the menu's background): sim coordinates. */
  lookFrom(x: number, y: number, z: number, tx: number, ty: number, tz: number, fov = 50) {
    this.camera.fov = fov; this.camera.updateProjectionMatrix();
    this.camera.position.set(x, y, rz(z));
    this.camera.lookAt(tx, ty, rz(tz));
  }

  setEyeHeight(h: number, dt: number) { this.eyeH += (h - this.eyeH) * Math.min(1, dt * 12); }

  perf(): Perf {
    const f = this.frames, d: number[] = [];
    for (let i = 1; i < f.length; i++) d.push(f[i] - f[i - 1]);
    d.sort((a, b) => a - b);
    const q = (p: number) => (d.length ? d[Math.min(d.length - 1, Math.floor(d.length * p))] : 0);
    const info = this.renderer.info;
    let meshes = 0, charTris = 0;
    this.scene.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh) { meshes++; if ((o as THREE.SkinnedMesh).isSkinnedMesh) charTris += (o as THREE.Mesh).geometry.getAttribute("position").count / 3; } });
    const mem = (performance as any).memory;
    return {
      fps: d.length ? 1000 / (d.reduce((a, b) => a + b, 0) / d.length) : 0, p50: q(0.5), p99: q(0.99),
      draws: info.render.calls, meshes, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures,
      programs: info.programs?.length ?? 0, heapMB: mem ? mem.usedJSHeapSize / 1048576 : 0, textureMB: this.textureBytes / 1048576,
      yardTris: this.yardTris, charTris, assetLoadMs: this.loadMs, buildMs: this.buildMs,
    };
  }
}
