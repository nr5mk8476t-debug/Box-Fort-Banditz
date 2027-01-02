// (RB30) WHAT NEXT? One clear thing to do, worked out from how the match really stands (never a script to be followed in order). Pure: the page gives
// it the facts and draws the answer; test/guide.test.ts walks it through a first match.
import { FORT, MATCH } from "../sim/tune.js";
import { goodsFrom, PRIVATE_SALE, WEALTH, partsShort, stepOf } from "../sim/wealth.js";
import { LOOT, MATERIALS, type Material } from "../sim/loot.js";
import type { Phase } from "../sim/clock.js";

export interface Facts {
  phase: Phase; rounds: number; lobby?: boolean; over?: boolean;
  /** seconds of scavenging left; seconds to walk home from here */
  left: number; walk: number;
  cash: number; level: number; building?: boolean; mats: Partial<Record<string, number>>;
  /** loot kinds on them (hands, pockets, trolley) and in the stash; can they carry any more? */
  carried: readonly number[]; stash: readonly number[]; full: boolean;
  /** (RB44) something in both hands, or pushed: it has to be let go of */ holding?: boolean; home: boolean; /** seconds till the next thing banks (0: nothing is) */ banking: number;
  jail: number; stars: number; tied?: boolean; aiming?: boolean;
  /** have they ever done it this match? */
  /** (RB31) what they have asked to track, and the way they have asked for; and what PENNY would really pay for the whole stash */
  /** (RB32) somebody has their hands on your things right now; somebody ran off with one a moment ago; the rival fort most worth a visit tonight */
  /** (RB33) PENNY has gone home till the bell; is there another day to sell on? */ shut?: boolean; last?: boolean;
  robbing?: { who: string; what: string }[]; chase?: { who: string; what: string; /** it was dropped, and lies here */ lies?: string }; target?: { who: string; worth: number };
  /** (RB35) the wanted thing: its name, where, who has it (null: nobody), is it mine, has it only just been news? */
  hot?: { name: string; shop: string; who: string | null; mine: boolean; out: boolean; fresh: boolean; pays: number; /** (RB35.1) where it was last seen, in words, and how long ago (s) */ near?: string; ago?: number };
  track?: { fort: boolean; goal: boolean; errand: Place | null }; stashPay?: number; /** (RB37) what all of it on you would sell for */ onMe?: number;
  did: { grab: boolean; bank: boolean; sell: boolean; scrap: boolean; build: boolean };
}
export type Place = "home" | "penny" | "steve" | "dave" | "barry" | "shop" | "duck" | "rival" | "thief" | "hot";
export interface Goal { id: string; icon: string; title: string; line: string; go?: Place; /** a shop that has this */ want?: Material; urgent?: boolean; /** a longer word for someone who has never done it */ hint?: string }
const $ = (n: number) => "$" + Math.round(n).toLocaleString("en-AU");

/** what the next level still wants: the money and the materials that are missing */
export function missing(f: Pick<Facts, "cash" | "level" | "mats"> & { stash?: readonly number[] }): { cash: number; parts: Partial<Record<Material, number>>; /** (RB37) the things Dave wants whole that aren't banked */ goods: { name: string; hint: string }[]; ok: boolean; max: boolean } {
  if (f.level >= 6) return { cash: 0, parts: {}, goods: [], ok: false, max: true };
  const cash = Math.max(0, FORT.cost[f.level] - f.cash), parts = partsShort(f.level, f.mats), goods = goodsFrom(f.level, (f.stash ?? []).map((kind, id) => ({ id, kind }))).filter((g) => !g.rec).map((g) => g.want);
  return { cash, parts, goods, ok: !cash && !Object.keys(parts).length && !goods.length, max: false };
}
/** Does scrapping these give any of the materials the next level is short of? How many of which. */
export function helps(kinds: readonly number[], level: number, mats: Partial<Record<string, number>>): Partial<Record<Material, number>> {
  const short = partsShort(level, mats), out: Partial<Record<Material, number>> = {};
  for (const m of MATERIALS) { const n = kinds.reduce((t, k) => t + (LOOT[k].salvage[m] ?? 0), 0); if (short[m] && n) out[m] = Math.min(n, short[m]!); }
  return out;
}

