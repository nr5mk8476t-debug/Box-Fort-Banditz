// Dressing (RB3): what turns a measured grey-box shop into a shop, in the original game's flat, outlined style.
// It reads the same plans as the collision (sim/shops.ts) and only ADDS things you can't bump into: stock on the
// shelves, counter tops and tills, washer doors, floor tiles, a shopfront with a window and an awning, a roof and an
// upper floor, plus the street's own furniture and a skyline. Every piece is a Part, so it all merges into the map's
// few meshes: dressing costs triangles, not draws. Change a plan and the dressing follows it.
import { YARD, PLACED, MAP, type Part } from "../sim/scene.js";
import { toWorld, unturned, swingPart, WALL_H, WALL_T, type Fixture, type PlacedShop } from "../sim/shops.js";
import { hash3 } from "./geo.js";

interface Identity { wall: number; trim: number; awning: [number, number]; floor: [number, number]; tile: number; upper: number; stock: number[]; body: number }
/** Each shop's own colours: the wall and trim you know it by from across the street. */
export const IDENTITY: Record<string, Identity> = {
  screwloose: { wall: 0xb5553f, trim: 0xf2c14e, awning: [0xe0452f, 0xf7efdc], floor: [0xd8d2c4, 0xc8c0ae], tile: 2, upper: 0x9c4a38, stock: [0xe0452f, 0xf2bd2c, 0x2f8f4e, 0x2a6ab0, 0x8a8f98, 0xf7f2e6], body: 0xb5733a },
  plugpray: { wall: 0x3f7fb5, trim: 0xffd23c, awning: [0xffd23c, 0x2a5aa8], floor: [0xcfd6dc, 0xbcc6cf], tile: 2, upper: 0x356a98, stock: [0x34323c, 0x9aa9b5, 0x2fb6ff, 0xe0452f, 0xf7f2e6, 0x7dff5a], body: 0x8a8f98 },
  spinsin: { wall: 0x4fb5a5, trim: 0xf7f2e6, awning: [0xf7f2e6, 0xff8fb5], floor: [0xeef4f5, 0x9fd0dc], tile: 1, upper: 0x3f9a8c, stock: [0xf7f2e6, 0x8fd3ff, 0xff8fb5, 0xffe08a], body: 0xe1e5ea },
  wheelie: { wall: 0xd98a2b, trim: 0x2a2622, awning: [0x2a2622, 0xf2bd2c], floor: [0xcfcac0, 0xb9b3a6], tile: 2, upper: 0xb8741f, stock: [0x34323c, 0xe0452f, 0x2fb6ff, 0xf2bd2c, 0x9aa9b5], body: 0x8a8f98 },
  rocker: { wall: 0x8a5a3c, trim: 0xf1e2b6, awning: [0x7a9a4a, 0xf1e2b6], floor: [0xc9b48f, 0xb8a27c], tile: 2, upper: 0x754a30, stock: [0xb5733a, 0x7a9a4a, 0xc8351f, 0xf1e2b6, 0x5f8fb0], body: 0x9c6a3e },
  bass: { wall: 0x5a3f8a, trim: 0xffd23c, awning: [0x1b1420, 0xff5a8a], floor: [0x3a3640, 0x2e2a34], tile: 2, upper: 0x4a3374, stock: [0xe0452f, 0xffd23c, 0x1b1420, 0x2fb6ff, 0xf7f2e6], body: 0x2a2622 },
  boardsilly: { wall: 0x2f9e8f, trim: 0xff7a2f, awning: [0xff7a2f, 0xf7f2e6], floor: [0xc9c4ba, 0xa9a59c], tile: 2, upper: 0x26857a, stock: [0xff7a2f, 0x7dff5a, 0xff5a8a, 0x2fb6ff, 0xf2bd2c], body: 0xb5733a },
  bolt: { wall: 0x2a5aa8, trim: 0xffe14d, awning: [0xffe14d, 0x2a5aa8], floor: [0xb9bec4, 0xa3a9b0], tile: 2, upper: 0x234b8c, stock: [0x9aa9b5, 0x34323c, 0xffe14d, 0xe0452f, 0x2fb6ff], body: 0x8a8f98 },
  carat: { wall: 0x1f4a3e, trim: 0xc9a227, awning: [0x14463a, 0xc9a227], floor: [0x14463a, 0x103a30], tile: 2, upper: 0x1a3d34, stock: [0xc9a227, 0xf7f2e6, 0x8fd3ff, 0xff8fb5], body: 0x3a2a20 },
  sofa: { wall: 0x3c3a46, trim: 0x2a2622, awning: [0x8e1f2e, 0xc9a227], floor: [0xd9cfbb, 0xcabfa8], tile: 3, upper: 0x33313c, stock: [0xc9a227, 0x8e1f2e, 0x2a6ab0, 0xf7f2e6, 0x14463a], body: 0x5a4636 },
  richsounds: { wall: 0x2a2a3a, trim: 0xc9a227, awning: [0xc9a227, 0x1b1420], floor: [0x3a2030, 0x321a28], tile: 2, upper: 0x232331, stock: [0x1b1420, 0xc9a227, 0x9aa9b5, 0xf7f2e6], body: 0x1b1420 },
  // (RB11)
  ballsup: { wall: 0x2f8f4e, trim: 0xf7f2e6, awning: [0x2f8f4e, 0xf7f2e6], floor: [0xc9c4ba, 0xb4afa4], tile: 2, upper: 0x26763f, stock: [0xe0452f, 0xf2bd2c, 0x2a6ab0, 0xf7f2e6, 0x7dff5a], body: 0x8a8f98 },
  bowl: { wall: 0x3a1f5c, trim: 0xff4fd8, awning: [0xff4fd8, 0x3fe0ff], floor: [0x2a2140, 0x231a36], tile: 2, upper: 0x2e184a, stock: [0xff4fd8, 0x3fe0ff, 0xffe14d, 0x7dff5a, 0xf7f2e6], body: 0x1b1420 },
  ink: { wall: 0x23232b, trim: 0xe0452f, awning: [0x1b1420, 0xe0452f], floor: [0xe9e4d8, 0x1b1420], tile: 1, upper: 0x1d1d24, stock: [0xe0452f, 0x1b1420, 0xf7f2e6, 0x2fb6ff, 0xf2bd2c], body: 0x34323c },
  handbags: { wall: 0x5a2a3c, trim: 0xc9a227, awning: [0xf7c6cf, 0xf7f2e6], floor: [0xf1e9da, 0xe6dcc8], tile: 3, upper: 0x4a2232, stock: [0xc9a227, 0x8e1f2e, 0xf7c6cf, 0x1b1420, 0xf7f2e6], body: 0x3a2a20 },
  // (RB12: the old game's station: pale walls, blue trim)
  police: { wall: 0x56607a, trim: 0x1f3f8a, awning: [0x1f3f8a, 0x1f3f8a], floor: [0xd9dde2, 0xc4cad2], tile: 2, upper: 0x4a546c, stock: [0x8a5a3c, 0xcfa468, 0xf7f2e6, 0x1f3f8a, 0xe0452f], body: 0x6f7682 },
  tickedoff: { wall: 0x3f2a48, trim: 0xc9a227, awning: [0x1b1420, 0xc9a227], floor: [0x8e1f2e, 0x7a1a28], tile: 2, upper: 0x35233d, stock: [0xc9a227, 0x1b1420, 0xf7f2e6, 0x8e1f2e], body: 0x3a2a20 },
};

