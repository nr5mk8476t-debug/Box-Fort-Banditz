# RB39: OPEN FOR BUSINESS

Blake's brief: `RB39-brief.md`; his nine decisions and the order of work, word for word: `RB39-decisions.md`. Branch `claude/rb39-open-for-business`, on top of RB38.2. **Not merged to `main`.**

Six new small shops, the older six improved, prizes that aren't there every morning, and rules for being upstairs. All of it is built. **Nobody but me and computers has played it yet.**

![Where the shops are](RB39-shops-map.png)

## The six

| Shop | Class | Where | Shape | The prizes | How it minds |
|---|---|---|---|---|---|
| **SECOND HAND STAN'S** | low | The south side of the square, across the road from RIVET | Two rooms and a side door into the lane | The Ugliest Armchair, a telly in a cabinet, a treadle sewing machine, a statue with no arms | Stan chases you to the door |
| **SOLE SURVIVOR** (shoe repairs) | low | The east avenue, facing THE DAILY GRIND | An L: the shop, and a workshop round the corner behind | A shoe polisher, a stitching machine, THE BIG BOOT | The cobbler chases |
| **SNIP HAPPENS** (barber) | mid | The corner of the south avenue and the south ring street | Wide and shallow, the door cut across the corner, a staff room | A hood dryer, a brass cabinet, a barber's chair from the 1890s | A bell under the counter brings a policeman to look |
| **FLASH IN THE PAN** (photographer) | mid | The first ring street, east | Narrow; stairs up to a studio with a painted beach | A film processor and a camera trunk; the studio camera is upstairs | The bell. The photographer is upstairs |
| **TICKED OFF** (clocks) | high | The head of the north avenue | A tall showroom with a gallery over the back | Grandfather clocks, a clockmaker's safe, a cabinet of watches, THE CLOCK THAT KNOWS THE STARS; one day THE GOLDEN GRANDFATHER | A guard, and a watchmaker looking down over the rail |
| **THE UPPER CRUST** (cakes) | high | The foot of the south avenue, by the hotel | A corner showroom, an island counter, a kitchen with a service door | A dough mixer, a chocolate fountain, a tower of profiteroles; one day THE WEDDING CAKE | A guard |

89 new things, each with its own model built in code: 65 for pockets, 24 to drag. The whole list is at the end.

## Why there

Measured on foot, round the buildings, from each fort's gate (`tools/shop-map.ts`), not picked because a rectangle fitted.

- **The south-east fort had least near it** of the four in the brief's terms. STAN'S (37 m) and SOLE SURVIVOR (45 m) are its new neighbours: its three nearest shops go from 43, 53, 76 m to 37, 43, 45. The north-east's go from 46, 73, 75 to 38, 46, 58. The western forts already had three within 61 and 48.
- **The mid-range two** are on the first ring street, 68 to 111 m from everybody, on the two sides where that street had nothing small.
- **The posh two** are at opposite ends of the middle avenue, out in the high-end ring as Blake asked, so neither pair of forts has both. 128 m at the nearest: a long way to drag a clock. That is the point of them.
- **Moved once:** SNIP HAPPENS first stood on the west side of the avenue, and its lot cut into BELL DELI's awning. It is across the road now.
- **FELL OFF A LORRY** (the pile that evens out the forts) has moved from RIVET's wall to the west avenue, across the road from CHEAP THRILLS, because the new shops favour the other two sides. Three other places were tried; see "Played by machines".

## The older six

DESPERATE MEASURES has grown a back room for valuations, and SUDS & DUDS a room where the machines are mended (its prize is in there). REEL TROUBLE, THE DAILY GRIND, BATTERY INCLUDED and CHEAP THRILLS are fuller: more on the floor, more on the walls, more jokes. Names, keepers and quick visits are as they were.

## Rules that changed

