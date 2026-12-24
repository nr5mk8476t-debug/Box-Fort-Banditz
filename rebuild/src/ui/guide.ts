// (RB30) WHAT NEXT? One clear thing to do, worked out from how the match really stands (never a script to be followed in order). Pure: the page gives
// it the facts and draws the answer; test/guide.test.ts walks it through a first match.
import { FORT, MATCH } from "../sim/tune.js";
import { WEALTH, partsShort, stepOf } from "../sim/wealth.js";
import { LOOT, MATERIALS, type Material } from "../sim/loot.js";
import type { Phase } from "../sim/clock.js";

export interface Facts {
  phase: Phase; rounds: number; lobby?: boolean; over?: boolean;
  /** seconds of scavenging left; seconds to walk home from here */
  left: number; walk: number;
  cash: number; level: number; building?: boolean; mats: Partial<Record<string, number>>;
  /** loot kinds on them (hands, pockets, trolley) and in the stash; can they carry any more? */
  carried: readonly number[]; stash: readonly number[]; full: boolean;
  home: boolean; /** seconds till the next thing banks (0: nothing is) */ banking: number;
  jail: number; stars: number; tied?: boolean; aiming?: boolean;
  /** have they ever done it this match? */
  did: { grab: boolean; bank: boolean; sell: boolean; scrap: boolean; build: boolean };
}
export type Place = "home" | "penny" | "steve" | "dave" | "shop" | "duck";
export interface Goal { id: string; icon: string; title: string; line: string; go?: Place; /** a shop that has this */ want?: Material; urgent?: boolean; /** a longer word for someone who has never done it */ hint?: string }
const $ = (n: number) => "$" + Math.round(n).toLocaleString("en-AU");

/** what the next level still wants: the money and the materials that are missing */
export function missing(f: Pick<Facts, "cash" | "level" | "mats">): { cash: number; parts: Partial<Record<Material, number>>; ok: boolean; max: boolean } {
  if (f.level >= 6) return { cash: 0, parts: {}, ok: false, max: true };
  const cash = Math.max(0, FORT.cost[f.level] - f.cash), parts = partsShort(f.level, f.mats);
  return { cash, parts, ok: !cash && !Object.keys(parts).length, max: false };
}
/** Does scrapping these give any of the materials the next level is short of? How many of which. */
export function helps(kinds: readonly number[], level: number, mats: Partial<Record<string, number>>): Partial<Record<Material, number>> {
  const short = partsShort(level, mats), out: Partial<Record<Material, number>> = {};
  for (const m of MATERIALS) { const n = kinds.reduce((t, k) => t + (LOOT[k].salvage[m] ?? 0), 0); if (short[m] && n) out[m] = Math.min(n, short[m]!); }
  return out;
}

