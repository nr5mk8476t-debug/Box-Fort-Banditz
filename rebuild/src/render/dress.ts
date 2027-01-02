// Dressing (RB3): what turns a measured grey-box shop into a shop, in the original game's flat, outlined style.
// It reads the same plans as the collision (sim/shops.ts) and only ADDS things you can't bump into: stock on the
// shelves, counter tops and tills, washer doors, floor tiles, a shopfront with a window and an awning, a roof and an
// upper floor, plus the street's own furniture and a skyline. Every piece is a Part, so it all merges into the map's
// few meshes: dressing costs triangles, not draws. Change a plan and the dressing follows it.
import { radioDress } from "./radio.js";
import { YARD, PLACED, MAP, type Part } from "../sim/scene.js";
import { toWorld, unturned, swingPart, perimeter, floorRects, WALL_H, WALL_T, FENCE_H, PACK_COLOUR, type Fixture, type PlacedShop } from "../sim/shops.js";
import { hash3 } from "./geo.js";
import { LOOT_SPAWNS } from "../sim/scene.js"; import { slotOf } from "../sim/stockroll.js"; import { LOOT } from "../sim/loot.js";
import { bowlDress } from "./bowl.js";
import { musicFixture, bassDress } from "./music.js";
import { stationDress, stationFixture } from "./station.js";
import { precinctFront, precinctRooms, PRECINCT } from "./precinct.js";
import { rivetFixture, rivetDress } from "./rivet.js";
import { nookDress, nookFixture, type Add, type Sign } from "./nook.js";
import { BRICK, rivetWarehouse } from "./rivetfront.js";
import { stockFixture, pegTools, type Tools } from "./stock.js";

interface Identity { wall: number; trim: number; awning: [number, number]; floor: [number, number]; tile: number; upper: number; stock: number[]; body: number }
/** Each shop's own colours: the wall and trim you know it by from across the street. */
export const IDENTITY: Record<string, Identity> = {
  screwloose: { wall: 0xb5553f, trim: 0xf2c14e, awning: [0xe0452f, 0xf7efdc], floor: [0xd8d2c4, 0xc8c0ae], tile: 2, upper: 0x9c4a38, stock: [0xe0452f, 0xf2bd2c, 0x2f8f4e, 0x2a6ab0, 0x8a8f98, 0xf7f2e6], body: 0xb5733a },
  plugpray: { wall: 0x3f7fb5, trim: 0xffd23c, awning: [0xffd23c, 0x2a5aa8], floor: [0xcfd6dc, 0xbcc6cf], tile: 2, upper: 0x356a98, stock: [0x34323c, 0x9aa9b5, 0x2fb6ff, 0xe0452f, 0xf7f2e6, 0x7dff5a], body: 0x8a8f98 },
  spinsin: { wall: 0x4fb5a5, trim: 0xf7f2e6, awning: [0xf7f2e6, 0xff8fb5], floor: [0xeef4f5, 0x9fd0dc], tile: 1, upper: 0x3f9a8c, stock: [0xf7f2e6, 0x8fd3ff, 0xff8fb5, 0xffe08a], body: 0xe1e5ea },
  wheelie: { wall: 0xd98a2b, trim: 0x2a2622, awning: [0x2a2622, 0xf2bd2c], floor: [0xcfcac0, 0xb9b3a6], tile: 2, upper: 0xb8741f, stock: [0x34323c, 0xe0452f, 0x2fb6ff, 0xf2bd2c, 0x9aa9b5], body: 0x8a8f98 },
  rocker: { wall: 0x8a5a3c, trim: 0xf1e2b6, awning: [0x7a9a4a, 0xf1e2b6], floor: [0xc9b48f, 0xb8a27c], tile: 2, upper: 0x754a30, stock: [0xb5733a, 0x7a9a4a, 0xc8351f, 0xf1e2b6, 0x5f8fb0], body: 0x9c6a3e },
  bearly: {wall:0x187176,trim:0xf04742,awning:[0xffaa35,0x219789],floor:[0x24747c,0x29696e],tile:2,upper:0x145154,stock:[0xfba032,0xed3761,0x40ddd2],body:0x165365},
  bass: { wall: 0x8f6a45, trim: 0xffd23c, awning: [0x1b1420, 0xff5a8a], floor: [0x3a3640, 0x2e2a34], tile: 2, upper: 0x4a3374, stock: [0xe0452f, 0xffd23c, 0x1b1420, 0x2fb6ff, 0xf7f2e6], body: 0x2a2622 },
  boardsilly: { wall: 0x2f9e8f, trim: 0xff7a2f, awning: [0xff7a2f, 0xf7f2e6], floor: [0xc9c4ba, 0xa9a59c], tile: 2, upper: 0x26857a, stock: [0xff7a2f, 0x7dff5a, 0xff5a8a, 0x2fb6ff, 0xf2bd2c], body: 0xb5733a },
  // (RB19: the mechanic's: navy and yellow outside; red bins on steel shelving, blue hoists)
  bolt: { wall: 0x1f3a6e, trim: 0xffd23c, awning: [0xffd23c, 0x1f3a6e], floor: [0x9a9da3, 0x9a9da3], tile: 2, upper: 0x1f3a6e, stock: [0xc8261e, 0xc8261e, 0x34323c, 0xf2bd2c, 0x8a8f98, 0xc8261e, 0x1f6fa8], body: 0x4a4f58 },
  carat: { wall: 0x1f4a3e, trim: 0xc9a227, awning: [0x14463a, 0xc9a227], floor: [0x14463a, 0x103a30], tile: 2, upper: 0x1a3d34, stock: [0xc9a227, 0xf7f2e6, 0x8fd3ff, 0xff8fb5], body: 0x3a2a20 },
  sofa: { wall: 0x3c3a46, trim: 0x2a2622, awning: [0x8e1f2e, 0xc9a227], floor: [0xd9cfbb, 0xcabfa8], tile: 3, upper: 0x33313c, stock: [0xc9a227, 0x8e1f2e, 0x2a6ab0, 0xf7f2e6, 0x14463a], body: 0x5a4636 },
  richsounds: { wall: 0x2a2a3a, trim: 0xc9a227, awning: [0xc9a227, 0x1b1420], floor: [0x3a2030, 0x321a28], tile: 2, upper: 0x232331, stock: [0x1b1420, 0xc9a227, 0x9aa9b5, 0xf7f2e6], body: 0x1b1420 },
  // (RB11)
  ballsup: { wall: 0x2f8f4e, trim: 0xf7f2e6, awning: [0x2f8f4e, 0xf7f2e6], floor: [0xc9c4ba, 0xb4afa4], tile: 2, upper: 0x26763f, stock: [0xe0452f, 0xf2bd2c, 0x2a6ab0, 0xf7f2e6, 0x7dff5a], body: 0x8a8f98 },
  bowl: { wall: 0x3a1f5c, trim: 0xff4fd8, awning: [0xff4fd8, 0x3fe0ff], floor: [0x2a2140, 0x231a36], tile: 2, upper: 0x2e184a, stock: [0xff4fd8, 0x3fe0ff, 0xffe14d, 0x7dff5a, 0xf7f2e6], body: 0x1b1420 },
  ink: { wall: 0x23232b, trim: 0xe0452f, awning: [0x1b1420, 0xe0452f], floor: [0xe9e4d8, 0x1b1420], tile: 1, upper: 0x1d1d24, stock: [0xe0452f, 0x1b1420, 0xf7f2e6, 0x2fb6ff, 0xf2bd2c], body: 0x34323c },
  handbags: { wall: 0x5a2a3c, trim: 0xc9a227, awning: [0xf7c6cf, 0xf7f2e6], floor: [0xf1e9da, 0xe6dcc8], tile: 3, upper: 0x4a2232, stock: [0xc9a227, 0x8e1f2e, 0xf7c6cf, 0x1b1420, 0xf7f2e6], body: 0x3a2a20 },
  // (RB12: the old game's station had pale walls and blue trim; RB39.5: dark brick, green iron, brass)
  police: { wall: 0x7f3529, trim: 0x1f4d3d, awning: [0x1f4d3d, 0x1f4d3d], floor: [0xcbb588, 0x46604f], tile: 1, upper: 0x5a2f28, stock: [0x8a5a3c, 0xcfa468, 0xe6d7ad, 0x1f4d3d, 0xb8321f], body: 0x5c3722 },
  // (RB18: teal, burnt orange and steel; the aisle signs are blue)
  rivet: { wall: BRICK, trim: 0xe8792a, awning: [0xe8792a, 0xf4efe2], floor: [0x8b8e94, 0x8b8e94], tile: 3, upper: BRICK, stock: [0xe8792a, 0xf2bd2c, 0x1f4fa8, 0x34323c, 0xd0342c, 0xf4efe2, 0x2f9e8f], body: 0x5a6068 },
  tickedoff: { wall: 0x3f2a48, trim: 0xc9a227, awning: [0x1b1420, 0xc9a227], floor: [0x8e1f2e, 0x7a1a28], tile: 2, upper: 0x35233d, stock: [0xc9a227, 0x1b1420, 0xf7f2e6, 0x8e1f2e], body: 0x3a2a20 },
};

const parts: Part[] = [];
const P = (shape: Part["shape"], x: number, y: number, z: number, w: number, h: number, d: number, color: number, o: Partial<Part> = {}): Part => ({ shape, x, y, z, w, h, d, mat: "white", color, wonk: 0, ...o });
/** a box given in a shop's plan coordinates (u, v = its near-left corner), standing on y0 */
/** (a fixture upstairs is dressed as one on the ground is, lifted to its floor) */
let lift = 0;
function pb(s: PlacedShop, u: number, v: number, w: number, d: number, y0: number, h: number, color: number, o: Partial<Part> = {}) {
  const [x, z] = toWorld(s, u + w / 2, v + d / 2);
  parts.push(P("box", x, lift + y0 + h / 2, z, w, h, d, color, lift ? { layer: s.plan.shed ? "loft" : "roof", ...o } : o));
}
const shade = (hex: number, k: number) => { const r = Math.min(255, Math.round(((hex >> 16) & 255) * k)), g = Math.min(255, Math.round(((hex >> 8) & 255) * k)), b = Math.min(255, Math.round((hex & 255) * k)); return (r << 16) | (g << 8) | b; };

