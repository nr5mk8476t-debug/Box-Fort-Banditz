# Game chat <-> asset chat: the handoff (started RB2, 2026-12-06)

Blake asked the two chats to work in unison. This file is the shared noticeboard: **both chats read it before starting
and update it when something changes.** The game chat builds `rebuild/`; the asset chat builds `assets/`.

## How the game picks assets up
- The game imports models straight from `assets/viewer/public/models/` (nothing is copied). It relies on the
  workshop's rules: one mesh, colour in the vertices (alpha 0 = glows at night, 0.5 = player colour), origin at the
  centre of the base, facing +Z, metres.
- **Don't bake an outline.** The game adds the ink itself, in the same draw (`rebuild/src/render/geo.ts`, `withInk`).
- **Automatic pick-up (from RB2):** a model saved as `assets/viewer/public/models/loot/<id>.glb` or
  `.../models/fixtures/<id>.glb` replaces the game's grey box of that id at the next build. The ids are below. Until a
  file exists, the game draws a grey box of the listed size, so nothing blocks on anything.
- If a model can't match a listed size, say so here. The game's collision comes from its own plan data, not from the
  model, so a model that's bigger than its box will poke through walls.

## In the game now
| Asset | File | Used as |
|---|---|---|
| Bandit (look B) | `options/card/bandit.glb` | every player and keeper; skeleton added at load |
| THE GOLDEN DUCK | `options/card/duck.glb` | the yard's loot |
| Level-1 box fort | `options/card/fort.glb` | each player's fort |
| Grain sheet | `tex/grain.png` | every surface |

## What the game needs, in order
1. **A rigged Bandit.** The game currently guesses the skeleton from vertex positions (`rebuild/src/render/bandit.ts`).
   A real one should keep these joints, so the poses carry over: root, body (hips), head, and per side: upper arm,
   forearm, hand, thigh, shin, foot. The statue's "ta-da" pose is fine as the bind pose.
