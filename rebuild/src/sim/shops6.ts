// BASS & DISORDER (RB20): the MUSIC SHOP. Blake: "make the music shop around half the size of the mechanics shop, and
// could you add an open upstairs mezzanine area, and put pianos and bigger instruments up there, on the ground floor,
// is a standard music shop, make it look cool... full detailed", and his photos (docs/rebuild/refs/music/).
// His answers: the mezzanine across the BACK HALF; the grand piano leaves by being SHOVED OFF THE EDGE; you can play
// the instruments, turn the big amp up to 11, and flick the lights; dark and neon; one bored rocker behind the counter.
//
//   THE FRONT HALF   open to the roof: the wall of guitars, amp stacks in islands, the mirror ball, THE BIG AMP in
//                    the corner by the door, the stairs up the left wall.
//   UNDER THE MEZZ   the glass counters of pedals with the keeper behind them, basses and keyboards on the left, the
//                    drum corner and the wall of cymbals on the right, a back door.
//   THE MEZZANINE    pianos and the big instruments, a rail along its edge with a GAP in front of the grand piano.
// Drawn as every plan is: `u` to your right as you walk in, `v` into the shop.
import { F, toWorld, toYaw, type Decor, type Fixture, type PlacedShop, type ShopPlan } from "./shops.js";

const D = (u: number, v: number, w: number, d: number, y: number, h: number, color: number, o: Partial<Decor> = {}): Decor => ({ u, v, w, d, y, h, color, ...o });
/** the mezzanine: its floor's height (12 stairs of 28 cm), where its edge is, the stairs' going and width, the gap in its rail */
export const MEZZ = { y: 3.36, edge: 8, steps: 12, run: 0.44, wide: 1.7, gap: [6.0, 8.3] as [number, number], rail: 1.05 };
const FOOT = MEZZ.edge - MEZZ.steps * MEZZ.run;
/** an instrument standing on the floor (`style`: see INST), upstairs if `up` */
const I = (style: number, u: number, v: number, w: number, d: number, h: number, up = false): Fixture => ({ kind: "inst", u, v, w, d, h, style, ...(up ? { y: MEZZ.y } : {}) });
/** what an `inst` fixture's `style` is */
export const INST = { ampStack: 0, drumKit: 1, keyboard: 2, upright: 3, harp: 4, doubleBass: 5, timpani: 6, marimba: 7, bigAmp: 8, pa: 9 } as const;
const UPY = (y: number) => MEZZ.y + y;

