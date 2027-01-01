// RB43 (Blake's "A CITY WITH CHARACTER", sections 10 and 11): TWO SHOPPING PASSAGES, each in at one street and out at another, and TWO SMALL SHOPS in the lane where the man in the long coat stands.
//   THE GILDED PASSAGE   an old covered arcade through a whole block at the smart end: glass and green iron overhead, painted fronts down both sides, four of them open
//   THE UNDERPASS        the other kind: a brick tunnel under somebody's flats, from the street behind the north-western fort to the coat man's lane. Ground level: the city has no floor below the street (docs/rebuild/RB43-a-city-with-character.md says what a real one would take)
//   THE BACK DOOR        things that fell off the back of something with a plug on
//   ODDS & SODS          everything else, and a way out into the yard behind
// A passage is a small shop's plan like any other, so the same walls, staff, stock, police routes, streaming and sight lines apply; `through` says it has a street at both ends. Nothing in any of them is new stock (economy.ts ALSO): the city's loot is shared out further, not added to.
import { F, wall, type Fixture, type LootSpot, type ShopPlan } from "./shops.js";
/** what an `inst` fixture is, in these four (100 to 134 are the others') */
export const NOOK9 = { front: 150, bench: 151, heap: 152, racks: 153, wires: 154, plinth: 155, pipes: 156, desk: 157 } as const;
const I = (style: number, u: number, v: number, w: number, d: number, h: number): Fixture => ({ kind: "inst", u, v, w, d, h, style }), inner = (u: number, v: number, w: number, d: number, color: number): Fixture => ({ ...wall(u, v, w, d), color });
const S = (dept: string, u: number, v: number, item: string, y = 1.0): LootSpot => ({ dept, u, v, item, y });

