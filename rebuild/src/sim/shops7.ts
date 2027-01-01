// RB38: THE SMALL BUSINESSES (Blake: "I want to walk down a street, notice a small business, walk inside, grab something and continue exploring"). One room behind an old shopfront on the ground floor of a building that
// was already there, its flats still over it. A small shop is an ordinary shop plan with `nook` set: the same walls, shelves, stock, staff, rivals and streaming as the big ones, and none of the extras.
//   In and out in five to fifteen seconds: one door, everything in sight of it, eight to twelve things to take.
//   Where each stands is `NOOKS` (city.ts cuts its lot out of a building there). What it looks like is render/nook.ts. What it sells is economy.ts.
import { MORE_SMALL } from "./shops8.js"; import { PASSAGES } from "./shops9.js";
import { F, wall, type Fixture, type LootSpot, type ShopPlan } from "./shops.js";

export type Facing = "N" | "S" | "E" | "W";
/** `at`: a spot in the building it goes into. `w`: its front (m), `end`: which end of that building's front it takes (-1 the west or south end, 1 the other, 0 all of it) */
export interface NookSite { id: string; name: string; at: [number, number]; face: Facing; w: number; end: -1 | 0 | 1; /** (RB43) exactly this piece of the block [x0, z0, x1, z1], through as many buildings as it takes; what is left of them goes on being buildings */ rect?: [number, number, number, number] }
const FIRST_NOOKS: NookSite[] = [
  // the north-west had no shop near it at all (city-growth-plan.md); the two of them stand either side of Binbag Avenue, between the two northern forts
  { id: "pawn", name: "DESPERATE MEASURES", at: [-25, 59], face: "N", w: 7.5, end: 1 },
  { id: "suds", name: "SUDS & DUDS", at: [25, 59], face: "N", w: 10.1, end: 0 },
];
type G7 = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
/** for measuring only: `?nooks=0` (none), `2` (the first two) */
const HOW_MANY = Number((() => { const g = globalThis as unknown as G7; return typeof g.location?.search === "string" ? new URLSearchParams(g.location.search).get("nooks") : g.process?.env?.BFB_NOOKS; })() ?? 16);
/** (four of the six stand west of the square: the three big mid-range shops are all in the east, and with the small ones shared out evenly the two western forts won far less than their share)
 *  the other four: only once the first two had been measured (RB38, Blake: "Build and measure the first two before multiplying the system") */
const MORE_NOOKS: NookSite[] = [
  { id: "reel", name: "REEL TROUBLE", at: [-84, -13], face: "N", w: 10.5, end: 0 },
  { id: "grind", name: "THE DAILY GRIND", at: [56, -17], face: "N", w: 10.2, end: 1 },
  { id: "battery", name: "BATTERY INCLUDED", at: [-58, -18], face: "N", w: 7.9, end: -1 },
  { id: "cheap", name: "CHEAP THRILLS", at: [-55, 18], face: "S", w: 9.0, end: 1 },
];
/** (RB39) six more, by walked distance from the four forts (docs/rebuild/RB39-open-for-business.md has the map and the table): STAN'S and SOLE SURVIVOR where the eastern forts had least, FLASH and SNIP on the first ring street, and the two
 *  posh ones out on the high-end ring at either end of the middle avenue, each as far from one of its two forts as from the other */
