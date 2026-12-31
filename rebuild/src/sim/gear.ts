// THE BUY STALL'S GEAR (RB15, Blake's picks): carrying gear (backpack, sack, lifting belt; the shopping trolley comes
// next) and movement gear (running shoes, spring boots, knee pads, roller skates). His rules: E opens a shop card;
// gear is kept for the match; dear ($150 to $400); ONE carrying item and ONE movement item at a time (buying another
// replaces it); limited stock, restocked each morning; the keeper can't be robbed.
// What a player owns is a set of bits (`SimPlayer.gear`); it rides in their inventory message, and the movement code
// (sim/rules.ts) is given it on the host AND on the player's own machine, so what the gear does is predicted.

import { GEAR_PRICE, TRICK_PRICE } from "./economy.js";
import { CARRY, POCKETS, type CarryTier } from "./loot.js";
export interface GearKind { id: string; name: string; slot: "carry" | "move"; price: number; stock: number; blurb: string }
export const GEAR: GearKind[] = [
  { id: "backpack", name: "BACKPACK", slot: "carry", price: GEAR_PRICE.backpack, stock: 2, blurb: "Two more pockets: six, not four." },
  { id: "sack", name: "SWAG SACK", slot: "carry", price: GEAR_PRICE.sack, stock: 2, blurb: "Four more pockets. The more you stuff in it, the slower you go." },
  { id: "belt", name: "LIFTING BELT", slot: "carry", price: GEAR_PRICE.belt, stock: 2, blurb: "Heavy loot slows you half as much, and you can sprint with a heave." },
  { id: "shoes", name: "RUNNING SHOES", slot: "move", price: GEAR_PRICE.shoes, stock: 2, blurb: "Sprint for longer before you're puffed." },
  { id: "springs", name: "SPRING BOOTS", slot: "move", price: GEAR_PRICE.springs, stock: 2, blurb: "Jump nearly twice as high: fences, dumpsters, low roofs." },
  { id: "pads", name: "KNEE PADS", slot: "move", price: GEAR_PRICE.pads, stock: 2, blurb: "A faster, longer belly slide that bowls people over from further off." },
  { id: "skates", name: "ROLLER SKATES", slot: "move", price: GEAR_PRICE.skates, stock: 2, blurb: "Quick on roads and pavements, slow on grass, and you roll on when you stop." },
];
export const gearBit = (id: string): number => { const i = GEAR.findIndex((g) => g.id === id); return i < 0 ? 0 : 1 << i; };
export const hasGear = (gear: number, id: string): boolean => (gear & gearBit(id)) !== 0;
export const BIT = { backpack: gearBit("backpack"), sack: gearBit("sack"), belt: gearBit("belt"), shoes: gearBit("shoes"), springs: gearBit("springs"), pads: gearBit("pads"), skates: gearBit("skates") };

/** what each thing does, in numbers */
export const GEAR_FX = {
  /** backpack: pockets */
  pockets: 6,
  /** (RB37) the sack is the BIG bag: this many pockets, and this much slower for each thing past the fourth */
  sackPockets: 8, sackSlow: 0.03,
  /** (RB37) the padded sling: hauling a big thing tires you, and this much of that is taken away. It doesn't make you any quicker: that is the belt's job */
  slingSave: 0.7,
  /** belt: how much of a load's slowing is taken away */
  beltEase: 0.5,
  /** (RB38.1) dragging something that has wheels of its own: this share of your speed (0.63 for something that hasn't) */
  wheels: 0.76,
  /** shoes: how much of the stamina a sprint costs is given back */
  shoesSave: 0.4,
  /** springs: the jump's speed, times this (height goes with its square) */
  jump: 1.36,
  /** pads: the dive's speed and how long it lasts, times these; how much further off it bowls someone over */
  slideSpeed: 1.18, slideTime: 1.3, bowlReach: 0.35,
  /** skates: speed on tarmac and paving, and on grass and dirt; how much of your speed you keep each tick when you stop pushing */
  skateFast: 1.22, skateSlow: 0.72, coast: 0.988,
};

/** how many pockets this gear gives you: the ONE sum for the host, the HUD and the folder */
export const pocketsWith = (gear: number): number => (gear & BIT.sack ? GEAR_FX.sackPockets : gear & BIT.backpack ? GEAR_FX.pockets : POCKETS);
/** how fast you go with this in your hands and this many things in your pockets (1 = as ever), and whether you can sprint: the ONE sum */
export function loadOn(tier: CarryTier | null, gear: number, pockets: number, wheels = false): { speed: number; heavy: boolean } {
  const c = tier ? (wheels ? { ...CARRY[tier], speed: GEAR_FX.wheels } : CARRY[tier]) : null, belt = (gear & BIT.belt) !== 0;
  const speed = (c ? (belt ? 1 - (1 - c.speed) * (1 - GEAR_FX.beltEase) : c.speed) : 1) * (gear & BIT.sack ? 1 - GEAR_FX.sackSlow * Math.max(0, pockets - POCKETS) : 1);
  return { speed, heavy: !!c?.noSprint && !(belt && tier === "heave") };
}
/** put this on (one of each sort): what is worn afterwards */
export function wearing(gear: number, bit: number): number {
  let g = gear | bit; const w = GEAR.findIndex((_, i) => bit === 1 << i); if (w >= 0) GEAR.forEach((k, i) => { if (i !== w && k.slot === GEAR[w].slot) g &= ~(1 << i); }); return g;
}

