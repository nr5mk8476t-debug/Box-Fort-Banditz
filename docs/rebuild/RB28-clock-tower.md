# RB28: TRASHINGTON CENTRAL SQUARE 2.0, THE CLOCK TOWER

Blake's brief, 2026-12-23, with his picture `refs/square/central-square-2.jpg`: "the PRIMARY VISUAL REFERENCE". One clock tower with four
merchants replaces the eight stalls of RB27.0. On the branch `claude/rb28-clock-tower`. **Not merged to `main`: that needs Blake's word.**

## What is there
| | RB27 (grey-box) | RB28 |
|---|---|---|
| The park | 70 x 62.8 m, 4,396 m² | **58.4 x 54.4 m, 3,177 m²: 27.7% less** |
| A fort's plot | the same for all four | 22.4 x 14.8 m, the same for all four; the biggest fort and its loot fit inside |
| Merchants | eight stalls | **four counters in one building** |
| Ways in | four | four, each at least 3.2 m clear |

- **The tower** is an eight-sided Victorian pavilion, green and gold, finished on all sides: a counter on each of the four long sides, and on the cut
  corners the podium (south-east), the newsstand, the notice board and the staff door. It is about **18 m** tall with its spire, not the 12 to 15 in the
  brief: THE MAYOR'S MANSION is 16.8 m, and at 13 m four of them hid the clock.
- **The clock:** the big hand goes round once a ROUND, over painted day, night and preparation; the little one once a MATCH. All four faces agree. The bell
  rings when the phase changes, and the last ten seconds of any phase are counted down on the screens in very big numbers.
- **TNN:** four screens sharing one picture. Real events only (forts, jailbreaks, legendary finds, a stolen forklift, the lead changing, police, phases). At least
  45 s apart, breaking news first, small news dropped, never where or how much. A small banner for everybody. Brock B. Boxman talks nonsense, with captions.
- **Round the edge:** a parking lane, wide pavements, trees and lamps on both sides, brick with chalk, covers, newspapers and pigeons that go up if you run at them.
- **Fences:** a new plot has the park's own iron railing (levels 1 and 2); from level 3 the fort's own fence takes its place. One fence, never two.

## Who does what
| Counter | Merchant | Does | Before |
|---|---|---|---|
| North, purple, SELL | **PENNY PINCHER** | buys banked loot; the only till | the SELL stall |
| East, blue, SCRAP | **SCRAPPY STEVE** | scraps banked loot into parts, for exactly what your fort's workbench gives (that still works too); **sews the padded sling** (4 fabric) | scrapping only at your fort; the sling only at Bearly Legal (that still works too) |
| South, red, BUILD | **DODGY DAVE** | takes the cash for your next fort level; it goes up at your plot | the board at your fort (it now only tells you the level) |
| West, orange, GEAR | **BIG BACKPACK BARRY** | the three bags, four movement items and the trolley | Rita's stall |
| An alley | the man in the coat | the four dirty tricks, unchanged: he is SHIFTY PETE's job | the same |

No price, recipe or stock number changed. **What I found when checking:** Professor Bonkers, Indiana Bones and Mayor McMoney had never sold anything: they were
empty shapes in the grey-box. So nothing was lost, but nothing of theirs exists yet either (inventions, treasure buying, council contracts). The podium and the
notice board are where McMoney's belong. Rita has no stall now: she is to be the travelling seller.

**Rules at the counters.** You face a counter and press E; its neighbour or its back never answers. A click while a card or till is open is not a punch. Pressing twice
never pays twice. Peels and marbles don't go off within a counter's circle. The merchants can't be hit. In the preparation nobody can fight anywhere.
**Shoppers can be punched (Blake, 2026-12-24: "Leave them punchable").** In the day and night a player AT a counter can be hit and their loot taken. On purpose: don't add protection.

## Walking (seconds at an ordinary run, from each fort's gate, all four forts at their biggest)
| | NW red | NE blue | SE yellow | SW green | Wanted |
|---|---|---|---|---|---|
| Nearest merchant | 1.9 | 2.2 | 1.9 | 2.2 | 2 to 4 |
| Average merchant | 2.9 | 3.2 | 2.9 | 3.2 | 3 to 5 |
| Furthest merchant | 3.9 | 4.3 | 3.9 | 4.5 | about 6 |
| Nearest way out | 2.4 | 2.1 | 2.4 | 2.1 | 3 to 6 |
| Average way out | 4.6 | 4.7 | 4.6 | 4.7 | 3 to 6 |

Once round the tower: 6.9 s. No fort is more than 0.6 s better off than another in any row. The nearest way out is quicker than the brief's 3 s.
These are route lengths at 7.6 m/s, not a person playing. Loads slow you by the rules already in the game, the same for every fort.

## What it costs
**This box draws in SOFTWARE, 2 to 5 frames a second. Its frame times only compare two builds run side by side; they say nothing about a real PC.** Triangles, draws and
memory are real. Each pair is RB27.1's grey-box / RB28 finished, at 480 x 270, 40 frames each (`tests/rb-square-bench.mjs`).

