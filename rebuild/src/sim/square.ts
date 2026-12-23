// RB28: TRASHINGTON CENTRAL SQUARE 2.0 (Blake's brief and picture: docs/rebuild/RB28-clock-tower.md). A compact town
// square: four equal fort plots round ONE building, the TNN CLOCK TOWER EXCHANGE, whose four sides are the four
// merchants. This file is the PLAN: sizes, places, what is solid. What it looks like is render/tower.ts.
// It takes the roundabout's place. In a browser it is ON for the city (?square=0 = the old roundabout); in node only
// with BFB_SQUARE=1, so the older tests go on testing what they were written for.
import type { Mat, Part } from "./parts.js";
type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> }; BFB_SQUARE?: unknown };
const g = globalThis as unknown as G;
export const SQUARE: boolean = typeof g.location?.search === "string"
  ? (() => { const q = new URLSearchParams(g.location!.search), city = q.get("map") === "city" || (!q.has("test") && !q.has("shot")); return city && q.get("square") !== "0"; })()
  : g.process?.env?.BFB_SQUARE === "1";

/**
 * Half sizes (m), x then z. The park is 58.4 x 54.4 (it was 70 x 62.8): the smallest that takes four Mayor's Mansions, each
 * 21 x 12.4 m with its lookout and steps, a 13.6 m way in at the north and south, and 6 m of clear ground right round the tower.
 */
export const SQ = { park: [29.2, 27.2] as const, road: 8, /** a kerbside parking lane beyond the traffic: what the smaller park gave back */ bay: 2.4, walk: 4, /** a fort's plot: how wide, how deep */ plotW: 22.4, plotD: 14.8, /** half the gap between two plots, the north and south ways in */ gap: 6.8, /** half the market strip across the middle */ band: 12.4 };
/** the outer edge of the tarmac (the parking lane too); and of the pavement beyond it, where buildings may start */
export const SQ_ROAD = [SQ.park[0] + SQ.road + SQ.bay, SQ.park[1] + SQ.road + SQ.bay] as const, SQ_OUT = [SQ_ROAD[0] + SQ.walk, SQ_ROAD[1] + SQ.walk] as const;
/** where a line out from the middle at this angle meets a rectangle: the roundabout's circles, squared off */
export function onRect(a: number, hx: number, hz: number): [number, number] { const c = Math.cos(a), s = Math.sin(a), k = Math.min(hx / Math.max(1e-9, Math.abs(c)), hz / Math.max(1e-9, Math.abs(s))); return [c * k, s * k]; }
/** the plot a fort stands in, as a box on the map */
export const plotBox = (f: { x: number; z: number }) => ({ x0: f.x < 0 ? -SQ.gap - SQ.plotW : SQ.gap, x1: f.x < 0 ? -SQ.gap : SQ.gap + SQ.plotW, z0: f.z < 0 ? -SQ.band - SQ.plotD : SQ.band, z1: f.z < 0 ? -SQ.band : SQ.band + SQ.plotD });
/** a fort's own middle: set so the biggest one (its lookout is on its right) sits centred in its plot, its front steps clear of the gate */
export const fortSpot = (sx: number, sz: number): [number, number] => [sx * (SQ.gap + SQ.plotW / 2) + sz * 1.45, sz * (SQ.band + 7.6)];
/** which corner each player's fort is in (Blake's picture): red north-west, blue north-east, yellow south-east, green south-west */
export const CORNER: [number, number][] = [[-1, 1], [1, 1], [1, -1], [-1, -1]];

// ------------------------------------------------------------------------------------------------ THE TOWER
/** The building's plan: a square with its corners cut off. `half`: from the middle to a counter's face; `cut`: how much comes off each
 *  corner; `core`: half the timber room in the middle; `screen` and `clock`: half widths of the two stages above; heights in metres. */
