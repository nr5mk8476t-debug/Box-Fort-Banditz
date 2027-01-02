# The sound audit (RB44)

Written by `rebuild/tools/sound-audit.ts` from the code and the files. It says what CAN be heard and what sets it off. It can't say whether it is any good: nobody has listened to it here.

**84 noises are recordings. 25 are buttons, counters and fanfares, made by code on purpose. 34 are still made by code and shouldn't be: the first table.** 67 are left over from the old game and nothing sets them off.

| Noise | Status | Takes | File | Asked for in |
|---|---|---|---|---|
| `shopRadio` | MISSING (silent until it is recorded) | - | - | main.ts (3) |
| `drip` | MISSING (silent until it is recorded) | - | - | main.ts (2) |
| `brakeHiss` | MISSING (silent until it is recorded) | - | - | intro.ts |
| `yap` | MISSING (silent until it is recorded) | - | - | main.ts |
| `gust` | MISSING (silent until it is recorded) | - | - | main.ts |
| `coo` | MISSING (silent until it is recorded) | - | - | main.ts |
| `knockdown` | PLACEHOLDER | - | - | feel.ts, intro.ts, main.ts, menuscene.ts (18) |
| `riff` | PLACEHOLDER | - | - | main.ts, menuscene.ts (13) |
| `bonk` | PLACEHOLDER | - | - | feel.ts, main.ts, menuscene.ts (11) |
| `tumble` | PLACEHOLDER | - | - | feel.ts, main.ts, menuscene.ts (9) |
| `scrape` | PLACEHOLDER | - | - | intro.ts, main.ts (8) |
| `whistle` | PLACEHOLDER | - | - | intro.ts, main.ts, menuscene.ts (8) |
| `boing` | PLACEHOLDER | - | - | main.ts (5) |
| `squeak` | PLACEHOLDER | - | - | main.ts (5) |
| `raidAlarm` | PLACEHOLDER | - | - | main.ts (5) |
| `fart` | PLACEHOLDER | - | - | main.ts, menuscene.ts, premiere.ts (4) |
| `dragged` | PLACEHOLDER | - | - | intro.ts, main.ts (3) |
| `zap` | PLACEHOLDER | - | - | main.ts (3) |
| `haymakerHit` | PLACEHOLDER | - | - | intro.ts, main.ts (2) |
| `slip` | PLACEHOLDER | - | - | main.ts (2) |
| `cameraFlash` | PLACEHOLDER | - | - | main.ts (2) |
| `splat` | PLACEHOLDER | - | - | main.ts (2) |
| `chatter` | PLACEHOLDER | - | - | intro.ts, main.ts (2) |
| `pickSlip` | PLACEHOLDER | - | - | lockui.ts (2) |
| `guard` | PLACEHOLDER | - | - | lockui.ts, main.ts (2) |
| `rattle` | PLACEHOLDER | - | - | feel.ts |
| `boardStop` | PLACEHOLDER | - | - | main.ts |
| `boardAway` | PLACEHOLDER | - | - | main.ts |
| `jump` | PLACEHOLDER | - | - | feel.ts |
| `squeakSlide` | PLACEHOLDER | - | - | feel.ts |
| `slide` | PLACEHOLDER | - | - | menuscene.ts |
| `stumble` | PLACEHOLDER | - | - | feel.ts |
| `blocked` | PLACEHOLDER | - | - | main.ts |
| `skatePop` | PLACEHOLDER | - | - | main.ts |
| `slap` | PLACEHOLDER | - | - | main.ts |
| `poof` | PLACEHOLDER | - | - | main.ts |
| `ignition` | PLACEHOLDER | - | - | main.ts |
| `truckHorn` | PLACEHOLDER | - | - | main.ts |
| `gong` | PLACEHOLDER | - | - | intro.ts |
| `alarm` | PLACEHOLDER | - | - | main.ts |
| `impact` | ACTIVE | 29 | impact.cardboard, impact.glass, impact.heavy, impact.metal, impact.plastic, impact.trash, impact.wood | intro.ts, main.ts, menuscene.ts, premiere.ts (23) |
| `npcVoice` | ACTIVE | 3 | keeper_alert_01.. | intro.ts, main.ts, menuscene.ts (21) |
| `cash` | ACTIVE | 1 | cash.ogg | intro.ts, main.ts (14) |
| `paper` | ACTIVE | 3 | paper | main.ts, premiere.ts (13) |
| `punchPlayer` | ACTIVE | 2 | bonk.mp3, jab.mp3 | intro.ts, main.ts, menuscene.ts (9) |
| `thing` | ACTIVE | 4 | thing.rubber_duck.ogg, toy_duck_squeak | main.ts (8) |
| `hinge` | ACTIVE | 1 | hinge.ogg | intro.ts, main.ts (7) |
| `whiff` | ACTIVE | 3 | sleeve_whoosh | intro.ts, main.ts (7) |
| `shopBell` | ACTIVE | 1 | shop_door_bell.mp3 | main.ts (7) |
| `grab` | ACTIVE | 1 | grab.mp3 | intro.ts, main.ts, menuscene.ts (6) |
| `smash` | ACTIVE | 9 | wood_impact | intro.ts, main.ts (6) |
| `hammer` | ACTIVE | 3 | hammer_wood | intro.ts, main.ts (4) |
| `pocket` | ACTIVE | 1 | pocket.mp3 | intro.ts, main.ts, menuscene.ts (4) |
| `honk` | ACTIVE | 3 | honk.ogg, horn_long.mp3, horn_short.mp3 | main.ts, menuscene.ts (4) |
| `unlock` | ACTIVE | 3 | gate_bolt | lockui.ts, main.ts (4) |
| `knock` | ACTIVE | 3 | knock | main.ts (3) |
| `card` | ACTIVE | 3 | card | main.ts (3) |
| `pick` | ACTIVE | 1 | pick.ogg | main.ts (3) |
| `step` | ACTIVE | 48 | step.asphalt, step.cardboard, step.carpet, step.concrete, step.dirt, step.grass, step.gravel, step.metal, step.tiles, step.timber, dry_leaves_step, wet_grass_step | feel.ts, main.ts (3) |
| `getUp` | ACTIVE | 3 | keeper_effort_01.. | feel.ts, main.ts (3) |
| `drop` | ACTIVE | 1 | drop.ogg | main.ts (3) |
| `punchWhoosh` | ACTIVE | 4 | punchWhoosh.ogg, sleeve_whoosh | feel.ts, main.ts, menuscene.ts (3) |
| `chime` | ACTIVE | 1 | tnn_clock_bell.mp3 | main.ts (3) |
| `lid` | ACTIVE | 1 | dumpster_metal_lid_slam.mp3 | main.ts (3) |
| `gate` | ACTIVE | 1 | metal_gate_latch_clack.mp3 | main.ts (3) |
| `flutter` | ACTIVE | 1 | pigeons_wings_takeoff.mp3 | main.ts (3) |
| `slapWindup` | ACTIVE | 3 | sleeve_whoosh | main.ts, menuscene.ts (3) |
| `crash` | ACTIVE | 1 | dumpster_metal_lid_slam.mp3 | main.ts, menuscene.ts (3) |
| `bigSwing` | ACTIVE | 3 | sleeve_whoosh | feel.ts, main.ts (2) |
| `pant` | ACTIVE | 3 | cop_run_01.. | feel.ts, main.ts (2) |
| `boardLift` | ACTIVE | 1 | boardLift.ogg | main.ts (2) |
| `tapePeel` | ACTIVE | 1 | tapePeel.ogg | main.ts (2) |
| `mapFold` | ACTIVE | 1 | mapFold.ogg | main.ts (2) |
| `belly` | ACTIVE | 4 | belly | feel.ts, main.ts (2) |
| `till` | ACTIVE | 1 | till.mp3 | intro.ts, main.ts (2) |
| `throw` | ACTIVE | 3 | sleeve_whoosh | feel.ts, main.ts (2) |
| `fence` | ACTIVE | 3 | fence_rattle | main.ts (2) |
| `grip` | ACTIVE | 3 | vault_grip | feel.ts, main.ts (2) |
| `canDrop` | ACTIVE | 1 | vending_can_drop.mp3 | main.ts (2) |
| `chains` | ACTIVE | 1 | chain_rattle.mp3 | main.ts (2) |
| `scream` | ACTIVE | 3 | keeper_gasp_01.. | main.ts, menuscene.ts (2) |
| `quack` | ACTIVE | 1 | duck_pair_quack.mp3 | main.ts (2) |
| `siren` | ACTIVE | 1 | siren.ogg | main.ts (2) |
| `cellDoor` | ACTIVE | 2 | cellDoor | main.ts (2) |
| `splash` | ACTIVE | 2 | footsteps_puddle_splash_sequence | main.ts (2) |
| `fabric` | ACTIVE | 1 | fabric.ogg | feel.ts |
| `koVoice` | ACTIVE | 3 | keeper_gasp_01.. | main.ts |
| `packingTape` | ACTIVE | 3 | packing_tape_rip | main.ts |
| `breakProp` | ACTIVE | 3 | wood_impact | main.ts |
| `strain` | ACTIVE | 3 | keeper_effort_01.. | feel.ts |
| `tapeFlick` | ACTIVE | 1 | tapeFlick.ogg | main.ts |
| `mapSnap` | ACTIVE | 1 | mapSnap.ogg | main.ts |
| `land` | ACTIVE | 2 | land | feel.ts |
| `diveWhoosh` | ACTIVE | 3 | sleeve_whoosh | feel.ts |
| `dodge` | ACTIVE | 3 | sleeve_whoosh | feel.ts |
| `mantle` | ACTIVE | 3 | keeper_effort_01.. | feel.ts |
| `winded` | ACTIVE | 3 | cop_run_01.. | feel.ts |
| `heavyLand` | ACTIVE | 1 | heavyLand.ogg | feel.ts |
| `doorBell` | ACTIVE | 1 | door.mp3 | main.ts |
| `collapse` | ACTIVE | 1 | collapse.mp3 | main.ts |
| `punchHit` | ACTIVE | 5 | punchHit | main.ts |
| `foliage` | ACTIVE | 3 | bush_brush | main.ts |
| `rummage` | ACTIVE | 3 | bin_search | main.ts |
| `cloth` | ACTIVE | 3 | clothes_rustle | main.ts |
| `hangers` | ACTIVE | 3 | coat_hangers | main.ts |
| `book` | ACTIVE | 3 | book_shelf | main.ts |
| `paperBag` | ACTIVE | 3 | paper_bag | main.ts |
| `lightSwitch` | ACTIVE | 3 | light_switch | main.ts |
| `cart` | ACTIVE | 3 | cart_wheel | main.ts |
| `doorChime` | ACTIVE | 3 | shop_chime | main.ts |
| `metalUp` | ACTIVE | 2 | metal_item_pickup | main.ts |
| `glassUp` | ACTIVE | 3 | glass_clink | main.ts |
| `woodUp` | ACTIVE | 3 | wood_impact | main.ts |
| `boxUp` | ACTIVE | 1 | cardboard_box_flex.mp3 | main.ts |
| `ball` | ACTIVE | 3 | ball_bounce | main.ts |
| `claw` | ACTIVE | 1 | claw_motor_close.mp3 | main.ts |
| `shutter` | ACTIVE | 1 | shop_shutter_close.mp3 | main.ts |
| `ratchet` | ACTIVE | 3 | ratchet | main.ts |
| `skateRoll` | ACTIVE | 1 | skateboard_pass.mp3 | main.ts |
| `rustle` | ACTIVE | 3 | bush_brush | main.ts |
| `tapeShot` | ACTIVE | 3 | packing_tape_rip | main.ts |
| `brollyUp` | ACTIVE | 1 | umbrella_pop.mp3 | main.ts |
| `chug` | ACTIVE | 1 | chug.ogg | menuscene.ts |
| `cuffs` | ACTIVE | 1 | cuffs.ogg | main.ts |
| `full` | ACTIVE (made by code on purpose) | - | - | main.ts (15) |
| `lootChime` | ACTIVE (made by code on purpose) | - | - | intro.ts, main.ts (11) |
| `error` | ACTIVE (made by code on purpose) | - | - | main.ts (10) |
| `confirm` | ACTIVE (made by code on purpose) | - | - | main.ts (7) |
| `stampDown` | ACTIVE (made by code on purpose) | - | - | main.ts (6) |
| `uiBack` | ACTIVE (made by code on purpose) | - | - | main.ts, premiere.ts (5) |
| `tnn` | ACTIVE (made by code on purpose) | - | - | main.ts (5) |
| `beep` | ACTIVE (made by code on purpose) | - | - | main.ts (5) |
| `depositTick` | ACTIVE (made by code on purpose) | - | - | intro.ts, main.ts (3) |
| `bigShot` | ACTIVE (made by code on purpose) | - | - | main.ts (3) |
| `pickTick` | ACTIVE (made by code on purpose) | - | - | lockui.ts, main.ts (3) |
| `pickDrop` | ACTIVE (made by code on purpose) | - | - | lockui.ts, main.ts (3) |
| `stash` | ACTIVE (made by code on purpose) | - | - | main.ts (2) |
| `pickSet` | ACTIVE (made by code on purpose) | - | - | lockui.ts, main.ts (2) |
| `finalBeat` | ACTIVE (made by code on purpose) | - | - | main.ts |
| `insert` | ACTIVE (made by code on purpose) | - | - | main.ts |
| `pencil` | ACTIVE (made by code on purpose) | - | - | main.ts |
| `uiClick` | ACTIVE (made by code on purpose) | - | - | main.ts |
| `uiHover` | ACTIVE (made by code on purpose) | - | - | main.ts |
| `copied` | ACTIVE (made by code on purpose) | - | - | main.ts |
| `join` | ACTIVE (made by code on purpose) | - | - | main.ts |
| `hum` | ACTIVE (made by code on purpose) | - | - | main.ts |
| `heroTune` | ACTIVE (made by code on purpose) | - | - | main.ts |
| `checkout` | ACTIVE (made by code on purpose) | - | - | main.ts |
| `respawn` | ACTIVE (made by code on purpose) | - | - | main.ts |

