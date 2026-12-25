# RB30: THE FILTHY RICH UPDATE

Branch `claude/rb30-filthy-rich` (from RB29.2). Not merged to `main`: that needs Blake's word. His brief in one line: find the stutters, give the
game one complete way to win, and make it understandable at a glance.

## 1. How a match works now
Steal → get home → stand inside your fence ten seconds (it banks) → sell at PENNY's or scrap at STEVE's → build at DAVE's → **fort level 5 and
$25,000 in cash, both at once, wins that instant.** Six rounds as before; if nobody gets there, the richest bandit wins.
- **Only cash you could spend counts** toward the win: not stash, materials, gear or the fort.
- The host decides, once a step (1/60 s), after every sale and every fort finished (`Sim.wealthCheck`). Two in the same step: more cash, then the higher
  fort, then the lower seat. It can be won by day, by night and in the preparation; not in the lobby, not after the last bell, not in a game without rounds.
- **When time runs out** the count is cash + stash + materials + 40% of worn gear + the fort at **one and a half times** what went into it. At one times,
  never building won 40% of simulated matches; at one and a half every honest plan wins about a quarter. A tie is still THE GOLDEN DUCK.
- Then: ten seconds of celebration at the winner's fort (any key skips), the results, and REMATCH / RETURN TO LOBBY / MAIN MENU. The room, the
  seats and the link are kept; everything else is new.

## 2. The six forts (`sim/forts.ts`, `sim/fortwealth.ts`)
| Level | Name | Cost | Materials | What it gives | What you see |
|---|---|---|---|---|---|
| 1 | THE SHOEBOX | free | none | somewhere to bank | a pizza box, a rat, a lean-to |
| 2 | CARDBOARD COTTAGE | $250 | 3 wood | more stash on show; opens WEALTH | a striped shack on posts |
| 3 | PENNY PINCHER'S PALACE | $600 | 3 wood, 3 metal | Penny pays **5%** more; a room | a stepped bank front, a till on the roof, coin jars, a mini vault |
| 4 | CASHFLOW CASTLE | $1,200 | 4 metal, 3 electronics | **10%** | turrets, a vault door that won't shut, a balcony, felt-tip marble, money bags |
| 5 | MILLIONAIRE'S MANSION | $2,500 | 4 metal, 2 fabric | **15%**, and you can WIN | gold columns, red carpet, a paddling-pool fountain, cardboard cameras, your portrait |
| 6 | THE CARDBOARD TYCOON | $4,000 | 5 metal, 4 electronics, 2 luxury | **20%**, and 25% more on EPIC and LEGENDARY | a giant dollar with a crown, two portraits, a vault, washing lines of money, a limousine on the roof |

The costs are Blake's own proposals. The bonus is worked out once, on the whole sale, rounded down (`payout` in `sim/wealth.ts`): the counter shows
exactly what the host pays. Nothing makes money by itself.

**Future pathways.** Levels 1 and 2 belong to nobody; a pathway is an entry in `PATHS` (names, benefits, colour) plus a dressing file like
`fortwealth.ts`, plus its own check beside `wealthCheck`. What is NOT there yet: choosing between pathways at level 2, and sending which one each
fort is on. That is a small job (one number a fort), best done with the second pathway. Nothing on screen mentions the other three.

## 3. The economy (`tools/wealth-lab.ts`)
The simulator plays thousands of six-round matches with the real stock, prices, distances and carrying rules, and **invented** people (how fast they
pick up, how well they choose, how often a trip goes wrong: listed at the top of the file). It is not a record of human play.
- At RB29's prices the whole city held about $7,750 a morning. **Nobody ever reached $25,000.** So everything now pays **5.5 times** as much
  (`PAY` in `sim/loot.ts`), except legendaries, which stay at about $3,000 so that one find isn't half a match. Gear and tricks went up three times.
- Results with the final numbers (600 matches a row):