export const TOWER = { half: 6.3, cut: 2.6, core: 3.3, eave: 3.95, screen: 3.0, clock: 1.95, dial: 10.6, dialR: 1.5, top: 18, /** the counter's front edge, its width */ counter: 6.45, counterW: 4.6, /** the podium: how far out its middle is, and its three steps [radius, height] */ podium: 7.07, steps: [[2.7, 0.17], [2.25, 0.34], [1.8, 0.51]] as [number, number][] };
export type Trade = "sell" | "scrap" | "build" | "gear";
/** `n`: which way the counter faces (sim x, z). `word`: what the sign says. */
export interface Merchant { id: Trade; name: string; word: string; n: [number, number]; cloth: string; yaw: number }
export const MERCHANTS: Merchant[] = ([
  { id: "sell", name: "PENNY PINCHER", word: "SELL", n: [0, 1], cloth: "#7a3f9a" },
  { id: "scrap", name: "SCRAPPY STEVE", word: "SCRAP", n: [1, 0], cloth: "#1f6fb5" },
  { id: "build", name: "DODGY DAVE", word: "BUILD", n: [0, -1], cloth: "#c8351f" },
  { id: "gear", name: "BIG BACKPACK BARRY", word: "GEAR", n: [-1, 0], cloth: "#e07a1f" },
] as Omit<Merchant, "yaw">[]).map((m) => ({ ...m, yaw: Math.atan2(m.n[0], m.n[1]) }));
export const merchant = (id: Trade) => MERCHANTS.find((m) => m.id === id)!;
/** where you stand to use a merchant: against the counter, clear of the corner columns and of the next one's */
export const padOf = (m: Merchant) => ({ x: m.n[0] * (TOWER.counter + 1.45), z: m.n[1] * (TOWER.counter + 1.45), r: 2.3 });
/** where the merchant stands: behind the counter */
export const standOf = (m: Merchant) => ({ x: m.n[0] * 5.3, z: m.n[1] * 5.3, yaw: m.yaw });
/** no trap goes off this close to a counter, and none can be used to pen a shopper in (m from the counter's pad) */
export const CALM = 3.0;
export const atCounter = (x: number, z: number, r = CALM): boolean => SQUARE && MERCHANTS.some((m) => { const p = padOf(m); return (x - p.x) ** 2 + (z - p.z) ** 2 < r * r; });
/** the building's outline (sim x, z), `out` metres bigger all round */
export function octagon(out = 0): [number, number][] {
  const h = TOWER.half + out, c = TOWER.half - TOWER.cut + out * (Math.SQRT2 - 1); // (the cut corners move out by the same distance as the sides)
  return [[h, -c], [h, c], [c, h], [-c, h], [-h, c], [-h, -c], [-c, -h], [c, -h]];
}
/** the podium stands at the south-east corner, facing out between BUILD and SCRAP */
export const PODIUM = { x: Math.SQRT1_2 * TOWER.podium, z: -Math.SQRT1_2 * TOWER.podium, n: [Math.SQRT1_2, -Math.SQRT1_2] as [number, number] };