/** what render/stock.ts draws with: boxes and round things in this shop's plan coordinates */
function toolsFor(s: PlacedShop): Tools {
  return {
    box: (u, v, w, d, y, h, color, o) => pb(s, u, v, w, d, y, h, color, o),
    round: (u, v, y, dia, len, color, axis = "y", o = {}, six = false) => { const [x, z] = toWorld(s, u, v); parts.push(P(six ? "hex" : "cyl", x, lift + y, z, dia, len, dia, color, { ...(axis === "u" ? { rz: Math.PI / 2 } : axis === "v" ? { rx: Math.PI / 2 } : {}), ...(lift ? { layer: s.plan.shed ? "loft" as const : "roof" as const } : {}), ...o })); },
  };
}
function dressFixture(s: PlacedShop, f: Fixture, id: Identity, n: number) {
  const along = f.w >= f.d, len = along ? f.w : f.d, deep = along ? f.d : f.w;
  const rnd = (k: number) => hash3(f.u * 3.1 + k, f.v * 1.7, n, k);
  // (RB19.1) in a shed the shelving, dump bins and counters are real furniture with real stock: render/stock.ts
  if (s.plan.id === "bass" && musicFixture(toolsFor(s), s, f, n)) return;
  if (s.plan.id === "rivet" && rivetFixture(toolsFor(s), s, f)) return;
  if (s.plan.id === "police" && stationFixture(toolsFor(s), s, f)) return;
  if (s.plan.nook && nookFixture(toolsFor(s), s, f, n)) return;
  if (s.plan.shed && stockFixture(toolsFor(s), s, f, n, id.trim)) return;
  if (s.plan.shed && (f.kind === "bench" || f.kind === "table")) { // a workbench: a steel frame, a thick top, a shelf underneath with boxes on
    for (const [a, b] of [[0.04, 0.04], [f.w - 0.12, 0.04], [0.04, f.d - 0.12], [f.w - 0.12, f.d - 0.12]]) pb(s, f.u + a, f.v + b, 0.08, 0.08, 0, f.h - 0.06, 0x3f4652);
    pb(s, f.u + 0.06, f.v + 0.06, f.w - 0.12, f.d - 0.12, 0.22, 0.04, 0x5a6472, { noInk: true });
    for (let i = 0, c = Math.floor(len / 0.6); i < c; i++) { if (rnd(i * 3) < 0.3) continue; const a = 0.2 + i * 0.6; if (along) pb(s, f.u + a, f.v + 0.14, 0.4, f.d - 0.3, 0.26, 0.2 + rnd(i) * 0.14, [0xc9a274, 0xd0342c, 0x34323c][i % 3], { noInk: true }); else pb(s, f.u + 0.14, f.v + a, f.w - 0.3, 0.4, 0.26, 0.2 + rnd(i) * 0.14, [0xc9a274, 0xd0342c, 0x34323c][i % 3], { noInk: true }); }
    pb(s, f.u - 0.04, f.v - 0.04, f.w + 0.08, f.d + 0.08, f.h - 0.07, 0.07, s.plan.id === "bolt" ? 0x6a707a : 0xc9a06a);
    return;
  }
  if (f.kind === "tyrerack") { // a tyre rack: steel uprights, two rails a level, tyres standing in a row up top (the ones you can take are below)
    for (let a = 0; a <= len; a += len / 3) { const b = Math.min(len - 0.08, a); if (along) pb(s, f.u + b, f.v + 0.05, 0.08, deep - 0.1, 0, f.h, 0x4a4f58); else pb(s, f.u + 0.05, f.v + b, deep - 0.1, 0.08, 0, f.h, 0x4a4f58); }
    for (const y of [0.45, 1.4]) for (const o of [0.12, deep - 0.18]) { if (along) pb(s, f.u, f.v + o, f.w, 0.06, y, 0.06, 0x4a4f58, { noInk: true }); else pb(s, f.u + o, f.v, 0.06, f.d, y, 0.06, 0x4a4f58, { noInk: true }); }
    for (let a = 0.22; a < len - 0.15; a += 0.3) { const [x, z] = along ? toWorld(s, f.u + a, f.v + deep / 2) : toWorld(s, f.u + deep / 2, f.v + a);
      parts.push(P("cyl", x, 1.46 + 0.33, z, 0.66, 0.24, 0.66, 0x1d1c22, { noInk: true, ...(along ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 }) })); }
  } else if (f.kind === "hoist") { // a hoist's post: a blue column on a yellow foot, a hazard band, its rack of holes
    pb(s, f.u, f.v, f.w, f.d, 0, f.h, 0x1f4fa8, { bold: true }); pb(s, f.u - 0.16, f.v - 0.16, f.w + 0.32, f.d + 0.32, 0, 0.05, 0xf2bd2c);
    for (let k = 0; k < 4; k++) pb(s, f.u - 0.012, f.v - 0.012, f.w + 0.024, f.d + 0.024, 0.14 + k * 0.16, 0.08, k % 2 ? 0x1b1420 : 0xf2bd2c, { noInk: true });
    pb(s, f.u + f.w / 2 - 0.04, f.v - 0.014, 0.08, f.d + 0.028, 0.9, f.h - 1.1, 0x16357a, { noInk: true });
  } else if (f.kind === "tyres") { // a stack of tyres, none quite square on the one below; `style` 1 has a red tray of bits on top
    const [x, z] = toWorld(s, f.u + f.w / 2, f.v + f.d / 2), c = Math.max(1, Math.round(f.h / 0.25));
    for (let i = 0; i < c; i++) { const ox = (rnd(i * 3) - 0.5) * 0.09, oz = (rnd(i * 5 + 1) - 0.5) * 0.09; parts.push(P("cyl", x + ox, 0.125 + i * 0.25, z + oz, f.w, 0.25, f.w, 0x1d1c22)); parts.push(P("cyl", x + ox, 0.125 + i * 0.25, z + oz, f.w + 0.02, 0.05, f.w + 0.02, 0x2c2b33, { noInk: true })); }
    parts.push(P("cyl", x, c * 0.25 + 0.005, z, f.w * 0.5, 0.01, f.w * 0.5, 0x0f0e13, { noInk: true }));
    if (f.style) { parts.push(P("cyl", x, c * 0.25 + 0.05, z, f.w + 0.12, 0.1, f.w + 0.12, 0xc8261e)); pb(s, f.u + 0.2, f.v + 0.25, 0.3, 0.12, c * 0.25 + 0.1, 0.06, 0x8a8f98, { noInk: true }); pb(s, f.u + 0.4, f.v + 0.45, 0.12, 0.26, c * 0.25 + 0.1, 0.05, 0x34323c, { noInk: true }); }
  } else if (f.kind === "drum") { // an oil drum: red, green or blue, two hoops, a lid; the green one has a funnel left in it
    const [x, z] = toWorld(s, f.u + f.w / 2, f.v + f.d / 2), col = [0xc8261e, 0x2f8f4e, 0x1f6fa8][(f.style ?? 0) % 3];
    parts.push(P("cyl", x, f.h / 2, z, f.w, f.h, f.w, col));
    for (const y of [0.3, 0.62]) parts.push(P("cyl", x, y, z, f.w + 0.03, 0.04, f.w + 0.03, shade(col, 0.7), { noInk: true }));
    parts.push(P("cyl", x, f.h + 0.01, z, f.w - 0.06, 0.02, f.w - 0.06, shade(col, 0.6), { noInk: true }));
    if (f.style === 1) { parts.push(P("cone", x + 0.1, f.h + 0.16, z, 0.3, 0.24, 0.3, 0xf2bd2c, { rx: Math.PI })); }
    else pb(s, f.u + 0.14, f.v + 0.2, 0.3, 0.2, f.h + 0.02, 0.05, 0x34323c, { noInk: true }); // (a rag)
  } else if (f.kind === "prop") {
    const [x, z] = toWorld(s, f.u + f.w / 2, f.v + f.d / 2), ax = along ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 };
    if (f.style === 1) { // a stack of bumpers, none of them straight
      for (let i = 0, c = Math.round(f.h / 0.2); i < c; i++) { const col = [0x1d1c22, 0xc4c8cf, 0xc8261e, 0x34323c, 0x1c2f6b][i % 5], o = (rnd(i) - 0.5) * 0.14;
        if (along) { pb(s, f.u + o, f.v + 0.06, f.w, f.d - 0.2, i * 0.2, 0.17, col); pb(s, f.u + o, f.v + f.d - 0.16, 0.16, 0.16, i * 0.2, 0.17, col, { noInk: true }); pb(s, f.u + o + f.w - 0.16, f.v + f.d - 0.16, 0.16, 0.16, i * 0.2, 0.17, col, { noInk: true }); }
        else { pb(s, f.u + 0.06, f.v + o, f.w - 0.2, f.d, i * 0.2, 0.17, col); } }
    } else if (f.style === 2) { // exhaust pipes and a silencer, leaning on the wall
      for (let i = 0; i < 4; i++) { const a = (along ? f.w : f.d) * (0.14 + i * 0.24), [px, pz] = along ? toWorld(s, f.u + a, f.v + f.d / 2) : toWorld(s, f.u + f.w / 2, f.v + a);
        parts.push(P("hex", px, f.h * 0.5 - i * 0.06, pz, 0.08 + (i % 2) * 0.03, f.h - i * 0.14, 0.08 + (i % 2) * 0.03, i % 2 ? 0x8a8f98 : 0x6a5a48, { rz: along ? 0 : (f.u > s.plan.W / 2 ? -0.14 : 0.14), rx: along ? 0.14 : 0, noInk: i > 1 })); if (i === 1) parts.push(P("hex", px, f.h * 0.34, pz, 0.2, 0.5, 0.2, 0x8a8f98, { rz: along ? 0 : (f.u > s.plan.W / 2 ? -0.14 : 0.14) })); }
    } else { // the compressor: a red tank on wheels, its motor and a guard on top, a yellow hose coiled beside it
      parts.push(P("cyl", x, 0.42, z, 0.5, len - 0.2, 0.5, 0xc8261e, ax)); 
      for (const e of [-1, 1]) { const [wx, wz] = along ? toWorld(s, f.u + f.w / 2 + e * (len / 2 - 0.3), f.v + f.d / 2) : toWorld(s, f.u + f.w / 2, f.v + f.d / 2 + e * (len / 2 - 0.3)); parts.push(P("cyl", wx, 0.1, wz, 0.2, deep + 0.06, 0.2, 0x1d1c22, along ? { rx: Math.PI / 2 } : { rz: Math.PI / 2 })); }
      pb(s, f.u + f.w / 2 - 0.2, f.v + f.d / 2 - 0.3, 0.4, 0.42, 0.66, 0.26, 0x34323c); pb(s, f.u + f.w / 2 - 0.16, f.v + f.d / 2 + 0.16, 0.32, 0.3, 0.66, 0.3, 0x4a4f58); pb(s, f.u + f.w / 2 - 0.02, f.v + f.d / 2 - 0.5, 0.04, 0.04, 0.6, 0.4, 0x8a8f98, { noInk: true }); pb(s, f.u + f.w / 2 - 0.06, f.v + f.d / 2 - 0.54, 0.12, 0.12, 0.96, 0.12, 0xf4efe2, { noInk: true });
      const [hx, hz] = toWorld(s, f.u + f.w + 0.28, f.v + f.d - 0.3); parts.push(P("hex", hx, 0.06, hz, 0.5, 0.1, 0.5, 0xf2bd2c)); parts.push(P("hex", hx, 0.07, hz, 0.24, 0.11, 0.24, 0x8b8e94, { noInk: true }));
    }
  } else if (f.kind === "chest") { // a roller tool chest: red, a stack of drawers with steel pulls, casters, a black top buried in bits
    const base = 0.14, tall = f.style ? 0.92 : f.h - base;
    pb(s, f.u, f.v, f.w, f.d, base, tall, 0xb3221b, { bold: true });
    for (const o of [0.1, f.w - 0.2]) for (const q of [0.06, f.d - 0.16]) { const [x, z] = toWorld(s, f.u + o + 0.05, f.v + q + 0.05); parts.push(P("cyl", x, 0.07, z, 0.14, 0.1, 0.14, 0x1d1c22, { rz: Math.PI / 2 })); }
    for (let k = 0, c = Math.round(tall / 0.17); k < c; k++) for (const face of [f.v - 0.012, f.v + f.d - 0.004]) { pb(s, f.u + 0.05, face, f.w - 0.1, 0.016, base + 0.03 + k * (tall / c), tall / c - 0.035, 0xc8261e, { noInk: true }); pb(s, f.u + 0.14, face - 0.012, f.w - 0.28, 0.04, base + tall / c * (k + 0.72), 0.03, 0xc4c8cf, { noInk: true }); }
    pb(s, f.u - 0.02, f.v - 0.02, f.w + 0.04, f.d + 0.04, base + tall, 0.04, 0x1d1c22);
    if (f.style) { pb(s, f.u + 0.04, f.v + 0.12, f.w - 0.08, f.d - 0.16, base + tall + 0.04, f.h - base - tall - 0.04, 0xb3221b); pb(s, f.u + 0.1, f.v + 0.1, f.w - 0.2, 0.016, base + tall + 0.1, f.h - base - tall - 0.2, 0x1d1c22, { noInk: true }); }
    else for (let i = 0; i < 4; i++) pb(s, f.u + 0.12 + i * (f.w - 0.3) / 3.2, f.v + 0.12 + rnd(i) * (f.d - 0.36), 0.16 + rnd(i * 3) * 0.14, 0.1, base + tall + 0.04, 0.05 + rnd(i * 7) * 0.08, [0xc4c8cf, 0xf2bd2c, 0x34323c, 0x1f6fa8][i], { noInk: true });
  } else if (f.kind === "shelf" || f.kind === "rack" || f.kind === "case") {
    // shelf boards sticking out a little, and stock on every level, both sides (stock has no outline: it's colour, not shape)
    const levels = f.kind === "rack" ? [0.5, 1.2, 1.9] : [0.35, 0.95, 1.5], lip = 0.06;
    for (const y of levels) {
      if (along) pb(s, f.u - 0.02, f.v - lip, f.w + 0.04, f.d + lip * 2, y, 0.05, shade(id.body, 0.75));
      else pb(s, f.u - lip, f.v - 0.02, f.w + lip * 2, f.d + 0.04, y, 0.05, shade(id.body, 0.75));
      const count = Math.floor(len / 0.34);
      for (let i = 0; i < count; i++) for (const side of [0, 1]) {
        if (rnd(i * 7 + side + y * 13) < 0.14) continue; // a gap: somebody's bought (or nicked) one
        const sz = 0.16 + rnd(i + y * 5 + side) * 0.12, hgt = f.kind === "rack" ? 0.12 : 0.16 + rnd(i * 3 + side + y) * 0.2, at = 0.08 + i * 0.34 + (0.34 - sz) / 2;
        const col = f.kind === "rack" ? [0xc9955a, 0xb5733a, 0xd9a55c][i % 3] : f.kind === "case" ? [0xc9a227, 0xf7f2e6, 0x8e1f2e][(i + side) % 3] : id.stock[Math.floor(rnd(i * 11 + side * 3 + y * 17) * id.stock.length)];
        const out = deep / 2 + 0.005, w0 = f.kind === "rack" ? 0.3 : sz;
        if (along) pb(s, f.u + at, side ? f.v + f.d - 0.02 : f.v - out + deep / 2 - 0.1, w0, 0.12, y + 0.05, hgt, col, { noInk: true });
        else pb(s, side ? f.u + f.w - 0.02 : f.u - out + deep / 2 - 0.1, f.v + at, 0.12, w0, y + 0.05, hgt, col, { noInk: true });
      }
    }
  } else if (f.kind === "counter") {
    pb(s, f.u - 0.05, f.v - 0.06, f.w + 0.1, f.d + 0.12, f.h, 0.06, shade(id.trim, 0.95)); // the top
    if (len > 3) { // a till, and a bell
      const [tu, tv] = along ? [f.u + f.w * 0.72, f.v + f.d * 0.3] : [f.u + f.w * 0.3, f.v + f.d * 0.72];
      pb(s, tu, tv, 0.42, 0.36, f.h + 0.06, 0.2, 0x4a4652); pb(s, tu + 0.04, tv + 0.02, 0.34, 0.1, f.h + 0.26, 0.2, 0x34323c);
      pb(s, tu + 0.08, tv + 0.03, 0.26, 0.03, f.h + 0.3, 0.12, 0x7dff5a, { glow: true, noInk: true });
      const [bx, bz] = toWorld(s, along ? f.u + f.w * 0.3 : f.u + f.w / 2, along ? f.v + f.d / 2 : f.v + f.d * 0.3);
      parts.push(P("cone", bx, f.h + 0.12, bz, 0.16, 0.1, 0.16, 0xf2bd2c));
    }
  } else if (f.kind === "bench" || f.kind === "table") {
    pb(s, f.u - 0.04, f.v - 0.04, f.w + 0.08, f.d + 0.08, f.h, 0.05, 0xd9c7a0);
    for (let i = 0, c = Math.floor(len / 1.1); i < c; i++) { // tools and bits left lying about
      const at = 0.3 + i * 1.1 + rnd(i) * 0.3, col = id.stock[Math.floor(rnd(i * 5) * id.stock.length)];
      if (along) pb(s, f.u + at, f.v + f.d * (0.25 + rnd(i * 2) * 0.3), 0.3, 0.2, f.h + 0.05, 0.1 + rnd(i * 9) * 0.14, col, { noInk: true });
      else pb(s, f.u + f.w * (0.25 + rnd(i * 2) * 0.3), f.v + at, 0.2, 0.3, f.h + 0.05, 0.1 + rnd(i * 9) * 0.14, col, { noInk: true });
    }
  } else if (f.kind === "island") {
    if (f.w * f.d > 12) { // a block of washers, back to back: a door and a dial on each
      for (let i = 0, c = Math.floor(f.d / 0.82); i < c; i++) for (const side of [0, 1]) {
        const [x, z] = toWorld(s, side ? f.u + f.w + 0.02 : f.u - 0.02, f.v + 0.42 + i * 0.82);
        parts.push(P("cyl", x, 0.5, z, 0.5, 0.06, 0.5, 0x34323c, { rz: Math.PI / 2 }));
        parts.push(P("cyl", x + (side ? -0.03 : 0.03), 0.5, z, 0.34, 0.07, 0.34, 0x8fd3ff, { rz: Math.PI / 2, noInk: true }));
        pb(s, side ? f.u + f.w : f.u - 0.03, f.v + 0.2 + i * 0.82, 0.03, 0.42, 0.86, 0.08, 0x4a4652, { noInk: true });
      }
      pb(s, f.u + 0.3, f.v, f.w - 0.6, f.d, f.h, 0.14, 0xb9c2ca);
    } else { // a glass display island: a dark plinth, a glass top, a gold edge
      pb(s, f.u - 0.03, f.v - 0.03, f.w + 0.06, f.d + 0.06, f.h - 0.16, 0.05, id.trim);
      pb(s, f.u + 0.08, f.v + 0.08, f.w - 0.16, f.d - 0.16, f.h, 0.02, 0xcfeaf7, { noInk: true });
    }
  } else if (f.kind === "machine") {
    const run = f.d > f.w ? f.d : f.w, c = Math.max(1, Math.floor(run / 0.82));
    for (let i = 0; i < c; i++) { // a porthole on each machine, facing into the room
      const face = f.u < 1 ? f.u + f.w + 0.02 : f.u - 0.02, [x, z] = toWorld(s, face, f.v + (f.d / c) * (i + 0.5));
      parts.push(P("cyl", x, f.h * 0.55, z, 0.5, 0.06, 0.5, 0x34323c, { rz: Math.PI / 2 }));
      parts.push(P("cyl", x + (f.u < 1 ? -0.03 : 0.03), f.h * 0.55, z, 0.34, 0.07, 0.34, f.h > 1.9 ? 0xffb347 : 0x8fd3ff, { rz: Math.PI / 2, noInk: true, glow: f.h > 1.9 }));
    }
  } else if (f.kind === "cabinet") { // arcade cabinets, shoulder to shoulder: a lit screen, a marquee and a control shelf each
    const c = Math.max(1, Math.round(len / 0.9)), step = len / c, faces = !along && f.w > 1.2 ? [0, 1] : [f.u < 1 ? 1 : 0];
    for (let i = 0; i < c; i++) for (const side of along ? [0] : faces) {
      const col = [0xff4fd8, 0x3fe0ff, 0xffe14d, 0x7dff5a, 0xff7a2f][(i + side * 2) % 5], a = (along ? f.u : f.v) + i * step;
      if (along) { pb(s, a + 0.12, f.v - 0.03, step - 0.24, 0.03, 1.05, 0.5, 0x10202e, { noInk: true }); pb(s, a + 0.18, f.v - 0.04, step - 0.36, 0.03, 1.12, 0.36, col, { glow: true, noInk: true }); pb(s, a + 0.08, f.v - 0.04, step - 0.16, 0.03, 1.62, 0.2, col, { glow: true, noInk: true }); pb(s, a + 0.06, f.v - 0.22, step - 0.12, 0.22, 0.86, 0.08, 0x34323c); }
      else { const face = side ? f.u + f.w : f.u - 0.03; pb(s, face, a + 0.12, 0.03, step - 0.24, 1.05, 0.5, 0x10202e, { noInk: true }); pb(s, side ? face + 0.01 : face - 0.01, a + 0.18, 0.03, step - 0.36, 1.12, 0.36, col, { glow: true, noInk: true }); pb(s, side ? face + 0.01 : face - 0.01, a + 0.08, 0.03, step - 0.16, 1.62, 0.2, col, { glow: true, noInk: true }); pb(s, side ? f.u + f.w : f.u - 0.22, a + 0.06, 0.22, step - 0.12, 0.86, 0.08, 0x34323c); }
    }
  } else if (f.kind === "seat") {
    pb(s, f.u, f.v - 0.12, f.w, 0.12, 0, 1.0, shade(0xd98a8a, 0.8));
  } else if (f.kind === "fence") { // chain-link: posts, rails, and wires close enough to read as mesh
    const steel = 0x4a4f58, n = Math.max(1, Math.round(len / 2.3));
    for (let i = 0; i <= n; i++) { const a = (len - 0.1) * (i / n); if (along) pb(s, f.u + a, f.v + deep / 2 - 0.05, 0.1, 0.1, 0, FENCE_H + 0.1, steel); else pb(s, f.u + deep / 2 - 0.05, f.v + a, 0.1, 0.1, 0, FENCE_H + 0.1, steel); }
    for (const y of [0.12, FENCE_H - 0.06]) { if (along) pb(s, f.u, f.v + deep / 2 - 0.03, f.w, 0.06, y, 0.06, steel); else pb(s, f.u + deep / 2 - 0.03, f.v, 0.06, f.d, y, 0.06, steel); }
    for (let y = 0.42; y < FENCE_H - 0.2; y += 0.3) { if (along) pb(s, f.u, f.v + deep / 2 - 0.008, f.w, 0.016, y, 0.016, 0x7d838c, { noInk: true }); else pb(s, f.u + deep / 2 - 0.008, f.v, 0.016, f.d, y, 0.016, 0x7d838c, { noInk: true }); }
    for (let a = 0.3; a < len - 0.1; a += 0.3) { if (along) pb(s, f.u + a, f.v + deep / 2 - 0.008, 0.016, 0.016, 0.18, FENCE_H - 0.24, 0x7d838c, { noInk: true }); else pb(s, f.u + deep / 2 - 0.008, f.v + a, 0.016, 0.016, 0.18, FENCE_H - 0.24, 0x7d838c, { noInk: true }); }
  } else if (f.kind === "lumber") { // a yard rack: coloured steel uprights with arms, a banded pack of timber on every arm
    const col = n % 2 ? 0x1f6fa8 : 0xe8792a, bays = Math.max(1, Math.round(len / 2.2)), bay = len / bays, WOOD = [0xe3c078, 0x9a5a3c, 0xf0d9a0, 0x8fa86a, 0xc9955a];
    for (let i = 0; i <= bays; i++) { const a = Math.min(len - 0.14, i * bay); if (along) { pb(s, f.u + a, f.v + deep / 2 - 0.07, 0.14, 0.14, 0, f.h, col); pb(s, f.u + a - 0.03, f.v + 0.05, 0.2, deep - 0.1, 0, 0.1, col); } else { pb(s, f.u + deep / 2 - 0.07, f.v + a, 0.14, 0.14, 0, f.h, col); pb(s, f.u + 0.05, f.v + a - 0.03, deep - 0.1, 0.2, 0, 0.1, col); } }
    [0.1, 1.25, 2.0, 2.75].forEach((y, t) => {
      for (let i = 0; i <= bays; i++) { const a = Math.min(len - 0.1, i * bay + 0.02); if (along) pb(s, f.u + a, f.v + 0.04, 0.1, deep - 0.08, y, 0.08, col, { noInk: true }); else pb(s, f.u + 0.04, f.v + a, deep - 0.08, 0.1, y, 0.08, col, { noInk: true }); }
      for (let i = 0; i < bays; i++) {
        if (t > 0 && rnd(i * 5 + t * 3) < 0.16) continue; // an empty arm
        const wood = WOOD[Math.floor(rnd(i * 7 + t * 11) * WOOD.length)], hgt = 0.3 + rnd(i + t * 9) * 0.22, l = bay - 0.3 - rnd(i * 3 + t) * 0.5, a = i * bay + 0.2, dd = deep - 0.2 - rnd(i + t) * 0.2;
        if (along) { pb(s, f.u + a, f.v + 0.1, l, dd, y + 0.08, hgt, wood); for (const k of [0.25, 0.75]) pb(s, f.u + a + l * k - 0.03, f.v + 0.09, 0.06, dd + 0.02, y + 0.08, hgt + 0.012, 0x3a3640, { noInk: true }); }
        else { pb(s, f.u + 0.1, f.v + a, dd, l, y + 0.08, hgt, wood); for (const k of [0.25, 0.75]) pb(s, f.u + 0.09, f.v + a + l * k - 0.03, dd + 0.02, 0.06, y + 0.08, hgt + 0.012, 0x3a3640, { noInk: true }); }
      }
    });
  } else if (f.kind === "pack") { // banded packs stacked on bearers: the layers, the straps, and what the ends show
    const st = f.style ?? 0, dark = shade(PACK_COLOUR[st], 0.62);
    if (st === 5) { // a pallet of boxed stock, wrapped: the cartons' seams, a band of tape, a price card
      pb(s, f.u - 0.04, f.v - 0.04, f.w + 0.08, f.d + 0.08, 0, 0.14, 0xb5733a);
      for (let y = 0.44; y < f.h - 0.05; y += 0.3) pb(s, f.u - 0.012, f.v - 0.012, f.w + 0.024, f.d + 0.024, y, 0.02, 0x8a6a44, { noInk: true });
      for (const k of [0.33, 0.66]) { pb(s, f.u + f.w * k - 0.01, f.v - 0.014, 0.02, f.d + 0.028, 0.14, f.h - 0.14, 0x8a6a44, { noInk: true }); pb(s, f.u - 0.014, f.v + f.d * k - 0.01, f.w + 0.028, 0.02, 0.14, f.h - 0.14, 0x8a6a44, { noInk: true }); }
      pb(s, f.u - 0.016, f.v - 0.016, f.w + 0.032, f.d + 0.032, f.h * 0.55, 0.07, 0xd0342c, { noInk: true });
      pb(s, f.u + 0.1, f.v + 0.1, f.w - 0.2, f.d - 0.2, f.h, 0.16, 0xc9a274);
      return;
    }
    if (st === 4) { // a pallet of cement bags
      pb(s, f.u - 0.04, f.v - 0.04, f.w + 0.08, f.d + 0.08, 0, 0.14, 0xb5733a);
      for (let y = 0.34; y < f.h - 0.05; y += 0.2) { pb(s, f.u - 0.012, f.v - 0.012, f.w + 0.024, f.d + 0.024, y, 0.02, 0x8a857a, { noInk: true }); }
      pb(s, f.u + f.w / 2 - 0.01, f.v - 0.014, 0.02, f.d + 0.028, 0.14, f.h - 0.14, 0x8a857a, { noInk: true }); pb(s, f.u - 0.014, f.v + f.d / 2 - 0.01, f.w + 0.028, 0.02, 0.14, f.h - 0.14, 0x8a857a, { noInk: true });
      return;
    }
    for (let a = 0.5; a < len - 0.2; a += 1.1) { if (along) pb(s, f.u + a, f.v - 0.03, 0.12, f.d + 0.06, 0, 0.09, 0x6a5a48); else pb(s, f.u - 0.03, f.v + a, f.w + 0.06, 0.12, 0, 0.09, 0x6a5a48); } // bearers
    for (let y = 0.5; y < f.h - 0.1; y += 0.5) pb(s, f.u - 0.012, f.v - 0.012, f.w + 0.024, f.d + 0.024, y, 0.03, dark, { noInk: true }); // where one pack sits on the next
    for (const k of [0.2, 0.5, 0.8]) { if (along) pb(s, f.u + len * k - 0.03, f.v - 0.014, 0.06, f.d + 0.028, 0.02, f.h - 0.008, 0x34323c, { noInk: true }); else pb(s, f.u - 0.014, f.v + len * k - 0.03, f.w + 0.028, 0.06, 0.02, f.h - 0.008, 0x34323c, { noInk: true }); } // straps
    if (st === 0) pb(s, f.u - 0.02, f.v - 0.02, f.w + 0.04, f.d + 0.04, f.h, 0.035, 0xf4ead0); // the wrapped pine: a pale sheet over the top
    if (st === 3) for (const end of [0, 1]) for (let i = 0, c = Math.floor(deep / 0.26); i < c; i++) for (let y = 0.2; y < f.h - 0.1; y += 0.26) { // round posts: their ends
      const [x, z] = toWorld(s, along ? (end ? f.u + f.w + 0.012 : f.u - 0.012) : f.u + 0.14 + i * 0.26, along ? f.v + 0.14 + i * 0.26 : end ? f.v + f.d + 0.012 : f.v - 0.012);
      parts.push(P("cyl", x, y, z, 0.2, 0.03, 0.2, 0xe9d2a0, { noInk: true, ...(along ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 }) }));
    }
  } else if (f.kind === "crate") {
    for (let i = 0; i < 3; i++) pb(s, f.u - 0.02, f.v + 0.1 + i * (f.d - 0.3) / 2, f.w + 0.04, 0.1, f.h * 0.2, f.h * 0.6, shade(0xcfa468, 0.78), { noInk: true });
  }
}

