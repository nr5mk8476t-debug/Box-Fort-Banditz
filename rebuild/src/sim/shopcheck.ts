// Measuring a shop's floorplan before anyone decorates it (RB2; Blake's rules in docs/rebuild/shops-plan.md):
// can you get to every loot spot and out by every door, how wide is the tightest point on the way, is there a second
// way round, can the centrepiece be carried out, and what can the keeper see from their post.
// It works on the plan alone (a 10 cm grid), so it runs headless in the tests and in the report that draws the plans.
import { solids, doorPoints, inShop, type Door, type Fixture, type LootSpot, type Post, type ShopPlan } from "./shops.js";
import { LOOT, carryRadius, kindOf } from "./loot.js";
import { PLAYER } from "../../../shared/src/constants.js";
import { GRAB_REACH } from "./sim.js";

export const CELL = 0.1, MARGIN = 2.4;
/** anything taller than a step blocks your feet */
const STEP = PLAYER.stepHeight;
export const BODY = PLAYER.radius;
/** two players passing shoulder to shoulder */
export const TWO_ABREAST = PLAYER.radius * 4;

export interface Grid { w: number; h: number; u0: number; v0: number; clear: Float32Array }
export interface Route { ok: boolean; length: number; /** the tightest clear WIDTH on the widest way there (m) */ width: number; cells: number[] }

export function makeGrid(p: ShopPlan): Grid {
  const u0 = -MARGIN, v0 = -MARGIN, w = Math.ceil((p.W + MARGIN * 2) / CELL), h = Math.ceil((p.D + MARGIN * 2) / CELL);
  const blocked = new Uint8Array(w * h);
  for (const f of solids(p)) {
    if ((f.y ?? 0) + f.h <= STEP || (f.y ?? 0) >= 1.9) continue; // (a step you walk up; or something overhead: an upper floor)
    const i0 = Math.max(0, Math.floor((f.u - u0) / CELL)), i1 = Math.min(w - 1, Math.ceil((f.u + f.w - u0) / CELL) - 1);
    const j0 = Math.max(0, Math.floor((f.v - v0) / CELL)), j1 = Math.min(h - 1, Math.ceil((f.v + f.d - v0) / CELL) - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) blocked[j * w + i] = 1;
  }
  // outside the walls only a pocket in front of each door is open: a route "out by the back door" has to go THROUGH the shop
  const outs = p.doors.map((d) => doorPoints(p, d).outside);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = u0 + (i + 0.5) * CELL, v = v0 + (j + 0.5) * CELL;
    if (u > -0.3 && u < p.W + 0.3 && v > -0.3 && v < p.D + 0.3) { if (p.cuts && u > 0 && u < p.W && v > 0 && v < p.D && !inShop(p, u, v)) blocked[j * w + i] = 1; continue; } // (a neighbour's piece of the rectangle)
    if (!outs.some(([du, dv]) => Math.hypot(u - du, v - dv) < 2.1)) blocked[j * w + i] = 1;
  }
  // distance to the nearest blocked cell (two-pass chamfer, in metres)
  const clear = new Float32Array(w * h).fill(1e9), D1 = CELL, D2 = CELL * Math.SQRT2;
  for (let k = 0; k < w * h; k++) if (blocked[k]) clear[k] = 0;
  const relax = (k: number, n: number, d: number) => { if (clear[n] + d < clear[k]) clear[k] = clear[n] + d; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i;
    if (i > 0) relax(k, k - 1, D1);
    if (j > 0) { relax(k, k - w, D1); if (i > 0) relax(k, k - w - 1, D2); if (i < w - 1) relax(k, k - w + 1, D2); }
  }
  for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) {
    const k = j * w + i;
    if (i < w - 1) relax(k, k + 1, D1);
    if (j < h - 1) { relax(k, k + w, D1); if (i < w - 1) relax(k, k + w + 1, D2); if (i > 0) relax(k, k + w - 1, D2); }
  }
  return { w, h, u0, v0, clear };
}
export const cellOf = (g: Grid, u: number, v: number) => Math.max(0, Math.min(g.h - 1, Math.round((v - g.v0) / CELL - 0.5))) * g.w + Math.max(0, Math.min(g.w - 1, Math.round((u - g.u0) / CELL - 0.5)));
export const posOf = (g: Grid, k: number): [number, number] => [g.u0 + ((k % g.w) + 0.5) * CELL, g.v0 + (Math.floor(k / g.w) + 0.5) * CELL];