- **One class for a shop, written once.** It is the plan's own `tier`; the second list in `economy.ts` is gone.
- **A prize isn't there every morning.** Each small shop's best place is bare one morning in four. Shops that are walked in the same round (north, west, east, south: `ROUNDS`) are never bare together: at most one in each. Cheap things are always out. A place nothing fits stays bare and is listed as a mistake, never filled with something that doesn't fit.
- **Two new legendaries**, by name: only the toy shop, the music shop, the bowling alley, TICKED OFF and THE UPPER CRUST may ever hold one (`LEGENDS`), at the toy shop's odds.
- **Upstairs isn't a free hiding place.** Somebody works up there (the photographer, the watchmaker) and sees you if there is really a line between their eye and you: no floor, wall or stair in the way. While they can see you with a star on you, the police go on knowing where you are. Police and guards don't climb stairs: they wait at the foot, and outside each door, for twelve seconds, then go back to looking. Break the line and they lose you. Nobody sees or grabs through a floor.
- **In a posh small shop the alarm is for the good thing.** Being seen pocketing a watch strap is a telephone call (one star). Being seen with the clock is the alarm (two). It was two for either, and the machines' matches showed nobody ever got as far as the clock.
- **Banking goes by where the thing is** (stage A), and the screen now agrees: "Pull it right in: it banks once it is inside your fence", the same for a trolley. The forklift was checked separately and goes by its own place too.

## Played by machines

Four computer bandits, 104 matches on the final code (`docs/rebuild/perf/rb39/matches-104.jsonl`), beside 52 on RB38.2. They are machines: read the shape, not the decimals.

| | RB38.2 | RB39 |
|---|---|---|
| The middle match | 27.1 min | 25.8 min |
| Ends FILTHY RICH / on the clock | 36 / 16 | 78 / 26 |
| Dollars a bandit, round by round | 395, 657, 599, 661, 767, 736 | 375, 639, 552, 652, 635, 529 |
| Fort level at the end (the winner's) | 4.0 (4.6) | 4.1 (4.6) |
| Level 2 / 3 / 4 / 5 (the middle one) | 3 to 6 / 9 to 12 / 16 to 18 / 23 to 26 min | 5 / 11 / 17 / 22 min |
| Wins by fort: NW, NE, SE, SW | 16, 12, 13, 11 | 29, 24, 34, 17 |
| What a bandit earns, by fort | 3,917, 3,625, 3,567, 3,809 | 3,430, 3,289, 3,172, 3,102 |
| Income from small shops / big shops | about 40 / 38% | 46 / 30% |
| The books wrong | 0 | 0 |

- **No shop dominates.** The best of the twelve small ones brings in 7% of all the money, RIVET 27% (it was 31).
- **The south-west fort is the one to watch.** 17 wins in 104 where 26 would be fair. Chance alone does as badly about one time in nine, and what it earns is within a tenth of the best, so I stopped there.
- **Money comes in about a tenth slower.** One prize place in four is bare, and the posh shops are further off than they are worth to a machine. Matches are no longer for it, and forts get as far, so I left the prices alone.
- **It took five goes** (52 matches each, one stopped at 39). On the first the north-west fort won 3. Two causes: the pawnbroker's prize had moved to his new back room, with him between it and the door (1 in 8 got home; it is back in the front), and four of the new shops favour the south and the east. With the lorry's pile behind the north-west fort, the south-west one sank instead (5 of 39). On the west avenue's north pavement the wins were 28, 23, 35 and 18 of 104, with the north-west taking most of the pile. It is on the south pavement now.

**Ways of making a living.** Eight matches each, one bandit playing only that way and three as usual. Two wins in eight is fair. A small sample: read the big gaps.

| Way | Won of 8 | $ a minute | Materials a round | Fort at the end |
|---|---|---|---|---|
| Prizes only, from anywhere | 1 | 193 | 0.5 | 1 |
| Small mid-range shops only | 4 | 185 | 4.5 | 2 |
| Small low-end shops only | 4 | 174 | 7 | 3 |
| Big shops only | 3 | 135 | 8 | 3 |
| Any small shops | 3 | 120 | 4.5 | 2 |
| **Mixed trips** | **3** | **113** | **13** | **5** |
| Pockets only | 0 | 75 | 13 | 5 |
| Bins only | 0 | 33 | 1 | 1 |
| Small posh shops only | 0 | 23 | 3 | 2 |

A bandit who keeps to one kind of shop makes money and lives in a box; mixed trips build the fort. Pockets alone are slow and safe, as in RB38.2.

The last line was a fault, and is fixed. In TICKED OFF and THE UPPER CRUST the guard stood two metres from everything and had a thief in a second and a half, 14 times in 15. A small shop's guard now spends two and a half seconds calling it in before he moves (`STAFF.radio`). In three matches after that, 6 of 11 prizes out of those two shops got all the way home, and what stopped the others was the police on the way or a car. (This table is from before that change, and from before the lorry's last move; the matches above are from after both.)

