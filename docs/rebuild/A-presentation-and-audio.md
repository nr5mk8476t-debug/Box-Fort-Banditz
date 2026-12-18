# The presentation, menus and audio track (A)

Blake's brief of 2026-12-18: "BOX FORT BANDITZ: PRESENTATION, MENUS & AUDIO OVERHAUL". It runs ALONGSIDE the
gameplay roadmap (`ROADMAP.md`). This file holds the brief in short, the audit (A1), the concepts (A2), the plan and
the questions. Newest state first.

## Where it stands

| Stage | What | State |
|---|---|---|
| A1 | Audit of the menus, the music and the sound code | DONE (below) |
| A2 | Three menu concepts and four logo directions | DONE: he picked A (THE SIGNPOST) and logos 1 + 4 |
| A6 | The sound engine: places, voices, loops, a SOUND TEST page | PART 1 DONE (direction, voice limit, the page); loops and wall muffling to come |
| A3 | The living menu background and THE SIGNPOST menu, built | NEXT |
| A7 | Footsteps by surface, the belly slide, punches, loot impacts | then |
| A8 | Traffic, police, forklift and trolley sound | then |
| A5 | Pause clipboard, loading screens, settings in tabs | then |
| A4 | The lobby scene and CUSTOMISE | then (needs cosmetics on the wire) |
| A9 | City ambience and shop soundscapes | then |
| A10 | Music for each phase, reward sounds | then |
| A11 | Measurements and polish | last |

I moved A6 ahead of the menus' build on purpose: I cannot HEAR anything, so the first thing to make is the page
where Blake can play every sound on its own, change its volume and tell me which are wrong.

## The brief, in short

- Opening the game should feel exciting, funny and its own. Keep the art direction. **Keep the original funky menu
  music: it is part of the game's identity.**
- **Menu:** cardboard, torn paper, packing tape, handwriting, stickers, stamps, spray paint, crooked things, thick
  outlines. Not a clean modern website. Behind it, the REAL city from a slow camera, where something ridiculous
  occasionally happens (a bandit with a television, a cop chasing a golden toilet, a stolen forklift, a runaway
  tyre...): light scripted scenes, not a match. Several camera places; day, sunset, night.
- **Logo:** chunky letters, a cardboard box in a bandit mask, a crooked gold crown, tape, a wobble. Works as an icon.
  Several variations first.
- **Buttons:** PLAY (biggest), JOIN GAME, CUSTOMISE, HOW TO PLAY, SETTINGS, WHAT'S NEW, CREDITS. Hover grows and
  tilts, a click squashes, paper sounds. Never wait for an animation.
- **Lobby:** the bandits standing by their forts or round a table, with name, colour, ready, connection, idles and
  emotes. Host: start, mode, length, players, invite link, code.
- **Customise:** a big bean you can turn; hats, masks, gloves, shoes, accessories, colours, victory dances.
- **Pause:** a crooked clipboard that drops in. Title stays **PAUSED-ISH**, with a rotating subtitle. Resume, match
  overview, objectives, players, invite, controls, settings, lobby, leave. Solo pauses for real.
- **Loading:** funny artwork and rotating lines ("Reminding Kev to wear his seatbelt..."), real progress, never
  padded.
- **Settings:** Graphics, Audio, Controls (with key rebinding), Accessibility. Keep saved preferences.
- **Music:** the original theme stays; new tracks grow from it (lobby, countdown, day, night, chase, preparation,
  legendary sting, campaign, victory, defeat). Not constant: let the city breathe.
- **Sound:** footsteps by surface; the belly slide as a signature; punches and pratfalls; loot impacts by material
  (the piano plays horrible notes); cars, horns, sirens, the forklift's reversing beeper heard round a corner;
  trolleys; ambience by district and by night; a soundscape for each shop; gibberish voices for Kev, Doreen,
  Mr Grimshaw, pedestrians, police; reward sounds by rarity; banking that escalates with value.
- **Engine:** directional, distance, cheap wall muffling, a voice limit with priorities, pooled, no clipping, nothing
  on the network, autoplay rules respected. No copyrighted or unverified sound libraries.
- **Working together:** three menu concepts, logo directions, day and night menu pictures, lobby, pause, settings,
  loading, recordings of sounds, music transitions, before-and-after measurements, and a developer SOUND TEST menu.

