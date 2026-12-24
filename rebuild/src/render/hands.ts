// YOUR OWN ARMS, in view (RB31.3; RB5's gloves before them). Two whole arms: shoulder, upper arm, elbow, forearm, cuff, palm, a thumb of two joints and three
// fingers of two. ONE skinned mesh, one draw. Each piece is made in its own bone's space, and every bone is placed here, once a frame: the wrist goes where the
// pose wants it, and the elbow is worked out (two-bone IK, always bending out and down). If the wrist is out of reach the SHOULDER follows: an arm never stretches.
//
// Places are in front of the camera: x right, y up, z back toward you. The arms stand BACK metres off and are looked at through a long lens (HIGH), or a glove at the
// edge of a wide view would be stretched like a flipper; the mesh is scaled so
// they land in the same place on screen at any view angle. A place on the screen is given as a share of it: `at(0.78, 0.86, depth)`.
import { PUNCH } from "../sim/tune.js";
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
  /** something in your hands; winding up a throw (0..1, or -1 = not); belly-sliding */
  carrying: boolean; charge: number; sliding: boolean;
  /** the landing jolt (a spring, about -1..1) */
  dip: number;
  /** the view's scale against the one the hands were placed for; the window's shape */
  k: number; aspect: number;
  reduced: boolean;
  /** off the ground, and how fast up; which way you're steering (-1..1); out of breath; on the floor; hands on a trolley's handle */
  air?: boolean; vy?: number; steer?: number; winded?: boolean; down?: boolean; push?: boolean;
  /** what you're holding: half its width, and where its middle is (up, ahead), to put a glove either side of it */
  grip?: { half: number; y: number; z: number } | null;
  /** how close a wall is (0..1): the arms draw back */
  near?: number;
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
/** round a handle or the side of something big */
const HOLD: Fingers = { tl: 1, a: 0.75, b: 0.95, spread: 0.08, tA: [-0.5, -0.65, -0.6], tB: [0.1, -0.55, -0.85] };
/** two fingers and a thumb on the cover's edge */
const PULL: Fingers = { tl: 1, a: 0.55, b: 0.8, spread: 0.02, tA: [-0.1, -0.95, -0.35], tB: [0.25, -0.2, -0.95] };

/** the glove's place, its turn away from the guard (rx tips the knuckles away from you, ry turns it in, rz rolls it), its size, its fingers; `flat`: 0 = the guard (knuckles up, thumb and fingers toward you), 1 = palm down, knuckles forward */
interface Arm { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number; flat: number; f: Fingers }
/** the gloves are drawn this much bigger than the arms they are on: they are cartoon gloves */
const BIG = 1.24;
const ease = (cur: number, to: number, rate: number, dt: number) => cur + (to - cur) * (1 - Math.exp(-dt * rate)), smooth = (t: number) => t * t * (3 - 2 * t), clamp = (t: number) => Math.max(0, Math.min(1, t));

export class Hands {
  readonly mesh: THREE.SkinnedMesh;
  private bones: THREE.Bone[] = [];
  private up = 0; private slide = 0; private wind = 0; private go = 0; private run = 0; private airT = 0; private tired = 0; private push = 0; private lean = 0; private flail = 0; private rise = 9; private grip = { half: 0.2, y: -0.4, z: -0.7 };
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
  cue(what: "punch" | "throw" | "bonk", heavy = false) {
    if (what === "punch") { this.heavy = heavy; if (heavy) this.wind = 0; this.punchT = 0; this.fist = this.fist === R ? L : R; }
    else if (what === "throw") this.throwT = 0;
    else this.bonkT = 0;
  }
  /** which fist is (or was last) punching: -1 left, 1 right */
  get side() { return this.fist === R ? 1 : -1; }

