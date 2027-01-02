# RB44: what to record next, for ChatGPT (and Blake)

Checked against every file in the project first (`audio-audit.md`): nothing here exists already. One file for each sound, named exactly like this, no combined reels. Mono for anything that comes from a place in the city, stereo for beds and music. MP3 or OGG, 48 kHz, trimmed at both ends, peaks no higher than -2 dB.

**A = you would notice tomorrow. B = makes the city funnier. C = when there's time.**

Put them in one folder on one branch and say so: each row says where it plugs in, and the ones marked `sfx.` or `personality.ts` work the day the file arrives.

| | File | What it's for | Seconds | Takes | Plays | Sides | From a place? | What it should sound like | Plugs into |
|---|---|---|---|---|---|---|---|---|---|
| **A** | `rain_street_bed.mp3` | Rain, out in it: what you hear for a whole wet match | 24 to 30 | 1 | loop | stereo | everywhere | Steady rain on paving and brick, no thunder, no music, no traffic. Seamless loop | rainSound in audio.ts (a canvas recording is standing in) |
| **A** | `rain_roof_bed.mp3` | Rain heard from inside a shop | 20 | 1 | loop | stereo | everywhere | The same rain on a flat roof and windows, dull and close | rainSound, cover 1 |
| **A** | `shop_room_bed.mp3` | Inside a shop: now you only hear the street, muffled | 24 | 1 | loop | stereo | everywhere | Quiet room tone: a fridge, a strip light, a floorboard. No voices | scape.ts: a sixth place |
| **A** | `arrest_sting.mp3` | The cuffs go on | 2 to 3 | 2 | one-shot | stereo | no | Two or three notes, trombone or muted trumpet, falling. Funny, not sad | jailSounds in main.ts |
| **A** | `jail_blues.mp3` | Twenty seconds in the cell | 18 to 20 | 1 | one-shot | stereo | no | A slow, sorry little blues on one harmonica or an upright bass. Ends by itself | dj.ts, a new state |
| **A** | `knockdown_1..4.mp3` | Anybody floored. You turned down every library one | 0.8 to 1.2 | 4 | one-shot | mono | yes | A cartoon fall: a whistle down or a wobble, then a soft body thud. Dry | sfx.knockdown |
| **A** | `bonk_1..3.mp3` | A knock on the head, a wall, a pan | 0.3 to 0.5 | 3 | one-shot | mono | yes | A hollow coconut or wooden-block bonk. Dry, no echo | sfx.bonk |
| **A** | `whistle_1..3.mp3` | A policeman's or a shopkeeper's whistle from further off | 0.5 to 0.9 | 3 | one-shot | mono | yes | One short blast on a pea whistle | sfx.whistle |
| **A** | `alarm_shop.mp3` | A posh shop's alarm | 6 | 1 | loop | mono | yes | An old electric bell on a wall, ringing hard | sfx.alarm |
| **A** | `alarm_raid.mp3` | Somebody is in your fort | 3 | 1 | one-shot | mono | yes | A bicycle bell, pans and a hand-cranked siren, home-made | sfx.raidAlarm |
| **B** | `camera_shutter_1..2.mp3` | Caught on camera; the photographer's | 0.5 to 0.8 | 2 | one-shot | mono | yes | A chunky old shutter and a flash popping | sfx.cameraFlash |
| **B** | `camera_turn.mp3` | The shop camera turning to look at you | 0.9 | 1 | one-shot | mono | yes | A small tired motor, a click at the end | to be added with the file |
| **B** | `phone_ring_old.mp3` | A stolen telephone that rings when it is dropped | 2 | 2 | one-shot | mono | yes | A real bell telephone, two rings, tinny | personality.ts, phone |
| **B** | `alarm_clock_ring.mp3` | A stolen alarm clock | 1.8 | 2 | one-shot | mono | yes | A wind-up twin-bell clock going off | personality.ts, alarmclock |
| **B** | `toy_windup_1..2.mp3` | The wind-up toy and the robot dog, being carried off | 1.2 to 2 | 2 | one-shot | mono | yes | A clockwork toy whirring and running down | personality.ts, windup |
| **B** | `robot_butler_grumble_1..4.mp3` | The robot butler, being dragged | 1 to 2 | 4 | one-shot | mono | yes | A small tinny machine voice grumbling, no clear words, or 'Unhand me.' | personality.ts, robot |
| **B** | `tv_static_burst.mp3` | A telly landing badly | 0.5 | 2 | one-shot | mono | yes | A burst of static and a low electrical thump | personality.ts, telly |
| **B** | `talking_bear_1..4.mp3` | A bear that says something it shouldn't | 1.5 | 4 | one-shot | mono | yes | A pull-string toy voice, too friendly: 'I saw that.' 'Don't put me down.' | personality.ts, teddy |
| **B** | `cuckoo_clock.mp3` | Any big clock, landing | 1.5 | 1 | one-shot | mono | yes | A cuckoo clock's spring giving up, one cuckoo | personality.ts, cuckoo |
| **B** | `drag_stone_1..3.mp3` | Statues, basins, the golden toilet | 1.1 | 3 | one-shot | mono | yes | Something stone or china dragged over paving | drags.ts |
| **B** | `drag_rubber_1..3.mp3` | Tyres, the ducks, a giant boot | 0.9 | 3 | one-shot | mono | yes | Thick rubber juddering over paving | drags.ts |
| **B** | `dog_bark_far_1..3.mp3` | A dog behind an upstairs window | 1 to 2 | 3 | one-shot | mono | yes | A medium dog, two or three barks, a street away | scape.ts, Life |
| **B** | `laugh_far_1..3.mp3` | Somebody laughing round a corner | 1.5 | 3 | one-shot | mono | yes | One or two people, outdoors, not close | scape.ts, Life |
| **B** | `car_wont_start.mp3` | A parked car that won't | 3 | 2 | one-shot | mono | yes | A starter motor turning over, twice, and giving up | scape.ts, Life; sfx.ignition |
| **B** | `police_station_bed.mp3` | The booking hall and the cell | 20 | 1 | loop | stereo | everywhere | An old office: a typewriter far off, a phone, a chair, a strip light | scape.ts |
| **B** | `keys_jangle_1..2.mp3` | The sergeant walks past your cell | 1.2 | 2 | one-shot | mono | yes | A big ring of keys on a belt, walking | jailLife in main.ts |
| **B** | `final_thirty.mp3` | The last thirty seconds of a round | 30 | 1 | one-shot | stereo | no | The chase band, wound up tight, a clock under it. Must leave room for a voice | dj.ts; a code-made beat is there now |
| **C** | `valuable_delivery.mp3` | Dragging something legendary home | 16 to 20 | 1 | one-shot | stereo | no | A sneaky bass line with a grin. Ends by itself | dj.ts |
| **B** | `victory_filthy_rich.mp3` | You win | 8 to 10 | 1 | one-shot | stereo | no | The menu tune's own hook, played by the whole band | results |
| **C** | `defeat.mp3` | Somebody else did | 4 | 1 | one-shot | stereo | no | The same hook on one sad trombone | results |
| **C** | `skate_pop.mp3` | A skateboarder's little jump | 0.3 | 1 | one-shot | mono | yes | A tail snapping on paving | sfx.skatePop |
| **C** | `yap_1..3.mp3` | The small dogs | 0.5 | 3 | one-shot | mono | yes | A very small, very cross dog | sfx.yap |
| **C** | `drip_1..3.mp3` | A tunnel, after rain | 0.3 | 3 | one-shot | mono | yes | One drop into a puddle, a little echo | sfx.drip |
| **C** | `gust_1..2.mp3` | The wind that takes the newspaper, and the hat | 1.2 | 2 | one-shot | mono | yes | A real gust between buildings | sfx.gust |
| **C** | `forklift_beep.mp3` | The forklift backing up | 0.4 | 1 | one-shot | mono | yes | One reversing beep, slightly flat | sfx.beep in main.ts |

