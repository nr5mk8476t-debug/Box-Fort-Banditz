// RB43: THE TRASHINGTON ODDITIES. Short, daft things that happen in the street for whoever is there to see them: somebody skateboards past and falls off, two men can't get a mattress through a door, a bush has boots on. Blake, about the duck family: "he wants many
// more unexpected, ridiculous and memorable moments of this kind". They pay nothing, hold nothing, stop nobody, and nothing announces them.
//
// This file decides WHAT happens, WHERE and WHEN, from the match's seed and the clock alone, so every machine writes the same diary and friends stood together see the same thing: nothing is sent. What each one looks like is src/oddities.ts.
import { MAP, YARD, YARD_PARTS, yardArena } from "./scene.js";
import { onRoad } from "./city.js";
import { Nav } from "./cops.js";
import { Walks } from "./walks.js";
import { CLOCK, timeOfDay } from "./clock.js";
import { WEATHER, forceAt, skyFor } from "./wet.js";

export type OddId = "skate" | "movers" | "bush" | "tourist" | "pigeons" | "balloons" | "paper" | "pizza" | "fridge" | "dogs" | "statue" | "nodog" | "boxes" | "tyre" | "cleaner" | "magician" | "tape" | "bride" | "knight" | "policeduck" | "hat" | "oranges" | "pull";
export interface OddKind { id: OddId; /** local = any day; rare = one at a time, minutes apart; legend = not every match */ tier: "local" | "rare" | "legend"; /** how long the thing itself lasts (s), without walking on and off */ dur: number; /** how fast they come and go (m/s); 0 = it is simply there */ pace: number; /** what it needs: a pavement, a front door, a wall with a good height, or two roofs */ at: "walk" | "door" | "wall" | "roofs"; /** metres of pavement */ room: number; weight: number; day?: boolean; night?: boolean; dry?: boolean }
const K = (id: OddId, tier: OddKind["tier"], dur: number, pace: number, at: OddKind["at"], room: number, weight: number, o: Partial<OddKind> = {}): OddKind => ({ id, tier, dur, pace, at, room, weight, ...o });
export const ODDS: OddKind[] = [
  K("skate", "local", 9, 4.6, "walk", 18, 5), K("movers", "local", 30, 1.1, "door", 10, 3), K("bush", "local", 26, 0, "wall", 10, 3), K("tourist", "local", 27, 1.3, "walk", 12, 3, { day: true }), K("pigeons", "local", 30, 1, "walk", 8, 2, { day: true, dry: true }),
  K("balloons", "local", 22, 1.2, "walk", 16, 3, { dry: true }), K("paper", "local", 17, 1.4, "walk", 18, 2, { dry: true }), K("pizza", "local", 15, 3.4, "walk", 14, 3), K("fridge", "local", 8, 1.5, "walk", 10, 2), K("dogs", "local", 15, 1.4, "walk", 16, 3),
  K("statue", "local", 45, 0, "wall", 6, 2, { day: true }), K("nodog", "local", 16, 1.1, "walk", 10, 2), K("boxes", "local", 20, 1, "walk", 10, 2), K("tyre", "local", 7, 4.4, "walk", 16, 2),
  /* (RB44) */ K("hat", "local", 17, 1.5, "walk", 20, 4, { dry: true }), K("oranges", "local", 15, 1.3, "walk", 18, 4), K("pull", "local", 26, 1.3, "door", 9, 3),
  K("cleaner", "rare", 40, 0, "wall", 8, 3, { day: true }), K("magician", "rare", 30, 0, "wall", 8, 3), K("tape", "rare", 19, 0, "roofs", 0, 6), K("bride", "rare", 9, 5.2, "walk", 18, 3),
  K("knight", "legend", 30, 1.2, "wall", 10, 1), K("policeduck", "legend", 18, 1, "walk", 16, 1),
];
const word = (globalThis as unknown as { location?: { search?: string } }).location?.search, q = typeof word === "string" ? new URLSearchParams(word) : null;
/** ?odd=0 = none; and none in the tests unless they ask (?odd=1) */
export const ODDLY = { on: q ? q.get("odd") !== "0" && !(q.has("test") && !q.has("odd")) : false };
export const ODD = {
  /** how many ordinary ones can be going on in the whole city at once, and the quiet after each before that place in the queue is used again (s) */
  locals: 5, quiet: [14, 46] as [number, number],
  /** a rare one: this long between two of them */
  rare: [95, 190] as [number, number],
  /** ... and how often a whole match has a legend in it */
  legend: 0.3,
  /** never nearer than this to another one (m), and how many others happen before the same one can come round again */
  apart: 55, again: 7,
  /** how far they walk on from, and how far off again, at most (m) */
  on: 30, off: 55,
};
/** a stretch of pavement walked from one end to the other: how far along each corner is */
export interface Trail { pts: [number, number][]; len: number[]; total: number }
/** Somewhere for one to happen. The trail runs past it; `a` is how far along the thing itself starts; `wall` = which side the buildings are on (+1 right of the way they walk, -1 left) and how far off */
export interface OddSite { trail: Trail; a: number; room: number; wall: number; off: number; /** a front door: how far along, and the wall's height there */ door?: { x: number; z: number; ry: number }; top: number; /** two roofs to swing between */ roofs?: { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }; x: number; z: number }
export interface Oddity { n: number; kind: OddKind; site: OddSite; /** the tick it starts, without the walking on */ t0: number; /** seconds of walking on before that and off after it */ on: number; off: number; /** 0..1: which way it goes this time */ luck: number; seed: number }

