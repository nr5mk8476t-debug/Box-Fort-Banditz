// (RB31) THE WISHLIST. What the next fort still needs, and where each bit of it could come from. Pure: test/track.test.ts.
//
// Four things that are easy to muddle, and are never added together here: what you OWN (materials and cash), what you COULD GET by scrapping your stash,
// what you could get from the loot ON you, and what you still have to go and FIND. A drill in the stash is not metal until it has been through Steve's.
//
// What a player has asked to track is their own business: it is kept on their own machine, for this match, and nothing about it is ever sent.
import { FORT } from "../sim/tune.js";
import { FORT_MAX } from "../sim/forts.js";
import { LOOT, MATERIALS, type Material } from "../sim/loot.js";
import { fitsWant, goodsOf, WEALTH } from "../sim/wealth.js";
import type { Place } from "./guide.js";

/** `fort`: whatever fort is next; `goal`: getting Filthy Rich; `folded`: the list on the HUD is rolled up; `errand`: a place they asked the way to */
export interface Track { fort: boolean; goal: boolean; folded: boolean; errand: Place | null }
export const noTrack = (): Track => ({ fort: false, goal: false, folded: false, errand: null });

export interface Need {
  id: "cash" | Material | "thing"; /** (RB37) a THING to hand over: what it is called, and what else will do */ name?: string; hint?: string; fits?: (kind: number) => boolean; /** which of theirs it would be */ kind?: number; have: number; want: number; /** still missing: never less than nothing */ left: number; done: boolean;
  /** how much of what is missing the stash, and the loot on you, would give if it were scrapped (cash: sold) */
  stash: number; carried: number;
}
export const isMat = (n: Need): n is Need & { id: Material } => n.id !== "cash" && n.id !== "thing";
type Mats = Partial<Record<string, number>>;
const yields = (kinds: readonly number[], m: Material) => kinds.reduce((n, k) => n + (LOOT[k].salvage[m] ?? 0), 0);

/** the next fort's list (none at the top level) */
export function needsOf(level: number, cash: number, mats: Mats, stash: readonly number[] = [], carried: readonly number[] = []): Need[] {
  if (level >= FORT_MAX) return [];
  const row = (id: Need["id"], have: number, want: number, s: number, c: number): Need => {
    const left = Math.max(0, want - have);
    return { id, have, want, left, done: left === 0, stash: Math.min(left, s), carried: Math.min(left, c) };
  };
  const price = (l: readonly number[]) => l.reduce((n, k) => n + LOOT[k].cash, 0), parts = FORT.parts[level] ?? {};
  return [row("cash", cash, FORT.cost[level], price(stash), price(carried)),
    ...MATERIALS.filter((m) => parts[m]).map((m) => row(m, mats[m] ?? 0, parts[m]!, yields(stash, m), yields(carried, m))), ...things(level, stash, carried)];
}
/** (RB37) the things Dave wants whole: banked is what counts; one on you is on its way */
function things(level: number, stash: readonly number[], carried: readonly number[]): Need[] {
  const cheap = (a: number, b: number) => LOOT[a].cash - LOOT[b].cash, own = [...stash].sort(cheap), on = [...carried].sort(cheap);
  return goodsOf(level).map((w) => { const fits = (k: number) => fitsWant(w, k), i = own.findIndex(fits), kind = i < 0 ? undefined : own.splice(i, 1)[0], j = kind === undefined ? on.findIndex(fits) : -1; if (j >= 0) on.splice(j, 1);
    return { id: "thing", name: w.name, hint: w.hint, fits, kind, have: kind === undefined ? 0 : 1, want: 1, left: kind === undefined ? 1 : 0, done: kind !== undefined, stash: 0, carried: j >= 0 ? 1 : 0 }; });
}
/** (RB37) is this kind of thing one the tracked fort wants WHOLE? (`still`: only if they haven't one yet) */
export const wantsWhole = (kind: number, needs: readonly Need[], still = false): boolean => needs.some((n) => n.fits?.(kind) && (!still || !n.done));
/** (RB37) how many of a kind can go without giving up one Dave is waiting for: true if letting `gone` go would leave a want empty that is filled now */
export function costsFort(gone: readonly number[], stash: readonly number[], level: number): boolean { const left = [...stash]; for (const k of gone) { const i = left.indexOf(k); if (i >= 0) left.splice(i, 1); } const n = (l: readonly number[]) => things(level, l, []).filter((x) => x.done).length; return n(left) < n(stash); }
/** a gold star: it would help, scrapped or whole */
export const starry = (kind: number, needs: readonly Need[]): boolean => wanted(kind, needs).length > 0 || wantsWhole(kind, needs, true);
export const readyFor = (needs: readonly Need[]): boolean => needs.length > 0 && needs.every((n) => n.done);

/** Of these things, the ONE to scrap first: the one that covers most of what is missing, and of those the cheapest to lose (-1: none of them helps) */
export function bestScrap(needs: readonly Need[], kinds: readonly number[]): number {
  let best = -1, most = 0;
  for (const k of new Set(kinds)) {
    const d = LOOT[k];
    if (d.rarity === 4 || (needs.some((r) => r.fits?.(k) && r.kind === k) && kinds.filter((x) => x === k).length < 2)) continue; // (nor the one Dave wants whole)
    const got = needs.reduce((n, r) => (!isMat(r) || r.done ? n : n + Math.min(r.left, d.salvage[r.id] ?? 0)), 0);
    if (got > most || (got === most && got > 0 && d.cash < LOOT[best].cash)) { best = k; most = got; }
  }
  return best;
}
/** the materials this thing scraps into that the list is short of */
export const wanted = (kind: number, needs: readonly Need[]): Material[] => needs.filter((n) => isMat(n) && !n.done && LOOT[kind].salvage[n.id as Material]).map((n) => n.id as Material);

/** The sums at STEVE's: each material you'd get, what you have, what that makes, and whether that finishes a line of the list */
export interface Sum { id: Material; have: number; plus: number; total: number; want: number; finishes: boolean }
export function sums(mats: Mats, parts: Mats, needs: readonly Need[]): Sum[] {
  return MATERIALS.filter((m) => parts[m]).map((m) => {
    const n = needs.find((x) => x.id === m), have = mats[m] ?? 0, plus = parts[m]!, total = have + plus, want = n?.want ?? 0;
    return { id: m, have, plus, total, want, finishes: !!n && !n.done && total >= want };
  }).sort((a, b) => Number(b.want > 0) - Number(a.want > 0));
}

/** A new fort is up: carry on with the next one. Once the winning level is reached there is nothing they still HAVE to build: the money is the goal */
export function afterBuild(t: Track, level: number): Track {
  return level >= WEALTH.level && t.fort ? { ...t, fort: false, goal: true } : t;
}
