// RIVET HARDWARE (RB18): the first shop that ISN'T ONE BOX. Blake: "the stores feel really boxy, and bland... with the
// hardware store, yes there should be aisles for buying nails/tools etc. but also add in an addition to the building for
// an outside lumber yard where they store their timber", and his photos (docs/rebuild/refs/hardware/): a warehouse on
// bare steel trusses with long aisles and hanging signs; a gravel yard of banded timber packs and tall racks under tin.
//
// Its site is an L round the back of BELL DELI and LAST STOP VIDEO (sim/bench.ts), on the south avenue's west side:
//   THE BAY    the roller-door front on the avenue he approved (the stepped parapet, the giant spanner);
//   THE HALL   behind its two neighbours, with a trade door on the ring street;
//   THE YARD   beyond the hall, open to the sky, its truck gate on the ring street. A forklift works it (FORKLIFT).
// Drawn as every plan is: `u` to your right as you walk in from the avenue, `v` into the shop. The W x D rectangle has
// three pieces cut out of it (`cuts`): the two neighbours, and the buildings behind the hall.
import { F, wall, toWorld, toYaw, type Decor, type Fixture, type LootSpot, type PlacedShop, type ShopPlan } from "./shops.js";

const D = (u: number, v: number, w: number, d: number, y: number, h: number, color: number, o: Partial<Decor> = {}): Decor => ({ u, v, w, d, y, h, color, ...o });
const pack = (u: number, v: number, w: number, d: number, h: number, style: number): Fixture => ({ kind: "pack", u, v, w, d, h, style });
/** (RB22.3b) a shelf SLOT of a department: `item` is only what the layout checks measure with */
const S = (dept: string, u: number, v: number, item: string): LootSpot => ({ dept, u, v, item, y: 1.0 });
/** (RB22.2) the styles of RIVET's own `prop` fixtures (drawn by render/rivet.ts), and where the trophy cabinet stands */
export const PROP = { trophy: 10, toilet: 11, coffee: 12 } as const;
const TROPHY = { u: 17.0, v: 0.12, w: 1.3, d: 0.6 };
/** where the hall stops and the yard starts */
const Y0 = 25.5;
/** the four runs of double-sided shelving down the hall, each in two halves with the cross aisle between */
const ROWS: [number, string, string][] = [[3.6, "FIXINGS", "SCREWS"], [7.6, "POWER TOOLS", "ELECTRICAL"], [13.4, "PLUMBING", "ROPE AND CHAIN"], [17.4, "", "GARDEN"]];
/** the corner by the roundabout is stepped back (its pavement curves in there): this much of the front, this deep */
const NOTCH = { u: 18.7, d: 10.8 };