function dressShop(s: PlacedShop) {
  radioDress(toolsFor(s), s);
  if(s.plan.id==="bearly") return;
  if (s.plan.id==="bowl") return bowlDress(s,parts);
  const p = s.plan, id = IDENTITY[p.id] ?? IDENTITY.sofa;
  // ---- the floor: tiles in two tones (a carpet for the posh shop is the same thing, bigger)
  const T = id.tile;
  if (!p.shed) for (let u = 0; u < p.W; u += T) for (let v = 0; v < p.D; v += T) { // (a shed's floor is bare concrete)
    if ((Math.floor(u / T) + Math.floor(v / T)) % 2) continue;
    pb(s, u, v, Math.min(T, p.W - u), Math.min(T, p.D - v), 0.026, 0.01, id.floor[1], { flat: true });
  }
  perimeter(p).forEach((f, n) => { if (f.kind === "fence") dressFixture(s, f, id, n + 100); });
  p.fixtures.forEach((f, n) => { if (f.kind !== "wall" && f.kind !== "step" && !f.unseen) { lift = f.y ?? 0; dressFixture(s, f, id, n); lift = 0; } });
  for (const d of p.decor ?? []) pb(s, d.u, d.v, d.w, d.d, d.y < 0.2 ? d.y + 0.02 : d.y, d.h, // (a carpet or a painted line: lifted clear of the tiles)
    d.color, { noInk: !d.ink, glow: d.glow, flat: d.h < 0.02, ...(p.shed && d.y > 3 ? { layer: "loft" as const } : d.y >= WALL_H ? { layer: "roof" as const } : {}) });
  if (p.nook) { nookDress(toolsFor(s), s, (u, v, y, w, h, ry, text, board, ink, glow = false) => { const [x, z] = toWorld(s, u, v); parts.push({ shape: "sign", x, y, z, w, h, d: 0.02, mat: "sign", ry, text, board, ink, ...(glow ? { glow: true } : {}) }); }, (shape, u, v, y, w, h, d, color, o = {}) => { const [x, z] = toWorld(s, u, v); parts.push(P(shape, x, y, z, w, h, d, color, o)); }); return; }
  if (p.id === "police") {
    const put: Add = (shape, u, v, y, w, h, d, color, o = {}) => { const [x, z] = toWorld(s, u, v); parts.push(P(shape, x, y, z, w, h, d, color, o)); };
    const words: Sign = (u, v, y, w, h, ry, text, board, ink, glow = false) => { const [x, z] = toWorld(s, u, v); parts.push({ shape: "sign", x, y, z, w, h, d: 0.02, mat: "sign", ry, text, board, ink, ...(glow ? { glow: true } : {}) }); };
    stationDress(toolsFor(s), s, words, put); precinctRooms(toolsFor(s), put); precinctFront(toolsFor(s), s, words, put); dressUpper(s, id); return; // (RB40: its own front, not a shop's)
  }
  if (p.shed) { dressShed(s, id); return; }
  // ---- the shopfront: a display window either side of the door where the wall allows, a striped awning, a step
  const door = p.doors[0], zOut = -WALL_T - 0.03;
  const spans: [number, number][] = [[0.6, door.at - door.w / 2 - 0.5], [door.at + door.w / 2 + 0.5, p.W - 0.6]];
  for (const [a, b] of spans) {
    if (b - a < 1.6) continue;
    pb(s, a, zOut - 0.03, b - a, 0.06, 0.75, 1.75, 0xa9dcf2, { glow: true, noInk: true }); // the glass (lit at night)
    pb(s, a - 0.1, zOut - 0.06, b - a + 0.2, 0.1, 0.62, 0.13, id.trim); pb(s, a - 0.1, zOut - 0.06, b - a + 0.2, 0.1, 2.5, 0.13, id.trim);
    for (let m = a; m <= b + 0.01; m += (b - a) / Math.max(1, Math.round((b - a) / 2))) pb(s, m - 0.05, zOut - 0.06, 0.1, 0.1, 0.75, 1.75, id.trim);
    for (let i = 0, c = Math.floor((b - a) / 0.7); i < c; i++) pb(s, a + 0.2 + i * 0.7, zOut + 0.05, 0.36, 0.3, 0.75, 0.25 + hash3(i, a, 3) * 0.45, id.stock[i % id.stock.length], { noInk: true }); // things in the window
  }
  pb(s, door.at - door.w / 2 - 0.12, zOut - 0.06, 0.12, 0.12, 0, 2.3, id.trim); pb(s, door.at + door.w / 2, zOut - 0.06, 0.12, 0.12, 0, 2.3, id.trim);
  const aw = Math.min(p.W + 0.4, 9), a0 = Math.max(-0.2, Math.min(p.W - aw + 0.2, door.at - aw / 2)), stripes = Math.round(aw / 0.7);
  for (let i = 0; i < stripes; i++) {
    const [x, z] = toWorld(s, a0 + (i + 0.5) * (aw / stripes), -WALL_T - 0.75);
    parts.push(P("box", x, 2.78, z, aw / stripes, 0.07, 1.6, id.awning[i % 2], { rx: -0.28 }));
  }
  if (p.upper) { dressUpper(s, id); return; }
  // ---- the building above: an upper floor with lit windows, a cornice, and the roof over the shop
  const [cx, cz] = toWorld(s, p.W / 2, p.D / 2), X = p.W + WALL_T * 2, Z = p.D + WALL_T * 2;
  parts.push(P("box", cx, WALL_H + 0.09, cz, X + 0.1, 0.18, Z + 0.1, 0x4a4652, { layer: "roof" }));
  parts.push(P("box", cx, WALL_H - 0.03, cz, p.W, 0.05, p.D, 0xcfc8b8, { layer: "roof", glow: true })); // the ceiling, and strip lights
  for (let v = 2; v < p.D - 1; v += 4) { const [lx, lz] = toWorld(s, p.W / 2, v); parts.push(P("box", lx, WALL_H - 0.09, lz, p.W * 0.6, 0.06, 0.3, 0xfff6d0, { layer: "roof", glow: true })); }
  parts.push(P("box", cx, WALL_H + 0.18 + 1.6, cz, X - 0.3, 3.2, Z - 0.3, id.upper, { layer: "roof" }));
  parts.push(P("box", cx, WALL_H + 3.5, cz, X + 0.3, 0.3, Z + 0.3, shade(id.upper, 0.72), { layer: "roof" }));
  for (let i = 0, c = Math.floor(p.W / 2.6); i < c; i++) {
    const [wx, wz] = toWorld(s, (i + 0.5) * (p.W / c), -WALL_T + 0.16);
    const lit = hash3(i, p.W, 5) > 0.45;
    parts.push(P("box", wx, WALL_H + 2.1, wz, 1.4, 1.7, 0.08, 0xffffff, { layer: "roof", noInk: true, pat: lit ? 16 : 15, data: [hash3(i, p.D, 7), (hash3(i, p.W, 9) < 0.4 ? 1 : hash3(i, p.W, 9) < 0.7 ? 2 : 0) / 8, 0.9] }));
    parts.push(P("box", wx, WALL_H + 1.28, wz + 0.03, 1.5, 0.12, 0.2, id.trim, { layer: "roof" }));
  }
}

