// (RB30) THE WAY TO WIN: FILTHY RICH, and the forts' levels as a choice of PATHWAY.
//
// A fort's first two levels are anybody's. From level 3 it follows a pathway: its own look, its own benefit, its own way to win. Only WEALTH is in
// the game so far; the other three Blake has planned (a builder's rocket, a mayor's speech, a collector's six treasures) each become another entry
// in PATHS with their own levels and their own `progress`. Nothing on screen mentions them until they are real.
//
// WEALTH: get your fort to level 5 and have the cash (economy.ts WIN), both at once, and the match is yours that instant. Only cash you could spend counts: not
// your stash, your materials, your gear or your fort. The host decides, after every sale and every level built (Sim.wealthCheck); everyone else is told.
import { crazePays } from "./trouble.js";
import { SNARES } from "./snares.js";
import { FORT, MATCH } from "./tune.js";
import { BONUS, FORT_GOODS, NIGHT, PREMIUM, WIN, type Wanted } from "./economy.js";
import { LOOT, type Material, type Yield } from "./loot.js";

export const WEALTH = {
  /** what it takes: this much cash in hand, and a fort of this level */
  cash: WIN.cash, level: WIN.level,
  /** what a sale at PENNY's pays on top, by fort level (index 0 is not used) */
  bonus: BONUS,
  /** (level 6, PREMIUM TRADE) and this much more again on epic and legendary things */
  premium: PREMIUM, premiumFrom: 3,
  /** the news: how much of the cash, for the first time each */
  milestones: [0.25, 0.5, 0.75, 0.9, 1],
};
/** (RB31.2) at this level Penny's cousin buys at your own fort: no walk to the square to sell */
export const PRIVATE_SALE = 6;
export type PathId = "wealth";
export interface FortStep { name: string; /** what you get, in a few words */ gives: string[]; joke: string }
export interface Pathway { id: PathId; name: string; colour: string; /** levels 3 to 6 */ steps: Record<number, FortStep>; goal: string }
/** levels 1 and 2 belong to no pathway */
export const SHARED: Record<number, FortStep> = {
  1: { name: "THE SHOEBOX", gives: ["Somewhere to bank your loot"], joke: "Four walls. Well, three and a flap." },
  2: { name: "CARDBOARD COTTAGE", gives: ["More room to show off your loot", "Opens the way to WEALTH"], joke: "Now with a door. It's stuck." },
};
export const PATHS: Record<PathId, Pathway> = {
  wealth: {
    id: "wealth", name: "WEALTH", colour: "#3fae5a", goal: `Fort level ${WEALTH.level} and $${WEALTH.cash.toLocaleString("en-AU")} in cash`,
    steps: {
      3: { name: "PENNY PINCHER'S PALACE", gives: ["Penny pays you 5% more", "A room for your stash"], joke: "Every coin jar has a name." },
      4: { name: "CASHFLOW CASTLE", gives: ["Penny pays you 10% more"], joke: "The marble is felt tip." },
      5: { name: "MILLIONAIRE'S MANSION", gives: ["Penny pays you 15% more", `You can now WIN with $${WEALTH.cash.toLocaleString("en-AU")}`], joke: "The fountain is a hose. Don't look too closely." },
      6: { name: "THE CARDBOARD TYCOON", gives: ["Penny pays you 20% more", "25% extra on EPIC and LEGENDARY loot", "Sell at home: Penny's cousin moves in"], joke: "The limousine has no floor. Run fast." },
    },
  },
};
export const stepOf = (level: number): FortStep => SHARED[level] ?? PATHS.wealth.steps[level];
/** the pathway a fort of this level is on (null: none yet) */
export const pathOf = (level: number): Pathway | null => (level >= 3 ? PATHS.wealth : null);

/** (RB37) THE PRICE OF ONE THING before any fort bonus: twice over if it was taken on the night shift. Every sum of money for loot, on the host and on every screen, starts from this */
export const saleValue = (r: { kind: number; night?: boolean }): number => LOOT[r.kind].cash * (r.night ? NIGHT.pays : 1);
/** (RB39) What a card must say about a thing's night price, whatever your hands and pockets are doing: "is" = it is night loot already, "now" = it would be if taken this minute (the match is in its night; nobody has
 *  taken it; it isn't a flat-priced street legendary). The card shows `shownPrice`, which is what `saleValue` will pay. */
export const nightTag = (it: { kind: number; night?: boolean; taken?: boolean; flat?: boolean } | undefined, nightNow: boolean): "" | "is" | "now" => (!it ? "" : it.night ? "is" : !it.taken && !it.flat && LOOT[it.kind].cash > 0 && nightNow ? "now" : "");
export const shownPrice = (kind: number, tag: "" | "is" | "now"): number => LOOT[kind].cash * (tag ? NIGHT.pays : 1);
export const stashValue = (l: readonly { kind: number; night?: boolean }[]): number => l.reduce((n, r) => n + saleValue(r), 0);
/** what PENNY would pay for all of these */
export const paysFor = (l: readonly { kind: number; night?: boolean }[], level: number) => payout(l.map(saleValue), level, l.map((r) => LOOT[r.kind].rarity));
/** (RB42) a run on something, as this player's own machine has been told it (the host keeps its own count: sim/troublemaker.ts). `offer` is what the counter and the folder show: what Penny pays, and what she pays on top just now */
export const RUSH = { shop: -1, much: 0, had: 0 };
export const offer = (l: readonly { kind: number; night?: boolean }[], level: number) => { const p = paysFor(l, level), extra = RUSH.shop < 0 ? 0 : crazePays(l.map((r) => r.kind), RUSH.shop, RUSH.much, RUSH.had); return { ...p, total: p.total + extra, extra }; };
/** What PENNY pays for these things (each its price, and whether it is dear enough for PREMIUM TRADE), for a fort of this level. The host pays by this and
 *  the counter shows it, so they can never differ by a dollar. Rounded DOWN, once, on the whole sale: selling one at a time never pays more. */
