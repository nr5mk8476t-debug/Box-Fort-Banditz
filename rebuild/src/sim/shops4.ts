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
import { F, wall, toWorld, toYaw, type Decor, type Fixture, type PlacedShop, type ShopPlan } from "./shops.js";

const D = (u: number, v: number, w: number, d: number, y: number, h: number, color: number, o: Partial<Decor> = {}): Decor => ({ u, v, w, d, y, h, color, ...o });
const pack = (u: number, v: number, w: number, d: number, h: number, style: number): Fixture => ({ kind: "pack", u, v, w, d, h, style });
/** where the hall stops and the yard starts, and the yard's far side */
const Y0 = 22.5, YW = 13;

export const RIVET: ShopPlan = {
  id: "rivet", name: "RIVET HARDWARE", tier: "low", kind: "hardware warehouse and lumber yard", layout: "bay, hall and yard", W: 22, D: 38.6,
  shed: 6.2, paint: 0x2f6b6e, sign: { board: "#1f4fa8", ink: "#f4efe2" },
  cuts: [{ u: 0, v: 0, w: 13.7, d: 10.8 }, { u: 16.5, v: 18.6, w: 5.5, d: 3.9 }, { u: YW, v: Y0, w: 22 - YW, d: 38.6 - Y0 }],
  yards: [{ u: 0, v: Y0, w: YW, d: 38.6 - Y0 }],
  doors: [
    { side: "front", at: 17.85, w: 4.2, kind: "entrance", name: "roller door on the avenue" },
    { side: "left", at: 19.6, w: 2.2, kind: "side", name: "trade door on the ring street" },
    { side: "left", at: 30.6, w: 4.6, kind: "roller", name: "yard gate on the ring street" },
  ],
  fixtures: [
    // ---- the bay: offcuts down the left, the garden wall on the right, the way in clear down the middle
    F("rack", 13.7, 1.6, 1.1, 6.4, 2.4, "OFFCUTS"),
    F("shelf", 21.2, 1.6, 0.8, 7.6, 2.0, "GARDEN"),
    F("crate", 17.3, 6.6, 1.2, 1.2, 0.9, "BARGAIN BIN"),
    // ---- the hall: two long rows of tall shelving, each in two halves with a way across between them
    F("shelf", 2.0, 13.4, 4.2, 0.8, 2.2, "HAND TOOLS"), F("shelf", 7.8, 13.4, 3.7, 0.8, 2.2, "POWER TOOLS"),
    F("shelf", 2.0, 17.0, 4.2, 0.8, 2.2, "FIXINGS"), F("shelf", 7.8, 17.0, 3.7, 0.8, 2.2, "PLUMBING"),
    F("shelf", 0, 11.4, 0.8, 6.4, 2.2, "ROPE AND CHAIN"),
    F("shelf", 11.5, 17.0, 2.4, 0.8, 2.2, "SCREWS"),
    F("shelf", 0.5, 21.6, 4.6, 0.8, 2.2, "PAINT"), F("shelf", 10.4, 21.6, 2.4, 0.8, 2.2, "MORE PAINT"),
    // the island by the way in, and the trade counter facing it
    F("island", 14.0, 12.6, 2.4, 1.4, 0.9, "TOOL OF THE WEEK"),
    F("counter", 17.6, 16.2, 3.4, 0.9, 1.0, "TRADE COUNTER"),
    // the wall between the hall and the yard, with the roller door through it
    wall(0, Y0, 6.4, 0.3), wall(9.6, Y0, YW - 9.6, 0.3),
    // ---- the yard: tall racks under the tin roof along the far side and the end, banded packs on the gravel,
    //      a pallet of cement, the saw bench. The middle is the forklift's.
    { kind: "lumber", u: 11.6, v: 24.4, w: 1.4, d: 5.2, h: 3.4 }, { kind: "lumber", u: 11.6, v: 31.4, w: 1.4, d: 6.0, h: 3.4 },
    { kind: "lumber", u: 1.2, v: 37.3, w: 9.0, d: 1.3, h: 3.4 },
    pack(0.5, 23.2, 3.0, 1.5, 1.5, 0), pack(0.5, 25.2, 3.0, 1.5, 1.0, 1),
    pack(0.5, 33.3, 1.5, 2.6, 1.5, 2), pack(2.5, 33.9, 1.4, 2.0, 1.0, 3),
    pack(4.7, 34.6, 1.2, 1.2, 0.8, 4),
    F("bench", 7.0, 34.8, 2.4, 1.0, 0.9, "CUT TO SIZE (ROUGHLY)"),
  ],
  loot: [
    // the bay
    { u: 14.3, v: 2.8, item: "timber_offcuts", y: 0.8 }, { u: 14.3, v: 6.6, item: "timber_offcuts", y: 0.8 },
    { u: 21.5, v: 3.0, item: "garden_hose", y: 1.0 }, { u: 21.5, v: 7.4, item: "garden_hose", y: 1.0 },
    { u: 17.9, v: 7.2, item: "traffic_cone", y: 0.95 },
    // the hall
    { u: 3.2, v: 13.7, item: "toolbox", y: 1.0 }, { u: 5.4, v: 13.9, item: "toolbox", y: 1.0 },
    { u: 8.6, v: 13.7, item: "power_drill", y: 1.0 }, { u: 10.6, v: 13.9, item: "power_drill", y: 1.0 },
    { u: 3.4, v: 17.3, item: "box_of_hinges", y: 1.0 }, { u: 5.2, v: 17.5, item: "box_of_hinges", y: 1.0 },
    { u: 1.6, v: 21.9, item: "paint_tin", y: 1.0 }, { u: 3.6, v: 21.9, item: "paint_tin", y: 1.0 }, { u: 11.4, v: 21.9, item: "paint_tin", y: 1.0 },
    { u: 15.2, v: 13.3, item: "power_drill", y: 0.95 }, { u: 12.8, v: 17.3, item: "box_of_hinges", y: 1.0 },
    // the yard: quick to grab, worth little, heavy
    { u: 11.9, v: 25.6, item: "timber_plank", y: 0.6 }, { u: 11.9, v: 28.2, item: "timber_plank", y: 0.6 },
    { u: 11.9, v: 33.0, item: "timber_plank", y: 0.6 }, { u: 4.0, v: 37.6, item: "timber_plank", y: 0.6 },
    { u: 3.0, v: 34.5, item: "fence_post", y: 1.02 }, { u: 3.4, v: 35.3, item: "fence_post", y: 1.02 }, { u: 1.4, v: 34.2, item: "fence_post", y: 1.52 },
    { u: 5.1, v: 35.0, item: "cement_bag", y: 0.82 }, { u: 5.6, v: 35.4, item: "cement_bag", y: 0.82 },
    { u: 10.4, v: 23.7, item: "wooden_pallet" },
    { u: 7.8, v: 35.3, item: "timber_offcuts", y: 0.95 }, { u: 8.8, v: 35.3, item: "timber_offcuts", y: 0.95 },
  ],
  centre: { u: 14.4, v: 20.4, item: "cement_mixer" }, joke: "MIX IT TILL YOU MAKE IT",
  keeper: { u: 19.3, v: 17.85, face: [-1, -0.6], name: "the trade counter" },
  hand: { u: 2.2, v: 27.5, face: [1, 0.45], name: "the yard hand" },
  staff: [{ u: 16.5, v: 17.1, w: 5.5, d: 1.5 }],
  decor: [
    // the yard's lane: hazard paint round the forklift's beat, and a few loose planks left about
    D(4.3, 25.4, 6.6, 0.14, 0.02, 0.008, 0xf2bd2c), D(4.3, 33.76, 6.6, 0.14, 0.02, 0.008, 0xf2bd2c),
    D(4.3, 25.4, 0.14, 8.5, 0.02, 0.008, 0xf2bd2c), D(10.76, 25.4, 0.14, 8.5, 0.02, 0.008, 0xf2bd2c),
    D(6.6, 23.4, 0.22, 2.4, 0.02, 0.05, 0xd9a55c, { ink: true }), D(6.9, 23.7, 0.2, 1.8, 0.07, 0.05, 0xc9955a, { ink: true }),
    D(9.6, 34.2, 1.9, 0.2, 0.02, 0.05, 0xb5733a, { ink: true }), D(1.0, 31.6, 0.2, 1.6, 0.02, 0.05, 0x6f9a6a, { ink: true }),
    // the island's bright front, and a mat inside the roller door
    D(13.96, 12.56, 2.48, 0.05, 0.08, 0.72, 0xe8792a), D(13.96, 13.99, 2.48, 0.05, 0.08, 0.72, 0xe8792a),
    D(16.2, 0.3, 3.3, 1.6, 0.02, 0.012, 0x34323c),
  ],
};

/** THE FORKLIFT: it trundles round the yard's lane on a fixed loop (plan coordinates), worked out from the match clock
 *  like the traffic: nothing is sent. Get in its way and you are knocked flat. */
export const FORKLIFT = {
  loop: [[5.3, 26.4], [9.8, 26.4], [9.8, 32.8], [5.3, 32.8]] as [number, number][],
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