const trail = (pts: [number, number][]): Trail => { const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, len, total: len[len.length - 1] }; };
/** a place so many metres along a trail (past either end: straight on) */
export function alongTrail(t: Trail, s: number, out: { x: number; z: number; ux: number; uz: number }) { let i = 0; while (i < t.pts.length - 2 && t.len[i + 1] < s) i++; const a = t.pts[i], b = t.pts[i + 1], l = t.len[i + 1] - t.len[i] || 1, k = (s - t.len[i]) / l; out.ux = (b[0] - a[0]) / l; out.uz = (b[1] - a[1]) / l; out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k; return out; }

const rng = (seed: number) => { let s = (Math.imul(seed + 7, 2654435761) ^ 0x2f6e2b1) >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; };
let SITES: { walk: OddSite[]; door: OddSite[]; wall: OddSite[]; roofs: OddSite[] } | null = null;
/** every place one can happen (worked out once: the city never changes) */
export function oddSites() {
  if (SITES) return SITES; SITES = { walk: [], door: [], wall: [], roofs: [] }; if (MAP !== "city") return SITES;
  const nav = new Nav(yardArena(), YARD.half), walks = new Walks(nav), N = walks.nodes, dry = (ax: number, az: number, bx: number, bz: number) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l)); for (let k = 0; k <= n; k++) if (onRoad(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) return false; return true; };
  const off = new Map<string, boolean>(), ok = (a: number, b: number) => { const k = a < b ? `${a},${b}` : `${b},${a}`; let v = off.get(k); if (v === undefined) off.set(k, v = dry(N[a].x, N[a].z, N[b].x, N[b].z)); return v; };
  /** on from `b` (having come from `a`) along the pavement, never over a road, for so many metres */
  const on = (a: number, b: number, far: number): [number, number][] => { const out: [number, number][] = [], been = new Set([a, b]); let p = a, c = b, l = 0; while (l < far) { const ux = N[c].x - N[p].x, uz = N[c].z - N[p].z, next = N[c].to.filter((n) => !been.has(n) && ok(c, n) && Math.hypot(N[n].x - N[c].x, N[n].z - N[c].z) > 1).sort((m, n) => { const f = (q: number) => ((N[q].x - N[c].x) * ux + (N[q].z - N[c].z) * uz) / (Math.hypot(N[q].x - N[c].x, N[q].z - N[c].z) * Math.hypot(ux, uz) || 1); return f(n) - f(m) || m - n; })[0]; if (next === undefined) break; l += Math.hypot(N[next].x - N[c].x, N[next].z - N[c].z); been.add(next); p = c; c = next; out.push([N[c].x, N[c].z]); } return out; };
  const prisms = YARD_PARTS.filter((p) => p.shape === "prism" && p.solid && p.poly && p.y + p.h / 2 > 3), inside = (poly: [number, number][], x: number, z: number) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const topAt = (x: number, z: number) => { let t = 0; for (const p of prisms) if (Math.abs(x - p.x) <= p.w / 2 && Math.abs(z - p.z) <= p.d / 2 && p.y + p.h / 2 > t && inside(p.poly!, x, z)) t = p.y + p.h / 2; return t; };
  const doors = YARD_PARTS.filter((p) => p.shape === "art" && /^door/.test(p.art ?? "") && p.y < 2).map((p) => ({ x: p.x, z: p.z, ry: p.ry ?? 0 }));
  const shopDoors = YARD_PARTS.filter((p) => p.mat === "door").map((p) => ({ x: p.x, z: p.z }));
  for (let a = 0; a < N.length; a++) for (const b of N[a].to) { const A = N[a], B = N[b], l = Math.hypot(B.x - A.x, B.z - A.z); if (l < 14 || !ok(a, b) || Math.max(Math.abs(A.x), Math.abs(A.z), Math.abs(B.x), Math.abs(B.z)) > 140) continue;
    const ux = (B.x - A.x) / l, uz = (B.z - A.z) / l; if (Math.abs(ux) > 0.05 && Math.abs(uz) > 0.05) continue; // (the long straight pavements, not the alleys' wiggles)
    const back = on(b, a, ODD.on).reverse(), fore = on(a, b, ODD.off), T = trail([...back, [A.x, A.z], [B.x, B.z], ...fore]), a0 = T.len[back.length];
    /** how far to the buildings on that side, here (9 = none near) */
    const reach = (s: number, w: number) => { const x = A.x + ux * s, z = A.z + uz * s, nx = -uz * w, nz = ux * w; for (let d = 0.5; d < 5; d += 0.25) if (!nav.free(x + nx * d, z + nz * d)) return d + 0.25; return 9; };
    const site = (s: number, room: number, o: Partial<OddSite> = {}): OddSite => { const m = s + room / 2, r = reach(m, 1), q = reach(m, -1), w = r <= q ? 1 : -1; return { trail: T, a: a0 + s, room, wall: w, off: Math.min(r, q), top: 0, x: A.x + ux * m, z: A.z + uz * m, ...o }; };
    for (let s = 1; s + 12 <= l; s += 22) SITES.walk.push(site(s, Math.min(26, l - s)));
    for (let s = 4; s + 4 <= l; s += 17) { const q = site(s - 3, 6); if (q.off > 4) continue; let clear = true; for (let k = -3; k <= 3; k += 1) if (Math.abs(reach(s + k, q.wall) - q.off) > 0.3) clear = false; const nx = -uz * q.wall, nz = ux * q.wall, hx = q.x + nx * (q.off + 1), hz = q.z + nz * (q.off + 1); q.top = topAt(hx, hz); if (!clear || q.top < 5 || shopDoors.some((d) => Math.hypot(d.x - q.x, d.z - q.z) < 7)) continue; SITES.wall.push(q); }
    for (const d of doors) { const s = (d.x - A.x) * ux + (d.z - A.z) * uz, across = (d.x - A.x) * -uz + (d.z - A.z) * ux, nx = Math.sin(d.ry), nz = Math.cos(d.ry); if (s < 5 || s > l - 5 || Math.abs(across) < 1 || Math.abs(across) > 3.6 || Math.abs(nx * ux + nz * uz) > 0.1 || (nx * -uz + nz * ux) * across > 0) continue; let clear = true; for (let k = -1.5; k <= 1.5; k += 0.5) for (let e = 0.75; e < 2.2; e += 0.5) if (!nav.free(d.x + nx * e + ux * k, d.z + nz * e + uz * k)) clear = false; if (!clear) continue; SITES.door.push({ trail: T, a: a0 + s, room: 10, wall: Math.sign(across), off: Math.abs(across), top: topAt(d.x - nx, d.z - nz), door: d, x: d.x + nx * 1.5, z: d.z + nz * 1.5 }); } }
  // two roofs with a street between them: from the lower one to a taller (he hits the wall), or to one he can land on
  for (const mid of [0, 72, -72, 126, -126]) for (const along of [0, 1]) for (let t = -132; t <= 132; t += 5) { const at = (d: number): [number, number] => (along ? [t, mid + d] : [mid + d, t]), edge = (sg: number) => { for (let d = 4; d < 13; d += 0.25) { const h = topAt(...at(sg * d)); if (h > 3) { const same = topAt(...at(sg * (d + 1.6))) === h && topAt(...at(sg * (d + 3))) === h && (along ? topAt(t + 1.5, mid + sg * (d + 1)) === h && topAt(t - 1.5, mid + sg * (d + 1)) === h : topAt(mid + sg * (d + 1), t + 1.5) === h && topAt(mid + sg * (d + 1), t - 1.5) === h); return same ? { d: sg * d, h } : null; } } return null; };
    const p = edge(-1), q = edge(1); if (!p || !q) continue; for (const [f, g] of [[p, q], [q, p]]) { if (f.h < 6.5 || f.h > 15 || g.h < 5.5 || g.h > 24 || (g.h < f.h + 2.5 && g.h > f.h) || f.h - g.h > 5) continue; const [x0, z0] = at(f.d), [x1, z1] = at(g.d); SITES.roofs.push({ trail: trail([[x0, z0], [x1, z1]]), a: 0, room: 0, wall: 1, off: 0, top: g.h, roofs: { x0, y0: f.h, z0, x1, y1: g.h, z1 }, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }); } }
  return SITES;
}
// ---- the diary: written a little at a time, the same on every machine
/** (RB43.1) the page for a given moment goes by the weather as it was CHOSEN this many ticks before it. Everybody has only written as far as 20 seconds ahead, so a change of weather (and the time it takes to reach them) never touches a page somebody has already written: what is on carries on, in the rain,
 *  and whoever joins later writes the same pages from the same history. (They went by whatever was chosen when they happened to write it: a friend who joined after the host had made it rain had other people in his streets for the rest of the match) */
