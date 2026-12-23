// WHERE PEOPLE WALK (RB17). A little map of the city's pavements for anyone who walks about with somewhere to go:
// the police on patrol now, the pedestrians next. Blake: the cops "need to be roaming around... observing people";
// the pedestrians should each have "their own pathing".
//
// A node is a spot on a pavement (a corner, a crossing, a place round the roundabout). An edge joins two nodes with a
// straight, clear walk between them: along a pavement, or over a road at a corner (the crossings). Routes are found
// on this small graph, never on the big half-metre grid, so choosing one costs next to nothing.
import { SQUARE, SQ_ROAD, onRect } from "./square.js";
import { CITY, buildCity, type Pt } from "./city.js";

/** the alleys' two ends (worked out once: the plan never changes) */
let ALLEYS: [Pt, Pt][] | null = null;
function alleyEnds(): [Pt, Pt][] {
  if (ALLEYS) return ALLEYS;
  ALLEYS = [];
  for (const a of buildCity().alleys) {
    // (the two SHORT sides of its outline are its mouths)
    const e = a.poly.map((p, i) => { const q = a.poly[(i + 1) % a.poly.length]; return { m: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as Pt, l: Math.hypot(q[0] - p[0], q[1] - p[1]) }; }).sort((p, q) => p.l - q.l);
    if (e.length >= 2) ALLEYS.push([e[0].m, e[1].m]);
  }
  return ALLEYS;
}
import type { Nav } from "./cops.js";

export interface WalkNode { x: number; z: number; to: number[] }

