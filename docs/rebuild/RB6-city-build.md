# RB6 (the build): Trashington 350 you can walk around (2026-12-07)

Blake: "I want this to be a proper city landscape so what ever you got to do to make it feel fun and lived in."
The plan (v3, `city350/README.md`) is now the map the game loads.

## What is there
- **The middle:** the roundabout, four fort plots on it, and the market: SELL, BUY, CRAFT and SCRAP stalls round
  THE GOLDEN DUCK's plinth.
- **The streets:** two avenues and two ring streets with centre lines, pavements, lamps, trees and bins, plus the
  alleys and back lanes from the plan.
- **About 100 buildings**, each the shape of its lot (cut corners, tapers, set-backs), with windows, doors, roofs and
  chimneys, in each neighbourhood's colours.
- **The open places:** car parks with cars, greens, allotments, playgrounds, scrapyards and ball courts. All can be
  crossed.
- **Four open shops** (SCREW LOOSE, PLUG & PRAY, SPIN SIN, TICKED OFF) with their RB2 floors and loot.
- **Eight shop shells** with their names and "OPENING SOON".
- **Four landmarks**, tall, named, shut: THE DUSTY RELIC, THE BIG PIGGY BANK, LUCKY DUCK CASINO, HOTEL COST-A-LOT.
- **Passers-by:** up to 12 near you, walking loops round the blocks.
- A wall round the edge and a far skyline. Night works (lit windows, lamp pools).

## How it is built
- `sim/scene.ts` picks the map once (`MAP`): the city for people, the old yard for tests (`?map=city` overrides).
- `sim/cityscene.ts` turns the checked plan into the same parts the yard used, so collision, loot, forts and the
  renderer needed no second code path. Buildings are `prism` parts; their collision is the shared `polyBox`.
- **Drawing:** the map is cut into 58 m squares, each one merged mesh per material. Squares outside the view or
  beyond the haze are not drawn.
- **Passers-by** are worked out from the match clock, so every player sees the same ones and they cost no network.
  They are decoration: no collision, no reactions yet.

## Measured (software renderer: relative only)
| View | Draws | Triangles |
|---|---|---|
| The whole city from above (never seen in play) | 104 | 334 thousand |
| Over the roundabout | 72 | 248 thousand |
| On foot (nine views) | 45 to 60 | 121 to 197 thousand |

Budget: 250 draws, 700 thousand triangles. Full table: `screenshots/rb6/costs.json` (night: `costs-night.json`).

## Tests
- `rebuild/test/citysim.test.ts` (4): the map has its forts, SELL pad, four working shops and stock; nothing solid
  stands in a street, on the roundabout's road or in a shop doorway; a run with the real movement code from a fort,
  round the roundabout and in through Screw Loose's door; no building stands on a yard, archways and walk-throughs are clear underneath, and a run with the real
  movement code goes through a walk-through.
- `tests/rb-city-shots.mjs`: 13 views day and night, and a play check (take the duck, bank it, sell for $150).
- The old tests and the two-browser e2e still run on the yard.

## RB6.1: plan v4, the city closes in
Blake's words and answers are in `city350/brief.md`. What changed:
- `CITY.avenue` 8 to 4.6 and `STREET` 12 to 6.6; buildings now stand on their lot line (they were 1.5 m inside it),
  so the avenues went from 19 m wall to wall to 9.2 m.
- After the lanes are cut, each lot is split into a row of buildings (`row()` in `city.ts`): fronts 9 to 16 m, three
  in ten joints left as a gap (1.5 m, or 3 m), deep lots split again back to back, over half the buildings stepped
  back up to 3 m on one side. Four gaps in ten are bridged (`plan.arches`).
- `Plot.cls` is the class of its ring (`classAt`): the scene dresses every building by it.
- `arcade` lots are buildings on legs: solid from 3.4 m up, open underneath.
- Windows are not drawn on a wall that faces another building's lot.
- On foot the views now cost 47 to 62 draws and 140 to 336 thousand triangles. The whole city from above is 104 draws
  and 455 thousand.
- `npx tsx tools/city-spots.ts` (from `rebuild/`) finds an archway, a walk-through and a yard for the pictures.

## Known limits
1. A shop plan can't be rotated, so the four open shops are all in the south quarters. North-side forts walk further.
2. BUY, CRAFT and SCRAP are signs only. Landmarks can't be entered.
3. Passers-by don't react to anything.
4. Forts all face south.
5. The underside of an archway or walk-through is plain dark; no lamps under them yet.
6. The two-browser e2e has not been run on the city map, only on the yard.
7. Not yet measured on a real graphics card.
8. Squeeze-throughs are 1.5 m: not tried with the biggest loot or in a fight.
9. Passers-by keep to the block edges; none use the alleys.
