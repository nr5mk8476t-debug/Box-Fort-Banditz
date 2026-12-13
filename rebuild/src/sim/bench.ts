// THE BENCHMARK BLOCK (RB17 stage C). Blake's art direction (docs/rebuild/RB17-art-direction.md): an early-2000s city
// neighbourhood as a chunky, black-outlined 3D cartoon, proved on ONE block before it is spread: three shops side by
// side on the avenue you run down when you leave the southern forts.
//
//   BELL DELI        a three-storey oxblood corner walk-up: the door cut across the corner, a green awning round both
//                    street faces, produce crates, a side door for upstairs, a fire escape.
//   LAST STOP VIDEO  a narrow two-storey plum building: a cobalt fascia, posters in the windows, a giant VHS cassette
//                    hung out over the pavement ("meet me under the giant VHS tape").
//   RIVET HARDWARE   a squat, wide teal workshop: a stepped parapet, a burnt-orange sign, a giant hanging spanner, a
//                    roller door rolled up on a bay of timber racks you can step into.
//
// The three weights of line: `bold` on silhouettes, roof edges, awnings and the big hanging signs; the ordinary
// outline on frames, sills, cornices and props; no outline on panes, posters and small marks.
// Outsides only for now (his call): the shops are shut. Only the masses are solid; everything on the pavement side
// hugs the walls or hangs above head height, so the movement line along the pavement stays clear.
import { P, signPart, type Part, type Mat } from "./parts.js";
import type { Pt } from "./city.js";

/** the block is this piece of the map: the first building on the west side of the south avenue, at the corner of the first ring street */
export const BENCH = { x: -12, z: -86 }; // (RB19.1: the first building on the avenue BEYOND the first ring street; it is built mirrored: see cityscene.ts)
/** (for measuring what the block costs: `?bench=0` builds the plain building that was there. Solo pictures only.) */
export const BENCH_ON = !(typeof location !== "undefined" && /[?&]bench=0/.test(location.search));
const OX = 0x7a2e2a, OX_D = 0x5a211f, PLUM = 0x64395e, PLUM_D = 0x4a2a46, TEAL = 0x2f6b6e, TEAL_D = 0x234f52;
const GREEN = 0x1f6b3a, GREEN_D = 0x14482a, COBALT = 0x2447b8, ORANGE = 0xc8581f, CREAM = 0xf4efe2, INKY = 0x1b1420, STEEL = 0x8a8f98;

