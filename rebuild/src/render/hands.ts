// YOUR OWN ARMS, in view (RB31.3; RB5's gloves before them). Two whole arms: shoulder, upper arm, elbow, forearm, cuff, palm, a thumb of two joints and three
// fingers of two. ONE skinned mesh, one draw. Each piece is made in its own bone's space, and every bone is placed here, once a frame: the wrist goes where the
// pose wants it, and the elbow is worked out (two-bone IK, always bending out and down). If the wrist is out of reach the SHOULDER follows: an arm never stretches.
//
// Places are in front of the camera: x right, y up, z back toward you. The arms stand BACK metres off and are looked at through a long lens (HIGH), or a glove at the
// edge of a wide view would be stretched like a flipper; the mesh is scaled so
// they land in the same place on screen at any view angle. A place on the screen is given as a share of it: `at(0.78, 0.86, depth)`.
import { PUNCH } from "../sim/tune.js";
import type { Hold } from "./grips.js";
import { extension } from "./haymaker.js";
import * as THREE from "three";
import { trs, withInk, join2 } from "./geo.js";

const L = 0, R = 1, PER = 11, HIGH = 0.4885;
/** how far off the arms stand (m), added to every place below */
export const BACK = 0.62;
/** the arm's two bones, and where the glove's knuckles and thumb begin */
const UPPER = 0.42, FORE = 0.4, WHITE = 0xf7f3ea, SHADE = 0xe9e3d5, DARK = 0x1b1420;
const KNUCKLE: [number, number, number][] = [[-0.058, 0.008, -0.138], [0, 0.02, -0.15], [0.057, 0.006, -0.136]], FA = 0.056, FB = 0.05, THUMB: [number, number, number] = [-0.062, -0.012, -0.05], TA = 0.058, TB = 0.05;
/** which bone is which (of an arm's eleven) */
const B = { upper: 0, fore: 1, hand: 2, thA: 3, thB: 4, f0: 5 };

function geometry(): THREE.BufferGeometry {
  interface Raw { pos: number[]; nrm: number[]; col: number[]; uv: number[]; si: number[]; sw: number[] }
  const body: Raw = { pos: [], nrm: [], col: [], uv: [], si: [], sw: [] }, marks: Raw = { pos: [], nrm: [], col: [], uv: [], si: [], sw: [] };
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  const add = (src: THREE.BufferGeometry, m: THREE.Matrix4, hex: number, bone: number, alpha = 1, shade = 1, to = body) => {
    const g = src.index ? src.toNonIndexed() : src, P = g.getAttribute("position"), N = g.getAttribute("normal"), c = new THREE.Color(hex).multiplyScalar(shade);
    nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      to.pos.push(v.x, v.y, v.z); to.nrm.push(n.x, n.y, n.z); to.col.push(c.r, c.g, c.b, alpha); to.uv.push(0, 0); to.si.push(bone, 0, 0, 0); to.sw.push(1, 0, 0, 0);
    }
    if (g !== src) g.dispose();
  };
  const ball = new THREE.SphereGeometry(1, 14, 10), bead = new THREE.SphereGeometry(1, 10, 7), tube = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true), roll = new THREE.TorusGeometry(1, 0.32, 7, 16), box = new THREE.BoxGeometry(1, 1, 1);
  // (a finger bone: a capsule from the joint along -z, its two ends round, so a bend never opens a gap)
  const finger = (bone: number, len: number, r: number, hex: number) => { const c = new THREE.CapsuleGeometry(r, len, 3, 9); add(c, trs(0, 0, -len / 2, Math.PI / 2, 0, 0, 1, 1, 1), hex, bone); c.dispose(); };
  for (const side of [L, R]) {
    const o = side * PER, s = side === L ? -1 : 1;
    // the sleeve takes your colour (alpha 0.5): upper arm, elbow, forearm, and a wide cuff the glove sits in
    add(tube, trs(0, 0, -UPPER / 2, Math.PI / 2, 0, 0, 0.074, UPPER, 0.074), 0xffffff, o + B.upper, 0.5, 0.88);
    add(ball, trs(0, 0, 0, 0, 0, 0, 0.09, 0.09, 0.09), 0xffffff, o + B.upper, 0.5, 0.88);
    add(ball, trs(0, 0, 0, 0, 0, 0, 0.077, 0.077, 0.077), 0xffffff, o + B.fore, 0.5, 0.88);
    { const c = new THREE.CylinderGeometry(0.066, 0.074, FORE - 0.05, 14, 1, true); add(c, trs(0, 0, -(FORE - 0.05) / 2, -Math.PI / 2, 0, 0, 1, 1, 1), 0xffffff, o + B.fore, 0.5, 0.88); c.dispose(); }
    add(roll, trs(0, 0, -FORE + 0.065, 0, 0, 0, 0.062, 0.062, 0.075), 0xffffff, o + B.fore, 0.5, 1);
    // the glove: a rolled rim over the cuff, a fat palm, a heel at the thumb's root
    add(ball, trs(0, 0, 0.012, 0, 0, 0, 0.056, 0.053, 0.06), SHADE, o + B.hand);
    add(roll, trs(0, 0, -0.012, 0, 0, 0, 0.05, 0.047, 0.055), WHITE, o + B.hand);
    add(ball, trs(0, 0.002, -0.088, 0.06, 0, 0, 0.086, 0.058, 0.084), WHITE, o + B.hand);
    add(bead, trs(-0.046 * s, -0.012, -0.056, 0, 0.5 * s, 0, 0.04, 0.042, 0.05), WHITE, o + B.hand);
    finger(o + B.thA, TA, 0.03, WHITE); finger(o + B.thB, TB, 0.031, WHITE);
    for (let f = 0; f < 3; f++) { finger(o + B.f0 + f * 2, FA, 0.0325, WHITE); finger(o + B.f0 + 1 + f * 2, FB, f === 1 ? 0.033 : 0.031, WHITE); }
    // the two darts on the back of the glove (no outline of their own)
    for (const x of [-0.015, 0.017]) add(bead, trs(x * s, 0.0585, -0.075, 0.1, 0.12 * s, 0, 0.0048, 0.004, 0.021), DARK, o + B.hand, 1, 1, marks);
  }
  for (const g of [ball, bead, tube, roll, box]) g.dispose();
  const make = (r: Raw) => { const g = new THREE.BufferGeometry(), f = (k: string, a: number[], n: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f("position", r.pos, 3); f("normal", r.nrm, 3); f("uv", r.uv, 2); f("color", r.col, 4); f("skinIndex", r.si, 4); f("skinWeight", r.sw, 4); return g; };
  const plain = make(marks); plain.setAttribute("ink", new THREE.Float32BufferAttribute(new Array(marks.pos.length / 3).fill(0), 1));
  const inked = withInk(make(body), 0.0088); inked.setAttribute("skinIndex", new THREE.Float32BufferAttribute(Array.from(inked.getAttribute("skinIndex").array), 4));
  const all = join2(inked, plain), idx = all.getAttribute("skinIndex"); all.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(Array.from(idx.array), 4));
  return all;
}

