// HOME SECURITY (RB33; Blake's Fort Wars brief, part 8: "a look you can recognise, a clear trigger, a cooldown or charges, a sound, a funny reaction, a way for the observant to
// avoid it. No knock-down loops"). Four things you can have DODGY DAVE fit at your fort. They work at NIGHT, on everyone but you, for the rest of the match. Each has one way past
// that anybody can do with what they already have: hop the mat, jump the tape, duck the glove, creep past the bell. The host runs them (sim.ts, `snareStep`); the numbers, the
// places and the look are here. (Not `traps`: that is the banana peels and marbles you throw about.)
import { fortFrame } from "./forts.js";
import { P, type Part, type Mat } from "./parts.js";
import type { Material } from "./loot.js";

export type SnareId = "mat" | "bell" | "tape" | "glove" | "lock";
export interface Snare { id: SnareId; name: string; price: number; parts: Partial<Record<Material, number>>; /** what it does, and how a careful thief gets past it */ does: string; past: string }
export const SNARES: Snare[] = [
  { id: "mat", name: "The Unwelcome Mat", price: 60, parts: { rubber: 1 }, does: "Throws them back out of your gate", past: "They can hop over it" },
  { id: "bell", name: "The Divorce Bell", price: 40, parts: { metal: 1 }, does: "Names whoever is at your gate or inside", past: "They can creep in crouched" },
  { id: "tape", name: "The Sticky Situation", price: 70, parts: { fabric: 1 }, does: "Slow, stuck feet. In and out", past: "They can jump it" },
  { id: "glove", name: "The Boxing Day Special", price: 110, parts: { rubber: 1, metal: 1 }, does: "Flat on their back, loot everywhere", past: "They can duck under it" },
  { id: "lock", name: "The Proper Padlock", price: 90, parts: { metal: 2 }, does: "Five pins on your gate, not three", past: "They can still pick it. Slowly" },
];
export const snareBit = (id: SnareId): number => 1 << SNARES.findIndex((s) => s.id === id);
/** how many a fort has room for, by its level: a choice at first, all four by the time you can win */
export const SNARE_ROOM = [0, 1, 1, 2, 3, 4, 4];
export const snareCount = (mask: number): number => SNARES.reduce((n, _, i) => n + ((mask >> i) & 1), 0);
export const SNARE_FX = {
  /** THE MAT: how fast you leave (m/s along, m/s up), how long you flail, how long before it can do it again */
  matOut: 8.5, matUp: 5.2, matFlail: 0.5, matRest: 8,
  /** THE BELL: the same visitor doesn't ring it again for this long */
  bellRest: 20,
  /** THE TAPE: your speed on it */
  tapeSlow: 0.3,
  /** THE GLOVE: how long you're down, how hard it shoves, and how long it takes to wind itself back up */
  gloveDown: 1.4, gloveShove: 5, gloveRest: 15,
};
/** told to `stepPlayer`, by the host and by your own machine, while your feet are on somebody's tape */
export const STUCK = 1 << 23;

