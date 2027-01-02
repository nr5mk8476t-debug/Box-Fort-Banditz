// RB44: WHAT THE CITY SOUNDS LIKE WHERE YOU ARE STANDING. Blake: "Trashington looks considerably more alive than it sounds."
// Five recordings of places (assets/audio/rb44, his pack), and there is only ever one of them on, or two for the second and a half while one gives way to the next. Over them, now and then, something a real thing near you does: a lid comes down on a dumpster round the corner, a can drops in a machine, thunder if it is really storming.
// `zoneAt`, `loudness`, `Settle` and `Life` decide, and know no browser (test/scape.test.ts). `Scape` plays what they say. It is each player's own: nothing about it is sent.
import { audioOn, playLoop, unpack, type Loop } from "./audio.js"; import { CITY_PLAN, MAP, PLACED, YARD } from "./sim/scene.js"; import { SQUARE } from "./sim/square.js"; import { underfoot } from "./sim/surface.js"; import { toPlan, inShop } from "./sim/shops.js"; import { inPlot } from "./sim/forts.js"; import type { Pt } from "./sim/city.js";
export type Zone = "avenue" | "square" | "alley" | "park" | "night";
/** each place: its recording, how long it is before it comes round (s), and how loud it sits (dB). The sparrows are short sounds in a lot of quiet, so they are turned up further */
export const BEDS: Record<Zone, { file: string; secs: number; db: number }> = { avenue: { file: "day_avenue", secs: 30.4, db: -7 }, square: { file: "central_square_crowd", secs: 26.4, db: -7 }, alley: { file: "alley_drips_and_vents", secs: 24.4, db: -7 }, park: { file: "park_sparrows", secs: 25.4, db: -1 }, night: { file: "night_rooftops", secs: 28.4, db: -7 } };
export const SCAPE = { /** a new place counts once you have been in it this long (s): a doorway or a kerb doesn't flick between two */ settle: 0.7, /** one gives way to the next over this long (s) */ cross: 1.6, /** the crowd is round the market, out to here (m) */ square: 38, /** kept ready this many, unpacked; the rest are let go */ kept: 2, /** unpacked at half the samples: it is a murmur under everything else */ rate: 24000 };
let lanes: { poly: readonly Pt[]; x0: number; x1: number; z0: number; z1: number }[] | null = null;
const within = (p: readonly Pt[], x: number, z: number) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
/** between two buildings, or under one */
export function inAlley(x: number, z: number): boolean { lanes ??= [...(CITY_PLAN?.alleys ?? []), ...(CITY_PLAN?.arches ?? [])].map((a) => ({ poly: a.poly, x0: Math.min(...a.poly.map((p) => p[0])), x1: Math.max(...a.poly.map((p) => p[0])), z0: Math.min(...a.poly.map((p) => p[1])), z1: Math.max(...a.poly.map((p) => p[1])) })); return lanes.some((a) => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1 && within(a.poly, x, z)); }
/** whose sound this spot has. By night the alleys keep their own, and everywhere else is the rooftops */
export function zoneAt(x: number, z: number, o: { night: boolean; open: boolean }): Zone {
  if (MAP !== "city") return o.night ? "night" : "avenue"; if (inAlley(x, z) || PLACED.some((s) => s.plan.through && inShop(s.plan, ...toPlan(s, x, z)))) return "alley"; if (o.night) return "night"; const d = Math.hypot(x, z), home = YARD.forts.some((f) => inPlot(f, x, z));
  if (d < SCAPE.square && o.open) return "square"; if (!home && /grass|dirt|leaves/.test(underfoot(x, z)) && (d > 44 || !SQUARE)) return "park"; return "avenue";
}
/** what it is like there, for how loud */
export interface Air { /** seconds */ t: number; zone: Zone; /** is the city to be heard at all? */ on: boolean; /** under a roof: the walls take the top off it (`setInterior`), and it is quieter */ indoors: boolean; rain: number; /** there is music */ tune: boolean; /** the police are after you: everything else steps back a little */ chased: boolean; /** the title, behind its own tune */ menu?: boolean }
export const loudness = (a: Air): number => (!a.on ? 0 : 10 ** (BEDS[a.zone].db / 20) * (a.indoors ? 0.5 : 1) * (1 - 0.35 * Math.min(1, a.rain)) * (a.tune ? 0.75 : 1) * (a.chased ? 0.7 : 1) * (a.menu ? 0.45 : 1));
/** the place you are in, once you have stopped dithering on its edge */
export class Settle { now: Zone | null = null; private next: Zone | null = null; private since = 0; step(z: Zone, t: number): Zone { if (this.now === null) return (this.now = z); if (z === this.now) { this.next = null; return z; } if (this.next !== z) { this.next = z; this.since = t; } else if (t - this.since >= SCAPE.settle) { this.now = z; this.next = null; } return this.now; } reset() { this.now = this.next = null; } }