export const RIVET: ShopPlan = {
  id: "rivet", name: "RIVET HARDWARE", tier: "low", kind: "hardware warehouse and lumber yard", layout: "five aisles and a yard", W: 22, D: 38.6,
  shed: 6.2, paint: 0x7f3a2c, sign: { board: "#1f4fa8", ink: "#f4efe2" },
  // (RB19.1, Blake: "take up the whole block that it's already on": one rectangle, the hall on the avenue, the yard behind it)
  cuts: [{ u: NOTCH.u, v: 0, w: 22 - NOTCH.u, d: NOTCH.d }],
  yards: [{ u: 0, v: Y0, w: 22, d: 38.6 - Y0 }],
  doors: [
    { side: "front", at: 11, w: 4.2, kind: "entrance", name: "roller door on the avenue" },
    { side: "left", at: 20.4, w: 2.2, kind: "side", name: "trade door on the ring street" },
    { side: "left", at: 30.5, w: 4.6, kind: "roller", name: "yard gate on the ring street" },
  ],
  fixtures: [
    // ---- by the way in: the trade counter on your right, the island on your left
    F("counter", 13.9, 2.0, 3.5, 0.9, 1.0, "TRADE COUNTER"),
    // (RB22.2) the things people remember: the golden spanner's trophy cabinet behind the counter, a display toilet at
    //  the end of plumbing, the staff coffee machine by the trade door
    { kind: "prop", u: TROPHY.u, v: TROPHY.v, w: TROPHY.w, d: TROPHY.d, h: 2.0, style: PROP.trophy },
    { kind: "prop", u: 13.55, v: 4.55, w: 0.7, d: 0.75, h: 0.85, style: PROP.toilet },
    { kind: "prop", u: 0, v: 17.5, w: 0.7, d: 1.0, h: 1.8, style: PROP.coffee },
    F("island", 3.6, 2.2, 2.6, 1.4, 0.9, "TOOL OF THE WEEK"),
    // ---- the walls: pegboard and tools down the left, the paint wall and the offcuts down the right
    F("shelf", 0, 1.0, 0.7, 7.6, 2.4, "HAND TOOLS"), F("shelf", 0, 9.6, 0.7, 7.4, 2.4, "MORE TOOLS"), F("shelf", 0, 22.2, 0.7, 2.6, 2.4, "LADDERS"),
    F("shelf", 21.3, 11.3, 0.7, 6.4, 2.4, "PAINT"), F("shelf", NOTCH.u - 0.7, 4.2, 0.7, 6.2, 2.4, "BRUSHES"), F("rack", 21.0, 18.9, 1.0, 5.4, 2.4, "OFFCUTS"),
    // ---- four runs of shelving, a dump bin or a pallet of stock at each end
    ...ROWS.flatMap(([u, a, b]) => [...(a ? [F("shelf", u, 5.6, 1.0, 5.8, 2.2, a)] : []), F("shelf", u, 13.9, 1.0, 5.8, 2.2, b)]),
    F("crate", 3.6, 4.3, 1.0, 1.0, 0.9, "BARGAIN BIN"), F("crate", 7.6, 4.3, 1.0, 1.0, 0.9, "LAST ONES"),
    pack(13.3, 20.1, 1.2, 1.2, 1.2, 5), pack(17.3, 20.1, 1.2, 1.2, 0.9, 5), pack(3.5, 20.1, 1.2, 1.2, 1.2, 4), pack(7.5, 20.1, 1.2, 1.2, 0.8, 5),
    // ---- the back wall, either side of the roller door out to the yard
    wall(0, Y0, 9.4, 0.3), wall(12.6, Y0, 9.4, 0.3),
    F("shelf", 1.2, 24.6, 6.8, 0.8, 2.4, "CEMENT AND COMPOST"), F("shelf", 13.6, 24.6, 6.6, 0.8, 2.4, "TIMBER TRIM"),
    // ---- the yard: tall racks under tin roofs down the far side and across the end, banded packs on the gravel,
    //      a pallet of cement, the saw bench. The middle is the forklift's.
    { kind: "lumber", u: 20.6, v: 26.6, w: 1.4, d: 5.0, h: 3.4 }, { kind: "lumber", u: 20.6, v: 32.4, w: 1.4, d: 5.2, h: 3.4 },
    { kind: "lumber", u: 1.2, v: 37.3, w: 9.0, d: 1.3, h: 3.4 }, { kind: "lumber", u: 11.4, v: 37.3, w: 9.0, d: 1.3, h: 3.4 },
    pack(0.5, 26.2, 3.0, 1.5, 1.5, 0), pack(4.0, 26.2, 3.0, 1.5, 1.0, 1), pack(14.0, 26.2, 3.0, 1.5, 1.5, 2), pack(17.4, 26.2, 2.6, 1.5, 1.0, 0),
    pack(0.5, 33.3, 1.5, 2.6, 1.5, 2), pack(2.5, 33.9, 1.4, 2.0, 1.0, 3),
    pack(4.7, 34.6, 1.2, 1.2, 0.8, 4),
    F("bench", 7.0, 34.8, 2.4, 1.0, 0.9, "CUT TO SIZE (ROUGHLY)"),
  ],
  // (RB22.3b) every shelf spot is a SLOT of its department: what stands in it is rolled when the match starts and at
  //  each morning's restock (sim/stockroll.ts). The yard's timber and the big things on the floor are what they are.
  loot: [
    // hand tools, down the left wall
    ...[3.0, 5.0, 7.2, 11.0, 13.6, 15.8].map((v) => S("hand", 0.35, v, "claw_hammer")),
    // the aisles: fixings and screws; power tools and electrical; plumbing and rope; garden
    ...[[3.85, 6.6], [4.35, 8.4], [3.85, 10.2], [3.85, 15.0], [4.35, 16.8], [3.85, 18.6]].map(([u, v]) => S("fixings", u, v, "box_of_screws")),
    ...[[7.85, 6.6], [8.35, 8.4], [7.85, 10.2]].map(([u, v]) => S("power", u, v, "power_drill")),
    ...[[7.85, 15.0], [8.35, 16.8], [7.85, 18.6]].map(([u, v]) => S("electrical", u, v, "extension_lead")),
    ...[[13.65, 6.4], [14.15, 7.8], [13.65, 9.2], [14.15, 10.6]].map(([u, v]) => S("plumbing", u, v, "brass_fittings")),
    ...[[13.65, 15.0], [14.15, 16.8], [13.65, 18.6]].map(([u, v]) => S("rope", u, v, "rope_coil")),
    ...[[17.65, 15.0], [18.15, 16.8], [17.65, 18.6]].map(([u, v]) => ({ ...S("garden", u, v, "rubber_boots"), room: [0.55, 0.62] as [number, number] })),
    // paint, down the right wall, and by the brushes
    ...[12.4, 14.6, 16.6].map((v) => S("paint", 21.65, v, "paint_tin")), S("paint", 18.35, 6.0, "paint_tin"),
    // (RB37) too big for a shelf, so it stands on the floor at the end of its own aisle: six goods had models and prices and no place in the shop they could ever stand
    // (RB38.2) and what a trip is FOR: a prize at the end of an aisle
    { ...S("hand", 0.45, 9.1, "tool_chest"), y: 0, room: [0.8, 0.8] }, { ...S("electrical", 8.1, 13.3, "cable_drum"), y: 0 }, { ...S("plumbing", 14.0, 12.6, "posh_bath"), y: 0 },
    { ...S("power", 8.1, 3.9, "table_saw"), y: 0 }, { ...S("electrical", 8.1, 11.8, "cable_reel"), y: 0 }, { ...S("plumbing", 14.8, 11.35, "plunger"), y: 0 },
    // the TOOL OF THE WEEK, and whatever is in the bargain bin
    { ...S("power", 4.9, 2.9, "power_drill"), y: 0.95 }, { u: 4.1, v: 4.8, item: "hard_hat", y: 0.95 },
    // on the floor at the back of the hall: the heavy stuff
    { ...S("heavy", 5.5, 20.75, "air_compressor"), y: 0, room: [0.8, 1.0] }, { ...S("heavy", 15.4, 20.75, "copper_barrow"), y: 0 }, { u: 9.7, v: 22.6, item: "cement_mixer" },
    { u: 21.5, v: 20.4, item: "timber_offcuts", y: 0.8 }, { u: 21.5, v: 23.0, item: "timber_offcuts", y: 0.8 },
    // the yard: quick to grab, worth little, heavy
    { u: 20.9, v: 27.8, item: "bird_box", y: 0.6 }, { u: 20.9, v: 30.4, item: "timber_offcuts", y: 0.6 }, { u: 20.9, v: 34.6, item: "timber_offcuts", y: 0.6 },
    { u: 5.0, v: 37.6, item: "timber_offcuts", y: 0.6 }, { u: 14.0, v: 37.6, item: "bird_box", y: 0.6 },
    { u: 3.0, v: 34.5, item: "timber_offcuts", y: 1.02 }, { u: 3.4, v: 35.3, item: "door_wedge", y: 1.02 }, { u: 1.4, v: 34.2, item: "bird_box", y: 1.52 },
    { u: 5.1, v: 35.0, item: "wood_glue", y: 0.82 }, { u: 5.6, v: 35.4, item: "door_wedge", y: 0.82 },
    { u: 8.2, v: 26.6, item: "lumber_stack" }, { ...S("garden", 11.2, 26.6, "ride_mower"), y: 0 },
    { u: 7.8, v: 35.3, item: "timber_offcuts", y: 0.95 }, { u: 8.8, v: 35.3, item: "timber_offcuts", y: 0.95 },
  ],
  // THE GOLDEN CEREMONIAL SPANNER, in a trophy cabinet behind the trade counter (you have to go round the counter for it)
  centre: { u: TROPHY.u + TROPHY.w / 2, v: TROPHY.v + TROPHY.d / 2, item: "staff_trophy", y: 1.06, dept: "trophy" }, joke: "FOR 25 YEARS OF TIGHTENING THINGS", jokeY: 3.55, // (above the EMPLOYEE OF THE MONTH board, not across it)
  keeper: { u: 15.6, v: 1.1, face: [-0.35, 1], name: "the trade counter" },
  hand: { u: 4.6, v: 28.6, face: [1, 0.35], name: "the yard hand" },
  // (RB22.5) DOREEN on the till beside him, and MR. GRIMSHAW the manager under his office at the back of aisle 1
  cashier: { u: 14.35, v: 1.15, face: [0.1, 1], name: "the till" },
  manager: { u: 2.1, v: 21.0, face: [0.12, -1], name: "the manager" },
  // (RB22.6) KEV drives the forklift: his post is where its loop starts, but he is wherever it is
  driver: { u: 7, v: 29.2, face: [1, 0], name: "the forklift driver" },
  staff: [{ u: 13.5, v: 0.2, w: 5.0, d: 1.8 }],
  // things to do with E: ring the bell on the trade counter (as often as you like)
  spots: [{ u: 15.4, v: 3.35, kind: "play", what: "bell" }],
  decor: [
    // the yard's lane: hazard paint round the forklift's beat, and a few loose planks left about
    D(5.6, 28.3, 12.8, 0.14, 0.02, 0.008, 0xf2bd2c), D(5.6, 33.96, 12.8, 0.14, 0.02, 0.008, 0xf2bd2c),
    D(5.6, 28.3, 0.14, 5.8, 0.02, 0.008, 0xf2bd2c), D(18.26, 28.3, 0.14, 5.8, 0.02, 0.008, 0xf2bd2c),
    D(12.9, 26.3, 0.22, 2.0, 0.02, 0.05, 0xd9a55c, { ink: true }), D(13.2, 26.5, 0.2, 1.6, 0.07, 0.05, 0xc9955a, { ink: true }),
    D(10.6, 35.4, 1.9, 0.2, 0.02, 0.05, 0xb5733a, { ink: true }), D(19.2, 36.0, 0.2, 1.2, 0.02, 0.05, 0x6f9a6a, { ink: true }),
    // the island's bright front, a mat inside the roller door, and the main aisle's painted arrows
    D(3.56, 2.16, 2.68, 0.05, 0.08, 0.72, 0xe8792a), D(3.56, 3.59, 2.68, 0.05, 0.08, 0.72, 0xe8792a),
    D(9.2, 0.3, 3.6, 1.6, 0.02, 0.012, 0x34323c),
    ...[5.6, 9.4, 15.6, 19.4].map((v) => D(10.75, v, 0.5, 1.1, 0.02, 0.006, 0xf2bd2c)),
  ],
};