const LEAD = 30 * 60; const sig = (upTo: number) => WEATHER.log.filter((e, i) => !i || e[0] <= upTo * 60 - LEAD).map((e) => e.join()).join("|") + WEATHER.on;
interface Diary { seed: number; key: string; /** the weather it was written by, and which version of the history that was checked against */ by: string; rev: number; list: Oddity[]; free: number[]; rare: number; legend: number; upTo: number; r: () => number; last: OddId[]; n: number }
let DIARY: Diary | null = null;
const between = (r: () => number, [a, b]: [number, number]) => a + r() * (b - a);
function write(d: Diary, secs: number, slot: number): number { // one more, for this place in the queue, starting about `secs`
  const r = d.r, tier = slot < ODD.locals ? "local" : slot === ODD.locals ? "rare" : "legend", sites = oddSites(), tick = Math.round(secs * 60), when = timeOfDay(tick).phase, night = when === "night", wet = skyFor(forceAt(tick - LEAD), d.seed, tick + 600).rain > 0.1;
  const fit = (k: OddKind) => k.tier === tier && !(k.day && night) && !(k.night && !night) && !(k.dry && wet) && sites[k.at].length > 0, pool = ODDS.filter((k) => fit(k) && !d.last.includes(k.id)), from = pool.length ? pool : ODDS.filter(fit); if (!from.length) return secs + 30;
  let w = r() * from.reduce((s, k) => s + k.weight, 0), kind = from[0]; for (const k of from) { kind = k; if ((w -= k.weight) < 0) break; }
  const busy = d.list.filter((o) => o.t0 / 60 + o.kind.dur + o.off > secs - 5).map((o) => o.site), recent = d.list.slice(-9).map((o) => o.site); let site: OddSite | null = null, best = -1e9;
  for (let k = 0; k < 14; k++) { const s = sites[kind.at][Math.floor(r() * sites[kind.at].length)]; if (s.room < kind.room && kind.at === "walk") continue; const near = Math.max(Math.abs(s.x), Math.abs(s.z)), score = (near < 82 ? 30 : 0) - (busy.some((b) => Math.hypot(b.x - s.x, b.z - s.z) < ODD.apart) ? 500 : 0) - (recent.some((b) => Math.hypot(b.x - s.x, b.z - s.z) < 30) ? 60 : 0) + r() * 25; if (score > best) { best = score; site = s; } }
  if (!site || best < -300) return secs + 12;
  const on = kind.pace ? Math.min(ODD.on, site.a) / kind.pace : 0, out = Math.max(8, Math.min(ODD.off, site.trail.total - site.a - site.room)), off = kind.pace ? out / kind.pace : 20, t0 = secs + on;
  d.list.push({ n: d.n++, kind, site, t0: Math.round(t0 * 60), on, off, luck: r(), seed: Math.floor(r() * 1e6) }); d.last.push(kind.id); while (d.last.length > ODD.again) d.last.shift(); return t0 + kind.dur + off;
}
/** everything going on at this tick. (The same list each time: don't keep it) */
const NOW: Oddity[] = [];
export function odditiesAt(seed: number, tick: number): Oddity[] {
  NOW.length = 0; if (MAP !== "city") return NOW; const key = `${seed},${CLOCK.day},${CLOCK.night},${CLOCK.prep},${CLOCK.start},${CLOCK.rounds}`, secs = tick / 60; if (DIARY && DIARY.rev !== WEATHER.rev) { if (sig(DIARY.upTo) !== DIARY.by) DIARY = null; else DIARY.rev = WEATHER.rev; }
  if (!DIARY || DIARY.key !== key || secs < DIARY.upTo - 400) { const r = rng(seed * 31 + 5); DIARY = { seed, key, by: "", rev: WEATHER.rev, list: [], free: Array.from({ length: ODD.locals }, (_, i) => 8 + i * 13 + r() * 10), rare: between(r, ODD.rare) * 0.6, legend: r() < ODD.legend ? 200 + r() * 1100 : 1e9, upTo: 0, r, last: [], n: 0 }; }
  const d = DIARY; if (d.upTo < secs + 20) { for (;;) { let k = -1, at = secs + 20; d.free.forEach((f, i) => { if (f < at) { at = f; k = i; } }); if (d.rare < at) { at = d.rare; k = ODD.locals; } if (d.legend < at) { at = d.legend; k = ODD.locals + 1; } if (k < 0) break; const end = write(d, at, k); if (k < ODD.locals) d.free[k] = end + between(d.r, ODD.quiet); else if (k === ODD.locals) d.rare = end + between(d.r, ODD.rare); else d.legend = 1e9; } d.upTo = secs + 20; d.by = sig(d.upTo); while (d.list.length > 40) d.list.shift(); }
  for (const o of d.list) { const t = (tick - o.t0) / 60; if (t > -o.on && t < o.kind.dur + o.off + 30) NOW.push(o); } return NOW;
}
/** (pictures and tests) put one on: this kind, at the place for it nearest here, its thing starting `inSecs` from now */
export function stageOddity(id: OddId, x: number, z: number, tick: number, inSecs = 0, luck = 0.5): Oddity { const kind = ODDS.find((k) => k.id === id)!, list = oddSites()[kind.at].filter((s) => kind.at !== "walk" || s.room >= kind.room), site = list.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) <= Math.hypot(b.x - x, b.z - z) ? a : b)); return { n: 900000 + tick, kind, site, t0: tick + Math.round(inSecs * 60), on: kind.pace ? Math.min(ODD.on, site.a) / kind.pace : 0, off: kind.pace ? Math.max(8, Math.min(ODD.off, site.trail.total - site.a - site.room)) / kind.pace : 20, luck, seed: 7 }; }