## Buck Boxley (Voice A, as before)

Each needs its own file and is only ever said when the thing has really happened.

| File | Line | When |
|---|---|---|
| `arrest.moustache.mp3` | "Another promising criminal career, cut short by a man with a moustache." | somebody is arrested |
| `arrest.rooms.mp3` | "Congratulations! You've unlocked government-funded accommodation." | somebody is arrested |
| `arrest.dignity.mp3` | "Police have recovered the stolen merchandise. Unfortunately, they haven't recovered your dignity." | arrested with two things or more on them |
| `duck.grime.mp3` | "A local resident has stolen a rubber duck. Authorities are calling it organised grime." | the giant duck is banked |
| `escape.road.mp3` | "That was either a daring escape, or a complete failure to understand road safety." | got away with two stars or more |
| `buy.concerning.mp3` | "Our financial experts describe this purchase as deeply concerning." | somebody buys a trolley |
| `fort.rooms.mp3` | "That fort now has more rooms than my apartment. I'm absolutely furious." | a fort reaches level four |
| `bank.insurance.mp3` | "Another successful delivery. Whatever you do, don't tell the insurance company." | one delivery worth $600 or more |
| `cops.pileup.mp3` | "Three officers, one banana peel. We'll have the replay at eleven." | two policemen go down within five seconds |
| `lead.change.mp3` | "We have a new leader! Linda, take the old one's picture down." | the richest bandit changes, after round two |

## Not needed

More footsteps, belly slides, drags, pigeons, doors, tills, pick-ups, chase music, city beds, horns, engines or sirens. Those are in.

## Yours to choose, not to record

Fifteen sounds in the last packs wait for a yes: see `audio-audit.md` and the page `?audio`.
