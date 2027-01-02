// RB43.7: EVERY BUSINESS HAS ITS OWN RADIO (Blake's pack, assets/audio/radio). Which tune belongs to which shop, and where in the room it comes from: a thing you can see (render/radio.ts) and walk up to. Nothing here plays anything (src/dj.ts does), and nothing is sent.
import type { PlacedShop, ShopPlan } from "./shops.js";
export type RadioLook = /** a wooden set with a dial */ "set" | /** a pair of black boxes up on the wall */ "pair" | /** a toy one, much too cheerful */ "toy" | /** the shop's own stack */ "stack";
export interface RadioSpot { /** the recording's name in the pack (index.json `cue`) */ cue: string; u: number; v: number; y: number; /** which way it faces in the plan: into the room */ face: [number, number]; look: RadioLook; /** the other of a pair: [u, v] */ twin?: [number, number]; /** on for everybody. The others are for Blake to hear first (`?radio=all`) */ on: boolean }
const R: Record<string, RadioSpot> = {
  bowl: { cue: "bowl", u: 2.6, v: 19.78, y: 2.35, face: [0, -1], look: "pair", twin: [10.8, 19.78], on: true }, // (over the pins, either end: the whole room hears it, the bar least)
  bearly: { cue: "bearly", u: 13.45, v: 5.4, y: 0.82, face: [0, 1], look: "toy", on: true }, rivet: { cue: "rivet", u: 17.06, v: 2.45, y: 1, face: [0, 1], look: "set", on: true }, bass: { cue: "bass", u: 8.9, v: 12.03, y: 1, face: [0, -1], look: "stack", on: true },
  // ---- and these wait for Blake
  tock: { cue: "tock", u: 4.28, v: 8.22, y: 1, face: [0, -1], look: "set", on: false }, gilded: { cue: "gilded", u: 1.6, v: 22.85, y: 1, face: [1, 0], look: "set", on: false }, grind: { cue: "grind", u: 6.0, v: 5.57, y: 1.05, face: [0, -1], look: "set", on: false }, suds: { cue: "suds", u: 0.74, v: 7.27, y: 1, face: [0, -1], look: "set", on: false }, pawn: { cue: "pawn", u: 4.38, v: 6.05, y: 1, face: [0, -1], look: "set", on: false }, reel: { cue: "reel", u: 9.15, v: 8.2, y: 1, face: [-1, 0], look: "set", on: false }, crust: { cue: "crust", u: 7.36, v: 7.5, y: 0.9, face: [0, -1], look: "set", on: false },
  boardsilly: { cue: "boardsilly", u: 12.2, v: 1.95, y: 1, face: [0, 1], look: "set", on: false }, // (not in the city at the moment)
};
export const radioOf = (p: ShopPlan): RadioSpot | null => R[p.id] ?? null;
/** the shops on this map that have one */
export const radiosIn = (placed: readonly PlacedShop[]): { shop: number; spot: RadioSpot }[] => placed.flatMap((s, i) => { const spot = radioOf(s.plan); return spot ? [{ shop: i, spot }] : []; });
