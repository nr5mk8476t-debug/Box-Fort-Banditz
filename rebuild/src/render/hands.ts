// Your own gloves, in view (RB5). Two chunky mittens on short sleeves in your colour: ONE skinned mesh with a bone per
// hand, so each can move on its own (a punch is one fist; a slide is both reaching out) and it is still one draw.
// They ride on the camera. Everything is placed for a 76 degree (vertical) view and scaled to sit in the same place
// on screen at any other view angle or screen shape (`k`).
import { PUNCH } from "../sim/tune.js";
import { extension } from "./haymaker.js";
import * as THREE from "three";
import { trs, withInk } from "./geo.js";

const L = 0, R = 1;
/** where each wrist rests, in front of the camera (x right, y up, z back toward you) */
const REST: [number, number, number][] = [[-0.25, -0.285, -0.56], [0.25, -0.285, -0.56]];

function geometry(): THREE.BufferGeometry {
  const pos: number[] = [], nrm: number[] = [], col: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  const add = (src: THREE.BufferGeometry, m: THREE.Matrix4, hex: number, bone: number, alpha = 1, shade = 1) => {
    const g = src.index ? src.toNonIndexed() : src, P = g.getAttribute("position"), N = g.getAttribute("normal"), c = new THREE.Color(hex).multiplyScalar(shade);
    nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      pos.push(v.x, v.y, v.z); nrm.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b, alpha); uv.push(0, 0); si.push(bone, 0, 0, 0); sw.push(1, 0, 0, 0);
    }
    if (g !== src) g.dispose();
  };
  const ball = new THREE.SphereGeometry(1, 14, 10), sleeve = new THREE.CylinderGeometry(0.8, 1.12, 1, 12), cuff = new THREE.CylinderGeometry(1, 1, 1, 12);
  for (const bone of [L, R]) {
    const sx = bone === L ? -1 : 1, [rx, ry, rz] = REST[bone];
    const at = (x: number, y: number, z: number, ax: number, ay: number, az: number, w: number, h: number, d: number) => trs(rx + x * sx, ry + y, rz + z, ax, ay * sx, az * sx, w, h, d);
    // the mitten: a fat rounded fist, knuckles forward, with a stubby thumb on the inside
    add(ball, at(0, 0, -0.01, 0.15, 0, 0, 0.074, 0.068, 0.088), 0xf4f1ea, bone);
    add(ball, at(-0.062, 0.012, -0.012, 0.2, 0, 0.55, 0.03, 0.042, 0.036), 0xf4f1ea, bone);
    add(ball, at(0, -0.006, -0.062, 0, 0, 0, 0.062, 0.052, 0.04), 0xe9e4d6, bone); // the knuckle pad
    // a rolled cuff, then the sleeve running back and down out of view (it takes your colour: alpha 0.5)
    add(cuff, at(0.012, -0.022, 0.07, 1.22, 0, 0.1, 0.07, 0.034, 0.07), 0xe2dccd, bone);
    add(sleeve, at(0.034, -0.078, 0.2, 1.22, 0, 0.1, 0.058, 0.24, 0.058), 0xffffff, bone, 0.5, 0.88);
  }
  ball.dispose(); sleeve.dispose(); cuff.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  return withInk(g, 0.011);
}

export interface HandsState {
  /** how fast you're going (m/s), the walk cycle's phase, whether you're sprinting */
  speed: number; phase: number; sprint: boolean;
  /** something in your hands; winding up a throw (0..1, or -1 = not); belly-sliding */
  carrying: boolean; charge: number; sliding: boolean;
  /** the landing jolt (a spring, about -1..1) */
  dip: number;
  /** the view's scale against the one the hands were placed for */
  k: number;
  reduced: boolean;
}

export class Hands {
  readonly mesh: THREE.SkinnedMesh;
  private bones: THREE.Bone[] = [];
  private up = 0; private slide = 0; private wind = 0;
  private heavy = false;
  private punchT = 9; private throwT = 9; private bonkT = 9; private fist = R;
  private t = 0;

