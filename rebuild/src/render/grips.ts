// HOW A THING IS HELD in front of you (RB33.1; Blake: "Show the object. Show only as much of the hand as necessary to communicate that the object is being held"). Only a picture: what
// a thing weighs, costs, hits or bounces like never comes from here. Five ways to hold something, picked by its shape and how it is carried; a line in OWN puts right the few that need it. A
// new thing needs nothing: it gets the way that suits its size.
import * as THREE from "three";
import { LOOT } from "../sim/loot.js";

/**
 * palm: small, round, boxed or soft: it sits ON the open hand, turned the way its picture in the folder is. tool: a pistol grip, side on, a fist round the handle and nothing else.
 * long: a hammer, a spanner, a broom: a fist low on the shaft, the business end up. both: two hands under its bottom corners, the whole front in view. drag: the same, lower and bigger: you are hauling it.
 */
export type Grip = "palm" | "tool" | "long" | "both" | "drag";
interface Own { grip?: Grip; /** turn it (degrees): about its own upright, toward you, and in the plane of the screen */ yaw?: number; pitch?: number; roll?: number; /** how big it looks: 1 = the usual for its grip */ size?: number;
  /** where the fist goes, as shares of its box from the middle (-0.5 to 0.5: across, up, along) */ at?: [number, number, number]; /** a long thing whose head is at the other end */ flip?: boolean }
