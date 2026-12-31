# RB41: BRINGING TRASHINGTON TO LIFE

Blake's brief "RB39.6". Branch `claude/rb41-bringing-trashington-to-life`, on top of RB40. Not merged. Pictures: `screenshots/rb41/`.

**In short.** The city's people have somewhere to go and something to do, its drivers have faces and lose their patience, and its policemen hold their hats on when they run. The four bugs from the review were real and are fixed. There are now six ways to stock the shops, switched with one word in the link; nothing about the economy has changed unless you ask for it.

## 1. What changed
- **Pedestrians** sit on the benches in the square (30 to 60 seconds, one person to a seat), read the paper, drink coffee, look in windows, and carry shopping, a briefcase, a camera or half a sandwich. They turn instead of spinning.
- **They notice things.** Somebody hauling a wardrobe past, a crash, a siren: one to four of the nearest look round. Something close and loud makes them jump, and they jump out of a forklift's way. A frightened person who was sitting or reading now gets up and runs. Never more than four at once, never the same one again for seven seconds.
- **Cars** wait for a big thing or a trolley left in the road, hoot twice, and after six seconds go on regardless, so one wardrobe can't stop the city. Wheels turn, front wheels steer, brake lights come on when a car is stopping, and there is somebody behind the glass.
- **Police**: THE SERGEANT (three stripes), THE TRAFFIC OFFICER (white cap and gauntlets), THE VETERAN (never without his coffee), THE ROOKIE (the hat came in one size). Looks only. Running flat out they hold their caps on; afterwards they put their hands on their knees. The car says TRASHINGTON under POLICE, and is number 13.
- **Banking**: the card counts what is going in and what it would sell for; when it is in, a stamped delivery slip says SECURED and "would sell for", because secured is not sold.
- **Shops**: a mat and a price card under every prize place, so a gap looks like a gap. On most mornings one real delivery is on the news.
- **A watchman for the picture**: if the camera ever ends up nowhere the game puts it back, and if nothing is drawn for two seconds it writes down what it saw. The vanished world Blake was told about in RB40 was a test's doing; this is in case.

## 2. The four review bugs
All four were real. Each has a test in `rebuild/test/evidence.test.ts` that fails on RB40.
1. **Evidence could be recycled.** A thing on a shelf in the evidence room could be picked as "old rubbish" and turned into something else. Only things that belong to nobody can be reused now.
2. **A jammed legendary moved.** If a bin had no room to give its prize, the prize went to the next bin anybody opened. It stays in its own bin until the morning.
3. **The hatch gave the wrong thing.** You asked for one thing and got the first on the list. There is now a menu; you get what you point at or you are told why not.
4. **Old warnings came back.** Security went on treating you as a thief after you had been arrested or had left. An arrest wipes it, and so does a new player taking the seat.

## 3. Other things found
- The first tip of the match sat on top of the news. Moved down.
- A grandfather clock counted as "small" on the banking card.
- A frightened pedestrian who was standing still just stood there looking worried.

## 4. How the pedestrians find their way
Each of the 84 has a day worked out in advance from the seed: along the pavements, over crossings on green, in and out of shops, to a bench or a window. Every machine works out the same day, so it costs nothing to send. They can't get stuck, because a day is only made of stretches checked clear when it is made. Looking round, turning and stepping aside happen on your screen only.

## 5. How the traffic works
The host decides, twice looking at each car's next half second, whether it may go: lights, people, other cars, police, and now things in the road. It still does not stop for players (Blake's decision in RB18).
Half an hour with nobody playing: 0.5 seconds of two cars in one place, none off the road, none driving over a pedestrian, longest stop 26 seconds (a red light and a queue).

## 6. How much there is to steal
240 matches, 40 for each plan: the same ten seeds, four players who are machines, each playing from every fort in turn.