// ---------------------------------------------------------------------------------------------- DIRTY TRICKS (RB15 stage 2)
// Blake: a separate, shady stall down a back alley for weapons; "It goes in your hands"; "One each, very cheap"; they
// work on the police; your own peels and marbles can get you "after a second". Fort traps come with the night raids.
// A weapon is a THING like loot (a loot kind, shop "dirty_tricks"): it is put in your hands when you pay, it can be
// dropped, thrown, grabbed and knocked out of your hands like anything else, and it is gone once used.
export interface TrickKind { id: string; loot: string; name: string; price: number; stock: number; blurb: string }
export const TRICKS: TrickKind[] = [
  { id: "peel", loot: "trick_peel", name: "BANANA PEEL", price: TRICK_PRICE.peel, stock: 6, blurb: "Throw it or drop it. Whoever steps on it goes over and spills what they carry." },
  { id: "marbles", loot: "trick_marbles", name: "BAG OF MARBLES", price: TRICK_PRICE.marbles, stock: 6, blurb: "Throw it: where it lands, the floor is marbles for a quarter of a minute." },
  { id: "chicken", loot: "trick_chicken", name: "LOADED RUBBER CHICKEN", price: TRICK_PRICE.chicken, stock: 6, blurb: "CLICK to swing it. One squeaky wallop floors whoever is in front of you." },
  { id: "horn", loot: "trick_horn", name: "AIR HORN", price: TRICK_PRICE.horn, stock: 6, blurb: "CLICK for one blast. Everyone near you staggers and drops what they hold." },
];
/** everything on sale anywhere, in the order the `buy` action numbers it (from 1): RITA's gear, then the tricks */
export const SHOP_SIZE = GEAR.length + TRICKS.length;
export const TRICK_FX = {
  /** a peel or a bag is harmless for this long after it stops, then it is anyone's problem (yours too) */
  arm: 1,
  /** how near a peel gets you; how wide the marbles spread and how long they stay */
  peelR: 0.55, marblesR: 1.5, marblesFor: 15,
  /** how long a peel or the marbles put you on the floor */
  down: 1.2,
  /** the chicken: its reach, as so many fists; how long its victim is down */
  chickenReach: 1.6, chickenDown: 2.6,
  /** the horn: how far it staggers people, for how long; how far it frightens pedestrians; how long a cop can't grab after it */
  hornR: 7, hornStagger: 1.0, hornScare: 12, hornCop: 2.5,
  /** the heat for using one on a cop */
  heat: 1,
};

// ---------------------------------------------------------------------------------------------- THE SHOPPING TROLLEY (RB15 stage 3)
// Blake: "You push it, it's a thing in the world"; it holds "one heavy thing and three hand-sized"; its weaknesses,
// all four: a punch tips it over, anyone can wheel it away, it's useless on stairs and grass, cars send it flying.
// RITA sells it (the `buy` action's number SHOP_SIZE + 1; its stock is the last entry of `Sim.stock`).
export const TROLLEY = {
  name: "SHOPPING TROLLEY", price: GEAR_PRICE.trolley, stock: 1, blurb: "Push it about. One big thing and two small ones ride in it, on top of your pockets. Wobbly: a punch tips it, and anyone can wheel it off.",
  /** how many there can be in a match */
  pool: 3,
  /** what rides in it */
  heave: 1, hands: 2,
  /** how far ahead of you it rolls; how near you must be to take the handle or load it; its radius for fitting past walls */
  ahead: 1.15, reach: 2.0, r: 0.34,
  /** your speed pushing it on hard ground, and on grass and dirt */
  speed: 0.75, soft: 0.4,
  /** it's solid to anyone whose feet are lower than this (so you can jump one) */
  over: 0.85,
  /** a belly slide at least this fast tips it, from this near */
  slideSpeed: 5, slideReach: 0.85,
  /** a step higher than this and you've let go (stairs, a kerb you climbed) */
  step: 0.3,
  /** tipped over: how long it lies there; how long its pusher staggers */
  tipped: 4, stagger: 0.6,
  /** hit by a car: how fast it leaves, and how quickly it slows (each tick) */
  launch: 11, drag: 0.955,
  /** where things sit in the basket: [right, up, forward] of the trolley's middle; the heavy one first, then three hand-sized */
  seats: [[0, 0.5, 0.12], [-0.14, 0.5, -0.26], [0.14, 0.5, -0.26], [0, 0.82, -0.2]] as [number, number, number][],
};
/** not something you own: a bit the movement code is given while your hands are on a trolley's handle */
export const PUSHING = 1 << 20;
/** (RB19) the mechanic's big roller TOOL CHEST is a trolley too (pushed, loaded, tipped the same way): this is its id, after the pool's */
export const CHEST_ID = TROLLEY.pool + 1;
/** (RB22.6) RIVET's FORKLIFT, once its driver is off it, is a trolley too: this is its id. You SIT on it (its place is
 *  yours), it loads and banks like a trolley, and it is driven, not pushed. */