export const BASS: ShopPlan = {
  id: "bass", name: "BASS & DISORDER", tier: "mid", kind: "music shop", layout: "showroom and mezzanine", W: 14, D: 16,
  shed: 7.0, paint: 0x2a2038, ground: 0x24212b, sign: { board: "#1b1420", ink: "#ff5ad8" },
  doors: [
    { side: "front", at: 7.0, w: 2.2, kind: "entrance", name: "entrance" },
    { side: "back", at: 1.5, w: 1.6, kind: "loading", name: "back door" },
  ],
  fixtures: [
    // ---- THE STAIRS: up the left wall to the mezzanine's edge (each step a block from the floor up)
    ...Array.from({ length: MEZZ.steps }, (_, i) => F("step", 0, FOOT + i * MEZZ.run, MEZZ.wide, MEZZ.run, ((i + 1) * MEZZ.y) / MEZZ.steps)).map((f) => ({ ...f, color: 0x3a3048 })),
    // ---- THE MEZZANINE: its floor over the back half, and the rail along its edge (a gap in front of the grand piano)
    { kind: "wall", u: 0, v: MEZZ.edge, w: 14, d: 8, h: 0.18, y: MEZZ.y - 0.18 },
    { kind: "wall", u: MEZZ.wide, v: MEZZ.edge, w: MEZZ.gap[0] - MEZZ.wide, d: 0.1, h: MEZZ.rail, y: MEZZ.y, unseen: true },
    { kind: "wall", u: MEZZ.gap[1], v: MEZZ.edge, w: 14 - MEZZ.gap[1], d: 0.1, h: MEZZ.rail, y: MEZZ.y, unseen: true },
    // ---- the front half: THE BIG AMP in the corner by the door, the wall of guitars, two islands of amp stacks
    I(INST.bigAmp, 0.1, 0.3, 1.3, 2.1, 2.6),
    F("shelf", 13.5, 0.5, 0.5, 7.2, 2.9, "GUITARS"),
    I(INST.ampStack, 3.4, 3.2, 1.7, 0.9, 1.5), I(INST.ampStack, 9.0, 4.4, 1.7, 0.9, 1.75), I(INST.pa, 10.2, 0.4, 0.8, 0.8, 1.9),
    // ---- under the mezzanine: glass counters with the keeper behind, strings on the back wall
    F("case", 4.0, 11.6, 5.2, 0.85, 1.0, "PEDALS"),
    F("shelf", 3.6, 15.5, 6.2, 0.5, 2.6, "STRINGS AND THINGS"),
    // the left: basses on the wall, two keyboards on stands
    F("shelf", 0, 8.6, 0.5, 5.6, 2.6, "BASSES"),
    I(INST.keyboard, 1.7, 9.4, 1.4, 0.5, 1.0), I(INST.keyboard, 1.7, 11.4, 1.4, 0.5, 1.0),
    // the right: the wall of cymbals, and two kits on the rug
    F("shelf", 13.5, 8.6, 0.5, 6.4, 2.6, "CYMBALS"),
    I(INST.drumKit, 10.4, 9.0, 1.7, 1.5, 1.2), I(INST.drumKit, 10.8, 12.4, 1.7, 1.5, 1.2),
    // ---- up on the mezzanine: uprights along the back, a harp, double basses, timpani, a marimba (the grand is the prize)
    I(INST.upright, 2.0, 15.25, 1.5, 0.65, 1.25, true), I(INST.upright, 4.3, 15.25, 1.5, 0.65, 1.25, true), I(INST.upright, 9.4, 15.25, 1.5, 0.65, 1.25, true),
    I(INST.harp, 12.4, 14.4, 0.9, 0.9, 1.8, true), I(INST.doubleBass, 13.2, 9.0, 0.6, 0.7, 1.9, true), I(INST.doubleBass, 13.2, 10.2, 0.6, 0.7, 1.9, true),
    I(INST.timpani, 10.4, 11.9, 1.9, 0.95, 0.9, true), I(INST.marimba, 0.6, 10.2, 0.8, 2.2, 0.95, true),
  ],
  loot: [
    // the front half
    { u: 13.6, v: 2.0, item: "guitar", y: 0.5 }, { u: 13.6, v: 4.2, item: "guitar", y: 0.5 }, { u: 13.6, v: 6.4, item: "guitar", y: 0.5 },
    { u: 2.6, v: 3.6, item: "amplifier" }, { u: 11.4, v: 5.2, item: "speaker_cabinet" },
    // under the mezzanine
    { u: 4.9, v: 12.0, item: "effects_pedal", y: 1.03 }, { u: 6.6, v: 12.0, item: "effects_pedal", y: 1.03 }, { u: 8.3, v: 12.0, item: "mixer", y: 1.03 },
    { u: 4.6, v: 15.6, item: "audio_lead", y: 1.0 }, { u: 6.8, v: 15.6, item: "drumsticks", y: 1.0 }, { u: 8.6, v: 15.6, item: "audio_lead", y: 1.0 },
    { u: 0.15, v: 10.0, item: "guitar", y: 0.5 }, { u: 0.15, v: 12.6, item: "guitar", y: 0.5 },
    { u: 13.65, v: 10.0, item: "cymbal", y: 1.0 }, { u: 13.65, v: 12.6, item: "cymbal", y: 1.0 },
    { u: 9.6, v: 10.4, item: "snare_drum" }, { u: 12.6, v: 13.6, item: "drum_pad" }, { u: 10.2, v: 14.2, item: "drumsticks", optional: true },
    // up on the mezzanine: the heavy stuff
    { u: 12.3, v: 12.9, item: "stealth_tuba", optional: true, y: UPY(0) },
    { u: 7.6, v: 14.6, item: "piano_stool", optional: true, y: UPY(0) }, { u: 4.0, v: 12.6, item: "cello", optional: true, y: UPY(0) },
    { u: 2.7, v: 15.5, item: "metronome", optional: true, y: UPY(1.26) }, { u: 10.1, v: 15.5, item: "sheet_music", optional: true, y: UPY(1.26) },
  ],
  centre: { u: 7.15, v: 11.0, item: "grand_piano", y: MEZZ.y }, joke: "BABY GRAND (STROPPY TEENAGER)",
  keeper: { u: 6.6, v: 13.3, face: [0, -1], name: "the bored rocker" },
  staff: [{ u: 3.6, v: 12.5, w: 6.2, d: 2.9 }],
  // ---- things you can DO (E): play an instrument, turn THE BIG AMP up to 11, flick the lights
  spots: [
    { u: 2.0, v: 1.35, kind: "amp", face: [1, 0.25] },
    { u: 10.7, v: 15.3, kind: "lights" },
    { u: 11.2, v: 10.8, kind: "play", what: "drums" }, { u: 11.6, v: 14.2, kind: "play", what: "drums" },
    { u: 2.4, v: 10.2, kind: "play", what: "keys" }, { u: 2.4, v: 12.2, kind: "play", what: "keys" },
    { u: 2.75, v: 14.9, kind: "play", what: "piano", y: MEZZ.y }, { u: 5.05, v: 14.9, kind: "play", what: "piano", y: MEZZ.y }, { u: 10.15, v: 14.9, kind: "play", what: "piano", y: MEZZ.y },
    { u: 11.9, v: 14.6, kind: "play", what: "harp", y: MEZZ.y }, { u: 11.3, v: 13.2, kind: "play", what: "drums", y: MEZZ.y }, { u: 1.8, v: 11.3, kind: "play", what: "marimba", y: MEZZ.y },
  ],
  decor: [
    // carpet tiles: dark, with the odd blue and purple one; a rug under each kit; hazard tape at the gap in the rail
    ...Array.from({ length: 22 }, (_, i) => D(0.4 + ((i * 5) % 13), 0.6 + ((i * 7) % 15), 1.0, 1.0, 0.02, 0.006, i % 3 ? 0x2a3f8a : 0x5a2f7a)),
    D(10.0, 8.7, 2.6, 2.2, 0.03, 0.012, 0x7a1f3a), D(10.4, 12.1, 2.6, 2.2, 0.03, 0.012, 0x1f5a6a),
    ...[0, 1, 2, 3, 4].map((k) => D(MEZZ.gap[0] + k * 0.46, MEZZ.edge + 0.06, 0.23, 0.2, MEZZ.y + 0.001, 0.008, 0xf2bd2c)),
    // a runner down the stairs, and a rug under the grand
    D(0.3, FOOT - 0.9, 1.1, 0.9, 0.02, 0.012, 0xff5ad8), D(5.2, 9.2, 4.0, 3.6, MEZZ.y + 0.001, 0.012, 0x6a1f2e),
  ],
};

