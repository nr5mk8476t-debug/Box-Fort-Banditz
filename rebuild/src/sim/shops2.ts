// The other eight shops (RB7), from the same brief (docs/rebuild/shops-plan.md) and in the same form as the first
// four in shops.ts: drawn as you walk in, `u` to your right, `v` into the shop. Every one is measured by the same
// checks (sim/shopcheck.ts, test/shops.test.ts) before it is dressed.
import { F, wall, SHOPS, type ShopPlan } from "./shops.js";
import { NEW_SHOPS } from "./shops3.js";
import { RIVET } from "./shops4.js";
import { BOLT } from "./shops5.js";
import { BASS } from "./shops6.js"; // (RB20: BASS & DISORDER is the music shop with the mezzanine now) // (RB19: BOLT FROM THE BLUE is the mechanic's now)

/** a waist-high partition: it blocks your feet, not the keeper's eyes */
const half = (u: number, v: number, w: number, d: number) => wall(u, v, w, d, 1.2);

export const WHEELIE: ShopPlan = {
  id: "wheelie", name: "WHEELIE DODGY CYCLES", tier: "low", kind: "bicycles", layout: "showroom loop", W: 14, D: 18,
  doors: [
    { side: "front", at: 7.0, w: 2.6, kind: "entrance", name: "entrance" },
    { side: "back", at: 7.0, w: 3.0, kind: "roller", name: "roller door to the service yard" },
  ],
  fixtures: [
    F("rack", 0, 3.0, 0.8, 8.0, 2.2, "TYRE WALL"),
    F("shelf", 13.2, 4.0, 0.8, 6.0, 2.0, "ACCESSORIES"),
    // four low display stands: the loop goes round them, the middle aisle between
    F("island", 3.0, 4.2, 2.6, 1.4, 0.5, "BIKES"), F("island", 8.4, 4.2, 2.6, 1.4, 0.5, "BIKES"),
    F("island", 3.0, 8.6, 2.6, 1.4, 0.5, "BIKES"), F("island", 8.4, 8.6, 2.6, 1.4, 0.5, "KIDS' BIKES"),
    F("counter", 10.4, 1.5, 3.4, 0.9, 1.0, "TILL"),
    // the repair bay at the back, behind a half-height partition
    half(0, 12.6, 4.4, 0.2), half(9.6, 12.6, 4.4, 0.2),
    F("bench", 0, 16.8, 4.0, 1.2, 0.9, "REPAIRS"),
    F("crate", 11.8, 15.8, 1.6, 1.6, 0.9, "CRATES"),
  ],
  loot: [
    { u: 0.4, v: 4.4, item: "tyre", y: 0.9 }, { u: 0.4, v: 9.2, item: "tyre", y: 0.9 },
    { u: 13.6, v: 4.8, item: "inner_tube", y: 1.0 }, { u: 13.6, v: 7.0, item: "bike_chain", y: 1.0 }, { u: 13.6, v: 9.2, item: "bike_light", y: 1.0 },
    { u: 4.3, v: 4.9, item: "bike_wheel", y: 0.55 }, { u: 9.7, v: 9.3, item: "bike_frame", y: 0.55 },
    { u: 1.6, v: 17.3, item: "bike_chain", y: 0.95 },
    { u: 12.6, v: 16.6, item: "packing_crate", optional: true, y: 0.95 },
  ],
  centre: { u: 7.0, v: 14.6, item: "the_third_wheel" }, joke: "THE THIRD WHEEL",
  keeper: { u: 12.1, v: 0.75, face: [-0.5, 1], name: "the bike mechanic" },
  staff: [{ u: 10.2, v: 0, w: 3.8, d: 1.5 }],
};