## What it costs

This box draws in software: compare the columns, never frame rates. Same build, same route, one run at a time (made just before the last small changes: the guard's radio, the lorry's place, where pedestrians browse; none of them draws anything new); "without" is the same game with the six new shops switched off (`?nooks=6`). Raw reports in `docs/rebuild/perf/rb39/`.

| | Before (stage A) | Now, without the six | Now, with them | Limit |
|---|---|---|---|---|
| Today: most triangles in a frame | 590,780 | 587,654 | 596,720 | 700,000 |
| Today: most draws | 136 | 136 | 136 | 250 |
| Today: on the graphics card | 405 MB | 432 MB | 433 MB | 512 MB |
| Packed future city: triangles | 680,781 | 652,401 | 661,622 | 700,000 |
| Packed future city: draws | 165 | 162 | 163 | 250 |
| Packed future city: on the card | 480 MB | 492 MB | 485 MB | 512 MB |
| The host's step, average | 0.18 ms | 0.46 ms | 0.37 ms | |

- **Every limit holds and none was raised.** The packed city has 38,000 triangles and 20 to 27 MB of card to spare. That memory is the tighter of the two for whatever comes next.
- **The step figures don't say much:** other work was running on the box beside today's four runs and not beside the stage A ones. With and without the shops is the fair comparison, and they show no cost.
- **These four runs are marked "incomplete" by the benchmark itself**, because at 2 frames a second in software some of its throws at the bowling alley never finish. The counts are still counts. The stage A runs were not marked.
- **Browser memory** peaked between 326 and 497 MB in these runs, with rubbish not yet collected; the limit is 400. It was the same with and without the shops, and in earlier rounds. What is really kept is below.
- **Browser memory really kept** (after a clean-up): 134 MB in the square, 103 after a lap of all the shops (130 and 100 without the six); 190 and 149 in the packed city. Nothing piles up.
- **A warning about the graphics card.** `tests/rb-memory.mjs` counts every request the browser makes, which is stricter than the benchmark's own sum. By that count today's city is 510 MB with the six shops and 480 without; the packed future city 550 with and 542 without. The limit has always been judged by the benchmark's sum, and by that everything holds. By the strict one the packed city was already over 512 before these shops, and today's city is now close to it. Which is right on Blake's PC should be settled before the big landmarks go in.
- **Inside, a new shop is 7,900 to 18,600 triangles** (the ceiling is 30,000): SNIP HAPPENS 7,884, SOLE SURVIVOR 8,276, STAN'S 10,102, THE UPPER CRUST 10,108, FLASH 10,688 with its studio, TICKED OFF 18,636 with its gallery. The older six are 6,400 to 11,600.
- **Loading them as you come** (`tests/rb-stream.mjs`): at running speed, and at three times it, every inside was ready before it could be seen; forty times to and fro over the line built nothing twice; nothing taken came back.

## Tested

Run here, on the final code, and seen to pass:

- **Unit tests:** no failures: 270 on the old yard, 321 on the old city, 282 on today's city. They include Blake's list: every prize a place can hold fits it (`tools/prizes.ts`, `stockroll`); every prize can be reached and hauled out to the street (`routes`); everything that can stand upstairs comes down the stairs and out of the door, the worst of them catching once (`vertical`); nobody gets out over an upstairs wall, nothing is taken through a floor or a wall, and nothing dropped on the stairs stays stuck there (`vertical`, `bass`, `hauling`); who sees you upstairs and where the police wait (`upstairs`); rarity caps, the legendary shops, bare mornings (`stockroll`); banking by the thing's own place, for hauling, trolleys and the forklift, and the screen agreeing (`deliver`); night prices with full pockets, hands and trolley (`night`, `deliver`); streets, forts and other shops not obstructed (`shops`, `citysim`, `forts`).
- **Two browsers over a real connection on this machine** (`tests/rb-shops39-net.mjs`, 28 checks, at normal speed and with 110 ms of delay): both grab the same prize upstairs in the same moment and one gets it; it is hauled down the stairs, let go of, and taken over by the other; one is cut off upstairs holding a prize and comes back to their own seat; a prize banks at home; the next morning both see the same shelves; the host's books balance.
- **The older two-browser tests:** the full two-player run (64 checks, and 65 with 110 ms), a win and a rematch, night raids, the folder, shut tabs, loading shops, the city (21).
- **Pictures compared pixel by pixel** round each of the six (nothing you should see is left out), no shader built in play, a graphics card lost and given back.

