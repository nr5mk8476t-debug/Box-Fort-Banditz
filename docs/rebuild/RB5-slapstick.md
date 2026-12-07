# RB5: moving, sliding, punching and throwing (2026-12-07)

Blake's brief: the look is right, so make MOVING fun: "if running, sliding, punching and throwing feel bad, the game
will become boring." Take ownership, make my own schedule, ask only when a design decision really needs him.

## 1. What already worked (the inventory, before changing anything)
| System | State before RB5 | What I did with it |
|---|---|---|
| Movement rules | the old game's `shared/src/movement.ts`, unchanged: momentum, skid, stamina, crouch, slide, dodge, ledge climb, stumble | kept as it is (measured below: it is already quick to respond) |
| Camera blending between 60 Hz steps (the RB3.1 stutter fix) | working | untouched; the new test of your own throw uses the same blend |
| Prediction and reconciliation | working: 10 s of running, jumping, sliding with zero corrections at 0, 110 and 250 ms | the new slide rules run inside the same predicted step, and that test still passes |
| The slide | existed underneath (sprint + C), but one fixed speed, no dive, nothing on hitting a wall, a crouch pose for an animation | rebuilt as the belly slide (section 3) |
| Punching | did not exist in the rebuild | added (section 4) |
| Throwing | did not exist; a dropped thing fell straight down with no bounce | added, on the old game's tested item physics (`shared/src/itemPhysics.ts`) (section 5) |
| Items | one ownership state machine, no duplicates (tested) | the same machine; a thrown thing is simply "in the world" again |
| Gloves | one fixed mesh: both hands moved together | two bones, so each hand moves on its own (section 6) |

**Baseline numbers** (RB4, two browsers on this software-rendering box, so frame times are relative only): 43 meshes,
43 draws, 182 thousand triangles; host step 0.037 ms; 6 KB/s down a player. Existing problems recorded separately:
frame times on this box (98 ms median) are the box, not the game; four prediction corrections on the host in the e2e
come from the test teleporting players.

## 2. Movement: measured, and left alone
`npx tsx tools/move-report.ts` (run from `rebuild/`) measures the real rules in a test gym:

| What | Measured |
|---|---|
| Standing to walking speed (6.7 m/s) | 0.13 s |
| Walking to a stop | 0.18 s, 0.51 m |
| Standing to a full sprint (10.8 m/s) | 0.20 s |
| Sprint to a stop (the skid) | 0.28 s, 1.41 m |
| Full sprint to backing away | 0.22 s |
| A 90 degree turn at a sprint | 0.25 s |
| Jump | 1.10 m high, 0.58 s in the air; 6.3 m long at a sprint |

That is responsive with a little weight, which is what the brief asks for, so I changed none of it. Tests now also
cover: running into a wall at an angle (you slide along it), into a corner and straight back out (no sticking), up a
flight of 12 cm steps at full speed, through a 1.3 m doorway.

## 3. The belly slide (the signature move)
**How to do it:** sprint, then press C. C on its own while walking is still a crouch.

| Rule | Value (all in `rebuild/src/sim/tune.ts`) | Why |
|---|---|---|
| The dive multiplies the speed you came in at | x1.18, at most 13.5 m/s | a full sprint gives the long slide (8.7 m); a short run-up gives a short one |
| Friction slows it; you can steer a little | the old game's numbers | predictable; steering makes it fun without making it a car |
| It lasts at most 0.85 s, then a 1 s wait | old game's | so it can't be chained into a faster way to travel |
| Jump cancels it and keeps the speed | old game's | the one way to chain out of it |
| **The flop:** sprint + C before you're up to speed | 7.4 m/s for 0.5 s (about 3 m) | pressing the slide never does nothing |
| **BONK:** losing half your speed in one step while sliding at 5.5 m/s or more | bounce back at 1.8 m/s, dazed 0.55 s | funny, never clips into the wall, and the camera is not snapped |
| A glancing hit on a wall | no bonk: you slide along it | only a real belly-first hit counts |
| Kerbs and steps under 0.45 m | the slide carries on down (and up) them | it used to stop in mid-air at a kerb |
| **Bowling:** a slide at 6 m/s or more into someone standing | they go down for 1 s and drop what they hold; you keep 55% of your speed | the slide is worth doing for more than speed |
| Carrying a big thing (heave or drag) | no slide (you can't sprint) | you'd have to drop it first |

What you see: a launch (the bean leaves the ground with its arms out), a splat (it flattens), a wobble along the
floor with its heels kicking and its chin up, a bounce back to its feet. In first person both gloves reach out in
front, the view tips forward as you commit and widens while you slide. Everyone else sees the same bean.

The engine has boxes, not true slopes: a "slope" is a run of low steps, which a slide follows. A real ramp would need
new collision code; I have not added it.

## 4. Punching
**How:** left click with empty hands. Fists alternate.

| Rule | Value | Why |
|---|---|---|
| Wind-up before the fist lands | 0.1 s | long enough to see coming, short enough to feel instant |
| Time between punches | 0.5 s | mashing does not punch faster (tested) |
| Reach and width | 1.9 m; 52 degrees either side | the old game's reach |
| What a hit does | a shove (4.5 m/s), a 0.25 s flinch, whatever is in their HANDS pops out | you can interrupt someone carrying loot; pockets are safe |
| Knockdown | the third hit on the same player inside 6 s; or ONE hit if they are belly-sliding or in the air | no giant launches; comedy from catching someone mid-slide |
| After a knockdown | down 1.2 s, then cannot be knocked down for 2.5 s; your next punch takes 1.2 s | no stun-locking (tested) |
| One punch hits one player, once | the nearest in front | no double hits |
| Walls | a punch never lands through one | tested through a 20 cm wall |
| Nobody in reach | the fist boots a small loose thing in front of you (6 m/s) | punching the scenery does something |

**With something in your hands, a click is never a punch:** it winds up a throw. So it is always clear which one you
are doing: empty hands punch, full hands throw.

## 5. Throwing
**How:** hold left click (or F) to wind up, let go to throw. A tap is a gentle toss; 0.7 s is the full throw. A bar
under the crosshair shows the wind-up. **F with empty hands throws the last thing you pocketed.** G still just puts a
thing down.

| Carried as | Tap to full throw | Notes |
|---|---|---|
| a pocket thing (a can) | 6 to 17 m/s: 4 to 12 m | |
| a hands thing (a toaster) | 5 to 14 m/s: 3 to 9 m | |
| a heave | 4 to 7.5 m/s | you stagger for 0.4 s afterwards |
| a drag (THE GOLDEN DUCK, a washing machine) | 2.5 to 4 m/s: about 2 m | more of a shove; you stagger for 0.5 s |

- It leaves from beside your head, 0.55 m out. If a wall is that close it leaves from nearer you, so nothing is ever
  let go inside or beyond a wall (tested point blank).
- It keeps half your own speed, so a throw on the run goes further.
- Flight is the old game's item physics: gravity, a bounce that depends on what the thing is mostly made of (rubber
  bounces, electronics thud), friction, then it goes to sleep and is not simulated or sent again.