const parts: Part[] = [];
const P = (shape: Part["shape"], x: number, y: number, z: number, w: number, h: number, d: number, color: number, o: Partial<Part> = {}): Part => ({ shape, x, y, z, w, h, d, mat: "white", color, wonk: 0, ...o });
/** a box given in a shop's plan coordinates (u, v = its near-left corner), standing on y0 */
/** (a fixture upstairs is dressed as one on the ground is, lifted to its floor) */
let lift = 0;
function pb(s: PlacedShop, u: number, v: number, w: number, d: number, y0: number, h: number, color: number, o: Partial<Part> = {}) {
  const [x, z] = toWorld(s, u + w / 2, v + d / 2);
  parts.push(P("box", x, lift + y0 + h / 2, z, w, h, d, color, lift ? { layer: "roof", ...o } : o));
}
const shade = (hex: number, k: number) => { const r = Math.min(255, Math.round(((hex >> 16) & 255) * k)), g = Math.min(255, Math.round(((hex >> 8) & 255) * k)), b = Math.min(255, Math.round((hex & 255) * k)); return (r << 16) | (g << 8) | b; };

function dressFixture(s: PlacedShop, f: Fixture, id: Identity, n: number) {
  const along = f.w >= f.d, len = along ? f.w : f.d, deep = along ? f.d : f.w;
  const rnd = (k: number) => hash3(f.u * 3.1 + k, f.v * 1.7, n, k);
  if (f.kind === "shelf" || f.kind === "rack" || f.kind === "case") {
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
  } else if (f.kind === "crate") {
    for (let i = 0; i < 3; i++) pb(s, f.u - 0.02, f.v + 0.1 + i * (f.d - 0.3) / 2, f.w + 0.04, 0.1, f.h * 0.2, f.h * 0.6, shade(0xcfa468, 0.78), { noInk: true });
  }
}