/** a patch of ground in the fort's own frame: its middle, half its width, half its depth */
export interface Patch { u: number; v: number; hu: number; hv: number }
// (RB34) WHERE THEY STAND comes from a map of every way in: from the street, through the gate, to each thing on show (test/snares.test.ts draws it and holds them to it). Before that the glove, the dearest
// of the four, was on the way to one thing in ten, and at level 2 nobody ever trod on anything. Now each lies where nearly everybody has to walk: the mat fills the gate, the tape is
// on the doorstep, and the glove looks out through the door.
const MAT: Patch = { u: 0, v: 6.95, hu: 1.3, hv: 0.5 };
const TAPE: [number, number][] = [[0, 0], [1.1, 4.1], [-0.6, 5.7], [0, 5.3], [-0.3, 5.4], [-0.1, 5.6], [0, 5.5]];
/** the glove's box stands behind its plate and fires toward the gate: [u, v] of the box, by level */
const GLOVE: [number, number][] = [[0, 0], [1.9, 1.3], [-1.0, 2.8], [-0.1, 1.65], [0, 2.0], [-0.2, 2.5], [-0.2, 2.8]];
export function patchOf(id: "mat" | "tape" | "glove", level: number): Patch {
  if (id === "mat") return MAT;
  if (id === "tape") return { u: TAPE[level][0], v: TAPE[level][1], hu: level === 2 ? 1.2 : 1.4, hv: 0.6 };
  const [u, v] = GLOVE[level]; return { u, v: v + 1.0, hu: 0.9, hv: 0.65 };
}
/** a place on the map in a fort's own frame: `u` to its right, `v` toward the market */
export function inFrame(f: { x: number; z: number }, x: number, z: number): [number, number] {
  const fr = fortFrame(f), dx = x - f.x, dz = z - f.z; return [dx * fr.rx + dz * fr.rz, dx * fr.fx + dz * fr.fz];
}
export const onPatch = (p: Patch, u: number, v: number): boolean => Math.abs(u - p.u) < p.hu && Math.abs(v - p.v) < p.hv;
/** are these feet on a rival's tape? (`own`: whose feet; the forts' levels and what is fitted at each) */
export function stuckAt(forts: readonly { x: number; z: number }[], levels: readonly number[], fitted: readonly number[], own: number, x: number, y: number, z: number): boolean {
  if (y > 0.35) return false;
  const bit = snareBit("tape");
  for (let s = 0; s < forts.length; s++) {
    if (s === own || !((fitted[s] ?? 0) & bit) || Math.abs(forts[s].x - x) > 12 || Math.abs(forts[s].z - z) > 12) continue;
    const [u, v] = inFrame(forts[s], x, z); if (onPatch(patchOf("tape", levels[s] ?? 1), u, v)) return true;
  }
  return false;
}
/** where the glove's box stands, and which way it fires */
export function gloveAt(level: number, f: { x: number; z: number }): { x: number; z: number; yaw: number } { const fr = fortFrame(f), [x, z] = fr.at(...GLOVE[level]); return { x, z, yaw: fr.yaw }; }