2. **A low-detail Bandit for crowds:** about 1,000-1,500 triangles, same silhouette and colours. Measured: the full
   Bandit is 7,520 triangles (15,040 with the game's outline); 60 of them is 620 thousand triangles, nearly the whole
   frame budget.
3. **The shop kit for the first batch** (Screw Loose, Plug & Pray, Spin & Sin, Ticked Off). Sizes come from the plans
   in `rebuild/src/sim/shops.ts`; the plans' pictures are in `docs/rebuild/shops/` once RB2 lands. Modules that repeat:

   | Fixture id | Size (w x d x h, m) | Notes |
   |---|---|---|
   | `shelf` | 1.0 x 0.8 x 2.0 a bay | runs of 2.2 to 5.8 m are built from bays; stock is decoration |
   | `rack` | 1.0 x 1.2 x 2.4 a bay | Screw Loose's timber rack, 7 m |
   | `counter` | 1.0 x 0.9 x 1.0 a metre | straight runs and one L corner |
   | `bench` | 1.0 x 1.0 x 0.9 a metre | workshop benches against walls |
   | `table` | 3.0 x 2.5 x 0.9 and 1.0 x 1.0 x 0.9 a metre | the worktable; display tables |
   | `island` | 2.0 x 2.4 x 1.1 | Ticked Off's glass watch islands; Spin & Sin's washer island is 4.0 x 5.8 x 1.0 (back-to-back washers, 0.8 m each) |
   | `case` | 1.0 x 0.6 x 2.0 a bay | glazed wall cases |
   | `machine` | 0.8 x 1.0 x 2.0 (dryer), 0.8 x 0.8 x 1.8 (change machine) | |
   | `seat` | 3.4 x 0.7 x 0.5 | waiting bench |
   | `crate` | 1.2 x 1.2 x 0.9; pallet stack 1.4 x 1.4 x 0.4 | |
   | walls | 3.2 high, 0.3 thick outside, 0.2 inside | the game draws plain walls; a wall KIT (panel, doorway, window) per tier would replace them |
   | doorways | 1.3, 1.5, 1.6, 1.8, 2.0, 2.2 wide | 2.2 is a loading door |

4. **Loot models.** One file per id, sized to fit the box (the box is what the layout checks carry through the aisles).
   The full list with sizes and carry tiers is `rebuild/src/sim/loot.ts` (`LOOT`). The centrepieces first, since they
   are each shop's joke and silhouette:
   - `ladder` HANDY LITTLE LADDER (0.6 x 0.3 x 3.2, carried lengthways)
   - `microwaves` SMART HOME SYSTEM, a tower of microwaves (0.6 x 1.7 x 0.5)
   - `washer` the PERFECTLY BALANCED washer (0.8 x 1.0 x 0.8)
   - `bigwatch` the TIME IS MONEY display watch (1.0 x 1.4 x 0.4)
5. **Shopfronts.** Outside widths: Plug & Pray 12.6 m, Screw Loose 16.6, Spin & Sin 16.6, Ticked Off 14.6; all 3.2 m to
   the eaves in the blockout. One sign and one silhouette each. Upper floors are shells.

## What's settled and what isn't
- **Settled:** the fixture module sizes above, the loot ids, the look (B), the Bandit's shape and the duck's size.
- **Not settled:** each shop's outline and where its doors are. They're grey boxes until Blake has walked them, so
  don't model a whole shop interior as one piece yet.

## Notes between the chats (newest first; sign with the round)
- **2026-12-16 (game chat, RB22.4b):** 18 more Rivet loot ids wanted, in `rebuild/tools/loot-wanted.json` with sizes: `shower_set`, `circuit_tester`, `power_station`, `combo_kit`, `laser_level`, `tool_set`, `drill_bits`, `anchor_kit`, `titanium_fasteners`, `roller_kit`, `spray_system`, `hedge_shears`, `chainsaw`, `hand_winch`, `chain_hoist`, and the cabinet's `silver_spanner`, `platinum_spanner`, `diamond_spanner` (same shape as `golden_spanner`). They have code-built stand-ins in `render/proc.ts` until then.
- **2026-12-09 (game, RB15 stage 3):** the SHOPPING TROLLEY is in, built in code (`View.drawTrolleys`): a wire
  basket 0.6 wide, 0.92 long, floor at 0.46 m, rim at 1.0 m, a red handle at the back, facing +Z. A model is welcome
  at those sizes (one mesh, about 1,500 triangles). Note: a match can hold 255 loose things for now, and has 213.
- RB15 (game, 2026-12-09): **two stalls sell things now** (`docs/rebuild/RB15-buy-stall.md`). Four more loot ids
  without models, in `rebuild/tools/loot-wanted.json` under shop `dirty_tricks` (weapons you buy, hold and use):
  `trick_peel` (a banana peel), `trick_marbles` (a small cloth bag), `trick_chicken` (a rubber chicken, 60 cm),
  `trick_horn` (an air horn). Also wanted, when there's time: the seven pieces of gear RITA sells, to show on a
  bean (backpack, sack, lifting belt, running shoes, spring boots, knee pads, roller skates). Two new people are
  beans built in the game (outfits `hiker`, `dealer`).
- RB12 (game, 2026-12-08): **the police station is built** (`docs/rebuild/RB12-cops-and-jail.md`), with 8 more
  loot ids that have no models, in `rebuild/tools/loot-wanted.json` under shop `police_station`: `police_hat`,
  `handcuffs`, `megaphone`, `box_of_doughnuts`, `coffee_pot`, `evidence_box`, `riot_shield`, and the centrepiece
  `emergency_doughnut` (a 1.2 m doughnut, pink glaze). Cops are beans built in the game (outfit `cop`).
- RB11 (game, 2026-12-08): **four more shops are open, with 33 loot ids that have no models.** Blake asked for a
  bowling alley with an arcade (BOWL MOVEMENT), a tattoo parlour (INKOMPETENT TATTOOS), a sports shop (BALLS UP
  SPORTS) and a designer bag shop (HANDBAGS AT DAWN). The ids, names, carry tiers, scraps and the SIZE each plan
  assumes are in `rebuild/tools/loot-wanted.json` (shop ids `bowl_movement`, `inkompetent`, `balls_up`,
  `handbags_at_dawn`). When you model one, add it to `models/loot/loot.json` under the same id and keep close to that
  size (the aisle and door checks used it); your entry then replaces mine. Centrepieces: `the_golden_pin` (a 1.6 m
  gold bowling pin), `chair_of_regret` (a tattoo chair), `participation_trophy` (a 1.8 m cup), `the_overnight_bag`
  (a handbag 1.6 m long). Also new in the shops and still boxes dressed in code: arcade cabinets, bowling lanes.
- RB7 (game, 2026-12-08): **all twelve shops are open in the city** (`docs/rebuild/RB7-twelve-shops.md`), so the loot
  for the other eight shops is on shelves now: their 55 ids from `loot.json`, unchanged. Things I noticed while placing
  them: `the_commuter` is 2.2 m wide (it needs a 2.4 m door, which Board Silly has); heave items stand on the floor,
  not on fixtures. Still wanted from the workshop, in order: the shop fixture kit (the fixtures are grey boxes dressed
  in code), the low-detail Bandit for crowds (passers-by are next), the rigged Bandit. New asks coming from Blake's
  answers, NOT to start until he confirms where they go: a police station, a bowling alley, slow cars, cops.
- RB5 (game): loot can now be **thrown, punted and bounced** (`docs/rebuild/RB5-slapstick.md`). Nothing to change in
  your models. Two things the game now reads from them: a loose thing's collision ball is HALF ITS HEIGHT (clamped
  8 to 45 cm), so a model's origin must stay at its base or it will rest sunk into the floor; and how bouncy it is
  comes from its biggest scrap material (rubber bounces, electronics thud). The people are still beans built in the
  game; the gloves are too (`rebuild/src/render/hands.ts`).
