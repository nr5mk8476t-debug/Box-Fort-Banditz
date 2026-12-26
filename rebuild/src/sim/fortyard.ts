// (RB37) WHOSE FORT IS THAT? The parts of a fort that say so from across the square, and the fence that keeps everybody else out.
//
// Blake: "I want significantly more distinction between each player's fort... Use a secondary identification system in addition to colour"; "A player's entire fort property should be
// private... A continuous physical fence... Avoid creating obvious invisible walls far above short fences." So: each owner has a COLOUR (forts.ts TEAM) and an EMBLEM (a crown, a
// diamond, a clover, a lightning bolt) with a flag cut to its own shape, and the fence is really as tall as it is hard to get over. You can see through it: a fort is for showing off.
// Everything still looks made by a bandit out of what the city threw away, copying the grand ironwork round the square (docs/rebuild/art-direction.md).
import { P, type Part, type Mat } from "./parts.js";
import { polyBox, type Box } from "../../../shared/src/arena.js";
type O = Partial<Part>;
type Put = (u: number, y: number, v: number, w: number, h: number, d: number, mat: Mat, o?: O) => void;
type Disc = (u: number, y: number, v: number, r: number, d: number, mat: Mat, o?: O) => void;

export const EMBLEMS = ["crown", "diamond", "clover", "bolt"] as const;
/** how high the fence stands (m), by level: nobody gets over any of them (a jump is 1.2 m, spring boots 2.2 m) */
export const FENCE_H = [0, 2.35, 2.4, 2.45, 2.5, 2.6, 2.7];
/** the gateway's half width, the leaf's height */
export const GATE = { half: 1.96, h: 2.2 };
export const shade = (c: number, k: number): number => [16, 8, 0].reduce((n, s) => n | (Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))) << s), 0);

/** the owner's sign: a dark round board with their mark on it, `r` across the radius, facing the way `v` points */
export function emblem(b: Put, disc: Disc, slot: number, u: number, y: number, v: number, r: number, colour: number, board = true) {
  const o: O = { color: colour, noInk: true }, d = 0.05, f = v + 0.05; if (board) { disc(u, y - r, v, r, 0.08, "black", { color: 0x231a26, bold: r > 0.5 }); disc(u, y - r * 0.9, v + 0.02, r * 0.9, 0.08, "white", { color: 0xf1e2b6, noInk: true }); }
  const bar = (du: number, dy: number, w: number, h: number, rz: number) => b(u + du * r, y + dy * r - (h * r) / 2, f + 0.06, w * r, h * r, d, "flagRed", { ...o, rz });
  switch (slot % 4) {
    case 0: bar(0, -0.42, 1.24, 0.3, 0); bar(0, -0.12, 1.1, 0.34, 0); for (const [x, dy, w, rz] of [[-0.44, 0.2, 0.3, 0.2], [0, 0.3, 0.34, 0], [0.44, 0.2, 0.3, -0.2]]) { bar(x, dy, w, 0.62, rz); disc(u + x * r * 1.2, y + (dy + 0.24) * r, f + 0.06, r * 0.15, d, "flagRed", o); } break; // a crown
    case 1: bar(0, 0, 0.92, 0.92, Math.PI / 4); break; // a diamond
    case 2: for (const [x, z] of [[-0.32, -0.08], [0.32, -0.08], [0, 0.4]]) disc(u + x * r, y + z * r - r * 0.32, f + 0.06, r * 0.32, d, "flagRed", o); bar(0, -0.5, 0.16, 0.6, 0.12); break; // a clover
    default: bar(-0.12, 0.36, 0.3, 0.78, -0.42); bar(0, 0, 0.72, 0.24, 0.1); bar(0.12, -0.36, 0.3, 0.78, -0.42); // a bolt of lightning
  }
}
/** the big flag over the back of the plot, cut to its owner's own shape so it can be told without its colour */
export function banner(b: Put, disc: Disc, post: (u: number, y: number, v: number, r: number, h: number, mat: Mat, o?: O) => void, slot: number, u: number, v: number, h: number, colour: number) {
  const w = 2.3, t = 1.35, y = h - t - 0.1, c: O = { color: colour }, at = u - 0.08, run = (x: number, w2: number, dy: number, h2: number, bold = false) => b(at - x - w2 / 2, y + dy, v, w2, h2, 0.05, "flagRed", { ...c, bold });
  post(u, 0, v, 0.07, h, "woodDark", { bold: true }); disc(u, h, v, 0.13, 0.13, "gold");
  switch (slot % 4) {
    case 0: run(0, w * 0.68, 0, t, true); run(w * 0.68, w * 0.32, 0, t * 0.36); run(w * 0.68, w * 0.32, t * 0.64, t * 0.36); break; // a swallowtail
    case 1: for (let i = 0; i < 4; i++) { const k = 1 - i * 0.24; run((w * i) / 4, w / 4 + 0.01, (t * (1 - k)) / 2, t * k, i === 0); } break; // a pennant
    case 2: run(0, w * 0.8, -0.1, t * 1.18, true); break; // a square banner
    default: run(0, w * 0.5, 0, t, true); run(w * 0.5, w * 0.7, t * 0.7, t * 0.3); run(w * 0.5, w * 0.7, t * 0.35, t * 0.3); run(w * 0.5, w * 0.7, 0, t * 0.3); // three streamers
  }
  emblem((a, y0, v0, ...r) => b(a, y0, v0, ...r), disc, slot, at - (slot % 4 === 3 ? w * 0.26 : slot % 4 === 1 ? w * 0.24 : w * 0.38), y + t / 2, v + 0.02, 0.42, 0xfff3d6, false);
}