  constructor(material: THREE.Material) {
    for (let i = 0; i < 2; i++) { const b = new THREE.Bone(); b.position.set(...REST[i]); this.bones.push(b); }
    this.mesh = new THREE.SkinnedMesh(geometry(), material);
    this.mesh.add(this.bones[0], this.bones[1]);
    this.mesh.bind(new THREE.Skeleton(this.bones));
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

  update(dt: number, s: HandsState) {
    const ease = (cur: number, to: number, rate: number) => cur + (to - cur) * Math.min(1, dt * rate);
    this.t += dt; this.punchT += dt; this.throwT += dt; this.bonkT += dt;
    this.up = ease(this.up, s.carrying ? 1 : 0, 10);
    this.slide = ease(this.slide, s.sliding ? 1 : 0, 14);
    this.wind = ease(this.wind, s.charge >= 0 ? Math.max(0.15, s.charge) : 0, s.charge >= 0 ? 14 : 30);
    const move = s.reduced ? 0 : Math.min(1, s.speed / 6), run = s.sprint && !s.reduced ? 1 : 0, ph = s.phase * 0.5;
    this.mesh.scale.set(s.k, s.k, 1);
    for (const i of [L, R]) {
      const b = this.bones[i], sx = i === L ? -1 : 1, [rx, ry, rz] = REST[i];
      // walking: a gentle bob, the hands taking turns; sprinting: they pump
      const swing = Math.sin(ph + (i === L ? 0 : Math.PI));
      let x = rx + swing * 0.008 * move, y = ry + Math.abs(swing) * 0.016 * move + swing * 0.035 * run * move + s.dip * 0.05, z = rz - swing * 0.05 * run * move;
      let ax = swing * 0.12 * run * move, ay = 0, az = 0;
      // carrying: both come up and in to hold it
      x -= sx * 0.03 * this.up; y += 0.045 * this.up; z -= 0.03 * this.up; ax += 0.12 * this.up; az -= sx * 0.15 * this.up;
      // winding up a throw: back and up, shaking more the longer you hold it
      const shake = s.reduced ? 0 : Math.sin(this.t * 47 + i) * 0.006 * this.wind;
      const lead = this.up > 0.5 || i !== this.fist ? 1 : 0.25; // (a pocket thing is thrown with the right hand)
      x += sx * 0.03 * this.wind * lead + shake; y += 0.1 * this.wind * lead + shake; z += 0.11 * this.wind * lead; ax -= 0.45 * this.wind * lead;
      // letting go: a snap forward, then home
      if (this.throwT < 0.4) {
        const p = this.throwT, o = p < 0.07 ? p / 0.07 : Math.max(0, 1 - (p - 0.07) / 0.33), e = this.heavy ? extension(p) : o * o * (3 - 2 * o);
        y += 0.02 * e * lead; z -= 0.3 * e * lead; x -= sx * 0.07 * e * lead; ax += 0.55 * e * lead;
      }
      // the belly slide: both arms out in front, low, like a diver; a wobble as the floor goes by
      const sl = this.slide;
      x += (-sx * 0.085 + (s.reduced ? 0 : Math.sin(this.t * 19 + i * 2) * 0.006)) * sl; y += (0.035 + (s.reduced ? 0 : Math.sin(this.t * 23 + i) * 0.006)) * sl; z -= 0.2 * sl;
      ax += 0.5 * sl; az += sx * 0.35 * sl;
      b.scale.setScalar(1);
      // a punch: the fist pulls back for a tenth of a second, snaps to the middle of the view, hangs, comes home
      if (this.punchT < (0.5) && i === this.fist) {
        const p = this.punchT, wind = !this.heavy && p < 0.1 ? Math.sin((p / 0.1) * Math.PI * 0.5) : 0;
        const o = p < 0.1 ? 0 : p < 0.15 ? (p - 0.1) / 0.05 : p < 0.2 ? 1 : Math.max(0, 1 - (p - 0.2) / 0.28), e = o * o * (3 - 2 * o);
        x += sx * 0.035 * wind - sx * 0.2 * e; y += -0.02 * wind + 0.15 * e; z += 0.1 * wind - 0.42 * e;
        if (this.heavy) {
          b.scale.setScalar(1 + 0.48 * e);
          const cocked = Math.max(0, 1 - p / PUNCH.haymakerWindup) ** 2;
          x += sx * 0.03 * cocked; y += 0.1 * cocked + 0.08 * e;
          z += 0.11 * cocked; ax -= 0.45 * cocked;
        }
        ax += -0.25 * wind + 0.15 * e; ay += sx * 0.25 * e; az += sx * 0.5 * e;
      } else if (this.punchT < (0.5)) { x += sx * 0.02; z += 0.04 * Math.max(0, 1 - this.punchT / 0.3); } // the other one guards
      // bonk: hands thrown up
      if (this.bonkT < 0.5) { const q = Math.sin((this.bonkT / 0.5) * Math.PI); x += sx * 0.1 * q; y += 0.16 * q; z += 0.08 * q; az -= sx * 0.6 * q; }
      b.position.set(x, y, z);
      b.rotation.set(ax, ay, az);
      // (turn about the wrist, not the camera: the bone sits at the wrist's rest spot, so rotation is about it)
    }
  }
}
