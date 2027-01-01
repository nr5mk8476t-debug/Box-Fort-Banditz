// RB29: TRASHINGTON'S ARCHITECTURE. Blake: "take the architectural language of the town centre and extend it throughout the entire city": a borough built
// in the 1890s, worn, patched and mended ever since. ONE kit for all three kinds of street; what changes is the stone, the ironwork, the paint and the upkeep.
//
// The rule that keeps it cheap: whatever changes a building's OUTLINE is real (cornices, chimneys, bays, balconies, awnings, columns); whatever you would only
// ever see face on is a picture off the architect's sheet (render/archiart.ts): 2 triangles a window with its arch, sill and shadow. Nothing here is solid.
//
// It is a SAMPLE until Blake has seen it: only the buildings `RESTYLED` picks, and only with `?arch=1` (`?arch=all` dresses the whole city: for measuring).
import { P, signPart, type Part } from "./parts.js";
import type { Pt, Tier } from "./city.js";
import type { Side } from "./facade.js";

type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
const g = globalThis as unknown as G;
/** "all" = every ordinary building (what everybody gets: Blake approved the look); "1" = only the first sample streets; "" or "0" = the city as it was before */
const asked = typeof g.location?.search === "string" ? new URLSearchParams(g.location.search).get("arch") : g.process?.env?.BFB_ARCH;
export const ARCH: string = asked === "0" ? "" : asked ?? "all";
/** the sample: the south avenue from Central Square to the posh end, with the ring streets either side of its two junctions */
export const SAMPLE = { x: 66, z0: -160, z1: -41 };
export const RESTYLED = (x: number, z: number): boolean => ARCH === "all" || (ARCH === "1" && ((Math.abs(x) < SAMPLE.x && z > SAMPLE.z0 && z < SAMPLE.z1) || (x > 79 && x < 120 && z > -121 && z < -79))); // (and the block round the nearest back alley)

/** no more a bungalow beside a tower: each kind of street keeps to a range of heights (Blake: "avoid abrupt transitions") */
export const floorsFor = (cls: Tier, f: number): number => cls === "low" ? Math.max(2, Math.min(4, f)) : cls === "mid" ? Math.max(3, Math.min(6, f)) : Math.max(4, Math.min(8, f));

export interface ArchIn { /** the wall can be seen; `over` = the floors a lower neighbour hides */ walls: (Side & { street: boolean; /** it faces another building across a narrow gap: a back alley, not a street */ alley: boolean; over: number })[]; body: Pt[]; floors: number; h: number; cls: Tier; industrial: boolean; arcade: boolean; rng: () => number; add: (p: Part) => void; prism: (poly: Pt[], y0: number, h: number, mat: Part["mat"], o?: Partial<Part>) => Part; inset: (poly: Pt[], d: number) => Pt[]; pool: (x: number, z: number, r: number) => void }
const IRON = 0x211c26, GOLD = 0xc9983f, OLDGOLD = 0xa87f38;
/** brick and painted brick, by class of street: warm and dark, never white, cream or yellow */
const WALLS: Record<Tier, number[]> = {
  low: [0x8a3b2b, 0x74352a, 0x9a5230, 0x6a4030, 0x84452f, 0x5e3a34, 0x7c4a34],
  mid: [0x96402e, 0x2c5f5c, 0xa85a34, 0x7c3a30, 0x5a3a5e, 0x9c4c30, 0x355a48, 0x8c3a34, 0xa05230, 0x34496e],
  high: [0x56252f, 0x26355a, 0x1d4a3e, 0x4a2f52, 0x6a3028, 0x9a7048, 0x30323f],
};
/** each class's stone, its shaded side, and the paint on its iron and timber */
const KIT = {
  low: { stone: 0x8f7458, dark: 0x5a4436, paint: [0x3f5a4a, 0x6a3428, 0x3f4a5c, 0x5e4a34], win: ["lowA", "lowB", "lowA", "lowC"], lit: 0.3, frieze: ["friezeLow"], rail: "railLow", door: "doorLow", shop: ["shopJunk", "shopJunk", "shopFood"] },
  mid: { stone: 0xc2a070, dark: 0x235248, paint: [0x1f5a50, 0x7a2a26, 0x2b3f6e, 0x5c3560], win: ["midA", "midC", "midB", "midA"], lit: 0.45, frieze: ["friezeMid", "friezeRed"], rail: "railMid", door: "doorMid", shop: ["shopFood", "shopJunk", "shopFood"] },
  high: { stone: 0xceb07c, dark: 0x123a30, paint: [0x123a30, 0x5a1f2a, 0x1e2c50], win: ["highA", "highB"], lit: 0.6, frieze: ["friezeHigh"], rail: "railHigh", door: "doorHigh", shop: ["shopPosh"] },
} as const;
/** [name, hanging sign] by class */
const SHOPS: Record<Tier, [string, string][]> = {
  low: [["SOCKS N STUFF", "hangBoot"], ["DISCOUNT SOUP", "hangTea"], ["TOTALLY LEGIT CASH", "hangHat"], ["PHONE BONES", "hangHat"], ["FISH-ISH", "hangFish"], ["BIN THERE, SOLD THAT", "hangBoot"], ["GRIMSBY & SON (& SON)", "hangHat"], ["SECOND HAND GLOVES", "hangHat"], ["LEFT SHOES ONLY", "hangBoot"], ["YESTERDAY'S CATCH", "hangFish"]],
  mid: [["BAGELS & BEAGLES", "hangTea"], ["THE CROOKED CUP", "hangTea"], ["SOLE SURVIVOR SHOES", "hangBoot"], ["COD ALMIGHTY", "hangFish"], ["HATS OFF", "hangHat"], ["NAIL IT", "hangBoot"], ["PIE & PREJUDICE", "hangTea"], ["LACE THE MUSIC", "hangBoot"], ["BREW'S CLUES", "hangTea"], ["THE PLAICE TO BE", "hangFish"], ["CROISSANT MOI", "hangTea"], ["CAP IN HAND", "hangHat"], ["HEEL OR NO HEEL", "hangBoot"], ["SCONE ALONE", "hangTea"], ["TROUT OF ORDER", "hangFish"], ["THE BOWLER ROOM", "hangHat"], ["LOAFERS ANONYMOUS", "hangBoot"], ["BUN INTENDED", "hangTea"]],
  high: [["M. PENSIVE & CO", "hangHat"], ["HAUTE & BOTHERED", "hangBoot"], ["CAVIAR EMPTOR", "hangFish"], ["THE GILDED GOOSE", "hangHat"], ["TEA FOR TWO HUNDRED", "hangTea"], ["BROGUE TRADERS", "hangBoot"], ["OLD MONEY, NEW HATS", "hangHat"]],
};
/** the next name off each class's list, so no two neighbours are the same shop; `newTown` starts the lists again */
const dealt: Record<Tier, number> = { low: 0, mid: 0, high: 0 };
export const newTown = () => { dealt.low = dealt.mid = dealt.high = 0; };
const NOTES: Record<Tier, string[]> = { low: ["plaqueDave", "noslide", "rent", "council", "scaffold", "vote"], mid: ["plaque1904", "council", "vote", "noslide", "mayors"], high: ["plaque1904", "mayors", "noslide"] };
const CLOTH = [["Red", "canvasRed", 0xb8342a], ["Green", "leaf", 0x1f6a50], ["Navy", "island", 0x2b4a86], ["Amber", "gold", 0xd07a26]] as const;
const shade = (hex: number, k: number): number => { const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return (c((hex >> 16) & 255) << 16) | (c((hex >> 8) & 255) << 8) | c(hex & 255); };

