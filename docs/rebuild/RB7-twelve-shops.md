# RB7: all twelve shops open (2026-12-08)

Blake (not at home, answering questions): next = "the other eight shops". This update does that, and records his
other answers for the updates that follow.

## What changed
- **A shop plan can face any way.** `PlacedShop.turn` (0 = door north, 1 west, 2 south, 3 east). A plan is still
  drawn facing north; the builders make it unturned and `swingPart` puts each piece where it stands. Solid pieces stay
  square to the map (their sides swap), so collision is unchanged.
- **Eight new floorplans** in `rebuild/src/sim/shops2.ts`, from his brief (`shops-plan.md`):

| Shop | Tier | Inside | Layout | Doors | Centrepiece |
|---|---|---|---|---|---|
| WHEELIE DODGY CYCLES | low | 14 x 18 m | showroom loop | front, rear roller | THE THIRD WHEEL |
| OFF YOUR ROCKER | low | 18 x 16 m | three staged rooms | front, loading, side | SLIGHTLY HAUNTED |
| BASS & DISORDER | mid | 18 x 16 m | showroom, two listening rooms | front, loading | STEALTH EDITION |
| BOARD SILLY | mid | 16 x 16 m | diagonal zigzag | corner front, side loading | THE COMMUTER |
| BOLT FROM THE BLUE | mid | 20 x 18 m | two bays | front, roller, side | THE MID-LIFE CRISIS |
| CARAT & RUN | high | 18 x 18 m | horseshoe counter | front, controlled rear | THE DIAMOND PIGEON |
| SOFA SO GOOD | high | 22 x 18 m | three suites | front, loading | THE EXECUTIVE CHAIR |
| RICH SOUNDS, POOR DECISIONS | high | 20 x 18 m | two demo rooms | front, rear through the store | NEIGHBOUR REMOVER 9000 |

- **In the city:** every quarter now has an open low, mid and high shop. Each faces the street on the side of its block
  nearest the middle (north in the south of the map, south in the north). The high shops have a guard.
- **Dressed** in the same way as the first four (their own colours in `render/dress.ts`), with the asset chat's loot
  models on the shelves.

## Checked (the same checks as the first four, for all twelve, in the city)
- Every loot spot can be reached; nothing required is a dead end; the main aisle takes two players abreast.
- At least two doors; the centrepiece fits out of at least one.
- Walked with the real movement code: in for the centrepiece and out with it by every door it fits.
- Staff can see some of the stock but not all of it.
- `test/turn.test.ts`: each plan stood facing all four ways; walls, stock, staff and the sign land where the plan says.

## Performance (software renderer: relative only)
The first build with twelve shops doubled the cost (116 draws and 452 thousand triangles from your fort), because
every shop's stock was drawn from anywhere on the map. Fixed at the source:
- loot further than 55 m from you isn't drawn (`LOOT_REACH`);
- a shop's inside (stock, fittings, floor) is its own mesh, drawn within 34 m (`INSIDE_REACH`).

| View | Before RB7 (4 shops) | After (12 shops) |
|---|---|---|
| From your fort | 56 draws, 240 thousand triangles | 42 draws, 242 thousand |
| Trolley Road | 59, 224 thousand | 51, 220 thousand |
| The whole city from above (not seen in play) | 104, 455 thousand | 170, 678 thousand |

Budget: 250 draws, 700 thousand triangles. The sign sheet grew from 2048 x 2048 to 2048 x 4096 (it was full).

## Known limits
1. Diagonal displays (Board Silly, Wheelie) are stepped square blocks: fixtures can't be angled yet.
2. Glass (listening rooms, the test bench) is a solid or half-height wall for now.
3. Staff still only stand there. Next is how they react.
4. Thrown loot more than 55 m away isn't drawn.
5. The two-browser e2e runs on the yard map (four shops), not the city.

## Blake's answers for what comes next (2026-12-08)
1. **Day and night:** 3 minutes of day, 1 minute 30 of night.
2. **Staff, by class:** low = the keeper chases you himself; mid = calls the cops; high = alarms and shutters.
3. **Caught by a cop:** "you go to jail for 20 seconds of the round, with a lock picking game, refer back to the old
   box fort bandits on how the cops and jail worked. But can you design a really cool police station as well."
4. **Winning:** "apply for the mayor with aura points, aura points are gained from doing funny/cool things. Each day
   there should be a specific list of aura tasks... broadcasted to all the players and goes away after someone has
   completed it." His examples: peeing on another player's box fort, belly sliding in the bowling alley, dancing on
   top of the tallest tower.
5. **BUY stall:** carrying gear, movement gear, silly weapons. (He did not pick fort defences for it.)
6. **Passers-by:** more of them, and they react.
7. **Traffic:** a few slow cars.

Open points from those answers: a bowling alley and a police station are new buildings he has now asked for; where
they go, and what "dancing" and "peeing" are as moves, need his say.
