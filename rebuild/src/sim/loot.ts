// What can be stolen (RB2, Blake's brief: docs/rebuild/shops-plan.md).
// WHAT each thing is comes from the asset workshop's catalogue (assets/viewer/public/models/loot/loot.json: id, name,
// carry tier, what it scraps into, its shop), copied here with each model's real size by `tools/loot-sync.ts` into
// loot-data.json. What it is WORTH, how it is carried and what it scraps into are the game's: `economy.ts` (RB31.2).
//
// Each thing has TWO values, kept apart on purpose: what Sal pays for it (cash), and what it breaks down into at home
// (salvage). A watch sells well and builds little; a plank is worth pennies and builds forts.
// The flow: steal it -> get it home and BANK it (it becomes a record, not a thing in the world) -> then SELL the record
// at the SELL stall, or SALVAGE it at your fort. Never both.
import data from "./loot-data.json" with { type: "json" };

export const MATERIALS = ["wood", "metal", "electronics", "rubber", "luxury", "fabric"] as const;
export type Material = (typeof MATERIALS)[number];
export const MATERIAL_NAME: Record<Material, string> = { wood: "wood", metal: "metal", electronics: "electronics", rubber: "rubber", luxury: "luxury scrap", fabric: "fabric" };
export type Yield = Partial<Record<Material, number>>;

/** How a thing is carried (M1 proposal 6.1). */
export type CarryTier = "pocket" | "hands" | "heave" | "drag";
export const CARRY: Record<CarryTier, { speed: number; noSprint: boolean; label: string }> = {
  pocket: { speed: 1, noSprint: false, label: "pocket" }, // up to POCKETS of them, hands still free
  hands: { speed: 0.92, noSprint: false, label: "in your hands" },
  heave: { speed: 0.78, noSprint: true, label: "a heave: slower, no sprint" },
  /** (RB38.2: 0.55 until the prize you drag home was the point of every trip) */ drag: { speed: 0.63, noSprint: true, label: "a drag: slow" },
};
export const POCKETS = 4;
type ShopTier = "low" | "mid" | "high";

import { rarityFor, type Rarity } from "./rarity.js";
export interface LootKind {
  id: string; name: string; carry: CarryTier; /** what it fetches now; `base`: before any market event */ cash: number; base: number; salvage: Yield;
  /** the workshop's shop id ("screw_loose"...; "street" for things found lying about) */
  shop: string;
  /** the shop's centrepiece */
  centre: boolean;
  /** the model's real size (m): across, tall, long. It's carried lengthways. */
  size: [number, number, number];
  /** (RB22.3) how rare it is: 0 common .. 4 legendary (sim/rarity.ts), explicit grade or legacy price default */
  rarity: Rarity;
}

// ---- what is it worth? The open shops' goods are priced one by one in economy.ts. Everything else (shops that aren't open yet) gets a stand-in by how it is
// carried and how posh its shop is, so nothing in the catalogue is ever priced on another scale.
import { HOT, HOTS } from "./hot.js";
import { FINAL, KEPT, LIST, OTHERS, market, priceOf, WORTH } from "./economy.js";
const BASE: Record<CarryTier, number> = { pocket: 10, hands: 18, heave: 45, drag: 90 }, POSH: Record<ShopTier, number> = { low: 1, mid: 1.6, high: 5 };
type Raw = { id: string; name: string; carry: CarryTier; salvage: Yield; shop: string; shopTier: ShopTier; centre: boolean; size: number[] };
const goods = new Map([...OTHERS, ...LIST].map((g) => [g.id, g])), known = new Set((data as Raw[]).map((d) => d.id));
/** bought weapons and the police's bags: not loot, never sold or banked */
const NOT_LOOT = new Set(["dirty_tricks", "police_evidence"]);
/** small enough for a cartoon pocket: anything a bandit could carry in one hand, up to about two thirds of a metre */
const small = (d: Raw, rarity: number) => d.carry === "pocket" || (d.carry === "hands" && Math.max(...d.size) <= (rarity >= 2 ? 0.5 : 0.7));
/** (RB38.2) What the open shops and the streets have is one or the other: it goes in a POCKET (common, uncommon), or it is HAULED (rare and up). economy.ts says which, and test/loop.test.ts holds it to a size: nothing over 65 cm or 60 litres
 *  is ever a pocket's, and nothing you could tuck under an arm is ever hauled. This is for the rest of the catalogue (shops that aren't open, and what has been retired): by size, as in RB38.1. */
