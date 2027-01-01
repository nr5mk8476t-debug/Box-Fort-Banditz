// The shops, as DATA (RB2, Blake's brief: docs/rebuild/shops-plan.md). A plan is drawn as you see it walking in from
// the street: `u` runs to your RIGHT, `v` runs INTO the shop, both in metres from the inside of the front-left corner.
// One plan gives the collision, the grey-box drawing, the loot spots, the keeper's post and everything the layout
// checks measure (rebuild/test/shops.test.ts). No engine imports.
export type Side = "front" | "back" | "left" | "right";
export interface Door { side: Side; at: number; w: number; kind: "entrance" | "side" | "staff" | "loading" | "roller"; name: string }
/** a box on the floor: u,v = its near-left corner; w along u, d along v, h tall */
export interface Fixture { u: number; v: number; w: number; d: number; h: number; kind: FixtureKind; label?: string; /** (RB12) how high its base is: an upper floor's slab, walls and furniture. 0 if left out. */ y?: number; /** solid but not drawn (glass, a rail) */ unseen?: boolean; /** (RB18) its own colour, instead of its kind's */ color?: number; /** (RB18) how it is dressed: a timber pack's wood (0 pine, 1 hardwood, 2 treated, 3 round posts, 4 cement bags) */ style?: number }
export type FixtureKind = "wall" | "shelf" | "counter" | "bench" | "island" | "rack" | "case" | "machine" | "table" | "seat" | "crate" | "cabinet" | "bars" | "step"
  // (RB18) a chain-link fence (solid, seen through); a tall yard rack of timber; a banded pack of timber on the ground
  | "fence" | "lumber" | "pack"
  // (RB19, the mechanic's) a hoist's post; a stack of tyres; an oil drum; a roller tool chest. All drawn by the dressing.
  | "hoist" | "tyres" | "drum" | "chest" | "tyrerack"
  // (RB19.1) a big thing standing on the floor, drawn by the dressing by its `style` (a compressor, a stack of bumpers...)
  | "prop"
  // (RB20, the music shop) an instrument standing on the floor, drawn by the dressing by its `style` (sim/shops6.ts INST)
  | "inst";
