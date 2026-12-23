// RB27.0: TRASHINGTON CENTRAL SQUARE, the walkable GREY-BOX (Blake's Concept B; brief and answers in
// docs/rebuild/RB27-central-square.md). Only the plan: true sizes, plain shapes, the tower and the eight rooftop
// silhouettes. It is SWITCHED ON by ?square=1 (BFB_SQUARE=1 in node; window.BFB_SQUARE in a packed preview page) and
// takes the roundabout's place; without it the city is exactly as it was.
import type { Mat, Part } from "./parts.js";
type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> }; BFB_SQUARE?: unknown };
const g = globalThis as unknown as G;
export const SQUARE: boolean = typeof g.location?.search === "string" ? !!g.BFB_SQUARE || new URLSearchParams(g.location.search).get("square") === "1" : g.process?.env?.BFB_SQUARE === "1";

/** half sizes (m), x then z: the park; the road round it; the pavement beyond that, where the buildings start (RIVET HARDWARE's wall is at z = -42.4) */
export const SQ = { park: [35, 31.4] as const, road: 8, walk: 3, /** a fort's plot: how wide, how deep */ plotW: 24, plotD: 16.4, /** half the gap between two plots, the north and south ways in */ gap: 11, /** half the market strip across the middle */ band: 15 };
export const SQ_ROAD = [SQ.park[0] + SQ.road, SQ.park[1] + SQ.road] as const, SQ_OUT = [SQ_ROAD[0] + SQ.walk, SQ_ROAD[1] + SQ.walk] as const;
/** where a line out from the middle at this angle meets a rectangle: the roundabout's circles, squared off */
export function onRect(a: number, hx: number, hz: number): [number, number] { const c = Math.cos(a), s = Math.sin(a), k = Math.min(hx / Math.max(1e-9, Math.abs(c)), hz / Math.max(1e-9, Math.abs(s))); return [c * k, s * k]; }
/** the plot a fort stands in, as a box on the map */
export const plotBox = (f: { x: number; z: number }) => ({ x0: f.x < 0 ? -SQ.gap - SQ.plotW : SQ.gap, x1: f.x < 0 ? -SQ.gap : SQ.gap + SQ.plotW, z0: f.z < 0 ? -SQ.band - SQ.plotD : SQ.band, z1: f.z < 0 ? -SQ.band : SQ.band + SQ.plotD });
/** a fort's own middle: set so the biggest one (its lookout is on its right) sits centred in its plot */
export const fortSpot = (sx: number, sz: number): [number, number] => [sx * (SQ.gap + SQ.plotW / 2) + sz * 1.45, sz * (SQ.band + 8.1)];

export type Trade = "sell" | "scrap" | "build" | "gear" | "gadgets" | "tricks" | "treasure" | "council";
export interface Merchant { id: Trade; name: string; what: string; x: number; z: number; cloth: string; stripe: string }
/** the four everyone needs most stand nearest the middle, so no fort is far from any of them */
export const MERCHANTS: Merchant[] = [
  { id: "sell", name: "PENNY PINCHER", what: "SELLS YOUR LOOT", x: -15.5, z: 8.5, cloth: "#7a3f9a", stripe: "#f3e6c8" },
  { id: "build", name: "DODGY DAVE", what: "FORT BUILDING", x: 15.5, z: 8.5, cloth: "#c8351f", stripe: "#f3e6c8" },
  { id: "gear", name: "BIG BACKPACK BARRY", what: "CARRYING GEAR", x: 15.5, z: -8.5, cloth: "#e0a21a", stripe: "#f3e6c8" },
  { id: "scrap", name: "SCRAPPY STEVE", what: "SCRAPS IT FOR PARTS", x: -15.5, z: -8.5, cloth: "#1f6fb5", stripe: "#f3e6c8" },
  { id: "treasure", name: "INDIANA BONES", what: "RARE TREASURE", x: -29, z: 8.5, cloth: "#1f8a8a", stripe: "#f3e6c8" },
  { id: "council", name: "MAYOR MCMONEY", what: "COUNCIL JOBS", x: 29, z: 8.5, cloth: "#24408a", stripe: "#e5483a" },
  { id: "tricks", name: "SHIFTY PETE", what: "PRANKS AND TRAPS", x: 29, z: -8.5, cloth: "#d0508a", stripe: "#f3e6c8" },
  { id: "gadgets", name: "PROFESSOR BONKERS", what: "INVENTIONS", x: -29, z: -8.5, cloth: "#2f8f5a", stripe: "#f3e6c8" },
];
/** which way a merchant's counter faces along z: into the strip */
export const facing = (m: { z: number }) => -Math.sign(m.z);
/** where you stand to use a merchant */
export const padOf = (m: Merchant) => ({ x: m.x, z: m.z + facing(m) * 3.1, r: 2.0 });
export const merchant = (id: Trade) => MERCHANTS.find((m) => m.id === id)!;

