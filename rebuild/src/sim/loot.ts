// What can be stolen, as DATA (RB2, Blake's brief: docs/rebuild/shops-plan.md). Each thing has TWO values, kept apart
// on purpose: what Sal pays for it (cash), and what it breaks down into at home (salvage). A watch sells well and
// builds little; a plank is worth pennies and builds forts.
// The flow: steal it -> get it home and BANK it (it becomes a record, not a thing in the world) -> then SELL the record
// at the SELL stall, or SALVAGE it at your fort. Never both.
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
/** how wide a carried thing makes you, for the aisle checks (m, radius) */
export const CARRY_RADIUS: Record<CarryTier, number> = { pocket: 0.38, hands: 0.45, heave: 0.7, drag: 0.8 };

export interface LootKind { id: string; name: string; carry: CarryTier; cash: number; salvage: Yield; shop: string; /** drawn size of the grey placeholder (m) */ size: [number, number, number] }
const K = (id: string, name: string, shop: string, carry: CarryTier, cash: number, salvage: Yield, size: [number, number, number]): LootKind => ({ id, name, shop, carry, cash, salvage, size });

export const LOOT: LootKind[] = [
  K("duck", "GOLDEN DUCK", "yard", "heave", 150, { luxury: 1, rubber: 2 }, [0.9, 1.2, 1.3]),
  // SCREW LOOSE HARDWARE: wood and metal in bulk
  K("timber", "timber offcuts", "screwloose", "hands", 8, { wood: 3 }, [0.3, 0.2, 1.0]),
  K("toolbox", "toolbox", "screwloose", "hands", 20, { metal: 3 }, [0.5, 0.3, 0.3]),
  K("hinges", "box of hinges", "screwloose", "pocket", 6, { metal: 1 }, [0.2, 0.15, 0.2]),
  K("hose", "garden hose", "screwloose", "hands", 10, { rubber: 3 }, [0.5, 0.2, 0.5]),
  K("drill", "power drill", "screwloose", "hands", 35, { electronics: 2, metal: 1 }, [0.35, 0.3, 0.15]),
  K("drillcrate", "crate of drills", "screwloose", "heave", 110, { electronics: 6, metal: 4, wood: 1 }, [0.8, 0.6, 0.6]),
  K("ladder", "HANDY LITTLE LADDER", "screwloose", "drag", 60, { metal: 8, rubber: 1 }, [0.6, 0.3, 3.2]),
  // PLUG & PRAY REPAIRS: electronics
  K("radio", "radio", "plugpray", "pocket", 12, { electronics: 1 }, [0.25, 0.18, 0.12]),
  K("keyboard", "keyboard", "plugpray", "hands", 15, { electronics: 2 }, [0.6, 0.08, 0.25]),
  K("toaster", "toaster casing", "plugpray", "hands", 9, { metal: 2 }, [0.4, 0.3, 0.3]),
  K("cables", "tangle of cables", "plugpray", "pocket", 7, { electronics: 1, rubber: 1 }, [0.25, 0.12, 0.25]),
  K("circuit", "circuit board", "plugpray", "pocket", 14, { electronics: 2 }, [0.25, 0.05, 0.2]),
  K("telly", "broken telly", "plugpray", "heave", 45, { electronics: 5, metal: 2 }, [0.9, 0.6, 0.35]),
  K("motor", "appliance motor", "plugpray", "hands", 28, { metal: 2, electronics: 2 }, [0.35, 0.35, 0.35]),
  K("microwaves", "SMART HOME SYSTEM", "plugpray", "drag", 75, { electronics: 7, metal: 5 }, [0.6, 1.7, 0.5]),
  // SPIN & SIN LAUNDRETTE: rubber, metal and electronics
  K("coinbox", "change-machine coin box", "spinsin", "hands", 55, { metal: 2 }, [0.35, 0.25, 0.3]),
  K("controlboard", "washer control board", "spinsin", "pocket", 30, { electronics: 3 }, [0.25, 0.06, 0.2]),
  K("belts", "drive belts", "spinsin", "pocket", 10, { rubber: 3 }, [0.3, 0.08, 0.3]),
  K("seals", "door seals", "spinsin", "pocket", 10, { rubber: 3 }, [0.3, 0.08, 0.3]),
  K("washmotor", "washer motor", "spinsin", "hands", 40, { metal: 4, electronics: 1 }, [0.4, 0.4, 0.4]),
  K("drum", "washer drum", "spinsin", "heave", 50, { metal: 9 }, [0.7, 0.7, 0.6]),
  K("pallet", "transport pallet", "spinsin", "heave", 12, { wood: 7 }, [1.1, 0.15, 1.0]),
  K("washer", "PERFECTLY BALANCED washer", "spinsin", "drag", 120, { metal: 8, electronics: 4, rubber: 4 }, [0.8, 1.0, 0.8]),
  // TICKED OFF: luxury scrap. Small and valuable: the guard is the difficulty, not the weight
  K("watch", "fancy watch", "tickedoff", "pocket", 140, { luxury: 2, metal: 1 }, [0.14, 0.1, 0.14]),
  K("winder", "watch winder", "tickedoff", "hands", 90, { electronics: 2, luxury: 1 }, [0.3, 0.3, 0.3]),
  K("giftbox", "presentation boxes", "tickedoff", "hands", 18, { wood: 3 }, [0.4, 0.25, 0.4]),
  K("watchcrate", "crate of watches", "tickedoff", "heave", 420, { luxury: 7, metal: 3, wood: 1 }, [0.7, 0.5, 0.5]),
  K("bigwatch", "TIME IS MONEY display watch", "tickedoff", "drag", 380, { luxury: 6, metal: 4, electronics: 2 }, [1.0, 1.4, 0.4]),
];
export const LOOT_INDEX = new Map(LOOT.map((k, i) => [k.id, i]));
export const kindOf = (id: string): number => { const i = LOOT_INDEX.get(id); if (i === undefined) throw new Error("no such loot: " + id); return i; };

/** the material a thing is mostly made of (the colour of its grey-box placeholder) */
export function mainMaterial(k: LootKind): Material {
  let best: Material = "wood", n = -1;
  for (const m of MATERIALS) if ((k.salvage[m] ?? 0) > n) { n = k.salvage[m] ?? 0; best = m; }
  return best;
}
export const yieldText = (y: Yield): string => MATERIALS.filter((m) => y[m]).map((m) => `${y[m]} ${MATERIAL_NAME[m]}`).join(", ");
