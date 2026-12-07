# Trashington 350: the plan (v2), measured

Made by `npx tsx tools/city-report.ts` (from `rebuild/`) out of `rebuild/src/sim/city.ts`. Change the plan there and run
it again. The picture is `map.png` (`map.svg`). This is a PLAN to agree, not yet the map the game loads.

v2, after Blake's verdict on v1 ("too boxy... too generated... too mirrored... the grey bits aren't being used"):
nothing is mirrored. Each quarter is its own district with its own street pattern, and lots that would have been
blank are places you can cut across.

## The districts
- **THE LANES** (NE): crooked market lanes and small lots: a hundred corners to lose someone round. 37 lots.
- **TERRACE ROWS** (NW): long thin terraces with a back alley behind every row: straight sprints, few ways out. 45 lots.
- **THE YARDS** (SE): big sheds and scrapyards on a skewed grid, and one wide boulevard running straight at the casino. 27 lots.
- **POSH END** (SW): a sweeping crescent and avenues fanning out from the middle: wide, open, and the best loot. 26 lots.

## The numbers
- **Size:** 350 x 350 m. Buildings cover 41%; open places 16%; the rest is streets, alleys and the roundabout.
- **Lots:** 12 shops, 4 landmarks, 74 blocks of homes and businesses, 45 open places (car parks, greens, allotments, playgrounds, scrapyards, ball courts).
- **The roundabout:** a market plaza 24 m across with the four stalls; the forts' ring from 14 to 33 m out (each fort's plot is 19 m across); the road from 35 to 44 m.
- **How fast you cover ground** over a long run, measured with the game's movement code (stamina running out and
  coming back): empty-handed 9.5 m/s; a hands thing 8.8; a heave 5.2; a drag 3.7.

## From the nearest fort's gate to each front door (routes go round the buildings)
| Place | District | Tier | Nearest fort | Furthest fort | Out, empty | Home with a heave | Home dragging |
|---|---|---|---|---|---|---|---|
| SCREW LOOSE HARDWARE | THE LANES | low | 73 m | 98 m | 8 s | 14 s | 20 s |
| PLUG & PRAY REPAIRS | TERRACE ROWS | low | 63 m | 88 m | 7 s | 12 s | 17 s |
| WHEELIE DODGY CYCLES | THE YARDS | low | 72 m | 98 m | 8 s | 14 s | 20 s |
| OFF YOUR ROCKER | POSH END | low | 44 m | 70 m | 5 s | 9 s | 12 s |
| SPIN & SIN LAUNDRETTE | THE LANES | mid | 98 m | 124 m | 10 s | 19 s | 27 s |
| BASS & DISORDER | TERRACE ROWS | mid | 86 m | 111 m | 9 s | 16 s | 23 s |
| BOARD SILLY | THE YARDS | mid | 113 m | 137 m | 12 s | 22 s | 31 s |
| BOLT FROM THE BLUE | POSH END | mid | 93 m | 117 m | 10 s | 18 s | 25 s |
| TICKED OFF | THE LANES | high | 144 m | 169 m | 15 s | 28 s | 39 s |
| CARAT & RUN | TERRACE ROWS | high | 151 m | 175 m | 16 s | 29 s | 41 s |
| SOFA SO GOOD | THE YARDS | high | 144 m | 169 m | 15 s | 28 s | 39 s |
| RICH SOUNDS, POOR DECISIONS | POSH END | high | 140 m | 166 m | 15 s | 27 s | 38 s |
| THE MUSEUM OF OLD TAT | THE LANES | landmark | 172 m | 197 m | 18 s | 33 s | 47 s |
| THE BIG PIGGY BANK | TERRACE ROWS | landmark | 193 m | 218 m | 20 s | 37 s | 53 s |
| CASINO ROYALLY SKINT | THE YARDS | landmark | 170 m | 195 m | 18 s | 33 s | 46 s |
| HOTEL COST-A-LOT | POSH END | landmark | 226 m | 251 m | 24 s | 43 s | 62 s |

**From your nearest fort, on average:** a low shop 63 m (44 to 73), mid 98 m (86 to 113), high 145 m (140 to 151), a landmark 190 m (170 to 226).

## Is it fair, now that it isn't mirrored?
Each fort's sixteen trips added up (every shop and landmark once): fort 1: 2182 m; fort 2: 2164 m; fort 3: 2207 m; fort 4: 2203 m. The best-placed fort
walks 1.9% less than the worst-placed one. The forts sit close together in the middle, so the differences
between districts are shared by everyone; what differs is which district is on your doorstep. The tests fail if any
fort's total is more than 6% off another's, or if any tier is out of order in any district.
