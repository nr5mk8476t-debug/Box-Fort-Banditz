# RB42: TROUBLE IN TRASHINGTON

Blake's brief "RB39.7". Branch `claude/rb42-trouble-in-trashington`, on top of RB41. Not merged. Pictures: `screenshots/rb42/`.

**In short.** Things happen in the city now: four to seven a match, on the news, on the map and in a card in the corner. And it rains sometimes. Nine kinds of trouble are built and tested. **Three from the brief are not: Storage Wars, the Deceased Estate Sale and the Trashington Auction** (section 7).

## 1. What can happen
| | how big | what it does |
|---|---|---|
| DELIVERY DISASTER | major | A DODGY DELIVERIES lorry ("EVENTUALLY.") comes open. One good thing and up to five small ones fall out |
| MOVING DAY | ordinary | The same from MOST OF IT REMOVALS, with two pieces of furniture |
| SCRAP BOOM | ordinary | Steve gives 25, 40 or 50% more of one material for 60 to 90 seconds. At most 8 extra units each |
| PANIC BUYING | ordinary | Penny pays 50, 75 or 100% more for one kind of thing. At most $350 extra each |
| EVERYTHING MUST GO | major | A banner over one shop, and for a minute or so nobody in it minds what you take |
| GOLDEN DUMPSTER | major | One dumpster has something good in it: rare 75%, epic 23%, legendary 2%. The news says only roughly where |
| POWER CUT | major, at night | A quarter of the town goes dark and shop staff there can hardly see |
| BURST WATER MAIN | ordinary | A fountain in the pavement. It throws you about two metres up |
| THE BEAR IS LOOSE | rare | Bearly Legal's mascot runs laps of the square and shoulders you out of its way |

And a very large duck sometimes leads five small ones across the square. It means nothing.

## 2. The three rules
- **Scarcity.** Nothing is made. What falls off a lorry was on a shelf a moment ago, no more than 12% of what the shops hold, and never from a shelf with a bandit within 30 metres. What nobody takes is back in its shop in the morning. A golden dumpster gives its prize instead of its usual rubbish.
- **Speed.** Section 5.
- **Personality.** Brock reads all of it out.

## 3. How it is decided
The host plans the whole match from its seed before it starts, so the same seed gives the same match. Never two at once, never two big ones in a round, none in the first minute. Out of 2,000 planned matches: four things 26%, five 24%, six 37%, seven 14%.
Places are chosen so that no fort is nearer to trouble than another over a match. Over 300 matches the four forts' average distances were within 14 metres of each other.
Extras never multiply: panic buying adds to the thing's plain price, whatever the night and your fort also add.

## 4. The weather
Fine 66% of rounds, grey 18%, light rain 10%, heavy rain 6%. The first round is always fine and it never rains two rounds running. It comes and goes over about 20 seconds. Every machine works it out from the seed, so everybody is under the same cloud.
- Wet streets with rings where the drops land, umbrellas, quieter rain when you are indoors, none falling under a roof.
- **A belly slide goes a little further on wet ground** (15% less grip). That is the only thing it changes.
- **It does nothing to forts**, loot or levels.
- Settings has RAIN: Off, Low, Medium, High. Only the picture changes.

## 5. Is it going to scale?
| | RB41 | with trouble and heavy rain | limit |
|---|---|---|---|
| most triangles, square | 567,191 | 550,850 | 700,000 |
| most draws, square | 177 | 179 | 250 |
| graphics memory (MB) | 393 | 393 | 512 |
| processor time a frame (ms) | 1.31 | 1.44 | |

Rain is two draws. The processor time is up 10% in one run of each; two runs of the same build differ by about 6% on this machine. Drawn in software, heavy rain made no difference to the time a frame takes. **A real graphics card has not been tried.**

## 6. Does it upset the money?
80 matches with trouble (40 with the shops as they are, 40 with loot plan C) against the 80 played for RB41, same seeds.