/** one straight stretch of fence between two posts */
export function fencing(out: Part[], solids: Box[], L: number, team: number, p0: [number, number], p1: [number, number], rng: () => number) {
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (len < 0.3) return;
  const ex = (p1[0] - p0[0]) / len, ez = (p1[1] - p0[1]) / len, ry = Math.atan2(-ez, ex), mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2, H = FENCE_H[L], nx = -ez * 0.12, nz = ex * 0.12, dark = shade(team, 0.62);
  solids.push({ ...polyBox([[p0[0] + nx, p0[1] + nz], [p1[0] + nx, p1[1] + nz], [p1[0] - nx, p1[1] - nz], [p0[0] - nx, p0[1] - nz]], H, "crate", 0), off: false });
  const at = (t: number, y: number, w: number, h: number, d: number, mat: Mat, o: O = {}) => out.push(P("box", p0[0] + ex * t, y + h / 2, p0[1] + ez * t, w, h, d, mat, { ry, wonk: 0, ...o })), bar = (y: number, h: number, d: number, mat: Mat, o: O = {}) => out.push(P("box", mx, y + h / 2, mz, len, h, d, mat, { ry, wonk: 0, ...o }));
  if (L <= 2) { // scrap: whatever was leaning against a skip, nailed up with gaps you can see through, and patched with the owner's tape
    const wild = L === 1; for (const y of [0.45, H - 0.62]) bar(y, 0.1, 0.07, "woodDark", { rz: wild ? (rng() - 0.5) * 0.03 : 0 });
    for (const t of [0, len]) { at(t, 0, 0.17, H + 0.12, 0.17, "woodDark"); at(t, H + 0.12, 0.24, 0.1, 0.24, "flagRed", { color: team }); }
    const step = wild ? 0.5 : 0.42; for (let t = step * 0.8, k = 0; t < len - 0.2; t += step + (wild ? rng() * 0.12 : 0), k++) {
      const h = wild ? H - 0.5 + rng() * 0.5 : H - (k % 2) * 0.14, roll = rng(), mat: Mat = wild ? (roll < 0.45 ? "wood" : roll < 0.7 ? "woodDark" : roll < 0.88 ? "cardboard" : "tin") : roll < 0.8 ? "wood" : "cardboard";
      at(t, 0.06, wild ? 0.2 + rng() * 0.12 : 0.22, h - 0.06, 0.045, mat, { rz: wild ? (rng() - 0.5) * 0.12 : 0, noInk: k % 2 === 1, tint: 0.85 + rng() * 0.3 }); if (k % 5 === 2) at(t, H * (0.5 + rng() * 0.25), 0.34, 0.12, 0.06, "flagRed", { color: team, rz: (rng() - 0.5) * 0.5, noInk: true });
    }
    return;
  }
  // from level 3: the square's own ironwork, copied. Brick piers drawn on cardboard, green (then gold) railings, the owner's colour along the top
  const rich = L >= 5, iron: O = { color: 0x1f4a3b }, pier: Mat = "cardboard";
  for (const t of [0, len]) { at(t, 0, 0.42, H + 0.1, 0.42, pier, { bold: true, color: rich ? 0x8a4a34 : 0x9c5f3c }); for (let r = 0; r < 3; r++) at(t + (r % 2 ? 0.07 : -0.07), 0.42 + r * 0.6, 0.2, 0.09, 0.44, "cardboardDark", { color: 0x5e2c22, noInk: true }); at(t, H + 0.1, 0.56, 0.12, 0.56, "flagRed", { color: team }); at(t, H + 0.24, 0.24, 0.24, 0.24, L === 3 ? "metal" : "gold", { ...(L === 3 ? iron : {}), rz: Math.PI / 4 }); }
  if (L >= 4) { bar(0, 0.5, 0.26, "cardboard", { color: rich ? 0x8a4a34 : 0x9c5f3c, bold: true }); bar(0.5, 0.07, 0.32, L === 6 ? "gold" : "cardboardDark"); }
  const y0 = L >= 4 ? 0.57 : 0.08; for (const y of [y0 + 0.12, H - 0.42]) bar(y, 0.06, 0.06, L === 6 ? "gold" : "metal", L === 6 ? {} : iron); bar(H - 0.1, 0.1, 0.1, "flagRed", { color: L >= 5 ? dark : team });
  for (let t = 0.44, k = 0; t < len - 0.3; t += 0.5, k++) { at(t, y0, 0.05, H - y0 - 0.1, 0.05, L === 6 ? "gold" : "metal", { ...(L === 6 ? {} : iron), noInk: true }); if (L >= 4 && k % 3 === 1) at(t, H, 0.11, 0.16, 0.05, "gold", { rz: Math.PI / 4, noInk: true }); }
}

