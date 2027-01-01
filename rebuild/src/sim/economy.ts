// (RB31.2) THE ECONOMY: every number that decides what things are worth, in ONE place. Prices, rarities, what fits a pocket, what a thing scraps into, what each
// class of shop puts on its shelves, what forts and gear cost, what it takes to win, what counts at the end. The host, the counters, the folder, the HUD and the
// simulator (tools/economy-lab.ts) all read it from here. Change a number, run the simulator, then play it.
//   BFB_MAP=city BFB_SQUARE=1 node --import tsx tools/economy-lab.ts
import type { Material, Yield, CarryTier } from "./loot.js";
import type { Rarity } from "./rarity.js";

export type ShopClass = "low" | "mid" | "high";

// ------------------------------------------------------------------------------------------------- what a thing of each rarity is worth ($, least and most)
export const WORTH: [number, number][] = [[4, 14], [16, 36], [180, 300], [360, 560], [750, 1200]];

// ------------------------------------------------------------------------------------------------- the shops
/** (RB38.2, Blake: "I envision filling your pockets with cheap, low-rarity items, then dragging home a good piece of loot.") Two kinds of place, and nothing crosses over:
 *   a SHELF holds something for a pocket: common or uncommon, a few dollars and a bit of scrap;
 *   a PRIZE place, on the floor, holds something you drag or wheel home: rare, epic, or (hardly ever) legendary. That is what the trip was for.
 *  (RB39.2: at the posh end a prize is as likely epic as rare. Its two shops are 128 m from anybody and being seen with the prize is two stars; at two rares to one epic, an armchair from round the corner paid better by the minute)
 *  The chance (%) of common and uncommon on a shelf, and of rare and epic in a prize place, by the class of shop. Legendary is by the SHOP, not the class: LEGENDS */
export const ODDS: Record<ShopClass, [number, number, number, number, number]> = { low: [70, 30, 90, 10, 0], mid: [55, 45, 80, 20, 0], high: [35, 65, 50, 50, 0] };
/** ... and the most epics and legendaries a whole shop can hold at once, however the dice fall; and the share of its prize places with nothing in them this match (a small shop's own rule is SMALL_BARE) */
export const CAPS: Record<ShopClass, { epic: number }> = { low: { epic: 1 }, mid: { epic: 2 }, high: { epic: 4 } };
export const BARE = 0.2;
/** (RB39) A shop's class is its PLAN's `tier`, and nowhere else: its looks, its staff and its stock all read that one word. (It used to be written here a second time, and a shop left out of the list was quietly stocked as a cheap one.)
 *
 *  THE SHOPS THAT MAY EVER HOLD A LEGENDARY, by name, and the chance (%) that a prize place of theirs that could hold one does. A shop that isn't in this list never has one, whatever its class or its goods.
 *  Blake, RB39: "Make these explicit shop-specific permissions. Do not accidentally enable legendary spawning in every compact business." The two posh small shops start at what the toy shop has. */
export const LEGENDS: Record<string, number> = { bass: 3, bowl: 3, bearly: 3, tock: 3, crust: 3 };
/** (RB39, Blake) A SMALL SHOP'S PRIZE ISN'T ALWAYS IN. Every morning one in four of them has nothing where its best thing stands. They are bare by ROUND: the shops you'd do on one walk. At most one of a round is bare at once, so
 *  there is always somewhere next door. Three shops to a round, and three mornings in four one of the three: a quarter each. The cheap things are there every morning */
export const ROUNDS: Record<string, string[]> = { north: ["pawn", "suds", "tock"], west: ["cheap", "battery", "reel"], east: ["grind", "sole", "flash"], south: ["stan", "snip", "crust", "gilded"] /* (RB43: and the arcade: four of them, so one is bare every morning. The other three new ones have no prize at all) */ };
export const SMALL_BARE = 0.25;

/**
 * THE GOODS of the shops that are open: one line a thing.
 *   id | NAME (new things only) | how it's carried: p pocket, h both hands, d dragged | rarity: c u r e l | price | scraps into | size (new things only: across, tall, long, m)
 * w wood, m metal, e electronics, r rubber, f fabric, l luxury. A department is where in the shop it may stand.
 */