/** the way somewhere, because they pressed FIND ... in the folder */
const ERRANDS: Record<Place, Goal> = {
  penny: { id: "errand", icon: "sell", title: "FIND PENNY PINCHER", line: "The pink counter at the clock tower. She buys loot.", go: "penny" },
  steve: { id: "errand", icon: "scrap", title: "FIND SCRAPPY STEVE", line: "At the clock tower. He turns loot into materials.", go: "steve" },
  dave: { id: "errand", icon: "build", title: "FIND DODGY DAVE", line: "At the clock tower. He builds your next fort.", go: "dave" },
  barry: { id: "errand", icon: "backpack", title: "FIND BIG BACKPACK BARRY", line: "At the clock tower. Bags, boots and wheels.", go: "barry" },
  shop: { id: "errand", icon: "shop", title: "FIND A SHOP", line: "Go in and look for a coloured outline.", go: "shop" },
  home: { id: "errand", icon: "home", title: "HEAD HOME", line: "Drop your loot inside your fence. It banks by itself.", go: "home" },
  duck: { id: "errand", icon: "duck", title: "FIND THE DUCK", line: "", go: "duck" },
  rival: { id: "errand", icon: "home", title: "RAID A FORT", line: "", go: "rival" }, hot: { id: "errand", icon: "star", title: "AFTER IT", line: "", go: "hot" }, thief: { id: "errand", icon: "fist", title: "GET IT BACK", line: "", go: "thief" },
};
/** WHAT MATTERS MOST (RB35.1; Blake's list, highest first). Every step below says which it is, and nextStep tries them in this order:
 *  1 danger (a break-in, a thief running, the police on you, loot about to be lost)  2 the win, there to be taken  3 loot that is banking  4 the wanted thing in your arms
 *  5 whatever YOU asked for (a FIND button, the map)  6 your fort (build, scrap, sell)  7 what's going on in town (the wanted thing, a fort worth raiding)  8 what to do when there's nothing else.
 *  One change: a sale that WINS comes before everything, even a break-in: win, and there is nothing left to steal. What is left out of the card is still told: the news, the small map. */
