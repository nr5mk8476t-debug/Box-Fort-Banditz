// RB23.1: THE SIX FORT LEVELS, as a first BLOCK-OUT for Blake's comparison sheet ("show me visual comparisons of the
// proposed levels before investing heavily in the final details"). Each level is a list of parts in the fort's own
// frame: `u` to its right, `v` forward (toward the market), from the middle of its plot. Nothing here is solid yet and
// nothing is wired to a match: `?fort=1..6` puts that level on all four plots, `?fort=9` puts four different ones out
// so they can be compared across the park.
//
// His rules for all of them: each level keeps the last one's character (the first cardboard box is still in the
// middle of the mansion); posts under platforms, beams that meet, gates joined to their fences, nothing floating; all
// four plots the same; the owner's colour on it.
import { P, type Part, type Mat } from "./parts.js";

export const FORT_NAMES = ["", "CARDBOARD CATASTROPHE", "THE HUMBLE DUMP", "FORT KNOCKOFF", "SUBURBAN STRONGHOLD", "CARDBOARD KINGDOM", "THE MAYOR'S MANSION"];
/** each owner's colour, as paint: red, blue, yellow, green (the players' colours) */
const TEAM = [0xe5483a, 0x3f8fe0, 0xf2c230, 0x4fbf5a];

