// RB39: SIX MORE SMALL BUSINESSES, no two the same shape (Blake: "Do not produce six rectangular rooms with different shelving colours").
//   SOLE SURVIVOR      low   an L: a little counter in front, the workshop round behind a partition
//   SECOND HAND STAN'S low   two rooms and a way out into the lane at the side
//   SNIP HAPPENS       mid   wide and shallow, on a corner, the door cut across it; a cramped staff room at the far end
//   FLASH IN THE PAN   mid   narrow and deep; a whole second floor up the stairs: the studio over the street, the costumes over the lab
//   TICKED OFF         high  narrow and tall: a showroom open to the roof, the watchmaker's bench on a gallery over the back half
//   THE UPPER CRUST    high  the other corner: an island you walk round, a kitchen behind, a service door out of the side
// Where each stands is NOOKS (shops7.ts), what it looks like is render/nook8.ts, what it sells is economy.ts. Drawn as every plan is: `u` to your right as you walk in, `v` into the shop.
import { F, wall, type Fixture, type LootSpot, type ShopPlan } from "./shops.js";

/** what an `inst` fixture is, in these six (100 to 108 are shops7.ts) */
export const NOOK8 = { window: 120, barber: 121, waiting: 122, heap: 123, boxes: 124, lab: 125, backdrop: 126, rack: 127, sofa: 128, glass: 129, island: 130, oven: 131, boots: 132, desk: 133, sewing: 134 } as const;
const I = (style: number, u: number, v: number, w: number, d: number, h: number, y = 0): Fixture => ({ kind: "inst", u, v, w, d, h, style, ...(y ? { y } : {}) });
const S = (dept: string, u: number, v: number, item: string, y = 1.0): LootSpot => ({ dept, u, v, item, y });
/** a prize place on the floor (`y`: upstairs), and how much room there is there (across, deep) */
const PRIZE = (u: number, v: number, item: string, room: [number, number], y = 0): LootSpot => ({ dept: "prize", u, v, item, y, room });
/** an upper floor in a small shop: how high, the stairs (12 of 28 cm, 40 cm deep), the slab, the room over it */
export const UPSTAIRS = { y: 3.36, steps: 12, run: 0.4, slab: 0.18, roof: 6.6, rail: 1.05 };
const U = UPSTAIRS, stairs = (u: number, foot: number, wide: number, color: number): Fixture[] => Array.from({ length: U.steps }, (_, i) => ({ ...F("step", u, foot + i * U.run, wide, U.run, ((i + 1) * U.y) / U.steps), color }));
const slab = (u: number, v: number, w: number, d: number, color: number): Fixture => ({ kind: "wall", u, v, w, d, h: U.slab, y: U.y - U.slab, color });
const rail = (u: number, v: number, w: number, d: number): Fixture => ({ kind: "wall", u, v, w, d, h: U.rail, y: U.y, unseen: true });
const PARTITION = 0.12, inner = (u: number, v: number, w: number, d: number, color: number): Fixture => ({ ...wall(u, v, w, d), color });

