// WHAT'S IN THERE? (RB38, Blake: "I want to punch a dumpster and occasionally discover something incredibly valuable.") The bins, dumpsters, boxes, crates and vending machines that stand
// about the city. Punch one: once a round it may throw something out, a real thing at its real size, for whoever gets to it first. Everything about them is a line in a table here.
//
//   Where they are   comes with the map (cityscene.ts `find`): the same on every machine.
//   What comes out   is rolled by the host when somebody's fist lands, from its own seeded dice. Nobody else is told until it is in the air.
//   Searched         is one bit each, sent to everybody. It goes back at the next morning's bell, never sooner.
//   The thing itself is ordinary loot from a small pool (`SimItem.find`), banked, sold and scrapped like any other. There is no second economy.
import { DEPTS } from "./stockroll.js";
import { LOOT, kindOf } from "./loot.js";
import type { ShopClass } from "./economy.js";

export type FindKind = "dumpster" | "bin" | "box" | "crate" | "vending" | "washer";
export interface FindSpot { kind: FindKind; x: number; z: number; /** the way its front faces: what's in it comes out this way */ yaw: number; cls: ShopClass }
export interface FindRule {
  name: string;
  /** how far its middle is from its front, and how tall it is (m) */ r: number; h: number;
  /** out of 100: nothing useful, then common, uncommon, rare, epic, legendary */ odds: [number, number, number, number, number, number];
  /** out of 100, of the times there is nothing: a few coins instead, and how many dollars */ coins: number; pay: [number, number];
  /** a policeman this near (m) who can see you minds; one this near who only hears it comes to look. 0: nobody cares */ minds: number; hears: number;
  /** what it hits like (sfx.impact) */ sound: "metal" | "wood" | "cardboard";
}
/** Blake's table for the dumpster, to the letter. (RB38.2: rare and better are big things to haul, here as in the shops, so only what is big enough to have one in it can: dumpsters, and crates. A bin, a box, a machine: something for a pocket) */
export const FINDS: Record<FindKind, FindRule> = {
  dumpster: { name: "Dumpster", r: 0.62, h: 1.3, odds: [25, 45, 20, 8, 1.8, 0.2], coins: 0, pay: [0, 0], minds: 0, hears: 20, sound: "metal" },
  bin: { name: "Rubbish Bin", r: 0.34, h: 1.05, odds: [50, 40, 10, 0, 0, 0], coins: 20, pay: [2, 8], minds: 0, hears: 0, sound: "metal" },
  box: { name: "Cardboard Box", r: 0.34, h: 0.6, odds: [35, 45, 20, 0, 0, 0], coins: 0, pay: [0, 0], minds: 0, hears: 0, sound: "cardboard" },
  crate: { name: "Wooden Crate", r: 0.36, h: 0.62, odds: [30, 45, 20, 4.6, 0.36, 0.04], coins: 0, pay: [0, 0], minds: 0, hears: 0, sound: "wood" },
  vending: { name: "Vending Machine", r: 0.45, h: 1.85, odds: [45, 46, 9, 0, 0, 0], coins: 70, pay: [4, 16], minds: 16, hears: 24, sound: "metal" },
  /** (in SUDS & DUDS) what somebody left in the wash */ washer: { name: "Washing Machine", r: 0.36, h: 0.7, odds: [35, 48, 17, 0, 0, 0], coins: 25, pay: [1, 4], minds: 0, hears: 0, sound: "metal" },
};
export const FIND_KINDS = Object.keys(FINDS) as FindKind[];
/** things out in the world at once, at most (the oldest nobody has touched makes room); how long one is left alone first (s); how it is thrown (m/s: out, up); a second search by the same fist (s) */
export const FIND = { pool: 28, /** (RB38.1) ... made as they are needed: never more than this many in a match, the last few of them kept for epic and legendary things */ most: 64, spare: 8, keep: 40, out: 0.7, up: 6.2, again: 0.5,
  /** (RB38, "consider allowing only a proportion of previously searched objects to contain merchandise next round") the chance one searched last round has been filled again by morning */ refill: 0.7 };
