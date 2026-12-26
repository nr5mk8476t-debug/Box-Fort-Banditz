// (RB30) THE WEALTH PATHWAY'S LOOK, levels 3 to 6: what goes ON the building that forts.ts has already made (its room, its doorway, its shelves and its
// solid walls are the same for everybody). Money, green and gold; and never for a moment not a cardboard box: seams, brown tape, felt-tip marble, a
// column made of a carpet tube. Another pathway later is another file like this one. Drawn only: nothing here is solid unless it says `sb`.
import type { Part, Mat } from "./parts.js";
import { shade } from "./fortyard.js";
type O = Partial<Part>;
export interface Kit {
  slot: number; /** the owner's mark on a round board */ mark(u: number, y: number, v: number, r: number, board?: boolean): void;
  L: number; S: number; D: number; H: number; hu: number; hv: number; door: number; dh: number; team: number; gateV: number; name: string;
  b(u: number, y: number, v: number, w: number, h: number, d: number, mat: Mat, o?: O): void;
  sb(u: number, y: number, v: number, w: number, h: number, d: number, mat: Mat, o?: O): void;
  hard(u: number, y: number, v: number, w: number, h: number, d: number, min?: number): void;
  post(u: number, y: number, v: number, r: number, h: number, mat: Mat, o?: O): void;
  ball(u: number, y: number, v: number, r: number, mat: Mat, o?: O): void;
  /** a flat disc facing the market */
  disc(u: number, y: number, v: number, r: number, d: number, mat: Mat, o?: O): void;
  sign(u: number, y: number, v: number, w: number, h: number, text: string, board: string, ink: string, turn?: number): void;
  mine(u: number, y: number, v: number, w: number, h: number, d: number, o?: O): void;
  flag(u: number, v: number, h: number): void;
}
export const GREEN = 0x1f6b45, DEEP = 0x14402c, OX = 0x7a2430, KRAFT = 0xc9955b, MARBLE = 0x2a2836, VEIN = 0xd8b45a;

