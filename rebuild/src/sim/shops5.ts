// BOLT FROM THE BLUE (RB19): the MECHANIC'S. Blake: "work on a mechanics shop... full detail full thought into this...
// clutter, cool cars on hoists, tool boxes, grime", and his photos (docs/rebuild/refs/mechanic/). His answers: BOLT
// becomes the mechanic's (mid district); a parts shop with a three-bay garage on the side; every hoist has a button
// that DROPS the car on whoever is under it; the prize is the engine on the pallet; wheels come off the cars; the big
// tool chest can be pushed out; small stuff everywhere.
//
//   THE PARTS SHOP   front left: the counter, shelves of oils and plugs, the keeper.
//   THE STORE        behind it: parts bins, the office desk, a staff door to the back lane.
//   THE WORKSHOP     three bays, each behind its own roller door on the street, each with a two-post hoist and a car
//                    on it. The bench and the bins along the back, tyres down the right wall, drums, stacks, chests.
// Drawn as every plan is: `u` to your right as you walk in from the street, `v` into the shop.
import { F, wall, toWorld, toYaw, type Decor, type Fixture, type PlacedShop, type ShopPlan } from "./shops.js";

const D = (u: number, v: number, w: number, d: number, y: number, h: number, color: number, o: Partial<Decor> = {}): Decor => ({ u, v, w, d, y, h, color, ...o });
const K = (kind: Fixture["kind"], u: number, v: number, w: number, d: number, h: number, style = 0): Fixture => ({ kind, u, v, w, d, h, style });
/** the bays' centre lines, and where along the bay a car sits on its hoist */
export const BAYS = [11.9, 18.2, 24.5], BAY_V = 6.8;
/** a car on a hoist (metres): half its width and length, where its wheels are from its middle */
export const HOIST_CAR = { halfW: 0.98, halfLen: 2.15, wheelU: 0.94, wheelV: 1.38 };
/** the roller tool chest you can push: between bays 2 and 3, its handle toward the street */
const CHEST = { u: 21.35, v: 4.6, face: [0, 1] as [number, number] };
const post = (u: number): Fixture[] => [K("hoist", u - 1.72, BAY_V - 0.2, 0.34, 0.4, 4.25), K("hoist", u + 1.38, BAY_V - 0.2, 0.34, 0.4, 4.25)];
const wheels = (k: number, skip = -1) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].filter((_, i) => i !== skip).map(([a, b]) => ({ u: BAYS[k] + a * HOIST_CAR.wheelU, v: BAY_V + b * HOIST_CAR.wheelV, item: "alloy_wheel", hoist: k }));
const stain = (u: number, v: number, r: number, i: number) => D(u - r, v - r * 0.7, r * 2, r * 1.4, 0.02, 0.006, [0x4a4c52, 0x3e4046, 0x55524c][i % 3]);