/** Shortest way from a to b for a body of radius r (optionally keeping out of a disc). Dijkstra on the grid. */
export function path(g: Grid, a: number, b: number, r: number, avoid?: { u: number; v: number; r: number }, endSlack = 0): Route {
  const n = g.w * g.h, dist = new Float32Array(n).fill(1e9), from = new Int32Array(n).fill(-1);
  const [bu, bv] = posOf(g, b);
  const okCell = (k: number) => {
    // (the last step up to a shelf is as tight as the shelf makes it: only a body has to fit there)
    if (g.clear[k] < r) { if (!endSlack || g.clear[k] < BODY + 0.04) return false; const [u, v] = posOf(g, k); if (Math.hypot(u - bu, v - bv) > endSlack) return false; }
    if (avoid) { const [u, v] = posOf(g, k); if (Math.hypot(u - avoid.u, v - avoid.v) < avoid.r + r) return false; }
    return true;
  };
  if (!okCell(a) || !okCell(b)) return { ok: false, length: 0, width: 0, cells: [] };
  // a bucket queue (steps are 1 or 1.414 cells; distances are kept in tenths of a cell)
  const buckets: number[][] = [];
  const push = (k: number, d: number) => { const bi = Math.round(d * 10); (buckets[bi] ??= []).push(k); };
  dist[a] = 0; push(a, 0);
  for (let bi = 0; bi < buckets.length; bi++) {
    const bucket = buckets[bi];
    if (!bucket) continue;
    for (let q = 0; q < bucket.length; q++) {
      const k = bucket[q];
      if (Math.round(dist[k] * 10) !== bi) continue;
      if (k === b) { bi = buckets.length; break; }
      const i = k % g.w, j = Math.floor(k / g.w);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= g.w || nj >= g.h) continue;
        const nk = nj * g.w + ni;
        if (!okCell(nk)) continue;
        const nd = dist[k] + (di && dj ? 1.414 : 1);
        if (nd < dist[nk]) { dist[nk] = nd; from[nk] = k; push(nk, nd); }
      }
    }
  }
  if (dist[b] >= 1e9) return { ok: false, length: 0, width: 0, cells: [] };
  const cells: number[] = [];
  let width = 1e9;
  for (let k = b; k !== -1; k = from[k]) { cells.push(k); if (endSlack) { const [u, v] = posOf(g, k); if (Math.hypot(u - bu, v - bv) <= endSlack) continue; } if (g.clear[k] * 2 < width) width = g.clear[k] * 2; }
  cells.reverse();
  return { ok: true, length: dist[b] * CELL, width, cells };
}

// ---- for the MATCH (RB22.7). `path` above was written for checking a floorplan once: it looks at every square nearer
// than the goal and makes two arrays the size of the shop each time. Staff chasing somebody ask for a way several
// times a second: measured in RIVET (85 thousand squares), 4.2 ms a call and 12.6 ms to make the grid the first time.
const GRIDS = new WeakMap<ShopPlan, Grid>();
/** a plan's grid, made once however many matches use it */
export function gridOf(p: ShopPlan): Grid { let g = GRIDS.get(p); if (!g) { g = makeGrid(p); GRIDS.set(p, g); } return g; }
let wG = new Float32Array(0), wFrom = new Int32Array(0), wStamp = new Uint32Array(0), wDone = new Uint32Array(0), wGen = 0;
const wHeap: number[] = [], wF: number[] = [];
/** A way from a to b for a body of radius `r`, found by heading for b (A*). The same squares are open as in `path`
 *  (with `endSlack`, the last stretch to the goal may be as tight as a body). Returns the squares, or null. */
