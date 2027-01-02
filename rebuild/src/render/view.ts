// Everything drawn: the map (one merged mesh, plus one for all the signs), the sky, the four forts (one instanced
// draw), each Bandit (one each), every kind of loot (one instanced draw a kind), all the blob shadows (one), the
// night's light pools (one), the keepers' view cones (one). It also keeps the numbers the overlay shows.
import { Watchman } from "./watch.js";
import { Rain } from "./weather.js";
import { ODD_PROPS, oddProp } from "./oddprops.js";
import { CAR_KINDS, POLICE_KIND, RUNNING, brakeModel, brollyModel, farWheelModel, geyserModel, lorryModel, carModel, policeModel, wheelModel } from "./cars.js";
import { lostCard } from "../lostcard.js";
import { PartyProps } from "./party3d.js";
import type { Scene } from "../ui/party.js";
import { photographLoot, photographForts } from "./portraits.js";
import { Batch, layEnd } from "./batch.js";
import { Sight, roomsOf } from "./sight.js";
import { Picture } from "./picture.js";
import { bowlArt } from "./bowlArt.js";
import { rollable } from "../sim/stockroll.js";
import { RARITY } from "../sim/rarity.js";
import * as THREE from "three";
import { covers } from "./shelter.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Look, paintSigns, signKey, type SignSpec } from "./look.js";
import { buildClaw } from "./claw.js";
import { FortView } from "./fortview.js";
import { material } from "./portraits.js";
import { GATE, gateLeaf } from "../sim/fortyard.js";
import { buildYard, yardBuilt, setArt, buildLoose, looseSteps, buildPools, buildSky, join, rz, ryaw, ALL_PARTS, INSIDE_REACH } from "./world.js";
import { snareParts, gloveAt } from "../sim/snares.js";
import { fortParts, fortFrame, FORT_MAX, TEAM } from "../sim/forts.js";
import { P, type Part } from "../sim/parts.js";
import type { CamFeel } from "../feel.js";
import { Hour, buildDome } from "./sky.js";
import { SunShadows, CAST_CITY, CAST_MOVING } from "./sun.js";
import { SQUARE, PARKED } from "../sim/square.js";
import { Tower } from "./tower.js";
import { archArt } from "./archiart.js";
import { Cannons } from "./cannons.js";
import { Pigeons } from "./pigeons.js";
import { TnnScreen } from "../tnn.js";
import { YARD_POOLS } from "../sim/scene.js";
import { Bean, beanGeometry, beanSpeck, remakeBeans, type Outfit, type Pose, isPolice } from "./bean.js";
import { TRICKS } from "../sim/gear.js";
import { BACK, Hands } from "./hands.js";
import { holdOf } from "./grips.js";
import { ARM, HELD, HeldUp, type Prop } from "./held.js";
import { finish, Geo, withInk, withInkHalo, trs, seal, inkLast, farAway, thinOut, LINE_GONE } from "./geo.js";
import { Streamer } from "./stream.js";
import { meter, type Held } from "./meter.js";
import { HOTS } from "../sim/hot.js";
import { procLoot, procMarks, hoistCar, hoistArms, toolChest } from "./proc.js";
import { FLAG } from "../net/codec.js";
import { YARD, PLACED, LOOT_SPAWNS, MAP } from "../sim/scene.js";
import { findKinds } from "../sim/finds.js"; import { Rummage } from "./rummage.js";
import { toWorld } from "../sim/shops.js";
import { viewFan } from "../sim/shopcheck.js";
import { LOOT, DUCK, kindOf, mainMaterial, type Material } from "../sim/loot.js";
import { PLAYER_COLORS } from "../../../shared/src/constants.js";
// the asset workshop's models and grain sheet (assets/, look B "card"): used where they're built, not copied
import fortUrl from "../../../assets/viewer/public/models/options/card/fort.glb?url";
import grainUrl from "../../../assets/viewer/public/tex/grain.png?url";
// (docs/rebuild/asset-handoff.md) a model saved as models/loot/<id>.glb replaces that loot's grey box at the next build
const LOOT_MODELS = import.meta.glob("../../../assets/viewer/public/models/loot/*.glb", { query: "?url", import: "default", eager: true }) as Record<string, string>;

/** the outline's width (m): the workshop's look B has it on people and loot only */
const INK = 0.02, CAR_ROOM = 28;
const STAR_RGB = [new THREE.Color(0xffe02e), new THREE.Color(0xffffff)];
const MAX_BLOBS = 256, MAX_STARS = 64;
/** how many of one kind of loot a mesh starts with room for; it GROWS when a view needs more (RB22.4b: there was a
 *  fixed 12, and the thirteenth and later were silently not drawn, though they could still be taken) */
const LOOT_ROOM = 8, BOX_ROOM = 32;
/** An instanced loot mesh with room for `room` things. Given the one it replaces, it carries over what that one was showing. */
function lootMesh(geo: THREE.BufferGeometry, mat: THREE.Material, room: number, name: string, old?: THREE.InstancedMesh): THREE.InstancedMesh {
  const was = old ? { rare: geo.getAttribute("aRare"), fx: geo.getAttribute("aFx") } : null;
  if (old) { const next = new THREE.BufferGeometry(); // (the model itself is already on the graphics card and stays there: only the per-thing numbers are sent again, at the new size)
    for (const name of Object.keys(geo.attributes)) if (name !== "aRare" && name !== "aFx") { next.setAttribute(name, geo.getAttribute(name)); geo.deleteAttribute(name); }
    next.boundingBox = geo.boundingBox; next.boundingSphere = geo.boundingSphere; next.userData = geo.userData; geo.dispose(); geo = next; }
  const rare = new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4), fx = new THREE.InstancedBufferAttribute(new Float32Array(room), 1);
  if (was) { (rare.array as Float32Array).set(was.rare.array as Float32Array); (fx.array as Float32Array).set(was.fx.array as Float32Array); }
  geo.setAttribute("aRare", rare); geo.setAttribute("aFx", fx);
  const mesh = new THREE.InstancedMesh(geo, mat, room);
  mesh.frustumCulled = false; mesh.count = 0; mesh.name = name;
  if (old) {
    (mesh.instanceMatrix.array as Float32Array).set(old.instanceMatrix.array as Float32Array);
    if (old.instanceColor) { mesh.setColorAt(0, new THREE.Color(1, 1, 1)); (mesh.instanceColor!.array as Float32Array).set(old.instanceColor.array as Float32Array); }
    old.parent?.add(mesh); old.parent?.remove(old); old.dispose();
  }
  return mesh;
}
const PLACEHOLDER: Record<Material, number> = { wood: 0xb5793c, metal: 0x8d9aa6, electronics: 0x3f8fd0, rubber: 0x3a3a3e, luxury: 0xe2b21c, fabric: 0xf57394 };

export interface DrawPlayer { slot: number; x: number; y: number; z: number; yaw: number; pitch: number; speed: number; flags: number; held: number; me: boolean; connected: boolean; /** who they are, if not a player (shop staff) */ outfit?: Outfit; /** (a player) the gear they wear: sim/gear.ts bits */ gear?: number; pose?: Partial<Pose>; /** (RB43) how big they are (1 = everybody) */ scale?: number; /** an extra's own number, so it keeps the same bean from frame to frame */ key?: number }
/** (RB42) umbrellas */
const BROLLY = [0xc8351f, 0x23212b, 0x2b4fa8, 0xf2bd2c, 0x2f8f5a, 0x7a3f9a].map((c) => new THREE.Color(c));
const EUL = new THREE.Euler(), YELLOW = new THREE.Color(0xf2c02e);
/** how far off (m) a loose or shelved thing is still drawn */
export const LOOT_REACH = 55;
/** how many cardboard boxes can be drawn at once (the menu's props, a fort being built, the forts' overflow crates) */
const CRATES = 64;
/** (RB43) beyond this (m) a shop thing's outline is thinner than half a pixel at 1080p */
const LOOT_INK = 30;
/** ... and a car's wheels are the plain ones from here */
const WHEEL_FAR = 30;
/** (RB43) one prop of an oddity */
export interface OddDraw { name: string; x: number; y: number; z: number; yaw: number; rx?: number; rz?: number; s?: number | [number, number, number]; c?: number }
const ODD_MANY: Record<string, number> = { balloon: 40, pigeon: 24, wings: 24, strip: 24, pizza: 12, dog: 10, box: 12, boot: 8 };
export interface DrawItem { id: number; kind: number; x: number; y: number; z: number; yaw: number; hidden: boolean; inMyHands: boolean; /** (RB38.1) rocking from side to side as it is hauled along (radians) */ tilt?: number; /** (RB39.5) only for show (a hat in the air): it never has a coloured outline, which means "you can take this" */ prop?: boolean; /** (RB38.2) being hauled, by you or by somebody else */ by?: "me" | "them" }
/** `cam` is the old game's camera feel (feel.ts): the eye height, the view angle, the lean and the shake. */
export interface Eye { x: number; y: number; z: number; yaw: number; pitch: number; knocked: boolean; speed: number; cam?: CamFeel;
  /** for your gloves: sprinting, belly-sliding, winding up a throw (0..1; -1 = not) */
  sprint?: boolean; sliding?: boolean; charge?: number; /** ... and it's a punch, not a throw */ fist?: boolean;
  /** (RB31.3) ... off the ground and how fast up, which way you're steering, out of breath, hands on a handle or a wheel */
  air?: boolean; vy?: number; steer?: number; winded?: boolean; push?: boolean; /** (RB35.1) something solid this close in front (0 none .. 1 touching) */ near?: number; /** the arms and the board keep still (a setting) */ still?: boolean }
/** the hands were modelled for a 76 degree (vertical) view: at any other angle they are scaled to sit where they did */
const HANDS_TAN = Math.tan((76 / 2) * Math.PI / 180);
export interface Perf { /** (RB41) what the watchman has noted (render/watch.ts) */ seen?: { why: string; at: number; times: number; note: string }[]; fps: number; p50: number; p99: number; draws: number; meshes: number; triangles: number; geometries: number; textures: number; programs: number; heapMB: number; textureMB: number; held: Held; insides: number; insideMB: number; streamMs: number; yardTris: number; charTris: number; assetLoadMs: number; buildMs: number; lootModels: number;
  /** (RB26.1) drawn on top of the above for the moving shadows each frame; and the last redraw of the city's own (not every frame) */
  shadowDraws: number; shadowTriangles: number; cityShadow: { cityDraws: number; cityTriangles: number; cityTimes: number } }

async function loadGeometry(loader: GLTFLoader, url: string): Promise<THREE.BufferGeometry> {
  const gltf = await loader.loadAsync(url);
  let geo: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && !geo) geo = (o as THREE.Mesh).geometry; });
  if (!geo) throw new Error("no mesh in " + url);
  return geo;
}