const GOODS: Record<string, Record<string, string>> = {
  rivet: {
    hand: `claw_hammer||p|c|6|w1 m1|
      screwdriver_set||p|c|10|m2|
      tape_measure|TAPE MEASURE|p|c|7|m1|.1 .1 .06
      pliers|PLIERS|p|c|6|m1|.09 .04 .22
      chisel|CHISEL|p|c|6|w1 m1|.05 .05 .24
      hand_saw|HAND SAW|p|u|17|w1 m2|.04 .12 .34
      spirit_level|SPIRIT LEVEL (LYING)|p|u|18|m2|.06 .09 .34
      big_wrench|ADJUSTABLE WRENCH|p|u|17|m3|.1 .04 .3
      laser_level||p|u|30|e2 m2|
      gold_tape|TAPE MEASURE (SPRAYED GOLD)|p|u|36|m1|.08 .11 .16
      tool_chest|ROLLER TOOL CHEST (FULL)|d|r|240|m9 r1|.72 .98 .48`,
    power: `battery_pack||p|c|12|e2|
      battery_charger|BATTERY CHARGER|p|c|11|e2|.16 .1 .14
      power_drill||p|u|24|m1 e2|
      angle_grinder|ANGLE GRINDER|p|u|26|m2 e1|.12 .12 .3
      heat_gun|HEAT GUN|p|u|20|e2 m1|.09 .2 .24
      impact_driver||p|u|28|e2 m2|
      nail_gun|NAIL GUN (LOADED)|p|u|32|m3 e1|.12 .28 .3
      table_saw|TABLE SAW|d|r|225|m7 e2|.8 .92 .72`,
    fixings: `box_of_screws||p|c|4|m1|
      nail_box|BOX OF NAILS|p|c|4|m1|.13 .08 .1
      box_of_hinges||p|c|5|m1|
      bag_of_bolts||p|c|6|m2|
      metal_brackets||p|c|6|m2|
      padlock|PADLOCK (NO KEY)|p|c|10|m2|.09 .14 .05
      drill_bits||p|u|18|m3|
      anchor_kit||p|u|27|m4|
      titanium_fasteners||p|u|36|m3 l1|`,
    paint: `paint_tin||p|c|8|m1|
      paintbrush|PAINTBRUSH|p|c|4|w1|.08 .03 .24
      masking_tape|MASKING TAPE|p|c|5|r1|.12 .05 .12
      drop_sheet|DROP SHEET|p|c|7|f1|.26 .07 .2
      roller_kit||p|u|17|w1 f1 m1|
      paint_sprayer||p|u|32|m2 r2|`,
    garden: `sprinkler||p|c|7|r1 m1|
      rubber_boots||p|c|10|r2|
      trowel|TROWEL|p|c|6|w1 m1|.08 .04 .26
      hedge_shears||p|u|18|m2 w1|
      garden_gnome|GARDEN GNOME (KNOWS WHAT YOU DID)|p|u|29|r2|.18 .36 .18
      ride_mower|RIDE-ON MOWER (KEYS IN IT)|d|e|460|m10 r3 e1|.8 1.05 1.35`,
    rope: `rubber_straps||p|c|5|r1|
      rope_coil||p|c|8|f1|
      metal_chain||p|u|17|m3|
      hand_winch||p|u|29|m4|`,
    electrical: `extension_lead||p|c|8|r1 e1|
      light_bulbs|LIGHT BULBS (SOME)|p|c|5|e1|.2 .12 .1
      box_of_batteries||p|c|10|e2|
      power_board|POWER BOARD|p|c|9|e1 r1|.08 .05 .32
      cable_reel||p|u|21|r1 m2|
      work_light|WORK LIGHT|p|u|21|e2 m1|.2 .28 .16
      circuit_tester||p|u|28|e4|
      cable_drum|DRUM OF COPPER CABLE|d|r|220|w3 r2 m5|.56 .9 .9`,
    plumbing: `brass_fittings||p|c|8|m2|
      plunger|PLUNGER (USED)|p|c|5|w1|.14 .42 .14
      shower_head|SHOWER HEAD|p|u|18|m3|.14 .1 .2
      gold_tap|TAP (GOLD-EFFECT)|p|u|27|m1|
      posh_bath|BATH (WITH FEET)|d|r|210|m9|.78 .68 1.5
      copper_boiler|COPPER BOILER|d|e|430|m13|.62 1.45 .62`,
    safety: `hard_hat|HARD HAT|p|c|10|r2|.24 .15 .28
      earmuffs|EARMUFFS|p|c|8|r1|.2 .2 .1
      safety_glasses|SAFETY GLASSES|p|c|5|r1|.16 .06 .14
      work_gloves|WORK GLOVES|p|c|6|f1|.2 .05 .22
      hi_vis|HI-VIS VEST (INVISIBLE AT NIGHT)|p|c|7|f1|.26 .06 .24
      respirator|RESPIRATOR|p|u|20|r3|.2 .16 .16
      gold_hard_hat|FOREMAN'S HARD HAT (SPRAYED GOLD)|p|u|36|m3|.24 .15 .28`,
    yard: `timber_offcuts||p|c|8|w2|
      lumber_stack|GOOD HARDWOOD (A STACK OF IT)|d|r|200|w12|.9 .55 1.5
      door_wedge|DOOR WEDGE|p|c|6|w1|.06 .05 .16
      wood_glue|WOOD GLUE|p|c|8|r1|.08 .2 .08
      bird_box|BIRD BOX (VACANT)|p|u|24|w4|.18 .28 .2`,
    heavy: `pressure_washer|PRESSURE WASHER|d|r|225|m4 r3 e1|.44 .88 .36
      air_compressor|AIR COMPRESSOR|d|r|235|m6 r1 e1|.44 .66 .78
      arc_welder||d|e|390|m7 e4|
      generator||d|e|440|m7 e6|
      cement_mixer||d|e|500|m14 r3|.86 1.26 1.52
      copper_barrow|BARROW OF COPPER PIPE|d|r|260|m11|.66 .8 1.3`,
    trophy: `staff_trophy|EMPLOYEE OF THE MONTH (MARCH 2003)|p|u|22|w1 m1|.16 .34 .16`,
  },
  bass: {
    small: `guitar_picks|GUITAR PICKS|p|c|4|r1|.1 .04 .1
      guitar_strings|GUITAR STRINGS|p|c|6|m1|.14 .03 .14
      drumsticks||p|c|6|w1|
      sheet_music||p|c|4|w1|
      audio_lead||p|c|8|r1 e1|
      cowbell|COWBELL (MORE)|p|c|12|m2|.12 .16 .1
      vinyl_record|SCRATCHED RECORD|p|c|7|r1|.3 .02 .3
      maracas|MARACAS|p|c|9|w2|.2 .09 .26
      metronome||p|u|18|w2 m1|
      harmonica|HARMONICA (WARM)|p|u|19|m3|.16 .04 .05
      microphone|MICROPHONE (SPAT ON)|p|u|25|e1 m2|.07 .07 .22
      effects_pedal||p|u|27|e3|
      headphones|HEADPHONES|p|u|26|e2 r1|.2 .2 .1
      music_player|PORTABLE CD PLAYER (SKIPS)|p|u|30|e3|.14 .04 .14
      vintage_pedal|THE FUZZ OF '78|p|u|31|e3 l1|.14 .08 .2
      signed_record|SIGNED RECORD (BY SOMEBODY)|p|u|33|l1|.3 .02 .3
      gold_triangle|TRIANGLE (GOLD PAINT)|p|u|36|m3|.26 .26 .04`,
    kit: `cymbal||p|c|14|m2|
      tambourine|TAMBOURINE|p|c|8|w1 m1|.24 .06 .24
      snare_drum||p|u|28|w1 m2|
      ukulele|UKULELE (THREE STRINGS)|p|u|29|w3|.2 .1 .56`,
    big: `amplifier||d|r|215|m3 e7|
      speaker_cabinet||d|r|210|w6 e4|
      cello||d|r|230|w7 l1|
      drum_kit|DRUM KIT (NEIGHBOURS SOLD SEPARATELY)|d|e|450|w6 m8|1.38 1.05 .74
      stealth_tuba||d|e|400|m9 l1|
      grand_piano||d|e|540|w10 m4 l2|
      flight_case|GUITAR IN A FLIGHT CASE|d|r|250|w4 m4 l1|.5 .46 1.25
      gold_gramophone|THE GOLDEN GRAMOPHONE|d|l|950|m4 l8|.8 1.4 .8`,
  },
  bowl: {
    small: `bowling_pin||p|c|7|w2|
      bowling_ball||p|c|14|r2|
      bowling_shoes||p|c|9|r1 f1|
      prize_tickets||p|c|4|w1|
      bowling_glove|BOWLING GLOVE (LEFT ONLY)|p|c|8|f2|.14 .05 .2
      lane_wax|LANE WAX (NOT FOR HAIR)|p|c|6|r1|.12 .16 .12
      foam_finger|FOAM FINGER|p|c|6|r1|.18 .38 .08
      claw_teddy||p|c|13|f2|
      arcade_joystick||p|u|18|e3|
      bowling_bag|BOWLING BAG|p|u|23|f3|.24 .3 .3
      token_bucket|BUCKET OF TOKENS|p|u|26|m3|.22 .24 .22
      glow_ball|GLOW BALL|p|u|28|r2 e1|.26 .26 .26
      league_trophy|LEAGUE TROPHY (SECOND LAST)|p|u|30|m2 l1|.16 .38 .16
      pro_ball|THE HOOKMASTER 9000 (CHIPPED)|p|u|34|r3|.26 .26 .26`,
    cabinet: `pinball_table|PINBALL TABLE (TILTED)|d|r|235|w4 e6|.7 1.3 1.2
      arcade_cabinet||d|e|460|w4 e10|
      claw_machine|CLAW MACHINE (RIGGED)|d|e|480|m6 e7|.9 1.85 .85`,
    pin: `chrome_pin|GIANT CHROME PIN|d|r|225|m10|.6 1.6 .6
      the_golden_pin||d|l|950|m4 l8|
      ball_return|BALL RETURN (KEEPS THEM)|d|r|210|m7 r2|.7 .75 1.2`,
  },
  bearly: {
    toy: `squeak_bean||p|c|6|r1|
      tiny_cub|TINY CUB|p|c|7|f1|.2 .22 .18
      toy_car|TOY CAR|p|c|6|m1|.12 .1 .22
      rag_doll|RAG DOLL (STARING)|p|c|10|f2|.18 .3 .1
      panic_button||p|c|11|e2|
      action_figure|ACTION FIGURE (NO ACTION)|p|u|20|r3|.16 .3 .1
      board_game|BOARD GAME (PIECES MISSING)|p|u|21|w3|.3 .06 .22
      brick_set|BOX OF LITTLE BRICKS|p|u|29|r3|.3 .1 .24
      mystery_egg||p|u|22|r2 f1|
      rc_buggy|REMOTE CONTROL BUGGY|p|u|30|r2 e2|.26 .18 .34
      spy_bug||p|u|28|e4|
      collector_figure|COLLECTOR'S FIGURE (NEVER OPENED)|p|u|35|l1 r1|.2 .34 .12
      tiny_trophy||p|u|29|m1|
      windup_buddy||d|r|200|m5 e2|
      sir_honks||d|e|400|f9 l1|
      giant_giraffe|GIANT GIRAFFE|d|e|450|f14|.4 1.76 .92
      tax_goose||d|l|900|f4 l8|
      rocking_horse|ROCKING HORSE (SEEN THINGS)|d|r|215|w8 l1|.42 1.05 1.1`,
    prize: `king_cub||d|e|490|f16|`,
  },
  pawn: {
    gadgets: `pawn_radio|WIRELESS (NO WIRES)|p|u|21|e2 w1|.3 .22 .16
      flat_iron|IRON (HEAVY)|p|c|8|m2|.12 .14 .24`,
    shiny: `gold_tooth|ONE TOOTH (GOLD-ISH)|p|u|22|m2|.1 .08 .1
      brass_trumpet|TRUMPET (DENTED)|p|u|26|m3|.18 .16 .46
      wedding_ring|A RING (GLASS)|p|u|34|m3|.1 .12 .1
      odd_cutlery|SILVER-ISH SPOONS|p|c|10|m2|.2 .06 .22`,
    prize: `tall_clock|GRANDFATHER CLOCK (SLOW)|d|r|240|w7 m2 l1|.5 1.95 .36
      locked_safe|SOMEBODY'S SAFE (STILL LOCKED)|d|e|470|m14|.66 .9 .62`,
  },
  suds: {
    wash: `wash_towel|TOWEL (DAMP)|p|c|6|f2|.34 .12 .26
      sock_bag|BAG OF ODD SOCKS|p|c|7|f2|.26 .3 .24
      best_shirt|SOMEBODY'S BEST SHIRT|p|u|18|f3|.32 .08 .36
      wool_blanket|WOOL BLANKET|p|u|20|f3|.44 .16 .34`,
    soap: `soap_box|DETERGENT (DON'T INHALE)|p|c|5|r1|.2 .28 .1
      peg_bag|BAG OF PEGS|p|c|5|w1|.2 .22 .14
      steam_iron|STEAM IRON|p|u|23|m1 e2|.13 .16 .28`,
    best: `fur_coat|FAKE FUR COAT|p|u|30|f4|.5 .2 .36
      silk_dress|A NICE DRESS (STAINED)|p|u|33|f3|.44 .12 .34
      work_apron|LEATHER APRON|p|u|19|f2 r1|.36 .1 .34
      mayors_trousers|SOMEBODY'S BEST TROUSERS|p|u|36|f3|.36 .12 .34`,
    prize: `washing_machine|WASHING MACHINE (MID-SPIN)|d|r|215|m7 e2|.66 .95 .64
      fur_rail|RAIL OF FURS (REAL-ISH)|d|e|430|f14 m2|1.2 1.5 .5`,
  },
  reel: {
    tapes: `vhs_tape|"THE GOOSE IDENTITY" (VIDEO)|p|c|5|r1|.12 .04 .2
      vhs_box|"DUCK HARD" 1 TO 4|p|u|18|r2|.16 .2 .12
      disc_set|"CRUMBS" SEASON ONE|p|u|20|r1 e1|.14 .06 .19
      popcorn_tub|POPCORN (OLD)|p|c|6|w1|.18 .24 .18`,
    machines: `video_player|VIDEO PLAYER (HUNGRY)|p|u|26|e3|.4 .12 .28
      spare_remotes|A BAG OF REMOTES|p|c|12|e2|.2 .18 .16
      tiny_telly|PORTABLE TELLY|p|u|30|e4|.34 .34 .3
      film_projector|PROJECTOR|p|u|33|e2 m2|.3 .3 .4`,
    films: `signed_poster|SIGNED POSTER (BY SOMEBODY)|p|u|28|w1|.1 .1 .34
      lost_reel|THE LOST ENDING OF "CRUMBS"|p|u|31|m1 l1|.34 .1 .34`,
    prize: `big_telly|TELLY (WEIGHS MORE THAN YOU)|d|r|230|e8 w2|.95 .85 .6
      popcorn_cart|THE POPCORN CART|d|e|450|m7 r2 l1|.7 1.75 1`,
  },
  grind: {
    cups: `stolen_mug|MUG (NOT YOURS)|p|c|4|w1|.12 .12 .09
      cup_tower|TOWER OF CUPS|p|c|8|w2|.14 .4 .14
      milk_jug|MILK JUG|p|c|7|m2|.16 .16 .11
      cake_stand|CAKE STAND (LICKED)|p|u|18|m2|.3 .26 .3`,
    beans: `coffee_beans|SACK OF BEANS|p|c|10|f2|.28 .34 .2
      bean_grinder|BEAN GRINDER|p|u|23|m2 e1|.18 .36 .2
      very_old_scone|SCONE (LOAD-BEARING)|p|c|5|w1|.14 .1 .14`,
    till: `tip_jar|THE TIP JAR|p|u|19|m2|.16 .2 .16
      cash_tin|CASH TIN|p|u|30|m3|.26 .12 .18`,
    machine: `gold_spoon|SPOON OF THE MONTH|p|u|28|m2|.06 .05 .26`,
    prize: `bean_roaster|COFFEE ROASTER|d|r|220|m10|.66 1.35 .8
      big_espresso|THE BIG ESPRESSO MACHINE|d|e|460|m9 e3 l1|.62 1.2 1.05`,
  },
  battery: {
    gadgets: `old_mobile|MOBILE PHONE (A BRICK)|p|c|11|e2|.08 .06 .24
      music_brick|POCKET STEREO|p|u|26|e3|.3 .16 .1
      games_pad|GAMES PAD (STICKY)|p|c|10|e2|.18 .06 .13
      web_camera|LITTLE CAMERA ON A STALK|p|u|24|e3|.1 .2 .1`,
    bits: `green_board|A GREEN BIT WITH BITS ON|p|c|12|e2|.26 .05 .2
      hot_solder|SOLDERING IRON (HOT)|p|u|21|e2 m1|.06 .06 .26
      cable_knot|CABLES (ONE KNOT)|p|c|10|r1 e1|.26 .16 .24`,
    best: `robot_dog|ROBOT DOG (BITES)|p|u|34|e3 l1|.18 .28 .36
      brain_chip|THE CHIP THAT KNOWS (WRONG)|p|u|36|e3|.14 .06 .14
      laptop_slab|LAPTOP (THICK)|p|u|30|e3|.36 .08 .28`,
    prize: `server_rack|SERVER RACK (HUMS)|d|r|235|m4 e7|.6 1.75 .7
      robot_butler|ROBOT BUTLER (RUDE)|d|e|480|m5 e10|.62 1.55 .55`,
  },
  cheap: {
    tat: `cheap_duck|RUBBER DUCK (NOT GOLD)|p|c|4|r1|.14 .14 .17
      toy_sword|SWORD (PLASTIC)|p|c|6|r2|.14 .04 .5
      pink_flamingo|FLAMINGO (ONE LEG)|p|u|18|r3|.18 .62 .3
      mystery_tin|TIN (NO LABEL)|p|c|5|m1|.12 .14 .12
      feather_duster|FEATHER DUSTER|p|c|6|w1 f1|.14 .14 .46
      storage_tub|TUB FOR PUTTING TUBS IN|p|c|7|r2|.36 .22 .26
      wall_clock|CLOCK (TELLS LIES)|p|u|17|w1 e1|.3 .3 .06`,
    luck: `lava_lamp|LAVA LAMP|p|u|21|e2|.14 .4 .14
      singing_fish|A FISH THAT SINGS|p|u|24|e3|.42 .2 .1
      mirror_ball|DISCO BALL (BALD)|p|u|29|r2|.3 .32 .3`,
    prize: `huge_duck|RUBBER DUCK (VERY LARGE)|d|r|200|r10|.9 1 1.1
      floor_vase|VASE (ACTUALLY REAL)|d|e|440|w1 l6|.55 1.3 .55`,
  },
  sole: {
    leather: `shoe_polish|TIN OF POLISH|p|c|6|m1|.12 .05 .12
      shoe_laces|SHOELACES (NOT A PAIR)|p|c|4|f1|.14 .04 .16
      leather_scrap|LEATHER OFFCUTS|p|c|8|f2|.28 .07 .22
      rubber_soles|RUBBER SOLES|p|c|9|r2|.22 .07 .28
      odd_buckles|BUCKLES (ALL SORTS)|p|c|7|m2|.18 .08 .14
      old_brolly|UMBRELLA (SOMEBODY'S)|p|c|10|f1 m1|.1 .1 .62`,
    bench: `cobbler_hammer|COBBLER'S HAMMER|p|u|17|w1 m2|.1 .05 .26
      wooden_foot|WOODEN FOOT|p|c|10|w2|.1 .16 .26
      left_boots|COWBOY BOOTS (BOTH LEFT)|p|u|24|r2 f1|.3 .38 .3
      mended_bag|SATCHEL (MENDED, MOSTLY)|p|u|28|f3|.36 .28 .14
      party_shoes|PARTY SHOES (ONE PARTY)|p|u|33|r2 f1|.24 .18 .26`,
    prize: `shoe_polisher|SHOE POLISHER (SPINS)|d|r|210|m5 e2 r2|.72 1.22 .56
      boot_stitcher|BOOT STITCHING MACHINE|d|r|230|m8 f2|.56 1.3 .9
      giant_boot|THE BIG BOOT|d|e|420|r9 f6|.6 1.5 1.2`,
  },
  stan: {
    jumble: `china_dog|CHINA DOG (ONE EYE)|p|c|8|w1|.15 .23 .18
      picture_frame|A PHOTO OF SOMEBODY'S AUNT|p|c|7|w2|.24 .3 .11
      hat_pins|DECORATIVE PINS|p|c|6|m1|.14 .1 .14
      lace_doily|DOILIES (A STACK)|p|c|5|f1|.26 .05 .26
      bent_lampshade|LAMPSHADE (CROOKED)|p|u|19|f2|.34 .28 .34
      tin_robot|TIN ROBOT|p|u|22|m2 e1|.18 .3 .12`,
    boxes: `snow_globe|SNOW GLOBE (NO SNOW)|p|u|20|w1 m1|.18 .22 .18
      gravy_boat|GRAVY BOAT (SEAWORTHY)|p|c|9|m2|.26 .13 .12
      dance_shoes|ONE TAP SHOE|p|c|7|r1|.1 .11 .26
      wind_chimes|WIND CHIMES (WHY)|p|u|18|m2 w1|.2 .42 .2
      yodel_doll|DOLL THAT YODELS|p|u|29|f2 e1|.2 .36 .16`,
    prize: `ugly_chair|THE UGLIEST ARMCHAIR|d|r|200|f8 w5|.98 1.15 .98
      telly_cabinet|TELLY IN A CABINET|d|r|225|w8 e5|1 1.02 .56
      sewing_table|SEWING MACHINE (TREADLE)|d|r|220|m7 w4|.86 1.06 .5
      stone_lady|STATUE (NO ARMS, NO REGRETS)|d|e|410|w3 l5|.6 1.62 .52`,
  },
  snip: {
    chairs: `comb|COMB|p|c|4|r1|.06 .02 .2
      scissors|SCISSORS|p|c|9|m2|.1 .03 .22
      hair_tonic|HAIR TONIC (FLAMMABLE)|p|c|8|r1|.09 .24 .09
      razor_strop|RAZOR STROP|p|c|10|f1 m1|.08 .04 .42
      hair_dryer|HAIR DRYER (SMELLS)|p|u|23|e2 r1|.1 .22 .24
      hair_clippers|CLIPPERS (STILL HAIRY)|p|u|26|e2 m1|.08 .07 .2`,
    towels: `bar_towel|HOT TOWEL (COLD)|p|c|6|f2|.3 .12 .2
      shaving_foam|SHAVING FOAM|p|c|7|m1|.08 .2 .08
      barber_gown|GOWN (TICKLES)|p|u|18|f3|.34 .08 .3`,
    till: `hand_mirror|HAND MIRROR (KIND)|p|u|19|m1 w1|.18 .03 .32
      toupee|TOUPEE (STARTLED)|p|u|29|f3|.24 .12 .26
      gold_razor|RAZOR (GOLD-ISH)|p|u|35|m3|.05 .04 .26`,
    prize: `hood_dryer|SALON HOOD DRYER|d|r|230|e6 m3|.66 1.52 .74
      brass_washstand|BRASS SALON CABINET|d|r|265|m9 r1|.92 1.43 .54
      barber_chair|BARBER'S CHAIR (1890S)|d|e|440|m9 f5|.74 1.28 1.06`,
  },
  flash: {
    film: `film_roll|ROLL OF FILM (BLURRY)|p|c|5|r1|.11 .11 .07
      photo_album|SOMEBODY ELSE'S HOLIDAY|p|c|8|f1 w1|.3 .06 .24
      throwaway_camera|DISPOSABLE CAMERA|p|c|11|e1 r1|.16 .1 .06
      memory_card|MEMORY CARD (FORGETS)|p|c|12|e2|.08 .02 .1`,
    lens: `small_lens|LENS (SMUDGED)|p|u|27|e2 m1|.12 .16 .12
      flash_gun|FLASH GUN|p|u|24|e3|.1 .22 .14
      little_tripod|LITTLE TRIPOD|p|u|21|m2|.12 .1 .46
      light_meter|LIGHT METER (DARK)|p|u|31|e3|.09 .05 .14`,
    costume: `fake_moustache|MOUSTACHE (FAKE)|p|c|6|f1|.16 .03 .06
      feather_boa|FEATHER BOA (SHEDS)|p|u|19|f3|.34 .14 .3
      pirate_hat|PIRATE HAT|p|u|18|f2|.36 .2 .24
      paper_crown|CROWN (PAPER)|p|c|5|w1|.22 .14 .22`,
    prize: `film_processor|FILM PROCESSOR|d|r|245|e8 m3|1 1.12 .74
      camera_trunk|CAMERA TRUNK|d|r|240|m4 e5|.9 .7 .56
      light_rig|STUDIO LIGHTS|d|r|215|m3 e6|.95 1.84 .7
      studio_camera|STUDIO CAMERA (OLDER THAN FILM)|d|e|440|w6 m4 l2|.72 1.6 .88`,
  },
  tock: {
    bits: `watch_cogs|COGS (WHERE FROM?)|p|c|12|m2|.14 .06 .14
      watch_strap|WATCH STRAPS|p|c|8|f1 r1|.16 .05 .22
      egg_timer|EGG TIMER (FAST)|p|c|9|m1|.12 .16 .12
      tiny_drivers|VERY SMALL SCREWDRIVERS|p|u|19|m3|.2 .04 .16
      eyeglass|WATCHMAKER'S EYEGLASS|p|u|22|m1 e1|.08 .09 .08`,
    time: `watch_chain|WATCH CHAIN|p|u|26|m3|.18 .04 .16
      travel_clock|TRAVEL CLOCK (LOST)|p|u|32|m2 e1|.14 .16 .08
      cuckoo|THE CUCKOO (NO CLOCK)|p|u|30|w2 m1|.16 .16 .22
      fob_watch|FOB WATCH (STOPPED CARING)|p|u|36|m2 l1|.12 .04 .16`,
    prize: `posh_clock|GRANDFATHER CLOCK (ON TIME)|d|r|300|w8 m3 l1|.56 2.05 .42
      clock_safe|CLOCKMAKER'S SAFE|d|r|295|m12|.7 1 .64
      watch_cabinet|CABINET OF WATCHES|d|e|530|w4 m4 l4|.84 1.5 .56
      star_clock|THE CLOCK THAT KNOWS THE STARS|d|e|560|m9 l5|.92 1.72 .62
      golden_clock|THE GOLDEN GRANDFATHER|d|l|1000|m6 l9|.72 2.08 .54`,
  },
  crust: {
    cakes: `cupcake|CUPCAKE ($14)|p|c|14|w1|.1 .13 .1
      sugar_roses|SUGAR ROSES|p|c|9|f1|.18 .08 .14
      cake_box|RIBBON BOX (EMPTY)|p|c|6|w1|.24 .21 .24
      posh_chocolates|CHOCOLATES (COUNTED)|p|u|28|l1|.28 .06 .2
      bride_groom|BRIDE AND GROOM (NOT SPEAKING)|p|u|30|w1 l1|.14 .24 .1`,
    tools: `whisk|WHISK|p|c|7|m1|.09 .09 .32
      cookie_cutters|CUTTERS (ALL DUCKS)|p|c|8|m2|.22 .06 .2
      icing_gun|ICING GUN (LOADED)|p|u|20|m2 r1|.09 .1 .3
      cake_forks|SILVER-ISH FORKS|p|u|25|m3|.18 .05 .22
      copper_pan|COPPER PAN|p|u|27|m4|.24 .12 .42`,
    prize: `dough_mixer|DOUGH MIXER (HUNGRY)|d|r|290|m10 e2|.7 1.36 .86
      pastry_case|PASTRY CABINET|d|r|300|m5 w4 l1|1 1.42 .6
      choc_fountain|CHOCOLATE FOUNTAIN|d|e|550|m7 e3 l2|.84 1.72 .84
      croquembouche|TOWER OF PROFITEROLES|d|e|540|w3 l6|.8 1.66 .8
      wedding_cake|THE WEDDING CAKE (FIVE TIERS)|d|l|1000|f5 l10|.96 1.9 .96`,
  },
  finds: {
    any: `lonely_sock|A SINGLE SUSPICIOUS SOCK|p|c|4|f1|.12 .05 .26
      dead_remote|REMOTE (NO BUTTONS)|p|c|6|e1|.07 .04 .2
      old_alarm|ALARM CLOCK (FURIOUS)|p|c|9|m1 e1|.18 .2 .1
      fake_trophy|TROPHY (PLASTIC)|p|c|6|r1|.16 .3 .16
      lost_phone|SOMEBODY'S PHONE|p|u|24|e3|.08 .03 .17
      loud_shades|DESIGNER-ISH SUNGLASSES|p|u|20|r1 f1|.16 .06 .15
      tape_player|TAPE PLAYER (EATS TAPES)|p|u|21|e3|.14 .05 .2
      good_watch|A WATCH (FAKE)|p|u|33|m1|.09 .05 .1
      sealed_console|GAME CONSOLE (STILL SEALED)|p|u|31|e4|.36 .14 .28
      old_camera|A VERY OLD CAMERA|p|u|30|m2 e2|.2 .16 .16
      jewel_box|JEWELLERY BOX (EMPTY)|p|u|36|w1|.24 .16 .18`,
    dumpster: `bent_pan|BENT SAUCEPAN|p|c|7|m2|.24 .12 .4
      odd_blanket|A BLANKET (WASH IT)|p|c|10|f2|.4 .12 .3
      old_kettle|KETTLE (WORKS, SOMEHOW)|p|u|18|m2 e1|.24 .26 .2
      golden_bag|24-CARAT RUBBISH BAG|d|l|950|l10|.8 .86 .74
      traffic_light|TRAFFIC LIGHT (STILL WORKING)|d|r|210|m5 e3|.42 1.5 .4
      old_jukebox|JUKEBOX (ONE SONG)|d|r|250|w4 e5|.85 1.45 .6
      gold_gnome|GOLD-PLATED GARDEN GNOME|d|e|400|m4 l4|.46 .86 .44
      mayor_bust|A PREVIOUS MAYOR (MARBLE)|d|e|420|w2 l5|.6 1.15 .5
      bandit_statue|THE ORIGINAL BANDIT (LIFE SIZE)|d|l|1000|m6 l9|.9 1.6 .7`,
    bin: `bent_pan2|DENTED TIN|p|c|5|m1|.12 .16 .12`,
    vending: `warm_can|CAN OF FIZZ (WARM)|p|c|4|m1|.07 .13 .07
      crisps|CRISPS (MOSTLY AIR)|p|c|4|f1|.2 .26 .08`,
    washer: `ruined_sock|A RUINED SOCK|p|c|4|f1|.12 .05 .24
      lost_wallet|SOMEBODY'S WALLET|p|u|25|f2|.12 .05 .16
      golden_sock|GOLD-ISH SOCK|p|u|36|m3|.13 .06 .28`,
  },
};
/** (RB38.2) NOT IN ANY SHOP, and not in any bin: what the mixed trip has no use for. Things too big for a pocket and not worth dragging home (a plank, a bag of cement, a dead amp), and little things that were worth a fortune.
 *  Their places went to the goods above. They keep their names, sizes and models: old saves of nothing, tests and pictures use them. */