export interface LootSpot { /** (RB38.2) how much room there is for whatever stands here (across, deep; m), where that's more than `item` takes */ room?: [number, number]; /** (RB22.3b) a SLOT of this department (sim/stockroll.ts): what stands here is rolled when the match starts and at each restock; `item` is then only what the layout checks measure with */ dept?: string; u: number; v: number; item: string; /** a short dead end is allowed for this one */ optional?: boolean; /** (RB19) it starts on the shop's roller tool chest */ chest?: boolean; /** (RB19) it is on the car on this hoist (a wheel): it rides up and down with it */ hoist?: number; /** how high it sits (on a shelf or counter) */ y?: number }
export interface Post { u: number; v: number; /** which way they face, as a direction in the plan: [du, dv] */ face: [number, number]; name: string }
export interface ShopPlan {
  id: string; name: string; tier: "low" | "mid" | "high"; kind: string; layout: string;
  /** inside size: W along the street, D deep */
  W: number; D: number;
  doors: Door[];
  fixtures: Fixture[];
  loot: LootSpot[];
  /** the centrepiece (also a loot spot) */
  centre: LootSpot; joke: string;
  /** how high the joke's board hangs (m), where the usual 2.55 would cover something on the wall behind it */
  jokeY?: number;
  /** (RB39.2) the shop's own dressing writes its joke somewhere of its own, not on the yellow board over the middle of the room */ jokeOwn?: true;
  keeper: Post; guard?: Post;
  /** (RB39) somebody who works UPSTAIRS and stays there: they see that floor, and down over a rail, and ring the police (`y`: their floor's height) */
  aloft?: Post & { y: number };
  /** (RB39) a corner shop: its front-left corner stands on the street corner (its first two doors meet there, with a post between them) */
  corner?: boolean;
  /** (RB22.5) someone on the till who DUCKS when there's trouble, and a manager who comes after you with a handsaw */
  cashier?: Post; manager?: Post;
  /** (RB22.6) the forklift's driver: he rides it round the yard until somebody knocks him off */
  driver?: Post;
  /** (RB18) a second keeper who works the YARD: they watch and chase out there, the keeper indoors */
  hand?: Post;
  /** (RB19.1, Blake: "the mechanic should chase you") the hand comes after a thief himself, whatever the shop's class does besides */
  handChases?: boolean;
  /** (RB18) a shop that isn't one box. `cuts`: pieces of the W x D rectangle that are NOT the shop's (a neighbour stands
   *  there). `yards`: pieces that are open to the sky (gravel, a fence round them instead of a wall). `shed`: the
   *  roof's height when the building is one tall hall, not a ceiling with a floor of flats over it. `paint`: wall colour. */
  cuts?: Rect[]; yards?: Rect[]; shed?: number; paint?: number;
  /** (RB19) car hoists: where each stands (its middle), whether its car starts up, the car's colour, and which way the car points (1 = nose to the back of the shop) */
  /** (RB19) a roller tool chest you can push out like a trolley: where it starts, and which way its handle end points (a plan direction) */
  chest?: { u: number; v: number; face: [number, number] };
  /** (RB20) a shed's floor colour, if it isn't bare concrete */
  ground?: number;
  /** (RB21) the floor is timber boards (drawn in `ground`'s colour) */
  boards?: boolean;
  /** (RB21) display windows in the FRONT wall: open to the eye (you see the stock from the street), still solid */
  windows?: { at: number; w: number; sill: number; head: number; /** (RB38) in the LEFT wall instead (a corner shop): `at` runs into the shop */ side?: "left" }[];
  /** (RB20) things you can USE with E: play an instrument (`what`), turn the big amp up (it blasts along `face`), flick the lights */
  spots?: { u: number; v: number; y?: number; kind: "amp" | "lights" | "play" | "hatch"; what?: string; face?: [number, number] }[];
  hoists?: { u: number; v: number; up: boolean; colour: number; face: number }[];
  /** staff-only floor (painted differently) */
  staff: { u: number; v: number; w: number; d: number }[];
  /** (RB11) things drawn that are never solid: painted floors (a bowling lane, a runway carpet), neon, wall art. A box
   *  from height `y`, `h` tall; `ink` gives it an outline; `glow` lights it at night. */
  decor?: Decor[];
  /** (RB39) how deep the front room is, where a small shop has a room behind it; and where the way through is (from, to; along u) */
  front?: { d: number; way: [number, number] };
  /** (RB38) a small business: one room under somebody else's flats, one door (shops7.ts); and one with nobody minding it */
  nook?: boolean; unmanned?: boolean; /** (RB43) a covered passage: a street at both ends, and nothing in the way from one to the other */ through?: boolean;
  /** (RB38) how a small shop minds its stock, if not the way its class does: `camera` = whoever is on the till rings the police about anything the camera sees go, looking or not (one star); `bell` = they never leave the counter, but the bell under it brings the nearest policeman on his beat to have a look (no star) */
  minds?: "camera" | "bell";
  /** (RB12) the name board's own colours, and a plain civic front: no awning or window display */
  sign?: { board: string; ink: string }; civic?: boolean;
  /** (RB12 stage 3) an upper floor you can walk on: how high its floor is, the rooms' outline (plan rectangles) for the
   *  roof over them, and the stairwell's hole in the ground floor's ceiling */
  upper?: { y: number; top: number; rooms: { u: number; v: number; w: number; d: number }[]; well: { u: number; v: number; w: number; d: number } };
}
export interface Rect { u: number; v: number; w: number; d: number }
export interface Decor { u: number; v: number; w: number; d: number; y: number; h: number; color: number; glow?: boolean; ink?: boolean }
export const WALL_T = 0.3, WALL_H = 3.2;

export const F = (kind: FixtureKind, u: number, v: number, w: number, d: number, h: number, label?: string): Fixture => ({ kind, u, v, w, d, h, label });
export const wall = (u: number, v: number, w: number, d: number, h = WALL_H) => F("wall", u, v, w, d, h);