/** (RB22.2) the store's PA: one of these every so often, to whoever is inside (the same one for everybody: it's picked by the match clock) */
export const PA = { every: 32, lines: [
  "CLEAN-UP IN AISLE THREE. AGAIN.",
  "WOULD THE OWNER OF A SMALL DOG PLEASE COLLECT IT FROM PLUMBING.",
  "FORKLIFT TRAINING IS CANCELLED. THE FORKLIFT KNOWS WHY.",
  "STAFF: THE COFFEE MACHINE IS A PRIVILEGE, NOT A RIGHT.",
  "TODAY ONLY: EVERYTHING IS FULL PRICE.",
  "A REMINDER THAT THE DISPLAY TOILET IS A DISPLAY.",
  "SECURITY TO THE TROPHY CABINET. NO REASON.",
  "IF YOU CAN HEAR A BELL, PLEASE STOP RINGING IT.",
  "BIG HAMMER WEEK CONTINUES. THE HAMMER REMAINS BIG.",
] };
/** THE FORKLIFT: it trundles round the yard's lane on a fixed loop (plan coordinates), worked out from the match clock
 *  like the traffic: nothing is sent. Get in its way and you are knocked flat. */
export const FORKLIFT = {
  loop: [[7, 29.2], [17, 29.2], [17, 33.1], [7, 33.1]] as [number, number][],
  /** m/s; how long it waits at each corner (s) */
  speed: 2.1, wait: 1.2,
  halfLen: 1.15, halfW: 0.62,
  /** seconds on the floor, how hard it shoves */
  down: 1.6, launch: 5, up: 3.2,
};
/** where the forklift is on its loop at a tick: plan coordinates and the way it faces as a plan direction */
export function forkliftAt(tick: number): { u: number; v: number; du: number; dv: number; moving: boolean } {
  const L = FORKLIFT.loop, legs = L.map((a, i) => { const b = L[(i + 1) % L.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); });
  const times = legs.map((l) => l / FORKLIFT.speed + FORKLIFT.wait), total = times.reduce((a, b) => a + b, 0);
  let t = (tick / 60) % total;
  for (let i = 0; i < L.length; i++) {
    if (t < times[i]) {
      const a = L[i], b = L[(i + 1) % L.length], k = Math.min(1, (t * FORKLIFT.speed) / legs[i]);
      return { u: a[0] + (b[0] - a[0]) * k, v: a[1] + (b[1] - a[1]) * k, du: (b[0] - a[0]) / legs[i], dv: (b[1] - a[1]) / legs[i], moving: k < 1 };
    }
    t -= times[i];
  }
  return { u: L[0][0], v: L[0][1], du: 1, dv: 0, moving: false };
}
/** the same in the world, for a RIVET HARDWARE standing at `s` */
export function forkliftIn(s: PlacedShop, tick: number): { x: number; z: number; yaw: number; moving: boolean } {
  const f = forkliftAt(tick), [x, z] = toWorld(s, f.u, f.v);
  return { x, z, yaw: toYaw(f.du, f.dv, s), moving: f.moving };
}