| Players | Skill | Somebody gets FILTHY RICH | Usually at | A tenth of wins before / after | Sold a round, each | Level 3 | Level 5 |
|---|---|---|---|---|---|---|---|
| 1 | new / usual / good | 27% / 80% / 94% | 26:31 / 23:27 / 19:50 | 22:38, 18:55, 16:14 / 28:38, 27:52, 24:28 | $4,729 / $6,518 / $7,946 | 4:10 / 3:21 / 3:18 | 14:40 / 11:50 / 11:21 |
| 2 | new / usual / good | 18% / 65% / 93% | 26:41 / 24:30 / 21:30 | 23:02, 19:18, 17:33 / 28:30, 28:03, 26:50 | $3,920 / $5,243 / $6,351 | 4:37 / 3:52 / 3:30 | 16:47 / 13:21 / 11:49 |
| 4 | new / usual / good | 11% / 41% / 72% | 26:41 / 26:24 / 24:51 | 23:27, 21:29, 21:05 / 28:35, 28:35, 27:58 | $3,340 / $4,131 / $4,746 | 6:06 / 4:40 / 4:09 | 18:14 / 16:33 / 14:15 |

- One of each plan among four equal players (25% would be fair): upgrade at once 23%, upgrade steadily 23%, gear first 21%, dear things only 22%, never
  upgrade 20%, rob the leader 39%, two bad opening rounds 9%.
- **Is upgrading worth it?** By its bonus alone level 3 pays for itself after $12,000 of sales (two to three rounds) and level 4 after $24,000 more; 5
  and 6 never do inside one match. They are worth it because 5 is needed to win, and because a fort counts for more than it cost at the bell. **Level 6
  is not for the race:** it is the right buy when $25,000 is out of reach.
- **What could unbalance it:** RIVET HARDWARE is 43% of all income (it is nearest and biggest); robbing the leader looks strongest; two bad rounds are hard
  to come back from. One number each to turn: `PAY`, `WEALTH.cash`, `FORT.cost`, `FORT.parts`, `FORT.worth`.

## 4. The stutters
| What | Before | After | How sure |
|---|---|---|---|
| Police looking for a wanted player nobody can walk to searched the whole map, for each cop, again and again | 50 freezes over 33 ms in one minute (worst 317 ms) in a test of exactly that | none over 8 ms | **Confirmed**, reproduced and fixed. It fits the 45 ms "police and staff" spikes in Blake's report |
| The menu got the shaders ready for a hidden picture, not for the screen, so the graphics card built them again on first sight | 29 built during play, 20 in the first frame | 0 | **Confirmed** that it happened; very likely the two half-second freezes in Blake's report (GPU busy 525 ms). Only his PC can show it |
| Every pedestrian's day was worked out in the match's first step | 120 ms, once | done before the match | **Confirmed** and fixed |
| The stress test started before the warm-up had finished | the first stop paid for it | it waits | **Confirmed** |
| Player list rebuilt four times a second whether or not it changed | always | only when something changes (0 writes in a still frame) | **Confirmed**, small |
| A shop built in one frame when you are PUT there (tests, prison) | 39 ms | unchanged | known; nobody walks or drives into it |
| The city's kept shadow drawn again now and then | not measured on a real card | unchanged | **Suspected** small spikes; the recorder names them |

**The recorder** (`src/stutter.ts`): always on, a fixed amount of memory, sends nothing. **F8**, or COPY STUTTER REPORT in the pause menu, copies: average, 1% and
0.1% lows, median, 95th, 99th, worst, frames over 16.67 / 33.33 / 50 / 100 ms, the longest run of slow frames, and for the slowest frames where you
were, what you were doing, and the cause, marked MEASURED or SUSPECTED.

### Before and after (this machine, one run at a time, nothing else running)

This machine draws in SOFTWARE: the frame times only compare the two versions with each other. Triangles, draws and memory are real counts.