/** RIVET HARDWARE (RB18): a tall shed, not a shop with flats over it. The walls carry on up to the roof, which sits on
 *  bare steel trusses with skylights and strip lights (Blake's photos); the avenue front keeps the stepped parapet,
 *  the orange sign and the giant spanner he approved; the ring-street side gets the trade door and the yard's gantry. */
function dressShed(s: PlacedShop, id: Identity) {
  const p = s.plan, H = p.shed!, R = { layer: "roof" as const }, TEAL = id.wall, TEAL_D = p.id === "rivet" ? 0xa98c68 : shade(TEAL, 0.74), ORANGE = 0xc8581f, INKY = 0x1b1420, STEEL = 0x8a8f98, DARK = 0x3a3e46;
  const sign = (u: number, v: number, y: number, w: number, h: number, ry: number, text: string, board: string, ink: string, glow = false) => { const [x, z] = toWorld(s, u, v); parts.push({ shape: "sign", x, y, z, w, h, d: 0.02, mat: "sign", ry, text, board, ink, ...(glow ? { glow: true } : {}) }); };
  const cyl = (u: number, v: number, y: number, r: number, t: number, color: number, o: Partial<Part> = {}) => { const [x, z] = toWorld(s, u, v); parts.push(P("cyl", x, y, z, r, t, r, color, o)); };
  // ---- the walls, on up to the roof (and over the doorways)
  for (const f of perimeter(p)) if (f.kind === "wall") pb(s, f.u, f.v, f.w, f.d, WALL_H, H - WALL_H, TEAL, { ...R, bold: true });
  for (const d of p.doors) { // (over every doorway but a yard's gate)
    if (d.side === "front") pb(s, d.at - d.w / 2, -WALL_T, d.w, WALL_T, WALL_H, H - WALL_H, TEAL, R);
    else if (d.side === "back") pb(s, d.at - d.w / 2, p.D, d.w, WALL_T, WALL_H, H - WALL_H, TEAL, R);
    else if (d.side === "left" && !(p.yards ?? []).some((y) => d.at > y.v && d.at < y.v + y.d)) pb(s, -WALL_T, d.at - d.w / 2, WALL_T, d.w, WALL_H, H - WALL_H, TEAL, R);
    else if (d.side === "right") pb(s, p.W, d.at - d.w / 2, WALL_T, d.w, WALL_H, H - WALL_H, TEAL, R);
  }
  for (const f of p.fixtures) if (f.kind === "wall" && f.h >= WALL_H) pb(s, f.u, f.v, f.w, f.d, WALL_H, H - WALL_H, TEAL, R); // (the wall between the hall and the yard)
  { const ws = p.fixtures.filter((f) => f.kind === "wall" && f.h >= WALL_H && f.w > f.d).sort((x, y) => x.u - y.u); // and over the doorway through it: a lintel, and the door rolled up
    for (let i = 0; i + 1 < ws.length; i++) { const a = ws[i], b = ws[i + 1], g0 = a.u + a.w, g1 = b.u; if (Math.abs(a.v - b.v) > 0.01 || g1 - g0 < 1 || g1 - g0 > 6) continue;
      pb(s, g0, a.v, g1 - g0, a.d, 2.9, WALL_H - 2.9, TEAL); pb(s, g0, a.v, g1 - g0, a.d, WALL_H, H - WALL_H, TEAL, R); pb(s, g0 - 0.05, a.v - 0.1, g1 - g0 + 0.1, a.d + 0.2, 2.6, 0.36, STEEL); } }
  // ---- the roof: a slab over each indoor piece, a skylight down its length, trusses across it, strip lights under them
  for (const r of floorRects(p)) {
    if (r.yard) continue;
    pb(s, r.u - WALL_T, r.v - WALL_T, r.w + WALL_T * 2, r.d + WALL_T * 2, H, 0.16, 0x4a4f58, R);
    if (p.id === "bass") continue; // (dark and neon: no skylights or strip lights; its own truss and lamps are in render/music.ts)
    const alongU = r.w >= r.d, len = alongU ? r.w : r.d, wide = alongU ? r.d : r.w;
    for (const k of wide > 9 ? [0.3, 0.7] : [0.5]) { // skylights: pale from below (they glow), a raised box on top
      if (alongU) { pb(s, r.u + 0.8, r.v + wide * k - 0.6, len - 1.6, 1.2, H - 0.03, 0.03, 0xdfeaf2, { ...R, glow: true, noInk: true }); pb(s, r.u + 0.7, r.v + wide * k - 0.7, len - 1.4, 1.4, H + 0.16, 0.22, 0xa9c4d2, R); }
      else { pb(s, r.u + wide * k - 0.6, r.v + 0.8, 1.2, len - 1.6, H - 0.03, 0.03, 0xdfeaf2, { ...R, glow: true, noInk: true }); pb(s, r.u + wide * k - 0.7, r.v + 0.7, 1.4, len - 1.4, H + 0.16, 0.22, 0xa9c4d2, R); }
    }
    for (let a = 1.6; a < len - 1; a += 3.4) { // a truss: two chords and the posts between them
      if (alongU) { pb(s, r.u + a, r.v, 0.12, wide, H - 0.22, 0.14, DARK, R); pb(s, r.u + a, r.v, 0.12, wide, H - 1.1, 0.12, DARK, R); for (let b = 0.6; b < wide; b += 1.9) pb(s, r.u + a + 0.02, r.v + b, 0.08, 0.08, H - 0.98, 0.76, DARK, { ...R, noInk: true }); pb(s, r.u + a - 0.1, r.v + wide * 0.2, 0.32, wide * 0.6, H - 1.24, 0.08, 0xfff6d0, { ...R, glow: true }); }
      else { pb(s, r.u, r.v + a, wide, 0.12, H - 0.22, 0.14, DARK, R); pb(s, r.u, r.v + a, wide, 0.12, H - 1.1, 0.12, DARK, R); for (let b = 0.6; b < wide; b += 1.9) pb(s, r.u + b, r.v + a + 0.02, 0.08, 0.08, H - 0.98, 0.76, DARK, { ...R, noInk: true }); pb(s, r.u + wide * 0.2, r.v + a - 0.1, wide * 0.6, 0.32, H - 1.24, 0.08, 0xfff6d0, { ...R, glow: true }); }
    }
  }
  if (p.id === "bolt") boltDress(s, sign, cyl);
  if (p.id === "bass") bassDress(toolsFor(s), s, sign, (shape, u, v, y, w, h, d, color, o = {}) => { const [x, z] = toWorld(s, u, v); parts.push(P(shape, x, y, z, w, h, d, color, o)); });
  if (p.id === "rivet") rivetDress(toolsFor(s), s, sign, (shape, u, v, y, w, h, d, mat, o = {}) => { const [x, z] = toWorld(s, u, v); parts.push(typeof mat === "string" ? { shape, x, y, z, w, h, d, mat: mat as Part["mat"], wonk: 0, ...o } : P(shape, x, y, z, w, h, d, mat, o)); }); // (a material's NAME keeps its painted pattern: block, tin)
  if (p.id === "rivet") {
  rivetWarehouse(s, (u, v, w, d, y0, h, color, o) => pb(s, u, v, w, d, y0, h, color, o), sign, cyl, (shape, u, v, y, w, h, d, color, o = {}) => { const [x, z] = toWorld(s, u, v); parts.push(o.mat ? { shape, x, y, z, w, h, d, mat: o.mat, wonk: 0, ...o } : P(shape as "box", x, y, z, w, h, d, color, o)); });
  // ---- the avenue front: the stepped parapet with a dark coping on each step, the sign, the roller door, the window, THE GIANT SPANNER
  const door = p.doors[0], zm = door.at, a0 = -WALL_T, a1 = (p.cuts?.find((c) => c.v === 0 && c.u > 0)?.u ?? p.W) + WALL_T, O = -WALL_T;
  pb(s, a0 - 0.05, O - 0.2, a1 - a0 + 0.1, 1.4, H, 0.5, TEAL, { ...R, bold: true });
  pb(s, zm - 3.3, O - 0.2, 6.6, 1.4, H + 0.5, 0.75, TEAL, { ...R, bold: true }); pb(s, zm - 1.8, O - 0.2, 3.6, 1.4, H + 1.25, 0.6, TEAL, { ...R, bold: true });
  for (const [y, a, b] of [[H + 0.5, a0 - 0.1, zm - 3.3], [H + 0.5, zm + 3.3, a1 + 0.1], [H + 1.25, zm - 3.4, zm - 1.8], [H + 1.25, zm + 1.8, zm + 3.4], [H + 1.85, zm - 1.9, zm + 1.9]]) pb(s, a, O - 0.28, b - a, 1.53, y, 0.12, TEAL_D, R);
  pb(s, zm - 3.0, O - 0.34, 6.0, 0.14, H + 0.6, 1.1, ORANGE, { ...R, bold: true });
  sign(zm, O - 0.36, H + 1.15, 4.6, 0.9, 0, "RIVET HARDWARE", "#c8581f", "#f4efe2", true);
  for (const k of [-1, 1]) { cyl(zm + k * 2.62, O - 0.42, H + 1.15, 0.5, 0.16, 0xe8b23a, { rx: Math.PI / 2 }); cyl(zm + k * 2.62, O - 0.52, H + 1.15, 0.2, 0.1, 0x8a5a1c, { rx: Math.PI / 2, noInk: true }); }
  pb(s, door.at - door.w / 2 - 0.1, O - 0.12, door.w + 0.2, 0.5, 2.95, 0.42, STEEL); // the door, rolled up into its box
  for (let k = 0; k < 3; k++) pb(s, door.at - door.w / 2, O - 0.14, door.w, 0.02, 3.0 + k * 0.11, 0.045, 0x5a5f68, { noInk: true });
  for (const k of [-1, 1]) { const u = door.at + k * (door.w / 2 + 0.07); pb(s, u - 0.07, O - 0.08, 0.14, 0.3, 0, 2.95, 0x5a5f68); for (let i = 0; i < 4; i++) cyl(u + k * 0.3, O - 0.22, 0.13 + i * 0.26, 0.3, 0.26, i % 2 ? INKY : 0xf2bd2c, { noInk: i > 0 }); }
  for (const [u0, u1] of [[a0 + 1.3, door.at - door.w / 2 - 0.9], [door.at + door.w / 2 + 0.9, a1 - 1.3]]) { // the workshop windows either side: small panes in an iron grid
    const y0 = 1.0, y1 = 3.0, [x, z] = toWorld(s, (u0 + u1) / 2, O - 0.05), bars = Math.round((u1 - u0) / 0.8);
    parts.push(P("box", x, (y0 + y1) / 2, z, u1 - u0, y1 - y0, 0.1, 0xffffff, { noInk: true, pat: 16, data: [0.37, 0, 0.2] }));
    pb(s, u0 - 0.12, O - 0.14, u1 - u0 + 0.24, 0.14, y1, 0.16, TEAL_D); pb(s, u0 - 0.14, O - 0.3, u1 - u0 + 0.28, 0.3, y0 - 0.14, 0.14, 0x9a9488);
    for (let k = 0; k <= bars; k++) pb(s, u0 + ((u1 - u0) * k) / bars - 0.04, O - 0.16, 0.08, 0.08, y0, y1 - y0, 0x2a2e36, { noInk: true });
    for (let k = 1; k < 3; k++) pb(s, u0, O - 0.16, u1 - u0, 0.08, y0 + ((y1 - y0) * k) / 3 - 0.04, 0.08, 0x2a2e36, { noInk: true }); }
  for (const q of parts) if (q.color === TEAL && q.mat !== "sign") { q.color = undefined; q.mat = "brick"; q.hue = TEAL; } // (RB37: real brickwork: the pattern goes on by the material)
  // hanging over each aisle as you come in: its number on a blue board
  [2.1, 6.1, 11.0, 16.2].forEach((u, k) => { pb(s, u - 0.8, 5.0, 1.6, 0.06, 3.45, 0.6, 0x1f4fa8, R); for (const e of [-0.6, 0.6]) pb(s, u + e - 0.01, 5.02, 0.02, 0.02, 4.05, H - 5.15, INKY, { ...R, noInk: true });
    sign(u, 4.98, 3.75, 1.4, 0.46, 0, "AISLE " + (k + 1), "#1f4fa8", "#f4efe2"); sign(u, 5.08, 3.75, 1.4, 0.46, Math.PI, "AISLE " + (k + 1), "#1f4fa8", "#f4efe2"); });
  { const su = a1 - 2.4, sv = O - 1.5, sy = 4.3; // the spanner: on an iron arm over the pavement, above head height
    pb(s, su - 0.06, sv - 0.3, 0.12, 1.8, sy + 0.72, 0.12, INKY); for (const o of [-0.55, 0.55]) pb(s, su + o - 0.02, sv - 0.02, 0.04, 0.04, sy + 0.14, 0.58, INKY, { noInk: true });
    pb(s, su - 1.0, sv - 0.07, 2.0, 0.14, sy - 0.14, 0.28, ORANGE, { bold: true });
    for (const k of [-1, 1]) pb(s, su - 1.5, sv - 0.07, 0.65, 0.14, sy + k * 0.3 - 0.13, 0.26, ORANGE, { bold: true });
    pb(s, su - 1.02, sv - 0.07, 0.22, 0.14, sy - 0.4, 0.8, ORANGE, { bold: true });
    cyl(su + 1.22, sv, sy, 0.78, 0.14, ORANGE, { rx: Math.PI / 2, bold: true }); cyl(su + 1.22, sv, sy, 0.36, 0.16, TEAL_D, { rx: Math.PI / 2, noInk: true }); }
  // ---- the end wall by the roundabout: the name painted big on it
  sign(a1 + 0.03, 5.4, 2.6, 6.4, 1.25, -Math.PI / 2, "RIVET HARDWARE", "#6d3226", "#e2c8a0");
  // ---- the ring-street side: the name again, the trade door under its canopy, and the yard's gantry over the gate
  sign(-WALL_T - 0.05, 6.4, 5.24, 3.5, 0.44, Math.PI / 2, "RIVET HARDWARE", "#c8581f", "#f4efe2"); // (between two piers and under the cornice: the whole name)
  { const d = p.doors[1]; pb(s, -WALL_T - 1.3, d.at - d.w / 2 - 0.3, 1.3, d.w + 0.6, 2.45, 0.16, ORANGE, { bold: true });
    for (const k of [-1, 1]) pb(s, -WALL_T - 0.1, d.at + k * (d.w / 2 + 0.08) - 0.08, 0.14, 0.16, 0, 2.45, ORANGE);
    sign(-WALL_T - 1.32, d.at, 2.53, 1.5, 0.4, Math.PI / 2, "LOADING", "#3a3640", "#f4efe2"); }
  { const g = p.doors[2], g0 = g.at - g.w / 2, g1 = g.at + g.w / 2;
    for (const v of [g0 - 0.24, g1 + 0.04]) pb(s, -WALL_T - 0.02, v, 0.22, 0.2, 0, 4.3, DARK);
    pb(s, -WALL_T - 0.06, g0 - 0.3, 0.3, g.w + 0.6, 3.5, 0.9, ORANGE, { bold: true });
    sign(-WALL_T - 0.08, g.at, 3.95, 4.0, 0.62, Math.PI / 2, "TIMBER", "#c8581f", "#f4efe2", true);
    // the gate itself, slid open along the inside of the fence
    pb(s, 0.1, g1 + 0.1, 0.06, g.w, 0.1, 0.06, DARK); pb(s, 0.1, g1 + 0.1, 0.06, g.w, FENCE_H - 0.3, 0.06, DARK);
    for (let k = 0; k <= 8; k++) pb(s, 0.1, g1 + 0.1 + (g.w - 0.06) * (k / 8), 0.05, 0.05, 0.1, FENCE_H - 0.4, DARK, { noInk: k % 4 > 0 });
    for (const k of [0, 1]) cyl(0.13, g1 + 0.5 + k * (g.w - 0.8), 0.1, 0.2, 0.07, INKY, { rz: Math.PI / 2 }); }
  }
  // ---- the yard: tin roofs on posts over the racks, and a lamp on a pole
  for (const f of p.fixtures) if (f.kind === "lumber") {
    const o = 0.9, along = f.w >= f.d;
    pb(s, f.u - (along ? 0.3 : o), f.v - (along ? o : 0.3), f.w + (along ? 0.6 : o + 0.2), f.d + (along ? o + 0.2 : 0.6), f.h + 0.5, 0.1, 0x9aa3ad, { ...R, bold: true });
    for (let k = 0; k < 6; k++) { if (along) pb(s, f.u - 0.3 + (f.w + 0.5) * (k / 5), f.v - o, 0.05, f.d + o + 0.2, f.h + 0.6, 0.03, 0x7d858f, { ...R, noInk: true }); else pb(s, f.u - o, f.v - 0.3 + (f.d + 0.5) * (k / 5), f.w + o + 0.2, 0.05, f.h + 0.6, 0.03, 0x7d858f, { ...R, noInk: true }); }
    for (const k of [0, 1]) { if (along) pb(s, f.u - 0.2 + k * (f.w + 0.26), f.v - o + 0.1, 0.14, 0.14, 0, f.h + 0.5, DARK); else pb(s, f.u - o + 0.1, f.v - 0.2 + k * (f.d + 0.26), 0.14, 0.14, 0, f.h + 0.5, DARK); }
  }
  { const y = p.yards?.[0]; if (y) { pb(s, y.u + 3.9, y.v + y.d - 2.9, 0.16, 0.16, 0, 5.2, DARK); pb(s, y.u + 3.9, y.v + y.d - 3.9, 0.16, 1.1, 5.1, 0.12, DARK); pb(s, y.u + 3.7, y.v + y.d - 4.2, 0.56, 0.5, 4.9, 0.2, 0xfff6d0, { glow: true }); } }
  // ---- the island's front: a board full of holes
  for (const f of p.fixtures) if (f.kind === "island") for (const side of [0, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++)
    pb(s, f.u + 0.2 + i * ((f.w - 0.4) / 8) - 0.04, side ? f.v + f.d + 0.045 : f.v - 0.06, 0.08, 0.015, 0.2 + j * 0.2, 0.08, INKY, { noInk: true });
}

/**
 * BOLT FROM THE BLUE (RB19), the mechanic's, after Blake's photos (docs/rebuild/refs/mechanic): "clutter, cool cars on
 * hoists, tool boxes, grime". The shed itself, the hoist posts, tyre stacks, drums and chests are drawn from the plan;
 * this is everything else: the yellow fascia and the lightning bolt outside, the rolled-up doors, and indoors the
 * hoists' beams and red buttons, the wall of parts bins, the pegboard, hose reels, the bonnet on chains, the crane.
 */
function boltDress(s: PlacedShop, sign: (u: number, v: number, y: number, w: number, h: number, ry: number, text: string, board: string, ink: string, glow?: boolean) => void, cyl: (u: number, v: number, y: number, r: number, t: number, color: number, o?: Partial<Part>) => void) {
  const p = s.plan, H = p.shed!, R = { layer: "roof" as const }, O = -WALL_T, YEL = 0xffd23c, NAVY = 0x16284d, BLUE = 0x1f4fa8, RED = 0xc8261e, STEEL = 0x8a8f98, DARK = 0x3a3e46, INKY = 0x1b1420;
  const bays = (p.hoists ?? []).map((h) => h.u), BV = p.hoists?.[0]?.v ?? 6.8;
  // ---- outside: a yellow fascia right across, the name, the trade's promise, a dark coping
  pb(s, -WALL_T - 0.05, O - 0.14, p.W + WALL_T * 2 + 0.1, 0.14, 3.4, 1.0, YEL, { ...R, bold: true });
  sign(8.2, O - 0.16, 3.9, 9.6, 0.82, 0, "BOLT FROM THE BLUE", "#ffd23c", "#16284d", true);
  sign(21.6, O - 0.16, 3.9, 8.4, 0.5, 0, "SERVICING. TYRES. EXCUSES.", "#ffd23c", "#16284d");
  pb(s, -WALL_T - 0.12, O - 0.12, p.W + WALL_T * 2 + 0.24, 0.5, H, 0.28, NAVY, { ...R, bold: true });
  bays.forEach((u, k) => { // each bay: its number over the door, the door rolled up in its box, rails, and striped bollards
    const d = p.doors[k + 1], a = d.at - d.w / 2;
    sign(u, O - 0.02, 4.85, 1.7, 0.56, 0, "BAY " + (k + 1), "#16284d", "#ffd23c");
    pb(s, a - 0.1, O - 0.14, d.w + 0.2, 0.5, 2.95, 0.42, STEEL);
    for (let i = 0; i < 3; i++) pb(s, a, O - 0.16, d.w, 0.02, 3.0 + i * 0.11, 0.045, 0x5a5f68, { noInk: true });
    for (const e of [-1, 1]) { const ju = d.at + e * (d.w / 2 + 0.07); pb(s, ju - 0.07, O - 0.08, 0.14, 0.3, 0, 2.95, 0x5a5f68); for (let i = 0; i < 4; i++) cyl(ju + e * 0.28, O - 0.24, 0.13 + i * 0.26, 0.28, 0.26, i % 2 ? INKY : 0xf2bd2c, { noInk: i > 0 }); }
  });
  { // the parts shop's front: glass either side of the door, a yellow canopy, tyres standing in the window
    const d = p.doors[0];
    for (const [a, b] of [[0.5, d.at - d.w / 2 - 0.4], [d.at + d.w / 2 + 0.4, 7.7]]) {
      const [x, z] = toWorld(s, (a + b) / 2, O - 0.05);
      parts.push(P("box", x, 1.65, z, b - a, 1.9, 0.1, 0xffffff, { noInk: true, pat: 17, data: [0.6, 0, 0.9] }));
      pb(s, a - 0.1, O - 0.1, b - a + 0.2, 0.1, 0.56, 0.14, YEL); pb(s, a - 0.1, O - 0.1, b - a + 0.2, 0.1, 2.6, 0.14, YEL);
      for (let k = 0; k * 0.5 < b - a - 0.5; k++) { const [tx, tz] = toWorld(s, a + 0.4 + k * 0.5, 0.25); parts.push(P("cyl", tx, 0.75 + 0.3, tz, 0.6, 0.2, 0.6, 0x1d1c22, { noInk: true, rx: Math.PI / 2 })); }
    }
    pb(s, d.at - 1.7, O - 1.25, 3.4, 1.25, 2.62, 0.16, YEL, { bold: true }); pb(s, d.at - 1.7, O - 1.27, 3.4, 0.06, 2.44, 0.18, NAVY, { noInk: true });
    for (const e of [-1, 1]) pb(s, d.at + e * (d.w / 2 + 0.06) - 0.06, O - 0.08, 0.12, 0.12, 0, 2.6, YEL);
  }
  { // THE LIGHTNING BOLT: hung out over the pavement on an iron arm, edge-on to the wall so both ways down the street see it
    const u = 1.3, v = O - 1.55;
    pb(s, u - 0.05, O - 2.3, 0.1, 2.3, 6.25, 0.1, INKY); pb(s, u - 0.03, v - 0.03, 0.06, 0.06, 5.75, 0.5, INKY, { noInk: true });
    const [x, z] = toWorld(s, u, v);
    parts.push(P("box", x, 5.15, z + 0.2, 0.18, 1.5, 0.62, YEL, { rx: -0.5, bold: true }));
    parts.push(P("box", x, 4.58, z, 0.18, 0.36, 1.25, YEL, { bold: true }));
    parts.push(P("box", x, 3.95, z - 0.2, 0.18, 1.5, 0.5, YEL, { rx: -0.5, bold: true }));
    parts.push(P("cone", x, 3.2, z - 0.62, 0.18, 0.6, 0.5, YEL, { rx: Math.PI - 0.5, bold: true }));
  }
  // ---- indoors: each hoist's beam across the top, and its control box with THE BIG RED BUTTON
  bays.forEach((u) => {
    pb(s, u - 1.72, BV - 0.1, 3.44, 0.2, 4.25, 0.2, BLUE, { bold: true, ...R });
    pb(s, u + 1.38, BV - 0.44, 0.34, 0.24, 1.0, 0.46, 0x2a2c33); pb(s, u + 1.42, BV - 0.455, 0.26, 0.02, 1.34, 0.08, 0xf2bd2c, { noInk: true });
    cyl(u + 1.55, BV - 0.47, 1.16, 0.2, 0.08, RED, { rx: Math.PI / 2, glow: true });
  });
  // the back wall over the bench: a pegboard of tools, then a wall of little parts bins
  pb(s, 9.3, p.D - 0.05, 2.6, 0.05, 1.2, 1.3, 0xb89a6a);
  pegTools(toolsFor(s), 9.3, p.D - 0.05, 2.6, 1.3, 2); // (RB19.1: real tools on it)
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) pb(s, 12.2 + i * 0.4, p.D - 0.2, 0.34, 0.2, 1.22 + j * 0.3, 0.22, [RED, 0x1f6fa8, 0xf2bd2c, RED, STEEL][(i + j * 2) % 5], { noInk: true });
  pb(s, 12.1, p.D - 0.06, 3.3, 0.06, 1.16, 1.3, 0x4a4f58);
  sign(24.2, p.D - 0.03, 2.55, 4.6, 0.6, 0, "YOU BEND IT, WE MEND IT", "#c8261e", "#f4efe2");
  sign(p.W - 0.03, 11.7, 2.75, 1.8, 0.5, Math.PI / 2, "TYRES", "#ffd23c", "#16284d");
  // along the ceiling: the fume pipe, and a hose reel over each bay with its hose hanging down
  cyl(18.2, p.D - 0.5, 4.5, 0.34, 18.6, 0xb9bec6, { rz: Math.PI / 2, ...R });
  bays.forEach((u, k) => { pb(s, u - 2.15, BV + 3.3, 0.14, 0.4, 4.2, 0.3, DARK, { noInk: true, ...R }); cyl(u - 2.08, BV + 3.5, 4.05, 0.42, 0.16, k % 2 ? 0xf2bd2c : RED, { rz: Math.PI / 2, ...R }); cyl(u - 2.08, BV + 3.5, 4.05, 0.2, 0.2, INKY, { rz: Math.PI / 2, noInk: true, ...R }); pb(s, u - 2.1, BV + 3.69, 0.035, 0.035, 2.45, 1.6, INKY, { noInk: true, ...R }); pb(s, u - 2.13, BV + 3.66, 0.1, 0.1, 2.3, 0.16, 0xf2bd2c, { noInk: true }); cyl(u - 0.3, p.D - 0.5, 3.9, 0.18, 1.3, 0xb9bec6, R); });
  // somebody's bonnet, hung from the roof on two chains between the first two bays
  { const u = (bays[0] + bays[1]) / 2, [x, z] = toWorld(s, u, 9.6);
    parts.push(P("box", x, 3.5, z, 1.3, 0.07, 1.15, RED, { rx: 0.5, ...R })); for (const e of [-0.45, 0.45]) pb(s, u + e - 0.015, 9.58, 0.03, 0.03, 3.6, H - 3.7, INKY, { noInk: true, ...R }); }
  // the engine crane, standing over the prize
  { const c = p.centre, u = c.u + 1.05, v = c.v - 0.1;
    pb(s, u - 0.07, v - 0.07, 0.14, 0.14, 0, 2.1, 0xf2bd2c); pb(s, u - 0.9, v - 0.75, 1.0, 0.1, 0, 0.1, 0xf2bd2c); pb(s, u - 0.9, v + 0.65, 1.0, 0.1, 0, 0.1, 0xf2bd2c); pb(s, u - 0.05, v - 0.75, 0.1, 1.5, 0, 0.1, 0xf2bd2c);
    pb(s, c.u - 0.1, v - 0.05, u - c.u + 0.1, 0.1, 2.0, 0.12, 0xf2bd2c, { bold: true }); pb(s, c.u - 0.02, v - 0.02, 0.04, 0.04, 1.3, 0.72, INKY, { noInk: true }); pb(s, c.u - 0.06, v - 0.06, 0.12, 0.12, 1.2, 0.12, STEEL); }
  // ---- (RB19.1) THE WORKING BENCH: a grinder, an open toolbox with its tools out, sockets on a rail, half a gearbox, a rag, a mug, a radio
  { const y = 0.95, v0 = p.D - 0.72, bx = (u: number, v: number, w: number, d: number, yy: number, h: number, c: number, ink = false) => pb(s, u, v, w, d, yy, h, c, ink ? {} : { noInk: true });
    bx(10.3, v0, 0.26, 0.2, y, 0.16, 0x1f4fa8, true); for (const e of [-0.19, 0.19]) cyl(10.43 + e, v0 + 0.1, y + 0.12, 0.2, 0.05, 0x8a8f98, { rz: Math.PI / 2 }); bx(10.34, v0 - 0.05, 0.18, 0.05, y, 0.03, INKY);
    bx(11.1, v0 - 0.02, 0.5, 0.26, y, 0.16, RED, true); bx(11.1, v0 + 0.22, 0.5, 0.05, y + 0.16, 0.24, RED, true); bx(11.14, v0 + 0.02, 0.42, 0.18, y + 0.16, 0.012, INKY);
    for (let i = 0; i < 5; i++) bx(11.66 + i * 0.13, v0 - 0.12 + (i % 2) * 0.1, 0.035, 0.24 + (i % 3) * 0.05, y, 0.02, i % 2 ? STEEL : 0xc4c8cf);
    bx(12.5, v0 + 0.3, 0.9, 0.05, y, 0.04, INKY); for (let i = 0; i < 8; i++) cyl(12.58 + i * 0.11, v0 + 0.325, y + 0.07, 0.045 + i * 0.006, 0.07, 0xc4c8cf, { noInk: true });
    cyl(13.4, v0 + 0.05, y + 0.16, 0.34, 0.3, 0x6a707a, { rz: Math.PI / 2 }); bx(13.52, v0 - 0.08, 0.3, 0.26, y, 0.22, 0x5b6068, true); cyl(13.2, v0 + 0.05, y + 0.16, 0.12, 0.16, 0xc4c8cf, { rz: Math.PI / 2, noInk: true }); cyl(13.9, v0 - 0.1, y + 0.03, 0.14, 0.06, 0x8a8f98, { noInk: true });
    bx(12.5, v0 - 0.1, 0.34, 0.24, y, 0.025, 0xd9c7a0); bx(14.2, v0 + 0.12, 0.3, 0.14, y, 0.18, 0x2a2c33, true); bx(14.22, v0 + 0.1, 0.12, 0.012, y + 0.05, 0.08, 0x8a8f98); bx(14.46, v0 + 0.18, 0.012, 0.012, y + 0.18, 0.3, STEEL);
    cyl(14.75, v0 - 0.05, y + 0.055, 0.09, 0.11, 0xf4efe2, { noInk: true }); bx(14.8, v0 - 0.07, 0.04, 0.03, y + 0.03, 0.06, 0xf4efe2); }
  // ---- on the floor: a trolley jack, axle stands, a creeper board, a drain pan with a puddle in it
  { const jack = (u: number, v: number) => { pb(s, u, v, 0.3, 0.7, 0.04, 0.14, RED); pb(s, u + 0.06, v + 0.5, 0.18, 0.18, 0.18, 0.05, 0x8a8f98, { noInk: true }); const [x, z] = toWorld(s, u + 0.15, v - 0.3); parts.push(P("box", x, 0.5, z, 0.035, 1.0, 0.035, INKY, { rx: 0.6, noInk: true })); for (const e of [0, 0.26]) { const [wx, wz] = toWorld(s, u + 0.02 + e, v + 0.1); parts.push(P("hex", wx, 0.05, wz, 0.1, 0.05, 0.1, INKY, { rz: Math.PI / 2, noInk: true })); } };
    const stand = (u: number, v: number) => { const [x, z] = toWorld(s, u, v); parts.push(P("cone", x, 0.17, z, 0.34, 0.34, 0.34, 0xf2bd2c)); parts.push(P("hex", x, 0.4, z, 0.06, 0.2, 0.06, STEEL, { noInk: true })); pb(s, u - 0.07, v - 0.03, 0.14, 0.06, 0.48, 0.03, STEEL, { noInk: true }); };
    jack(15.6, 9.7); stand(23.2, 9.6); stand(25.9, 9.5); stand(19.5, 3.4);
    pb(s, 17.9, 10.4, 0.5, 1.05, 0.07, 0.04, INKY); pb(s, 17.94, 11.2, 0.42, 0.22, 0.11, 0.07, RED, { noInk: true }); for (const [du, dv] of [[0.04, 0.1], [0.4, 0.1], [0.04, 0.9], [0.4, 0.9]]) { const [x, z] = toWorld(s, 17.9 + du + 0.03, 10.4 + dv); parts.push(P("hex", x, 0.035, z, 0.07, 0.05, 0.07, 0x4a4f58, { rz: Math.PI / 2, noInk: true })); }
    cyl(11.9, 5.3, 0.06, 0.6, 0.12, INKY, {}); cyl(11.9, 5.3, 0.125, 0.5, 0.01, 0x3a2a14, { noInk: true }); }
  // ---- on the walls: a tyre-size chart, the calendar (tractors), number plates nailed up, a clock, fan belts on hooks, first aid, warnings
  { const R0 = p.W - 0.02, L0 = 8.27; // (the right wall, facing in; the partition's workshop side)
    pb(s, R0 - 0.02, 5.0, 0.03, 1.5, 1.2, 1.3, 0xf4efe2, { noInk: true }); pb(s, R0 - 0.03, 5.0, 0.03, 1.5, 2.34, 0.16, 0x16284d, { noInk: true }); for (let i = 0; i < 6; i++) { pb(s, R0 - 0.035, 5.12, 0.02, 0.34, 1.32 + i * 0.16, 0.07, INKY, { noInk: true }); pb(s, R0 - 0.035, 5.58, 0.02, 0.8, 1.34 + i * 0.16, 0.03, 0x8a8f98, { noInk: true }); }
    [[RED, 0xf2bd2c], [0xf4efe2, INKY], [0xf2bd2c, INKY], [0xf4efe2, 0x1f6fa8], [0xf2bd2c, INKY]].forEach(([bg, fg], i) => { pb(s, R0 - 0.02, 7.0 + (i % 3) * 0.62, 0.02, 0.52, 1.5 + Math.floor(i / 3) * 0.2 + (i % 2) * 0.03, 0.13, bg, { noInk: true }); pb(s, R0 - 0.026, 7.07 + (i % 3) * 0.62, 0.02, 0.38, 1.535 + Math.floor(i / 3) * 0.2 + (i % 2) * 0.03, 0.06, fg, { noInk: true }); });
    for (let i = 0; i < 4; i++) { const [x, z] = toWorld(s, R0 - 0.05, 14.9 + i * 0.22); parts.push(P("hex", x, 2.0 - (i % 2) * 0.12, z, 0.5 + (i % 3) * 0.12, 0.03, 0.2, INKY, { rz: Math.PI / 2, noInk: true })); pb(s, R0 - 0.08, 14.88 + i * 0.22, 0.08, 0.03, 2.28, 0.03, STEEL, { noInk: true }); }
    // the calendar: this month's tractor
    pb(s, L0, 5.9, 0.02, 0.6, 1.3, 0.9, 0xf4efe2, { noInk: true }); pb(s, L0 + 0.006, 5.95, 0.02, 0.5, 1.72, 0.42, 0x9bd0e8, { noInk: true }); pb(s, L0 + 0.012, 6.05, 0.02, 0.3, 1.8, 0.14, 0x2f8f4e, { noInk: true }); pb(s, L0 + 0.012, 6.22, 0.02, 0.1, 1.94, 0.1, 0x2f8f4e, { noInk: true });
    for (const [dv, r] of [[0.1, 0.16], [0.3, 0.1]]) { const [x, z] = toWorld(s, L0 + 0.03, 6.0 + dv); parts.push(P("hex", x, 1.76 + r / 2, z, r, 0.02, r, INKY, { rz: Math.PI / 2, noInk: true })); }
    for (let i = 0; i < 12; i++) pb(s, L0 + 0.008, 5.96 + (i % 4) * 0.125, 0.02, 0.09, 1.36 + Math.floor(i / 4) * 0.11, 0.07, i === 6 ? RED : 0xd9d2c0, { noInk: true });
    pb(s, L0, 7.6, 0.14, 0.4, 1.5, 0.36, 0xf4efe2); pb(s, L0 + 0.142, 7.76, 0.01, 0.08, 1.56, 0.24, 0x2f8f4e, { noInk: true }); pb(s, L0 + 0.142, 7.68, 0.01, 0.24, 1.64, 0.08, 0x2f8f4e, { noInk: true }); // first aid
    { const [x, z] = toWorld(s, L0 + 0.03, 14.6); parts.push(P("cyl", x, 2.5, z, 0.46, 0.04, 0.46, 0xf4efe2, { rz: Math.PI / 2 })); pb(s, L0 + 0.055, 14.59, 0.01, 0.02, 2.5, 0.17, INKY, { noInk: true }); pb(s, L0 + 0.055, 14.6, 0.01, 0.13, 2.49, 0.02, INKY, { noInk: true }); } // the clock: ten to three, always
    for (const v of [9.4, 10.2]) { const [x, z] = toWorld(s, L0 + 0.02, v); parts.push(P("box", x, 2.0, z, 0.02, 0.4, 0.4, 0xf2bd2c, { rx: Math.PI / 4, noInk: true })); pb(s, L0 + 0.03, v - 0.02, 0.01, 0.04, 1.95, 0.16, INKY, { noInk: true }); pb(s, L0 + 0.03, v - 0.02, 0.01, 0.04, 1.86, 0.04, INKY, { noInk: true }); } }
  // a vice on the bench, a strip of posters in the parts shop
  pb(s, 9.5, p.D - 0.75, 0.3, 0.2, 0.98, 0.2, 0x1f4fa8); pb(s, 9.56, p.D - 0.8, 0.18, 0.34, 1.1, 0.06, STEEL, { noInk: true });
  for (let i = 0; i < 3; i++) pb(s, 1.0 + i * 2.2, 8.55, 1.3, 0.03, 1.5, 0.9, [RED, 0xf2bd2c, 0x1f6fa8][i], { noInk: true });
}