export const ROCKER: ShopPlan = {
  id: "rocker", name: "OFF YOUR ROCKER", tier: "low", kind: "second-hand furniture", layout: "connected room displays", W: 18, D: 16,
  doors: [
    { side: "front", at: 3.0, w: 2.4, kind: "entrance", name: "entrance" },
    { side: "back", at: 13.0, w: 3.0, kind: "loading", name: "loading door" },
    { side: "left", at: 12.4, w: 1.6, kind: "side", name: "side exit" },
  ],
  fixtures: [
    F("counter", 5.4, 1.5, 3.2, 0.9, 1.0, "CHECKOUT"),
    // three staged rooms, split by low partitions with a gap in each: living, dining, office
    half(6.0, 4.0, 0.2, 2.4), half(6.0, 8.6, 0.2, 2.4), half(12.0, 4.0, 0.2, 2.4), half(12.0, 8.6, 0.2, 2.4),
    F("seat", 1.4, 5.0, 2.4, 1.0, 0.8, "LIVING ROOM"), F("table", 8.0, 6.6, 2.0, 1.2, 0.8, "DINING ROOM"), F("table", 14.0, 5.2, 2.4, 1.0, 0.8, "THE OFFICE"),
    F("shelf", 17.2, 4.0, 0.8, 5.0, 2.0, "ODDS AND ENDS"),
    // the back: flat-pack piles and the sorting bench
    F("crate", 1.0, 14.0, 2.4, 1.6, 1.0, "FLAT-PACK"), F("crate", 5.6, 14.4, 2.0, 1.4, 1.0, "FLAT-PACK"),
    F("bench", 15.4, 13.2, 2.6, 1.0, 0.9, "SORTING"),
    F("rack", 4.6, 12.4, 4.0, 0.6, 2.2, "WARDROBES"),
  ],
  loot: [
    { u: 17.5, v: 4.8, item: "cuckoo_clock", y: 1.0 }, { u: 17.5, v: 8.0, item: "award_trophy", y: 1.0 },
    { u: 3.0, v: 7.2, item: "armchair" }, { u: 9.0, v: 7.2, item: "chair_feet", y: 0.85 }, { u: 9.0, v: 9.4, item: "wooden_chair" },
    { u: 15.2, v: 5.7, item: "desk_lamp", y: 0.85 }, { u: 14.0, v: 9.6, item: "bookshelf" },
    { u: 2.2, v: 14.8, item: "flatpack_box", y: 1.05 }, { u: 6.6, v: 15.1, item: "flatpack_box", y: 1.05 },
  ],
  centre: { u: 3.2, v: 10.4, item: "slightly_haunted_recliner" }, joke: "SLIGHTLY HAUNTED",
  keeper: { u: 7.0, v: 0.75, face: [0.3, 1], name: "the furniture man" },
  staff: [{ u: 5.2, v: 0, w: 3.6, d: 1.5 }],
};


export const BOARD_SILLY: ShopPlan = {
  id: "boardsilly", name: "BOARD SILLY", tier: "mid", kind: "skate and street sports", layout: "diagonal", W: 16, D: 16,
  doors: [
    { side: "front", at: 2.6, w: 2.8, kind: "entrance", name: "corner entrance" },
    { side: "right", at: 13.4, w: 2.8, kind: "loading", name: "side loading door" },
  ],
  fixtures: [
    F("rack", 0, 5.0, 0.6, 6.0, 2.2, "DECKS"),
    F("shelf", 15.2, 2.0, 0.8, 7.0, 2.0, "SHOES AND PADS"),
    // three display benches stepping across the shop: the way through is a zigzag, with a short cut round each
    F("bench", 5.4, 3.6, 2.2, 1.0, 0.9, "BOARDS"), F("bench", 8.2, 6.8, 2.2, 1.0, 0.9, "WHEELS"), F("bench", 11.0, 10.0, 2.2, 1.0, 0.9, "PADS"),
    F("counter", 9.2, 1.5, 3.4, 0.9, 1.0, "TILL"),
    // the assembly workshop at the back
    half(0, 12.4, 6.0, 0.2),
    F("bench", 0.8, 14.8, 4.0, 1.0, 0.9, "ASSEMBLY"),
  ],
  loot: [
    { u: 0.3, v: 6.0, item: "skate_deck", y: 1.0 }, { u: 0.3, v: 9.6, item: "skate_deck", y: 1.0 },
    { u: 6.4, v: 4.0, item: "high_tops", y: 0.95 }, { u: 9.2, v: 7.2, item: "skate_wheels", y: 0.95 }, { u: 12.0, v: 10.4, item: "skate_trucks", y: 0.95 },
    { u: 15.5, v: 3.6, item: "high_tops", y: 1.0 }, { u: 15.5, v: 7.4, item: "light_up_helmet", y: 1.0 },
    { u: 2.6, v: 15.2, item: "skate_trucks", y: 0.95 }, { u: 4.0, v: 15.2, item: "skate_wheels", y: 0.95 },
  ],
  centre: { u: 4.6, v: 9.6, item: "the_commuter" }, joke: "THE COMMUTER",
  keeper: { u: 10.9, v: 0.75, face: [-0.3, 1], name: "the skater" },
  staff: [{ u: 9.0, v: 0, w: 3.8, d: 1.5 }],
};