export function fortParts(level: number, slot: number, f: { x: number; z: number }): Part[] {
  const out: Part[] = [], n = Math.hypot(f.x, f.z) || 1, fx = -f.x / n, fz = -f.z / n, rx = fz, rz = -fx, yaw = Math.atan2(fx, fz), team = TEAM[slot % 4];
  const at = (u: number, v: number): [number, number] => [f.x + rx * u + fx * v, f.z + rz * u + fz * v];
  /** a box: `w` across, `h` high, `d` front to back; `y` is its BASE */
  const b = (u: number, y: number, v: number, w: number, h: number, d: number, mat: Mat, o: Partial<Part> = {}) => { const [x, z] = at(u, v); out.push(P("box", x, y + h / 2, z, w, h, d, mat, { ry: yaw, wonk: 0, ...o })); };
  const post = (u: number, y: number, v: number, r: number, h: number, mat: Mat, o: Partial<Part> = {}) => { const [x, z] = at(u, v); out.push(P("cyl", x, y + h / 2, z, r * 2, h, r * 2, mat, { wonk: 0, ...o })); };
  const ball = (u: number, y: number, v: number, r: number, mat: Mat, o: Partial<Part> = {}) => { const [x, z] = at(u, v); out.push(P("ball", x, y + r, z, r * 2, r * 2, r * 2, mat, o)); };
  const sign = (u: number, y: number, v: number, w: number, h: number, text: string, board: string, ink: string, turn = 0) => { const [x, z] = at(u, v); out.push(P("sign", x, y, z, w, h, 0.06, "sign", { ry: yaw + turn, text, board, ink })); };
  const flag = (u: number, v: number, h: number) => { post(u, 0, v, 0.05, h, "woodDark"); b(u + 0.38, h - 0.55, v, 0.7, 0.45, 0.04, "flagRed", { color: team }); };

  // ---- what every level has: the first box (the model already stands in the middle), the owner's sign
  const L = Math.max(1, Math.min(6, level));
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
    return out;
  }
  // from level 2 there is a FRAME: four corner posts and a roof, growing each level
  const S = [0, 0, 3.2, 4.4, 5.4, 6.2, 7.4][L], D = [0, 0, 3.0, 3.8, 4.8, 5.4, 6.0][L], H = [0, 0, 2.2, 2.5, 2.8, 2.9, 3.3][L], hu = S / 2, hv = D / 2;
  if (L === 2) {
    // THE HUMBLE DUMP: timber posts, pallet walls, a tarpaulin, a bench, a shelf, a string of bulbs, an armchair
    for (const [u, v] of [[-hu, -hv], [hu, -hv], [-hu, hv], [hu, hv]]) post(u, 0, v, 0.08, H, "woodDark");
    b(0, H - 0.1, -hv, S, 0.1, 0.1, "woodDark"); b(0, H - 0.1, hv, S, 0.1, 0.1, "woodDark"); b(-hu, H - 0.1, 0, 0.1, 0.1, D, "woodDark"); b(hu, H - 0.1, 0, 0.1, 0.1, D, "woodDark");
    b(0, H, 0, S + 0.5, 0.05, D + 0.5, "island", { color: 0x2f6f9f, rx: 0.05 }); // the tarp
    for (let k = 0; k < 3; k++) { b(-hu + 0.55 + k * 1.05, 0.05, -hv, 0.95, 1.0, 0.12, "wood"); b(-hu, 0.05, -hv + 0.55 + k * 0.95, 0.12, 1.0, 0.9, "wood"); } // pallets, back and left
    b(hu - 0.5, 0, -0.3, 0.7, 0.78, 1.7, "wood"); b(hu - 0.5, 0.78, -0.3, 0.8, 0.06, 1.8, "woodDark"); // the bench
    b(-hu + 0.35, 0, -0.4, 0.4, 1.5, 1.2, "woodDark"); for (let k = 0; k < 3; k++) b(-hu + 0.35, 0.3 + k * 0.45, -0.4, 0.46, 0.04, 1.26, "wood"); // shelving
    for (let k = 0; k < 4; k++) ball(-hu + 0.5 + k * ((S - 1) / 3), H - 0.42, hv, 0.07, "gold", { glow: true }); // bulbs
    b(0.2, 0, 0.5, 0.9, 0.42, 0.85, "sofa"); b(0.2, 0.42, 0.15, 0.9, 0.55, 0.2, "sofa");
    flag(hu + 0.3, hv + 0.3, 2.8); sign(0, H + 0.35, hv + 0.06, 1.9, 0.5, "THE HUMBLE DUMP", "#8a6238", "#f3e6c8");
    return out;
  }
  // ---- levels 3 to 6: walls on a frame, a doorway in the front, a yard fence with a gate joined to it
  const wall: Mat = L === 3 ? "wood" : L === 4 ? "tin" : L === 5 ? "tin" : "cardboard", trim: Mat = L === 6 ? "gold" : "woodDark", door = 1.2;
  for (const [u, v] of [[-hu, -hv], [hu, -hv], [-hu, hv], [hu, hv]]) post(u, 0, v, 0.1, H, trim, L === 3 ? {} : { bold: true });
  b(0, 0, -hv, S, H, 0.1, wall, { bold: true }); b(-hu, 0, 0, 0.1, H, D, wall); b(hu, 0, 0, 0.1, H, D, wall);
  { const w = (S - door) / 2; b(-hu + w / 2, 0, hv, w, H, 0.1, wall); b(hu - w / 2, 0, hv, w, H, 0.1, wall); b(0, 2.05, hv, door, H - 2.05, 0.1, wall); } // the front, with its doorway
  if (L === 3) { // exposed framing and braces, steel corners
    for (const u of [-hu / 2, hu / 2]) b(u, 0, -hv - 0.06, 0.1, H, 0.06, "woodDark"); b(0, H * 0.5, -hv - 0.06, S, 0.1, 0.06, "woodDark");
    for (const [u, v] of [[-hu, -hv], [hu, -hv], [-hu, hv], [hu, hv]]) b(u, 0, v, 0.3, 0.5, 0.3, "metal");
    b(0, H, 0, S + 0.3, 0.12, D + 0.3, "woodDark", { bold: true });
    b(hu + 1.3, 0, 0.6, 0.8, 0.8, 1.6, "wood"); b(hu + 1.3, 0.8, 0.6, 0.9, 0.06, 1.7, "woodDark"); b(hu + 1.3, 0.86, 0.2, 0.3, 0.25, 0.3, "metal"); // the crafting bench, outside
    b(-hu - 0.9, 0, -0.6, 0.8, 0.7, 0.8, "wood"); b(-hu - 0.9, 0.7, -0.5, 0.7, 0.6, 0.7, "cardboard");
  }
  if (L >= 4) { // a pitched roof on a ridge beam, security lights on their own poles, an alarm box
    b(0, H, 0, 0.12, 0.7, D + 0.2, trim); b(-hu / 2 - 0.05, H + 0.3, 0, hu + 0.35, 0.07, D + 0.5, "tin", { rz: -0.36, bold: true, color: L === 6 ? 0x7a2f2c : undefined }); b(hu / 2 + 0.05, H + 0.3, 0, hu + 0.35, 0.07, D + 0.5, "tin", { rz: 0.36, bold: true, color: L === 6 ? 0x7a2f2c : undefined });
    for (const u of [-hu - 1.6, hu + 1.6]) { post(u, 0, hv + 1.2, 0.06, 3.2, "metal"); b(u, 3.2, hv + 1.05, 0.34, 0.16, 0.4, "metal"); ball(u, 3.02, hv + 0.95, 0.09, "gold", { glow: true }); }
    b(hu - 0.5, 2.0, hv + 0.08, 0.36, 0.42, 0.14, "flagRed", { color: 0xd8402f }); ball(hu - 0.5, 2.42, hv + 0.1, 0.07, "gold", { glow: true });
  }
  if (L >= 5) { // an upper room, and a lookout on four posts with a rail and a ladder
    const us = S * 0.5, ud = D * 0.5, y = H + 0.75;
    b(-hu * 0.3, H + 0.05, -hv * 0.2, us + 0.3, 0.7, ud + 0.3, "woodDark"); b(-hu * 0.3, y, -hv * 0.2, us, 2.0, ud, L === 6 ? "cardboard" : "cardboard", { bold: true }); b(-hu * 0.3, y + 2.0, -hv * 0.2, us + 0.4, 0.12, ud + 0.4, trim, { bold: true });
    const lu = hu + 2.2, lv = -hv + 0.6, top = 4.4;
    for (const [du, dv] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) post(lu + du, 0, lv + dv, 0.07, top, "woodDark");
    b(lu, top, lv, 2.0, 0.1, 2.0, "wood", { bold: true }); for (const s of [-1, 1]) { b(lu + s * 0.97, top + 0.1, lv, 0.06, 0.9, 2.0, "woodDark"); b(lu, top + 0.1, lv + s * 0.97, 2.0, 0.9, 0.06, "woodDark"); }
    b(lu - 1.05, 0, lv + 0.3, 0.08, top, 0.08, "wood"); b(lu - 1.05, 0, lv - 0.3, 0.08, top, 0.08, "wood"); for (let k = 1; k < 10; k++) b(lu - 1.05, k * 0.44, lv, 0.06, 0.05, 0.6, "wood");
    flag(lu, lv, top + 2.2); flag(-hu - 0.4, hv + 0.4, 4.2);
    b(hu + 0.9, 0, hv - 0.6, 0.7, 1.0, 0.7, "woodDark"); b(hu + 0.9, 1.0, hv - 0.6, 0.5, 0.5, 0.5, "gold"); // a trophy stand
  }
  if (L === 6) { // gold columns on steps, a pediment, a red carpet, a podium, a throne, posters, the big sign
    b(0, 0, hv + 1.2, S + 1.2, 0.18, 2.2, "stone", { color: 0x8a8394 }); b(0, 0.18, hv + 0.9, S + 0.6, 0.18, 1.6, "stone", { color: 0x9a93a4 });
    for (const u of [-hu + 0.2, -hu / 3, hu / 3, hu - 0.2]) { post(u, 0.36, hv + 1.3, 0.2, H - 0.1, "gold", { bold: true }); b(u, 0.36, hv + 1.3, 0.56, 0.16, 0.56, "gold"); b(u, H + 0.1, hv + 1.3, 0.56, 0.16, 0.56, "gold"); }
    b(0, H + 0.26, hv + 1.3, S + 0.4, 0.4, 0.7, "cardboard", { bold: true }); b(0, H + 0.66, hv + 1.3, S * 0.7, 0.4, 0.6, "cardboard"); b(0, H + 1.06, hv + 1.3, S * 0.36, 0.4, 0.5, "gold");
    b(0, 0.37, hv + 3.4, 1.5, 0.02, 4.6, "canvasRed", { flat: true }); // the carpet, down the steps to the gate
    b(-1.9, 0.36, hv + 2.0, 0.8, 1.1, 0.5, "wood"); b(-1.9, 1.46, hv + 2.0, 0.9, 0.08, 0.6, "woodDark"); // the podium
    b(2.0, 0.36, hv + 1.9, 1.1, 0.6, 1.0, "canvasRed"); b(2.0, 0.96, hv + 1.5, 1.1, 1.7, 0.22, "gold", { bold: true }); for (const s of [-1, 1]) b(2.0 + s * 0.5, 0.96, hv + 1.9, 0.16, 0.5, 0.9, "gold"); // the throne
    sign(0, H + 1.9, hv + 1.32, S * 0.9, 0.86, "ME 4 MAYOR", "#7a2f2c", "#ffc83a"); sign(-hu - 0.06, 1.5, 0, 1.1, 1.5, "VOTE ME", "#1f3f8a", "#f3e6c8", -Math.PI / 2); sign(hu + 0.06, 1.5, 0, 1.1, 1.5, "TRUST ME", "#1f3f8a", "#f3e6c8", Math.PI / 2);
    flag(-hu - 0.6, hv + 3.2, 4.6); flag(hu + 0.6, hv + 3.2, 4.6);
  }
  // the yard's fence and its gate: posts every two metres, rails joined to them, the gate hung between two taller posts
  const yu = hu + (L >= 5 ? 3.6 : 2.6), yv0 = -hv - 1.0, yv1 = hv + (L === 6 ? 5.6 : 3.2), fh = L >= 4 ? 1.7 : 1.1, fm: Mat = L === 3 ? "wood" : L === 6 ? "gold" : "metal";
  const rail = (u0: number, v0: number, u1: number, v1: number) => {
    const len = Math.hypot(u1 - u0, v1 - v0), n2 = Math.max(1, Math.round(len / 2));
    for (let k = 0; k <= n2; k++) post(u0 + ((u1 - u0) * k) / n2, 0, v0 + ((v1 - v0) * k) / n2, 0.06, fh + 0.12, L === 6 ? "gold" : "woodDark");
    const along = Math.abs(u1 - u0) > Math.abs(v1 - v0);
    for (const y of [fh * 0.35, fh * 0.85]) b((u0 + u1) / 2, y, (v0 + v1) / 2, along ? len : 0.05, 0.08, along ? 0.05 : len, fm);
    if (L >= 4 && L < 6) b((u0 + u1) / 2, 0.1, (v0 + v1) / 2, along ? len : 0.03, fh - 0.1, along ? 0.03 : len, "tin");
  };
  rail(-yu, yv0, yu, yv0); rail(-yu, yv0, -yu, yv1); rail(yu, yv0, yu, yv1); rail(-yu, yv1, -1.1, yv1); rail(1.1, yv1, yu, yv1);
  for (const s of [-1, 1]) post(s * 1.1, 0, yv1, 0.1, fh + 0.7, trim, { bold: true });
  b(0, fh + 0.62, yv1, 2.4, 0.14, 0.14, trim); // the lintel over the gate
  b(-0.55, 0.1, yv1 + 0.5, 1.05, fh - 0.1, 0.07, L === 3 ? "wood" : L === 6 ? "gold" : "metal", { ry: yaw + 0.9, bold: true }); // one leaf, standing open
  if (L < 6) sign(0, fh + 1.05, yv1 + 0.02, 2.6, 0.5, FORT_NAMES[L], L >= 4 ? "#2a3340" : "#8a6238", "#f3e6c8");
  if (L === 3 || L === 4) flag(yu, yv1, 3.4);
  return out;
}
