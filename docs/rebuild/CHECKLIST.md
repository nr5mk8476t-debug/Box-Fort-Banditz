# What is being built, and where it has got to

Kept up to date by whoever is working. Newest update first. (Blake is on holiday; both briefs say: carry on without asking, except for the decisions listed at the bottom.)

## RB43.8: YOU CAN HEAR IT COMING: DONE, branch `claude/rb43-8-slides`
- [x] Slides, drags, police and shopkeepers (72 of 87 recordings); body language; the doorway jam; races at the edges; memory looked into
- [ ] Blake: `?takes`: old or new wet grass and leaves?
- [ ] Blake: the seven other shop radios (`?radio=all`), still waiting from RB43.7

## RB43.7: SOMEBODY LEFT THE RADIO ON: DONE, branch `claude/rb43-7-store-radio`
- [x] Four shop radios on; seven more placed, waiting; fifteen kinds of street sound; feet know what they're on
- [ ] Blake: listen with `?radio=all`. Which of the other seven? Too often, too loud?
- [ ] Recordings I'd ask for next: belly-slide scrapes, a light drag, wordless grunts (section 6 of the report)

## RB43.5 and RB43.6: SIXTY SECONDS AND A TUNE: DONE, branch `claude/rb43-5-tnn-in-60`
- [x] The tutorial in sixty seconds, every line voiced; ten always; the opener at GO; six pieces now and then
- [ ] Blake: a listen in Brave, headphones and speakers. Which opener? (`?opener=2` to `4`, or `?music`)
- [ ] Blake: may the pursuit, suspicion, banking or recap tracks come in?
- [ ] Four real people through it, on four real computers

## RB43.4: THE BUCK-A SHOW: DONE, branch `claude/rb43-4-buck-a-show`
- [x] 18 recordings in; the host starts it; the same second on every screen; first person before THREE; Buck in the lobby
- [x] (overtaken by RB43.5: a shorter tutorial, all of it recorded)
- [ ] Four real people through it, on four real computers

## RB43.3: WELCOME TO TRASHINGTON!: DONE, branch `claude/rb43-3-welcome-to-trashington`
- [x] Tutorial, MEET THE BANDITS, countdown, cannons, GO on one tick; shared news desk; cue sheet and checker
- [ ] Buck's 28 new recordings (Blake and ChatGPT), then a listen to the whole show with the sound on
- [ ] Four real people through it, on four real computers

## RB43.2: BUCK GOES LIVE: DONE, branch `claude/rb43-2-buck-goes-live`

- [x] 80 lines, 2 jingles, 4 tunes, 13 other sounds from Blake's pack; 78 lines wired, BB046 and BB048 waiting for a runaway trolley and a garbage truck
- [x] LIVE, asked once of whoever played before; a jingle before every word; on the second at 30 and 10
- [x] Music and city sounds, each player's own
- [ ] Blake: listen to it in Brave. Is 15 seconds right? Is the music too loud under him?
- [ ] More walking lines (ten to fifteen), a few more for shops

## RB43.1: THE VOICE OF TRASHINGTON: DONE, branch `claude/rb43-1-the-voice-of-trashington`
- [x] The review's findings, each made to happen on RB43 first: tackles, guarded things, walls, oddities and weather, pedestrians and stopped cars, awnings
- [x] Buck Boxley: recordings, face, card, tower, round-up, settings, audition page
- [x] The loading spike; the graphics card's share
- [x] Police and traffic tried again; balance run again (not changed)
- [x] Checks, pictures, report

### Left for later
- [ ] Two of Buck's lines wait for something to happen: a runaway trolley (BB046), a garbage truck (BB048)
- [ ] Blake: BB018, BB022, BB024 say "guy", "he", "businessman": about everybody, or only about the men the game already calls he?
- [ ] Police voices, shopkeeper voices, impacts, footsteps: RB44

## RB43: A CITY WITH CHARACTER (Blake's brief "RB39.8"): DONE, branch `claude/rb43-a-city-with-character`
- [x] A. What he found playing: corners, police cars, glasses, umbrellas, the golden duck, settings
- [x] B. Police who mind being hit, station cars, shopkeepers who tackle
- [x] C. Shop tiers
- [x] D. BOWL, BEARLY, BASS; awnings; alleys; two passages, two lane shops
- [x] E, F. Ducks, skateboarder, movers, and eighteen more oddities
- [x] G. Weather choice, settings, sparkles, the TNN showcase, sounds
- [x] H. Checks, balance, pictures, report

### Left for later
- [x] A passage below street level: no. Blake: "Keep it at street level"
- [ ] PIZZA MY MIND and other parody brands on the oddities
- [x] An echo in the passages; awnings that keep the rain off (RB43.1)
- [ ] Storage Wars, the Estate Sale, the Auction (RB42)
- [x] The newsreader's voice: BUCK BOXLEY replaced Brock (RB43.1). Shopkeepers and police: RB44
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