export const CARAT: ShopPlan = {
  id: "carat", name: "CARAT & RUN", tier: "high", kind: "jewellery", layout: "central island, perimeter route", W: 18, D: 18,
  doors: [
    { side: "front", at: 9.0, w: 2.2, kind: "entrance", name: "recessed entrance" },
    { side: "back", at: 15.6, w: 2.0, kind: "loading", name: "controlled rear entrance" },
  ],
  fixtures: [
    // the horseshoe counter, open to the back: the jeweller stands inside it
    F("counter", 5.6, 5.0, 6.8, 0.9, 1.0, "JEWELLERY"), F("counter", 5.6, 5.9, 0.9, 4.4, 1.0, "RINGS"), F("counter", 11.5, 5.9, 0.9, 4.4, 1.0, "NECKLACES"),
    F("case", 0, 2.0, 0.6, 4.0, 2.0, "SILVER"), F("case", 17.4, 3.0, 0.6, 8.0, 2.0, "DISPLAY"),
    // the private appointment room
    wall(0, 7.0, 4.4, 0.2), wall(0, 11.0, 4.4, 0.2), wall(4.2, 7.2, 0.2, 1.0), wall(4.2, 9.8, 0.2, 1.2),
    F("table", 1.0, 8.6, 1.6, 1.2, 0.8, "APPOINTMENTS"),
    // the back: the stockroom, and a service corridor with a corner in it
    wall(0, 13.6, 12.4, 0.2), wall(14.6, 13.6, 3.4, 0.2),
    wall(8.0, 13.8, 0.2, 1.4), wall(8.0, 16.8, 0.2, 1.2),
    F("shelf", 0, 14.4, 0.8, 3.0, 2.0, "STOCK"),
    wall(12.2, 15.6, 1.6, 0.2),
  ],
  loot: [
    { u: 7.2, v: 5.4, item: "diamond_ring", y: 1.05 }, { u: 10.8, v: 5.4, item: "diamond_ring", y: 1.05 },
    { u: 11.9, v: 8.0, item: "pearl_necklace", y: 1.05 }, { u: 6.0, v: 8.0, item: "gold_chain", y: 1.05 },
    { u: 0.3, v: 4.0, item: "silver_candelabra", y: 1.0 }, { u: 17.7, v: 6.0, item: "display_lamp", y: 1.0 }, { u: 17.7, v: 9.6, item: "silver_candelabra", y: 1.0 },
    { u: 1.8, v: 9.2, item: "pearl_necklace", optional: true, y: 0.85 },
    { u: 0.4, v: 15.8, item: "gold_chain", optional: true, y: 1.0 },
  ],
  centre: { u: 9.0, v: 12.0, item: "diamond_pigeon" }, joke: "THE DIAMOND PIGEON",
  keeper: { u: 9.0, v: 7.6, face: [0, -1], name: "the jeweller" },
  guard: { u: 13.4, v: 1.6, face: [-1, 0.3], name: "the guard" },
  staff: [{ u: 6.5, v: 5.9, w: 5.0, d: 4.4 }],
};