const NEWEST: NookSite[] = [
  { id: "stan", name: "SECOND HAND STAN'S", at: [18, -56], face: "N", w: 9.24, end: 1 },
  { id: "sole", name: "SOLE SURVIVOR", at: [57, 19], face: "S", w: 7.24, end: -1 },
  { id: "snip", name: "SNIP HAPPENS", at: [15, -91], face: "W", w: 11.24, end: 1 },
  { id: "flash", name: "FLASH IN THE PAN", at: [88, -22], face: "W", w: 7.6, end: 0 },
  { id: "tock", name: "TICKED OFF", at: [15, 144], face: "S", w: 8.8, end: 0 },
  { id: "crust", name: "THE UPPER CRUST", at: [-6, -144], face: "N", w: 12.1, end: 0 },
];
/** (RB43) the coat man's lane gets two doors and a tunnel; the smart end gets its arcade (shops9.ts) */
const HIDDEN: NookSite[] = [
  { id: "backdoor", name: "THE BACK DOOR", at: [-45, 46], face: "S", w: 7.7, end: 0, rect: [-48.79, 41.6, -41.09, 51.8] },
  { id: "odds", name: "ODDS & SODS", at: [-37.6, 45], face: "S", w: 6.88, end: 0, rect: [-41.09, 41.6, -34.21, 50.22] },
  { id: "under", name: "THE UNDERPASS", at: [-52.7, 52], face: "N", w: 7.8, end: 0, rect: [-56.6, 39.83, -48.79, 65] },
  { id: "gilded", name: "THE GILDED PASSAGE", at: [-35, -99], face: "N", w: 8.6, end: 0, rect: [-39.32, -119, -30.72, -79] },
];
export const NOOKS: NookSite[] = [...FIRST_NOOKS, ...MORE_NOOKS, ...NEWEST, ...HIDDEN].slice(0, HOW_MANY);
/** what an `inst` fixture is, in a small shop */
export const NOOK = { bed: 100, washer: 101, dryer: 102, chair: 103, tv: 104, espresso: 105, cafe: 106, bin: 107, pcs: 108 } as const;
const I = (style: number, u: number, v: number, w: number, d: number, h: number): Fixture => ({ kind: "inst", u, v, w, d, h, style });
/** a place on a shelf at hand height, on the one below, or the one above */
const S = (dept: string, u: number, v: number, item: string, y = 1.0): LootSpot => ({ dept, u, v, item, y });