export const SCREW_LOOSE: ShopPlan = {
  id: "screwloose", name: "SCREW LOOSE HARDWARE", tier: "low", kind: "hardware", layout: "U-shaped route", W: 16, D: 14,
  doors: [
    { side: "front", at: 12.2, w: 2.0, kind: "entrance", name: "entrance" },
    { side: "back", at: 13.8, w: 2.2, kind: "loading", name: "stockroom door to the loading yard" },
  ],
  fixtures: [
    F("rack", 0, 2, 1.2, 7, 2.4, "TIMBER"),
    F("shelf", 4.6, 2.4, 0.8, 2.6, 2.0, "FIXINGS"), F("shelf", 4.6, 7.0, 0.8, 2.2, 2.0, "PAINT"),
    F("shelf", 8.6, 2.4, 0.8, 2.6, 2.0, "TOOLS"), F("shelf", 8.6, 7.0, 0.8, 2.2, 2.0, "HINGES"),
    F("shelf", 15.2, 3.2, 0.8, 5.6, 2.0, "HOSES"),
    F("crate", 12.4, 6.2, 1.2, 1.2, 0.9, "BARGAIN BIN"),
    F("counter", 3.2, 10.0, 7.6, 0.9, 1.0, "TOOL COUNTER"),
    // the stockroom (rear right): its front wall with a doorway, and its side wall with an opening to behind the counter
    wall(11.4, 10.2, 0.6, 0.2), wall(14.0, 10.2, 2.0, 0.2),
    wall(11.4, 10.4, 0.2, 0.9), wall(11.4, 12.7, 0.2, 1.3),
    F("shelf", 15.2, 10.6, 0.8, 2.0, 2.0, "STOCK"),
  ],
  loot: [
    { u: 0.8, v: 3.2, item: "timber_offcuts", y: 0.8 }, { u: 0.8, v: 6.6, item: "timber_offcuts", y: 0.8 },
    { u: 5.0, v: 3.6, item: "toolbox", y: 1.0 }, { u: 8.9, v: 8.0, item: "box_of_hinges", y: 1.0 },
    { u: 15.5, v: 5.0, item: "garden_hose", y: 1.0 },
    { u: 5.2, v: 10.3, item: "power_drill", y: 1.05 }, { u: 9.0, v: 10.3, item: "power_drill", y: 1.05 },
    { u: 15.5, v: 11.6, item: "traffic_cone", optional: true, y: 1.0 },
  ],
  centre: { u: 2.6, v: 9.0, item: "handy_little_ladder" }, joke: "HANDY LITTLE LADDER",
  keeper: { u: 7.0, v: 11.6, face: [0, -1], name: "the shopkeeper" },
  staff: [{ u: 0, v: 10.9, w: 11.4, d: 3.1 }, { u: 11.6, v: 10.4, w: 4.4, d: 3.6 }],
};