// ------------------------------------------------------------------------------------------------ FURNITURE
/** what stands about: placed here (so it is solid, and lights the ground), drawn as one instanced mesh a kind by render/tower.ts */
export type PropKind = "lamp" | "tree" | "bench" | "bin" | "bush" | "bed" | "planter";
export interface Prop { kind: PropKind; x: number; z: number; yaw: number; s: number }
/** the four little lawns, [x0, x1, z0, z1]: they fill the corners the paths leave, and frame the tower from each side */
export const LAWNS: [number, number, number, number][] = [[21.6, 28.4, 4.6, 11.4], [-28.4, -21.6, 4.6, 11.4], [21.6, 28.4, -11.4, -4.6], [-28.4, -21.6, -11.4, -4.6]];
export const PROPS: Prop[] = (() => {
  const out: Prop[] = [], put = (kind: PropKind, x: number, z: number, yaw = 0, s = 1) => out.push({ kind, x, z, yaw, s });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    put("lamp", sx * 9.6, sz * 11.2); put("lamp", sx * 21.0, sz * 4.0); put("lamp", sx * 5.9, sz * 26.2); // at the tower's corners; where the side paths start; at the north and south ways in
    put("tree", sx * 25.6, sz * 8.6, sx * sz * 0.7, 1); put("bush", sx * 22.8, sz * 10.4, 0.4, 0.9); put("bush", sx * 27.4, sz * 10.4, 1.9, 0.75); put("bed", sx * 23.2, sz * 5.6, 0, 1);
    put("planter", sx * 12.9, sz * 7.7, sx * 0.8); // (between the two ways a bandit runs from their gate: to one counter, and to the other)
    put("bench", sx * 24.8, sz * 3.9, sz > 0 ? Math.PI : 0); // backs to the lawns, facing the path
    put("bench", sx * 5.9, sz * 19.6, sx > 0 ? -Math.PI / 2 : Math.PI / 2); put("bin", sx * 5.9, sz * 22.2); put("bed", sx * 6.0, sz * 15.4, Math.PI / 2, 0.8);
  }
  // the pavement across the road: a tree and a lamp by turns along the kerb, so the square ends in a street and not in a blank
  const kx = 40.4, kz = 38.4; [-31, -23, -15.5, 15.5, 23, 31].forEach((t, i) => { for (const s of [-1, 1]) put((i + (s > 0 ? 1 : 0)) % 2 ? "lamp" : "tree", t, s * kz, t, 0.72 + ((i * 7) % 3) * 0.06); }); [-27, -19, 19, 27].forEach((t, i) => { for (const s of [-1, 1]) put((i + (s > 0 ? 1 : 0)) % 2 ? "tree" : "lamp", s * kx, t, t, 0.74); });
  return out.map((p) => (p.kind === "lamp" ? { ...p, s: 1 } : p));
})();
/** cars standing in the parking lane: decoration with a body (sim x, z, heading, colour, kind) */
export const PARKED: { x: number; z: number; yaw: number; colour: number; kind: number }[] = (() => {
  const out: { x: number; z: number; yaw: number; colour: number; kind: number }[] = [], lx = SQ_ROAD[0] - SQ.bay / 2, lz = SQ_ROAD[1] - SQ.bay / 2; let n = 0;
  for (const s of [-1, 1]) for (const t of [-26, -20.4, -13.6, 14.2, 20, 26.2]) { n++; if (n % 5 === 0) continue; out.push({ x: t, z: s * lz, yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2, colour: (n * 7) % 6, kind: [0, 2, 3, 0][n % 4] }); }
  for (const s of [-1, 1]) for (const t of [-24, -17.6, 13.8, 19.8]) { n++; if (n % 5 === 0) continue; out.push({ x: s * lx, z: t, yaw: s > 0 ? 0 : Math.PI, colour: (n * 5) % 6, kind: [2, 0, 0, 3][n % 4] }); }
  return out;
})();

interface Kit { P: (shape: Part["shape"], x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat, o?: Partial<Part>) => Part; add: (...p: Part[]) => void; prism: (poly: [number, number][], y: number, h: number, mat: Mat, o?: Partial<Part>) => Part; RD: number; pools: { x: number; z: number; r: number }[] }
const TERRACOTTA = 0xb4573c, GREY = 0x9a938f;