const OWN: Record<string, Own> = {
  power_drill: { grip: "tool", at: [0, -0.29, -0.2], size: 1.22 }, ukulele: { size: 1.14 }, silver_spanner: { size: 1.1 }, impact_driver: { grip: "tool", at: [0, -0.2, -0.22] }, nail_gun: { grip: "tool", at: [0, -0.15, -0.2] }, heat_gun: { grip: "tool", at: [0, -0.2, -0.2] },
  paint_sprayer: { grip: "tool", at: [0, 0.1, -0.2] }, megaphone: { grip: "tool", at: [0, -0.3, -0.05] }, leaf_blower: { grip: "palm", yaw: -108, pitch: 14, size: 1.35 }, rubber_chicken: { flip: true }, guitar: { yaw: -8, pitch: 8, roll: 76, size: 1.15 }, bass_guitar: { yaw: -8, pitch: 8, roll: 76, size: 1.15 }, cello: { yaw: -8, pitch: 8, roll: 76, size: 1.15 }, saxophone: { size: 1.05 }, stealth_tuba: { size: 1.12 }, hand_saw: { size: 1.1 }, trick_peel: { size: 0.9 }, trick_horn: { size: 1.1 },
};
/** a thing ready to be held: its turn and size, how far it reaches each way on the screen, and where the gloves go (all in the arms' own space, measured from its middle) */
export interface Hold { grip: Grip; two: boolean; q: THREE.Quaternion; scale: number; mid: THREE.Vector3; hx: number; hy: number; /** the point a fist closes on, or the bottom of it */ hand: THREE.Vector3; /** (RB35.1) two hands: how far below its middle its underside is, over the left glove and over the right (a guitar's neck is higher than its body) */ under: [number, number]; /** which way the shaft runs, for a fist */ lean: number }
/** the size each grip aims for: the longest it looks, across or up (the arms' space: the screen is about 1.2 high where a held thing is) */
/** (RB38.1) real size at an arm's length, and the most a small thing in both arms is made bigger than that */
const TRUE = [0.68, 1.3];
const AIM: Record<Grip, number> = { palm: 0.36, tool: 0.5, long: 0.59, both: 0.74, drag: 0.86 }, D = Math.PI / 180;
export function gripOf(kind: number): Grip {
  const k = LOOT[kind], [x, y, z] = k.size, own = OWN[k.id]?.grip; if (own) return own;
  if (k.carry === "drag") return "drag"; if (k.carry === "heave") return "both";
  return z > 2.15 * Math.max(x, y) ? "long" : "palm";
}
const made = new Map<number, Hold>();
/** (tests) work every hold out again */
export const forgetHolds = () => made.clear();
/** `at`: the model's own points. (RB35.1: how big it looks, and where its middle is, by its real outline as you see it; by its box, a guitar or a duck was drawn a third too small and too low) */
export function holdOf(kind: number, box: THREE.Box3, points?: { count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number }): Hold {
  let h = made.get(kind); if (h) return h;
  const k = LOOT[kind], own = OWN[k.id] ?? {}, grip = gripOf(kind), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), q = new THREE.Quaternion(), e = new THREE.Euler();
  if (grip === "long") { // the shaft up the screen, its flat side to you, leaning in a little
    const thinX = size.x < size.y, m = new THREE.Matrix4(), up = own.flip ? -1 : 1;
    // (its own axes, where they go on the screen: along -> up, the thin way -> toward you)
    const Z = new THREE.Vector3(0, up, 0), T = new THREE.Vector3(0, 0, 1); if (thinX) m.makeBasis(T, Z.clone().cross(T), Z); else m.makeBasis(T.clone().cross(Z), T, Z);
    q.setFromRotationMatrix(m); q.premultiply(new THREE.Quaternion().setFromEuler(e.set(((own.pitch ?? -16) * D), (own.yaw ?? -24) * D, (own.roll ?? 20) * D, "ZXY")));
  } else if (grip === "tool") q.setFromEuler(e.set((own.pitch ?? 10) * D, (own.yaw ?? -122) * D, (own.roll ?? 0) * D, "ZXY"));
  else { // as its picture in the folder has it; something flat is tipped up so you see its face, not its edge
    const flat = size.y < 0.34 * Math.min(size.x, size.z), two = grip !== "palm", deep = two && size.z > 1.5 * size.x && size.z > 1.2 * size.y, tall = two && size.y > 1.55 * Math.max(size.x, size.z) && k.carry === "heave"; // (long things in two arms lie ACROSS them: a chainsaw side on, a guitar on its side)
    q.setFromEuler(e.set((own.pitch ?? (flat ? 58 : 22)) * D, (own.yaw ?? (grip === "palm" ? -32 : deep ? -74 : -20)) * D, (own.roll ?? (tall ? 62 : deep ? 8 : 0)) * D, "ZXY"));
  }
  const m = new THREE.Matrix4().makeRotationFromQuaternion(q).elements; let hx0 = (Math.abs(m[0]) * size.x + Math.abs(m[4]) * size.y + Math.abs(m[8]) * size.z) / 2, hy0 = (Math.abs(m[1]) * size.x + Math.abs(m[5]) * size.y + Math.abs(m[9]) * size.z) / 2;
  const off = new THREE.Vector3();
  if (points?.count) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (let i = 0; i < points.count; i++) { const x = points.getX(i) - mid.x, y = points.getY(i) - mid.y, z = points.getZ(i) - mid.z, X = m[0] * x + m[4] * y + m[8] * z, Y = m[1] * x + m[5] * y + m[9] * z; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
    if (x1 - x0 > 0.01 && y1 - y0 > 0.01) { hx0 = (x1 - x0) / 2; hy0 = (y1 - y0) / 2; off.set((x0 + x1) / 2, (y0 + y1) / 2, 0); }
  }
  // (RB38.1, Blake: "Do not use miniature first-person replicas for oversized merchandise") what takes both arms is drawn at the size it would really look an arm's length off: never smaller, and a small one only a little bigger. A tall one goes off the bottom of the screen, as it would
  const tall = grip === "both" ? 0.4 : grip === "drag" ? 0.4 : AIM[grip], fit = Math.min(AIM[grip] / (2 * hx0), tall / (2 * hy0)) * (own.size ?? 1), scale = grip === "both" || grip === "drag" ? Math.max(TRUE[0], Math.min(TRUE[1], fit)) : fit;
  const at = own.at ?? (grip === "long" ? [0, 0, own.flip ? 0.31 : -0.31] : [0, 0, 0]), hand = new THREE.Vector3(at[0] * size.x, at[1] * size.y, at[2] * size.z).multiplyScalar(scale).applyQuaternion(q).addScaledVector(off, -scale); mid.add(off.clone().applyQuaternion(q.clone().invert()));
  if (grip !== "tool" && grip !== "long") hand.set(0, -hy0 * scale, 0);
  const under: [number, number] = [-hy0 * scale, -hy0 * scale];
  if (points?.count && (grip === "both" || grip === "drag")) for (const s of [0, 1]) { const at = (s ? 0.86 : -0.86) * hx0, near = hx0 * 0.2; let low = Infinity; for (let i = 0; i < points.count; i++) { const x = points.getX(i) - mid.x, y = points.getY(i) - mid.y, z = points.getZ(i) - mid.z; if (Math.abs(m[0] * x + m[4] * y + m[8] * z - at) < near) low = Math.min(low, m[1] * x + m[5] * y + m[9] * z); } if (low < 1e9) under[s] = Math.min(hy0 * 0.35, low) * scale; }
  h = { grip, under, two: grip === "both" || grip === "drag", q, scale, mid, hx: hx0 * scale, hy: hy0 * scale, hand, lean: grip === "long" ? (own.roll ?? 20) * D : 0 };
  made.set(kind, h); return h;
}
