// WHAT A SHELF SLOT GETS (RB22.3b). Blake: rarity belongs to the KIND of thing; "randomise eligible loot positions and
// rarities during restocking while keeping merchandise appropriate to each department"; "even a basic hardware shop
// could occasionally contain something incredibly valuable".
// A loot spot in a plan can name a DEPARTMENT instead of being one fixed thing. When the match starts, and at every
// morning's restock, each such slot rolls a rarity (the shop's class sets the odds: his table) and gets a thing of that
// rarity from its department. A department with nothing that rare gives the next rarity down (then up).
import { LOOT, kindOf } from "./loot.js";
import type { Rarity } from "./rarity.js";

export type ShopClass = "low" | "mid" | "high";
/** the chance (%) of each rarity, common .. legendary, by the shop's class: Blake's starting table */
export const ODDS: Record<ShopClass, [number, number, number, number, number]> = {
  low: [65, 25, 8, 1.8, 0.2],
  mid: [35, 40, 20, 4.5, 0.5],
  high: [10, 25, 40, 22, 3],
};
/** what each department can put on a shelf (things small enough to stand on one), or on the floor (`heavy`) */
export const DEPTS: Record<string, string[]> = {
  plumbing: ["brass_fittings", "copper_pipe", "gold_tap"],
  electrical: ["extension_lead", "box_of_batteries", "cable_reel"],
  power: ["battery_pack", "power_drill", "impact_driver"],
  hand: ["claw_hammer", "screwdriver_set", "toolbox"],
  fixings: ["box_of_screws", "box_of_hinges", "bag_of_bolts", "metal_brackets"],
  paint: ["paint_tin", "paint_sprayer"],
  garden: ["garden_hose", "sprinkler", "rubber_boots", "leaf_blower"],
  rope: ["rubber_straps", "rope_coil", "metal_chain"],
  heavy: ["cement_bag", "arc_welder", "generator"],
};
/** a shop's hidden treasure: a LEGENDARY roll in any of its departments gives one of these ("somebody put it back on the wrong shelf") */
export const WILD: Record<string, string[]> = { rivet: ["golden_plunger"] };

/** which rarity a roll of 0..1 lands on, for a shop of this class */
export function rollRarity(cls: ShopClass, r: number): Rarity {
  const o = ODDS[cls]; let at = r * (o[0] + o[1] + o[2] + o[3] + o[4]);
  for (let i = 0; i < 5; i++) { if (at < o[i]) return i as Rarity; at -= o[i]; }
  return 0;
}
const pools = new Map<string, number[][]>();
/** a department's kinds, sorted into the five rarities */
function pool(dept: string): number[][] {
  let p = pools.get(dept);
  if (!p) { p = [[], [], [], [], []]; for (const id of DEPTS[dept] ?? []) { const k = kindOf(id); p[LOOT[k].rarity].push(k); } pools.set(dept, p); }
  return p;
}
/** Fill one slot: `rnd` is the match's own generator (the same on every run of the same seed). Returns a loot kind. */
export function rollKind(dept: string, shop: string, cls: ShopClass, rnd: () => number): number {
  const want = rollRarity(cls, rnd()), p = pool(dept), pick = (a: number[]) => a[Math.floor(rnd() * a.length)];
  const wild = WILD[shop];
  if (want === 4 && wild?.length) return kindOf(wild[Math.floor(rnd() * wild.length)]);
  for (let r = want; r >= 0; r--) if (p[r].length) return pick(p[r]);
  for (let r = want + 1; r < 5; r++) if (p[r].length) return pick(p[r]);
  throw new Error("an empty department: " + dept);
}
/** every kind any department can roll (so their models are loaded) */
export const rollable = (): number[] => [...Object.values(DEPTS).flat(), ...Object.values(WILD).flat()].map(kindOf);