/** the ground inside the pavements: the road and its parking lane, the park, the paths, the lawns, the plots */
export function squareGround({ P, add, RD }: Kit) {
  const [px, pz] = SQ.park, [rx, rz] = SQ_ROAD, flat = { flat: true, wonk: 0 }, wide = SQ.road + SQ.bay;
  for (const s of [-1, 1]) {
    add(P("box", 0, RD - 0.05, s * (pz + wide / 2), rx * 2, 0.1, wide, "road", flat), P("box", s * (px + wide / 2), RD - 0.05, 0, wide, 0.1, pz * 2, "road", flat));
    add(P("box", 0, (RD + 0.05) / 2, s * (pz - 0.16), px * 2, 0.05 - RD, 0.32, "kerb", { wonk: 0, color: 0xa9a19c }), P("box", s * (px - 0.16), (RD + 0.05) / 2, 0, 0.32, 0.05 - RD, pz * 2, "kerb", { wonk: 0, color: 0xa9a19c }));
    for (const e of [-1, 1]) { // the outer kerb, open where the avenues come in; the lane line; the parking lane's bays
      const lx = rx - 4, lz = rz - 4; add(P("box", e * (4 + lx / 2), (RD + 0.02) / 2, s * (rz + 0.14), lx, 0.02 - RD, 0.28, "kerb", { wonk: 0 }), P("box", s * (rx + 0.14), (RD + 0.02) / 2, e * (4 + lz / 2), 0.28, 0.02 - RD, lz, "kerb", { wonk: 0 }));
      for (let t = 9; t < px; t += 6) add(P("box", e * t, RD + 0.006, s * (pz + SQ.road / 2), 2.4, 0.01, 0.16, "gold", flat));
      for (let t = 9; t < pz; t += 6) add(P("box", s * (px + SQ.road / 2), RD + 0.006, e * t, 0.16, 0.01, 2.4, "gold", flat));
      for (let t = 11; t < px + 1; t += 5.8) add(P("box", e * t, RD + 0.006, s * (pz + SQ.road + SQ.bay / 2), 0.12, 0.01, SQ.bay, "white", flat));
      for (let t = 11; t < pz + 1; t += 5.8) add(P("box", s * (px + SQ.road + SQ.bay / 2), RD + 0.006, e * t, SQ.bay, 0.01, 0.12, "white", flat));
    }
    for (let k = 0; k < 10; k++) { add(P("box", s * (px + 0.8 + k * 1.02), RD + 0.008, 0, 0.55, 0.01, 6, "white", flat), P("box", 0, RD + 0.008, s * (pz + 0.8 + k * 1.02), 6, 0.01, 0.55, "white", flat)); }
  }
  // brick underfoot (the shader lays the bricks); grey stone paths from each way in and right round the tower; a stone edge to each path
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) add(P("box", -px + (i + 0.5) * px / 2, -0.05, -pz + (j + 0.5) * pz / 2, px / 2, 0.1, pz / 2, "paver", { ...flat, hue: TERRACOTTA }));
  const T = TOWER.half + 0.7, path = (x: number, z: number, w: number, d: number) => add(P("box", x, 0.012, z, w, 0.012, d, "paving", { ...flat, hue: GREY }));
  for (const s of [-1, 1]) {
    path(0, s * (T + pz) / 2, 3.4, pz - T); path(s * (T + px) / 2, 0, px - T, 3.4);
    for (const e of [-1, 1]) add(P("box", e * 1.78, 0.02, s * (T + pz) / 2, 0.16, 0.02, pz - T, "kerb", { ...flat, color: 0x6f6866 }), P("box", s * (T + px) / 2, 0.02, e * 1.78, px - T, 0.02, 0.16, "kerb", { ...flat, color: 0x6f6866 }));
  }
  for (const [sx, sz] of CORNER) { // a grey path from each fort's gate to the paving round the tower
    const [fx] = fortSpot(sx, sz), z0 = SQ.band, z1 = 1.7; path(fx, sz * (z0 + z1) / 2, 2.6, z0 - z1);
    const b = plotBox({ x: sx, z: sz }), mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2;
    add(P("box", mx, 0.03, mz, SQ.plotW, 0.06, SQ.plotD, "grass", flat), P("box", fx, 0.068, sz * (SQ.band + 1.7), 3.0, 0.02, 3.4, "dirt", flat)); // (a grassy plot, worn bare inside the gate)
    for (const e of [-1, 1]) { add(P("box", mx, 0.06, mz + e * (SQ.plotD / 2 - 0.12), SQ.plotW, 0.12, 0.24, "kerb", { wonk: 0, color: 0xa9a19c, noInk: true }), P("box", mx + e * (SQ.plotW / 2 - 0.12), 0.06, mz, 0.24, 0.12, SQ.plotD, "kerb", { wonk: 0, color: 0xa9a19c, noInk: true })); }
  }
  for (const [x0, x1, z0, z1] of LAWNS) { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; add(P("box", mx, 0.03, mz, w, 0.06, d, "grass", flat)); for (const e of [-1, 1]) add(P("box", mx, 0.06, mz + e * d / 2, w + 0.24, 0.12, 0.24, "kerb", { wonk: 0, color: 0xa9a19c }), P("box", mx + e * w / 2, 0.06, mz, 0.24, 0.12, d, "kerb", { wonk: 0, color: 0xa9a19c })); }
  // covers, a drain at each path's edge, a mended patch or two
  for (const [x, z] of [[-3.4, 14.6], [12.6, 2.8], [4.2, -17.8], [-14.2, -2.9]]) add(P("cyl", x, 0.014, z, 0.9, 0.02, 0.9, "metal", { flat: true, wonk: 0, color: 0x4b474f }), P("cyl", x, 0.02, z, 0.66, 0.02, 0.66, "metal", { flat: true, wonk: 0, color: 0x6a6570 }));
  for (const [x, z, a] of [[2.3, 24.6, 0], [-2.3, -24.6, 0], [26.6, -2.3, 1], [-26.6, 2.3, 1]]) { add(P("box", x, 0.02, z, a ? 1.0 : 0.42, 0.02, a ? 0.42 : 1.0, "metal", { flat: true, wonk: 0, color: 0x37333b })); for (let k = -2; k <= 2; k++) add(P("box", x + (a ? k * 0.18 : 0), 0.028, z + (a ? 0 : k * 0.18), a ? 0.06 : 0.36, 0.02, a ? 0.36 : 0.06, "metal", { flat: true, wonk: 0, color: 0x8a8590 })); }
  for (const [x, z, w, d] of [[-10.4, 9.6, 1.9, 1.3], [16.8, -9.6, 1.4, 2.1], [4.9, 20.6, 1.2, 1.7]]) add(P("box", x, 0.014, z, w, 0.012, d, "paver", { ...flat, hue: 0x8e4636 }));
}

