// Things built in code that the asset workshop hasn't modelled yet (RB19, the mechanic's): a handful of loot, and the
// car that sits on a hoist. Same rules as a workshop model: one mesh, metres, the base at y = 0, facing +Z, vertex
// colours (alpha 0.5 = "keeps its own colour" on a tinted instance; alpha 0 glows).
import * as THREE from "three";
import { Geo, trs } from "./geo.js";

const C = (hex: number) => new THREE.Color(hex);
class Kit {
  g = new Geo();
  box(w: number, h: number, d: number, x: number, y: number, z: number, hex: number, alpha = 1, rx = 0, ry = 0, rz = 0) { const b = new THREE.BoxGeometry(w, h, d); this.g.add(b, trs(x, y, z, rx, ry, rz), { color: C(hex), alpha, flat: true }); b.dispose(); return this; }
  /** a cylinder: `axis` x lies across, z lengthways, y stands up */
  cyl(r: number, len: number, x: number, y: number, z: number, hex: number, axis: "x" | "y" | "z" = "y", alpha = 1, seg = 12, r2 = r) { const c = new THREE.CylinderGeometry(r2, r, len, seg); this.g.add(c, trs(x, y, z, axis === "z" ? Math.PI / 2 : 0, 0, axis === "x" ? Math.PI / 2 : 0), { color: C(hex), alpha, flat: true }); c.dispose(); return this; }
}
const TYRE = 0x1d1c22, STEEL = 0xc4c8cf, DARK = 0x2a2c33;
/** a wheel standing on its tread, its axle across (x): a fat tyre, a five-spoke alloy, a hub cap */
function wheel(k: Kit, r: number, w: number, alloy: boolean, a = 1) {
  k.cyl(r, w, 0, r, 0, TYRE, "x", a, 14);
  if (!alloy) { k.cyl(r * 0.58, w + 0.012, 0, r, 0, 0x34333b, "x", a, 12); return; }
  k.cyl(r * 0.66, w + 0.02, 0, r, 0, STEEL, "x", a, 12);
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; for (const s of [-1, 1]) k.box(0.02, r * 0.5, r * 0.16, s * (w / 2 + 0.012), r + Math.cos(t) * r * 0.36, Math.sin(t) * r * 0.36, 0x8a8f98, a, t); }
  for (const s of [-1, 1]) k.cyl(r * 0.16, 0.03, s * (w / 2 + 0.014), r, 0, 0xf2bd2c, "x", a, 8);
}
const LOOT: Record<string, () => Kit> = {
  alloy_wheel: () => { const k = new Kit(); wheel(k, 0.36, 0.28, true); return k; },
  car_tyre: () => { const k = new Kit(); wheel(k, 0.33, 0.24, false); return k; },
  crated_engine: () => { // an engine block strapped to a pallet: the block, the heads, a manifold, a pulley, the straps
    const k = new Kit();
    for (const z of [-0.45, 0, 0.45]) k.box(0.95, 0.09, 0.14, 0, 0.045, z, 0xb5733a);
    for (const x of [-0.4, -0.13, 0.13, 0.4]) k.box(0.16, 0.035, 1.15, x, 0.11, 0, 0xcfa468);
    k.box(0.56, 0.42, 0.8, 0, 0.36, 0, 0x5b6068).box(0.26, 0.2, 0.74, -0.2, 0.66, 0, 0x8a8f98, 1, 0, 0, 0.5).box(0.26, 0.2, 0.74, 0.2, 0.66, 0, 0x8a8f98, 1, 0, 0, -0.5);
    k.box(0.3, 0.1, 0.7, -0.24, 0.8, 0, 0xc8261e, 1, 0, 0, 0.5).box(0.3, 0.1, 0.7, 0.24, 0.8, 0, 0xc8261e, 1, 0, 0, -0.5);
    k.box(0.2, 0.16, 0.5, 0, 0.84, 0.02, 0x2a2c33).cyl(0.1, 0.18, 0, 1.0, 0.1, 0xf2bd2c);
    k.cyl(0.17, 0.06, 0, 0.36, 0.44, 0x2a2c33, "z").cyl(0.09, 0.07, 0.18, 0.5, 0.44, 0x8a8f98, "z").cyl(0.2, 0.1, 0, 0.36, -0.45, 0x34333b, "z");
    for (const z of [-0.22, 0.22]) { k.box(0.6, 0.02, 0.05, 0, 0.94, z, 0x16284d); for (const s of [-1, 1]) k.box(0.02, 0.8, 0.05, s * 0.31, 0.54, z, 0x16284d); }
    return k;
  },
  jerry_can: () => new Kit().box(0.18, 0.36, 0.34, 0, 0.18, 0, 0xc8261e).box(0.14, 0.05, 0.2, 0, 0.4, -0.02, 0xa01f18).cyl(0.035, 0.08, 0, 0.42, 0.12, 0x1d1c22).box(0.19, 0.04, 0.3, 0, 0.2, 0, 0xa01f18),
  car_battery: () => new Kit().box(0.2, 0.18, 0.3, 0, 0.09, 0, 0x22242b).box(0.21, 0.035, 0.31, 0, 0.19, 0, 0xc8261e).cyl(0.02, 0.04, 0.05, 0.225, 0.09, 0xc4c8cf).cyl(0.02, 0.04, -0.05, 0.225, -0.09, 0xc4c8cf).box(0.205, 0.07, 0.16, 0, 0.1, 0, 0xf2bd2c),
  car_bonnet: () => new Kit().box(1.3, 0.06, 1.1, 0, 0.07, 0, 0x2f7d3b).box(1.1, 0.03, 0.9, 0, 0.03, 0, 0x1f5a2a).box(0.34, 0.05, 0.7, 0, 0.12, -0.05, 0x256b31).box(0.08, 0.02, 1.0, -0.4, 0.105, 0, 0xf4efe2).box(0.08, 0.02, 1.0, 0.4, 0.105, 0, 0xf4efe2),
  motor_oil: () => new Kit().box(0.2, 0.24, 0.12, 0, 0.12, 0, 0xf2bd2c).box(0.1, 0.06, 0.1, -0.04, 0.27, 0, 0xf2bd2c).cyl(0.03, 0.04, -0.04, 0.31, 0, 0x1d1c22).box(0.205, 0.1, 0.125, 0, 0.12, 0, 0x16284d),
  spanner_set: () => { const k = new Kit().box(0.36, 0.025, 0.2, 0, 0.0125, 0, 0xc8261e); for (let i = 0; i < 5; i++) k.box(0.035, 0.02, 0.1 + i * 0.016, -0.13 + i * 0.065, 0.036, 0, 0xc4c8cf); return k; },
  spark_plugs: () => new Kit().box(0.2, 0.1, 0.14, 0, 0.05, 0, 0xf4efe2).box(0.205, 0.04, 0.145, 0, 0.05, 0, 0x1f6fa8).cyl(0.015, 0.05, 0.05, 0.125, 0, 0xc4c8cf),
  impact_wrench: () => new Kit().box(0.09, 0.1, 0.26, 0, 0.19, 0, 0xc8261e).box(0.07, 0.16, 0.08, 0, 0.08, -0.06, 0x22242b).cyl(0.025, 0.07, 0, 0.19, 0.16, 0xc4c8cf, "z").box(0.095, 0.05, 0.1, 0, 0.19, -0.02, 0x22242b),
  // (RB19.1) RIVET HARDWARE's own
  paint_tin: () => new Kit().cyl(0.12, 0.24, 0, 0.12, 0, 0xe9e4d8, "y", 1, 10).cyl(0.125, 0.02, 0, 0.245, 0, 0xc4c8cf, "y", 1, 10).box(0.16, 0.14, 0.02, 0, 0.12, 0.115, 0xd9c7a0).box(0.02, 0.02, 0.26, 0, 0.3, 0, 0x8a8f98),
  cement_bag: () => new Kit().box(0.42, 0.16, 0.62, 0, 0.08, 0, 0xb9b4a8).box(0.43, 0.165, 0.2, 0, 0.08, 0, 0xd0342c).box(0.36, 0.02, 0.5, 0, 0.165, 0, 0xa9a498),
  timber_plank: () => new Kit().box(0.24, 0.07, 2.4, 0, 0.035, 0, 0xe3c078).box(0.245, 0.072, 0.03, 0, 0.035, 1.19, 0xf0d9a0).box(0.245, 0.072, 0.03, 0, 0.035, -1.19, 0xf0d9a0).box(0.05, 0.072, 0.3, 0.05, 0.036, 0.3, 0xc9955a),
  fence_post: () => new Kit().cyl(0.065, 1.5, 0, 0.065, 0, 0x8fa86a, "z", 1, 8).cyl(0.045, 0.02, 0, 0.065, 0.75, 0xe9d2a0, "z", 1, 8),
  wooden_pallet: () => { const k = new Kit(); for (const z of [-0.5, 0, 0.5]) k.box(1.0, 0.09, 0.12, 0, 0.045, z, 0xb5733a); for (const x of [-0.42, -0.2, 0, 0.2, 0.42]) k.box(0.14, 0.03, 1.2, x, 0.105, 0, 0xcfa468); for (const x of [-0.42, 0, 0.42]) k.box(0.14, 0.03, 1.2, x, 0.015, 0, 0xc9955a); return k; },
  cement_mixer: () => { const k = new Kit(); // a drum on a tilt in a yellow frame, two wheels, a handle, a motor box
    k.box(0.7, 0.08, 1.0, 0, 0.36, 0, 0xf2bd2c).box(0.08, 0.36, 0.08, -0.3, 0.18, 0.42, 0xf2bd2c).box(0.08, 0.36, 0.08, 0.3, 0.18, 0.42, 0xf2bd2c);
    k.cyl(0.19, 0.1, -0.38, 0.19, -0.36, 0x1d1c22, "x").cyl(0.19, 0.1, 0.38, 0.19, -0.36, 0x1d1c22, "x");
    const c = new THREE.CylinderGeometry(0.26, 0.42, 0.62, 10); k.g.add(c, trs(0, 0.86, 0.08, -0.55, 0, 0), { color: C(0xe8792a), flat: true }); c.dispose();
    const d = new THREE.CylinderGeometry(0.42, 0.3, 0.26, 10); k.g.add(d, trs(0, 0.58, -0.18, -0.55, 0, 0), { color: C(0xc8581f), flat: true }); d.dispose();
    k.box(0.3, 0.3, 0.26, 0, 0.56, -0.5, 0x34323c).box(0.04, 0.04, 0.5, -0.3, 0.9, -0.66, 0x34323c).box(0.04, 0.04, 0.5, 0.3, 0.9, -0.66, 0x34323c).box(0.64, 0.04, 0.04, 0, 0.9, -0.9, 0x34323c).box(0.04, 0.56, 0.04, -0.3, 0.64, -0.44, 0x34323c).box(0.04, 0.56, 0.04, 0.3, 0.64, -0.44, 0x34323c);
    return k; },
  number_plate: () => new Kit().box(0.5, 0.12, 0.02, 0, 0.06, 0, 0xf2bd2c).box(0.4, 0.05, 0.024, 0, 0.06, 0, 0x1d1c22),
};
/** a stand-in model for a loot id the workshop hasn't made (null: there isn't one, draw the grey box) */
export const procLoot = (id: string): THREE.BufferGeometry | null => (LOOT[id] ? LOOT[id]().g.build() : null);