export const PLUG_PRAY: ShopPlan = {
  id: "plugpray", name: "PLUG & PRAY REPAIRS", tier: "low", kind: "electronics repair", layout: "dog-leg", W: 12, D: 16,
  doors: [
    { side: "front", at: 3.2, w: 1.8, kind: "entrance", name: "entrance" },
    { side: "right", at: 6.9, w: 1.9, kind: "side", name: "workshop door to the alley" },
  ],
  fixtures: [
    F("table", 0, 1.0, 1.0, 4.0, 0.9, "BARGAINS"),
    // the L-shaped service counter: screens the workshop, leaving a 1.8 m way through beside the cage wall
    F("counter", 0, 6.0, 4.3, 0.9, 1.0, "REPAIRS"), F("counter", 4.3, 4.2, 0.9, 2.7, 1.0),
    // the parts cage (front right, a short dead end): entered from the workshop side
    wall(7.0, 0, 0.2, 5.5), wall(7.2, 5.3, 1.6, 0.2), wall(10.2, 5.3, 1.8, 0.2),
    F("shelf", 11.2, 0.4, 0.8, 4.4, 2.0, "PARTS"),
    // the workshop
    F("bench", 0, 8.2, 1.0, 6.0, 0.9, "BENCH"),
    F("table", 4.5, 10.0, 3.0, 2.5, 0.9, "WORKTABLE"),
    F("bench", 3.0, 15.0, 6.0, 1.0, 0.9, "BENCH"),
    F("shelf", 11.0, 8.2, 1.0, 5.8, 2.0, "BROKEN"),
  ],
  loot: [
    { u: 0.6, v: 2.0, item: "radio", y: 0.95 }, { u: 0.6, v: 4.0, item: "keyboard", y: 0.95 },
    { u: 5.9, v: 4.6, item: "toaster" },
    { u: 2.8, v: 6.3, item: "cable_coil", y: 1.05 },
    { u: 5.2, v: 10.4, item: "circuit_board", y: 0.95 }, { u: 6.8, v: 12.1, item: "circuit_board", y: 0.95 },
    { u: 11.4, v: 11.0, item: "crt_tv", y: 1.0 },
    { u: 11.5, v: 2.4, item: "brick_phone", optional: true, y: 1.0 },
  ],
  centre: { u: 5.8, v: 1.4, item: "smart_home_system" }, joke: "SMART HOME SYSTEM",
  keeper: { u: 2.4, v: 7.6, face: [0.25, -1], name: "the repair man" },
  staff: [{ u: 0, v: 6.9, w: 12, d: 9.1 }, { u: 7.2, v: 0, w: 4.8, d: 5.3 }],
};

export const SPIN_SIN: ShopPlan = {
  id: "spinsin", name: "SPIN & SIN LAUNDRETTE", tier: "mid", kind: "laundrette and repairs", layout: "front-to-back loop", W: 16, D: 18,
  doors: [
    { side: "front", at: 8.0, w: 2.2, kind: "entrance", name: "entrance" },
    { side: "back", at: 12.0, w: 1.9, kind: "staff", name: "service door to the alley" },
  ],
  fixtures: [
    F("seat", 1.0, 0.9, 3.4, 0.7, 0.5, "WAIT HERE"),
    F("machine", 15.2, 1.0, 0.8, 2.2, 1.8, "CHANGE"),
    F("island", 6.0, 5.2, 4.0, 5.8, 1.0, "WASHERS"),
    F("machine", 0, 3.6, 1.0, 8.0, 2.0, "DRYERS"),
    F("table", 15.0, 5.2, 1.0, 5.0, 0.9, "FOLDING"),
    // the back wall of the public room: a staff door on the left, the service hatch in the middle, a corridor on the right
    wall(0, 13.0, 1.0, 0.2), wall(2.4, 13.0, 3.6, 0.2), F("counter", 6.0, 12.9, 4.0, 0.5, 1.1, "SERVICE HATCH"), wall(10.0, 13.0, 3.5, 0.2),
    F("bench", 2.0, 17.0, 7.0, 1.0, 0.9, "REPAIRS"),
    F("crate", 14.4, 15.8, 1.4, 1.4, 0.4, "PALLETS"),
  ],
  loot: [
    { u: 14.95, v: 2.1, item: "door_seal", y: 0.9 },
    { u: 8.8, v: 13.1, item: "control_board", y: 1.15 },
    { u: 4.0, v: 17.4, item: "drive_belt", y: 0.95 }, { u: 7.2, v: 17.4, item: "drive_belt", y: 0.95 },
    { u: 11.2, v: 15.2, item: "washer_motor" },
    { u: 2.6, v: 14.6, item: "washer_drum" },
    { u: 15.1, v: 16.5, item: "pallet", y: 0.4 },
  ],
  centre: { u: 4.2, v: 3.2, item: "perfectly_balanced" }, joke: "PERFECTLY BALANCED",
  keeper: { u: 8.0, v: 14.1, face: [0, -1], name: "the attendant" },
  staff: [{ u: 0, v: 13.2, w: 16, d: 4.8 }],
};