interface Kit { P: (shape: Part["shape"], x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat, o?: Partial<Part>) => Part; add: (...p: Part[]) => void; prism: (poly: [number, number][], y: number, h: number, mat: Mat, o?: Partial<Part>) => Part; sign: (x: number, y: number, z: number, w: number, h: number, yaw: number, text: string, board: string, ink: string, o?: Partial<Part>) => void; lamp: (x: number, z: number) => void; tree: (x: number, z: number, s: number) => void; RD: number }
const hex = (c: string) => parseInt(c.slice(1), 16);
const GREEN = 0x1f4a3a, GOLD = 0xd9a72c, BRICK = 0xb5613f, CARD = 0xc79a62;

/** the ground inside the pavements: the road, the park, the paths, the plots */
export function squareGround({ P, add, RD }: Kit) {
  const [px, pz] = SQ.park, [rx, rz] = SQ_ROAD, flat = { flat: true, wonk: 0 };
  for (const s of [-1, 1]) {
    add(P("box", 0, RD - 0.05, s * (pz + SQ.road / 2), rx * 2, 0.1, SQ.road, "road", flat), P("box", s * (px + SQ.road / 2), RD - 0.05, 0, SQ.road, 0.1, pz * 2, "road", flat));
    add(P("box", 0, (RD + 0.03) / 2, s * (pz - 0.14), px * 2, 0.03 - RD, 0.28, "kerb", { wonk: 0 }), P("box", s * (px - 0.14), (RD + 0.03) / 2, 0, 0.28, 0.03 - RD, pz * 2, "kerb", { wonk: 0 }));
    for (const e of [-1, 1]) { // the outer kerb, open where the avenues come in; and the lane line
      const lx = rx - 4, lz = rz - 4; add(P("box", e * (4 + lx / 2), (RD + 0.02) / 2, s * (rz + 0.14), lx, 0.02 - RD, 0.28, "kerb", { wonk: 0 }), P("box", s * (rx + 0.14), (RD + 0.02) / 2, e * (4 + lz / 2), 0.28, 0.02 - RD, lz, "kerb", { wonk: 0 }));
      for (let t = 7; t < px; t += 6) add(P("box", e * t, RD + 0.006, s * (pz + SQ.road / 2), 2.4, 0.01, 0.16, "gold", flat));
      for (let t = 7; t < pz; t += 6) add(P("box", s * (px + SQ.road / 2), RD + 0.006, e * t, 0.16, 0.01, 2.4, "gold", flat));
    }
    for (let k = 0; k < 7; k++) { add(P("box", s * (px + 0.8 + k * 1.05), RD + 0.008, 0, 0.55, 0.01, 6, "white", flat), P("box", 0, RD + 0.008, s * (pz + 0.8 + k * 1.05), 6, 0.01, 0.55, "white", flat)); }
  }
  // terracotta underfoot, a paler cobbled cross through the middle, grass and dirt only where the forts are
  for (let x = -px; x < px; x += 17.5) for (let z = -pz; z < pz; z += 15.7) add(P("box", x + 8.75, -0.05, z + 7.85, 17.5, 0.1, 15.7, "paving", { ...flat, hue: BRICK } as Partial<Part>));
  add(P("box", 0, 0.012, 0, px * 2, 0.012, 7, "paving", { ...flat, tint: 0.86 }), P("box", 0, 0.013, 0, 7, 0.012, pz * 2, "paving", { ...flat, tint: 0.86 }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const b = plotBox({ x: sx, z: sz }); add(P("box", (b.x0 + b.x1) / 2, 0.02, (b.z0 + b.z1) / 2, SQ.plotW, 0.03, SQ.plotD, "grass", flat), P("box", (b.x0 + b.x1) / 2, 0.035, (b.z0 + b.z1) / 2, SQ.plotW - 1.6, 0.03, SQ.plotD - 1.6, "dirt", flat)); }
}

/** everything standing: eight pavilions, the tower and its stage, the four ways in, lamps, trees and benches */
export function squareStands(k: Kit) {
  const { P, add, prism, sign } = k, c = (color: number, o: Partial<Part> = {}): Partial<Part> => ({ color, wonk: 0, ...o });
  const ngon = (x: number, z: number, r: number, n = 12): [number, number][] => Array.from({ length: n }, (_, i) => [x + Math.cos(((i + 0.5) / n) * Math.PI * 2) * r, z + Math.sin(((i + 0.5) / n) * Math.PI * 2) * r]);
  for (const m of MERCHANTS) {
    const f = facing(m), B = (dx: number, y: number, dz: number, w: number, h: number, d: number, color: number, o: Partial<Part> = {}) => add(P("box", m.x + dx * f, y, m.z + dz * f, w, h, d, "wood", c(color, o)));
    const top = 3.3;
    B(0, 0.55, 0.95, 4.2, 1.1, 0.8, hex(m.cloth), { solid: true }); B(0, 1.14, 0.95, 4.5, 0.1, 1.05, GOLD); // the counter
    B(0, 1.5, -1.45, 4.4, 3.0, 0.25, GREEN, { solid: true }); for (const s of [-1, 1]) { B(s * 2.1, 1.5, -0.2, 0.22, 3.0, 2.4, GREEN, { solid: true }); add(P("cyl", m.x + s * 2.2, 1.6, m.z + 1.35 * f, 0.26, 3.2, 0.26, "metal", c(GREEN, { solid: true }))); }
    for (let i = 0; i < 6; i++) B(-2.1 + i * 0.84, top - 0.1, 0.15, 0.84, 0.16, 3.7, hex(i % 2 ? m.stripe : m.cloth), { bold: true });
    sign(m.x, 2.72, m.z + 1.6 * f, 4.3, 0.62, f > 0 ? 0 : Math.PI, m.name, m.cloth, "#fff3d6", { glow: true }); sign(m.x, 2.2, m.z + 1.5 * f, 3.0, 0.34, f > 0 ? 0 : Math.PI, m.what, "#1b1420", "#ffcf3a", { glow: true });
    sign(m.x, 2.0, m.z - 1.62 * f, 4.0, 0.8, f > 0 ? Math.PI : 0, m.name, m.cloth, "#fff3d6", { glow: true }); sign(m.x, 1.35, m.z - 1.62 * f, 3.0, 0.34, f > 0 ? Math.PI : 0, m.what, "#1b1420", "#ffcf3a", { glow: true }); // (and on its back: that is the side you see first, coming out of your fort)
    roofThing(k, m, top);
    const pad = padOf(m); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; add(P("box", pad.x + Math.cos(a) * pad.r, 0.035, pad.z + Math.sin(a) * pad.r, 0.7, 0.012, 0.16, "tape", { ry: -a + Math.PI / 2, flat: true, wonk: 0 })); }
  }
  // ---- THE TNN TOWER: a round stage you walk up on to, four screens, four clock faces, a dome
  add(prism(ngon(0, 0, 7.2, 24), 0, 0.3, "stone", c(0x8a7f86, { solid: true })), prism(ngon(0, 0, 6.6, 24), 0.3, 0.3, "stone", c(0xa2979c, { solid: true })));
  add(P("box", 0, 3.0, 0, 5.2, 5.0, 5.2, "metal", c(GREEN, { solid: true, bold: true })), P("box", 0, 1.1, 0, 5.8, 1.1, 5.8, "brick", { hue: 0x8a3f2e, wonk: 0, solid: true } as Partial<Part>), P("box", 0, 5.65, 0, 6.0, 0.4, 6.0, "gold", c(GOLD, { bold: true })));
  add(P("box", 0, 9.2, 0, 3.6, 6.8, 3.6, "metal", c(GREEN, { bold: true })), P("box", 0, 12.7, 0, 5.6, 0.4, 5.6, "gold", c(GOLD)), P("box", 0, 15.0, 0, 5.0, 4.4, 5.0, "metal", c(GREEN, { bold: true })), P("box", 0, 17.35, 0, 5.8, 0.4, 5.8, "gold", c(GOLD)));
  add(P("cone", 0, 19.3, 0, 6.2, 3.6, 6.2, "metal", c(GREEN, { bold: true })), P("ball", 0, 21.5, 0, 1.0, 1.0, 1.0, "gold", c(GOLD)), P("cyl", 0, 22.6, 0, 0.14, 2.0, 0.14, "gold", c(GOLD)));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2, nx = Math.round(Math.sin(a)), nz = Math.round(Math.cos(a)), face = (r: number, u: number): [number, number] => [nx * r + nz * u, nz * r - nx * u];
    { const [x, z] = face(2.68, 0); sign(x, 3.7, z, 4.3, 2.5, a, "TNN", "#1f3fb5", "#ffd02e", { glow: true }); }
    { const [x, z] = face(2.56, 0); add(P("box", x, 15.0, z, nx ? 0.12 : 4.0, 4.0, nx ? 4.0 : 0.12, "white", c(0xf5efdd, { glow: true }))); } // (a square stand-in for each round face)
    for (let h = 0; h < 12; h++) { const t = (h / 12) * Math.PI * 2, [x, z] = face(2.66, Math.sin(t) * 1.62); add(P("box", x, 15 + Math.cos(t) * 1.62, z, nx ? 0.06 : 0.22, 0.22, nx ? 0.22 : 0.06, "black", c(h % 3 ? 0x6b5a4a : 0x1b1420, { noInk: true }))); }
    for (const [len, t] of [[1.5, 0.9], [0.9, 3.6]] as const) for (let q = 0; q < 6; q++) { const r = (len * (q + 0.5)) / 6, [x, z] = face(2.68, Math.sin(t) * r); add(P("box", x, 15 + Math.cos(t) * r, z, nx ? 0.06 : 0.24, 0.24, nx ? 0.24 : 0.06, "black", c(0xc8351f, { noInk: true }))); }
  }
  // the speaking stand, on the south side of the stage
  add(P("box", 0, 1.2, -5.0, 1.3, 1.2, 0.7, "wood", c(0x7a4a26, { solid: true })), P("cyl", 0, 2.05, -5.0, 0.05, 0.5, 0.05, "metal", { wonk: 0 }), P("ball", 0, 2.35, -5.0, 0.18, 0.18, 0.18, "black", { wonk: 0 }));
  // ---- the four ways in: an iron arch over each, with shallow scenery stalls either side of the north and south ones
  const [px, pz] = SQ.park;
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) { add(P("box", e * 5.2, 2.6, s * (pz - 0.7), 0.5, 5.2, 0.5, "metal", c(GREEN, { solid: true })), P("box", s * (px - 0.7), 2.6, e * 5.2, 0.5, 5.2, 0.5, "metal", c(GREEN, { solid: true }))); 
      add(P("box", e * 8.2, 1.3, s * (pz - 1.0), 4.6, 2.6, 1.2, "brick", { hue: 0x8a3f2e, wonk: 0, solid: true } as Partial<Part>), P("box", e * 8.2, 2.7, s * (pz - 1.4), 5.0, 0.14, 2.2, "canvasWhite", c(CARD))); }
    add(P("box", 0, 5.4, s * (pz - 0.7), 11.6, 0.7, 0.6, "metal", c(GREEN, { bold: true })), P("box", s * (px - 0.7), 5.4, 0, 0.6, 0.7, 11.6, "metal", c(GREEN, { bold: true })));
    sign(0, 6.1, s * (pz - 0.7) + s * 0.34, 8, 0.8, s > 0 ? 0 : Math.PI, "CENTRAL SQUARE", "#1f4a3a", "#ffcf3a"); sign(s * (px - 0.7) + s * 0.34, 6.1, 0, 8, 0.8, s > 0 ? Math.PI / 2 : -Math.PI / 2, "CENTRAL SQUARE", "#1f4a3a", "#ffcf3a");
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.lamp(sx * 9.6, sz * 13.6); k.lamp(sx * 22.2, sz * 13.4 - sz * 7.6); k.lamp(sx * 33.6, sz * 12.6); k.lamp(sx * 9.4, sz * 24); k.lamp(sx * 9.4, sz * 5.6);
    k.tree(sx * 9.0, sz * 18.6, 0.62); k.tree(sx * 33.4, sz * 5.2, 0.5);
    add(P("box", sx * 6.2, 0.3, sz * 21.5, 0.6, 0.6, 1.9, "wood", c(0x7a4a26, { solid: true })), P("box", sx * 6.2, 0.5, sz * 24.4, 0.7, 1.0, 0.7, "metal", c(GREEN, { solid: true })));
  }
}