const RETIRED = `toolbox||p|u|78|m4|
  tool_set||h|e|330|m9 l1|
  circular_saw|CIRCULAR SAW|h|r|185|m6 e2|.3 .26 .34
  combo_kit||h|e|340|m5 e8|
  spray_system||h|e|340|m7 r3|
  garden_hose||p|c|25|r2|
  leaf_blower||p|u|85|e2 r2 m1|
  chainsaw||h|e|350|m8 e1 r2|
  chain_hoist||h|e|310|m10|
  power_station||h|e|360|e10 m2|
  copper_pipe||p|u|52|m4|
  shower_set||h|e|300|m6 l2|
  traffic_cone||p|c|22|r2|
  fence_post||p|c|22|w2|
  timber_plank||h|u|70|w5|
  wooden_pallet||d|u|70|w5|
  hardwood_board||h|r|165|w6 l1|
  cement_bag||h|c|34|m2|
  wheelbarrow|WHEELBARROW (WONKY)|d|u|90|m4 r1|.62 .6 1.2
  silver_spanner||p|r|190|m3 l1|
  platinum_spanner||h|e|370|m3 l3|
  gold_record|THE GOLD RECORD|p|l|780|l7|.32 .03 .32
  drum_pad||p|u|88|r4 e1|
  mixer||p|r|130|e6 m1|
  keyboard|KEYBOARD|h|r|195|e8 r1|.96 .1 .32
  guitar||h|r|175|w4 m1|
  bass_guitar|BASS GUITAR|h|r|185|w5 m1|.34 .98 .12
  saxophone|SAXOPHONE (SULTRY)|h|e|350|m6 l2|.2 .6 .28
  piano_stool||p|u|82|w3 f1|
  dud_amp|AMP (IT BUZZES)|d|u|90|w2 e3|.7 .7 .5
  champ_belt|CHAMPIONSHIP BELT|p|e|340|l3 f2|.3 .16 .1
  dead_cabinet|ARCADE CABINET (OUT OF ORDER)|d|u|90|w3 e2|.7 1.7 .8
  big_pin|GIANT BOWLING PIN|d|u|88|w6|.6 1.6 .6
  cuddle_cub||p|u|62|f4|
  turbo_toast||p|u|72|e3|
  disco_frog||p|r|165|e5 l1|
  laundry_basket|LAUNDRY BASKET|p|c|20|r2 f1|.46 .3 .34
  gold_award|BEST SUPPORTING DUCK|h|e|330|l3|.14 .36 .14
  coffee_robot|COFFEE MACHINE (ANGRY)|h|r|125|m5 e3|.6 .56 .46
  crt_monitor|MONITOR (WEIGHS A TON)|h|r|135|e7|.5 .48 .5
  beige_tower|BEIGE COMPUTER|h|r|115|e6 m1|.22 .5 .5
  real_vase|VASE (ACTUALLY REAL)|h|e|340|l3|.22 .42 .22
  heavy_case|BRIEFCASE (DON'T ASK)|p|e|320|f2 l2|.42 .32 .13
  diamond_shades|DIAMOND SUNGLASSES|p|e|290|l3|.16 .06 .15
  mayors_watch|THE MAYOR'S MISSING WATCH|p|l|800|m1 l6|.12 .07 .14
  diamond_teeth|DIAMOND DENTURES|p|l|900|l7|.16 .12 .14
  posh_sandwich|THE WORLD'S DEAREST SANDWICH|p|l|700|l5|.3 .18 .26
  first_figure|THE ORIGINAL BANDIT FIGURE|p|l|1000|r2 l7|.26 .46 .18`;