export interface HandsState {
  /** how fast you're going (m/s), the walk cycle's phase (it moves with the ground you cover), whether you're sprinting */
  speed: number; phase: number; sprint: boolean;
  /** something in your hands; winding up (0..1, or -1 = not), and whether it is a punch being wound up, not a throw; belly-sliding */
  carrying: boolean; charge: number; fist?: boolean; sliding: boolean;
  /** the landing jolt (a spring, about -1..1) */
  dip: number;
  /** the view's scale against the one the hands were placed for; the window's shape */
  k: number; aspect: number;
  reduced: boolean;
  /** off the ground, and how fast up; which way you're steering (-1..1); out of breath; on the floor; hands on a trolley's handle */
  air?: boolean; vy?: number; steer?: number; winded?: boolean; down?: boolean; push?: boolean;
  /** (RB35.1) how fast you're turning and looking up (radians a second); how close there is something solid in front of you (0: nothing near, 1: nose to it) */
  turn?: number; look?: number; near?: number;
  /** (RB38.1) hauling something along the ground: both hands on it, off to one side (-1 left, 1 right; 0 = not) */ haul?: number;
  /** what you're holding and how (grips.ts), which kind it is, and how a heavy thing is swinging as you turn (radians) */
  hold?: Hold | null; kind?: number; sway?: number;
  /** a board held up in front of you: how much it has the hands (0..1), where each glove's grip is (camera space), and how far the right hand is pulling it open */
  board?: { w: number; l: THREE.Vector3; r: THREE.Vector3; tiltL: number; tiltR: number; pull: number } | null;
}

/** fingers: how far each joint is curled (radians) and how far they're spread; the thumb: which way its two bones point (right hand; mirrored for the left) */
interface Fingers { /** the thumb's length (1 = its own: it reaches a little to get over the front of a board) */ tl: number; a: number; b: number; spread: number; tA: [number, number, number]; tB: [number, number, number] }
const FIST: Fingers = { tl: 1, a: 1.42, b: 1.75, spread: 0, tA: [-0.12, -0.86, -0.5], tB: [0.86, -0.42, -0.42] };
const LOOSE: Fingers = { tl: 1, a: 1.3, b: 1.6, spread: 0.03, tA: [-0.25, -0.8, -0.55], tB: [0.74, -0.4, -0.55] };
const OPEN: Fingers = { tl: 1, a: 0.12, b: 0.2, spread: 0.24, tA: [-0.85, -0.12, -0.55], tB: [-0.5, -0.1, -0.85] };
/** a board between them: the fingers flat behind, the thumb over the front */
const GRIP: Fingers = { tl: 1.1, a: 0.1, b: 0.24, spread: 0.1, tA: [-0.02, -0.92, -0.42], tB: [0.1, 0.02, -1] };
/** a hand at ease: the fingers just bent, the thumb lying alongside. The left is a little more open than the right */
const REST_L: Fingers = { tl: 1, a: 0.34, b: 0.62, spread: 0.17, tA: [-0.66, -0.42, -0.62], tB: [0.06, -0.42, -0.9] }, REST_R: Fingers = { tl: 1, a: 0.46, b: 0.72, spread: 0.13, tA: [-0.6, -0.5, -0.62], tB: [0.16, -0.46, -0.88] };
/** running: loose fists, thumbs on top */
const JOG: Fingers = { tl: 1, a: 1.2, b: 1.45, spread: 0.02, tA: [-0.42, -0.62, -0.66], tB: [0.5, -0.4, -0.76] };
/** round a handle */
const WRAP: Fingers = { tl: 1, a: 1.18, b: 1.5, spread: 0.01, tA: [-0.36, -0.7, -0.62], tB: [0.62, -0.62, -0.48] };
/** how big a glove with something in it is drawn: smaller, so the thing is what you see */
const HAND = 0.98, HAND2 = 0.9, REST = 1.12, HANDT = 0.84; /* (RB34: round a pistol grip the fist covers what you're showing: smaller still) */
const handSize = (g: Hold) => (g.two ? HAND2 : g.grip === "tool" || g.grip === "long" ? HANDT : HAND);
/** an open hand with something sitting on it: the fingers go under and away, the thumb up its side */
const PALM: Fingers = { tl: 1, a: 0.16, b: 0.5, spread: 0.13, tA: [-0.72, -0.5, -0.5], tB: [-0.2, -0.72, -0.66] };
/** two fingers and a thumb on the cover's edge */
const PULL: Fingers = { tl: 1, a: 0.55, b: 0.8, spread: 0.02, tA: [-0.1, -0.95, -0.35], tB: [0.25, -0.2, -0.95] };