/** the enormous thing on each roof, as plain shapes: the test is whether you know it from across the square */
function roofThing({ P, add }: Kit, m: Merchant, y: number) {
  const f = facing(m), c = (color: number, o: Partial<Part> = {}): Partial<Part> => ({ color, wonk: 0, bold: true, ...o });
  const B = (dx: number, dy: number, dz: number, w: number, h: number, d: number, color: number, o: Partial<Part> = {}) => add(P("box", m.x + dx * f, y + dy, m.z + dz * f, w, h, d, "metal", c(color, o)));
  const R = (shape: "ball" | "cyl" | "cone", dx: number, dy: number, dz: number, w: number, h: number, d: number, color: number, o: Partial<Part> = {}) => add(P(shape, m.x + dx * f, y + dy, m.z + dz * f, w, h, d, "metal", c(color, o)));
  if (m.id === "sell") { B(0, 0.7, 0, 2.7, 1.3, 2.0, 0xe0b030); B(0, 1.7, -0.4, 2.3, 0.9, 1.0, 0xc8941f); B(0, 2.6, -0.45, 1.6, 0.9, 0.3, 0xf5efdd); for (let i = 0; i < 9; i++) R("ball", -0.8 + (i % 3) * 0.8, 1.42, 0.2 + Math.floor(i / 3) * 0.35, 0.36, 0.26, 0.3, 0xf5efdd, { bold: false }); }
  if (m.id === "scrap") { B(0, 0.6, 0, 2.6, 1.1, 1.8, 0x7f8794); B(0, 1.9, 0, 3.0, 0.5, 2.3, 0x5b626e); B(0, 2.35, 0, 3.4, 0.5, 2.7, 0xf2c230); for (let i = 0; i < 6; i++) B(-1.1 + i * 0.44, 1.45, 0.5, 0.24, 0.7, 0.24, 0xdfe5ee, { bold: false }); R("cyl", 1.8, 0.8, 0, 0.9, 0.9, 0.9, 0x444a55); }
  if (m.id === "build") { B(0.5, 0.75, 0, 3.2, 0.5, 0.5, 0xc8351f, { rz: 0.12 * f }); B(-1.3, 0.95, 0, 0.9, 1.7, 0.9, 0xaab2bd, { rz: 0.12 * f }); B(-1.5, 1.95, 0, 0.6, 0.6, 0.5, 0x8d95a0, { rz: 0.5 * f }); } // (lying low: standing up, it hid the clock from two of the four gates)
  if (m.id === "gear") { B(0, 1.25, 0, 2.3, 2.3, 1.5, 0x4f7a3a); R("cyl", 0, 2.75, 0, 0.9, 2.6, 0.9, 0xc8351f, { rz: Math.PI / 2 }); B(0, 0.8, 0.95, 1.6, 1.0, 0.5, 0x3f6430); for (const s of [-1, 1]) B(s * 1.4, 0.8, 0, 0.6, 1.2, 1.0, 0x3f6430); }
  if (m.id === "gadgets") { B(0, 0.35, 0, 2.4, 0.7, 1.8, 0x5b626e); for (let i = 0; i < 4; i++) R("cyl", 0, 0.95 + i * 0.42, 0, 1.3 - i * 0.12, 0.3, 1.3 - i * 0.12, i % 2 ? 0xc8351f : 0xe07a3a); R("ball", 0, 3.0, 0, 1.3, 0.8, 1.3, 0xd9dfe8); for (const s of [-1, 1]) { R("cyl", s * 1.1, 1.2, 0, 0.14, 1.2, 0.14, 0xd9a72c); R("ball", s * 1.1, 2.0, 0, 0.6, 0.6, 0.6, 0xd9a72c); } B(0.7, 3.3, 0, 1.0, 0.1, 0.1, 0xb58cff, { rz: 0.6, bold: false, glow: true }); B(-0.7, 3.4, 0, 1.0, 0.1, 0.1, 0xb58cff, { rz: -0.5, bold: false, glow: true }); }
  if (m.id === "tricks") { R("cone", 0, 1.9, 0, 0.9, 2.6, 0.9, 0xffd83a); R("ball", 0, 3.2, 0, 0.35, 0.5, 0.35, 0x6b4a1a); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; add(P("box", m.x + Math.cos(a) * 1.1, y + 0.6, m.z + Math.sin(a) * 1.1, 2.0, 0.28, 0.75, "metal", c(0xffd83a, { ry: -a, rz: -0.45 }))); } }
  if (m.id === "treasure") { B(0, 0.75, 0, 3.0, 1.4, 1.9, 0x7a4a26); R("cyl", 0, 1.5, 0, 1.9, 3.0, 1.9, 0x8f5a2e, { rz: Math.PI / 2 }); for (const s of [-1, 0, 1]) B(s * 1.3, 1.3, 0, 0.26, 2.3, 2.05, 0xd9a72c); B(0, 1.3, 1.05, 0.6, 0.7, 0.2, 0xffcf3a); }
  if (m.id === "council") { R("cone", 0, 1.9, 0.3, 2.3, 2.8, 2.3, 0xf5efdd, { rx: (-Math.PI / 2) * f }); R("cyl", 0, 1.9, 1.75, 2.5, 0.22, 2.5, 0xe5483a, { rx: Math.PI / 2 }); R("cyl", 0, 1.9, -1.0, 0.9, 0.9, 0.9, 0x24408a, { rx: Math.PI / 2 }); B(0, 0.7, -0.4, 0.5, 1.3, 0.5, 0xc8351f); }
}
