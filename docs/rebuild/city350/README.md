# Trashington 350: the plan (v3), measured

Made by `npx tsx tools/city-report.ts` (from `rebuild/`) out of `rebuild/src/sim/city.ts`. Change the plan there and run
it again. The picture is `map.png` (`map.svg`). This is a PLAN to agree, not yet the map the game loads.

v3. Blake on v1 (a mirrored grid): "too boxy... the grey bits aren't being used". On v2 (four districts on four
different street patterns): "too much angles... honestly I was happy with the other one, just add a little bit of
irregular stuff, I just don't want every building to be square." So: v1's straight streets, with the irregularity in
the lots (alleys a few degrees off square, corners cut off, fronts set back), and places where blank lots were.

## The neighbourhoods
- **THE LANES** (NE): shut shops and market yards. 47 lots.
- **TERRACE ROWS** (NW): rows of houses, allotments and playgrounds. 45 lots.
- **THE YARDS** (SE): sheds, garages and scrapyards. 47 lots.
- **POSH END** (SW): flats, greens and the best loot. 43 lots.

## The numbers
- **Size:** 350 x 350 m. Buildings cover 40%; open places 9%; the rest is streets, alleys and the roundabout.
- **Lots:** 12 shops, 4 landmarks, 104 blocks of homes and businesses, 62 open places (car parks, greens, allotments, playgrounds, scrapyards, ball courts).
- **The roundabout:** a market plaza 24 m across with the four stalls; the forts' ring from 14 to 33 m out (each fort's plot is 19 m across); the road from 35 to 44 m.
- **How fast you cover ground** over a long run, measured with the game's movement code (stamina running out and
  coming back): empty-handed 9.5 m/s; a hands thing 8.8; a heave 5.2; a drag 3.7.

## From the nearest fort's gate to each front door (routes go round the buildings)
| Place | District | Tier | Nearest fort | Furthest fort | Out, empty | Home with a heave | Home dragging |
|---|---|---|---|---|---|---|---|
| SCREW LOOSE HARDWARE | THE LANES | low | 56 m | 81 m | 6 s | 11 s | 15 s |
| PLUG & PRAY REPAIRS | TERRACE ROWS | low | 64 m | 89 m | 7 s | 12 s | 17 s |
| WHEELIE DODGY CYCLES | THE YARDS | low | 56 m | 81 m | 6 s | 11 s | 15 s |
| OFF YOUR ROCKER | POSH END | low | 57 m | 82 m | 6 s | 11 s | 16 s |
| SPIN & SIN LAUNDRETTE | THE LANES | mid | 109 m | 134 m | 11 s | 21 s | 30 s |
| BASS & DISORDER | TERRACE ROWS | mid | 119 m | 144 m | 12 s | 23 s | 32 s |
| BOARD SILLY | THE YARDS | mid | 109 m | 134 m | 11 s | 21 s | 30 s |
| BOLT FROM THE BLUE | POSH END | mid | 115 m | 140 m | 12 s | 22 s | 31 s |
| TICKED OFF | THE LANES | high | 165 m | 191 m | 17 s | 32 s | 45 s |
| CARAT & RUN | TERRACE ROWS | high | 157 m | 182 m | 16 s | 30 s | 43 s |
| SOFA SO GOOD | THE YARDS | high | 163 m | 188 m | 17 s | 31 s | 44 s |
| RICH SOUNDS, POOR DECISIONS | POSH END | high | 158 m | 184 m | 17 s | 30 s | 43 s |
| THE MUSEUM OF OLD TAT | THE LANES | landmark | 182 m | 207 m | 19 s | 35 s | 50 s |
| THE BIG PIGGY BANK | TERRACE ROWS | landmark | 192 m | 218 m | 20 s | 37 s | 52 s |
| CASINO ROYALLY SKINT | THE YARDS | landmark | 189 m | 215 m | 20 s | 36 s | 52 s |
| HOTEL COST-A-LOT | POSH END | landmark | 197 m | 223 m | 21 s | 38 s | 54 s |

**From your nearest fort, on average:** a low shop 58 m (56 to 64), mid 113 m (109 to 119), high 161 m (157 to 165), a landmark 190 m (182 to 197).

## Is it fair?
Each fort's sixteen trips added up (every shop and landmark once): fort 1: 2272 m; fort 2: 2283 m; fort 3: 2289 m; fort 4: 2311 m. The best-placed fort
walks 1.7% less than the worst-placed one. The forts sit close together in the middle, so the differences
between districts are shared by everyone; what differs is which district is on your doorstep. The tests fail if any
fort's total is more than 6% off another's, or if any tier is out of order in any district.
