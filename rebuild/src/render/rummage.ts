// RB38: THE THINGS YOU CAN SEARCH, drawn (the rules are sim/finds.ts). Dumpsters, bins, boxes, crates and vending machines: one instanced draw for each part, near ones only, and a still one costs nothing but its
// place in the list. A lid is only ever moved by somebody's fist. What flies about (rubbish, papers, green fumes, a rubber duck) is a fixed pool, each player's own picture, and gone in a few seconds.
import * as THREE from "three";
import { Kit } from "./kit.js";
import { seal, withInk } from "./geo.js";
import { rz, ryaw } from "./world.js";
import { FINDS, GAGS, type FindKind, type FindSpot } from "../sim/finds.js";

const K = 0x22242b, STEEL = 0x9aa1aa, CARD = 0xc48f55, CARD_D = 0x9a6a3a, TAPE = 0xe6cf94, WOOD = 0xb5793f, WOOD_D = 0x7d4f29, RED = 0xc8351f, CREAM = 0xf4e6c4, GOLD = 0xe8b23a, YEL = 0xf5c62c, GREEN = 0x1f5a45;
/** the dumpsters' paint: dark green, faded blue, rusty orange, weathered grey (Blake) */
const PAINT = [0x2d6b4c, 0x3f6d94, 0xb8602c, 0x6d747c];
type Part = "dumpster" | "trim" | "lid" | "bin" | "box" | "open" | "crate" | "wreck" | "vending" | "soldout" | "washer" | "drum";
const MAKE: Record<Part, () => Kit> = {
  // (the paint is each one's own, laid over the whole mesh: so what isn't painted is a mesh of its own)
  dumpster: () => { const k = new Kit().box(1.86, 0.84, 0.98, 0, 0.6, 0, 0xffffff).box(1.94, 0.1, 1.06, 0, 1.0, 0, 0xe4e4e4); for (const x of [-0.6, -0.2, 0.2, 0.6]) k.box(0.07, 0.72, 0.05, x, 0.58, 0.5, 0xd4d4d4); return k.box(0.5, 0.2, 0.014, 0.35, 0.36, 0.49, 0xa8a8a8, 1, 0, 0, 0.1); },
  trim: () => { const k = new Kit().box(1.66, 0.06, 0.8, 0, 1.03, 0, K); for (const s of [-1, 1]) { k.box(0.1, 0.16, 0.62, s * 0.97, 0.74, 0, STEEL); for (const z of [-0.36, 0.36]) k.cyl(0.09, 0.08, s * 0.76, 0.09, z, K, "x", 1, 8); }
    return k.box(0.56, 0.3, 0.012, -0.4, 0.7, 0.532, CREAM).box(0.46, 0.05, 0.012, -0.4, 0.76, 0.542, RED).box(0.34, 0.035, 0.012, -0.4, 0.67, 0.542, K).box(0.3, 0.22, 0.02, 0.42, 0.46, 0.53, 0x8a4a22, 1, 0, 0, 0.3).box(0.42, 0.34, 0.03, 0.5, 1.1, -0.2, CARD, 1, 0.3, 0.2, 0.25); },
  // (its hinge is at the origin, along the back edge)
  lid: () => new Kit().box(0.94, 0.05, 1.08, -0.485, 0.03, 0.53, K).box(0.94, 0.05, 1.08, 0.485, 0.03, 0.53, 0x2b2e37).box(0.7, 0.04, 0.05, -0.485, 0.07, 0.3, 0x3a3e49).box(0.7, 0.04, 0.05, -0.485, 0.07, 0.72, 0x3a3e49).box(0.7, 0.04, 0.05, 0.485, 0.07, 0.3, 0x444956).box(0.7, 0.04, 0.05, 0.485, 0.07, 0.72, 0x444956),
  bin: () => { const k = new Kit().cyl(0.25, 0.86, 0, 0.46, 0, GREEN, "y", 1, 10, 0.29).cyl(0.31, 0.07, 0, 0.9, 0, 0x17463a, "y", 1, 10).cyl(0.23, 0.05, 0, 0.94, 0, K, "y", 1, 10).cyl(0.27, 0.06, 0, 0.04, 0, 0x17463a, "y", 1, 10).cyl(0.292, 0.05, 0, 0.66, 0, GOLD, "y", 1, 10, 0.296);
    return k.box(0.2, 0.12, 0.16, 0.05, 1.0, 0.02, CREAM, 1, 0.3, 0.4, 0.2).box(0.12, 0.16, 0.12, -0.1, 0.98, 0.05, RED, 1, 0.2, 0.7, 0.4); },
  box: () => new Kit().box(0.6, 0.5, 0.52, 0, 0.25, 0, CARD).box(0.61, 0.03, 0.53, 0, 0.5, 0, CARD_D).box(0.11, 0.012, 0.54, 0, 0.52, 0, TAPE).box(0.11, 0.18, 0.012, 0, 0.42, 0.266, TAPE).box(0.2, 0.13, 0.012, 0.16, 0.2, 0.266, CREAM),
  open: () => new Kit().box(0.6, 0.46, 0.03, 0, 0.23, 0.245, CARD).box(0.6, 0.46, 0.03, 0, 0.23, -0.245, CARD).box(0.03, 0.46, 0.5, 0.285, 0.23, 0, CARD_D).box(0.03, 0.46, 0.5, -0.285, 0.23, 0, CARD_D).box(0.56, 0.02, 0.48, 0, 0.03, 0, 0x5e3d20).box(0.58, 0.02, 0.26, 0, 0.42, 0.36, CARD_D, 1, 0.7).box(0.58, 0.02, 0.26, 0, 0.44, -0.36, CARD_D, 1, -0.6)
    .box(0.28, 0.02, 0.48, 0.41, 0.42, 0, CARD, 1, 0, 0, -0.6).box(0.28, 0.02, 0.48, -0.41, 0.45, 0, CARD, 1, 0, 0, 0.5),
  crate: () => { const k = new Kit().box(0.6, 0.56, 0.6, 0, 0.3, 0, WOOD_D); for (const s of [-1, 1]) { for (const y of [0.09, 0.3, 0.51]) k.box(0.66, 0.15, 0.03, 0, y, s * 0.31, WOOD).box(0.03, 0.15, 0.66, s * 0.31, y, 0, WOOD); k.box(0.08, 0.6, 0.03, -0.27, 0.3, s * 0.335, WOOD_D).box(0.08, 0.6, 0.03, 0.27, 0.3, s * 0.335, WOOD_D); } for (const z of [-0.21, 0, 0.21]) k.box(0.66, 0.03, 0.18, 0, 0.6, z, WOOD); return k; },
  wreck: () => { const k = new Kit().box(0.62, 0.05, 0.62, 0, 0.03, 0, WOOD_D); for (const [x, y, z, a, b] of [[-0.3, 0.12, 0.1, 0.5, 0.9], [0.25, 0.09, -0.2, 0.2, -0.6], [0.05, 0.08, 0.32, 0.1, 0.3], [0.3, 0.14, 0.24, -0.4, 1.4], [-0.15, 0.1, -0.28, 0.3, 2.2], [0.0, 0.16, 0.02, 0.15, 0.7]] as const) k.box(0.6, 0.03, 0.14, x, y, z, WOOD, 1, 0, b, a * 0.5); return k.box(0.62, 0.2, 0.03, 0, 0.13, -0.3, WOOD); },
  washer: () => wash(false), drum: () => wash(true),
  vending: () => vend(false), soldout: () => vend(true),
};
function vend(out: boolean): Kit { // a soda fountain's grandchild: a red cast-iron box with a brass crown, a lit window of cans, a slot and a tray
  const k = new Kit().box(0.94, 1.72, 0.72, 0, 0.9, 0, 0xa82a22).box(1.0, 0.1, 0.78, 0, 0.06, 0, K).box(1.02, 0.12, 0.8, 0, 1.78, 0, 0x7d1d1a).box(0.7, 0.12, 0.7, 0, 1.88, 0, GOLD).box(0.6, 0.98, 0.02, -0.12, 1.12, 0.365, out ? 0x23262e : 0xffeec2, out ? 1 : 0).box(0.66, 0.05, 0.05, -0.12, 1.63, 0.375, GOLD).box(0.66, 0.05, 0.05, -0.12, 0.61, 0.375, GOLD);
  if (!out) for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) k.box(0.1, 0.17, 0.03, -0.33 + c * 0.14, 0.8 + r * 0.31, 0.385, [RED, 0x2f74a8, YEL, 0x2f8f4e][(r + c * 3) % 4]); else k.box(0.42, 0.24, 0.012, -0.12, 1.2, 0.385, CREAM, 1, 0, 0, 0.12).box(0.32, 0.03, 0.012, -0.12, 1.24, 0.395, RED, 1, 0, 0, 0.12).box(0.24, 0.03, 0.012, -0.12, 1.16, 0.395, K, 1, 0, 0, 0.12);
  for (const x of [-0.12]) k.box(0.6, 0.02, 0.04, x, 0.95, 0.38, STEEL).box(0.6, 0.02, 0.04, x, 1.27, 0.38, STEEL); return k.box(0.16, 0.5, 0.03, 0.34, 1.2, 0.37, STEEL).box(0.03, 0.09, 0.012, 0.34, 1.32, 0.39, K).box(0.07, 0.07, 0.02, 0.34, 1.1, 0.39, GOLD).box(0.56, 0.2, 0.03, -0.05, 0.34, 0.365, K).box(0.6, 0.04, 0.05, -0.05, 0.45, 0.375, STEEL);
}
function wash(open: boolean): Kit { const k = new Kit().box(0.78, 1.0, 0.65, 0, 0.5, 0, 0xe9ecef).box(0.72, 0.15, 0.014, 0, 0.875, 0.33, 0x2f6a86).cyl(0.045, 0.03, 0.24, 0.875, 0.345, STEEL, "z", 1, 8).box(0.2, 0.07, 0.012, -0.2, 0.875, 0.342, CREAM).cyl(0.25, 0.04, 0, 0.47, 0.33, STEEL, "z", 1, 12).cyl(0.2, 0.05, 0, 0.47, 0.335, K, "z", 1, 12);
  if (open) k.box(0.05, 0.48, 0.42, -0.28, 0.47, 0.54, STEEL, 1, 0, 0.25).box(0.03, 0.34, 0.3, -0.25, 0.47, 0.55, 0x7fb4c4, 1, 0, 0.25).box(0.26, 0.08, 0.2, 0.02, 0.34, 0.38, 0x7a4a6e, 1, 0.5); else k.cyl(0.19, 0.03, 0, 0.47, 0.37, 0x7fb4c4, "z", 1, 12).box(0.14, 0.1, 0.012, -0.03, 0.44, 0.388, 0xb8602c, 1, 0, 0, 0.4).box(0.05, 0.12, 0.05, 0.22, 0.47, 0.37, STEEL); return k; }
