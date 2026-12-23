// RB28: the square's pigeons. They peck about on the bricks; run at them and the lot go up, and come down somewhere else
// when it's quiet. Only for show, and only on your own screen: one instanced draw, nothing sent, nothing solid.
import * as THREE from "three";
import { Geo, seal, trs, withInk } from "./geo.js";
const SPOTS: [number, number][] = [[-15.5, 4.2], [15.8, -4.6], [3.6, 16.2], [-3.8, -18.4], [16.5, 5.0], [-16.2, -4.4]], N = 14;
interface Bird { x: number; y: number; z: number; yaw: number; t: number; /** 0 on the ground, 1 going up, 2 away, 3 coming down */ mode: number; vx: number; vz: number; hx: number; hz: number; seed: number }
export class Pigeons {
  readonly mesh: THREE.InstancedMesh; private birds: Bird[] = []; private home = 0; private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3();
  constructor(paint: THREE.Material) {
    const g = new Geo(), dot = new THREE.OctahedronGeometry(0.5), ball = new THREE.SphereGeometry(0.5, 6, 5), cone = new THREE.ConeGeometry(0.5, 1, 5), col = (h: number) => ({ color: new THREE.Color(h) });
    g.add(ball, trs(0, 0.17, 0, 0.25, 0, 0, 0.19, 0.18, 0.32), col(0x8d93a5)); g.add(ball, trs(0, 0.29, 0.13, 0, 0, 0, 0.14, 0.14, 0.14), col(0x4f7f78)); g.add(ball, trs(0, 0.37, 0.16, 0, 0, 0, 0.12, 0.12, 0.13), col(0x6d7388)); g.add(cone, trs(0, 0.36, 0.25, Math.PI / 2, 0, 0, 0.05, 0.09, 0.05), col(0xf2b52a)); g.add(cone, trs(0, 0.17, -0.22, -Math.PI / 2 + 0.2, 0, 0, 0.16, 0.22, 0.05), col(0x5a6074)); for (const e of [-1, 1]) { g.add(ball, trs(e * 0.09, 0.19, -0.02, 0.3, 0, 0, 0.05, 0.14, 0.3), col(0x6d7388)); g.add(dot, trs(e * 0.055, 0.385, 0.185, 0, 0, 0, 0.035, 0.035, 0.03), col(0xffffff)); }
    this.mesh = new THREE.InstancedMesh(seal(withInk(g.build(), 0.012)), paint, N); this.mesh.frustumCulled = false; this.mesh.name = "pigeons"; ball.dispose(); cone.dispose();
    for (let i = 0; i < N; i++) { const [x, z] = this.place(i, i % 2); this.birds.push({ x, y: 0, z, yaw: i * 2.1, t: i * 0.7, mode: 0, vx: 0, vz: 0, hx: x, hz: z, seed: i }); }
  }
  private place(i: number, group: number): [number, number] { const [cx, cz] = SPOTS[(this.home + group * 3) % SPOTS.length], a = i * 2.39996, r = 0.35 + 0.34 * Math.sqrt(i) ; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; }
  /** `who`: everybody who might scare them. Returns true the moment a flock goes up. */
  update(dt: number, who: { x: number; z: number; speed: number }[], near: boolean): { x: number; z: number } | null {
    this.mesh.visible = near; if (!near) return null; let up: { x: number; z: number } | null = null;
    for (const b of this.birds) if (b.mode === 0) for (const p of who) { const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < (p.speed > 7 ? 4 : p.speed > 3 ? 2.6 : 1.1)) { up = { x: b.x, z: b.z }; const g = b.seed % 2; for (const o of this.birds) if (o.mode === 0 && o.seed % 2 === g) { const a = Math.atan2(o.x - p.x, o.z - p.z) + ((o.seed * 7) % 5 - 2) * 0.22; o.mode = 1; o.t = -((o.seed * 3) % 5) * 0.05; o.vx = Math.sin(a) * 5.5; o.vz = Math.cos(a) * 5.5; o.yaw = a; } break; } }
    if (up) this.home++;
    this.birds.forEach((b, i) => {
      b.t += dt; let tilt = 0, flap = 1;
      if (b.mode === 0) { const c = (b.t * 0.8 + b.seed * 1.7) % 4; tilt = c < 1.3 ? 0.55 + Math.sin(b.t * 18) * 0.25 : 0; if (c > 3) { b.x += Math.sin(b.yaw) * dt * 0.5; b.z += Math.cos(b.yaw) * dt * 0.5; tilt = Math.sin(b.t * 16) * 0.12; } if (c > 2.95 && c < 3) b.yaw += 0.3 + (b.seed % 3) * 0.4; if (Math.hypot(b.x - b.hx, b.z - b.hz) > 1.6) b.yaw = Math.atan2(b.hx - b.x, b.hz - b.z); }
      else if (b.mode === 1) { if (b.t > 0) { b.x += b.vx * dt; b.z += b.vz * dt; b.y += (3.4 + b.t * 3) * dt; flap = 1 + 0.55 * Math.sin(b.t * 42); tilt = -0.5; if (b.t > 2.6) { b.mode = 2; b.t = 0; } } }
      else if (b.mode === 2) { flap = 0; if (b.t > 7 + (b.seed % 5) * 0.6) { [b.hx, b.hz] = this.place(i, b.seed % 2); b.mode = 3; b.t = 0; b.yaw = b.seed; b.x = b.hx - Math.sin(b.yaw) * 9; b.z = b.hz - Math.cos(b.yaw) * 9; b.y = 8; } }
      else { const k = Math.min(1, b.t / 2.4), s = 1 - (1 - k) * (1 - k); b.x = b.hx - Math.sin(b.yaw) * 9 * (1 - s); b.z = b.hz - Math.cos(b.yaw) * 9 * (1 - s); b.y = 8 * (1 - s) * (1 - k * 0.3); flap = 1 + 0.55 * Math.sin(b.t * 36); tilt = -0.25; if (k >= 1) { b.mode = 0; b.y = 0; } }
      this.mesh.setMatrixAt(i, this.m.compose(this.p.set(b.x, b.y, -b.z), this.q.setFromEuler(this.e.set(tilt, Math.PI - b.yaw, 0, "YXZ")), flap ? this.s.set(flap, 2 - flap > 0.6 ? 1 : 1, 1) : this.s.set(0, 0, 0)));
    });
    this.mesh.instanceMatrix.needsUpdate = true; return up;
  }
}
