# RB12: the police station, the cops and the jail

## Blake's brief (2026-12-08)
"Maybe work on the cops and jail. Refer back to the old police station for the design on the outside. Refine the
inside a lot more. Make sure there is a holding cell. A chief's office upstairs overlooking outside. An evidence room.
And a reception as well. A police coffee break lounge too."

Earlier (RB7's answers): caught = "go to jail for 20 seconds of the round, with a lock picking game, refer back to the
old Box Fort Banditz... design a really cool police station as well".

## His answers to my questions
1. Where: the mid ring, on an avenue.
2. Upstairs: real stairs you walk up (new to this game: its own stage).
3. Cops, first version: foot cops, wanted stars 1 to 3 (more chase per star; a shout, a grab you can dodge with Q;
   they lose you when you break line of sight; they can be punched down). Cars and tasers later.
4. Caught: what you carried goes to the evidence room, where anyone can steal it back.
5. Heat comes from: shop staff calling it in (already), punching a cop, hitting a passer-by, a cop seeing you carry
   stolen loot, robbing another player.
6. Jail: pick the lock (out the back, still wanted at 1 star) or wait the 20 s (out the front, clean).
7. Patrols: a few cops on the beat, and the station's own staff.
8. Jokes inside: doughnuts everywhere, silly evidence, a wanted board with players on, a useless chief.

## The stages
1. **The station, ground floor (done).**
2. Cops and jail: stars, beats, the chase, the grab, the bust, the cell, the lock, the evidence room.
3. Stairs and the chief's office upstairs.
4. The other heat sources, and the wanted board's faces.

## Stage 1: the station
- **Where:** the north-west quarter's mid block, on Binbag Avenue (x about -8 to -33, z 86 to 110), its doors facing
  east onto the avenue. About 100 m from the roundabout. The two north forts are nearer to it than the two south ones.
- **Outside, from the old game's precinct:** pale walls, blue trim, a blue name board, glass along the ground floor, a
  flat blue canopy with a blue lamp either side, and the corner glass of the chief's office upstairs.
- **Inside (24 x 22 m, `rebuild/src/sim/station.ts`, drawing: `docs/rebuild/shops/police.svg`):**
  - RECEPTION: the desk sergeant behind the desk, a bench (WAIT HERE (FOREVER)), LOST PROPERTY, the wanted board.
  - THE BOOKING HALL: fingerprints, a height chart, riot gear, the back door to the yard.
  - THE HOLDING CELL: bars on two sides so everyone walking past can see who is in; a bunk. No door you can walk
    through: people are put in and let out by the rules (stage 2).
  - THE COFFEE LOUNGE: a sofa, a table of doughnuts, the coffee counter, mugs, and THE EMERGENCY DOUGHNUT (the
    station's centrepiece loot).
  - THE EVIDENCE ROOM: EXHIBITS A-M and N-Z (a rubber chicken, a tin of beans, a box of evidence), the CONFISCATED
    shelf (empty until someone is caught), a guard at its door. Two ways in: from the hall and from the lounge.
- **It is a plan like a shop's**, so the same checks measured it (no problems; main aisle 2.0 m; the doughnut fits
  out of both doors) and its staff already react as a high-end shop's: steal from the police and the alarm goes
  (heat +2) and the evidence guard chases you.
- The strip down the left of the booking hall is kept clear for the stairs.
- New for plans: the fixture kind `bars` (solid, drawn by the dressing), `sign` (the name board's colours), `civic`
  (a plain front: no awning or window display). A new outfit, `cop`.
- 8 new loot ids without models (`rebuild/tools/loot-wanted.json`).

## Stage 2a: the cops and the cell (done)
The rules are `rebuild/src/sim/cops.ts`; every number is in `COPS` in `rebuild/src/sim/tune.ts`.

| What | Now |
|---|---|
| Stars | heat 1 = one, 3 = two, 5 = three |
| Cops sent | one per star |
| Police on the map | 8: four on beats round the mid ring, four outside the station |
| Speeds | beat 2.0 m/s, jog 4.4, run 7.48 (your walk 6.67, your sprint 10.81) |
| They see | 24 m by day, 30 m at night, 200 degrees wide; within 3 m whatever way they face |
| The grab | starts within 1.3 m, lands after 0.55 s if you're within 2.0 m and not dodging; then 1.1 s before another |
| Losing them | unseen 0.8 s: they go to where they saw you and look about for 6 s |
| Cooling | unseen 6 s: heat drops by one every 5 s |
| Punching one | he's down 3 s; heat +2 |
| The cell | 20 s; then outside the front doors, heat 0 |
| Your loot | on the CONFISCATED shelf in the evidence room; it belongs to the station now, so its guard reacts |

Decisions I made that Blake may want changed:
- Being nicked wipes your heat (as the old game).
- The cell has no door: you are put in and taken out by the rules. Up to four players fit.
- Cops ignore cars, banana peels and passers-by for now, and never enter the cell.
- Beat cops walk straight along the pavement and pass through street furniture, as the passers-by do.

## Stage 2b: the lock (done)
The old game's lock-picking screen and rules, unchanged (`shared/src/lockpick.ts`, `rebuild/src/lockui.ts`). In the
cell, E starts on the lock (a fresh one each time). 4 to 6 pins; one is STUCK at a time; set it while its top is in
the green; three slips bring the guard (4 s); the tension lasts 12 to 17 s. Open = out the back door with one star.
Waiting = out the front after 20 s with none.

## Questions for Blake once he has played it
1. Is 20 s the right time, given that a good pick takes about 10 to 15 s?
2. One cop per star: enough, or should three stars mean more?
3. Should being nicked wipe your heat (as now), or leave you with a star?
4. Should cops trip on banana peels and get knocked over by cars?
5. The evidence shelf holds everyone's confiscated loot together. Should a rival stealing YOUR loot from it be told
   to you?

## Stage 3: the stairs and the chief's office (done)
- Twelve steps (28 cm each) up the left wall of the booking hall, towards the front, to a floor 3.38 m up over
  reception (24 x 8 m).
- THE CHIEF'S OFFICE: the front corner (8 x 7.6 m), glass on two sides over the avenue; his desk; TROPHIES (ALL
  MINE); the chief asleep. THE DETECTIVES' ROOM: the rest (16 x 7.6 m).
- Loot upstairs: two WORLD'S BEST CHIEF trophies, GOLDEN HANDCUFFS, a box of evidence.
- Known and accepted for now:
  - the windows are open frames (no see-through material yet);
  - cops and shop staff don't climb stairs; upstairs you can't be grabbed, but heat doesn't cool in the station;
  - the desk sergeant "sees" a theft upstairs as if it were on his floor (the alarm still goes);
  - the chief never wakes.

## Stage 4: the other ways to be wanted, and the board (done)
| What | Seen by | Heat |
|---|---|---|
| Hitting a passer-by | another passer-by within 14 m with a clear view, or any cop | +1 |
| Knocking loot out of a rival | a cop | +1 |
| Punching a cop | (he noticed) | +2 |

At most one report every 4 s for the same player. The MOST WANTED board hangs behind the reception desk and lists
whoever has stars, most wanted first.

## Blake's calls after stage 4 (RB14)
- A cop who only sees you carrying loot does nothing: that report was removed. Cops come when a shop calls it in,
  when a crime is seen, or when your heat is up.
- The police wear a badge on the chest (his exception to the no-chest-plates rule) and on the cap.
- They are PEDESTRIANS from now on. Ones you haven't done anything to go on about their day.
