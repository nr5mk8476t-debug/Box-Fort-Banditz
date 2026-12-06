// The Bandit, moving (RB1). The model is the asset workshop's rubber-hose Bandit (assets/src/bandit.py: Blake's
// pick, AS2), which is exported as a standing statue with no skeleton yet. Until the workshop exports one, the
// skeleton is added HERE at load: each vertex is given to a bone by where it sits on the statue (the positions the
// model was built from), with the noodle arms and legs shared between two bones so they bend as a smooth curve.
// Still one mesh and one draw a Bandit, outline included. Poses are set in code from what the player is doing.
import * as THREE from "three";

const B = { root: 0, body: 1, head: 2, armL1: 3, armL2: 4, handL: 5, armR1: 6, armR2: 7, handR: 8, legL1: 9, legL2: 10, footL: 11, legR1: 12, legR2: 13, footR: 14 } as const;
const PARENT = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13];
// joints on the statue (x = to its left, y = up, z = forward), from bandit.py's `hose` build
const REST: [number, number, number][] = [
  [0, 0, 0], [0, 0.56, 0], [0, 1.0, 0.01],
  [0.19, 0.95, 0], [0.46, 0.85, 0], [0.6, 1.02, 0.06],
  [-0.19, 0.95, 0], [-0.46, 0.85, 0], [-0.6, 1.02, 0.06],
  [0.1, 0.56, 0], [0.17, 0.36, -0.03], [0.16, 0.15, 0],
  [-0.1, 0.56, 0], [-0.17, 0.36, -0.03], [-0.16, 0.15, 0],
];
const ARM: [number, number, number][] = [[0.19, 0.95, 0], [0.38, 0.84, -0.02], [0.54, 0.86, 0.02], [0.6, 1.02, 0.06]];
const LEG: [number, number, number][] = [[0.1, 0.56, 0], [0.17, 0.36, -0.03], [0.16, 0.15, 0]];

/** distance from p to a polyline (mirrored to side s), and how far along it (0..1) the nearest point is */
function along(px: number, py: number, pz: number, line: [number, number, number][], s: number): [number, number] {
  let best = 1e9, bt = 0, run = 0, total = 0;
  for (let i = 1; i < line.length; i++) total += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1], line[i][2] - line[i - 1][2]);
  for (let i = 1; i < line.length; i++) {
    const ax = line[i - 1][0] * s, ay = line[i - 1][1], az = line[i - 1][2], dx = line[i][0] * s - ax, dy = line[i][1] - ay, dz = line[i][2] - az, l2 = dx * dx + dy * dy + dz * dz, len = Math.sqrt(l2);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / l2));
    const d = Math.hypot(px - ax - dx * t, py - ay - dy * t, pz - az - dz * t);
    if (d < best) { best = d; bt = (run + t * len) / total; }
    run += len;
  }
  return [best, bt];
}
const sstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Give the statue's vertices to bones. Returns the same geometry with skinIndex and skinWeight added. */
export function rigBandit(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const P = g.getAttribute("position"), n = P.count;
  const idx = new Uint16Array(n * 4), wgt = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = x >= 0 ? 1 : -1, L = s > 0;
    let b0: number = B.body, b1 = 0, w1 = 0;
    const [dArm, tArm] = along(x, y, z, ARM, s), [dLeg, tLeg] = along(x, y, z, LEG, s);
    if (y < 0.235) b0 = L ? B.footL : B.footR; // the big shoes
    else if (y < 0.5 && dLeg < 0.085) { b0 = L ? B.legL1 : B.legR1; b1 = L ? B.legL2 : B.legR2; w1 = sstep(0.3, 0.72, tLeg); }
    else if (Math.abs(x) > 0.36 && Math.hypot(Math.abs(x) - 0.61, y - 1.13, z - 0.07) < 0.3 && !(dArm < 0.06 && tArm < 0.9)) b0 = L ? B.handL : B.handR; // the gloves (cuff, fingers, thumb)
    else if (Math.abs(x) > 0.3 || (Math.abs(x) > 0.2 && dArm < 0.075)) { // the noodle arms (anything else out here belongs to them too)
      b0 = L ? B.armL1 : B.armR1; b1 = L ? B.armL2 : B.armR2; w1 = sstep(0.28, 0.66, tArm);
      if (tArm > 0.9) { b0 = b1; b1 = L ? B.handL : B.handR; w1 = sstep(0.9, 1, tArm); }
    }
    else if (y > 0.995) b0 = B.head;
    idx[i * 4] = b0; idx[i * 4 + 1] = b1; wgt[i * 4] = 1 - w1; wgt[i * 4 + 1] = w1;
  }
  g.setAttribute("skinIndex", new THREE.BufferAttribute(idx, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(wgt, 4));
  return g;
}

export interface Pose { speed: number; grounded: boolean; crouching: boolean; sliding: boolean; knocked: boolean; mantling: boolean; carrying: boolean; pitch: number }

export class Bandit {
  readonly mesh: THREE.SkinnedMesh;
  private bones: THREE.Bone[] = [];
  private phase = Math.random() * 6;
  private t = Math.random() * 10;
  private down = 0; private belly = 0; private carry = 0; private air = 0; private squat = 0;

