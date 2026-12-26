# Trashington 350: the plan (v3), measured

Made by `npx tsx tools/city-report.ts` (from `rebuild/`) out of `rebuild/src/sim/city.ts`. Change the plan there and run
it again. The picture is `map.png` (`map.svg`). This is a PLAN to agree, not yet the map the game loads.

v3. Blake on v1 (a mirrored grid): "too boxy... the grey bits aren't being used". On v2 (four districts on four
different street patterns): "too much angles... honestly I was happy with the other one, just add a little bit of
irregular stuff, I just don't want every building to be square." So: v1's straight streets, with the irregularity in
the lots (alleys a few degrees off square, corners cut off, fronts set back), and places where blank lots were.

## The neighbourhoods
- **THE LANES** (NE): shut shops and market yards. 58 lots.
- **TERRACE ROWS** (NW): rows of houses, allotments and playgrounds. 61 lots.
- **THE YARDS** (SE): sheds, garages and scrapyards. 57 lots.
- **POSH END** (SW): flats, greens and the best loot. 72 lots.

## The numbers
- **Size:** 350 x 350 m. Buildings cover 47%; open places 3%; the rest is streets, alleys and the roundabout.
- **Lots:** 4 shops, 5 landmarks, 222 blocks of homes and businesses, 17 open places (car parks, greens, allotments, playgrounds, scrapyards, ball courts).
- **The roundabout:** a market plaza 24 m across with the four stalls; the forts' ring from 14 to 33 m out (each fort's plot is 19 m across); the road from 35 to 44 m.
- **How fast you cover ground** over a long run, measured with the game's movement code (stamina running out and
  coming back): empty-handed 9.5 m/s; a hands thing 8.8; a heave 4.2; a drag 2.9.

## From the nearest fort's gate to each front door (routes go round the buildings)
| Place | District | Tier | Nearest fort | Furthest fort | Out, empty | Home with a heave | Home dragging |
|---|---|---|---|---|---|---|---|
| RIVET HARDWARE | POSH END | low | 46 m | 69 m | 5 s | 11 s | 16 s |
| BASS & DISORDER | THE LANES | mid | 122 m | 148 m | 13 s | 29 s | 42 s |
| BOWL MOVEMENT | THE LANES | mid | 104 m | 128 m | 11 s | 25 s | 36 s |
| BEARLY LEGAL | THE YARDS | mid | 91 m | 116 m | 10 s | 22 s | 31 s |
| THE DUSTY RELIC | THE LANES | landmark | 211 m | 237 m | 22 s | 51 s | 72 s |
| THE BIG PIGGY BANK | TERRACE ROWS | landmark | 211 m | 237 m | 22 s | 51 s | 72 s |
| LUCKY DUCK CASINO | THE YARDS | landmark | 188 m | 213 m | 20 s | 45 s | 64 s |
| HOTEL COST-A-LOT | THE YARDS | landmark | 141 m | 167 m | 15 s | 34 s | 48 s |
| THE BANKRUPT BALLET | POSH END | landmark | 189 m | 215 m | 20 s | 46 s | 65 s |

**From your nearest fort, on average:** a low shop 46 m (46 to 46), mid 106 m (91 to 122), high NaN m (Infinity to -Infinity), a landmark 188 m (141 to 211).

## Is it fair?
Each fort's sixteen trips added up (every shop and landmark once): fort 1: 1414 m; fort 2: 1448 m; fort 3: 1386 m; fort 4: 1426 m. The best-placed fort
walks 4.3% less than the worst-placed one. The forts sit close together in the middle, so the differences
between districts are shared by everyone; what differs is which district is on your doorstep. The tests fail if any
fort's total is more than 6% off another's, or if any tier is out of order in any district.
