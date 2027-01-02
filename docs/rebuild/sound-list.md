# Recorded sounds: what to make, and what to call each file

Blake (2026-12-19), on the code-made effects: "the sounds arnt that great. is there another way we can get proper
sounds in the game". There is: the game now plays a RECORDED file in place of any code-made sound, by name.

## How it works

1. Make or find a clip (an AI sound-effect generator, your own recording, or a CC0 library: free to use, no credit
   required). No copyrighted game or film sounds.
2. Save it as `.ogg` (best), `.mp3` or `.wav`. Mono. Trim the silence off both ends. Keep it as short as the table says.
3. Name it exactly as in the table and put it in `rebuild/src/sfx/`. Several takes of one sound get `_1`, `_2`, `_3`.
4. Send the files to me (or commit them). At the next build that sound is the recording; everything without a file
   stays code-made, so nothing is ever silent.
5. Check it at `/v2/?sounds`: a recorded sound has a green edge, and the PLAYING button switches between the
   recordings and the code-made versions so you can compare.

Direction, distance, the 64-sound limit and the volume sliders all apply to recordings exactly as before.
The original title MUSIC is not on this list: it stays as it is.

## What is already recorded (2026-12-19)

108 free clips are in (see `rebuild/src/sfx/SOURCES.md`): every `step.*`, `belly`, `punchPlayer`, `punchHit`, `land`,
`heavyLand`, `impact.wood / metal / glass / plastic / cardboard / heavy / trash`, `grab`, `pocket`, `drop`, `cash`,
`cuffs`, `cellDoor`, `paper`, `card`, `knock`. A file of your own with the same name replaces any of them. What the
free packs could NOT supply is everything with character: voices, farts, the bonk, the knock-down, cars, horns,
sirens, the forklift, the duck, the toilet, the piano, the stings. Those rows below are the ones still worth making.

## Batch 1: what you hear every second (do these first: 34 files)

| File | Takes | Length | Ask for |
|---|---|---|---|
| `step.concrete_1..4` | 4 | 0.2 s | a single cartoon footstep, sneaker on a concrete pavement, dry, close |
| `step.asphalt_1..4` | 4 | 0.2 s | a single footstep on gritty tarmac road |
| `step.grass_1..3` | 3 | 0.25 s | a single soft footstep on grass |
| `step.timber_1..3` | 3 | 0.2 s | a single footstep on a hollow wooden shop floor |
| `step.tiles_1..3` | 3 | 0.2 s | a single sharp footstep on shop floor tiles |
| `step.gravel_1..3` | 3 | 0.25 s | a single crunchy footstep on gravel |
| `diveWhoosh` | 1 | 0.3 s | a short cartoon whoosh, someone diving forward |
| `belly` | 2 | 0.4 s | a ridiculous cartoon belly flop onto the ground: a rubbery splat with a thud |
| `scrape.concrete` | 2 | 0.25 s | a short rough cloth scrape along concrete |
| `scrape.timber` | 1 | 0.25 s | a short squeaky slide on a polished wooden floor |
| `getUp` | 2 | 0.4 s | a short goofy cartoon grunt, "hup", getting up off the floor, no words |
| `punchWhoosh` | 2 | 0.2 s | a fast cartoon punch swing whoosh, no impact |
| `punchPlayer` | 3 | 0.3 s | a classic cartoon punch landing: a rubbery smack with a little bonk |
| `knockdown` | 1 | 0.9 s | a cartoon body falling over, a thud then dizzy twinkling birds |
| `bonk` | 2 | 0.4 s | a hollow comedy BONK, head hitting a wall, coconut-like |

## Batch 2: loot and the city (38 files)