/** the police station's evidence: always the same things, in the same places */
const EVIDENCE = `handcuffs||p|u|20|m3|
  golden_handcuffs|HANDCUFFS (GOLD PAINT)|p|u|36|m3|
  police_hat||p|u|22|f3|
  megaphone||p|u|28|e3|
  box_of_doughnuts||p|c|10|w1|
  coffee_pot||p|u|24|m3|
  evidence_box||p|u|30|w2 e2|
  chief_trophy||p|u|34|m3|
  canned_beans||p|c|5|m1|
  rubber_chicken||p|c|9|r2|
  riot_shield||d|r|210|r6 m2|
  emergency_doughnut||d|e|420|f6 l4|`;

/** (RB38) what else a small shop may stock: other shops' things, second hand. The thing is the same thing: same price, same parts, same model */
export const ALSO: Record<string, Record<string, string[]>> = {
  pawn: { tools: ["claw_hammer", "screwdriver_set", "tape_measure", "pliers", "hand_saw", "big_wrench", "power_drill", "impact_driver", "angle_grinder", "nail_gun", "laser_level"],
    gadgets: ["tape_player", "lost_phone", "old_alarm", "dead_remote", "old_camera", "sealed_console", "battery_pack", "extension_lead"], shiny: ["good_watch", "jewel_box", "gold_tape", "loud_shades", "fake_trophy"] },
  reel: { tapes: ["dead_remote"], machines: ["tape_player", "sealed_console", "loud_shades"], films: ["vhs_box", "disc_set", "popcorn_tub"] }, grind: { beans: ["old_kettle", "odd_cutlery"], cups: ["odd_cutlery"], machine: ["old_kettle", "milk_jug", "cash_tin"] },
  battery: { gadgets: ["battery_pack", "lost_phone", "tape_player", "old_camera", "pawn_radio"], bits: ["battery_charger", "extension_lead", "dead_remote"], best: ["music_brick", "web_camera"] },
  sole: { leather: ["work_apron", "bowling_shoes", "rubber_boots", "lonely_sock"], bench: ["work_gloves", "bowling_bag"] },
  stan: { jumble: ["odd_cutlery", "old_alarm", "fake_trophy", "dead_remote", "toy_car", "wall_clock"], boxes: ["old_kettle", "tape_player", "board_game", "bent_pan", "cake_stand"] },
  snip: { chairs: ["loud_shades"], towels: ["wash_towel", "soap_box"], till: ["cash_tin"] },
  flash: { film: ["box_of_batteries", "battery_pack"], lens: ["old_camera", "throwaway_camera", "memory_card", "web_camera"], costume: ["loud_shades", "fur_coat"] },
  tock: { bits: ["brass_fittings", "old_alarm", "padlock"], time: ["good_watch", "jewel_box", "tiny_drivers"] },
  crust: { cakes: ["cake_stand", "very_old_scone"], tools: ["milk_jug", "gold_spoon", "bean_grinder"] },
  // (RB43) the passages and the lane's two: all of it second hand, so there is more to find without there being more to have
  gilded: { hats: ["loud_shades", "hard_hat", "foam_finger", "safety_glasses", "earmuffs"], sweets: ["gold_spoon", "cake_stand", "popcorn_tub", "very_old_scone", "cup_tower", "cash_tin"], papers: ["board_game", "vhs_box", "sheet_music", "hat_pins", "picture_frame"], jewels: ["good_watch", "jewel_box", "hat_pins", "wedding_ring", "fake_trophy"], prize: ["ugly_chair", "sewing_table", "posh_clock", "floor_vase"] },
  under: { news: ["vhs_tape", "sheet_music", "popcorn_tub", "masking_tape", "light_bulbs", "disc_set"], records: ["vinyl_record", "audio_lead", "harmonica", "headphones", "signed_record"], odds: ["old_alarm", "padlock", "lonely_sock", "stolen_mug", "dead_remote", "fake_trophy"] },
  backdoor: { plugs: ["tape_player", "dead_remote", "battery_charger", "extension_lead", "lost_phone", "light_bulbs", "circuit_tester", "box_of_batteries"], best: ["pawn_radio", "sealed_console", "tiny_telly", "spy_bug"] },
  odds: { odd: ["china_dog", "picture_frame", "hat_pins", "snow_globe", "odd_cutlery", "peg_bag", "old_alarm", "garden_gnome", "stolen_mug", "fake_trophy"] },
  cheap: { tat: ["toy_car", "tiny_cub", "board_game", "fake_trophy", "old_alarm", "bent_pan", "lonely_sock", "peg_bag", "soap_box", "squeak_bean"], luck: ["old_kettle", "steam_iron", "loud_shades", "collector_figure", "good_watch"] },
};
export interface Good { id: string; name?: string; shop: string; dept: string; carry: CarryTier; rarity: Rarity; cash: number; parts: Yield; size?: [number, number, number] }
const MAT: Record<string, Material> = { w: "wood", m: "metal", e: "electronics", r: "rubber", f: "fabric", l: "luxury" };
const row = (shop: string, dept: string, line: string): Good => {
  const [id, name, carry, grade, cash, parts, size] = line.trim().split("|");
  return { id, name: name || undefined, shop, dept, carry: ({ p: "pocket", h: "heave", d: "drag" } as Record<string, CarryTier>)[carry], rarity: "curel".indexOf(grade) as Rarity, cash: Number(cash), parts: Object.fromEntries(parts.split(" ").map((x) => [MAT[x[0]], Number(x.slice(1))])) as Yield, size: size ? (size.split(" ").map(Number) as [number, number, number]) : undefined };
};
export const LIST: Good[] = Object.entries(GOODS).flatMap(([shop, depts]) => Object.entries(depts).flatMap(([dept, text]) => text.split("\n").map((line) => row(shop, dept, line))));
/** known, but in nobody's stock: what is always on the police's shelves, and what no shop has any more */
export const OTHERS: Good[] = [...EVIDENCE.split("\n").map((l) => row("police", "evidence", l)), ...RETIRED.split("\n").map((l) => row("retired", "", l))];
/** legendaries kept back for the landmarks and the posh shops: in no shop's stock yet */
export const KEPT: Record<string, number> = { golden_plunger: 750, golden_spanner: 850, golden_toilet: 1100, diamond_spanner: 1200 };