/** what is fitted, as parts. Drawn only: nothing here is solid. */
export function snareParts(mask: number, level: number, f: { x: number; z: number }): Part[] {
  const out: Part[] = [], fr = fortFrame(f), { yaw } = fr;
  const b = (u: number, y: number, v: number, w: number, h: number, d: number, mat: Mat, o: Partial<Part> = {}) => { const [x, z] = fr.at(u, v), { ry = 0, ...rest } = o; out.push(P("box", x, y + h / 2, z, w, h, d, mat, { ry: yaw + ry, wonk: 0, ...rest })); };
  const c = (u: number, y: number, v: number, r: number, h: number, mat: Mat, o: Partial<Part> = {}) => { const [x, z] = fr.at(u, v); out.push(P("cyl", x, y + h / 2, z, r * 2, h, r * 2, mat, { wonk: 0, ...o })); };
  const ball = (u: number, y: number, v: number, r: number, mat: Mat, o: Partial<Part> = {}) => { const [x, z] = fr.at(u, v); out.push(P("ball", x, y + r, z, r * 2, r * 2, r * 2, mat, o)); };
  const sign = (u: number, y: number, v: number, w: number, h: number, text: string, board: string, ink: string, o: Partial<Part> = {}) => { const [x, z] = fr.at(u, v); out.push(P("sign", x, y, z, w, h, 0.03, "sign", { ry: yaw, text, board, ink, ...o })); };
  if (mask & snareBit("mat")) { // a doormat a hand's width too high off the ground, on four fat springs
    const { u, v, hu, hv } = MAT;
    for (const s of [-1, 1]) for (const t of [-1, 1]) for (let k = 0; k < 2; k++) c(u + s * (hu - 0.2), 0.07 + k * 0.05, v + t * (hv - 0.16), 0.09, 0.03, "metal", { noInk: k > 0 });
    b(u, 0.17, v, hu * 2, 0.07, hv * 2, "cardboardDark", { color: 0x6b3f26, bold: true });
    for (const t of [-1, 1]) b(u, 0.235, v + t * (hv - 0.07), hu * 2 - 0.1, 0.012, 0.05, "tape", { color: 0x2b1b16, noInk: true });
    sign(u, 0.252, v, hu * 1.75, hv * 1.25, "GO AWAY", "#7d4a2c", "#1d1411", { rx: Math.PI / 2 });
  }
  if (mask & snareBit("bell")) { // a hand bell hung off a crooked stick by the gate, with the string it is on
    const u = 1.72, v = 7.25;
    c(u, 0, v, 0.055, 1.95, "woodDark"); b(u - 0.24, 1.82, v, 0.62, 0.08, 0.08, "woodDark", { rz: 0.08 });
    c(u - 0.44, 1.48, v, 0.17, 0.12, "gold", { bold: true }); c(u - 0.44, 1.58, v, 0.12, 0.16, "gold"); ball(u - 0.44, 1.41, v, 0.05, "metal"); c(u - 0.44, 1.72, v, 0.025, 0.12, "metal", { noInk: true });
    sign(u, 1.18, v + 0.07, 0.5, 0.3, "SHE KNOWS", "#f1d9a0", "#7a2430", { rz: 0.07 });
  }
  if (mask & snareBit("lock")) { // a padlock the size of a dinner plate, on a chain, on the right-hand gatepost
    const u = -1.96, v = 7.92; for (let k = 0; k < 4; k++) b(u + (k % 2 ? 0.04 : -0.04), 1.42 + k * 0.1, v - 0.1, 0.09, 0.09, 0.06, "metal", { rz: 0.78 });
    b(u, 0.86, v, 0.46, 0.4, 0.16, "gold", { bold: true }); for (const s of [-1, 1]) b(u + s * 0.14, 1.24, v, 0.07, 0.2, 0.07, "metal"); b(u, 1.42, v, 0.35, 0.07, 0.07, "metal"); c(u, 1.0, v + 0.05, 0.05, 0.1, "metal", { rx: Math.PI / 2, color: 0x1d1420, noInk: true });
  }
  if (mask & snareBit("tape")) { // parcel tape, sticky side up, by somebody who used the whole roll
    const p = patchOf("tape", level), y = 0.075;
    for (let k = 0; k < 5; k++) b(p.u + (k % 2 ? 0.08 : -0.06), y + k * 0.002, p.v - p.hv + 0.13 + k * ((p.hv * 2 - 0.26) / 4), p.hu * 2 - (k % 3) * 0.12, 0.012, 0.2, "tape", { ry: (k - 2) * 0.05, flat: true, noInk: true, color: k % 2 ? 0xd9a441 : 0xc98f2f });
    for (const s of [-1, 1]) b(p.u + s * 0.5, y + 0.014, p.v, 0.18, 0.012, p.hv * 2.1, "tape", { ry: s * 0.35, flat: true, noInk: true, color: 0xe0b154 });
    c(p.u + p.hu - 0.1, 0.07, p.v + p.hv - 0.1, 0.17, 0.12, "tape", { color: 0xc98f2f }); c(p.u + p.hu - 0.1, 0.075, p.v + p.hv - 0.1, 0.09, 0.125, "cardboardDark"); // (the roll)
    b(p.u - 0.7, y + 0.02, p.v + 0.1, 0.14, 0.09, 0.32, "canvasRed", { ry: 0.4 }); // (somebody's shoe)
  }
  if (mask & snareBit("glove")) { // a present. For you! With a hole in the front
    const [u, v] = GLOVE[level];
    b(u, 0.06, v, 0.78, 0.72, 0.7, "canvasRed", { color: 0x2f7f86, bold: true }); b(u, 0.78, v, 0.86, 0.12, 0.78, "canvasRed", { color: 0x276c73 });
    b(u, 0.06, v, 0.14, 0.86, 0.8, "gold", { noInk: true }); b(u, 0.79, v, 0.88, 0.13, 0.14, "gold", { noInk: true });
    for (const s of [-1, 1]) b(u + s * 0.17, 0.9, v, 0.32, 0.16, 0.12, "gold", { rz: s * 0.45 });
    c(u, 0.38, v + 0.3, 0.2, 0.12, "metal", { rx: Math.PI / 2, color: 0x1d1420, noInk: true }); // (the hole)
    ball(u, 0.3, v + 0.3, 0.14, "canvasRed", { color: 0xd8342f });
    const p = patchOf("glove", level); b(p.u, 0.065, p.v, p.hu * 2, 0.03, p.hv * 2, "wood", { tint: 1.1 }); // (the plate you shouldn't stand on)
    sign(u, 1.16, v, 0.72, 0.24, "FREE GIFT", "#f1d9a0", "#7a2430", { rz: -0.06 }); b(u, 0.98, v - 0.03, 0.05, 0.1, 0.03, "woodDark", { noInk: true });
  }
  return out;
}