| File | Takes | Length | Ask for |
|---|---|---|---|
| `grab` | 2 | 0.2 s | a quick cartoon "yoink" snatch, a short upward pop |
| `pocket` | 1 | 0.25 s | a small item slipped into a pocket, a quick zip-rustle |
| `drop` | 1 | 0.2 s | a small object set down on the ground |
| `impact.wood` | 2 | 0.3 s | a hollow wooden knock, a plank dropped |
| `impact.metal` | 2 | 0.5 s | a metal clang with a short ring, a pipe dropped |
| `impact.rubber` | 2 | 0.3 s | a bouncy rubber thump |
| `impact.plastic` | 2 | 0.3 s | a plastic clatter, a gadget dropped |
| `impact.glass` | 2 | 0.4 s | a delicate glass clink, not a smash |
| `impact.cardboard` | 2 | 0.3 s | a cardboard box dropped, a crunch and a shuffle |
| `impact.heavy` | 2 | 0.6 s | a deep heavy industrial thud, a washing machine dropped |
| `impact.luxury` | 1 | 0.5 s | a small expensive-sounding chime, a jewel set down |
| `thing.crt_tv` | 1 | 0.6 s | an old television dropped: a thud and a burst of static |
| `thing.rubber_duck` | 2 | 0.3 s | a rubber duck squeak |
| `thing.golden_toilet` | 1 | 0.5 s | a heavy ceramic toilet clunk with a little gold ring |
| `riff.crash` | 1 | 1.5 s | a grand piano dropped: a crash and several horrible wrong notes |
| `banked` | 1 | 0.8 s | a cash register "ka-ching" with coins and a rubber stamp |
| `cash` | 1 | 0.5 s | a short bright cash register ding with coins |
| `honk` | 3 | 0.5 s | a small cartoon car horn, impatient, one honk |
| `engine` | 2 | 0.6 s | a small toy-like car passing by, a short drive-by |
| `splat` | 1 | 0.6 s | a cartoon splat, someone flattened by a car, comic not gory |
| `fart` | 3 | 0.5 s | a short comedy fart |
| `siren` | 1 | 1.0 s | one cycle of a cartoon police siren, two tones up and down, loops cleanly |
| `whistle` | 1 | 0.5 s | a police whistle, one sharp blast |
| `chug` | 1 | 0.25 s | one chug of a forklift's diesel engine, loops |
| `beep` | 1 | 0.25 s | a single reversing-vehicle beep |
| `crash` | 1 | 0.8 s | a shopping trolley crashing over, metal rattle and spilling |

## Batch 3: people and rewards (26 files)

| File | Takes | Length | Ask for |
|---|---|---|---|
| `npcVoice` | 6 | 0.5 s | short cartoon gibberish reactions, no real words: surprised, annoyed, panicked, laughing (one each, two spare) |
| `scream` | 2 | 0.6 s | a short comedy scream, cartoon, not frightening |
| `guard` | 1 | 0.6 s | a gruff gibberish "oi!" shout, no real words |
| `slip` | 1 | 0.7 s | a banana-peel slip: a slide whistle up, then a thud |
| `squeak` | 1 | 0.3 s | a rubber chicken squeak-honk |
| `boing` | 1 | 0.5 s | a cartoon spring BOING |
| `alarm.shop` | 1 | 1.2 s | a shop burglar alarm bell, loops |
| `shopBell` | 1 | 0.6 s | a shop door bell, a little ding-a-ling |
| `cellDoor` | 1 | 0.8 s | a jail cell door slamming shut with a clank |
| `cuffs` | 1 | 0.4 s | handcuffs clicking shut |
| `zap` | 1 | 0.6 s | a cartoon taser zap, crackly, comic |
| `paper` | 2 | 0.15 s | a tiny paper or cardboard rustle (the menu, under the pointer) |
| `knock` | 2 | 0.2 s | a knuckle knock on thick cardboard (the menu, a press) |
| `confirm` | 1 | 0.4 s | a cardboard knock followed by two bright rising notes |
| `card` | 1 | 0.3 s | a sheet of card slapped onto a board |
| `roundStart` | 1 | 1.0 s | a short funky fanfare, "go!", brass stab and a drum hit |
| `lost` | 1 | 1.0 s | a sad trombone, three notes down |
| `stash` | 1 | 0.8 s | a short triumphant sparkle, a legendary find |

## Later (ask me when the first three are in)

Loops that move (a proper engine, a siren that passes, the forklift), ambience by district and by night, each shop's
own background, and the named voices (KEV, DOREEN, MR GRIMSHAW): these need a little more engine work on my side
first, and I will write their list when it is ready.

## A prompt you can paste into a sound generator

"Short cartoon sound effect for a goofy slapstick video game. [the 'Ask for' text]. Dry, close, no music, no
reverb, no background noise, mono. About [length]."

## Where sounds may come from (2027-01-02)

- **OpenGameArt and Kenney**: I can download from these. Check each page's licence.
- **BigSoundBank**: I may SEARCH it and read its pages, never fetch its audio (its robots.txt and /ai.txt say so). Blake
  downloads ("Download all results from this page" makes one zip) and attaches it. Credit Joseph Sardin,
  BigSoundBank.com, in the game's credits if any are used.
- **Freesound**: its robots.txt shuts automated tools out altogether. Blake can download by hand.
- Voices: Blake turned down every library voice (A7.3). Next idea: he and his friends record them.