/** A building with an upper floor you can WALK on (RB12: the police station): the ground floor's ceiling with a hole
 *  for the stairs, a roof over the upstairs rooms, and the rest of the upper storey as a closed block. The upstairs
 *  walls, floor and furniture are in the plan (fixtures with a height), so they are solid and already drawn. */
function dressUpper(s: PlacedShop, id: Identity) {
  const p = s.plan, up = p.upper!, R = { layer: "roof" as const };
  const inRoom = (u: number, v: number) => [...up.rooms, up.well].some((r) => u > r.u && u < r.u + r.w && v > r.v && v < r.v + r.d);
  if (p.civic) { // (RB40) in as few pieces as there are: in squares, every joint was ruled across the ceilings and the back wall in ink
    const w = up.well, b = up.rooms[0].d, X1 = p.W + WALL_T, Y1 = p.D + WALL_T, brick = { ...R, clean: true, mat: "townBrick" as const, color: undefined, hue: PRECINCT.brick }, y = WALL_H, h = up.top - WALL_H;
    for (const [u, v, x, z] of [[w.w, b, p.W, p.D], [0, w.v + w.d, w.w, p.D]] as const) pb(s, u, v, x - u, z - v, WALL_H - 0.05, 0.05, PRECINCT.ceil, { ...R, clean: true });
    pb(s, w.w, b, X1 - w.w, Y1 - b, y + 0.01, h, 0, brick); pb(s, -WALL_T, w.v + w.d, w.w + WALL_T, Y1 - w.v - w.d, y + 0.01, h, 0, brick); pb(s, -WALL_T, b, WALL_T, w.v + w.d - b, y + 0.01, h, 0, brick);
    pb(s, -0.1, 0.1, p.W + 0.2, p.D, up.top, 0.3, 0x4a4652, R);
    for (const r of up.rooms) { pb(s, r.u, r.v, r.w, r.d, up.top - 0.05, 0.05, PRECINCT.ceil, { ...R, clean: true }); for (const k of [3, 10, 19.5]) pb(s, k, 3.6, 2.4, 0.3, up.top - 0.11, 0.06, 0xfff6d0, { ...R, glow: true }); }
    return;
  }
  // the ceiling over the ground floor, in 2 m squares, left out over the stairwell and under the upstairs rooms (their slab is the ceiling)
  for (let u = 0; u < p.W; u += 2) for (let v = 0; v < p.D; v += 2) {
    const w = Math.min(2, p.W - u), d = Math.min(2, p.D - v);
    if (inRoom(u + w / 2, v + d / 2)) continue;
    pb(s, u, v, w, d, WALL_H - 0.05, 0.05, 0xcfc8b8, { ...R, glow: true, noInk: true });
  }
  for (let v = 2; v < p.D - 1; v += 4) pb(s, p.W * 0.3, v, p.W * 0.5, 0.3, WALL_H - 0.11, 0.06, 0xfff6d0, { ...R, glow: true });
  // the closed part of the upper storey: everything that isn't a room, as blocks, with windows on the outside
  for (let u = 0; u < p.W; u += 2) for (let v = 0; v < p.D; v += 2) {
    const w = Math.min(2, p.W - u), d = Math.min(2, p.D - v);
    if (inRoom(u + w / 2, v + d / 2)) continue;
    pb(s, u - (u === 0 ? WALL_T : 0), v, w + (u === 0 ? WALL_T : 0) + (u + w >= p.W ? WALL_T : 0), d + (v + d >= p.D ? WALL_T : 0), WALL_H + 0.18, up.top - WALL_H - 0.18, id.upper, { ...R, noInk: true });
  }
  // the roof over everything, a cornice round it, and a strip light in each room
  pb(s, -WALL_T - 0.15, -WALL_T - 0.15, p.W + WALL_T * 2 + 0.3, p.D + WALL_T * 2 + 0.3, up.top, 0.3, shade(id.upper, 0.72), R);
  for (const r of up.rooms) { pb(s, r.u, r.v, r.w, r.d, up.top - 0.05, 0.05, 0xcfc8b8, { ...R, glow: true, noInk: true }); pb(s, r.u + r.w * 0.25, r.v + r.d / 2 - 0.15, r.w * 0.5, 0.3, up.top - 0.11, 0.06, 0xfff6d0, { ...R, glow: true }); }
}