export function payout(prices: readonly number[], level: number, rarity?: readonly number[]): { base: number; bonus: number; premium: number; total: number; rate: number } {
  let base = 0, dear = 0;
  prices.forEach((c, i) => { base += c; if (level >= 6 && (rarity?.[i] ?? 0) >= WEALTH.premiumFrom) dear += c; });
  const rate = WEALTH.bonus[level] ?? 0, bonus = Math.floor(base * rate + 1e-6), premium = Math.floor(dear * WEALTH.premium + 1e-6);
  return { base, bonus, premium, total: base + bonus + premium, rate };
}
/** the materials still missing for the next level */
export function partsShort(level: number, mats: Partial<Record<string, number>>): Yield {
  const out: Yield = {}; const need = FORT.parts[level] ?? {};
  for (const m of Object.keys(need) as Material[]) { const n = need[m]! - (mats[m] ?? 0); if (n > 0) out[m] = n; }
  return out;
}
/** (RB37) the THINGS the next level wants */
export const goodsOf = (level: number): readonly Wanted[] => FORT_GOODS[level] ?? [];
export const fitsWant = (w: Wanted, kind: number): boolean => (w.worth !== undefined ? LOOT[kind].cash >= w.worth : w.rare !== undefined ? LOOT[kind].rarity >= w.rare && LOOT[kind].cash > 0 : w.ids!.includes(LOOT[kind].id));
/** WHICH of these things would go into it: for each want, the cheapest that isn't locked up or marked not for sale, else the cheapest that is; null where there's nothing. The host takes exactly these, and Dave shows exactly these */
export function goodsFrom<R extends { id: number; kind: number; safe?: boolean; favourite?: boolean; night?: boolean }>(level: number, bank: readonly R[]): { want: Wanted; rec: R | null }[] {
  const left = [...bank].sort((a, b) => Number(!!(a.safe || a.favourite)) - Number(!!(b.safe || b.favourite)) || saleValue(a) - saleValue(b) || a.id - b.id); // (RB38.1: by what each would SELL for: a drill taken at night is worth two, and used to go in first)
  return goodsOf(level).map((want) => { const i = left.findIndex((r) => fitsWant(want, r.kind)); return { want, rec: i < 0 ? null : left.splice(i, 1)[0] }; });
}
/** what a level's materials are worth when the match is counted up: a fort counts for all that went into it, so building one is never a mistake */
export const partsWorth = (level: number): number => Object.entries(FORT.parts[level] ?? {}).reduce((n, [m, k]) => n + k! * (MATCH.mats[m] ?? 0), 0);
/** (RB31) WHAT YOU'RE WORTH when time runs out, bit by bit: the host counts everyone up like this (Sim.scoreOf), and HOW TO WIN shows you your own the same way */
export interface Worth { cash: number; stash: number; mats: number; gear: number; fort: number; total: number }
export function worthOf(cash: number, stash: number, held: Partial<Record<string, number>>, gearPrices: number, fortSpent: number): Worth {
  const mats = Math.round(Object.entries(held).reduce((n, [k, v]) => n + (v ?? 0) * (MATCH.mats[k] ?? 0), 0)), gear = Math.round(gearPrices * MATCH.gear), fort = Math.round(fortSpent * FORT.worth);
  return { cash, stash, mats, gear, fort, total: cash + stash + mats + gear + fort };
}
/** (RB33) what has gone into a fort's home security: money and materials, counted like the fort itself */
export const snareWorth = (mask: number): number => SNARES.reduce((n, s, i) => n + (mask & (1 << i) ? s.price + Object.entries(s.parts).reduce((k, [m, q]) => k + q! * (MATCH.mats[m] ?? 0), 0) : 0), 0);
/** everything that has gone into a fort of this level: the money, and what its materials were worth */
export function spentOn(level: number): number { let n = 0; for (let l = 1; l < level; l++) n += (FORT.cost[l] ?? 0) + partsWorth(l); return n; }
export interface Progress { cash: number; level: number; cashOk: boolean; levelOk: boolean; won: boolean; share: number; /** which milestone they have reached (0: none) */ mark: number }
export function wealthOf(cash: number, level: number): Progress {
  const cashOk = cash >= WEALTH.cash, levelOk = level >= WEALTH.level, share = Math.max(0, Math.min(1, cash / WEALTH.cash));
  let mark = 0; for (const m of WEALTH.milestones) if (cash >= WEALTH.cash * m) mark++;
  return { cash, level, cashOk, levelOk, won: cashOk && levelOk, share, mark };
}