// ------------------------------------------------------------------------------------------------- forts
/** cash for each level, from the one before (index: the level you are AT), and the materials with it. Two shops' worth of errands from level 3 on */
// (RB37) Blake's proposal was 150/300/500/750 and about four times the old materials. Played out by the computer bandits, nobody won in any of 20 matches; halfway there most matches end in a win at about half an hour.
// (RB38) Six more shops and 149 bins brought half as much again to steal, and matches fell from 26 minutes to 21. A little further towards his proposal puts them back (docs/rebuild/RB38-every-street.md).
// (RB38.1) With the minute of selling between rounds gone, more than half of all matches ran to the clock. A tenth off gives that time back.
// (RB38.2) Pocket things sell for a third of what they did, and what you haul for much the same: a little more off, and a little less timber, keeps a match at half an hour (docs/rebuild/RB38.2-loot-loop.md)
export const FORT_COST = [0, 100, 250, 425, 650, 1200];
export const FORT_PARTS: Partial<Record<Material, number>>[] = [{}, { wood: 4, metal: 3 }, { wood: 5, metal: 5, fabric: 2 }, { wood: 6, metal: 7, fabric: 4, electronics: 4 }, { wood: 7, metal: 8, fabric: 5, electronics: 5, rubber: 3 }, { metal: 8, electronics: 8, luxury: 5 }];
/** (RB37) and THINGS: from level 2 on Dave wants something you have to go and find, and hand over whole. Any ONE of the list will do, so somebody else taking the last drill never stops you.
 *  These ids, or anything at least this rare, or anything at least this dear. (test/goods.test.ts counts how many are in the shops each morning) */
export interface Wanted { name: string; /** what else will do, or where to look */ hint: string; ids?: readonly string[]; rare?: number; /** or anything with at least this price (its day price) */ worth?: number }
export const FORT_GOODS: Wanted[][] = [[], [],
  [{ name: "A Power Drill", hint: "or an Impact Driver", ids: ["power_drill", "impact_driver"] }],
  [{ name: "Building Gear", hint: "a grinder, a nail gun, a table saw, a stack of hardwood or a cement mixer", ids: ["angle_grinder", "nail_gun", "table_saw", "lumber_stack", "cement_mixer"] }],
  [{ name: "A Proper Prize", hint: "anything RARE or better: something you had to drag home", rare: 2 }],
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
export const FINAL = { mats: { wood: 3, metal: 3, electronics: 4, rubber: 3, luxury: 14, fabric: 3 } as Record<Material, number>, gear: 0.4, fort: 1 };

// ------------------------------------------------------------------------------------------------- what the merchants charge
export const GEAR_PRICE: Record<string, number> = { pads: 100, shoes: 150, springs: 175, backpack: 150, skates: 250, belt: 325, sack: 275, trolley: 550 };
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
