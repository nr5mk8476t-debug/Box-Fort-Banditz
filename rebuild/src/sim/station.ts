// TRASHINGTON POLICE STATION (RB12, Blake: "Refer back to the old police station for the design on the outside. Refine
// the inside a lot more. Make sure there is a holding cell. A chief's office upstairs overlooking outside. An evidence
// room. And a reception as well. A police coffee break lounge too."). His picks for the jokes: doughnuts everywhere,
// silly evidence, a wanted board with players on, a useless chief.
//
// It is a plan in the same form as a shop (sim/shops.ts), so the same checks measure it, the same code builds and
// dresses it, and its staff react as a high-end shop's do (steal from the police: the alarm, and the guard chases).
// The ground floor is here. The stairs and the chief's office upstairs are stage 3 (the strip down the left of the
// booking hall is kept clear for the stairs).
import { F, wall, WALL_H, type Decor, type ShopPlan } from "./shops.js";

const D = (u: number, v: number, w: number, d: number, y: number, h: number, color: number, o: Partial<Decor> = {}): Decor => ({ u, v, w, d, y, h, color, ...o });
const bars = (u: number, v: number, w: number, d: number) => F("bars", u, v, w, d, WALL_H);

/** the holding cell: the inside of it (plan coordinates), and where the people in it stand */
export const CELL = { u0: 0, v0: 14.2, u1: 8.0, v1: 22, spots: [[2.0, 16.2], [4.0, 17.8], [6.0, 16.2], [2.6, 19.4]] as [number, number][] };
/** where the confiscated things go in the evidence room: spots along the CONFISCATED shelf, and how high */
export const EVIDENCE = { spots: [[23.5, 15.6], [23.5, 16.4], [23.5, 17.2], [23.5, 18.0], [23.5, 18.8], [23.5, 19.6], [23.5, 20.4]] as [number, number][], y: 1.0 };
/** out the front after serving your time; out the back after picking the lock */
export const RELEASE = { front: [12.0, -2.4] as [number, number], back: [11.0, 24.2] as [number, number] };