/** Dress one building from the kit. A long street wall is a ROW: several houses side by side, each with its own brick, paint, shop and roofline. */
export function restyle(q: ArchIn): { hue: number; fronts: number; shops: number; escapes: number; balconies: number; turrets: number } {
  const did = { hue: 0, fronts: 0, shops: 0, escapes: 0, balconies: 0, turrets: 0 }, { rng, cls } = q, hues = WALLS[cls], first = Math.floor(rng() * hues.length); did.hue = hues[first];
  const streets = q.walls.filter((w) => w.street && !w.over && w.l > 3.4).sort((a, b) => b.l - a.l), rest = q.walls.filter((w) => !streets.includes(w)); let k = first;
  for (const w of streets) {
    const n = q.arcade || q.industrial ? 1 : Math.max(1, Math.round(w.l / (w.alley ? 11 : 7.4))), ux = (w.b[0] - w.a[0]) / w.l, uz = (w.b[1] - w.a[1]) / w.l;
    for (let i = 0; i < n; i++) { const l = w.l / n, t = (i + 0.5) * l, mx = w.a[0] + ux * t, mz = w.a[1] + uz * t; did.fronts++;
      house({ ...q, walls: [{ ...w, l, mx, mz, a: [mx - (ux * l) / 2, mz - (uz * l) / 2], b: [mx + (ux * l) / 2, mz + (uz * l) / 2] }] }, hues[k % hues.length], { row: n > 1, main: w === streets[0], n: did.fronts }, did); if (i < n - 1) k += 1 + Math.floor(rng() * 2); }
  }
  if (cls !== "low" && !q.arcade && !q.industrial) corner(q, shade(hues[(first + 1) % hues.length], 1), streets, did);
  house({ ...q, walls: rest }, did.hue, { row: false, main: false, n: 0 }, did); // (the backs, the walls over a neighbour's roof, and the roof itself)
  return did;
}
/** where two streets meet: an eight-sided turret hung off the corner, from over the shops to a copper hat above the roofs */
function corner(q: ArchIn, hue: number, streets: ArchIn["walls"], did: { turrets: number }) {
  const same = (p: Pt, r: Pt) => Math.hypot(p[0] - r[0], p[1] - r[1]) < 0.05, K = KIT[q.cls];
  for (const s of streets) for (const w of streets) { if (did.turrets || !same(s.b, w.a) && !same(s.a, w.b) || s.alley || w.alley || s.l < 5 || w.l < 5 || Math.abs(s.nx * w.nx + s.nz * w.nz) > 0.4) continue;
    const c = same(s.b, w.a) ? s.b : s.a, dx = s.nx + w.nx, dz = s.nz + w.nz, dl = Math.hypot(dx, dz), R = 1.75, x = c[0] - (dx / dl) * 0.75, z = c[1] - (dz / dl) * 0.75, y0 = 3.75, y1 = q.h + 1.7, oct = (r: number, turn = 0): Pt[] => Array.from({ length: 8 }, (_, k) => { const a = Math.atan2(dx, dz) + ((k + 0.5) / 8) * Math.PI * 2 + turn; return [x + Math.sin(a) * r, z + Math.cos(a) * r]; });
    did.turrets++; const out = R / Math.cos(Math.PI / 8);
    q.add(q.prism(oct(out), y0, y1 - y0, "townBrick", { hue, bold: true })); q.add(q.prism(oct(out + 0.16), y0 - 0.14, 0.24, "white", { color: K.stone })); q.add(q.prism(oct(out - 0.5), y0 - 0.55, 0.42, "white", { color: K.dark }));
    q.add(q.prism(oct(out + 0.2), y1, 0.3, "white", { color: K.dark, bold: true })); q.add(q.prism(oct(out + 0.28), y1 + 0.3, 0.12, "white", { color: q.cls === "high" ? GOLD : K.stone }));
    q.add(P("cone", x, y1 + 1.72, z, R * 2.2, 2.6, R * 2.2, "white", { color: 0x2f7a6a, bold: true, wonk: 0 })); q.add(P("blob", x, y1 + 3.1, z, 0.34, 0.4, 0.34, "white", { color: GOLD, wonk: 0 })); // (old copper, gone green)
    for (let k = -1; k <= 1; k++) { const a = Math.atan2(dx, dz) + (k / 4) * Math.PI; for (let fl = 1; fl <= q.floors; fl++) { const y = fl * 3 + 1.66; if (y + 1 > y1) continue; const on = q.rng() < 0.6; q.add(P("art", x + Math.sin(a) * (R + 0.03), y, z + Math.cos(a) * (R + 0.03), 1.36, 2.3, 0.02, "sign", { ry: a, art: (q.cls === "high" ? "highA" : "midA") + (on ? "+" : ""), glow: on || undefined })); } }
  }
}
function house(q: ArchIn, hue: number, who: { row: boolean; main: boolean; n: number }, did: { shops: number; escapes: number; balconies: number }) {
  const { walls, floors: f, h: high, cls, rng, add } = q, K = KIT[cls], pick = <T,>(l: readonly T[]): T => l[Math.floor(rng() * l.length)], paint = pick(K.paint), stone = K.stone, step = who.row ? [0, 0.55, 0.25][who.n % 3] : 0, top = high + step, skin = who.row ? 0.12 : 0;
  /** a real piece on a wall: `t` metres along from its middle, `out` its middle's distance from the wall */
  const on = (s: Side, t: number, y: number, out: number, w: number, hh: number, d: number, color: number, o: Partial<Part> = {}) => add(P("box", s.mx + s.nx * (out + skin) + ((s.b[0] - s.a[0]) / s.l) * t, y, s.mz + s.nz * (out + skin) + ((s.b[1] - s.a[1]) / s.l) * t, w, hh, d, "white", { ry: s.ry, color, wonk: 0, ...(out - d / 2 < 0.06 && !o.rx && !o.rz ? { out: [s.nx, s.nz] as [number, number] } : {}), ...o }));
  /** a picture on a wall */
  const pic = (s: Side, art: string, t: number, y: number, out: number, w: number, hh: number, o: Partial<Part> = {}) => add(P("art", s.mx + s.nx * (out + skin) + ((s.b[0] - s.a[0]) / s.l) * t, y, s.mz + s.nz * (out + skin) + ((s.b[1] - s.a[1]) / s.l) * t, w, hh, 0.02, "sign", { ry: s.face, art, ...o }));
  /** ... standing out from the wall, seen from both sides (a railing's end, a hanging sign) */
  const fin = (s: Side, art: string, t: number, y: number, out: number, w: number, hh: number) => { for (const k of [1, -1]) add(P("art", s.mx + s.nx * (out + skin) + ((s.b[0] - s.a[0]) / s.l) * (t + k * 0.012), y, s.mz + s.nz * (out + skin) + ((s.b[1] - s.a[1]) / s.l) * (t + k * 0.012), w, hh, 0.02, "sign", { ry: s.face + (k * Math.PI) / 2, art })); };
  /** a run of one picture, repeated to fit */
  const run = (s: Side, art: string, t0: number, t1: number, y: number, out: number, unit: number, hh: number, back = false) => { const n = Math.max(1, Math.round((t1 - t0) / unit)), w = (t1 - t0) / n; for (let k = 0; k < n; k++) { pic(s, art, t0 + (k + 0.5) * w, y, out, w, hh); if (back) pic(s, art, t0 + (k + 0.5) * w, y, out - 0.015, w, hh, { ry: s.face + Math.PI }); } };
  const cols = (s: Side) => { const n = Math.max(1, Math.floor(s.l / (cls === "high" ? 3.0 : 2.75))); return Array.from({ length: n }, (_, k) => -s.l / 2 + ((k + 0.5) * s.l) / n); };
  const streets = walls.filter((w) => w.street && !w.over && who.n > 0), front = streets[0], alley = !!front?.alley, y0 = q.arcade ? 3.4 : 0;
  const Y = (fl: number) => fl * 3 + 1.72;
  // two or three kinds of window to a building, one kind to a floor
  const A = pick(K.win), B = rng() < 0.5 ? A : pick(K.win), WW = 1.9, WH = 2.72;
  const lit = () => rng() < K.lit;
  const window = (s: Side, fl: number, t: number, out = 0.03) => { const name = cls === "low" && rng() < 0.12 ? "lowC" : fl % 2 ? A : B, l = lit(); pic(s, name + (l ? "+" : ""), t, Y(fl) - (cls === "low" ? 0.04 : 0), out, WW, WH, l ? { glow: true } : {}); };

  // in a row each house has a skin of its own brick, standing a hand's breadth out from the wall behind it, up to its own height
  if (front && who.row) on(front, 0, (y0 + top) / 2, -0.12, front.l - 0.04, top - y0, 0.24, hue, { mat: "townBrick", color: undefined, hue, bold: true });
  // ------------------------------------------------------------------------------------------ the street front, from the ground up
  const bays = new Set<number>(), taken = new Set<string>(); // (columns pushed out in a bay; window places something else is using)
  let shopW = 0, sprayed = false, awning = 0;
  if (front && !q.arcade) {
    const shop = !q.industrial && !alley && front.l > 5.5 && rng() < (cls === "low" ? 0.72 : cls === "mid" ? 0.85 : 0.75) + (who.main ? 0.12 : -0.2);
    if (shop) {
      did.shops++; const [name, hang] = SHOPS[cls][dealt[cls]++ % SHOPS[cls].length], W = Math.min(front.l - 0.5, 11), cloth = pick(CLOTH), doorT = W / 2 - 1.15, shut = cls === "low" && rng() < 0.16; shopW = W;
      on(front, 0, 0.26, 0.13, W, 0.52, 0.26, shade(paint, 0.7)); // the riser under the glass
      { const from = -W / 2 + 0.3, to = doorT - 0.95, n = Math.max(1, Math.round((to - from) / 3.1)), w = (to - from) / n, art = pick(K.shop); for (let k = 0; k < n; k++) pic(front, shut ? "shutter" : art, from + (k + 0.5) * w, 1.6, 0.16, w, 2.16, shut ? {} : { glow: true }); }
      pic(front, K.door, doorT, 1.36, 0.05, 1.55, 2.72, { glow: true });
      // the timber or iron that frames it: columns with a foot and a head
      for (const t of [-W / 2 + 0.16, doorT - 0.92, W / 2 - 0.16]) { on(front, t, 1.5, 0.2, 0.3, 3.0, 0.4, paint); on(front, t, 0.24, 0.24, 0.4, 0.48, 0.48, shade(paint, 0.62), { noInk: true }); on(front, t, 2.82, 0.24, 0.42, 0.2, 0.5, cls === "low" ? OLDGOLD : GOLD, { noInk: true }); }
      on(front, 0, 3.2, 0.24, W + 0.1, 0.72, 0.48, shade(paint, 0.85)); on(front, 0, 3.62, 0.32, W + 0.3, 0.14, 0.66, cls === "low" ? K.dark : GOLD); // the fascia and the ledge over it
      add(signPart(front.mx + front.nx * (0.5 + skin), 3.2, front.mz + front.nz * (0.5 + skin), Math.min(W - 0.5, 0.8 + name.length * 0.36), 0.52, front.face, name, "#" + shade(paint, 0.72).toString(16).padStart(6, "0"), "#f2cb67", { glow: cls !== "low", rz: cls === "low" && rng() < 0.5 ? 0.02 : 0 }));
      if (rng() < 0.8) { const aw = doorT - 0.95 + W / 2 - 0.2, t = (-W / 2 + doorT - 0.95) / 2 + 0.1, drop = cls === "low" && rng() < 0.4 ? 0.05 : 0;
        // (RB43, Blake: "more varied shop awnings that project further over the pavement") six kinds, dealt by where the shop stands and what class of street it is, so next-door neighbours differ and no dice are spent on it. None comes lower than 2.2 m, or is solid
        awning = [[0, 1, 4, 2, 0, 5], [1, 0, 5, 2, 3, 4], [3, 1, 5, 4, 3, 1]][cls === "low" ? 0 : cls === "mid" ? 1 : 2][Math.abs(Math.round(front.mx * 3.1 + front.mz * 1.7)) % 6]; const plain = shade(paint, 1.25), dark = shade(paint, 0.62), flat = { noInk: true };
        if (awning === 0) on(front, t, 2.72, 0.98, aw, 0.09, 1.3, cloth[2], { mat: cloth[1], pat: 19, noInk: false, rz: drop });
        else if (awning === 1) { on(front, t, 2.66, 1.1, aw, 0.07, 1.72, plain, { ry: front.face, rx: 0.3, rz: drop }); on(front, t, 2.36, 1.93, aw, 0.24, 0.05, dark); on(front, t, 2.25, 1.96, aw, 0.05, 0.05, GOLD, flat); for (let k = 0; k < 2; k++) on(front, t + (k ? 1 : -1) * (aw / 2 - 0.35), 2.37, 1.965, 0.16, 0.16, 0.02, GOLD, flat); } // one colour, gold along the edge, well out over the pavement
        else if (awning === 2) { on(front, t, 2.7, 1.12, aw, 0.07, 1.86, cloth[2], { mat: cloth[1], pat: 19, noInk: false, ry: front.face, rx: 0.22 }); on(front, t, 2.47, 2.04, aw + 0.08, 0.09, 0.09, IRON); on(front, t, 2.92, 0.28, aw + 0.1, 0.2, 0.2, IRON); for (const e of [-1, 1]) { on(front, t + e * (aw / 2 - 0.2), 2.5, 0.72, 0.05, 0.05, 1.0, OLDGOLD, { ...flat, ry: front.face, rx: -0.42 }); on(front, t + e * (aw / 2 - 0.2), 2.52, 1.58, 0.05, 0.05, 0.95, OLDGOLD, { ...flat, ry: front.face, rx: 0.32 }); } } // the folding kind, wound right out on its arms
        else if (awning === 3) { on(front, t, 2.44, 1.0, aw + 0.2, 0.1, 1.6, IRON); on(front, t, 2.37, 1.0, aw, 0.03, 1.45, 0x6f9a92, flat); on(front, t, 2.54, 1.8, aw + 0.24, 0.16, 0.06, GOLD); for (let k = 0; k <= Math.max(2, Math.round(aw / 1.3)); k++) on(front, t - aw / 2 + (aw * k) / Math.max(2, Math.round(aw / 1.3)), 2.34, 1.0, 0.05, 0.06, 1.5, IRON, flat); for (const e of [-1, 1]) on(front, t + e * (aw / 2 - 0.3), 3.3, 0.98, 0.045, 0.045, 2.1, IRON, { ...flat, ry: front.face, rx: 0.85 }); } // iron and glass, hung from two rods, and low enough that you can read the name over it
        else if (awning === 4) { const n = Math.max(1, Math.round(aw / 2.2)), w = aw / n; for (let k = 0; k < n; k++) { const c = t - aw / 2 + (k + 0.5) * w; on(front, c, 2.62, 0.74, w - 0.28, 0.07, 1.0, k % 2 ? plain : dark, { ry: front.face, rx: 0.42 }); on(front, c, 2.33, 1.19, w - 0.28, 0.2, 0.04, k % 2 ? dark : plain); } } // a little one over each pane
        else { on(front, t, 2.74, 0.62, aw, 0.07, 0.74, plain, { ry: front.face, rx: 0.1 }); on(front, t, 2.6, 1.18, aw, 0.07, 0.56, plain, { ry: front.face, rx: 0.55 }); on(front, t, 2.37, 1.45, aw, 0.28, 0.06, plain, { ry: front.face, rx: -0.12 }); on(front, t, 2.22, 1.48, aw + 0.04, 0.06, 0.08, GOLD, flat); for (const e of [-1, 1]) on(front, t + e * aw / 2, 2.52, 0.84, 0.05, 0.44, 1.1, dark); } /* round-shouldered canvas */ if (awning === 0) run(front, "valance" + cloth[0], t - aw / 2, t + aw / 2, 2.5, 1.645, 3.1, 0.42, true); } // the striped awning and its scalloped edge
      { const t = -W / 2 - 0.02 + (rng() < 0.5 ? 0.3 : W - 0.3); on(front, t, 4.5, 0.62, 0.07, 0.07, 1.2, IRON, { noInk: true }); fin(front, hang, t, 3.98, 0.82, 0.92, 0.92); } // the sign on its bracket
      q.pool(front.mx + front.nx * 2, front.mz + front.nz * 2, 3.4);
    } else if (q.industrial) {
      const w = Math.min(4.4, front.l - 1.4); pic(front, "shutter", 0, 1.55, 0.06, w, 3.0); for (const s of [-1, 1]) on(front, s * (w / 2 + 0.2), 1.7, 0.16, 0.4, 3.4, 0.32, IRON); on(front, 0, 3.3, 0.18, w + 1, 0.5, 0.36, 0x6a3428); for (let t = -w / 2; t <= w / 2; t += w / 5) on(front, t, 3.3, 0.38, 0.09, 0.09, 0.05, OLDGOLD, { noInk: true }); // steel over a loading door, with its rivets
      pic(front, pick(["adSoap", "adRacc"]), 0, 4.9, 0.04, Math.min(4.6, front.l - 1), 2.1); for (const c of cols(front)) taken.add("1," + c);
    } else if (alley) { // the back of the shops: a door nobody paints, a shutter, bars on the windows, and pipes
      const n = cols(front), dt = n[Math.floor(rng() * n.length)]; pic(front, "doorLow", dt, 1.4, 0.05, 1.5, 2.6, { glow: true }); on(front, dt, 2.95, 0.4, 1.9, 0.08, 0.8, 0x6a3a2c, { rx: 0.12 }); on(front, dt + 1.15, 2.5, 0.16, 0.26, 0.3, 0.26, 0xffc46a, { glow: true }); q.pool(front.mx + front.nx + ((front.b[0] - front.a[0]) / front.l) * dt, front.mz + front.nz + ((front.b[1] - front.a[1]) / front.l) * dt, 2.4);
      const bare = rng() < 0.6 ? n.find((t) => t !== dt) : undefined; sprayed = bare !== undefined; for (const t of n) if (t === bare) pic(front, pick(["tagDuck", "tagArt", "tagBins"]), t, 1.7, 0.045, 2.5, 0.66); else if (t !== dt) pic(front, rng() < 0.35 ? "shutter" : "lowC" + (rng() < 0.4 ? "+" : ""), t, 1.55, 0.03, WW * 0.94, 2.4, { glow: true });
      const py = 3.3 + rng() * 0.3; for (const k of [0, 0.22]) on(front, 0, py + k, 0.12, front.l - 0.3, 0.1, 0.1, k ? 0x7a4a34 : 0x4a4048, { noInk: true }); // the pipes along the wall
      for (const t of n) if (rng() < 0.5) on(front, t, 3.9 + 0.0, 0.3, 0.9, 0.6, 0.56, 0x8a9296);
      if (front.l > 8 && rng() < 0.6) pic(front, "papers", dt - 1.5, 1.5, 0.045, 0.7, 1.1);
    } else { // a house: steps, a door with a fanlight, stone round it, a lamp each side; windows with bars or boxes
      const n = cols(front), dt = n[Math.floor(n.length / 2)]; pic(front, K.door, dt, 1.72, 0.05, 1.6, 2.76, { glow: true }); for (let k = 0; k < 2; k++) on(front, dt, 0.09 + k * 0.17, 0.62 - k * 0.24, 2.0, 0.18 + k * 0.02, 0.5, stone);
      if (cls !== "low") { on(front, dt, 3.24, 0.3, 2.3, 0.2, 0.6, stone); for (const s of [-1, 1]) { on(front, dt + s * 0.98, 1.6, 0.18, 0.28, 3.1, 0.36, stone); on(front, dt + s * 1.5, 2.3, 0.2, 0.2, 0.36, 0.2, 0xffd27a, { glow: true }); } }
      const bare = cls === "low" && n.length > 2 && rng() < 0.6 ? n.find((t) => t !== dt) : undefined; sprayed = bare !== undefined; // (a stretch of bare brick, and somebody with a spray can and an opinion)
      for (const t of n) if (t === bare) pic(front, pick(["tagDuck", "tagArt", "tagBins"]), t, 1.7, 0.045, 2.5, 0.66); else if (t !== dt) pic(front, cls === "low" ? "lowC+" : A + "+", t, 1.62, 0.03, WW * 0.94, WH * 0.94, { glow: true });
      q.pool(front.mx + front.nx * 1.6 + ((front.b[0] - front.a[0]) / front.l) * dt, front.mz + front.nz * 1.6 + ((front.b[1] - front.a[1]) / front.l) * dt, 2.6);
    }
    // a notice or a brass plate by the door, at reading height
    if (rng() < 0.75 && !sprayed) { const edge = shopW ? shopW / 2 + 0.75 : front.l / 2 - 0.8; if (edge + 0.5 < front.l / 2 || !shopW) pic(front, pick(NOTES[cls]), -edge, 1.75, 0.06, 0.96, 0.6); }

    // ---- bays: a column of windows in a box of its own, with a little roof (the middling and the posh)
    const n = cols(front);
    if (cls !== "low" && !alley && f >= 3 && front.l > 6 && rng() < 0.42) { for (const k of n.length >= 4 ? [0, n.length - 1] : [Math.floor(rng() * n.length)]) { bays.add(k); const yb = 3.75, yt = top - 0.02; on(front, n[k], (yb + yt) / 2, 0.4, 2.24, yt - yb, 0.8, shade(hue, 1.12), { bold: true }); on(front, n[k], yb - 0.02, 0.44, 2.4, 0.2, 0.94, stone); on(front, n[k], yt + 0.1, 0.46, 2.46, 0.24, 1.0, cls === "high" ? GOLD : K.dark); for (let fl = 1; fl < f; fl++) window(front, fl, n[k], 0.83); for (let fl = 1; fl < f; fl++) taken.add(fl + "," + n[k]); } }

    // ---- the fire escape: landings, rails you see through, and the stairs between (the worn end, and some of the middle)
    if ((cls !== "high" || alley) && f >= 2 && n.length >= 2 && !bays.size && rng() < (alley ? 0.8 : cls === "low" ? 0.62 : 0.3)) {
      did.escapes++; const k = Math.floor(rng() * (n.length - 1)), t0 = n[k] - 1.05, t1 = n[k + 1] + 1.05, w = t1 - t0, m = (t0 + t1) / 2, up = Math.min(f - 1, 6), rust = cls === "low" ? 0x3a2a28 : IRON;
      for (let fl = 1; fl <= up; fl++) { const y = fl * 3 + 0.36; on(front, m, y, 0.6, w, 0.1, 1.1, rust); run(front, K.rail, t0, t1, y + 0.5, 1.14, 2.6, 0.86, true); for (const t of [t0, t1]) fin(front, K.rail, t, y + 0.5, 0.6, 1.06, 0.86);
        if (fl < up) { for (const b of [0, Math.PI]) pic(front, "stair", m, y + 1.55, 0.78 + (b ? -0.012 : 0), Math.min(3.9, w - 0.3), 3.0, { ry: front.face + b }); }
        for (const t of [t0 + 0.12, t1 - 0.12]) on(front, t, y - 0.28, 0.42, 0.07, 0.07, 0.95, rust, { noInk: true, rx: 0.5 });
        if ((cls === "low" || alley) && rng() < 0.45) { for (const b of [0, Math.PI]) pic(front, "washing", m, y + 1.55, 1.05 - (b ? 0.012 : 0), Math.min(3.6, w - 0.6), 1.3, { ry: front.face + b }); } }
      on(front, t1 - 0.4, 2.6, 1.0, 0.4, 1.7, 0.06, rust, { noInk: true });
    }
    // ---- balconies: a slab on brackets and a rail with a pattern in it
    else if (cls !== "low" && !alley && f >= 2 && rng() < 0.85) for (let fl = 1; fl < Math.min(f, 6); fl++) for (let k = 0; k < n.length; k++) { if (bays.has(k) || (k + fl) % 2) continue; did.balconies++; const y = fl * 3 + 0.42; on(front, n[k], y, 0.42, 2.3, 0.16, 0.84, cls === "high" ? stone : IRON); run(front, K.rail, n[k] - 1.12, n[k] + 1.12, y + 0.5, 0.83, 2.3, 0.86, true); for (const s of [-1, 1]) fin(front, K.rail, n[k] + s * 1.12, y + 0.5, 0.42, 0.8, 0.86); }
  }

  // ------------------------------------------------------------------------------------------ every wall: its windows
  for (const s of walls) {
    if (s.l < 3.4) continue; const n = cols(s), main = s === front;
    for (let fl = Math.max(1, s.over); fl < f; fl++) for (const t of n) { if (main && taken.has(fl + "," + t)) continue; if (!s.street && (n.indexOf(t) + fl) % 2) continue; /* (fewer round the back) */ window(s, fl, t); }
    if (s.street && !main && !s.over && !q.arcade) { // the side street: an old advert on a big blank stretch, or windows low down
      if (s.l > 7 && rng() < 0.55) pic(s, pick(["adSoap", "adRacc"]), 0, 1.85, 0.03, Math.min(4.4, s.l - 1.5), 2.6); else for (const t of n) pic(s, cls === "low" ? "lowC+" : A + "+", t, 1.62, 0.03, WW * 0.94, WH * 0.94, { glow: true });
      if (rng() < 0.6) pic(s, pick(NOTES[cls]), s.l / 2 - 0.9, 1.75, 0.06, 0.96, 0.6);
    }
    if (!s.street) continue;
    if (cls === "low") for (const t of n) if (rng() < 0.24 && f > 1) { const fl = 1 + Math.floor(rng() * Math.min(f - 1, 3)); if (!(main && taken.has(fl + "," + t))) on(s, t, fl * 3 + 0.78, 0.26, 0.82, 0.5, 0.6, 0x9aa3a8); } // an air-con box
  }

  // ------------------------------------------------------------------------------------------ stone at the foot, the storeys' line, the cornice and the roof
  const pilaster = cls !== "low", frieze = pick(K.frieze), plate = front && f >= 2 && front.l > 6;
  for (const s of walls) {
    if (!s.street || s.over >= f) continue; const low = Math.max(y0, s.over * 3);
    if (!s.over && !(s === front && shopW > s.l - 1)) on(s, 0, y0 + 0.28, 0.05, s.l + 0.1, 0.56, 0.12, shade(stone, 0.72), { noInk: true });
    if (!s.over && !q.arcade && f >= 2) on(s, 0, 3.72, 0.07, s.l + 0.16, 0.14, 0.2, stone, { noInk: true });
    // corner stones up both ends (one strip of stone on the middling, a proper pier on the posh)
    if (pilaster && s.l > 6) for (const e of [-1, 1]) on(s, e * (s.l / 2 - 0.2), (low + 3.8 + top) / 2 - (low ? 1.9 : 0), 0.06, 0.42, top - low - (low ? 0 : 3.8), 0.14, cls === "high" ? stone : shade(hue, 1.2), { noInk: cls !== "high" });
    // the cornice: a painted frieze of brackets, a deep ledge over it, and a lighter lip
    run(s, frieze, -s.l / 2 - 0.02, s.l / 2 + 0.02, top - 0.22, 0.1, 3.1, 0.62);
    on(s, 0, top + 0.22, 0.24, s.l + 0.6, 0.34, 0.66, cls === "low" ? K.dark : cls === "mid" ? K.dark : 0x123a30, { bold: true });
    on(s, 0, top + 0.44, 0.28, s.l + 0.7, 0.1, 0.76, cls === "low" ? shade(stone, 0.8) : cls === "mid" ? stone : GOLD);
  }
  if (plate) { const w = Math.min(3.4, front.l * 0.4), stepped = cls !== "low" || rng() < 0.4; if (stepped) { on(front, 0, top + 0.85, 0.05, w, 0.8, 0.4, hue, { bold: true }); on(front, 0, top + 1.3, 0.08, w + 0.3, 0.14, 0.56, cls === "high" ? GOLD : stone); if (cls === "high") add(P("blob", front.mx, top + 1.62, front.mz, 0.44, 0.5, 0.44, "white", { color: GOLD, wonk: 0 })); pic(front, cls === "low" ? "plaqueDave" : "plaque1904", 0, top + 0.86, 0.27, 1.06, 0.62); } }
  if (who.n > 0) {
    for (const s of streets.slice(0, 2)) { const t = s.l / 2 - 0.55; on(s, t, (y0 + top) / 2, 0.14, 0.16, top - y0 - 0.5, 0.16, cls === "low" ? 0x4a3a34 : K.dark, { noInk: true }); on(s, t, top - 0.6, 0.18, 0.4, 0.34, 0.3, cls === "low" ? 0x4a3a34 : K.dark, { noInk: true }); } // the downpipe and its hopper

    // ------------------------------------------------------------------------------------------ what stands on the pavement (all hard against the wall)
    if (front && !q.arcade) { const put = (t: number, d: number): Pt => [front.mx + front.nx * d + ((front.b[0] - front.a[0]) / front.l) * t, front.mz + front.nz * d + ((front.b[1] - front.a[1]) / front.l) * t], end = -front.l / 2 + 0.7;
      if (cls === "low" || alley) { const [x, z] = put(end, 0.5); if (rng() < 0.5) { add(P("box", x, 0.55, z, 0.62, 1.1, 0.5, "white", { ry: front.ry, color: 0x1f4f9a, wonk: 0 })); pic(front, "papers", end, 0.56, 0.76, 0.56, 1.0); } else for (let k = 0; k < 2; k++) add(P("blob", x + (rng() - 0.5) * 0.7, 0.28, z + (rng() - 0.5) * 0.4, 0.62, 0.56, 0.62, "black", { tint: 1.5 })); }
      else for (const e of shopW && cls === "high" ? [-1, 1] : shopW || rng() < 0.4 ? [-1] : []) { const [x, z] = put(e * (front.l / 2 - 0.55), 0.55); if (cls === "high") { add(P("box", x, 0.3, z, 0.66, 0.6, 0.66, "white", { ry: front.ry, color: 0x123a30, wonk: 0 })); add(P("blob", x, 0.98, z, 0.86, 0.9, 0.86, "leafDark")); add(P("blob", x, 1.62, z, 0.56, 0.6, 0.56, "leaf")); } else { add(P("hex", x, 0.28, z, 0.7, 0.56, 0.7, "white", { color: 0x8a4f2c })); add(P("blob", x, 0.8, z, 0.86, 0.7, 0.86, e > 0 ? "leaf" : "leafDark")); } }
      if (cls === "high" && shopW) { const t = shopW / 2 - 1.15, [x, z] = put(t, 1.3); add(P("box", x, 0.022, z, 1.5, 0.014, 2.4, "canvasRed", { ry: front.ry, noInk: true, wonk: 0 })); } // the red carpet, all two metres of it
      if (cls === "mid" && shopW > 6 && rng() < 0.45) for (const t of [-shopW / 2 + 1.5, -shopW / 2 + 3.4]) { const [x, z] = put(t, 1.0); add(P("hex", x, 0.72, z, 0.72, 0.07, 0.72, "white", { color: stone })); add(P("box", x, 0.36, z, 0.08, 0.72, 0.08, "black", { noInk: true, wonk: 0 })); for (const o of [-0.62, 0.62]) { const [cx, cz] = put(t + o, 1.0); add(P("box", cx, 0.44, cz, 0.38, 0.07, 0.38, "white", { ry: front.ry, color: paint, wonk: 0 })); add(P("box", cx, 0.22, cz, 0.3, 0.42, 0.3, "black", { noInk: true, wonk: 0 })); } } // somewhere to sit
    }
    return;
  }
  const mid = q.body.reduce((s, p) => [s[0] + p[0] / q.body.length, s[1] + p[1] / q.body.length], [0, 0]), at = (d: number): Pt | null => { const inn = q.inset(q.body, d); if (inn.length < 3) return null; const p = inn[Math.floor(rng() * inn.length)], k = 0.35 + rng() * 0.6; return [mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k]; };
  if (cls === "high" && f >= 2) { const m = q.inset(q.body, 1.1); if (m.length >= 3) { add(q.prism(m, top, 2.3, "white", { color: 0x2b3340, bold: true })); const crown = q.inset(m, -0.12); if (crown.length >= 3) { add(q.prism(crown, top + 2.3, 0.2, "white", { color: GOLD })); add(q.prism(q.inset(m, 0.12), top + 2.5, 0.04, "roof", { flat: true })); } } } // a slate storey set back behind the cornice
  for (let k = 0; k < (cls === "high" ? 1 : 2); k++) { const c = at(1.3); if (c) { const y = top + (cls === "high" && f >= 2 ? 2.3 : 0); add(P("box", c[0], y + 0.75, c[1], 1.1, 1.5, 0.66, "white", { color: shade(hue, 0.85), wonk: 0 })); add(P("box", c[0], y + 1.54, c[1], 1.28, 0.16, 0.82, "white", { color: stone, wonk: 0, noInk: true })); for (const s of [-0.28, 0.28]) add(P("hex", c[0] + s, y + 1.85, c[1], 0.26, 0.5, 0.26, "white", { color: 0xa85a34, noInk: true })); } } // chimneys with their pots
  if (f >= 3 && cls !== "high" && rng() < 0.6) { const c = at(2.1); if (c) { for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) add(P("box", c[0] + dx, top + 0.85, c[1] + dz, 0.12, 1.7, 0.12, "white", { color: IRON, noInk: true, wonk: 0 })); add(P("cyl", c[0], top + 2.75, c[1], 2.2, 2.1, 2.2, "wood", { color: 0x8a5a36 })); add(P("cone", c[0], top + 4.2, c[1], 2.5, 0.9, 2.5, "roof", { color: 0x4a3a34 })); } } // a water tower
  if (cls === "low" && rng() < 0.6) { const c = at(1); if (c) { add(P("box", c[0], top + 1.4, c[1], 0.06, 2.6, 0.06, "black", { noInk: true, wonk: 0 })); for (const y of [2.1, 2.5]) add(P("box", c[0], top + y, c[1], y > 2.3 ? 1.1 : 0.7, 0.05, 0.05, "black", { noInk: true, wonk: 0 })); } }
}