  constructor(geometry: THREE.BufferGeometry, material: THREE.Material) {
    for (let i = 0; i < REST.length; i++) {
      const b = new THREE.Bone(), p = PARENT[i];
      if (p < 0) b.position.set(...REST[i]); else { b.position.set(REST[i][0] - REST[p][0], REST[i][1] - REST[p][1], REST[i][2] - REST[p][2]); this.bones[p].add(b); }
      this.bones.push(b);
    }
    this.mesh = new THREE.SkinnedMesh(geometry, material);
    this.mesh.add(this.bones[0]);
    this.mesh.bind(new THREE.Skeleton(this.bones));
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 2);
  }

  /** Pose the bones for this frame. The statue's own pose is arms out, hands up ("ta-da"). */
  update(dt: number, s: Pose) {
    const b = this.bones, ease = (cur: number, to: number, rate: number) => cur + (to - cur) * Math.min(1, dt * rate);
    this.t += dt;
    const move = Math.min(1, s.speed / 6), run = Math.max(0, Math.min(1, (s.speed - 7.5) / 3));
    if (s.speed > 0.3) this.phase += dt * (5.2 + s.speed * 1.25);
    this.down = ease(this.down, s.knocked ? 1 : 0, s.knocked ? 14 : 7);
    this.belly = ease(this.belly, s.sliding ? 1 : 0, 12);
    this.carry = ease(this.carry, s.carrying ? 1 : 0, 10);
    this.air = ease(this.air, s.grounded || s.knocked ? 0 : 1, 10);
    this.squat = ease(this.squat, s.crouching && !s.sliding ? 1 : 0, 12);
    const ph = this.phase, sw = Math.sin(ph) * (0.75 + 0.5 * run) * move, k = 1 - this.down, t = this.t;
    for (let i = 0; i < b.length; i++) { b[i].rotation.set(0, 0, 0); b[i].scale.set(1, 1, 1); }

    // the body: bounce with each step, lean into a run, lean back under a load, a little breathing
    const bounce = Math.abs(Math.sin(ph)) * 0.07 * move * k, breathe = Math.sin(t * 2.3) * 0.018;
    const drop = this.squat * 0.2;
    b[B.body].position.y = 0.56 + bounce - drop;
    b[B.body].rotation.x = (0.1 * move + 0.22 * run - 0.22 * this.carry) * k + this.squat * 0.3;
    b[B.body].rotation.z = Math.sin(ph) * 0.07 * move * (1 + 1.5 * this.carry) * k;
    b[B.body].scale.set(1 - breathe, 1 + breathe - Math.sin(ph * 2) * 0.05 * move + this.air * 0.08, 1 - breathe);
    b[B.head].rotation.x = -(0.08 * move + 0.2 * run) * k - s.pitch * 0.5 * k + this.down * 0.2 + 0.15 * this.carry;
    b[B.head].rotation.z = Math.sin(ph + 0.6) * 0.07 * move + Math.sin(t * 1.3) * 0.03;

    // legs: a big swing, the shin folding up behind on the back-stroke; they fold to crouch
    const squatA = Math.acos(Math.max(0.3, (0.42 - drop) / 0.42));
    for (const [l1, l2, f, sgn] of [[B.legL1, B.legL2, B.footL, 1], [B.legR1, B.legR2, B.footR, -1]] as const) {
      const a = sw * sgn, lift = Math.max(0, Math.sin(ph + (sgn > 0 ? 0 : Math.PI) + 1.2)) * move;
      b[l1].position.y = 0.56 + bounce - drop;
      b[l1].rotation.x = -a * 0.9 - squatA - this.air * (0.5 + 0.3 * Math.sin(t * 9 + sgn)) - this.down * 0.15;
      b[l2].rotation.x = lift * 1.3 + squatA * 2 + this.air * 0.9;
      b[f].rotation.x = -squatA + this.down * 0.5;
      b[l1].rotation.z = sgn * (this.down * (0.35 + 0.12 * Math.sin(t * 17 + sgn)) + this.belly * 0.2);
    }
    // arms: hang and swing against the legs; out in front to carry; the statue's own "ta-da" when flat out or falling
    const hang = (1 - Math.max(this.carry, this.down, this.air, this.belly)) * (s.mantling ? 0 : 1);
    for (const [a1, a2, h, sgn] of [[B.armL1, B.armL2, B.handL, 1], [B.armR1, B.armR2, B.handR, -1]] as const) {
      const a = -sw * sgn;
      b[a1].rotation.order = "XYZ";
      b[a1].rotation.z = -sgn * (1.32 * hang - 0.25 * this.air * Math.sin(t * 12 + sgn) - this.down * 0.12 * Math.sin(t * 19 + sgn)) + sgn * 0.5 * this.belly;
      b[a1].rotation.x = (-a * 1.0 - 0.1 * run) * hang - 1.4 * this.belly + (s.mantling ? -0.9 : 0);
      b[a1].rotation.y = -sgn * (1.2 * this.carry + 0.5 * this.belly);
      b[a2].rotation.y = -sgn * ((0.25 + Math.max(0, a) * 0.8 + 0.5 * run) * hang + 0.45 * this.carry + Math.sin(t * 23) * 0.04 * this.carry);
      b[h].rotation.z = -sgn * 1.25 * hang;
    }
    // flat on the back (the pratfall), or on the belly (the slide): the root tips over, with a squash as you land
    const land = Math.sin(Math.min(1, this.down) * Math.PI) * 0.25;
    b[B.root].rotation.x = -this.down * (Math.PI / 2) + this.belly * 1.3;
    b[B.root].position.y = this.down * 0.24 + this.belly * 0.2;
    b[B.root].position.z = this.down * 0.5 - this.belly * 0.4;
    b[B.root].scale.set(1 + land, 1 - land, 1 + land);
  }
}