// ---------------------------------------------------------------- now and then, something near you
export type Happening = "lid" | "can" | "chains" | "thunder";
export interface Near { /** seconds */ t: number; x: number; z: number; out: boolean; storm: number }
export const LIFE = { /** between one thing and the next (s) */ every: [14, 34] as const, /** not the same sort of thing again for (s) */ again: 55, /** not on top of you, and not out of earshot (m) */ near: 9, far: 23, thunder: [40, 95] as const };
export class Life {
  private next = -1; private rumble = -1; private readonly last = new Map<Happening, number>(); constructor(private readonly dice: () => number = Math.random) {} private between([a, b]: readonly [number, number]) { return a + this.dice() * (b - a); }
  /** `places`: the real things within reach that could make a noise. Gives back one of them, or nothing (mostly nothing) */
  step(n: Near, places: () => { what: Happening; x: number; z: number }[]): { what: Happening; x: number; z: number } | null {
    if (this.next < 0) this.next = n.t + this.between(LIFE.every); if (n.storm < 0.7) this.rumble = -1; else if (this.rumble < 0) this.rumble = n.t + this.between([6, 20]); else if (n.t >= this.rumble) { this.rumble = n.t + this.between(LIFE.thunder); return { what: "thunder", x: n.x, z: n.z }; }
    if (n.t < this.next) return null; this.next = n.t + this.between(LIFE.every); if (!n.out) return null; const l = places().filter((p) => { const d = Math.hypot(p.x - n.x, p.z - n.z); return d >= LIFE.near && d <= LIFE.far && n.t - (this.last.get(p.what) ?? -1e9) >= LIFE.again; }); if (!l.length) return null; const p = l[Math.floor(this.dice() * l.length) % l.length]; this.last.set(p.what, n.t); return p;
  }
}
/** the bins, the machines and the chain-link there really are */
export function noisy(): { what: Happening; x: number; z: number }[] { const l: { what: Happening; x: number; z: number }[] = []; for (const f of YARD.finds ?? []) { if (f.kind === "dumpster") l.push({ what: "lid", x: f.x, z: f.z }); else if (f.kind === "vending") l.push({ what: "can", x: f.x, z: f.z }); } for (const [ax, az, bx, bz] of YARD.wire ?? []) l.push({ what: "chains", x: (ax + bx) / 2, z: (az + bz) / 2 }); return l; }

let URLS: Record<string, string> = {}; try { URLS = import.meta.glob("../../assets/audio/rb44/{day_avenue,central_square_crowd,alley_drips_and_vents,park_sparrows,night_rooftops}.mp3", { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build: the tests */ }
const urlOf = (z: Zone) => Object.entries(URLS).find(([p]) => p.endsWith("/" + BEDS[z].file + ".mp3"))?.[1];
export class Scape {
  readonly settle = new Settle(); private readonly held = new Map<Zone, { buf: AudioBuffer; used: number }>(); private coming: Zone | null = null; private readonly failed = new Map<Zone, number>(); private on: { zone: Zone; loop: Loop } | null = null; /** how many times one place has given way to another */ changes = 0;
  private async bring(z: Zone) { const u = urlOf(z); if (!u || this.coming || performance.now() - (this.failed.get(z) ?? -1e9) < 20000) return; this.coming = z; try { const r = await fetch(u); if (!r.ok) throw 0; this.held.set(z, { buf: await unpack(await r.arrayBuffer(), SCAPE.rate), used: performance.now() }); const old = [...this.held].filter(([k]) => k !== z && k !== this.on?.zone).sort((a, b) => a[1].used - b[1].used); while (this.held.size > SCAPE.kept && old.length) this.held.delete(old.shift()![0]); } catch { this.failed.set(z, performance.now()); } finally { this.coming = null; } }
  /** a few times a second */
  step(a: Omit<Air, "zone">, where: Zone) {
    const zone = this.settle.step(where, a.t), v = loudness({ ...a, zone }); if (!a.on) { this.hush(); return; } if (!audioOn()) return;
    if (this.on?.zone === zone) { this.on.loop.set(v, 0.7); return; } const h = this.held.get(zone); if (!h) { if (this.on) this.on.loop.set(loudness({ ...a, zone: this.on.zone }), 0.7); void this.bring(zone); return; /* (until it is here, where you were goes on) */ }
    h.used = performance.now(); const loop = playLoop(h.buf, "city", 0, BEDS[zone].secs, v, SCAPE.cross); if (!loop) return; if (this.on) this.changes++; this.on?.loop.stop(SCAPE.cross); this.on = { zone, loop };
  }
  hush(secs = 0.5) { this.on?.loop.stop(secs); this.on = null; } reset() { this.hush(0.3); this.settle.reset(); }
  state() { let bytes = 0; for (const h of this.held.values()) bytes += h.buf.length * h.buf.numberOfChannels * 4; return { zone: this.on?.zone ?? null, want: this.settle.now, level: this.on?.loop.gain() ?? 0, kept: [...this.held.keys()], bytes, changes: this.changes, files: Object.keys(URLS).length }; }
}
/** how far off you can hear a siren, and how loud it is at that distance: a good deal further than a footstep, so you hear it COMING */
export const SIREN = { reach: 120, floor: 0.02 }; export const sirenLoud = (d: number): number => { const v = Math.max(0, 1 - d / SIREN.reach) ** 1.8; return v < SIREN.floor ? 0 : v; };
