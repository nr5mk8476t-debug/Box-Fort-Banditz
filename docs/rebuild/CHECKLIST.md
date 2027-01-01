# What is being built, and where it has got to

Kept up to date by whoever is working. Newest update first. (Blake is on holiday; both briefs say: carry on without asking, except for the decisions listed at the bottom.)

## RB43: A CITY WITH CHARACTER (Blake's brief "RB39.8"): DONE, branch `claude/rb43-a-city-with-character`
- [x] A. What he found playing: corners, police cars, glasses, umbrellas, the golden duck, settings
- [x] B. Police who mind being hit, station cars, shopkeepers who tackle
- [x] C. Shop tiers
- [x] D. BOWL, BEARLY, BASS; awnings; alleys; two passages, two lane shops
- [x] E, F. Ducks, skateboarder, movers, and eighteen more oddities
- [x] G. Weather choice, settings, sparkles, the TNN showcase, sounds
- [x] H. Checks, balance, pictures, report

### Left for later
- [ ] A passage below street level: Blake to choose (report, section 19)
- [ ] PIZZA MY MIND and other parody brands on the oddities
- [ ] An echo in the passages; awnings that keep the rain off
- [ ] Storage Wars, the Estate Sale, the Auction (RB42)
- [ ] Voices: BROCK, shopkeepers, police
- [ ] The first landmark

## Second check of RB42, on the machine that made RB39.5 (2026-12-31)
All three branches are on GitHub, exactly as made. On that code:
- Unit tests 290, 336 and 410 pass, 0 fail. Every two-browser test passes, **the slow line (110 ms) too: 65 of 65**.
- 107 minutes of machine matches with trouble on: one "guard stuck" was a guard on his radio through two robberies in a row. Nothing wrong with the game; `tools/police-lab.ts` now knows.
- [x] (fixed in RB43: 661,034) **the packed future city was over the limit: 717,409 triangles of 700,000** (667,586 in RB39.5), standing in the middle of Central Square. The new wheels are 23,000 of them, people 80,000. Trim before anything more goes in the square.

## RB42: TROUBLE IN TRASHINGTON (Blake's brief "RB39.7"): MOSTLY DONE, branch `claude/rb42-trouble-in-trashington`
- [x] A. The event system, the goods budget, test controls (`?trouble=`, `?weather=`)
- [~] B. Delivery Disaster, Scrap Boom, Everything Must Go, Golden Dumpster, Panic Buying. NOT Storage Wars
- [x] C. Weather
- [x] D. Burst Water Main, Moving Day, Blackout, the Mascot, wet belly slides, umbrellas
- [ ] E. Deceased Estate Sale; the Trashington Auction (wait for Blake: is there a truce in Central Square?)
- [~] F. The ducks. NOT the Doughnut Break as an event
- [x] G. Balance runs. H. Checks, pictures, report

## RB41: BRINGING TRASHINGTON TO LIFE (Blake's brief "RB39.6"): DONE, branch `claude/rb41-bringing-trashington-to-life`
- [x] A. The four review findings, each with a test that fails on RB40
- [x] B. Pedestrians: places to go, things to do, noticing things
- [x] C. Traffic: things left in the road, brake lights, wheels that turn (the rest was RB40)
- [x] D. Police ranks, running; pedestrians with something in their hands
- [x] E. Loot plans A to F (`?loot=C`), the lab, the runs
- [x] F. The banking card, the delivery slip, display mats
- [x] G. Checks. H. Pictures, report, bundle
