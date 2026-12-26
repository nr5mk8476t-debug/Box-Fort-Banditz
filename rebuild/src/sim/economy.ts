// (RB31.2) THE ECONOMY: every number that decides what things are worth, in ONE place. Prices, rarities, what fits a pocket, what a thing scraps into, what each
// class of shop puts on its shelves, what forts and gear cost, what it takes to win, what counts at the end. The host, the counters, the folder, the HUD and the
// simulator (tools/economy-lab.ts) all read it from here. Change a number, run the simulator, then play it.
//   BFB_MAP=city BFB_SQUARE=1 node --import tsx tools/economy-lab.ts
import type { Material, Yield, CarryTier } from "./loot.js";
import type { Rarity } from "./rarity.js";

export type ShopClass = "low" | "mid" | "high";

// ------------------------------------------------------------------------------------------------- what a thing of each rarity is worth ($, least and most)
export const WORTH: [number, number][] = [[10, 35], [40, 90], [100, 225], [250, 500], [650, 1200]];

// ------------------------------------------------------------------------------------------------- the shops
/** the chance (%) of each rarity in one place on a shelf: Blake's table */
export const ODDS: Record<ShopClass, [number, number, number, number, number]> = {
  low: [68, 28, 3.8, 0.2, 0],
  mid: [35, 43, 19, 2.8, 0.2],
  high: [10, 30, 45, 13, 2],
};
/** ... and the most of each a whole shop can hold at once, however the dice fall (rare: a share of its places) */
export const CAPS: Record<ShopClass, { rare: number; epic: number; legendary: number }> = {
  low: { rare: 0.1, epic: 1, legendary: 0 },
  mid: { rare: 0.35, epic: 2, legendary: 1 },
  high: { rare: 0.65, epic: 4, legendary: 1 },
};
/** In a place made for something BIG an uncommon thing is this much less likely: nobody should have to drag home a disappointment */
export const BIG_UNCOMMON = 0.45;
export const CLASS: Record<string, ShopClass> = { rivet: "low", bass: "mid", bowl: "mid", bearly: "mid" };

/**
 * THE GOODS of the shops that are open: one line a thing.
 *   id | NAME (new things only) | how it's carried: p pocket, h both hands, d dragged | rarity: c u r e l | price | scraps into | size (new things only: across, tall, long, m)
 * w wood, m metal, e electronics, r rubber, f fabric, l luxury. A department is where in the shop it may stand.
 */