## A1: the audit (2026-12-18)

**Menus** (`rebuild/index.html`, `src/ui.css`, 366 lines together): one title panel in the old game's style: a
two-line text logo, a name box, CREATE ROOM, a code box with JOIN, PLAY SOLO, HOW TO PLAY, SETTINGS. The background
is a flat colour: the 3D city is not shown until a match starts. No lobby (the roster is a HUD card inside the
match), no CUSTOMISE, no WHAT'S NEW, no CREDITS. The page icon is a plain box.

**Pause:** a card titled PAUSED-ISH with five buttons. It never pauses, even solo.

**Loading:** a spinner and one line, "Folding cardboard...". No progress.

**Settings** (`src/settings.ts`): twelve controls on one page: master, music and effects volume, mute, mouse
sensitivity, invert, view angle, screen shake, reduced motion, pratfall cam, night, show the numbers. Saved in the
browser. No graphics options, no key rebinding (keys are read by name all through `main.ts`), no UI scale.

**Music** (`src/audio.ts`, the last 150 lines): the old game's title tune, carried over unchanged at RB4. It is
generated in code: 104 beats a minute, a saw-wave bass line of 32 steps, off-beat square chord stabs over four bars,
a kick, a snare and hats. It plays on the title screen and stops when a match starts. **There is no music in a
match at all.** Because it is a pattern in code, new tracks can share its bass line and chords exactly.

**Sound effects** (`src/audio.ts`): about 60 effects, every one generated in code (oscillators and filtered noise);
no audio files, so nothing to license. What is missing:

| Area | Today |
|---|---|
| Direction | None. Every sound plays in the middle. `sfxFrom(dist)` only makes a sound quieter with distance |
| Voice limit | None: each sound makes new nodes; a busy moment can stack dozens (a limiter stops clipping) |
| Loops | Only the throw's charge tone. No engines, no sirens that pass, no ambience, no shop sound |
| Footsteps | One sound for every surface, in three speeds |
| Other players | Their steps are not heard at all |
| Cars | A horn and the splat only: no engines |
| Mixer | Three buses (master, music, effects); the brief wants eight |

**Things in the brief that are not in the rebuild** (to confirm, not to build unasked): the elevated railway; the
laundrette, the luxury watch shop, THE SOGGY SHAMROCK and NEON FEVER (the old game's places); a sunset sky (there is
day and night only); "Boxfort Park" is what the code calls the roundabout. "Shirts" in CUSTOMISE would have to be
body colours and patterns: the content rule is no plates on a bean's chest.

## A2: the concepts (`screenshots/a2/`)

The backdrops are real pictures from the game (445k to 590k triangles a view: inside the 700k budget, so the living
background needs no new scene). The mock-ups are `docs/rebuild/concepts/menu-concepts.html`.

- **A, THE SIGNPOST:** the logo top left, the buttons as cardboard signs nailed to a crooked wooden post, a torn
  WHAT'S NEW note taped bottom right. Two thirds of the screen stays city.
- **B, THE WANTED WALL:** a brick wall down the right with the logo sprayed on it; the buttons are torn posters and
  stickers; a yellow TRASHINGTON TODAY news strip runs along the bottom (where the ridiculous events can be
  "reported").
- **C, THE OPEN BOX:** the logo top centre, the city across the whole screen, and the buttons as price tags along
  the lid of an open cardboard box at the bottom.
- **Logos:** 1 THE STACK (letters with the box peeking over), 2 THE MASCOT (the masked box first), 3 THE STENCIL
  (sprayed on a flattened box), 4 THE STICKER (a round badge).

## How the sound will be checked (I cannot hear it)

1. A SOUND TEST page (`?sounds`) listing every sound with a play button, a volume slider and A / B alternatives.
2. Tests that render sounds offline and measure them: loudness, peak (no clipping), length, and that a sound to the
   left is louder in the left ear.
3. Recordings (WAV files rendered offline) for him to listen to without opening the game.

## His answers (2026-12-18)

