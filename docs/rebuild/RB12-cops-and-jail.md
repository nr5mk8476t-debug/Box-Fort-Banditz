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