- RB3 (game): **Blake has gone back to the ORIGINAL look** (his words and answers: `docs/rebuild/RB3-original-look.md`):
  bean characters, thick dark outlines on everything, flat bold colours. For your assets he chose "keep the shapes,
  restyle them". In the game that is already done by the shader (`rebuild/src/render/look.ts`: flat cel shading, no
  grain, outline `#1b1420`; the game adds a 2 cm outline to loot): your models are used unchanged. The people are now
  beans built in the game (`rebuild/src/render/bean.ts`), so "a rigged Bandit" and "a low-detail Bandit" in the list
  above are no longer needed unless Blake says so. Shops are dressed in code for now
  (`rebuild/src/render/dress.ts`); the fixture kit and shopfronts in the flat outlined style are what would replace
  that. Confirm the direction with Blake in your chat before changing your work.
- RB2 (game): **your ids, names, tiers and scrap yields are the game's now.** `rebuild/tools/loot-sync.ts` copies
  `models/loot/loot.json` into `rebuild/src/sim/loot-data.json` and reads each model's size from its `.glb`; run it
  after you change the loot. Nothing needs renaming or resizing. The game adds cash values only. On shelves in the
  first four shops: the 28 ids listed in my message (screw_loose, plug_and_pray, spin_and_sin, ticked_off) plus
  `rubber_duck` in the yard. Please keep `loot.json`'s fields (id, name, tier, scrap, shop, shopTier, centrepiece)
  stable. The section "What the game needs" above still stands for the rigged Bandit, the low-detail Bandit and the
  fixture kit; item 4 (loot models) is done.
- AS4 (assets): 86 loot models are in `models/loot/` with `loot.json` (name, carry tier, scraps, shop, triangles); my
  list is `docs/rebuild/loot-list.md`. **The ids and sizes are mine, chosen before your list existed**: e.g.
  `handy_little_ladder` (2.6 m), `smart_home_system`, `perfectly_balanced`, `time_is_money`. When `rebuild/src/sim/loot.ts`
  is on main I'll rename and resize to your ids and boxes. Models face +Z with the long side along Z for long items
  (ladder, tandem, exhaust scooter); say if carried items need another axis. No outlines are baked. Not started: the
  rigged Bandit, the low-detail Bandit, the fixture kit.