/** the glove's place, its turn away from the guard (rx tips the knuckles away from you, ry turns it in, rz rolls it), its size, its fingers; `flat`: 0 = the guard (knuckles up, thumb and fingers toward you), 1 = palm down, knuckles forward */
interface Arm { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number; flat: number; f: Fingers; /** how much its turn is the grip's, not the pose's, and that turn */ hold: number; hq: THREE.Quaternion; /** (RB34) running: how much the fist is locked in line with the forearm (0..1), and where the swing has the shoulder (-1 back .. 1 forward) */ lock: number; swing: number }
/** (RB34) a sprint: how far the fist goes forward and back (m), climbs and sits (shares of the screen's height), comes across (m); and how far the shoulder goes, which is what tips the forearm */
const RUN = { reach: 0.075, rise: -0.001, up: 0.05, across: 0.018, sx: -0.06, sy: -0.12, sz: 0.07, lift: 0.11, walk: 0.3 };
/** the gloves are drawn this much bigger than the arms they are on: they are cartoon gloves */
const BIG = 1.24;
/** (RB35.1) WEIGHT: each arm, and whatever is in it, hangs on a spring. Turn and it trails after you; stop and it carries on a moment and swings back; leave the ground, land, get hit, land a punch: it is thrown about
 *  and settles. Taken in slices of a 240th of a second, so it moves the same at 30 frames a second and at 300. `soft`: a heavy thing is slower to follow and slower to stop */
export class Weight {
  readonly p = [0, 0, 0]; readonly v = [0, 0, 0];
  constructor(private readonly k: number, private readonly d: number) {}
  kick(x: number, y: number, z: number) { this.v[0] += x; this.v[1] += y; this.v[2] += z; }
  step(dt: number, fx: number, fy: number, fz: number, soft = 1) {
    const f = [fx, fy, fz], k = this.k * soft, d = this.d * Math.sqrt(soft); for (let left = Math.min(dt, 0.25); left > 1e-9;) { const h = Math.min(1 / 240, left); left -= h; for (let i = 0; i < 3; i++) { this.v[i] += (f[i] - k * this.p[i] - d * this.v[i]) * h; this.p[i] += this.v[i] * h; } }
    for (let i = 0; i < 3; i++) if (!Number.isFinite(this.p[i] + this.v[i])) this.p[i] = this.v[i] = 0; else this.p[i] = Math.max(-SWAY.most, Math.min(SWAY.most, this.p[i]));
  }
  still() { this.p.fill(0); this.v.fill(0); }
}
/** how far turning (per radian a second) and looking up or down drags them; how much of a change of speed, and of a jump or a landing, they feel (m/s each per m/s); the furthest they ever trail (m) */
const SWAY = { turn: 1.7, look: 1.1, go: 0.1, fall: 0.075, most: 0.085 };
const ease = (cur: number, to: number, rate: number, dt: number) => cur + (to - cur) * (1 - Math.exp(-dt * rate)), smooth = (t: number) => t * t * (3 - 2 * t), clamp = (t: number) => Math.max(0, Math.min(1, t));

export class Hands {
  readonly mesh: THREE.SkinnedMesh;
  private bones: THREE.Bone[] = [];
  private up = 0; private slide = 0; private wind = 0; private go = 0; private run = 0; private airT = 0; private tired = 0; private push = 0; private haul = 0; private lean = 0; private flail = 0; private rise = 9; private near = 0; private hitT = 9; private lastGo = 0; private lastVy = 0; private readonly sway = [new Weight(112, 9.6), new Weight(140, 10.8)]; private readonly heft = new Weight(120, 10); private readonly fidget: Fingers = structuredClone(LOOSE);
  /** (RB33.1) THE THING IN YOUR HAND: this decides where it is, and the glove goes where it is held, so the two are never apart. `thing`: from its model to the arms' space. */
  readonly thing = new THREE.Matrix4(); private pose = { p: new THREE.Vector3(), q: new THREE.Quaternion(), tilt: new THREE.Quaternion() }; private kind = -1; private drawn = 0; private was: Hold | null = null;
  private heavy = false;
  private punchT = 9; private throwT = 9; private bonkT = 9; private fist = R;
  private t = 0;
  /** the fingers as they are now: they always move on from here, whatever the pose becomes */
  private fing: [Fingers, Fingers] = [structuredClone(LOOSE), structuredClone(LOOSE)];
  /** where each wrist ended up (camera space, before the view's scale), for tests */
  readonly wrist = [new THREE.Vector3(), new THREE.Vector3()]; readonly elbow = [new THREE.Vector3(), new THREE.Vector3()]; readonly shoulder = [new THREE.Vector3(), new THREE.Vector3()];

  constructor(material: THREE.Material) {
    for (let i = 0; i < PER * 2; i++) { const b = new THREE.Bone(); b.matrixAutoUpdate = false; this.bones.push(b); }
    this.mesh = new THREE.SkinnedMesh(geometry(), material);
    this.mesh.add(...this.bones);
    this.mesh.bind(new THREE.Skeleton(this.bones, this.bones.map(() => new THREE.Matrix4())));
    this.mesh.frustumCulled = false;
    this.mesh.name = "hands";
  }

