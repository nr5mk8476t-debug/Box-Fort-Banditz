# RB20: BASS & DISORDER, the music shop

Blake (2026-12-13), with four photos (`docs/rebuild/refs/music/`): "can you make the music shop around half the size
of the mechanics shop, and could you add an open upstairs mezzanine area, and put pianos and bigger instruments up
there, on the ground floor, is a standard music shop, make it look cool, no mistakes please, full detailed, no room
for error, ask me questions that you need to know."

## His answers
1. Where the mezzanine goes: **across the back half**.
2. How the grand piano leaves: **shove it off the edge**.
3. Things to do in there: **play the instruments; the amp stack stuns; the mirror ball and neon**.
4. The mood: **dark and neon, one bored rocker**.

## The shop (the plan: `rebuild/src/sim/shops6.ts`, `BASS`)
- **14 x 16 m = 224 m2**, exactly half the mechanic's 448. A `shed` 7 m high, mid class, on its old site.
- **Two doors:** the entrance (2.2 m) and a back door (1.6 m) behind the basses.
- **The front half is open to the roof:** THE BIG AMP in the corner by the door, the wall of guitars down the right,
  two islands of amp stacks, a PA speaker, the lighting truss and the mirror ball overhead, the stairs up the left wall.
- **Under the mezzanine:** the glass counter of pedals with the bored rocker behind it and STRINGS AND THINGS on the
  wall behind him; basses and two keyboards on the left; the wall of cymbals and two drum kits on rugs on the right.
- **The mezzanine** (3.36 m up, over the back half): THE BABY GRAND on its rug, three upright pianos along the back,
  a harp, two double basses, timpani, a marimba, and loot (a tuba, a cello, a piano stool, a metronome, sheet music).
  A rail runs along its edge with a **2.3 m gap** in front of the grand, hazard tape on the floor and a sign under it:
  DO NOT PUSH PIANO.
- **Stairs:** twelve steps of 28 cm, 1.7 m wide. You can also carry the piano down them, slowly.

## The rules (every number is in `shops6.ts`)
- **The grand piano** is the centrepiece (a drag: $235). Pick it up, walk it to the gap and throw: it goes over the
  edge. `CRUSH`: any heave or drag coming DOWN faster than 5 m/s flattens whoever it lands on (players, staff, cops,
  pedestrians) for 2.4 s. A heave across a level floor never gets that fast, so only a real drop counts. It lands
  with every key at once.
- **THE BIG AMP** (`AMP`): E at its dial, a 0.7 s rising whine, then everyone in front of it (9 m, a cone 35 degrees
  either side, the ground floor of its own shop only) goes over for 1.8 s and is thrown back. Not whoever turned it
  up. Staff and cops too. It rests 14 s.
- **The lights** (`DARK`): E at the fuse box on the back wall. Lights off = the staff see 40% as far. For you it is
  night indoors: the neon glows. Anyone can turn them back on.
- **Play the instruments** (`PLAY`): E at a drum kit, a keyboard, a piano, the harp, the timpani or the marimba plays
  a short riff everyone nearby hears. Once every 0.8 s. No reward yet (an aura task later?).
- **Staff:** a mid shop, so the bored rocker calls the cops when he sees a theft. He can't see the mezzanine from the
  shop floor.
- Standing right at a thing you can use (0.7 m), E uses it; otherwise E takes the nearest loot, as before.

## How it is built
- `sim/shops.ts`: fixture kind `inst` (an instrument, by `style`), plan fields `spots` (things to use) and `ground`
  (a shed's floor colour).
- `sim/shops6.ts`: `BASS`, `MEZZ`, `INST`, `AMP`, `DARK`, `PLAY`, `CRUSH`, `spotsIn(placed)`.
- `sim/sim.ts`: action `spot`; `Sim.spotAt`, `dark`, `spotRev`, `useSpot`, `ampStep`, `crush` (from `stepLoose`);
  events `play`, `lights`, `amp`, `blast`, and `splat` with `car: -3` (something fell on you).
- `sim/staff.ts`: `StaffHost.dark`; nobody is seen above 2.4 m.
- `net`: a `dark` message (the shops whose lights are off); `ClientSession.spotAt`, `dark`.
- `render/music.ts`: every instrument, the slatwall sections, the glass counter, the front, the mezzanine's rail, the
  truss, the mirror ball, the neon. `render/proc.ts`: stand-in models for the grand piano and eight more loot.
  `render/bean.ts`: outfit `rocker` (hat kind `mullet`). `audio.ts`: `sfx.riff(what)`.
- Tests: `rebuild/test/bass.test.ts` (city only, 6 tests); `node tests/rb-bass-shots.mjs <dir>` (pictures, a play
  check, costs); hooks `__rb.spots()`, `__rb.dark()`.

## Limits, said plainly
- Staff and cops don't climb stairs: the mezzanine is a safe place from them (they wait below).
- The mirror ball doesn't turn and throws no moving light.
- The amp's blast isn't stopped by furniture, only by the shop's own walls.
- Nine new loot ids have stand-in models built in code until the asset workshop makes them
  (`rebuild/tools/loot-wanted.json`).
- Others don't see the amp's dial move; they hear the whine.

## Questions for Blake
1. The piano pays $235 and flattens whoever is under it. Should dropping it BREAK it (worth less, or only scrap)?
2. Should the bored rocker wake up when the piano lands or the amp goes off (call it in at once)?
3. Should playing an instrument do anything yet (draw the keeper over, annoy pedestrians), or wait for aura tasks?
4. Is the shop dark enough, or too dark to read from the door?
5. Which shop next?

## Update, 2026-12-13 (RB21)
Blake's verdict on this look: it "feels like a nightclub". The dark-and-neon dressing, the mirror ball and the giant
pink guitar were replaced in RB21 (`RB21-music-shop-refit.md`). The rules above still stand; the big amp now stands
at the far end of the guitar wall, and DO NOT PUSH PIANO is on the piano.