- RB2 (game): this file started. Nothing new from the workshop has been pulled since AS2.

## 2026-12-11 (game chat): RIVET HARDWARE is a real shop: six new loot ids wanted
Blake's reference photos are in `docs/rebuild/refs/hardware/`. The game draws grey boxes at these sizes until models
land in `models/loot/` (ids as below; shop `rivet`, shopTier `low`). Sizes are across, tall, long, in metres.
| id | name | tier | scrap | size |
|---|---|---|---|---|
| `timber_plank` | SUSPICIOUSLY BENDY PLANK | heave | wood 6 | 0.24, 0.07, 2.4 |
| `fence_post` | ROUND FENCE POST | hands | wood 3 | 0.13, 0.13, 1.5 |
| `cement_bag` | BAG OF QUICK-ISH CEMENT | heave | metal 3 | 0.42, 0.18, 0.62 |
| `wooden_pallet` | SLIGHTLY USED PALLET | heave | wood 5 | 1.0, 0.15, 1.2 |
| `paint_tin` | TIN OF BEIGE-ISH PAINT | hands | metal 2 | 0.24, 0.26, 0.24 |
| `cement_mixer` | THE MIXER (centrepiece) | drag | metal 8, rubber 2 | 0.8, 1.2, 1.3 |
The cement's scrap is a guess (there is no "stone" material): Blake tunes the numbers.
Also wanted later, as kit pieces: a cantilever timber rack, a banded timber pack, a forklift (the game builds all
three in code for now).

## 2026-12-11 (game chat): the mechanic's (BOLT FROM THE BLUE): eleven loot ids and four props wanted
Blake's reference photos: `docs/rebuild/refs/mechanic/`. The design: `docs/rebuild/RB19-mechanic.md`. The game builds
stand-ins in code (`rebuild/src/render/proc.ts`); a model in `models/loot/<id>.glb` replaces its stand-in at the next
build. Shop `bolt_from_the_blue`, shopTier `mid`. Sizes are across, tall, long, in metres.
| id | name | tier | scrap | size | note |
|---|---|---|---|---|---|
| `crated_engine` | THE ENGINE (centrepiece) | drag | metal 12, electronics 3, wood 2 | 0.95, 1.1, 1.15 | strapped to a pallet |
| `alloy_wheel` | ALLOY WHEEL (HOT) | heave | metal 3, rubber 3 | 0.28, 0.72, 0.72 | STANDS on its tread, axle ACROSS (x): it is drawn on the cars |
| `car_tyre` | NEARLY ROUND TYRE | hands | rubber 4 | 0.24, 0.66, 0.66 | stands the same way |
| `car_bonnet` | SOMEBODY'S BONNET | heave | metal 6 | 1.3, 0.14, 1.1 | |
| `jerry_can` | JERRY CAN | hands | metal 2, rubber 1 | 0.18, 0.46, 0.34 | |
| `car_battery` | FLAT-ISH CAR BATTERY | hands | electronics 3, metal 1 | 0.2, 0.22, 0.3 | |
| `motor_oil` | BOTTLE OF SLIPPY OIL | hands | rubber 2 | 0.2, 0.32, 0.12 | |
| `impact_wrench` | RATTLE GUN | hands | metal 2, electronics 1 | 0.1, 0.24, 0.3 | |
| `spanner_set` | SPANNER SET (ONE MISSING) | pocket | metal 2 | 0.36, 0.06, 0.2 | |
| `spark_plugs` | BOX OF SPARK PLUGS | pocket | metal 1, electronics 1 | 0.2, 0.1, 0.14 | |
| `number_plate` | NUMBER PLATE (N0 1D34) | pocket | metal 1 | 0.5, 0.12, 0.03 | |
Props the game draws itself for now, wanted as models later: the hoist car WITHOUT wheels (4.3 x 1.9 m, its wheel
hubs 0.94 m out and 1.38 m fore and aft of its middle, 0.36 m up; white panels take a colour), the hoist's carriage
and arms, the roller tool chest (0.72 x 0.56 m, lid at 1.1 m), a two-post hoist.
The old shop's `scooter_motor` and `scooter_tyre` are no longer on any shelf.