**Nothing sets these off:** tyreRoll, birds, breeze, fenceVault, boxBonk, carHorn, ko, setDown, tillKeys, coins, mimeBox, roundIntro, roundStart, hurry, tick, timeUp, pour, gulp, swallow, glassDown, pintResult, cheer, cueStrike, ballClick, cushion, pocketDrop, dartThunk, dartSting, dartLand, dartWhoosh, juke, banked, lost, rumble, plane, happyHour, chitter, search, spray, sprayStop, drum, firecracker, drill, vault, kick, hat, clubDrop, scratch, glass, piano, target, gameStart, checkpoint, gameDone, oldLady, robStart, engine, radio, raidSiren, tugStart, tugPull, tugWin, taserAim, nightfall, haggleUp, offended, dodgeNpc.

## Every recording we have

| Folder (assets/audio) | Files | In the game's build | Size | Not in the build |
|---|---|---|---|---|
| city | 86 | 55 | 1.5 MB | bicycle_bell.mp3, bicycle_freewheel.mp3, cash_register_coins.mp3, delivery_van_engine_braking.mp3, denim_pocket, footstep_brick, footsteps_wood_stairs_run_sequence.mp3, metal_gate_latch_rattle.mp3, pigeons_wings_takeoff.mp3, police_siren_pass_by.mp3, punch_contact, step_concrete, step_gravel, step_tile, step_wood |
| music1 | 15 | 15 | 5.5 MB | - |
| radio | 12 | 12 | 6.3 MB | - |
| rb43-2/audio | 17 | 11 | 3.0 MB | birds.mp3, horn.mp3, market.mp3, siren-approach.mp3, street.mp3, traffic-rise.mp3 |
| rb43-2/buck | 80 | 80 | 3.0 MB | - |
| rb43-2/tnn | 2 | 2 | 0.1 MB | - |
| rb43-3 | 6 | 6 | 0.5 MB | - |
| rb43-8 | 87 | 87 | 1.1 MB | - |
| rb44 | 16 | 15 | 4.4 MB | quiet_road_wash.mp3 |
| street | 55 | 43 | 0.6 MB | cardboard_drag, drawer_open, mailbox_flap, watch_wind |
| tnn/buck-v1/audio | 60 | 0 | 2.3 MB | BB |
| tnn60 | 31 | 31 | 0.8 MB | - |