function dressStreet() {
  const sN = YARD.streetN, sS = YARD.shopFront, mid = (sN + sS) / 2, E = YARD.east;
  // road paint: a broken centre line, and a zebra crossing from the yard's gate
  for (let x = -E + 3; x < E - 2; x += 5) parts.push(P("box", x, 0.02, mid, 2.2, 0.01, 0.18, 0xf7f2e6, { flat: true }));
  for (let i = 0; i < 7; i++) parts.push(P("box", -2.7 + i * 0.9, 0.021, mid, 0.5, 0.012, 5.6, 0xf7f2e6, { flat: true }));
  // kerbs
  for (const z of [mid + 3.05, mid - 3.05]) parts.push(P("box", 0, 0.06, z, E * 2, 0.12, 0.22, 0xb9b2a4));
  // bins, benches, a post box, a hydrant: things a street has
  const bin = (x: number, z: number) => { parts.push(P("cyl", x, 0.5, z, 0.62, 1.0, 0.62, 0x2f8f4e)); parts.push(P("cyl", x, 1.03, z, 0.7, 0.08, 0.7, 0x256f3e)); };
  bin(-21, sS + 1.0); bin(18.6, sS + 1.0); bin(6, sN - 1.0);
  const bench = (x: number, z: number) => { parts.push(P("box", x, 0.42, z, 2.0, 0.1, 0.5, 0xb5733a)); parts.push(P("box", x, 0.78, z + 0.24, 2.0, 0.5, 0.08, 0xb5733a)); for (const dx of [-0.85, 0.85]) parts.push(P("box", x + dx, 0.2, z, 0.1, 0.4, 0.45, 0x34323c)); };
  bench(-14, sN - 0.9); bench(22, sN - 0.9);
  parts.push(P("cyl", -6, 0.6, sN - 0.9, 0.5, 1.2, 0.5, 0xe0452f)); parts.push(P("ball", -6, 1.2, sN - 0.9, 0.5, 0.36, 0.5, 0xe0452f)); // a post box
  parts.push(P("cyl", 12, 0.3, sS + 0.8, 0.26, 0.6, 0.26, 0xf2bd2c)); parts.push(P("ball", 12, 0.62, sS + 0.8, 0.3, 0.24, 0.3, 0xf2bd2c)); // a hydrant
  // a parked van with its back doors open: DODGY DELIVERIES
  const vx = -29, vz = mid + 1.9;
  parts.push(P("box", vx, 1.25, vz, 4.4, 1.9, 1.9, 0xf7f2e6)); parts.push(P("box", vx + 2.75, 0.95, vz, 1.2, 1.3, 1.85, 0xf7f2e6));
  parts.push(P("box", vx + 2.95, 1.35, vz, 0.75, 0.5, 1.7, 0x8fd3ff, { noInk: true }));
  for (const dx of [-1.4, 2.4]) for (const dz of [-0.95, 0.95]) parts.push(P("cyl", vx + dx, 0.38, vz + dz, 0.76, 0.3, 0.76, 0x1b1420, { rx: Math.PI / 2 }));
  parts.push({ shape: "sign", x: vx, y: 1.45, z: vz - 0.96, w: 3.4, h: 0.6, d: 0.02, mat: "sign", ry: Math.PI, text: "DODGY DELIVERIES", board: "#f7f2e6", ink: "#e0452f" });
  // bunting across the street
  for (const bx of [-12, 10]) for (let i = 0; i < 13; i++) {
    const k = i / 12, z = sN + (sS - sN) * k, y = 5.2 - Math.sin(k * Math.PI) * 0.9;
    parts.push(P("cone", bx, y - 0.2, z, 0.04, 0.4, 0.36, [0xe0452f, 0xf2bd2c, 0x2fb6ff, 0x9b5cff][i % 4], { rx: Math.PI, noInk: true }));
  }
  // the rest of Trashington: a skyline of flat blocks beyond the fences, with lit windows
  const tower = (x: number, z: number, w: number, d: number, h: number, col: number, i: number) => {
    parts.push(P("box", x, h / 2, z, w, h, d, col, { layer: "far" }));
    const face = Math.abs(x) > Math.abs(z + 18) ? (x > 0 ? -1 : 1) : 0; // which side looks at the map
    for (let fy = 3; fy < h - 1.5; fy += 3.2) for (let k = -1; k <= 1; k++) {
      const lit = hash3(i, fy, k, 2) > 0.55, c = lit ? 0xffd27a : 0x5c7fa8;
      if (face) parts.push(P("box", x + face * (w / 2 + 0.04), fy, z + k * d * 0.28, 0.06, 1.5, d * 0.16, c, { layer: "far", glow: lit, noInk: true }));
      else parts.push(P("box", x + k * w * 0.28, fy, z + (z > -18 ? -1 : 1) * (d / 2 + 0.04), w * 0.16, 1.5, 0.06, c, { layer: "far", glow: lit, noInk: true }));
    }
  };
  const cols = [0x8a6f8f, 0x6f8fa8, 0xa8846f, 0x7a9a7a, 0x9a7a6f, 0x6a6f8f];
  let i = 0;
  for (let x = -62; x <= 62; x += 15.5) { tower(x, 30 + (i % 3) * 5, 12, 10, 14 + ((i * 7) % 5) * 5, cols[i % 6], i); i++; tower(x + 4, YARD.south - 12 - (i % 3) * 4, 13, 10, 12 + ((i * 5) % 6) * 4, cols[i % 6], i); i++; }
  for (let z = -52; z <= 22; z += 15) { tower(-E - 14 - (i % 2) * 5, z, 10, 12, 13 + ((i * 3) % 5) * 5, cols[i % 6], i); i++; tower(E + 14 + (i % 2) * 5, z + 5, 10, 12, 15 + ((i * 7) % 5) * 4, cols[i % 6], i); i++; }
}