export const SOFA: ShopPlan = {
  id: "sofa", name: "SOFA SO GOOD", tier: "high", kind: "designer furniture", layout: "gallery of connected suites", W: 22, D: 18,
  doors: [
    { side: "front", at: 11.0, w: 2.6, kind: "entrance", name: "entrance" },
    { side: "back", at: 6.0, w: 3.2, kind: "loading", name: "loading doors" },
  ],
  fixtures: [
    F("counter", 14.6, 1.5, 3.6, 0.9, 1.0, "RECEPTION"),
    // three suites round a central passage: low screens with a gap in each, and one suite standing in the passage
    half(7.0, 4.0, 0.2, 3.0), half(7.0, 9.6, 0.2, 3.4), half(15.0, 4.0, 0.2, 3.0), half(15.0, 9.6, 0.2, 3.4),
    F("seat", 1.6, 5.0, 3.0, 1.1, 0.8, "SUITE ONE"), F("table", 2.6, 9.2, 1.6, 1.6, 0.7, "COFFEE TABLE"),
    F("seat", 17.4, 5.0, 3.0, 1.1, 0.8, "SUITE TWO"), F("table", 17.8, 9.6, 1.6, 1.6, 0.7, "COFFEE TABLE"),
    F("seat", 9.8, 7.4, 2.4, 1.0, 0.8, "SUITE THREE"),
    F("shelf", 21.4, 4.0, 0.6, 8.0, 2.0, "SAMPLES"),
    // packaging and dispatch at the back, with two ways in from the showroom
    wall(0, 13.4, 2.0, 0.2), wall(5.2, 13.4, 8.6, 0.2), wall(17.0, 13.4, 5.0, 0.2),
    F("crate", 11.4, 15.6, 2.4, 1.6, 1.0, "PACKAGING"), F("crate", 18.6, 15.2, 2.0, 1.6, 1.0, "DISPATCH"),
  ],
  loot: [
    { u: 21.7, v: 5.2, item: "premium_fittings", y: 1.0 }, { u: 21.7, v: 10.4, item: "premium_fittings", y: 1.0 },
    { u: 3.4, v: 10.0, item: "sculptural_lamp", y: 0.75 }, { u: 18.6, v: 10.4, item: "sculptural_lamp", y: 0.75 },
    { u: 5.0, v: 7.0, item: "designer_chair" }, { u: 16.6, v: 8.0, item: "designer_chair" },
    { u: 11.0, v: 10.6, item: "designer_cabinet" },
    { u: 15.4, v: 16.4, item: "designer_cabinet", optional: true },
  ],
  centre: { u: 11.0, v: 3.8, item: "the_executive_chair" }, joke: "THE EXECUTIVE CHAIR",
  keeper: { u: 16.4, v: 0.75, face: [-0.6, 1], name: "the design consultant" },
  guard: { u: 7.6, v: 1.6, face: [1, 0.4], name: "the guard" },
  staff: [{ u: 14.4, v: 0, w: 4.0, d: 1.5 }],
};

