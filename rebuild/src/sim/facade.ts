// THE CITY'S BUILDINGS IN THE NEW LOOK (RB18). Blake, after the first three shops: "I would like for you to spread
// this design throughout the city, be sure to come up with heaps of multiple designs to avoid repetition."
//
// Every ordinary building is plain flat colour with a heavy outline. On top of that each one is dealt a DESIGN: a
// roofline, a way of breaking up its front, and a handful of extras, each chosen from several, so two buildings side
// by side almost never match:
//   ROOFLINES  a deep cornice with brick teeth | a stepped parapet | battlements | a stepped false gable |
//              a dark mansard storey | a plain coping
//   FRONTS     plain | piers between the windows | projecting bays with their own windows | a different base storey
//   EXTRAS     a fire escape | lintels over the lower windows | a roof garden | a rooftop billboard | a stair
//              bulkhead | a stoop with railings | balconies | a few bricks picked out | a painted side-wall sign
// Works and garages get their own: a roller door, a loading dock, a saw-tooth roof, a row of high windows.
// Nothing here is solid (the building's mass is), and it all keeps to the three weights of line: `bold` for the
// shapes that change the silhouette, the ordinary outline for what stands proud, none for small marks.
import { P, signPart, type Part } from "./parts.js";
import type { Pt, Tier } from "./city.js";

export interface Side { i: number; a: Pt; b: Pt; l: number; nx: number; nz: number; mx: number; mz: number; ry: number; face: number }
export interface FacadeIn {
  body: Pt[]; sides: Side[]; floors: number; y0: number; h: number; cls: Tier; hue: number; industrial: boolean; hasShop: boolean; brick: boolean;
  rng: () => number; add: (p: Part) => void; prism: (poly: Pt[], y0: number, h: number, mat: Part["mat"], o?: Partial<Part>) => Part; inset: (poly: Pt[], d: number) => Pt[];
}
const shade = (hex: number, k: number): number => { const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return (c((hex >> 16) & 255) << 16) | (c((hex >> 8) & 255) << 8) | c(hex & 255); };
const IRON = 0x1c1c24, SILL = 0xb9a98c, CREAM = "#f4efe2";
const PAINTED = ["NO BALL GAMES", "BIN DAY IS A LIE", "DUCK 4 MAYOR", "CASH 4 TAT", "LOST: ONE DUCK", "BIG SALE (ISH)"];
/** how many kinds there are of each (the tests check the city really uses them all) */
export const DESIGNS = { roof: 6, front: 4 };

