# Trashington 350: the plan (v3), measured

Made by `npx tsx tools/city-report.ts` (from `rebuild/`) out of `rebuild/src/sim/city.ts`. Change the plan there and run
it again. The picture is `map.png` (`map.svg`). This is a PLAN to agree, not yet the map the game loads.

v3. Blake on v1 (a mirrored grid): "too boxy... the grey bits aren't being used". On v2 (four districts on four
different street patterns): "too much angles... honestly I was happy with the other one, just add a little bit of
irregular stuff, I just don't want every building to be square." So: v1's straight streets, with the irregularity in
the lots (alleys a few degrees off square, corners cut off, fronts set back), and places where blank lots were.

## The neighbourhoods
- **THE LANES** (NE): shut shops and market yards. 74 lots.
- **TERRACE ROWS** (NW): rows of houses, allotments and playgrounds. 63 lots.
- **THE YARDS** (SE): sheds, garages and scrapyards. 64 lots.
- **POSH END** (SW): flats, greens and the best loot. 81 lots.

## The numbers
- **Size:** 350 x 350 m. Buildings cover 51%; open places 3%; the rest is streets, alleys and the roundabout.
- **Lots:** 12 shops, 5 landmarks, 248 blocks of homes and businesses, 17 open places (car parks, greens, allotments, playgrounds, scrapyards, ball courts).
- **The roundabout:** a market plaza 24 m across with the four stalls; the forts' ring from 14 to 33 m out (each fort's plot is 19 m across); the road from 35 to 44 m.
- **How fast you cover ground** over a long run, measured with the game's movement code (stamina running out and
  coming back): empty-handed 9.5 m/s; a hands thing 8.8; a heave 5.2; a drag 3.7.

## From the nearest fort's gate to each front door (routes go round the buildings)
| Place | District | Tier | Nearest fort | Furthest fort | Out, empty | Home with a heave | Home dragging |
|---|---|---|---|---|---|---|---|
| WHEELIE DODGY CYCLES | THE LANES | low | 50 m | 73 m | 5 s | 10 s | 14 s |
| OFF YOUR ROCKER | TERRACE ROWS | low | 48 m | 71 m | 5 s | 9 s | 13 s |
| SCREW LOOSE HARDWARE | THE YARDS | low | 49 m | 72 m | 5 s | 10 s | 13 s |
| PLUG & PRAY REPAIRS | POSH END | low | 51 m | 74 m | 5 s | 10 s | 14 s |
| BASS & DISORDER | THE LANES | mid | 141 m | 164 m | 15 s | 27 s | 38 s |
| BOARD SILLY | TERRACE ROWS | mid | 126 m | 151 m | 13 s | 24 s | 34 s |
| SPIN & SIN LAUNDRETTE | THE YARDS | mid | 127 m | 152 m | 13 s | 24 s | 35 s |
| BOLT FROM THE BLUE | POSH END | mid | 142 m | 165 m | 15 s | 27 s | 39 s |
| CARAT & RUN | THE LANES | high | 164 m | 187 m | 17 s | 31 s | 45 s |
| SOFA SO GOOD | TERRACE ROWS | high | 162 m | 185 m | 17 s | 31 s | 44 s |
| TICKED OFF | THE YARDS | high | 173 m | 197 m | 18 s | 33 s | 47 s |
| RICH SOUNDS, POOR DECISIONS | POSH END | high | 163 m | 186 m | 17 s | 31 s | 44 s |
| THE DUSTY RELIC | THE LANES | landmark | 222 m | 245 m | 23 s | 43 s | 61 s |
| THE BIG PIGGY BANK | TERRACE ROWS | landmark | 223 m | 249 m | 23 s | 43 s | 61 s |
| LUCKY DUCK CASINO | THE YARDS | landmark | 192 m | 217 m | 20 s | 37 s | 52 s |
| HOTEL COST-A-LOT | THE YARDS | landmark | 149 m | 172 m | 16 s | 29 s | 41 s |
| THE BANKRUPT BALLET | POSH END | landmark | 208 m | 231 m | 22 s | 40 s | 57 s |

**From your nearest fort, on average:** a low shop 50 m (48 to 51), mid 134 m (126 to 142), high 165 m (162 to 173), a landmark 199 m (149 to 223).

## Is it fair?
Each fort's sixteen trips added up (every shop and landmark once): fort 1: 2585 m; fort 2: 2588 m; fort 3: 2568 m; fort 4: 2583 m. The best-placed fort
walks 0.8% less than the worst-placed one. The forts sit close together in the middle, so the differences
between districts are shared by everyone; what differs is which district is on your doorstep. The tests fail if any
fort's total is more than 6% off another's, or if any tier is out of order in any district.