export function way(g: Grid, a: number, b: number, r: number, endSlack = 0): number[] | null {
  const n = g.w * g.h, w = g.w;
  if (wG.length < n) { wG = new Float32Array(n); wFrom = new Int32Array(n); wStamp = new Uint32Array(n); wDone = new Uint32Array(n); wGen = 0; }
  const gen = ++wGen, bi = b % w, bj = (b / w) | 0, slack2 = endSlack * endSlack, tight = BODY + 0.04, clear = g.clear;
  const ok = (k: number): boolean => {
    if (clear[k] >= r) return true;
    if (!endSlack || clear[k] < tight) return false;
    const du = ((k % w) - bi) * CELL, dv = (((k / w) | 0) - bj) * CELL;
    return du * du + dv * dv <= slack2;
  };
  if (!ok(a) || !ok(b)) return null;
  const h = (k: number) => { const di = Math.abs((k % w) - bi), dj = Math.abs(((k / w) | 0) - bj); return Math.max(di, dj) + 0.4142 * Math.min(di, dj); };
  const heap = wHeap, f = wF; heap.length = 0; f.length = 0;
  const push = (k: number, fk: number) => { let c = heap.length; heap.push(k); f.push(fk); while (c > 0) { const p = (c - 1) >> 1; if (f[p] <= f[c]) break; const tk = heap[p], tf = f[p]; heap[p] = heap[c]; f[p] = f[c]; heap[c] = tk; f[c] = tf; c = p; } };
  const pop = (): number => { const top = heap[0], lk = heap.pop()!, lf = f.pop()!; if (heap.length) { heap[0] = lk; f[0] = lf; let c = 0; for (;;) { const l = c * 2 + 1, rr = l + 1; let m = c; if (l < heap.length && f[l] < f[m]) m = l; if (rr < heap.length && f[rr] < f[m]) m = rr; if (m === c) break; const tk = heap[m], tf = f[m]; heap[m] = heap[c]; f[m] = f[c]; heap[c] = tk; f[c] = tf; c = m; } } return top; };
  wStamp[a] = gen; wG[a] = 0; wFrom[a] = -1; push(a, h(a));
  let found = false;
  while (heap.length) {
    const k = pop();
    if (k === b) { found = true; break; }
    if (wDone[k] === gen) continue;
    wDone[k] = gen;
    const i = k % w, j = (k / w) | 0, gk = wG[k];
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= w || nj >= g.h) continue;
      const q = nj * w + ni;
      if (wDone[q] === gen || !ok(q)) continue;
      const ng = gk + (di && dj ? 1.4142 : 1);
      if (wStamp[q] === gen && ng >= wG[q]) continue;
      wStamp[q] = gen; wG[q] = ng; wFrom[q] = k; push(q, ng + h(q));
    }
  }
  if (!found) return null;
  const cells: number[] = [];
  for (let k = b; k !== -1; k = wFrom[k]) cells.push(k);
  return cells.reverse();
}

/** The WIDEST way from a to b: the largest body that can make it, and that route. */
export function widest(g: Grid, a: number, b: number, endSlack = 0): Route {
  let lo = 0.15, hi = 3, best: Route = path(g, a, b, lo, undefined, endSlack);
  if (!best.ok) return best;
  for (let it = 0; it < 12; it++) {
    const mid = (lo + hi) / 2, r = path(g, a, b, mid, undefined, endSlack);
    if (r.ok) { lo = mid; best = r; } else hi = mid;
  }
  return { ...best, width: lo * 2 };
}

/** Where you stand to take a thing: the nearest floor a body fits on, within arm's reach of the spot. */
export function standFor(g: Grid, s: LootSpot, r = BODY): number {
  let best = -1, bd = 1e9;
  const R = Math.ceil(GRAB_REACH / CELL), ci = Math.round((s.u - g.u0) / CELL - 0.5), cj = Math.round((s.v - g.v0) / CELL - 0.5);
  for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
    const i = ci + di, j = cj + dj;
    if (i < 0 || j < 0 || i >= g.w || j >= g.h) continue;
    const k = j * g.w + i, d = Math.hypot(di, dj) * CELL;
    if (d > GRAB_REACH - 0.3 || g.clear[k] < r + 0.05) continue;
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}

