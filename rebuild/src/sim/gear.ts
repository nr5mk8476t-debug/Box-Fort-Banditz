// THE BUY STALL'S GEAR (RB15, Blake's picks): carrying gear (backpack, sack, lifting belt; the shopping trolley comes
// next) and movement gear (running shoes, spring boots, knee pads, roller skates). His rules: E opens a shop card;
// gear is kept for the match; dear ($150 to $400); ONE carrying item and ONE movement item at a time (buying another
// replaces it); limited stock, restocked each morning; the keeper can't be robbed.
// What a player owns is a set of bits (`SimPlayer.gear`); it rides in their inventory message, and the movement code
// (sim/rules.ts) is given it on the host AND on the player's own machine, so what the gear does is predicted.

export interface GearKind { id: string; name: string; slot: "carry" | "move"; price: number; stock: number; blurb: string }
export const GEAR: GearKind[] = [
  { id: "backpack", name: "BACKPACK", slot: "carry", price: 180, stock: 2, blurb: "Two more pockets: six, not four." },
  { id: "sack", name: "SWAG SACK", slot: "carry", price: 150, stock: 2, blurb: "A second hand-sized thing over your shoulder. A little slower with it full." },
  { id: "belt", name: "LIFTING BELT", slot: "carry", price: 260, stock: 2, blurb: "Heavy loot slows you half as much, and you can sprint with a heave." },
  { id: "shoes", name: "RUNNING SHOES", slot: "move", price: 200, stock: 2, blurb: "Sprint for longer before you're puffed." },
  { id: "springs", name: "SPRING BOOTS", slot: "move", price: 280, stock: 2, blurb: "Jump nearly twice as high: fences, dumpsters, low roofs." },
  { id: "pads", name: "KNEE PADS", slot: "move", price: 160, stock: 2, blurb: "A faster, longer belly slide that bowls people over from further off." },
  { id: "skates", name: "ROLLER SKATES", slot: "move", price: 240, stock: 2, blurb: "Quick on roads and pavements, slow on grass, and you roll on when you stop." },
];
export const gearBit = (id: string): number => { const i = GEAR.findIndex((g) => g.id === id); return i < 0 ? 0 : 1 << i; };
export const hasGear = (gear: number, id: string): boolean => (gear & gearBit(id)) !== 0;
export const BIT = { backpack: gearBit("backpack"), sack: gearBit("sack"), belt: gearBit("belt"), shoes: gearBit("shoes"), springs: gearBit("springs"), pads: gearBit("pads"), skates: gearBit("skates") };

/** what each thing does, in numbers */
export const GEAR_FX = {
  /** backpack: pockets */
  pockets: 6,
  /** sack: how much slower with something in it */
  sackSlow: 0.92,
  /** belt: how much of a load's slowing is taken away */
  beltEase: 0.5,
  /** shoes: how much of the stamina a sprint costs is given back */
  shoesSave: 0.4,
  /** springs: the jump's speed, times this (height goes with its square) */
  jump: 1.36,
  /** pads: the dive's speed and how long it lasts, times these; how much further off it bowls someone over */
  slideSpeed: 1.18, slideTime: 1.3, bowlReach: 0.35,
  /** skates: speed on tarmac and paving, and on grass and dirt; how much of your speed you keep each tick when you stop pushing */
  skateFast: 1.22, skateSlow: 0.72, coast: 0.988,
};