const FOLDS = new Set(["rubber_chicken"]), WEIGHTY = new Set(["chain_hoist", "power_station", "cement_bag"]), stocked = new Set(LIST.map((g) => g.id));
const byHand = (id: string, c: CarryTier, s: number[]): CarryTier => { const long = Math.max(...s), bulk = s[0] * s[1] * s[2]; if (stocked.has(id)) return c;
  return c === "pocket" && !FOLDS.has(id) && (long > 0.62 || (bulk > 0.045 && Math.min(...s) > 0.12)) ? "hands" : c === "heave" && long <= 0.43 && !WEIGHTY.has(id) ? "hands" : c; };
function kind(d: Raw): LootKind {
  const g = goods.get(d.id), free = NOT_LOOT.has(d.shop), old = free ? 0 : Math.min(495, Math.round((BASE[d.carry] * (POSH[d.shopTier] ?? 1) + 30 * (d.salvage.luxury ?? 0)) / 5) * 5);
  const hot = d.shop === "hot", rarity = (g?.rarity ?? (KEPT[d.id] || hot ? 4 : rarityFor(old))) as Rarity, cash = hot ? HOT.worth : d.id === "rubber_duck" ? 150 : g?.cash ?? KEPT[d.id] ?? (free ? 0 : Math.max(WORTH[rarity][0], Math.min(WORTH[rarity][1], old)));
  const k = { id: d.id, name: g?.name ?? d.name, carry: g?.carry ?? (free || d.shop === "street" || hot ? d.carry : small(d, rarity) ? "pocket" : d.carry === "hands" ? "heave" : d.carry), base: cash, cash, salvage: g?.parts ?? d.salvage, shop: d.shop, centre: d.centre, size: (g?.size ?? [d.size[0], d.size[1], d.size[2]]) as [number, number, number], rarity };
  if (!free && !hot) k.carry = byHand(d.id, k.carry, k.size);
  // (the price is asked for, not copied: a market event changes it everywhere at once)
  Object.defineProperty(k, "cash", { enumerable: true, get(this: LootKind) { return market.shop || market.material ? priceOf({ cash: this.base, shop: this.shop, salvage: this.salvage }) : this.base; } });
  return k;
}
export const LOOT: LootKind[] = [...(data as Raw[]), ...[...LIST, ...OTHERS].filter((g) => !known.has(g.id) && g.size).map((g) => ({ id: g.id, name: g.name!, carry: g.carry, salvage: g.parts, shop: g.shop, shopTier: "low" as ShopTier, centre: false, size: g.size! })),
  // (RB35) the wanted things, last, in no shop's stock
  ...HOTS.map((h) => ({ id: h.id, name: h.name, carry: "heave" as CarryTier, salvage: h.parts, shop: "hot", shopTier: "high" as ShopTier, centre: true, size: h.size }))].map(kind);
/** what a thing's materials would count for at the end of a match */
export const partsValue = (k: LootKind): number => MATERIALS.reduce((n, m) => n + (k.salvage[m] ?? 0) * FINAL.mats[m], 0);
export const LOOT_INDEX = new Map(LOOT.map((k, i) => [k.id, i]));
export const kindOf = (id: string): number => { const i = LOOT_INDEX.get(id); if (i === undefined) throw new Error("no such loot: " + id); return i; };
/** THE GOLDEN DUCK: the yard's own loot */
export const DUCK = "rubber_duck";

/** How wide carrying it makes you (m, radius), for the aisle checks: at least its tier's, and wider for a wide model. */
const TIER_RADIUS: Record<CarryTier, number> = { pocket: 0.38, hands: 0.45, heave: 0.7, drag: 0.8 };
export const carryRadius = (k: LootKind): number => Math.max(TIER_RADIUS[k.carry], k.size[0] / 2 + 0.05);

/** the material a thing is mostly made of */
export function mainMaterial(k: LootKind): Material {
  let best: Material = "wood", n = -1;
  for (const m of MATERIALS) if ((k.salvage[m] ?? 0) > n) { n = k.salvage[m] ?? 0; best = m; }
  return best;
}
export const yieldText = (y: Yield): string => MATERIALS.filter((m) => y[m]).map((m) => `${y[m]} ${MATERIAL_NAME[m]}`).join(", ");

/** does it go in a pocket? (One rule for the host, the prompt, the folder and the simulator. A trick is held: it has a use.) */
export const autoPocket = (kind: number): boolean => LOOT[kind].carry === "pocket";
export const fitsPocket = autoPocket;
/** a big thing: both hands, or dragged */
export const isBig = (kind: number): boolean => LOOT[kind].carry === "heave" || LOOT[kind].carry === "drag";