const GOODS: Record<string, Record<string, string>> = {
  rivet: {
    hand: `claw_hammer||p|c|15|w1 m1|
      screwdriver_set||p|c|24|m2|
      tape_measure|TAPE MEASURE|p|c|18|m1|.1 .1 .06
      pliers|PLIERS|p|c|16|m1|.09 .04 .22
      chisel|CHISEL|p|c|14|w1 m1|.05 .05 .24
      hand_saw|HAND SAW|p|u|44|w1 m2|.04 .12 .34
      spirit_level|SPIRIT LEVEL (LYING)|p|u|48|m2|.06 .09 .34
      big_wrench|ADJUSTABLE WRENCH|p|u|42|m3|.1 .04 .3
      toolbox||p|u|78|m4|
      laser_level||p|r|135|e3 m2|
      tool_set||h|e|330|m9 l1|
      gold_tape|THE GOLDEN TAPE MEASURE|p|e|330|l3 m1|.08 .11 .16`,
    power: `battery_pack||p|c|30|e2|
      battery_charger|BATTERY CHARGER|p|c|27|e2|.16 .1 .14
      power_drill||p|u|65|m3 e2|
      angle_grinder|ANGLE GRINDER|p|u|74|m3 e1|.12 .12 .3
      heat_gun|HEAT GUN|p|u|52|e2 m1|.09 .2 .24
      impact_driver||p|r|115|m3 e3|
      nail_gun|NAIL GUN (LOADED)|p|r|155|m5 e1|.12 .28 .3
      circular_saw|CIRCULAR SAW|h|r|185|m6 e2|.3 .26 .34
      combo_kit||h|e|340|m5 e8|`,
    fixings: `box_of_screws||p|c|10|m1|
      nail_box|BOX OF NAILS|p|c|11|m1|.13 .08 .1
      box_of_hinges||p|c|13|m1|
      bag_of_bolts||p|c|15|m2|
      metal_brackets||p|c|16|m2|
      padlock|PADLOCK (NO KEY)|p|c|24|m2|.09 .14 .05
      drill_bits||p|u|46|m3|
      anchor_kit||p|r|105|m5|
      titanium_fasteners||p|e|265|m7 l1|`,
    paint: `paint_tin||p|c|20|m1|
      paintbrush|PAINTBRUSH|p|c|10|w1|.08 .03 .24
      masking_tape|MASKING TAPE|p|c|12|r1|.12 .05 .12
      drop_sheet|DROP SHEET|p|c|18|f1|.26 .07 .2
      roller_kit||p|u|42|w1 f1 m1|
      paint_sprayer||p|r|160|m3 r2|
      spray_system||h|e|340|m7 r3|`,
    garden: `garden_hose||p|c|25|r2|
      sprinkler||p|c|18|r1 m1|
      rubber_boots||p|c|26|r2|
      trowel|TROWEL|p|c|14|w1 m1|.08 .04 .26
      hedge_shears||p|u|45|m2 w1|
      leaf_blower||p|u|85|e2 r2 m1|
      garden_gnome|GARDEN GNOME (KNOWS WHAT YOU DID)|p|r|120|l1 r2|.18 .36 .18
      chainsaw||h|e|350|m8 e1 r2|`,
    rope: `rubber_straps||p|c|12|r1|
      rope_coil||p|c|20|f1|
      metal_chain||p|u|44|m3|
      hand_winch||p|r|125|m5|
      chain_hoist||h|e|310|m10|`,
    electrical: `extension_lead||p|c|19|r1 e1|
      light_bulbs|LIGHT BULBS (SOME)|p|c|13|e1|.2 .12 .1
      box_of_batteries||p|c|25|e2|
      power_board|POWER BOARD|p|c|22|e1 r1|.08 .05 .32
      cable_reel||p|u|56|r2 m2|
      work_light|WORK LIGHT|p|u|58|e2 m1|.2 .28 .16
      circuit_tester||p|r|110|e4|
      power_station||h|e|360|e10 m2|`,
    plumbing: `brass_fittings||p|c|21|m2|
      plunger|PLUNGER (USED)|p|c|13|w1 r1|.14 .42 .14
      shower_head|SHOWER HEAD|p|u|47|m3|.14 .1 .2
      copper_pipe||p|u|52|m4|
      gold_tap||p|r|105|m1 l1|
      shower_set||h|e|300|m6 l2|`,
    safety: `traffic_cone||p|c|22|r2|
      hard_hat|HARD HAT|p|c|24|r2|.24 .15 .28
      earmuffs|EARMUFFS|p|c|19|r1|.2 .2 .1
      safety_glasses|SAFETY GLASSES|p|c|12|r1|.16 .06 .14
      work_gloves|WORK GLOVES|p|c|15|f1|.2 .05 .22
      hi_vis|HI-VIS VEST (INVISIBLE AT NIGHT)|p|c|17|f1|.26 .06 .24
      respirator|RESPIRATOR|p|u|55|r3|.2 .16 .16
      gold_hard_hat|THE FOREMAN'S GOLDEN HARD HAT|p|e|285|l3|.24 .15 .28`,
    yard: `timber_offcuts||p|c|20|w2|
      fence_post||p|c|22|w2|
      timber_plank||h|u|70|w5|
      wooden_pallet||d|u|70|w5|
      hardwood_board||h|r|165|w6 l1|`,
    heavy: `cement_bag||h|c|34|m2|
      wheelbarrow|WHEELBARROW (WONKY)|d|u|90|m4 r1|.62 .6 1.2
      pressure_washer|PRESSURE WASHER|d|r|215|m4 r3 e1|.44 .88 .36
      air_compressor|AIR COMPRESSOR|d|r|225|m6 r1 e1|.44 .66 .78
      arc_welder||d|e|420|m7 e4|
      generator||d|e|470|m7 e6|
      cement_mixer||d|e|500|m14 r3|`,
    trophy: `staff_trophy|EMPLOYEE OF THE MONTH (MARCH 2003)|p|u|60|w1 m1|.16 .34 .16
      silver_spanner||p|r|190|m3 l1|
      platinum_spanner||h|e|370|m3 l3|`,
  },
  bass: {
    small: `guitar_picks|GUITAR PICKS|p|c|11|r1|.1 .04 .1
      guitar_strings|GUITAR STRINGS|p|c|16|m1|.14 .03 .14
      drumsticks||p|c|14|w1|
      sheet_music||p|c|10|w1|
      audio_lead||p|c|20|r1 e1|
      cowbell|COWBELL (MORE)|p|c|30|m2|.12 .16 .1
      vinyl_record|SCRATCHED RECORD|p|c|18|r1|.3 .02 .3
      maracas|MARACAS|p|c|22|w2|.2 .09 .26
      metronome||p|u|46|w2 m1|
      harmonica|HARMONICA (WARM)|p|u|50|m3|.16 .04 .05
      microphone|MICROPHONE (SPAT ON)|p|u|70|e2 m2|.07 .07 .22
      effects_pedal||p|u|78|e4|
      headphones|HEADPHONES|p|u|74|e3 r1|.2 .2 .1
      music_player|PORTABLE CD PLAYER (SKIPS)|p|u|88|e4|.14 .04 .14
      vintage_pedal|THE FUZZ OF '78|p|r|145|e6 l1|.14 .08 .2
      signed_record|SIGNED RECORD (BY SOMEBODY)|p|r|165|l2|.3 .02 .3
      gold_triangle|THE GOLDEN TRIANGLE|p|e|360|l4|.26 .26 .04
      gold_record|THE GOLD RECORD|p|l|780|l7|.32 .03 .32`,
    kit: `cymbal||p|c|35|m3|
      tambourine|TAMBOURINE|p|c|21|w1 m1|.24 .06 .24
      snare_drum||p|u|80|w2 m2|
      drum_pad||p|u|88|r4 e1|
      ukulele|UKULELE (THREE STRINGS)|p|u|82|w4|.2 .1 .56
      mixer||p|r|130|e6 m1|
      keyboard|KEYBOARD|h|r|195|e8 r1|.96 .1 .32
      guitar||h|r|175|w4 m1|
      bass_guitar|BASS GUITAR|h|r|185|w5 m1|.34 .98 .12
      saxophone|SAXOPHONE (SULTRY)|h|e|350|m6 l2|.2 .6 .28`,
    big: `piano_stool||p|u|82|w3 f1|
      dud_amp|AMP (IT BUZZES)|d|u|90|w2 e3|.7 .7 .5
      amplifier||d|r|220|m3 e7|
      speaker_cabinet||d|r|215|w6 e4|
      cello||h|r|225|w7 l1|
      drum_kit|DRUM KIT (NEIGHBOURS SOLD SEPARATELY)|d|e|470|w6 m8|1.38 1.05 .74
      stealth_tuba||d|e|420|m9 l1|
      grand_piano||d|e|500|w10 m4 l2|`,
  },
  bowl: {
    small: `bowling_pin||p|c|18|w2|
      bowling_ball||p|c|35|r3|
      bowling_shoes||p|c|23|r1 f1|
      prize_tickets||p|c|10|w1|
      bowling_glove|BOWLING GLOVE (LEFT ONLY)|p|c|20|f2|.14 .05 .2
      lane_wax|LANE WAX (NOT FOR HAIR)|p|c|15|r1|.12 .16 .12
      foam_finger|FOAM FINGER|p|c|16|r1|.18 .38 .08
      claw_teddy||p|c|32|f2|
      arcade_joystick||p|u|48|e3|
      bowling_bag|BOWLING BAG|p|u|64|f4|.24 .3 .3
      token_bucket|BUCKET OF TOKENS|p|u|74|m4|.22 .24 .22
      glow_ball|GLOW BALL|p|u|80|r3 e1|.26 .26 .26
      league_trophy|LEAGUE TROPHY (SECOND LAST)|p|r|130|m2 l1|.16 .38 .16
      pro_ball|THE HOOKMASTER 9000|p|r|180|r4 l2|.26 .26 .26
      champ_belt|CHAMPIONSHIP BELT|p|e|340|l3 f2|.3 .16 .1`,
    cabinet: `dead_cabinet|ARCADE CABINET (OUT OF ORDER)|d|u|90|w3 e2|.7 1.7 .8
      pinball_table|PINBALL TABLE (TILTED)|d|r|225|w4 e6|.7 1.3 1.2
      arcade_cabinet||d|e|450|w4 e10|`,
    pin: `big_pin|GIANT BOWLING PIN|d|u|88|w6|.6 1.6 .6
      chrome_pin|GIANT CHROME PIN|d|r|225|m10|.6 1.6 .6
      the_golden_pin||d|l|950|m4 l8|`,
  },
  bearly: {
    toy: `squeak_bean||p|c|14|r1|
      tiny_cub|TINY CUB|p|c|17|f1|.2 .22 .18
      toy_car|TOY CAR|p|c|15|m1|.12 .1 .22
      rag_doll|RAG DOLL (STARING)|p|c|26|f2|.18 .3 .1
      panic_button||p|c|28|e2|
      cuddle_cub||p|u|62|f4|
      action_figure|ACTION FIGURE (NO ACTION)|p|u|54|r3|.16 .3 .1
      board_game|BOARD GAME (PIECES MISSING)|p|u|56|w3|.3 .06 .22
      turbo_toast||p|u|72|e3|
      brick_set|BOX OF LITTLE BRICKS|p|u|84|r5|.3 .1 .24
      mystery_egg||p|u|60|r2 f1|
      rc_buggy|REMOTE CONTROL BUGGY|p|r|140|e4 r3|.26 .18 .34
      spy_bug||p|r|112|e5|
      collector_figure|COLLECTOR'S FIGURE (NEVER OPENED)|p|r|195|l2 r1|.2 .34 .12
      tiny_trophy||p|r|125|m1 l1|
      disco_frog||p|r|165|e5 l1|
      windup_buddy||h|r|190|m5 e2|
      sir_honks||h|e|390|f9 l1|
      giant_giraffe|GIANT GIRAFFE|d|e|450|f14|.4 1.76 .92
      tax_goose||h|l|900|f4 l8|`,
    prize: `king_cub||d|e|490|f16|`,
  },
};