export const BOLT: ShopPlan = {
  id: "bolt", name: "BOLT FROM THE BLUE", tier: "mid", kind: "mechanic's garage and parts shop", layout: "parts shop and three bays", W: 28, D: 16,
  shed: 5.6, paint: 0x1f3a6e, sign: { board: "#ffd23c", ink: "#16284d" },
  doors: [
    { side: "front", at: 3.4, w: 2.0, kind: "entrance", name: "parts shop door" },
    { side: "front", at: BAYS[0], w: 3.8, kind: "roller", name: "bay 1 roller door" },
    { side: "front", at: BAYS[1], w: 3.8, kind: "roller", name: "bay 2 roller door" },
    { side: "front", at: BAYS[2], w: 3.8, kind: "roller", name: "bay 3 roller door" },
    { side: "back", at: 26.6, w: 1.8, kind: "loading", name: "back door to the lane" },
    { side: "back", at: 4.0, w: 1.5, kind: "staff", name: "store's back door" },
  ],
  chest: CHEST,
  hoists: [
    { u: BAYS[0], v: BAY_V, up: true, colour: 0xc8261e, face: 1 },
    { u: BAYS[1], v: BAY_V, up: true, colour: 0x1c2f6b, face: -1 },
    { u: BAYS[2], v: BAY_V, up: false, colour: 0x1d1d24, face: 1 },
  ],
  fixtures: [
    // ---- the parts shop: its side wall (a doorway through to the workshop) and its back wall (a doorway to the store)
    wall(8.0, 0, 0.25, 3.0), wall(8.0, 5.4, 0.25, 3.45),
    wall(0, 8.6, 2.4, 0.25), wall(4.2, 8.6, 4.05, 0.25),
    F("counter", 0.9, 4.7, 4.6, 0.9, 1.0, "PARTS"),
    F("shelf", 0, 0.9, 0.8, 3.2, 2.0, "OILS"), F("shelf", 7.2, 0.5, 0.8, 2.3, 2.0, "PLUGS"),
    F("shelf", 6.0, 7.7, 2.0, 0.8, 2.0, "FILTERS"),
    // ---- the store and office behind it: its wall to the workshop, with a wide way through
    wall(8.0, 8.85, 0.25, 1.95), wall(8.0, 13.4, 0.25, 2.6),
    F("shelf", 0, 9.4, 0.8, 4.4, 2.0, "PARTS BINS"),
    F("table", 5.2, 14.6, 2.4, 1.0, 0.8, "THE OFFICE"),
    // ---- the workshop: a two-post hoist in each bay
    ...post(BAYS[0]), ...post(BAYS[1]), ...post(BAYS[2]),
    // along the back wall: the long bench, then tall shelving of bins
    F("bench", 9.2, 15.1, 6.0, 0.9, 0.95, "BENCH"),
    F("shelf", 16.2, 15.2, 5.0, 0.8, 2.2, "BINS"),
    // down the right wall: the tyre rack
    K("tyrerack", 27.1, 9.4, 0.9, 4.6, 2.4),
    // on the floor: tyre stacks, oil drums, a tool chest against a pier, a second by the bench
    K("tyres", 8.5, 9.4, 0.8, 0.8, 1.25), K("tyres", 8.5, 0.5, 0.8, 0.8, 0.95, 1), K("tyres", 21.0, 0.4, 0.8, 0.8, 1.5),
    K("tyres", 26.9, 0.5, 0.8, 0.8, 0.7, 1),
    K("drum", 21.5, 11.3, 0.62, 0.62, 0.92, 0), K("drum", 22.2, 11.5, 0.62, 0.62, 0.92, 1), K("drum", 21.8, 12.1, 0.62, 0.62, 0.92, 2),
    K("chest", 14.3, 0.15, 1.5, 0.62, 1.05), K("chest", 22.6, 15.25, 1.6, 0.62, 1.4, 1),
    // (RB19.1) big things in corners: the compressor, a stack of bumpers, exhausts leaning on the wall
    K("prop", 8.3, 6.0, 0.7, 1.4, 1.0, 0), K("prop", 21.3, 15.3, 1.2, 0.6, 0.9, 1), K("prop", 27.6, 2.2, 0.4, 1.6, 2.0, 2),
  ],
  loot: [
    // the parts shop
    { u: 7.5, v: 1.0, item: "spark_plugs", y: 1.0 }, { u: 7.5, v: 2.2, item: "spark_plugs", y: 1.0 },
    { u: 0.4, v: 1.6, item: "motor_oil", y: 1.0 }, { u: 0.4, v: 3.2, item: "motor_oil", y: 1.0 },
    { u: 2.0, v: 5.1, item: "car_battery", y: 1.06 }, { u: 4.6, v: 5.1, item: "number_plate", y: 1.06 },
    { u: 6.8, v: 8.0, item: "spark_plugs", y: 1.0 },
    // the store
    { u: 0.4, v: 10.2, item: "wiring_loom", y: 1.0 }, { u: 0.4, v: 12.6, item: "controller", y: 1.0 },
    { u: 6.2, v: 15.0, item: "number_plate", optional: true, y: 0.85 },
    // the cars: a wheel at each corner (the black one is already a wheel down: it lies by the hoist)
    ...wheels(0), ...wheels(1), ...wheels(2, 1),
    { u: 26.6, v: 4.6, item: "alloy_wheel" },
    // the workshop's clutter
    { u: 10.4, v: 15.5, item: "spanner_set", y: 1.0 }, { u: 12.6, v: 15.5, item: "spanner_set", y: 1.0 }, { u: 14.4, v: 15.5, item: "car_battery", y: 1.0 },
    { u: 17.4, v: 15.5, item: "spark_plugs", y: 1.0 }, { u: 19.8, v: 15.5, item: "motor_oil", y: 1.0 },
    { u: 27.4, v: 10.4, item: "car_tyre", y: 0.55 }, { u: 27.4, v: 12.0, item: "car_tyre", y: 0.55 }, { u: 27.4, v: 13.4, item: "car_tyre", y: 0.55 },
    { u: 20.6, v: 11.4, item: "jerry_can" }, { u: 20.8, v: 12.4, item: "jerry_can" },
    { u: 23.4, v: 12.2, item: "oil_barrel" },
    { u: 9.2, v: 12.2, item: "car_bonnet" }, { u: 16.6, v: 13.6, item: "body_panel" },
    { u: 25.4, v: 13.6, item: "mid_life_crisis" },
    // on the big roller chest (push it out and they come too)
    { u: CHEST.u, v: CHEST.v, item: "impact_wrench", chest: true }, { u: CHEST.u, v: CHEST.v, item: "impact_wrench", chest: true }, { u: CHEST.u, v: CHEST.v, item: "toolbox", chest: true },
  ],
  centre: { u: 14.9, v: 11.6, item: "crated_engine" }, joke: "ONE CAREFUL OWNER",
  keeper: { u: 3.0, v: 6.5, face: [0.25, -1], name: "the parts counter" },
  hand: { u: BAYS[0], v: 7.5, face: [0.5, 1], name: "the mechanic" }, handChases: true, // (under the red car: the button is right there)
  staff: [{ u: 0.3, v: 5.6, w: 7.4, d: 2.9 }],
  decor: [
    // the bays: a yellow box painted round each hoist, hazard stripes inside each roller door
    ...BAYS.flatMap((u) => [D(u - 2.3, 3.9, 4.6, 0.12, 0.02, 0.008, 0xf2bd2c), D(u - 2.3, 9.7, 4.6, 0.12, 0.02, 0.008, 0xf2bd2c), D(u - 2.3, 3.9, 0.12, 5.9, 0.02, 0.008, 0xf2bd2c), D(u + 2.18, 3.9, 0.12, 5.9, 0.02, 0.008, 0xf2bd2c),
      ...[0, 1, 2, 3, 4].map((k) => D(u - 1.7 + k * 0.76, 0.1, 0.38, 0.5, 0.02, 0.008, k % 2 ? 0x1b1420 : 0xf2bd2c))]),
    // grime: old oil, tyre marks and a puddle or two (flat, darker than the floor)
    stain(11.6, 6.4, 0.9, 0), stain(12.3, 8.0, 0.5, 1), stain(18.5, 7.2, 1.1, 1), stain(17.7, 5.4, 0.45, 2), stain(24.3, 6.9, 1.0, 0), stain(25.0, 8.6, 0.4, 2),
    stain(21.9, 11.8, 1.2, 1), stain(15.2, 12.0, 0.8, 2), stain(10.2, 13.2, 0.6, 0), stain(20.0, 3.0, 0.7, 2), stain(13.9, 3.2, 0.5, 1), stain(26.4, 12.6, 0.7, 0),
    D(15.4, 2.0, 0.16, 3.2, 0.021, 0.004, 0x2e3036), D(15.9, 2.2, 0.16, 2.8, 0.021, 0.004, 0x2e3036), D(21.6, 2.4, 0.16, 3.0, 0.021, 0.004, 0x2e3036),
    // the parts shop's own floor: chequered lino, and a mat at the door
    ...Array.from({ length: 32 }, (_, i) => D(0.2 + (i % 8) * 0.96, 0.2 + Math.floor(i / 8) * 2.1 + (i % 2) * 1.05, 0.96, 1.05, 0.02, 0.006, 0x16284d)),
    D(2.5, 0.2, 1.8, 1.0, 0.03, 0.012, 0x34323c),
    // loose bits on the floor: a drip tray, a red bucket's shadow of a job, a milk crate, a jack
    D(11.2, 6.2, 0.9, 0.6, 0.02, 0.07, 0x2a2c30, { ink: true }), D(17.6, 9.9, 0.42, 0.42, 0.02, 0.34, 0x2a2a34, { ink: true }),
    D(24.9, 9.9, 1.1, 0.34, 0.02, 0.16, 0xd0342c, { ink: true }), D(25.5, 9.94, 0.9, 0.06, 0.18, 0.06, 0x8a8f98, { ink: true }),
    D(13.9, 9.9, 0.4, 0.4, 0.02, 0.36, 0xd0342c, { ink: true }), D(9.3, 3.0, 0.5, 0.36, 0.02, 0.3, 0xd0342c, { ink: true }),
  ],
};

