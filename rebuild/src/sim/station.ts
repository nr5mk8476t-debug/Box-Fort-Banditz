// TRASHINGTON POLICE STATION (RB12, Blake: "Refer back to the old police station for the design on the outside. Refine
// the inside a lot more. Make sure there is a holding cell. A chief's office upstairs overlooking outside. An evidence
// room. And a reception as well. A police coffee break lounge too."). His picks for the jokes: doughnuts everywhere,
// silly evidence, a wanted board with players on, a useless chief.
//
// It is a plan in the same form as a shop (sim/shops.ts), so the same checks measure it, the same code builds and
// dresses it, and its staff react as a high-end shop's do (steal from the police: the alarm, and the guard chases).
// UPSTAIRS (stage 3, "A chief's office upstairs overlooking outside"): stairs up the left of the booking hall to a
// floor over reception: the detectives' room, and the chief's corner office with glass onto the avenue. Its floor,
// walls and furniture are fixtures with a height (`y`), so they are solid like everything else.
import { F, wall, WALL_H, type Decor, type Fixture, type ShopPlan } from "./shops.js";

const D = (u: number, v: number, w: number, d: number, y: number, h: number, color: number, o: Partial<Decor> = {}): Decor => ({ u, v, w, d, y, h, color, ...o });
const bars = (u: number, v: number, w: number, d: number) => F("bars", u, v, w, d, WALL_H);
/** the upper floor: its height (12 stairs of 28 cm), its ceiling, how high the wall under the windows is */
export const UP = { y: 3.38, top: 6.6, sill: 1.2, steps: 12, run: 0.44, foot: 13.3 };
const U = (kind: Fixture["kind"], u: number, v: number, w: number, d: number, h: number, label?: string): Fixture => ({ kind, u, v, w, d, h, label, y: UP.y });
const upWall = (u: number, v: number, w: number, d: number): Fixture => ({ kind: "wall", u, v, w, d, h: UP.top - UP.y, y: UP.y });
/** a window wall upstairs: a solid sill, and above it something you can see through but not walk through */
const glassWall = (u: number, v: number, w: number, d: number): Fixture[] => [{ kind: "wall", u, v, w, d, h: UP.sill, y: UP.y }, { kind: "wall", u, v, w, d, h: UP.top - UP.y - UP.sill, y: UP.y + UP.sill, unseen: true }];
/** where the chief sleeps (plan coordinates) */
export const CHIEF = { u: 20.1, v: 4.7, face: [0, -1] as [number, number] };

/** the holding cell: the inside of it (plan coordinates), and where the people in it stand */
export const CELL = { u0: 0, v0: 14.2, u1: 8.0, v1: 22, spots: [[2.0, 16.2], [4.0, 17.8], [6.0, 16.2], [2.6, 19.4]] as [number, number][] };
/** (RB39.5) WHERE THE POLICE PUT THINGS, by what they are. Small things on the CONFISCATED shelf, two boards of it; gear on the property lockers; and anything too big for a shelf on a marked bay on the floor, whole (a review found
 *  a bowling pin standing inside a duck: there were seven places, all of them on the shelf). `yaw`: the way a big thing faces, in the plan. Everything else they hold waits in the lockers' back room: see `Impound` in sim/evidence.ts */
export const EVIDENCE = {
  small: [1.0, 1.45].flatMap((y) => [15.6, 16.4, 17.2, 18.0, 18.8, 19.6, 20.4].map((v) => ({ u: 23.5, v, y }))),
  gear: [19.55, 20.2, 20.85, 21.5].map((v) => ({ u: 14.62, v, y: 1.0 })),
  big: [17.75, 20.55].flatMap((v) => [16.9, 19.15, 21.4].map((u) => ({ u, v, y: 0 }))),
  /** the hatch: E here for whatever there was no room to put out */
  hatch: { u: 15.35, v: 20.5 },
};
/** out the front after serving your time; out the back after picking the lock */
export const RELEASE = { front: [12.0, -2.4] as [number, number], back: [11.0, 24.2] as [number, number] };

