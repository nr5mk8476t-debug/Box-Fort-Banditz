# Trashington 350: the plan (v3), measured

Made by `npx tsx tools/city-report.ts` (from `rebuild/`) out of `rebuild/src/sim/city.ts`. Change the plan there and run
it again. The picture is `map.png` (`map.svg`). This is a PLAN to agree, not yet the map the game loads.

v3. Blake on v1 (a mirrored grid): "too boxy... the grey bits aren't being used". On v2 (four districts on four
different street patterns): "too much angles... honestly I was happy with the other one, just add a little bit of
irregular stuff, I just don't want every building to be square." So: v1's straight streets, with the irregularity in
the lots (alleys a few degrees off square, corners cut off, fronts set back), and places where blank lots were.

## The neighbourhoods
- **THE LANES** (NE): shut shops and market yards. 73 lots.
- **TERRACE ROWS** (NW): rows of houses, allotments and playgrounds. 73 lots.
- **THE YARDS** (SE): sheds, garages and scrapyards. 81 lots.
- **POSH END** (SW): flats, greens and the best loot. 83 lots.

## The numbers
- **Size:** 350 x 350 m. Buildings cover 51%; open places 3%; the rest is streets, alleys and the roundabout.
- **Lots:** 12 shops, 5 landmarks, 277 blocks of homes and businesses, 16 open places (car parks, greens, allotments, playgrounds, scrapyards, ball courts).
- **The roundabout:** a market plaza 24 m across with the four stalls; the forts' ring from 14 to 33 m out (each fort's plot is 19 m across); the road from 35 to 44 m.
- **How fast you cover ground** over a long run, measured with the game's movement code (stamina running out and
  coming back): empty-handed 9.5 m/s; a hands thing 8.8; a heave 5.2; a drag 3.7.

## From the nearest fort's gate to each front door (routes go round the buildings)
| Place | District | Tier | Nearest fort | Furthest fort | Out, empty | Home with a heave | Home dragging |
|---|---|---|---|---|---|---|---|
| WHEELIE DODGY CYCLES | THE LANES | low | 52 m | 73 m | 5 s | 10 s | 14 s |
| OFF YOUR ROCKER | TERRACE ROWS | low | 50 m | 71 m | 5 s | 10 s | 14 s |
| SCREW LOOSE HARDWARE | THE YARDS | low | 51 m | 72 m | 5 s | 10 s | 14 s |
| PLUG & PRAY REPAIRS | POSH END | low | 53 m | 74 m | 6 s | 10 s | 14 s |
| BASS & DISORDER | THE LANES | mid | 130 m | 156 m | 14 s | 25 s | 36 s |
| BOARD SILLY | TERRACE ROWS | mid | 117 m | 143 m | 12 s | 23 s | 32 s |
| SPIN & SIN LAUNDRETTE | THE YARDS | mid | 128 m | 153 m | 13 s | 25 s | 35 s |
| BOLT FROM THE BLUE | POSH END | mid | 139 m | 164 m | 15 s | 27 s | 38 s |
| CARAT & RUN | THE LANES | high | 166 m | 189 m | 17 s | 32 s | 45 s |
| SOFA SO GOOD | TERRACE ROWS | high | 163 m | 185 m | 17 s | 31 s | 44 s |
| TICKED OFF | THE YARDS | high | 174 m | 199 m | 18 s | 33 s | 47 s |
| RICH SOUNDS, POOR DECISIONS | POSH END | high | 158 m | 180 m | 17 s | 30 s | 43 s |
| THE DUSTY RELIC | THE LANES | landmark | 211 m | 237 m | 22 s | 41 s | 58 s |
| THE BIG PIGGY BANK | TERRACE ROWS | landmark | 213 m | 239 m | 22 s | 41 s | 58 s |
| LUCKY DUCK CASINO | THE YARDS | landmark | 201 m | 227 m | 21 s | 39 s | 55 s |
| HOTEL COST-A-LOT | THE YARDS | landmark | 148 m | 170 m | 16 s | 28 s | 40 s |
| THE BANKRUPT BALLET | POSH END | landmark | 203 m | 226 m | 21 s | 39 s | 55 s |

**From your nearest fort, on average:** a low shop 51 m (50 to 53), mid 129 m (117 to 139), high 165 m (158 to 174), a landmark 195 m (148 to 213).

## Is it fair?
Each fort's sixteen trips added up (every shop and landmark once): fort 1: 2538 m; fort 2: 2552 m; fort 3: 2549 m; fort 4: 2561 m. The best-placed fort
walks 0.9% less than the worst-placed one. The forts sit close together in the middle, so the differences
between districts are shared by everyone; what differs is which district is on your doorstep. The tests fail if any
fort's total is more than 6% off another's, or if any tier is out of order in any district.
