// The third batch (RB11, Blake: "maybe a bowling alley, a cool arcadey designed one. Tattoo parlour that is in the
// medium district. Maybe a sports store, and go for a fancy bags store"). Same form as shops.ts and shops2.ts: drawn
// as you walk in, `u` to your right, `v` into the shop; measured by sim/shopcheck.ts before being dressed.
// Their loot has no models yet: rebuild/tools/loot-wanted.json (and the note in docs/rebuild/asset-handoff.md).
import { F, wall, type Decor, type ShopPlan } from "./shops.js";

const half = (u: number, v: number, w: number, d: number) => wall(u, v, w, d, 1.2);
const D = (u: number, v: number, w: number, d: number, y: number, h: number, color: number, o: Partial<Decor> = {}): Decor => ({ u, v, w, d, y, h, color, ...o });

// ---- BALLS UP SPORTS (low): a lap round four display stands, the till by the door, a back room behind half walls
export const BALLS_UP: ShopPlan = {
  id: "ballsup", name: "BALLS UP SPORTS", tier: "low", kind: "sports shop", layout: "lap round the stands", W: 16, D: 16,
  doors: [
    { side: "front", at: 4.0, w: 2.2, kind: "entrance", name: "entrance" },
    { side: "back", at: 12.6, w: 2.4, kind: "loading", name: "loading door" },
  ],
  fixtures: [
    F("rack", 0, 3.0, 0.8, 7.0, 2.2, "BATS AND STICKS"),
    F("shelf", 15.2, 3.6, 0.8, 6.0, 2.0, "BALLS"),
    F("island", 4.4, 4.6, 2.6, 1.4, 0.5, "GLOVES"), F("island", 9.0, 4.6, 2.6, 1.4, 0.5, "WEIGHTS"),
    F("island", 4.4, 8.6, 2.6, 1.4, 0.5, "GOLF"), F("island", 9.0, 8.6, 2.6, 1.4, 0.5, "NEW YEAR, NEW YOU"),
    F("counter", 11.6, 1.5, 3.6, 0.9, 1.0, "TILL"),
    // the back: clearance and the restringing bench, behind half-height partitions
    half(0, 12.4, 5.0, 0.2), half(10.4, 12.4, 5.6, 0.2),
    F("crate", 0.6, 14.2, 1.6, 1.4, 0.9, "CLEARANCE"),
    F("bench", 4.6, 15.0, 4.0, 1.0, 0.9, "RESTRINGING"),
  ],
  loot: [
    { u: 0.4, v: 4.4, item: "cricket_bat", y: 0.9 }, { u: 0.4, v: 8.6, item: "cricket_bat", y: 0.9 },
    { u: 15.5, v: 4.6, item: "tennis_balls", y: 1.0 }, { u: 15.5, v: 6.6, item: "football", y: 1.0 }, { u: 15.5, v: 8.6, item: "tennis_balls", y: 1.0 },
    { u: 5.7, v: 5.3, item: "boxing_gloves", y: 0.55 }, { u: 10.3, v: 5.3, item: "dumbbell", y: 0.55 },
    { u: 5.7, v: 10.8, item: "golf_bag" }, { u: 10.3, v: 10.9, item: "exercise_bike" },
    { u: 6.4, v: 15.4, item: "dumbbell", y: 0.95 },
    { u: 1.4, v: 14.9, item: "football", optional: true, y: 0.95 },
  ],
  centre: { u: 8.0, v: 13.8, item: "participation_trophy" }, joke: "EVERYONE'S A WINNER",
  keeper: { u: 13.4, v: 0.75, face: [-0.5, 1], name: "the coach" },
  staff: [{ u: 11.4, v: 0, w: 4.6, d: 1.5 }],
  decor: [
    // a strip of fake grass down the middle, with a centre circle's worth of white line
    D(7.2, 3.4, 1.6, 8.2, 0.02, 0.012, 0x4a9a4a), D(7.2, 7.4, 1.6, 0.12, 0.034, 0.006, 0xf7f2e6),
    // pennants along the back wall
    ...[1.5, 4.5, 7.5, 10.5, 13.5].map((u, i) => D(u, 15.86, 1.0, 0.06, 2.2, 0.5, [0xe0452f, 0xf2bd2c, 0x2a6ab0, 0x2f8f4e, 0xf7f2e6][i])),
  ],
};