| Situation | Median ms | Worst 1% ms | Draws | Triangles | Card MB |
|---|---|---|---|---|---|
| 1 aerial | 188 / 215 | 266 / 326 | 101 / 123 | 369k / 470k | 241 / 265 |
| 2 leaving a starter fort | 122 / 203 | 204 / 302 | 93 / 132 | 337k / 530k | 243 / 268 |
| 3 leaving the biggest fort | 152 / 222 | 230 / 552 | 114 / 162 | 438k / 598k | 238 / 269 |
| 4 beside the tower | 149 / 213 | 210 / 305 | 83 / 107 | 325k / 455k | 241 / 268 |
| 5 the busiest counter | 164 / 180 | 290 / 261 | 124 / 129 | 398k / 481k | 242 / 268 |
| 6 across all four forts | 203 / 214 | 349 / 309 | 113 / 156 | 457k / 546k | 254 / 274 |
| 7 the biggest forts, full stashes, from the path | 165 / 210 | 249 / 282 | 104 / 159 | 460k / 580k | 257 / 277 |
| 8 a player at every merchant | 162 / 195 | 245 / 288 | 134 / 171 | 478k / 534k | 257 / 277 |
| 9 four fighting | 169 / 189 | 246 / 284 | 83 / 99 | 313k / 366k | 242 / 269 |
| 10 loose loot and trolleys | 173 / 207 | 308 / 296 | 115 / 131 | 404k / 480k | 242 / 269 |
| 11 night, over the square | 193 / 246 | 302 / 416 | 86 / 113 | 413k / 494k | 257 / 277 |
| 12 from the square to RIVET's door and in | 168 / 178 | 556 / 509 | 130 / 134 | 432k / 429k | 254 / 281 |

Budgets: 250 draws, 700,000 triangles, heap 400 MB, card 512 MB. **None was raised.** The stress test (four players, four mansions, full stashes):

| The stress test | RB27.1 | RB28 |
|---|---|---|
| Triangles, peak | 676,386 | 695,605 |
| Draws, peak | 158 | 182 |
| Heap, peak | 197 MB | 260 MB |
| Graphics card, peak | 267 MB | 295 MB |
| Host's step, mean | 0.31 ms | 0.29 ms |

The final run was marked INVALID by its own check (at 2.7 frames a second it missed a scripted slide on the street; the script now holds the key longer, and that hasn't been run again).
The test now has an eighth stop, round the tower at eye level.

The finished square draws more than the grey-box did, and a frame here takes 5% to 67% longer, most when leaving a fort (more than this project's own +10% guide: a grey-box was the starting point). To stay inside the budget, all of it invisible: what is behind you in
the park isn't drawn, nor cars you can't see; outlines thinner than a pixel are left off the square and forts from 55 to 70 m and off people from 60 m; benches
and flower beds aren't drawn from the next street; flowers and knobs are 20 triangles. The first finished version peaked at 785,000.

**Not measured:** real frame rates; four people over the internet; the physics of thrown things apart from the host's whole step (0.3 to 1.2 ms here, of 16.7).

## Tests
- `test/square.test.ts` 6 of 6; `test/counters.test.ts` (new) 7 of 7: each counter does its own job only, nothing is paid twice, traps are dead at a counter, the newsroom's rules.
- All unit suites: yard 164 pass, 14 fail; city 139 pass, 31 fail: **the same 45 names that failed before this update**, none new. With the square on: 105 pass, 15 fail, all 15 among
  those names. Several tests put people where the tower now stands; those spots moved, and three checks that are only about the roundabout are skipped on the square.
- `rb-square-play` (real keys: sell, scrap, build, buy, a whole short match, a lost graphics card): all pass. `rb-stream`: all pass.
- `rb-stream-net` (two browsers, then a third with the wrong city): all pass, after the joining fix below.
- `rb-e2e` (the old yard): still fails at "the friend runs north" on this build and on RB27.1 alike, and doesn't finish here. Not caused by this update; not fixed.

## Fixed on the way
- **A friend on a slow PC could be left waiting for ever.** The invite server holds a place for 15 s; a page still loading the city could miss it and never ask again.
  It now asks again, up to four times. A wrong code is still refused at once. (It was there before this update.)
- The UPGRADES board's standing spot was too near the new railing; the fort gates opened into the path; the gear card ran off a 720-pixel-high screen; the
  menu's camera now frames the tower.

## Not done, and known
- **Bonkers, Bones and McMoney** do nothing yet. **Rita** isn't travelling yet.
- The elevated railway in the background isn't there: from the square the buildings hide it.
- The podium is a place, with nothing to do on it. Match end shows the winner on the screens; there is no ceremony.
- The rubber duck's stand is on the north side, so it is not the same distance from every fort.
- Older bugs seen, not touched: two shoppers can stand in the same spot in RIVET; two taxis overlap for a moment at the south-west corner.
- I can't hear: the bell, the pigeons and Brock's voice need Blake's ears.

## Questions for Blake
1. ~~Should somebody using a counter be safe from punches?~~ Answered: leave them punchable.
2. Is the tower's height right from your fort's gate?
3. Scrapping at home AND at Steve's: keep both?
4. Which next: council contracts from McMoney (the podium and notice board are waiting), Bonkers's inventions, or Rita on her travels?