| | A | A + trouble | C | C + trouble |
|---|---|---|---|---|
| matches | 40 | 40 | 40 | 40 |
| won by getting rich / by the bell | 27 / 13 | 26 / 14 | 16 / 24 | 15 / 25 |
| length (min) | 26.0 ± 0.9 | 26.4 ± 0.9 | 27.9 ± 0.6 | 27.6 ± 0.8 |
| earned, each player ($) | 3111 ± 171 | 3204 ± 167 | 3224 ± 135 | 3133 ± 173 |
| the winner's share of all the money | 34 ± 1% | 34 ± 2% | 32 ± 1% | 35 ± 2% |
| players who earn under $500 | 0.0 ± 0.0 | 0.1 ± 0.1 | 0.0 ± 0.0 | 0.1 ± 0.1 |
| fort 3 reached (median) | 11.1 min (90% get there) | 11.0 min (90% get there) | 13.3 min (91% get there) | 13.0 min (81% get there) |
| fort 5 reached (median) | 22.6 min (34% get there) | 22.7 min (36% get there) | 23.4 min (22% get there) | 25.4 min (25% get there) |
| shops gone into, each | 22.1 ± 0.9 | 22.8 ± 1.1 | 24.4 ± 1.1 | 23.2 ± 1.0 |
| different shops, each | 8.5 ± 0.3 | 8.5 ± 0.3 | 8.7 ± 0.3 | 8.6 ± 0.3 |
| left with nothing (% of visits) | 4.8 ± 1.1% | 5.2 ± 1.2% | 6.8 ± 2.3% | 5.5 ± 1.5% |
| things picked up, each | 99 ± 4 | 102 ± 5 | 102 ± 4 | 100 ± 5 |
| trips home, each | 25.2 ± 1.0 | 25.9 ± 1.2 | 27.2 ± 1.0 | 26.1 ± 1.3 |
| a trip home is worth ($) | 131 ± 3 | 131 ± 3 | 125 ± 3 | 126 ± 2 |
| big things got home, each | 6.9 ± 0.4 | 7.0 ± 0.4 | 7.4 ± 0.4 | 7.1 ± 0.4 |
| salvaged at Steve's, each | 25.2 ± 1.1 | 25.6 ± 1.2 | 24.2 ± 0.9 | 23.4 ± 1.3 |
| from bins and finds, each | 93.3 ± 28.6 | 83.6 ± 22.0 | 73.2 ± 16.7 | 84.2 ± 23.1 |
| longest wait between two things (s) | 186 ± 22 | 186 ± 28 | 208 ± 29 | 235 ± 44 |
| prizes still standing at nightfall | 22.1 ± 0.5 | 21.5 ± 0.4 | 15.9 ± 0.4 | 15.1 ± 0.6 |
| arrived for a prize that had just gone | 26.2 ± 1.9 | 26.9 ± 2.2 | 27.6 ± 2.4 | 26.6 ± 2.9 |
| two players in one shop | 31.4 ± 2.2 | 33.4 ± 2.5 | 38.5 ± 3.4 | 34.8 ± 3.4 |
| met in the street | 30.1 ± 2.3 | 32.0 ± 2.6 | 37.7 ± 3.0 | 34.6 ± 2.7 |
| near somebody hauling a prize | 26.4 ± 2.0 | 27.1 ± 1.9 | 28.1 ± 1.4 | 27.8 ± 2.0 |
| arrests, each | 1.9 ± 0.2 | 1.9 ± 0.2 | 1.8 ± 0.2 | 1.9 ± 0.2 |
| rules broken (sim.check) | 0 | 14 | 0 | 12 |

No difference bigger than the noise in who wins, what they earn or how long it takes. **But the players are machines that don't know trouble when they see it**: they don't run to a lorry or save shoes for a panic. People will, so this shows it does no harm when ignored, not what it does when it isn't.
The "rules broken" are one fault, found by these runs: the match's own books did not know about the extra material in a scrap boom. Nobody had anything they shouldn't. Fixed, with a test, and two of the seeds that showed it were played again: none.

## 7. Not done
- **Storage Wars, the Estate Sale and the Auction.** The first two need rooms that open and close without shutting anybody in. The auction needs a bidding screen, and a decision from Blake (below).
- Windscreen wipers, and jokes on the forts themselves about being waterproof (Brock makes one instead).
- The night stars can still be seen through the rain.
- Tested with four players over a pretend line (0 to 140 ms, and one who joined late). Not with people.

## 8. Checked
- Unit tests: 290, 336 and 410 pass, none fail. New: `test/trouble.test.ts` (13), `test/troublenet.test.ts` (1), `test/watch.test.ts` (1).
- Two browsers, 64 checks pass. Whole matches with trouble finish with nothing left over.
- A lorry sign with a letter missing stopped the game dead the first time it was drawn. Every model is now built in a test.

## 9. To see it
On the host's link: `?trouble=0` none; `?trouble=golden,scrap` those, one a round, early; `?weather=heavy` (or `light`, `overcast`, `clear`, `0`). The names: delivery, moving, scrap, panic, mustgo, golden, blackout, burst, mascot.

## 10. For Blake to decide
1. Should trouble be on for everybody? It is, in this branch.
2. The auction: may people fight in Central Square while it is on, or is there a truce?
3. The four from RB41 are still open: the loot plan (C recommended), whether cars stop for players, the pace of traffic, the shop guards' jackets.