export const RICH_SOUNDS: ShopPlan = {
  id: "richsounds", name: "RICH SOUNDS, POOR DECISIONS", tier: "high", kind: "luxury home cinema", layout: "demonstration-room circuit", W: 20, D: 18,
  doors: [
    { side: "front", at: 10.0, w: 2.4, kind: "entrance", name: "entrance" },
    { side: "back", at: 17.4, w: 2.2, kind: "staff", name: "rear exit through the component store" },
  ],
  fixtures: [
    F("island", 2.0, 1.8, 3.0, 1.2, 1.0, "HI-FI"),
    F("counter", 14.0, 1.5, 3.6, 0.9, 1.0, "RECEPTION"),
    // two demonstration rooms either side of the corridor; each opens to the front and into the corridor
    wall(0, 5.0, 2.4, 0.2), wall(5.0, 5.0, 2.7, 0.2), wall(7.5, 5.2, 0.2, 2.2), wall(7.5, 9.8, 0.2, 2.2), wall(0, 12.0, 7.7, 0.2),
    wall(12.3, 5.0, 2.7, 0.2), wall(17.6, 5.0, 2.4, 0.2), wall(12.3, 5.2, 0.2, 2.2), wall(12.3, 9.8, 0.2, 2.2), wall(12.3, 12.0, 7.7, 0.2),
    F("seat", 2.0, 9.8, 3.0, 1.0, 0.8, "DEMO ROOM A"), F("seat", 15.0, 9.8, 3.0, 1.0, 0.8, "DEMO ROOM B"),
    // the testing bench behind glass, and the secure component store with the way out
    half(0, 13.8, 5.0, 0.2),
    F("bench", 0.5, 16.6, 4.0, 1.0, 0.9, "TEST BENCH"),
    wall(12.0, 12.2, 0.2, 1.4), wall(12.0, 15.8, 0.2, 2.2),
    F("shelf", 19.2, 13.0, 0.8, 3.0, 2.0, "COMPONENTS"),
  ],
  loot: [
    { u: 3.0, v: 2.2, item: "remote_control", y: 1.05 }, { u: 4.4, v: 2.4, item: "gold_turntable", y: 1.05 },
    { u: 3.5, v: 10.2, item: "projector", y: 0.85 }, { u: 1.2, v: 7.0, item: "hifi_amp" },
    { u: 16.0, v: 7.2, item: "acoustic_foam" }, { u: 18.6, v: 8.6, item: "premium_speaker" },
    { u: 2.4, v: 17.0, item: "projector", y: 0.95 },
    { u: 19.5, v: 14.2, item: "remote_control", optional: true, y: 1.0 },
  ],
  centre: { u: 9.0, v: 15.0, item: "neighbour_remover" }, joke: "NEIGHBOUR REMOVER 9000",
  keeper: { u: 15.8, v: 0.75, face: [-0.5, 1], name: "the home cinema consultant" },
  guard: { u: 6.6, v: 3.4, face: [1, 0.2], name: "the guard" },
  staff: [{ u: 13.8, v: 0, w: 4.0, d: 1.5 }],
};

/** the second batch, and every shop (the third batch, RB11, is shops3.ts) */
export const MORE_SHOPS: ShopPlan[] = [WHEELIE, ROCKER, BASS, BOARD_SILLY, BOLT, CARAT, SOFA, RICH_SOUNDS];
import {toyFixtures, DECK} from "./toy.js";
export const BEARLY: ShopPlan = {
  id:"bearly", name:"BEARLY LEGAL", tier:"mid", kind:"toy store", layout:"two floors and a claw arcade", W:22,D:20,
  shed:8.8, paint:0xa54638,ground:0x457987,sign:{board:"#152940",ink:"#ffb342"},
  windows:[{at:5,w:8,sill:.55,head:3.1},{at:17,w:8,sill:.55,head:3.1}],
  doors:[{side:"front",at:11,w:3.6,kind:"entrance",name:"entrance"},
    {side:"back",at:4,w:3,kind:"roller",name:"returns"}],
  fixtures: toyFixtures,
  loot:[...[2.7,3.6,4.35].map(u=>({u,v:5.4,y:DECK+1,item:"action_figure"})), ...[17.5,18.5,19.5].map(u=>({u,v:16.95,y:DECK+1,item:"tiny_trophy"})),...[1.5,2.5,3.5].map(u=>({u,v:4.5,y:.6,item:"tiny_trophy"})),
    ...[17.5,18.5,19.5].map(u=>({u,v:16.5,y:.6,item:"tiny_trophy"})),
    ...[8.5,9.5,10.5,11.5,12.5].map(u=>({u,v:18.9,y:.65,item:"tiny_trophy"})),
    {u:1.15,v:11.6,y:0,item:"giant_giraffe",room:[1.0,1.1]},{u:1.0,v:14.25,y:0,item:"rocking_horse"},{u:19.8,v:14.9,y:0,room:[1.0,1.1],item:"rocking_horse"}], // (RB37: too tall for any shelf: he has the corner)
  centre:{u:8,v:7.6,item:"king_cub"},joke:"NO REFUNDS. NO HUGS.",jokeY:5.7,
  keeper:{u:14,v:7.7,face:[-1,-.4],name:"Grizzly Gus"},staff:[{u:16,v:1,w:4,d:2}],
  spots:[{u:11,v:3.72,y:DECK,kind:"play",what:"claw"},{u:19.7,v:4.7,kind:"play",what:"sling"}],
};
export const ALL_SHOPS: ShopPlan[] = [...SHOPS, ...MORE_SHOPS, ...NEW_SHOPS, RIVET, BEARLY];