/**
 * THE CAR ON THE HOIST: low, wide and loud. NO wheels: its wheels are loot, standing at its four corners, so a hub
 * with a brake disc shows when one is gone. Painted panels are white (they take the car's own colour); everything
 * else keeps its own. You walk under it, so it has an underside: a floor pan, a sump, an exhaust.
 */
export function hoistCar(): THREE.BufferGeometry {
  const k = new Kit(), W = 0xffffff, GLASS = 0x7ab6d6, own = 0.5;
  k.box(1.9, 0.34, 4.3, 0, 0.5, 0, W).box(1.84, 0.16, 1.5, 0, 0.74, 1.3, W).box(1.86, 0.22, 1.1, 0, 0.78, -1.55, W); // the body, the long bonnet, the haunches
  k.box(1.5, 0.4, 1.55, 0, 1.02, -0.28, W).box(1.54, 0.3, 1.2, 0, 1.03, -0.28, GLASS, own).box(1.3, 0.3, 0.06, 0, 1.0, 0.5, GLASS, own, -0.5).box(1.3, 0.26, 0.06, 0, 1.0, -1.05, GLASS, own, 0.6);
  k.box(0.34, 0.03, 4.2, 0, 0.83, 0.02, 0xf4efe2, own).box(0.34, 0.03, 1.5, 0, 1.235, -0.28, 0xf4efe2, own); // the stripe
  for (const s of [-1, 1]) { k.box(0.4, 0.14, 0.06, s * 0.62, 0.62, 2.16, 0xfff2b0, 0).box(0.46, 0.1, 0.06, s * 0.6, 0.66, -2.16, 0xe0342c, 0).box(0.07, 0.3, 0.07, s * 0.72, 1.0, -1.95, DARK, own).box(0.1, 0.12, 4.0, s * 0.97, 0.36, 0, DARK, own); }
  k.box(1.96, 0.05, 0.4, 0, 1.17, -1.98, W).box(1.5, 0.12, 0.08, 0, 0.42, 2.17, DARK, own).box(1.94, 0.1, 0.16, 0, 0.36, 2.12, DARK, own).box(1.94, 0.1, 0.16, 0, 0.36, -2.12, DARK, own); // the wing, the grille, the splitters
  for (const s of [-1, 1]) k.cyl(0.07, 0.2, s * 0.5, 0.36, -2.2, STEEL, "z", own, 8); // twin exhausts
  // underneath
  k.box(1.5, 0.05, 3.9, 0, 0.31, 0, 0x26272d, own).box(0.5, 0.16, 0.7, 0, 0.24, 1.2, 0x5b6068, own).cyl(0.06, 3.0, 0.3, 0.26, -0.5, 0x8a8f98, "z", own, 8).box(0.36, 0.14, 0.6, 0.3, 0.24, -1.5, 0x8a8f98, own);
  // a hub and a brake disc at each corner
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.cyl(0.2, 0.05, sx * 0.86, 0.36, sz * 1.38, 0xb9bec6, "x", own, 12); k.cyl(0.08, 0.16, sx * 0.84, 0.36, sz * 1.38, 0xc8261e, "x", own, 8); k.box(0.18, 0.5, 0.86, sx * 0.86, 0.5, sz * 1.38, 0x1d1c22, own); }
  return k.g.build();
}
/** the hoist's carriage: a sleeve on each post and four yellow arms reaching in under the sills. It moves with the car. */
export function hoistArms(): THREE.BufferGeometry {
  const k = new Kit();
  for (const sx of [-1, 1]) {
    k.box(0.46, 0.5, 0.52, sx * 1.55, 0.2, 0, 0x1f4fa8);
    for (const sz of [-1, 1]) { k.box(0.95, 0.09, 0.14, sx * 1.05, 0.22, sz * 0.62, 0xf2bd2c, 1, 0, sx * sz * -0.95); k.cyl(0.09, 0.06, sx * 0.72, 0.28, sz * 1.02, 0x1d1c22); }
  }
  return k.g.build();
}
/** the roller tool chest you push (a trolley by the rules): its lid is at 1.1 m, where its load rides */
export function toolChest(): THREE.BufferGeometry {
  const k = new Kit(), RED = 0xb3221b;
  k.box(0.72, 0.9, 0.56, 0, 0.61, 0, RED).box(0.76, 0.05, 0.6, 0, 1.085, 0, 0x1d1c22);
  for (let i = 0; i < 6; i++) { k.box(0.64, 0.115, 0.02, 0, 0.25 + i * 0.145, 0.285, 0xc8261e); k.box(0.5, 0.025, 0.03, 0, 0.29 + i * 0.145, 0.3, 0xc4c8cf); }
  for (const sx of [-0.3, 0.3]) { k.box(0.04, 0.04, 0.2, sx, 1.0, -0.36, 0x8a8f98); for (const sz of [-0.2, 0.2]) k.cyl(0.07, 0.06, sx, 0.07, sz, 0x1d1c22, "x", 1, 10); }
  k.box(0.7, 0.05, 0.05, 0, 1.0, -0.46, 0x1d1c22).box(0.66, 0.04, 0.5, 0, 0.15, 0, 0x7a1712);
  return k.g.build();
}