| | A | B | C | D | E | F |
|---|---|---|---|---|---|---|
| matches | 40 | 40 | 40 | 40 | 40 | 40 |
| won by getting rich / by the bell | 27 / 13 | 16 / 24 | 16 / 24 | 10 / 30 | 24 / 16 | 20 / 20 |
| length (min) | 26.0 ± 0.9 | 26.8 ± 1.1 | 27.9 ± 0.6 | 28.6 ± 0.4 | 26.1 ± 1.1 | 28.0 ± 0.5 |
| earned, each player ($) | 3111 ± 171 | 3168 ± 158 | 3224 ± 135 | 3325 ± 160 | 3211 ± 154 | 3173 ± 200 |
| the winner's share of all the money | 34 ± 1% | 35 ± 1% | 32 ± 1% | 33 ± 1% | 33 ± 1% | 33 ± 1% |
| players who earn under $500 | 0.0 ± 0.0 | 0.0 ± 0.0 | 0.0 ± 0.0 | 0.0 ± 0.0 | 0.0 ± 0.0 | 0.0 ± 0.0 |
| fort 3 reached (median) | 11.1 min (90% get there) | 12.0 min (88% get there) | 13.3 min (91% get there) | 14.2 min (88% get there) | 11.6 min (89% get there) | 13.5 min (86% get there) |
| fort 5 reached (median) | 22.6 min (34% get there) | 24.2 min (27% get there) | 23.4 min (22% get there) | 25.7 min (17% get there) | 22.9 min (35% get there) | 25.9 min (25% get there) |
| shops gone into, each | 22.1 ± 0.9 | 23.1 ± 1.2 | 24.4 ± 1.1 | 25.0 ± 1.0 | 23.3 ± 1.2 | 24.3 ± 1.1 |
| different shops, each | 8.5 ± 0.3 | 8.7 ± 0.3 | 8.7 ± 0.3 | 9.0 ± 0.3 | 8.7 ± 0.3 | 8.9 ± 0.2 |
| left with nothing (% of visits) | 4.8 ± 1.1% | 6.1 ± 1.2% | 6.8 ± 2.3% | 5.0 ± 0.8% | 5.4 ± 0.9% | 6.1 ± 1.6% |
| things picked up, each | 99 ± 4 | 101 ± 5 | 102 ± 4 | 106 ± 4 | 102 ± 4 | 103 ± 5 |
| trips home, each | 25.2 ± 1.0 | 26.2 ± 1.4 | 27.2 ± 1.0 | 29.0 ± 1.2 | 26.2 ± 1.1 | 26.7 ± 1.2 |
| a trip home is worth ($) | 131 ± 3 | 127 ± 3 | 125 ± 3 | 121 ± 2 | 130 ± 2 | 128 ± 3 |
| big things got home, each | 6.9 ± 0.4 | 7.1 ± 0.5 | 7.4 ± 0.4 | 8.0 ± 0.4 | 7.1 ± 0.4 | 7.0 ± 0.5 |
| salvaged at Steve's, each | 25.2 ± 1.1 | 24.8 ± 1.2 | 24.2 ± 0.9 | 23.6 ± 1.1 | 25.8 ± 1.0 | 23.5 ± 1.1 |
| from bins and finds, each | 93.3 ± 28.6 | 83.3 ± 26.4 | 73.2 ± 16.7 | 87.3 ± 20.7 | 63.8 ± 17.9 | 90.4 ± 20.9 |
| longest wait between two things (s) | 186 ± 22 | 193 ± 32 | 208 ± 29 | 164 ± 26 | 177 ± 28 | 194 ± 32 |
| prizes still standing at nightfall | 22.1 ± 0.5 | 18.3 ± 0.5 | 15.9 ± 0.4 | 11.4 ± 0.5 | 15.4 ± 0.5 | 15.2 ± 0.6 |
| arrived for a prize that had just gone | 26.2 ± 1.9 | 27.0 ± 2.5 | 27.6 ± 2.4 | 30.7 ± 2.7 | 25.6 ± 1.8 | 26.5 ± 2.5 |
| two players in one shop | 31.4 ± 2.2 | 34.8 ± 2.6 | 38.5 ± 3.4 | 39.8 ± 2.3 | 34.9 ± 2.7 | 36.9 ± 3.2 |
| met in the street | 30.1 ± 2.3 | 32.1 ± 2.7 | 37.7 ± 3.0 | 39.2 ± 2.7 | 31.7 ± 2.7 | 35.0 ± 2.2 |
| near somebody hauling a prize | 26.4 ± 2.0 | 27.9 ± 2.0 | 28.1 ± 1.4 | 31.1 ± 1.7 | 27.4 ± 1.6 | 26.9 ± 2.1 |
| arrests, each | 1.9 ± 0.2 | 2.0 ± 0.2 | 1.8 ± 0.2 | 2.1 ± 0.2 | 1.9 ± 0.2 | 2.2 ± 0.2 |
| rules broken (sim.check) | 0 | 0 | 0 | 0 | 0 | 0 |