export const TICKED_OFF: ShopPlan = {
  id: "tickedoff", name: "TICKED OFF", tier: "high", kind: "luxury watches", layout: "showroom and secure workshop", W: 14, D: 18,
  doors: [
    { side: "front", at: 7.0, w: 1.8, kind: "entrance", name: "controlled entrance" },
    { side: "back", at: 3.0, w: 1.3, kind: "staff", name: "alarmed staff exit to the service alley" },
  ],
  fixtures: [
    F("case", 0, 3.0, 0.6, 8.0, 2.0, "WALL CASE"), F("case", 13.4, 3.0, 0.6, 8.0, 2.0, "WALL CASE"),
    F("island", 2.4, 4.0, 2.0, 2.4, 1.1, "WATCHES"), F("island", 9.6, 4.0, 2.0, 2.4, 1.1, "WATCHES"), F("island", 6.0, 7.6, 2.0, 2.4, 1.1, "WATCHES"),
    F("counter", 3.0, 12.0, 8.0, 0.9, 1.0, "CONSULTATIONS"),
    // behind the counter: the watchmaker's workshop (left) and the secure stockroom (right, one door, from the workshop)
    wall(0, 14.2, 1.3, 0.2), wall(2.6, 14.2, 11.4, 0.2),
    wall(8.0, 14.4, 0.2, 0.9), wall(8.0, 16.6, 0.2, 1.4),
    F("bench", 4.2, 17.0, 3.4, 1.0, 0.9, "WATCHMAKER"),
    F("shelf", 13.2, 14.8, 0.8, 2.8, 2.0, "STOCK"),
  ],
  loot: [
    { u: 3.4, v: 4.4, item: "rolecks_watch", y: 1.15 }, { u: 3.4, v: 6.0, item: "rolecks_watch", y: 1.15 },
    { u: 10.6, v: 4.4, item: "rolecks_watch", y: 1.15 }, { u: 7.0, v: 8.0, item: "pocket_watch", y: 1.15 },
    { u: 5.0, v: 12.3, item: "watch_winder", y: 1.05 },
    { u: 0.3, v: 9.0, item: "presentation_box", y: 1.0 },
    { u: 5.6, v: 17.4, item: "watch_winder", y: 0.95 },
    { u: 13.5, v: 16.2, item: "grandfather_clock", optional: true, y: 1.0 },
  ],
  centre: { u: 7.0, v: 11.2, item: "time_is_money" }, joke: "TIME IS MONEY. NO REFUNDS.",
  keeper: { u: 7.0, v: 13.5, face: [0, -1], name: "the consultant" },
  guard: { u: 10.8, v: 1.6, face: [-1, 0.25], name: "the guard" },
  staff: [{ u: 0, v: 12.9, w: 14, d: 5.1 }],
};

/** The first playable batch, in street order from west to east (Blake: these four first). */
export const SHOPS: ShopPlan[] = [PLUG_PRAY, SCREW_LOOSE, SPIN_SIN, TICKED_OFF];

/** A shop standing on the street: its plan, and the world x of the inside's EAST face and z of the inside's FRONT face. */
/**
 * `turn` (RB7) is how many quarter turns the shop is swung about that front-east corner: 0 = its door faces north (+z),
 * 1 = west, 2 = south, 3 = east. A plan is always DRAWN facing north; only where it stands turns.
 */
