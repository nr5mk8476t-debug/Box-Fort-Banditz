// RB42: TROUBLE IN TRASHINGTON (Blake's brief "RB39.7"). Things that HAPPEN in the city: a delivery that goes wrong, a run on teddy bears, a golden dumpster. This file is the list of them, and who decides what happens when.
// THREE RULES that everything here keeps to:
//   1. NOTHING IS ADDED. What lies about at a pile was on a shelf a moment ago (`pickGoods`): it has been MOVED, never more than `TROUBLE.share` of what the shops hold. A golden dumpster gives what it gives INSTEAD of what it would have given. The two that pay more
//      (a run on something, a scrap boom) are capped for each player.
//   2. THE HOST DECIDES, from the match's own seed with dice of its own (so the shelves are dealt as they always were). Everybody else is told what is on: [which, from, until, where, about what].
//   3. NOBODY'S DOORSTEP. Places are chosen so that over a match no fort has been nearer to them than any other (`pickSite`).
import { SQUARE } from "./square.js";
import { FINDS, findPool } from "./finds.js";
import { LOOT } from "./loot.js";
import type { Material } from "./loot.js";

export type TroubleId = "delivery" | "moving" | "scrap" | "panic" | "mustgo" | "golden" | "blackout" | "burst" | "mascot";
export interface TroubleDef {
  id: TroubleId; name: string; category: "goods" | "money" | "find" | "city"; tier: "standard" | "major" | "extraordinary"; weight: number;
  /** the first and last round it may come in, by day or by night, and how long it lasts (s) */ rounds: [number, number]; when: "day" | "night"; secs: [number, number];
  /** the most of it in a match; rounds before it may come again; how many must be playing */ most: number; again: number; players: number; /** never in the same round as these */ not: TroubleId[];
  /** how loudly the news says it */ news: "local" | "breaking" | "emergency";
}
const D = (d: Partial<TroubleDef> & Pick<TroubleDef, "id" | "name" | "category" | "tier" | "weight" | "secs">): TroubleDef => ({ rounds: [1, 99], when: "day", most: 1, again: 2, players: 1, not: [], news: d.tier === "standard" ? "local" : "breaking", ...d });
export const TROUBLES: TroubleDef[] = [
  D({ id: "delivery", name: "Delivery disaster", category: "goods", tier: "major", weight: 5, secs: [90, 90], most: 2, not: ["moving"] }),
  D({ id: "moving", name: "Moving day", category: "goods", tier: "standard", weight: 3, secs: [90, 90], not: ["delivery"] }),
  D({ id: "scrap", name: "Scrap boom", category: "money", tier: "standard", weight: 4, secs: [60, 90], most: 2, not: ["panic"] }),
  D({ id: "panic", name: "Panic buying", category: "money", tier: "standard", weight: 4, secs: [60, 90], most: 2, rounds: [2, 99], not: ["scrap"] }),
  D({ id: "mustgo", name: "Everything must go", category: "goods", tier: "major", weight: 4, secs: [60, 90], rounds: [2, 99] }),
  D({ id: "golden", name: "Golden dumpster", category: "find", tier: "major", weight: 4, secs: [100, 100], rounds: [2, 99] }),
  D({ id: "blackout", name: "Neighbourhood blackout", category: "city", tier: "major", weight: 3, when: "night", secs: [45, 75], rounds: [2, 99], news: "emergency" }),
  D({ id: "burst", name: "Burst water main", category: "city", tier: "standard", weight: 3, secs: [60, 80] }),
  D({ id: "mascot", name: "The mascot has escaped", category: "city", tier: "extraordinary", weight: 2, secs: [60, 60], rounds: [2, 99], news: "emergency" }),
];
export const troubleNo = (id: TroubleId): number => TROUBLES.findIndex((d) => d.id === id);