/** (RB22.3) each rarity's look: [the halo's width (m), the rim's strength, the shimmer (0 none, 1 a little, 2 plenty)]; it fades out between these distances (m) */
const RARE_LOOK: [number, number, number][] = [[0.009, 0.16, 0], [0.013, 0.26, 0], [0.019, 0.4, 0], [0.026, 0.52, 1], [0.036, 0.7, 2]];
const RARE_FADE: [number, number] = [11, 24];
const RARE_RGB = RARITY.map((r) => { const c = new THREE.Color(r.colour); return [c.r, c.g, c.b]; });
/** (RB22.1) beyond BEAN_FAR metres a bean wears its low-detail mesh; it gets the full one back inside BEAN_NEAR */
const BEAN_FAR = 24, BEAN_NEAR = 21, /** (RB28) and from here on, no outline */ BEAN_SPECK = 60;
/** a one-dot picture */
const blank = () => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; };
/** metres from your eyes at which your own body comes into view */
const OWN_HEAD = 1.4, /** somebody else's, with its outline (m) */ IN_FACE = 0.68;
export class View {
  readonly renderer: THREE.WebGLRenderer;
  claw?: ReturnType<typeof buildClaw>;
  /** (RB28) the TNN clock tower, and what is on its four screens */
  tower?: Tower; tnn?: TnnScreen; pigeons?: Pigeons;
  readonly scene = new THREE.Scene();
  /** (RB13) boards whose words change during a match (the police station's MOST WANTED): a painted card each */
  private boards = new Map<string, { mesh: THREE.Mesh; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; text: string }>();
  /** put a painted card away (`board` with the same id brings it back) */
  hideBoard(id: string) { const b = this.boards.get(id); if (b) b.mesh.visible = false; }
  board(id: string, x: number, y: number, z: number, yaw: number, w: number, h: number, title: string, lines: string[], /** (RB37) a painted plate instead of paper: its board, its lettering, one line filling it */ plate?: { board: string; ink: string }) {
    let b = this.boards.get(id);
    if (!b) {
      const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round((512 * h) / w);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
      mesh.position.set(x, y, rz(z)); mesh.rotation.y = ryaw(yaw);
      this.scene.add(mesh);
      b = { mesh, ctx: cv.getContext("2d")!, tex, text: "" };
      this.boards.set(id, b);
    }
    b.mesh.visible = true;
    const text = title + "|" + lines.join("|");
    if (text === b.text) return;
    b.text = text;
    const g = b.ctx, W = g.canvas.width, H = g.canvas.height;
    if (plate) { g.fillStyle = plate.board; g.fillRect(0, 0, W, H); g.strokeStyle = plate.ink; g.lineWidth = H * 0.05; g.strokeRect(H * 0.09, H * 0.09, W - H * 0.18, H - H * 0.18); g.fillStyle = plate.ink; g.textAlign = "center"; g.textBaseline = "middle"; let px = H * 0.56; g.font = `${px}px "Bungee", "Arial Black", sans-serif`; const wide = g.measureText(title).width; if (wide > W - H * 0.5) { px *= (W - H * 0.5) / wide; g.font = `${px}px "Bungee", "Arial Black", sans-serif`; } g.fillText(title, W / 2, H * 0.54); b.tex.needsUpdate = true; return; }
    g.fillStyle = "#f1e2b6"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#c8351f"; g.fillRect(0, 0, W, 54);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#f7f2e6"; g.font = '36px "Bungee", "Arial Black", sans-serif'; g.fillText(title, W / 2, 29);
    g.fillStyle = "#1b1420"; g.font = `${lines.length > 2 ? 30 : 36}px "Bungee", "Arial Black", sans-serif`;
    const step = (H - 64) / Math.max(1, lines.length);
    lines.forEach((l, i) => g.fillText(l, W / 2, 62 + step * (i + 0.5), W - 24));
    b.tex.needsUpdate = true;
  }
  readonly camera = new THREE.PerspectiveCamera(76, 1, 0.08, 800);
  night = false;
  /** (tests only, `?draw=0`) work everything out and draw nothing: what is left is the game and the network, without this machine's slow drawing */
  blind = false;
  /** 0 = first person .. 1 = the pratfall cam (third person) */
  pratfall = 0;
  /** how far the camera is from your own eyes. Nearer than OWN_HEAD it would be inside your head: your body isn't drawn (it was a third of a second of black after every knock-down). RB33.1 */
  private away = 0;
  cameraBlocked?: (x:number,y:number,z:number,tx:number,ty:number,tz:number)=>boolean;
  private readonly camStart = new THREE.Vector3();
  private readonly camRotation = new THREE.Quaternion();
  private impactTime = 0;
  impactCam() { this.impactTime = .42; }
  private readonly propParts = ALL_PARTS.filter(p => p.smash);
  private propMesh?: THREE.Mesh;
  private lastProps?: ReadonlySet<number>;
  private removed = new Set<number>();
  // One additional draw for the whole green. Rebuild only on a change of state.
  updateProps(ids:ReadonlySet<number>, onBreak?:(b:Part)=>void) {
    if (!this.propParts.length || (this.propMesh && ids.size === this.removed.size && (ids === this.lastProps || [...ids].every(id => this.removed.has(id))))) return;
    this.lastProps = ids;
    const intact = this.propParts.filter(p => !ids.has(p.smash!));
    if (this.propMesh) {
      for (const b of this.propParts) if (b.solid && ids.has(b.smash!) && !this.removed.has(b.smash!)) onBreak?.(b);
      this.scene.remove(this.propMesh); this.propMesh.geometry.dispose();
    }
    this.removed = new Set(ids);
    const built = buildLoose(intact,this.signRect); // (small, and remade when something is smashed: not sealed)
    built.signs.dispose();
    this.propMesh = new THREE.Mesh(built.geo,this.look.material()); this.propMesh.layers.enable(CAST_CITY); this.sun.changed();
    this.propMesh.visible = !!intact.length;
    this.scene.add(this.propMesh);
  }
  private look!: Look;
  private sky!: THREE.Mesh;
  private pools!: THREE.Mesh;
  private cones!: THREE.Mesh;
  /** the shops' roofs and upper floors (hidden for the top-down plan pictures) */
  private bowling?: THREE.Mesh;
  private roofs!: THREE.Group;
  private chars = new Map<number, Bean>();
  /** your own hands, in view */
  private hands!: Hands;
  /** (RB31.3) the folder or the map in your hands, and what the game wants up now */
  readonly heldUp = new HeldUp(); want: Prop = "none"; /** the arms, for tests */ get arms() { return this.hands; }
  proximity = 0;
  private map = new THREE.Group();
  private meSlot = -1;
  /** impact stars: little bits that fly out of a punch, a bonk or a thrown thing landing (one instanced draw) */
  private stars!: THREE.InstancedMesh;
  private bits: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; size: number; c: THREE.Color }[] = [];
  /** one instanced mesh per kind of loot (its model if the workshop has made one, else the grey box), and how many are drawn this frame */
  /** one instanced mesh a kind of loot, made the first time one is DRAWN (null = not made yet, or it has no model and is a box) */
  private loot: ({ mesh: THREE.InstancedMesh; n: number; halo?: boolean; near?: number } | null)[] = [];
  /** each kind's model, waiting to be given its outline and made a mesh (`false` = it has none: a box) */
  private lootSrc: ((() => THREE.BufferGeometry) | false)[] = [];
  private lootMat!: THREE.Material;
  private boxRoom = BOX_ROOM;
  /** every grey-box placeholder, whatever its kind: one draw */
  private readonly clip = new THREE.Frustum();
  private readonly projectionView = new THREE.Matrix4();
  private readonly itemBounds = new THREE.Sphere();
  private boxes!: THREE.InstancedMesh;
  private boxColour: THREE.Color[] = [];
  /** how far below the map's level the ground is drawn at a spot (the city's roads sit lower than its pavements); your own eye follows it smoothly */
  ground: (x: number, z: number) => number = () => 0;
  private eyeDrop = 0;
  private cars: THREE.InstancedMesh[] = [];
  private carColour = [0xcf4a3a, 0x2f86bf, 0xf2bd2c, 0x4a9a4e, 0xefe6d0, 0x8466bd].map((c) => new THREE.Color(c));
  /** The traffic this frame (sim/cars.ts): only the cars near enough to see are drawn. */
  /** (RB41) every car's wheels, and the brake lights of the ones that are stopping. `roll`: how far round each car's wheels have gone, and the way its front ones point: worked out from where it has been drawn, so it is right whatever moves it */
  /** (RB42) THE SKY: what `sky` says (sim/wet.ts), put over the hour just set. And the part of town with no power (-1: none), which goes with a flicker and comes back with one */
  private rain!: Rain; rainLevel = 2; private cutAt = -1; private cutK = 0; wetness = { rain: 0, cloud: 0, wet: 0 };
  setWeather(sky: { rain: number; cloud: number; wet: number }, cut: number, dt: number, seconds: number) {
    const u = this.look.uniforms, w = this.wetness; w.rain = sky.rain; w.cloud = sky.cloud; w.wet = sky.wet; u.uWet.value.set(sky.wet, sky.rain, this.rainLevel >= 2 ? 1 : 0); if (this.sunlit) this.look.overcast(this.scene, sky.cloud, sky.rain);
    if (cut >= 0) { this.cutAt = cut; this.cutK = Math.min(1, this.cutK + dt * 1.1); } else this.cutK = Math.max(0, this.cutK - dt * 1.1); const flick = this.cutK > 0 && this.cutK < 1 ? (Math.sin(seconds * 47) + Math.sin(seconds * 31) > 0.2 ? 1 : this.cutK * 0.4) : this.cutK; u.uCut.value.set(this.cutAt, flick);
    this.rain.level = this.rainLevel; this.rain.step(seconds, sky.rain, this.camera.position, u.uNight.value);
  }
  /** (RB42) what trouble looks like: a lorry (which kind), a fountain, a banner over a door. Made the first time they are wanted, hidden the rest of the time */
  private lorries: Partial<Record<"dodgy" | "moving", THREE.Mesh>> = {}; private geyser: THREE.Mesh | null = null; private banner: THREE.Mesh | null = null; private brollies: THREE.InstancedMesh[] | null = null;
  drawTrouble(l: { lorry: { kind: "dodgy" | "moving"; x: number; z: number; yaw: number; age: number } | null; burst: { x: number; z: number } | null; banner: { x: number; z: number; yaw: number } | null }, seconds: number) {
    const add = (g: THREE.BufferGeometry, name: string) => { const m = new THREE.Mesh(g, this.look.material()); m.name = name; m.castShadow = false; m.layers.enable(CAST_MOVING); this.scene.add(m); return m; };
    for (const k of ["dodgy", "moving"] as const) { const on = l.lorry?.kind === k ? l.lorry : null; let m = this.lorries[k]; if (on && !m) m = this.lorries[k] = add(lorryModel(k), "lorry:" + k); if (!m) continue; m.visible = !!on && Math.hypot(on.x - this.camera.position.x, rz(on.z) - this.camera.position.z) < 110; if (on) { const s = Math.min(1, on.age / 0.35), b = on.age < 3 ? Math.abs(Math.sin(on.age * 9)) * 0.05 : 0; m.position.set(on.x, this.ground(on.x, on.z) + b, rz(on.z)); m.rotation.set(0, ryaw(on.yaw), on.age < 3 ? Math.sin(on.age * 14) * 0.02 : 0); m.scale.setScalar(0.4 + 0.6 * s); } }
    if (l.burst && !this.geyser) this.geyser = add(geyserModel(), "burst main"); if (this.geyser) { this.geyser.visible = !!l.burst; if (l.burst) { const w = 1 + Math.sin(seconds * 9) * 0.07 + Math.sin(seconds * 23) * 0.04; this.geyser.position.set(l.burst.x, this.ground(l.burst.x, l.burst.z), rz(l.burst.z)); this.geyser.scale.set(1 / w, w, 1 / w); this.geyser.rotation.y = seconds * 1.7; if (Math.random() < 0.3) this.burst(l.burst.x, 2.2, l.burst.z, 3, 0x9fd8ee, 0.8); } }
    if (l.banner && !this.banner) { const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 192; const g = cv.getContext("2d")!; g.fillStyle = "#c8261e"; g.fillRect(0, 0, 1024, 192); g.strokeStyle = "#ffd62e"; g.lineWidth = 14; g.strokeRect(14, 14, 996, 164); g.fillStyle = "#ffe9a8"; g.font = '84px Bungee, Impact, "Arial Black", sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("EVERYTHING MUST GO", 512, 102, 950); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; this.banner = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.82, 8, 1), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); this.banner.name = "banner"; this.scene.add(this.banner); }
    if (this.banner) { this.banner.visible = !!l.banner; if (l.banner) { this.banner.position.set(l.banner.x + Math.sin(l.banner.yaw) * 0.55, 3.05 + Math.sin(seconds * 2.1) * 0.03, rz(l.banner.z + Math.cos(l.banner.yaw) * 0.55)); this.banner.rotation.set(0, ryaw(l.banner.yaw), Math.sin(seconds * 1.7) * 0.02); const p = this.banner.geometry.getAttribute("position") as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 1.6 + seconds * 3.4) * 0.07); p.needsUpdate = true; const n = 1 - 0.45 * this.look.uniforms.uNight.value; (this.banner.material as THREE.MeshBasicMaterial).color.setScalar(n); } }
  }
  /** (RB43) what the oddities carry (render/oddprops.ts): one draw for each kind in sight. `rx`, `rz`: tipped forwards, rolled; `s` = its size each way; `c` = the colour of its painted parts */
  private odds = new Map<string, THREE.InstancedMesh>(); private readonly oddCol = new THREE.Color();
  /** (RB43) could somebody stood there be seen from here: in front of you, and no building in the way? */
  canSee(x: number, z: number): boolean { const b = this.thing; b.center.set(x, 1, rz(z)); return this.clip.intersectsSphere(b) && this.seen(x, rz(z)); }
  drawOdd(list: readonly OddDraw[]) {
    for (const m of this.odds.values()) m.count = 0;
    for (const p of list) { if (!this.seen(p.x, rz(p.z))) continue; let m = this.odds.get(p.name); if (!m) { m = new THREE.InstancedMesh(oddProp(p.name), this.look.material(), ODD_MANY[p.name] ?? 8); m.name = "odd " + p.name; m.frustumCulled = false; m.setColorAt(0, this.oddCol.setHex(0xffffff)); m.count = 0; this.odds.set(p.name, m); this.scene.add(m); } if (m.count >= m.instanceMatrix.count) continue;
      const s = p.s; m.setMatrixAt(m.count, this.m4.compose(this.v3.set(p.x, p.y + (p.y < 2.5 ? this.ground(p.x, p.z) : 0), rz(p.z)), this.qa.setFromEuler(EUL.set(p.rx ?? 0, ryaw(p.yaw), p.rz ?? 0, "YXZ")), s === undefined ? this.s3.set(1, 1, 1) : typeof s === "number" ? this.s3.set(s, s, s) : this.s3.set(s[0], s[1], s[2]))); m.setColorAt(m.count++, this.oddCol.setHex(p.c ?? 0xffffff)); }
    for (const m of this.odds.values()) { m.visible = m.count > 0; if (!m.visible) continue; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  /** make one that hasn't been wanted yet (false: they are all made): called now and then, so that none of them is made in the middle of anything */
  oddReady(): boolean { const n = ODD_PROPS.find((k) => !this.odds.has(k)); if (!n) return false; this.drawOdd([{ name: n, x: this.camera.position.x, y: -50, z: -this.camera.position.z, yaw: 0 }]); return true; }
  /** umbrellas, at these hands (the right one, held up): sim coordinates, and whose */
  drawBrollies(at: readonly { x: number; y: number; z: number; yaw: number; hue: number; step?: number }[]) {
    if (!this.brollies) { if (!at.length) return; this.brollies = [0, 1, 2].map((p) => { const m = new THREE.InstancedMesh(brollyModel(p), this.look.material(), 12); m.name = "umbrellas"; m.frustumCulled = false; for (let i = 0; i < 12; i++) m.setColorAt(i, BROLLY[i % BROLLY.length]); this.scene.add(m); return m; }); }
    // (RB43) whose: most are ordinary; one in seven is far too small and one in seven would do for a family; one has seen better days and hangs to one side; they all bob as their owner walks
    for (const m of this.brollies) m.count = 0; for (const b of at) { const m = this.brollies[[0, 1, 0, 2, 1, 0, 2][b.hue % 7]]; if (m.count >= 12) continue; const size = b.hue % 7 === 5 ? 0.56 : b.hue % 7 === 3 ? 1.34 : 1, bent = b.hue % 11 === 4 ? 0.34 : 0, bob = Math.sin(b.step ?? 0) * 0.05;
      m.setMatrixAt(m.count, this.m4.compose(this.v3.set(b.x, b.y + this.ground(b.x, b.z), rz(b.z)), this.qa.setFromEuler(EUL.set(bob, ryaw(b.yaw), bent + bob * 0.6, "YXZ")), this.s3.set(size, 0.5 + size * 0.5, size))); m.setColorAt(m.count++, size > 1.2 ? YELLOW : BROLLY[b.hue % BROLLY.length]); }
    for (const m of this.brollies) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  /** (RB41) looks out for a world that has gone missing */ readonly watch = new Watchman(); private wheels!: THREE.InstancedMesh; private farWheels!: THREE.InstancedMesh; private brakes!: THREE.InstancedMesh; private readonly roll = new Map<string, { x: number; z: number; yaw: number; a: number; st: number }>(); private readonly qa = new THREE.Quaternion(); private readonly qb = new THREE.Quaternion(); private readonly mb = new THREE.Matrix4(); private readonly vb = new THREE.Vector3(); 
  private underneath(key: string, kind: number, car: { x: number; z: number; yaw: number; brake?: boolean }, still = false) {
    const R = RUNNING[kind], cp = this.camera.position, W = (car.x - cp.x) ** 2 + (rz(car.z) - cp.z) ** 2 > WHEEL_FAR * WHEEL_FAR ? this.farWheels : this.wheels, r = this.roll.get(key) ?? { x: car.x, z: car.z, yaw: car.yaw, a: 0, st: 0 }; this.roll.set(key, r); if (!R || W.count + 4 > 160) return;
    if (!still) { const dx = car.x - r.x, dz = car.z - r.z, d = Math.min(1.5, Math.hypot(dx, dz)), dy = Math.atan2(Math.sin(car.yaw - r.yaw), Math.cos(car.yaw - r.yaw)); if (d > 0.002) { r.a = (r.a + d / R.r) % (Math.PI * 2); r.st += (Math.max(-0.55, Math.min(0.55, Math.atan((dy / d) * (R.f - R.b)))) - r.st) * 0.25; } r.x = car.x; r.z = car.z; r.yaw = car.yaw; }
    for (const z of [R.f, R.b]) for (const s of [1, -1]) { this.qa.setFromAxisAngle(this.up, (z > 0 ? -r.st : 0) + (s > 0 ? 0 : Math.PI)); this.qb.setFromAxisAngle(this.vb.set(1, 0, 0), s > 0 ? r.a : -r.a); W.setMatrixAt(W.count++, this.mb.compose(this.vb.set(s * 0.85, R.r, z), this.qa.multiply(this.qb), this.s3.set(1, R.r / 0.4, R.r / 0.4)).premultiply(this.m4)); }
    if (car.brake && this.brakes.count < 60) for (const s of [1, -1]) this.brakes.setMatrixAt(this.brakes.count++, this.mb.makeTranslation(s * 0.72, R.y, R.z - 0.01).premultiply(this.m4));
  }
  private wheelsDone() { for (const m of [this.wheels, this.farWheels, this.brakes]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } }
  drawCars(list: { brake?: boolean; x: number; z: number; yaw: number; colour: number; kind?: number }[]) {
    const c = this.camera.position;
    for (const m of this.cars) m.count = 0; this.wheels.count = this.farWheels.count = this.brakes.count = 0; let nth = 0;
    for (const some of SQUARE ? [list, PARKED] : [list]) for (const car of some) { nth++; // (RB28: and the ones parked round the square)
      const m = this.cars[car.kind ?? 0];
      if (!m || m.count >= CAR_ROOM || (c.y < 45 && Math.hypot(car.x - c.x, rz(car.z) - c.z) > 150)) continue;
      m.setColorAt(m.count, this.carColour[car.colour % this.carColour.length]);
      m.setMatrixAt(m.count++, this.m4.compose(this.v3.set(car.x, this.ground(car.x, car.z), rz(car.z)), this.q.setFromAxisAngle(this.up, ryaw(car.yaw)), this.s3.set(1, 1, 1))); this.underneath(`${some === list ? "c" : "p"}${nth}`, car.kind ?? 0, car as { x: number; z: number; yaw: number; brake?: boolean }, some !== list);
    }
    this.wheelsDone();
    for (const m of this.cars) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  /** (RB28) only the cars you could see, or whose shadow you could: called once the frame's camera is settled */
  private readonly ball = new THREE.Sphere(new THREE.Vector3(), 9); private readonly thing = new THREE.Sphere(new THREE.Vector3(), 2.6);
  /** (RB29.2) a whole shop that draws itself: [could any of it be seen from here, could its inside?] */
  shopSeen(id: string): [boolean, boolean] {
    const S = this.sight, i = PLACED.findIndex((s) => s.plan.id === id); if (!S || i < 0 || !this.roofs.visible) return [true, true];
    const p = PLACED[i], [ax, az] = toWorld(p, 0, 0), [bx, bz] = toWorld(p, p.plan.W, p.plan.D), x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = rz(Math.max(az, bz)), z1 = rz(Math.min(az, bz)); this.plot.min.set(x0 - 1.5, 0, z0 - 1.5); this.plot.max.set(x1 + 1.5, 12, z1 + 1.5);
    const on = S.box(this.plot); return [on, on && S.into(i, x0, x1, z0, z1)];
  }
  /** (RB29.2) what the buildings hide from here (null: the old yard) */
  sight: Sight | null = null;
  private cardboard?: THREE.InstancedMesh; private street!: Batch; private roofing!: Batch; private fronts: Batch | null = null; private readonly plot = new THREE.Box3();
  /** something that moves: near enough for its shadow to matter, or in sight */
  private seen(x: number, z: number) { const c = this.camera.position; return !this.sight || !this.roofs.visible || this.sight.peek(x, z) && ((x - c.x) ** 2 + (z - c.z) ** 2 < 36 * 36 || this.sight.spot(x, z)); }
  private readonly parkView = { intersectsSphere: (s: THREE.Sphere) => this.clip.intersectsSphere(s) && (!this.sight || this.sight.spot(s.center.x, s.center.z)) };
  private cullCars() {
    for (const m of this.cars) { let k = 0; const a = m.instanceMatrix.array as Float32Array, col = m.instanceColor?.array as Float32Array | undefined;
      for (let i = 0; i < m.count; i++) { this.ball.center.set(a[i * 16 + 12], 1, a[i * 16 + 14]); if (!this.clip.intersectsSphere(this.ball) || !this.seen(this.ball.center.x, this.ball.center.z)) continue; if (k !== i) { a.copyWithin(k * 16, i * 16, i * 16 + 16); col?.copyWithin(k * 3, i * 3, i * 3 + 3); } k++; }
      m.count = k; m.visible = k > 0; }
  }
  /** the police cars (RB16): the same car three times over: lights off, the red lit, the blue lit */
  private police: THREE.InstancedMesh[] = [];
  /** `lights`: 0 off, 1 flashing. One draw for each state in view. */
  drawPolice(list: { x: number; z: number; yaw: number; lights: boolean }[], now: number) {
    for (const m of this.police) m.count = 0;
    let nth = 0; const flash = 1 + (Math.floor(now / 170) & 1);
    for (const car of list) {
      const m = this.police[car.lights ? flash : 0];
      if (!m || m.count >= 4) continue;
      if (car.lights) this.flashes.push({ x: car.x, y: 2.6, z: rz(car.z), r: 15, c: flash === 1 ? [2.2, 0.25, 0.25] : [0.25, 0.5, 2.4] }); // (RB26.1: they light the street)
      m.setMatrixAt(m.count++, this.m4.compose(this.v3.set(car.x, this.ground(car.x, car.z), rz(car.z)), this.q.setFromAxisAngle(this.up, ryaw(car.yaw)), this.s3.set(1, 1, 1))); this.underneath("b" + nth++, POLICE_KIND, car);
    }
    this.wheelsDone();
    for (const m of this.police) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
  }
  /** a taser's aim: thin crackling lines from each aiming cop to whoever he's aiming at (sim coordinates) */
  private beams!: THREE.InstancedMesh;
  drawBeams(list: number[][], now: number) {
    const m = this.beams;
    m.count = 0;
    for (const [x0, y0, z0, x1, y1, z1] of list) {
      if (m.count >= 4) break;
      const ax = x0, az = rz(z0), bx = x1, bz = rz(z1), dx = bx - ax, dy = y1 - y0, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1;
      this.q.setFromUnitVectors(this.v3.set(0, 0, 1), this.s3.set(dx / l, dy / l, dz / l));
      const w = 0.6 + 0.4 * Math.sin(now * 0.06 + m.count);
      m.setMatrixAt(m.count++, this.m4.compose(this.v3.set((ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2), this.q, this.s3.set(w, w, l)));
    }
    m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true;
  }
  /** the cars on the mechanic's hoists (RB19) and the hoists' carriages: one draw each, moved as the cars go up and down */
  private hoistCars: THREE.InstancedMesh | null = null;
  private hoistLifts: THREE.InstancedMesh | null = null;
  private tint = new THREE.Color();
  drawHoists(list: { x: number; y: number; z: number; yaw: number; colour: number }[]) {
    const cars = this.hoistCars, lifts = this.hoistLifts;
    if (!cars || !lifts) return;
    const c = this.camera.position;
    let n = 0;
    for (const h of list) {
      if (n >= 6 || Math.hypot(h.x - c.x, rz(h.z) - c.z) > 90) continue;
      this.q.setFromAxisAngle(this.up, ryaw(h.yaw));
      cars.setColorAt(n, this.tint.setHex(h.colour));
      cars.setMatrixAt(n, this.m4.compose(this.v3.set(h.x, h.y, rz(h.z)), this.q, this.s3.set(1, 1, 1)));
      lifts.setMatrixAt(n++, this.m4.compose(this.v3.set(h.x, h.y, rz(h.z)), this.q, this.s3.set(1, 1, 1)));
    }
    cars.count = lifts.count = n; cars.visible = lifts.visible = n > 0;
    cars.instanceMatrix.needsUpdate = lifts.instanceMatrix.needsUpdate = true; if (cars.instanceColor) cars.instanceColor.needsUpdate = true;
  }
  /** RIVET HARDWARE's forklift (RB18): one mesh, moved each frame; hidden when you are far from the yard */
  private fork: THREE.Mesh | null = null;
  drawForklift(at: { x: number; z: number; yaw: number; y?: number } | null) {
    const m = this.fork;
    if (!m) return;
    const c = this.camera.position;
    m.visible = !!at && Math.hypot(at.x - c.x, rz(at.z) - c.z) < 90;
    if (at && m.visible) { m.position.set(at.x, this.ground(at.x, at.z) + (at.y ?? 0), rz(at.z)); m.rotation.y = ryaw(at.yaw); }
  }
  /** (RB38) the bins, dumpsters, boxes, crates and vending machines */
  rummage: Rummage | null = null;
  drawFinds(dt: number, now: number, open: readonly boolean[], rev: string, clear?: (x: number, y: number, z: number) => boolean) { this.rummage?.update(dt, now, this.camera.position, open, (x, z) => this.seen(x, z), rev); this.rummage?.glint(now, this.camera.position, open, (x, z) => this.canSee(x, z), clear); }
  private crates!: THREE.InstancedMesh;
  /** (A3) the menu's cardboard boxes: one draw for up to sixteen. `roll` tumbles one about its own axis. */
  private party?: PartyProps;
  /** (RB30) the FILTHY RICH celebration's props, on and round the winner (null: put away) */
  partyAt(on: { sc: Scene; t: number; x: number; y: number; z: number; yaw: number; slot: number } | null) {
    if (!on) { this.party?.hide(); return; }
    this.party ??= new PartyProps(this.scene, this.look);
    this.party.show(on.sc, on.t, new THREE.Vector3(on.x, on.y, rz(on.z)), Math.PI - on.yaw, this.chars.get(on.slot)?.head ?? null);
  }
  drawCrates(list: { x: number; y: number; z: number; yaw: number; roll?: number }[]) {
    const m = this.crates;
    m.count = 0;
    for (const t of list) {
      if (m.count >= CRATES) break;
      this.q.setFromAxisAngle(this.up, ryaw(t.yaw));
      if (t.roll) this.q.multiply(this.qRoll.setFromAxisAngle(this.v3.set(1, 0, 0), t.roll));
      m.setMatrixAt(m.count++, this.m4.compose(this.v3.set(t.x, this.ground(t.x, t.z) + t.y, rz(t.z)), this.q, this.s3.set(1, 1, 1)));
    }
    m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true;
  }
  private carts!: THREE.InstancedMesh;
  private qRoll = new THREE.Quaternion();
  /** The shopping trolleys (RB15): one draw for all of them. `tipped` = on its side. */
  private chest: THREE.Mesh | null = null;
  drawTrolleys(list: { x: number; y: number; z: number; yaw: number; tipped: boolean; chest?: boolean }[]) {
    const m = this.carts;
    m.count = 0;
    if (this.chest) this.chest.visible = false;
    for (const t of list) {
      if (t.chest && this.chest) { // (RB19) the mechanic's roller tool chest
        const c = this.camera.position;
        this.chest.visible = Math.hypot(t.x - c.x, rz(t.z) - c.z) < 110;
        this.q.setFromAxisAngle(this.up, ryaw(t.yaw)); if (t.tipped) this.q.multiply(this.qRoll.setFromAxisAngle(this.v3.set(0, 0, 1), Math.PI / 2));
        this.chest.position.set(t.x, this.ground(t.x, t.z) + t.y + (t.tipped ? 0.34 : 0), rz(t.z)); this.chest.quaternion.copy(this.q);
        continue;
      }
      if (m.count >= 4) break;
      this.q.setFromAxisAngle(this.up, ryaw(t.yaw));
      if (t.tipped) this.q.multiply(this.qRoll.setFromAxisAngle(this.v3.set(0, 0, 1), Math.PI / 2));
      m.setMatrixAt(m.count++, this.m4.compose(this.v3.set(t.x, this.ground(t.x, t.z) + t.y + (t.tipped ? 0.32 : 0), rz(t.z)), this.q, this.s3.set(1, 1, 1)));
    }
    m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true;
  }

  failedModels = 0;
  private lootModels = 0;
  private blobs!: THREE.InstancedMesh;
  private frames: number[] = [];
  private yardTris = 0;
  private buildMs = 0;
  private loadMs = 0;
  private textureBytes = 0;
  private bob = 0;
  private eyeH = 1.55;
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v3 = new THREE.Vector3();
  private s3 = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);

  private constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.held = meter(this.renderer.getContext() as WebGL2RenderingContext);
    canvas.addEventListener("webglcontextrestored", () => this.restore());
    lostCard(canvas);
  }

  /** (RB27.1) the shops' insides, loaded as you come near; and what the graphics card is holding */
  /** (RB31.2) how far a big thing in your hands has swung behind your turn */
  private readonly swing = { at: 0, yaw: 0, a: 0, v: 0 };
  stream!: Streamer; readonly held: Held;
  /** the camera is only touring (the menu): never stop the picture to finish loading something */
  touring = false;
  private streaming = true;
  /** how to make each sealed mesh again, if the graphics card is lost: [the one in use, a new one like it] */
  private remakes: (() => [THREE.BufferGeometry, THREE.BufferGeometry][])[] = [];
  private restore() {
    this.stream.clear(); for (const p of Picture.all) p.drop();
    const swap = ([old, fresh]: [THREE.BufferGeometry, THREE.BufferGeometry]) => { seal(fresh); for (const k of Object.keys(fresh.attributes)) old.setAttribute(k, fresh.getAttribute(k)); };
    for (const f of this.remakes) f().forEach(swap);
    this.loot.forEach((l, kind) => { const src = this.lootSrc[kind]; if (l && src) swap([l.mesh.geometry, src()]); });
    this.fortShown.forEach((level, slot) => { if (level) { this.fortShown[slot] = 0; this.setFort(slot, level, this.snareShown[slot]); } });
    this.raiseTower(); remakeBeans(); this.repaintSigns(); this.sun.changed();
  }
  /** (RB28) put the clock tower, the park's furniture and the pigeons up: at load, and again if the graphics card was lost */
  /** (RB43.3) the confetti cannons on the merchants' roof */ cannons: Cannons | null = null;
  private raiseTower() {
    if (!this.tnn) return; for (const o of [this.tower?.root, this.pigeons?.mesh, this.cannons?.root]) o?.removeFromParent();
    this.tower = new Tower(this.look, this.tnn.texture); this.pigeons = new Pigeons(this.look.material()); this.cannons = new Cannons(this.look.material()); this.scene.add(this.tower.root, this.pigeons.mesh, this.cannons.root); for (const m of this.tower.cast) m.layers.enable(CAST_CITY); this.tnn.texture.needsUpdate = true;
  }
  private repaintSigns = () => {};
  /** (RB43.1) hand finished meshes to the graphics card now (drawn once into a picture nobody sees), so that their numbers can be let go of */
  private sendNow(list: THREE.BufferGeometry[]) {
    const r = this.renderer, tiny = new THREE.WebGLRenderTarget(4, 4), paint = new THREE.MeshBasicMaterial(), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), was = r.getRenderTarget(); r.setRenderTarget(tiny);
    for (const g of list) { const m = new THREE.Mesh(g, paint); m.frustumCulled = false; scene.add(m); r.render(scene, cam); scene.remove(m); }
    r.setRenderTarget(was); tiny.dispose(); paint.dispose();
  }
  static async create(canvas: HTMLCanvasElement, night: boolean, streaming = true): Promise<View> {
    const v = new View(canvas); v.streaming = streaming;
    const t0 = performance.now();
    const loader = new GLTFLoader();
    const modelUrl = new Map<string, string>();
    for (const [file, url] of Object.entries(LOOT_MODELS)) modelUrl.set(file.split("/").pop()!.replace(".glb", ""), url);
    const used = new Set<number>([kindOf(DUCK), kindOf("confiscated_gear"), ...(MAP === "city" ? [...TRICKS.map((t) => kindOf(t.loot)), ...HOTS.map((h) => kindOf(h.id)), ...(YARD.finds ? findKinds() : [])] : []), ...LOOT_SPAWNS.map((l) => l.kind), ...(MAP === "city" || LOOT_SPAWNS.some((l) => l.dept) ? rollable(LOOT_SPAWNS) : [])]); // only what this map stocks is downloaded
    const wanted = LOOT.map((k, i) => (used.has(i) ? modelUrl.get(k.id) : undefined));
    const [fort, grain, ...models] = await Promise.all([
      loadGeometry(loader, fortUrl), new THREE.TextureLoader().loadAsync(grainUrl),
      ...wanted.map((u) => (u ? loadGeometry(loader, u).catch(() => {v.failedModels++;return null}) : Promise.resolve(null))),
    ]);
    v.loadMs = performance.now() - t0;
    const t1 = performance.now();

    // ---- the signs: every painted word in the map, on one sheet
    // (RB23.1: and the words on every level of a fort, which are not in the map until the fort is built)
    const fortWords: Part[] = MAP === "city" && YARD.forts[0] ? Array.from({ length: FORT_MAX }, (_, i) => fortParts(i + 1, 0, YARD.forts[0])).flat().concat(snareParts(15, 1, YARD.forts[0])) : [];
    const specs: SignSpec[] = [...ALL_PARTS, ...fortWords].filter((p) => p.shape === "sign").map((p) => ({ text: p.text ?? "", board: p.board ?? "#f1e2b6", ink: p.ink ?? "#2a2622", aspect: p.w / p.h }));
    const signs = paintSigns(specs);
    v.textureBytes = Math.round((grain.image.width * grain.image.height + 4096 * signs.height) * 4 * 1.33);
    v.repaintSigns = () => { const again = paintSigns(specs).texture; signs.texture.source = again.source; signs.texture.needsUpdate = true; };
    v.look = new Look(grain, signs.texture, v.sun); v.sun.setLevel(v.quality);
    v.signRect = (p) => signs.rects.get(signKey({ text: p.text ?? "", board: p.board ?? "#f1e2b6", ink: p.ink ?? "#2a2622" })) ?? [0, 0, 0.01, 0.01];
    // (RB29) the architect's sheet, only if anything on this map is made with it
    const drawn = ALL_PARTS.some((p) => p.shape === "art") ? (await document.fonts.load("32px Bungee").catch(() => []), archArt()) : null;
    if (drawn) { setArt((n) => drawn.at[n]); v.textureBytes += Math.round(2048 * 2560 * 4 * 1.33); }
    const yard = await yardBuilt(v.signRect, ALL_PARTS.filter(p => !p.smash));
    v.updateProps(new Set());
    // (RB29.2) the streets, the roofs and the painted fronts: one draw each (batch.ts). Shop windows' own meshes stay as they were
    // (RB44: each big block goes to the graphics card the moment it is laid, and its copy here is let go of before the next is begun. They used to be laid one after another and sent together: for a moment the finished city was in memory twice over, 90 MB of it, and that was the 436 MB peak)
    const lay = (y: typeof yard, each: (l: THREE.BufferGeometry[]) => void = () => {}) => { const loose = y.chunks.filter((_, i) => y.reach[i]); each([...loose, y.signs, y.far]); const one = (l: THREE.BufferGeometry[]) => { const q = layEnd(l); l.length = 0; each([q.geo]); return q; }, street = one(y.chunks.filter((_, i) => !y.reach[i])), roof = one(y.roof), art = y.art.length ? one(y.art) : null; return { loose, street, roof, art, list: [...loose, street.geo, y.signs, roof.geo, y.far, ...(art ? [art.geo] : [])] }; };
    v.yardTris = yard.chunks.reduce((n, g) => n + g.getAttribute("position").count / 3, 0);
    const laid = lay(yard, (l) => { l.forEach(seal); v.sendNow(l); }), stat = laid.list;
    // the map: one mesh a square, so three.js skips the squares that are off screen
    const mapGroup = v.map;
    mapGroup.name = "map";
    laid.loose.forEach((g, i) => { const m = new THREE.Mesh(g, v.look.material()); m.userData.reach = yard.reach.filter(Boolean)[i]; mapGroup.add(m); });
    v.street = new Batch(laid.street.geo, laid.street.pieces, v.look.material("#FFFFFF"), "streets"); v.roofing = new Batch(laid.roof.geo, laid.roof.pieces, v.look.material("#FFFFFF"), "roofs"); // (the same paint under another name: a material that is used both ways would be set up afresh each time)
    v.scene.add(v.street);
    const signMesh = new THREE.Mesh(yard.signs, v.look.material("#ffffff", true));
    v.signMesh = signMesh;
    v.roofs = new THREE.Group(); v.roofs.add(v.roofing);
    v.roofs.name = "roofs";
    const farMesh = new THREE.Mesh(yard.far, v.look.material());
    farMesh.name = "skyline";
    if (drawn) { const mat = v.look.art(drawn.texture), all = new Batch(laid.art!.geo, laid.art!.pieces, mat, "architecture"); v.fronts = all; v.scene.add(all); }
    const arcade=PLACED.find(s=>s.plan.id==="bearly");
    if(arcade) v.claw=buildClaw(v.scene,arcade,v.look.material());
    v.scene.add(mapGroup, signMesh, v.roofs, farMesh);
    if (MAP === "city") { v.sight = new Sight(ALL_PARTS, YARD.half + 12, [...YARD.forts.map((f): [number, number, number, number] => [f.x, f.z, 16, 16]), [0, 0, 9, 30]]); v.sight.setRooms(roomsOf(PLACED)); v.sight.enabled = !/[?&]sight=0/.test(location.search); }
    v.remakes.push(() => { const y = buildYard(v.signRect, ALL_PARTS.filter((p) => !p.smash)); return lay(y).list.map((g, i) => [stat[i], g] as [THREE.BufferGeometry, THREE.BufferGeometry]); });
    // (RB43.1, RB44: all of it is on the graphics card already: see `lay`)
    // (RB27.1) the shops' insides come and go: stream.ts
    v.stream = new Streamer(yard.insides, mapGroup, v.look.material(), (room) => PLACED[room].plan.name, (meshes, near) => { for (const m of meshes) m.layers.enable(CAST_CITY); if (near < 26) v.sun.changed(); });
    v.stream.enabled = v.streaming;
    for (const m of [...mapGroup.children, v.street, v.roofing]) m.layers.enable(CAST_CITY);
    const alley=PLACED.find(s=>s.plan.id==="bowl");
    if(alley) {
      await document.fonts.load("32px Bungee").catch(()=>[]);
      v.bowling=bowlArt(alley); v.scene.add(v.bowling);
    }

    // ---- (RB28) the clock tower in the middle of the square, and the park's furniture
    if (SQUARE && MAP === "city") { await document.fonts.load("32px Bungee").catch(() => []); v.tnn = new TnnScreen(() => v.newsFace(), () => v.newsTalks()); v.raiseTower(); }

    // ---- the forts: the workshop's model, inked like everything else; one instanced draw for all four
    const forts = new THREE.InstancedMesh(withInk(fort, 0.03), v.look.material(), YARD.forts.length);
    YARD.forts.forEach((f, i) => forts.setMatrixAt(i, v.m4.makeTranslation(f.x, 0, rz(f.z))));
    forts.frustumCulled = false; forts.layers.enable(CAST_CITY); v.cardboard = forts;
    v.scene.add(forts);

    // ---- your hands: one mesh riding on the camera (sleeves in your colour: the material is set when you're seated)
    v.hands = new Hands(v.look.material());
    v.hands.mesh.visible = false;
    v.camera.add(v.hands.mesh, v.heldUp.node);
    v.stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), MAX_STARS);
    v.stars.frustumCulled = false; v.stars.count = 0; v.stars.name = "stars";
    v.stars.setColorAt(0, new THREE.Color(1, 1, 1));
    v.scene.add(v.stars);
    v.scene.add(v.camera);

    // ---- the traffic (RB10): the original game's chunky toy cars, in four kinds, each kind one draw. Painted panels are
    // white and take the car's own colour; glass, tyres, bumpers and lamps are marked so they keep theirs (look.ts).
    // (RB40: the shapes are render/cars.ts)
    for (let kind = 0; kind < CAR_KINDS; kind++) {
      const m = new THREE.InstancedMesh(carModel(kind), v.look.material(), CAR_ROOM);
      m.frustumCulled = false; m.count = 0; m.name = "cars:" + kind;
      m.setColorAt(0, new THREE.Color(1, 1, 1));
      v.scene.add(m); v.cars.push(m);
    }
    { const M = v.look.material(); v.wheels = new THREE.InstancedMesh(wheelModel(), M, 160); v.wheels.name = "wheels"; v.farWheels = new THREE.InstancedMesh(farWheelModel(), M, 160); v.farWheels.name = "far wheels"; v.brakes = new THREE.InstancedMesh(brakeModel(), M, 60); v.brakes.name = "brakelights"; for (const m of [v.wheels, v.farWheels, v.brakes]) { m.frustumCulled = false; m.count = 0; for (let i = 0; i < m.instanceMatrix.count; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); v.scene.add(m); } }
    v.sun.hang(covers(ALL_PARTS)); // (RB43.1)
    v.rain = new Rain(v.sun.uniforms.uInMap as { value: THREE.Texture | null }, v.sun.uniforms.uInHalf); v.scene.add(v.rain.mesh);
    // ---- the police car (RB16): the boxy saloon in the police's own blue (RB40), a light bar on the roof
    { for (const state of [0, 1, 2] as const) {
        const m = new THREE.InstancedMesh(policeModel(state), v.look.material(), 4);
        m.frustumCulled = false; m.count = 0; m.visible = false; m.name = "police:" + state;
        for (let i = 0; i < 4; i++) m.setColorAt(i, new THREE.Color(1, 1, 1));
        v.scene.add(m); v.police.push(m);
      }
      const bolt = new THREE.BoxGeometry(0.035, 0.035, 1);
      v.beams = new THREE.InstancedMesh(bolt, new THREE.MeshBasicMaterial({ color: 0xfff27a, fog: false }), 4);
      v.beams.frustumCulled = false; v.beams.count = 0; v.beams.visible = false; v.beams.name = "taser";
      v.scene.add(v.beams);
    }
    // ---- the shopping trolley (RB15): a wire basket on a frame, a red handle, four little wheels. It faces +Z; you push from -Z.
    { const chrome = new THREE.Color(0.78, 0.8, 0.84), dark = new THREE.Color(0.13, 0.11, 0.15), red = new THREE.Color(0.86, 0.2, 0.16), g = new Geo();
      const box = (w: number, h: number, d: number, x: number, y: number, z: number, color = chrome) => { const b = new THREE.BoxGeometry(w, h, d); g.add(b, trs(x, y, z), { color, flat: true }); b.dispose(); };
      const W = 0.3, L = 0.46, lo = 0.46, hi = 1.0;
      box(W * 2, 0.035, L * 2, 0, lo, 0, new THREE.Color(0.66, 0.68, 0.73)); // the basket's floor
      for (const sx of [-W, W]) { box(0.035, 0.035, L * 2, sx, hi, 0); for (let k = 0; k < 6; k++) box(0.026, hi - lo, 0.026, sx, (hi + lo) / 2, -L + 0.04 + k * ((L * 2 - 0.08) / 5)); }
      for (const sz of [-L, L]) { box(W * 2, 0.035, 0.035, 0, hi, sz); for (let k = 1; k < 4; k++) box(0.026, hi - lo, 0.026, -W + k * (W / 2), (hi + lo) / 2, sz); }
      for (const sx of [-W, W]) box(0.035, 0.035, L * 2, sx, (hi + lo) / 2 + 0.02, 0); // a rail half-way up each side
      box(W * 1.7, 0.035, L * 1.9, 0, 0.17, 0, new THREE.Color(0.6, 0.62, 0.67)); // the tray underneath
      for (const sx of [-W + 0.04, W - 0.04]) for (const sz of [-L + 0.06, L - 0.06]) {
        box(0.035, lo - 0.15, 0.035, sx, (lo + 0.15) / 2 + 0.07, sz);
        const c = new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10); g.add(c, trs(sx, 0.075, sz, 0, 0, Math.PI / 2), { color: dark, flat: true }); c.dispose();
      }
      for (const sx of [-W, W]) box(0.035, 0.035, 0.2, sx, hi + 0.04, -L - 0.08); // the handle's arms
      box(W * 2 + 0.08, 0.06, 0.06, 0, hi + 0.05, -L - 0.18, red);
      box(0.3, 0.16, 0.02, 0, 0.78, L + 0.022, red); // the shop's plate on the front
      const m = new THREE.InstancedMesh(withInk(g.build(), 0.018), v.look.material(), 4);
      m.frustumCulled = false; m.count = 0; m.visible = false; m.name = "trolleys";
      m.setColorAt(0, new THREE.Color(1, 1, 1)); for (let i = 1; i < 4; i++) m.setColorAt(i, new THREE.Color(1, 1, 1));
      v.scene.add(m); v.carts = m;
    }
    // ---- (A3) a plain cardboard box: the main menu's props (the tower, the stack, the forklift's load). Its base is at y = 0.
    { const card = new THREE.Color(0.79, 0.58, 0.36), flap = new THREE.Color(0.66, 0.46, 0.25), tape = new THREE.Color(0.93, 0.87, 0.63), g = new Geo();
      const box = (w: number, h: number, d: number, x: number, y: number, z: number, color = card) => { const b = new THREE.BoxGeometry(w, h, d); g.add(b, trs(x, y, z), { color, flat: true }); b.dispose(); };
      box(0.52, 0.38, 0.52, 0, 0.19, 0); box(0.535, 0.03, 0.535, 0, 0.375, 0, flap);
      box(0.1, 0.012, 0.545, 0, 0.392, 0, tape); box(0.1, 0.16, 0.012, 0, 0.3, 0.262, tape); box(0.1, 0.16, 0.012, 0, 0.3, -0.262, tape);
      const m = new THREE.InstancedMesh(withInk(g.build(), 0.02), v.look.material(), CRATES);
      m.frustumCulled = false; m.count = 0; m.visible = false; m.name = "cardboard boxes";
      for (let i = 0; i < 16; i++) m.setColorAt(i, new THREE.Color(1, 1, 1));
      v.scene.add(m); v.crates = m;
      if (YARD.finds) { v.rummage = new Rummage(YARD.finds, v.look.material(), v.scene, (x, z) => v.ground(x, z)); for (const k of ["dumpster", "lid", "vending", "soldout", "bin", "crate", "box"] as const) v.rummage.meshes[k].layers.enable(CAST_MOVING); }
    }
    // ---- the mechanic's roller tool chest (RB19): red, six drawers, a black lid, a push bar at the back. It faces +Z; you push from -Z.
    { const m = new THREE.Mesh(withInk(toolChest(), 0.035), v.look.material()); m.frustumCulled = false; m.visible = false; m.name = "tool chest"; v.scene.add(m); v.chest = m; }
    // ---- the mechanic's cars and hoist carriages (RB19)
    { const cars = new THREE.InstancedMesh(withInk(hoistCar(), 0.05), v.look.material(), 6), lifts = new THREE.InstancedMesh(withInk(hoistArms(), 0.035), v.look.material(), 6);
      for (const m of [cars, lifts]) { m.frustumCulled = false; m.count = 0; m.visible = false; for (let i = 0; i < 6; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); v.scene.add(m); }
      cars.name = "hoist cars"; lifts.name = "hoist lifts"; v.hoistCars = cars; v.hoistLifts = lifts; }
    // ---- RIVET HARDWARE's forklift (RB18): a chunky yellow truck, a black mast and forks with a pack of planks on, a driver in hi-vis. It faces +Z.
    { const yel = new THREE.Color(0.95, 0.72, 0.1), dark = new THREE.Color(0.12, 0.11, 0.14), steel = new THREE.Color(0.32, 0.34, 0.38), wood = new THREE.Color(0.86, 0.72, 0.42), hv = new THREE.Color(0.82, 0.88, 0.16), skin = new THREE.Color(0.85, 0.63, 0.48), g = new Geo();
      const box = (w: number, h: number, d: number, x: number, y: number, z: number, color = yel) => { const b = new THREE.BoxGeometry(w, h, d); g.add(b, trs(x, y, z), { color, flat: true }); b.dispose(); };
      const wheel = (x: number, z: number, r: number) => { const c = new THREE.CylinderGeometry(r, r, 0.22, 12); g.add(c, trs(x, r, z, 0, 0, Math.PI / 2), { color: dark, flat: true }); c.dispose(); };
      box(1.05, 0.5, 1.5, 0, 0.5, -0.25); box(1.05, 0.7, 0.55, 0, 0.95, -0.82); // the body, and the counterweight behind the seat
      box(0.6, 0.12, 0.5, 0, 0.82, -0.3, dark); // the seat
      for (const sx of [-0.46, 0.46]) for (const sz of [-0.5, 0.42]) box(0.06, 1.2, 0.06, sx, 1.4, sz, dark); // the cage
      box(1.02, 0.06, 1.02, 0, 2.02, -0.04, dark);
      for (const sx of [-0.34, 0.34]) box(0.1, 2.3, 0.1, sx, 1.25, 0.6, steel); // the mast
      box(0.78, 0.08, 0.08, 0, 2.36, 0.6, steel); box(0.78, 0.3, 0.06, 0, 0.62, 0.66, steel);
      for (const sx of [-0.26, 0.26]) box(0.12, 0.05, 1.0, sx, 0.46, 1.16, steel); // the forks
      // (RB22.6: the forks are empty and the seat is too: what it carries is real loot, and its driver is one of the staff)
      wheel(-0.52, 0.32, 0.3); wheel(0.52, 0.32, 0.3); wheel(-0.5, -0.72, 0.24); wheel(0.5, -0.72, 0.24);
      box(0.16, 0.1, 0.02, -0.3, 0.6, -1.1, new THREE.Color(0.9, 0.2, 0.15)); box(0.16, 0.1, 0.02, 0.3, 0.6, -1.1, new THREE.Color(0.9, 0.2, 0.15));
      void hv; void skin; void wood;
      box(0.05, 0.5, 0.05, 0, 1.0, 0.16, dark); box(0.36, 0.05, 0.05, 0, 1.26, 0.14, dark); // the wheel on its column
      const m = new THREE.Mesh(withInk(g.build(), 0.045), v.look.material());
      m.frustumCulled = false; m.visible = false; m.name = "forklift";
      v.scene.add(m); v.fork = m;
    }
    // ---- loot: a model where there is one, a grey box (coloured by what it's mostly made of) where there isn't yet
    const boxGeo = new Geo();
    boxGeo.add(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.Matrix4(), { color: new THREE.Color(1, 1, 1), flat: true });
    const box = withInkHalo(boxGeo.build(), 0.03);
    v.lootMat = v.look.material("#ffffff", false, true);
    v.boxes = lootMesh(box, v.lootMat, BOX_ROOM, "loot boxes");
    v.boxes.setColorAt(0, new THREE.Color(1, 1, 1));
    v.scene.add(v.boxes);
    LOOT.forEach((k, i) => {
      const model = models[i] ?? (used.has(i) ? procLoot(k.id) : null); // (RB19: a few things are built in code until the workshop models them)
      v.boxColour.push(new THREE.Color(PLACEHOLDER[mainMaterial(k)]));
      v.loot.push(null);
      if (!model) { v.lootSrc.push(false); return; }
      v.lootModels++;
      // (RB22.4b: its outline, halo and mesh are made when one is first drawn, not for every kind a shelf MIGHT roll)
      v.lootSrc.push(() => { const marks = models[i] ? null : procMarks(k.id), inked = withInkHalo(model, INK); const g = seal(marks ? join(inked, marks) : inked); if (marks) g.userData.marks = 1; return g; });
    });

    // ---- night pools, and what the shop staff can see (test dressing for the blockout: V hides it)
    v.pools = buildPools();
    { const m = v.pools.material as THREE.Material, cut = v.look.uniforms.uCut; m.onBeforeCompile = (q) => { q.uniforms.uCut = cut; q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAtW;").replace("#include <project_vertex>", "#include <project_vertex>\nvec4 wAt = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwAt = instanceMatrix * wAt;\n#endif\nvAtW = (modelMatrix * wAt).xyz;"); q.fragmentShader = q.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vAtW; uniform vec2 uCut;").replace("#include <opaque_fragment>", "float az = abs(vAtW.z), ax = abs(vAtW.x), qt = az > ax ? (vAtW.z < 0.0 ? 0.0 : 2.0) : (vAtW.x > 0.0 ? 1.0 : 3.0); outgoingLight *= 1.0 - uCut.y * step(abs(qt - uCut.x), 0.5) * smoothstep(34.0, 40.0, max(ax, az));\n#include <opaque_fragment>"); }; } // (RB42: a lamp with no power makes no pool)
    v.cones = v.buildCones();
    v.scene.add(v.pools, v.cones);
    const blobGeo = new THREE.CircleGeometry(0.5, 14).rotateX(-Math.PI / 2);
    v.blobs = new THREE.InstancedMesh(blobGeo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26, depthWrite: false, fog: false }), MAX_BLOBS);
    v.blobs.frustumCulled = false;
    v.blobs.renderOrder = 1;
    v.scene.add(v.blobs);
    v.sky = new THREE.Mesh();
    v.dome = buildDome(v.look.uniforms); v.scene.add(v.dome);
    // (RB26.1) what moves casts its shadow every frame: the vehicles, the trolleys, the crates
    for (const m of [...v.cars, ...v.police, v.wheels, v.carts, v.crates, v.chest, v.hoistCars, v.hoistLifts, v.fork]) m?.layers.enable(CAST_MOVING);
    v.lamps = YARD_POOLS.map((p) => ({ x: p.x, y: 3.1, z: rz(p.z), r: 3.5 + p.r * 1.7 }));
    v.setNight(night);
    v.resize();
    v.buildMs = performance.now() - t1;
    return v;
  }

  /** The floor each keeper (yellow) and guard (red) can see from their post, as one flat mesh. */
  private buildCones(): THREE.Mesh {
    const pos: number[] = [], col: number[] = [];
    for (const s of PLACED) for (const post of [s.plan.keeper, s.plan.guard]) {
      if (!post) continue;
      const c = post === s.plan.guard ? [0.2, 0.02, 0.01] : [0.16, 0.11, 0];
      const [ox, oz] = toWorld(s, post.u, post.v), fan = viewFan(s.plan, post, Math.PI * 2 / 3, 14, 48).map(([u, w]) => toWorld(s, u, w));
      for (let i = 1; i < fan.length; i++) {
        pos.push(ox, 0.035, rz(oz), fan[i][0], 0.035, rz(fan[i][1]), fan[i - 1][0], 0.035, rz(fan[i - 1][1]));
        col.push(...c, ...c, ...c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide }));
    m.renderOrder = 2;
    return m;
  }
  /** (RB21) every painted sign: hidden with `?signs=0`, to check that a shop reads without its labels */
  signMesh: THREE.Mesh | null = null;
  private signRect: (p: Part) => [number, number, number, number] = () => [0, 0, 0.01, 0.01];
  /** (RB23.1) THE FORTS: each one's level as drawn (0 = not yet), its mesh and its signs. A level is built the first time it is seen. */
  private fortShown: number[] = []; private snareShown: number[] = [];
  private fortMesh: (THREE.Mesh | null)[] = [];
  private fortSigns: (THREE.Mesh | null)[] = [];
  /** `fitted`: its home security (snares.ts), part of the same mesh */
  private readonly settling = new Map<number, number>();
  /** forts being worked out: which level and fittings, the job, and the result once it's done */
  private readonly plans = new Map<number, { key: string; job: Generator<void, { geo: THREE.BufferGeometry; signs: THREE.BufferGeometry }>; made?: { geo: THREE.BufferGeometry; signs: THREE.BufferGeometry }; wanted?: boolean }>();
  private *fortSteps(slot: number, level: number, fitted: number): Generator<void, { geo: THREE.BufferGeometry; signs: THREE.BufferGeometry }> {
    const f = YARD.forts[slot], b = yield* looseSteps(fitted ? [...fortParts(level, slot, f), ...snareParts(fitted, level, f)] : fortParts(level, slot, f), this.signRect); yield;
    inkLast(b.geo); yield; seal(b.geo); seal(b.signs); return b; // (RB28: from 70 m its outline is under a pixel, and is left off)
  }
  /** somebody has paid DAVE: start working out what it will look like */
  planFort(slot: number, level: number, fitted = 0) {
    if (!YARD.forts[slot] || !this.signMesh) return; const key = `${level}/${fitted}`, was = this.plans.get(slot); if (was?.key === key) return; if (was?.made) { was.made.geo.dispose(); was.made.signs.dispose(); }
    this.plans.set(slot, { key, job: this.fortSteps(slot, level, fitted) });
  }
  /** two and a half thousandths of a second a frame, one fort at a time (four, if somebody is waiting to see it) */
  private workForts() { for (const p of this.plans.values()) { if (p.made) continue; const t0 = performance.now(), ms = p.wanted ? 4 : 2.5; do { const r = p.job.next(); if (r.done) { p.made = r.value; break; } } while (performance.now() - t0 < ms); return; } }
  /** cardboard has a bit of give: a second of it */
  private settle(dt: number) { for (const [slot, was] of this.settling) { const t = was + dt, done = t > 1.1, y = done ? 1 : 1 + 0.11 * Math.exp(-4.5 * t) * Math.cos(17 * t + 0.4); for (const m of [this.fortMesh[slot], this.fortSigns[slot]]) if (m) m.scale.y = y; if (done) this.settling.delete(slot); else this.settling.set(slot, t); } }
  setFort(slot: number, level: number, fitted = 0) {
    const f = YARD.forts[slot];
    if (!f || !this.signMesh || (this.fortShown[slot] === level && this.snareShown[slot] === fitted)) return;
    // (RB35.1) its shape is worked out ahead, a little each frame, while DAVE hammers (`planFort`). If it isn't ready the old one stands a moment longer; the first ones, at load, are made on the spot
    const first = !this.fortShown[slot]; if (!first) this.planFort(slot, level, fitted); const plan = this.plans.get(slot), ready = plan?.key === `${level}/${fitted}` ? plan : null;
    if (!first && !ready?.made) { if (plan) plan.wanted = true; return; }
    const built = ready?.made ?? finish(this.fortSteps(slot, level, fitted)); if (plan) this.plans.delete(slot);
    if (this.fortShown[slot] && level > this.fortShown[slot]) this.settling.set(slot, 0); // (RB35.1: a new level drops into place, and wobbles)
    this.fortShown[slot] = level; this.snareShown[slot] = fitted;
    for (const m of [this.fortMesh[slot], this.fortSigns[slot]]) if (m) { this.scene.remove(m); m.geometry.dispose(); }
    this.sun.paintIndoors(this.fortShown); this.sun.changed();
    const mesh = new THREE.Mesh(built.geo, this.look.material()), words = new THREE.Mesh(built.signs, this.signMesh.material);
    mesh.name = `fort ${slot}`; words.name = `fort ${slot} signs`; words.visible = this.signMesh.visible;
    mesh.layers.enable(CAST_CITY);
    this.fortMesh[slot] = mesh; this.fortSigns[slot] = words;
    this.scene.add(mesh, words);
  }
  // (RB37) DODGY DAVE'S MODEL of the fort you could build (render/fortview.ts)
  private model: FortView | null = null;
  fortModel(cv: HTMLCanvasElement, level: number, slot: number) {
    const f = YARD.forts[slot]; if (!f || !this.signMesh || !this.cardboard) return;
    if (!this.model) { const box = new THREE.Mesh(this.cardboard.geometry, material()); box.frustumCulled = false; this.model = new FortView(this.renderer, () => this.signMesh!.material as THREE.Material, [box]); }
    this.model.want(`${level}/${slot}`, level, () => looseSteps([...fortParts(level, slot, f), ...this.shutGate(level, slot)], this.signRect), f.x, rz(f.z), -Math.sign(rz(f.z))); this.model.step(cv);
  }
  turnFort(by: number) { this.model?.turn(by); }
  dropFortView() { this.model?.drop(); }
  get fortDrawn() { return this.model?.drawn ?? 0; }
  /** the gate, shut, as parts in the fort's own place */
  private shutGate(level: number, slot: number): Part[] {
    const fr = fortFrame(YARD.forts[slot]); return [-1, 1].flatMap((e) => { const [x, z] = fr.at(e * (GATE.half - 0.04), 7.6), dx = -e * fr.rx, dz = -e * fr.rz, a = Math.atan2(-dz, dx), c = Math.cos(a), s = Math.sin(a); return gateLeaf(level, slot, TEAM[slot % 4]).map((p) => ({ ...p, x: x + p.x * c + p.z * s, z: z - p.x * s + p.z * c, ry: (p.ry ?? 0) + a })); });
  }
  // (RB37) THE GATES: two leaves a fort, swung here. Drawing only: who may walk through is the rules' business (sim/gates.ts)
  private leaves: { level: number; a: THREE.Mesh; b: THREE.Mesh; open: number }[] = [];
  /** `wide[n]`: should fort n's gate be standing open? Returns the forts whose gate has just started to move */
  setGates(wide: readonly boolean[], dt: number): number[] {
    const stirred: number[] = []; if (!this.signMesh) return stirred;
    YARD.forts.forEach((f, n) => {
      const level = this.fortShown[n]; if (!level) return; let g = this.leaves[n];
      if (!g || g.level !== level) { if (g) { this.scene.remove(g.a, g.b); g.a.geometry.dispose(); } const geo = buildLoose(gateLeaf(level, n, TEAM[n % 4]), this.signRect).geo, mk = () => { const m = new THREE.Mesh(geo, this.look.material()); m.name = `gate ${n}`; m.layers.enable(CAST_CITY); this.scene.add(m); return m; }; g = this.leaves[n] = { level, a: mk(), b: mk(), open: g?.open ?? 0 }; g.open += 1e-4; }
      const want = wide[n] ? 1 : 0, was = g.open; if (was !== want) { if (want ? was < 0.02 : was > 0.98) stirred.push(n); g.open = want ? Math.min(1, was + dt * 3.6) : Math.max(0, was - dt * 2.2); }
      g.a.visible = g.b.visible = this.fortMesh[n]?.visible ?? true;
      const fr = fortFrame(f), k = g.open * g.open * (3 - 2 * g.open) * 1.72, c = Math.cos(k), s = Math.sin(k);
      for (const [m, e] of [[g.a, -1], [g.b, 1]] as const) { const [x, z] = fr.at(e * (GATE.half - 0.04), 7.6), dx = -e * fr.rx * c - fr.fx * s, dz = -e * fr.rz * c - fr.fz * s; m.position.set(x, 0, rz(z)); m.rotation.y = -Math.atan2(-dz, dx); }
      if (was !== g.open && (g.open === 0 || g.open === 1)) this.sun.changed();
    });
    return stirred;
  }
  // THE BOXING DAY SPECIAL going off: a fist on a spring out of the box, there and back in under a second. One mesh, wherever it was last wanted.
  private glove: THREE.Mesh | null = null; private gloveT = -1;
  popGlove(slot: number, level: number) {
    const f = YARD.forts[slot]; if (!f) return;
    if (!this.glove) {
      const parts: Part[] = [P("ball", 0, 0, 1.5, 0.62, 0.56, 0.66, "canvasRed", { color: 0xd8342f, bold: true }), P("ball", 0.27, 0.06, 1.36, 0.26, 0.26, 0.36, "canvasRed", { color: 0xd8342f }), P("cyl", 0, 0, 1.14, 0.42, 0.16, 0.42, "gold", { rx: Math.PI / 2, wonk: 0 })];
      for (let k = 0; k < 7; k++) parts.push(P("cyl", 0, 0, 0.12 + k * 0.15, 0.3, 0.05, 0.3, "metal", { rx: Math.PI / 2 + (k % 2 ? 0.3 : -0.3), wonk: 0, color: 0xa9b4bd }));
      this.glove = new THREE.Mesh(buildLoose(parts, this.signRect).geo, this.look.material()); this.glove.name = "spring glove"; this.glove.frustumCulled = false; this.scene.add(this.glove);
    }
    const at = gloveAt(level, f); this.glove.position.set(at.x, 0.85, rz(at.z)); this.glove.rotation.set(0, -at.yaw, 0); this.glove.visible = true; this.gloveT = 0;
  }
  private stepGlove(dt: number) {
    if (!this.glove || this.gloveT < 0) return;
    this.gloveT += dt; const t = this.gloveT, out = t < 0.06 ? t / 0.06 : t < 0.35 ? 1 + 0.16 * Math.sin((t - 0.06) * 60) * Math.exp(-(t - 0.06) * 9) : 1 - (t - 0.35) / 0.4;
    if (t > 0.75) { this.gloveT = -1; this.glove.visible = false; return; }
    const s = Math.max(0.05, out); this.glove.scale.set(1, 1, s); // (its spring stretches; so does the fist, a little: it is a cartoon)
  }
  /** (RB22.3) the loot thing you're aiming at (its highlight is stronger); and which highlight is on: "A" an outer line, "B" a rim on the thing, "C" both, "0" none */
  /** (RB43.1) things a shopkeeper is standing over just now: an orange line round them */ readonly kept = new Set<number>();
  /** (RB43.1) the newsreader's picture, for the tower's screens; is he in the middle of saying something? */ newsFace: () => HTMLCanvasElement | null = () => null; newsTalks: () => boolean = () => false;
  aimed = 0; rareMode: "A" | "B" | "C" | "0" = "C";
  get roofsShown() { return this.roofs.visible; }
  set roofsShown(on: boolean) { this.roofs.visible = on; }
  get conesShown() { return this.cones.visible; }
  set conesShown(on: boolean) { this.cones.visible = on; }

  dusk = false;
  /** A3: the menu's three skies. Day and night are what a match uses; dusk is the menu's own. */
  setSky(sky: "day" | "dusk" | "night") { this.setNight(sky === "night", sky === "dusk"); }
  // ---- (RB26.1) THE LIGHT: the sun's shadows, the hour of the day, the street lamps. `sunlit` false = the flat look as it was.
  readonly sun = new SunShadows(); readonly hourNow = new Hour();
  sunlit = true; private quality = 2; private dome!: THREE.Mesh; private lamps: { x: number; y: number; z: number; r: number }[] = [];
  /** lights that flash or move, put in by whoever draws them this frame (the police cars): drawn coordinates */
  readonly flashes: { x: number; y: number; z: number; r: number; c: [number, number, number] }[] = [];
  /** a shop with its lights off (your own view goes dark with it) */
  lightsOff = false;
  setSunlit(on: boolean) { if (on === this.sunlit) return; this.sunlit = on; this.look.uniforms.uLit.value = on ? 1 : 0; this.setNight(this.night, this.dusk); if (on) { this.sun.setLevel(this.quality); this.sun.changed(); } }
  /** the hour the sky shows (0 to 24), eased toward so nothing snaps */
  setHour(hour: number, dt = 0) {
    if (!this.sunlit) return;
    let gap = ((hour - this.hourNow.hour + 36) % 24) - 12;
    if (dt > 0 && Math.abs(gap) > 0.05) gap *= Math.min(1, dt * 1.6);
    this.hourNow.set(this.hourNow.hour + gap); this.look.setHour(this.scene, this.hourNow);
    const n = this.hourNow.night, m = this.pools.material as THREE.MeshBasicMaterial;
    this.pools.visible = n > 0.15; m.color.setScalar(0.32 * Math.min(1, n * 1.2));
    (this.blobs.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.12 * n;
  }
  /** the eight lights that matter most from here: the flashing ones, then the nearest lamps, each fading as another takes its place */
  private light() {
    const L = this.look.uniforms.uLamp.value, C = this.look.uniforms.uLampCol.value, n = this.hourNow.night, cp = this.camera.position; let k = 0;
    for (const f of this.flashes) if (k < 3) { L[k].set(f.x, f.y, f.z, f.r); C[k++].set(...f.c); }
    this.flashes.length = 0;
    const room = 8 - k, near: [number, number][] = [];
    if (n > 0.12) for (let i = 0; i < this.lamps.length; i++) { const p = this.lamps[i], d = Math.hypot(p.x - cp.x, p.z - cp.z); if (d < 60 && (near.length <= room || d < near[near.length - 1][0])) { let at = near.length; while (at > 0 && near[at - 1][0] > d) at--; near.splice(at, 0, [d, i]); if (near.length > room + 1) near.pop(); } }
    const edge = near.length > room ? near[room][0] : 60;
    for (let j = 0; j < room; j++, k++) { const e = near[j]; if (!e) { L[k].w = 0; continue; } const p = this.lamps[e[1]], w = Math.min(1, (edge - e[0]) / 5) * Math.min(1, n * 1.15); L[k].set(p.x, p.y, p.z, p.r); C[k].set(1.0 * w, 0.62 * w, 0.29 * w); }
  }
  /**
   * (RB26.2) GET EVERYTHING READY while the menu is up. A shop's shelf, a piece of loot, a pedestrian's coat used to be
   * built and sent to the graphics card the moment you first looked its way, which froze the first turn on the spot for
   * a fifth of a second. Now it is done beforehand, a few milliseconds at a time so the menu keeps moving.
   */
  warmed = false;
  /** someone has pressed PLAY and is waiting: get on with it */
  hurry = false;
  /** how long each part of getting ready took (in the stutter report) */
  readonly readyMs: Record<string, number> = {};
  async warm(outfits: Outfit[]) {
    this.sun.ready(this.renderer); // (RB36: the shadow maps first. Every material looks at them, and the card refuses a draw that looks at one that isn't there yet)
    let mark = performance.now(); const done = (what: string) => { const t = performance.now(); this.readyMs[what] = Math.round(t - mark); mark = t; };
    const breathe = () => new Promise<void>((r) => setTimeout(r, 0)), WARM = 5, eye = new THREE.PerspectiveCamera(), tiny = new THREE.WebGLRenderTarget(4, 4); eye.layers.set(WARM);
    let since = performance.now(); const pause = async () => { if (performance.now() - since > (this.hurry ? 90 : 7)) { await breathe(); since = performance.now(); } };
    for (let kind = 0; kind < this.lootSrc.length; kind++) { const src = this.lootSrc[kind]; if (src && !this.loot[kind]) { const l = this.loot[kind] = { mesh: lootMesh(src(), this.lootMat, LOOT_ROOM, "loot:" + LOOT[kind].id), n: 0 }; l.mesh.visible = false; l.mesh.count = 0; this.scene.add(l.mesh); this.sendNow([l.mesh.geometry]); await pause(); } } // (RB43.1: and over to the graphics card, each as it is made: two hundred of them used to pile up)
    for (const o of outfits) for (const far of [false, true]) { beanGeometry(o, 0, far); await pause(); }
    done("models"); await this.shaders(); done("shaders");
    const all: THREE.Mesh[] = []; this.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) all.push(o as THREE.Mesh); });
    for (let i = 0; i < all.length; i += 6) { // (six at a time: drawn once, into a picture nobody sees, which is what sends them over)
      const some = all.slice(i, i + 6).filter((m) => m.parent), was = some.map((m) => [m.visible, m.frustumCulled] as const); if (!some.length) continue;
      const bg = this.scene.background, auto = this.scene.matrixWorldAutoUpdate; this.scene.background = null; this.scene.matrixWorldAutoUpdate = false;
      for (const m of some) { m.visible = true; m.frustumCulled = false; m.layers.enable(WARM); }
      this.renderer.setRenderTarget(tiny); this.renderer.render(this.scene, eye); this.renderer.setRenderTarget(null);
      some.forEach((m, k) => { m.visible = was[k][0]; m.frustumCulled = was[k][1]; m.layers.disable(WARM); });
      this.scene.background = bg; this.scene.matrixWorldAutoUpdate = auto; await pause();
    }
    done("sending"); await photographLoot(this.renderer, LOOT.map((_, k) => this.loot[k]?.mesh.geometry ?? null)); done("loot pictures"); await breathe();
    if (YARD.forts[0] && MAP === "city" && this.signMesh) { // (each from its own market side, a little to one side and above)
      const f = YARD.forts[0], fr = fortFrame(f);
      await photographForts(this.renderer, [1, 2, 3, 4, 5, 6].map((lv) => { const b = buildLoose(fortParts(lv, 0, f), this.signRect), h = [0, 1.6, 2.4, 4.6, 6.6, 8.4, 11][lv], d = [0, 9, 10, 13, 16.5, 20.5, 26][lv], [ex, ez] = fr.at(-d * 0.5, d * 0.92 + 1), [tx, tz] = fr.at(0, lv > 2 ? -1 : 0); return { geo: b.geo, signs: b.signs, eye: new THREE.Vector3(ex, h * 0.7 + 1.6, rz(ez)), at: new THREE.Vector3(tx, h * 0.42, rz(tz)), fov: 42 }; }), this.signMesh.material as THREE.Material);
    }
    done("fort pictures"); tiny.dispose(); this.warmed = true;
  }
  /**
   * (RB30) THE SHADERS, for the SCREEN. three.js makes a different shader for the screen than for a picture nobody sees (the colours are
   * written differently), so the warming above got a set ready that the game never used: twenty were built in a match's first frame, which was
   * a half-second freeze on a real PC. Here every one the game draws with is asked for by name, built by the graphics driver in the
   * background, and waited for behind the menu. `shaderMs`: how long that took.
   */
  shaderMs = 0;
  private async shaders() {
    // (RB31.3) the folder and the map are drawn now, not the first time you reach for them
    await Promise.race([this.heldUp.when, new Promise((r) => setTimeout(r, 4000))]); this.heldUp.node.visible = true; if (MAP === "city") this.heldUp.ready("map", this.renderer); this.heldUp.ready("folder", this.renderer);
    const t0 = performance.now(), demo = new THREE.Group(), white = new THREE.MeshBasicMaterial({ map: blank() }), bean = new Bean(beanGeometry("bandit"), this.look.material("#ffffff"));
    // (things that only turn up later: a person, a painted board, a shop's inside)
    demo.add(bean.mesh, new THREE.Mesh(new THREE.PlaneGeometry(1, 1), white), new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.look.material()));
    demo.visible = false; this.scene.add(demo);
    this.renderer.setRenderTarget(null); this.renderer.compile(this.scene, this.camera);
    if (this.sunlit) this.sun.shaders(this.renderer, this.scene, this.camera);
    this.stream.shaders(this.renderer);
    for (let k = 0; k < 1500 && !(this.renderer.info.programs ?? []).every((p) => (p as unknown as { isReady(): boolean }).isReady()); k++) await new Promise<void>((r) => setTimeout(r, 10));
    this.heldUp.warm(this.renderer, this.camera); this.heldUp.node.visible = false; this.scene.remove(demo); this.shaderMs = performance.now() - t0;
  }
  private readonly cast: THREE.Object3D[] = [];
  /** (RB29.2) which pieces of the streets, roofs and painted fronts are in this picture */
  private batches(c: THREE.Vector3) {
    const far = (this.scene.fog as THREE.Fog).far + 12, S = this.sight, seen = (b: THREE.Box3) => this.clip.intersectsBox(b) && (!S || S.box(b));
    this.street.pick(c, far, seen); this.roofing.pick(c, Infinity, seen); this.fronts?.pick(c, Infinity, seen);
  }
  private shadows(dt: number) {
    const list = this.cast; list.length = 0;
    for (const m of this.map.children) list.push(m);
    list.push(this.street, this.roofs, this.roofing); if (this.tower?.root.visible) for (const m of this.tower.cast) if (m.visible || (m as THREE.InstancedMesh).isInstancedMesh) list.push(m);
    for (const m of this.fortMesh) if (m) list.push(m);
    if (this.propMesh?.visible) list.push(this.propMesh);
    // (a shop's inside only shades itself, by its own windows: from further off nothing of it reaches the street)
    const c = this.camera.position;
    this.sun.update(this.renderer, this.scene, c, this.hourNow.dir, dt, list, (o) => o === this.roofs || o === this.roofing ? this.roofs.visible : o === this.street ? true : !(o.userData.reach || o.userData.inside) || (((o as THREE.Mesh).geometry.boundingSphere!.center.x - c.x) ** 2 + ((o as THREE.Mesh).geometry.boundingSphere!.center.z - c.z) ** 2 < 55 * 55), (on) => { if (on) { this.tower?.everything(); for (const b of [this.street, this.roofing]) b.pick(c, c.y > 30 ? 400 : 170, () => true); } else { this.tower?.update(c, this.parkView); this.batches(c); } });
  }
  setNight(on: boolean, dusk = false) {
    if (this.sunlit) {
      this.night = on; this.dusk = dusk; this.sky.visible = false; this.dome.visible = true;
      this.hourNow.set(on ? 23 : dusk ? 18.6 : 11.2); this.setHour(this.hourNow.hour);
      return;
    }
    this.dome.visible = false; (this.pools.material as THREE.MeshBasicMaterial).color.setScalar(1);
    this.night = on; this.dusk = dusk;
    this.look.setTime(this.scene, on, dusk);
    this.scene.remove(this.sky);
    this.sky.geometry.dispose();
    this.sky = buildSky(this.look.sky.top, this.look.sky.horizon, on, dusk);
    this.scene.add(this.sky);
    this.pools.visible = on || dusk;
    (this.blobs.material as THREE.MeshBasicMaterial).opacity = on ? 0.38 : 0.26;
  }

  applyGraphics(level: number) {
    this.quality = level; if (this.look) this.sun.setLevel(level);
    const ratio = level === 0 ? Math.min(devicePixelRatio * .65, .8)
      : level === 1 ? Math.min(devicePixelRatio * .8, 1) : Math.min(devicePixelRatio, 2);
    if (this.renderer.getPixelRatio() !== ratio) this.renderer.setPixelRatio(ratio);
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private gearOf = new Map<number, number>();
  private character(key: number, team: string, outfit: Outfit, gear = 0): Bean {
    let c = this.chars.get(key);
    // (new gear: a new bean with it on)
    if (c && (this.gearOf.get(key) ?? 0) !== gear) { this.scene.remove(c.mesh); c.mesh.skeleton.dispose(); this.chars.delete(key); c = undefined; }
    if (!c) {
      this.gearOf.set(key, gear);
      c = new Bean(beanGeometry(outfit, gear), this.look.material(team)); c.police = isPolice(outfit); c.capped = /^(cop|chief)/.test(outfit);
      c.mesh.layers.enable(CAST_MOVING);
      this.chars.set(key, c);
      this.scene.add(c.mesh);
    }
    return c;
  }

  /**
   * Draw one frame. `eye` is your own predicted player (null = a free camera: call `lookFrom` first).
   * `extras` are Bandits that aren't players (keepers, the showcase's posed ones, the stress test's crowd).
   */
  frame(dt: number, eye: Eye | null, players: DrawPlayer[], items: DrawItem[], pratfallOn: boolean, extras: DrawPlayer[] = []) {
    this.stepGlove(dt); this.ran += dt * 1000;
    const now = performance.now();
    this.look.uniforms.uTime.value += dt;
    let nBlob = 0;
    const blob = (x: number, y: number, z: number, r: number) => {
      if (nBlob >= MAX_BLOBS) return;
      this.m4.makeScale(r, 1, r).setPosition(x, y + 0.025, rz(z));
      this.blobs.setMatrixAt(nBlob++, this.m4);
    };
    // ---- the map: squares further off than the haze reaches aren't drawn
    if (eye) this.look.haze(this.scene, 1);
    // ---- the camera
    this.impactTime = Math.max(0,this.impactTime-dt);
    const want = eye && pratfallOn && (eye.knocked || (this.impactTime > 0 && !eye.cam?.reduced)) ? 1 : 0;
    this.pratfall += (want - this.pratfall) * Math.min(1, dt * (want ? 9 : 5));
    if (this.pratfall < 0.002) this.pratfall = 0;
    if (eye) {
      const c = eye.cam;
      if (c) this.bob = c.phase; else this.bob += dt * eye.speed * 1.6;
      const fx = Math.sin(eye.yaw), fz = Math.cos(eye.yaw);
      const bobY = Math.sin(this.bob) * 0.035 * Math.min(1, eye.speed / 6);
      this.eyeDrop += (this.ground(eye.x, eye.z) - this.eyeDrop) * Math.min(1, dt * 14);
      this.camera.position.set(eye.x, eye.y + this.eyeDrop + (c ? c.eyeY : this.eyeH + bobY), rz(eye.z));
      // (the old game's view angle is HORIZONTAL: 90 degrees wide on any screen shape)
      const fov = c ? 2 * Math.atan(Math.tan(c.fov * Math.PI / 360) / this.camera.aspect) * 180 / Math.PI : 76;
      if (Math.abs(this.camera.fov - fov) > 0.005) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
      this.camera.rotation.set(eye.pitch + (c ? c.dPitch : 0), -eye.yaw - (c ? c.dYaw : 0), c ? c.roll : 0, "YXZ");
      this.away = 0;
      if (this.pratfall > 0) {
        const k = this.pratfall * this.pratfall * (3 - 2 * this.pratfall);
        const q1 = this.camRotation.copy(this.camera.quaternion), p1 = this.camStart.copy(this.camera.position);
        this.camera.position.set(eye.x - fx * 4.2 + fz * 1.6, eye.y + 3.0, rz(eye.z - fz * 4.2 - fx * 1.6));
        this.camera.lookAt(eye.x - fx * 0.4, eye.y + 0.3, rz(eye.z - fz * 0.4));
        const end = this.camera.position;
        let travel = k;
        if (this.cameraBlocked) {
          while (travel > .02 && this.cameraBlocked(p1.x,p1.y,rz(p1.z),
              p1.x+(end.x-p1.x)*travel,p1.y+(end.y-p1.y)*travel,rz(p1.z+(end.z-p1.z)*travel))) travel *= .6;
        }
        this.away = p1.distanceTo(end) * travel; // (before the next line moves `end`, which is the camera itself)
        this.camera.position.lerpVectors(p1, end, travel);
        this.camera.quaternion.slerpQuaternions(q1, this.camera.quaternion, k);
      }
    }
    // Static map chunks are built in world coordinates. Use this frame's final
    // view (including the pratfall camera) for cuts, sharp turns and FOV changes.
    this.camera.updateMatrixWorld();
    this.clip.setFromProjectionMatrix(this.projectionView.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    { const far = (this.scene.fog as THREE.Fog).far + 12, c = this.camera.position;
      this.sight?.look(c, this.roofs.visible); const S = this.sight; this.batches(c); if (S) { { let n = 0; for (const f of YARD.forts) { this.plot.min.set(f.x - 8, 0, rz(f.z) - 8); this.plot.max.set(f.x + 8, 8, rz(f.z) + 8); if ((this.fortShown[YARD.forts.indexOf(f)] ?? 1) === 1 && this.clip.intersectsBox(this.plot) && S.box(this.plot)) this.cardboard!.setMatrixAt(n++, this.m4.makeTranslation(f.x, 0, rz(f.z))); } this.cardboard!.count = n; this.cardboard!.visible = n > 0; this.cardboard!.instanceMatrix.needsUpdate = true; } [this.fortMesh, this.fortSigns].forEach((l) => l.forEach((m, i) => { if (m) { const f = YARD.forts[i]; m.visible = S.box(this.plot.min.set(f.x - 15, 0, rz(f.z) - 15) && this.plot.max.set(f.x + 15, 16, rz(f.z) + 15) && this.plot); } })); }
      this.stream.update(this.renderer, c, this.touring); for (const p of Picture.all) p.update(this.renderer, c); this.tower?.update(c, this.parkView); this.cullCars(); this.fortMesh.forEach((m, i) => { if (m) { const f = YARD.forts[i]; farAway(m.geometry, (f.x - c.x) ** 2 + (rz(f.z) - c.z) ** 2 + c.y * c.y > LINE_GONE * LINE_GONE); } }); this.tnn?.draw(c.x * c.x + c.z * c.z < 75 * 75);
      for (const m of this.map.children) { const g0 = (m as THREE.Mesh).geometry; if (g0.userData.far) thinOut(g0, g0.boundingBox!.distanceToPoint(c)); const s = (m as THREE.Mesh).geometry.boundingSphere!, of = m.userData.inside as { x: number; z: number; r: number } | undefined; m.visible = (of ? (of.x-c.x)**2 + (-of.z-c.z)**2 < (INSIDE_REACH+of.r)**2 : (s.center.x-c.x)**2 + (s.center.z-c.z)**2 < ((m.userData.reach || far)+s.radius)**2) && this.clip.intersectsBox((m as THREE.Mesh).geometry.boundingBox!) && (!S || S.box(g0.boundingBox!) && (!m.userData.inside || !this.roofs.visible || S.into(m.userData.inside.room, g0.boundingBox!.min.x, g0.boundingBox!.max.x, g0.boundingBox!.min.z, g0.boundingBox!.max.z))) && (!m.userData.inside?.loft || this.roofs.visible); } }
    if(this.bowling){
      const g=this.bowling.geometry;
      if(!g.boundingSphere)g.computeBoundingSphere();
      this.bowling.visible=g.boundingSphere!.center.distanceToSquared(this.camera.position)<110*110&&this.shopSeen("bowl")[0];
    }
    // ---- your hands: in view in first person; they come up when you carry, and bob as you walk
    if (this.plans.size) this.workForts(); if (this.settling.size) this.settle(dt);
    const meP = players.find((p) => p.me);
    this.meSlot = meP ? meP.slot : -1;
    this.hands.mesh.visible = !!eye && !!meP && (this.pratfall < 0.05 || (!want && this.away < OWN_HEAD));
    const up = this.heldUp.update(dt, this.hands.mesh.visible ? this.want : "none", this.camera, !!eye?.still), boardW = up ? this.heldUp.hold.w : 0;
    if (this.hands.mesh.visible && eye && meP) {
      this.hands.mesh.material = this.look.material(PLAYER_COLORS[meP.slot % 4]);
      this.hands.update(dt, {
        haul: this.hauling(items, eye, meP.held), speed: eye.speed, phase: this.bob, sprint: !!eye.sprint, carrying: meP.held > 0, charge: eye.charge ?? -1, fist: eye.fist, sliding: !!eye.sliding,
        dip: eye.cam && !eye.still ? eye.cam.hands : 0, k: this.fovK() * 1.6, reduced: !!eye.still, aspect: this.camera.aspect,
        air: eye.air, vy: eye.vy, steer: eye.steer, winded: eye.winded, down: eye.knocked, push: eye.push, near: eye.near, ...this.turning(eye, dt), board: up ? this.heldUp.hold : null, ...this.holding(items, eye, now),
      });
      // (arms, board and whatever is in the hand are all drawn a third of the way in, shrunk to match: it looks just the same, and nothing on them can go through a wall, a shelf or a counter)
      const n = up ? HELD.depth / ARM : 0.3; this.hands.mesh.scale.multiplyScalar(n); this.hands.mesh.position.z = -BACK * n; this.hands.mesh.updateMatrixWorld();
    }
    // ---- the beans
    const seen = new Set<number>();
    const place = (key: number, p: DrawPlayer) => {
      const c = this.character(key, p.outfit ? "#ffffff" : PLAYER_COLORS[p.slot % 4], p.outfit ?? "bandit", p.outfit ? 0 : p.gear ?? 0);
      seen.add(key);
      // (RB35.1) bandits can walk through each other. For the moment somebody is where your eyes are, they aren't drawn: you'd see the inside of their head, which is black
      const cam = this.camera.position, inside = !p.me && !!eye && (cam.x - p.x) ** 2 + (cam.z - rz(p.z)) ** 2 < IN_FACE * IN_FACE && cam.y > p.y - 0.2 && cam.y < p.y + 2.1;
      const show = p.me ? this.away > OWN_HEAD || !eye : !inside;
      // (RB26.1) your own body isn't in your view, but its shadow is on the ground in front of you
      const ghost = !show && this.sunlit && this.sun.uniforms.uShadowOn.value > 0;
      if (show) c.mesh.layers.enable(0); else c.mesh.layers.disable(0);
      c.mesh.visible = (show || ghost) && this.seen(p.x, rz(p.z));
      if (!show && !ghost) return;
      c.mesh.position.set(p.x, p.y + this.ground(p.x, p.z), rz(p.z));
      c.mesh.rotation.y = ryaw(p.yaw); c.mesh.scale.setScalar(p.scale ?? 1);
      { // (RB22.1) far away, the same bean in a quarter of the triangles (swapped back a little nearer, so it never flickers at the line)
        const cp = this.camera.position, d2 = (cp.x - p.x) ** 2 + (cp.y - p.y) ** 2 + (cp.z - rz(p.z)) ** 2, far = c.far ? d2 > BEAN_NEAR * BEAN_NEAR : d2 > BEAN_FAR * BEAN_FAR;
        if (!ghost && far !== c.far) { c.far = far; c.mesh.geometry = beanGeometry(p.outfit ?? "bandit", p.outfit ? 0 : p.gear ?? 0, far); }
        if (!ghost && far) { const speck = d2 > BEAN_SPECK * BEAN_SPECK, g = speck ? beanSpeck(p.outfit ?? "bandit", p.outfit ? 0 : p.gear ?? 0) : beanGeometry(p.outfit ?? "bandit", p.outfit ? 0 : p.gear ?? 0, true); if (c.mesh.geometry !== g) c.mesh.geometry = g; } }
      c.update(dt, {
        speed: p.speed, grounded: (p.flags & FLAG.grounded) !== 0, crouching: (p.flags & FLAG.crouching) !== 0, sliding: (p.flags & FLAG.sliding) !== 0,
        knocked: (p.flags & FLAG.knocked) !== 0, mantling: (p.flags & FLAG.mantling) !== 0, carrying: p.held > 0, pitch: p.me ? 0 : p.pitch, ...p.pose,
      });
      blob(p.x, (p.y > 0.05 && (p.flags & FLAG.grounded) ? p.y : 0) + this.ground(p.x, p.z), p.z, (p.flags & FLAG.knocked) ? 1.5 : 0.95);
    };
    for (const p of players) place(p.slot, p);
    for (let i = 0; i < extras.length; i++) place(extras[i].key ?? 100 + i, extras[i]);
    for (const [key, c] of this.chars) if (!seen.has(key)) { this.scene.remove(c.mesh); c.mesh.skeleton.dispose(); this.chars.delete(key); }
    // ---- loot
    for (const l of this.loot) if (l) { l.n = 0; l.halo = false; l.near = 1e9; }
    let nBox = 0;
    for (const it of items) {
      if (it.hidden) continue;
      // (RB7: things further off than this aren't drawn: a shop's stock can't be seen from across the city)
      // (RB14: from high up too, unless the roofs are off for a plan picture: the roofs hide the stock anyway. That was 220 thousand triangles over the roundabout.)
      if (!it.inMyHands && (this.camera.position.y < 45 || this.roofs.visible) && (it.x-this.camera.position.x)**2 + (rz(it.z)-this.camera.position.z)**2 > LOOT_REACH**2) continue;
      if (!it.inMyHands && !this.seen(it.x, rz(it.z))) continue;
      if (!it.inMyHands && this.sight?.enabled) { const b = this.thing, c = this.camera.position; b.center.set(it.x, it.y + 0.8, rz(it.z)); if (b.center.distanceToSquared(c) > 64 && !this.clip.intersectsSphere(b)) continue; } // (RB29.2: nor what is behind you; near things stay, for their shadows)
      let l = this.loot[it.kind];
      const k = LOOT[it.kind], src = this.lootSrc[it.kind];
      if (!l && src) { l = this.loot[it.kind] = { mesh: lootMesh(src(), this.lootMat, LOOT_ROOM, "loot:" + k.id), n: 0 }; this.scene.add(l.mesh); }
      // (never skipped for want of room: the mesh is remade twice the size, which happens a handful of times a match)
      if (l && l.n >= l.mesh.instanceMatrix.count) l.mesh = lootMesh(l.mesh.geometry, this.lootMat, l.n * 2, l.mesh.name, l.mesh);
      if (!l && nBox >= this.boxRoom) { this.boxRoom *= 2; this.boxes = lootMesh(this.boxes.geometry, this.lootMat, this.boxRoom, "loot boxes", this.boxes); }
      let x = it.x, y = it.y + this.ground(it.x, it.z), z = it.z, yaw = it.yaw;
      if (it.inMyHands && eye && this.pratfall < 0.5) {
        // (RB33.1) in your hands: the arms decide where it is (hands.ts), so it can't come away from the glove; this only draws it there
        if (boardW > 0.95) continue;
        this.m4.multiplyMatrices(this.hands.mesh.matrixWorld, this.hands.thing); if (!l) this.m4.multiply(this.m5.makeScale(k.size[0], k.size[1], k.size[2]));
        { if (l) l.near = 0; const at = l ? l.n++ : nBox++, g = (l ? l.mesh : this.boxes); g.setMatrixAt(at, this.m4); const R = g.geometry.getAttribute("aRare") as THREE.InstancedBufferAttribute, F = g.geometry.getAttribute("aFx") as THREE.InstancedBufferAttribute; R.setXYZW(at, 0, 0, 0, 0); F.setX(at, 0); R.needsUpdate = F.needsUpdate = true; if (!l) this.boxes.setColorAt(at, this.boxColour[it.kind]); }
        this.released.world.copy(this.m4);
        // (and where that is in the street, at its street size: if they let go now, it flies from exactly there)
        { const r = this.released, sc = this.hands.mesh.scale.x / this.hands.mesh.scale.z; r.id = it.id; r.kind = it.kind; r.at = this.ran; r.m.copy(this.hands.thing); r.p.set(0, 0, 0).applyMatrix4(r.m); r.p.set(r.p.x * sc, r.p.y * sc, r.p.z - BACK).applyMatrix4(this.camera.matrixWorld); r.s = r.m.getMaxScaleOnAxis() * sc; r.q.setFromRotationMatrix(this.m5.extractRotation(this.m4)); }
        continue;
      } else if (y < 0.4) blob(x, 0, z, Math.max(k.size[0], k.size[2]) * 0.95);
      this.q.setFromAxisAngle(this.up, ryaw(yaw)); if (it.tilt) this.q.multiply(this.q2.setFromAxisAngle(this.v3.set(0, 0, 1), it.tilt));
      this.v3.set(x, y, rz(z)); let grow = 1;
      { const r = this.released, t = (this.ran - r.at) / 170; // (just let go of: from the hand to its own flight, and down to its own size, in a sixth of a second)
        if (t < 1 && t >= 0 && r.kind === it.kind && (it.id === r.id || it.id === -1)) { const w = t * t * (3 - 2 * t); this.v3.lerpVectors(r.p, this.v3, w); this.q2.copy(this.q); this.q.copy(r.q).slerp(this.q2, w); grow = r.s + (1 - r.s) * w; } }
      // Individual instances bypass Three's whole-mesh culling. Test the actual
      // rotated model, including off-centre models, before writing instance data.
      // Leave ground shadows independent. Held loot always follows the camera.
      if (!it.inMyHands) {
        const g = (l ? l.mesh : this.boxes).geometry;
        if (!g.boundingSphere) g.computeBoundingSphere();
        const bounds = this.itemBounds.copy(g.boundingSphere!);
        if (!l) {
          this.s3.set(k.size[0], k.size[1], k.size[2]);
          bounds.center.multiply(this.s3);
          bounds.radius *= Math.max(...k.size);
        }
        bounds.center.applyQuaternion(this.q).add(this.v3);
        // Shader expansion at maximum aim boost, scaled with placeholder boxes.
        bounds.radius += (RARE_LOOK[k.rarity][0] * 1.35 + 0.004) * (l ? 1 : Math.max(...k.size));
        if (!this.clip.intersectsSphere(bounds)) continue;
      }
      { // (RB22.3) its rarity's highlight: fading with distance, stronger on the one you're aiming at, none on what's in your hands
        const g = (l ? l.mesh : this.boxes).geometry, at = l ? l.n : nBox, R = g.getAttribute("aRare") as THREE.InstancedBufferAttribute, F = g.getAttribute("aFx") as THREE.InstancedBufferAttribute;
        const tier = k.rarity, look = RARE_LOOK[tier], cp = this.camera.position, d = Math.hypot(x - cp.x, y - cp.y, rz(z) - cp.z);
        const aimed = it.id === this.aimed, fade = it.inMyHands || it.by === "me" || it.prop || this.rareMode === "0" || k.cash <= 0 ? 0 : (1 - Math.min(1, Math.max(0, (d - RARE_FADE[0]) / (RARE_FADE[1] - RARE_FADE[0])))) * (aimed ? 1.35 : 1) * Math.min(1, Math.max(0.5, d / 4)); // (and thinner close up, where a line that wide would swamp the thing)
        const c = RARE_RGB[tier], halo = this.rareMode === "B" ? 0 : look[0] * fade + (aimed && fade > 0 ? 0.004 : 0), rim = this.rareMode === "A" ? 0 : Math.min(0.99, look[1] * fade * (it.by ? 0 : k.carry === "drag" ? 0.35 : 1)), /* (RB38.2: the glow that picks out a hammer turned a whole wardrobe pink) */ shim = this.rareMode === "A" || fade <= 0 ? 0 : look[2];
        const kept = this.kept.size > 0 && it.id > 0 && !it.prop && this.kept.has(it.id), line = kept ? 0.03 * Math.min(1, Math.max(0.5, d / 4)) : halo; // (RB43.1)
        if (l) l.near = Math.min(l.near ?? 1e9, d); if (l && line > 0.0004) l.halo = true; R.setXYZW(at, kept ? 1 : c[0], kept ? 0.2 : c[1], kept ? 0.03 : c[2], line); F.setX(at, kept ? 0.3 : shim + rim); R.needsUpdate = true; F.needsUpdate = true; }
      if (l) l.mesh.setMatrixAt(l.n++, this.m4.compose(this.v3, this.q, this.s3.set(grow, grow, grow)));
      else { this.boxes.setColorAt(nBox, this.boxColour[it.kind]); this.boxes.setMatrixAt(nBox++, this.m4.compose(this.v3, this.q, this.s3.set(k.size[0] * grow, k.size[1] * grow, k.size[2] * grow))); }
    }
    // (RB27.1: the halo's shell is the last third of each model. When every one of a kind is too far off to have a halo it was still sent through, to be thrown away)
    for (const l of this.loot) if (l) { const all = l.mesh.geometry.getAttribute("ink").count, marks = (l.mesh.geometry.userData.marks as number) ?? 0; l.mesh.geometry.setDrawRange(0, l.halo || marks ? Infinity : (l.near ?? 0) > LOOT_INK ? all / 3 : (all / 3) * 2); /* (RB43: and when the nearest of a kind is so far off that its outline is half a pixel, without it) */ l.mesh.count = l.n; l.mesh.visible = l.n > 0; l.mesh.instanceMatrix.needsUpdate = true; }
    this.boxes.count = nBox; this.boxes.visible = nBox > 0; this.boxes.instanceMatrix.needsUpdate = true;
    if (this.boxes.instanceColor) this.boxes.instanceColor.needsUpdate = true;
    // ---- impact stars
    let ns = 0;
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const p = this.bits[i];
      p.t += dt;
      if (p.t >= p.life) { this.bits.splice(i, 1); continue; }
      p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (ns >= MAX_STARS) continue;
      const eye3 = this.camera.position, sc = p.size * (1 - (p.t / p.life) ** 2) * Math.min(1, Math.hypot(p.x - eye3.x, p.y - eye3.y, rz(p.z) - eye3.z) / 1.8); // (RB35.1: one that flies past your nose doesn't fill the screen)
      this.q.setFromAxisAngle(this.up, p.t * 14 + i);
      this.stars.setColorAt(ns, p.c);
      this.stars.setMatrixAt(ns++, this.m4.compose(this.v3.set(p.x, p.y, rz(p.z)), this.q, this.s3.set(sc, sc * 1.5, sc)));
    }
    // (RB38.1) and round the head of anyone who has just been floored, going out one by one as they come round
    for (const c of this.chars.values()) { const dz = c.far || !c.mesh.visible ? 0 : c.dizzy; if (dz <= 0) continue; c.head.updateWorldMatrix(true, false); const hx = this.v3.setFromMatrixPosition(c.head.matrixWorld).x, hy = this.v3.y, hz = this.v3.z;
      for (let i = 0; i < 4 && ns < MAX_STARS; i++) { const sc = 0.055 * Math.max(0, Math.min(1, dz * 4 - i)); if (sc <= 0) continue; const a = this.ran * 0.0052 + (i * Math.PI) / 2; this.q.setFromAxisAngle(this.up, a * 2);
        this.stars.setColorAt(ns, STAR_RGB[i % 2]); this.stars.setMatrixAt(ns++, this.m4.compose(this.v3.set(hx + Math.cos(a) * 0.42, hy + 0.34 + Math.sin(a * 2 + i) * 0.05, hz + Math.sin(a) * 0.42), this.q, this.s3.set(sc, sc * 1.5, sc))); } }
    this.stars.count = ns; this.stars.visible = ns > 0;
    if (ns) { this.stars.instanceMatrix.needsUpdate = true; if (this.stars.instanceColor) this.stars.instanceColor.needsUpdate = true; }
    this.blobs.count = nBlob;
    this.blobs.instanceMatrix.needsUpdate = true;
    this.sky.position.copy(this.camera.position);
    this.sun.ready(this.renderer);
    if (this.sunlit) {
      this.look.uniforms.uIndoor.value = this.lightsOff ? 0 : 1 - 0.18 * this.hourNow.night;
      this.light(); this.shadows(dt);
    }
    this.watch.before(this.camera); if (!this.blind) { this.renderer.render(this.scene, this.camera); this.watch.after(this.renderer.info.render.calls, this.scene.children.length); }
    this.frames.push(now);
    if (this.frames.length > 400) this.frames.shift();
  }

  /** A one-off move for a player's bean (and, if it's you, your gloves): a punch, a throw, taking a hit, a wall bonk. */
  /** (RB35.1) how fast you're turning and looking up and down (radians a second), smoothed over two or three frames: a mouse moves in steps */
  private turned = { yaw: 0, pitch: 0, turn: 0, look: 0 };
  private turning(eye: Eye, dt: number): { turn: number; look: number } {
    const t = this.turned; if (dt > 0) { const dy = Math.atan2(Math.sin(eye.yaw - t.yaw), Math.cos(eye.yaw - t.yaw)) / dt, dp = (eye.pitch - t.pitch) / dt, k = 1 - Math.exp(-dt * 40); t.turn += (dy - t.turn) * k; t.look += (dp - t.look) * k; t.yaw = eye.yaw; t.pitch = eye.pitch; }
    return t;
  }
  /** (RB35.1) your punch met something */
  landed(heavy = false) { this.hands.cue("land", heavy); }
  cue(slot: number, what: "punch" | "throw" | "hit" | "bonk" | "cheer" | "fall", heavy = false, which = 0) {
    this.chars.get(slot)?.cue(what, heavy, which);
    if (slot === this.meSlot && what !== "hit" && what !== "cheer" && what !== "fall") this.hands.cue(what, heavy);
  }
  /** which of your fists is punching (-1 left, 1 right) */
  get fistSide() { return this.hands.side; }
  /** A burst of impact stars at a point (sim coordinates). */
  burst(x: number, y: number, z: number, n = 7, hex = 0xffe02e, power = 1) {
    for (let i = 0; i < n && this.bits.length < MAX_STARS; i++) {
      const a = (i / n) * Math.PI * 2 + x * 7 + z * 3, sp = (2.2 + ((i * 37) % 10) * 0.16) * power;
      this.bits.push({ x, y, z, vx: Math.cos(a) * sp, vy: 1.6 + ((i * 53) % 10) * 0.22 * power, vz: Math.sin(a) * sp, t: 0, life: 0.38 + ((i * 17) % 10) * 0.022, size: 0.055 + ((i * 29) % 10) * 0.004, c: new THREE.Color(i % 3 === 0 ? 0xffffff : hex) });
    }
  }

  /** (RB43.8) what a belly throws up as it goes: a few chips of whatever it is going over, out to the sides and streaming back. In the stars' own draw; the stars come first if there isn't room */
  spray(x: number, z: number, y: number, vx: number, vz: number, hex: number, n: number, /** your own: further out in front, where you can see them from down there */ mine = false) {
    const v = Math.hypot(vx, vz) || 1, ux = vx / v, uz = vz / v;
    for (let i = 0; i < n && this.bits.length < MAX_STARS * 0.6; i++) { const e = i % 2 ? 1 : -1, r = Math.random(), q = Math.random(), a = mine ? 1.3 + r * 1.5 : 0.3 + r * 0.9, o = mine ? 0.42 + q * 0.5 : 0.34 + q * 0.22; this.bits.push({ x: x + ux * a + uz * o * e, y: y + 0.05, z: z + uz * a - ux * o * e, vx: uz * e * (0.9 + r * 1.4) + ux * v * 0.22, vy: 1.1 + q * 1.5, vz: -ux * e * (0.9 + r * 1.4) + uz * v * 0.22, t: 0, life: 0.26 + q * 0.16, size: 0.02 + r * 0.022, c: new THREE.Color(hex) }); }
  }

  /** A free camera (the showcase, the menu's background): sim coordinates. */
  lookFrom(x: number, y: number, z: number, tx: number, ty: number, tz: number, fov = 50) {
    this.camera.fov = fov; this.camera.updateProjectionMatrix();
    this.camera.position.set(x, y, rz(z));
    this.look.haze(this.scene, y > 45 ? 6 : 1); // (a camera high over the city sees through the street's haze)
    this.camera.up.set(0, 1, 0);
    if (Math.abs(x - tx) + Math.abs(z - tz) < 0.01) this.camera.up.set(0, 0, -1); // straight down: north at the top
    this.camera.lookAt(tx, ty, rz(tz));
  }

  /** the thing last in your hands, and where it was seen, for the moment it leaves them */
  private readonly released = { world: new THREE.Matrix4(), id: 0, kind: -1, at: -1e9, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1, m: new THREE.Matrix4() };
  /** what you are holding, for the arms: how it is held, and how a heavy thing lags behind as you turn and swings back */
  /** (RB38.1) which side of you the thing you're hauling is on (-1 left to 1 right; small = it is behind you, and your arms trail back to it) */
  private hauling(items: DrawItem[], eye: Eye, held: number) { const it = held ? items.find((i) => i.id === held && !i.inMyHands) : undefined; if (!it || LOOT[it.kind].carry !== "drag") return 0; const s = Math.sin(Math.atan2(it.x - eye.x, it.z - eye.z) - eye.yaw); return Math.sign(s || 1) * Math.max(0.55, Math.min(1, Math.abs(s) * 1.6)); }
  private holding(items: DrawItem[], eye: Eye, now: number) {
    const it = items.find((i) => i.inMyHands && !i.hidden); if (!it) return { hold: null };
    let l = this.loot[it.kind]; const src = this.lootSrc[it.kind], k = LOOT[it.kind]; if (!l && src) { l = this.loot[it.kind] = { mesh: lootMesh(src(), this.lootMat, LOOT_ROOM, "loot:" + k.id), n: 0 }; this.scene.add(l.mesh); }
    const box = this.holdBox; if (l) { const g = l.mesh.geometry; if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox!); } else { box.min.set(-k.size[0] / 2, 0, -k.size[2] / 2); box.max.set(k.size[0] / 2, k.size[1], k.size[2] / 2); }
    const heavy = (k.carry === "heave" || k.carry === "drag") && !eye.still, sw = this.swing;
    if (heavy) {
      const dt = Math.min(0.05, Math.max(0, (now - sw.at) / 1000)); let turn = eye.yaw - sw.yaw; turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
      if (now - sw.at > 400) { sw.a = sw.v = 0; turn = 0; }
      sw.at = now; sw.yaw = eye.yaw; sw.a -= turn * 0.55; sw.v += (-sw.a * 70 - sw.v * 7) * dt; sw.a = Math.max(-0.5, Math.min(0.5, sw.a + sw.v * dt));
    }
    return { hold: holdOf(it.kind, box, l?.mesh.geometry.getAttribute("position")), kind: it.kind, sway: heavy ? sw.a : 0 };
  }
  /** milliseconds drawn (a test's hand-cranked clock included) */
  private ran = 0;
  /** (RB33.1, for the tests) how much of what you're holding you can see: the glove's share taken off, and what is off the edge of the screen; and where its middle and top are (0..1 across and down) */
  seenShare(): { seen: number; x: number; top: number; bottom: number; left: number; right: number } | null {
    const r = this.released, l = this.loot[r.kind]; if (!l || r.at !== this.ran) return null; const W = 384, H = Math.round(W / this.camera.aspect), rt = new THREE.WebGLRenderTarget(W, H), flat = (c: number) => new THREE.MeshBasicMaterial({ color: c }), sc = new THREE.Scene();
    const geo = l.mesh.geometry, m = new THREE.Mesh(geo, flat(0xff0000)); m.matrixAutoUpdate = false; m.matrix.copy(r.world); m.frustumCulled = false; sc.add(m); const count = geo.drawRange.count; geo.setDrawRange(0, geo.getAttribute("position").count / 3);
    const hands = this.hands.mesh, was = hands.material, home = hands.parent!, clear = this.renderer.getClearColor(new THREE.Color()), alpha = this.renderer.getClearAlpha(), px = new Uint8Array(W * H * 4), box = [1, 0, 1, 0];
    const see = () => { this.renderer.setRenderTarget(rt); this.renderer.clear(); this.renderer.render(sc, this.camera); this.renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); let n = 0; for (let i = 0; i < W * H; i++) if (px[i * 4] > 128 && px[i * 4 + 1] < 128) { n++; const X = (i % W) / W, Y = 1 - Math.floor(i / W) / H; box[0] = Math.min(box[0], X); box[1] = Math.max(box[1], X); box[2] = Math.min(box[2], Y); box[3] = Math.max(box[3], Y); } return n; };
    this.renderer.setClearColor(0, 1); const all = see(); const at = [...box]; const shell = new THREE.Group(); shell.matrixAutoUpdate = false; shell.matrix.copy(this.camera.matrixWorld); sc.add(shell); shell.add(hands); hands.material = flat(0x00ff00); const some = see(); home.add(hands); hands.material = was;
    this.renderer.setRenderTarget(null); this.renderer.setClearColor(clear, alpha); geo.setDrawRange(0, count); rt.dispose(); return { seen: all ? some / all : 0, x: (at[0] + at[1]) / 2, left: at[0], right: at[1], top: at[2], bottom: at[3] };
  }
  private readonly holdBox = new THREE.Box3(); private readonly m5 = new THREE.Matrix4(); private readonly q2 = new THREE.Quaternion();
  /** how much narrower (or wider) the view is than the one the hands were placed for */
  private fovK() { return Math.tan(this.camera.fov * Math.PI / 360) / HANDS_TAN; }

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
      seen: this.watch.seen, draws: info.render.calls, meshes, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures,
      programs: info.programs?.length ?? 0, heapMB: mem ? mem.usedJSHeapSize / 1048576 : 0, textureMB: (this.textureBytes + Picture.bytes) / 1048576,
      shadowDraws: this.sunlit ? this.sun.cost.draws : 0, shadowTriangles: this.sunlit ? this.sun.cost.triangles : 0, cityShadow: { ...this.sun.cost },
      held: { buffers: this.held.buffers / 1048576, pictures: this.held.pictures / 1048576, surfaces: this.held.surfaces / 1048576 }, insides: this.stream.loaded, insideMB: this.stream.bytes / 1048576, streamMs: this.stream.frameMs,
      yardTris: this.yardTris, charTris, assetLoadMs: this.loadMs, buildMs: this.buildMs, lootModels: this.lootModels,
    };
  }
}
