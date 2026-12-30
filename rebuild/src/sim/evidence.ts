// RB39.5: WHAT THE POLICE HOLD. One record for every thing they have taken off anybody, and it is the record that counts, not what there is room to show. A record is OUT (standing in a place of its own kind in the evidence room, to be
// picked up like anything else) or IN THE BACK (no room for it: you get it at the hatch by the lockers, one at a time). When a place comes free and nobody is about, the next one is put out.
//
// `SimItem.held` says the police still claim a thing: while it is theirs, their guard minds, and its old shop doesn't. It stops being theirs the moment it is out of the building, banked, or used up. Nobody ever has to remember to say whose
// a thing is again: `Staff.shopOf` asks these two questions each time (is it held? if not, where is its shelf?) and keeps nothing that can go stale.
import { STATION, EVIDENCE } from "./station.js";
import { toWorld, toPlan, type PlacedShop } from "./shops.js";
export type Sort = "small" | "gear" | "big";
/** `item`: the thing itself (0: gear there was no bag for). `gear`: what is in the bag. `by`: who they took it off. `at`: its place, or -1 (in the back) */
export interface Held { n: number; item: number; gear: number; by: number; sort: Sort; at: number }
export interface Place { sort: Sort; x: number; y: number; z: number }
export class Impound {
  /** everything they hold, oldest first */ readonly records: Held[] = []; readonly places: Place[]; private next = 1;
  /** moves when anything here does (everybody is told: the `held` message) */ rev = 1;
  constructor(readonly at: PlacedShop | undefined) { this.places = at ? (["small", "gear", "big"] as const).flatMap((sort) => EVIDENCE[sort].map((p) => { const [x, z] = toWorld(at, p.u, p.v); return { sort, x, y: p.y, z }; })) : []; }
  add(item: number, gear: number, by: number, sort: Sort): Held { const had = item ? this.of(item) : undefined; if (had) this.drop(had); /* (a thing is on the books once) */ const r = { n: this.next++, item, gear, by, sort, at: -1 }; this.records.push(r); this.rev++; return r; }
  drop(r: Held) { const i = this.records.indexOf(r); if (i >= 0) { this.records.splice(i, 1); this.rev++; } }
  of(item: number): Held | undefined { return this.records.find((r) => r.item === item); }
  /** the first empty place for this sort of thing (-1: none) */
  room(sort: Sort): number { return this.places.findIndex((p, i) => p.sort === sort && !this.records.some((r) => r.at === i)); }
  get back(): Held[] { return this.records.filter((r) => r.at < 0); }
  /** inside the building (a stride over the step still counts) */
  indoors(x: number, z: number): boolean { if (!this.at) return false; const [u, v] = toPlan(this.at, x, z); return u > -0.5 && u < STATION.W + 0.5 && v > -0.6 && v < STATION.D + 0.6; }
  /** in the evidence room itself */
  inRoom(x: number, z: number): boolean { if (!this.at) return false; const [u, v] = toPlan(this.at, x, z); return u > 13.9 && u < STATION.W && v > 14.4 && v < STATION.D; }
}
/** (RB39.5) whose everything is, in as few letters as things: "0" nobody's, then a letter up for each shop in `PLACED` */
export const ownerLetter = (shop: number): string => String.fromCharCode(48 + shop + 1);
export const ownerAt = (key: string, id: number): number => (id >= 1 && id <= key.length ? key.charCodeAt(id - 1) - 49 : -1);