One thing about those: the city test failed once when it shared the machine with six other browsers (the forklift part), and passed 21 of 21 on its own.

**Not run:** four people; four separate computers; a real graphics card; the half-hour soak.

## What is not known, and what is still wrong

- **No person has played it.** No real graphics card has drawn it. Everything about frame rate on Blake's computer is unknown.
- Two browsers on one machine is not four people in four houses.
- The preview page itself I can't open from here; I can only see that Cloudflare built it.
- **Police and shop staff don't use stairs.** They wait below. A bandit who stays up there out of everybody's sight is given up on, as anywhere else.
- **The music shop's mezzanine has nobody working on it**, so up there it is only sightlines from below.
- **Computer bandits never go upstairs.** What is on the two upper floors is there for people; the match figures say nothing about it.
- Whether 128 m with a grandfather clock is a good story or a chore is for people to say.
- SOLE SURVIVOR, SNIP HAPPENS, FLASH and TICKED OFF have one way out for a big thing. STAN'S side door and THE UPPER CRUST's service door are the two proper back ways.

## A quarter of an hour round the new shops

1. Start a room, pick any fort. Walk to **STAN'S** (south side of the square, opposite RIVET). Fill your pockets at the front, drag the armchair out by the side door into the lane.
2. Up the south avenue to **SNIP HAPPENS** on the corner. Go in at the corner, take something off the shelf in front of the barber and see who comes.
3. East to **FLASH IN THE PAN**. Go up the stairs. Is it clear the camera is worth going up for? Bring it down. Does it catch?
4. While you're up there with a star on you, stand where the photographer can see you, then where they can't. Does it feel fair?
5. North avenue, right to the end: **TICKED OFF**. Take a watch, then the clock. Is the walk home exciting or long?
6. One of you do **THE UPPER CRUST** at the other end and leave by the kitchen.
7. Bring something big to your gate and stop half way through it. Does the screen make sense of why it isn't banking?
8. Next morning, look for the shop with nothing big in it.

What I'd most like to know: whether you can tell from the street that each one is open and what it sells; whether the stairs are fun; and whether anybody bothers with the posh end.

---

# Stage A, as it was written: the review's bugs, and where we started

## The review's five findings

Each was reproduced first, on RB38.2's own code, by a test that fails there and passes now.