1. Menu: **A, THE SIGNPOST.**
2. Logo: **1 (THE STACK) as the wordmark and 4 (THE STICKER) as the icon and badge**, the same masked box in both.
3. Places the rebuild doesn't have (railway, laundrette, watch shop, the pub, the club): **skip until they exist.**
4. Order: **the sound engine and the menu first**, the six fort levels after.

## A6.1 (2026-12-19): his review of A6 part 1, fixed

His seven findings were all real. What changed, in `rebuild/src/audio.ts` unless said:

1. **The voice limit covers every source.** `room()` is asked BEFORE any node is made and `track()` counts the
   source: `blip`, `noise`, `sweepNoise`, `voice` (each syllable), `chargeTone`. The noise buffer is made by
   `noiseBuffer()`, which plays nothing (`sweepNoise` used to start a dummy source for it). The title music has its
   own nodes and is never counted or refused.
2. **The count is live.** A source is forgotten at its scheduled end (`Slot.end`) or at the browser's `ended` event
   (a stop or a cut), whichever is first. `ears().voices` returns to 0 on its own.
3. **Places are scoped.** `sfxAt(dx, dz, yaw, fn, weight)` places only the sounds `fn` makes; `aim` / `aimOff` are
   gone. `main.ts`: `gainAt()` is pure again and `hear(at, fn, weight)` wraps `sfxAt`. Anything outside a `hear`
   (the interface, your pockets, notices, purchases, your own feedback) is in the middle at full volume.
4. **Police sirens:** `loudest()` in `main.ts` returns the car AND its loudness together.
5. **Priority:** a scope's fade is applied to every sound in it (callers no longer pass `g`) and is its score.
   Unscoped = 2 (your own). `threat` (police, alarms, horns, tasers, the reversing beeper) adds 0.5; `ambient`
   halves. When all 64 places are taken a newcomer takes the lowest-scoring sound's place if it scores 0.1 more;
   once half are taken, anything scoring under 0.2 is not started.
6. **The sound test page** (`soundtest.ts`): side (degrees) and distance are separate and go through `sfxAt`; a
   readout says what that means ("heard at 66% loudness, 64% to the left"); REPLAY (R), repeat every N seconds,
   STOP ALL (Esc), RESET SLIDERS, search, categories, the live count, "not played" with a reset, meters for each
   ear and the peak, a MUTED notice. Its volume is `previewVolume()`: the saved settings are never written.
7. **The test** (`tests/rb-sound.mjs`) installs its own probe before the game loads: it wraps `start`, `stop` and
   `connect` in the browser, so it counts real sources and reads the real output (both channels, every sample,
   after the limiter). 38 checks: 100 throws, 100 voices, 100 mixed impacts (64 at once, never more, both counts
   agree, back to zero); 40 charge-and-cancels; a tone left running; a placed sound followed by an interface
   click; four facings; two sirens in both orders; near against far; the sliders; the output peak with 100 at once
   at full volume (0.55 to 0.59 of full scale) and with every sound in turn.

The probe found a bug in my own first version of it (noise sources have their own `start`), which is why the
engine is checked against the browser and not against itself.

## A6 part 1 (2026-12-18): direction, a voice limit, THE SOUND TEST

- (Replaced in A6.1.) `audio.ts`: `aim(dx, dz, yaw)` / `aimOff()` set where the next sounds come from; they are sent to one of seven
  fixed stereo places (`panBus`), so nothing is created per sound. `gainAt()` in `main.ts` calls `aim`, so every
  event that already had a distance now has a side. `VOICES` (64 at once; quiet far sounds give way after 32).
  `ears()` reads how loud each ear is. `soundList()` lists every effect with its options.
- `soundtest.ts`: the page at **`/v2/?sounds`**: a button for each of the 143 sounds and options, sliders for
  volume, side and distance, the title music, PLAY 60 AT ONCE, a meter for each ear, a notes box that is kept.
- `node tests/rb-sound.mjs <dir>` measures it in a browser: a sound on the left is 4.7 times louder in the left
  ear, the mirror on the right, equal in front; sixty at once stays inside the limit; every sound plays without
  an error. Hooks `__rb.ears()`, `__rb.soundAt(name, dx, dz, ...)`.
- Not done yet: sounds that LOOP and move (engines, sirens, the forklift), muffling through walls, separate
  volume sliders for ambience, UI, voices and vehicles. Other players' footsteps are still silent.