| Stress test (480 x 270) | RB29.2 | RB30 | Budget |
|---|---|---|---|
| Worst freeze | 1,267 ms | 817 ms | |
| 99th-percentile frame | 683 ms | 633 ms | |
| Average / 1% low FPS | 3.5 / 1.1 | 3.7 / 1.4 | |
| Most triangles | 608,056 | 605,485 | 700,000 |
| Most draws | 104 | 103 | 250 |
| Sampled memory peak (rubbish included) | 422 MB | 365 MB | 400 MB |
| Graphics card memory | 371 MB | 387 MB | 512 MB |
| Host's step | 0.22 ms | 0.20 ms | 2 ms |
| Pressing PLAY to being in the city | 8.6 s | 3.8 s | |

- Four LEVEL 6 forts with 40 things in each stash: 544,116 triangles and 114 draws at worst from 64 views (level 1: 466,212 and 102).
- Eight wins and rematches in one window (`tests/rb-again.mjs`): memory 35.5 -> 36.0 MB after a clean-up, meshes, pictures, shaders and page elements level.
- **Over budget:** the PACKED city of the future (`&future=1`: 15 more shops and 4 landmarks) peaks at 703,609 triangles against 700,000 (714,887 at RB29.2) and a sampled 573 MB.
  It isn't in the game, but the next big building has to find some room first.

## 5. The interface (`src/ui/`)
- `icons.ts`: one drawn icon set (68), no computer emoji. `render/portraits.ts`: every loot model and the six forts are photographed once while the
  game loads; menus cut their pictures from those two sheets. No 3D runs in a menu.
- `hud.ts`: top left you, cash, fort, the FILTHY RICH bar and your rivals; top middle the round and clock; top right ONE thing to do next; bottom left
  stamina and trouble; bottom middle hands and pockets; bottom right gear, materials and the map.
- `guide.ts`: "what next", worked out from how things stand, never a fixed script. Settings: all of it, words only, or off.
- `box.ts` (TAB): pockets, stash, materials, equipment, my fort. `counter.ts`: Dave, Barry, the man in the coat. Penny and Steve use the box with a till
  or a shredder. TAB is only ever for looking; selling needs Penny, scrapping needs Steve or your own fort.
- INTERFACE SIZE in Settings (80% to 135%).
- The brief said "four-point knockdown". The game's rule is three hits, so the meter shows three.

## 6. Tests
`test/wealth.test.ts`, `guide.test.ts`, `stutter.test.ts`; `tests/rb-ui-shots.mjs` (every screen, with checks for overlaps, spills and tiny words),
`rb-rich-net.mjs` (two real browsers: a win, a rematch, a dropped wire, the lobby; also at 110 ms), `rb-firstuse.mjs` (shaders built during play).

### The last run (2026-12-24)
- Unit tests, yard map: 182 pass, 14 fail. City map: 316 pass, 32 fail. The SAME tests fail on RB29.2, so none is new, but they are still broken: 28 different ones
  (14 on each map) are real and need mending; the city map's other 18 are yard or old-roundabout tests run on a map they weren't written for.
- Browser, all passing: `rb-ui-shots` (five parts at 1280 x 720, 1366 x 768, 1920 x 1080, 2560 x 1440 and 3440 x 1440), `rb-mainmenu` (now `PART=signs|rooms`), `rb-match-shots`, `rb-rich-net` (also at 110 ms),
  `rb-stream-net`, `rb-firstuse`, `rb-again`.
- (RB33.1: the next line was wrong. The test had been given the city instead of the yard. It passes again.)
- **Says nothing either way:** `rb-e2e`. On this machine it fails the same four checks on RB29.2 and RB30 and then runs out of time: two browsers drawing in software are too slow for it.
- Found by these runs and mended: the PLAY card ran off the bottom of the screen; the new pictures made starting a match 10 s slower here; the celebration's camera began inside your own head.