/** the surprises that are a thing: they hop out and are gone */
const TOYS = { duck: () => new Kit().cyl(0.15, 0.14, 0, 0.09, 0, YEL, "y", 1, 9, 0.17).cyl(0.1, 0.13, 0, 0.23, 0.05, YEL, "y", 1, 9, 0.08).box(0.1, 0.035, 0.09, 0, 0.23, 0.16, 0xe8792a).box(0.1, 0.05, 0.08, 0, 0.16, -0.17, YEL, 1, 0.5).box(0.02, 0.035, 0.02, -0.05, 0.27, 0.13, K).box(0.02, 0.035, 0.02, 0.05, 0.27, 0.13, K),
  clock: () => new Kit().cyl(0.15, 0.08, 0, 0.18, 0, RED, "z", 1, 12).cyl(0.12, 0.09, 0, 0.18, 0, CREAM, "z", 1, 12).box(0.015, 0.09, 0.012, 0, 0.21, 0.05, K).box(0.06, 0.015, 0.012, 0.025, 0.18, 0.05, K).cyl(0.06, 0.05, -0.09, 0.34, 0, GOLD, "y", 1, 8, 0.02).cyl(0.06, 0.05, 0.09, 0.34, 0, GOLD, "y", 1, 8, 0.02).box(0.03, 0.08, 0.03, -0.08, 0.03, 0, K).box(0.03, 0.08, 0.03, 0.08, 0.03, 0, K),
  pigeon: () => new Kit().box(0.15, 0.14, 0.26, 0, 0.12, 0, 0x7d8794, 1, 0.3).box(0.1, 0.13, 0.1, 0, 0.22, 0.12, 0x5a6672).box(0.035, 0.03, 0.07, 0, 0.22, 0.19, 0xe8b23a).box(0.11, 0.03, 0.11, 0, 0.16, 0.12, 0x4f8f7a).box(0.3, 0.03, 0.15, 0.2, 0.2, 0, 0x9aa5b0).box(0.3, 0.03, 0.15, -0.2, 0.2, 0, 0x9aa5b0).box(0.1, 0.03, 0.14, 0, 0.12, -0.17, 0x3f4650),
  smaller: () => new Kit().box(0.24, 0.2, 0.22, 0, 0.1, 0, CARD).box(0.05, 0.01, 0.23, 0, 0.205, 0, TAPE), bag: () => new Kit().cyl(0.22, 0.26, 0, 0.15, 0, 0x2b2e37, "y", 1, 7, 0.17).cyl(0.17, 0.14, 0, 0.34, 0, 0x2b2e37, "y", 1, 7, 0.05).cyl(0.04, 0.08, 0, 0.44, 0, 0x3a3e49, "y", 1, 6, 0.08) };