export const TROUBLE = {
  /** at most this share of what the shops hold is moved for one event, and the most small things */ share: 0.12, small: 5, /** nothing is taken off a shelf with a bandit this near it (m) */ near: 30,
  /** nothing starts in the first so many seconds of a day, nor so late that it can't finish this long before the scavenging ends (s) */ first: 62, spare: 25,
  /** a run on something: what it adds to the price, and the most it can be worth to one player ($) */ panic: [0.5, 0.75, 1], cap: 350,
  /** a scrap boom: how much more Steve gives for the one material */ boom: [0.25, 0.4, 0.5], /** and the most extra units for one player */ units: 8,
  /** a burst main: how far round it throws you, how high, and how long before it can again */ burst: { r: 1.5, up: 8.2, out: 2.6, again: 4 },
  /** the mascot: how fast it runs, how near it has to come, how long it leaves you alone afterwards */ mascot: { speed: 5.2, r: 0.95, again: 7, shove: 5.5 },
  /** what a golden dumpster gives: rare, epic, legendary (in 100) */ golden: [75, 23, 2],
};
const G = globalThis as unknown as { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
const q = typeof G.location?.search === "string" ? new URLSearchParams(G.location.search) : null, say = q ? q.get("trouble") ?? (q.has("test") ? "0" : "1") : G.process?.env?.BFB_TROUBLE ?? "0";
/** is there trouble at all (the host's link: ?trouble=0 for none; ?trouble=golden,scrap for those, one a round, to look at them) */
export const TROUBLING: { on: boolean; only: TroubleId[] } = { on: say !== "0", only: say.split(",").filter((w): w is TroubleId => TROUBLES.some((d) => d.id === w)) };

/** Where a lorry can stand and spill, clear of the roads, the doors and (measured: tools were run over every metre of the city) the ways pedestrians walk. `long`: which way the four by eight metres lie. */
export interface Site { x: number; z: number; long: "x" | "z"; /** the way it opens: the end the goods come out of */ out: 1 | -1 }
export const SITES: Site[] = [
  { x: 47, z: 13, long: "z", out: 1 }, { x: -61, z: 49, long: "z", out: -1 }, { x: -39, z: -53, long: "z", out: 1 }, { x: 45, z: 93, long: "x", out: -1 }, { x: 13, z: 117, long: "x", out: 1 }, { x: 19, z: 97, long: "z", out: -1 },
  { x: 101, z: -27, long: "z", out: 1 }, { x: 41, z: -105, long: "x", out: -1 }, { x: 65, z: -91, long: "z", out: 1 }, { x: 79, z: 83, long: "z", out: -1 }, { x: 105, z: -53, long: "x", out: -1 }, { x: -119, z: -13, long: "z", out: 1 },
];
/** One of the places, by the dice, out of the few that leave the forts most level: `sum` is how near each fort has been to everything so far (it is added to here) */
export function pickSite(rnd: () => number, forts: readonly { x: number; z: number }[], sum: number[], used: ReadonlySet<number>, sites: readonly { x: number; z: number }[] = SITES): number {
  const near = (i: number) => forts.map((f) => 1000 / (30 + Math.hypot(f.x - sites[i].x, f.z - sites[i].z))), spread = (i: number) => { const v = near(i).map((n, k) => n + (sum[k] ?? 0)); return Math.max(...v) - Math.min(...v); };
  let l = sites.map((_, i) => i).filter((i) => !used.has(i)); if (!l.length) l = sites.map((_, i) => i);
  l.sort((a, b) => spread(a) - spread(b) || a - b); const at = l[Math.floor(rnd() * Math.min(4, l.length))]; near(at).forEach((n, k) => (sum[k] = (sum[k] ?? 0) + n)); return at;
}

export interface Planned { def: number; round: number; /** seconds into that day or night */ at: number; secs: number }
/** THE MATCH'S TROUBLE, all of it, before it begins: four to seven things in six rounds, two or three of them big, at most one out of the ordinary, never two at a time */
export function planTrouble(rnd: () => number, rounds: number, day: number, night: number, players = 4, only: readonly TroubleId[] = []): Planned[] {
  const out: Planned[] = [], fit = (def: number, round: number): Planned | null => { const d = TROUBLES[def], len = d.when === "day" ? day : night, secs = Math.round(d.secs[0] + rnd() * (d.secs[1] - d.secs[0])), a = d.when === "day" ? TROUBLE.first : 8, b = d.when === "day" ? len - Math.min(secs, 30) : len - secs - 5; return b < a ? null : { def, round, at: Math.round(a + rnd() * (b - a)), secs }; };
  if (only.length) { for (let r = 1; r <= rounds; r++) { const p = fit(troubleNo(only[(r - 1) % only.length]), r); if (p) out.push({ ...p, at: Math.min(p.at, 12) }); } return out; }
  if (rounds < 1) return out;
  const scale = rounds / 6, total = Math.max(1, Math.round((4 + Math.floor(rnd() * 4)) * scale)), big = Math.max(rounds > 1 ? 1 : 0, Math.min(total - 1, Math.round((2 + Math.floor(rnd() * 2)) * scale))), odd = rounds >= 4 && rnd() < 0.5 ? 1 : 0;
  const tiers: TroubleDef["tier"][] = [...Array(big).fill("major"), ...Array(odd).fill("extraordinary")]; while (tiers.length < total) tiers.push("standard");
  // (rounds taken in a shuffled order, one each before any has a second: so it is spread over the match)
  const order: number[] = []; while (order.length < total) { const l = Array.from({ length: rounds }, (_, i) => i + 1); while (l.length) order.push(l.splice(Math.floor(rnd() * l.length), 1)[0]); }
  for (const tier of tiers) for (let k = 0; k < order.length; k++) { const round = order[k], here = out.filter((p) => p.round === round);
    const can = TROUBLES.map((d, i) => ({ d, i })).filter(({ d, i }) => { const mine = out.filter((p) => p.def === i); return d.tier === tier && players >= d.players && round >= d.rounds[0] && round <= d.rounds[1] && mine.length < d.most && mine.every((p) => Math.abs(p.round - round) >= d.again) && here.every((p) => !d.not.includes(TROUBLES[p.def].id) && !TROUBLES[p.def].not.includes(d.id) && (TROUBLES[p.def].tier === "standard" || d.tier === "standard")); });
    if (here.length >= 2 || !can.length) continue; let w = rnd() * can.reduce((n, c) => n + c.d.weight, 0), pick = can[can.length - 1]; for (const c of can) { w -= c.d.weight; if (w <= 0) { pick = c; break; } }
    let p = fit(pick.i, round); for (let t = 0; p && t < 12 && here.some((h) => TROUBLES[h.def].when === TROUBLES[pick.i].when && p!.at < h.at + h.secs + 12 && h.at < p!.at + p!.secs + 12); t++) p = fit(pick.i, round);
    if (!p || here.some((h) => TROUBLES[h.def].when === TROUBLES[pick.i].when && p!.at < h.at + h.secs + 12 && h.at < p!.at + p!.secs + 12)) continue;
    out.push(p); order.splice(k, 1); break; }
  return out.sort((a, b) => a.round - b.round || Number(TROUBLES[a.def].when === "night") - Number(TROUBLES[b.def].when === "night") || a.at - b.at);
}

/** something going on, as everybody is told it. `arg`: which shop (mustgo, panic), which material (scrap), which find (golden: never told, only whereabouts), which part of town (blackout); `much`: how much more, in hundredths */
export interface Trouble { def: number; from: number; until: number; x: number; z: number; arg: number; much: number }
export const sending = (t: Trouble): number[] => [t.def, t.from, t.until, Math.round(t.x * 10) / 10, Math.round(t.z * 10) / 10, t.arg, t.much];
export const received = (a: readonly number[]): Trouble => ({ def: a[0], from: a[1], until: a[2], x: a[3], z: a[4], arg: a[5], much: a[6] });
export const isOn = (l: readonly Trouble[], id: TroubleId, tick: number): Trouble | undefined => l.find((t) => TROUBLES[t.def].id === id && tick >= t.from && tick < t.until);

/** what people are fighting over, shop by shop */
export const CRAZE: Record<string, string> = { sole: "shoes", bass: "instruments", bowl: "bowling things", suds: "laundry", tock: "clocks", cheap: "cheap tat", pawn: "second-hand things", grind: "coffee things", stan: "tools from Stan", bearly: "teddy bears", snip: "barber's things", flash: "cameras", battery: "batteries and gadgets", reel: "videos", crust: "pizza things", rivet: "hardware" };
export const CRAZES = Object.keys(CRAZE);
export const BOOMS: Material[] = ["wood", "metal", "electronics", "rubber", "fabric"];
/** the extra a run on something pays: on the thing's own price, once, whatever the night or the fort pays on top. Never for a legendary, and only so much for any one player */
export function crazePays(kinds: readonly number[], shop: number, much: number, had: number): number { let n = 0; for (const k of kinds) if (LOOT[k].shop === CRAZES[shop] && LOOT[k].rarity < 4) n += Math.floor((LOOT[k].cash * much) / 100); return Math.max(0, Math.min(n, TROUBLE.cap - had)); }
/** the reward in a golden dumpster */
export function rollGolden(rnd: () => number): { loot: number; coins: number; gag: number } { const pool = findPool("dumpster"), r = rnd() * 100; let rare = r < TROUBLE.golden[2] ? 4 : r < TROUBLE.golden[2] + TROUBLE.golden[1] ? 3 : 2; while (rare > 0 && !pool[rare]?.length) rare--; const l = pool[rare]; return { loot: l[Math.floor(rnd() * l.length)], coins: 0, gag: -1 }; }
void FINDS;
/** where the parts of a lorry stop you: round, one behind another, like a trolley's */
export function lorrySolids(t: Trouble): { x: number; z: number; r: number }[] { const s = SITES[t.arg]; if (!s) return []; const dx = s.long === "x" ? s.out : 0, dz = s.long === "z" ? s.out : 0; return [-3.1, -1.9, -0.7].map((k) => ({ x: s.x + dx * k, z: s.z + dz * k, r: 1.15 })); }
/** where a burst main comes up: well away from any fence */
export const MAINS: { x: number; z: number }[] = [{ x: 45, z: -17 }, { x: -43, z: 9 }, { x: 43, z: 37 }, { x: -43, z: -37 }, { x: -9, z: 67 }, { x: 39, z: 77 }, { x: -51, z: -65 }, { x: 77, z: -83 }];
/** the four parts of town a blackout can take, and what they are called */
export const DISTRICTS = [{ name: "NORTH TRASHINGTON", x: 0, z: 95 }, { name: "EAST TRASHINGTON", x: 95, z: 0 }, { name: "SOUTH TRASHINGTON", x: 0, z: -95 }, { name: "WEST TRASHINGTON", x: -95, z: 0 }];
export const districtOf = (x: number, z: number): number => (Math.abs(z) > Math.abs(x) ? (z > 0 ? 0 : 2) : x > 0 ? 1 : 3);
/** the mascot's round: a lap of the square, past every counter, inside the lamp posts, never into a road or a fort. Where it is after so many seconds */
export const ROUND: [number, number][] = [[19, -10.2], [19, 10.2], [-19, 10.2], [-19, -10.2]];
const LEGS = ROUND.map((a, i) => { const b = ROUND[(i + 1) % ROUND.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }), LAP = LEGS.reduce((a, b) => a + b, 0);
/** a place so many metres along that lap */
export function lapAt(m: number): { x: number; z: number; yaw: number } { let s = ((m % LAP) + LAP) % LAP, i = 0; while (s >= LEGS[i] && i < LEGS.length - 1) s -= LEGS[i++]; const a = ROUND[i], b = ROUND[(i + 1) % ROUND.length], k = s / LEGS[i], dx = (b[0] - a[0]) / LEGS[i], dz = (b[1] - a[1]) / LEGS[i]; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, yaw: Math.atan2(dx, dz) }; }
export const mascotAt = (secs: number) => lapAt(secs * TROUBLE.mascot.speed);
/** THE GREAT DUCK ESCAPE: now and then a very large duck leads five small ones about: round the square, or out of it and over the road, and the cars wait. Only to look at: worked out from the clock, the same on every screen, and in nobody's way.
 *  (RB43) Not in a straight line any more. The last one always finds something more interesting than keeping up; the mother stops, looks round, and waits until it comes running. The first is the mother. null: no ducks just now */
export interface Duckling { x: number; z: number; yaw: number; /** how fast its feet are going (0 = stood still) */ v: number; /** head down at something in a puddle */ nose: boolean }
const FAMILY: Duckling[] = Array.from({ length: 6 }, () => ({ x: 0, z: 0, yaw: 0, v: 0, nose: false }));
export const DUCK = { every: 170, lasts: 46, speed: 0.95, /** the mother stops here, and for this long (s) */ wait: [19, 24.5] as const, gap: 0.42 };
const duckWalk = (t: number) => (t < DUCK.wait[0] ? t : t < DUCK.wait[1] ? DUCK.wait[0] : t - DUCK.wait[1] + DUCK.wait[0]) * DUCK.speed;
export function duckFamily(seed: number, tick: number): Duckling[] | null {
  const s = tick / 60 + (seed % 97), n = Math.floor(s / DUCK.every), t = s % DUCK.every; if (t > DUCK.lasts || (n * 7 + seed) % 4 === 0) return null;
  const street = SQUARE && (n * 5 + seed) % 3 !== 0, side = (n + seed) % 2 ? 5 : -5, way = (n >> 1) % 2 ? 1 : -1, off = seed % 40, M = duckWalk(t), moving = t < DUCK.wait[0] || t > DUCK.wait[1];
  FAMILY.forEach((d, i) => { const back = i ? 0.75 + (i - 1) * DUCK.gap : 0; let m = M - back, v: number = moving ? 1 : 0; d.nose = false;
    if (i) { m += Math.sin(t * 0.9 + i * 2.1) * 0.07; if (!moving) m += Math.min(0.12 * i, (t - DUCK.wait[0]) * 0.1); } // (they bunch up behind her)
    if (i === 5) { const lag = t < 11 ? 0 : t < 17 ? (t - 11) * DUCK.speed : t < 19 ? 5.7 : Math.max(0, 5.7 - (t - 19) * 1.25); m -= lag; if (t > 11 && t < 19) { v = 0; d.nose = t < 18; m = duckWalk(11) - back; } else if (t >= 19 && lag > 0) v = 2.2; }
    const wob = i ? Math.sin(t * 0.7 + i * 1.7) * 0.16 + (i % 2 ? 0.08 : -0.08) : 0; if (street) { const z = 15.5 + m; d.x = side + wob; d.z = way * z; d.yaw = way > 0 ? 0 : Math.PI; } else { const q = lapAt(off + m); d.x = q.x + Math.cos(q.yaw) * wob; d.z = q.z - Math.sin(q.yaw) * wob; d.yaw = q.yaw; }
    if (!i && !moving) d.yaw += Math.sin((Math.min(1, (t - DUCK.wait[0]) * 1.5)) * Math.PI / 2) * (t < DUCK.wait[1] - 0.7 ? 2.4 : Math.max(0, (DUCK.wait[1] - t) / 0.7) * 2.4); d.v = v; }); return FAMILY;
}