export const FORK_ID = CHEST_ID + 1;
/** given to `stepPlayer` while you're in the seat (host and your own machine): `DRIVING`, and `LADEN` with a big thing on the forks */
/** (RB42) on wet ground, out of doors (sim/wethere.ts): a belly slide goes a bit further */
export const WETGROUND = 1 << 24;
export const DRIVING = 1 << 21, LADEN = 1 << 22;
export const FORK = {
  /** its speed as a multiple of your walk (6.67 m/s): about 8 m/s (Blake: "a bit faster than a walk"); with a big
   *  thing on the forks; on grass and dirt; in reverse */
  speed: 1.2, laden: 0.85, soft: 0.65, reverse: 0.5,
  /** its body for WALLS: discs of this radius at these places along its length (m ahead of its middle: the
   *  counterweight, the cab, the mast, the fork tips). 1.16 m wide and 2.5 m long, turned with it. */
  r: 0.58, discs: [-0.7, 0, 0.7, 1.25],
  /** what a WALKER bumps into: two discs along its length, this far either side of its middle and this big */
  ends: 0.58, endR: 0.6,
  /** the wheel: how fast it turns with the mouse, and with A and D (radians a second) */
  turn: 2.6, steer: 1.9,
  /** what rides on it: big things (two-handed or dragged) on the forks, hand-sized things on the roof */
  big: 1, hands: 4,
  /** how near you must be to climb on or load it; how far up the seat is */
  reach: 2.4, seatY: 0.46,
  /** anyone it drives into at this speed or more (m/s) is knocked flat: its half length and width, how long they
   *  are down, how hard they're thrown */
  hit: 2.2, halfLen: 1.2, halfW: 0.66, down: 1.6, launch: 5, up: 3.2,
  /** where things ride, as [across, up, ahead]: the forks, then the four corners of the roof */
  seats: [[0, 0.5, 1.2], [-0.28, 2.06, 0.26], [0.28, 2.06, 0.26], [-0.28, 2.06, -0.34], [0.28, 2.06, -0.34]] as [number, number, number][],
};
/** What a thing with wheels may carry: [big things (two-handed, or the kind you drag), hand-sized things], and
 *  whether a dragged thing counts as big. ONE rule for loading, for the prompt and for the match's own check. */
export function cartRoomFor(t: { fork?: boolean }): { big: number; hands: number; drag: boolean } {
  return t.fork ? { big: FORK.big, hands: FORK.hands, drag: true } : { big: TROLLEY.heave, hands: TROLLEY.hands, drag: true };
}
/** does a thing of this carry tier fit, given the tiers already aboard? */
export function cartFits(t: { fork?: boolean }, aboard: string[], carry: string): boolean {
  const cap = cartRoomFor(t), big = (c: string) => c === "heave" || (cap.drag && c === "drag");
  const small = (c: string) => c === "hands" || c === "pocket";
  if (small(carry)) return aboard.filter(small).length < cap.hands;
  return big(carry) && aboard.filter(big).length < cap.big;
}
/** the forklift as the two discs a walker can't walk into */
export function forkSolids(t: { x: number; z: number; yaw: number }, out: { x: number; z: number; r?: number }[]) {
  const sx = Math.sin(t.yaw) * FORK.ends, sz = Math.cos(t.yaw) * FORK.ends;
  out.push({ x: t.x + sx, z: t.z + sz, r: FORK.endR }, { x: t.x - sx, z: t.z - sz, r: FORK.endR });
}
/** how much higher things ride on it than in a trolley's basket (on its lid) */
export const CHEST_LIFT = 0.62;

/** (RB37) why this can't go on (or come off) just now, in words; "" = it can. The host asks the same sum (Sim.wear) and simply says no */
export function wearNo(gear: number, pockets: number, id: string, on: boolean): string {
  const bit = gearBit(id), next = bit ? (on ? wearing(gear, bit) : gear & ~bit) : gear, over = pockets - pocketsWith(next); if (over <= 0) return "";
  const off = GEAR.find((g, i) => gear & (1 << i) && !(next & (1 << i)));
  return `Empty ${over} pocket${over === 1 ? "" : "s"} before ${on ? "swapping" : "removing"} your ${(off?.name ?? "bag").toLowerCase()}.`;
}
