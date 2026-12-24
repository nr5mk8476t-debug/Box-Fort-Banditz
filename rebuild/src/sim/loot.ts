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
  /** (RB22.3) how rare it is: 0 common .. 4 legendary (sim/rarity.ts), explicit grade or legacy price default */
  rarity: Rarity;
}

// ---- cash: the one thing the game decides. A first guess for the balance pass, by how it's carried and how posh the
// shop is, plus a premium for luxury scrap (jewellery sells; planks don't). Named exceptions below.
const BASE: Record<CarryTier, number> = { pocket: 10, hands: 18, heave: 45, drag: 90 };
const POSH: Record<ShopTier, number> = { low: 1, mid: 1.6, high: 5 };
const CASH: Record<string, number> = { rubber_duck: 150, alloy_wheel: 40,
  // (RB22.3b) RIVET HARDWARE, priced as what they are, not by how they're carried (rarity follows from the price:
  //  up to $30 common, $80 uncommon, $200 rare, $500 epic, more = legendary)
  cuddle_cub: 40, windup_buddy: 135, king_cub: 485, squeak_bean: 20, turbo_toast: 75, disco_frog: 160, sir_honks: 395, tax_goose: 4500, tiny_trophy: 340, panic_button: 25, spy_bug: 125, mystery_egg: 60,
  box_of_screws: 10, box_of_hinges: 10, rubber_straps: 10, bag_of_bolts: 15, metal_brackets: 15, claw_hammer: 15, extension_lead: 15,
  brass_fittings: 20, sprinkler: 20, garden_hose: 20, paint_tin: 20, rope_coil: 20, fence_post: 20, timber_offcuts: 20, box_of_batteries: 25, screwdriver_set: 25, rubber_boots: 25, battery_pack: 30,
  copper_pipe: 40, metal_chain: 40, toolbox: 45, cable_reel: 45, timber_plank: 45, cement_bag: 45, wooden_pallet: 45, power_drill: 60,
  leaf_blower: 85, gold_tap: 95, impact_driver: 95, hardwood_board: 110, paint_sprayer: 160,
  cement_mixer: 240, arc_welder: 260, generator: 320,
  golden_plunger: 3000, golden_spanner: 3800, golden_toilet: 4800,
  // (RB22.4b, the review: only 0.1% of slots came out EPIC, because most departments had nothing epic to give, and four
  //  had nothing rare. Every shelf department now has something at each step up to epic.)
  drill_bits: 50, roller_kit: 40, hedge_shears: 45,
  circuit_tester: 110, laser_level: 120, anchor_kit: 100, hand_winch: 120,
  shower_set: 290, power_station: 330, combo_kit: 300, tool_set: 280, titanium_fasteners: 260, spray_system: 310, chainsaw: 300, chain_hoist: 270,
  // the trophy cabinet's four spanners (which one is in it is rolled each morning: `TROPHY` in stockroll.ts)
  silver_spanner: 180, platinum_spanner: 360, diamond_spanner: 6500,
}; // (Blake, RB19.2: "lower the wheel price": twelve of them at $70 made the mechanic's the best money in the mid district)
function cashFor(k: { id: string; carry: CarryTier; shopTier: ShopTier; salvage: Yield }): number {
  if (CASH[k.id] !== undefined) return CASH[k.id];
  if ((k as { shop?: string }).shop === "dirty_tricks" || (k as { shop?: string }).shop === "police_evidence") return 0; // (bought weapons: not loot, never sold or banked)
  return Math.min(495, Math.round((BASE[k.carry] * (POSH[k.shopTier] ?? 1) + 30 * (k.salvage.luxury ?? 0)) / 5) * 5);
}

// Preserve existing stock weights when tuning payouts. A grade can be set without changing cash.
const offers:Record<string,{cash:number;grade:Rarity;parts?:Yield}>={
  guitar:{cash:115,grade:2,parts:{wood:2,metal:1}}, cello:{cash:175,grade:2,parts:{wood:3,metal:1}},
  mixer:{cash:65,grade:1}, amplifier:{cash:105,grade:2},speaker_cabinet:{cash:100,grade:2},
  grand_piano:{cash:360,grade:3,parts:{wood:7,metal:3,luxury:1}},stealth_tuba:{cash:310,grade:3,parts:{metal:7,luxury:1}},
  arcade_cabinet:{cash:270,grade:3},the_golden_pin:{cash:295,grade:3,parts:{metal:5,luxury:2}},
  bowling_shoes:{cash:20,grade:0,parts:{rubber:1,fabric:1}},claw_teddy:{cash:30,grade:0,parts:{fabric:3}},
  bowling_ball:{cash:35,grade:0,parts:{rubber:4}},arcade_joystick:{cash:25,grade:0,parts:{electronics:3}},
  king_cub:{cash:355,grade:3,parts:{fabric:12}},cuddle_cub:{cash:40,grade:1,parts:{fabric:2}},
  power_drill:{cash:55,grade:1,parts:{electronics:3,metal:3}},box_of_screws:{cash:10,grade:0,parts:{metal:2}},
  cement_mixer:{cash:315,grade:3},timber_plank:{cash:60,grade:1},wooden_pallet:{cash:65,grade:1},
  golden_spanner:{cash:2850,grade:4},diamond_spanner:{cash:3000,grade:4},tax_goose:{cash:2600,grade:4},golden_toilet:{cash:3000,grade:4}
};
/** (RB30) EVERYTHING PAYS THIS MANY TIMES what the lists above say (legendaries don't: one find must not be half a match). With FILTHY RICH at $25,000 the
 *  whole city's shelves were worth $8,300 a morning, shared by up to four; `tools/wealth-lab.ts` is where this number comes from. Rarity goes by the lists. */
export const PAY = Number((globalThis as { process?: { env?: Record<string, string> } }).process?.env?.BFB_PAY) || 5.5;
export const LOOT: LootKind[] = (data as { id: string; name: string; carry: CarryTier; salvage: Yield; shop: string; shopTier: ShopTier; centre: boolean; size: number[] }[]).map((d) => ({
  id: d.id, name: d.name, carry: d.carry, cash: offers[d.id]?.cash ?? cashFor(d), salvage: offers[d.id]?.parts ?? d.salvage, shop: d.shop, centre: d.centre, size: [d.size[0], d.size[1], d.size[2]], rarity: offers[d.id]?.grade ?? rarityFor(cashFor(d)),
}));
for (const k of LOOT) if (k.rarity < 4) k.cash = Math.round((k.cash * PAY) / 5) * 5;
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

// Pocket preference is separate from physical handling, shop stock and trolley size.
export function autoPocket(kind:number) {
  const d=LOOT[kind];
  return d.id==="timber_offcuts" || d.carry==="pocket" || (d.carry==="hands" && d.shop!=="dirty_tricks" && Math.max(...d.size)<=.38);
}

export function fitsPocket(kind:number) {
  const d=LOOT[kind];
  return autoPocket(kind) || (d.carry==="hands" && Math.max(...d.size)<=.65);
}