export interface Good { id: string; name?: string; shop: string; dept: string; carry: CarryTier; rarity: Rarity; cash: number; parts: Yield; size?: [number, number, number] }
const MAT: Record<string, Material> = { w: "wood", m: "metal", e: "electronics", r: "rubber", f: "fabric", l: "luxury" };
export const LIST: Good[] = Object.entries(GOODS).flatMap(([shop, depts]) => Object.entries(depts).flatMap(([dept, text]) => text.split("\n").map((line) => {
  const [id, name, carry, grade, cash, parts, size] = line.trim().split("|");
  return { id, name: name || undefined, shop, dept, carry: ({ p: "pocket", h: "heave", d: "drag" } as Record<string, CarryTier>)[carry], rarity: "curel".indexOf(grade) as Rarity, cash: Number(cash), parts: Object.fromEntries(parts.split(" ").map((x) => [MAT[x[0]], Number(x.slice(1))])) as Yield, size: size ? (size.split(" ").map(Number) as [number, number, number]) : undefined };
})));
/** legendaries kept back for the landmarks and the posh shops: in no shop's stock yet */
export const KEPT: Record<string, number> = { golden_plunger: 750, golden_spanner: 850, golden_toilet: 1100, diamond_spanner: 1200 };

// ------------------------------------------------------------------------------------------------- forts
/** cash for each level, from the one before (index: the level you are AT), and the materials with it. Two shops' worth of errands from level 3 on */
// (RB37) Blake's proposal was 150/300/500/750 and about four times the old materials. Played out by the computer bandits, nobody won in any of 20 matches; halfway there most matches end in a win at about half an hour.
export const FORT_COST = [0, 100, 250, 425, 700, 1100];
export const FORT_PARTS: Partial<Record<Material, number>>[] = [{}, { wood: 3, metal: 2 }, { wood: 4, metal: 4, fabric: 2 }, { wood: 4, metal: 5, fabric: 3, electronics: 3 }, { wood: 5, metal: 6, fabric: 4, electronics: 4, rubber: 2 }, { metal: 6, electronics: 6, luxury: 4 }];
/** (RB37) and THINGS: from level 2 on Dave wants something you have to go and find, and hand over whole. Any ONE of the list will do, so somebody else taking the last drill never stops you.
 *  These ids, or anything at least this rare, or anything at least this dear. (test/goods.test.ts counts how many are in the shops each morning) */