// ---- BOWL MOVEMENT (mid): an arcade at the front, six lanes you can walk (and slide) down, a bar and prizes on the right
const LANE0 = 1, LANE_W = 2, LANES = 6, FOUL = 10.2, PINS = 19.2;
export const BOWL: ShopPlan = {
  id: "bowl", name: "BOWL MOVEMENT", tier: "mid", kind: "bowling alley and arcade", layout: "arcade, lanes and bar", W: 24, D: 22,
  doors: [
    { side: "front", at: 12.0, w: 2.6, kind: "entrance", name: "entrance" },
    { side: "back", at: 18.6, w: 2.4, kind: "loading", name: "fire exit by the prize counter" },
  ],
  fixtures: [
    // the arcade: cabinets along the left wall and a block of them back to back
    F("cabinet", 0, 1.4, 0.9, 5.0, 1.9, "ARCADE"),
    F("cabinet", 4.6, 2.2, 1.6, 3.6, 1.9, "HIGH SCORES"),
    // shoe hire, by the door
    F("counter", 15.6, 3.0, 5.6, 0.9, 1.0, "SHOE HIRE"),
    F("shelf", 23.2, 0.6, 0.8, 4.6, 2.0, "SHOES"),
    // the lanes: seats, then a ball return between each pair
    F("seat", 1.4, 7.6, 3.2, 0.7, 0.5, "LANES 1-3"), F("seat", 8.4, 7.6, 3.2, 0.7, 0.5, "LANES 4-6"),
    F("bench", 2.7, 8.8, 0.6, 1.4, 0.7), F("bench", 6.7, 8.8, 0.6, 1.4, 0.7), F("bench", 10.7, 8.8, 0.6, 1.4, 0.7),
    half(13.3, 10.0, 0.2, 10.0),
    // behind the pins: the machine room, open at its right-hand end
    wall(0, 20.0, 13.5, 0.2),
    // the bar and the prize counter
    F("counter", 20.4, 8.2, 0.9, 5.0, 1.0, "THE GUTTER BAR"), F("shelf", 23.2, 8.2, 0.8, 5.0, 2.0, "SNACKS"),
    F("table", 15.4, 9.6, 1.6, 1.6, 0.8), F("table", 15.4, 13.4, 1.6, 1.6, 0.8),
    F("case", 23.4, 15.0, 0.6, 4.6, 2.0, "PRIZES"),
  ],
  loot: [
    { u: 2.0, v: PINS, item: "bowling_pin" }, { u: 4.0, v: PINS, item: "bowling_pin" }, { u: 10.0, v: PINS, item: "bowling_pin" }, { u: 12.0, v: PINS, item: "bowling_pin" },
    { u: 3.0, v: 9.5, item: "bowling_ball", y: 0.75 }, { u: 11.0, v: 9.5, item: "bowling_ball", y: 0.75 },
    { u: 17.4, v: 3.4, item: "bowling_shoes", y: 1.05 },
    { u: 16.2, v: 10.4, item: "arcade_joystick", y: 0.85 },
    { u: 23.6, v: 16.0, item: "prize_tickets", y: 1.0 }, { u: 23.6, v: 18.4, item: "claw_teddy", y: 1.0 },
    { u: 16.6, v: 17.6, item: "arcade_cabinet" },
    { u: 4.0, v: 21.1, item: "bowling_ball", optional: true },
  ],
  centre: { u: 7.0, v: 18.2, item: "the_golden_pin" }, joke: "THE GOLDEN PIN",
  keeper: { u: 18.4, v: 1.6, face: [-0.5, 1], name: "the lane attendant" },
  staff: [{ u: 15.4, v: 0, w: 8.6, d: 3.0 }, { u: 0, v: 20.2, w: 13.5, d: 1.8 }],
  decor: [
    // each lane: pale boards, a dark gutter either side, the foul line, arrows, and ten pins' worth of white at the end
    ...Array.from({ length: LANES }, (_, i) => { const u = LANE0 + i * LANE_W; return [
      D(u + 0.22, FOUL - 1.4, LANE_W - 0.44, 20 - FOUL + 1.4, 0.02, 0.014, i % 2 ? 0xe8c486 : 0xdfb872),
      D(u, FOUL, 0.2, 20 - FOUL, 0.02, 0.01, 0x2a2622), D(u + LANE_W - 0.2, FOUL, 0.2, 20 - FOUL, 0.02, 0.01, 0x2a2622),
      D(u + 0.22, FOUL, LANE_W - 0.44, 0.08, 0.036, 0.006, 0xe0452f),
      ...[0, 1, 2].map((k) => D(u + 0.55 + k * 0.38, FOUL + 3.2 + Math.abs(k - 1) * -0.4, 0.14, 0.4, 0.036, 0.006, 0x8a5a3c)),
      ...[[0, 0], [-0.18, 0.26], [0.18, 0.26], [-0.36, 0.52], [0, 0.52], [0.36, 0.52]].map(([du, dv]) => D(u + LANE_W / 2 + du - 0.05, PINS + 0.25 + dv, 0.1, 0.1, 0.03, 0.36, 0xf7f2e6, { ink: true })),
    ]; }).flat(),
    // neon: along the back wall over the pins, round the arcade, and the bar
    D(0.4, 19.9, 12.8, 0.06, 2.3, 0.14, 0xff4fd8, { glow: true }), D(0.4, 19.9, 12.8, 0.06, 2.6, 0.08, 0x3fe0ff, { glow: true }),
    D(0.05, 1.4, 0.06, 5.0, 2.5, 0.12, 0x3fe0ff, { glow: true }), D(13.6, 21.9, 10.0, 0.06, 2.4, 0.12, 0xff4fd8, { glow: true }),
    D(23.9, 8.2, 0.06, 5.0, 2.5, 0.12, 0xffe14d, { glow: true }),
    // the scoreboards over the lanes
    ...[2.0, 6.0, 10.0].map((u) => D(u - 0.9, 9.4, 1.8, 0.1, 2.35, 0.6, 0x1b1420, { ink: true })),
    ...[2.0, 6.0, 10.0].map((u, i) => D(u - 0.75, 9.36, 1.5, 0.04, 2.45, 0.4, [0x7dff5a, 0xffe14d, 0xff4fd8][i], { glow: true })),
    // the arcade's carpet: stars and squiggles, as every bowling alley's is
    ...Array.from({ length: 14 }, (_, i) => D(1.6 + ((i * 3.7) % 12.4), 0.5 + ((i * 2.3) % 6.2), 0.5, 0.5, 0.021, 0.006, [0xff4fd8, 0x3fe0ff, 0xffe14d, 0x7dff5a][i % 4])),
  ],
};