**What it says.** Fewer things on the shelves does not make anybody poorer: there is so much in the city that nobody ever got through it. What it changes is how often people are in the same place. Under C there are about a quarter more meetings in the street than under A, and as many more times when two players are in one shop.
**Recommended: C** (`?loot=C`, about 30% fewer). It has nearly the meetings of D, and fort 3 comes about two minutes later. The price: 16 matches in 40 end with somebody getting rich early, where it was 27; the rest go to the final bell. D pushes 30 in 40 there. F is the one to try second: C plus two well-stocked shops each morning.
**What it does not say.** The machines know what every shop holds, never lie in wait and never get bored. Whether C is more fun is for four people to find out. **The game still ships with A.**

## 7. Is it going to scale?
Same machine, same views, RB40 then RB41.

| | RB40 | RB41 | limit |
|---|---|---|---|
| most triangles, square | 549,635 | 567,191 | 700,000 |
| most draws, square | 173 | 177 | 250 |
| over the roundabout, triangles | 489,419 | 507,529 | 700,000 |
| graphics memory (MB) | 393 | 392 | 512 |
| browser memory kept after loading (MB) | 157 | 158 | 400 |
| most browser memory while loading (MB) | 455 to 456 | 459 to 627 | |
| processor time a frame (ms, two runs) | 1.43, 1.49 | 1.51, 1.45 | |

Every wheel, brake light and driver in the city is three draws. One load of the two peaked at 627 MB before the browser tidied up (rubbish waiting to be collected, not something held on to); RB40 did not do that in its two. What is kept is the same. Worth watching.

## 8. Checked, and not checked
- Unit tests: 288, 336 and 396 pass, none fail. One old test was wrong about jammed bins and was corrected; one about trolleys was changed because cars now wait for them.
- Two browsers: 64 checks pass. Evidence over a line: 23 pass.
- Two hours of machine players and the police: nothing wrong.
- **Not checked:** real people, real homes' connections, a real graphics card. The slow-line test (110 ms) can't be judged on this machine; it fails on RB39.5 as well.

## 9. For Blake to decide
1. Which loot plan? (C recommended; A until you say.)
2. Should cars stop for players? (No, today. They hoot at things, not at you.)
3. Traffic is about 11% slower since RB40, for the corners. Fine?
4. Shop guards wear navy. Now that the police are unmistakable, should guards change colour?

## 10. Playtest: twenty minutes, four people
1. One match on the ordinary link, one with `&loot=C` on the host's. Don't say which is which. Ask which had more arguments.
2. Drag something big down a pavement. Does anybody look?
3. Leave it in the road. What happens?
4. Get chased. Did you notice the hat?
5. Bank five things. Did everyone understand that it hasn't been sold?

## 11. What next
RB42, TROUBLE IN TRASHINGTON (`CHECKLIST.md`).