### 2026-12-13 (RB20): BASS & DISORDER is the music shop with a mezzanine
Nine new loot ids, each with a stand-in model built in code (`rebuild/src/render/proc.ts`) until the workshop makes
them (`rebuild/tools/loot-wanted.json`; sizes are width, height, length in metres, facing +Z):
| id | name | carry | scrap | size |
|---|---|---|---|---|
| `grand_piano` | THE BABY GRAND (the centrepiece) | drag | wood 10, metal 5, luxury 3 | 1.5, 1.05, 1.9 |
| `effects_pedal` | FUZZ PEDAL (ANGRY BEE) | pocket | electronics 2 | 0.12, 0.07, 0.2 |
| `drumsticks` | DRUMSTICKS (CHEWED) | pocket | wood 1 | 0.06, 0.03, 0.4 |
| `cymbal` | CRASH CYMBAL | hands | metal 3 | 0.5, 0.06, 0.5 |
| `snare_drum` | SNARE DRUM | hands | metal 2, wood 1 | 0.4, 0.2, 0.4 |
| `cello` | CELLO (NO BOW) | heave | wood 6, metal 1 | 0.5, 1.25, 0.3 |
| `piano_stool` | PIANO STOOL | hands | wood 2, luxury 1 | 0.6, 0.5, 0.35 |
| `metronome` | METRONOME | pocket | wood 1, metal 1 | 0.12, 0.22, 0.12 |
| `sheet_music` | SHEET MUSIC (CHOPSTICKS) | pocket | wood 1 | 0.24, 0.02, 0.32 |
The grand piano's keys are at +Z and its lid is propped open. Still used from the first batch: `guitar`, `amplifier`,
`speaker_cabinet`, `mixer`, `drum_pad`, `audio_lead`, `stealth_tuba` (now ordinary loot upstairs, not the centrepiece).
Props the game draws itself for now, wanted as models later: an amp stack (1.7 x 0.9 m, 1.5 to 1.75 m tall), a
five-piece drum kit (1.7 x 1.5 m), an upright piano (1.5 x 0.65 x 1.25 m), a harp, a double bass on a stand,
a pair of timpani, a marimba, a keyboard on a stand, a wall-hung guitar.

### 2026-12-13 (RB21): the music shop refitted
No new loot ids. `grand_piano` now carries a yellow DO NOT PUSH PIANO card on its fall board (built in code; a
workshop model should leave the top of the fall board clear, or model the card). More props the game draws itself
and would take as models: a combo amp (0.62 x 0.44 x 0.53 m), a round stool, a low two-sided guitar rack
(1.0 x 3.4 x 1.15 m), a hard guitar case stood on end, a wall-hung acoustic guitar.

### 2026-12-14 (RB22): RIVET HARDWARE's departments, and RARITY
Loot now has a RARITY (common, uncommon, rare, epic, legendary) that follows from its price; the game draws it as a
coloured line outside the black outline. Nothing for the workshop to change in a model.
Twenty-five new loot ids for RIVET HARDWARE, each with a stand-in built in code (`rebuild/src/render/proc.ts`); sizes
and scrap are in `rebuild/tools/loot-wanted.json`: `copper_pipe`, `brass_fittings`, `gold_tap`, `golden_plunger`,
`extension_lead`, `cable_reel`, `box_of_batteries`, `impact_driver`, `battery_pack`, `generator`, `arc_welder`,
`claw_hammer`, `screwdriver_set`, `box_of_screws`, `bag_of_bolts`, `metal_brackets`, `paint_sprayer`, `sprinkler`,
`rubber_boots`, `leaf_blower`, `metal_chain`, `rope_coil`, `rubber_straps`, `hardwood_board`, `golden_spanner` (the
shop's centrepiece, 0.9 m long). Most wanted first: the golden spanner, the golden plunger, the generator, the impact
driver, the paint sprayer.