// ---- INKOMPETENT TATTOOS (mid): a small parlour: bookings at the front, two booths, the back room
export const INK: ShopPlan = {
  id: "ink", name: "INKOMPETENT TATTOOS", tier: "mid", kind: "tattoo parlour", layout: "parlour, booths and back room", W: 12, D: 16,
  doors: [
    { side: "front", at: 3.0, w: 1.8, kind: "entrance", name: "entrance" },
    { side: "right", at: 11.9, w: 1.7, kind: "side", name: "side door to the alley" },
    { side: "back", at: 9.6, w: 1.5, kind: "staff", name: "back door" },
  ],
  fixtures: [
    F("seat", 0, 1.2, 0.7, 3.2, 0.5, "WAIT (AND THINK)"),
    F("case", 11.4, 0.8, 0.6, 4.4, 2.0, "FLASH"),
    F("counter", 5.6, 3.4, 4.2, 0.9, 1.0, "BOOKINGS"),
    // two booths down the left, between waist-high screens
    half(0, 7.0, 3.6, 0.2), half(0, 10.2, 3.6, 0.2),
    F("seat", 1.2, 8.7, 2.2, 0.9, 0.7, "BOOTH 1"),
    F("table", 0, 7.3, 0.7, 0.7, 0.9), F("table", 0, 10.5, 0.7, 0.7, 0.9),
    F("shelf", 11.2, 6.2, 0.8, 4.0, 2.0, "AFTERCARE"),
    // the back room: where the inks and the practice arm live
    wall(0, 13.6, 6.6, 0.2), wall(8.8, 13.6, 3.2, 0.2),
    F("bench", 0.5, 15.0, 4.6, 1.0, 0.9, "STERILISER (OFF)"),
  ],
  loot: [
    { u: 11.6, v: 1.8, item: "flash_sheet", y: 1.0 }, { u: 11.6, v: 4.0, item: "flash_sheet", y: 1.0 },
    { u: 6.6, v: 3.8, item: "piercing_tray", y: 1.05 },
    { u: 0.35, v: 7.65, item: "tattoo_gun", y: 0.95 }, { u: 0.35, v: 10.85, item: "tattoo_gun", y: 0.95 },
    { u: 11.5, v: 7.2, item: "ink_bottles", y: 1.0 }, { u: 11.5, v: 9.2, item: "neon_open_sign", y: 1.0 },
    { u: 4.6, v: 8.6, item: "artists_stool" },
    { u: 2.0, v: 15.4, item: "practice_arm", y: 0.95 }, { u: 4.2, v: 15.4, item: "ink_bottles", y: 0.95 },
  ],
  centre: { u: 1.9, v: 12.0, item: "chair_of_regret" }, joke: "NO REFUNDS. NO SPELL CHECK.",
  keeper: { u: 6.4, v: 5.3, face: [0.15, 1], name: "the tattooist" },
  staff: [{ u: 5.4, v: 4.3, w: 4.6, d: 1.6 }, { u: 0, v: 13.8, w: 12, d: 2.2 }],
  decor: [
    // framed flash on the left wall, a neon heart in the back, a chequered strip of floor by the booths
    ...[5.2, 6.1].map((v, i) => D(0.02, v, 0.05, 0.7, 1.3, 0.9, i ? 0xf7f2e6 : 0xffd9a8, { ink: true })),
    ...[7.6, 8.5, 10.9, 11.8].map((v, i) => D(0.02, v + 0.3, 0.05, 0.55, 1.5, 0.7, [0xf7f2e6, 0xff8fb5, 0xffd9a8, 0x8fd3ff][i], { ink: true })),
    D(6.9, 13.52, 1.6, 0.06, 2.3, 0.14, 0xff4f6a, { glow: true }),
    ...Array.from({ length: 12 }, (_, i) => D(3.7 + (i % 2) * 0.5, 7.0 + Math.floor(i / 2) * 1.0 + (i % 2) * 0.5, 0.5, 0.5, 0.021, 0.006, 0x1b1420)),
  ],
};