export interface Wanted { name: string; /** what else will do, or where to look */ hint: string; ids?: readonly string[]; rare?: number; /** or anything with at least this price (its day price) */ worth?: number }
export const FORT_GOODS: Wanted[][] = [[], [],
  [{ name: "A Power Drill", hint: "or an Impact Driver, a Tool Set or a Combo Kit", ids: ["power_drill", "impact_driver", "tool_set", "combo_kit"] }],
  [{ name: "Building Gear", hint: "a grinder, nail gun, circular saw, chainsaw, plank or cement mixer", ids: ["angle_grinder", "nail_gun", "circular_saw", "chainsaw", "timber_plank", "hardwood_board", "cement_mixer"] }],
  [{ name: "Something Valuable", hint: "any one thing priced $150 or more by day", worth: 150 }],
  [{ name: "A Treasure", hint: "anything EPIC or LEGENDARY", rare: 3 }, { name: "Another Treasure", hint: "the tycoon has two", rare: 3 }]];
/** what Penny pays on top by fort level: the whole of it, not added to the one before (index 0 is not used); and level 6's extra on epic and legendary things */
export const BONUS = [0, 0, 0, 0.05, 0.1, 0.15, 0.2], PREMIUM = 0.25;

/** (RB37) THE NIGHT SHIFT: a thing first taken off its shelf at night sells for this many times its price, whenever it is sold and whoever ends up with it. Only what PENNY pays: scrap, bounties and rewards are what they always were */
export const NIGHT = { pays: 2 };
// ------------------------------------------------------------------------------------------------- winning
/** FILTHY RICH: this much cash in hand and a fort of this level, both at once */
export const WIN = { cash: 2000, level: 5 };
/** when time runs out: what a unit of each material counts for, the share of your gear's price, and how many times what went into your fort.
 *  A fort counts for exactly what it cost: a last-minute upgrade can't make anybody richer. */
export const FINAL = { mats: { wood: 5, metal: 5, electronics: 7, rubber: 5, luxury: 28, fabric: 6 } as Record<Material, number>, gear: 0.4, fort: 1 };

// ------------------------------------------------------------------------------------------------- what the merchants charge
export const GEAR_PRICE: Record<string, number> = { pads: 100, shoes: 150, springs: 175, backpack: 225, skates: 250, belt: 325, sack: 400, trolley: 550 };
export const TRICK_PRICE: Record<string, number> = { peel: 5, marbles: 10, chicken: 10, horn: 10 };

// ------------------------------------------------------------------------------------------------- the market (ready for events: nothing changes it yet)
/** A price change for a while: "instruments pay 40% more". Everything that shows or pays a price goes through `priceOf`, so an event only has to set this (on the host, sent to all). */
export interface Market { shop?: Record<string, number>; material?: Partial<Record<Material, number>> }
export const market: Market = {};
export function priceOf(k: { cash: number; shop: string; salvage: Yield }): number {
  let x = market.shop?.[k.shop] ?? 1;
  if (market.material) for (const m of Object.keys(market.material) as Material[]) if (k.salvage[m]) x *= market.material[m]!;
  return x === 1 ? k.cash : Math.round(k.cash * x);
}