/** Can someone at `post` see a point? Their eyes are at 1.5 m; anything taller than the sight line at that point hides it. */
export function sees(p: ShopPlan, post: Post, u: number, v: number, y: number, fov = Math.PI * 2 / 3, range = 16): boolean {
  const du = u - post.u, dv = v - post.v, d = Math.hypot(du, dv);
  if (d > range) return false;
  const fl = Math.hypot(post.face[0], post.face[1]);
  if (d > 0.5 && (du * post.face[0] + dv * post.face[1]) / (d * fl) < Math.cos(fov / 2)) return false;
  const fx = solids(p), n = Math.ceil(d / 0.08);
  for (let i = 1; i < n; i++) {
    const t = i / n, su = post.u + du * t, sv = post.v + dv * t, sy = 1.5 + (y - 1.5) * t;
    if ((1 - t) * d < 0.45) break; // the last step is the thing's own shelf
    for (const f of fx) if (f.kind !== "fence" && (f.y ?? 0) < 1.9 && f.h > sy && su >= f.u && su <= f.u + f.w && sv >= f.v && sv <= f.v + f.d) return false;
  }
  return true;
}

/** How far the keeper can see along each direction of their view (for drawing the cone). */
export function viewFan(p: ShopPlan, post: Post, fov = Math.PI * 2 / 3, range = 14, rays = 80): [number, number][] {
  const base = Math.atan2(post.face[1], post.face[0]), fx = solids(p).filter((f) => f.kind !== "fence" && f.h >= 1.4 && (f.y ?? 0) < 1.9), out: [number, number][] = [];
  for (let i = 0; i <= rays; i++) {
    const a = base - fov / 2 + (fov * i) / rays, cu = Math.cos(a), cv = Math.sin(a);
    let d = 0;
    outer: for (; d < range; d += 0.1) {
      const su = post.u + cu * d, sv = post.v + cv * d;
      for (const f of fx) if (su >= f.u && su <= f.u + f.w && sv >= f.v && sv <= f.v + f.d) break outer;
    }
    out.push([post.u + cu * d, post.v + cv * d]);
  }
  return out;
}

export interface LootReport { spot: LootSpot; name: string; carry: string; reachable: boolean; width: number; length: number; secondWay: boolean; seenByKeeper: boolean; seenByGuard: boolean; stand: [number, number] | null }
export interface ExitReport { door: Door; route: Route; /** the widest the centrepiece's way out by this door is (m); 0 = it can't */ bulkyWidth: number }
export interface ShopReport {
  plan: ShopPlan; grid: Grid;
  loot: LootReport[]; exits: ExitReport[];
  /** the widest way from the entrance to the centrepiece: the main aisle's tightest point (m) */
  mainAisle: number;
  centre: LootReport;
  /** the centrepiece needs this much width (m) */
  bulkyNeeds: number;
  problems: string[];
}

