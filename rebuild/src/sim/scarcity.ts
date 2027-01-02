// RB41: HOW MUCH THERE IS TO STEAL (Blake: "There currently appears to be too much merchandise... Players should care about their merchandise"). An EXPERIMENT: five ways to stock the city, to be played against each other. `A` is exactly
// what there was. The host's machine decides; everybody else is told what stands where, as always. Pick one with ?loot=C on the host's link (BFB_LOOT=C in the labs).
// It works by the PLACE: each morning a shop fills only so many of its places, and WHICH ones is a throw of the dice, so a department that was bare yesterday may not be today. What nobody took stays where it is. Nothing here makes a thing: a place is one thing for the
// whole match (`Sim.items`), so nothing can be stocked twice. Left alone: the pile off the lorry, wheels on hoisted cars, the claw machine, evidence, and what the forts need whole (`Sim.topUp`), so that no recipe is ever out of reach.
export type LootPlan = "A" | "B" | "C" | "D" | "E" | "F";
/** `shelf`, `prize`: the share of those places left bare. `deliver`: how many shops have a DELIVERY each morning: every prize place full, and dearer things than usual in them */
export interface Stocking { name: string; shelf: number; prize: number; deliver: number }
export const LOOT_PLANS: Record<LootPlan, Stocking> = {
  A: { name: "As it was", shelf: 0, prize: 0, deliver: 0 },
  B: { name: "Moderate scarcity", shelf: 0.18, prize: 0.18, deliver: 0 },
  C: { name: "Competitive scarcity", shelf: 0.3, prize: 0.3, deliver: 0 },
  D: { name: "High scarcity", shelf: 0.43, prize: 0.43, deliver: 0 },
  E: { name: "Deliveries", shelf: 0.05, prize: 0.35, deliver: 2 },
  F: { name: "Competitive, with deliveries", shelf: 0.3, prize: 0.4, deliver: 2 },
};
const g = globalThis as unknown as { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
const asked = (typeof g.location?.search === "string" ? new URLSearchParams(g.location.search).get("loot") : g.process?.env?.BFB_LOOT)?.toUpperCase();
/** the plan the next match is made with */
export const STOCKING: { plan: LootPlan } = { plan: asked && asked in LOOT_PLANS ? (asked as LootPlan) : "A" };
/** (RB44) SHOPS THAT KEEP FEWER OF THEIR PLACES FULL, whatever the plan. Measured over 28 matches: RIVET HARDWARE made a THIRD of all the money in the city (the next shop, 6%). It has 60 places where a small shop has 11, it is seven seconds from two forts, and a
 *  trip there paid $640 a minute against $300 at its neighbours and $450 at the posh end. So nobody had much reason to go anywhere else. It is as big and as cluttered as ever; there is just less of it you can lift on any one morning, and what there is moves about.
 *  In a match only, and the same shelves-are-bare rule as everywhere else: what Dave wants whole is always topped up (BFB_OWN=0 in the labs: without) */
export const OWN_CUT: Record<string, { shelf: number; prize: number }> = g.process?.env?.BFB_OWN === "0" ? {} : { rivet: { shelf: 0.35, prize: 0.45 } };
export const cutOf = (s: Stocking, shop: string, prize: boolean, match: boolean): number => { const own = match ? OWN_CUT[shop] : undefined; return 1 - (1 - (prize ? s.prize : s.shelf)) * (1 - (own ? (prize ? own.prize : own.shelf) : 0)); };
/** a delivery: rare and epic weigh this much more in the roll, and the shop may hold one epic more */
export const DELIVERY = { rare: 0.6, epic: 3 };
/** how many of `n` places are filled today: never none of several, and the odd fraction is a throw of the dice, so that a shop with one place is sometimes bare and not always or never */
export function filled(n: number, cut: number, rnd: () => number): number { const want = n * (1 - cut), k = Math.floor(want) + (rnd() < want % 1 ? 1 : 0); return Math.max(n > 1 ? 1 : 0, Math.min(n, k)); }