/** what is SOLID (hidden: render/tower.ts draws it), and the pools of lamplight */
export function squareStands({ P, add, prism, pools }: Kit) {
  const hard = { solid: true, hidden: true, wonk: 0 };
  // the exchange: one body from the plinth to the eaves (a thing thrown at a counter bounces back: nothing can be lost behind it, and nobody can climb in with the merchants)
  add(prism(octagon(0.12), 0, TOWER.eave, "metal", hard)); add(P("box", 0, 8.5, 0, TOWER.screen * 2, 9.0, TOWER.screen * 2, "metal", hard));
  const ring = (r: number): [number, number][] => { const a0 = Math.atan2(PODIUM.n[1], PODIUM.n[0]); return Array.from({ length: 13 }, (_, i) => [PODIUM.x + Math.cos(a0 - Math.PI / 2 + (i / 12) * Math.PI) * r, PODIUM.z + Math.sin(a0 - Math.PI / 2 + (i / 12) * Math.PI) * r] as [number, number]); };
  for (const [r, h] of TOWER.steps) add(prism(ring(r), 0, h, "stone", hard));
  { const x = PODIUM.x + PODIUM.n[0] * 0.95, z = PODIUM.z + PODIUM.n[1] * 0.95, c: [number, number][] = [[-0.45, -0.3], [0.45, -0.3], [0.45, 0.3], [-0.45, 0.3]]; add(prism(c.map(([u, v]) => [x + -PODIUM.n[1] * u + PODIUM.n[0] * v, z + PODIUM.n[0] * u + PODIUM.n[1] * v] as [number, number]), 0.51, 1.15, "wood", hard)); }
  for (const p of PROPS) {
    const side = Math.abs(Math.sin(p.yaw)) > 0.7;
    if (p.kind === "lamp") { add(P("cyl", p.x, 1.8, p.z, 0.3, 3.6, 0.3, "metal", hard)); pools.push({ x: p.x, z: p.z, r: 5 }); }
    else if (p.kind === "tree") add(P("cyl", p.x, 1.3, p.z, 0.55 * p.s, 2.6, 0.55 * p.s, "trunk", hard));
    else if (p.kind === "planter") add(P("cyl", p.x, 0.24, p.z, 2.6, 0.48, 2.6, "stone", hard), P("cyl", p.x, 0.62, p.z, 1.7, 1.24, 1.7, "stone", hard));
    else if (p.kind === "bench") add(P("box", p.x, 0.24, p.z, side ? 0.62 : 2.0, 0.48, side ? 2.0 : 0.62, "wood", hard));
    else if (p.kind === "bin") add(P("cyl", p.x, 0.5, p.z, 0.6, 1.0, 0.6, "metal", hard));
  }
  for (const m of MERCHANTS) pools.push({ x: m.n[0] * 7.6, z: m.n[1] * 7.6, r: 3.6 });
  pools.push({ x: PODIUM.x + PODIUM.n[0] * 1.6, z: PODIUM.z + PODIUM.n[1] * 1.6, r: 3 });
  for (const c of PARKED) { const side = Math.abs(Math.sin(c.yaw)) > 0.7; add(P("box", c.x, 0.65, c.z, side ? 4.2 : 1.9, 1.3, side ? 1.9 : 4.2, "metal", hard)); }
}