export function nextStep(f: Facts): Goal | null {
  if (f.over) return null;
  if (f.lobby) return { id: "lobby", icon: "clock", title: "WAITING TO START", line: "Have a run about. The host starts the match." };
  // (RB33.1) PENNY has shut: whatever sent them to her (a FIND button, a map pin, a full stash), this is the one place that says what to do instead
  const errand = f.track?.errand, private6 = f.level >= PRIVATE_SALE;
  const sentTo = (p: Place): Goal => p === "hot" && hotGo ? hotGo : p !== "penny" || !f.shut ? (p === "penny" && private6 ? { ...ERRANDS.penny, title: "SELL AT YOUR FORT", line: "Penny's Cousin buys at your own fort." } : ERRANDS[p]) : private6 ? { id: "errand", icon: "sell", title: "SELL AT YOUR FORT", line: "Penny has closed. Her cousin at your fort hasn't.", go: "penny" }
    : { id: "shut", icon: "moon", title: "PENNY HAS GONE HOME", line: f.last ? "It's the last night. Banked loot counts towards your net worth." : "She opens again after the night. Till then, guard what you've got.", go: "home" };
  if (f.jail > 0) return { id: "jail", icon: "cuffs", title: "YOU'RE NICKED", line: `E picks the lock. Or wait ${Math.ceil(f.jail)} s.` };
  if (f.phase === "sudden") return f.tied ? { id: "duck", icon: "duck", title: "GET THE GOLDEN DUCK HOME", line: `Hold it in your fort for ${MATCH.duck} seconds to win.`, go: "duck", urgent: true } : { id: "duck", icon: "duck", title: "SUDDEN DEATH", line: "First of them to get the duck home wins. Get in the way.", go: "duck" };
  if (f.phase === "ready") return { id: "ready", icon: "moneybag", title: "GET FILTHY RICH", line: `Fort level ${WEALTH.level} and ${$(WEALTH.cash)} in cash wins.` };
  const worth = f.onMe ?? f.carried.reduce((n, k) => n + LOOT[k].cash, 0), need = missing(f), next = need.max ? null : stepOf(f.level + 1), scavenging = f.phase === "day" || f.phase === "night" || !f.rounds;
  const tracking = !!f.track?.fort, wantsBuild = !f.building && !need.max && (f.level < WEALTH.level || tracking), stashHelps = helps(f.stash, f.level, f.mats), short = Object.keys(need.parts) as Material[];
  const toSell = f.stash.length > 0 && !(f.shut && !private6), togo = WEALTH.cash - f.cash, pay = f.stashPay ?? f.stash.reduce((n, k) => n + LOOT[k].cash, 0), buyer = f.shut || private6 ? "Penny's Cousin" : "Penny";
  const seen = f.hot?.near ? `Last seen near ${f.hot.near}${f.hot.ago === undefined ? "" : f.hot.ago < 2 ? ", just now" : `, ${Math.round(f.hot.ago)} s ago`}.` : "Nobody has seen it lately.";
  const hotGo: Goal | null = !f.hot || f.hot.mine || !scavenging || f.left < 40 ? null : !f.hot.out ? { id: "hot", icon: "star", title: `WANTED: ${f.hot.name}`, line: `It's in ${f.hot.shop}. ${$(f.hot.pays)} for getting it home, and it's yours to sell.`, go: "hot" } : { id: "hot", icon: "star", title: f.hot.who ? `${f.hot.who.toUpperCase()} HAS ${f.hot.name}` : `${f.hot.name}, DROPPED`, line: seen, go: "hot" };

  // 2, first of all: the last sale, or the last bit of building
  if (f.level >= WEALTH.level && togo > 0 && toSell && pay >= togo) return { id: "winning", icon: "crown", title: "SELL TO WIN", line: `${buyer} will pay ${$(pay)}. You need ${$(togo)}.`, go: "penny", urgent: true };
  if (f.level === WEALTH.level - 1 && !f.building && need.ok && f.cash - FORT.cost[f.level] >= WEALTH.cash) return { id: "winbuild", icon: "crown", title: "BUILD TO WIN", line: `Build ${next!.name} and you'll still have ${$(WEALTH.cash)}.`, go: "dave", urgent: true };
  // 1: danger
  if (f.robbing?.length && scavenging) return { id: "robbing", icon: "warn", title: "BREAK-IN AT YOUR FORT", line: f.robbing.length === 1 ? `${f.robbing[0].who} is lifting your ${f.robbing[0].what}. Knock them off it.` : `${f.robbing.length} bandits: ${f.robbing.map((r) => `${r.who}, ${r.what}`).join(". ")}.`, go: "home", urgent: true };
  if (f.chase && scavenging) return { id: "chase", icon: "fist", title: "GET IT BACK", line: f.chase.lies ? `Your ${f.chase.what} is on the ground near ${f.chase.lies}.` : `${f.chase.who} has your ${f.chase.what}. Knock them down and it falls.`, go: "thief", urgent: true };
  if (f.carried.length && scavenging) { // (3: loot that is banking, or about to be lost)
    if (f.home) return { id: "bank", icon: "fort", title: f.holding ? "LET GO OF IT" : "HOME SAFE", line: f.holding ? "Press G. It banks by itself: no need to wait." : f.banking > 0 ? `Banks by itself in ${Math.ceil(f.banking)} s. Off you go.` : "It banks by itself. Off you go.", go: "home", hint: "A thief with a lockpick can still take it until it's banked." };
    if (f.rounds && f.left <= Math.max(18, f.walk + MATCH.bank + 6)) return { id: "home", icon: "home", title: "GET HOME NOW", line: `${$(worth)} on you. What isn't banked at the bell is lost.`, go: "home", urgent: true };
  }
  if (f.stars > 1 && scavenging) return { id: "hide", icon: "police", title: "LOSE THE POLICE", line: f.carried.length ? "Get out of sight. If they catch you, they take your loot." : "Get out of sight until your stars go." };
  // 4: you have it, and everybody knows
  if (f.hot?.mine && scavenging) return { id: "hotmine", icon: "star", title: "GET IT HOME", line: `Everyone knows you have ${f.hot.name}. ${$(f.hot.pays)} when it banks.`, go: "home", urgent: true };
  // 5: what they asked for
  const full = f.carried.length > 0 && f.full && scavenging;
  if (errand && errand !== "home" && !(errand === "shop" && full) && !(errand === "hot" && !hotGo)) return sentTo(errand);
  if (f.carried.length && scavenging && (errand === "home" || f.full || !f.did.bank || worth >= 900)) return { id: "home", icon: "home", title: "GET YOUR LOOT HOME", line: `${$(worth)} on you${f.full ? ", and no room for more" : ""}.`, go: "home", hint: "Follow the arrow to your own fort." };
  // 6: the fort
  if (wantsBuild && need.ok) return { id: "build", icon: "build", title: f.level === 2 ? "BEGIN YOUR WEALTH EMPIRE" : "UPGRADE YOUR FORT", line: `You can build ${next!.name}.`, go: "dave", hint: "Dodgy Dave, at the clock tower. He starts at once." };
  if (f.level >= WEALTH.level && togo > 0 && f.stash.length && !toSell && !f.last && pay >= togo) return { id: "guard", icon: "crown", title: "ENOUGH TO WIN", line: `${$(pay)} on your shelves. Guard it, and sell when Penny opens.`, go: "home" };
  const first = !f.did.sell || !f.did.bank, worthIt = pay >= 60 || first || (!need.max && need.cash > 0 && pay >= need.cash) || !scavenging;
  // (short of a material: the junk in the stash may have it)
  if (wantsBuild && short.length && Object.keys(stashHelps).length && (tracking || need.cash === 0 || (f.did.sell && !f.did.scrap))) return { id: "scrap", icon: "scrap", title: "VISIT SCRAPPY STEVE", line: `Scrap for ${words(stashHelps)}: it's for your next fort.`, go: "steve", hint: "Selling makes cash. Scrapping makes materials." };
  const sell: Goal = { id: "sell", icon: "sell", title: private6 ? "SELL AT YOUR FORT" : f.did.sell ? "SELL YOUR LOOT" : "VISIT PENNY PINCHER", line: `${buyer} will pay ${$(pay)} for what you've banked.`, go: "penny", hint: private6 ? undefined : "She's the one at the pink counter. Pick what to sell." };
  if (toSell && worthIt) return sell;
  if (!scavenging) return { id: "wait", icon: "prep", title: "NEARLY MORNING", line: wantsBuild ? `Next: ${next!.name}, ${need.cash ? $(need.cash) + " more" : short.length ? words(need.parts) + " more" : need.goods.length ? need.goods[0].name.toLowerCase() : "ready to build"}.` : "The shops are restocking." };
  // 7: about town. (Night, empty-handed, with time to get there and back: somebody's shelves are worth more than another trip to a shop)
  if (hotGo && !f.carried.length && (f.hot!.fresh || f.did.grab)) return hotGo;
  // (RB37: only for somebody who has gone and got a lockpick. It is a thing you can do, day or night, not what the night is for)
  if (scavenging && f.target && f.target.worth >= 100 && !f.carried.length && f.left > 45) return { id: "raid", icon: "lockpick", title: `${f.target.who.toUpperCase()}'S GATE`, line: `You have a lockpick, and there's ${$(f.target.worth)} on show in there.`, go: "rival", hint: "Three pins, then ten seconds. They'll know at once." };
  if (f.phase === "night" && !f.carried.length && f.left > 25 && f.did.grab) return { id: "night", icon: "moon", title: "NIGHT SHIFT", line: "What you take off a shelf tonight sells for double.", go: "shop", hint: "More police about, though. The mark stays on it: sell it whenever you like." };
  // 8: what to do next
  if (f.level >= WEALTH.level && togo > 0 && togo <= WEALTH.cash * 0.2 && !f.stash.length && !f.carried.length) return { id: "close", icon: "moneybag", title: `${$(togo)} TO GO`, line: "One more good haul should do it.", go: "shop" };
  if (f.building) return f.level === WEALTH.level - 1 && togo <= 0 ? { id: "building", icon: "crown", title: "NEARLY THERE", line: "When Dave finishes your fort, you win. Don't spend anything." } : { id: "building", icon: "build", title: "UNDER CONSTRUCTION", line: "Dave is hammering at your fort." };
  if (wantsBuild && !need.cash && !short.length && need.goods.length) return { id: "goods", icon: "crate", title: `FIND ${need.goods[0].name.toUpperCase()}`, line: `Dave wants it whole for ${next!.name}: ${need.goods[0].hint}.`, go: "shop", hint: "Bank it and keep it. Don't sell it, don't scrap it." };
  if (wantsBuild && !need.cash && short.length) return { id: "parts", icon: short[0], title: `STEAL SOMETHING WITH ${short[0] === "luxury" ? "LUXURY SCRAP" : short[0].toUpperCase()}`, line: `${words(need.parts)} more for ${next!.name}.`, go: "shop", want: short[0], hint: "Each thing's card shows what it scraps into." };
  if (!f.did.grab) return f.aiming ? { id: "pick", icon: "hand", title: "PICK IT UP", line: "Press E. It's yours now." } : { id: "find", icon: "shop", title: "FIND SOMETHING TO STEAL", line: "Go into a shop. Look for a coloured outline.", go: "shop", hint: "Small things go in your pockets by themselves." };
  if (f.carried.length) return { id: "more", icon: "bag", title: "GRAB A BIT MORE", line: `${$(worth)} on you. Room for more, or take it home.`, go: "home" };
  if (toSell) return sell;
  if (f.level >= WEALTH.level) return { id: "rich", icon: "moneybag", title: "BUILD YOUR FORTUNE", line: `${$(togo)} to go. Your fort is ready.`, go: "shop" };
  return { id: "steal", icon: "shop", title: "STEAL SOME MORE", line: need.cash ? `${$(need.cash)} more for ${next!.name}.` : `Next: ${next!.name}.`, go: "shop" };
}
/** (RB35.1) THE CARD DOESN'T TWITCH: a new step has to last `HOLD` seconds before it takes the card, unless it's urgent (or there was nothing there). The one being shown keeps its words up to date. */
export class Steady {
  static HOLD = 0.7; private on: Goal | null = null; private next = ""; private since = 0;
  /** `calc` is the step worked out now, `now` in seconds */
  step(calc: Goal | null, now: number): Goal | null {
    const id = calc?.id ?? "", was = this.on?.id ?? ""; if (id === was || !this.on || !calc || calc.urgent || id === "errand") { this.next = ""; return (this.on = calc); }
    if (this.next !== id) { this.next = id; this.since = now; } if (now - this.since >= Steady.HOLD) { this.next = ""; return (this.on = calc); }
    return this.on;
  }
  clear() { this.on = null; this.next = ""; }
}
/** "3 wood and 2 metal" */
export const words = (p: Partial<Record<string, number>>): string => { const l = Object.entries(p).filter(([, n]) => n).map(([m, n]) => `${n} ${m === "luxury" ? "luxury scrap" : m}`); return l.length > 1 ? l.slice(0, -1).join(", ") + " and " + l[l.length - 1] : l[0] ?? ""; };
/** the victory, as two ticks and what is left (the page's progress card and the inventory's MY FORT page both say this) */
export function victory(cash: number, level: number): { cashOk: boolean; levelOk: boolean; share: number; line: string } {
  const cashOk = cash >= WEALTH.cash, levelOk = level >= WEALTH.level;
  return { cashOk, levelOk, share: Math.min(1, cash / WEALTH.cash), line: cashOk && levelOk ? "FILTHY RICH!" : cashOk ? `You have the money. Now reach fort level ${WEALTH.level}.` : levelOk ? `Your fort is ready. ${$(WEALTH.cash - cash)} to go.` : `${$(WEALTH.cash - cash)} and ${WEALTH.level - level} fort level${WEALTH.level - level === 1 ? "" : "s"} to go.` };
}
