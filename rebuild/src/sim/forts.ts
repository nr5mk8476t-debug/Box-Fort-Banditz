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
import { P, type Part, type Mat } from "./parts.js";
import { CITY } from "./city.js";
import { polyBox, type Box } from "../../../shared/src/arena.js";
import { LOOT } from "./loot.js";

export const FORT_NAMES = ["", "CARDBOARD CATASTROPHE", "THE HUMBLE DUMP", "FORT KNOCKOFF", "SUBURBAN STRONGHOLD", "CARDBOARD KINGDOM", "THE MAYOR'S MANSION"];
export const FORT_MAX = 6;
/** each level's room: how wide, how deep, and how far its middle is behind (-) or in front of (+) the middle of the plot */
export const FORT_SIZE: [number, number][] = [[0, 0], [0, 0], [3.6, 3.2], [7.0, 5.5], [10.0, 7.0], [12.5, 8.0], [15.0, 9.0]];
export const FORT_BACK = [0, 0, 0, 0.9, 0.5, 0, -0.6];
/** each owner's colour, as paint: red, blue, yellow, green (the players' colours) */
export const TEAM = [0xe5483a, 0x3f8fe0, 0xf2c230, 0x4fbf5a];
/** a fort's PLOT: its slice of the roundabout's green, from near the plaza out to near the kerb. The fence stands on its edge. */
export const PLOT = { half: (29 * Math.PI) / 180, r0: CITY.plaza + 3.5, r1: CITY.kerb - 3.5 };
/** is this spot inside that fort's fence? (`pad`: how far inside) */
export function inPlot(f: { x: number; z: number }, x: number, z: number, pad = 0.4): boolean {
  const r = Math.sqrt(x * x + z * z);
  if (r < PLOT.r0 + pad || r > PLOT.r1 - pad) return false;
  let d = Math.atan2(z, x) - Math.atan2(f.z, f.x); d = Math.atan2(Math.sin(d), Math.cos(d));
  return Math.abs(d) * r < PLOT.half * r - pad;
}
/** the fort's own frame, and its fixed places: where the UPGRADES board stands, where you stand to use it, and a spot in the front yard that is clear at every level */
export function fortFrame(f: { x: number; z: number }) {
  const n = Math.hypot(f.x, f.z) || 1, fx = -f.x / n, fz = -f.z / n, rx = fz, rz = -fx, yaw = Math.atan2(fx, fz);
  const at = (u: number, v: number): [number, number] => [f.x + rx * u + fx * v, f.z + rz * u + fz * v];
  const [bx, bz] = at(3.6, 6.0), [px, pz] = at(3.6, 7.0), [yx, yz] = at(0, 6.9);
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
export const fortParts = (level: number, slot: number, f: { x: number; z: number }): Part[] => fortBuild(level, slot, f).parts;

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
    const n = 8;
    for (let k = 0; k < n; k++) { const a0 = mid - half + (2 * half * k) / n, a1 = mid - half + (2 * half * (k + 1)) / n; run(A(a0, PLOT.r1), A(a1, PLOT.r1)); if (k !== 3 && k !== 4) run(A(a0, PLOT.r0), A(a1, PLOT.r0)); }
    run(A(mid - half, PLOT.r0), A(mid - half, PLOT.r1)); run(A(mid + half, PLOT.r0), A(mid + half, PLOT.r1));
    if (L < 3) for (const a of [mid - half / 4, mid + half / 4]) { const [gx, gz] = A(a, PLOT.r0); out.push(P("cyl", gx, 0.75, gz, 0.16, 1.5, 0.16, "woodDark", { wonk: 0 })); } // the gateposts
    if (L < 3) for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = 1.9; out.push(P("box", f.x + Math.cos(a) * r, 0.03, f.z - 2.9 + Math.sin(a) * r, 0.8, 0.012, 0.14, k % 2 ? "tape" : "cardboardDark", { ry: -a + Math.PI / 2, flat: true, wonk: 0 })); } // the taped ring where the first loot went
  }
  // the UPGRADES board's two posts (the board itself changes its words: the view draws it)
  for (const du of [-0.62, 0.62]) post(3.6 + du, 0, 6.0, 0.05, 2.0, "woodDark");

  // ---- what every level has: the first box (the model already stands in the middle), the owner's sign
  if (L === 1) {
    // CARDBOARD CATASTROPHE: "charmingly pathetic". A box, a lean-to of flattened cardboard, a mattress, bags and crates.
    b(-1.55, 0, 0.2, 1.1, 0.9, 1.0, "cardboard"); b(-1.5, 0.9, 0.15, 0.8, 0.6, 0.75, "cardboardDark", { ry: yaw + 0.25 });
    b(1.5, 0, -0.5, 0.06, 1.5, 2.0, "cardboard", { rz: 0.32 }); b(1.25, 1.42, -0.5, 0.9, 0.05, 2.0, "cardboardDark", { rz: -0.2 }); // a leaning wall and a flap of roof
    b(1.18, 1.3, -0.5, 0.5, 0.03, 0.25, "tape");
    b(0.2, 0, -1.9, 1.9, 0.2, 0.95, "sofa", { color: 0x6f7f95 }); b(-0.45, 0.2, -1.9, 0.5, 0.12, 0.6, "white", { color: 0xb9b2a4 }); // the mattress and a pillow
    ball(-2.3, 0, -1.2, 0.36, "black"); ball(-1.85, 0, -1.55, 0.3, "black"); ball(-2.2, 0.45, -1.4, 0.26, "black");
    b(2.3, 0, 1.2, 0.42, 0.34, 0.42, "flagRed", { color: 0x2f6fb5 }); b(2.32, 0.34, 1.22, 0.42, 0.34, 0.42, "flagRed", { color: 0xc8402f }); b(1.8, 0, 1.4, 0.42, 0.34, 0.42, "flagRed", { color: 0x3f8f4a });
    b(-0.6, 0, 1.5, 0.42, 0.3, 0.32, "metal"); // the "safe": a cash tin
    post(0.9, 0, 1.9, 0.04, 1.2, "woodDark"); sign(0.9, 1.25, 1.94, 1.1, 0.5, "KEEP OUT (PLEASE)", "#c9955b", "#1b1420");
    flag(-2.6, 2.2, 2.4);
    // the stash: a pile on the dirt beside the box
    for (let k = 0; k < 6; k++) spot(slots.small, 3.0 + (k % 3) * 0.6, 0, -1.2 + Math.floor(k / 3) * 0.7, k * 0.9); spot(slots.big, 4.4, 0, -3.2, 0.4); spot(slots.big, 2.4, 0, -3.6, -0.3); stack(-4.2, 0.6);
    return { parts: out, solids, slots };
  }
  // from level 2 there is a FRAME: it grows a lot each level (Blake: "bigger jumps"), until the mansion fills the plot
  const S = FORT_SIZE[L][0], D = FORT_SIZE[L][1], H = [0, 0, 2.2, 2.6, 3.0, 3.2, 3.6][L], hu = S / 2, hv = D / 2;
  /** the gateway in the plot's fence (the fence itself is drawn with the plot): two tall posts, a lintel, the name, a leaf standing open */
  const gate = (posts: Mat, leaf: Mat | number, h: number) => {
    vo = 0; const gv = 8.1, gu = 1.96;
    for (const s2 of [-1, 1]) post(s2 * gu, 0, gv, 0.12, h + 0.8, posts, { bold: true });
    b(0, h + 0.66, gv, gu * 2 + 0.5, 0.16, 0.16, posts); b(0, h + 0.82, gv, gu * 2 + 0.9, 0.07, 0.3, "flagRed", { color: team });
    for (const s2 of [-1, 1]) b(s2 * (gu + 0.55), 0.1, gv + 0.75, 1.9, h - 0.1, 0.07, typeof leaf === "number" ? "flagRed" : leaf, { ry: yaw + s2 * 1.15, bold: true, ...(typeof leaf === "number" ? { color: leaf } : {}) });
    sign(0, h + 1.3, gv + 0.02, 3.6, 0.6, FORT_NAMES[L], L >= 4 ? "#2a3340" : "#8a6238", "#f3e6c8");
  };
  if (L === 2) {
    // THE HUMBLE DUMP: timber posts, pallet walls, a tarpaulin, a bench, a shelf, a string of bulbs, an armchair
    for (const [u, v] of [[-hu, -hv], [hu, -hv], [-hu, hv], [hu, hv]]) post(u, 0, v, 0.08, H, "woodDark");
    b(0, H - 0.1, -hv, S, 0.1, 0.1, "woodDark"); b(0, H - 0.1, hv, S, 0.1, 0.1, "woodDark"); b(-hu, H - 0.1, 0, 0.1, 0.1, D, "woodDark"); b(hu, H - 0.1, 0, 0.1, 0.1, D, "woodDark");
    b(0, H, 0, S + 0.5, 0.05, D + 0.5, "island", { color: 0x2f6f9f, rx: 0.05 }); // the tarp
    for (let k = 0; k < 3; k++) { b(-hu + 0.6 + k * 1.2, 0.05, -hv, 1.05, 1.0, 0.12, "wood"); b(-hu, 0.05, -hv + 0.55 + k * 1.0, 0.12, 1.0, 0.9, "wood"); } // pallets, back and left
    b(hu - 0.5, 0, -0.3, 0.7, 0.78, 1.7, "wood"); b(hu - 0.5, 0.78, -0.3, 0.8, 0.06, 1.8, "woodDark"); // the bench
    b(-hu + 0.35, 0, -0.4, 0.4, 1.5, 1.2, "woodDark"); for (let k = 0; k < 3; k++) b(-hu + 0.35, 0.3 + k * 0.45, -0.4, 0.46, 0.04, 1.26, "wood"); // shelving
    for (let k = 0; k < 4; k++) ball(-hu + 0.5 + k * ((S - 1) / 3), H - 0.42, hv, 0.07, "gold", { glow: true }); // bulbs
    b(0.2, 0, 0.5, 0.9, 0.42, 0.85, "sofa"); b(0.2, 0.42, 0.15, 0.9, 0.55, 0.2, "sofa");
    flag(hu + 0.3, hv + 0.3, 2.8); sign(0, H + 0.35, hv + 0.06, 1.9, 0.5, "THE HUMBLE DUMP", "#8a6238", "#f3e6c8");
    for (const [u, v] of [[-hu, -hv], [hu, -hv], [-hu, hv], [hu, hv]]) hard(u, 0, v, 0.2, H, 0.2, 0);
    hard(0, 0, -hv, S, 1.05, 0.14); hard(-hu, 0, 0, 0.14, 1.05, D); hard(hu - 0.5, 0, -0.3, 0.8, 0.84, 1.8, 0); hard(-hu + 0.35, 0, -0.4, 0.46, 1.5, 1.26, 0);
    // the stash: three shelves of three, big things beside the frame
    for (let k = 0; k < 3; k++) for (const dv of [-0.4, 0, 0.4]) spot(slots.small, -hu + 0.35, 0.34 + k * 0.45, -0.4 + dv, Math.PI / 2); spot(slots.big, hu + 1.3, 0, 0.2); spot(slots.big, hu + 1.5, 0, -1.6, 0.3); spot(slots.big, -hu - 1.4, 0, 0.4, -0.3); stack(-hu - 1.6, -1.8);
    return { parts: out, solids, slots };
  }
  // ---- levels 3 to 6: a real ROOM you walk into (Blake). Walls on a frame, a wide doorway, the owner's colour on the
  // door, the roof's edge and the gate; the stash and the safe along the walls inside.
  vo = FORT_BACK[L]; // (the first cardboard box stays where it is, in the middle of the plot: the room is set so it stands clear of the door)
  const wall: Mat = L === 3 ? "wood" : L === 4 ? "tin" : "cardboard", trim: Mat = L === 6 ? "gold" : "woodDark", door = L === 6 ? 2.6 : 1.8, dh = 2.15;
  const mine = (u: number, y: number, v: number, w: number, h: number, d: number, o: Partial<Part> = {}) => b(u, y, v, w, h, d, "flagRed", { color: team, ...o });
  /** a pitched roof that MEETS at its ridge, with stepped gable ends, over a box `w` by `d` whose walls end at `y` */
  const pitched = (cu: number, cv: number, y: number, w: number, d: number, colour?: number) => {
    const a = w / 2 + 0.35, t = 0.42, len = a / Math.cos(t) + 0.06, rise = a * Math.tan(t);
    for (const s2 of [-1, 1]) b(cu + (s2 * a) / 2, y + rise / 2 - 0.035, cv, len, 0.07, d + 0.6, "tin", { rz: -s2 * t, bold: true, color: colour });
    for (const s2 of [-1, 1]) { b(cu, y, cv + (s2 * d) / 2, w * 0.66, rise * 0.4, 0.1, wall); b(cu, y + rise * 0.4, cv + (s2 * d) / 2, w * 0.3, rise * 0.34, 0.1, wall); }
    b(cu, y + rise - 0.02, cv, 0.16, 0.12, d + 0.7, trim);
    for (const s2 of [-1, 1]) mine(cu + s2 * (a + 0.02), y - 0.14, cv, 0.1, 0.16, d + 0.62); // the eaves, in the owner's colour
    return rise;
  };
  b(0, 0.065, 0, S - 0.1, 0.03, D - 0.1, L === 6 ? "canvasRed" : "wood", { flat: true, tint: 0.85 }); // the floor
  for (const [u, v] of [[-hu, -hv], [hu, -hv], [-hu, hv], [hu, hv]]) post(u, 0, v, 0.12, H, trim, { bold: true });
  const ws = (u: number, y: number, v: number, w: number, h: number, d: number, o: Partial<Part> = {}) => { b(u, y, v, w, h, d, wall, o); hard(u, y, v, w, h, d); }; // a wall: drawn, and solid
  ws(0, 0, -hv, S, H, 0.12, { bold: true }); ws(-hu, 0, 0, 0.12, H, D); ws(hu, 0, 0, 0.12, H, D);
  { const w = (S - door) / 2; ws(-hu + w / 2, 0, hv, w, H, 0.12); ws(hu - w / 2, 0, hv, w, H, 0.12); ws(0, dh, hv, door, H - dh, 0.12); } // the front, with its doorway
  for (const s2 of [-1, 1]) b(s2 * (door / 2 + 0.06), 0, hv + 0.07, 0.12, dh + 0.12, 0.06, trim); b(0, dh, hv + 0.07, door + 0.24, 0.12, 0.06, trim); // the door's frame
  mine(-door / 2 - 0.42, 0.05, hv + 0.42, 0.9, dh - 0.1, 0.06, { ry: yaw + 1.15, bold: true }); // the door, standing open, in the owner's colour
  for (let k = 0, n2 = L - 2; k < n2; k++) for (const s2 of [-1, 1]) { const u = s2 * (door / 2 + 0.9 + k * ((hu - door / 2 - 1.2) / n2) * 1.0 + 0.3); if (Math.abs(u) > hu - 0.7) continue; b(u, 1.15, hv + 0.07, 0.95, 0.95, 0.04, "metal", { color: 0x232a36, noInk: true }); b(u, 1.05, hv + 0.1, 1.15, 0.1, 0.12, trim); mine(u, 2.1, hv + 0.09, 1.15, 0.1, 0.08); } // windows
  // inside: the stash shelves along the back wall, the workbench on the right, the safe in the back corner
  { const sw = S * 0.55; b(-hu * 0.25, 0.08, -hv + 0.13, sw, 1.9, 0.06, "woodDark"); for (const e of [-1, 1]) b(-hu * 0.25 + e * (sw / 2 - 0.03), 0.08, -hv + 0.38, 0.06, 1.9, 0.5, "woodDark"); hard(-hu * 0.25, 0.08, -hv + 0.35, sw, 1.9, 0.5, 0); // OPEN shelving (a back, two ends, the boards): the stash stands on it for (let k = 0; k < 3; k++) b(-hu * 0.25, 0.5 + k * 0.55, -hv + 0.38, sw + 0.06, 0.05, 0.56, "wood");
    // THE STASH (RB23.2): four rows of places on the shelves, big things along the left wall and by the door, crates in the front corner
    { const n = Math.floor((sw - 0.3) / 0.6); for (let row = 0; row < 4; row++) for (let k = 0; k < n; k++) spot(slots.small, -hu * 0.25 - ((n - 1) * 0.6) / 2 + k * 0.6, row < 3 ? 0.555 + row * 0.55 : 1.99, -hv + 0.42); }
    for (let v = -hv + 1.7; v < hv - 0.9; v += 1.6) spot(slots.big, -hu + 0.95, 0.1, v, Math.PI / 2);
    for (let u = -hu + 2.4; u < -door / 2 - 1.2; u += 1.7) spot(slots.big, u, 0.1, hv - 0.9, Math.PI);
    stack(hu - 1.5, hv - 1.5);
    sb(hu - 0.5, 0.08, 0.2, 0.75, 0.8, Math.min(2.4, D * 0.4), "wood"); b(hu - 0.5, 0.88, 0.2, 0.85, 0.06, Math.min(2.5, D * 0.4 + 0.1), "woodDark");
    if (L >= 4) { const k = L === 6 ? 1.3 : L === 5 ? 1.0 : 0.8; sb(hu - 0.2 - k / 2, 0.08, -hv + 0.2 + k / 2, k, k * 1.1, k, "metal", { bold: true, color: L === 6 ? 0xd9a520 : undefined }); ball(hu - 0.2 - k / 2, 0.08 + k * 0.45, -hv + 0.2 + k + 0.02, 0.1, "gold"); } }
  let top = H; // the highest roof, for the flag
  if (L === 3) { // FORT KNOCKOFF: timber on a frame with braces and steel corners, a flat plank roof
    for (const u of [-hu / 2, hu / 2]) b(u, 0, -hv - 0.07, 0.1, H, 0.06, "woodDark"); b(0, H * 0.5, -hv - 0.07, S, 0.1, 0.06, "woodDark");
    for (const [u, v] of [[-hu, -hv], [hu, -hv], [-hu, hv], [hu, hv]]) b(u, 0, v, 0.34, 0.5, 0.34, "metal");
    b(0, H, 0, S + 0.4, 0.12, D + 0.4, "woodDark", { bold: true }); mine(0, H - 0.02, hv + 0.24, S + 0.44, 0.16, 0.08);
    sb(hu + 1.4, 0, 0.6, 0.8, 0.8, 1.6, "wood"); b(hu + 1.4, 0.8, 0.6, 0.9, 0.06, 1.7, "woodDark"); // a second bench, outside
    sb(-hu - 1.0, 0, -0.6, 0.8, 0.7, 0.8, "wood"); b(-hu - 1.0, 0.7, -0.5, 0.7, 0.6, 0.7, "cardboard");
    flag(hu + 0.4, hv + 0.4, 3.8);
  }
  if (L === 4) { // SUBURBAN STRONGHOLD: tin walls, a pitched roof, security lights on their own poles, an alarm box
    top = H + pitched(0, 0, H, S, D);
    sb(-hu - 1.6, 0, -1.0, 1.3, 1.0, 2.2, "tin", { bold: true }); b(-hu - 1.6, 1.0, -1.0, 1.5, 0.08, 2.4, "woodDark"); // a lean-to store at the side
  }
  if (L >= 4) {
    for (const u of [-hu - 1.8, hu + 1.8]) { post(u, 0, hv + 1.6, 0.06, 3.4, "metal"); b(u, 3.4, hv + 1.45, 0.34, 0.16, 0.4, "metal"); ball(u, 3.22, hv + 1.35, 0.09, "gold", { glow: true }); }
    b(hu - 0.6, 2.25, hv + 0.09, 0.36, 0.42, 0.14, "flagRed", { color: 0xd8402f }); ball(hu - 0.6, 2.67, hv + 0.11, 0.07, "gold", { glow: true });
  }
  if (L >= 5) { // an upper storey on the ground floor's flat roof, and a lookout on four posts with a rail and a ladder
    const us = S * (L === 6 ? 0.62 : 0.55), ud = D * 0.62, uv = -hv + ud / 2 + 0.3, uh = L === 6 ? 2.8 : 2.4;
    b(0, H, 0, S + 0.4, 0.16, D + 0.4, trim, { bold: true }); mine(0, H, hv + 0.24, S + 0.44, 0.18, 0.08);
    if (L === 5) for (let u = -hu + 0.4; u <= hu - 0.3; u += 1.3) b(u, H + 0.16, hv + 0.05, 0.7, 0.5, 0.3, "cardboard"); // CARDBOARD KINGDOM: battlements along the front
    b(0, H + 0.16, uv, us, uh, ud, wall, { bold: true });
    for (const u of [-us / 4, us / 4]) { b(u, H + 1.0, uv + ud / 2 + 0.03, 0.95, 0.95, 0.04, "metal", { color: 0x232a36, noInk: true }); mine(u, H + 1.98, uv + ud / 2 + 0.05, 1.15, 0.1, 0.08); }
    top = H + 0.16 + uh + pitched(0, uv, H + 0.16 + uh, us, ud, L === 6 ? 0x7a2f2c : undefined);
    const lu = hu + 2.3, lv = -hv + 1.2, lt = 5.2;
    for (const [du, dv] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) { post(lu + du, 0, lv + dv, 0.08, lt, "woodDark"); hard(lu + du, 0, lv + dv, 0.2, 2.4, 0.2, 0); }
    b(lu, 2.5, lv - 0.9, 1.8, 0.08, 0.08, "woodDark", { rz: 0.5 }); b(lu, 2.5, lv + 0.9, 1.8, 0.08, 0.08, "woodDark", { rz: -0.5 }); // braces
    b(lu, lt, lv, 2.3, 0.1, 2.3, "wood", { bold: true }); for (const s2 of [-1, 1]) { b(lu + s2 * 1.12, lt + 0.1, lv, 0.06, 0.9, 2.3, "woodDark"); b(lu, lt + 0.1, lv + s2 * 1.12, 2.3, 0.9, 0.06, "woodDark"); }
    for (const s2 of [-1, 1]) for (const dv of [-1.12, 1.12]) post(lu + s2 * 1.12, lt + 0.1, lv + dv, 0.05, 2.0, "woodDark"); b(lu, lt + 2.1, lv, 2.7, 0.1, 2.7, "flagRed", { color: team, bold: true }); // its little roof, in the owner's colour
    b(lu - 1.2, 0, lv + 0.3, 0.08, lt, 0.08, "wood"); b(lu - 1.2, 0, lv - 0.3, 0.08, lt, 0.08, "wood"); for (let k = 1; k < 12; k++) b(lu - 1.2, k * 0.43, lv, 0.06, 0.05, 0.6, "wood");
    sb(-hu - 1.3, 0, hv - 0.8, 0.8, 1.0, 0.8, "woodDark"); b(-hu - 1.3, 1.0, hv - 0.8, 0.55, 0.55, 0.55, "gold"); // a trophy stand
    post(0, top - 0.1, uv, 0.05, 2.4, "woodDark"); mine(0.4, top + 1.7, uv, 0.8, 0.5, 0.04);
  }
  if (L === 6) { // THE MAYOR'S MANSION: gold columns on steps, a pediment, a red carpet to the gate, a podium, a throne
    sb(0, 0, hv + 1.3, S + 0.8, 0.16, 2.6, "stone", { color: 0x8a8394 }); // the porch: one low step
    for (const u of [-hu + 0.3, -hu * 0.55, -door / 2 - 0.5, door / 2 + 0.5, hu * 0.55, hu - 0.3]) { post(u, 0.16, hv + 1.5, 0.22, H, "gold", { bold: true }); b(u, 0.16, hv + 1.5, 0.6, 0.16, 0.6, "gold"); b(u, H, hv + 1.5, 0.6, 0.16, 0.6, "gold"); hard(u, 0.16, hv + 1.5, 0.44, H, 0.44, 0); }
    b(0, H + 0.16, hv + 1.0, S + 0.4, 0.14, 1.9, trim, { bold: true }); // the porch roof, from the wall to the columns
    b(0, H + 0.3, hv + 1.5, S * 0.6, 0.5, 0.7, "cardboard", { bold: true }); b(0, H + 0.8, hv + 1.5, S * 0.4, 0.45, 0.6, "cardboard"); b(0, H + 1.25, hv + 1.5, S * 0.2, 0.4, 0.5, "gold");
    b(0, 0.17, hv + 1.3, 1.7, 0.02, 2.6, "canvasRed", { flat: true }); { const v0 = hv + 2.6, v1 = 8.1 - vo; b(0, 0.075, (v0 + v1) / 2, 1.7, 0.02, v1 - v0, "canvasRed", { flat: true }); } // the carpet, over the porch and on to the gate
    sb(-3.2, 0.16, hv + 1.2, 0.8, 1.1, 0.5, "wood"); b(-3.2, 1.26, hv + 1.2, 0.9, 0.08, 0.6, "woodDark"); // the podium
    sb(3.3, 0.16, hv + 1.1, 1.1, 0.6, 1.0, "canvasRed"); b(3.3, 0.76, hv + 0.7, 1.1, 1.7, 0.22, "gold", { bold: true }); for (const s2 of [-1, 1]) b(3.3 + s2 * 0.5, 0.76, hv + 1.1, 0.16, 0.5, 0.9, "gold"); // the throne
    sign(0, H + 2.15, hv + 1.52, S * 0.5, 0.9, "ME 4 MAYOR", "#7a2f2c", "#ffc83a"); sign(-hu - 0.08, 1.6, 0, 1.3, 1.7, "VOTE ME", "#1f3f8a", "#f3e6c8", -Math.PI / 2); sign(hu + 0.08, 1.6, 0, 1.3, 1.7, "TRUST ME", "#1f3f8a", "#f3e6c8", Math.PI / 2);
    for (const s2 of [-1, 1]) { sb(s2 * (hu - 0.9), 0, hv + 3.4, 1.0, 0.5, 1.0, "stone", { color: 0x8a8394 }); ball(s2 * (hu - 0.9), 0.5, hv + 3.4, 0.55, "leafDark"); } // clipped bushes in tubs
  }
  gate(L === 3 ? "woodDark" : L === 6 ? "gold" : "metal", L === 3 ? "wood" : team, [0, 0, 0, 1.3, 1.8, 2.2, 2.0][L]);
  return { parts: out, solids, slots };
}