export interface PlacedShop { plan: ShopPlan; xEast: number; zFront: number; turn?: 0 | 1 | 2 | 3 }
const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1];
/** plan (u, v) -> world (x, z). Unturned, a shop faces north onto the street, so walking in is walking south: your right is west. */
export const toWorld = (s: PlacedShop, u: number, v: number): [number, number] => { const t = s.turn ?? 0; return [s.xEast - u * COS[t] + v * SIN[t], s.zFront - u * SIN[t] - v * COS[t]]; };
/** world (x, z) -> plan (u, v): toWorld backwards */
export const toPlan = (s: PlacedShop, x: number, z: number): [number, number] => { const t = s.turn ?? 0, dx = x - s.xEast, dz = z - s.zFront; return [-(dx * COS[t] + dz * SIN[t]), dx * SIN[t] - dz * COS[t]]; };
/** a plan direction -> a world heading (yaw 0 looks along +z) */
export const toYaw = (du: number, dv: number, s?: PlacedShop): number => Math.atan2(-du, -dv) - ((s?.turn ?? 0) * Math.PI) / 2;
/** the same shop standing unturned (what the builders draw in), and the swing that puts a point or a piece where it really is */
export const unturned = (s: PlacedShop): PlacedShop => ({ ...s, turn: 0 });
export function swing(s: PlacedShop, x: number, z: number): [number, number] {
  const t = s.turn ?? 0, dx = x - s.xEast, dz = z - s.zFront;
  return [s.xEast + dx * COS[t] - dz * SIN[t], s.zFront + dx * SIN[t] + dz * COS[t]];
}
/** Swing a piece built for the unturned shop. Solid pieces stay square to the map (their sides swap); the rest are turned. */
export function swingPart<T extends { x: number; z: number; w: number; d: number; ry?: number; rx?: number; rz?: number; solid?: boolean; shape?: string }>(s: PlacedShop, p: T): T {
  const t = s.turn ?? 0;
  if (!t) return p;
  [p.x, p.z] = swing(s, p.x, p.z);
  const plain = !p.rx && !p.ry && !p.rz && p.shape !== "sign";
  if (plain) { if (t % 2) { const w = p.w; p.w = p.d; p.d = w; } }
  else p.ry = (p.ry ?? 0) - (t * Math.PI) / 2;
  return p;
}

const within = (r: Rect, u: number, v: number, m = 0) => u > r.u - m && u < r.u + r.w + m && v > r.v - m && v < r.v + r.d + m;
/** is this point of the plan the shop's own floor (indoors or yard)? */
export const inShop = (p: ShopPlan, u: number, v: number): boolean => u > 0 && u < p.W && v > 0 && v < p.D && !(p.cuts ?? []).some((c) => within(c, u, v));
/** is it in one of the shop's yards (`m`: that much beyond its edge counts too)? */
export const inYard = (p: ShopPlan, u: number, v: number, m = 0): boolean => (p.yards ?? []).some((c) => within(c, u, v, m));
export const FENCE_H = 2.6;
/** a timber pack's colour by its `style`: pine, hardwood, treated pine, round posts, cement bags, a pallet of boxed stock */
export const PACK_COLOUR = [0xe3c078, 0x9a5a3c, 0x8fa86a, 0xc9a06a, 0xb9b4a8, 0xc9a274];
const marks = (p: ShopPlan, along: "u" | "v"): number[] => {
  const len = along === "u" ? p.W : p.D, at = new Set<number>([0, len]);
  for (const r of [...(p.cuts ?? []), ...(p.yards ?? [])]) { at.add(along === "u" ? r.u : r.v); at.add(along === "u" ? r.u + r.w : r.v + r.d); }
  for (const d of p.doors) if ((d.side === "front" || d.side === "back") === (along === "u")) { at.add(d.at - d.w / 2); at.add(d.at + d.w / 2); }
  return [...at].filter((x) => x >= 0 && x <= len).sort((a, b) => a - b);
};
/** The shop's floor as a few rectangles (indoors and yard apart): what gets a floor, tiles, a roof. */
export function floorRects(p: ShopPlan): (Rect & { yard: boolean })[] {
  if (!p.cuts && !p.yards) return [{ u: 0, v: 0, w: p.W, d: p.D, yard: false }];
  const us = marks(p, "u"), vs = marks(p, "v"), out: (Rect & { yard: boolean })[] = [];
  for (let j = 0; j + 1 < vs.length; j++) {
    let run: (Rect & { yard: boolean }) | null = null;
    for (let i = 0; i + 1 < us.length; i++) {
      const cu = (us[i] + us[i + 1]) / 2, cv = (vs[j] + vs[j + 1]) / 2;
      if (!inShop(p, cu, cv)) { run = null; continue; }
      const yard = inYard(p, cu, cv);
      if (run && run.yard === yard) run.w = us[i + 1] - run.u;
      else out.push(run = { u: us[i], v: vs[j], w: us[i + 1] - us[i], d: vs[j + 1] - vs[j], yard });
    }
  }
  // (join pieces stacked one behind the other)
  for (let a = 0; a < out.length; a++) for (let b = a + 1; b < out.length; b++) {
    const A = out[a], B = out[b];
    if (A.yard === B.yard && Math.abs(A.u - B.u) < 1e-6 && Math.abs(A.w - B.w) < 1e-6 && Math.abs(A.v + A.d - B.v) < 1e-6) { A.d += B.d; out.splice(b, 1); b = a; }
  }
  return out;
}
/** The outer walls of a shop that isn't one box (RB18): a wall wherever its own floor meets anything else, standing
 *  on the OUTSIDE of the line; a chain-link fence where the floor is a yard; gaps for the doors. */