type Toy = keyof typeof TOYS;
const BITS = 90, PUFFS = 14, COLOURS: Record<FindKind, number[]> = { dumpster: [0x2b2e37, CREAM, CARD, 0x7f9a4c, RED], bin: [CREAM, CARD, 0x2f74a8, 0x7f9a4c], box: [CREAM, 0xf0b7c6, TAPE], crate: [WOOD, WOOD_D, TAPE], vending: [RED, 0x2f74a8, STEEL], washer: [0xf4f8fa, 0xbfe3ea, CREAM] };
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; w: number; h: number; d: number; c: number; spin: number; float: boolean }

export class Rummage {
  readonly meshes: Record<Part, THREE.InstancedMesh>; private readonly bitMesh: THREE.InstancedMesh; private readonly puffMesh: THREE.InstancedMesh; private readonly toys = {} as Record<Toy, THREE.Mesh>;
  private readonly bits: Bit[] = []; private readonly puffs: Bit[] = []; private playing: { toy: Toy; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; yaw: number }[] = [];
  /** when each was last hit (s, or far in the past), and whether that hit opened it */ private readonly at: Float64Array; private readonly m = new THREE.Matrix4(); private readonly n = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly r = new THREE.Quaternion(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3(1, 1, 1); private readonly up = new THREE.Vector3(0, 1, 0); private readonly ax = new THREE.Vector3(1, 0, 0); private readonly c = new THREE.Color();
  private lastX = 1e9; private lastZ = 1e9; private next = 0; private busy = 0; private stamp = "";
  constructor(private readonly spots: readonly FindSpot[], paint: THREE.Material, scene: THREE.Scene, private readonly ground: (x: number, z: number) => number) {
    this.at = new Float64Array(spots.length).fill(-1e9); const count = (k: FindKind) => Math.max(1, spots.filter((s) => s.kind === k).length), N: Record<Part, number> = { dumpster: count("dumpster"), trim: count("dumpster"), lid: count("dumpster"), bin: count("bin"), box: count("box"), open: count("box"), crate: count("crate"), wreck: count("crate"), vending: count("vending"), soldout: count("vending"), washer: count("washer"), drum: count("washer") };
    const add = (g: THREE.BufferGeometry, n: number, name: string) => { const m = new THREE.InstancedMesh(g, paint, n); m.frustumCulled = false; m.count = 0; m.visible = false; m.name = name; for (let i = 0; i < n; i++) m.setColorAt(i, this.c.setHex(0xffffff)); scene.add(m); return m; };
    this.meshes = Object.fromEntries((Object.keys(MAKE) as Part[]).map((k) => [k, add(seal(withInk(MAKE[k]().g.build(), k === "dumpster" || k === "lid" || k === "vending" || k === "soldout" ? 0.024 : 0.018)), N[k], "search: " + k)])) as Record<Part, THREE.InstancedMesh>;
    const bit = new Kit().box(1, 1, 1, 0, 0, 0, 0xffffff), puff = new THREE.IcosahedronGeometry(0.5, 0), pk = new Kit(); puff.dispose(); pk.cyl(0.5, 0.5, 0, 0, 0, 0xffffff, "y", 1, 7, 0.36); this.bitMesh = add(seal(withInk(bit.g.build(), 0.02)), BITS, "rubbish"); this.puffMesh = add(seal(withInk(pk.g.build(), 0.03)), PUFFS, "fumes");
    for (const k of Object.keys(TOYS) as Toy[]) { const t = this.toys[k] = new THREE.Mesh(seal(withInk(TOYS[k]().g.build(), 0.014)), paint); t.visible = false; t.name = "surprise: " + k; scene.add(t); }
  }
  /** somebody hit number `i`. `opened`: it had not been searched; `gag`: which surprise; `towards`: whose head the bag is for */
  hit(i: number, opened: boolean, gag: number, now: number, towards?: { x: number; z: number }) {
    const s = this.spots[i]; if (!s) return; this.at[i] = now; this.next = 0; const f = FINDS[s.kind], fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), y = this.ground(s.x, s.z) + f.h * 0.8, x = s.x + fx * f.r * 0.5, z = s.z + fz * f.r * 0.5, rnd = Math.random;
    const throwBits = (n: number, cols: number[], w: number, h: number, d: number, sp: number, up: number, life: number, flutter = false) => { for (let k = 0; k < n; k++) { if (this.bits.length >= BITS) this.bits.shift(); const a = s.yaw + (rnd() - 0.5) * 2.6, v = sp * (0.4 + rnd()); this.bits.push({ x, y, z, vx: Math.sin(a) * v, vy: up * (0.5 + rnd() * 0.7), vz: Math.cos(a) * v, t: 0, life: life * (0.7 + rnd() * 0.5), w: w * (0.6 + rnd() * 0.8), h: h * (0.7 + rnd() * 0.6), d: d * (0.6 + rnd() * 0.8), c: cols[(rnd() * cols.length) | 0], spin: rnd() * 9, float: flutter }); } };
    if (!opened) { throwBits(2, COLOURS[s.kind], 0.07, 0.05, 0.07, 1.2, 2, 1.2); return; }
    if (s.kind === "crate") throwBits(9, [WOOD, WOOD_D], 0.36, 0.04, 0.09, 2.6, 3.4, 2.6); else throwBits(s.kind === "vending" ? 3 : 8, COLOURS[s.kind], 0.11, 0.08, 0.11, 2.2, 3.6, 2.6);
    const bubbles = (n: number) => { for (let k = 0; k < n; k++) { if (this.puffs.length >= PUFFS) this.puffs.shift(); this.puffs.push({ x: x + fx * 0.3 + (rnd() - 0.5) * 0.4, y: y - 0.25 + rnd() * 0.3, z: z + fz * 0.3 + (rnd() - 0.5) * 0.4, vx: fx * (0.4 + rnd() * 0.5) + (rnd() - 0.5) * 0.4, vy: 0.5 + rnd() * 0.7, vz: fz * (0.4 + rnd() * 0.5) + (rnd() - 0.5) * 0.4, t: -k * 0.07, life: 1.6 + rnd(), w: 0.1 + rnd() * 0.14, h: 1, d: 1, c: k % 3 ? 0xf4fbff : 0xbfe3ea, spin: rnd() * 6, float: true }); } };
    if (s.kind === "washer") bubbles(5); // (whatever else was in there, there was soap)
    const g = GAGS[gag]; if (!g) return; const toy = (t: Toy, vx: number, vy: number, vz: number) => this.playing.push({ toy: t, x, y, z, vx, vy, vz, t: 0, yaw: s.yaw });
    if (g === "duck" || g === "clock" || g === "smaller") toy(g, fx * 1.7, 4.4, fz * 1.7);
    else if (g === "pigeon") toy("pigeon", fx * 1.4, 3.4, fz * 1.4); else if (g === "bubbles") bubbles(PUFFS); else if (g === "cans") throwBits(11, [RED, 0x2f74a8, YEL, 0x2f8f4e], 0.085, 0.15, 0.085, 2.4, 2.6, 4.2);
    else if (g === "bag") { const dx = (towards?.x ?? x + fx) - x, dz = (towards?.z ?? z + fz) - z; toy("bag", dx * 1.5, 4.6, dz * 1.5); } // (up, and down on the head of whoever asked for it)
    else if (g === "papers") throwBits(26, [CREAM, 0xe9dcc0, 0xd9cdb2], 0.3, 0.008, 0.22, 2.4, 5, 3.4, true); else if (g === "packing") throwBits(30, [0xf0b7c6, CREAM, 0xbfe0ea], 0.09, 0.07, 0.09, 2.2, 5.2, 3.6);
    else if (g === "fumes") for (let k = 0; k < 9; k++) { if (this.puffs.length >= PUFFS) this.puffs.shift(); this.puffs.push({ x: x + (rnd() - 0.5) * 0.5, y: y + rnd() * 0.2, z: z + (rnd() - 0.5) * 0.5, vx: (rnd() - 0.5) * 0.5 + fx * 0.3, vy: 0.5 + rnd() * 0.5, vz: (rnd() - 0.5) * 0.5 + fz * 0.3, t: -k * 0.09, life: 2.4 + rnd(), w: 0.34 + rnd() * 0.3, h: 1, d: 1, c: k % 3 ? 0x9ccb3a : 0x7aa92c, spin: rnd() * 6, float: true }); }
  }
  /** each frame. `open`: which have been searched (the host's word) */
  update(dt: number, now: number, cam: THREE.Vector3, open: readonly boolean[], seen: (x: number, z: number) => boolean, rev: string) {
    if (now >= this.next || now < this.busy || Math.abs(cam.x - this.lastX) + Math.abs(cam.z - this.lastZ) > 1.5 || rev !== this.stamp) { this.stamp = rev; this.lay(now, cam, open, seen); }
    // ---- what is flying about
    let n = 0; for (let i = this.bits.length - 1; i >= 0; i--) { const b = this.bits[i]; b.t += dt; if (b.t >= b.life) { this.bits.splice(i, 1); continue; } const g = this.ground(b.x, b.z) + b.h / 2 + 0.01;
      if (b.y > g || b.vy > 0) { b.vy -= (b.float ? 5 : 14) * dt; if (b.float) { b.vy = Math.max(b.vy, -1.1); b.vx += Math.sin(b.t * 5 + b.spin) * dt * 2; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y <= g) { b.y = g; if (!b.float && b.vy < -2) { b.vy *= -0.3; b.vx *= 0.5; b.vz *= 0.5; } else b.vx = b.vy = b.vz = 0; } }
      const flying = b.y > g + 0.01, k = Math.min(1, (b.life - b.t) * 3); this.q.setFromAxisAngle(this.up, b.spin); if (flying) this.q.multiply(this.r.setFromAxisAngle(this.ax, b.t * 8 + b.spin)); this.bitMesh.setMatrixAt(n, this.m.compose(this.p.set(b.x, b.y, rz(b.z)), this.q, this.s.set(b.w * k, b.h * k, b.d * k))); this.bitMesh.setColorAt(n++, this.c.setHex(b.c)); }
    if (n || this.bitMesh.count) { this.bitMesh.count = n; this.bitMesh.visible = n > 0; this.bitMesh.instanceMatrix.needsUpdate = true; this.bitMesh.instanceColor!.needsUpdate = true; }
    n = 0; for (let i = this.puffs.length - 1; i >= 0; i--) { const b = this.puffs[i]; b.t += dt; if (b.t >= b.life) { this.puffs.splice(i, 1); continue; } if (b.t < 0) continue; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const k = b.w * Math.min(1, b.t * 4) * (1 + b.t * 0.35) * Math.min(1, (b.life - b.t) * 1.6); this.puffMesh.setMatrixAt(n, this.m.compose(this.p.set(b.x, b.y, rz(b.z)), this.q.setFromAxisAngle(this.up, b.spin + b.t), this.s.set(k, k, k))); this.puffMesh.setColorAt(n++, this.c.setHex(b.c)); }
    if (n || this.puffMesh.count) { this.puffMesh.count = n; this.puffMesh.visible = n > 0; this.puffMesh.instanceMatrix.needsUpdate = true; this.puffMesh.instanceColor!.needsUpdate = true; }
    for (const k of Object.keys(this.toys) as Toy[]) if (this.toys[k].visible && !this.playing.some((q) => q.toy === k)) this.toys[k].visible = false;
    for (let i = this.playing.length - 1; i >= 0; i--) { const t = this.playing[i], life = t.toy === "clock" ? 3.4 : 2.8; t.t += dt; if (t.t >= life) { this.playing.splice(i, 1); continue; } if (t.toy === "pigeon") { t.vy = 2.6 + Math.sin(t.t * 34) * 0.9; t.vx *= 1 + dt * 0.9; t.vz *= 1 + dt * 0.9; } else t.vy -= 13 * dt; /* (a pigeon goes up, and keeps going) */ t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt; const g = this.ground(t.x, t.z); if (t.y <= g) { t.y = g; t.vy = t.vy < -1.4 ? -t.vy * 0.5 : 0; t.vx *= 0.55; t.vz *= 0.55; }
      const o = this.toys[t.toy], k = Math.min(1, (life - t.t) * 4), hop = t.toy === "clock" ? Math.sin(t.t * 60) * 0.12 : t.y > g + 0.02 ? Math.sin(t.t * 9) * 0.6 : 0; o.visible = true; o.position.set(t.x, t.y, rz(t.z)); o.quaternion.setFromAxisAngle(this.up, ryaw(t.yaw) + (t.y > g + 0.02 ? t.t * 5 : 0)).multiply(this.r.setFromAxisAngle(this.ax, hop)); if (t.toy === "pigeon") { o.quaternion.setFromAxisAngle(this.up, ryaw(t.yaw)); o.scale.set(k * (0.75 + 0.35 * Math.sin(t.t * 34)), k, k); } else o.scale.setScalar(k); }
  }
  private lay(now: number, cam: THREE.Vector3, open: readonly boolean[], seen: (x: number, z: number) => boolean) {
    this.lastX = cam.x; this.lastZ = cam.z; this.next = now + 0.4; for (const k in this.meshes) this.meshes[k as Part].count = 0; let live = 0;
    const put = (k: Part, m: THREE.Matrix4, paint = 0xffffff) => { const q = this.meshes[k]; q.setMatrixAt(q.count, m); q.setColorAt(q.count++, this.c.setHex(paint)); };
    for (let i = 0; i < this.spots.length; i++) { const s = this.spots[i], z = rz(s.z), dx = s.x - cam.x, dz = z - cam.z, far = s.kind === "dumpster" || s.kind === "vending" ? 74 : 48; if (dx * dx + dz * dz > far * far || !seen(s.x, z)) continue;
      const t = now - this.at[i], full = !open[i], shake = t < 0.55 ? Math.sin(t * 46) * 0.09 * (1 - t / 0.55) : 0; if (t < 1.4) live = Math.max(live, this.at[i] + 1.4); const y = this.ground(s.x, s.z); this.q.setFromAxisAngle(this.up, ryaw(s.yaw)); this.s.set(1, 1, 1);
      const tilt = (a: number, side = 0) => { this.q.multiply(this.r.setFromAxisAngle(this.ax, a)); if (side) this.q.multiply(this.r.setFromAxisAngle(this.p.set(0, 0, 1), side)); return this.m.compose(this.p.set(s.x, y, z), this.q, this.s); };
      if (s.kind === "dumpster") { const paint = PAINT[(i * 7 + (s.cls === "low" ? 2 : 0)) % 4]; put("dumpster", tilt(0, shake * 0.6), paint); put("trim", this.m);
        const a = full ? 0.04 + Math.max(0, shake) * 0.6 : t < 0.16 ? (t / 0.16) * 2.0 : 0.62 + 1.38 * Math.exp(-(t - 0.16) * 3.2) * (0.75 + 0.25 * Math.cos((t - 0.16) * 15)); // (flies up, drops back, rests ajar)
        this.n.compose(this.p.set(0, 1.06, -0.53), this.r.setFromAxisAngle(this.ax, -a), this.s); put("lid", this.m.multiply(this.n)); }
      else if (s.kind === "bin") { const fall = full ? 0 : Math.min(1, t / 0.38) ** 2, b = fall >= 1 ? Math.max(0, 0.12 * Math.exp(-(t - 0.38) * 7) * Math.abs(Math.cos((t - 0.38) * 14))) : 0; tilt(fall * 1.5 - b, shake); if (fall > 0) { this.p.set(s.x + Math.sin(s.yaw) * 0.22 * fall, y + 0.24 * fall, rz(s.z + Math.cos(s.yaw) * 0.22 * fall)); this.m.setPosition(this.p); } put("bin", this.m); }
      else if (s.kind === "box") { const k = full ? 1 : 1 + 0.35 * Math.max(0, 1 - t / 0.25); this.s.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); put(full ? "box" : "open", tilt(0, shake)); }
      else if (s.kind === "crate") put(full ? "crate" : "wreck", tilt(0, full ? shake : 0));
      else if (s.kind === "washer") put(full ? "washer" : "drum", tilt(0, shake * 0.4));
      else put(full ? "vending" : "soldout", tilt(full ? 0 : 0.035 + shake * 0.4, shake));
    }
    this.busy = live; for (const k in this.meshes) { const q = this.meshes[k as Part]; q.visible = q.count > 0; if (q.count) { q.instanceMatrix.needsUpdate = true; q.instanceColor!.needsUpdate = true; } }
  }
}
