// (RB30) The celebration's props: sunglasses and a cardboard crown that sit on the winner's own head, a money bag, and the money rain (one mesh, 64 notes,
// moved by a formula: src/ui/party.ts). Made when a match is first won; hidden and kept after that.
import * as THREE from "three";
import { Geo, trs, withInk } from "./geo.js";
import type { Look } from "./look.js";
import { PARTY, note, type Scene } from "../ui/party.js";

export class PartyProps {
  private readonly glasses: THREE.Mesh; private readonly crown: THREE.Mesh; private readonly bag: THREE.Mesh; private readonly notes: THREE.InstancedMesh;
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3(1, 1, 1); private readonly o = { x: 0, y: 0, z: 0, a: 0, b: 0 };
  constructor(scene: THREE.Scene, look: Look) {
    const make = (ink: number, fn: (box: (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, rz?: number, ry?: number) => void, g: Geo) => void) => { const g = new Geo(); fn((w, h, d, x, y, z, hex, rz = 0, ry = 0) => { const b = new THREE.BoxGeometry(w, h, d); g.add(b, trs(x, y, z, 0, ry, rz), { color: new THREE.Color(hex), flat: true }); b.dispose(); }, g); return withInk(g.build(), ink); };
    const add = (geo: THREE.BufferGeometry, name: string) => { const m = new THREE.Mesh(geo, look.material()); m.name = name; m.visible = false; m.frustumCulled = false; return m; };
    // (placed in the head's own space: its middle is 1.43 m up the bean, and it is about 0.2 m across)
    this.glasses = add(make(0.012, (box) => { for (const s of [-1, 1]) { box(0.21, 0.15, 0.03, 0.115 * s, 0, 0.225, 0x15121a, 0.06 * s); box(0.075, 0.02, 0.034, 0.075 * s, 0.03, 0.229, 0x8fd0ff, 0.7); box(0.02, 0.035, 0.24, 0.225 * s, 0.03, 0.12, 0x15121a); } box(0.07, 0.035, 0.03, 0, 0.03, 0.225, 0x15121a); }), "party glasses");
    this.crown = add(make(0.014, (box) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, x = Math.sin(a) * 0.17, z = Math.cos(a) * 0.17; box(0.142, 0.1, 0.025, x, 0.05, z, i % 2 ? 0xd9a75f : 0xe6b970, 0, a); box(0.075, 0.12, 0.022, x, 0.14, z, 0xffcf2e, 0, a); box(0.04, 0.04, 0.03, x * 1.06, 0.07, z * 1.06, i % 2 ? 0xe0489a : 0x3fae5a, 0.78, a); } }), "party crown");
    this.bag = add(make(0.02, (box, g) => { const ball = new THREE.SphereGeometry(1, 10, 8); g.add(ball, trs(0, 0.26, 0, 0, 0, 0, 0.32, 0.29, 0.3), { color: new THREE.Color(0xc9955b), flat: true }); ball.dispose(); box(0.18, 0.12, 0.18, 0, 0.58, 0, 0xe6b97c); box(0.22, 0.05, 0.22, 0, 0.52, 0, 0x7a2f1e); box(0.05, 0.3, 0.03, 0, 0.27, 0.3, 0x1f6b35); for (const [y, r] of [[0.36, 0], [0.27, 0], [0.18, 0]] as const) box(0.17, 0.045, 0.03, 0, y, 0.305, 0x1f6b35, r); }), "party bag");
    this.notes = new THREE.InstancedMesh(make(0.008, (box) => { box(0.3, 0.012, 0.15, 0, 0, 0, 0x59b368); box(0.12, 0.018, 0.09, 0, 0, 0, 0xc9f2c6); }), look.material(), PARTY.notes); this.notes.name = "party money"; this.notes.frustumCulled = false; this.notes.visible = false; this.notes.setColorAt(0, new THREE.Color(1, 1, 1)); for (let i = 1; i < PARTY.notes; i++) this.notes.setColorAt(i, new THREE.Color(1, 1, 1));
    scene.add(this.bag, this.notes);
  }
  /** `at`: where the winner stands (drawn coordinates); `head`: the bone their head hangs on, once they are drawn */
  show(sc: Scene, t: number, at: THREE.Vector3, yaw: number, head: THREE.Object3D | null) {
    for (const [m, up, y] of [[this.glasses, sc.glasses, 0.18], [this.crown, sc.crown, 0.36]] as const) { if (head && m.parent !== head) head.add(m); m.visible = up !== null && !!head; m.position.set(0, y + (up ?? 0) * 2.2, 0); m.rotation.set(0, (up ?? 0) * 5, 0); }
    this.bag.visible = sc.bag !== null; if (sc.bag !== null) { const lie = sc.down && sc.bag === 0; this.bag.position.set(at.x + (lie ? 0.7 : 0), at.y + (lie ? 0 : 1.55 + sc.bag * 5), at.z + (lie ? 0.35 : 0)); this.bag.rotation.set(0, yaw, lie ? 0.5 : sc.bag * 1.4); }
    this.notes.visible = sc.rain; if (!sc.rain) return;
    for (let i = 0; i < PARTY.notes; i++) { note(i, t, this.o); this.p.set(at.x + this.o.x, at.y + this.o.y, at.z + this.o.z); this.q.setFromEuler(this.e.set(this.o.b * 0.9, this.o.a, this.o.a * 0.7)); this.notes.setMatrixAt(i, this.m.compose(this.p, this.q, this.s)); }
    this.notes.instanceMatrix.needsUpdate = true;
  }
  hide() { for (const m of [this.glasses, this.crown, this.bag, this.notes]) m.visible = false; for (const m of [this.glasses, this.crown]) m.removeFromParent(); }
}