/** (RB37) ONE LEAF OF THE GATE, hinge at x = 0, the other end at +x: whatever that level's fence is made of, with the owner's colour on it and KEEP OUT in anybody's handwriting. Drawn by the view, which swings it */
export function gateLeaf(L: number, slot: number, team: number): Part[] {
  const out: Part[] = [], w = GATE.half - 0.1, h = GATE.h, b = (x: number, y: number, z: number, bw: number, bh: number, bd: number, mat: Mat, o: O = {}) => { out.push(P("box", x, y + bh / 2, z, bw, bh, bd, mat, { wonk: 0, ...o })); };
  if (L <= 2) { for (let k = 0; k < 4; k++) b(0.24 + k * 0.46, 0.08, 0, 0.36, h - (k % 2) * 0.16, 0.05, k === 2 && L === 1 ? "cardboard" : "wood", { tint: 0.9 + (k % 3) * 0.1 }); for (const y of [0.4, h - 0.5]) b(w / 2, y, 0, w, 0.13, 0.12, "flagRed", { color: team }); b(w / 2, 0.98, 0, w * 1.02, 0.12, 0.09, "woodDark", { rz: 0.62 }); }
  else { const gold = L === 6, m: Mat = gold ? "gold" : "metal", iron: O = gold ? {} : { color: 0x1f4a3b }; for (const y of [0.1, 0.9, h - 0.1]) b(w / 2, y, 0, w, 0.1, 0.09, m, iron); for (const x of [0.06, w - 0.05]) b(x, 0.08, 0, 0.1, h + 0.1, 0.1, m, iron); for (let x = 0.34; x < w - 0.15; x += 0.29) { b(x, 0.1, 0, 0.055, h - 0.05, 0.055, m, { ...iron, noInk: true }); if (L >= 4) b(x, h + 0.04, 0, 0.12, 0.17, 0.05, "gold", { rz: Math.PI / 4, noInk: true }); } b(w / 2, 1.02, 0, w * 0.62, 0.62, 0.07, "flagRed", { color: team, bold: true }); }
  const disc: Disc = (u, y, v, r, d, mat, o = {}) => { out.push(P("cyl", u, y + r, v, r * 2, d * 2, r * 2, mat, { rx: Math.PI / 2, wonk: 0, ...o })); };
  // their mark on both faces
  for (const s of [1, -1]) { const n = out.length; emblem((u, y, v, bw, bh, bd, mat, o) => b(u, y, v, bw, bh, bd, mat, o), disc, slot, w / 2, 1.33, 0.02, 0.27, L <= 2 ? team : 0xfff3d6, L <= 2); if (s < 0) for (let i = n; i < out.length; i++) { const p = out[i]; p.z = -p.z; } }
  return out;
}