// ---- HANDBAGS AT DAWN (high): a runway down the middle to the big one, cases down both walls, the stockroom behind
export const HANDBAGS: ShopPlan = {
  id: "handbags", name: "HANDBAGS AT DAWN", tier: "high", kind: "designer bags", layout: "runway boutique", W: 18, D: 18,
  doors: [
    { side: "front", at: 9.0, w: 2.0, kind: "entrance", name: "entrance" },
    { side: "back", at: 15.6, w: 1.7, kind: "staff", name: "alarmed stockroom exit" },
  ],
  fixtures: [
    F("case", 0, 2.6, 0.6, 7.6, 2.0, "THIS SEASON"), F("case", 17.4, 2.6, 0.6, 7.6, 2.0, "LAST SEASON"),
    F("island", 3.4, 4.2, 1.6, 1.6, 1.1, "PURSES"), F("island", 13.0, 4.2, 1.6, 1.6, 1.1, "SCARVES"),
    F("island", 3.4, 8.2, 1.6, 1.6, 1.1, "BAGS"), F("island", 13.0, 8.2, 1.6, 1.6, 1.1, "BAGS"),
    F("seat", 0.9, 11.2, 2.6, 0.9, 0.5, "WAITING HUSBANDS"),
    F("counter", 5.0, 13.0, 8.0, 0.9, 1.0, "GIFT WRAPPING"),
    // the stockroom: one doorway from the shop, and the alarmed way out
    wall(0, 15.2, 13.4, 0.2), wall(15.6, 15.2, 2.4, 0.2),
    F("shelf", 1.0, 17.2, 7.0, 0.8, 2.0, "STOCK"),
  ],
  loot: [
    { u: 4.2, v: 4.6, item: "coin_purse", y: 1.15 }, { u: 13.8, v: 4.6, item: "silk_scarf", y: 1.15 },
    { u: 4.2, v: 8.6, item: "it_bag", y: 1.15 }, { u: 13.8, v: 8.6, item: "it_bag", y: 1.15 },
    { u: 0.3, v: 4.6, item: "clutch_bag", y: 1.0 }, { u: 0.3, v: 8.4, item: "small_dog_bag", y: 1.0 },
    { u: 17.7, v: 6.4, item: "clutch_bag", y: 1.0 },
    { u: 7.0, v: 13.3, item: "hat_box", y: 1.05 },
    { u: 14.6, v: 11.6, item: "monogram_suitcase" },
    { u: 10.6, v: 16.8, item: "steamer_trunk", optional: true },
  ],
  centre: { u: 9.0, v: 10.6, item: "the_overnight_bag" }, joke: "THE OVERNIGHT BAG (SLEEPS FOUR)",
  keeper: { u: 9.0, v: 14.5, face: [0, -1], name: "the bag consultant" },
  guard: { u: 11.8, v: 1.6, face: [-1, 0.3], name: "the guard" },
  staff: [{ u: 0, v: 13.9, w: 18, d: 4.1 }],
  decor: [
    // the runway: a red carpet with gold edges from the door to the big one, and a round rug under it
    D(8.0, 0.4, 2.0, 9.2, 0.02, 0.012, 0x8e1f2e), D(7.9, 0.4, 0.1, 9.2, 0.02, 0.016, 0xc9a227), D(10.0, 0.4, 0.1, 9.2, 0.02, 0.016, 0xc9a227),
    D(7.4, 9.6, 3.2, 2.0, 0.02, 0.014, 0xc9a227), D(7.6, 9.75, 2.8, 1.7, 0.03, 0.01, 0x8e1f2e),
    // gold-framed mirrors between the cases, and a chandelier's worth of glow over the runway
    ...[11.0, 12.0].map((v) => D(17.92, v, 0.05, 0.7, 0.6, 1.7, 0xcfeaf7, { ink: true })),
    D(8.6, 5.0, 0.8, 0.8, 2.75, 0.3, 0xffe9a8, { glow: true }), D(8.75, 5.15, 0.5, 0.5, 2.45, 0.3, 0xc9a227, { ink: true }),
  ],
};

export const NEW_SHOPS: ShopPlan[] = [BALLS_UP, BOWL, INK, HANDBAGS];