/** SOLE SURVIVOR, shoe repairs: everything he couldn't mend is still here. Cheap, quick, rubber and cloth; the machines are round the back, where he can't see them */
export const SOLE: ShopPlan = {
  id: "sole", name: "SOLE SURVIVOR", tier: "low", kind: "shoe repairs", layout: "an L, workshop behind", W: 6.4, D: 9.4, nook: true, shed: 3.4, paint: 0x5a3426, ground: 0x7a5233, boards: true, sign: { board: "#234a34", ink: "#d9b45a" },
  cuts: [{ u: 4.1, v: 4.7, w: 2.3, d: 4.7 }],
  windows: [{ at: 2.05, w: 3.1, sill: 0.55, head: 2.6 }], doors: [{ side: "front", at: 5.0, w: 1.7, kind: "entrance", name: "entrance" }],
  fixtures: [
    I(NOOK8.window, 0.4, 0, 3.3, 0.7, 0.55), F("shelf", 0, 1.2, 0.5, 1.6, 2.1, "SHOES"), F("shelf", 5.9, 1.9, 0.5, 2.6, 2.0, "SHOES"), F("case", 0, 3.05, 2.2, 0.6, 1.0, "TICKETS"), inner(0, 4.58, 2.25, PARTITION, 0xa8814f),
    I(NOOK8.desk, 0, 5.5, 0.75, 2.5, 0.9), F("shelf", 0.85, 8.9, 2.0, 0.5, 2.1, "SHOES"),
  ],
  loot: [
    S("leather", 0.32, 1.55, "rubber_soles"), S("leather", 0.32, 2.4, "shoe_polish", 0.58), S("leather", 6.08, 2.4, "shoe_laces"), { ...S("leather", 6.08, 3.2, "leather_scrap"), room: [0.36, 0.64] }, S("bench", 6.08, 4.0, "wooden_foot", 0.58), S("leather", 1.55, 3.35, "odd_buckles", 1.03),
    S("bench", 0.4, 6.0, "cobbler_hammer", 0.92), S("bench", 0.4, 7.4, "wooden_foot", 0.92), S("leather", 1.4, 9.08, "rubber_soles"), S("bench", 2.3, 9.08, "wooden_foot"), PRIZE(3.35, 8.1, "shoe_polisher", [0.95, 1.15]),
  ],
  centre: S("bench", 0.55, 3.35, "left_boots", 1.03), joke: "WE FIX EVERYTHING EXCEPT YOUR MARRIAGE", jokeY: 2.78, jokeOwn: true,
  keeper: { u: 1.2, v: 4.12, face: [0.25, -1], name: "the cobbler" }, staff: [{ u: 0, v: 3.7, w: 2.2, d: 0.85 }],
};
/** SECOND HAND STAN'S: the front room is furniture, the back room is boxes, and there's a door into the lane that he always means to lock */
export const STAN: ShopPlan = {
  id: "stan", name: "SECOND HAND STAN'S", tier: "low", kind: "second-hand furniture", layout: "two rooms and a side door", W: 8.4, D: 9.6, nook: true, shed: 3.4, paint: 0x6e2f34, ground: 0x6b4a34, boards: true, sign: { board: "#6a1f2c", ink: "#f0d9a0" },
  windows: [{ at: 2.9, w: 4.6, sill: 0.5, head: 2.6 }], doors: [{ side: "front", at: 6.7, w: 1.8, kind: "entrance", name: "entrance" }, { side: "left", at: 7.9, w: 1.7, kind: "side", name: "the lane" }],
  fixtures: [
    I(NOOK8.window, 0.55, 0, 4.7, 0.75, 0.5), F("shelf", 0, 1.3, 0.5, 3.6, 2.1, "JUMBLE"), F("shelf", 7.9, 1.5, 0.5, 2.0, 2.1, "JUMBLE"), I(NOOK8.heap, 2.3, 2.2, 1.7, 1.2, 1.35), F("case", 5.5, 3.9, 2.9, 0.62, 1.0, "TILL"),
    inner(0, 5.6, 2.9, PARTITION, 0xa06a5c), inner(4.9, 5.6, 3.5, PARTITION, 0xa06a5c), F("shelf", 7.9, 5.9, 0.5, 2.0, 2.1, "JUMBLE"), F("shelf", 2.6, 9.1, 3.3, 0.5, 2.1, "JUMBLE"), I(NOOK8.boxes, 0.1, 5.8, 1.1, 0.95, 1.1), I(NOOK8.boxes, 6.4, 8.55, 1.9, 0.95, 1.2),
  ],
  loot: [
    S("jumble", 0.32, 1.9, "china_dog"), S("jumble", 0.32, 3.0, "picture_frame", 0.58), S("jumble", 0.32, 4.2, "china_dog"), S("jumble", 8.08, 2.1, "hat_pins"), S("jumble", 8.08, 3.0, "china_dog", 0.58), S("jumble", 7.6, 4.2, "hat_pins", 1.03),
    S("boxes", 3.3, 9.28, "china_dog"), S("boxes", 5.1, 9.28, "picture_frame"), S("boxes", 8.08, 6.4, "china_dog"), S("boxes", 8.08, 7.4, "china_dog", 0.58), PRIZE(6.4, 7.0, "ugly_chair", [1.05, 0.95]),
  ],
  centre: S("boxes", 6.4, 4.2, "snow_globe", 1.03), joke: "PREVIOUSLY LOVED. OCCASIONALLY CURSED.", jokeY: 2.78, jokeOwn: true,
  keeper: { u: 6.8, v: 5.02, face: [-0.2, -1], name: "Stan" }, staff: [{ u: 5.0, v: 4.55, w: 3.4, d: 1.0 }],
};
/** SNIP HAPPENS, the barber's on the corner: two chairs, one long window, and a staff room you have to breathe in for */
export const SNIP: ShopPlan = {
  id: "snip", minds: "bell", name: "SNIP HAPPENS", tier: "low", kind: "barber's", layout: "wide and shallow, on a corner", W: 10.4, D: 5.4, nook: true, corner: true, shed: 3.4, paint: 0x26324f, ground: 0xc9c4b6, sign: { board: "#1f2c50", ink: "#e8c46a" },
  windows: [{ at: 5.1, w: 5.6, sill: 0.6, head: 2.6 }, { at: 3.7, w: 2.4, sill: 0.6, head: 2.6, side: "left" }],
  doors: [{ side: "front", at: 0.95, w: 1.9, kind: "entrance", name: "corner entrance" }, { side: "left", at: 0.95, w: 1.9, kind: "entrance", name: "corner entrance" }],
  fixtures: [
    ...[2.95, 5.35].map((u) => I(NOOK8.barber, u, 3.3, 0.72, 0.95, 1.2)), F("shelf", 2.3, 4.95, 4.7, 0.45, 1.05, "TONICS"), F("case", 1.15, 3.5, 0.5, 1.9, 1.0, "TILL"),
    ...[2.6, 3.25, 3.9].map((u) => I(NOOK8.waiting, u, 0.15, 0.6, 0.55, 0.45)), inner(8.1, 0, PARTITION, 3.35, 0x5f7f9a), F("shelf", 9.95, 2.4, 0.45, 2.6, 2.0, "TOWELS"),
  ],
  loot: [
    S("chairs", 2.42, 5.12, "comb", 1.07), S("chairs", 4.15, 5.12, "scissors", 1.07), S("chairs", 4.85, 5.12, "comb", 1.07), S("chairs", 6.8, 5.12, "hair_tonic", 1.07), S("till", 1.4, 4.9, "comb", 1.03), S("towels", 10.12, 3.0, "bar_towel"), S("towels", 10.12, 3.9, "bar_towel", 0.58), S("towels", 10.12, 4.6, "bar_towel"),
    S("till", 4.2, 0.42, "comb", 0.47), PRIZE(9.2, 1.25, "hood_dryer", [1.15, 1.1]),
  ],
  centre: S("till", 1.4, 3.9, "toupee", 1.03), joke: "YOUR HAIR WILL GROW BACK", jokeY: 2.72, jokeOwn: true,
  keeper: { u: 0.58, v: 4.4, face: [0.9, -0.5], name: "the barber" }, staff: [{ u: 0.1, v: 3.6, w: 1.2, d: 1.7 }, { u: 8.25, v: 0.05, w: 2.1, d: 5.3 }],
};
/** FLASH IN THE PAN, films developed: cameras and the lab downstairs; up the stairs, a studio, a painted beach and somebody else's hats */
export const FLASH: ShopPlan = {
  id: "flash", minds: "bell", name: "FLASH IN THE PAN", tier: "low", kind: "photographer's", layout: "narrow, two floors", W: 6.6, D: 9.6, nook: true, shed: U.roof, paint: 0x3a3f5e, ground: 0x6a5444, boards: true, sign: { board: "#1f3a6e", ink: "#f0cf6a" },
  windows: [{ at: 2.2, w: 3.3, sill: 0.55, head: 2.6 }], doors: [{ side: "front", at: 5.2, w: 1.7, kind: "entrance", name: "entrance" }],
  fixtures: [
    I(NOOK8.window, 0.5, 0, 3.4, 0.7, 0.55), ...stairs(0, 1.75, 1.5, 0x8a5f3a), F("shelf", 6.1, 1.9, 0.5, 2.8, 2.1, "CAMERAS"), F("case", 3.05, 5.2, 3.55, 0.62, 1.0, "PRINTS"), I(NOOK8.lab, 2.7, 8.9, 1.9, 0.7, 1.25), F("shelf", 0, 6.9, 0.5, 2.5, 2.0, "CAMERAS"),
    // upstairs: one floor with the stairs coming up through it
    slab(1.5, 0, 5.1, 6.55, 0x8a6a4a), slab(0, 0, 1.5, 1.7, 0x8a6a4a), slab(0, 6.55, 6.6, 3.05, 0x8a6a4a), rail(1.5, 1.7, 0.1, 4.85), rail(0, 1.62, 1.6, 0.1),
    I(NOOK8.backdrop, 6.2, 1.1, 0.35, 3.0, 2.35, U.y), I(NOOK8.sofa, 4.95, 2.05, 0.8, 1.1, 0.8, U.y), I(NOOK8.rack, 2.2, 9.05, 2.6, 0.5, 1.75, U.y), { ...F("table", 1.75, 0.15, 1.5, 0.55, 0.8, "PROPS"), y: U.y },
  ],
  loot: [
    S("film", 6.28, 2.5, "film_roll"), S("film", 6.28, 3.4, "film_roll", 0.58), { ...S("lens", 6.28, 4.2, "small_lens"), room: [0.5, 0.36] }, S("film", 4.7, 5.5, "film_roll", 1.03), S("lens", 5.9, 5.5, "small_lens", 1.03), S("film", 0.32, 7.5, "film_roll"), S("lens", 0.32, 8.7, "small_lens"),
    S("costume", 2.1, 0.42, "fake_moustache", U.y + 0.82), S("costume", 2.9, 0.42, "fake_moustache", U.y + 0.82), PRIZE(5.75, 8.2, "film_processor", [1.05, 0.95]), PRIZE(3.5, 2.4, "studio_camera", [0.95, 0.95], U.y),
  ],
  centre: S("lens", 3.5, 5.5, "flash_gun", 1.03), joke: "SMILE. IT COSTS EXTRA.", jokeY: 2.72, jokeOwn: true,
  keeper: { u: 4.6, v: 6.5, face: [-0.3, -1], name: "the film man" }, aloft: { u: 5.9, v: 6.3, y: U.y, face: [-1, 0.35], name: "the photographer" }, staff: [{ u: 3.05, v: 5.9, w: 3.5, d: 1.2 }],
};
/** TICKED OFF, clocks and watches: a tall narrow showroom, and over the back of it the bench where the watchmaker sits, looking down at you */
export const TOCK: ShopPlan = {
  id: "tock", name: "TICKED OFF", tier: "high", kind: "watchmaker's", layout: "tall showroom and a gallery", W: 7.6, D: 11, nook: true, shed: U.roof, paint: 0x2f3f38, ground: 0x4a3424, boards: true, sign: { board: "#123f30", ink: "#f0cf6a" },
  windows: [{ at: 5.35, w: 3.2, sill: 0.6, head: 2.7 }], doors: [{ side: "front", at: 1.95, w: 1.7, kind: "entrance", name: "entrance" }],
  fixtures: [
    I(NOOK8.window, 3.6, 0, 3.7, 0.7, 0.6), ...stairs(6.1, 1.95, 1.5, 0x5a3a24), F("shelf", 0, 1.6, 0.5, 4.4, 2.3, "CLOCKS"), I(NOOK8.glass, 2.9, 2.3, 0.95, 2.6, 1.05), F("case", 0.9, 7.9, 3.7, 0.65, 1.0, "WATCHES"), F("shelf", 0.4, 10.5, 4.6, 0.5, 2.3, "CLOCKS"),
    slab(0, 6.75, 7.6, 4.25, 0x5a3a24), rail(0, 6.75, 6.1, 0.1), I(NOOK8.desk, 2.0, 10.35, 3.0, 0.65, 0.9, U.y),
  ],
  loot: [
    S("bits", 0.32, 2.3, "watch_cogs"), S("bits", 0.32, 3.7, "watch_cogs", 0.58), S("time", 0.32, 5.1, "watch_chain"), S("time", 3.38, 2.8, "watch_chain", 1.07), S("time", 3.38, 4.4, "watch_chain", 1.07), S("bits", 2.1, 8.2, "watch_cogs", 1.03), S("time", 1.4, 10.7, "watch_chain"), S("bits", 3.8, 10.7, "watch_cogs"),
    S("bits", 2.6, 10.6, "watch_cogs", U.y + 0.92), S("time", 4.4, 10.6, "watch_chain", U.y + 0.92), PRIZE(6.6, 9.5, "posh_clock", [1.0, 0.8]), PRIZE(1.0, 8.2, "watch_cabinet", [1.0, 0.8], U.y),
  ],
  centre: S("time", 3.6, 8.2, "travel_clock", 1.03), joke: "TIME IS MONEY. OURS IS VERY EXPENSIVE.", jokeY: 2.86, jokeOwn: true,
  keeper: { u: 2.9, v: 9.4, face: [0.1, -1], name: "the clock seller" }, guard: { u: 5.2, v: 7.3, face: [-0.6, -1], name: "the guard" }, aloft: { u: 3.0, v: 7.5, y: U.y, face: [0.75, -0.65], name: "the watchmaker" }, staff: [{ u: 0.4, v: 8.6, w: 4.6, d: 1.85 }],
};
/** THE UPPER CRUST, cakes that cost more than a car: round the island, past the counter, through the kitchen and out of the side door */
export const CRUST: ShopPlan = {
  id: "crust", name: "THE UPPER CRUST", tier: "high", kind: "patisserie", layout: "corner showroom, island, kitchen", W: 10.6, D: 7.8, nook: true, corner: true, shed: 3.4, paint: 0x5a1f30, ground: 0xb8a58c, sign: { board: "#5a1226", ink: "#f0cf8a" },
  windows: [{ at: 5.9, w: 6.6, sill: 0.6, head: 2.65 }, { at: 3.5, w: 2.6, sill: 0.6, head: 2.65, side: "left" }],
  doors: [{ side: "front", at: 0.95, w: 1.9, kind: "entrance", name: "corner entrance" }, { side: "left", at: 0.95, w: 1.9, kind: "entrance", name: "corner entrance" }, { side: "left", at: 6.75, w: 1.7, kind: "side", name: "service door" }],
  fixtures: [
    I(NOOK8.window, 2.7, 0, 6.4, 0.65, 0.6), I(NOOK8.island, 3.9, 2.25, 2.0, 1.2, 1.0), F("case", 7.7, 1.5, 0.7, 2.5, 1.05, "CAKES"), F("shelf", 10.1, 1.0, 0.5, 2.9, 2.1, "PASTRY"),
    inner(0, 5.1, 6.2, PARTITION, 0x9a4a5c), inner(8.1, 5.1, 2.5, PARTITION, 0x9a4a5c), I(NOOK8.oven, 2.4, 7.1, 1.5, 0.7, 1.7), F("bench", 4.0, 7.2, 3.6, 0.6, 0.9, "BAKING"),
  ],
  loot: [
    S("cakes", 4.4, 2.8, "cupcake", 1.03), S("cakes", 5.4, 2.9, "cupcake", 1.03), S("cakes", 7.88, 2.0, "cupcake", 1.08), S("cakes", 7.88, 3.5, "cupcake", 1.08), S("cakes", 10.22, 1.7, "cupcake"), S("tools", 10.22, 3.1, "whisk"), S("tools", 4.6, 7.42, "whisk", 0.92), S("tools", 5.8, 7.42, "whisk", 0.92), S("tools", 6.9, 7.42, "whisk", 0.92),
    PRIZE(1.75, 4.2, "choc_fountain", [1.1, 1.05]), PRIZE(9.4, 6.5, "dough_mixer", [1.1, 1.0]),
  ],
  centre: S("cakes", 7.88, 2.75, "bride_groom", 1.08), joke: "OUR PRICES WILL LEAVE YOU IN TIERS", jokeY: 2.78, jokeOwn: true,
  keeper: { u: 9.2, v: 2.7, face: [-1, 0], name: "the patissier" }, guard: { u: 6.7, v: 4.4, face: [-1, -0.45], name: "the doorman" }, staff: [{ u: 8.45, v: 0.7, w: 1.6, d: 4.3 }, { u: 0.1, v: 5.3, w: 10.4, d: 1.8 }],
};
export const MORE_SMALL: ShopPlan[] = [SOLE, STAN, SNIP, FLASH, TOCK, CRUST];