export const STATION: ShopPlan = {
  id: "police", name: "TRASHINGTON POLICE", tier: "high", kind: "police station", layout: "reception, booking hall, cell, lounge and evidence room", W: 24, D: 22,
  sign: { board: "#1f3f8a", ink: "#f4efe2" }, civic: true,
  doors: [
    { side: "front", at: 12.0, w: 2.6, kind: "entrance", name: "front doors" },
    { side: "back", at: 11.0, w: 1.9, kind: "staff", name: "back door to the yard" },
  ],
  fixtures: [
    // ---- RECEPTION: the desk faces the doors; a doorway either side of it leads on
    F("seat", 0, 0.9, 0.7, 4.2, 0.5, "WAIT HERE (FOREVER)"),
    F("counter", 8.0, 4.4, 8.0, 0.9, 1.0, "RECEPTION"),
    F("shelf", 23.2, 1.0, 0.8, 4.2, 2.0, "LOST PROPERTY"),
    wall(0, 7.4, 2.0, 0.2), wall(4.0, 7.4, 15.0, 0.2), wall(21.0, 7.4, 3.0, 0.2),
    // ---- THE BOOKING HALL (left and middle), running back to the yard door
    F("bench", 5.0, 9.6, 3.0, 1.0, 0.9, "FINGERPRINTS"),
    F("crate", 12.4, 20.3, 1.3, 1.3, 0.9, "RIOT GEAR"),
    // ---- THE HOLDING CELL (back left): bars on its two open sides, no door you can walk through
    bars(0, 14.0, 8.2, 0.2), bars(8.0, 14.2, 0.2, 7.8),
    F("seat", 0.3, 20.7, 3.2, 1.0, 0.5, "BUNK"),
    // ---- THE COFFEE LOUNGE (right, middle): a door from the hall, a door through to evidence
    wall(14.0, 7.6, 0.2, 2.4), wall(14.0, 12.0, 0.2, 2.5),
    F("seat", 15.0, 8.0, 3.4, 0.9, 0.5, "SOFA"),
    F("table", 17.6, 10.4, 2.4, 1.4, 0.8, "DOUGHNUTS"),
    F("counter", 23.1, 8.0, 0.9, 2.9, 1.0, "COFFEE"), F("shelf", 23.2, 11.3, 0.8, 2.6, 2.0, "MUGS"),
    wall(14.0, 14.5, 7.0, 0.2), wall(22.6, 14.5, 1.4, 0.2),
    // ---- THE EVIDENCE ROOM (back right): a door from the hall, where the guard stands
    wall(14.0, 14.7, 0.2, 2.3), wall(14.0, 18.8, 0.2, 3.2),
    F("shelf", 16.6, 16.6, 0.8, 4.2, 2.0, "EXHIBITS A-M"), F("shelf", 19.6, 16.6, 0.8, 4.2, 2.0, "EXHIBITS N-Z"),
    F("shelf", 23.2, 15.2, 0.8, 6.2, 2.0, "CONFISCATED"),
  ],
  loot: [
    { u: 13.2, v: 4.8, item: "handcuffs", y: 1.05 },
    { u: 23.5, v: 2.0, item: "police_hat", y: 1.0 }, { u: 23.5, v: 4.2, item: "megaphone", y: 1.0 },
    { u: 6.0, v: 10.0, item: "handcuffs", y: 0.95 },
    { u: 18.3, v: 11.0, item: "box_of_doughnuts", y: 0.85 }, { u: 19.4, v: 11.2, item: "box_of_doughnuts", y: 0.85 },
    { u: 23.5, v: 9.0, item: "coffee_pot", y: 1.05 },
    { u: 16.9, v: 17.6, item: "rubber_chicken", y: 1.0 }, { u: 16.9, v: 19.6, item: "evidence_box", y: 1.0 },
    { u: 19.9, v: 18.6, item: "canned_beans", y: 1.0 },
    { u: 13.2, v: 19.2, item: "riot_shield" },
  ],
  centre: { u: 16.6, v: 12.8, item: "emergency_doughnut" }, joke: "EMERGENCY DOUGHNUT",
  keeper: { u: 12.0, v: 6.3, face: [0.3, -1], name: "the desk sergeant" },
  guard: { u: 12.8, v: 16.2, face: [-0.2, -1], name: "the evidence guard" },
  staff: [{ u: 8.0, v: 5.3, w: 8.0, d: 2.1 }, { u: 0, v: 7.6, w: 24, d: 14.4 }],
  decor: [
    // the cell: a grim floor, and its bars (a rail top and bottom, a bar every 30 cm)
    D(0.1, 14.3, 7.8, 7.6, 0.02, 0.012, 0x8a8f98),
    D(0, 14.02, 8.2, 0.16, 0.0, 0.14, 0x34323c, { ink: true }), D(0, 14.02, 8.2, 0.16, WALL_H - 0.5, 0.14, 0x34323c, { ink: true }),
    D(8.02, 14.2, 0.16, 7.8, 0.0, 0.14, 0x34323c, { ink: true }), D(8.02, 14.2, 0.16, 7.8, WALL_H - 0.5, 0.14, 0x34323c, { ink: true }),
    ...Array.from({ length: 27 }, (_, i) => D(0.15 + i * 0.3, 14.06, 0.07, 0.07, 0.14, WALL_H - 0.64, 0x4a4652)),
    ...Array.from({ length: 26 }, (_, i) => D(8.06, 14.3 + i * 0.3, 0.07, 0.07, 0.14, WALL_H - 0.64, 0x4a4652)),
    D(6.9, 21.1, 0.6, 0.6, 0, 0.45, 0xf7f2e6, { ink: true }), // (the cell's only other furniture)
    // the wanted board in reception (its faces are drawn by the game: stage 4), and a height chart in booking
    D(17.0, 7.28, 3.2, 0.06, 1.0, 1.5, 0x8a5a3c, { ink: true }), D(17.15, 7.24, 2.9, 0.04, 1.12, 1.26, 0xf1e2b6),
    D(9.0, 7.62, 1.6, 0.04, 0.4, 2.0, 0xf7f2e6, { ink: true }), ...[0.8, 1.2, 1.6, 2.0].map((y) => D(9.0, 7.67, 1.6, 0.02, y, 0.04, 0x1b1420)),
    // the lounge: a blue rug, a doughnut poster, a ring of pink glaze on the wall
    D(15.2, 9.6, 6.6, 3.6, 0.02, 0.012, 0x2a5aa8), D(15.5, 9.9, 6.0, 3.0, 0.03, 0.008, 0x3f7fd0),
    D(18.0, 7.62, 1.4, 0.04, 1.2, 1.4, 0xff8fb5, { ink: true }), D(18.35, 7.66, 0.7, 0.03, 1.55, 0.7, 0xffe9a8),
    // blue lines on the floor from reception to booking, as every station has
    D(2.6, 5.6, 0.16, 8.0, 0.021, 0.006, 0x1f6fb5), D(19.8, 5.6, 0.16, 4.2, 0.021, 0.006, 0xe0452f),
  ],
};
