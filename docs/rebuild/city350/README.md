# Trashington 350: the plan (v3), measured

Made by `npx tsx tools/city-report.ts` (from `rebuild/`) out of `rebuild/src/sim/city.ts`. Change the plan there and run
it again. The picture is `map.png` (`map.svg`). This is a PLAN to agree, not yet the map the game loads.

v3. Blake on v1 (a mirrored grid): "too boxy... the grey bits aren't being used". On v2 (four districts on four
different street patterns): "too much angles... honestly I was happy with the other one, just add a little bit of
irregular stuff, I just don't want every building to be square." So: v1's straight streets, with the irregularity in
the lots (alleys a few degrees off square, corners cut off, fronts set back), and places where blank lots were.

## The neighbourhoods
- **THE LANES** (NE): shut shops and market yards. 112 lots.
- **TERRACE ROWS** (NW): rows of houses, allotments and playgrounds. 114 lots.
- **THE YARDS** (SE): sheds, garages and scrapyards. 105 lots.
- **POSH END** (SW): flats, greens and the best loot. 107 lots.

## The numbers
- **Size:** 350 x 350 m. Buildings cover 53%; open places 3%; the rest is streets, alleys and the roundabout.
- **Lots:** 12 shops, 4 landmarks, 398 blocks of homes and businesses, 24 open places (car parks, greens, allotments, playgrounds, scrapyards, ball courts).
- **The roundabout:** a market plaza 24 m across with the four stalls; the forts' ring from 14 to 33 m out (each fort's plot is 19 m across); the road from 35 to 44 m.
- **How fast you cover ground** over a long run, measured with the game's movement code (stamina running out and
  coming back): empty-handed 9.5 m/s; a hands thing 8.8; a heave 5.2; a drag 3.7.

## From the nearest fort's gate to each front door (routes go round the buildings)
| Place | District | Tier | Nearest fort | Furthest fort | Out, empty | Home with a heave | Home dragging |
|---|---|---|---|---|---|---|---|
| WHEELIE DODGY CYCLES | THE LANES | low | 64 m | 90 m | 7 s | 12 s | 18 s |
| OFF YOUR ROCKER | TERRACE ROWS | low | 61 m | 86 m | 6 s | 12 s | 17 s |
| SCREW LOOSE HARDWARE | THE YARDS | low | 53 m | 74 m | 6 s | 10 s | 15 s |
| PLUG & PRAY REPAIRS | POSH END | low | 54 m | 75 m | 6 s | 10 s | 15 s |
| BASS & DISORDER | THE LANES | mid | 111 m | 136 m | 12 s | 21 s | 30 s |
| BOARD SILLY | TERRACE ROWS | mid | 114 m | 139 m | 12 s | 22 s | 31 s |
| SPIN & SIN LAUNDRETTE | THE YARDS | mid | 119 m | 144 m | 12 s | 23 s | 32 s |
| BOLT FROM THE BLUE | POSH END | mid | 119 m | 144 m | 12 s | 23 s | 32 s |
| CARAT & RUN | THE LANES | high | 167 m | 192 m | 17 s | 32 s | 45 s |
| SOFA SO GOOD | TERRACE ROWS | high | 166 m | 192 m | 17 s | 32 s | 45 s |
| TICKED OFF | THE YARDS | high | 172 m | 197 m | 18 s | 33 s | 47 s |
| RICH SOUNDS, POOR DECISIONS | POSH END | high | 171 m | 196 m | 18 s | 33 s | 47 s |
| THE DUSTY RELIC | THE LANES | landmark | 191 m | 217 m | 20 s | 37 s | 52 s |
| THE BIG PIGGY BANK | TERRACE ROWS | landmark | 202 m | 227 m | 21 s | 39 s | 55 s |
| LUCKY DUCK CASINO | THE YARDS | landmark | 208 m | 233 m | 22 s | 40 s | 57 s |
| HOTEL COST-A-LOT | POSH END | landmark | 210 m | 235 m | 22 s | 40 s | 57 s |

**From your nearest fort, on average:** a low shop 58 m (53 to 64), mid 116 m (111 to 119), high 169 m (166 to 172), a landmark 202 m (191 to 210).

## Is it fair?
Each fort's sixteen trips added up (every shop and landmark once): fort 1: 2372 m; fort 2: 2375 m; fort 3: 2407 m; fort 4: 2410 m. The best-placed fort
walks 1.6% less than the worst-placed one. The forts sit close together in the middle, so the differences
between districts are shared by everyone; what differs is which district is on your doorstep. The tests fail if any
fort's total is more than 6% off another's, or if any tier is out of order in any district.
