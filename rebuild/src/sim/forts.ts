// RB23.1: THE SIX FORT LEVELS, as a first BLOCK-OUT for Blake's comparison sheet ("show me visual comparisons of the
// proposed levels before investing heavily in the final details"). Each level is a list of parts in the fort's own
// frame: `u` to its right, `v` forward (toward the market), from the middle of its plot. The plot is a slice of the
// roundabout's green: 16 m deep (v -8 to +8), about 17 m wide at the gate and 35 m at the back. ONE fence, on the
// plot's own line (Blake: "keep where the paling fences are, just upgrade the fence"): `cityscene.ts` draws it by
// level; this file hangs the gate in its gateway. Nothing here is solid yet and
// nothing is wired to a match: `?fort=1..6` puts that level on all four plots, `?fort=9` puts four different ones out
// so they can be compared across the park.
//
// His rules for all of them: each level keeps the last one's character (the first cardboard box is still in the
// middle of the mansion); posts under platforms, beams that meet, gates joined to their fences, nothing floating; all
// four plots the same; the owner's colour on it.
import { dressWealth } from "./fortwealth.js";
import { P, type Part, type Mat } from "./parts.js";
import { CITY } from "./city.js";
import { SQUARE, SQ, plotBox } from "./square.js";
import { polyBox, type Box } from "../../../shared/src/arena.js";
import { LOOT } from "./loot.js";
import { PLAYER_COLORS } from "../../../shared/src/constants.js";
import { banner, emblem, fencing, GATE, shade } from "./fortyard.js";

export const FORT_NAMES = ["", "THE SHOEBOX", "CARDBOARD COTTAGE", "PENNY PINCHER'S PALACE", "CASHFLOW CASTLE", "MILLIONAIRE'S MANSION", "THE CARDBOARD TYCOON"];
export const FORT_MAX = 6;
/** each level's room: how wide, how deep, and how far its middle is behind (-) or in front of (+) the middle of the plot */
export const FORT_SIZE: [number, number][] = [[0, 0], [0, 0], [4.8, 4], [7.6, 6.6], [10, 8.4], [14.2, 9.6], [18, 10.6]];
export const FORT_BACK = [0, 0, 0, 0.25, 0, -0.25, -1.0];
/** each owner's colour, as paint: red, royal blue, emerald, golden yellow (RB37, Blake's palette: the players' own colours, exactly) */
export const TEAM = PLAYER_COLORS.map((c) => parseInt(c.slice(1), 16));
/** a fort's PLOT: its slice of the roundabout's green, from near the plaza out to near the kerb. The fence stands on its edge. */
export const PLOT = { half: (29 * Math.PI) / 180, r0: CITY.plaza + 3.5, r1: CITY.kerb - 3.5 };
/** is this spot inside that fort's fence? (`pad`: how far inside) */
export function inPlot(f: { x: number; z: number }, x: number, z: number, pad = 0.4): boolean {
  if (SQUARE) { const b = plotBox(f); return x > b.x0 + pad && x < b.x1 - pad && z > b.z0 + pad && z < b.z1 - pad; }
  const r = Math.sqrt(x * x + z * z);
  if (r < PLOT.r0 + pad || r > PLOT.r1 - pad) return false;
  let d = Math.atan2(z, x) - Math.atan2(f.z, f.x); d = Math.atan2(Math.sin(d), Math.cos(d));
  return Math.abs(d) * r < PLOT.half * r - pad;
}
/** the fort's own frame, and its fixed places: where the UPGRADES board stands, where you stand to use it, and a spot in the front yard that is clear at every level */
export function fortFrame(f: { x: number; z: number }) {
  const n = Math.hypot(f.x, f.z) || 1, fx = SQUARE ? 0 : -f.x / n, fz = SQUARE ? -Math.sign(f.z) : -f.z / n, rx = fz, rz = -fx, yaw = Math.atan2(fx, fz);
  const at = (u: number, v: number): [number, number] => [f.x + rx * u + fx * v, f.z + rz * u + fz * v];
  const [bx, bz] = at(3.6, 6.0), [px, pz] = at(3.6, SQUARE ? 6.8 : 7.0), [yx, yz] = at(0, 6.9);
  return { fx, fz, rx, rz, yaw, at, board: { x: bx, z: bz, yaw }, pad: { x: px, z: pz, r: 1.5 }, yard: { x: yx, z: yz } };
}
const mulberry = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** a place where one banked thing is shown (its BASE) */
export interface Spot { x: number; y: number; z: number; yaw: number }
/** (RB23.2) where a fort shows its owner's stash: shelf places for hand-sized things, floor places for big ones, and where the taped crates of the overflow are stacked */
export interface FortSlots { small: Spot[]; big: Spot[]; crates: Spot[] }
export interface FortBuild { parts: Part[]; solids: Box[]; slots: FortSlots }
/** does this kind of thing sit on a shelf (else it stands on the floor)? */
export const shelfSized = (kind: number): boolean => { const k = LOOT[kind]; return (k.carry === "pocket" || k.carry === "hands") && k.size[0] <= 0.6 && k.size[1] <= 0.5 && k.size[2] <= 0.6; };
/**
 * THE STASH ON DISPLAY (Blake: real models on shelves; when there is more than the fort can show, the most valuable
 * get the room and the rest is taped crates; everyone sees it). `kinds`: what the owner has banked. The same on every
 * machine: dearest first, then by kind.
 */
export function stashLayout(level: number, slot: number, f: { x: number; z: number }, kinds: number[]): { shown: { kind: number; at: Spot }[]; crates: Spot[]; over: number } {
  const s = fortBuild(level, slot, f).slots, order = [...kinds].sort((a, b) => LOOT[b].cash - LOOT[a].cash || a - b);
  const shown: { kind: number; at: Spot }[] = []; let ns = 0, nb = 0, over = 0;
  for (const kind of order) {
    if (shelfSized(kind) && ns < s.small.length) shown.push({ kind, at: s.small[ns++] });
    else if (!shelfSized(kind) && nb < s.big.length) shown.push({ kind, at: s.big[nb++] });
    else over++;
  }
  return { shown, crates: s.crates.slice(0, Math.min(s.crates.length, Math.ceil(over / 2))), over };
}
const built = new Map<string, FortBuild>();
/** one fort at one level: what is drawn, and what is solid (the shared movement code's boxes) */
export function fortBuild(level: number, slot: number, f: { x: number; z: number }): FortBuild {
  const key = `${level}:${slot}:${f.x}:${f.z}`; let hit = built.get(key);
  if (!hit) built.set(key, (hit = make(level, slot, f)));
  return hit;
}
export const fortParts = (level: number, slot: number, f: { x: number; z: number }): Part[] => {
  // (RB38, "fort geometry optimisation") a third of a mansion was its lightbulbs. A small round thing is drawn with fewer sides; its size, its place and its colour don't change
  const l = fortBuild(level, slot, f).parts; for (const p of l) { const m = Math.max(p.w, p.h, p.d); if (p.shape === "ball") p.shape = m < 0.36 ? "bead" : m < 1.2 ? "blob" : "ball"; else if (p.shape === "cyl" && m < 0.36) p.shape = "hex"; } return l;
};