/** how the GILDED PASSAGE is cut up: bays of this length down both sides, from `v0`; what is in each (null = a painted front with nobody in). `deep`: how far a front stands out from the side wall */
export const GILT = { v0: 1.35, bay: 5.2, n: 7, deep: 1.95, open: { left: [-1, 0, -1, -1, 1, -1, -1], right: [-1, -1, 2, -1, -1, 3, -1] } as Record<"left" | "right", number[]> };
/** the painted fronts that are only painted, left then right */
export const GILT_NAMES = { left: ["CORSETS, MOSTLY", "", "THE UMBRELLA STAND", "MADAME ZELDA SEES ALL", "", "MONOCLES & SONS", "PIES OF DISTINCTION"], right: ["A PIPE DREAM", "GLOVES (LEFT HAND)", "", "WIGS BY NIGEL", "FINE TWINE", "", "THE DUSTY BOOK"] };
const gilt = (): Fixture[] => { const G = GILT, out: Fixture[] = [], W = 7.7; for (const side of ["left", "right"] as const) { const u = side === "left" ? 0 : W - G.deep; for (let k = 0; k < G.n; k++) { const v = G.v0 + k * G.bay; if (G.open[side][k] < 0) out.push({ ...I(NOOK9.front, u, v, G.deep, G.bay, 3.2), label: side + k }); else for (const e of [v - 0.06, v + G.bay - 0.06]) out.push({ ...I(NOOK9.pipes, u, e, G.deep, 0.12, 3.2), label: "side" }); } } return out; };
const at = (k: number, v: number) => GILT.v0 + k * GILT.bay + v;
export const GILDED: ShopPlan = {
  id: "gilded", name: "THE GILDED PASSAGE", tier: "mid", kind: "shopping arcade", layout: "a street at each end, little shops down both sides", W: 7.7, D: 39.1, nook: true, through: true, shed: 3.4, paint: 0x1f4a3a, ground: 0xb9a888, sign: { board: "#123a30", ink: "#f2cb67" }, minds: "bell",
  doors: [{ side: "front", at: 3.85, w: 3.7, kind: "entrance", name: "Swanky Crescent" }, { side: "back", at: 3.85, w: 3.7, kind: "entrance", name: "Upper Crust" }],
  fixtures: [...gilt(),
    F("shelf", 0, at(1, 0.5), 0.45, 4.2, 2.1, "HATS"), F("case", 1.35, at(1, 3.3), 0.55, 1.6, 1.0, "HATTER"), F("shelf", 0, at(4, 0.5), 0.45, 4.2, 2.1, "SWEETS"), F("case", 1.3, at(4, 0.4), 0.6, 1.9, 1.0, "SWEETS"),
    F("shelf", 7.25, at(2, 0.5), 0.45, 4.2, 2.1, "PAPERS"), F("case", 5.8, at(5, 0.5), 0.6, 2.6, 1.0, "JEWELS"), F("shelf", 7.25, at(5, 0.5), 0.45, 2.7, 2.1, "JEWELS"), I(NOOK9.bench, 1.97, at(3, 1.6), 0.55, 1.9, 0.48),
  ],
  loot: [S("hats", 0.32, at(1, 1.3), "loud_shades"), S("hats", 0.32, at(1, 2.6), "loud_shades"), S("hats", 1.62, at(1, 4.0), "loud_shades", 1.03), S("sweets", 0.32, at(4, 3.0), "gold_spoon"), S("sweets", 0.32, at(4, 4.1), "cake_stand"), S("sweets", 1.6, at(4, 1.3), "gold_spoon", 1.03),
    S("papers", 7.43, at(2, 1.4), "picture_frame"), S("papers", 7.43, at(2, 3.4), "board_game"), S("jewels", 6.1, at(5, 1.1), "jewel_box", 1.03), { dept: "prize", u: 6.75, v: at(2, 4.3), item: "ugly_chair", y: 0, room: [1.05, 0.95] }],
  centre: S("jewels", 6.1, at(5, 2.3), "good_watch", 1.03), joke: "NO RUNNING. NO SHOUTING. NO REFUNDS.", jokeY: 2.9, jokeOwn: true,
  keeper: { u: 6.85, v: at(5, 2.1), face: [-1, 0], name: "the beadle" }, staff: [{ u: 6.45, v: at(5, 0.4), w: 0.75, d: 2.8 }],
};
export const UNDER: ShopPlan = {
  id: "under", name: "THE UNDERPASS", tier: "low", kind: "subway shops", layout: "a tunnel with a street at one end and a lane at the other", W: 6.9, D: 24.2, nook: true, through: true, shed: 3.4, paint: 0x6a3a2c, ground: 0x5c5a5e, sign: { board: "#1d2b4a", ink: "#f2cb67" },
  doors: [{ side: "front", at: 3.45, w: 3.3, kind: "entrance", name: "Soggy Road" }, { side: "back", at: 3.45, w: 3.1, kind: "entrance", name: "the lane" }],
  fixtures: [
    inner(0, 1.2, 1.9, 0.14, 0x6a3a2c), F("case", 1.35, 1.7, 0.55, 2.8, 1.0, "NEWS"), F("shelf", 0, 1.5, 0.35, 3.2, 2.1, "NEWS"), inner(0, 4.9, 1.9, 0.14, 0x6a3a2c),
    I(NOOK9.racks, 0, 5.5, 0.85, 3.6, 0.85), inner(0, 9.6, 1.9, 0.14, 0x6a3a2c), I(NOOK9.pipes, 0, 9.74, 1.0, 5.2, 3.2), I(NOOK9.front, 0, 15.2, 1.7, 3.9, 3.2), I(NOOK9.bench, 0.15, 20.1, 0.6, 1.9, 0.48),
    I(NOOK9.pipes, 5.9, 1.0, 1.0, 4.6, 3.2), F("shelf", 6.45, 6.3, 0.45, 3.6, 2.1, "THINGS"), inner(5.0, 5.9, 1.9, 0.14, 0x6a3a2c), inner(5.0, 10.2, 1.9, 0.14, 0x6a3a2c), I(NOOK9.front, 5.2, 11.4, 1.7, 3.9, 3.2), I(NOOK9.pipes, 5.9, 16.4, 1.0, 5.2, 3.2),
  ],
  loot: [S("news", 1.62, 2.2, "vhs_tape", 1.03), S("news", 1.62, 3.9, "vhs_tape", 1.03), S("records", 0.4, 6.1, "vinyl_record", 0.88), S("records", 0.4, 8.3, "vinyl_record", 0.88), S("odds", 6.63, 7.0, "old_alarm"), S("odds", 6.63, 9.1, "old_alarm")],
  centre: S("records", 0.4, 7.2, "vinyl_record", 0.88), joke: "MIND THE GAP IN OUR STOCK", jokeY: 2.6, jokeOwn: true,
  keeper: { u: 0.85, v: 3.1, face: [1, 0], name: "the paper man" }, staff: [{ u: 0.35, v: 1.4, w: 1.0, d: 3.4 }],
};
export const BACKDOOR: ShopPlan = {
  id: "backdoor", name: "THE BACK DOOR", tier: "low", kind: "electrical repairs, no questions", layout: "one room round a mountain of it", W: 6.8, D: 9.3, nook: true, shed: 3.4, paint: 0x3a3f4a, ground: 0x4a4650, sign: { board: "#26242c", ink: "#ffb04a" },
  windows: [{ at: 4.75, w: 2.6, sill: 0.95, head: 2.5 }], doors: [{ side: "front", at: 1.5, w: 1.7, kind: "entrance", name: "entrance" }],
  fixtures: [F("shelf", 0, 2.2, 0.5, 3.4, 2.1, "MACHINES"), I(NOOK9.heap, 2.6, 3.2, 1.7, 1.5, 1.7), I(NOOK9.wires, 6.1, 1.0, 0.7, 3.2, 0.9), F("case", 2.6, 6.3, 4.2, 0.65, 1.0, "TILL"), F("shelf", 0.1, 8.85, 3.2, 0.45, 2.1, "MACHINES"), I(NOOK9.desk, 4.4, 8.6, 2.2, 0.7, 0.9)],
  loot: [S("plugs", 0.32, 2.9, "tape_player"), S("plugs", 0.32, 4.6, "dead_remote"), S("plugs", 6.4, 1.8, "battery_charger", 0.92), S("plugs", 6.4, 3.4, "extension_lead", 0.92), S("plugs", 1.5, 9.03, "tape_player"), S("plugs", 3.3, 6.6, "lost_phone", 1.03)],
  centre: S("best", 4.9, 6.6, "pawn_radio", 1.03), joke: "WE NEVER SAW YOU EITHER", jokeY: 2.7, jokeOwn: true,
  keeper: { u: 4.9, v: 7.5, face: [0, -1], name: "Fingers" }, staff: [{ u: 2.6, v: 6.95, w: 4.2, d: 1.6 }],
};
export const ODDS_SODS: ShopPlan = {
  id: "odds", name: "ODDS & SODS", tier: "low", kind: "whatever it is", layout: "one crooked room and a door to the yard", W: 6.0, D: 7.9, nook: true, shed: 3.4, paint: 0x5a2f48, ground: 0x6b4a34, boards: true, sign: { board: "#5a1f3a", ink: "#f2cb67" },
  windows: [{ at: 1.95, w: 2.9, sill: 0.6, head: 2.5 }], doors: [{ side: "front", at: 4.7, w: 1.7, kind: "entrance", name: "entrance" }, { side: "back", at: 4.9, w: 1.6, kind: "entrance", name: "the yard" }],
  fixtures: [I(NOOK9.plinth, 0.3, 0, 3.0, 0.7, 0.55), F("shelf", 0, 1.3, 0.5, 3.6, 2.1, "PLEDGES"), F("shelf", 5.5, 2.2, 0.5, 3.2, 2.1, "PLEDGES"), I(NOOK9.heap, 2.2, 2.5, 1.5, 1.4, 1.5), F("case", 0, 5.5, 2.7, 0.6, 1.0, "TILL"), F("shelf", 0.1, 7.45, 3.0, 0.45, 2.1, "PLEDGES")],
  loot: [S("odd", 0.32, 2.0, "china_dog"), S("odd", 0.32, 3.9, "picture_frame", 0.58), S("odd", 5.68, 2.9, "hat_pins"), S("odd", 5.68, 4.6, "china_dog"), S("odd", 1.9, 5.8, "snow_globe", 1.03)],
  centre: S("odd", 0.9, 5.8, "snow_globe", 1.03), joke: "IF YOU KNOW WHAT IT IS, TELL US", jokeY: 2.7, jokeOwn: true,
  keeper: { u: 1.4, v: 6.65, face: [0, -1], name: "Mrs. Sods" }, staff: [{ u: 0, v: 6.1, w: 3.0, d: 1.3 }],
};
export const PASSAGES: ShopPlan[] = [BACKDOOR, ODDS_SODS, UNDER, GILDED];