  private readonly arm: Arm = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: BIG, flat: 0, f: LOOSE };
  private readonly m = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
  private readonly v = Array.from({ length: 10 }, () => new THREE.Vector3()); private readonly q = new THREE.Quaternion(); private readonly q2 = new THREE.Quaternion(); private readonly e = new THREE.Euler();

  update(dt: number, s: HandsState) {
    const E = (cur: number, to: number, rate: number) => ease(cur, to, rate, dt), still = s.reduced ? 0 : 1;
    this.t += dt; this.punchT += dt; this.throwT += dt; this.bonkT += dt; this.rise += dt;
    this.up = E(this.up, s.carrying ? 1 : 0, 11); this.push = E(this.push, s.push ? 1 : 0, 11);
    this.slide = E(this.slide, s.sliding ? 1 : 0, 15);
    this.wind = E(this.wind, s.charge >= 0 ? Math.max(0.15, s.charge) : 0, s.charge >= 0 ? 14 : 30);
    // (how fast you ARE going, not how fast you're trying to: against a wall the arms stop)
    this.go = E(this.go, Math.min(1, s.speed / 6), 10); this.run = E(this.run, s.sprint ? Math.min(1.25, s.speed / 7.5) : 0, 9);
    this.airT = s.air ? this.airT + dt : 0; this.tired = E(this.tired, s.winded ? 1 : 0, 4); this.lean = E(this.lean, s.steer ?? 0, 8);
    if (s.down) this.rise = 0; this.flail = E(this.flail, s.down ? 1 : 0, 14);
    if (s.grip) { this.grip.half = E(this.grip.half, s.grip.half, 16); this.grip.y = s.grip.y; this.grip.z = s.grip.z; }
    this.mesh.scale.set(s.k, s.k, 1);
    const ph = s.phase * 0.5, wide = HIGH * Math.min(2.4, Math.max(1.2, s.aspect)), breath = Math.sin(this.t * (1.5 + this.tired * 3.2)), a = this.arm;
    for (const i of [L, R]) {
      const x = i === L ? -1 : 1, near = clamp(s.near ?? 0);
      // ---- at rest: a glove at 22% and 78% of the way across, low, loosely shut, turned in a little; never quite a matching pair
      const deep = 0.62; let f: Fingers = LOOSE;
      a.x = x * 0.585 * wide * (deep + BACK); a.y = (-0.69 + (i === L ? -0.012 : 0.008)) * HIGH * (deep + BACK); a.z = -deep; a.rx = 0; a.ry = 0; a.rz = i === L ? 0.06 : -0.03; a.s = BIG; a.flat = 0;
      a.y += breath * (0.004 + 0.012 * this.tired) * still + s.dip * 0.05 - 0.07 * this.tired; a.rx += 0.35 * this.tired;
      a.y -= 0.075 * near; a.z += 0.05 * near;
      // ---- on foot: the arms take turns, forward as the other goes back; sprinting they really pump, from the elbow
      { const w = Math.sin(ph + (i === L ? 0 : Math.PI)), walk = this.go * (1 - clamp(this.run)) * still, pump = this.run * still, up = Math.max(0, w), back = Math.max(0, -w), hold = 1 - Math.max(this.up, this.push);
        a.z -= (w * 0.03 * walk + (up * 0.2 - back * 0.1) * pump) * hold; a.y += (Math.abs(w) * 0.008 * walk + (up * 0.15 - back * 0.11) * pump) * hold; a.x -= x * (up * 0.085 - back * 0.035) * pump * hold;
        a.rx += (w * 0.05 * walk + (up * 0.18 + back * 0.55) * pump) * hold; if (pump > 0.4) f = FIST; }
      // ---- in the air: a lift as you leave the ground, fingers spread on a long fall
      if (this.airT > 0 && still) { const lift = clamp(this.airT / 0.12), fall = clamp((this.airT - 0.32) / 0.25) * ((s.vy ?? 0) < 1 ? 1 : 0); a.y += 0.05 * lift + 0.06 * fall; a.x += x * 0.05 * fall; a.rz -= 0.2 * fall; if (fall > 0.3) f = OPEN; }
      // ---- both hands on something: either side of it, wherever it's drawn
      if (this.up > 0.01) { const g = this.grip, u = this.up, h = Math.min(0.62 * wide * -g.z, g.half + 0.058), gz = g.z + BACK; a.x += (x * h - a.x) * u; a.y += (g.y - 0.1 - a.y) * u; a.z += (gz + 0.13 - a.z) * u; a.flat += (0.55 - a.flat) * u; a.s += (BIG * 0.78 - a.s) * u; a.rx *= 1 - u; a.rz += (-0.35 - a.rz) * u; if (u > 0.4) f = HOLD; }
      if (this.push > 0.01) { const u = this.push; a.x += (x * 0.25 - a.x) * u; a.y += (-0.4 + Math.sin(ph * 2) * 0.006 * this.go * still - a.y) * u; a.z += (-0.7 - a.z) * u; a.flat += (1 - a.flat) * u; a.rx *= 1 - u; if (u > 0.4) f = FIST; }
      // ---- winding up: back and up, shaking more the longer you hold it (a pocket thing, or a fist, is one hand's work)
      const shake = still * Math.sin(this.t * 47 + i) * 0.006 * this.wind, lead = this.up > 0.5 || i !== this.fist ? 1 : 0.2;
      a.x += x * 0.03 * this.wind * lead + shake; a.y += 0.13 * this.wind * lead + shake; a.z += 0.1 * this.wind * lead; a.rx -= 0.3 * this.wind * lead; if (this.wind * lead > 0.2 && this.up < 0.4) f = FIST;
      // ---- letting go: a snap forward, fingers open, then home
      if (this.throwT < 0.4) { const p = this.throwT, o = p < 0.07 ? p / 0.07 : Math.max(0, 1 - (p - 0.07) / 0.33), e = smooth(o); a.y += 0.12 * e * lead; a.z -= 0.34 * e * lead; a.x -= x * 0.16 * e * lead; a.flat += (0.9 - a.flat) * e * lead; if (p < 0.24 && lead === 1) f = OPEN; }
      // ---- the belly slide: both arms out in front, low, like a diver, leaning with the steering; the palms brace as you stop
      if (this.slide > 0.01) { const u = this.slide, wob = still * Math.sin(this.t * 19 + i * 2) * 0.006; a.x += (x * 0.36 + this.lean * 0.09 + wob - a.x) * u; a.y += (-0.45 + this.lean * x * -0.03 + wob - a.y) * u; a.z += (-0.98 - a.z) * u; a.flat += (1 - a.flat) * u; a.rx += (-0.12 - a.rx) * u; a.ry += (0.05 - this.lean * x * 0.3 - a.ry) * u; a.rz *= 1 - u; if (u > 0.35) f = OPEN; }
      // ---- a punch: the fist draws back for a tenth of a second, the shoulder drives it to the middle, it hangs, it comes home. The fist lands when the host says it does
      if (this.punchT < 0.5) {
        f = FIST;
        if (i === this.fist) {
          const p = this.punchT, back = !this.heavy && p < PUNCH.windup ? Math.sin((p / PUNCH.windup) * Math.PI * 0.5) : 0, o = p < PUNCH.windup ? 0 : p < 0.15 ? (p - PUNCH.windup) / 0.05 : p < 0.2 ? 1 : Math.max(0, 1 - (p - 0.2) / 0.28), e = this.heavy ? extension(p) : smooth(o);
          a.x += x * 0.03 * back; a.y -= 0.02 * back; a.z += 0.09 * back;
          a.x += (x * 0.075 - a.x) * e; a.y += (-0.17 - a.y) * e; a.z += (-1.04 - a.z) * e; a.flat += (1 - a.flat) * e; a.rx *= 1 - e; a.rz += (-0.25 - a.rz) * e;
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
    if (board > 0) { // (the same turn, mirrored, for each hand: fingers toward the middle and up, the back of the glove away from you)
      D.set(-0.84 * x, 0.5, -0.2).normalize(); U.set(-0.1 * x, 0.12, -1).normalize(); this.along(M, P.set(0, 0, 0), D, U); this.q2.setFromRotationMatrix(M); this.q.slerp(this.q2, board);
      if (tilt) { this.q2.setFromAxisAngle(U.set(0, 1, 0), tilt * board); this.q.premultiply(this.q2); }
    }
    W.set(a.x, a.y, a.z);
    // the shoulder: out of sight below, a little behind; it goes after the wrist when that is more than an arm's length away
    S.set(x * (0.6 * wide * (0.62 + BACK) + 0.08), -0.86, -0.1); S.x += (a.x - S.x) * 0.45;
    D.subVectors(W, S); let d = D.length(); const most = (UPPER + FORE) * 0.985; if (d > most) { S.addScaledVector(D, (d - most) / d); d = most; D.subVectors(W, S); }
    D.normalize();
    // the elbow: out and down, always the same side
    const c = Math.min(1, Math.max(-1, (UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d))), k = Math.sqrt(1 - c * c) * UPPER; P.set(x * 0.8, -0.75, 0.25); P.addScaledVector(D, -P.dot(D)).normalize();
    E.copy(S).addScaledVector(D, c * UPPER).addScaledVector(P, k);
    this.wrist[i].copy(W); this.elbow[i].copy(E); this.shoulder[i].copy(S);
    U.set(0, 1, 0); D.subVectors(E, S); this.along(bone(B.upper), S, D, U); D.subVectors(W, E); this.along(bone(B.fore), E, D, U);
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