/** THE BIG AMP: turn it up to 11 and, a breath later, it flattens everyone in front of it (its own floor only). */
export const AMP = { /** seconds of rising whine before it goes */ warn: 0.7, /** how far, and how wide the blast spreads either side (radians) */ range: 9, half: 0.62, /** seconds on the floor, the shove, and how long before it can go again */ down: 1.8, shove: 6, again: 14 };
/** the lights switch: how much of their sight the staff keep in the dark */
export const DARK = { sight: 0.4 };
/** you can't mash an instrument more than this often (seconds) */
export const PLAY = { every: 0.8, reach: 1.5 };

/** A thing you can use, as it stands in the world. Its number in this list is its number everywhere. */
export interface SpotAt { shop: number; kind: "amp" | "lights" | "play"; what: string; x: number; y: number; z: number; yaw: number }
export function spotsIn(placed: PlacedShop[]): SpotAt[] {
  const out: SpotAt[] = [];
  placed.forEach((s, shop) => (s.plan.spots ?? []).forEach((p) => { const [x, z] = toWorld(s, p.u, p.v); out.push({ shop, kind: p.kind, what: p.what ?? "", x, y: p.y ?? 0, z, yaw: p.face ? toYaw(p.face[0], p.face[1], s) : 0 }); }));
  return out;
}
/** A heavy thing (a heave or a drag) coming DOWN this fast flattens whoever it lands on: the piano off the mezzanine. */
export const CRUSH = { speed: 5, down: 2.4 };
