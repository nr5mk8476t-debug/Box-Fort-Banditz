// The little building kit for things made in code: boxes and cylinders into one mesh (render/proc.ts, render/goods.ts).
import * as THREE from "three";
import { Geo, trs } from "./geo.js";

export const C = (hex: number) => new THREE.Color(hex);
export class Kit {
  g = new Geo();
  /** small marks that must NOT get the ink outline (lettering): joined on after the outline is made */
  fine = new Geo(); marks = 0;
  mark(w: number, h: number, d: number, x: number, y: number, z: number, hex: number) { const b = new THREE.BoxGeometry(w, h, d); this.fine.add(b, trs(x, y, z, 0, 0, 0), { color: C(hex), alpha: 1, flat: true }); b.dispose(); this.marks++; return this; }
  box(w: number, h: number, d: number, x: number, y: number, z: number, hex: number, alpha = 1, rx = 0, ry = 0, rz = 0) { const b = new THREE.BoxGeometry(w, h, d); this.g.add(b, trs(x, y, z, rx, ry, rz), { color: C(hex), alpha, flat: true }); b.dispose(); return this; }
  /** a cylinder: `axis` x lies across, z lengthways, y stands up */
  cyl(r: number, len: number, x: number, y: number, z: number, hex: number, axis: "x" | "y" | "z" = "y", alpha = 1, seg = 12, r2 = r) { const c = new THREE.CylinderGeometry(r2, r, len, seg); this.g.add(c, trs(x, y, z, axis === "z" ? Math.PI / 2 : 0, 0, axis === "x" ? Math.PI / 2 : 0), { color: C(hex), alpha, flat: true }); c.dispose(); return this; }
  /** a ring (a doughnut, a cuff): `R` to the middle of the tube, `r` the tube; lying flat, or (axis z) standing up facing you. `half` = only its top half */
  ring(R: number, r: number, x: number, y: number, z: number, hex: number, axis: "y" | "z" = "y", round = 12, tube = 6, half = false) { const c = new THREE.TorusGeometry(R, r, tube, round, half ? Math.PI : Math.PI * 2); this.g.add(c, trs(x, y, z, axis === "y" ? Math.PI / 2 : 0, 0, 0), { color: C(hex), alpha: 1 }); c.dispose(); return this; }
}