for (const s of PLACED) { const from = parts.length; dressShop(unturned(s)); for (let i = from; i < parts.length; i++) swingPart(s, parts[i]); }
// (RB41) WHERE THE GOOD THINGS STAND: under every shop's prize places a mat with a border and a price card on a wire, so that when the thing has gone you can see that it has, and that somebody got here first. No words, no floating signs, and nothing to send: the mat is always there
if (MAP === "city") for (const l of LOOT_SPAWNS) { const g = slotOf(l); if (!g?.prize || g.drop || l.centre) continue; const s = PLACED.find((q) => q.plan.id === l.shop); if (!s) continue;
  const odd = ((s.turn ?? 0) & 1) === 1, sz = l.room ?? [LOOT[l.kind].size[0], LOOT[l.kind].size[2]], w = Math.min(1.7, sz[odd ? 1 : 0] + 0.1), d = Math.min(1.7, sz[odd ? 0 : 1] + 0.1), y = l.y + 0.052, up = l.y > 1.9 ? { layer: s.plan.shed ? "loft" as const : "roof" as const, clean: true } : {}, c = IDENTITY[l.shop]?.awning[0] ?? 0x8e1f2e, q = { noInk: true, flat: true, ...up };
  parts.push(P("box", l.x, y, l.z, w, 0.008, d, c, q), P("box", l.x, y + 0.007, l.z, w - 0.12, 0.006, d - 0.12, 0xe9dcb8, q), P("box", l.x, y + 0.013, l.z, w - 0.2, 0.006, d - 0.2, shade(c, 0.72), q));
  const cx = l.x + w / 2 - 0.02, cz = l.z + d / 2 - 0.02; parts.push(P("box", cx, l.y + 0.16, cz, 0.02, 0.24, 0.02, 0x34323c, { noInk: true, ...up }), P("box", cx, l.y + 0.33, cz, 0.2, 0.14, 0.2, 0xf4efe2, { ry: Math.PI / 4, ...up, h: 0.14, w: 0.22, d: 0.03 }), P("box", cx, l.y + 0.35, cz, 0.14, 0.03, 0.036, 0xc8351f, { ry: Math.PI / 4, noInk: true, ...up })); }
if (MAP === "yard") dressStreet(); // (the city furnishes its own streets: sim/cityscene.ts)
export const DRESS_PARTS: Part[] = parts;