| | Finding | Real? | What was wrong | What happens now | Test |
|---|---|---|---|---|---|
| 4.1 | Banking a big thing left outside the fort | **Yes, in play** | Banking asked where the BANDIT stood. Stand a step inside your gate with the piano on the pavement and ten seconds later it was in your stash. A trolley pushed out of the gate, the same | A thing with a place of its own goes by that place: a hauled thing by its own middle, a trolley's load by the trolley. Pockets, and things in your hands, go by where you stand. One line for all of it, the same one a thing let go of was already judged by: **its middle inside your fence**. Half through the gate isn't home. Inside, it counts even if you are stood in the gateway | `test/deliver.test.ts` (piano, cement mixer, giant duck; outside, straddling, inside; the trolley; let go of) |
| 4.2 | The "pockets full" card and night prices | **Yes, in play** | The ordinary card was told which thing you were looking at; the POCKETS FULL / HANDS FULL / TROLLEY FULL card was told only what kind. At night it showed the day price | Every loot card gets the thing itself. One sum (`shownPrice`) for what a card says, and it is what `saleValue` pays: night or day, taken or not, and a street legendary never doubled | `test/deliver.test.ts` |
| 4.3 | Oversized things when nothing fits | **Yes, but nothing in today's city reaches it** | When nothing a department sold fitted a place, EVERYTHING was let in | Nothing is. The place stands empty and the mistake is listed (`MISFITS`; `tools/prizes.ts` prints them and fails). All 190 open places have something that fits today | `test/stockroll.test.ts` |
| 4.4 | The fallback and a shop's rarity cap | **Yes, but nothing in today's city reaches it** | With every rarity a place could hold used up, it was given "the cheapest thing in its pool": in a place that holds only epics, one more epic than the shop may have | It gets something the cap still allows, or nothing, and is tried again next morning. It would have been reached by the first new shop whose prize place holds only epics (TICKED OFF) | `test/stockroll.test.ts` (a deliberately wrong department; a real match's morning) |
| 4.5 | Upstairs | **Yes: three things, two of them in play** | See below | | `test/vertical.test.ts` |

In 57,000 rolls of the real city's stock (300 mornings) not one place came up empty through 4.3 or 4.4: they change nothing in today's game, and protect the next shops.

## Upstairs: what the tests found (none of it in the review)

The music shop has **four** prize places on its mezzanine, not three (the piano's is one). Every thing each can hold was taken down both ways, by the real movement and hauling.

1. **You could jump out of the building.** The shop's outer walls are solid to 3.2 m. The mezzanine is at 3.36. From it, and from the top stairs, a bandit walked over the west, east and back walls and landed in the street or behind the shop, and a hauled thing could be walked along the top of a wall. Since RB20. Any shop you can stand UP in now has its outer walls carried on, unseen, to its roof, over the doors too (`upperWalls` in `shops.ts`). **Every new two-storey shop gets this without asking.**
2. **A wide thing let go of on the stairs stuck there:** across three steps, part of it inside the ones above. It bumps down to the first place all of it stands level now, and a thing that lands a hand's breadth inside something is eased out (`stepBig`, `STAIR` in `haul.ts`).
3. **Over the edge at the gap in the rail** (RB38.2 said this worked and never tested it): it does. All 18 combinations come down in nothing and can be taken hold of again. The piano flattens you if you go first.

Also checked, and fine: carrying something UP the stairs; taking a thing through the floor from below or above (you can't); knocked flat half way up; walking at the rail (held); stepping off the gap and walking out of the front door.

**Still true, and it matters for the new shops:** a running jump clears the rail (it is a rail). The police don't climb stairs and staff don't see anybody above 2.4 m, so an upstairs is a hiding place. Fine in one shop; with three or four it is a way to shed a wanted level for nothing. Question 6 below.

## Where we start from (measured on this branch, before any new shop)

This box draws in software: compare columns, never frame rates. Reports: `docs/rebuild/perf/rb39/`.

| | RB38.2's report | Measured now | Limit |
|---|---|---|---|
| Busiest view, triangles | 596,000 | 590,780 | 700,000 |
| Most draws in a frame | 132 | 136 | 250 |
| Packed future city: triangles / draws | 675,000 / 163 | 680,781 / 165 | 700,000 / 250 |
| On the graphics card: now / future | 403 / 480 MB | 405 / 480 MB | 512 MB |

Nothing in stage A is drawn (the new walls are unseen), so these are RB38.2's figures again, to within one run's noise.

**What the packed test already holds** (so nothing is counted twice): 15 more BIG shops at a finished shop's full weight (80,000 to 100,000 triangles each) and four landmarks at 200,000. It does **not** hold any more small shops. The six in this brief come on top of it: up to 30,000 triangles each inside (only near you: insides are loaded as you come and dropped as you go), plus their fronts, which are always there. The packed city has **19,000 triangles** to spare in its worst view. That is the number to watch, and it is tight.

**Sixteen matches by four computer bandits on the fixed rules** (a small sample; RB38.2's 104 beside it): the middle match 27.7 minutes (27.1); 9 ended FILTHY RICH and 7 on the clock (65 / 39); dollars a bandit by round 362, 595, 612, 613, 728, 666 (410, 645, 630, 633, 733, 670); forts at 3.9 at the end (4.0); small shops 42% of income (40%). The banking fix does not trip the machines up.

One class, written twice: a shop's tier is in its plan (looks, staff) and again in `economy.ts` (`CLASS`: stock), and a shop left out of the second was quietly stocked as low-end. They agree for every shop today; a test now fails the day one is forgotten. Making it ONE definition is stage B.

## Tested, and not

- Unit tests: all pass (`npm run rb:test`: 0 failures in the three runs), with 22 new tests. Typecheck clean.
- NOT run this stage: the two-browser tests, the screenshots, a real graphics card, people. Nothing drawn changed.
- Nobody has played it.

(The nine questions that stood here are answered in `RB39-decisions.md`.)

## Everything the six new shops sell

**SECOND HAND STAN'S** (15)

- common: CHINA DOG (ONE EYE) $8, A PHOTO OF SOMEBODY'S AUNT $7, DECORATIVE PINS $6, DOILIES (A STACK) $5, GRAVY BOAT (SEAWORTHY) $9, ONE TAP SHOE $7
- uncommon: LAMPSHADE (CROOKED) $19, TIN ROBOT $22, SNOW GLOBE (NO SNOW) $20, WIND CHIMES (WHY) $18, DOLL THAT YODELS $29
- rare: THE UGLIEST ARMCHAIR $200, TELLY IN A CABINET $225, SEWING MACHINE (TREADLE) $220
- epic: STATUE (NO ARMS, NO REGRETS) $410

**SOLE SURVIVOR** (14)

- common: TIN OF POLISH $6, SHOELACES (NOT A PAIR) $4, LEATHER OFFCUTS $8, RUBBER SOLES $9, BUCKLES (ALL SORTS) $7, UMBRELLA (SOMEBODY'S) $10, WOODEN FOOT $10
- uncommon: COBBLER'S HAMMER $17, COWBOY BOOTS (BOTH LEFT) $24, SATCHEL (MENDED, MOSTLY) $28, PARTY SHOES (ONE PARTY) $33
- rare: SHOE POLISHER (SPINS) $210, BOOT STITCHING MACHINE $230
- epic: THE BIG BOOT $420

**SNIP HAPPENS** (15)

- common: COMB $4, SCISSORS $9, HAIR TONIC (FLAMMABLE) $8, RAZOR STROP $10, HOT TOWEL (COLD) $6, SHAVING FOAM $7
- uncommon: HAIR DRYER (SMELLS) $23, CLIPPERS (STILL HAIRY) $26, GOWN (TICKLES) $18, HAND MIRROR (KIND) $19, TOUPEE (STARTLED) $29, RAZOR (GOLD-ISH) $35
- rare: SALON HOOD DRYER $230, BRASS SALON CABINET $265
- epic: BARBER'S CHAIR (1890S) $440

**FLASH IN THE PAN** (16)

- common: ROLL OF FILM (BLURRY) $5, SOMEBODY ELSE'S HOLIDAY $8, DISPOSABLE CAMERA $11, MEMORY CARD (FORGETS) $12, MOUSTACHE (FAKE) $6, CROWN (PAPER) $5
- uncommon: LENS (SMUDGED) $27, FLASH GUN $24, LITTLE TRIPOD $21, LIGHT METER (DARK) $31, FEATHER BOA (SHEDS) $19, PIRATE HAT $18
- rare: FILM PROCESSOR $245, CAMERA TRUNK $240, STUDIO LIGHTS $215
- epic: STUDIO CAMERA (OLDER THAN FILM) $440

**TICKED OFF** (14)

- common: COGS (WHERE FROM?) $12, WATCH STRAPS $8, EGG TIMER (FAST) $9
- uncommon: VERY SMALL SCREWDRIVERS $19, WATCHMAKER'S EYEGLASS $22, WATCH CHAIN $26, TRAVEL CLOCK (LOST) $32, THE CUCKOO (NO CLOCK) $30, FOB WATCH (STOPPED CARING) $36
- rare: GRANDFATHER CLOCK (ON TIME) $290, CLOCKMAKER'S SAFE $275
- epic: CABINET OF WATCHES $490, THE CLOCK THAT KNOWS THE STARS $540
- legendary: THE GOLDEN GRANDFATHER $1000

**THE UPPER CRUST** (15)

- common: CUPCAKE ($14) $14, SUGAR ROSES $9, RIBBON BOX (EMPTY) $6, WHISK $7, CUTTERS (ALL DUCKS) $8
- uncommon: CHOCOLATES (COUNTED) $28, BRIDE AND GROOM (NOT SPEAKING) $30, ICING GUN (LOADED) $20, SILVER-ISH FORKS $25, COPPER PAN $27
- rare: DOUGH MIXER (HUNGRY) $270, PASTRY CABINET $285
- epic: CHOCOLATE FOUNTAIN $480, TOWER OF PROFITEROLES $430
- legendary: THE WEDDING CAKE (FIVE TIERS) $1000