/** Dress one building. Returns what it chose, for the tests and the report. */
export function facade(q: FacadeIn): { roof: number; front: number; extras: string[] } {
  const { sides, floors: f, y0, h, cls, hue, rng, add } = q, top = y0 + h, dark = shade(hue, 0.72), light = shade(hue, 1.22), extras: string[] = [];
  /** the colour of a roof edge: gold at the posh end */
  const cap = cls === "high" ? 0xc9a227 : dark;
  /** a box on a street wall: `t` metres along from its middle, `out` metres proud of it (its middle), `y` its middle */
  const on = (sd: Side, t: number, y: number, out: number, w: number, hgt: number, deep: number, color: number, o: Partial<Part> = {}) =>
    add(P("box", sd.mx + sd.nx * out + ((sd.b[0] - sd.a[0]) / sd.l) * t, y, sd.mz + sd.nz * out + ((sd.b[1] - sd.a[1]) / sd.l) * t, w, hgt, deep, "white", { ry: sd.ry, color, wonk: 0, ...o }));
  /** where the window columns are on a wall (as `windows()` in cityscene.ts lays them out) */
  const cols = (sd: Side): number[] => { const n = Math.floor(sd.l / 3.3); return Array.from({ length: n }, (_, k) => -sd.l / 2 + ((k + 0.5) * sd.l) / n); };
  const front = sides[0];

  // ------------------------------------------------------------------------------------------------ works and garages
  if (q.industrial) {
    if (front) {
      const w = Math.min(4.2, front.l - 1.6), t = (rng() - 0.5) * Math.max(0, front.l - w - 2);
      on(front, t, 1.65, 0.06, w, 3.3, 0.12, 0x6e737c); // the roller door, shut, with its slats and its box
      for (let k = 1; k < 7; k++) on(front, t, k * 0.47, 0.13, w, 0.04, 0.02, 0x4a4f58, { noInk: true });
      on(front, t, 3.45, 0.2, w + 0.3, 0.34, 0.4, 0x8a8f98);
      on(front, t, 0.12, 0.7, w + 0.8, 0.24, 1.3, 0x77747f); // a loading apron
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) on(front, t + s * (w / 2 + 0.28), 0.18 + k * 0.3, 0.2, 0.26, 0.3, 0.26, k % 2 ? 0x1b1420 : 0xf2bd2c, { noInk: k > 0 });
      // a row of small high windows, and the firm's number painted big
      for (const c of cols(front)) if (Math.abs(c - t) > w / 2 + 0.6 || f > 1) on(front, c, Math.min(top - 0.9, y0 + Math.max(4.4, h - 1.1)), 0.05, 1.5, 0.8, 0.1, 0x2c3a52, { noInk: true, pat: 15, data: [rng(), 0, 0.2] });
      extras.push("roller door");
    }
    // a saw-tooth roof, or a plain coping with a vent
    if (rng() < 0.55) { const inn = q.inset(q.body, 0.5); if (inn.length >= 3) { const xs = inn.map((p) => p[0]), zs = inn.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), alongX = x1 - x0 > z1 - z0, n = Math.max(2, Math.floor((alongX ? x1 - x0 : z1 - z0) / 4));
      for (let k = 0; k < n; k++) { const c = (alongX ? x0 : z0) + ((k + 0.5) * (alongX ? x1 - x0 : z1 - z0)) / n; add(P("box", alongX ? c : (x0 + x1) / 2, top + 0.75, alongX ? (z0 + z1) / 2 : c, alongX ? 1.5 : (x1 - x0) * 0.8, 1.2, alongX ? (z1 - z0) * 0.8 : 1.5, "white", { color: dark, wonk: 0, bold: true })); }
      extras.push("saw-tooth roof"); } }
    for (const sd of sides.slice(0, 2)) on(sd, 0, top + 0.12, 0.05, sd.l + 0.1, 0.24, 0.5, dark, { bold: true });
    return { roof: 5, front: 0, extras };
  }

  // ------------------------------------------------------------------------------------------------------ the roofline
  const roof = cls === "high" && f >= 4 && rng() < 0.45 ? 4 : Math.floor(rng() * 6);
  for (const sd of sides.slice(0, 3)) {
    if (roof === 0) { // a deep cornice with brick teeth under it
      on(sd, 0, top + 0.22, 0.12, sd.l + 0.3, 0.44, 0.6, cap, { bold: true });
      for (let t = -sd.l / 2 + 0.6; t < sd.l / 2 - 0.4; t += 1.5) on(sd, t, top - 0.2, 0.1, 0.5, 0.36, 0.2, dark, { noInk: true });
    } else if (roof === 1) { // a stepped parapet: higher in the middle
      on(sd, 0, top + 0.3, 0.02, sd.l, 0.6, 0.4, hue, { bold: true });
      if (sd === front && sd.l > 7) { on(sd, 0, top + 0.95, 0.02, sd.l * 0.56, 0.7, 0.4, hue, { bold: true }); on(sd, 0, top + 1.55, 0.02, sd.l * 0.26, 0.5, 0.4, hue, { bold: true }); on(sd, 0, top + 1.86, 0.04, sd.l * 0.26 + 0.2, 0.12, 0.5, dark); }
      on(sd, 0, top + 0.66, 0.04, sd.l + 0.1, 0.12, 0.5, cap);
    } else if (roof === 2) { // battlements
      on(sd, 0, top + 0.2, 0.02, sd.l, 0.4, 0.4, hue, { bold: true });
      for (let t = -sd.l / 2 + 0.45, k = 0; t < sd.l / 2 - 0.3; t += 0.9, k++) if (k % 2 === 0) on(sd, t, top + 0.68, 0.02, 0.9, 0.56, 0.4, hue, { bold: true });
    } else if (roof === 3) { // a stepped false gable on the front; a plain coping on the other walls
      if (sd === front) { const w = Math.min(sd.l, 9); for (let k = 0; k < 4; k++) on(sd, 0, top + 0.3 + k * 0.6, 0.02, w * (1 - k * 0.24), 0.6, 0.4, hue, { bold: true }); on(sd, 0, top + 1.3, 0.24, 0.9, 0.9, 0.06, 0x2c3a52, { noInk: true, pat: 15, data: [rng(), 2 / 8, 0.9] }); }
      else on(sd, 0, top + 0.16, 0.04, sd.l + 0.1, 0.32, 0.5, cap, { bold: true });
    } else if (roof === 4) { // a mansard: the top storey in dark slate, leaning windows left out, a gold or pale line under it
      on(sd, 0, top - 1.45, 0.07, sd.l + 0.14, 2.9, 0.14, 0x2a2c38, { bold: true });
      on(sd, 0, top - 2.98, 0.14, sd.l + 0.3, 0.2, 0.34, cls === "high" ? 0xc9a227 : dark);
      for (const c of cols(sd)) { on(sd, c, top - 1.5, 0.2, 1.5, 1.9, 0.3, 0x2a2c38); on(sd, c, top - 1.5, 0.37, 1.1, 1.45, 0.06, 0x2c3a52, { noInk: true, pat: rng() < 0.5 ? 16 : 15, data: [rng(), 0, 0.9] }); }
    } else on(sd, 0, top + 0.14, 0.04, sd.l + 0.1, 0.28, 0.5, cap, { bold: true }); // a plain coping
  }

  // ----------------------------------------------------------------------------------------------- the front's rhythm
  const fr = !front || front.l < 6 ? 0 : Math.floor(rng() * 4);
  if (front && fr === 1) { // piers: a strip of wall standing proud between every pair of windows, from the shopfront up
    const n = Math.floor(front.l / 3.3), yb = y0 + (q.hasShop ? 3.9 : 0), yt = top - (roof === 4 ? 3.1 : 0.1);
    if (yt - yb > 2) for (let k = 0; k <= n; k++) on(front, -front.l / 2 + (k * front.l) / n + (k === 0 ? 0.22 : k === n ? -0.22 : 0), (yb + yt) / 2, 0.09, 0.44, yt - yb, 0.18, light);
  } else if (front && fr === 2 && f >= 3) { // bays: one or two columns of windows pushed out in a box of their own
    const cs = cols(front), pick = cs.length >= 4 ? [1, cs.length - 2] : [Math.floor(cs.length / 2)], yb = y0 + 3.5, yt = top - (roof === 4 ? 3.1 : 0.5);
    if (yt - yb > 4) for (const k of pick) {
      on(front, cs[k], (yb + yt) / 2, 0.3, 2.3, yt - yb, 0.6, light, { bold: true });
      on(front, cs[k], yt + 0.1, 0.32, 2.5, 0.2, 0.7, dark);
      for (let fl = 1; fl < f; fl++) { const y = y0 + fl * 3 + 1.72; if (y + 1 > yt) break; on(front, cs[k], y, 0.61, 1.5, 1.7, 0.06, 0x2c3a52, { noInk: true, pat: rng() < 0.4 ? 16 : 15, data: [rng(), 2 / 8, 0.9] }); on(front, cs[k], y - 0.95, 0.66, 1.8, 0.12, 0.16, SILL, { noInk: true }); }
    }
  } else if (front && fr === 3) { // a base storey of its own colour, with a band over it
    for (const sd of sides.slice(0, 2)) { on(sd, 0, y0 + 1.85, 0.05, sd.l + 0.06, 3.7, 0.1, cls === "high" ? shade(hue, 0.6) : dark); on(sd, 0, y0 + 3.82, 0.12, sd.l + 0.2, 0.24, 0.3, light); }
  }

  // ---------------------------------------------------------------------------------------------------------- the extras
  // lintels over the windows you walk past (the sills are there already)
  if (rng() < 0.7) { for (const sd of sides.slice(0, 1)) for (const c of cols(sd)) for (let fl = 1; fl < Math.min(f, 3); fl++) on(sd, c, y0 + fl * 3 + (cls === "high" ? 2.86 : 2.68), 0.08, cls === "high" ? 1.9 : 1.75, 0.2, 0.16, dark, { noInk: true }); extras.push("lintels"); }
  // a fire escape down the front: landings under the windows of two columns, rails, stairs between, a drop ladder
  if (front && f >= 3 && fr !== 2 && cls !== "high" && rng() < 0.42) {
    const cs = cols(front);
    if (cs.length >= 2) { const k = Math.floor(rng() * (cs.length - 1)), t0 = cs[k] - 1.0, t1 = cs[k + 1] + 1.0, mid = (t0 + t1) / 2, w = t1 - t0, upTo = Math.min(f - 1, 5);
      for (let fl = q.hasShop ? 2 : 1; fl <= upTo; fl++) { const y = y0 + fl * 3 + 0.62;
        on(front, mid, y, 0.5, w, 0.08, 0.9, IRON);
        on(front, mid, y + 0.95, 0.93, w, 0.06, 0.05, IRON, { noInk: true });
        for (let t = t0; t <= t1 + 0.01; t += w / 5) on(front, t, y + 0.5, 0.93, 0.05, 0.9, 0.05, IRON, { noInk: true });
        if (fl < upTo) on(front, mid, y + 1.5, 0.45, Math.min(w - 0.6, 3.6), 0.1, 0.5, IRON, { noInk: true, rz: (fl % 2 ? 1 : -1) * 0.74 }); // the stair to the next landing
      }
      on(front, t1 - 0.5, y0 + (q.hasShop ? 5.0 : 2.7), 0.9, 0.44, q.hasShop ? 2.6 : 1.9, 0.05, IRON, { noInk: true });
      extras.push("fire escape"); }
  }
  // balconies on the posh ones: a slab and a rail under a couple of windows
  if (front && cls === "high" && fr !== 2 && rng() < 0.5) { const cs = cols(front); for (let fl = 1; fl < Math.min(f, 5); fl++) for (let k = fl % 2; k < cs.length; k += 2) { const y = y0 + fl * 3 + 0.45; on(front, cs[k], y, 0.4, 2.0, 0.12, 0.8, 0x3a3a46); on(front, cs[k], y + 0.5, 0.78, 2.0, 0.9, 0.04, 0xc9a227, { noInk: true }); } extras.push("balconies"); }
  // a stoop: steps up to the door with iron rails (only where there's no shop on the front)
  if (front && !q.hasShop && cls !== "low" && rng() < 0.5) { const n = Math.floor(front.l / 3.3), t = -front.l / 2 + ((Math.floor(n / 2) + 0.5) * front.l) / n; for (let k = 0; k < 3; k++) on(front, t, 0.09 + k * 0.18, 0.95 - k * 0.3, 1.9, 0.18, 0.5, 0x8a857c); for (const s of [-1, 1]) on(front, t + s * 0.95, 0.75, 0.6, 0.05, 0.9, 1.1, IRON, { noInk: true }); extras.push("stoop"); }
  // a few bricks picked out on the street walls (never every brick)
  if (q.brick) { for (const sd of sides.slice(0, 1)) for (let k = 0, n = Math.min(4, Math.floor((sd.l * Math.min(h, 12)) / 30)); k < n; k++) // (the front only, and few: small marks cost triangles the far views can't spare)
    { const t = (rng() - 0.5) * (sd.l - 2.4), y = y0 + 3.9 + rng() * Math.max(0.5, Math.min(h, 13) - 5), m = 2 + Math.floor(rng() * 2); for (let i = 0; i < m; i++) on(sd, t + (i % 2) * 0.24, y + i * 0.2, 0.012, 0.46, 0.15, 0.02, i === 1 ? light : dark, { noInk: true }); } extras.push("brick marks"); }
  // on the roof: a garden, a billboard, or the head of the stairs
  { const r = rng(), inn = q.inset(q.body, 1.4);
    if (inn.length >= 3) { const cx = inn.reduce((s, p) => s + p[0], 0) / inn.length, cz = inn.reduce((s, p) => s + p[1], 0) / inn.length;
      if (r < 0.16 && f <= 6) { for (let k = 0; k < 4; k++) { const p = inn[Math.floor(rng() * inn.length)], x = cx + (p[0] - cx) * (0.3 + rng() * 0.6), z = cz + (p[1] - cz) * (0.3 + rng() * 0.6); add(P("ball", x, top + 0.75, z, 1.3 + rng(), 1.0, 1.2 + rng(), k % 2 ? "leaf" : "leafDark")); add(P("box", x, top + 0.3, z, 1.2, 0.3, 1.2, "wood", { wonk: 0, noInk: true })); } extras.push("roof garden"); }
      else if (r < 0.3 && front && f >= 2 && f <= 8) { const t = PAINTED[Math.floor(rng() * PAINTED.length)], w = Math.min(front.l - 1, 6.5); on(front, 0, top + 2.3, -0.5, w + 0.4, 2.4, 0.2, 0x2a2622, { bold: true }); for (const s of [-1, 1]) on(front, s * (w / 2 - 0.4), top + 0.7, -0.6, 0.14, 1.4, 0.14, IRON, { noInk: true }); add(signPart(front.mx - front.nx * 0.38, top + 2.3, front.mz - front.nz * 0.38, w, 2.0, front.face, t, "#f2c14e", "#2a2622")); extras.push("billboard"); }
      else if (r < 0.52) { add(P("box", cx, top + 1.15, cz, 2.4, 2.3, 2.8, "white", { color: dark, wonk: 0, bold: true })); add(P("box", cx, top + 2.36, cz, 2.7, 0.14, 3.1, "roof", { wonk: 0 })); extras.push("stair head"); } }
  }
  // a sign painted big on a second street wall, on the worn and the middling streets
  if (sides[1] && sides[1].l > 8 && cls !== "high" && f >= 2 && rng() < 0.22) { const sd = sides[1], t = PAINTED[Math.floor(rng() * PAINTED.length)]; add(signPart(sd.mx + sd.nx * 0.03, y0 + Math.min(h - 1.6, 5.4), sd.mz + sd.nz * 0.03, Math.min(sd.l - 2, 6), 1.3, sd.face, t, "#2a2622", CREAM)); extras.push("painted sign"); } // (one board colour for all of them: every new colour of sign takes room on the sign sheet)
  return { roof, front: fr, extras };
}