export function nextStep(f: Facts): Goal | null {
  if (f.over) return null;
  if (f.lobby) return { id: "lobby", icon: "clock", title: "WAITING TO START", line: "Have a run about. The host starts the match." };
  if (f.jail > 0) return { id: "jail", icon: "cuffs", title: "YOU'RE NICKED", line: `E picks the lock. Or wait ${Math.ceil(f.jail)} s.` };
  if (f.phase === "sudden") return f.tied ? { id: "duck", icon: "duck", title: "GET THE GOLDEN DUCK HOME", line: `Hold it in your fort for ${MATCH.duck} seconds to win.`, go: "duck", urgent: true } : { id: "duck", icon: "duck", title: "SUDDEN DEATH", line: "First of them to get the duck home wins. Get in the way.", go: "duck" };
  if (f.phase === "ready") return { id: "ready", icon: "moneybag", title: "GET FILTHY RICH", line: `Fort level ${WEALTH.level} and ${$(WEALTH.cash)} in cash wins.` };
  const worth = f.carried.reduce((n, k) => n + LOOT[k].cash, 0), need = missing(f), next = need.max ? null : stepOf(f.level + 1), scavenging = f.phase === "day" || f.phase === "night" || !f.rounds;
  const wantsBuild = !f.building && !need.max && f.level < WEALTH.level, stashHelps = helps(f.stash, f.level, f.mats), short = Object.keys(need.parts) as Material[];

  if (f.carried.length && scavenging) {
    if (f.home) return { id: "bank", icon: "fort", title: "STAY INSIDE YOUR FENCE", line: f.banking > 0 ? `Banks in ${Math.ceil(f.banking)} s` : "Your loot is about to bank.", go: "home", hint: "Ten seconds at home and it's yours for good." };
    if (f.rounds && f.left <= Math.max(18, f.walk + MATCH.bank + 6)) return { id: "home", icon: "home", title: "GET HOME NOW", line: `${$(worth)} on you. What isn't banked at the bell is LOST.`, go: "home", urgent: true };
    if (f.full || !f.did.bank || worth >= 900) return { id: "home", icon: "home", title: "GET YOUR LOOT HOME", line: `${$(worth)} on you${f.full ? ", and no room for more" : ""}.`, go: "home", hint: "Follow the arrow to your own fort." };
  }
  if (f.stars > 1 && scavenging) return { id: "hide", icon: "police", title: "LOSE THE POLICE", line: "Get out of sight until your stars go." };
  if (wantsBuild && need.ok) return { id: "build", icon: "build", title: f.level === 2 ? "BEGIN YOUR WEALTH EMPIRE" : "UPGRADE YOUR FORT", line: `You can build ${next!.name}.`, go: "dave", hint: "Dodgy Dave, at the clock tower. He starts at once." };
  // (short of a material: the junk in the stash may have it)
  if (wantsBuild && short.length && Object.keys(stashHelps).length && (need.cash === 0 || (f.did.sell && !f.did.scrap))) return { id: "scrap", icon: "scrap", title: "VISIT SCRAPPY STEVE", line: `Scrap for ${words(stashHelps)}: it's for your next fort.`, go: "steve", hint: "Selling makes cash. Scrapping makes materials." };
  if (f.stash.length) return { id: "sell", icon: "sell", title: f.did.sell ? "SELL YOUR LOOT" : "VISIT PENNY PINCHER", line: `${$(f.stash.reduce((n, k) => n + LOOT[k].cash, 0))} is sitting in your stash.`, go: "penny", hint: "She's the one at the pink counter. Pick what to sell." };
  if (!scavenging) return { id: "wait", icon: "prep", title: "NEARLY MORNING", line: wantsBuild ? `Next: ${next!.name}, ${need.cash ? $(need.cash) + " more" : words(need.parts) + " more"}.` : "The shops are restocking." };
  if (f.building) return { id: "building", icon: "build", title: "UNDER CONSTRUCTION", line: "Dave is hammering at your fort." };
  if (wantsBuild && !need.cash && short.length) return { id: "parts", icon: short[0], title: `STEAL SOMETHING WITH ${short[0] === "luxury" ? "LUXURY SCRAP" : short[0].toUpperCase()}`, line: `${words(need.parts)} more for ${next!.name}.`, go: "shop", want: short[0], hint: "Each thing's card shows what it scraps into." };
  if (!f.did.grab) return f.aiming ? { id: "pick", icon: "hand", title: "PICK IT UP", line: "Press E. It's yours now." } : { id: "find", icon: "shop", title: "FIND SOMETHING TO STEAL", line: "Go into a shop. Look for a coloured outline.", go: "shop", hint: "Small things go in your pockets by themselves." };
  if (f.carried.length) return { id: "more", icon: "bag", title: "GRAB A BIT MORE", line: `${$(worth)} on you. Room for more, or take it home.`, go: "home" };
  const togo = WEALTH.cash - f.cash;
  if (f.level >= WEALTH.level) return { id: "rich", icon: "moneybag", title: "BECOME FILTHY RICH", line: `${$(togo)} to go. Your fort is ready.`, go: "shop" };
  return { id: "steal", icon: "shop", title: "STEAL SOME MORE", line: need.cash ? `${$(need.cash)} more for ${next!.name}.` : `Next: ${next!.name}.`, go: "shop" };
}
/** "3 wood and 2 metal" */
export const words = (p: Partial<Record<string, number>>): string => { const l = Object.entries(p).filter(([, n]) => n).map(([m, n]) => `${n} ${m === "luxury" ? "luxury scrap" : m}`); return l.length > 1 ? l.slice(0, -1).join(", ") + " and " + l[l.length - 1] : l[0] ?? ""; };
/** the victory, as two ticks and what is left (the page's progress card and the inventory's MY FORT page both say this) */
export function victory(cash: number, level: number): { cashOk: boolean; levelOk: boolean; share: number; line: string } {
  const cashOk = cash >= WEALTH.cash, levelOk = level >= WEALTH.level;
  return { cashOk, levelOk, share: Math.min(1, cash / WEALTH.cash), line: cashOk && levelOk ? "FILTHY RICH!" : cashOk ? `You have the money. Now reach fort level ${WEALTH.level}.` : levelOk ? `Your fort is ready. ${$(WEALTH.cash - cash)} to go.` : `${$(WEALTH.cash - cash)} and ${WEALTH.level - level} fort level${WEALTH.level - level === 1 ? "" : "s"} to go.` };
}