export const STATION: ShopPlan = {
  id: "police", name: "TRASHINGTON POLICE", tier: "high", kind: "police station", layout: "reception, booking hall, cell, lounge and evidence room", W: 24, D: 22,
  sign: { board: "#163a2e", ink: "#e8c46a" }, civic: true, jokeOwn: true,
  upper: { y: UP.y, top: UP.top, rooms: [{ u: 0, v: 0, w: 24, d: 8 }], well: { u: 0, v: 8, w: 2, d: 6 } },
  doors: [
    { side: "front", at: 12.0, w: 2.6, kind: "entrance", name: "front doors" },
    { side: "back", at: 11.0, w: 2.4, kind: "staff", name: "back door to the yard" },
  ],
  fixtures: [
    // ---- RECEPTION: the desk faces the doors; a doorway either side of it leads on
    F("seat", 0, 0.9, 0.7, 4.2, 0.5, "WAIT HERE (FOREVER)"),
    F("counter", 8.0, 4.4, 8.0, 0.9, 1.0, "RECEPTION"),
    F("shelf", 23.2, 1.0, 0.8, 4.2, 2.0, "LOST PROPERTY"),
    wall(0, 7.4, 2.0, 0.2), wall(4.0, 7.4, 15.0, 0.2), wall(21.5, 7.4, 2.5, 0.2),
    // ---- THE BOOKING HALL (left and middle), running back to the yard door
    F("bench", 5.0, 9.6, 3.0, 1.0, 0.9, "FINGERPRINTS"), F("bench", 5.2, 7.62, 2.42, 0.55, 1.35, "FILES"), F("bench", 12.92, 7.66, 0.95, 0.72, 1.0, "COPIER"),
    F("crate", 12.6, 20.3, 1.3, 1.3, 0.9, "RIOT GEAR"),
    // ---- THE HOLDING CELL (back left): bars on its two open sides, no door you can walk through
    bars(0, 14.0, 8.2, 0.2), bars(8.0, 14.2, 0.2, 7.8),
    F("seat", 0.3, 20.7, 3.2, 1.0, 0.5, "BUNK"),
    // ---- THE COFFEE LOUNGE (right, middle): a door from the hall, a door through to evidence
    wall(14.0, 7.6, 0.2, 2.4), wall(14.0, 12.0, 0.2, 2.5),
    F("seat", 15.0, 8.0, 3.4, 0.9, 0.5, "SOFA"),
    F("table", 17.6, 10.4, 2.4, 1.4, 0.8, "DOUGHNUTS"),
    F("counter", 23.1, 8.0, 0.9, 2.9, 1.0, "COFFEE"), F("shelf", 23.2, 11.3, 0.8, 2.6, 2.0, "MUGS"),
    wall(14.0, 14.5, 6.4, 0.2), wall(22.9, 14.5, 1.1, 0.2),
    // ---- THE EVIDENCE ROOM (back right): a door from the hall, where the guard stands
    wall(14.0, 14.7, 0.2, 1.9), wall(14.0, 19.1, 0.2, 2.9),
    // (RB39.5: and that door and the yard door are both wide enough for a grand piano: 1.8 m and 1.9 m were not)
    // (RB39.5: the two exhibits shelves stood in the middle of the floor; it is marked out in bays now, and they are along the wall. Property lockers beside the door)
    F("shelf", 15.2, 14.7, 5.0, 0.7, 2.0, "EXHIBITS"), F("bench", 14.2, 19.2, 0.85, 2.7, 1.0, "PROPERTY"),
    F("shelf", 23.2, 15.2, 0.8, 6.2, 2.0, "CONFISCATED"),
    // ---- THE STAIRS: up the left wall of the booking hall, towards the front (each step a block from the floor up)
    ...Array.from({ length: UP.steps }, (_, i) => F("step", 0, UP.foot - (i + 1) * UP.run, 1.6, UP.run, ((i + 1) * UP.y) / UP.steps)),
    // ---- UPSTAIRS: the floor over reception, its walls (glass along the front and the chief's side), the stairwell's
    { kind: "wall", u: 0, v: 0, w: 24, d: 8.02, h: 0.18, y: UP.y - 0.18 },
    ...glassWall(0, 0, 24, 0.2), ...glassWall(23.8, 0.2, 0.2, 7.6),
    upWall(0, 0.2, 0.2, 13.6), upWall(2.0, 7.8, 21.8, 0.2), upWall(1.8, 8.0, 0.2, 5.8), upWall(0, 13.8, 2.0, 0.2),
    // the chief's corner office: a wall with a doorway
    upWall(15.8, 0.2, 0.2, 2.8), upWall(15.8, 4.6, 0.2, 3.2),
    U("table", 18.6, 2.4, 3.2, 1.4, 0.8, "CHIEF"),
    U("case", 17.4, 7.2, 5.2, 0.6, 2.0, "TROPHIES (ALL MINE)"),
    // the detectives' room
    U("table", 4.6, 2.2, 2.6, 1.2, 0.8, "DETECTIVES"), U("table", 9.8, 2.2, 2.6, 1.2, 0.8),
    U("shelf", 6.0, 7.0, 6.0, 0.8, 2.0, "COLD CASES"),
  ],
  loot: [
    { u: 13.2, v: 4.8, item: "handcuffs", y: 1.05 },
    { u: 23.5, v: 2.0, item: "police_hat", y: 1.0 }, { u: 23.5, v: 4.2, item: "megaphone", y: 1.0 },
    { u: 6.0, v: 10.0, item: "handcuffs", y: 0.95 },
    { u: 18.3, v: 11.0, item: "box_of_doughnuts", y: 0.85 }, { u: 19.4, v: 11.2, item: "box_of_doughnuts", y: 0.85 },
    { u: 23.5, v: 9.0, item: "coffee_pot", y: 1.05 },
    { u: 16.2, v: 15.05, item: "rubber_chicken", y: 1.0 }, { u: 17.8, v: 15.05, item: "evidence_box", y: 1.0 },
    { u: 19.4, v: 15.05, item: "canned_beans", y: 1.0 },
    { u: 13.2, v: 19.2, item: "riot_shield" },
    // upstairs (the heights put them on the upper floor's furniture)
    { u: 18.6, v: 7.5, item: "chief_trophy", optional: true, y: UP.y + 1.0 }, { u: 21.4, v: 7.5, item: "chief_trophy", optional: true, y: UP.y + 1.0 },
    { u: 19.4, v: 3.0, item: "golden_handcuffs", optional: true, y: UP.y + 0.85 },
    { u: 5.6, v: 2.8, item: "evidence_box", optional: true, y: UP.y + 0.85 },
  ],
  centre: { u: 16.6, v: 12.8, item: "emergency_doughnut" }, joke: "EMERGENCY DOUGHNUT",
  keeper: { u: 12.0, v: 6.3, face: [0.3, -1], name: "the desk sergeant" },
  guard: { u: 12.8, v: 16.2, face: [-0.2, -1], name: "the evidence guard" },
  spots: [{ u: EVIDENCE.hatch.u, v: EVIDENCE.hatch.v, kind: "hatch" }],
  staff: [{ u: 8.0, v: 5.3, w: 8.0, d: 2.1 }, { u: 0, v: 7.6, w: 24, d: 14.4 }],
  decor: [
    // the cell: a grim floor, and its bars (a rail top and bottom, a bar every 30 cm)
    D(0.1, 14.3, 7.8, 7.6, 0.02, 0.012, 0x8a8f98),
    D(0, 14.02, 8.2, 0.16, 0.0, 0.14, 0x34323c, { ink: true }), D(0, 14.02, 8.2, 0.16, WALL_H - 0.5, 0.14, 0x34323c, { ink: true }),
    D(8.02, 14.2, 0.16, 7.8, 0.0, 0.14, 0x34323c, { ink: true }), D(8.02, 14.2, 0.16, 7.8, WALL_H - 0.5, 0.14, 0x34323c, { ink: true }),
    ...Array.from({ length: 27 }, (_, i) => D(0.15 + i * 0.3, 14.06, 0.07, 0.07, 0.14, WALL_H - 0.64, 0x4a4652)),
    ...Array.from({ length: 26 }, (_, i) => D(8.06, 14.3 + i * 0.3, 0.07, 0.07, 0.14, WALL_H - 0.64, 0x4a4652)),
    D(6.9, 21.1, 0.6, 0.6, 0, 0.45, 0x8f9aa0, { ink: true }), // (the cell's only other furniture)
    // the wanted board in reception (its faces are drawn by the game: stage 4), and a height chart in booking
    D(15.6, 7.28, 3.2, 0.06, 1.0, 1.5, 0x5c3722, { ink: true }), D(15.75, 7.24, 2.9, 0.04, 1.12, 1.26, 0xf1e2b6),
    D(9.0, 7.62, 1.6, 0.04, 0.4, 2.0, 0xe6d7ad, { ink: true }), ...[0.8, 1.2, 1.6, 2.0].map((y) => D(9.0, 7.67, 1.6, 0.02, y, 0.04, 0x1b1420)),
    // the lounge: a worn red carpet with a gold edge, and a doughnut poster
    D(15.2, 9.6, 6.6, 3.6, 0.02, 0.012, 0xb0863a), D(15.35, 9.75, 6.3, 3.3, 0.034, 0.008, 0x6e2430),
    D(18.0, 7.62, 1.4, 0.04, 1.2, 1.4, 0x5c3722, { ink: true }), D(18.1, 7.66, 1.2, 0.03, 1.3, 1.2, 0xe6d7ad),
    // upstairs: the window frames (a post every 2 m, a beam over them), a blue carpet in the chief's office, his Zzz,
    // a case board with string in the detectives' room, a handrail's worth of post at the top of the stairs
    ...Array.from({ length: 13 }, (_, i) => D(Math.min(23.86, i * 2), 0.03, 0.14, 0.14, UP.y + UP.sill, UP.top - UP.y - UP.sill, 0x1f4d3d, { ink: true })),
    D(0, 0.03, 24, 0.14, UP.top - 0.3, 0.3, 0x1f4d3d), D(0, 0.0, 24, 0.24, UP.y + UP.sill - 0.06, 0.08, 0x1f4d3d),
    ...[2, 4, 6].map((v) => D(23.83, v, 0.14, 0.14, UP.y + UP.sill, UP.top - UP.y - UP.sill, 0x1f4d3d, { ink: true })),
    D(23.83, 0.2, 0.14, 7.6, UP.top - 0.3, 0.3, 0x1f4d3d), D(23.76, 0.2, 0.24, 7.6, UP.y + UP.sill - 0.06, 0.08, 0x1f4d3d),
    D(16.4, 0.8, 7.0, 6.2, UP.y, 0.012, 0x1f3f8a), D(16.8, 1.2, 6.2, 5.4, UP.y + 0.01, 0.008, 0x2a5aa8),
    D(19.6, 4.5, 0.5, 0.06, UP.y + 2.0, 0.5, 0xf7f2e6, { ink: true }), D(20.3, 4.5, 0.36, 0.06, UP.y + 2.4, 0.36, 0xf7f2e6, { ink: true }), D(20.8, 4.5, 0.24, 0.06, UP.y + 2.7, 0.24, 0xf7f2e6, { ink: true }),
    D(3.0, 7.72, 3.6, 0.06, UP.y + 0.9, 1.6, 0x8a5a3c, { ink: true }), ...[[3.3, 1.9], [4.4, 1.3], [5.6, 2.0], [4.0, 1.0], [5.9, 1.2]].map(([u, y], i) => D(u, 7.68, 0.34, 0.03, UP.y + y, 0.3, [0xf7f2e6, 0xffe14d, 0xf7f2e6, 0xff8fb5, 0xf7f2e6][i])),
    ...[[3.6, 1.95, 1.0], [4.6, 1.4, 1.2]].map(([u, y, w]) => D(u, 7.66, w, 0.02, UP.y + y, 0.04, 0xe0452f)),
    D(1.62, 8.0, 0.12, 0.12, UP.y, 1.0, 0x34323c, { ink: true }),
    // blue lines on the floor from reception to booking, as every station has
    D(2.6, 5.6, 0.16, 8.0, 0.028, 0.006, 0x1f4d3d), D(19.8, 5.6, 0.16, 4.2, 0.028, 0.006, 0xb8321f),
  ],
};