/** DESPERATE MEASURES, the pawnbroker's: tools somebody needed the money more than, watches, cameras, one good thing in the glass case. MR. PENCE sits behind the counter, and he can run. */
export const PAWN: ShopPlan = {
  id: "pawn", name: "DESPERATE MEASURES", tier: "low", kind: "pawnbroker's", layout: "counter, and a back room for valuations", W: 6.6, D: 10.8, front: { d: 8.2, way: [4.85, 6.6] }, nook: true, shed: 3.4, paint: 0x6a2f28, ground: 0x6e4a30, boards: true, sign: { board: "#1f4a3a", ink: "#e8c46a" },
  windows: [{ at: 2.15, w: 3.5, sill: 0.55, head: 2.6 }],
  doors: [{ side: "front", at: 5.3, w: 1.7, kind: "entrance", name: "entrance" }],
  fixtures: [
    I(NOOK.bed, 0.3, 0, 3.75, 0.75, 0.55),
    F("shelf", 0, 1.35, 0.5, 3.2, 2.1, "HAND TOOLS"), F("shelf", 6.1, 1.9, 0.5, 3.0, 2.1, "PLEDGES"), F("crate", 1.4, 9.75, 1.0, 1.0, 0.8, "BARGAINS"),
    F("case", 0, 5.7, 4.7, 0.7, 1.0, "JEWELLERY"), F("shelf", 0.2, 7.75, 4.6, 0.45, 2.3, "PLEDGES"),
    { ...wall(0, 8.2, 4.85, 0.12), color: 0x9a7b4f }, I(NOOK.tv, 0.15, 10.15, 0.7, 0.55, 1.0), F("shelf", 3.2, 10.35, 2.8, 0.45, 2.1, "PLEDGES"),
  ],
  loot: [ // (the prize stands in the FRONT: from the back room the pawnbroker is between you and the door, and nobody got one home)
    S("tools", 0.32, 1.95, "claw_hammer"), S("tools", 0.32, 2.95, "power_drill"), S("tools", 0.32, 3.95, "claw_hammer", 0.58), S("gadgets", 6.28, 2.5, "tape_player"), S("gadgets", 6.28, 3.4, "tape_player"), S("gadgets", 6.28, 4.3, "tape_player", 0.58),
    S("tools", 1.7, 10.05, "power_drill", 0.82), S("gadgets", 2.15, 10.4, "tape_player", 0.82), S("shiny", 1.0, 6.0, "brass_trumpet", 1.03), S("shiny", 2.3, 6.0, "brass_trumpet", 1.03), { ...S("prize", 3.05, 3.25, "locked_safe"), y: 0, room: [1.05, 0.9] }, S("shiny", 4.6, 10.5, "brass_trumpet"),
  ],
  centre: S("shiny", 3.7, 6.0, "gold_tooth", 1.03), joke: "NO REFUNDS. NO EYE CONTACT", jokeY: 2.75, jokeOwn: true,
  keeper: { u: 2.4, v: 7.0, face: [0, -1], name: "the pawnbroker" }, staff: [{ u: 0, v: 6.4, w: 5.0, d: 1.35 }],
};
/** the washing machines you can look inside (finds.ts "washer"): where each one's middle is; the others have a note on */
export const WASHERS = { u: 0.35, v: 6.95, pitch: 0.84, n: 7, open: [0, 2, 3, 5] as const };
/** SUDS & DUDS, the laundrette: nobody minds it. Cloth for your fort, somebody else's trousers, and whatever they left in the machine */
export const SUDS: ShopPlan = {
  id: "suds", name: "SUDS & DUDS", tier: "low", kind: "laundrette", layout: "machines, and the room where they are mended", W: 9.2, D: 10.4, front: { d: 7.6, way: [7.2, 9.2] }, nook: true, unmanned: true, shed: 3.4, paint: 0x5a4a3f, ground: 0x7fa3a8, sign: { board: "#2f6a86", ink: "#f4e6c4" },
  windows: [{ at: 3.3, w: 5.5, sill: 0.6, head: 2.6 }],
  doors: [{ side: "front", at: 7.6, w: 1.8, kind: "entrance", name: "entrance" }],
  fixtures: [
    ...Array.from({ length: WASHERS.n }, (_, i) => I(NOOK.washer, WASHERS.u + i * WASHERS.pitch, WASHERS.v, 0.78, 0.65, 1.0)), ...Array.from({ length: 5 }, (_, i) => I(NOOK.dryer, 0, 1.5 + i * 0.84, 0.7, 0.8, 1.95)),
    { ...wall(0, 7.6, 7.2, 0.12), color: 0x8fb8b8 }, F("shelf", 0.1, 9.9, 3.6, 0.45, 2.0, "DETERGENT"), I(NOOK.washer, 4.4, 9.6, 0.78, 0.65, 1.0),
    F("table", 3.1, 3.3, 2.6, 0.95, 0.85, "FOLDING"), F("shelf", 8.7, 2.5, 0.5, 3.2, 2.0, "DETERGENT"), I(NOOK.chair, 1.6, 0.25, 0.55, 0.55, 0.45), I(NOOK.chair, 2.35, 0.25, 0.55, 0.55, 0.45), I(NOOK.chair, 3.1, 0.25, 0.55, 0.55, 0.45),
  ],
  loot: [
    S("wash", 3.6, 3.65, "wash_towel", 0.87), S("wash", 4.45, 3.9, "wash_towel", 0.87), S("soap", 8.88, 3.1, "soap_box"), S("soap", 8.88, 4.1, "soap_box"), S("wash", 8.88, 5.0, "wash_towel"), { ...S("prize", 7.6, 9.4, "fur_rail"), y: 0, room: [1.25, 0.9] }, S("soap", 1.4, 10.1, "soap_box"), S("wash", 2.6, 0.55, "wash_towel", 0.47),
  ],
  centre: S("best", 5.3, 3.75, "fur_coat", 0.87), joke: "NOT RESPONSIBLE FOR YOUR TROUSERS", jokeY: 2.7, jokeOwn: true,
  keeper: { u: 7.6, v: 5.6, face: [0, -1], name: "nobody at all" }, staff: [],
};
/** REEL TROUBLE, the video shop: two short rows of tapes nobody has rewound, a till by the door, and somebody who will ring the police about a late return */
export const REEL: ShopPlan = {
  id: "reel", minds: "bell", name: "REEL TROUBLE", tier: "low", kind: "video shop", layout: "one room", W: 9.6, D: 8.6, nook: true, shed: 3.4, paint: 0x2c3a63, ground: 0x4a2f5e, sign: { board: "#2b4a86", ink: "#ffd23c" },
  windows: [{ at: 2.9, w: 4.8, sill: 0.55, head: 2.6 }], doors: [{ side: "front", at: 7.2, w: 1.8, kind: "entrance", name: "entrance" }],
  fixtures: [
    I(NOOK.bed, 0.4, 0, 5.0, 0.7, 0.55), F("shelf", 0, 1.3, 0.5, 5.6, 2.1, "VIDEOS"), F("shelf", 2.4, 2.7, 0.9, 3.4, 1.45, "VIDEOS"), F("shelf", 5.2, 2.7, 0.9, 3.4, 1.45, "VIDEOS"), F("case", 8.85, 2.4, 0.75, 3.4, 1.0, "TILL"), F("shelf", 0.6, 8.15, 6.4, 0.45, 2.1, "MACHINES"), I(NOOK.tv, 8.75, 7.9, 0.8, 0.6, 1.0),
  ],
  loot: [S("tapes", 0.32, 2.2, "vhs_tape"), S("tapes", 0.32, 4.6, "vhs_tape"), S("tapes", 2.6, 3.4, "vhs_tape"), S("tapes", 3.1, 5.2, "vhs_tape"), S("machines", 5.4, 3.6, "video_player"), S("tapes", 5.9, 5.0, "vhs_tape"), S("machines", 1.6, 8.3, "video_player"), S("machines", 3.4, 8.3, "video_player"), S("machines", 5.2, 8.3, "video_player"), S("films", 9.1, 3.2, "vhs_tape", 1.03), { ...S("prize", 4.3, 7.2, "popcorn_cart"), y: 0 }],
  centre: S("films", 9.1, 4.8, "vhs_box", 1.03), joke: "BE KIND. REWIND. OR ELSE", jokeY: 2.7, jokeOwn: true, keeper: { u: 9.2, v: 6.6, face: [-1, -0.3], name: "the clerk" }, staff: [{ u: 8.6, v: 5.9, w: 1.0, d: 1.4 }],
};
/** THE DAILY GRIND, on its corner: one counter, a machine that hisses, three little tables */
export const GRIND: ShopPlan = {
  id: "grind", minds: "bell", name: "THE DAILY GRIND", tier: "low", kind: "coffee shop", layout: "one room", W: 9.3, D: 7.4, nook: true, shed: 3.4, paint: 0x5e3a2a, ground: 0x6b4a34, boards: true, sign: { board: "#1f4a3a", ink: "#f4e6c4" },
  windows: [{ at: 2.6, w: 4.2, sill: 0.6, head: 2.6 }, { at: 2.9, w: 3.6, sill: 0.6, head: 2.6, side: "left" }], doors: [{ side: "front", at: 6.4, w: 1.8, kind: "entrance", name: "entrance" }],
  fixtures: [
    F("case", 1.6, 5.0, 5.6, 0.75, 1.05, "CAKES"), I(NOOK.espresso, 3.6, 6.85, 1.5, 0.55, 1.5), F("shelf", 0.2, 6.95, 3.0, 0.45, 2.1, "CUPS"), F("shelf", 8.8, 2.0, 0.5, 3.0, 2.0, "CUPS"), I(NOOK.cafe, 0.75, 0.75, 0.8, 0.8, 0.78), I(NOOK.cafe, 3.6, 1.5, 0.8, 0.8, 0.78), I(NOOK.cafe, 0.35, 2.95, 0.8, 0.8, 0.78),
  ],
  loot: [S("cups", 1.15, 1.15, "stolen_mug", 0.8), S("cups", 4.0, 1.9, "cup_tower", 0.8), S("beans", 0.75, 3.35, "coffee_beans", 0.8), S("cups", 8.98, 2.7, "stolen_mug"), S("beans", 8.98, 3.5, "coffee_beans"), S("beans", 8.98, 4.4, "coffee_beans", 0.58), S("till", 5.4, 5.35, "tip_jar", 1.08), S("till", 6.6, 5.35, "tip_jar", 1.08), S("beans", 1.2, 7.1, "coffee_beans"), { ...S("prize", 7.3, 3.2, "big_espresso"), y: 0 }],
  centre: S("machine", 2.7, 5.35, "milk_jug", 1.08), joke: "DEATH BEFORE DECAF", jokeY: 2.7, jokeOwn: true, keeper: { u: 4.6, v: 6.3, face: [0, -1], name: "the barista" }, staff: [{ u: 0.2, v: 5.8, w: 7.4, d: 1.1 }],
};
/** BATTERY INCLUDED, mobile phones and repairs: beige boxes, a bench, wires. Electronics by the pocketful */
export const BATTERY: ShopPlan = {
  id: "battery", minds: "camera", name: "BATTERY INCLUDED", tier: "low", kind: "electronics repairs", layout: "one room", W: 7.0, D: 8.0, nook: true, shed: 3.4, paint: 0x3a3f4a, ground: 0x6a6f78, sign: { board: "#b8602c", ink: "#f4e6c4" },
  windows: [{ at: 4.7, w: 3.4, sill: 0.55, head: 2.6 }], doors: [{ side: "front", at: 1.6, w: 1.7, kind: "entrance", name: "entrance" }],
  fixtures: [
    I(NOOK.bed, 3.0, 0, 3.7, 0.75, 0.55), F("shelf", 6.5, 1.4, 0.5, 3.2, 2.1, "ELECTRICAL"), F("shelf", 0, 2.2, 0.5, 2.8, 2.1, "PARTS BINS"), I(NOOK.pcs, 3.0, 2.6, 1.3, 0.9, 0.8), F("case", 2.3, 5.6, 4.7, 0.7, 1.0, "PHONES"), F("bench", 2.4, 7.4, 3.6, 0.6, 0.9, "REPAIRS"),
  ],
  loot: [S("gadgets", 6.68, 2.0, "old_mobile"), S("gadgets", 6.68, 3.0, "old_mobile"), S("bits", 6.68, 4.0, "green_board", 0.58), S("bits", 0.32, 2.9, "green_board"), S("bits", 0.32, 4.2, "green_board"), S("gadgets", 3.3, 3.25, "old_mobile", 0.82), S("gadgets", 3.4, 5.9, "old_mobile", 1.03), S("bits", 4.6, 5.9, "green_board", 1.03), S("bits", 3.2, 7.65, "green_board", 0.92), { ...S("prize", 0.95, 6.9, "server_rack"), y: 0 }],
  centre: S("best", 6.2, 5.9, "robot_dog", 1.03), joke: "WE CAN'T FIX IT EITHER", jokeY: 2.7, jokeOwn: true, keeper: { u: 4.6, v: 6.8, face: [0, -1], name: "the repairman" }, staff: [{ u: 2.3, v: 6.3, w: 4.7, d: 1.1 }],
};
/** CHEAP THRILLS: everything a dollar, more or less. Nothing matches and anything might turn up. Whoever is meant to be on the till has popped out the back */
export const CHEAP: ShopPlan = {
  id: "cheap", name: "CHEAP THRILLS", tier: "low", kind: "discount shop", layout: "one room", W: 8.2, D: 8.6, nook: true, unmanned: true, shed: 3.4, paint: 0x7a2a26, ground: 0x8a7f72, sign: { board: "#c8351f", ink: "#ffd23c" },
  windows: [{ at: 5.6, w: 4.0, sill: 0.55, head: 2.6 }], doors: [{ side: "front", at: 2.2, w: 1.9, kind: "entrance", name: "entrance" }],
  fixtures: [
    I(NOOK.bed, 3.5, 0, 4.3, 0.7, 0.55), F("shelf", 0, 2.0, 0.5, 4.6, 2.1, "THINGS"), F("shelf", 7.7, 1.4, 0.5, 5.2, 2.1, "THINGS"), F("shelf", 3.3, 2.9, 0.8, 2.8, 1.45, "THINGS"), I(NOOK.bin, 5.35, 2.5, 0.9, 0.9, 0.75), I(NOOK.bin, 5.35, 4.7, 0.9, 0.9, 0.75), F("case", 0.8, 7.0, 3.6, 0.7, 1.0, "TILL"), F("shelf", 5.0, 8.15, 2.9, 0.45, 2.1, "THINGS"),
  ],
  loot: [S("tat", 0.32, 2.8, "cheap_duck"), S("tat", 0.32, 4.2, "storage_tub", 0.58), S("tat", 0.32, 5.6, "cheap_duck"), S("tat", 7.88, 2.2, "cheap_duck"), S("tat", 7.88, 3.8, "storage_tub", 0.58), S("luck", 7.88, 5.6, "cheap_duck"), S("tat", 3.5, 3.5, "cheap_duck"), S("tat", 3.9, 4.9, "cheap_duck"), S("tat", 5.8, 2.95, "cheap_duck", 0.77), S("tat", 5.8, 5.15, "pink_flamingo", 0.77), S("luck", 6.4, 8.3, "singing_fish"), { ...S("prize", 0.75, 1.2, "huge_duck"), y: 0 }],
  centre: S("luck", 3.4, 7.35, "lava_lamp", 1.03), joke: "EVERYTHING MUST GO. EVENTUALLY.", jokeY: 2.7, jokeOwn: true, keeper: { u: 2.4, v: 8.2, face: [0, -1], name: "nobody just now" }, staff: [{ u: 0.8, v: 7.7, w: 3.6, d: 0.9 }],
};
export const SMALL_SHOPS: ShopPlan[] = [PAWN, SUDS, REEL, GRIND, BATTERY, CHEAP, ...MORE_SMALL, ...PASSAGES];