/** the harmless surprises, some of the times there is nothing in it */
export const GAGS = ["duck", "fumes", "papers", "smaller", "clock", "bag", "packing", /** (RB38.1) */ "pigeon", "peel", "cans", "bubbles"] as const;
export type Gag = (typeof GAGS)[number];
export const GAG_CHANCE = 0.6;
/** (RB38.1) which surprises live in what: a pigeon doesn't live in a washing machine. (A PEEL is a real one: whoever steps on it goes over, the one who let it out included) */
export const LIVES: Record<FindKind, Gag[]> = { dumpster: ["pigeon", "fumes", "bag", "duck", "smaller", "clock"], bin: ["peel", "papers", "fumes", "pigeon", "peel"], box: ["smaller", "packing", "clock", "duck", "packing"], crate: ["packing", "duck", "clock", "pigeon"], vending: ["cans"], washer: ["bubbles", "duck", "bubbles"] };

/** what each can hold, by rarity: the street's own things (economy.ts, "finds"), and for a crate or a box what a shop nearby might have had delivered */
const pools = new Map<FindKind, number[][]>();
export function findPool(kind: FindKind): number[][] {
  let p = pools.get(kind); if (p) return p; p = [[], [], [], [], []];
  const D = DEPTS.finds, own = [...(D[kind] ?? []), ...D.any, ...(kind === "crate" ? D.dumpster.filter((id) => LOOT[kindOf(id)].rarity >= 2) : [])], extra = kind === "crate" ? [...DEPTS.rivet.hand, ...DEPTS.rivet.power] : kind === "box" ? DEPTS.bearly.toy : kind === "washer" ? DEPTS.suds.wash : [];
  for (const id of own) p[LOOT[kindOf(id)].rarity].push(kindOf(id));
  for (const id of extra) { const k = LOOT[kindOf(id)]; if (k.carry === "pocket") p[k.rarity].push(kindOf(id)); }
  pools.set(kind, p); return p;
}
/** every kind any of them could throw out (so their models are ready) */
export const findKinds = (): number[] => [...new Set(FIND_KINDS.flatMap((k) => findPool(k).flat()))];
/** one search: what comes out (a loot kind, or -1), and a few dollars, or a surprise */
export function rollFind(kind: FindKind, rnd: () => number): { loot: number; coins: number; gag: number } {
  const f = FINDS[kind], none = { loot: -1, coins: 0, gag: -1 }; let at = rnd() * 100, r = 0; while (r < 5 && at >= f.odds[r]) at -= f.odds[r++];
  const a = rnd(), b = rnd(); // (always the same number of throws of the dice, whatever comes up)
  if (r > 0) { const l = findPool(kind)[r - 1]; return { ...none, loot: l[Math.floor(a * l.length)] }; }
  if (a * 100 < f.coins) return { ...none, coins: Math.round(f.pay[0] + b * (f.pay[1] - f.pay[0])) };
  return a > 1 - GAG_CHANCE * (1 - f.coins / 100) ? { ...none, gag: GAGS.indexOf(LIVES[kind][Math.floor(b * LIVES[kind].length)]) } : none;
}
/** what a search is worth on average ($, by day): for the simulator and the tests */
export function findWorth(kind: FindKind): number {
  const f = FINDS[kind], p = findPool(kind), mean = (l: number[]) => l.reduce((n, k) => n + LOOT[k].cash, 0) / Math.max(1, l.length);
  return f.odds.slice(1).reduce((n, o, r) => n + (o / 100) * mean(p[r]), 0) + (f.odds[0] / 100) * (f.coins / 100) * ((f.pay[0] + f.pay[1]) / 2);
}
/** the spot a fist has to reach: its front, or the side of it that's nearest you */
export function findFace(s: FindSpot, x: number, z: number): [number, number] {
  const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz) || 1, r = Math.min(d, FINDS[s.kind].r + 0.12); return [s.x + (dx / d) * r, s.z + (dz / d) * r];
}
/** the searched ones, as text for the wire: one bit each, four to a letter */
export const packBits = (l: readonly boolean[]): string => { let s = ""; for (let i = 0; i < l.length; i += 4) s += ((l[i] ? 1 : 0) + (l[i + 1] ? 2 : 0) + (l[i + 2] ? 4 : 0) + (l[i + 3] ? 8 : 0)).toString(16); return s; };
export const unpackBits = (s: string, n: number): boolean[] => Array.from({ length: n }, (_, i) => !!((parseInt(s[i >> 2] ?? "0", 16) >> (i & 3)) & 1));
