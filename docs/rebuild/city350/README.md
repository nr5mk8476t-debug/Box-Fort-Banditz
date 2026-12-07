# Trashington 350: the plan (v3), measured

Made by `npx tsx tools/city-report.ts` (from `rebuild/`) out of `rebuild/src/sim/city.ts`. Change the plan there and run
it again. The picture is `map.png` (`map.svg`). This is a PLAN to agree, not yet the map the game loads.

v3. Blake on v1 (a mirrored grid): "too boxy... the grey bits aren't being used". On v2 (four districts on four
different street patterns): "too much angles... honestly I was happy with the other one, just add a little bit of
irregular stuff, I just don't want every building to be square." So: v1's straight streets, with the irregularity in
the lots (alleys a few degrees off square, corners cut off, fronts set back), and places where blank lots were.

## The neighbourhoods
- **THE LANES** (NE): shut shops and market yards. 49 lots.
- **TERRACE ROWS** (NW): rows of houses, allotments and playgrounds. 45 lots.
- **THE YARDS** (SE): sheds, garages and scrapyards. 49 lots.
- **POSH END** (SW): flats, greens and the best loot. 44 lots.

## The numbers
- **Size:** 350 x 350 m. Buildings cover 40%; open places 9%; the rest is streets, alleys and the roundabout.
- **Lots:** 12 shops, 4 landmarks, 111 blocks of homes and businesses, 60 open places (car parks, greens, allotments, playgrounds, scrapyards, ball courts).
- **The roundabout:** a market plaza 24 m across with the four stalls; the forts' ring from 14 to 33 m out (each fort's plot is 19 m across); the road from 35 to 44 m.
- **How fast you cover ground** over a long run, measured with the game's movement code (stamina running out and
  coming back): empty-handed 9.5 m/s; a hands thing 8.8; a heave 5.2; a drag 3.7.

## From the nearest fort's gate to each front door (routes go round the buildings)
| Place | District | Tier | Nearest fort | Furthest fort | Out, empty | Home with a heave | Home dragging |
|---|---|---|---|---|---|---|---|
| WHEELIE DODGY CYCLES | THE LANES | low | 57 m | 82 m | 6 s | 11 s | 15 s |
| OFF YOUR ROCKER | TERRACE ROWS | low | 53 m | 78 m | 6 s | 10 s | 14 s |
| SCREW LOOSE HARDWARE | THE YARDS | low | 49 m | 72 m | 5 s | 9 s | 13 s |
| PLUG & PRAY REPAIRS | POSH END | low | 51 m | 74 m | 5 s | 10 s | 14 s |
| BASS & DISORDER | THE LANES | mid | 109 m | 134 m | 11 s | 21 s | 30 s |
| BOARD SILLY | TERRACE ROWS | mid | 111 m | 136 m | 12 s | 21 s | 30 s |
| SPIN & SIN LAUNDRETTE | THE YARDS | mid | 109 m | 134 m | 11 s | 21 s | 30 s |
| BOLT FROM THE BLUE | POSH END | mid | 110 m | 135 m | 12 s | 21 s | 30 s |
| CARAT & RUN | THE LANES | high | 167 m | 193 m | 18 s | 32 s | 46 s |
| SOFA SO GOOD | TERRACE ROWS | high | 169 m | 195 m | 18 s | 33 s | 46 s |
| TICKED OFF | THE YARDS | high | 162 m | 187 m | 17 s | 31 s | 44 s |
| RICH SOUNDS, POOR DECISIONS | POSH END | high | 156 m | 182 m | 16 s | 30 s | 43 s |
| THE DUSTY RELIC | THE LANES | landmark | 183 m | 209 m | 19 s | 35 s | 50 s |
| THE BIG PIGGY BANK | TERRACE ROWS | landmark | 199 m | 224 m | 21 s | 38 s | 54 s |
| LUCKY DUCK CASINO | THE YARDS | landmark | 190 m | 215 m | 20 s | 37 s | 52 s |
| HOTEL COST-A-LOT | POSH END | landmark | 188 m | 214 m | 20 s | 36 s | 51 s |

**From your nearest fort, on average:** a low shop 52 m (49 to 57), mid 110 m (109 to 111), high 164 m (156 to 169), a landmark 190 m (183 to 199).

## Is it fair?
Each fort's sixteen trips added up (every shop and landmark once): fort 1: 2240 m; fort 2: 2244 m; fort 3: 2295 m; fort 4: 2283 m. The best-placed fort
walks 2.4% less than the worst-placed one. The forts sit close together in the middle, so the differences
between districts are shared by everyone; what differs is which district is on your doorstep. The tests fail if any
fort's total is more than 6% off another's, or if any tier is out of order in any district.