/** a DOLLAR SIGN of gold boxes, `h` high, standing at (u, y, v) */
function dollar(k: Kit, u: number, y: number, v: number, h: number, depth = 0.16, mat: Mat = "gold") {
  const t = h * 0.14, w = h * 0.5, o = { bold: h > 1.2 };
  for (const f of [0.14, 0.43, 0.72]) k.b(u, y + h * f, v, w, t, depth, mat, o);
  k.b(u + w / 2 - t / 2, y + h * 0.43, v, t, h * 0.43, depth, mat, o); k.b(u - w / 2 + t / 2, y + h * 0.14, v, t, h * 0.43, depth, mat, o); // (u runs to YOUR left as you face the front)
  k.b(u, y, v - depth * 0.1, t * 0.8, h, depth * 0.7, mat, o);
}
/** a money bag: a fat ball with a tied neck and a green mark */
function bag(k: Kit, u: number, y: number, v: number, r: number) { k.ball(u, y, v, r, "cardboard", { color: 0xb98652 }); k.b(u, y + r * 1.72, v, r * 0.75, r * 0.5, r * 0.75, "cardboardDark"); k.b(u, y + r * 1.62, v, r * 0.9, r * 0.16, r * 0.9, "canvasRed", { color: OX }); k.b(u, y + r * 0.62, v + r * 0.93, r * 0.62, r * 0.18, 0.05, "flagRed", { color: GREEN, noInk: true }); k.b(u, y + r * 0.95, v + r * 0.93, r * 0.62, r * 0.18, 0.05, "flagRed", { color: GREEN, noInk: true }); k.b(u, y + r * 0.5, v + r * 0.94, r * 0.16, r * 0.82, 0.05, "flagRed", { color: GREEN, noInk: true }); }
/** a jar of coins on a ledge */
function jar(k: Kit, u: number, y: number, v: number, s = 1) { k.post(u, y, v, 0.17 * s, 0.34 * s, "gold"); k.post(u, y + 0.34 * s, v, 0.17 * s, 0.12 * s, "metal", { color: 0x9fd4ee }); k.post(u, y + 0.46 * s, v, 0.19 * s, 0.07 * s, "canvasRed"); }
/** brown tape over the seams: down each corner, and a slapdash cross where something came apart */
function tape(k: Kit) {
  const { hu, hv, H, D } = k;
  for (const s of [-1, 1]) { k.b(s * (hu - 0.1), 0.15, hv + 0.075, 0.3, H - 0.3, 0.02, "tape", { noInk: true }); k.b(s * (hu + 0.075), 0.15, hv - 0.2, 0.02, H - 0.3, 0.3, "tape", { noInk: true }); for (const f of [0.3, 0.66]) k.b(s * (hu + 0.075), H * f, 0, 0.02, 0.16, D - 0.5, "cardboardDark", { noInk: true }); }
  const u = -hu + 0.95; for (const rz of [0.6, -0.5]) k.b(u, H * 0.8, hv + 0.085, 0.8, 0.13, 0.02, "tape", { rz, noInk: true });
}
/** a column: a carpet tube with a painted base and top, and tape where the paper has split */
function column(k: Kit, u: number, v: number, y: number, h: number, r: number, mat: Mat, colour?: number) { const o = colour === undefined ? {} : { color: colour }; k.post(u, y, v, r, h, mat, { bold: true, ...o }); k.b(u, y, v, r * 2.7, r * 0.8, r * 2.7, "gold"); k.b(u, y + h - r * 0.8, v, r * 2.7, r * 0.8, r * 2.7, "gold"); k.post(u, y + h * 0.36, v, r * 1.05, 0.14, "tape", { noInk: true }); }
/** felt-tip marble: a dark green sheet with gold wiggles that don't quite join */
function marble(k: Kit, u: number, y: number, v: number, w: number, h: number) { k.b(u, y, v, w, h, 0.05, "flagRed", { color: MARBLE, noInk: true }); const n = Math.max(2, Math.round(w / 0.9)); for (let i = 0; i < n; i++) { const x = u - w / 2 + (w * (i + 0.5)) / n; k.b(x, y + h * 0.18, v + 0.03, 0.045, h * 0.42, 0.02, "flagRed", { color: VEIN, noInk: true, rz: 0.5 - (i % 3) * 0.3 }); k.b(x + 0.16, y + h * 0.52, v + 0.03, 0.045, h * 0.34, 0.02, "flagRed", { color: VEIN, noInk: true, rz: -0.55 + (i % 2) * 0.3 }); } }
/** a gold rail on little posts, from u0 to u1 */
function rail(k: Kit, u0: number, u1: number, y: number, v: number, h = 0.62) { const w = u1 - u0, n = Math.max(1, Math.round(w / 0.7)); k.b((u0 + u1) / 2, y + h, v, w + 0.1, 0.09, 0.12, "gold"); for (let i = 0; i <= n; i++) k.b(u0 + (w * i) / n, y, v, 0.07, h, 0.07, "gold", { noInk: i % 2 === 1 }); }
/** the owner's own face in a gold frame: a bandit's mask, a grin, and their colour on top */
function portrait(k: Kit, u: number, y: number, v: number, h: number) {
  const w = h * 0.8; k.b(u, y, v, w + 0.26, h + 0.26, 0.1, "gold", { bold: true }); k.b(u, y + 0.13, v + 0.05, w, h, 0.05, "flagRed", { color: OX, noInk: true });
  k.disc(u, y + 0.13 + h * 0.18, v + 0.1, w * 0.33, 0.1, "white", { color: 0xe9b48a }); k.b(u, y + 0.13 + h * 0.47, v + 0.17, w * 0.64, h * 0.15, 0.06, "black", { noInk: true }); for (const s of [-1, 1]) k.disc(u + s * w * 0.15, y + 0.13 + h * 0.49, v + 0.21, h * 0.05, 0.05, "white", { noInk: true }); k.b(u, y + 0.13 + h * 0.3, v + 0.17, w * 0.3, h * 0.04, 0.06, "black", { noInk: true }); k.mine(u, y + 0.13 + h * 0.66, v + 0.15, w * 0.62, h * 0.17, 0.12);
}
/** the vault: a great round door on a hinge, with a wheel in the middle and bolts round the edge */
function vault(k: Kit, u: number, y: number, v: number, r: number) { k.disc(u, y, v, r, 0.24, "metal", { bold: true, color: 0x8d9aa6 }); k.disc(u, y + r * 0.18, v + 0.12, r * 0.82, 0.16, "metal", { color: 0xb9c6cf }); k.disc(u, y + r * 0.72, v + 0.24, r * 0.28, 0.14, "gold"); for (let i = 0; i < 3; i++) k.b(u, y + r * 0.95, v + 0.32, r * 1.05, 0.1, 0.08, "gold", { rz: (i * Math.PI) / 3 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.disc(u + Math.cos(a) * r * 0.86, y + r * 0.92 + Math.sin(a) * r * 0.86, v + 0.13, r * 0.075, 0.12, "gold", { noInk: true }); } }
/** strings of bank notes, pegged out like washing */
function notes(k: Kit, u0: number, u1: number, y: number, v: number) { const n = Math.round((u1 - u0) / 0.62); k.b((u0 + u1) / 2, y, v, u1 - u0, 0.03, 0.03, "black", { noInk: true }); for (let i = 0; i < n; i++) { const u = u0 + ((u1 - u0) * (i + 0.5)) / n; k.b(u, y - 0.24 - (i % 2) * 0.03, v, 0.46, 0.24, 0.03, "flagRed", { color: i % 3 ? 0x59b368 : 0x3f9a58, rz: ((i * 7) % 5 - 2) * 0.04 }); } }

/** the BACK, which the whole street sees: whatever the boxes had in them before, a painted dollar, and more tape than wall */
function back(k: Kit) {
  const { S, H, hu, hv } = k, v = -hv - 0.075; for (let i = 1; i < 4; i++) k.b(-hu + (S * i) / 4, 0.1, v, 0.26, H - 0.2, 0.02, "tape", { noInk: true }); k.b(0, H * 0.5, v - 0.01, S - 0.3, 0.2, 0.02, "cardboardDark", { noInk: true });
  k.sign(-hu * 0.55, H * 0.7, v - 0.05, S * 0.34, 0.55, "THIS WAY UP", "#c9955b", "#1b1420", Math.PI); k.sign(hu * 0.5, H * 0.28, v - 0.05, S * 0.3, 0.5, "FRAGILE-ISH", "#231a26", "#ffd76a", Math.PI); k.b(0, H - 0.3, v - 0.03, S + 0.2, 0.24, 0.08, "flagRed", { color: k.team });
  for (const [f, w] of [[0.16, 0.9], [0.42, 0.9], [0.68, 0.9]] as const) k.b(hu * 0.5, H * (0.42 + f * 0.62), v - 0.03, w, 0.13, 0.03, "flagRed", { color: k.team, noInk: true }); k.b(hu * 0.5, H * 0.48, v - 0.04, 0.12, H * 0.42, 0.03, "flagRed", { color: k.team, noInk: true }); // (a dollar, more or less, in green paint)
}
export function dressWealth(k: Kit) {
  const { L, S, D, H, hu, hv, door, dh } = k; tape(k); back(k);
  if (L === 3) { // PENNY PINCHER'S PALACE: an old bank's front, cut out of a fridge box and propped up
    k.b(0, H, 0, S + 0.4, 0.14, D + 0.4, "cardboardDark", { bold: true }); k.b(0, H + 0.02, hv + 0.24, S + 0.5, 0.22, 0.12, "flagRed", { color: k.team, bold: true }); k.b(0, H + 0.24, hv + 0.24, S + 0.56, 0.07, 0.18, "gold");
    // the stepped false front, a slot for coins and a dollar
    k.b(0, H + 0.31, hv + 0.08, 5.4, 0.62, 0.14, "cardboard", { bold: true }); k.b(0, H + 0.93, hv + 0.08, 3.6, 0.7, 0.14, "cardboard", { bold: true }); k.b(0, H + 1.63, hv + 0.08, 1.9, 0.6, 0.14, "cardboard", { bold: true });
    for (const [w, y] of [[5.5, 0.88], [3.7, 1.58], [2, 2.18]] as const) k.b(0, H + y, hv + 0.1, w, 0.09, 0.22, "gold"); for (const s of [-1, 1]) k.b(s * 1.5, H + 0.42, hv - 0.55, 0.1, 1.4, 0.1, "woodDark", { rx: 0.5 }); // (its props, round the back)
    k.mark(-2.2, H + 0.62, hv + 0.2, 0.44); k.mark(2.2, H + 0.62, hv + 0.2, 0.44); k.sign(0, H + 0.62, hv + 0.2, 3.5, 0.46, k.name, "#231a26", "#ffd76a"); dollar(k, 0, H + 1.02, hv + 0.22, 1.1);
    // THE TILL, on the roof: somebody is always listening for it
    k.b(-1.9, H + 0.14, -0.7, 1.5, 0.75, 1.2, "flagRed", { color: shade(k.team, 0.6), bold: true }); k.b(-1.9, H + 0.89, -1, 1.3, 0.5, 0.6, "flagRed", { color: shade(k.team, 0.6) }); k.b(-1.9, H + 1.39, -1, 0.9, 0.34, 0.12, "white", { color: 0xe8dcc0 }); for (let i = 0; i < 6; i++) k.b(-2.35 + (i % 3) * 0.45, H + 0.9, -0.35 + Math.floor(i / 3) * 0.3, 0.26, 0.1, 0.18, "gold", { noInk: true }); k.b(-1.9, H + 0.2, 0.1, 1.3, 0.24, 0.6, "metal"); k.b(-1.9, H + 0.42, 0.12, 1.1, 0.06, 0.5, "flagRed", { color: 0x59b368, noInk: true });
    bag(k, 1.9, H + 0.14, -0.4, 0.5); bag(k, 2.75, H + 0.14, 0.1, 0.36);
    for (const s of [-1, 1]) { k.b(s * 2.41, 0.8, hv + 0.2, 1.7, 0.12, 0.4, "gold"); jar(k, s * 2.41 - 0.5, 0.92, hv + 0.2); jar(k, s * 2.41, 0.92, hv + 0.22, 1.25); jar(k, s * 2.41 + 0.5, 0.92, hv + 0.2, 0.85); k.b(s * 2.41, 2.14, hv + 0.2, 1.6, 0.16, 0.5, "flagRed", { color: k.team, rx: 0.25 }); column(k, s * (door / 2 + 0.34), hv + 0.24, 0.02, dh + 0.3, 0.13, "flagRed", k.team); }
    k.b(0, dh + 0.32, hv + 0.26, door + 1.3, 0.16, 0.36, "gold"); k.sign(0, 2.02, -hv + 0.72, 1.6, 0.36, "COINS: MIND YOUR TOES", "#231a26", "#ffd76a");
    k.b(hu - 0.55, 0.08, -hv + 0.55, 0.62, 0.7, 0.62, "metal", { bold: true }); k.disc(hu - 0.55, 0.25, -hv + 0.88, 0.17, 0.08, "gold"); // the mini vault
    k.sb(-hu - 1.0, 0, -0.6, 0.8, 0.7, 0.8, "cardboard"); jar(k, -hu - 1.0, 0.7, -0.6, 1.6); k.sb(hu + 1.4, 0, 0.6, 0.8, 0.8, 1.6, "cardboard", { bold: true }); bag(k, hu + 1.4, 0.8, 0.5, 0.36); k.flag(hu + 0.4, hv + 0.4, 3.8);
    return;
  }
  // from level 4 the ground floor wears felt-tip marble and a gold line
  const side = (S - door) / 2 - 0.5; for (const s of [-1, 1]) marble(k, s * (door / 2 + 0.36 + side / 2), 0.05, hv + 0.09, side, 0.98); for (const s of [-1, 1]) k.b(s * (door / 2 + 0.36 + side / 2), 1.03, hv + 0.1, side, 0.07, 0.1, "gold");
  if (L === 4) { // CASHFLOW CASTLE: four taped turrets, a vault for a front door, a balcony for waving at the poor
    k.b(0, H, 0, S + 0.4, 0.14, D + 0.4, "cardboardDark", { bold: true }); k.b(0, H + 0.02, hv + 0.24, S + 0.44, 0.24, 0.12, "flagRed", { color: k.team, bold: true }); for (let u = -hu + 2.1; u <= hu - 2; u += 1.16) if (Math.abs(u) > 1.9) k.b(u, H + 0.14, hv + 0.02, 0.66, 0.6, 0.34, "cardboard", { bold: true });
    for (const s of [-1, 1]) for (const v of [hv - 0.55, -hv + 0.55]) { const u = s * (hu - 0.55), top = v > 0 ? 2.5 : 1.7; k.b(u, H + 0.1, v, 1.7, top, 1.7, "cardboard", { bold: true }); k.b(u, H + 0.1 + top, v, 1.95, 0.22, 1.95, "flagRed", { color: k.team }); for (const x of [-0.68, 0.68]) for (const z of [-0.68, 0.68]) k.b(u + x, H + 0.32 + top, v + z, 0.5, 0.52, 0.5, "cardboard"); if (v > 0) { k.b(u, H + 0.7, v + 0.86, 0.36, 1.0, 0.05, "black", { noInk: true }); k.b(u, H + 0.62, v + 0.9, 0.7, 0.1, 0.16, "gold"); k.b(u, H + 0.4, v + 0.87, 1.5, 0.14, 0.03, "tape", { rz: 0.12, noInk: true }); k.post(u, H + 0.3 + top, v, 0.05, 1.6, "woodDark"); k.b(u + 0.42, H + 1.2 + top, v, 0.8, 0.55, 0.05, "flagRed", { color: k.team }); dollar(k, u + 0.42, H + 1.26 + top, v + 0.05, 0.42, 0.04); } }
    for (const s of [-1, 1]) k.mark(s * (hu - 0.55), H + 2.05, hv + 0.36, 0.42); vault(k, -door / 2 - 1.62, 0.5, hv + 0.34, 1.25); k.b(-door / 2 - 0.35, 1.1, hv + 0.3, 0.3, 0.22, 0.4, "metal"); k.b(-door / 2 - 0.35, 2.1, hv + 0.3, 0.3, 0.22, 0.4, "metal"); // (hinged open: it hasn't shut since it was made)
    for (const s of [-1, 1]) column(k, s * (door / 2 + 0.36), hv + 0.62, 0.02, H - 0.35, 0.17, "gold");
    k.b(0, H - 0.34, hv + 0.62, 4.6, 0.2, 1.3, "cardboardDark", { bold: true }); rail(k, -2.2, 2.2, H - 0.14, hv + 1.2); for (const s of [-1, 1]) k.b(s * 2.2, H + 0.44, hv + 0.75, 0.1, 0.08, 0.9, "gold"); k.sign(0, H - 0.58, hv + 1.29, 4.3, 0.44, k.name, "#231a26", "#ffd76a"); k.b(0, H + 0.14, hv + 0.08, 1.2, 1.9, 0.1, "flagRed", { color: shade(k.team, 0.6) }); dollar(k, 0, H + 2.2, hv + 0.1, 1.5); // the balcony, its door, and the sign over it
    bag(k, 2.7, 0, hv + 0.75, 0.42); bag(k, 3.45, 0, hv + 0.6, 0.5); bag(k, 3.1, 0.66, hv + 0.62, 0.36); bag(k, -1.3, H + 0.14, -1.2, 0.55); bag(k, 0.2, H + 0.14, -1.6, 0.7); bag(k, 1.6, H + 0.14, -1.1, 0.5);
    k.sb(-hu - 1.6, 0, -1.0, 1.3, 1.0, 2.2, "cardboard", { bold: true }); bag(k, -hu - 1.6, 1.0, -1.4, 0.42); bag(k, -hu - 1.55, 1.0, -0.5, 0.36); return;
  }
  // ---- 5 and 6 share an upper storey, a mansard roof and gold columns
  const us = S * (L === 6 ? 0.62 : 0.55), ud = D * 0.62, uv = -hv + ud / 2 + 0.3, uh = L === 6 ? 2.8 : 2.4, top = H + 0.16 + uh;
  k.b(0, H, 0, S + 0.4, 0.16, D + 0.4, "cardboardDark", { bold: true }); k.b(0, H, hv + 0.24, S + 0.46, 0.24, 0.12, "flagRed", { color: k.team, bold: true }); k.b(0, H + 0.24, hv + 0.26, S + 0.5, 0.07, 0.16, "gold");
  k.b(0, H + 0.16, uv, us, uh, ud, "cardboard", { bold: true }); for (const s of [-1, 1]) k.b(s * (us / 2 - 0.12), H + 0.2, uv + ud / 2 + 0.03, 0.3, uh - 0.1, 0.02, "tape", { noInk: true });
  const n = L === 6 ? 4 : 2; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = s * (L === 6 ? 2 + i * 1.02 - (i > 1 ? 9 : 0) : 1.5 + i * 1.45); if (Math.abs(u) > us / 2 - 0.5) continue; k.b(u, H + 0.62, uv + ud / 2 + 0.05, 0.8, 1.35, 0.05, "gold", { glow: true, noInk: true, color: 0xffcc71 }); k.b(u, H + 0.55, uv + ud / 2 + 0.1, 1.0, 0.1, 0.2, "gold"); k.b(u, H + 2.0, uv + ud / 2 + 0.08, 1.05, 0.16, 0.2, "flagRed", { color: k.team }); }
  k.b(0, top, uv, us + 0.4, 0.2, ud + 0.4, "gold"); k.b(0, top + 0.2, uv, us - 0.3, 0.75, ud - 0.3, "flagRed", { color: shade(k.team, 0.6), bold: true }); k.b(0, top + 0.95, uv, us - 1.3, 0.55, ud - 1.1, "flagRed", { color: k.team, bold: true }); k.b(0, top + 1.5, uv, us - 1.2, 0.09, ud - 1, "gold");
  rail(k, -hu + 0.3, -us / 2 - 0.2, H + 0.16, hv - 0.05); rail(k, us / 2 + 0.2, hu - 0.3, H + 0.16, hv - 0.05);
  const roof = top + 1.59;
  if (L === 5) { // MILLIONAIRE'S MANSION
    for (const u of [-hu + 0.7, -hu * 0.52, -door / 2 - 0.5, door / 2 + 0.5, hu * 0.52, hu - 0.7]) column(k, u, hv + 0.5, 0.02, H - 0.05, 0.2, "gold");
    portrait(k, 0, H + 0.46, uv + ud / 2 + 0.06, 1.75); k.b(0, dh + 0.24, hv + 0.62, 6.3, 0.14, 0.9, "cardboardDark", { bold: true }); k.sign(0, dh + 0.68, hv + 1.08, 6.1, 0.62, k.name, "#231a26", "#ffd76a"); for (let i = -4; i <= 4; i++) k.ball(i * 0.7, dh + 1.02, hv + 1.06, 0.08, "gold", { glow: true, noInk: true }); // (a row of bulbs)
    for (const s of [-1, 1]) k.mark(s * 3.45, dh + 0.68, hv + 1.12, 0.42); dollar(k, 0, roof, uv, 1.7); for (const s of [-1, 1]) { k.b(s * 2.6, top + 0.9, uv - 0.6, 0.8, 1.7, 0.8, "cardboard", { bold: true }); k.b(s * 2.6, top + 2.6, uv - 0.6, 1.0, 0.18, 1.0, "gold"); bag(k, s * (hu - 1.4), H + 0.16, 0.4, 0.62); }
    const v0 = hv + 0.1; k.b(0, 0.075, (v0 + k.gateV) / 2, 1.7, 0.02, k.gateV - v0, "canvasRed", { flat: true, noInk: true, color: shade(k.team, 0.7) });
    // THE FOUNTAIN: a paddling pool, a bucket and a lot of blue paper
    k.hard(-4.7, 0, hv + 1.75, 1.7, 0.5, 1.7); k.post(-4.7, 0.02, hv + 1.75, 0.95, 0.36, "flagRed", { color: 0x8a8394, bold: true }); k.post(-4.7, 0.34, hv + 1.75, 0.8, 0.07, "island", { color: 0x2f9fd8 }); k.post(-4.7, 0.36, hv + 1.75, 0.13, 0.75, "gold"); k.post(-4.7, 1.08, hv + 1.75, 0.42, 0.13, "gold"); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.b(-4.7 + Math.cos(a) * 0.36, 0.55, hv + 1.75 + Math.sin(a) * 0.36, 0.09, 0.72, 0.09, "island", { color: 0x8fd8ff, rz: Math.cos(a) * 0.35, noInk: true }); }
    // THE PRESS: two cardboard cameras on broomsticks
    for (const [u, v, r] of [[-1.75, hv + 2.0, 0.5], [1.75, hv + 1.7, -0.5]] as const) { k.post(u, 0, v, 0.045, 1.25, "woodDark"); for (const s of [-1, 1]) k.b(u + s * 0.17, 0, v + 0.06, 0.05, 0.75, 0.05, "woodDark", { rz: s * 0.45 }); k.b(u, 1.2, v, 0.5, 0.38, 0.36, "cardboard", { ry: r }); k.disc(u - r * 0.1, 1.28, v - 0.22, 0.13, 0.2, "black"); k.b(u, 1.58, v, 0.2, 0.12, 0.2, "canvasRed"); }
    k.sb(-hu - 1.3, 0, hv - 2.2, 0.8, 1.0, 0.8, "cardboardDark"); bag(k, -hu - 1.3, 1.0, hv - 2.2, 0.36); return;
  }
  // ---- THE CARDBOARD TYCOON: there was a lot of cardboard left
  portrait(k, -2.55, H + 0.95, uv + ud / 2 + 0.06, 1.65); portrait(k, 2.55, H + 0.95, uv + ud / 2 + 0.06, 1.65);
  for (const s of [-1, 1]) { const u = s * (hu - 1.7); k.b(u, H + 0.16, uv + 0.3, 2.7, 3.5, ud - 0.8, "cardboard", { bold: true }); k.b(u, H + 1.2, uv + ud / 2 - 0.05, 0.9, 1.6, 0.05, "gold", { glow: true, noInk: true, color: 0xffcc71 }); k.b(u, H + 3.66, uv + 0.3, 3.0, 0.24, ud - 0.5, "gold"); k.b(u, H + 3.9, uv + 0.3, 2.3, 0.7, ud - 1.3, "flagRed", { color: k.team, bold: true }); k.b(u, H + 4.6, uv + 0.3, 1.5, 0.5, ud - 2.1, "flagRed", { color: shade(k.team, 0.6), bold: true }); bag(k, u, H + 5.1, uv + 0.3, 0.62); k.b(u - s * 0.6, H + 0.6, uv + ud / 2 - 0.07, 1.4, 0.15, 0.03, "tape", { rz: s * 0.2, noInk: true }); }
  dollar(k, 0, roof, uv, 3.3, 0.45); const cy = roof + 3.35; k.post(0, cy, uv, 0.85, 0.34, "gold", { bold: true }); for (let i = 0; i < 7; i++) { const a = (i * Math.PI * 2) / 7; k.post(Math.sin(a) * 0.7, cy + 0.25, uv + Math.cos(a) * 0.7, 0.13, 0.6, "gold"); k.ball(Math.sin(a) * 0.7, cy + 0.8, uv + Math.cos(a) * 0.7, 0.16, i % 2 ? "gold" : "canvasRed"); }
  for (const s of [-1, 1]) k.mark(s * (hu - 1.7), H + 3.0, uv + ud / 2 + 0.02, 0.5);
  // the porch's columns are solid (forts.ts); over them, a balcony, the name in lights and the washing
  rail(k, -S * 0.29, S * 0.29, H + 0.3, hv + 1.85, 0.7); k.b(0, H + 0.3, hv + 1.2, S * 0.58, 0.08, 1.2, "canvasRed", { flat: true, noInk: true, color: shade(k.team, 0.7) }); k.sign(0, H + 0.03, hv + 1.99, S * 0.62, 0.62, k.name, "#231a26", "#ffd76a"); for (let i = -7; i <= 7; i++) k.ball(i * 0.74, H + 0.42, hv + 2.02, 0.08, "gold", { glow: true, noInk: true });
  vault(k, -hu + 3.05, 0.65, hv + 0.34, 1.35); k.sign(hu - 3.0, 2.3, hv + 0.14, 3.0, 1.1, "I WIN (PROBABLY)", "#231a26", "#ffd76a"); bag(k, hu - 3.7, 0.16, hv + 0.7, 0.48); bag(k, hu - 2.8, 0.16, hv + 0.75, 0.58); bag(k, hu - 3.2, 0.95, hv + 0.65, 0.4);
  notes(k, -hu + 0.4, -us / 2 - 0.1, H + 2.3, hv - 0.3); notes(k, us / 2 + 0.1, hu - 0.4, H + 2.3, hv - 0.3);
  // THE LIMOUSINE: five boxes, four dustbin lids and nothing underneath. It is parked on the roof. Nobody has asked.
  { const v = hv - 1.75, y = H + 0.16, c = { color: 0x22202c }; k.b(0, y + 0.4, v, 7.2, 0.6, 1.6, "cardboard", { ...c, bold: true }); k.b(-0.2, y + 1.0, v, 5.0, 0.56, 1.4, "cardboard", { ...c, bold: true }); for (let i = -2; i <= 2; i++) k.b(-0.2 + i * 0.94, y + 1.07, v + 0.72, 0.74, 0.38, 0.04, "metal", { color: 0x8fd0ff, noInk: true }); k.b(0, y + 0.6, v + 0.81, 7.0, 0.1, 0.03, "gold", { noInk: true }); k.b(1.2, y + 0.5, v + 0.82, 0.8, 0.13, 0.02, "tape", { rz: 0.5, noInk: true }); for (const w of [-2.5, 2.5]) { k.disc(w, y, v + 0.8, 0.42, 0.14, "black"); k.disc(w, y + 0.2, v + 0.9, 0.22, 0.08, "gold"); } dollar(k, 3.4, y + 1.0, v, 0.4, 0.06); }
}