- Fast throws are moved in smaller steps, so a full-speed can does not pass through a 20 cm wall (48 angles and
  distances tested).
- **Hitting a player:** one hit a throw. A shove; a heavy thing also makes them stagger and drop what they hold. A
  thrown thing never knocks anyone down and never hits the thrower. After the hit it is harmless.
- **Catching:** a thing in the air can be grabbed like any other. Two grabs at once go through the same fair window as
  before: exactly one owner.
- Banked loot is a record, not a thing, so it can't be thrown; a thrown thing can't be banked until someone picks it
  up again. Thirty pick-up, throw and drop cycles end with the same number of things (tested).

## 6. The gloves
Smaller and rounder than RB4's, with a knuckle pad, a stubby thumb and a rolled cuff; the sleeves are shorter so they
stop hiding the road. They now move one at a time: a punch is one fist snapping to the middle of the view; a wind-up
brings them back and up; a slide puts both out in front; a bonk throws them up. What you carry sits between them and
follows where you look (it was fixed in the world before, and small things sat below the bottom of the screen).
Sheets at 70, 90 and 110 degrees on 16:9, 21:9 and 4:3 are in `screenshots/rb5/`.

## 7. Multiplayer
- **Your own throw is shown at once.** Your machine flies the thing with the same physics the host uses, so it leaves
  your hand the instant you let go. When it lands, is caught or hits someone, the host's answer takes over.
  Tested at 0 ms, 110 ms and 110 ms with jitter: it ends within 2 cm of the host's position and the picture never
  moves more than a thrown thing does in one tick.
- A throw and a punch carry the number of the movement step they were made on, and the host waits (half a second at
  most) for that step, so the throw leaves from where YOU saw yourself.
- The dive, the flop and the bonk are part of the predicted step, so they happen at once on your screen with no
  correction.
- Being punched, bowled over or hit is decided by the host. On your screen it arrives one trip later, as a shove.
- Other players see: the punch wind-up and what it hit, the throw, the slide, the bonk, the knockdown.
- **Not shown to others yet:** someone winding up a throw (the snapshot's eight flag bits are all used).

## 8. Cost
| | Before (RB4) | After |
|---|---|---|
| Draws in the yard view | 43 | 43, plus 1 while impact stars are on screen |
| Host step, 4 players, nothing loose | 0.037 ms in the browser | 0.020 ms under the test runner |
| Host step with 40 / 85 things thrown at once | (no physics) | 0.028 / 0.029 ms: 0.2% of a tick |
| A snapshot | about 320 bytes | the same when things are asleep; 20 bytes more for each thing in the air |
| The game's own code | 153 KB | 180 KB |

Sleeping things cost nothing. The absurd worst case (all 85 stocked things in the air at the same moment) would be
about 34 KB/s for a second, over the 30 KB/s budget; 40 at once is about 16.

## 9. Tools added
- `rebuild/test/gym.ts`: a test course (open floor, a long wall, a 20 cm wall, a corner, a 1.3 m doorway, a kerb, low
  steps, a ledge). `moves.test.ts` (26 tests) and `moves-net.test.ts` (6) run in it.
- `tools/move-report.ts` (movement in numbers), `tools/sim-bench.ts` (what the rules cost).
- A **sparring dummy** when you play solo ("Dummy Dave": strolls about, gets back up). `?bots=0..3`.
- `tests/rb-clips.mjs`: frame-exact clips (the game runs on a clock the recorder steps), so a clip plays at true speed
  however slowly this box draws. `tests/rb-hands-shots.mjs`: the glove sheets.

## 10. What I could not judge
I have no screen, speakers or hands on this box. The rules, the numbers and the pictures are checked; **the feel is
yours to judge.** In particular:
1. The slide: is 8.7 m too long or too short? Should it steer more?
2. Punch timing: is a 0.1 s wind-up snappy enough? Is three punches the right number?
3. Throw wind-up: 0.7 s to full. Distances.
4. How much the view moves on a dive and a bonk.
5. Glove size.

## 11. Decisions I made that you may want to change
1. Three punches to floor someone (one if they are sliding or in the air). There is no health bar.
2. A thrown thing shoves but never knocks down.
3. A belly slide bowls a standing player over.
4. Punches knock loot out of HANDS only, never pockets.
5. A sparring dummy joins you in solo.