function make(level: number, slot: number, f: { x: number; z: number }): FortBuild {
  const out: Part[] = [], solids: Box[] = [], fr = fortFrame(f), { fx, fz, rx, rz, yaw } = fr, team = TEAM[slot % 4];
  const slots: FortSlots = { small: [], big: [], crates: [] };
  const spot = (list: Spot[], u: number, y: number, v: number, turn = 0) => { const [x, z] = at(u, v); list.push({ x, y, z, yaw: yaw + turn }); };
  /** a stack of taped crates: two by two, two high */
  const stack = (u: number, v: number) => { for (let k = 0; k < 8; k++) spot(slots.crates, u + (k % 2) * 0.58, k >= 4 ? 0.4 : 0, v + ((k >> 1) % 2) * 0.58, (k * 0.37) % 0.5 - 0.25); };
  let vo = 0; // how far back from the middle of the plot the building's own middle is
  const at = (u: number, v: number): [number, number] => [f.x + rx * u + fx * (v + vo), f.z + rz * u + fz * (v + vo)];
  /** a box: `w` across, `h` high, `d` front to back; `y` is its BASE */
  const b = (u: number, y: number, v: number, w: number, h: number, d: number, mat: Mat, o: Partial<Part> = {}) => { const [x, z] = at(u, v); out.push(P("box", x, y + h / 2, z, w, h, d, mat, { ry: yaw, wonk: 0, ...o })); };
  /** the same footprint as something SOLID (never thinner than `min`: a thin wall lets a fast slide through) */
  const hard = (u: number, y: number, v: number, w: number, h: number, d: number, min = 0.24) => { const hw = Math.max(w, min) / 2, hd = Math.max(d, min) / 2; solids.push({ ...polyBox([at(u - hw, v - hd), at(u + hw, v - hd), at(u + hw, v + hd), at(u - hw, v + hd)], h, "crate", y), off: false }); };
  /** a box that is drawn AND solid */
  const sb = (u: number, y: number, v: number, w: number, h: number, d: number, mat: Mat, o: Partial<Part> = {}) => { b(u, y, v, w, h, d, mat, o); hard(u, y, v, w, h, d, 0); };
  const post = (u: number, y: number, v: number, r: number, h: number, mat: Mat, o: Partial<Part> = {}) => { const [x, z] = at(u, v); out.push(P("cyl", x, y + h / 2, z, r * 2, h, r * 2, mat, { wonk: 0, ...o })); };
  const ball = (u: number, y: number, v: number, r: number, mat: Mat, o: Partial<Part> = {}) => { const [x, z] = at(u, v); out.push(P("ball", x, y + r, z, r * 2, r * 2, r * 2, mat, o)); };
  const sign = (u: number, y: number, v: number, w: number, h: number, text: string, board: string, ink: string, turn = 0) => { const [x, z] = at(u, v); out.push(P("sign", x, y, z, w, h, 0.06, "sign", { ry: yaw + turn, text, board, ink })); };
  const flag = (u: number, v: number, h: number) => { post(u, 0, v, 0.05, h, "woodDark"); b(u + 0.38, h - 0.55, v, 0.7, 0.45, 0.04, "flagRed", { color: team }); };
  const L = Math.max(1, Math.min(FORT_MAX, level));

  // ---- THE FENCE, on the plot's own line at every level (Blake: "keep where the paling fences are, just upgrade the
  // fence"): 1 and 2 = scrap planks, waist high, no two alike; 3 = neat timber palings; 4 = tin sheets on steel posts;
  // 5 = a tall stockade; 6 = gold railings on a stone wall. The low fence's own collision is the map's; a taller one
  // adds its height here. The gateway (toward the market) is always open.
  { const rng = mulberry(977 + slot * 131), mid = Math.atan2(f.z, f.x), half = PLOT.half, A = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
    const fh = [0, 0, 0, 1.3, 1.8, 2.2, 2.0][L];
    const run = (p0: [number, number], p1: [number, number]) => {
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (len < 0.5) return;
      const ex = (p1[0] - p0[0]) / len, ez = (p1[1] - p0[1]) / len, ry = Math.atan2(-ez, ex), mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2;
      if (L < 3) {
        out.push(P("box", mx, 0.5 + (rng() - 0.5) * 0.1, mz, len, 0.09, 0.06, "woodDark", { ry, rz: (rng() - 0.5) * 0.06, wonk: 0 }));
        for (let t = 0.25; t < len - 0.1; t += 0.56 + rng() * 0.16) { if (rng() < 0.08) continue; const h = 0.7 + rng() * 0.5, roll = rng(); out.push(P("box", p0[0] + ex * t, h / 2, p0[1] + ez * t, 0.42 + rng() * 0.12, h, 0.05, roll < 0.5 ? "wood" : roll < 0.75 ? "woodDark" : roll < 0.9 ? "cardboard" : "tin", { ry, rz: (rng() - 0.5) * 0.3, wonk: 0, tint: 0.8 + rng() * 0.35 })); }
        return;
      }
      const n2 = Math.max(1, Math.round(len / 2.2)), nx = -ez * 0.12, nz = ex * 0.12;
      solids.push({ ...polyBox([[p0[0] + nx, p0[1] + nz], [p1[0] + nx, p1[1] + nz], [p1[0] - nx, p1[1] - nz], [p0[0] - nx, p0[1] - nz]], fh, "crate", 0), off: false });
      const bar = (y: number, hh: number, d: number, mat: Mat, o: Partial<Part> = {}) => out.push(P("box", mx, y + hh / 2, mz, len, hh, d, mat, { ry, wonk: 0, ...o }));
      for (let k = 0; k <= n2; k++) out.push(P("box", p0[0] + (ex * len * k) / n2, (fh + 0.18) / 2, p0[1] + (ez * len * k) / n2, 0.14, fh + 0.18, 0.14, L === 6 ? "gold" : L === 4 ? "metal" : "woodDark", { ry, wonk: 0 }));
      if (L === 3) { bar(0.08, fh - 0.08, 0.05, "wood", { tint: 1.05 }); bar(0.3, 0.09, 0.09, "woodDark"); bar(fh - 0.3, 0.09, 0.09, "woodDark"); }
      if (L === 4) { bar(0.06, fh - 0.06, 0.04, "tin", { bold: true }); bar(fh, 0.1, 0.12, "flagRed", { color: team }); }
      if (L === 5) { bar(0.06, fh - 0.06, 0.08, "woodDark", { bold: true }); bar(0.5, 0.12, 0.12, "metal"); bar(fh - 0.5, 0.12, 0.12, "metal"); bar(fh, 0.12, 0.14, "flagRed", { color: team }); }
      if (L === 6) { bar(0, 0.6, 0.3, "stone", { color: 0x8a8394, bold: true }); bar(0.6, 0.08, 0.36, "stone", { color: 0x9a93a4 }); for (let t = 0.3; t < len; t += 0.42) out.push(P("box", p0[0] + ex * t, 0.68 + (fh - 0.74) / 2, p0[1] + ez * t, 0.05, fh - 0.74, 0.05, "gold", { ry, wonk: 0, noInk: true })); bar(fh - 0.08, 0.08, 0.1, "gold"); bar(fh, 0.08, 0.12, "flagRed", { color: team }); }
    };
    if (SQUARE) { // (RB37: PRIVATE. Straight sides, as tall as they are hard to get over, and a gateway with a gate in it: `render` hangs the leaves)
      const b = plotBox(f), front = f.z < 0 ? b.z1 : b.z0, back = f.z < 0 ? b.z0 : b.z1, step = L < 3 ? 3.2 : 3.8;
      const line = (p: [number, number], q: [number, number]) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(1, Math.round(l / step)); for (let i = 0; i < k; i++) fencing(out, solids, L, team, [p[0] + ((q[0] - p[0]) * i) / k, p[1] + ((q[1] - p[1]) * i) / k], [p[0] + ((q[0] - p[0]) * (i + 1)) / k, p[1] + ((q[1] - p[1]) * (i + 1)) / k], rng); };
      line([b.x0, back], [b.x1, back]); line([b.x0, front], [b.x0, back]); line([b.x1, front], [b.x1, back]); line([b.x0, front], [f.x - GATE.half, front]); line([f.x + GATE.half, front], [b.x1, front]);
      void SQ;
    } else {
    const n = 8;
    for (let k = 0; k < n; k++) { const a0 = mid - half + (2 * half * k) / n, a1 = mid - half + (2 * half * (k + 1)) / n; run(A(a0, PLOT.r1), A(a1, PLOT.r1)); if (k !== 3 && k !== 4) run(A(a0, PLOT.r0), A(a1, PLOT.r0)); }
    run(A(mid - half, PLOT.r0), A(mid - half, PLOT.r1)); run(A(mid + half, PLOT.r0), A(mid + half, PLOT.r1));
    if (L < 3) for (const a of [mid - half / 4, mid + half / 4]) { const [gx, gz] = A(a, PLOT.r0); out.push(P("cyl", gx, 0.75, gz, 0.16, 1.5, 0.16, "woodDark", { wonk: 0 })); } // the gateposts
    }
    if (L < 3) for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = 1.9; out.push(P("box", f.x + Math.cos(a) * r, 0.03, f.z - 2.9 + Math.sin(a) * r, 0.8, 0.012, 0.14, k % 2 ? "tape" : "cardboardDark", { ry: -a + Math.PI / 2, flat: true, wonk: 0 })); } // the taped ring where the first loot went
  }
  if (SQUARE && L < 3) for (let k = 0; k < 7; k++) { const u = [-7.8, -6.1, 5.4, 8.6, 10.4, -4.4, 7.4][k], v = [-4.6, 3.4, -4.9, 2.2, -2.4, 5.6, 5.0][k]; if (k % 3) b(u, 0.06, v, 0.95, 0.03, 0.7, k % 2 ? "cardboard" : "cardboardDark", { ry: yaw + k, flat: true }); else b(u, 0.06, v, 0.55, 0.42, 0.5, "cardboard", { ry: yaw + k * 0.7 }); } // (RB28: what is lying about on a new plot)
  // (RB37) WHOSE IT IS: the flag at the back, cut to its owner's shape; their mark painted on the ground inside the gate; coloured lamps on the gateposts, for the night
  const dsc = (u: number, y: number, v: number, r: number, d: number, mat: Mat, o: Partial<Part> = {}) => { const [x, z] = at(u, v); out.push(P("cyl", x, y + r, z, r * 2, d * 2, r * 2, mat, { ry: yaw, rx: Math.PI / 2, wonk: 0, ...o })); };
  if (SQUARE) {
    const pb = plotBox(f), corner = (pb.x1 - pb.x0) / 2, side = (pb.x0 + pb.x1) / 2 - f.x, us = side * rx, back = -6.4; banner(b, dsc, post, slot, us + corner - 0.9, back, 5.6 + L * 0.55, team);
    b(0, 0.082, 6.55, 3.3, 0.012, 0.9, "flagRed", { color: team, flat: true, noInk: true }); for (const e of [-1, 1]) b(e * 1.05, 0.09, 6.55, 0.5, 0.012, 0.5, "flagRed", { color: 0xfff3d6, flat: true, noInk: true, ry: yaw + Math.PI / 4 });
    for (const e of [-1, 1]) { b(e * (GATE.half + 0.02), 2.62, 7.62, 0.3, 0.1, 0.3, "metal", { color: 0x231a26 }); ball(e * (GATE.half + 0.02), 2.72, 7.62, 0.17, "gold", { color: team, glow: true }); }
  }
  if (SQUARE) { // the arch over the gate, with whose it is on it (the words are the view's: a name isn't known until somebody has it)
    for (const e of [-1, 1]) post(e * (GATE.half + 0.02), 2.4, 7.6, L >= 5 ? 0.12 : 0.09, 1.3, L >= 5 ? "gold" : L >= 3 ? "metal" : "woodDark", L === 3 || L === 4 ? { color: 0x1f4a3b } : {}); b(0, 2.82, 7.6, 3.72, 0.74, 0.12, "black", { color: 0x231a26, bold: true }); b(0, 3.56, 7.6, 4.3, 0.12, 0.26, L >= 4 ? "gold" : "woodDark"); emblem((u, y, v, ...r) => b(u, y, v, ...r), (u, y, v, r, d, mat, o = {}) => { const [x, z] = at(u, v); out.push(P("cyl", x, y + r, z, r * 2, d * 2, r * 2, mat, { ry: yaw, rx: Math.PI / 2, wonk: 0, ...o })); }, slot, 0, 4.08, 7.6, 0.42, team);
  }
  // the UPGRADES board's two posts (the board itself changes its words: the view draws it)
  for (const du of [-0.62, 0.62]) post(3.6 + du, 0, 6.0, 0.05, 2.0, "woodDark");

  // Reusable scrap mascots, baked into the same two meshes as the building.
  const eyes = (u:number,y:number,v:number,r:number) => {
    for(const side of [-1,1]) {
      ball(u+side*r*1.08,y-r,v,r,"white");
      ball(u+side*r*.96,y-r*.48,v+r*.8,r*.49,"black");
    }
  };
  const crown = (x:number,y:number,z:number,r:number) => {
    post(x,y,z,r,.35*r,"gold");
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7, dx=Math.sin(a)*r*.8,dz=Math.cos(a)*r*.8;
      post(x+dx,y+.25*r,z+dz,.13*r,.54*r,"gold");
      ball(x+dx,y+.72*r,z+dz,.19*r,i%2?"gold":"canvasRed");
    }
  };
  const duck = (x:number,y:number,z:number,r:number) => {
    ball(x,y,z,r,"gold");
    ball(x,y+r*1.1,z+.49*r,r*.8,"gold");
    eyes(x,y+2.02*r,z+1.18*r,r*.215);
    b(x,y+1.51*r,z+1.32*r,1.15*r,.29*r,.87*r,"canvasRed",{color:0xff7528,bold:true});
    for(const side of [-1,1]) ball(x+side*.84*r,y+.48*r,z,.45*r,"gold");
    crown(x,y+2.55*r,z+.49*r,.5*r);
  };
  // ---- what every level has: the first box (the model already stands in the middle), the owner's sign
  if (L === 1) {
    // (RB37: and only here. The model of the first box used to stand in the middle of every fort at every level, mansion and all: "there appears to still be a smaller box fort inside")
    solids.push({ x: f.x, y: 0.725, z: f.z, w: 1.6, h: 1.45, d: 2.1, kind: "crate", off: false }, { x: f.x + 0.1, y: 1.84, z: f.z + 0.42, w: 0.74, h: 0.78, d: 0.8, kind: "crate", off: false });
    // THE SHOEBOX: "charmingly pathetic". A box, a lean-to of flattened cardboard, a mattress, bags and crates.
    b(-1.55, 0, 0.2, 1.1, 0.9, 1.0, "cardboard"); b(-1.5, 0.9, 0.15, 0.8, 0.6, 0.75, "cardboardDark", { ry: yaw + 0.25 });
    b(1.5, 0, -0.5, 0.06, 1.5, 2.0, "cardboard", { rz: 0.32 }); b(1.25, 1.42, -0.5, 0.9, 0.05, 2.0, "cardboardDark", { rz: -0.2 }); // a leaning wall and a flap of roof
    b(1.18, 1.3, -0.5, 0.5, 0.03, 0.25, "tape");
    b(0.2, 0, -1.9, 1.9, 0.2, 0.95, "sofa", { color: 0x6f7f95 }); b(-0.45, 0.2, -1.9, 0.5, 0.12, 0.6, "white", { color: 0xb9b2a4 }); // the mattress and a pillow
    ball(-2.3, 0, -1.2, 0.36, "black"); ball(-1.85, 0, -1.55, 0.3, "black"); ball(-2.2, 0.45, -1.4, 0.26, "black");
    b(2.3, 0, 1.2, 0.42, 0.34, 0.42, "flagRed", { color: 0x2f6fb5 }); b(2.32, 0.34, 1.22, 0.42, 0.34, 0.42, "flagRed", { color: 0xc8402f }); b(1.8, 0, 1.4, 0.42, 0.34, 0.42, "flagRed", { color: 0x3f8f4a });
    b(-0.6, 0, 1.5, 0.42, 0.3, 0.32, "metal"); // the "safe": a cash tin
    post(0.9, 0, 1.9, 0.04, 1.2, "woodDark"); sign(0.9, 1.25, 1.94, 1.1, 0.5, "KEEP OUT (PLEASE)", "#c9955b", "#1b1420");
    // Two discarded pizza cartons and a broomstick aerial. Leave the cash tin and stash clear.
    for (const side of [-1, 1]) {
      b(-1.55 + side * .43, 1.66, .16, 1.04, .065, 1.38, "cardboard", {rz: -side * .43, bold:true});
      b(-1.55 + side * .43, 1.62, .86, 1.04, .12, .045, "canvasRed", {rz: -side * .43});
      b(-1.55 + side * .21, 2.47, -.22, .035, .65, .035, "metal", {rz:-side*.68});
    }
    post(-1.55,1.48,-.22,.045,1.1,"woodDark");
    sign(-1.55,1.16,.692,.76,.36,"PIZZA","#be3425","#fff6d6");
    b(-1.55,.12,.712,.29,.58,.03,"tape");
    b(-1.53,.37,.736,.75,.15,.025,"tape",{rz:.12});
    // The pizza rat has claimed the roof.
    ball(-1.55,1.84,.33,.31,"metal",{color:0x897c95});
    for(const s of [-1,1]) ball(-1.55+s*.23,2.24,.31,.15,"sofa",{color:0xfd849e});
    eyes(-1.55,2.19,.6,.086);
    ball(-1.55,2.03,.67,.07,"black");
    flag(-2.6, 2.2, 2.4); emblem(b, dsc, slot, 0.35, 0.98, 1.12, 0.36, team);
    // THE STASH: a petty criminal's collection. A pallet, two boxes past their best, the good things on top, the rest on the ground round it
    for (const dv of [-0.5, 0, 0.5]) b(3.6, 0.1, -1.2 + dv, 2.2, 0.05, 0.34, "wood"); for (const du of [-0.95, 0, 0.95]) b(3.6 + du, 0, -1.2, 0.14, 0.1, 1.3, "woodDark");
    b(3.0, 0.15, -1.45, 0.78, 0.5, 0.62, "cardboard", { ry: yaw + 0.12, bold: true }); b(3.0, 0.65, -1.16, 0.7, 0.02, 0.26, "cardboardDark", { rx: 0.5 }); b(4.05, 0.15, -1.42, 0.7, 0.3, 0.6, "cardboardDark", { ry: yaw - 0.2 }); b(3.0, 0.36, -1.13, 0.5, 0.12, 0.02, "tape", { noInk: true });
    hard(3.5, 0, -1.42, 1.9, 0.6, 0.66, 0);
    for (const [u, y, v] of [[2.84, 0.66, -1.46], [3.2, 0.66, -1.5], [4.05, 0.46, -1.42], [3.0, 0.16, -0.82], [3.6, 0.16, -0.78], [4.2, 0.16, -0.84], [2.3, 0, -0.5], [4.9, 0, -0.7]] as const) spot(slots.small, u, y, v, u * 0.7); spot(slots.big, 5.0, 0, -2.6, 0.4); spot(slots.big, 3.2, 0, -3.0, -0.3); stack(-4.2, 0.6);
    return { parts: out, solids, slots };
  }
  // from level 2 there is a FRAME: it grows a lot each level (Blake: "bigger jumps"), until the mansion fills the plot
  const S = FORT_SIZE[L][0], D = FORT_SIZE[L][1], H = [0, 0, 2.45, 2.95, 3.8, 4.3, 5.1][L], hu = S / 2, hv = D / 2;
  /** the gateway in the plot's fence (the fence itself is drawn with the plot): two tall posts, a lintel, the name, a leaf standing open */
  const gate = (posts: Mat, leaf: Mat | number, h: number) => {
    vo = 0; if (SQUARE) { return; } /* RB37: the leaves are hung by the view, and they SHUT */ const gv = SQUARE ? 7.6 : 8.1, gu = 1.96;
    for (const s2 of [-1, 1]) post(s2 * gu, 0, gv, 0.12, h + 0.8, posts, { bold: true });
    b(0, h + 0.66, gv, gu * 2 + 0.5, 0.16, 0.16, posts); b(0, h + 0.82, gv, gu * 2 + 0.9, 0.07, 0.3, "flagRed", { color: team });
    for (const s2 of [-1, 1]) b(s2 * (gu + 0.55), 0.1, gv + 0.75, 1.9, h - 0.1, 0.07, typeof leaf === "number" ? "flagRed" : leaf, { ry: yaw + s2 * 1.15, bold: true, ...(typeof leaf === "number" ? { color: leaf } : {}) });
    sign(0, h + 1.3, gv + 0.02, 3.6, 0.6, FORT_NAMES[L], L >= 4 ? "#2a3340" : "#8a6238", "#f3e6c8");
  };
  if (L === 2) {
    // CARDBOARD COTTAGE (RB37): four real walls out of fridge boxes, a pitched roof in the owner's colour, a stepped gable copied off the houses over the road, windows held shut with tape
    const dw = 1.9, ink = { color: 0x5e2c22, noInk: true }, dk = shade(team, 0.7), wallTo = (u: number, y: number, v: number, w: number, h: number, d: number, o: Partial<Part> = {}) => { b(u, y, v, w, h, d, "cardboard", o); hard(u, y, v, w, h, d); };
    b(0, 0.065, 0, S - 0.1, 0.03, D - 0.1, "cardboardDark", { flat: true }); for (const [u, v] of [[-hu, -hv], [hu, -hv], [-hu, hv], [hu, hv]]) post(u, 0, v, 0.09, H, "woodDark");
    wallTo(0, 0, -hv, S, H, 0.1, { bold: true }); wallTo(-hu, 0, 0, 0.1, H, D); wallTo(hu, 0, 0, 0.1, H, D); { const w = (S - dw) / 2; wallTo(-hu + w / 2, 0, hv, w, H, 0.1, { bold: true }); wallTo(hu - w / 2, 0, hv, w, H, 0.1, { bold: true }); wallTo(0, 2.1, hv, dw, H - 2.1, 0.1); }
    // bricks, drawn on with a marker by somebody who got bored
    for (const s2 of [-1, 1]) for (let k = 0; k < 7; k++) b(s2 * (dw / 2 + 0.36 + (k % 3) * 0.4 + (k >> 1) % 2 * 0.16), 0.18 + (k >> 1) * 0.17 + (k > 3 ? 1.35 : 0), hv + 0.065, 0.3, 0.1, 0.02, "cardboardDark", ink);
    // the roof: two leaning sheets, striped, with a ridge of tape; and the gable in steps
    for (const s2 of [-1, 1]) for (let j2 = 0; j2 < 4; j2++) { const u = s2 * (j2 + 0.5) * 0.7, y = H + 1.0 - Math.abs(u) * 0.42; b(u, y, 0, 0.76, 0.08, D + 0.7, "flagRed", { color: j2 % 2 ? dk : team, rz: -s2 * 0.4, bold: j2 === 3 }); }
    b(0, H + 1.02, 0, 0.2, 0.12, D + 0.84, "tape"); for (const [w, y] of [[3.7, 0], [2.6, 0.34], [1.5, 0.68]] as const) for (const v of [hv + 0.02, -hv - 0.02]) b(0, H + y, v, w, 0.36, 0.09, "cardboard", { bold: v > 0 }); b(0, H - 0.1, hv + 0.09, S + 0.2, 0.16, 0.12, "flagRed", { color: dk }); for (let k = -3; k <= 3; k++) b(k * 0.68, H - 0.3, hv + 0.09, 0.14, 0.2, 0.1, "cardboardDark"); // (its brackets, like the grand houses')
    post(1.55, H + 0.3, -0.9, 0.17, 1.25, "cardboardDark", { bold: true }); post(1.55, H + 1.2, -0.9, 0.2, 0.12, "tape"); post(1.55, H + 1.55, -0.9, 0.22, 0.1, "metal"); // a chimney: a poster tube
    // the door, open, in the owner's colour, with somebody else's plastic handle; two windows; a box of flowers
    b(dw / 2 + 0.28, 0.05, hv + 0.42, 0.86, 2.0, 0.06, "flagRed", { color: team, ry: yaw - 1.1, bold: true }); ball(dw / 2 + 0.54, 0.95, hv + 0.74, 0.07, "island", { color: 0xff8fc4 }); for (const s2 of [-1, 1]) b(s2 * (dw / 2 + 0.05), 0, hv + 0.07, 0.1, 2.16, 0.05, "woodDark"); b(0, 2.1, hv + 0.07, dw + 0.2, 0.1, 0.06, "woodDark");
    for (const s2 of [-1, 1]) { const u = s2 * (dw / 2 + 0.74); b(u, 0.98, hv + 0.07, 0.74, 0.78, 0.03, "metal", { color: 0x232a36, noInk: true }); for (const rz of [0.75, -0.75]) b(u, 1.31, hv + 0.09, 0.95, 0.09, 0.02, "tape", { rz, noInk: true }); b(u, 0.9, hv + 0.1, 0.9, 0.09, 0.14, "woodDark"); b(u, 1.76, hv + 0.09, 0.9, 0.12, 0.1, "flagRed", { color: dk }); }
    b(-dw / 2 - 0.74, 0.62, hv + 0.2, 0.86, 0.24, 0.26, "cardboardDark"); for (let k = 0; k < 4; k++) ball(-dw / 2 - 1.02 + k * 0.19, 0.84, hv + 0.2, 0.08, k % 2 ? "gold" : "canvasRed", { noInk: true });
    emblem(b, dsc, slot, 0, H + 0.62, hv + 0.1, 0.4, team); sign(0, H + 0.12, hv + 0.16, 2.5, 0.34, "CARDBOARD COTTAGE", "#8a6238", "#f3e6c8"); flag(hu + 0.5, hv + 0.3, 3.0);
    // inside: open shelves down the left, a bench on the right with a cooler under it, bulbs on a string, an armchair by the back wall
    b(-hu + 0.13, 0.1, -0.25, 0.05, 1.75, 2.5, "woodDark"); for (const e of [-1, 1]) b(-hu + 0.34, 0.1, -0.25 + e * 1.25, 0.48, 1.75, 0.05, "woodDark"); for (let k = 0; k < 3; k++) b(-hu + 0.34, 0.42 + k * 0.55, -0.25, 0.5, 0.05, 2.5, "wood"); hard(-hu + 0.34, 0.1, -0.25, 0.5, 1.75, 2.56, 0);
    b(hu - 0.42, 0, -0.5, 0.66, 0.78, 1.7, "wood"); b(hu - 0.42, 0.78, -0.5, 0.74, 0.06, 1.8, "woodDark"); hard(hu - 0.42, 0, -0.5, 0.74, 0.84, 1.8, 0); b(0.35, 0, -hv + 0.55, 0.95, 0.42, 0.8, "sofa", { color: dk }); b(0.35, 0.42, -hv + 0.25, 0.95, 0.55, 0.2, "sofa", { color: dk });
    for (let k = 0; k < 4; k++) ball(-1.4 + k * 0.93, H - 0.3, 0.3, 0.07, "gold", { glow: true, noInk: true }); 
    // the stash: three shelves of five and two on the bench; big things against the walls outside and by the armchair
    for (let k = 0; k < 3; k++) for (let j2 = 0; j2 < 5; j2++) spot(slots.small, -hu + 0.36, 0.475 + k * 0.55, 0.72 - j2 * 0.49, Math.PI / 2); for (const v of [-0.95, -0.1]) spot(slots.small, hu - 0.42, 0.85, v, -Math.PI / 2);
    spot(slots.big, -0.75, 0.1, -hv + 0.7, 0.2); spot(slots.big, hu + 1.2, 0, 0.4); spot(slots.big, hu + 1.4, 0, -1.5, 0.3); spot(slots.big, -hu - 1.3, 0, 0.6, -0.3); stack(-hu - 1.8, -1.8);
    b(-hu - 0.75, 0, hv + 0.3, 0.6, 0.62, 0.6, "metal", { color: 0x9aa3ad }); duck(-hu - 0.75, 0.62, hv + 0.3, 0.27);
    return { parts: out, solids, slots };
  }
  // ---- levels 3 to 6: a real ROOM you walk into (Blake). Walls on a frame, a wide doorway, the owner's colour on the
  // door, the roof's edge and the gate; the stash and the safe along the walls inside.
  vo = FORT_BACK[L];
  const wall: Mat = "cardboard", trim: Mat = L === 6 ? "gold" : "woodDark", door = L === 6 ? 3.3 : L === 5 ? 2.8 : L === 4 ? 2.4 : 2, dh = L === 6 ? 3.6 : L === 5 ? 3.2 : L === 4 ? 2.75 : 2.3;
  const mine = (u: number, y: number, v: number, w: number, h: number, d: number, o: Partial<Part> = {}) => b(u, y, v, w, h, d, "flagRed", { color: team, ...o });
  b(0, 0.065, 0, S - 0.1, 0.03, D - 0.1, L === 6 ? "canvasRed" : "wood", { flat: true, tint: 0.85, ...(L === 6 ? { color: shade(team, 0.55) } : {}) }); // the floor
  for (const [u, v] of [[-hu, -hv], [hu, -hv], [-hu, hv], [hu, hv]]) post(u, 0, v, 0.12, H, trim, { bold: true });
  const ws = (u: number, y: number, v: number, w: number, h: number, d: number, o: Partial<Part> = {}) => { b(u, y, v, w, h, d, wall, o); hard(u, y, v, w, h, d); }; // a wall: drawn, and solid
  ws(0, 0, -hv, S, H, 0.12, { bold: true }); ws(-hu, 0, 0, 0.12, H, D); ws(hu, 0, 0, 0.12, H, D);
  { const w = (S - door) / 2; ws(-hu + w / 2, 0, hv, w, H, 0.12); ws(hu - w / 2, 0, hv, w, H, 0.12); ws(0, dh, hv, door, H - dh, 0.12); } // the front, with its doorway
  for (const s2 of [-1, 1]) b(s2 * (door / 2 + 0.06), 0, hv + 0.07, 0.12, dh + 0.12, 0.06, trim); b(0, dh, hv + 0.07, door + 0.24, 0.12, 0.06, trim); // the door's frame
  mine(-door / 2 - 0.42, 0.05, hv + 0.42, 0.9, dh - 0.1, 0.06, { ry: yaw + 1.15, bold: true }); // the door, standing open, in the owner's colour
  for (let k = 0, n2 = L - 2; k < n2; k++) for (const s2 of [-1, 1]) { const u = s2 * (door / 2 + (.5+k)*(hu-door/2)/n2); if (Math.abs(u) > hu - 0.7) continue; b(u, 1.15, hv + 0.07, 0.95, 0.95, 0.04, "metal", { color: 0x232a36, noInk: true }); b(u, 1.05, hv + 0.1, 1.15, 0.1, 0.12, trim); mine(u, 2.1, hv + 0.09, 1.15, 0.1, 0.08); } // windows
  // inside: the stash shelves along the back wall, the workbench on the right, the safe in the back corner
  { const sw = S * 0.55; b(-hu * 0.25, 0.08, -hv + 0.13, sw, 1.9, 0.06, "woodDark"); for (const e of [-1, 1]) b(-hu * 0.25 + e * (sw / 2 - 0.03), 0.08, -hv + 0.38, 0.06, 1.9, 0.5, "woodDark"); hard(-hu * 0.25, 0.08, -hv + 0.35, sw, 1.9, 0.5, 0); // OPEN shelving (a back, two ends, the boards): the stash stands on it
    for (let k = 0; k < 3; k++) b(-hu * 0.25, 0.5 + k * 0.55, -hv + 0.38, sw + 0.06, 0.05, 0.56, "wood");
    // THE STASH (RB23.2): four rows of places on the shelves, big things along the left wall and by the door, crates in the front corner
    { const n = Math.floor((sw - 0.3) / 0.6); for (let row = 0; row < 4; row++) for (let k = 0; k < n; k++) spot(slots.small, -hu * 0.25 - ((n - 1) * 0.6) / 2 + k * 0.6, row < 3 ? 0.555 + row * 0.55 : 1.99, -hv + 0.42); }
    for (let v = -hv + 1.7; v < hv - 0.9; v += 1.6) spot(slots.big, -hu + 0.95, 0.1, v, Math.PI / 2);
    for (let u = -hu + 2.4; u < -door / 2 - 1.2; u += 1.7) spot(slots.big, u, 0.1, hv - 0.9, Math.PI);
    stack(hu - 1.5, hv - 1.5);
    sb(hu - 0.5, 0.08, 0.2, 0.75, 0.8, Math.min(2.4, D * 0.4), "wood"); b(hu - 0.5, 0.88, 0.2, 0.85, 0.06, Math.min(2.5, D * 0.4 + 0.1), "woodDark");
    if (L >= 4) { const k = L === 6 ? 1.3 : L === 5 ? 1.0 : 0.8; sb(hu - 0.2 - k / 2, 0.08, -hv + 0.2 + k / 2, k, k * 1.1, k, "metal", { bold: true, color: L === 6 ? 0xd9a520 : undefined }); ball(hu - 0.2 - k / 2, 0.08 + k * 0.45, -hv + 0.2 + k + 0.02, 0.1, "gold"); } }
  // (RB37) THE PLINTHS, in the middle of the room, where the first box used to be: the best thing you own stands on the first, facing the door
  { const n = L === 3 ? 1 : 3, top = L >= 5 ? 0.95 : 0.85, first = slots.small.splice(0); for (const k of [0, -1, 1].slice(0, n)) { const u = k * 1.55, v = L >= 5 ? -0.6 : -0.35; sb(u, 0.08, v, 0.62, top - 0.08, 0.62, "cardboard", { bold: true, color: L >= 5 ? 0x2a2836 : 0xb07a48 }); b(u, top, v, 0.78, 0.07, 0.78, L >= 4 ? "gold" : "woodDark"); b(u, 0.08, v, 0.76, 0.1, 0.76, L >= 5 ? "gold" : "cardboardDark"); b(u, 0.42, v + 0.32, 0.3, 0.16, 0.02, "flagRed", { color: team, noInk: true }); spot(slots.small, u, top + 0.075, v); } slots.small.push(...first); }
  // An aisle each side of them, with wall-mounted work lights and separate
  // stock / workshop signs. All decor is flush or above head height.
  for(const side of [-1,1]){
    const u=side*(hu-1.23);
    b(u,H-.23,0,.12,.24,D-.15,"metal");
    for(const v of [-D*.28,D*.28]){
      b(u,H-.31,v,.52,.1,1.58,"gold",{glow:true,noInk:true});
    }
    sign(side*(hu-.12),2.16,0,2.2,.52,side<0?"BIG STUFF":"FIX IT (ISH)","#222035","#ffc842",-side*Math.PI/2);
    b(side*1.72,.103,0,.095,.012,D-.42,"tape",{flat:true});
  }
  sign(-hu*.25,2.59,-hv+.2,2.8,.46,"FINDERS KEEPERS","#23364b","#ffda63");
  b(0,H-.12,0,S-.12,.13,D-.12,"woodDark");
  // Dress each room around its stash, in its owner's colour (RB37: it was green and oxblood whoever lived there)
  const accent=shade(team,L>=5?.62:.8);
  const trimY=H-.45;
  b(0,trimY,-hv+.14,S,.24,.18,"flagRed",{color:accent});
  for(const side of [-1,1]){
    b(side*(hu-.14),trimY,0,.18,.24,D,"flagRed",{color:accent});
    b(side*(hu-.1),.12,0,.08,.33,D,trim);
    for(const dv of [-1,1]){
      const z=dv*D*.28;
      b(side*(hu-.1),1.18,z,.08,1.32,1.57,"metal",{color:0x273648});
      for(const pane of [-1,1])
        b(side*(hu-.16),1.3,z+pane*.34,.055,1.06,.59,"gold",{color:0xffcc71,glow:true,noInk:true});
      b(side*(hu-.22),1.14,z,.32,.09,1.82,trim);
    }
    if(L>=5){
      const u=side*(hu-1.6);
      b(u,H-2.47,-hv+.18,1.45,2.28,.08,"flagRed",{color:accent});
      b(u,H-1.73,-hv+.27,.68,.68,.08,"gold",{rz:.785});
      b(u,H-.31,-hv+.23,1.73,.12,.12,"gold");
    }
  }
  if(L===3){
    // Spare pigeonholes and a roost above the tool bench.
    b(hu-.34,1.1,-1.45,.49,.12,1.18,"woodDark");
    for(const z of [-1.71,-1.22]){
      b(hu-.28,1.22,z,.44,.55,.46,"wood");
      ball(hu-.48,1.34,z,.14,"black");
    }
  } else if(L===4){
    for(const u of [2.2,2.62,3.04]){
      post(u,.1,-hv+.3,.145,H-.34,"metal",{color:u===2.62?0xcf4028:0x35506a});
      for(const y of [.42,2.93])post(u,y,-hv+.3,.18,.12,"gold");
    }
    sign(2.66,2.27,-hv+.56,1.65,.52,"DO NOT LICK","#ffb733","#21172a");
  } else {
    // Crystal chandelier made of coat hangers and stolen bulbs.
    post(0,H-.91,0,.055,.81,"gold");
    post(0,H-1.02,0,.76,.14,"gold");
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      ball(.66*Math.sin(a),H-1.28,.66*Math.cos(a),.16,"gold",{glow:true});
    }
    sign(0,H-.94,-hv+.24,4.1,.68,L===5?"MIND THE MONEY":"IN BOXES WE TRUST","#222035","#ffcd4f");
  }
  // ---- what the pathway puts on it (RB30: only WEALTH so far: fortwealth.ts)
  const disc = (u: number, y: number, v: number, r: number, d: number, mat: Mat, o: Partial<Part> = {}) => { const [x, z] = at(u, v); out.push(P("ball", x, y + r, z, r * 2, r * 2, d * 2, mat, { ry: yaw, wonk: 0, ...o, ...(o.ry !== undefined ? { ry: yaw + o.ry } : {}) })); };
  const turned = (fn: typeof b): typeof b => (u, y, v, w, h, d, mat, o = {}) => fn(u, y, v, w, h, d, mat, o.ry !== undefined ? { ...o, ry: yaw + o.ry } : o);
  if (L >= 4) for (const u of [-hu - (L === 6 ? .48 : 1.8), hu + (L === 6 ? .48 : 1.8)]) { post(u, 0, hv + (L === 6 ? .42 : 1.6), 0.06, 3.4, "metal"); b(u, 3.4, hv + (L === 6 ? .27 : 1.45), 0.34, 0.16, 0.4, "metal"); ball(u, 3.22, hv + (L === 6 ? .17 : 1.35), 0.09, "gold", { glow: true }); } // security lights
  dressWealth({ slot, mark: (u, y, v, r, board) => emblem(turned(b), disc, slot, u, y, v, r, team, board), L, S, D, H, hu, hv, door, dh, team, gateV: (SQUARE ? 7.6 : 8.1) - vo, name: FORT_NAMES[L], b: turned(b), sb, hard, post, ball, disc, sign, mine, flag });
  if (L >= 5) { // a lookout on four posts with a rail and a ladder
    const lu = hu + 2.05, lv = -hv + 2.85, lt = 5.2;
    for (const [du, dv] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) { post(lu + du, 0, lv + dv, 0.08, lt, "woodDark"); hard(lu + du, 0, lv + dv, 0.2, 2.4, 0.2, 0); }
    b(lu, 2.5, lv - 0.9, 1.8, 0.08, 0.08, "woodDark", { rz: 0.5 }); b(lu, 2.5, lv + 0.9, 1.8, 0.08, 0.08, "woodDark", { rz: -0.5 }); // braces
    b(lu, lt, lv, 2.3, 0.1, 2.3, "wood", { bold: true }); for (const s2 of [-1, 1]) { b(lu + s2 * 1.12, lt + 0.1, lv, 0.06, 0.9, 2.3, "woodDark"); b(lu, lt + 0.1, lv + s2 * 1.12, 2.3, 0.9, 0.06, "woodDark"); }
    for (const s2 of [-1, 1]) for (const dv of [-1.12, 1.12]) post(lu + s2 * 1.12, lt + 0.1, lv + dv, 0.05, 2.0, "woodDark"); b(lu, lt + 2.1, lv, 2.7, 0.1, 2.7, "flagRed", { color: team, bold: true }); // its little roof, in the owner's colour
    b(lu - 1.2, 0, lv + 0.3, 0.08, lt, 0.08, "wood"); b(lu - 1.2, 0, lv - 0.3, 0.08, lt, 0.08, "wood"); for (let k = 1; k < 12; k++) b(lu - 1.2, k * 0.43, lv, 0.06, 0.05, 0.6, "wood");
    post(lu,lt+2.2,lv,.06,1.79,"woodDark"); mine(lu+.55,lt+3.2,lv,1.12,.68,.05);
  }
  if (L === 6) { // the porch: one low step, six columns, a red carpet to the gate
    sb(0, 0, hv + .975, S - 1.6, 0.16, 1.95, "stone", { color: 0x8a8394 }); // the porch: one low step
    for (const u of [-hu + 1.32, -hu * 0.55, -door / 2 - 0.5, door / 2 + 0.5, hu * 0.55, hu - 1.32]) { post(u, 0.16, hv + 1.5, 0.22, H, "gold", { bold: true }); b(u, 0.16, hv + 1.5, 0.6, 0.16, 0.6, "gold"); b(u, H, hv + 1.5, 0.6, 0.16, 0.6, "gold"); hard(u, 0.16, hv + 1.5, 0.44, H, 0.44, 0); }
    b(0, H + 0.16, hv + 1.0, S - 1.45, 0.14, 1.9, trim, { bold: true }); // the porch roof, from the wall to the columns
    b(0, 0.17, hv + .975, 1.7, 0.02, 1.95, "canvasRed", { flat: true, color: shade(team, 0.8) }); { const v0 = hv + 1.95, v1 = (SQUARE ? 7.6 : 8.1) - vo; b(0, 0.075, (v0 + v1) / 2, 1.7, 0.02, v1 - v0, "canvasRed", { flat: true, color: shade(team, 0.8) }); } // the carpet, over the porch and on to the gate
    for (const s2 of [-1, 1]) { sb(s2 * (hu - 1.55), 0, hv + 2.93, 1.0, 0.5, 1.0, "stone", { color: 0x8a8394 }); ball(s2 * (hu - 1.55), 0.5, hv + 2.93, 0.55, "leafDark"); } // clipped bushes in tubs
  }
  gate(L === 3 ? "woodDark" : L === 6 ? "gold" : "metal", L === 3 ? "wood" : team, [0, 0, 0, 1.3, 1.8, 2.2, 2.0][L]);
  // (RB37) WHAT IT'S PAINTED AS: the higher you climb, the more your cardboard pretends to be. Grey stone for the castle, russet brick for the mansion, dark blue slate and gold for the tycoon.
  // (every tan sheet of the building; crates, piers and anything with a colour of its own stay as they are)
  const paint = [0, 0, 0, 0, 0x8f8a94, 0xa4513a, 0x3b4a60][L]; if (paint) { for (const p of out) if (p.mat === "cardboard" && p.color === undefined && p.hue === undefined && Math.max(p.w, p.h, p.d) > 1.4) p.hue = paint; const mark = [0, 0, 0, 0, 0x5d5966, 0x6e2f24, 0x263143][L]; for (const e of [-1, 1]) for (let r2 = 0; r2 < 5; r2++) for (let k = 0; k < 3; k++) b(e * (hu - 0.55 - k * 0.78 - (r2 % 2) * 0.36), H - 0.42 - r2 * 0.2 - (k % 2) * 0.02, hv + 0.09, L === 4 ? 0.46 : 0.34, L === 4 ? 0.05 : 0.09, 0.02, "cardboardDark", { color: mark, noInk: true }); }
  return { parts: out, solids, slots };
}