export class Walks {
  readonly nodes: WalkNode[] = [];
  constructor(nav: Nav) {
    // the pavements run this far either side of each street's middle
    const lines: number[] = [], AV = 5.9, R1 = 72 - 4.7;
    for (const [mid, off] of [[0, 5.9], [72, 4.7], [126, 4.7]] as const) for (const s of [-1, 1]) for (const e of [-1, 1]) { const v = s * mid + e * off; if (!lines.includes(v)) lines.push(v); }
    lines.sort((a, b) => a - b);
    const id = new Map<string, number>();
    const add = (x: number, z: number): number => { if (!nav.free(x, z)) return -1; const n = this.nodes.push({ x, z, to: [] }) - 1; id.set(`${x},${z}`, n); return n; };
    const join = (a: number, b: number) => {
      if (a < 0 || b < 0 || a === b || this.nodes[a].to.includes(b)) return;
      if (!nav.clearLine(this.nodes[a].x, this.nodes[a].z, this.nodes[b].x, this.nodes[b].z)) return;
      this.nodes[a].to.push(b); this.nodes[b].to.push(a);
    };
    for (const x of lines) for (const z of lines) add(x, z);
    // along every pavement line: each spot to the next one that can be walked to
    for (const v of lines) for (let k = 0; k + 1 < lines.length; k++) {
      join(id.get(`${lines[k]},${v}`) ?? -1, id.get(`${lines[k + 1]},${v}`) ?? -1);
      join(id.get(`${v},${lines[k]}`) ?? -1, id.get(`${v},${lines[k + 1]}`) ?? -1);
    }
    // round the roundabout's outer pavement, and from it up each avenue's two pavements
    const r = CITY.roadOut + 1.25, ring: number[] = [];
    for (let k = 0; k < 24; k++) { const [x, z] = SQUARE ? onRect((k * Math.PI) / 12, SQ_ROAD[0] + 1.25, SQ_ROAD[1] + 1.25) : [Math.cos((k * Math.PI) / 12) * r, Math.sin((k * Math.PI) / 12) * r]; ring.push(add(Math.round(x * 100) / 100, Math.round(z * 100) / 100)); }
    ring.forEach((n, k) => join(n, ring[(k + 1) % ring.length]));
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      const a = add(e * AV, s * ((SQUARE ? SQ_ROAD[1] + 1.25 : r) + 0.4)), b = add(s * ((SQUARE ? SQ_ROAD[0] + 1.25 : r) + 0.4), e * AV);
      join(a, id.get(`${e * AV},${s * R1}`) ?? -1); join(b, id.get(`${s * R1},${e * AV}`) ?? -1);
      for (const n of [a, b]) if (n >= 0) { // onto the ring: the two nearest places on it
        const near = ring.filter((q) => q >= 0).sort((p, q) => this.d(n, p) - this.d(n, q)).slice(0, 2);
        for (const q of near) join(n, q);
      }
    }
    // the alleys (Blake: "cross roads and use alleys"): in one mouth and out the other, each mouth joined to the pavements near it
    const liveNow = this.nodes.map((_, i) => i).filter((i) => this.nodes[i].to.length > 0);
    for (const [p, q] of alleyEnds()) {
      const ends = [p, q].map(([x, z], k) => { const o = k ? p : q, l = Math.hypot(x - o[0], z - o[1]) || 1; return add(Math.round((x + ((x - o[0]) / l) * 1.6) * 100) / 100, Math.round((z + ((z - o[1]) / l) * 1.6) * 100) / 100); });
      if (ends[0] < 0 || ends[1] < 0) continue;
      // (an alley has dumpsters and fences in it: the way through is found once on the big grid, and its corners become places)
      const way = nav.path(this.nodes[ends[0]].x, this.nodes[ends[0]].z, this.nodes[ends[1]].x, this.nodes[ends[1]].z, 40000);
      if (!way || way.length > 12) continue;
      let prev = ends[0];
      for (let k = 0; k < way.length - 1; k++) { const n = add(Math.round(way[k][0] * 100) / 100, Math.round(way[k][1] * 100) / 100); if (n < 0) continue; join(prev, n); prev = n; }
      join(prev, ends[1]);
      if (!this.nodes[ends[0]].to.length || !this.nodes[ends[1]].to.length) continue;
      for (const e of ends) for (const n of liveNow.slice().sort((a, b) => this.d(e, a) - this.d(e, b)).slice(0, 8)) if (this.d(e, n) < 70 && (Math.abs(this.nodes[e].x - this.nodes[n].x) < 1.5 || Math.abs(this.nodes[e].z - this.nodes[n].z) < 1.5)) join(e, n); // (along the pavement it opens onto, not slantwise over the road)
    }
    this.prune();
  }
  /** keep only the biggest joined-up part (a few spots on the plaza join each other and nothing else) */
  private prune() {
    const comp = new Int32Array(this.nodes.length).fill(-1), size: number[] = [];
    this.nodes.forEach((_, s) => {
      if (comp[s] >= 0) return;
      const c = size.push(0) - 1, q = [s]; comp[s] = c;
      while (q.length) { const u = q.pop()!; size[c]++; for (const v of this.nodes[u].to) if (comp[v] < 0) { comp[v] = c; q.push(v); } }
    });
    const big = size.indexOf(Math.max(...size));
    this.nodes.forEach((n, i) => { if (comp[i] !== big) n.to = []; });
    this.live = this.nodes.map((_, i) => i).filter((i) => this.nodes[i].to.length > 0);
  }
  /** every node that's part of the map */
  live: number[] = [];
  private d(a: number, b: number): number { return Math.hypot(this.nodes[a].x - this.nodes[b].x, this.nodes[a].z - this.nodes[b].z); }
  /** the nearest node to a spot */
  near(x: number, z: number): number {
    let best = 0, bd = Infinity;
    this.nodes.forEach((n, i) => { const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (n.to.length && d < bd) { bd = d; best = i; } });
    return best;
  }
  /** The way from one node to another (the nodes to walk through, both ends included), or just [from] if there is none. */
  route(from: number, to: number): number[] {
    const n = this.nodes.length, cost = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    cost[from] = 0;
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && cost[i] < Infinity && (u < 0 || cost[i] < cost[u])) u = i;
      if (u < 0 || u === to) break;
      done[u] = 1;
      for (const v of this.nodes[u].to) { const c = cost[u] + this.d(u, v); if (c < cost[v]) { cost[v] = c; prev[v] = u; } }
    }
    if (cost[to] === Infinity) return [from];
    const out: number[] = [];
    for (let k = to; k >= 0; k = prev[k]) out.unshift(k);
    return out;
  }
}