  /** A punch (the fists take turns), a throw, a bonk off a wall. */
  cue(what: "punch" | "throw" | "bonk" | "land", heavy = false) {
    if (what === "land") { this.hitT = 0; this.sway[this.fist].kick(0, 0.25, heavy ? 1.9 : 1.3); this.sway[1 - this.fist].kick(0, -0.2, 0.3); return; } // (RB35.1: it met something: it stops dead and comes back off it)
    if (what === "punch") { this.hitT = 9; this.heavy = heavy; if (heavy) this.wind = 0; this.punchT = 0; this.fist = this.fist === R ? L : R; }
    else if (what === "throw") this.throwT = 0;
    else this.bonkT = 0;
  }
  /** which fist is (or was last) punching: -1 left, 1 right */
  get side() { return this.fist === R ? 1 : -1; }
  /** (RB34) which arm draws back for what is being wound up: a punch is thrown by the fist whose turn is NEXT (`cue` moves on to it), a thing out of a pocket always by the right. The arm you see cocked is the arm that goes */
  private cocks = R;

  private readonly arm: Arm = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: BIG, flat: 0, f: LOOSE, hold: 0, hq: new THREE.Quaternion(), lock: 0, swing: 0 };
  private readonly m = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
  private readonly v = Array.from({ length: 10 }, () => new THREE.Vector3()); private readonly q = new THREE.Quaternion(); private readonly q2 = new THREE.Quaternion(); private readonly e = new THREE.Euler();

  update(dt: number, s: HandsState) {
    const E = (cur: number, to: number, rate: number) => ease(cur, to, rate, dt), still = s.reduced ? 0 : 1;
    this.t += dt; this.punchT += dt; this.throwT += dt; this.bonkT += dt; this.rise += dt;
    this.up = E(this.up, s.carrying ? 1 : 0, 11); this.push = E(this.push, s.push ? 1 : 0, 11); this.haul = E(this.haul, s.haul ?? 0, 8);
    this.slide = E(this.slide, s.sliding ? 1 : 0, 15);
    this.wind = E(this.wind, s.charge >= 0 ? Math.max(0.15, s.charge) : 0, s.charge >= 0 ? 14 : 30);
    // (how fast you ARE going, not how fast you're trying to: against a wall the arms stop)
    this.go = E(this.go, Math.min(1, s.speed / 6), 10); this.run = E(this.run, s.sprint ? Math.min(1.25, s.speed / 7.5) : 0, 9);
    if (s.charge >= 0) this.cocks = s.fist ? (this.fist === R ? L : R) : R;
    this.airT = s.air ? this.airT + dt : 0; this.tired = E(this.tired, s.winded ? 1 : 0, 4); this.lean = E(this.lean, s.steer ?? 0, 8);
    if (s.down) this.rise = 0; this.flail = E(this.flail, s.down ? 1 : 0, 14);
    this.hitT += dt; this.near = E(this.near, s.near ?? 0, 14);
    // (RB35.1) what throws the arms about: turning, speeding up and stopping, leaving the ground and meeting it again
    { const speed = s.down ? this.lastGo : s.speed, vy = s.air ? s.vy ?? 0 : 0, dv = Math.max(-7, Math.min(7, speed - this.lastGo)), dy = Math.max(-9, Math.min(9, vy - this.lastVy)); this.lastGo = speed; this.lastVy = vy;
      const T = SWAY, fx = Math.max(-7, Math.min(7, s.turn ?? 0)) * -T.turn, fy = Math.max(-5, Math.min(5, s.look ?? 0)) * -T.look, soft = this.was?.grip === "drag" ? 0.45 : this.was?.two ? 0.55 : 0.85, thump = Math.abs(dy) > 1.2 ? dy : 0;
      if (still) { for (const w of [...this.sway, this.heft]) { w.kick(0, -thump * T.fall, dv * T.go); } this.sway[L].step(dt, fx, fy, 0); this.sway[R].step(dt, fx, fy, 0); this.heft.step(dt, fx * 0.8, fy * 0.8, 0, soft); } else for (const w of [...this.sway, this.heft]) w.still(); }
    this.mesh.scale.set(s.k, s.k, 1);
    const ph = s.phase * 0.5, wide = HIGH * Math.min(2.4, Math.max(1.2, s.aspect)), breath = Math.sin(this.t * (1.5 + this.tired * 3.2)), a = this.arm;
    this.lay(dt, s, ph, wide, breath, still);
    for (const i of [L, R]) {
      const x = i === L ? -1 : 1, held = s.hold ?? this.was, busy = held ? this.up * (held.two || i === R ? 1 : 0) : 0;
      // ---- at rest: a glove at 22% and 78% of the way across, hanging in the bottom quarter, half open, the backs of the hands to you: arms at ease, not a boxer's guard. Never quite a matching pair
      const deep = 0.62; let f: Fingers = i === L ? REST_L : REST_R; a.hold = 0; a.lock = 0; a.swing = 0;
      a.x = x * (i === L ? 0.6 : 0.575) * wide * (deep + BACK); a.y = (i === L ? -0.835 : -0.8) * HIGH * (deep + BACK); a.z = -deep; a.rx = 0; a.ry = i === L ? 0.1 : 0.02; a.rz = i === L ? 0.1 : 0; a.s = REST; a.flat = i === L ? 0.86 : 0.78;
      a.y += breath * (0.004 + 0.012 * this.tired) * still + s.dip * 0.05 - 0.07 * this.tired; a.rx += 0.35 * this.tired;
      // (RB35.1) nobody stands with two hands in step: each drifts a little by itself, and now and then the fingers close and open
      { const calm = still * (1 - clamp(this.go * 1.4)) * (1 - busy), o = i * 2.1; a.x += Math.sin(this.t * 0.53 + o) * 0.004 * calm; a.y += Math.sin(this.t * 0.79 + o * 1.7) * 0.0035 * calm; a.rz += Math.sin(this.t * 0.41 + o) * 0.03 * calm; const curl = calm * smooth(clamp((Math.sin(this.t * 0.62 + i * 2.6) - 0.86) / 0.1)); if (curl > 0.01) { const q = this.fidget; q.a = f.a + 0.55 * curl; q.b = f.b + 0.6 * curl; q.spread = f.spread * (1 - 0.7 * curl); q.tl = f.tl; for (let j = 0; j < 3; j++) { q.tA[j] = f.tA[j]; q.tB[j] = f.tB[j]; } f = q; } }
      { const w = this.sway[i].p; a.x += w[0]; a.y += w[1]; a.z += w[2]; a.rz -= w[0] * x * 1.6; a.rx -= w[1] * 1.8; a.ry += w[0] * x * 1.2; a.z += 0.07 * this.near; a.y -= 0.045 * this.near; }
      // ---- on foot (RB33.1): one glove up as the other goes down, once a pair of steps, by the ground you really cover. Walking it is a swing you feel more than see (1.2% of the screen each way);
      // sprinting the elbows bend and the arms PUMP: up and in as it comes forward, down and back past the hip. (RB34, Blake: "the wrists move a little bit too much. I want to see a bit more arm movement") So the
      // fist is LOCKED in line with the forearm, and it's the forearm, the elbow and the shoulder that do the swinging (`place`). The camera has almost none of it.
      { const w = Math.sin(ph + (i === L ? 0 : Math.PI)), l = Math.sin(ph + (i === L ? 0 : Math.PI) - 0.55), run = clamp(this.run), walk = this.go * (1 - run) * still, pump = this.run * still, free = 1 - Math.max(busy, this.push), hi = HIGH * (deep + BACK) * 2;
        a.y += (w * 0.006 * walk + (w * RUN.rise + RUN.up) * pump) * hi * free; a.z -= (w * 0.0235 * walk + w * RUN.reach * pump) * free; /* (a hand going forward climbs the screen by itself: that is most of the rise) */ a.x += x * (0.585 * wide * 0.8 * (w * 0.0235 * walk + w * RUN.reach * pump) - (w * RUN.across + 0.03) * pump) * free;
        a.rx += l * 0.07 * walk * free; a.rz += l * 0.045 * walk * free; a.lock = clamp(pump * 1.1) * free; a.swing = w * (pump + RUN.walk * walk) * free; if (pump > 0.4 && free > 0.5) f = JOG; }
      // ---- in the air: a lift as you leave the ground, fingers spread on a long fall
      if (this.airT > 0 && still) { const lift = clamp(this.airT / 0.12), fall = clamp((this.airT - 0.32) / 0.25) * ((s.vy ?? 0) < 1 ? 1 : 0); a.y += 0.05 * lift + 0.06 * fall; a.x += x * 0.05 * fall; a.rz -= 0.2 * fall; if (fall > 0.3) f = OPEN; }
      if (this.push > 0.01) { const u = this.push; a.x += (x * 0.25 - a.x) * u; a.y += (-0.4 + Math.sin(ph * 2) * 0.006 * this.go * still - a.y) * u; a.z += (-0.7 - a.z) * u; a.flat += (1 - a.flat) * u; a.rx *= 1 - u; if (u > 0.4) f = FIST; }
      // ---- hauling (RB38.1): both hands on it, low and to the side it is on, heaving in turn; the thing itself is out there on the ground, at its own size
      if (Math.abs(this.haul) > 0.01) { const u = Math.min(1, Math.abs(this.haul)), sd = Math.sign(this.haul), tug = Math.sin(ph * 2) * this.go * still, own = i === (sd > 0 ? R : L); a.x += (sd * (own ? 0.62 : 0.27) * wide * (deep + BACK) - a.x) * u; a.y += (-0.36 - (own ? 0 : 0.03) + 0.012 * tug - a.y) * u; a.z += (-0.7 + 0.035 * tug * (own ? 1 : -1) - a.z) * u; a.flat += (1 - a.flat) * u; a.rx *= 1 - u; a.rz += (-0.3 * sd * x - a.rz) * u; a.lock *= 1 - u; if (u > 0.4) f = WRAP; }
      // ---- something in your hand: the glove goes where the thing is held, wherever the thing is (`lay`)
      if (busy > 0.001 && held) { const g = this.glove(i, x, held); a.x += (g.x - a.x) * busy; a.y += (g.y - a.y) * busy; a.z += (g.z - a.z) * busy; a.s += (handSize(held) - a.s) * busy; a.hold = busy; a.rx *= 1 - busy; a.ry *= 1 - busy; a.rz *= 1 - busy; if (busy > 0.3) f = held.grip === "tool" || held.grip === "long" ? WRAP : PALM; }
      // ---- cocking a bare fist, or a pocket thing: one arm's work (with something in the hand, `lay` takes it back and the glove goes along)
      if (!held && this.wind > 0.01) { const lead = i === this.cocks ? 1 : 0.2, w = this.wind * lead; a.x += x * 0.03 * w; a.y += 0.13 * w; a.z += 0.1 * w; a.rx -= 0.3 * w; if (w > 0.2) f = FIST; }
      // ---- letting go: through where it was let go of, fingers open, a little past, then home
      if (this.throwT < 0.42) { const p = this.throwT, o = p < 0.06 ? p / 0.06 : Math.max(0, 1 - (p - 0.06) / 0.36), e = smooth(o), lead = this.two || i === R ? 1 : 0.15, mid = this.two ? x * 0.2 : 0.16; a.x += (mid - a.x) * e * lead; a.y += (-0.2 - a.y) * e * lead; a.z += (-1.02 - a.z) * e * lead; a.flat += (1 - a.flat) * e * lead; a.rx += 0.25 * e * lead; if (p < 0.26 && lead === 1) f = OPEN; }
      // ---- the belly slide: both arms out in front, low, like a diver, leaning with the steering; the palms brace as you stop
      if (this.slide > 0.01) { const u = this.slide, wob = still * Math.sin(this.t * 19 + i * 2) * 0.006; a.x += (x * 0.36 + this.lean * 0.09 + wob - a.x) * u; a.y += (-0.45 + this.lean * x * -0.03 + wob - a.y) * u; a.z += (-0.98 - a.z) * u; a.flat += (1 - a.flat) * u; a.rx += (-0.12 - a.rx) * u; a.ry += (0.05 - this.lean * x * 0.3 - a.ry) * u; a.rz *= 1 - u; if (u > 0.35) f = OPEN; }
      // ---- a punch: the fist draws back for a tenth of a second, the shoulder drives it to the middle, it hangs, it comes home. The fist lands when the host says it does
      if (this.punchT < 0.5) {
        f = FIST;
        if (i === this.fist) {
          const p = this.punchT, back = !this.heavy && p < PUNCH.windup ? Math.sin((p / PUNCH.windup) * Math.PI * 0.5) : 0, o = p < PUNCH.windup ? 0 : p < 0.15 ? (p - PUNCH.windup) / 0.05 : p < 0.2 ? 1 : Math.max(0, 1 - (p - 0.2) / 0.28), e = this.heavy ? extension(p) : smooth(o);
          a.x += x * 0.03 * back; a.y -= 0.02 * back; a.z += 0.09 * back;
          a.x += (x * 0.075 - a.x) * e; a.y += (-0.17 - a.y) * e; a.z += (-1.04 - a.z) * e; a.flat += (1 - a.flat) * e; a.rx *= 1 - e; a.rz += (-0.25 - a.rz) * e;
          { const over = this.hitT > 1 ? smooth(clamp((p - 0.14) / 0.07)) * (1 - smooth(clamp((p - 0.24) / 0.2))) : 0; a.z -= 0.075 * over; a.x -= x * 0.045 * over; a.y -= 0.025 * over; a.rz -= 0.22 * over; } // (RB35.1: nothing there: it goes on past)
          if (this.hitT < 0.16 && still) { const u = 1 - this.hitT / 0.16; a.x += Math.sin(this.hitT * 95) * 0.012 * u; a.s *= 1 + 0.1 * u; }
          if (this.heavy) { const cocked = Math.max(0, 1 - p / PUNCH.haymakerWindup) ** 2; a.s = BIG * (1 + 0.45 * Math.max(0, e)); a.x += x * 0.03 * cocked; a.y += 0.14 * cocked; a.z += 0.12 * cocked; a.rx -= 0.3 * cocked; }
        } else { const g = Math.max(0, 1 - this.punchT / 0.4); a.x -= x * 0.05 * g; a.y += 0.06 * g; a.z += 0.03 * g; } // (the other one guards)
      }
      // ---- bonk: hands thrown up. On the floor: a loose flail; then the palms push you up again
      if (this.bonkT < 0.5) { const u = Math.sin((this.bonkT / 0.5) * Math.PI); a.x += x * 0.06 * u; a.y += 0.24 * u; a.z += 0.05 * u; a.rx -= 0.4 * u; if (u > 0.3) f = OPEN; }
      if (this.flail > 0.01) { const u = this.flail, w = still * u; a.y += (0.16 + Math.sin(this.t * 9 + i * 2.1) * 0.07) * w; a.x += x * 0.03 * w + Math.sin(this.t * 7.3 + i) * 0.03 * w; a.rz += Math.sin(this.t * 8 + i * 3) * 0.3 * w; f = OPEN; }
      else if (this.rise > 0 && this.rise < 0.42) { const u = Math.sin((this.rise / 0.42) * Math.PI); a.x -= x * 0.16 * u; a.y -= 0.03 * u; a.z -= 0.1 * u; a.flat += (1 - a.flat) * u; f = OPEN; }
      // ---- a board in front of you: these win over everything above, from wherever the hands are
      const b = s.board, bw = b ? b.w : 0; let turn = 0;
      if (b && bw > 0) {
        const g = i === L ? b.l : b.r, u = smooth(clamp(bw)); turn = u;
        a.x += (g.x / s.k + x * 0.116 - a.x) * u; a.y += (g.y / s.k - 0.115 - a.y) * u; a.z += (g.z + BACK - 0.056 - a.z) * u; a.s += (1.5 - a.s) * u;
        f = bw < 0.3 ? OPEN : i === R && b.pull > 0.3 ? PULL : GRIP;
      }
      this.fingers(i, f, dt, bw > 0 ? 30 : this.punchT < 0.3 ? 40 : 16);
      this.place(i, x, a, turn, b ? (i === L ? b.tiltL : b.tiltR) : 0, wide);
    }
  }

  /** the thing you let go of last needed both hands */
  private two = false;
  /** WHERE THE THING IS. One in the hand stands low and to the right, clear of the crosshair, the hotbar and the map; one in both arms low in the middle. Everything it does, the glove does too. */
  private lay(dt: number, s: HandsState, ph: number, wide: number, breath: number, still: number) {
    const h = s.carrying ? s.hold ?? null : null, P = this.pose; if (h) { if (this.kind !== s.kind) { this.kind = s.kind ?? -1; this.drawn = 0; } this.was = h; this.two = h.two; } else { this.kind = -1; if (this.up < 0.02) this.was = null; }
    const g = this.was; if (!g) return; this.drawn = Math.min(1, this.drawn + dt / 0.17);
    const depth = 0.62 + BACK, high = HIGH * depth, w = Math.sin(ph + Math.PI), run = clamp(this.run), walk = this.go * (1 - run) * still, pump = this.run * still, wind = clamp(this.wind), heft = g.grip === "drag" ? 0.55 : 1;
    // (its top edge is what is fixed: however tall it is, the middle of the screen stays clear)
    if (g.two) P.p.set(0, (g.grip === "drag" ? -0.19 : -0.14) * high - g.hy, -0.62); // (RB35.1: its bottom edge clears the row of pockets)
    else P.p.set((g.grip === "tool" ? 0.28 : g.grip === "long" ? 0.36 : 0.38) * wide * depth, Math.max(-0.12 * high - g.hy, -0.56 * high), -0.62);
    P.p.y -= (1 - smooth(this.drawn)) * 0.4; // (it comes up from below: out of a pocket, off a shelf, or in place of the last one)
    P.p.y += (breath * (0.003 + 0.008 * this.tired) + (g.two ? Math.abs(Math.sin(ph)) * 0.012 * heft * this.go : w * 0.009 * walk + w * 0.02 * pump)) * still * (g.two ? 1 : 1.2) + s.dip * 0.05 - 0.05 * this.tired - (this.airT > 0 ? -0.025 * clamp(this.airT / 0.12) * still : 0);
    P.p.z -= w * 0.03 * pump * (g.two ? 0 : 1); P.p.x += (g.two ? Math.sin(ph) * 0.01 * this.go * still : 0) + Math.sin(s.sway ?? 0) * 0.22;
    { const w = this.heft.p; P.p.x += w[0]; P.p.y += w[1]; P.p.z += w[2]; }
    // (RB35.1) nose to a wall: you bring it in to your chest, and tip it up
    const near = this.near * (1 - wind); P.p.z += (g.two ? 0.05 : 0.08) * near; P.p.y -= 0.05 * near;
    // (RB35.1) A STRUGGLE: something that needs both arms never sits still in them. It rolls from side to side as you go, and every few seconds it slips and you hitch it up again
    let slip = 0, roll = 0; if (g.two && still) { const w = 0.35 + 0.65 * this.go, hard = g.grip === "drag" ? 1.25 : 1, c = (this.t % 3.9) / 3.9; slip = (c > 0.82 ? Math.sin(((c - 0.82) / 0.18) * Math.PI) : 0) * w * hard; roll = (Math.sin(this.t * 1.9) * 0.6 + Math.sin(this.t * 3.1) * 0.4) * 0.028 * w * hard; P.p.y -= 0.028 * slip; P.p.x += roll * 0.25; }
    // THE WIND-UP: back, up and out a little, leaning away; never out of sight, never over the crosshair, and only the faintest tremble at the very top
    const e = smooth(wind), buzz = still * Math.sin(this.t * 38) * 0.0022 * clamp((wind - 0.75) * 4);
    P.p.x += (g.two ? 0 : 0.015 * e) + buzz; P.p.y += (g.two ? 0.035 : 0.05) * e; P.p.z += (g.two ? 0.1 : 0.13) * e;
    P.tilt.setFromEuler(this.e.set((g.two ? 0.2 : 0.34) * e + 0.05 * w * pump + 0.28 * near - this.heft.p[1] * 1.5, (s.sway ?? 0) * 0.8, (g.two ? 0 : -0.2 * e) + 0.03 * w * (walk + pump) + roll + 0.05 * slip - this.heft.p[0] * 1.3, "XYZ"));
    P.q.copy(P.tilt).multiply(g.q);
    this.thing.compose(P.p, P.q, this.v[9].setScalar(g.scale)); this.thing.multiply(this.m[3].makeTranslation(-g.mid.x, -g.mid.y, -g.mid.z));
  }
  private readonly at = new THREE.Vector3();
  /** where the wrist goes to hold it there, and (in `arm.hq`) how the hand is turned */
  private glove(i: number, x: number, g: Hold): THREE.Vector3 {
    const P = this.pose, [, , D, , , U] = this.v, M = this.m[1], o = this.at, fist = g.grip === "tool" || g.grip === "long";
    if (fist) { D.set(-0.42 * x, 0.12, -0.9).normalize(); U.set(0.9 * x, 0, -0.42).normalize(); } // (a fist, thumb up, seen from behind: the handle goes through it)
    else if (g.two) { D.set(-0.62 * x, 0.22, -0.75).normalize(); U.set(0.6 * x, -0.78, 0.1).normalize(); } // (a palm under each bottom corner, facing in and up)
    else { D.set(-0.5 * x, 0.2, -0.84).normalize(); U.set(0.3 * x, -0.94, -0.1).normalize(); } // (a palm under it)
    this.along(M, o.set(0, 0, 0), D, U); const q = this.arm.hq.setFromRotationMatrix(M); if (g.lean) q.premultiply(this.q2.setFromAxisAngle(D.set(0, 0, 1), g.lean)); q.premultiply(P.tilt);
    if (fist) o.copy(g.hand).applyQuaternion(P.tilt).add(P.p).sub(D.set(0.004 * x, -0.05, -0.16).multiplyScalar(handSize(g)).applyQuaternion(q));
    else { o.set(g.two ? x * Math.max(0.13, g.hx * 0.86) : 0.02, g.two ? Math.max(g.under[x < 0 ? 0 : 1] + 0.03, -0.66 * HIGH * 1.24 - P.p.y) : g.hand.y, g.two ? 0.05 : 0.02).applyQuaternion(P.tilt).add(P.p).sub(D.set(0, -0.055, g.two ? -0.1 : -0.1).multiplyScalar(g.two ? HAND2 : HAND).applyQuaternion(q)); }
    return o;
  }

  private fingers(i: number, to: Fingers, dt: number, rate: number) {
    const c = this.fing[i], k = 1 - Math.exp(-dt * rate); c.a += (to.a - c.a) * k; c.b += (to.b - c.b) * k; c.spread += (to.spread - c.spread) * k; c.tl += (to.tl - c.tl) * k;
    for (let j = 0; j < 3; j++) { c.tA[j] += (to.tA[j] - c.tA[j]) * k; c.tB[j] += (to.tB[j] - c.tB[j]) * k; }
  }

  /** a bone from `p` along `d` (its -z), its back toward `up` */
  private along(out: THREE.Matrix4, p: THREE.Vector3, d: THREE.Vector3, up: THREE.Vector3) {
    const [, , , , , , X, Y, Z] = this.v; Z.copy(d).negate().normalize(); X.crossVectors(up, Z); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X);
    out.makeBasis(X, Y, Z).setPosition(p);
  }

  private place(i: number, x: number, a: Arm, board: number, tilt: number, wide: number) {
    const o = i * PER, [S, W, D, E, P, U] = this.v, bone = (n: number) => this.bones[o + n].matrix, [H, M, T] = this.m;
    // the glove's turn: its own, or (on a board) palm toward you behind the edge, fingers in and up
    // (at guard: knuckles up and a little in, the back of the glove outward and away, so you see your thumb and your fingers; flat: knuckles forward, back up)
    D.set(-0.3 * x, 0.9, -0.42).normalize(); U.set(0.62 * x, 0.18, -0.6).normalize(); this.along(M, P.set(0, 0, 0), D, U); this.q.setFromRotationMatrix(M);
    if (a.flat > 0) { D.set(-0.16 * x, 0.1, -1).normalize(); U.set(0.12 * x, 1, 0.1).normalize(); this.along(M, P, D, U); this.q2.setFromRotationMatrix(M); this.q.slerp(this.q2, Math.min(1, a.flat)); }
    this.q2.setFromEuler(this.e.set(-a.rx, a.ry * x, a.rz * x, "YXZ")); this.q.premultiply(this.q2);
    if (a.hold > 0) this.q.slerp(a.hq, a.hold);
    if (board > 0) { // (the same turn, mirrored, for each hand: fingers toward the middle and up, the back of the glove away from you)
      D.set(-0.84 * x, 0.5, -0.2).normalize(); U.set(-0.1 * x, 0.12, -1).normalize(); this.along(M, P.set(0, 0, 0), D, U); this.q2.setFromRotationMatrix(M); this.q.slerp(this.q2, board);
      if (tilt) { this.q2.setFromAxisAngle(U.set(0, 1, 0), tilt * board); this.q.premultiply(this.q2); }
    }
    W.set(a.x, a.y, a.z);
    // the shoulder: out of sight below, a little behind; it goes after the wrist when that is more than an arm's length away
    S.set(x * (0.6 * wide * (0.62 + BACK) + 0.08), -0.86, -0.1); S.x += (a.x - S.x) * 0.45; S.y += (a.y + 0.55) * 0.25; S.z += (a.z + 0.62) * 0.3; // (and it goes a little way with the hand always: a run is in the shoulders too)
    if (a.swing) { S.x += x * RUN.sx * a.swing; S.y += RUN.sy * a.swing + RUN.lift * a.lock; S.z += RUN.sz * a.swing; }
    D.subVectors(W, S); let d = D.length(); const most = (UPPER + FORE) * 0.985; if (d > most) { S.addScaledVector(D, (d - most) / d); d = most; D.subVectors(W, S); }
    D.normalize();
    // the elbow: out and down, always the same side
    const c = Math.min(1, Math.max(-1, (UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d))), k = Math.sqrt(1 - c * c) * UPPER; P.set(x * 0.8, -0.75, 0.25); P.addScaledVector(D, -P.dot(D)).normalize();
    E.copy(S).addScaledVector(D, c * UPPER).addScaledVector(P, k);
    this.wrist[i].copy(W); this.elbow[i].copy(E); this.shoulder[i].copy(S);
    U.set(0, 1, 0); D.subVectors(E, S); this.along(bone(B.upper), S, D, U); D.subVectors(W, E); this.along(bone(B.fore), E, D, U);
    if (a.lock > 0) { D.subVectors(W, E).normalize(); this.along(M, P.set(0, 0, 0), D, this.v[9].set(0.55 * x, 0.8, -0.1)); this.q2.setFromRotationMatrix(M); this.q.slerp(this.q2, Math.min(1, a.lock) * (1 - board)); } // (thumb up and in, the knuckles where the arm is pointing)
    H.compose(W, this.q, D.setScalar(a.s)); bone(B.hand).copy(H);
    // the thumb and the fingers, joint by joint, in the glove's own space
    const f = this.fing[i], UPV = U.set(0, 1, 0);
    P.set(THUMB[0] * x, THUMB[1], THUMB[2]); D.set(f.tA[0] * x, f.tA[1], f.tA[2]).normalize(); this.along(M, P, D, UPV); bone(B.thA).multiplyMatrices(H, M.scale(this.v[9].set(1, 1, f.tl)));
    P.addScaledVector(D, TA * f.tl); D.set(f.tB[0] * x, f.tB[1], f.tB[2]); this.along(M, P, D, UPV); bone(B.thB).multiplyMatrices(H, M.scale(this.v[9].set(1, 1, f.tl)));
    for (let n = 0; n < 3; n++) {
      const kn = KNUCKLE[n], sp = -(n - 1) * f.spread * x, A = -(f.a + (n === 1 ? -0.05 : 0.04)), at = o + B.f0 + n * 2;
      M.makeRotationFromEuler(this.e.set(A, sp, 0, "YXZ")).setPosition(kn[0] * x, kn[1], kn[2]); bone(B.f0 + n * 2).multiplyMatrices(H, M);
      T.makeRotationX(-f.b).setPosition(0, 0, -FA); this.bones[at + 1].matrix.multiplyMatrices(this.bones[at].matrix, T);
    }
  }
}