/** THE HOISTS. A press of a hoist's button sends its car the other way: down in a blink, up slowly. Where a car is
 *  comes from the tick it was pressed on, so every machine agrees. Under one as it comes down = flattened. */
export const HOIST = {
  /** how high a raised car's wheels hang (m): out of reach, and you can run underneath */
  top: 2.7,
  /** seconds to come down, and to go back up */
  drop: 0.55, rise: 2.6,
  /** (Blake: "a quick buzzer and then it drops") seconds the buzzer sounds before a car starts down */
  warn: 0.45,
  /** how far a car settles when its last wheel is taken (m): it sits on its brake discs */
  sag: 0.2,
  /** below this a car is in your way (solid), and this is where it catches anyone still under it */
  low: 1.45,
  /** how near the button you must stand (m), and where it is from the hoist's middle (the right-hand post, street side) */
  reach: 1.5, button: [1.55, -0.55] as [number, number],
  /** seconds on the floor, and how hard you're spat out sideways */
  down: 2.0, shove: 4.5,
};
export interface HoistState { up: boolean; at: number }
/** how high a hoist's car is at a tick */
export function hoistY(h: HoistState, tick: number): number {
  const t = (tick - h.at) / 60;
  return h.up ? Math.min(HOIST.top, Math.max(0, t / HOIST.rise) * HOIST.top) : Math.max(0, HOIST.top * (1 - Math.max(0, t - HOIST.warn) / HOIST.drop));
}
/** has it finished moving? (a button does nothing until it has) */
export const hoistSettled = (h: HoistState, tick: number): boolean => (tick - h.at) / 60 >= (h.up ? HOIST.rise : HOIST.drop + HOIST.warn);

/** A hoist as it stands in the world: its car's middle and heading, its button, and the three discs that stand for the car when it is down. */
export interface HoistAt { shop: number; n: number; x: number; z: number; yaw: number; bx: number; bz: number; colour: number; up0: boolean; discs: { x: number; z: number; r: number }[] }
/** every hoist on the map, in order (the order is its number everywhere: the host, the wire, each player's machine) */
export function hoistsIn(placed: PlacedShop[]): HoistAt[] {
  const out: HoistAt[] = [];
  placed.forEach((s, shop) => (s.plan.hoists ?? []).forEach((h, n) => {
    const [x, z] = toWorld(s, h.u, h.v), [bx, bz] = toWorld(s, h.u + HOIST.button[0], h.v + HOIST.button[1]);
    out.push({ shop, n, x, z, yaw: toYaw(0, h.face, s), bx, bz, colour: h.colour, up0: h.up,
      discs: [-1.3, 0, 1.3].map((o) => { const [dx, dz] = toWorld(s, h.u, h.v + o); return { x: dx, z: dz, r: 1.0 }; }) });
  }));
  return out;
}