export function benchBlock(b: { x0: number; x1: number; z0: number; z1: number }, add: (p: Part) => void, prism: (poly: Pt[], y0: number, h: number, mat: Mat, o?: Partial<Part>) => Part, pools: { x: number; z: number; r: number }[], rnd: () => number, pair = false) {
  // (the street front is the east side, x = F; the corner is its south end, on the ring street)
  const X0 = b.x0 + 0.12, F = b.x1 - 0.12, ZS = b.z0 + 0.12, ZN = b.z1 - 0.12, E = Math.PI / 2;
  /** a box by its corners */
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: number, o: Partial<Part> = {}) => add(P("box", (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), "white", { color, wonk: 0, ...o }));
  /** a wall by its corners: plain flat colour (the brief: "leave plenty of uninterrupted wall colour"); `bricksE` adds the few brick marks */
  const wall = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, hue: number, o: Partial<Part> = {}) => add(P("box", (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), "white", { color: hue, wonk: 0, bold: true, ...o }));
  /** a pane on the east face (shader-drawn: 15 dark window, 16 lit, 17 shop glass, 18 door) */
  const paneE = (z: number, y: number, w: number, h: number, pat: number, style = 0, out = 0.05) => add(P("box", F + out, y, z, w, h, 0.1, pat === 18 ? "door" : "window", { ry: E, noInk: true, wonk: 0, pat, data: [rnd(), style / 8, 0.9] }));
  const paneS = (x: number, y: number, w: number, h: number, pat: number, style = 0) => add(P("box", x, y, ZS - 0.05, w, h, 0.1, "window", { noInk: true, wonk: 0, pat, data: [rnd(), style / 8, 0.9] }));
  /** an upstairs window on the east face with a real frame: sill, lintel and jambs standing proud of the wall */
  const winE = (z: number, y: number, hue: number, w = 1.3, h = 1.75) => {
    paneE(z, y, w, h, rnd() < 0.45 ? 16 : 15, rnd() < 0.5 ? 2 : 0);
    box(F, F + 0.3, y - h / 2 - 0.16, y - h / 2, z - w / 2 - 0.18, z + w / 2 + 0.18, 0xb9a98c);
    box(F, F + 0.2, y + h / 2, y + h / 2 + 0.22, z - w / 2 - 0.14, z + w / 2 + 0.14, hue);
    for (const s of [-1, 1]) box(F, F + 0.14, y - h / 2, y + h / 2, z + s * (w / 2 + 0.06) - 0.06, z + s * (w / 2 + 0.06) + 0.06, hue, { noInk: true });
  };
  const winS = (x: number, y: number, hue: number, w = 1.3, h = 1.75) => {
    paneS(x, y, w, h, rnd() < 0.45 ? 16 : 15, rnd() < 0.5 ? 2 : 0);
    box(x - w / 2 - 0.18, x + w / 2 + 0.18, y - h / 2 - 0.16, y - h / 2, ZS - 0.3, ZS, 0xb9a98c);
    box(x - w / 2 - 0.14, x + w / 2 + 0.14, y + h / 2, y + h / 2 + 0.22, ZS - 0.2, ZS, hue);
  };
  /** an air-con box hanging out of a window on the east face */
  const aircon = (z: number, y: number) => { box(F + 0.05, F + 0.6, y, y + 0.48, z - 0.4, z + 0.4, 0xcfd3d8); for (let k = 0; k < 3; k++) box(F + 0.6, F + 0.62, y + 0.1 + k * 0.12, y + 0.15 + k * 0.12, z - 0.3, z + 0.3, 0x6a707a, { noInk: true }); };
  /** a row of little brick teeth under a roof edge on the east face */
  const dentilsE = (z0: number, z1: number, y: number, hue: number) => { for (let z = z0 + 0.3; z < z1 - 0.3; z += 0.8) box(F, F + 0.22, y - 0.36, y, z, z + 0.4, hue); };
  /** a few bricks picked out on a wall, in twos and threes (the sparse fine marks: never every brick) */
  const bricksE = (z0: number, z1: number, y0: number, y1: number, dark: number, n: number) => {
    for (let k = 0; k < n; k++) { const z = z0 + 0.4 + rnd() * (z1 - z0 - 1.6), y = y0 + 0.2 + rnd() * (y1 - y0 - 0.8), m = 2 + Math.floor(rnd() * 2);
      for (let i = 0; i < m; i++) box(F, F + 0.018, y + i * 0.2, y + i * 0.2 + 0.15, z + (i % 2) * 0.24, z + (i % 2) * 0.24 + 0.46, dark, { noInk: true }); }
  };
  const bricksZ = (zf: number, out: number, x0: number, x1: number, y0: number, y1: number, dark: number, n: number) => {
    for (let k = 0; k < n; k++) { const x = x0 + 0.4 + rnd() * (x1 - x0 - 1.6), y = y0 + 0.2 + rnd() * (y1 - y0 - 0.8), m = 2 + Math.floor(rnd() * 2);
      for (let i = 0; i < m; i++) box(x + (i % 2) * 0.24, x + (i % 2) * 0.24 + 0.46, y + i * 0.2, y + i * 0.2 + 0.15, Math.min(zf, zf + out * 0.018), Math.max(zf, zf + out * 0.018), dark, { noInk: true }); }
  };
  const sign = (x: number, y: number, z: number, w: number, h: number, ry: number, text: string, board: number, ink: number, o: Partial<Part> = {}) => add(signPart(x, y, z, w, h, ry, text, "#" + board.toString(16).padStart(6, "0"), "#" + ink.toString(16).padStart(6, "0"), o));

  // the deli | the video shop | the hardware store (RB18, `pair`: RIVET HARDWARE is a real shop now, built from its plan next door: only the first two here)
  const L = ZN - ZS, zA = ZS + Math.min(8.7, L * (pair ? 0.645 : 0.37)), zB = pair ? ZN : zA + Math.min(4.9, L * 0.21);

  // ================================================================================================== BELL DELI
  { const c = 2.3, H = 10.2, poly: Pt[] = [[X0, ZS], [F - c, ZS], [F, ZS + c], [F, zA], [X0, zA]];
    add(prism(poly, 0, H, "white", { solid: true, color: OX, bold: true }));
    // the roof edge: a deep cornice with brick teeth under it
    add(prism([[X0, ZS - 0.3], [F - c + 0.12, ZS - 0.3], [F + 0.3, ZS + c - 0.12], [F + 0.3, zA], [X0, zA]], H, 0.5, "white", { color: OX_D, bold: true }));
    add(prism([[X0 + 0.2, ZS + 0.2], [F - c - 0.1, ZS + 0.2], [F - 0.25, ZS + c + 0.1], [F - 0.25, zA - 0.2], [X0 + 0.2, zA - 0.2]], H + 0.5, 0.12, "roof", { flat: true }));
    dentilsE(ZS + c, zA, H, OX_D);
    for (let x = X0 + 0.5; x < F - c - 0.5; x += 0.8) box(x, x + 0.4, H - 0.36, H, ZS - 0.22, ZS, OX_D);
    box(F, F + 0.14, 3.75, 4.0, ZS + c, zA, OX_D); box(X0, F - c, 3.75, 4.0, ZS - 0.14, ZS, OX_D); // a band over the shop
    // ---- the awning: bottle green, right round the corner, with a scalloped edge and the name on both faces
    const out = 1.35, ay = 2.95;
    box(F, F + out, ay, ay + 0.28, ZS - out, zA - 1.9, GREEN, { bold: true });
    box(X0 + 1.4, F, ay, ay + 0.28, ZS - out, ZS, GREEN, { bold: true });
    box(F + out - 0.1, F + out, ay - 0.6, ay, ZS - out, zA - 1.9, GREEN, { bold: true });
    box(X0 + 1.4, F + out, ay - 0.6, ay, ZS - out, ZS - out + 0.1, GREEN, { bold: true });
    for (let z = ZS - out + 0.1, k = 0; z < zA - 2.2; z += 0.42, k++) box(F + out - 0.09, F + out + 0.01, ay - 0.8, ay - 0.6, z, z + 0.3, k % 2 ? CREAM : GREEN_D, { noInk: true });
    for (let x = X0 + 1.5, k = 0; x < F + out - 0.3; x += 0.42, k++) box(x, x + 0.3, ay - 0.8, ay - 0.6, ZS - out - 0.01, ZS - out + 0.09, k % 2 ? CREAM : GREEN_D, { noInk: true });
    for (const z of [ZS + 0.6, zA - 2.6]) box(F + out - 0.12, F + out - 0.04, 0, ay - 0.4, z, z + 0.08, INKY, { noInk: true }); // its two poles
    sign(F + out + 0.02, ay - 0.3, (ZS - out + zA - 1.9) / 2 + 0.4, 4.4, 0.52, E, "BELL DELI", GREEN, CREAM, { glow: true });
    sign((X0 + 1.4 + F) / 2, ay - 0.3, ZS - out - 0.02, 4.4, 0.52, Math.PI, "BELL DELI", GREEN, CREAM, { glow: true });
    // two gold bells on the wall above it
    for (const z of [(ZS + c + 0.9 + (ZS + c + zA) / 2) / 2, ((ZS + c + zA) / 2 + zA - 1.3) / 2]) { add(P("cone", F + 0.32, 4.55, z, 0.62, 0.62, 0.62, "gold")); add(P("ball", F + 0.32, 4.2, z, 0.2, 0.2, 0.2, "gold")); add(P("box", F + 0.2, 4.9, z, 0.4, 0.08, 0.08, "black", { noInk: true, wonk: 0 })); }
    // ---- the door, cut across the corner: a dark green frame, a glazed door, a step
    { const cx = F - c / 2, cz = ZS + c / 2, n = Math.SQRT1_2, ry = -Math.PI / 4;
      add(P("box", cx + n * 0.06, 1.2, cz - n * 0.06, 1.35, 2.4, 0.12, "door", { ry, noInk: true, wonk: 0, pat: 18, data: [0.31, 0, 0.9] }));
      add(P("box", cx + n * 0.1, 2.55, cz - n * 0.1, 1.9, 0.3, 0.3, "white", { ry, color: GREEN_D, wonk: 0 }));
      for (const s of [-1, 1]) add(P("box", cx + n * 0.1 + s * n * 0.82, 1.2, cz - n * 0.1 + s * n * 0.82, 0.22, 2.4, 0.3, "white", { ry, color: GREEN_D, wonk: 0 }));
      add(P("box", cx + n * 0.3, 0.06, cz - n * 0.3, 1.9, 0.12, 0.7, "white", { ry, color: 0x9a9488, wonk: 0 })); }
    // ---- the shop windows, each with its stall riser, sill and posts; and the crates of fruit beside them
    const shopfrontE = (z0: number, z1: number) => {
      box(F, F + 0.12, 0, 0.62, z0, z1, GREEN_D);
      add(P("box", F + 0.06, 1.62, (z0 + z1) / 2, z1 - z0, 1.9, 0.1, "glass", { ry: E, noInk: true, wonk: 0, pat: 17, data: [rnd(), 0, 0.9] }));
      box(F, F + 0.26, 0.62, 0.74, z0 - 0.08, z1 + 0.08, CREAM);
      for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / Math.max(1, Math.round((z1 - z0) / 1.6))) box(F, F + 0.16, 0.74, 2.6, z - 0.06, z + 0.06, GREEN_D);
    };
    shopfrontE(ZS + c + 0.5, zA - 2.3);
    box(X0 + 1.6, F - c - 0.5, 0, 0.62, ZS - 0.12, ZS, GREEN_D);
    add(P("box", (X0 + 1.6 + F - c - 0.5) / 2, 1.62, ZS - 0.06, F - c - 0.5 - (X0 + 1.6), 1.9, 0.1, "glass", { noInk: true, wonk: 0, pat: 17, data: [rnd(), 0, 0.9] }));
    box(X0 + 1.5, F - c - 0.4, 0.62, 0.74, ZS - 0.26, ZS, CREAM);
    for (let x = X0 + 1.6; x <= F - c - 0.49; x += (F - c - 2.1 - X0) / 3) box(x - 0.06, x + 0.06, 0.74, 2.6, ZS - 0.16, ZS, GREEN_D);
    const FRUIT = [0xf28a1c, 0xd0342c, 0x7ab648];
    for (let k = 0; k < 3; k++) { // slanted crates against the wall: oranges, apples, greens
      const z = ZS + c + 0.9 + k * 1.25, col = FRUIT[k];
      box(F + 0.14, F + 0.72, 0.1, 0.62, z, z + 0.95, 0xb5733a);
      for (let i = 0; i < 6; i++) add(P("ball", F + 0.3 + (i % 2) * 0.26, 0.7, z + 0.18 + Math.floor(i / 2) * 0.28, 0.24, 0.22, 0.24, "white", { color: col, noInk: true }));
      box(F + 0.72, F + 0.75, 0.3, 0.52, z + 0.25, z + 0.7, CREAM, { noInk: true }); // a price card
    }
    box(F + 0.16, F + 0.62, 0, 1.05, ZS - 0.95, ZS - 0.45, 0x2a4f9a); box(F + 0.62, F + 0.64, 0.5, 0.9, ZS - 0.88, ZS - 0.52, CREAM, { noInk: true }); // a newspaper box by the door
    // ---- the way up to the flats: a narrow door of its own at the end of the front, a step, a number
    paneE(zA - 1.0, 1.2, 1.0, 2.35, 18, 0, 0.06);
    box(F, F + 0.18, 2.4, 2.62, zA - 1.7, zA - 0.3, OX_D); for (const s of [-1, 1]) box(F, F + 0.16, 0, 2.4, zA - 1.0 + s * 0.6 - 0.07, zA - 1.0 + s * 0.6 + 0.07, OX_D);
    box(F, F + 0.5, 0, 0.14, zA - 1.65, zA - 0.35, 0x9a9488);
    // ---- two floors of flats: framed windows, a couple of air-con boxes
    const zs = [ZS + c + 0.9, (ZS + c + zA) / 2, zA - 1.3];
    for (const y of [5.5, 8.35]) zs.forEach((z, k) => { winE(z, y, OX_D); if ((k + (y > 6 ? 1 : 0)) % 3 === 0) aircon(z, y - 1.05); });
    for (const y of [5.5, 8.35]) for (const x of [X0 + 2.3, (X0 + F - c) / 2 + 0.4]) winS(x, y, OX_D);
    winS(F - c - 1.2, 8.35, OX_D); winS(F - c - 1.2, 5.5, OX_D);
    // ---- the fire escape, on the side-street face: two landings, rails, the stairs between, a drop ladder
    { const x0 = X0 + 1.4, x1 = x0 + 4.2, zo = ZS - 1.0, IRON = 0x1c1c24;
      for (const y of [4.45, 7.3]) {
        box(x0, x1, y, y + 0.08, zo, ZS, IRON);
        box(x0, x1, y + 0.95, y + 1.02, zo, zo + 0.06, IRON, { noInk: true });
        for (let x = x0; x <= x1 + 0.01; x += 0.7) box(x - 0.03, x + 0.03, y + 0.08, y + 0.95, zo, zo + 0.06, IRON, { noInk: true });
        for (const x of [x0, x1]) box(x - 0.03, x + 0.03, y + 0.95, y + 1.02, zo, ZS, IRON, { noInk: true });
      }
      add(P("box", (x0 + x1) / 2, 5.95, zo + 0.35, 3.6, 0.1, 0.55, "white", { color: IRON, rz: 0.72, wonk: 0 })); // the stairs between the landings
      for (const s of [-0.22, 0.22]) box(x1 - 0.5 + s - 0.03, x1 - 0.5 + s + 0.03, 2.6, 4.45, zo + 0.1, zo + 0.16, IRON, { noInk: true }); // the drop ladder, up out of reach
      for (let y = 2.8; y < 4.4; y += 0.36) box(x1 - 0.75, x1 - 0.25, y, y + 0.05, zo + 0.1, zo + 0.16, IRON, { noInk: true });
    }
    bricksE(ZS + c, zA, 4.1, H - 0.5, OX_D, 9); bricksZ(ZS, -1, X0, F - c, 4.1, H - 0.5, OX_D, 7);
    pools.push({ x: F + 2.2, z: ZS + 3, r: 4.4 });
  }

  // ============================================================================================ LAST STOP VIDEO
  { const H = 7.3, zm = (zA + zB) / 2, W = zB - zA;
    wall(X0, F, 0, H, zA, zB, PLUM, { solid: true });
    wall(X0, F + 0.26, H, H + 0.42, zA - 0.06, zB + 0.06, PLUM_D);
    add(P("box", (X0 + F) / 2, H + 0.47, zm, F - X0 - 0.6, 0.1, W - 0.5, "roof", { flat: true, wonk: 0 }));
    dentilsE(zA, zB, H, PLUM_D);
    // the fascia: cobalt, its name in cream, orange stripes at each end
    box(F, F + 0.3, 2.95, 4.05, zA + 0.1, zB - 0.1, COBALT, { bold: true });
    sign(F + 0.32, 3.5, zm, W - 1.5, 0.86, E, "LAST STOP VIDEO", COBALT, CREAM, { glow: true });
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(F + 0.3, F + 0.32, 3.24 + k * 0.2, 3.34 + k * 0.2, zm + s * (W / 2 - 0.62) - 0.26, zm + s * (W / 2 - 0.62) + 0.26, ORANGE, { noInk: true });
    // the shopfront: a glass door set back in a deep frame, a window full of rental posters
    paneE(zB - 1.0, 1.2, 1.05, 2.4, 18, 0, 0.02);
    box(F, F + 0.3, 2.45, 2.7, zB - 1.75, zB - 0.25, PLUM_D); for (const s of [-1, 1]) box(F, F + 0.3, 0, 2.45, zB - 1.0 + s * 0.64 - 0.09, zB - 1.0 + s * 0.64 + 0.09, PLUM_D);
    box(F, F + 0.14, 0, 0.6, zA + 0.3, zB - 1.9, PLUM_D);
    add(P("box", F + 0.06, 1.6, (zA + 0.3 + zB - 1.9) / 2, W - 2.2, 1.9, 0.1, "glass", { ry: E, noInk: true, wonk: 0, pat: 17, data: [rnd(), 0, 0.9] }));
    box(F, F + 0.26, 0.6, 0.72, zA + 0.22, zB - 1.82, CREAM);
    [[0.45, 1.1, 0xe8792a], [1.2, 1.25, 0xf2c14e], [1.95, 1.05, 0xd0342c], [0.8, 2.05, 0x2f9e8f], [1.6, 2.1, 0xe8792a]].forEach(([dz, y, col]) => { box(F + 0.12, F + 0.14, y - 0.32, y + 0.32, zA + 0.3 + dz - 0.24, zA + 0.3 + dz + 0.24, col, { noInk: true }); box(F + 0.14, F + 0.15, y - 0.08, y + 0.12, zA + 0.3 + dz - 0.12, zA + 0.3 + dz + 0.12, INKY, { noInk: true }); });
    // upstairs: one wide window and its air-con box
    winE(zm - 0.5, 5.6, PLUM_D, 1.5, 1.8); aircon(zm - 0.5, 4.5); winE(zm + 1.25, 5.6, PLUM_D, 0.9, 1.8);
    // ---- THE GIANT VHS TAPE: on an iron arm over the pavement, well above head height, turned so both ways down the street can see it
    { const tx = F + 1.75, ty = 5.35, tz = zm - 0.3, ry = 0.62, c = Math.cos(ry), s = Math.sin(ry);
      box(F, tx + 0.5, 6.42, 6.54, tz - 0.06, tz + 0.06, INKY); add(P("box", F + 0.7, 5.98, tz, 1.5, 0.08, 0.08, "black", { rz: 0.62, wonk: 0, noInk: true }));
      for (const o of [-0.7, 0.7]) box(tx + o * c - 0.025, tx + o * c + 0.025, ty + 0.62, 6.42, tz - o * s - 0.025, tz - o * s + 0.025, INKY, { noInk: true });
      add(P("box", tx, ty, tz, 2.2, 1.32, 0.34, "white", { color: 0x17171d, ry, bold: true, wonk: 0 }));
      for (const f of [-1, 1]) { // both faces: the label with its orange lines, the two reels behind their window
        const ox = s * f * 0.18, oz = c * f * 0.18;
        add(P("box", tx + ox, ty + 0.3, tz + oz, 1.7, 0.46, 0.02, "white", { color: CREAM, ry, noInk: true, wonk: 0 }));
        for (let k = 0; k < 3; k++) add(P("box", tx + ox * 1.06, ty + 0.18 + k * 0.12, tz + oz * 1.06, 1.3, 0.05, 0.02, "white", { color: ORANGE, ry, noInk: true, wonk: 0 }));
        add(P("box", tx + ox, ty - 0.26, tz + oz, 1.5, 0.46, 0.02, "white", { color: 0x3a3a46, ry, noInk: true, wonk: 0 }));
        for (const o of [-0.42, 0.42]) add(P("cyl", tx + ox * 1.1 + o * c, ty - 0.26, tz + oz * 1.1 - o * s, 0.36, 0.03, 0.36, "white", { color: CREAM, rx: Math.PI / 2, ry, noInk: true, wonk: 0 }));
      }
    }
    bricksE(zA, zB, 4.2, H - 0.5, PLUM_D, 5);
    pools.push({ x: F + 2.2, z: zm, r: 3.6 });
  }

  // ============================================================================================= RIVET HARDWARE
  if (!pair) { const H = 5.0, bay0 = zB + 3.5, bay1 = Math.min(bay0 + 4.4, ZN - 1.4), deep = 2.7, zm = (zB + ZN) / 2;
    // the masses: a back block, the two sides of the bay, and the wall over it (the bay itself is open: step in)
    wall(X0, F - deep, 0, H, zB, ZN, TEAL, { solid: true });
    wall(F - deep, F, 0, H, zB, bay0, TEAL, { solid: true });
    wall(F - deep, F, 0, H, bay1, ZN, TEAL, { solid: true });
    wall(F - deep, F, 3.35, H, bay0, bay1, TEAL);
    box(F - deep, F, 0, 0.03, bay0, bay1, 0x6e6a72, { flat: true, noInk: true });
    box(F - deep, F - deep + 0.02, 0, 3.35, bay0, bay1, TEAL_D, { noInk: true }); // the bay's shaded back wall
    // the stepped parapet, with a dark coping on each step
    wall(X0, F + 0.2, H, H + 0.5, zB - 0.05, ZN + 0.05, TEAL);
    wall(F - 1.2, F + 0.2, H + 0.5, H + 1.25, zm - 3.3, zm + 3.3, TEAL);
    wall(F - 1.2, F + 0.2, H + 1.25, H + 1.85, zm - 1.8, zm + 1.8, TEAL);
    for (const [y, a, c] of [[H + 0.5, zB - 0.1, zm - 3.3], [H + 0.5, zm + 3.3, ZN + 0.1], [H + 1.25, zm - 3.4, zm - 1.8], [H + 1.25, zm + 1.8, zm + 3.4], [H + 1.85, zm - 1.9, zm + 1.9]]) box(F - 1.25, F + 0.28, y, y + 0.12, a, c, TEAL_D);
    add(P("box", (X0 + F) / 2 - 0.6, H + 0.52, zm, F - X0 - 1.6, 0.08, ZN - zB - 0.5, "roof", { flat: true, wonk: 0 }));
    // the sign: burnt orange, cream letters, a fat rivet at each end
    box(F + 0.2, F + 0.34, H + 0.6, H + 1.7, zm - 3.0, zm + 3.0, ORANGE, { bold: true });
    sign(F + 0.36, H + 1.15, zm, 4.6, 0.9, E, "RIVET HARDWARE", ORANGE, CREAM, { glow: true });
    for (const s of [-1, 1]) { add(P("cyl", F + 0.42, H + 1.15, zm + s * 2.62, 0.5, 0.16, 0.5, "white", { color: 0xe8b23a, rz: Math.PI / 2, wonk: 0 })); add(P("cyl", F + 0.52, H + 1.15, zm + s * 2.62, 0.2, 0.1, 0.2, "white", { color: 0x8a5a1c, rz: Math.PI / 2, noInk: true, wonk: 0 })); }
    // the roller door, rolled up into its box; its rails; warning posts hard against the piers
    box(F - 0.5, F + 0.08, 3.0, 3.4, bay0 - 0.1, bay1 + 0.1, STEEL);
    for (let k = 0; k < 3; k++) box(F + 0.08, F + 0.1, 3.06 + k * 0.11, 3.1 + k * 0.11, bay0, bay1, 0x5a5f68, { noInk: true });
    for (const z of [bay0, bay1]) { box(F - 0.2, F + 0.06, 0, 3.0, z - 0.07, z + 0.07, 0x5a5f68); for (let k = 0; k < 4; k++) add(P("cyl", F + 0.22, 0.14 + k * 0.26, z + (z === bay0 ? -0.3 : 0.3), 0.3, 0.26, 0.3, "white", { color: k % 2 ? INKY : 0xf2bd2c, noInk: k > 0, wonk: 0 })); }
    // in the bay: timber racks down one side, shelves of tins on the other, the way in left clear down the middle
    { const rx0 = F - deep + 0.06, rx1 = F - 0.5;
      for (let k = 0; k < 3; k++) { box(rx0, rx1, 0.5 + k * 0.85, 0.58 + k * 0.85, bay0 + 0.05, bay0 + 0.75, 0x4a4652); for (let i = 0; i < 4; i++) box(rx0 + 0.05, rx1 - 0.15 - ((i * 7 + k * 3) % 5) * 0.12, 0.6 + k * 0.85 + (i % 2) * 0.12, 0.7 + k * 0.85 + (i % 2) * 0.12, bay0 + 0.1 + i * 0.15, bay0 + 0.22 + i * 0.15, [0xd9a55c, 0xc98a4a, 0xe0b878][(i + k) % 3], { noInk: true }); }
      for (const x of [rx0 + 0.1, rx1 - 0.1]) box(x - 0.04, x + 0.04, 0, 2.5, bay0 + 0.05, bay0 + 0.13, 0x4a4652, { noInk: true });
      box(rx0, rx0 + 0.5, 0, 2.3, bay1 - 1.9, bay1 - 0.1, 0x6a5a48);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) add(P("cyl", rx0 + 0.56, 0.36 + k * 0.7, bay1 - 1.7 + i * 0.45, 0.3, 0.34, 0.3, "white", { color: [0xd0342c, 0xf2c14e, 0x2a6ab0, 0xf4efe2, 0x2f9e8f][(i + k * 2) % 5], noInk: true, wonk: 0 }));
      box(rx0 + 0.9, rx0 + 1.7, 0, 0.5, bay1 - 0.95, bay1 - 0.15, 0xcfa468); box(rx0 + 1.0, rx0 + 1.6, 0.5, 0.95, bay1 - 0.85, bay1 - 0.25, 0xd9a55c);
      sign(F - deep + 0.04, 2.75, (bay0 + bay1) / 2, 2.6, 0.42, E, "SHUT (FOR NOW)", 0x2a2622, CREAM);
    }
    // the workshop window: small panes in an iron grid, a sill
    { const z0 = zB + 0.5, z1 = bay0 - 0.6, y0 = 1.0, y1 = 3.0;
      add(P("box", F + 0.05, (y0 + y1) / 2, (z0 + z1) / 2, z1 - z0, y1 - y0, 0.1, "window", { ry: E, noInk: true, wonk: 0, pat: 16, data: [rnd(), 0, 0.2] }));
      box(F, F + 0.14, y1, y1 + 0.16, z0 - 0.12, z1 + 0.12, TEAL_D); box(F, F + 0.3, y0 - 0.14, y0, z0 - 0.14, z1 + 0.14, 0x9a9488);
      for (let k = 0; k <= 4; k++) { const z = z0 + ((z1 - z0) * k) / 4; box(F + 0.08, F + 0.16, y0, y1, z - 0.045, z + 0.045, 0x2a2e36, { noInk: true }); }
      for (let k = 1; k < 3; k++) box(F + 0.08, F + 0.16, y0 + ((y1 - y0) * k) / 3 - 0.04, y0 + ((y1 - y0) * k) / 3 + 0.04, z0, z1, 0x2a2e36, { noInk: true });
    }
    // a pallet of boxes hard against the far pier
    box(F + 0.1, F + 1.0, 0, 0.14, ZN - 1.3, ZN - 0.2, 0xb5733a); box(F + 0.16, F + 0.9, 0.14, 0.7, ZN - 1.2, ZN - 0.35, 0xcfa468); box(F + 0.2, F + 0.75, 0.7, 1.15, ZN - 1.05, ZN - 0.5, 0xd9a55c);
    // ---- THE GIANT SPANNER: hung out over the pavement by the window, above head height
    { const sx = F + 1.5, sy = 4.0, sz = zB + 2.0;
      box(F, sx + 0.3, 4.72, 4.84, sz - 0.06, sz + 0.06, INKY); for (const o of [-0.55, 0.55]) box(sx - 0.02, sx + 0.02, sy + 0.14, 4.72, sz + o - 0.02, sz + o + 0.02, INKY, { noInk: true });
      box(sx - 0.07, sx + 0.07, sy - 0.14, sy + 0.14, sz - 1.0, sz + 1.0, ORANGE, { bold: true }); // the handle
      for (const s of [-1, 1]) box(sx - 0.07, sx + 0.07, sy + s * 0.3 - 0.13, sy + s * 0.3 + 0.13, sz + 0.85, sz + 1.5, ORANGE, { bold: true }); // the open jaws
      box(sx - 0.07, sx + 0.07, sy - 0.4, sy + 0.4, sz + 0.8, sz + 1.02, ORANGE, { bold: true });
      add(P("cyl", sx, sy, sz - 1.22, 0.78, 0.14, 0.78, "white", { color: ORANGE, rz: Math.PI / 2, bold: true, wonk: 0 })); add(P("cyl", sx, sy, sz - 1.22, 0.36, 0.16, 0.36, "white", { color: TEAL_D, rz: Math.PI / 2, noInk: true, wonk: 0 })); // the ring end
    }
    bricksE(zB, bay0, 0.2, 0.9, TEAL_D, 2); bricksE(zB, ZN, 3.5, H, TEAL_D, 6); bricksE(bay1, ZN, 0.3, 3.2, TEAL_D, 3);
    // ---- its end wall (what you see first, coming from the roundabout): the name painted big on it, two high
    //      windows, a drainpipe, and ivy getting a hold at the back corner
    bricksZ(ZN, 1, X0, F, 0.3, H, TEAL_D, 9);
    add(signPart((X0 + F) / 2 + 0.6, 2.5, ZN + 0.03, 6.4, 1.25, 0, "RIVET HARDWARE", "#234f52", "#f4efe2"));
    for (const x of [X0 + 2.2, X0 + 4.6]) { add(P("box", x, 4.05, ZN + 0.05, 1.5, 0.9, 0.1, "window", { noInk: true, wonk: 0, pat: 15, data: [rnd(), 0, 0.2] })); box(x - 0.9, x + 0.9, 3.46, 3.6, ZN, ZN + 0.28, 0x9a9488); }
    box(F - 0.5, F - 0.34, 0, H + 0.4, ZN, ZN + 0.16, 0x3a3e46);
    for (let k = 0; k < 5; k++) add(P("ball", X0 + 0.5 + (k % 2) * 0.7, 0.7 + k * 0.62, ZN + 0.1, 1.5 - k * 0.14, 1.0, 0.34, k % 2 ? "leaf" : "leafDark", { noInk: true }));
    pools.push({ x: F + 2.2, z: (bay0 + bay1) / 2, r: 4.6 });
  }
}