export function analyse(p: ShopPlan): ShopReport {
  const g = makeGrid(p), problems: string[] = [];
  const entrance = p.doors[0], ep = doorPoints(p, entrance), start = cellOf(g, ep.outside[0], ep.outside[1]);
  const lootReport = (s: LootSpot): LootReport => {
    const kind = LOOT[kindOf(s.item)], st = standFor(g, s), eyeY = (s.y ?? 0) + kind.size[1] * 0.75;
    const r: LootReport = { spot: s, name: kind.name, carry: kind.carry, reachable: false, width: 0, length: 0, secondWay: false, seenByKeeper: !p.unmanned && sees(p, p.keeper, s.u, s.v, eyeY), seenByGuard: !!p.guard && sees(p, p.guard, s.u, s.v, eyeY), stand: st < 0 ? null : posOf(g, st) };
    if (st < 0) { problems.push(`${kind.name}: nowhere to stand within reach`); return r; }
    const w = widest(g, start, st, 1.3);
    if (!w.ok) { problems.push(`${kind.name}: can't be reached from the entrance`); return r; }
    r.reachable = true; r.width = w.width; r.length = path(g, start, st, BODY).length;
    // a second way: with someone standing in the middle of the shortest route, can you still get there?
    const short = path(g, start, st, BODY), mid = short.cells[Math.floor(short.cells.length * 0.5)], [mu, mv] = posOf(g, mid);
    r.secondWay = short.length < 5 || path(g, start, st, BODY, { u: mu, v: mv, r: 0.6 }).ok;
    if (!p.nook && !r.secondWay && !s.optional && !behindTheCounter(p, r.stand!)) problems.push(`${kind.name}: only one way in (a dead end on a required route)`);
    if (w.width < BODY * 2 + 0.3) problems.push(`${kind.name}: the way there is only ${w.width.toFixed(2)} m wide`);
    return r;
  };
  const loot = p.loot.map(lootReport), centre = lootReport(p.centre);
  const bulkyNeeds = carryRadius(LOOT[kindOf(p.centre.item)]) * 2;
  const cStand = centre.stand ? cellOf(g, centre.stand[0], centre.stand[1]) : -1;
  const exits: ExitReport[] = p.doors.map((door) => {
    const dp = doorPoints(p, door), out = cellOf(g, dp.outside[0], dp.outside[1]);
    const route = door === entrance ? path(g, start, cellOf(g, dp.inside[0], dp.inside[1]), 0.2) : widest(g, start, out);
    if (door === entrance) route.width = door.w;
    if (!route.ok) problems.push(`the ${door.name} can't be reached from the entrance`);
    return { door, route, bulkyWidth: cStand < 0 ? 0 : widest(g, out, cStand, 1.3).width };
  });
  if (p.doors.length < 2 && !p.nook) problems.push("only one door: no second route");
  if (!exits.some((e) => e.bulkyWidth >= bulkyNeeds)) problems.push(`the ${LOOT[kindOf(p.centre.item)].name} (needs ${bulkyNeeds.toFixed(1)} m) can't be carried out by any door`);
  const mainAisle = centre.width;
  if (mainAisle < TWO_ABREAST) problems.push(`the main aisle is ${mainAisle.toFixed(2)} m at its tightest: two players can't pass (${TWO_ABREAST.toFixed(2)} m)`);
  return { plan: p, grid: g, loot, exits, mainAisle, centre, bulkyNeeds, problems };
}

/** Staff-only floor: a single way in is by design there (the counter is the point). */
function behindTheCounter(p: ShopPlan, at: [number, number]): boolean {
  return p.staff.some((r) => at[0] >= r.u && at[0] <= r.u + r.w && at[1] >= r.v && at[1] <= r.v + r.d);
}

export type { Fixture };
/** (RB39.5) which squares a body of this radius can walk between, a number for each piece of floor (-1: too tight to stand in). Kept with the grid; one radius is all the staff use */
const ROOMS = new WeakMap<Grid, Int32Array>();
export function pieces(g: Grid, r: number): Int32Array {
  let c = ROOMS.get(g); if (c) return c; c = new Int32Array(g.w * g.h).fill(-1); ROOMS.set(g, c); let n = 0; const st: number[] = [];
  for (let k = 0; k < c.length; k++) { if (c[k] >= 0 || g.clear[k] < r) continue; c[k] = n; st.push(k); while (st.length) { const q = st.pop()!, i = q % g.w; for (const [d, ok] of [[1, i < g.w - 1], [-1, i > 0], [g.w, q + g.w < c.length], [-g.w, q >= g.w]] as const) if (ok && c[q + d] < 0 && g.clear[q + d] >= r) { c[q + d] = n; st.push(q + d); } } n++; }
  return c;
}
/** The nearest square to `k` (within `far` metres) that somebody stood at `from` could walk to. -1: none. For getting as near as you can to somebody pressed into a corner, or out in the street */
export function nearest(g: Grid, k: number, from: number, r: number, far = 3.2): number {
  const c = pieces(g, r), at = (q: number, like: number): number => { const i0 = q % g.w, j0 = (q / g.w) | 0, R = Math.ceil(far / CELL); let best = -1, bd = Infinity; for (let m = 0; m <= R && m <= bd; m++) for (let a = -m; a <= m; a++) for (const [i, j] of m ? [[i0 + a, j0 - m], [i0 + a, j0 + m], [i0 - m, j0 + a], [i0 + m, j0 + a]] : [[i0, j0]]) { if (i < 0 || j < 0 || i >= g.w || j >= g.h) continue; const s = j * g.w + i; if (c[s] < 0 || (like >= 0 && c[s] !== like)) continue; const d = Math.hypot(i - i0, j - j0); if (d < bd) { bd = d; best = s; } } return best; };
  const a = c[from] >= 0 ? from : at(from, -1); return a < 0 ? -1 : at(k, c[a]);
}