function dressShop(s: PlacedShop) {
  const p = s.plan, id = IDENTITY[p.id];
  // ---- the floor: tiles in two tones (a carpet for the posh shop is the same thing, bigger)
  const T = id.tile;
  for (let u = 0; u < p.W; u += T) for (let v = 0; v < p.D; v += T) {
    if ((Math.floor(u / T) + Math.floor(v / T)) % 2) continue;
    pb(s, u, v, Math.min(T, p.W - u), Math.min(T, p.D - v), 0.026, 0.01, id.floor[1], { flat: true });
  }
  p.fixtures.forEach((f, n) => { if (f.kind !== "wall" && f.kind !== "step" && !f.unseen) { lift = f.y ?? 0; dressFixture(s, f, id, n); lift = 0; } });
  for (const d of p.decor ?? []) pb(s, d.u, d.v, d.w, d.d, d.y < 0.2 ? d.y + 0.02 : d.y, d.h, // (a carpet or a painted line: lifted clear of the tiles)
    d.color, { noInk: !d.ink, glow: d.glow, flat: d.h < 0.02, ...(d.y >= WALL_H ? { layer: "roof" as const } : {}) });
  // ---- the shopfront: a display window either side of the door where the wall allows, a striped awning, a step
  const door = p.doors[0], zOut = -WALL_T - 0.03;
  const spans: [number, number][] = [[0.6, door.at - door.w / 2 - 0.5], [door.at + door.w / 2 + 0.5, p.W - 0.6]];
  for (const [a, b] of spans) {
    if (b - a < 1.6) continue;
    pb(s, a, zOut - 0.03, b - a, 0.06, 0.75, 1.75, 0xa9dcf2, { glow: true, noInk: true }); // the glass (lit at night)
    pb(s, a - 0.1, zOut - 0.06, b - a + 0.2, 0.1, 0.62, 0.13, id.trim); pb(s, a - 0.1, zOut - 0.06, b - a + 0.2, 0.1, 2.5, 0.13, id.trim);
    for (let m = a; m <= b + 0.01; m += (b - a) / Math.max(1, Math.round((b - a) / 2))) pb(s, m - 0.05, zOut - 0.06, 0.1, 0.1, 0.75, 1.75, id.trim);
    if (!p.civic) for (let i = 0, c = Math.floor((b - a) / 0.7); i < c; i++) pb(s, a + 0.2 + i * 0.7, zOut + 0.05, 0.36, 0.3, 0.75, 0.25 + hash3(i, a, 3) * 0.45, id.stock[i % id.stock.length], { noInk: true }); // things in the window
  }
  pb(s, door.at - door.w / 2 - 0.12, zOut - 0.06, 0.12, 0.12, 0, 2.3, id.trim); pb(s, door.at + door.w / 2, zOut - 0.06, 0.12, 0.12, 0, 2.3, id.trim);
  const aw = Math.min(p.W + 0.4, 9), a0 = Math.max(-0.2, Math.min(p.W - aw + 0.2, door.at - aw / 2)), stripes = Math.round(aw / 0.7);
  if (p.civic) { // a flat blue canopy over the doors, a blue lamp either side, two steps, and the corner glass of the chief's office upstairs
    pb(s, door.at - 3.2, zOut - 1.7, 6.4, 1.7, 2.7, 0.22, id.trim);
    for (const o of [-2.9, 2.9]) { pb(s, door.at + o - 0.08, zOut - 1.5, 0.16, 0.16, 0, 2.7, 0x34323c); pb(s, door.at + o - 0.22, zOut - 1.64, 0.44, 0.44, 2.05, 0.5, 0x3f8fff, { glow: true }); }
    pb(s, door.at - 2.4, zOut - 0.7, 4.8, 0.7, 0, 0.1, 0xb9b2a4); 
    if (!p.upper) { pb(s, p.W - 5.4, zOut - 0.08, 5.7, 0.1, WALL_H + 1.65, 1.75, 0xa9dcf2, { glow: true, layer: "roof" }); pb(s, p.W + WALL_T - 0.02, zOut, 0.1, 6.4, WALL_H + 1.65, 1.75, 0xa9dcf2, { glow: true, layer: "roof" });
      pb(s, p.W - 5.5, zOut - 0.12, 5.9, 0.14, WALL_H + 1.53, 0.12, id.trim, { layer: "roof" }); pb(s, p.W - 5.5, zOut - 0.12, 5.9, 0.14, WALL_H + 3.4, 0.12, id.trim, { layer: "roof" }); }
  }
  else for (let i = 0; i < stripes; i++) {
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

/** A building with an upper floor you can WALK on (RB12: the police station): the ground floor's ceiling with a hole
 *  for the stairs, a roof over the upstairs rooms, and the rest of the upper storey as a closed block. The upstairs
 *  walls, floor and furniture are in the plan (fixtures with a height), so they are solid and already drawn. */
function dressUpper(s: PlacedShop, id: Identity) {
  const p = s.plan, up = p.upper!, R = { layer: "roof" as const };
  const inRoom = (u: number, v: number) => [...up.rooms, up.well].some((r) => u > r.u && u < r.u + r.w && v > r.v && v < r.v + r.d);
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
if (MAP === "yard") dressStreet(); // (the city furnishes its own streets: sim/cityscene.ts)
export const DRESS_PARTS: Part[] = parts;
