# The presentation, menus and audio track (A)

Blake's brief of 2026-12-18: "BOX FORT BANDITZ: PRESENTATION, MENUS & AUDIO OVERHAUL". It runs ALONGSIDE the
gameplay roadmap (`ROADMAP.md`). This file holds the brief in short, the audit (A1), the concepts (A2), the plan and
the questions. Newest state first.

## Where it stands

| Stage | What | State |
|---|---|---|
| A1 | Audit of the menus, the music and the sound code | DONE (below) |
| A2 | Three menu concepts and four logo directions | DONE: he picked A (THE SIGNPOST) and logos 1 + 4 |
| A6 | The sound engine: places, voices, loops, a SOUND TEST page | PART 1 and A6.1 (his review) DONE; moving loops and wall muffling to come |
| A3 | The living menu background and THE SIGNPOST menu, built | DONE and APPROVED by Blake ("Menu approved", 2026-12-19) |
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
two-line text logo, a name box, CREATE ROOM, a code box with JOIN, PLAY SOLO, HOW TO PLAY, SETTINGS. (Corrected
2026-12-19: I first wrote that the background was a flat colour. It was not: the city was drawn from a camera
circling high over the roundabout, with no traffic or people in it.) No lobby (the roster is a HUD card inside the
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

## A7 and A7.1 (2026-12-19): game sounds, then recorded sounds

A7 part 1 added footsteps for ten surfaces (`sim/surface.ts`), other players' feet, the belly slide's sequence and
loot's own impacts, all made in code. Blake's verdict on hearing them: "the sounds arnt that great. is there another
way we can get proper sounds in the game". So A7.1: a recorded file in `rebuild/src/sfx/` replaces the code-made
sound of the same name; the list of files to make is `sound-list.md`. From here the audio work is: he supplies
clips in batches; I wire anything a clip needs (loops, more takes) and stop polishing synthesis.

## A3 (2026-12-19): THE SIGNPOST, over the living city

**What it is.** `rebuild/index.html` (the `#title` section), `src/ui.css` (the block headed A3), `src/menuscene.ts`,
and the wiring in `main.ts` (`menu()`, `begin()`).

- **The logo** is THE STACK with the masked box: it drops in, the box blinks, its crown slips and is shoved back
  about every 13 seconds, a strip of tape lifts, and the whole thing wobbles when something in the background lands.
  The page icon is THE STICKER. The mascot is one SVG, used wherever the box appears.
- **The signs:** PLAY (the big yellow one), JOIN GAME, CUSTOMISE, HOW TO PLAY, SETTINGS, WHAT'S NEW, CREDITS, nailed
  to a crooked post, each with a torn corrugated end. A sign opens a CARD beside the post (taped paper): PLAY has
  the name box, CREATE ROOM and PLAY SOLO; JOIN GAME has the code box. Everything that worked before still does:
  the ids (`#name`, `#host`, `#solo`, `#joincode`, `#join`, `#invite`, `#btn-how`, `#btn-settings`) are unchanged.
- **Feel:** hover grows and tilts a sign with a paper rustle; a press squashes it with a cardboard knock; the two
  go-buttons add two notes. Nothing waits for an animation. Up and down walk the post, Enter presses, Escape shuts
  a card and hands the focus back; the focused sign has a white ring.
- **Sizes:** everything is in `--u` (a hundredth of a 16:9 screen's width, held to the height on wide screens), so
  the menu keeps its shape from 1024 x 576 to 3440 x 1440 and the city gets the rest.
- **Reduced motion** (the setting, or the system's): no drop, blink, slip, wobble, tilt or fade, and the camera
  holds one composed frame. The gags still play: they are the scene, not decoration on the controls.

**The background** is the match's own renderer and city: no second scene. `MenuScene.frame()` each frame:

- **Six camera moves** of 26 seconds (`SHOTS`): the market and the forts, over the box forts, outside RIVET HARDWARE,
  outside BASS & DISORDER, the east avenue, a rooftop over the skyline. Each was composed from screenshots so its
  subject sits right of the signs and the camera stays outside every building. A short fade covers each cut.
- **Three skies:** day, a new sunset (`View.setSky("dusk")`: a low orange sun, pink clouds, lamps and windows
  coming on) and night. A visit gets the next sky, the next first shot and a different first gag (a counter in the
  browser's storage); `?sky=` and `?visit=` choose.
- **The city's own life:** the traffic (`carAt`) and a patrol car (`beatAt`) on the menu's clock, and the nearest
  pedestrians (`ambient`), exactly as in a match. Nothing is simulated.
- **Eight gags** (`GAGS`), one every 15 to 30 seconds (the first after 5), never the same twice running, never on
  the far rooftop shot: the telly chase; the cop and the banana peel; the stolen forklift with KEV after it; the
  runaway tyre; the box fight and the third bandit; the belly slide into a stack of boxes; the piano and the
  policeman; the cardboard tower. A gag is a pure function of the seconds since it began: at most four actors, up
  to eight props, no physics. When it ends its actors are simply no longer drawn; the boxes it leaves lying about
  go at the next cut. `View.drawCrates` is the new cardboard box (one instanced mesh, sixteen at most).
- **Sound:** the ORIGINAL title tune, untouched (the pattern, tempo and instruments are the same code), now fading
  in over 0.8 s and out over 0.5 s (`musicGate`); asking for it twice cannot start a second copy. Under it, one
  quiet looping wash of the city and each gag's own sounds, placed from the camera at 42% (`MENU.mix`), plus a far
  horn now and then. A hidden tab suspends the audio clock, so nothing plays or is scheduled.
- **Leaving:** `begin()` calls `MenuScene.stop()`: the actors, props, forklift and cars are put away, the wash
  stops, the sky goes back to the match's. Coming back from a match reloads the page, as before.

**Measured (2026-12-19; 1600 x 900; this test box draws in SOFTWARE, so the frame times only compare the two builds
with each other and say nothing about a real graphics card).** Ten seconds of real time each, sound on.

| Build | View | Load | Frames/s | Frame | 99th | Draws | Meshes | Triangles | Heap | Audio now | Audio started in 10 s |
|---|---|---|---|---|---|---|---|---|---|---|---|
| old menu | circling over the roundabout | 5.4 s | 3.5 | 292 ms | 400 ms | 47 | 88 | 459,994 | 181 MB | 4 to 8 | 126 to 133 |
| new | the market and the forts | 6.1 s | 4.8 | 210 ms | 283 ms | 51 | 112 | 441,571 | 211 MB | 5 | 121 |
| new | over the box forts | 5.2 s | 4.2 | 242 ms | 350 ms | 45 | 106 | 422,428 | 211 MB | 2 | 126 |
| new | outside RIVET HARDWARE | 5.8 s | 5.2 | 194 ms | 217 ms | 52 | 112 | 416,531 | 214 MB | 5 | 120 |
| new | outside BASS & DISORDER | 4.9 s | 5.0 | 202 ms | 233 ms | 55 | 97 | 381,036 | 211 MB | 6 | 126 |
| new | the east avenue | 5.5 s | 5.1 | 197 ms | 433 ms | 41 | 111 | 304,931 | 213 MB | 2 | 124 |
| new | a rooftop over the skyline | 6.7 s | 3.7 | 276 ms | 350 ms | 50 | 103 | 545,133 | 187 MB | 3 | 121 |

What it shows: the new menu draws about 20 more meshes (the cars, the pedestrians, the boxes) and fewer triangles
than the old high view in five shots of six; it was not slower here in any shot. Memory is up about 30 MB (the
pedestrians' and actors' meshes and the loot models the gags use). Load time is the same within the run-to-run
spread (4.9 to 6.7 s against 5.4 s). The audio sources are almost all the title tune's own notes (about 12 a
second); the menu adds one looping wash. Posed with a gag running, the heaviest view was 545,133 triangles and 55
draws (budgets: 700,000 and 250). NOT measured: a real GPU, a low-end laptop, memory over a long stay on the menu.

**What is not there.** CUSTOMISE opens a card that says it is coming (A4). The golden toilet has no model, so the
cop chases a washing machine's drum; a toilet is on the asset list. There is no video WITH sound: the recording is
silent (the browser here cannot capture audio), so the tune over the scene still needs his ears.

**Tests.** `node tests/rb-mainmenu.mjs <dir>` (both servers): the signs, cards, keyboard, the music's single copy
(counted by its step rate), a hidden tab, solo three times over with the menu and music checked gone each time, a
room created from the menu and joined from another browser, an invite link, five screen sizes, reduced motion, and
150 seconds of the gag schedule on a hand-turned clock. `node tests/rb-mainmenu-shots.mjs <dir>` poses every shot,
sky and gag and checks each against the budgets. `node tests/rb-menu-perf.mjs <label> [visit...]` measures a build.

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
