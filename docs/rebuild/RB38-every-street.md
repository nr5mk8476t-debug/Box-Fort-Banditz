# RB38: EVERY STREET HAS A STORY

Branch `claude/rb38-every-street`, on top of RB37. Not merged to `main`. Blake's brief: `RB38-amendment-brief.md`.

**What isn't here.** The amendment changes an earlier RB38 brief that never reached this session. Its stages A to C (longer knock-downs with a moment's safety after, TNN's round reports, full-size merchandise you drag and wheel, the end of the
selling grace period, "economy corrections") have numbers and rules in it that nobody should guess. They are **not started**. This is stages D to H.

## 1. Bins you can punch
**157 things to search:** 37 rubbish bins, 37 cardboard boxes, 32 dumpsters, 27 vending machines, 20 crates, and four washing machines in SUDS & DUDS. Punch one (or press E). The lid flies open, it wobbles, rubbish comes out, and so might
something else, thrown out in front for anybody to grab.

| | nothing | common | uncommon | rare | epic | legendary | worth, on average |
|---|---:|---:|---:|---:|---:|---:|---:|
| Dumpster (Blake's own table) | 25% | 45% | 20% | 8% | 1.8% | 0.2% | $40 |
| Crate | 30 | 45 | 20 | 4.6 | 0.36 | 0.04 | $29 |
| Box | 35 | 45 | 16 | 3.6 | 0.36 | 0.04 | $25 |
| Washing machine | 35 | 48 | 13 | 3.4 | 0.55 | 0.05 | $23 |
| Vending machine | 45 | 46 | 7 | 1.8 | 0.18 | 0.02 | $17 |
| Rubbish bin | 50 | 40 | 8 | 1.8 | 0.18 | 0.02 | $15 |

- All in one table: `FINDS` in `sim/finds.ts`. 200,000 rolls in a test come out as the table says.
- **"Nothing" is sometimes something:** a few dollars, or a joke (a squeaking duck, green fumes, newspapers, a box in a box, an alarm clock, a bin bag, far too much packing). About one search in seven to one in four. They hurt nobody and everybody near sees them.
- **Once each a round.** It stays open and empty. In the morning seven in ten of the searched ones are full again.
- **The host decides everything**, from the match's own dice. Two fists at once get one thing between them. Leaving and coming back fills nothing.
- **At night** what comes out sells for double, like anything first taken at night. **Except legendary things**, which never double, and coins, which never do.
- **The police:** a policeman on his beat who hears a dumpster at night, or a vending machine at any hour, walks over to look. One, never the whole district. If one SEES you break a vending machine it is a star.
- 27 things only the street has, from A SINGLE SUSPICIOUS SOCK to the 24-CARAT RUBBISH BAG.

## 2. Six small businesses
Each is one room in the ground floor of a building that was already there, with the flats still over it. No new land, no major shops.

| | where | what for | who minds it |
|---|---|---|---|
| **DESPERATE MEASURES** (pawnbroker) | north-west | tools, metal, electronics | MR. PENCE, who comes after you |
| **SUDS & DUDS** (laundromat) | north-east | fabric; four washing machines to open | nobody |
| **THE DAILY GRIND** (corner coffee, glass on two sides) | south-east | mugs, tins, a machine with a temper | the barista never leaves the counter, but rings a bell: the nearest policeman comes to look. No star |
| **BATTERY INCLUDED** (phones and repairs) | south-west | electronics | a camera. It sees everything, looking or not: a star. With the repairman on the floor nobody is watching it |
| **REEL TROUBLE** (video shop) | west | videos, players, a film with its ending missing | the clerk phones the police if they see you |
| **CHEAP THRILLS** (discount) | west, across the road from the repair shop | anything | nobody. BACK IN 5 MINS (MONDAY) |

- 9 to 12 places for loot in each. In the two eastern ones a third of them are bare every match; the four western ones are stocked like any other shop (see 4).
- Pedestrians go in and look round. Rivals rob them. All of them are on the folding map.
- Plans: `sim/shops7.ts`. How they look: `render/nook.ts`. What they sell: `sim/economy.ts`. One kit for all six: a small shop is a plan, a row of colours, a sign on an arm and a few things of its own.

## 3. What it costs (counted, not guessed: `tools/nook-report.ts`)
| | inside | draws | outside, always there |
|---|---:|---:|---:|
| A small shop | 3,300 to 10,000 triangles, 0.3 to 1 MB | 2 | about 1,900 triangles |
| *Blake's target* | *10,000 to 30,000* | *5 to 15* | |
| RIVET HARDWARE | 88,600 triangles, 9.1 MB | 14 | |

**Fort geometry (stage D).** A mansion drew the ends of planks buried in posts, the undersides of everything, and a third of it was lightbulbs. A level 6 fort is **22,900** triangles; it was 30,500. Streets lost their undersides too. Fixed views from
both builds differ in less than one pixel in a thousand.

| The game's own stress test, worst moment | RB37 | RB38 | limit |
|---|---:|---:|---:|
| Triangles | 629,000 | **597,000** | 700,000 |
| Draws | 132 | 136 | 250 |
| Graphics card | 385 MB | 393 MB | 512 |
| Browser memory after a clean-up, in the square | 118 MB | 123 MB | 400 at the peak (295 seen) |
| The bigger city still to come (`?future=1`), triangles | 750,000 (over) | **694,000** | 700,000 |
| ... draws, card, browser | 169, 471, 486 | 174, 472, 470 to 524 | 250, 512, 400 (**still over**) |

This machine draws in SOFTWARE. Triangles, draws and memory are real. Frame rates here mean nothing, so none are given.

## 4. The economy
Six shops and 157 bins put half as much again within reach, and matches fell from a median of 26.5 minutes to 21. So:
- the dearest things in the coffee and video shops came down in price;
- **forts cost more**, a step towards what Blake proposed for RB37 (that proposal in full left almost every match undecided):

| To level | cash was | cash now | materials now |
|---|---:|---:|---|
| 2 | 100 | 125 | 4 wood, 3 metal |
| 3 | 250 | 300 | 6 wood, 5 metal, 3 fabric (and a power drill) |
| 4 | 425 | 500 | 7 wood, 7 metal, 5 fabric, 4 electronics (and building gear) |
| 5 | 700 | 800 | 8 wood, 9 metal, 6 fabric, 6 electronics, 3 rubber (and something valuable) |
| 6 | 1,100 | 1,200 | 8 metal, 8 electronics, 5 luxury (and two treasures) |

The $2,000 to win is untouched.

**104 whole matches between computer bandits** on the finished layout (`tools/rival-lab.ts`). These are bots, not people.

| | |
|---|---|
| Match length | median 26.6 minutes; the middle half 24.7 to 29.1; 96 of 104 won outright |
| **Wins by fort** | **north-west 25, north-east 26, south-east 29, south-west 24** (an even share is 26) |
| Income by fort | $3,621, $3,619, $3,602, $3,431 |
| Where the money came from | major shops 61%, small shops 18%, the lorry's pile 8%, the wanted thing 7%, bounties 3%, bins 3% |
| Each bandit, a match | 23 shop visits (7 different shops), 12 or 13 bins, 69 things banked, $3,570 earned |
| By round | $424, 664, 625, 667, 845, 547 |
| Fort level 2 / level 3 | after 2.8 / 9 minutes |
| Time | 21% walking the streets, under 1% fighting, 1% on the floor |
| Break-ins that worked | 1.2 a match |
| Found in bins and banked, all four together | 5 things a match: 1 rare, an epic one match in ten, a legendary one in a hundred |
| Wins by rival | Mad Mavis 57, Sticky Vicky 27, Nervous Nigel 15, Greedy Greg 5 (**not even**, and it wasn't before: that's their characters, not the city) |

**How the seats got even.** With the six shops spread round evenly the two western forts won 38 matches in 100 between them instead of 50, and stocking the shelves differently didn't cure it: BASS, BOWL and BEARLY are all in the east. CHEAP THRILLS moved from the south-east to the
west of the square, and that did. Fifty matches were not enough to see it (one batch of 52 looked perfect and the next didn't), so these are judged on 104.

**The most a person could make from bins alone.** Worked out for somebody who does nothing else: about $360 to $540 in a day and $390 to $510 in a night, with three pockets or six. A rival makes about $620 a round from everything. So a dedicated bin
round is a real living, with no risk in it by day. Bots don't play that way; a person might. If it turns out to be THE way to play, `FIND.refill` is the number to turn down.

## 5. Blake's twelve questions
1. **Enterable buildings:** 11 (four big shops, the police station, six small). It was 5.
2. **Places for loot:** 207, up from 142. **90** new kinds of thing.
3. **Things to search:** 157, all over the map.
4. **Legendary:** a dumpster 1 in 500, a washing machine 1 in 2,000, a box or crate 1 in 2,500, a bin or vending machine 1 in 5,000. Checked with 200,000 rolls. Search the whole city every round and you'd see about one in ten rounds.
5. **Money from the street:** bots make about $105 a match; somebody who does nothing else, $750 to $1,050 a full round (above).
6. **Major shops:** still 61% of all income.
7. **Fairness:** yes. 25, 26, 29, 24, against 44, 61, 50, 53 of 208 before.
8. **A small shop costs** 3,300 to 10,000 triangles inside, 2 draws and up to 1 MB, only while you're near it, plus about 1,900 triangles of shopfront.
9. **How many more:** by drawing, plenty: another ten would add under 20,000 triangles to the city, and only the one or two you can see into cost more. Money is the limit: each one makes matches shorter and the forts dearer. I'd stop at six until people have played.
10. **What RB38 added:** the worst view is 32,000 triangles LIGHTER than before because of the forts; 4 more draws; 5 to 7 MB in the browser; about 8 MB on the graphics card. The host's work is unchanged (0.3 ms a step of its 16.7). To each player, 9.7 kB a second.
11. **Four players online:** the rules, yes: tested between automated browsers. Four real computers: still never tried.
12. **Before the city grows again:** play this with friends; send the first RB38 brief so knock-downs and big merchandise can be done; bring browser memory down for the bigger city (470 to 524 MB in the packed test against a limit of 400).

## 6. Tests
All on the finished code, on this machine. Browsers here are automated.

| | |
|---|---|
| Unit tests | yard 236, square 105, city 282: all pass. TypeScript clean |
| `rb-e2e` | 64 of 64; with 110 ms of lag 65 of 65 |
| Two and three browsers in one match, drawing off | `rb-find-net` (new; also at 110 ms), `rb-rich-net`, `rb-raid-net`, `rb-raid3-net`, `rb-folder-net`, `rb-seats-net`: all pass |
| Drawn | `rb-find-shots` (new), `rb-nook-shots` (new), `rb-ui-shots` (all parts), `rb-held-shots`, `rb-rivals`, `rb-windup`, `rb-firstuse`: all pass |
| Nothing hidden that you could see | `rb-sight`: at worst 20 pixels of 230,400 |
| Same look with the lighter forts and streets | `rb-same-look`: under 0.06% of pixels differ in the square, the plan and the street |

- Five older tests had to be brought up to date: two had fort prices typed in, three leaned on where a particular pedestrian or policeman happened to be. What they check is unchanged.

## 7. Not done, and not known
- **Stages A to C.** They need the first brief.
- **Four real people on four real computers:** never tried. The online tests are automated browsers with drawing off: they prove the rules agree, not that anybody's PC keeps up.
- **Blake's PC:** not measured.
- **Delivery vans, clearance tables, parking meters and pallets** from the brief's longer list: not built. He asked for the first five kinds first.
- **The pile that FELL OFF A LORRY stays.** It is still doing more for the north than the pawnbroker is.
- REEL TROUBLE and CHEAP THRILLS earn rivals little. They were designed as a look-in, but if nobody ever bothers, their stock can go up.
- Nobody has LISTENED to the bins: the bangs are the game's own metal, wood and cardboard sounds.

Pictures: `screenshots/rb38/`.
