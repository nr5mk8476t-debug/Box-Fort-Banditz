// What can be stolen (RB2, Blake's brief: docs/rebuild/shops-plan.md).
// WHAT each thing is comes from the asset workshop's catalogue (assets/viewer/public/models/loot/loot.json: id, name,
// carry tier, what it scraps into, its shop), copied here with each model's real size by `tools/loot-sync.ts` into
// loot-data.json. The game adds only the cash value. So the two chats can't drift apart: one list, one set of ids.
//
// Each thing has TWO values, kept apart on purpose: what Sal pays for it (cash), and what it breaks down into at home
// (salvage). A watch sells well and builds little; a plank is worth pennies and builds forts.
// The flow: steal it -> get it home and BANK it (it becomes a record, not a thing in the world) -> then SELL the record
// at the SELL stall, or SALVAGE it at your fort. Never both.
import data from "./loot-data.json" with { type: "json" };

export const MATERIALS = ["wood", "metal", "electronics", "rubber", "luxury"] as const;
export type Material = (typeof MATERIALS)[number];
export const MATERIAL_NAME: Record<Material, string> = { wood: "wood", metal: "metal", electronics: "electronics", rubber: "rubber", luxury: "luxury scrap" };
export type Yield = Partial<Record<Material, number>>;

/** How a thing is carried (M1 proposal 6.1). */
export type CarryTier = "pocket" | "hands" | "heave" | "drag";
export const CARRY: Record<CarryTier, { speed: number; noSprint: boolean; label: string }> = {
  pocket: { speed: 1, noSprint: false, label: "pocket" }, // up to POCKETS of them, hands still free
  hands: { speed: 0.92, noSprint: false, label: "in your hands" },
  heave: { speed: 0.78, noSprint: true, label: "a heave: slower, no sprint" },
  drag: { speed: 0.55, noSprint: true, label: "a drag: slow" },
};
export const POCKETS = 4;
type ShopTier = "low" | "mid" | "high";

import { rarityFor, type Rarity } from "./rarity.js";
export interface LootKind {
  id: string; name: string; carry: CarryTier; cash: number; salvage: Yield;
  /** the workshop's shop id ("screw_loose"...; "street" for things found lying about) */
  shop: string;
  /** the shop's centrepiece */
  centre: boolean;
  /** the model's real size (m): across, tall, long. It's carried lengthways. */
  size: [number, number, number];
  /** (RB22.3) how rare it is: 0 common .. 4 legendary (sim/rarity.ts), from what it is worth */
  rarity: Rarity;
}

// ---- cash: the one thing the game decides. A first guess for the balance pass, by how it's carried and how posh the
// shop is, plus a premium for luxury scrap (jewellery sells; planks don't). Named exceptions below.
const BASE: Record<CarryTier, number> = { pocket: 10, hands: 18, heave: 45, drag: 90 };
const POSH: Record<ShopTier, number> = { low: 1, mid: 1.6, high: 5 };
const CASH: Record<string, number> = { rubber_duck: 150, alloy_wheel: 40 }; // (Blake, RB19.2: "lower the wheel price": twelve of them at $70 made the mechanic's the best money in the mid district)
function cashFor(k: { id: string; carry: CarryTier; shopTier: ShopTier; salvage: Yield }): number {
  if (CASH[k.id] !== undefined) return CASH[k.id];
  if ((k as { shop?: string }).shop === "dirty_tricks" || (k as { shop?: string }).shop === "police_evidence") return 0; // (bought weapons: not loot, never sold or banked)
  return Math.round((BASE[k.carry] * (POSH[k.shopTier] ?? 1) + 30 * (k.salvage.luxury ?? 0)) / 5) * 5;
}

export const LOOT: LootKind[] = (data as { id: string; name: string; carry: CarryTier; salvage: Yield; shop: string; shopTier: ShopTier; centre: boolean; size: number[] }[]).map((d) => ({
  id: d.id, name: d.name, carry: d.carry, cash: cashFor(d), salvage: d.salvage, shop: d.shop, centre: d.centre, size: [d.size[0], d.size[1], d.size[2]], rarity: rarityFor(cashFor(d)),
}));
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
