# Trashington 350: the plan, measured

Made by `npx tsx tools/city-report.ts` (from `rebuild/`) out of `rebuild/src/sim/city.ts`. Change the plan there and run
it again. The picture is `map.svg`. This is a PLAN to agree, not yet the map the game loads.

## The numbers
- **Size:** 350 x 350 m. Built on: 52% (the rest is road, pavement, alleys and the roundabout).
- **Plots:** 12 shops, 4 landmarks, 88 blocks of housing and shut shops, 52 alleys.
- **The roundabout:** a market plaza 24 m across with the four stalls; the forts' ring from 14 to 33 m out (each fort's plot is 19 m across); the road from 35 to 44 m.
- **How fast you cover ground** over a long run, measured with the game's movement code (stamina running out and
  coming back): empty-handed 9.5 m/s; a hands thing 8.8; a heave 5.2; a drag 3.7.

## From the nearest fort's gate to each front door (routes go round the buildings)
| Place | Quarter | Tier | Nearest fort | Furthest fort | Out, empty | Home with a hands thing | Home with a heave | Home dragging |
|---|---|---|---|---|---|---|---|---|
| SCREW LOOSE HARDWARE | NE | low | 46 m | 70 m | 5 s | 5 s | 9 s | 12 s |
| PLUG & PRAY REPAIRS | NW | low | 46 m | 70 m | 5 s | 5 s | 9 s | 12 s |
| WHEELIE DODGY CYCLES | SE | low | 46 m | 70 m | 5 s | 5 s | 9 s | 12 s |
| OFF YOUR ROCKER | SW | low | 46 m | 70 m | 5 s | 5 s | 9 s | 12 s |
| SPIN & SIN LAUNDRETTE | NE | mid | 123 m | 148 m | 13 s | 14 s | 24 s | 33 s |
| BASS & DISORDER | NW | mid | 123 m | 148 m | 13 s | 14 s | 24 s | 33 s |
| BOARD SILLY | SE | mid | 123 m | 148 m | 13 s | 14 s | 24 s | 33 s |
| BOLT FROM THE BLUE | SW | mid | 123 m | 148 m | 13 s | 14 s | 24 s | 33 s |
| TICKED OFF | NE | high | 176 m | 201 m | 18 s | 20 s | 34 s | 48 s |
| CARAT & RUN | NW | high | 169 m | 194 m | 18 s | 19 s | 32 s | 46 s |
| SOFA SO GOOD | SE | high | 176 m | 201 m | 18 s | 20 s | 34 s | 48 s |
| RICH SOUNDS, POOR DECISIONS | SW | high | 169 m | 194 m | 18 s | 19 s | 32 s | 46 s |
| THE MUSEUM | NE | landmark | 219 m | 244 m | 23 s | 25 s | 42 s | 60 s |
| THE BANK | NW | landmark | 219 m | 244 m | 23 s | 25 s | 42 s | 60 s |
| THE CASINO | SE | landmark | 219 m | 244 m | 23 s | 25 s | 42 s | 60 s |
| THE LUXURY HOTEL | SW | landmark | 219 m | 244 m | 23 s | 25 s | 42 s | 60 s |

**Average trip from your nearest fort:** low shop 46 m, mid 123 m, high 172 m, landmark 219 m.

## Is it fair?
Every fort has one landmark in its own quarter and three further away. For each landmark, the nearest fort is
219 to 219 m away and the furthest 244 to 244 m: the four quarters are mirror images, so no fort is better placed
than another. Because the forts sit close together in the middle, the "home" advantage on a landmark is only about
25 m.