function outline(p: ShopPlan): Fixture[] {
  const us = marks(p, "u"), vs = marks(p, "v"), e = 0.01, out: Fixture[] = [];
  const door = (side: Side, a: number, b: number) => p.doors.some((d) => d.side === side && (a + b) / 2 > d.at - d.w / 2 && (a + b) / 2 < d.at + d.w / 2);
  const piece = (yard: boolean, u: number, v: number, w: number, d: number) => {
    const kind: FixtureKind = yard ? "fence" : "wall", h = yard ? FENCE_H : WALL_H, last = out[out.length - 1];
    if (last && last.kind === kind && w === last.w && Math.abs(last.u - u) < 1e-6 && Math.abs(last.v + last.d - v) < 1e-6) { last.d += d; return; }
    if (last && last.kind === kind && d === last.d && Math.abs(last.v - v) < 1e-6 && Math.abs(last.u + last.w - u) < 1e-6) { last.w += w; return; }
    out.push({ kind, u, v, w, d, h });
  };
  for (const v of vs) for (let i = 0; i + 1 < us.length; i++) { // the lines across
    const a = us[i], b = us[i + 1], m = (a + b) / 2, near = inShop(p, m, v - e), far = inShop(p, m, v + e);
    if (near === far || (v === 0 && door("front", a, b)) || (v === p.D && door("back", a, b))) continue;
    piece(inYard(p, m, far ? v + e : v - e), a, far ? v - WALL_T : v, b - a, WALL_T);
  }
  for (const u of us) for (let j = 0; j + 1 < vs.length; j++) { // the lines up and down
    const a = vs[j], b = vs[j + 1], m = (a + b) / 2, near = inShop(p, u - e, m), far = inShop(p, u + e, m);
    if (near === far || (u === 0 && door("left", a, b)) || (u === p.W && door("right", a, b))) continue;
    piece(inYard(p, far ? u + e : u - e, m), far ? u - WALL_T : u, a, WALL_T, b - a);
  }
  for (const u of us) for (const v of vs) for (const [su, sv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { // a post in each outside corner
    if (!inShop(p, u + su * e, v + sv * e) || inShop(p, u - su * e, v + sv * e) || inShop(p, u + su * e, v - sv * e)) continue;
    const yard = inYard(p, u + su * e, v + sv * e);
    out.push({ kind: yard ? "fence" : "wall", u: su > 0 ? u - WALL_T : u, v: sv > 0 ? v - WALL_T : v, w: WALL_T, d: WALL_T, h: yard ? FENCE_H : WALL_H });
  }
  return out;
}
/** The outer walls alone (cut for the doors). */
export function perimeter(p: ShopPlan): Fixture[] {
  if (p.cuts || p.yards) return outline(p);
  const out: Fixture[] = [];
  const run = (side: Side) => {
    const len = side === "front" || side === "back" ? p.W : p.D;
    const gaps = p.doors.filter((d) => d.side === side).map((d) => [d.at - d.w / 2, d.at + d.w / 2]).sort((a, b) => a[0] - b[0]);
    let a = -WALL_T;
    const seg = (from: number, to: number) => {
      if (to - from < 0.05) return;
      if (side === "front") out.push(wall(from, -WALL_T, to - from, WALL_T));
      else if (side === "back") out.push(wall(from, p.D, to - from, WALL_T));
      else if (side === "left") out.push(wall(-WALL_T, from, WALL_T, to - from));
      else out.push(wall(p.W, from, WALL_T, to - from));
    };
    for (const [g0, g1] of gaps) { seg(a, g0); a = g1; }
    seg(a, len + WALL_T);
  };
  run("front"); run("back"); run("left"); run("right");
  return out;
}
/** Every solid piece of a shop in plan coordinates: the outer walls (cut for the doors) and the fixtures. */
export function solids(p: ShopPlan): Fixture[] { return [...perimeter(p), ...upperWalls(p), ...p.fixtures]; }
/** how high up a bandit can stand in this shop: the top of its stairs, a mezzanine's slab, an upper floor (0: it is all on the ground) */
export function standsAt(p: ShopPlan): number {
  let top = p.upper?.y ?? 0;
  for (const f of p.fixtures) { const y = f.y ?? 0; if (f.kind === "step" || (f.kind === "wall" && y > 1 && f.h < 0.5 && f.w > 1 && f.d > 1)) top = Math.max(top, y + f.h); }
  return top;
}
/** (RB39) THE WALLS ABOVE THE WALLS. A shop's outer walls are solid to 3.2 m, which was all anybody on the ground could reach. The music shop's mezzanine is at 3.36: from it (and from the top four stairs) a bandit jumped
 *  straight out over the side and back walls and landed in the street, or in the building behind, and a hauled piano could be walked out along the top of the wall. Any shop you can stand UP in has its outer walls
 *  carried on, unseen, to its roof: over the doors as well. */
export function upperWalls(p: ShopPlan): Fixture[] {
  const top = standsAt(p); if (top < 1.2) return [];
  const h = Math.max(p.shed ?? 0, top + 3.2) - WALL_H, up = (u: number, v: number, w: number, d: number): Fixture => ({ kind: "wall", u, v, w, d, h, y: WALL_H, unseen: true });
  const out = perimeter(p).filter((f) => f.kind === "wall" && !(f.y ?? 0) && f.h >= WALL_H).map((f) => up(f.u, f.v, f.w, f.d));
  for (const d of p.doors) out.push(d.side === "front" ? up(d.at - d.w / 2, -WALL_T, d.w, WALL_T) : d.side === "back" ? up(d.at - d.w / 2, p.D, d.w, WALL_T) : d.side === "left" ? up(-WALL_T, d.at - d.w / 2, WALL_T, d.w) : up(p.W, d.at - d.w / 2, WALL_T, d.w));
  return out;
}

/** The middle of a doorway, and a point one step outside it (plan coordinates). */
export function doorPoints(p: ShopPlan, d: Door): { inside: [number, number]; outside: [number, number] } {
  const o = 1.2;
  if (d.side === "front") return { inside: [d.at, 0.6], outside: [d.at, -WALL_T - o] };
  if (d.side === "back") return { inside: [d.at, p.D - 0.6], outside: [d.at, p.D + WALL_T + o] };
  if (d.side === "left") return { inside: [0.6, d.at], outside: [-WALL_T - o, d.at] };
  return { inside: [p.W - 0.6, d.at], outside: [p.W + WALL_T + o, d.at] };
}

/** (RB39) Where somebody who can't follow you up a shop's stairs waits for you: the foot of the stairs, then outside each of its doors (world coordinates). Null for a shop that is all on the ground */
export function holdSpots(s: PlacedShop): [number, number][] | null {
  const steps = s.plan.fixtures.filter((f) => f.kind === "step").sort((a, b) => a.h - b.h); if (steps.length < 2 || standsAt(s.plan) <= 2.4) return null;
  const mid = (f: Fixture) => [f.u + f.w / 2, f.v + f.d / 2] as const, [au, av] = mid(steps[0]), [bu, bv] = mid(steps[1]), l = Math.hypot(bu - au, bv - av) || 1;
  return [toWorld(s, au - ((bu - au) / l) * 0.85, av - ((bv - av) / l) * 0.85), ...s.plan.doors.map((d) => { const p = doorPoints(s.plan, d).outside; return toWorld(s, p[0], p[1]); })];
}
/** which floor somebody at this height is on: above this they are upstairs */
export const UPPER = 2.4;
