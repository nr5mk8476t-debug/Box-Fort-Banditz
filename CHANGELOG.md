# Changelog

Every update to Box Fort Banditz, newest first. Each round has its screenshots in `screenshots/<round>/`, and the full reasoning and test results are in `docs/design-decisions.md` and `docs/test-plan.md` (search for the round's name, e.g. "R12.2c").

## RB43.8: YOU CAN HEAR IT COMING (2027-01-02; branch `claude/rb43-8-slides`, on top of RB43.7, not `main`)
Blake's brief and his pack of 87 recordings (`docs/rebuild/RB43.8-pack.md`); 72 are in. Report: `docs/rebuild/RB43.8-you-can-hear-it-coming.md`. To listen: `?takes`.
- **A belly slide is one recording**, by the floor, louder the faster, gone when it stops; everybody near hears it; bits of the floor stream past. Nobody goes any faster.
- **Dragging sounds like the thing**: telly, steel, wood, cloth, plastic; by how far it really moves.
- **Police and shopkeepers have voices**, one each, seldom; and shopkeepers have body language: they watch, point, wind up, leap, puff and shake a fist.
- **Fixed:** shopkeepers jammed in their own doorways (ten shops); pedestrians looked away from what caught their eye; a dragger reached out on the wrong side of the thing; three sounds heard from nowhere; umbrellas through shopfronts.
- New checks: `test/slides`, `keepers`, `doorway`, `races`; `tests/rb-slides.mjs`, `rb-keeper-shots.mjs`, `rb-ten-minutes.mjs`; `tools/dither-lab.ts`, `walk-lab.ts`.
- Not done: people, real connections, a real graphics card, Brave, hearing any of it.

## RB43.7: SOMEBODY LEFT THE RADIO ON (2027-01-02; branch `claude/rb43-7-store-radio`, on top of RB43.6, not `main`)
Blake's brief and pack of sounds (`docs/rebuild/RB43.7-brief.md`). Report: `docs/rebuild/RB43.7-store-radio.md`. Pictures: `screenshots/rb43_7/`.
- **Radios you can see** in BOWL MOVEMENT, BEARLY LEGAL, RIVET HARDWARE and BASS & DISORDER, each with its own tune: now and then, never two at once, gone at the door, gone in a chase, under Buck. Seven more are in place and off until Blake has heard them (`?radio=all`).
- **Found and fixed: grass only sounded like grass in the square.** Parks, greens, allotments and playgrounds played the pavement footstep. Feet now have their own list of what is underfoot; how far you slide hasn't changed.
- **Fifteen kinds of new recording**: wet grass, leaves (there are leaves under the trees now), bushes, fences, bins, heavy hauling, wheels, clothes, hangers, bags, books, ledges, a light switch, a door chime, and the pigeons: once a flock, and nothing cooing on top.
- Four kinds aren't used, because nothing in the game sets them off: cardboard dragging, mailboxes, drawers, watch winding.
- Tests: `test/radio.test.ts`, `test/dj.test.ts`; `tests/rb-radio.mjs`, `tests/rb-street-sounds.mjs`.
- Not done: people, real connections, a real graphics card, Brave, hearing any of it.

## RB43.5 and RB43.6: SIXTY SECONDS AND A TUNE (2027-01-02; branch `claude/rb43-5-tnn-in-60`, on top of RB43.4, not `main`)
Two of Blake's briefs (`docs/rebuild/RB43.5-brief.md`, `RB43.6-brief.md`), built together because the music starts on the tutorial's GO. Report: `docs/rebuild/RB43.5-sixty-seconds-and-a-tune.md`. Pictures and a film with its sound: `screenshots/rb43_5/`.
- **The tutorial is sixty seconds, countdown included** (it was 2 min 37 s), fully voiced: 31 recordings, each at its own moment on the host's clock. All seven scenes staged again: a shopkeeper comes over the counter, the ten seconds of banking are visibly sped up, Buck has a hanky, and he will not discuss Gary.
- **The last ten seconds are always there,** and all ten are from your own fort, through your own eyes. The host can leave out the rest.
- **Music, now and then** (`src/dj.ts`): ten seconds of First Out the Gate at GO; then silence, and at most two of six pieces in five minutes, by place, weather and hour, only when you are walking about in peace. Trouble stops it; Buck turns it down.
- **RB43.2's four tunes are off** (`?oldscore` brings them back). `?music` plays the whole pack; `?opener=2` to `4` tries another opener in a match.
- Not done: people, real connections, a real graphics card, Brave, hearing any of it.

## RB43.4: THE BUCK-A SHOW (2027-01-02; branch `claude/rb43-4-buck-a-show`, on top of RB43.3, not `main`)
Blake's brief (`docs/rebuild/RB43.4-brief.md`): he picked Voice A for Buck. Report: `docs/rebuild/RB43.4-buck-a-show.md`. Pictures and a film with its sound: `screenshots/rb43_4/`.
- **Eighteen recordings in:** five tutorial scenes, the whole countdown, the lobby. Scenes 2 and 3 are still to come, so the tutorial only speaks when the host's link has `?voice=1`.
- **The host starts it, and everybody sees the same second of it.** READY is gone. Skip yours and wait; go back in; come back after a dropped line to where the others are.
- **All seven scenes staged again** to fit his recordings (2 min 25 s): papers, a tie, folded hands, a mortgage letter, a long look at Gary. His mouth follows the recording.
- **First person before THREE,** hold W and SHIFT, off on GO.
- **Buck in the lobby:** who came, who went, four of you, a joke about the host. Once each.
- **Fixed on the way:** a friend who hadn't clicked lately could have been left without mouse-look for a whole match; now one click is asked for.
- **Performance impact** (software drawing): the show's dearest moment is 109 draws and 513,265 triangles (108 and 515,041); nothing is built for the first time during it; up to 1 MB more to download in all; no more memory kept.
- Not done: people, real connections, a real graphics card, hearing any of it, scenes 2 and 3.

## RB43.3: WELCOME TO TRASHINGTON! (2027-01-01; branch `claude/rb43-3-welcome-to-trashington`, on top of RB43.2, not `main`; on a preview link since 2027-01-02)
Blake's brief (`docs/rebuild/RB43.3-brief.md`). Report, cue list and how to add the recordings: `docs/rebuild/RB43.3-welcome-to-trashington.md`. Pictures and a film: `screenshots/rb43_3/`.
- **A television show before the match:** Buck at his desk, a 53-second tutorial in seven staged scenes, MEET THE BANDITS with READY, a countdown with a fart in it, four confetti cannons, and GO for everybody on one tick. The city stands still until then.
- **One news desk for everybody,** on the host: the same report, the same recording, the same moment. 35 seconds between ordinary ones, jokes only after 75 to 120 quiet seconds, nothing twice in a match, called back if it stops being true. The chatter about what you are doing is gone: 4 reports in a five-minute test, where RB43.2 made 18 or 19.
- **A cue sheet for the 28 recordings to come** (`src/cues/manifest.json`) with a checker. All pending: until they arrive the words are written and the clock runs the same.
- **Buck has eight more faces,** and they change in the middle of a line.
- **Performance impact** (software drawing, so only comparable with itself): two more draws and 3,360 more triangles wherever the tower is in view (the cannons); frames side by side with RB43.2 within 2%; graphics memory the same. The dearest moment of the show is 108 draws and 515,041 triangles (limits 250 and 700,000). Three launches in a row keep 1 to 3 MB more, and no listeners.
- Not done: people, real connections, a real graphics card, hearing any of it, the new recordings.

## RB43.2: BUCK GOES LIVE (2027-01-01; branch `claude/rb43-2-buck-goes-live`, on top of RB43.1.1, not `main`)
Blake's brief, and his new sound pack (99 files, nothing else added). Report: `docs/rebuild/RB43.2-buck-goes-live.md`. Every line: `docs/rebuild/RB43.2-buck-lines.md`. Pictures and a minute of it with the sound on: `screenshots/rb43_2/`.
- **LIVE:** about one broadcast every 15 seconds, about whatever you are up to. Often, Reduced, Essential and Off are still there. Whoever played before is asked once.
- **A TNN jingle before every word,** static first, colour on his first word, a look into the camera at the end.
- **A line is used up when his voice starts,** not before. Failures are counted, and a muted game isn't a failure.
- **Thirty and ten seconds are on the second.** The round-up is 35 seconds for four (31), so that the long jingle and his opening line fit after "Time's up!".
- **Music for what YOU are doing:** stroll, sneak, scrap, chase. **The city:** street, market, birds, cars, shop bells, a hand and then a pocket, one till ring for an armful.
- **Fixed on the way:** "a suspect is fleeing" over a cell door; a merchant's speech bubble across the news; a loot icon that was a warning sign.
- **Performance impact** (software drawing): the same processor time a step and the same frames in a rainy chase as RB43.1.1; 6.7 MB of sound to download in all, as you play; about 30 MB more unpacked sound in memory, most of it music. No new triangles or draws.
- Not done: people, real connections, a real graphics card, Brave, hearing any of it.

## RB43.1.1: HE TALKS NOW (2027-01-01; same branch as RB43.1)
Blake: "he's not talking". Written headlines carried Buck's face and a quote with no recording behind them, and they were most of what he saw. His face now means his voice: headlines are only headlines. He talks more often, nothing cuts him off but the clock and the winner, and his recordings are fetched ahead. `tests/rb-buck-live.mjs` = a real match from the real menu.

## RB43.1: THE VOICE OF TRASHINGTON (2027-01-01; branch `claude/rb43-1-the-voice-of-trashington`, on top of RB43, not `main`)
Blake's brief, after an outside review of RB43. Report: `docs/rebuild/RB43.1-the-voice-of-trashington.md`. Pictures: `screenshots/rb43_1/`.
- **BUCK BOXLEY:** sixty recordings, fifty-eight of them set off by something that really happens; a desk that knows when to keep quiet; a 2D face whose mouth goes by the recording; settings for how much, how loud and subtitles; an audition page (`?buck`).
- **One tackle, one thing;** no grabbing through walls; what a shopkeeper guards stays guarded, with a countdown over it.
- **Everybody sees the same street oddities** whenever they join and whatever the weather was changed to.
- **Pedestrians wait for a stopped car,** look at their watches, and go over the bonnet.
- **Awnings keep the rain off;** passages echo and drip. Heavy rain no longer turns the street white when the hour stands still. The BUSTED sheet is clear of the news.
- **Performance impact** (software drawing): loading today's city peaks at 338 to 349 MB in the browser (404 to 514), the packed one at 379 to 474 (588 to 645); the card holds 397 MB (459) and 433 (482); 604,699 triangles, 143 draws. About 6% more processor time a step, and the city takes a second longer to build here.
- Not done: people, real connections, a real graphics card, hearing any of it.

## RB43: A CITY WITH CHARACTER (2027-01-01; branch `claude/rb43-a-city-with-character`, on top of RB42, not `main`)
Blake's brief "RB39.8", from his own playtest. Report: `docs/rebuild/RB43-a-city-with-character.md`. Pictures and films: `screenshots/rb43/`.
- **Cars don't stop dead in corners; police cars don't shake or get stuck,** and two of them live at the station.
- **Punch a policeman and that policeman comes for you.** Shopkeepers chase, tackle, take one thing back and give you a receipt.
- **Twenty Trashington Oddities,** and a duck family that stops the traffic.
- **THE GILDED PASSAGE and THE UNDERPASS** through two blocks; **THE BACK DOOR and ODDS & SODS** in the coat man's lane; four sorts of alley; six kinds of awning.
- **BOWL MOVEMENT and BEARLY LEGAL** in red brick, BASS & DISORDER's bare sides dressed.
- **Whoever is on TNN can run about in their fort.** A weather choice, sparkles on things to search, settings in five parts, REDUCE MOTION and STILL HANDS off to begin with.
- **Performance impact** (software drawing, compare with each other only): 611,293 triangles at most on a lap of the city (644,421), 143 draws (177). The packed future city 661,034 of 700,000 (717,409: it was over).
- Unit tests pass (294, 357, 461); two and four browsers pass, at normal speed and with 110 ms added. Not done: people, real connections, a real graphics card.

## RB42: TROUBLE IN TRASHINGTON (2026-12-31; branch `claude/rb42-trouble-in-trashington`, on top of RB41, not `main`)
Blake's brief "RB39.7". Report: `docs/rebuild/RB42-trouble-in-trashington.md`. Pictures: `screenshots/rb42/`.
- **Nine things that happen,** four to seven a match: a delivery disaster, moving day, a scrap boom, panic buying, everything must go, a golden dumpster, a power cut, a burst water main, and the bear is loose. Goods are moved, never made.
- **Weather:** mostly fine. Rain, wet streets, umbrellas, slippery belly slides. It never touches a fort.
- **The great duck escape.**
- **Not built:** Storage Wars, the Estate Sale, the Auction.
- **Performance impact:** 179 draws at most in the square with heavy rain (177). Processor time a frame 1.44 ms (1.31), one run each.
- Unit tests pass (290, 336, 410), two browsers pass at normal speed. Not done: people, real connections, a real graphics card.

## RB41: BRINGING TRASHINGTON TO LIFE (2026-12-31; branch `claude/rb41-bringing-trashington-to-life`, on top of RB40, not `main`)
Blake's brief "RB39.6". Report: `docs/rebuild/RB41-bringing-trashington-to-life.md`. Pictures: `screenshots/rb41/`.
- **Four review bugs, all real, all fixed:** evidence being recycled, a jammed prize moving bins, the hatch giving the wrong thing, security remembering a sentence already served.
- **Pedestrians** sit, read, carry things, look round at trouble and jump out of its way.
- **Cars** wait for what is left in the road, hoot, and go on after six seconds. Turning wheels, brake lights, drivers.
- **Four ranks of police,** who hold their caps on when they run.
- **A banking card that counts, and a delivery slip.**
- **Six ways to stock the city** (`?loot=A` to `F`), compared over 240 matches. A, as it was, is still what everybody gets.
- **Performance impact:** 567,191 triangles (549,635) and 177 draws (173) at most in the square. Processor time a frame the same within the noise. Memory kept 158 MB (157).
- Unit tests pass (288, 336, 396), two browsers pass at normal speed. Not done: people, real connections, a real graphics card.

## RB40: THE OLD PRECINCT (2026-12-31; branch `claude/rb40-the-old-precinct`, on top of RB39.5, not `main`)
Two briefs of Blake's. Report: `docs/rebuild/RB40-the-old-precinct.md`. Before and after: `screenshots/rb40/`.
- **The police station is a red-brick precinct of the 1890s** still at work in the early 2000s: bays, sash windows, a stone arch, a stepped gable. Cream and green rooms, a boarded ceiling, a cell built in brick, computers from 1997.
- **You can tell a policeman from the end of the street:** royal blue, an enormous cap, a proper belt with a doughnut on it. Four faces, and habits (the radio, the notebook, the cap, the belt).
- **Six kinds of car** with grilles, plates, hubcaps and mirrors, and a police car to match the uniform.
- **Cars give way, slow for corners and turn smoothly.** Two cars in one place in half an hour: 47 seconds before, half a second now. Police cars on patrol wait their turn too.
- **Friends stand inside each other half as often** as they did.
- **Performance impact:** 549,635 triangles and 173 draws at most in five views of the square (534,581 and 172 before). Processor time a frame 1.25 ms (about 1.19). Memory kept 157 MB (144).
- Unit tests pass (286, 336, 390); two browsers pass at normal speed. With 110 ms added they fail on the machine used, and so does RB39.5. Not done: people, real connections, a real graphics card.

## RB39.5: CRIME & CONSEQUENCES (2026-12-30; branch `claude/rb39-5-crime-and-consequences`, on top of RB39.4, not `main`)
An outside review of RB39.4; each finding was reproduced before it was touched. Brief: `docs/rebuild/RB39.5-brief.md`. Report: `docs/rebuild/RB39.5-crime-and-consequences.md`. Pictures: `screenshots/rb39_5/`.
- **Shops never stop minding.** After somebody was nicked with a shop's things, that shop ignored whoever took the next ones, for the rest of the match.
- **Nobody keeps gear they were nicked with.** The fifth bandit did. Everything the police take is on their books first, whatever there is room to show.
- **Evidence has room:** 14 trays, four lockers, six floor bays at full size, and a hatch for what waits in the back. In person only.
- **The police station,** done up in brick, brass and green iron. An arrest slip, the same after dropping out and coming back.
- **Nobody walks through walls.** Staff in every shop came through their own counters; policemen on their rounds went through buildings.
- **Look at it, press E, get it.** 50,000 looks at everything on every shelf: 6 named the thing beside it, none named nothing (it was 14 and 275).
- **The police take a moment to answer the telephone,** because the first bug had been making the posh shops easy.
- **SPEED TEST:** a ninth stop, a summary in plain words, and the packed future city a button away.
- New: `test/evidence`, `lawful`, `again`; `tests/rb-evidence-net.mjs`, `rb-firsttry.mjs`, `rb-session.mjs`, `rb-load-heap.mjs`; `tools/police-lab.ts`, `fate-lab.ts`, `extract-lab.ts`.
- **Performance impact:** today 589,375 triangles and 136 draws in the busiest view (593,967 and 136 before); packed future city 667,586 and 163. Processor time a frame 1.76 ms (1.75). Ten matches in one sitting: kept memory level at about 112 MiB. The packed city's browser memory still peaks over 400 just after loading (scrap, not a leak: 185 kept). No limit raised. Software drawing: a real graphics card has not been measured.
- Unit tests pass (286, 388, 336), two-browser tests pass at normal speed and with 110 ms. Not done: people, four households, a real graphics card.

## RB39.4: TWELVE DIFFERENT SHOPS (2026-12-29; branch `claude/rb39-2-after-review`, on top of RB39.3, not `main`)
The six older small shops shared one ceiling, one lamp, one counter and one yellow sign. Report: `docs/rebuild/RB39.4-twelve-different-shops.md`. Before and after: `screenshots/rb39_4/`.
- **Each has its own ceiling, lamps and sign;** four have a counter of their own (one is a battery).
- **Two bare back-room walls and two bare street walls** have something on them.
- **Performance impact:** 593,967 triangles and 136 draws in the busiest view (591,491 and 136 before); packed future city 663,268 and 163. No limit raised. The packed city's browser memory peaked at 269 and 507 MiB in two runs, against 400. Software drawing: relative only.
- Unit tests pass (285, 338, 336), two-browser tests pass at normal speed and with 110 ms; one of those had been failing now and then because of a banana peel, not the game. Not done: people, four households, a real graphics card.

## RB39.3: SAME CITY, EVERY SCREEN (2026-12-29; branch `claude/rb39-2-after-review`, on top of RB39.2, not `main`)
A hunt for bugs, by machine. Report: `docs/rebuild/RB39.3-same-city.md`. Picture: `screenshots/rb39_3/`.
- **Come back, or join late, and it is all there at once.** The forts' shelves were bare for up to five seconds and fort levels, traps and lights up to one.
- **A toy in the claw machine says so** instead of TAKE IT.
- **Three test files had tests that never ran.** They do now, and a test watches for it.
- New: `test/agree` (four screens against the host), `test/forthaul` (big things in and out of every fort at every level), `test/listed`, `tests/rb-prompts.mjs` (every card in the city against what E does).
- **Performance impact:** nothing drawn changed; one early round-up is sent when somebody joins. Not measured again.
- Unit tests pass (285, 338, 336), two-browser tests pass at normal speed and with 110 ms. Not done: people, four households, a real graphics card.

## RB39.2: THE SECOND LOOK (2026-12-29; branch `claude/rb39-2-after-review`, on top of RB39.1, not `main`)
An outside review of RB39.1; each finding was reproduced before it was touched. Brief: `docs/rebuild/RB39.2-brief.md`. Report: `docs/rebuild/RB39.2-second-look.md`. Pictures: `screenshots/rb39_2/`.
- **The alarm in TICKED OFF and THE UPPER CRUST always goes for the prize,** even straight after a watch strap, and it is two stars on your screen (it showed one).
- **One theft is one crime.** The same guitar held in view for half a minute was three stars. It is one.
- **The card says what being seen means** before you take the thing, by the staff's own rule.
- **If the game can't start it says why:** no 3D graphics, a file that didn't arrive, or something else. A graphics card lost for good shows a RELOAD card, not a black screen.
- **The posh shops pay for the walk:** better prizes more often, top-of-the-band prices, castors on five of them. TICKED OFF gets 48% of its prizes home (39%), THE UPPER CRUST 27% (21%).
- **FELL OFF A LORRY is round the corner, by RIVET's yard.** The north-west fort won 94 of 288 machine matches; with the pile moved, 52, 41, 53 and 46 of 192.
- **Six rooms less alike:** own ceilings, lamps, counters, signs. **No shimmering shelves** in any small shop.
- **The graphics memory counters agree** (one was 104 MB high, the other 32).
- New: `test/alarm`, `planes`, `meter`; `tests/rb-alarm-net.mjs`, `rb-boot.mjs`, `rb-gpu-bill.mjs`; `tools/trip-lab.ts`, `dash-lab.ts`, `fair-lab.ts`, `planes.ts`.
- **Performance impact:** today 591,491 triangles and 136 draws in the busiest view (before the six shops: 590,780 and 136), up to 419 MB on the card, 103 MB of browser memory kept. Packed future city 661,190 / 163 / 472 / 149, and its browser memory peaks at 518 MB with rubbish included, over the 400 limit. No limit raised. Software drawing: relative only.
- Unit tests pass (284, 313, 321), two-browser tests pass at normal speed and with 110 ms. Not done: people, four households, a real graphics card.

## RB39: OPEN FOR BUSINESS (2026-12-29; branch `claude/rb39-open-for-business`, on top of RB38.2, not `main`)
Blake: "Trashington denser and more varied through small, detailed, enterable businesses." The report, the map and the numbers: `docs/rebuild/RB39-open-for-business.md`. Pictures: `screenshots/rb39/`.
- **Six new small shops.** SECOND HAND STAN'S (furniture, with a side door into the lane), SOLE SURVIVOR (shoe repairs, an L), SNIP HAPPENS (a barber on a corner), FLASH IN THE PAN (a photographer, with a studio upstairs), TICKED OFF (clocks, with a gallery) and THE UPPER CRUST (cakes, with a kitchen and a back way out).
- **89 new things,** each with its own model: 65 for pockets, 24 to drag. Two new legendaries: THE GOLDEN GRANDFATHER and THE WEDDING CAKE.
- **Two old shops grew a back room** (the pawnbroker's valuations, the laundrette's repairs) and the other four are fuller.
- **Upstairs isn't a free hiding place.** Somebody works up there, and sees you when there is really nothing in the way. Police and guards wait at the foot of the stairs and at the doors, and give up if nobody can see you.
- **A small shop's prize is missing one morning in four,** never in two shops on the same round.
- **The screen says why a thing isn't banking:** "pull it right in".
- **A posh small shop doesn't sound the alarm over a watch strap.** One star for pockets, two for the prize.
- **FELL OFF A LORRY** is on the west avenue, across from CHEAP THRILLS, to keep the four forts even: 29, 24, 34 and 17 wins in 104 matches by machines.
- **A small shop's guard gives you two and a half seconds** (he's on his radio). Without it nobody got a clock or a cake out.
- One definition of a shop's class instead of two. New tests: `upstairs`, `vertical`, `deliver`, more in `stockroll`; `tests/rb-shops39-net.mjs` (two browsers).
- **Performance impact:** measured with and without the six shops on the same build. Today: 596,720 triangles against 587,654, 136 draws either way, 433 MB on the card against 432. Packed future city: 661,622 / 163 / 485 MB. No limit raised. Software drawing: relative only. A stricter count of card memory is higher: see the doc.
- Unit tests pass (270, 321, 282). Two-browser tests pass, the new shops' own at normal speed and with 110 ms. Not done: people, four computers, a real graphics card.

## RB39 stage A: OPEN FOR BUSINESS begins: the review's bugs (2026-12-29; branch `claude/rb39-open-for-business`, on top of RB38.2, not `main`)
Blake's brief: `docs/rebuild/RB39-brief.md`. The report, the numbers and nine questions for him: `docs/rebuild/RB39-open-for-business.md`. No new shop yet.
- **A piano left on the pavement no longer banks** because you stepped inside your gate. A hauled thing banks when ITS middle is inside your fence; a trolley's load when the trolley is. Pockets go by where you stand, as before.
- **The POCKETS FULL card shows the night price** like every other card.
- **A place nothing fits stands empty,** and a full shop never gets one more epic than its cap. Neither could happen in today's city; both would have in the next shops.
- **Found by the new upstairs tests:** you could jump out of the music shop over its walls from the mezzanine (the walls were 3.2 m, the floor 3.36); a wide thing let go of on the stairs stuck across three steps. Both fixed. Everything upstairs comes down over the gap cleanly.
- 22 new tests (`deliver`, `vertical`, more in `stockroll`); each of the bug tests fails on RB38.2. All unit tests pass.
- **Performance impact:** nothing drawn changed. Measured again as the baseline: 590,780 triangles and 136 draws in the busiest view; packed future city 680,781 and 165, 480 MB on the card (software drawing: relative only). The packed city has 19,000 triangles to spare, and the six new small shops are not in it yet.
- Not done: screenshots, two-browser tests, real hardware, people.

## RB38.2: DRAG IT HOME (2026-12-28; branch `claude/rb38-2-loot-loop`, on top of RB38.1, not `main`)
- **Pockets first, prize last** (Blake: "filling your pockets with cheap, low-rarity items, then dragging home a good piece of loot"). Everything common or uncommon fits a pocket and sells for $4 to $36. Everything rare, epic or legendary is big, sells for $200 to
  $1,000, and is dragged or wheeled. No exceptions, in any shop or any bin.
- **Twenty-nine new prizes,** each with its own model: a bath with feet, a safe nobody has opened, a claw machine, a robot butler, a marble mayor. Every shop has at least one place on the floor for one.
- **Hauling checks the whole object.** No corner of it goes through a wall, a shelf or a rival's fence. It squeezes through behind you, or you lose your grip and are told so. Jump and it stays on the ground. Get knocked out and it stands where it was.
- **A small thing in your hand no longer stops you** taking hold of a big one.
- **Dragging is a little quicker** (63% of your walk, not 55; 76% on wheels, not 70).
- **Swing and your protection is over,** hit or miss. A click that couldn't have been a punch costs nothing. The badge counts the seconds down.
- **Shut the tab, open the link:** your own bandit back, whether the room is full or not. Two tabs open at once never fight over a seat.
- **Dumpsters and crates throw out big things onto clear ground;** bins, boxes and machines only small ones.
- **Forts cost a little less.** Level 5 wants a proper prize, brought home whole. FELL OFF A LORRY is in the south now.
- Tests: `test/hauling`, `routes`, `loop`, `seat`; more in `combat`, `refine`; `tests/rb-tab-net.mjs` (real windows), `tests/rb-haul-shots.mjs`; `tools/prizes.ts`.
- `docs/rebuild/RB38.2-loot-loop.md`; pictures `screenshots/rb38_2/`.

## RB38.1: WE INTERRUPT THIS ROBBERY (2026-12-27; branch `claude/rb38-1-polish`, on top of RB38, not `main`)
- **TNN's round-up instead of a minute of menus.** When the bell goes everybody stops, the camera goes round each bandit's real fort, and BROCK reads out what they really did. 27 seconds for four. Then morning.
- **Down means down:** 4 seconds on the floor (it was 2), then 2 when nobody can floor you, which end if you attack. A knock-out drops what you hold and two pockets, not everything.
- **Big things stay big:** hauled along the ground at your side at their own size, on every screen. Wheels help.
- **Things are carried by their size:** a fence post is no longer a pocket thing.
- **The six small shops have a life in them now,** for about a thousand triangles each.
- **Bins:** a startled pigeon, eleven cans, soap, a banana peel you can really slip on, and one golden sock.
- **Five suspected bugs, all real, all fixed:** wrong double prices on street finds, finds lost when the street was full, E hitting people instead of bins, banking and selling disagreeing, upgrades eating your best drill.
- **Close the window by accident** and you get your own seat back, even in a full room.
- Ten ways of making a living measured (`tools/ways-lab.ts`). Living out of bins is one of the poorest. Forts cost a tenth less, because the minute of selling between rounds is gone.
- Tests: `test/refine`, `combat`, `broadcast`, `fuzz` (four players doing anything at all); `rb-combat-shots`, `rb-show-shots`, `rb-show-net` (four browsers).
- `docs/rebuild/RB38.1-polish.md`; pictures `screenshots/rb38_1/`.

## RB38: EVERY STREET HAS A STORY (2026-12-26; branch `claude/rb38-every-street`, on top of RB37, not `main`)
- **Punch a bin.** 157 bins, dumpsters, cardboard boxes, crates and vending machines, each once a round. Usually rubbish. Sometimes a phone. One dumpster in five hundred: something legendary, thrown up in the air for whoever gets to it first.
- **Six small shops you can walk into**, in buildings that were already there: DESPERATE MEASURES (pawnbroker), SUDS & DUDS (laundromat, and look in the machines), THE DAILY GRIND (corner coffee), BATTERY INCLUDED (phones), REEL TROUBLE (videos),
  CHEAP THRILLS (everything). Each is minded differently: a keeper who runs, a bell, a camera, a phone, or nobody.
- **Each costs next to nothing to draw:** 3,300 to 10,000 triangles and two draws; RIVET is 88,600 and 14.
- **Forts are a quarter lighter** to draw, and look the same. The busiest view is 597,000 triangles (629,000 before), and the bigger city still to come fits under the limit for the first time.
- **Fairer forts:** in 104 test matches the four won 25, 26, 29 and 24. Four of the six small shops stand in the west, which had the poorer pickings.
- **90 new things to steal.** Forts cost a little more, so a match still takes about half an hour.
- Fixed while testing: a pedestrian's way round a small shop could cut through a shelf; a big find could land on its finder.
- NOT done: longer knock-downs, TNN's round reports, full-size merchandise. They are in an earlier RB38 brief that never arrived.
- Tests: `test/finds`, `rb-find-shots`, `rb-find-net` (two browsers), `rb-nook-shots`; `tools/nook-report.ts`.
- `docs/rebuild/RB38-every-street.md`; pictures `screenshots/rb38/`.

## RB37: FORTS, FORTUNE & NIGHT SHIFT (2026-12-26; branch `claude/rb37-night-shift`, on top of RB36, not `main`)
- **Your fort is private, day and night.** Nobody walks in through your gate. They need a LOCKPICK (used up on opening), and you're told by name. Walking out always works. In sudden death every gate stands open.
- **A new fifth thing from DAVE: THE PROPER PADLOCK**, five pins instead of three.
- **Four forts you can tell apart:** each owner's colour, emblem and flag, a fence that gets grander with every level, painted walls. The small box inside the bigger fort is gone.
- **DAVE shows you what you're buying:** a turning model of the next fort, what it gives you, and what it takes. Levels 3 to 6 want a few things WHOLE (a power drill, building gear, something valuable). Those are in the shops every morning.
- **THE NIGHT SHIFT:** what you steal after dark sells for double, marked with a moon. More police about at night, and they wear off by morning.
- **Banking you can read:** one card, one thing at a time, with a ring that fills. No bar you can't see the end of.
- **BROCK COASTER** breaks into your screen with the big stories; the small ones stay on the tower.
- **RIVET HARDWARE's outside is the first building in the new art direction** (Gilded Age American industry). The rest of the city is not done: the audit and the order are in `art-audit.md`.
- **FELL OFF A LORRY:** eight of RIVET's things on the pavement up north every morning. The two northern forts used to win half as often; in 208 test matches the four now win 44, 61, 50 and 53.
- Scrapping is only at SCRAPPY STEVE's. What you own and what you wear are two things.
- Rivals pick locks, fetch what Dave wants, and stop fighting after one knock-down instead of brawling all match.
- Tests: `test/gates`, `goods`, `drop`, `night`; `rb-gate-shots`, `rb-dave-shots`, `rb-tnn-shots`, `rb-fort37-shots`; `tools/block-lab.ts`, `fair-report.ts`.
- `docs/rebuild/RB37-night-shift.md` (what's done, what isn't, what nobody has checked); `docs/rebuild/art-direction.md`; pictures `screenshots/rb37/`.

## RB36: ROOM, AND RUDER RIVALS (2026-12-25; branch `claude/rb36-room-and-rivals`, on top of RB35.1, not `main`)
- **Rivals throw things at you**, and some of them buy a rubber chicken. By your rules: they wind up, they pay.
- **Six more goods can turn up:** tool set, combo kit, box of hinges, chain hoist, bass guitar, pinball table.
- **30 MB less on the graphics card in the square:** a shop's own picture is only there when you're near it.
- **"Running slowly?"** The game tells a struggling computer which setting to change. It changes nothing by itself.
- **Rivals really come after you now:** hit on the way to a shop, they used to carry on to the shop.
- Fixed: 67 refused drawing calls while loading.
- Tests: `rb-pictures-near.mjs`, `rb-shelved.mjs`, `test/slow.test.ts`, three more in `rival` and `stockroll`.
- `docs/rebuild/RB36-room-and-rivals.md`.

## RB35.1: REFINEMENT, POLISH AND STABILITY (2026-12-25; branch `claude/rb35-1-refine`, on top of RB35, not `main`)
- **The wanted thing is where they say it is.** New hands, dropped, nicked or in a trolley: whose it is and roughly where, at once. Both maps mark it. It comes at a different moment each round and every shop has its turn.
- **What matters most comes first on the card.** A sale that wins the match beats everything; what you asked for is never pushed out by the news.
- **Rivals have money sense:** they win when they can, count their fort's bonus, lock up the good things, look before crossing. Four different characters.
- **Whose fort is dealt out**, and moves round for a rematch. In 500 test matches the host's old corner won one in seven.
- **Arms with weight:** they trail as you turn, swing on as you stop, dip as you land. A punch that lands stops dead; a miss goes on past. Heavy things are a struggle.
- **Everything you can hold is held by its real shape** (158 things looked at).
- **No more hitch when somebody upgrades a fort** (35 ms for everybody, every time).
- Fixed: the screen going black when somebody walks through you; a backpack and shoes drawn on top of each other in My Stuff; one event announced three times.
- **A map with districts you can tell apart**, merchants as pictures. The HUD shows stamina and materials only when they matter.
- No prices changed. 600 whole matches: about 26 minutes in the middle; a good player wins in round 4 or 5.
- Tests: `test/weather.test.ts` (four players, up to 150 ms, lost packets), `rb-seats-net.mjs`, `rb-cpu.mjs`, `rb-held-all.mjs`, `rb-pictures.mjs`, `rb-map-shot.mjs`.
- `docs/rebuild/RB35.1-refinement.md`, `docs/rebuild/city-growth-plan.md`; pictures and films `screenshots/rb35_1/`.

## RB34 and RB35: RIVALS, AND THE WANTED THING (2026-12-25; branch `claude/rb34-arms-and-room`, on top of RB33.1, not `main`)
- **WANTED:** one prize a round. The news says what and where; it takes both arms; everybody hears who has it. $100 for getting it home, and $250 when sold.
- **Solo is a proper match:** three rival bandits rob, bank, build, raid, guard and hold grudges by the player's own rules. Settings: sharp, usual, easy or nobody.
- **Blake's notes:** the fist you wind up is the fist that flies; in a sprint the fist stays firm and the arm does the work.
- **Memory:** the game holds 117 MB in the square; it held 240. Peak in the stress tour 235 MB, was 363.
- **The traps stand where thieves walk.** The boxing glove had been on the way to almost nothing.
- Ten models for the police station's things. The drill shows more of itself.
- Tests: `DRAW=0` runs the browser tests without drawing: the lagged match test passes 65 of 65.
- `docs/rebuild/RB34-35-rivals-and-wanted.md`; pictures and films `screenshots/rb35/`.

## RB33.1: HOLD IT PROPERLY (2026-12-25; branch `claude/rb33-1-polish`, on top of RB33, not `main`)
- **You can see what you're holding.** Each kind of thing has its own grip, and stays in view through the whole wind-up. The bowling ball is all there. **Right click cancels a throw** (you couldn't change your mind before).
- **Arms:** low and relaxed at rest; they swing in step with your feet (they had been going half as fast again); one, then the other. Hands and elbows no longer come through things.
- **Loot thrown or left inside your fence banks itself** after ten seconds, wherever you are. A rival who picks it up starts it again.
- **Thefts:** a thief has hold of one particular thing, not a place on the shelf. Two break-ins at once both show. After three in a night the fort says so instead of offering E.
- **The safe** counts identical things one at a time: Protected 1 / 3, with a button for one more or one fewer.
- **The folder:** plain slots instead of denim; prices only for the NEXT fort level; the map lists merchants, tiers and what each shop has.
- **PENNY** gives twenty seconds' warning, and nothing sends you to her once she's shut. TNN no longer talks about night in the daytime. DAVE's security page has photographs of the four.
- **Traps and wheels:** the mat throws whoever is pushing a trolley, can't shift the forklift; the glove has a driver out of the seat.
- Raids were simulated (800 matches a row): fair as they are, worth about half what shopping is. Nothing changed; 4 seconds instead of 5 is suggested.
- Fixed: a third of a second of black after every knock-down (the camera came back through your own head), and the news card over the banking bar on small windows.
- `tests/rb-e2e.mjs` works again: it had been failing since RB28 because it was given the wrong map, not because the machine was slow.
- Performance: the same as RB33 on this machine (software drawing; `docs/rebuild/RB33.1-refinement.md`). Budgets unchanged.
- `node tests/rb-raid3-net.mjs` (three browsers), `rb-windup.mjs`, `rb-held-things.mjs`, `rb-polish-clip.mjs`, `rb-fortwar-bench.mjs`; pictures and films in `screenshots/rb33_1/`.

## RB33: HOME SECURITY (2026-12-24; branch `claude/rb33-home-security`, on top of RB32, not `main`)
- **Four things DODGY DAVE can fit at your fort** (press 2 at his counter). They work at night, on everyone but you, all match:
  THE UNWELCOME MAT (throws people back out of the gate; hop it), THE DIVORCE BELL (tells you who's in; creep past it crouched), THE STICKY SITUATION (stuck feet; jump it), THE BOXING DAY SPECIAL
  (a fist in a present: floored, loot everywhere; duck it).
- $40 to $110 and a material or two each. A fort has room for 1, 1, 2, 3, 4, 4 by level, so at first you choose. They count towards what you're worth when time runs out.
- **PENNY goes home at dusk** and opens again at the bell. Without this there was nothing to raid: she is 25 m from every fort, so everybody sold the moment they banked, and in 400 simulated matches a raider found
  nothing to lift, not once. Now what you bring in at night stands on your shelves until the bell. Matches are no longer (19:38 against 19:26). Her cousin at a level 6 fort never shuts. One switch: `RAID.pennyShuts`.
- No loops: the mat needs 8 seconds and the glove 15 before they work again; the bell says it once a visit.
- On your own, PUNCHBAG PAT has a different one each night. Two new awards.
- Fixed: the My Stuff heading was too wide with the safe's count in it (RB32). Wood came out blue in photographs taken in the game.
- `rebuild/src/sim/snares.ts`, `test/snares.test.ts`, `node tests/rb-snare-shots.mjs <dir>`; `docs/rebuild/RB33-home-security.md`; pictures `screenshots/rb33/`.

## RB32: NIGHT RAIDS AND THE SAFE (2026-12-24; branch `claude/rb32-night-raids`, not `main`)
- **At night, rival forts are open.** Point at something on their shelf, press E and stand still for five seconds. Move, get hit or hear the bell and you lose it. Then get it home as usual.
- **The owner is told at once**: BREAK-IN, who, what, and the arrow points home. For eight seconds after a theft it points at the thief. Floor them and it falls.
- **The safe**: 2 things at first, up to 6 at a level 6 fort. In there it isn't on show and can't be lifted. My Stuff has the button (from home). "Keep safe" is now called "not for sale" (it only ever stopped you selling by accident).
- Three things at most go from one fort in one night, whoever takes them. Nobody who has dropped out is robbed. Two new awards.
- On your own, PUNCHBAG PAT has a few cheap things on the shelf each night, so there is somebody to rob.
- The 21 unit tests that had been failing since the city changed are fixed: each was read, and described older rules or a seventeen-shop city. None was hiding a bug.
- `rebuild/src/sim/raid.ts`, `test/raid.test.ts`, `node tests/rb-raid-net.mjs <dir>`; `docs/rebuild/RB32-night-raids.md`; pictures `screenshots/rb32/`.

## RB31.5: THE SCRAPBOOK (2026-12-24; branch `claude/rb31-ui-concepts`, not `main`)
- Blake on the first go, which followed his picture closely: "dont follow the reference exactly, work on your own accord. it still looks like a cheaply draw AI." So the folder is now a scrapbook the
  bandit made: **photographs staged in the real city** with the real bandit (six forts, six jokes, one of him with empty pockets), taped to real paper; Dodgy Dave's **quote pad** on My Fort; your things
  sticking out of **denim pockets**, price tickets and one dry line for each thing on My Stuff; bars coloured in by hand; the three paths to come sketched in **biro**.
- `rebuild/tools/art/` makes all of it: `photos.ts`, `paper.py`, `ink.ts` + `scenes.ts`, `bake.mjs`. `src/ui/quips.ts` has the jokes. Two faces only: Fira (facts), Covered By Your Grace (him).
- The tills, the map's notes and the board's tabs match. Thumbs are no longer cut off by the paper. The old rays, banners and stars are gone, and so are the three concepts (`?look=`).
- `docs/rebuild/RB31.5-scrapbook.md`; pictures `screenshots/rb31_5/`; `node tests/rb-page-shots.mjs <dir>`.

## RB31.3: ARMS, THE FOLDER IN YOUR HANDS, A FOLDING MAP (2026-12-24; branch `claude/rb31-hands-and-map`, not `main`)
- **Whole arms** (`rebuild/src/render/hands.ts`): shoulder to fingertips, one mesh, one draw. They never stretch: the shoulder follows. Resting gloves sit near 22% and 78% across.
- **The board** (`render/held.ts`, `boardart.ts`): TAB opens a two-leaf folder in 210 ms, M a three-panel map in 270 ms, TAB to M turns the board over. One owner, one clock: a second
  press turns round where it stands. The page (DOM) lies on the settled board to the pixel. Walking carries on underneath.
- **The map** (`foldmap.ts`): the real plan; click to pin, zoom, drag, re-centre. A pin never touches the quest arrow or the wishlist.
- **Still hands** is a new setting. "Reduced motion" is on by default and is about the camera only.
- Blake's sound pack: 14 of its 26 sounds arrived; 11 are in use. Click to resume, for browsers that won't hand the mouse straight back.
- Everything, with measurements: `docs/rebuild/RB31.3-arms-and-map.md`. The pages were redrawn in RB31.5.

## RB31.2: THE GREAT TRASHINGTON ECONOMY OVERHAUL (2026-12-24; branch `claude/rb31-economy`, not `main`)
- **Every number in one file** (`rebuild/src/sim/economy.ts`). Prices come down to earth: common $10-35, up to legendary $650-1,200. RIVET is a corner shop again.
- **FILTHY RICH is level 5 and $2,000.** Four ordinary players: won in 100% of 2,000 simulated matches, usually in round 4 or 5 (it was 15%, and 85% ran out of time).
- **165 kinds of loot in the four open shops, 77 of them new** and modelled. Nearly everything small fits a pocket. Epics and legendaries are never guaranteed.
- Forts, gear and tricks repriced; level 6 has its own till (PENNY'S COUSIN). A dead heat is won by whoever gets a dollar ahead, not by seat.
- Big things swing, bounce and rattle in your hands. Small things on the forklift's roof no longer slow it.
- The brief, tables and what isn't solved: `docs/rebuild/RB31.2-economy.md`. Simulator: `rebuild/tools/economy-lab.ts` (replaces `wealth-lab.ts`).

## RB31.1: THE CARDBOARD FOLDER (2026-12-24; branch `claude/rb31-cardboard-folder`, not `main`)
- **TAB is one cardboard folder with three pages:** MY STUFF (pockets, what you hold, gear, banked loot, and a big card for whatever you pick), MY FORT (the next fort, exactly what is missing), HOW TO WIN.
- **The wishlist:** TRACK UPGRADE keeps a short list on the screen, puts a gold star on loot that helps, and tells Penny's and Steve's tills. FIND PENNY / STEVE / DAVE / BARRY / A SHOP show the way.
- **A quieter HUD:** cash and level once each; everybody's scores on Z. Banking has its own card.
- Legendary's mark is a crown now: a gold star means "your fort needs this".
- Everything, the numbers and what is still unknown: `docs/rebuild/RB31-cardboard-folder.md`. Pictures: `screenshots/rb31/`.

## RB30.1: "Failed to fetch" when making a room (2026-12-24)
- The invite server (Render's free plan) sleeps, and turns away callers while it wakes. CREATE ROOM asked once and gave up; JOIN gave up in two seconds.
  Both now keep asking, more and more slowly, for two minutes (`whenAwake` in `rebuild/src/net/rtc.ts`), and the menu knocks once as it opens (`wakeServer`).
- `node tests/rb-sleepy.mjs` = a pretend sleeping server. An always-on server is a paid plan: Blake's call.

## RB30: THE FILTHY RICH UPDATE (2026-12-24; branch `claude/rb30-filthy-rich`, not `main`)
- **A way to win:** fort level 5 and $25,000 in cash wins at once. Ten seconds of celebration, results with silly awards, REMATCH, a lobby the host starts.
- **Six forts** with new names, looks, costs and materials; Penny pays 5, 10, 15 and 20% more from level 3 (level 6: 25% more again on epic and legendary).
- **Prices:** loot pays 5.5 times as much, gear and tricks three times. Before, nobody could have reached $25,000 (`tools/wealth-lab.ts`).
- **A new interface:** one drawn icon set, a picture of every item, one thing to do next, new inventory, counters and results; interface size in Settings.
- **Stutters:** police route searches no longer freeze the host (317 ms at worst before); no shader is built during play (29 were). F8 copies a stutter report.
- Hosting from the menu now opens a lobby first, so friends can join before the clock starts.
- Everything, with the numbers and what is still unknown: `docs/rebuild/RB30-filthy-rich.md`. Pictures: `screenshots/rb30/`.

## RB29.2: ROOM MADE, AND A PACKED TRIAL CITY (2026-12-24; branch `claude/rb29-architecture`, not `main`)
- What buildings hide is no longer drawn, shops are seen into only through doors and windows, and the streets are one draw: 605k triangles (was 690k), 104 draws (was 217).
- `?future=1`: today's city plus 15 stand-in shops and 4 stand-in landmarks at full weight. It runs: 715k triangles (2% over, one moment), 142 draws, 223 MB in use.
- Fixed: a crash with over about 700 things on the map; RIVET's forklift could not be stolen since the mechanic's shop closed.
- Old failing tests: 45 down to 28, sorted. Everything: `docs/rebuild/RB29.2-will-it-fit.md`.

## RB29.1: THE NEW LOOK, CITY-WIDE; no Chinatown or Little Italy (2026-12-24; branch `claude/rb29-architecture`, not `main`)
- Blake approved the look: every ordinary building in Trashington now wears it by default (`?arch=0` = as it was).
- CHINATOWN and LITTLE ITALY are taken out of the game at Blake's request; both are ordinary streets.
- Peak triangles 689,848 of 700,000 with the whole city dressed (it was 732,734 in RB29.0). Browser memory came as high as 392 of 400 MB in one run.
- Details: `docs/rebuild/RB29-architecture.md`. Pictures: `screenshots/rb29_1/`; every street: `node tests/rb-street-shots.mjs <dir>`.

## RB29.0: THE ARCHITECTURE OF TRASHINGTON, a sample (2026-12-24; branch `claude/rb29-architecture` only, waiting for Blake's review)
- `?arch=1`: the south avenue, its two junctions and a back alley in the clock tower's language: Victorian brick rows, cornices, balconies, fire escapes, corner
  turrets, shopfronts with striped awnings, council notices. Low, middling and posh from one kit. Without it the city is unchanged.
- The kit: `sim/archi.ts` and one painted sheet (`render/archiart.ts`). Nothing in it is solid. Far blocks leave off outlines under a pixel wide.
- Peak triangles 636,162 against about 690,000 before; dressing the WHOLE city would be 732,734, 4.7% over budget, to be brought down before it spreads.
- Fixed: break ids of shop grates depended on how the city was decorated; the stress test dropped switches from its link.
- Direction, costs, tests, gaps, questions: `docs/rebuild/RB29-architecture.md`. Pictures: `screenshots/rb29/`.

## RB28: CENTRAL SQUARE 2.0, THE CLOCK TOWER (2026-12-23; branch `claude/rb28-clock-tower` only, not `main`)
- One Victorian clock tower with four counters replaces the eight stalls: PENNY PINCHER buys, SCRAPPY STEVE scraps and sews the padded sling, DODGY DAVE is paid for
  forts, BIG BACKPACK BARRY sells gear. The square is 27.7% smaller. No price or recipe changed.
- The clock's big hand goes round once a round; TNN's four screens report real events and count down the last ten seconds; a bell; pigeons; merchants who mutter.
- Out-of-view park furniture and cars, and outlines under a pixel, are no longer drawn: every stop of the stress test is under 700,000 triangles.
- Fixed: a friend on a slow PC could wait for ever to join; joining now asks again.
- Brief, numbers, tests, gaps, questions: `docs/rebuild/RB28-clock-tower.md`. Pictures and a short clip: `screenshots/rb28/`.

## RB27.1: ROOM TO GROW: shops load as you come near, and less than half the memory (2026-12-23; branch only, not `main`)
- Shops' insides are built in slices before you can see them and let go when you're clear (`render/stream.ts`). The simulation is untouched.
- Meshes no longer keep a second copy in ordinary memory; the graphics card's memory is counted (`render/meter.ts`, F3).
- Budgets: heap 400 MB (Blake), graphics card 512 MB, 250 draws and 700,000 triangles kept; an allowance for every kind of place.
- The stress test has a seventh stop (four bandits in four shops, the camera in and out of each) and reports each load and unload.
- Invites carry the Central Square map; a friend who types the code on the wrong city is sent to the right one.
- Everything measured, tests, limits: `docs/rebuild/RB27.1-room-to-grow.md`.

## RB27.0: CENTRAL SQUARE, a walkable grey-box (2026-12-23; on its own branch, waiting for Blake's approval)
- The roundabout becomes a rectangular park with roads round it: four equal fort plots, eight merchants with their rooftop objects, the TNN
  clock tower, four ways in. Plain shapes at true size, behind `?square=1`; without it the city is as it was.
- Brief, answers, walking times, costs, risks and proposed order: `docs/rebuild/RB27-central-square.md`. Pictures: `screenshots/rb27_0/`.
- Tests: `square.test.ts` 5 of 5. With the square off: yard 160 pass, 14 fail; city 134 pass, 31 fail: the same 45 names that fail on
  RB26.0 untouched. The browser e2e was not run again for this one.

## RB23.2 (2026-12-19): THE STASH ON DISPLAY

Blake: "Stash on display". His answers: REAL MODELS on shelves; when there is more than the fort can show, the dearest
get the room and the rest OVERFLOWS INTO CRATES (nothing is ever refused); EVERYONE sees it.
- Every banked thing stands in its owner's fort as itself, with its rarity outline: hand-sized things on the shelves,
  big things (a clock, a piano) on the floor along the wall and by the door. Sell or salvage one and it goes.
- Room grows with the fort: 6 shelf places and a pile on the dirt at level 1, 9 at level 2, then 24, 36, 44 and 56
  on the back-wall shelving, plus 2 to 6 floor places. What will not fit is taped cardboard crates in a corner
  (one crate for every two things, eight at most).
- The shelving in the rooms is OPEN now (a back, two ends, boards): the first build made it a closed block, which
  hid everything put on it. Found from the picture, not by a test.
- Everyone is told what everyone has banked when it changes (a `stash` message, and again every five seconds for
  whoever joined late). It is drawn by the game's own loot renderer, so a fort more than 55 m away, or seen from
  high above, shows none.
- Code: `sim/forts.ts` (`FortSlots`, `stashLayout`, `shelfSized`), `Sim.stashRev`, `net` (`stash`), `main.ts`
  (`shelves`; hooks `__rb.stashGive`, `stashShown`); the cardboard-box mesh holds 64 (was 16).
- **Tests.** `rb:typecheck` clean. `rb:test`: 136 (yard) and 230 (city) pass, 0 fail; three new (room grows with
  level and every place is on the plot; dearest shown first, the same on every machine, nothing lost count of; the
  message). Browser: `rb-e2e` 64/64; at 110 ms the FIRST run failed 14 checks and the next two passed 65/65 (it ran
  straight after two other heavy runs; I did not keep that run's log, so the cause is not known: watch it);
  `rb-city-net` 21/21; `rb-match-shots` ALL OK; `rb-fort-shots` ALL OK with two stash checks.
- **Performance** (software renderer: relative only). Four mansions across the park with ONE of them holding 30
  things: 621,685 triangles of 700,000, 99 draws. Not measured: all four forts full at once (a solo test has one
  player); each full fort could add some 10 to 20 thousand triangles, which would be close to the budget from that
  one view. The two-browser run: 13.4 and 18.2 KB/s down (budget 30).
- **Known.** Things on display are not solid (you walk through a piano) and cannot be taken (raids come later).
  The original cardboard box in the middle of the room hides the shelves from the doorway. The safe still does nothing.

## RB23.1 (2026-12-19): THE FORTS ARE BUILT: six levels you pay for, solid, in the match

Blake: "Build the forts". His answers: PAY CASH at your fort to level up; banking counts ANYWHERE INSIDE YOUR FENCE;
the gate is ALWAYS OPEN to everyone; everyone STARTS AT LEVEL 1. (Earlier: bigger jumps, a room you walk into from
level 3, his colour on flags and trim, a quick build gag, ONE fence on the plot's own line.)
- **Levelling up.** A board stands just inside each gate: FORT LEVEL n, NEXT, the price. Stand at your own and press E.
  Placeholder prices until the economy simulation (RB23.3): $150, $400, $900, $1,800, $3,500 (`FORT.cost` in
  `sim/tune.ts`). Two seconds of hammering and flying cardboard boxes, then the level stands. What a fort cost counts
  in full toward its owner's net worth (a new FORT column on the end card), so building never costs you the match.
- **Solid.** From level 2 the walls, the furniture, the safe, the porch and the taller fences are real: you walk in
  through the doorway (1.8 m; 2.6 m on the mansion) and the gate, not through a wall. Whoever or whatever would be
  left inside a new wall is put in the front yard. The police's map of the city is redrawn round the fort.
- **How it stays in step.** Every level of every fort is in the map's collision from the start, switched off; a
  level is one number the host sends (`forts` message). Each player's own machine switches the same boxes, so what
  you predict is what the host decides.
- **Angled walls.** A fort faces the middle of the roundabout, so its walls are at 45 degrees to the map. Reaching,
  line of sight, where a trolley or a dropped thing may go and the forklift's body now test a wall's REAL outline, not
  the square round it (`clipPoly`, `footSd` in `sim/sim.ts` and `rules.ts`).
- **Banking**, in a match on the city: anywhere inside your own fence, at every level (`Sim.home`, `inPlot`). The
  bar now says "stay inside your fence". Outside a match it is still the mat.
- **The rooms moved** so the first cardboard box (still in the middle of the plot) stands clear of each door.
- Code: `sim/forts.ts` (`fortBuild` = parts + solids, `fortFrame`, `inPlot`, `PLOT`, `FORT_SIZE`, `FORT_BACK`),
  `sim/scene.ts` (`setFortLevel`), `sim/sim.ts` (`fortLv`, `fortUp`, `setFort`, `home`, events `fort` / `fortup`),
  `sim/cops.ts` (`Nav.restamp`), `net` (`forts`), `render/world.ts` (`buildLoose`), `render/view.ts` (`setFort`),
  `main.ts` (the board, the prompt, the gag; hooks `__rb.fortLv`, `fortAt`, `fortSet`; `?fort=1..6|9` for pictures).
- **Tests.** `rb:typecheck` clean. `rb:test`: 136 pass (yard), 227 pass (city), 0 fail; nine new in
  `test/forts.test.ts` (every level reachable through gate and door on all four plots; a wall stops you; paying,
  the two seconds, net worth unchanged; nobody left in a wall; banking inside the fence only; sight by real outline;
  host and client agree). Browser: `rb-e2e` 64/64 and 65/65 at 110 ms; `rb-match-shots` ALL OK; `rb-city-net` 21/21;
  `rb-fort-shots` ALL OK including a play check (prompt, pay, hammering, level 2 stands).
- **Performance** (software renderer: relative only). The roundabout from above: 583,704 triangles with four level-1
  forts, 610,728 with four mansions (budget 700,000). Draws 92 to 104 (each fort is now its own mesh, its signs and
  its board; budget 250). A level's mesh is built the first time it is seen: a short hitch under the flying boxes,
  not measured on a real GPU.
- **Not done / known.** Nothing is stored on display yet and the safe does nothing (RB23.2, RB23.3). Prices are
  guesses. The gate cannot be shut and there are no defences (the night-raid update). A trolley parked exactly where
  a wall appears is moved to the front yard, but its load is not checked. Two real browsers have not been watched
  through a level-up (the unit test covers the message and the walls). Cops will walk into an open fort after you.
  The mansion's board stands on its porch. Still block-out art: plain slabs, no textures, no lights at night.

## RB23.1 block-out, second pass (2026-12-19): ONE fence that upgrades, bigger jumps, a room you walk into

Blake's answers to the first sheet: "Bigger jumps"; walk INSIDE from level 3; his colour on flags and trim; a quick
build gag when it levels up. And on the fences: "still keep where the paling fences are, but just upgrade the fence.
You don't have to have two fence types."
- ONE FENCE. The block-out's own inner yard fence is gone. The scrap fence round each plot stays exactly where it is
  and is upgraded with the fort: levels 1 and 2 the scrap planks; 3 neat timber palings; 4 tin sheets on steel
  posts; 5 a tall stockade; 6 gold railings on a stone wall. From level 3 its gateway gets tall posts, a lintel,
  the fort's name and two leaves standing open.
- BIGGER JUMPS: 3.6 x 3.2 m (level 2), 7 x 5.5, 10 x 7, 12.5 x 8, 15 x 9 m (the mansion, with its steps and
  columns, fills the front of the plot).
- A ROOM from level 3: a 1.8 m doorway (2.6 m on the mansion), a plank floor, stash shelves along the back wall, a
  workbench, a safe from level 4 (gold at 6). The first cardboard box is still in the middle, now indoors.
- HIS COLOUR on the door, the roof's edge, the window heads, the fence's cap rail, the gate and the flags.
- The pitched roofs now meet at a ridge, with stepped gable ends.
- STILL A PREVIEW (`?fort=1..6`, `?fort=9`): not solid, not in a match, no build gag yet, not final art.
- Cost: four mansions seen from above the roundabout = 610,448 triangles of 700,000 (today's forts: 579,944).
  Draws unchanged (92). Software renderer, so relative only.
- Tests: `rb:typecheck` clean; `rb:test` 136 (yard) and 218 (city) pass; `tests/rb-fort-shots.mjs` ALL OK.

## RB23.1 block-out (2026-12-19): the six fort levels, as a comparison sheet

Blake: "show me visual comparisons of the proposed levels before investing heavily in the final details". A first
block-out of all six, built from parts in code (`rebuild/src/sim/forts.ts`) and photographed on a real plot from one
camera: `screenshots/rb23_1/fort-levels-sheet.png`, and four different levels seen across the park.
- CARDBOARD CATASTROPHE, THE HUMBLE DUMP, FORT KNOCKOFF, SUBURBAN STRONGHOLD, CARDBOARD KINGDOM, THE MAYOR'S MANSION:
  each is bigger than the last and keeps the first cardboard box in the middle; fences join their gateposts;
  the lookout stands on four posts. The owner's colour is on flags.
- PREVIEW ONLY: `?fort=1..6` (all four plots) or `?fort=9` (four different). Nothing is solid, nothing is wired to
  a match, and no level is finished art. Known rough spots: the pitched roofs on levels 4 and 5 are two tilted
  sheets that do not meet neatly; walls are single slabs with no thickness detail.
- Cost: four level-6 forts add about 28,000 triangles to the roundabout view (608,112 of the 700,000 budget; today
  579,944). Draws do not change (they join the city's meshes).
- Tests: `rb:typecheck` clean; `rb:test` passes on both maps; `tests/rb-fort-shots.mjs` ALL OK. No game rule changed.

## RB23.0.2 (2026-12-19): net worth, and THE GOLDEN DUCK settles a level finish

Blake's answers after the review: sudden death with the golden duck; net worth now; cars may still hit you in the
preparation; the six fort levels next.
- **Net worth.** The score is cash + what the stash would sell for + what your parts are worth (wood $11, metal $15,
  electronics $13, rubber $10, luxury $38 a unit: about three quarters of what the loot would have sold for) + 40% of
  the gear you are wearing. Salvaging and buying gear no longer throw a match away. The scoreboard shows each.
- **Sudden death.** If the richest are level when the last night ends, everyone is back at their forts, THE GOLDEN
  DUCK is in the middle of the market, and for 90 seconds anything goes: the first LEVEL bandit to hold the duck in
  their own fort for 5 seconds wins ("WINS, BY A DUCK!"). Nobody manages it: a draw. (`CLOCK.sudden`, phase
  `sudden`, `Sim.sudden`, `MATCH.sudden` / `duck` / `mats` / `gear` in `tune.ts`.) The duck is the ordinary rubber
  duck for now: it is not gold yet.
- Tests: `rb:typecheck` clean; `rb:test` 136 (yard) and 218 (city) pass, 0 fail (three new match tests);
  `tests/rb-match-shots.mjs` ALL OK; `tests/rb-e2e.mjs` 64 of 64 at normal speed. Not run: the e2e at 110 ms, a
  sudden death between two real browsers (it is covered in the simulation only).

## RB23.0.1 (2026-12-19): six bugs from a review of the match, each checked against the code and fixed

All six were real.
1. **Dropping loot before the bell kept it.** At the bell every shop's thing that is not on its shelf is swept up
   too: dropped, thrown, or parked in a trolley. It is back on its shelf with the morning's restock.
2. **One banking clock for everything you carried.** Each thing now banks ten seconds after IT reached your fort;
   one grabbed at nine seconds waits its own ten. Stepping out restarts them all. (`SimItem.fortAt`.)
3. **Belly slides floored people in the preparation.** In the countdown, the preparation and after the end, a slide
   floors nobody and a player's banana peel or marbles trip nobody (`Sim.truce`). Cars still do: they are the city.
4. **A draw went to whoever joined first.** Level at the top is now A DRAW, shown as one (`over.winner` -1,
   `over.tied`). The review's sudden-death idea (THE GOLDEN DUCK) is a design question for Blake, not built.
5. **The forklift's message said "E banks the lot".** In a match it now says to drive into your fort and stay ten
   seconds. HOW TO PLAY says the same.
6. **Footsteps from the forklift's seat**, yours and other drivers': gone.
- Also fixed: the last push broke `test/feel.test.ts` (the recordings table could not load outside a build).
- Tests: `rb:typecheck` clean; `rb:test` 134 (yard) and 216 (city) pass, 0 fail, with five new match tests;
  `tests/rb-e2e.mjs` 64 of 64 and 65 of 65 at 110 ms; `tests/rb-match-shots.mjs` ALL OK; `tests/rb-sound.mjs` ALL OK.
  Not re-run: the menu test.

## A7.2 (2026-12-19): 108 free recorded sounds are in

Blake chose "find free sounds". From six of Kenney's asset packs (kenney.nl, Creative Commons Zero: public domain,
no credit required; each pack's licence file was checked), converted by `rebuild/tools/sfx-import.py` (mono,
trimmed, one level) into `rebuild/src/sfx/` (0.9 MB), with `SOURCES.md` saying where each came from:
- **Recorded now (31 sounds, 108 clips):** footsteps on all ten surfaces, the belly landing, punches, impacts for
  wood, metal, glass, plastic, cardboard, heavy things and tins, landing, grabbing and pocketing, coins, handcuffs, the
  cell door, and the menu's paper, card and knock.
- **Still code-made (the packs have nothing for them):** cars and horns, sirens, the forklift, voices, farts, the
  bonk and knock-down, the rubber squeak, the piano, alarms, and all the music.
- The output now has a hard limiter and a ceiling no sample can pass, and one recording can start at most four
  times in an instant: the test found 64 copies of one punch reaching 3.4 times full scale before this.
- Kenney is named in CREDITS. Tests: `rb:typecheck` clean; `tests/rb-sound.mjs` ALL OK (all 108 load; 100 sounds at
  once peaks at 0.59 of full scale). Not run for this entry: the unit tests, the e2e, the menu test.
- I cannot hear them: whether each clip SUITS its job (a "snow" step standing in for gravel, a plate for a heavy
  thud) needs Blake's ears, on `/v2/?sounds`.

## A7.1 (2026-12-19): recorded sounds can replace the code-made ones

Blake: "the sounds arnt that great. is there another way we can get proper sounds in the game".
- Any audio file put in `rebuild/src/sfx/` replaces the code-made sound of the same name at the next build
  (`bonk.ogg`, `step.grass_1.ogg`, `impact.metal_2.wav`...). The most exact name wins; several takes are picked from
  at random; anything without a file keeps its code-made sound. Recordings use the same places, fades and 64-sound
  limit. The title music is untouched.
- `docs/rebuild/sound-list.md`: the 98 files to make, in three batches, with names, lengths and what to ask a
  sound generator for.
- THE SOUND TEST page marks recorded sounds with a green edge and has a button to switch between recordings and
  the code-made versions.
- Tests: `rb:typecheck` clean; `tests/rb-sound.mjs` ALL OK (46 checks: a clip replaces only its own sound, a plain
  name covers the rest, the switch works, 100 clips at once is 64). There are NO recordings in the build yet, so
  the game sounds exactly as it did.

## A7 part 1 (2026-12-19): footsteps by surface, the belly slide's own sound, loot that sounds like itself

Blake approved the menu and chose: game sounds next; keep six rounds; a golden toilet built in code; more pedestrian
variety now.
- **Feet:** ten surfaces (`sim/surface.ts`, from the map's own plan): concrete, tarmac, grass, dirt, gravel, boards,
  tiles, steel, carpet, cardboard. You now hear OTHER players' feet and slides, and a cop's boots when he is running
  you down, from their side.
- **The belly slide:** a dive whoosh, the belly landing, a scrape that depends on the floor for as long as it lasts,
  a grunt getting up; one slide in twelve squeaks.
- **Loot:** wood, plastic, heavy and "expensive" impacts added; a guitar, a telly, a rubber duck, a toolbox, a toilet
  and a washing machine each make their own noise. A banana peel has a slip; the rubber chicken squeaks; one
  knock-out in eight goes BOING.
- **THE GOLDEN TOILET** is real loot (a rare find at RIVET HARDWARE, $900, a stand-in model built in code) and is what
  the cop chases on the menu. **Pedestrians** have sixteen looks, not six.
- Tests: `rb:typecheck` clean; `rb:test` 129 (yard) and 211 (city) pass, 0 fail; `tests/rb-sound.mjs` ALL OK twice
  (footsteps measured: grass, gravel and tarmac brighter than concrete, tiles sharper than boards);
  `tests/rb-e2e.mjs` 64 of 64 at normal speed. Not run: the e2e at 110 ms, the menu test.
- Blake, on hearing the code-made sounds: "the sounds arnt that great". Next: real audio files (below).

## A3 (2026-12-19): THE SIGNPOST main menu over the living city

Blake's picks (menu A, logo 1 with logo 4 as the icon), built. Everything, with the measurements:
`docs/rebuild/A-presentation-and-audio.md`, "A3". Pictures and a silent clip: `screenshots/a3/`.
- **The menu:** the stacked logo with the masked box (it blinks, its crown slips, it wobbles when something lands),
  cardboard signs nailed to a crooked post, cards taped up beside it, a torn WHAT'S NEW note, the build number.
  PLAY holds the name, CREATE ROOM and PLAY SOLO; JOIN GAME holds the code. Hover, press and keyboard all work;
  nothing waits for an animation; reduced motion stills it.
- **Behind it:** the real city from six composed camera moves, in day, a new SUNSET, or night, with its traffic, a
  patrol car and pedestrians, and one of eight scripted gags every 15 to 30 seconds (the telly chase, the cop and
  the banana peel, the stolen forklift, the runaway tyre, the box fight, the belly slide, the piano and the
  policeman, the cardboard tower). No match is simulated.
- **Sound:** the original title tune, unchanged, now fading in and out and impossible to start twice; a quiet city
  wash and the gags' own sounds under it; silence in a hidden tab. New paper and cardboard sounds for the signs.
- **Cost (software rendering, relative only):** 3.7 to 5.2 frames a second against the old menu's 3.5; 41 to 55
  draws (old 47); 305k to 545k triangles (old 460k); about 30 MB more memory; the same load time.
- **Tests:** `rb:typecheck` clean; `rb:test` 128 (yard) and 207 (city) pass, 0 fail; `tests/rb-mainmenu.mjs` 63 of 63
  (signs, cards, keyboard, music, hidden tab, solo three times, create and join a room, invite link, five screen
  sizes, reduced motion, the gag schedule); `tests/rb-mainmenu-shots.mjs` ALL OK; `tests/rb-sound.mjs` ALL OK;
  `tests/rb-e2e.mjs` 64 of 64 and 65 of 65 at 110 ms.
- **Not done or not checked:** CUSTOMISE is a "coming soon" card; no golden toilet model (the cop chases a washing
  machine drum); the clip has no sound and nobody has HEARD the menu; no real-GPU or low-end measurement; the
  green pedestrians in one shot are several of the same person standing together.

## A6.1 (2026-12-19): the audio engine, after Blake's review

All seven findings were real; each is fixed and measured (`docs/rebuild/A-presentation-and-audio.md`, "A6.1").
- Every sound source now asks for a place before it is made and is counted until it ends: 64 at once, never more.
  The count falls back to zero by itself. A sweep no longer starts a hidden extra source.
- A sound's place applies to that sound only (`sfxAt`, `hear`); interface, inventory, notices and your own feedback
  stay in the middle. Working out how far something is no longer changes anything.
- Two police cars: the loudest one's own side is used, whatever order they are processed in.
- When the places run out, your own sounds and nearby threats take them from distant ones; far background noise
  can never fill more than half.
- THE SOUND TEST page: separate side and distance with a readout, replay, repeat, stop all, reset, search,
  categories, true meters and peak, a preview volume that is not saved.
- Tests: `rb:typecheck` clean; `rb:test` 128 pass (yard) and 207 pass (city), 0 fail; `tests/rb-sound.mjs` 38 of 38,
  four runs in a row, counted by a probe on the browser's own audio calls; `tests/rb-e2e.mjs` 64 of 64 and 65 of
  65 at 110 ms. Largest output sample with 100 sounds at once at full volume: 0.59 of full scale.
- Still true: nobody has listened to it. The measurements show counts, sides and levels, not whether it sounds good.

## A6 part 1 (2026-12-18): sounds have a side, and THE SOUND TEST page

Blake picked menu concept A (THE SIGNPOST) and logos 1 + 4, and asked for the sound engine and menu first.
- Every effect that already faded with distance now also comes from its side (seven fixed stereo places, nothing
  made per sound). A limit of 64 sounds at once; quiet far-off ones give way first.
- `/v2/?sounds`: THE SOUND TEST. Every sound on its own button (143 with options), volume, side and distance
  sliders, the title music, a 60-at-once stress button, ear meters and a notes box.
- Tests: `rb:typecheck` clean; `node tests/rb-sound.mjs` ALL OK (left 4.7x louder in the left ear, mirrored on the
  right, equal in front; the limit holds; no errors); `tests/rb-e2e.mjs` 64 of 64 at normal speed. Not run: the
  unit tests (no simulation code changed), the e2e at 110 ms.
- Nobody has LISTENED to this yet: the measurements show level and side, not whether it sounds good.

## A1 + A2 (2026-12-18): the presentation and audio track starts

Blake's new brief ("Presentation, menus & audio overhaul") is summarised in `docs/rebuild/A-presentation-and-audio.md`
with an audit of today's menus, music and sound code, a schedule (A1 to A11, beside the gameplay roadmap), and how
sound will be checked given that I cannot hear it. Concepts for him to choose from, drawn over real pictures of the
city: three main menus (THE SIGNPOST, THE WANTED WALL, THE OPEN BOX) and four logo directions, in `screenshots/a2/`.
No game code changed; no tests were run for this entry.

## RB23.0: the first winnable match (2026-12-18)

Blake's answers: a winnable match FIRST; the richest after the last round wins; "3 minute days and 1 minute 30
nights"; what you still carry when scavenging stops is LOST.

- **A match has rounds.** Six of them when people play (about 32 minutes): a 5 second countdown with everyone held
  at their forts, then each round is a 3 minute DAY, a 1 minute 30 NIGHT and a 1 minute PREPARATION. The shops
  restock every morning. The clock on screen reads "ROUND 2/6 · DAY · 1:07".
- **Banking is ten seconds stood in your own fort** with loot on you (or on the trolley or forklift you have hold of).
  A bar counts it. Step out, or get knocked down, and the count starts again. E no longer banks in a match.
- **Warnings at 60, 30 and 10 seconds** before scavenging stops. At the bell everyone is stood back at their fort
  with empty hands, no stars and out of jail. Whatever you were still carrying is gone: a shop's thing is back on
  its shelf with the morning. You are told what you banked that round and what you lost.
- **Preparation:** no taking, hitting, throwing or dirty tricks; the SELL stall, salvage and RITA still trade.
- **The end:** when the last night ends everyone is held still and the scoreboard shows cash in hand, what each stash
  would sell for, and the total. The richest wins. Somebody who joins late is told the clock and, afterwards, the result.
- It is the host's clock: the phase is worked out from the match's tick on every machine, so nothing new is sent but
  the clock's five numbers when you join, the banking start in your own inventory message, and the result.
- Tests and the old yard are unchanged (no rounds unless asked). A quick look: add `?rounds=2&day=40&dark=20&prep=12`
  to a solo link.
- Tests: `rb:test` 128 (yard) and 207 (city), 0 failures (5 new in `test/match.test.ts`, on both maps). e2e 64/64
  and, at 110 ms, 65/65. `node tests/rb-match-shots.mjs`: a whole two-round match in the browser, 15 of 15.
- Performance: nothing new is drawn but one bar and one card. Not measured again.
- Not done yet, on purpose (see `docs/rebuild/ROADMAP.md`): the round summary's awards, a ready-up, the evening
  transition and night music, a lobby choice of rounds, raids on forts. Not yet run: a match between two real
  browsers (the wire is tested in the harness at 110 ms).
- Open for Blake: six rounds and a one-minute preparation are my numbers; a salvaged thing scores nothing at the end
  (materials have no cash value yet), so selling beats salvaging until fort upgrades exist.
- Screenshots: `screenshots/rb23_0/`.

## RB22.7: the second review's fixes, measurements, a two-browser city check (2026-12-17)

Blake's new brief (`docs/rebuild/RB23-brief.md`; the schedule is `docs/rebuild/ROADMAP.md`) opens with a second
source review. Each of its findings was checked against the code first. All were real.

- **You could buy KEV's forklift for $300.** With the three shopping trolleys out, the fourth purchase picked the
  forklift (it waits in the same list). Only the pool's own trolleys can be sold now; the shop's stock each morning is
  what RITA really has left (0 once all three are out), and nobody is charged for nothing. Tested over six mornings
  with two players pressing at once: three trolleys, $900, never the forklift or the tool chest.
- **Roller skates made the forklift coast** (5 m after letting go, against 0.75 m). In the seat nothing you wear
  applies: skates, shoes, springs, pads. You keep them on for when you get off.
- **A correctly loaded forklift failed the match's own check** ("trolley 5 is overloaded"). Loading, the prompt and
  the check now ask ONE rule (`cartFits`): a trolley and the tool chest take 1 heavy + 3 hand-sized; the forklift 1 big
  (heavy or dragged) + 4. A thing listed twice is caught too.
- **Its body for walls was one disc in the middle.** It is four discs along its length now (the counterweight, the
  cab, the mast, the fork tips), turned with it, and eased out of anything they touch. A 3,000-step random drive
  round Rivet's hall and yard from five places: no disc more than 0.26 m into a wall (pressed in by turning on the
  spot, then eased out), never stuck.
- **Nobody is knocked down through a wall** by a driven forklift (a wall check between it and whoever it would hit).
- **Getting on and off.** As you press R your view swings to the way the forklift points, so it doesn't spin round to
  face where you were looking. Getting off stands you beside it, on the side with room (then behind, then in front),
  clear of walls, players, loads and other things on wheels; before, you were left standing inside it.
- **Stealing it where you're seen is one star** (the shop's staff, a pedestrian or a cop; KEV on the floor doesn't
  count). Unseen it is free. It counts once a theft: getting off and on, or taking it from the thief, adds nothing.
  The shop's PA: "ATTENTION CUSTOMERS. WHOEVER HAS TAKEN THE FORKLIFT IS REMINDED THAT WE DO NOT OFFER A VEHICLE
  RENTAL SERVICE." If MR. GRIMSHAW sees it, he comes with the saw.
- **Prompts agree with the host:** the R prompt for a trolley, the chest or the forklift now applies the host's own
  tests (not through a wall, not from a floor up, room by the shared rule).
- The forklift is heard: a chug that quickens with speed, a beep when it backs up (worked out on each machine).

Measured (four players, 110 ms link, the test harness: `BFB_MAP=city npx tsx tools/net-report.ts` from `rebuild/`):

| | before | after |
|---|---|---|
| sent to each player, standing still | 12.7 kB/s | 9.1 kB/s |
| the same, one driving the forklift | 13.9 kB/s | 10.5 kB/s |
| host's worst tick, staff chasing in Rivet | 18.5 ms | 2.5 ms |
| a staff route across Rivet | 4.2 ms | 0.3 ms |

- The eight cops walking their beats were 4.6 kB/s of that, sent twenty times a second: a cop on his beat is sent
  four times a second now and glided between; one who is after somebody is still sent every time.
- Staff found their way with the floorplan checker's search (every square, two fresh arrays a call) and made each
  shop's grid in the middle of the first chase there (12.6 ms in Rivet). They use an A* now (`way`), and every grid is
  made once when the match is made (about 0.12 s, once).
- `tests/rb-city-net.mjs`: two real browsers on the CITY (host and a friend over WebRTC). The friend's screen shows
  the shopkeeper floored, the cashier ducking, the forklift stopped, stolen, driven and loaded, and the friend can
  take it. 21 of 21 at normal speed and at 110 ms. In a browser each player was sent 12.4 to 13.3 kB/s (budget 30).
- Tests: `rb:test` 123 (yard) and 202 (city), 0 failures (6 new in `fork.test.ts`, 2 in the new `wire.test.ts`).
  e2e 64/64 and, at 110 ms, 65/65. Forklift pictures ALL OK by day and by night.
- Performance: nothing drawn changed. Software rendering on this box: frame rates are not real ones (two city pages
  ran at 4 to 7 frames a second here).
- Not done from the review: a smooth animated climb into the seat (the view turns at once; your place is corrected
  to the seat over a few frames); KEV chasing a stolen forklift down the street.
- Screenshots: `screenshots/rb22_7/`.

## RB22.6: the forklift you can steal (2026-12-16)

Blake's calls: punch the driver out, then climb on; a bit faster than a walk; one big thing on the forks and smaller
things on top ("I'm interested to see how you can just make it work, and then we can go from there"); it knocks
everyone flat.

- **KEV drives it.** The forklift's driver is a real member of Rivet's staff now (he was painted onto the machine).
  He rides it round the yard's loop as before, and standing in its way still knocks you flat.
- **Punch him off** (from the side: in front or behind, it runs you over). The forklift stops where it is. You have
  the four seconds he is on the floor: **R** climbs on. He gets up and comes for whoever hit him; if you are still
  sitting there he pulls you off.
- **Driving:** W and S drive, the mouse or A and D steer (the wheel turns only so fast), no sidestep, jump or
  sprint. About 8 m/s (walk 6.7, sprint 10.8), 6.8 with a big thing on the forks, slower on grass and in reverse.
  It is 1.44 m wide: it stops further from walls than you do, but every shop's front door (the narrowest is 1.8 m)
  takes it. It can go anywhere a 1.44 m thing fits.
- **Cargo:** E on loot from the seat loads it: ONE big thing (two-handed or the kind you drag) on the forks, FOUR
  hand-sized things on the roof. Drive onto your fort's mat and E banks the lot. R gets you off; anyone can then
  take it, or load it by hand with R.
- **It knocks everyone flat** at more than a crawl: rivals (thrown, with the splat), pedestrians, staff and cops on
  foot. Hits that are seen cost stars as any hit does. A car doesn't move it; a car still knocks YOU off it.
- **Getting it back:** left where it stopped, KEV climbs back on and it carries on round its loop from where it was.
  Left anywhere else, it is back in the yard with the morning's restock, and what was on it stays where it was left.
  While somebody is driving it at the day change it stays stolen.
- How it is built: off its loop the forklift is a trolley (id `FORK_ID`), so loading, banking and the network are
  the trolley's; in the seat the movement rules get a `DRIVING` bit, on the host and on your own machine alike.
  Measured over the wire at 110 ms: 0 prediction corrections in 5 seconds of driving and turning.
- Tests: `rb:test` 122 (yard) and 194 (city), 0 failures (8 new in `test/fork.test.ts`). e2e 64/64 and, at 110 ms,
  65/65. `node tests/rb-fork-shots.mjs` ALL OK (10 checks); Rivet's pictures ALL OK.
- Performance: the yard with KEV and the hand in view 620,972 triangles of 700,000; Rivet's heaviest view 634,963
  (was 635,717). The forklift is one mesh as before; KEV is one more character near the yard. Software rendering
  here: relative numbers only.
- Known, for Blake's play: it has no engine sound, horn or reversing beep yet; the forks don't lift (a big thing
  just rides on them); it turns on the spot like you do, so "rear-wheel steering" is only the limit on how fast the
  wheel turns; a thing on the forks can poke through a wall you drive up to; KEV does not follow it out of the yard.
- Screenshots: `screenshots/rb22_6/`.

## RB22.5: Rivet's people: punchable staff, a ducking cashier, the manager's handsaw, customers off the street (2026-12-16)

Blake's answers: customers are pedestrians "from the streets who sometimes just path in, browse a bit then exit";
hitting staff is +1 star if seen; "If the manager sees you, he will chase you with a handsaw"; Rivet only first.

- **Customers:** pedestrians who pop into Rivet now walk round its shelves, stop to look at two to four of them (5 to
  12 seconds each) and walk out the way they came. Measured over a 35 minute match: 2.7 in the shop on average, 8 at
  most, empty 10% of the time. Still nothing sent over the network: it is part of each pedestrian's day. They can be
  hit and they take fright, as on the street.
- **Every member of staff can be punched, in every shop,** at their post or mid-chase (before, only one who was
  chasing). What they do when they get up depends on who they are:
  - the SHOPKEEPER (and a guard or a yard hand) comes after whoever hit him for 7 seconds, empty hands or not, and
    catching you puts you on the floor for a moment. One you floor in the middle of a chase has had enough;
  - a keeper in a shop that calls the police (mid) calls it in: HEAT +1;
  - DOREEN the cashier (new, Rivet's till) goes under the counter for 7 seconds, where nobody can reach her. She also
    ducks for any theft the staff see and any punch within 14 m;
  - MR. GRIMSHAW the manager (new, at the back of aisle 1, brown warehouse coat, handsaw always in his hand): if he
    SEES a theft or a punch, or is hit himself, he comes with the saw, faster than you walk and slower than you
    sprint, anywhere in his shop including the yard. Caught: on the floor for 1.6 s and your loot knocked away.
    Punch him and he sits down, gets up and comes again (for whoever hit him). His rage lasts 16 seconds in all, or
    until you leave his shop.
- **+1 star if seen:** by another member of staff (in their sight, or within 2.6 m of them whichever way they face),
  a pedestrian or a cop. Out of everyone's sight it costs nothing.
- Fixed on the way: a car could start the match already driving through a pedestrian (it now starts stopped); staff
  and cops on the move were invisible in the frame-exact test mode (`?clock=manual`: the wrong clock; normal play
  was not affected); the joke board over Rivet's counter no longer hangs across EMPLOYEE OF THE MONTH.
- Tests: `rb:test` 122 (yard) and 186 (city), 0 failures (7 new in `test/people.test.ts`; the trolley and car test
  now picks a car with a clear road). e2e 64/64 and, at 110 ms, 65/65. `node tests/rb-people-shots.mjs` ALL OK
  (11 checks); Rivet, streets and staff picture scripts ALL OK (`rb-staff-shots.mjs` had a stale check for the word
  HEAT on the HUD, which has said WANTED since RB12: fixed).
- Performance: working out the pedestrians' days at load 117 ms to 168 ms (node, this box). Rivet's heaviest view
  635,717 triangles of 700,000 (was 623,759: two more staff and the customers); the roundabout from above 578,126
  (was 583,600). Software rendering here: relative numbers only. Not measured: frame time on a real GPU.
- Known: staff slow at each corner of their path (it was always so), so their real speed is about three quarters of
  the number in `tune.ts`. Customers ignore the staff and each other. No reaction yet from customers to a THEFT.
- Screenshots: `screenshots/rb22_5/`.

## RB22.4b: the source review's fixes (2026-12-16)

Blake passed on a review of the RB22 code. Every claim in it was checked against the code first: all were true.

- **No stealing through a shelf.** A thing on a shelf could be taken from the aisle behind it, because the sight
  check ignored the shelf the thing stands in. Now a reach may pass through that shelf only about as far as the thing
  sits back from its own face (plus 30 cm for reaching in at an angle). Tested on the city: 34 things from their own
  aisle (all can be taken), 22 from the far aisle (all refused, and the host refuses the grab too).
- **What's in a trolley gets the same check** as anything else, on the player's machine and on the host.
- **Every thing is drawn.** The renderer had room for 12 of each kind and silently skipped the rest (they could still
  be taken). A kind's mesh now grows when a view needs more; the grey stand-in boxes too. Checked in the browser:
  30 of one thing in view, 30 drawn.
- **The thing you aim at is the thing you're told about.** With hands or pockets full, aiming at a thing you can't
  carry used to offer the nearest thing you could. Now it says HANDS FULL about that thing and takes nothing. With
  nothing under the crosshair it is still the nearest thing you can carry.
- **A grab is checked again when it is awarded** (150 ms after it is asked for): still in sight, or no award. The
  extra metre of distance stays: it is there so a grab made on the run still lands.
- **Rarity now matches Blake's table.** Before: 72.2 / 23.4 / 4.1 / 0.1 / 0.2 % (epic rarer than legendary, because
  most departments had nothing epic). Fifteen new things so every shelf department has stock at each step up to
  epic: now 60.8 / 29.9 / 7.4 / 1.7 / 0.2 % over 150 matches (his table: 65 / 25 / 8 / 1.8 / 0.2).
- **The trophy cabinet is rolled each morning**, not a guaranteed $650: the SILVER spanner 50%, PLATINUM 30%, GOLDEN
  15%, DIAMOND-ENCRUSTED 5% (worth $334 on average over 150 openings). Lifting it sets off a PA announcement for
  everyone in the shop.
- **A loot kind is two bytes on the wire** (there are 203 kinds; one byte held 255). An item costs 22 bytes in a
  snapshot instead of 21.
- **A kind's outline and mesh are made the first time one is drawn**, not for every kind a shelf might roll.
- The rope and hose coils on Rivet's shelves are round.
- Tests: `rb:test` 122 (yard) and 179 (city), 0 failures (5 new in `ownership.test.ts`, 1 in `stockroll.test.ts`;
  `gear.test.ts` now stands on the thing's own side of its shelf). e2e 64/64 and, at 110 ms, 65/65. Rivet, loot and
  street pictures ALL OK.
- Performance: the roundabout from above is unchanged (583,600 of 700,000 triangles, 94 draws). Rivet's heaviest view
  623,759 (was 619k: the round coils). Software rendering here: relative numbers only. Load time and memory with the
  lazy loot meshes were not measured.
- Not done from the review: downloading models on demand (they are still fetched at load; only code-built stand-ins
  exist for the rolled kinds today, and those are now built lazily).
- Screenshots: `screenshots/rb22_4b/`.

## RB22.3b + RB22.2: Rivet's departments roll their stock; the warehouse is built and lived in (2026-12-14)

- **Twenty-five new things to steal** across Rivet's departments (plumbing, electrical, power tools, hand tools,
  fixings, paint, garden, rope and chain, the heavy floor stock, timber), each priced as what it is and scrapping
  into the five materials. Rarity follows from the price: a box of screws is common, a toolbox uncommon, an impact
  driver rare, a generator epic. THE GOLDEN CEREMONIAL SPANNER (legendary, $650) lies in a trophy cabinet behind
  the trade counter; THE GOLDEN PLUNGER can turn up on any shelf.
- **Slots:** 35 of Rivet's shelf spots are department SLOTS. Each rolls a rarity from Blake's table (low shop: 65 /
  25 / 8 / 1.8 / 0.2) when the match starts and again at each morning's restock, and gets a thing of that rarity
  from its own department. Measured over 150 simulated matches: 72% common, 23% uncommon, 4% rare, and a hidden
  legendary in about 1 opening in 19.
- **The building:** painted block walls with mortar lines and a darker dado, corrugated tin above, steel columns with
  hazard feet, girts, dented kick plates, conduit and two switchboards, three wall fans, paint chips over PAINT, a
  giant saw over the tools, posters, a pinboard. Orange frames and hazard-striped posts round the doorways.
- **The floor:** slabs with expansion joints, slabs of a different grey, mended patches, worn yellow lines, zebra
  crossings, the forklift's tyre marks, dark strips at the shelves' feet, a pale patch at the counter, mats, sawdust
  by the timber. The yard has its own: outdoor concrete, drains, oil, a puddle, weeds at the fence.
- **Overhead:** the tin roof's rusting underside, a duct down the hall with outlets and a branch, a cable tray, lit
  EXIT signs, floodlights over the yard.
- **Character:** EMPLOYEE OF THE MONTH (twelve months, one employee), a bell on the counter you can ring with E, a
  display toilet (DISPLAY ONLY. SERIOUSLY.), BIG HAMMER WEEK with a very big hammer hung over the way in, the
  staff coffee machine, QUESTIONABLE ITEMS in the bargain bin, the manager's office hung over the back of the hall
  with a shape at the window, DAYS SINCE LAST FORKLIFT INCIDENT: 0, and a PA announcement every 32 seconds.
- Tests: typecheck clean; `npm run rb:test` 117 (yard) + 174 (city) pass, 0 fail (5 new in `test/stockroll.test.ts`);
  `tests/rb-rivet-shots.mjs` ALL OK (24 views and its play check); `tests/rb-streets-shots.mjs` ALL OK;
  `tests/rb-e2e.mjs` 65/65 with `LATENCY=110`, and at normal speed 64/64 on five runs and ONE run where the
  two-player grab race gave the duck to the wrong player and the checks after it failed. It did not happen again
  and I have not found the cause; the grab race is worth watching.
- Performance (software renderer: relative only): inside Rivet 334k to 619k triangles, 64 to 92 draws (budget 700k,
  250). The roundabout from above is 583,600 (it was 583,040 before this stage).
- Not done yet: the NPC reactions (RB22.5), the forklift (RB22.6), the multiplayer pass and the clips (RB22.7).
- Screenshots: `screenshots/rb22_2/`.

## RB22.4: you take what you aim at; shelves stay empty until morning; no duplicates (2026-12-14)

Blake picked highlight C, rarity by KIND, a restock every MORNING, and a forklift that can go anywhere.
- **Aim:** E takes the thing under your crosshair (of those in reach and in sight); with nothing under it, the
  nearest thing in front of you. Nothing behind you, and nothing through a wall, a window or a shelf's back
  (`sightBlocked`, checked by the host too). The highlighted thing is the thing you get.
- **The loot card:** rarity (symbol, word, colour), "Worth about $", what it scraps into, and what E does (Take, one
  hand / both hands, POCKETS FULL, HANDS FULL, TROLLEY FULL).
- **Depletion:** a banked shop thing no longer reappears after 45 s. Its shelf is empty until the next morning,
  when every emptied shelf is filled (a toast says how many). Street things still turn up after 3 s.
- **Identity:** every individual thing has a serial; a stash record is of one particular thing.
- The highlight on the thing you aim at is thinner close up (it was swamping small things).
- Tests: typecheck clean; `npm run rb:test` 113 (yard) + 169 (city) pass, 0 fail (7 new in
  `test/ownership.test.ts`, run on both maps, including 220 random grabs, drops, throws, banks and sales with every
  thing in exactly one place after each); `tests/rb-e2e.mjs` 64/64 and 65/65 with `LATENCY=110`;
  `tests/rb-loot-shots.mjs` (new, 7 checks) ALL OK; `tests/rb-bass-shots.mjs` and `tests/rb-trolley-shots.mjs` ALL OK.
- Found and fixed: `tests/rb-trolley-shots.mjs` had been failing since RB19 (it looked at the mechanic's tool chest,
  which is a trolley too); the game was right, the script was wrong.
- Performance: no change to draws or triangles. One box test per thing in reach per frame on your own machine, one
  per grab on the host.
- Not done yet: WHICH thing a slot gets at restock (with Rivet's new loot list), the warehouse, the NPCs, the forklift.
- Screenshots: `screenshots/rb22_4/`.

## RB22.1 + RB22.3a: performance headroom, an audit, and loot rarity three ways (2026-12-14)

The first two stages of Blake's RB22 brief (Rivet Hardware, rarity, the forklift). The plan, the audit and his
questions are in `docs/rebuild/RB22-rivet-overhaul.md`.
- **Headroom:** the roundabout view was 698,874 of 700,000 triangles, and 190k of that was PEOPLE drawn in full
  detail from 46 m up. A bean more than 24 m away now wears a low-detail mesh on the same bones. That view is
  567,846 (583,040 with the rarity halo): 117k of room, no budget raised. `node tests/rb-cost.mjs` lists any
  view's cost mesh by mesh.
- **Rarity:** `sim/rarity.ts` (five rarities: colour, word, symbol), `LootKind.rarity` (from today's prices for now).
  Collectibles get a coloured line outside their black outline, a rim and (epic, legendary) a band of light: one
  shader variant, no new draws, hidden by walls, fading with distance, stronger on the thing you're aiming at.
  Three styles to compare with `?rare=A|B|C|0`; C is live until Blake picks.
- Fixed in passing: two street items (RUBBER CHICKEN, CANNED BEANS) had no price (NaN).
- Tests: typecheck clean; `npm run rb:test` 106 + 162 pass, 0 fail; `tests/rb-e2e.mjs` 64/64 and 65/65 with
  `LATENCY=110`; `tests/rb-streets-shots.mjs` ALL OK.
- Performance (software renderer: relative only): roundabout 698,874 to 583,040 triangles, 94 draws both; the ten
  street views 236k to 478k. Loot meshes cost half as much again (the halo's shell).
- Not done yet: aim-based pickup, the info card, depletion, the warehouse, the NPCs, the forklift.
- Screenshots: `screenshots/rb22_1/`.

## RB21: BASS & DISORDER refitted as a proper instrument shop (2026-12-13)

Blake, after seeing RB20, with two shopfront photos: it "feels like a nightclub"; he wants "a proper, cluttered
independent instrument shop" where you can spot a guitar in the window from the footpath. The look is replaced; the
rules (piano, amp, lights, playing) are RB20's. Everything is in `docs/rebuild/RB21-music-shop-refit.md`.
- **The front, from his photo:** brick with sash windows above; a dark signboard with fat red letters under a
  dentil cornice; a red strip of small print; a display window either side of a recessed door in dark red timber,
  with lettered stall risers; piano keys painted on the pavement; an A-board; a blade sign with a giant yellow
  guitar through it.
- **Real windows:** `ShopPlan.windows`. The wall stays solid but you see the stock through it. Each window has a
  raised display with instruments on stands, price cards and warm light.
- **Inside:** honey slatwall with hooks and staggered rows of guitars over little amps; a stool, scuffs and a lead;
  a timber counter with a glass pedal display, a till, and a half-restrung guitar behind it; a low two-sided rack
  and a second-hand table in the middle; thrones, kick pedals and stick buckets at the kits; DO NOT PUSH PIANO on a
  card on the piano itself.
- **Walls, floor, light:** plaster over timber skirting, a picture rail, gig flyers by the stairs; a boarded floor
  with daylight patches, a worn patch at the till; green enamel lamps on cords and warm panels under the mezzanine.
  Gone: the neon, the purple, the mirror ball, the stage truss, the giant pink guitar.
- The big amp moved to the far end of the guitar wall and faces the room.
- New: `?signs=0` hides every painted sign; `Kit.mark` / `procMarks` (lettering on a model without an outline).
- Tests: typecheck clean; `npm run rb:test` 106 (yard) + 162 (city) pass, 0 fail; `tests/rb-e2e.mjs` 64/64, and
  65/65 with `LATENCY=110`; `tests/rb-bass-shots.mjs` ALL OK day and night (13 play checks, one new: you can't
  walk in through a window); `tests/rb-streets-shots.mjs` ALL OK.
- Performance (software renderer: relative only): inside the shop 165k to 560k triangles, 39 to 69 draws; the
  heaviest view (over the rail, out through the front) 684k of 700k (it was 670k). The roundabout from above is
  698,874 of 700,000 (it was 696,162): the new front costs 2.7k there. That view has almost no room left.
- Limits: no visible glass (frames and a glint only); three bays a window where the photo has one, because the shop
  is 14 m wide; the brick is darker than the photo's.
- Screenshots: `screenshots/rb21/`.

## RB20: BASS & DISORDER, the music shop with a mezzanine (2026-12-13)

Blake, with four photos (`docs/rebuild/refs/music/`): "make the music shop around half the size of the mechanics shop,
and could you add an open upstairs mezzanine area, and put pianos and bigger instruments up there, on the ground
floor, is a standard music shop, make it look cool... full detailed." His answers: the mezzanine across the back
half; the grand piano leaves by being shoved off the edge; play the instruments, the amp stack stuns, the mirror
ball and neon; dark and neon, one bored rocker. Everything is in `docs/rebuild/RB20-music-shop.md`.
- **The shop:** 14 x 16 m (224 m2, half the mechanic's), 7 m high, on its old site. The front half is open to the
  roof: THE BIG AMP by the door, a wall of guitars on black slatwall, amp stacks, a lighting truss, a mirror ball,
  the stairs. Under the mezzanine: a glass counter of pedals, STRINGS AND THINGS, basses, keyboards, a wall of
  cymbals, two drum kits on rugs. On the mezzanine: THE BABY GRAND, three uprights, a harp, double basses,
  timpani, a marimba. Outside: a black front, the name in pink neon, a giant pink guitar taller than the roof.
- **The piano:** carry it to the gap in the rail and throw. Any heave or drag coming down faster than 5 m/s flattens
  whoever it lands on (players, staff, cops, pedestrians).
- **THE BIG AMP:** E, a whine, then everyone in front of it goes over (not you). It rests 14 s.
- **The lights:** E at the fuse box. Lights off = the staff see 40% as far, and the neon glows.
- **Instruments:** E plays a riff on the drums, keyboards, pianos, harp, timpani and marimba.
- Standing right at a thing you can use, E uses it; otherwise E takes the nearest loot as before.
- New: plan fields `spots` and `ground`, fixture kind `inst`, part layer `loft` (inside a shop above its ceiling
  line: drawn only with the shop's inside), action `spot`, outfit `rocker`, nine loot ids with stand-in models.
- Changed outside the music shop: a centrepiece upstairs has its joke board upstairs; nobody on a mezzanine is seen
  by staff on the shop floor.
- Tests: typecheck clean; `npm run rb:test` 106 (yard) + 161 (city) pass, 0 fail (6 new in `test/bass.test.ts`);
  `tests/rb-e2e.mjs` 64/64, and 65/65 with `LATENCY=110`; `tests/rb-bass-shots.mjs` ALL OK day and night (12 play
  checks); `tests/rb-streets-shots.mjs` ALL OK.
- Performance (software renderer: relative only): inside the shop 156k to 537k triangles, 38 to 72 draws; the
  heaviest view (over the rail, out through the door) 670k of 700k, 81 draws. The roundabout from above first went
  to 704,912 (over), because the mezzanine's contents were drawn with the roof; the new `loft` layer brought it to
  696,162 (it was 696k before).
- Limits: staff and cops don't climb stairs; the mirror ball doesn't turn; the amp's blast ignores furniture; a
  plan view with the roofs off still shows loot that is upstairs; the nine new loot models are stand-ins.
- Screenshots: `screenshots/rb20/`.

## RB19.2: alloy wheels are $40 (2026-12-13)

Blake's call: lower the wheel price. An ALLOY WHEEL (HOT) sells for $40, down from $70 (twelve of them made the
mechanic's the best money in the mid district). Nothing else changed. Next: BASS & DISORDER, the music shop, at its
current size, once his reference photos arrive.
- Tests: the loot, gear and mechanic's headless tests pass.

## RB19.1: proper shelving, a bigger RIVET HARDWARE, and Blake's calls on the mechanic's (2026-12-13)

Blake: "refine the hardware store and mechanics... I would prefer the hardware store to just take up the whole block
that it's already on, please implement more detail, clutter, please implement proper shelving, with tools and items on
them, I don't want just bland shelves and some random colours on them." And on the mechanic's: a quick buzzer then the
drop; a dropped car flattens anyone; the car sags when its fourth wheel goes; the mechanic chases you.
- **Proper shelving** (`render/stock.ts`). In the hardware store and the mechanic's a shelf is steel shelving now (a
  plinth, end panels, a spine, boards with price strips, a blue header) and every section is stocked with things you
  can name, chosen by its sign: hammers, saws, spanners, screwdrivers, pliers, tape measures, levels and mallets hung
  on pegboard; paint tins with colour swatches and big tubs on top; tilted bins of fixings; boxes of screws; boxed
  power tools and a row of display drills; cable reels; pipes stood on end and trays of elbows; coils of rope, hose
  and chain; watering cans, pots, buckets and seed; bags of cement and compost; ladders; timber trim; oil bottles and
  five-litre cans; filters. The stock leaves a gap round anything you can take. Dump bins with price cards, pallets
  of boxed stock, counters with a till, a bell and paperwork, and workbenches with a shelf underneath are real too.
- **RIVET HARDWARE takes the whole corner:** one building 22 x 38.6 m (a 540 m2 hall, 2.4 ordinary shops, and a
  288 m2 yard). Five straight aisles under numbered banners, a tool wall down one side, the paint wall and the
  offcuts down the other, the trade counter by the door, the island, the yard door in the back wall. Its corner by
  the roundabout is stepped back, because the pavement curves in there. Its own loot has stand-in models now.
- **BELL DELI and LAST STOP VIDEO moved.** He chose "across the avenue", but BALLS UP SPORTS is directly opposite, so
  they stand one block down the SAME avenue, across the ring street, built mirrored: the deli still has the corner
  and the giant tape still hangs over the avenue.
- **The mechanic's, his calls:** a buzzer sounds for 0.45 s before a car starts down; a dropped car flattens cops
  and pedestrians as well as players and staff; take the last wheel off a car on the floor and it drops onto its
  brake discs with a clang; the mechanic comes after a thief himself (and the police are still called).
- **The mechanic's, more of everything:** the parts shelves are stocked (oils, plugs, filters, bins); the bench has a
  grinder, an open toolbox, spanners laid out, a socket rail, half a gearbox, a rag, a radio and a mug; real tools
  on the pegboard; on the floor a trolley jack, axle stands, a creeper board and a drain pan; in the corners a
  compressor, a stack of bumpers and exhausts leaning on the wall; on the walls a tyre chart, number plates, fan
  belts on hooks, a tractor calendar, a first-aid box, a clock and warning signs.
- New: `render/stock.ts`, part shape `hex` (a six-sided cylinder), fixture kind `prop`, plan field `handChases`,
  event `sag`, `HOIST.warn` / `sag`. Changed: `RIVET` (`sim/shops4.ts`), `RIVET_AT.rect`, `BENCH`, the emitter hides a
  shed's shelves, racks, bins, benches and counters (the dressing draws them).
- Tests: 261 headless pass (106 yard + 155 city; 1 new). e2e 64/64 and 65/65 at 110 ms. The RIVET, mechanic's,
  deli-and-video and street picture checks pass.
- **Cost:** RIVET's inside is 76k triangles (it was about 20k). Its heaviest views are 648k to 666k and the street
  view past it toward the roundabout is 695k, against a 700k budget: inside the budget but with little room left.
  The mechanic's heaviest is 645k, and the high view over the roundabout is 696k (it was 658k: the bigger
  building's roof and trusses). Draws are 50 to 94 (budget 250). Software rendering: relative only.
- **Known:** the street views round RIVET are close to the triangle budget (most of that view is pedestrians at 6k
  each); the old `screenshots/rb18/rivet-*` pictures were removed as out of date.

## RB19: BOLT FROM THE BLUE is the mechanic's (2026-12-11)

Blake sent three garage photos (`docs/rebuild/refs/mechanic/`): "full detail full thought into this... clutter, cool
cars on hoists, tool boxes, grime". His answers, the whole design and every rule: `docs/rebuild/RB19-mechanic.md`.
- **BOLT FROM THE BLUE rebuilt as a parts shop with a three-bay garage:** 28 x 16 m (twice an ordinary shop) under a
  tin roof on trusses. Navy and yellow outside, a giant lightning bolt over the pavement, three roller doors you
  walk in through. Indoors: blue two-post hoists, a red car and a navy car up in the air and a black one on the
  floor a wheel short, the long bench under a pegboard and a wall of bins, a tyre rack, tyre stacks, oil drums, tool
  chests, hose reels, a bonnet on chains, oil stains, and THE ENGINE on a pallet under its crane.
- **Every hoist has a big red button.** E drops its car in half a second; press again and it climbs back. Under it
  when it lands = flattened and spat out sideways: you, a rival, or the mechanic who works under the red car.
- **Wheels come off the cars** (twelve ALLOY WHEELS), but only once the car is down: up in the air they are out of
  reach. A car on the floor is solid.
- **The big roller tool chest can be pushed out** (R, like a trolley) with two RATTLE GUNS and a toolbox on its lid.
- **Loot:** 40 things, eleven of them new. The engine is the prize (a drag).
- **Staff:** the keeper at the parts counter and the mechanic. Mid district: seen stealing, they call the police.
- Models built in code until the asset chat makes them: the cars, the hoist carriages, the chest and ten loot items.
- New: `sim/shops5.ts`, `render/proc.ts`, `boltDress` in `render/dress.ts`, `View.drawHoists`, a `hoists` message,
  action `hoist`, `test/bolt.test.ts`, `tests/rb-bolt-shots.mjs`.
- Changed on the way: a long shop starts at its block's corner and is measured from its near door (so the mid
  district stays nearer home than the high one); two older tests no longer depend on which pedestrian is where.
- Tests: 260 headless pass (106 yard + 154 city; 5 new). The garage walk-through passes by day and night.
  e2e 64/64 and 65/65 at 110 ms. (The e2e's shop robbery had a race in it: it took a screenshot between pocketing a
  watch and leaving, and the guard, at 7.6 m/s, sometimes got there first. The picture is now taken before the
  watch is. The game is unchanged.)
- **Cost:** the garage's heaviest view is 649k triangles and 84 draws (budgets 700k and 250): the whole workshop
  seen from its back corner, with the street beyond. Most views are 160k to 330k. Software rendering: relative only.
- **Known:** no forecourt (no land in front); staff, cops and pedestrians walk through a lowered car; a hoist does
  not lift a player standing on it.

## RB18.1: RIVET HARDWARE is a real shop, with its lumber yard (2026-12-11)

Blake sent five reference photos (`docs/rebuild/refs/hardware/`): "This is how a hardware store is supposed to look
like... with the lumber yard." His answers: a big warehouse and yard; planks, posts and cement are loot; a forklift
driving about as a hazard; a keeper inside AND a yard worker.
- **The first shop that isn't one box.** RIVET HARDWARE is an L round the back of BELL DELI and LAST STOP VIDEO:
  **the bay** (the roller-door front on the avenue he approved: stepped parapet, orange sign, the giant spanner),
  **the hall** behind its two neighbours (a 6 m shed on bare steel trusses with skylights and strip lights, a bare
  concrete floor, long rows of tall shelving under blue aisle signs, a paint wall, an orange island, the trade
  counter) and **the lumber yard** on the ring street (gravel, chain-link, a gantry sign over the truck gate, tall
  racks with orange and blue uprights under tin roofs, banded packs in pine, hardwood and treated green, round
  posts, a pallet of cement, a saw bench). 326 m2 indoors (an ordinary shop is 224) and a 209 m2 yard.
- **Three ways in and out:** the roller door on the avenue, a trade door on the ring street, the yard gate on the
  ring street; a roller door joins the hall and the yard.
- **THE FORKLIFT** trundles round a painted lane in the yard. In its way = knocked flat (the car's splat and fart).
  Its place comes from the match clock, like the traffic: nothing is sent.
- **Two keepers, a half each:** the trade counter's keeper watches and chases indoors; the yard hand (hi-vis, an
  orange hard hat) watches and chases in the yard. Neither crosses the line between them.
- **Loot:** 28 things. New: SUSPICIOUSLY BENDY PLANK, ROUND FENCE POST, BAG OF QUICK-ISH CEMENT, SLIGHTLY USED
  PALLET, TIN OF BEIGE-ISH PAINT and the centrepiece, THE MIXER ("MIX IT TILL YOU MAKE IT"). Yard loot is heavy,
  cheap and mostly wood. No models yet: grey boxes (`tools/loot-wanted.json`, and a note in the asset handoff).
- **It took the place of four ordinary buildings.** The deli and the video shop are untouched.
- **Under the bonnet:** a plan can now have `cuts` (pieces of its rectangle that aren't its own), `yards` (open to
  the sky, fenced), `shed` (a tall hall, no flats above), `paint`, a `hand` (the yard's keeper), and the fixture kinds
  `fence`, `lumber` and `pack`. `perimeter()` and `floorRects()` in `sim/shops.ts` work out the outline; the layout
  checks, the staff's eyes and the turn tests all follow it. Item ids, what you hold and the item count are now TWO
  bytes on the wire (the city has 241 things; one byte stopped at 255).
- **Fixed on the way:** the new street layout showed a car could clip a pedestrian while swinging round a corner or
  pulling away with someone at its flank. Cars now also look at where they'll be in under half a second, and at
  anyone right beside them.
- New: `sim/shops4.ts` (`RIVET`, `FORKLIFT`, `forkliftAt`), `RIVET_AT` in `sim/city.ts`, `dressShed` in
  `render/dress.ts`, `View.drawForklift`, outfit `hivis`, `test/rivet.test.ts`, `tests/rb-rivet-shots.mjs`.
- Tests: 255 headless pass (106 yard + 149 city; 5 new). e2e 64/64 and 65/65 at 110 ms. The RIVET walk-through
  (in at each door, out of each, the walls and fence solid, the forklift knocks you down), the street and the
  three-shop picture checks pass.
- **Cost:** RIVET's heaviest view is 578k triangles and 67 draws (budgets 700k and 250). The high view over the
  roundabout is unchanged at 658k and 89. The test machine renders in software, so these are relative.
- **Known:** the buildings behind the yard show it blank walls; the yard is dim at night (one lamp); cops and
  pedestrians don't know about the forklift (it only hits players); the loot has no models; the hall's upper walls
  are bare. The other eighteen shops are unchanged.

## RB18: wider footpaths, cars that brake, the new look across the city, a design for every shop (2026-12-09)

Blake's words and answers: `docs/rebuild/RB18-shop-designs.md` (the shops) and below.
- **Footpaths a metre wider each side** (4 m), by standing the buildings back, as he chose: avenues are 16 m wall to
  wall, ring streets 14 m; the roads are unchanged. The roundabout's own outer pavement stays 2 m (the corner shops
  beside it have no room to give).
- **Cars always stop for pedestrians.** A car eases to a stop for a pedestrian on the road ahead (or one about to
  step out) and for a stopped car in front, then pulls away. Players are NOT braked for (his call): you still get
  splatted. A car that has stopped hurts nobody.
- **Pedestrians never stop on a road:** nobody starts, ends or pauses an errand on the tarmac.
- **The new look on every ordinary building**, with many designs so neighbours don't match: six rooflines (cornice
  with brick teeth, stepped parapet, battlements, stepped gable, dark mansard, plain coping), four fronts (plain,
  piers, projecting bays, a base storey of its own colour) and a handful of extras (fire escapes, lintels, roof
  gardens, rooftop billboards, stair heads, stoops with railings, balconies, a few bricks picked out, signs painted
  on side walls). Works and garages get roller doors, loading aprons and saw-tooth roofs. Walls are plain flat
  colour with the heavy outline.
- **A written design for each of the nineteen shops**, for his approval before any are built: each with an extra bit
  that belongs to its trade (the hardware store's lumber yard, the mechanic's garage on the side, a scrapyard, a
  caged pitch, a drying yard, a vault, a roof terrace...).
- New: `sim/facade.ts` (`facade`, `DESIGNS`), `Traffic` and `BRAKE` in `sim/cars.ts`, a `cars` message;
  `tests/rb-streets-shots.mjs`. Changed: `CITY.avenue` 8, `STREET` 14 in `sim/city.ts`; walk lines in `walks.ts`.
- Tests: 245 headless pass (106 yard + 139 city; 2 new). Footpaths and brakes: e2e 64/64 and 65/65 at 110 ms. After the
  building designs: e2e 64/64 and 65/65 again; the street and three-shop picture checks pass.
- **Cost:** the building designs add triangles, not draws. Two savings paid for them: window panes, doors and shop
  glass are drawn as two flat faces instead of a box (4 triangles, not 12: thousands of them), and round things are
  slightly chunkier. The high view over the roundabout is 657k triangles and 89 draws (budgets 700k and 250); street
  views are 254k to 551k. The test box renders in software: relative only.

## RB17: Blake's third play: a darker city, live pedestrians, patrolling cops, the benchmark block (2026-12-09)

His words and the art-direction brief: `docs/rebuild/RB17-art-direction.md`.
- **The flickering shop floors are fixed:** a shop's floor sat at exactly the height of the yard strip under it.
- **No white or yellow buildings.** Every building picks its own dark, rich colour (oxblood and russet brick, petrol
  tin, charcoal concrete, plum, teal, navy, bottle green; the posh end in charcoal, navy and aubergine with gold).
  The landmarks, the police station and the pale shops are repainted.
- **No blank tall walls:** a wall against a lower neighbour has its windows above the neighbour's roof, and ivy.
- **Every cop patrols** his own changing round by the pavements and crossings, stopping to look about. Nobody stands
  outside the station.
- **Pedestrians have days of their own:** 84 of them, each with their own errands, pace and side of the pavement;
  they stop to stand about, look in windows, pop into shops, cross at the corners and cut through alleys; twelve
  pairs walk together and stop to chat.
- **The benchmark block** in the new art direction, for his verdict before it's spread: BELL DELI, LAST STOP VIDEO
  (the giant VHS tape) and RIVET HARDWARE (the giant spanner, a bay you can step into), outsides only, on the south
  avenue by the first ring street. A new HEAVY outline (`Part.bold`) on silhouettes, roof edges, awnings and signs,
  city-wide on building bodies.
- New: `rebuild/src/sim/walks.ts` (the pavements' map), `sim/bench.ts`, `Part.hue` and `Part.bold`, `Doing` and
  `crowdDays` in `crowd.ts`; `tests/rb-crowd-shots.mjs`, `tests/rb-bench-shots.mjs`; hook `__rb.walkers`.
- Tests: 243 headless pass (106 yard + 137 city). Stages A and B: the two-browser e2e 64/64 and 65/65 at 110 ms; the
  browser cop, pedestrian and benchmark-block checks pass. After stage C: e2e 64/64 and 65/65 again.
- **Cost:** the benchmark block changes its seven views by about 3% in triangles either way and by -4 to +1 draws
  against the plain building; the heaviest is 535k triangles and 51 draws (budgets 700k and 250). The heavy outline
  adds no triangles. Pedestrians' days take 0.1 s to work out at load and 0.24 microseconds to read. The test box
  renders in software: relative only.

## RB16: police cars, riot cops and tasers (2026-12-09)

Blake's picks: cars "always patrolling"; a car "drives to you, cops jump out"; two of them, "a bit faster than you";
nothing stops one; "flashing lights and a siren"; tasers for "only 3 star cops, make them look like they are in riot
gear", short range and dodgeable; riot cops take two punches and carry a shield. Read `docs/rebuild/RB16-cop-cars.md`.
- **Two police cars patrol** the ring streets at the traffic's pace. A moving one knocks you flying like any car.
- **A call:** at two stars the nearest car is called to you; at three, both. At one star a car only comes if it sees
  you in the road ahead. It dashes BY ROAD at 12.5 m/s (your sprint is 10.8) with lights and siren, pulls up about
  11 m off, and its crew of two get out and chase on foot. When they're back in, it returns to its beat.
- **Riot cops** are the cops sent after someone with three stars: a helmet and visor, shoulder pads, a clear shield
  on one arm. The helmet soaks up one punch; the shield turns a thrown thing from the front; a peel still works.
- **The taser:** from 2.2 to 8 m he aims for a second (a crackling line everyone can see), then fires. A wall between
  you, a dodge or a belly slide at the end of the aim, and he misses. A hit puts you flat for 2 s and spills your loot.
- **New for all cops:** a thrown hand-sized or heavier thing floors an ordinary cop.
- New: `rebuild/src/sim/squad.ts` (`Squad`, `Roads`, `CarMode`); `SQUAD`, `TASER`, `RIOT` in `tune.ts`; police beats
  in `cars.ts`; `CopMode.Aim` and `Ride`; events `pcar`, `zap`, cop `aim` and `clang`; a `pcars` message; outfit
  `riot`; `View.drawPolice`, `View.drawBeams`; `rebuild/test/squad.test.ts`; `tests/rb-squad-shots.mjs`.
- Tests: 242 headless pass (106 yard + 136 city; 8 new). The browser police-car check passes (8 checks);
  the two-browser e2e 64/64, and 65/65 at 110 ms.
- **Cost:** a police car in view is one draw and about 1,000 triangles; a riot cop is a bean like any other. A car
  off its beat sends about 0.5 KB/s (an estimate, not measured). The test box renders in software: numbers are relative.

## RB15 (trolley tweaks): solid, and slides tip it (2026-12-09)

Blake's calls: "Make it solid", "Yes, slides tip it", "Keep $300, one a day".
- **A trolley is solid** to everyone but the one pushing it: you're eased out of it, never into a wall. You can jump
  one. The host and your own machine both do it (`stepPlayer(..., solids)`), so it's predicted.
- **A fast belly slide tips it** like a punch (5 m/s or more, `TROLLEY.slideSpeed`).
- Cops, shop staff and pedestrians still walk through a trolley.
- Tests: 234 headless pass (106 yard + 128 city; 1 new); the browser trolley check passes; the two-browser e2e
  64/64, and 65/65 at 110 ms.
- **Cost:** none measured: one distance check a trolley a step, only once one has been bought.

## RB15 (stage 3): the shopping trolley (2026-12-09)

Blake's picks: "You push it, it's a thing in the world"; it holds "one heavy thing and three hand-sized"; a punch
tips it over, anyone can wheel it away, it's useless on stairs and grass, cars send it flying.
- **RITA sells it** (key 8 on her card, $300, one a day). It's wheeled out with your hands on it.
- **R** is the trolley's key: let go, take the handle, or (hands full, by a parked one) put what you hold in it.
  While you push, **E** on loot puts it straight in the basket. Small things still go in your pockets.
- **It holds one heavy thing and three hand-sized.** They stay in it when you let go; anyone can lift them out.
  Banking at your fort banks the load of the trolley you're pushing.
- **Its weaknesses:** a punch tips it (the load spills, you stagger, it lies there 4 s); anyone can wheel it off;
  40% speed on the roundabout's grass and you lose your grip on stairs; a car knocks it down the road.
- Pushing is 85% speed with no jumping, sliding, dodging or punching. Knocked down or nicked, you let go.
- New: `TROLLEY` and `PUSHING` in `sim/gear.ts`; `Sim.trolleys`, `trolleySpot`, action `push`, events `stow` and
  `tip`; a `trolleys` message; `View.drawTrolleys` (one draw for all of them); `rebuild/test/trolley.test.ts`;
  `tests/rb-trolley-shots.mjs`.
- Tests: 233 headless pass (106 yard + 127 city; 8 new); the browser trolley check passes (15 checks).
  The two-browser e2e: 64/64, and 65/65 at 110 ms.
- **Cost:** one more draw when a trolley is in view, about 1,400 triangles each. A moving, full trolley
  sends about 2 KB/s more (an estimate, not measured). The test box renders in software: numbers are relative.

## RB15 (tweaks): Blake's four calls on the stalls (2026-12-09)

His picks: "Pedestrians slip on peels and marbles", "Show gear on your character", "Being nicked costs you your
gear", "Announce the dealer's sales too".
- **Pedestrians slip** on a peel or the marbles like anyone else (a peel is used up). If it's seen, it's reported as
  hitting a pedestrian.
- **Gear shows on your character,** for everyone to see: a green backpack or a sack on your back, a lifting belt, pink
  running shoes, spring boots on coils, knee pads, blue roller skates. Nothing on the chest. Still one mesh a person.
- **Nicked: the police take your gear.** It goes on the CONFISCATED shelf as a BAG OF CONFISCATED GEAR. Whoever
  picks the bag up (you, after you're out, or a rival) puts the gear on; it replaces what they had of each sort.
- **Everyone is told** when somebody buys a weapon from the man in the coat.
- Tests: 225 headless pass (106 yard + 119 city; 2 new); the browser shop and police checks pass; the two-browser
  e2e 64/64 and 65/65 at 110 ms.
- **Cost:** gear adds 100 to 700 triangles to the one wearing it. Each combination of gear is its own mesh, built
  the first time somebody wears it.

## RB15 (stage 2): DIRTY TRICKS (2026-12-09)

Blake's picks: a separate, shady stall down a back alley (a low-district one near the roundabout), always open, run
by a shifty man in a long coat; a weapon "goes in your hands"; "one each, very cheap"; they work on the police; your
own peels and marbles can get you "after a second".
- **The dealer** stands in the low alley nearest the middle (flat cap, shades, moustache, long coat), with a few
  crates, an open suitcase and a dim green DIRTY TRICKS board. Press E at him for his card; 1 to 4 buys.
- **A weapon is a thing in your HANDS**, like loot: they must be empty to buy one, it can be dropped, thrown,
  grabbed and knocked out of your hands, and it is gone once used. It can't be banked or sold.
  - BANANA PEEL $10: throw it or drop it (G). A second after it stops it's a trap: whoever steps on it goes over
    for 1.2 s and spills what they carry. One victim.
  - BAG OF MARBLES $15: where it lands is a 1.5 m patch for 15 s. Everyone who RUNS over it goes over; walk and
    you're fine.
  - LOADED RUBBER CHICKEN $15: CLICK swings it once. It reaches 1.6 times as far as a fist and floors whoever is
    nearest in front: a player, a cop, a keeper on a chase, a pedestrian.
  - AIR HORN $15: CLICK for one blast. Players within 7 m stagger and drop what they hold; pedestrians within 12 m
    take fright; a cop within 7 m can't grab for 2.5 s, and every cop knows where it came from.
- **On the police:** a cop goes over on a peel or the marbles and is floored by the chicken; the one who did it
  gets the heat of punching a cop (+2); the horn near a cop is +1.
- Six of each a day, restocked at dawn. What's bought down the alley isn't announced to the others.
- Tests: 223 headless pass (106 yard + 117 city; 7 new in `rebuild/test/tricks.test.ts`); the browser shop check
  passes (14 of 14); the two-browser e2e 64/64 and 65/65 at 110 ms.
- **Cost:** one more person and a handful of boxes in one alley; the weapons are loot boxes until they're modelled.
- Not yet: pedestrians don't slip on peels or marbles; a peel isn't predicted on your own machine (you go over a
  twentieth of a second late, as with a car); the weapons have no models (4 more ids in `loot-wanted.json`).

## RB15 (stage 1): the BUY stall: RITA'S GEAR (2026-12-09)

Blake's picks: E opens a shop card; carrying gear and movement gear; kept for the match; dear; one carrying item and
one movement item at a time; limited stock restocked each morning; a cheery outdoors type who can't be robbed.
Weapons go to their own shady stall, DIRTY TRICKS (stage 2); the shopping trolley is stage 3.
- **The BUY stall works.** Stand at it and press E: a card lists what RITA sells. Press 1 to 7 to buy.
- **Carrying:** BACKPACK $180 (six pockets, not four); SWAG SACK $150 (a second hand-sized thing over your shoulder,
  8% slower with it full); LIFTING BELT $260 (a heavy load slows you half as much; sprint with a heave).
- **Movement:** RUNNING SHOES $200 (a sprint lasts about 13 s, not 8); SPRING BOOTS $280 (a 2.2 m jump, not 1.2 m);
  KNEE PADS $160 (a faster, longer belly slide that bowls people over from further off); ROLLER SKATES $240 (22%
  quicker on tarmac and paving, 28% slower on the roundabout's grass, and you roll on when you stop pushing).
- **Rules:** two of each a day, restocked at dawn; buying another of the same sort REPLACES the one you have (no
  refund); everyone is told who bought what.
- What the movement gear does is run by the host AND by your own machine (`stepPlayer(..., gear)`), so it is
  predicted like the rest of your movement.
- Tests: 216 headless pass (106 yard + 110 city; 5 new in `rebuild/test/gear.test.ts`, each item's effect measured
  with the real movement); in the browser (`node tests/rb-shop-shots.mjs`): the card, a purchase, six pockets on the
  HUD, a 2.2 m jump; the two-browser e2e 64/64 and 65/65 at 110 ms.
- **Cost:** one more person (RITA) and a 2D card. Nothing else is drawn.
- Not yet: the gear isn't shown on your bean (no backpack on your back, no skates on your feet).

## RB14: Blake's calls on the police; the roundabout view back under budget (2026-12-09)

Blake: "Yes have a badge on their chest... if a cop just sees you dragging loot it shouldn't trigger cops, but yeah
if the shop keeper calls the cops, or your heat is too high. Can we call passers-by pedestrians from now on."
- **A badge on the chest** for the police (a gold shield, left side), as well as the one on the cap. This is his
  exception to the no-chest-plates rule, for the police only.
- **A cop who only sees you with loot does nothing.** That trigger is removed. Cops come when a shop calls it in,
  when a crime is seen (hitting a pedestrian, robbing a rival in front of a cop, punching a cop), or your heat is up.
- **"Pedestrians"** is the word from now on (the on-screen text says so; the code still says `Crowd` and `walkers`).
- **The view over the roundabout (the title screen): 627 thousand triangles and 81 draws** (was 858 thousand and
  153; the budget is 700 thousand). Two causes, both fixed:
  - from a high camera every shop's stock in the city was being drawn under its roof: 223 thousand triangles of
    loot nobody could see. Now only with the roofs off (plan pictures);
  - the new faces were about 3,500 triangles each, not the 1,300 I reported: their small parts were made of
    full-detail balls. Now low-detail ones: a person is about 5,900 triangles.
- New test hook `__rb.meshes()`: everything being drawn, biggest first.
- Tests: 211 headless pass (106 yard + 105 city); the browser police check passes; the two-browser e2e 64/64 and
  65/65 at 110 ms.

## RB13: friendlier faces with expressions; RB12 stage 4: more ways to be wanted, the wanted board (2026-12-09)

Blake: "finish stage 4. Can you make the pedestrians a little less creepy, adjust their faces a bit and... add some
expressions to their face, say when they get hit, their face turns frightened, or angry." His picks: big friendly
cartoon eyes; everyone but the players; all four reactions.
- **New faces** (passers-by, shop staff, guards, cops, the chief): big white eyes with a pupil and a glint,
  eyebrows, a curved smile, rosy cheeks, a blink. Players keep the mask and grin.
- **Expressions:** calm (a smile), scared (wide eyes, raised brows, a gasp), angry (lowered brows, a frown), dizzy
  (squinting, when knocked flat). The brows, eyes and mouth are on bones of their own, so it is still one mesh and
  one draw a person.
- **Passers-by react:** one who is hit looks shocked on the floor and glares at the world for 5 s once up. Others
  within 9 m of a knock-down or a car splat take fright and hurry off along the pavement at twice the speed for 4 s.
- **Cops and staff** look angry while they're after someone, and dizzy when punched.
- **Stage 4, the other ways to be wanted:**
  - hit a passer-by where another passer-by (within 14 m, in sight) or a cop can see: heat +1;
  - a cop sees shop goods in your HANDS (pockets are hidden; inside the shop it's the keeper's business): heat +1;
  - knock the loot out of a rival in front of a cop: heat +1.
  Each at most once every 4 s for the same player. You're told what was seen and by whom.
- **The MOST WANTED board** in the station's reception shows who is wanted right now, with their stars.
- Still one mesh a person; every machine agrees where a frightened passer-by is (the host says who and when).
- Tests: 211 headless pass (106 yard + 105 city; 3 new); the browser police check passes; pictures of the faces:
  `node tests/rb-face-shots.mjs <dir>`.
- **Cost (software renderer, relative):** a person's face adds about 1,300 triangles (no outline shell on the small
  parts). The two-browser e2e passes 64/64 and 65/65 at 110 ms (run after the uniforms below).
- **Police uniforms** (Blake: "make the cops look like a real cop, with a badge and a police hat"): a peaked cap with a
  chequered band and a gold badge on the front of it, a navy uniform, a duty belt; the chief has gold braid and a
  moustache. The badge is on the HAT, not the chest: the content rule says nothing flat on a character's chest.

## RB12 (stage 3): the stairs and the chief's office (2026-12-09)

Blake: "A chief's office upstairs overlooking outside." His pick: real stairs you walk up.
- **Stairs:** twelve steps up the left wall of the booking hall to a floor over reception. The first walkable upper
  floor in the new game.
- **The chief's office:** the front corner, glass on two sides over Binbag Avenue. The chief is asleep at his desk
  (gold cap, Zzz). His cabinet, TROPHIES (ALL MINE), holds two WORLD'S BEST CHIEF trophies; GOLDEN HANDCUFFS are on
  his desk. All can be stolen.
- **The detectives' room:** two desks, COLD CASES shelving, a case board with string, a box of evidence.
- The upstairs windows are open frames you can see through from both sides (the game has no see-through material
  yet); you can't walk or fall through them.
- **Police and upstairs:** cops don't climb stairs and can't see or grab you up there, but your heat never cools
  while you are inside the station, so it isn't a hiding place.
- How it's made: a plan's fixtures can have a height (`y`), a kind `step`, and be `unseen` (solid, not drawn); a
  plan can have `upper` (the rooms and the stairwell), which `render/dress.ts` `dressUpper` roofs over.
- Tests: 208 headless pass (106 yard + 102 city), one of them walking up the stairs with the real movement, into
  the glass and into the chief's office; the browser police check passes (11 of 11); the two-browser e2e 64/64 and
  65/65 at 110 ms.
- **Cost (software renderer, relative):** in front of the station 383 thousand triangles (was 344), 50 draws; on
  the stairs 465 thousand; in the chief's office looking out 446 thousand, 59 draws.

## RB12 (stage 2b): pick the cell's lock (2026-12-09)

Blake: "go to jail for 20 seconds of the round, with a lock picking game, refer back to the old Box Fort Banditz."
- **The old game's lock-picking, copied:** in the cell press E. A lock of 4 to 6 pins, different every time: find
  the STUCK pin (A / D or the mouse), press SPACE or click while its top is in the green. A slip drops a pin and
  makes noise; three slips bring the guard (4 s locked out); the tension gives out after 12 to 17 s. S or ESC steps
  away.
- **Open it and you're out the back door, still wanted (one star).** Or wait out the 20 s and leave by the front,
  clean.
- The host runs the same lock on the same seed and checks every press at the time you made it, so a slow connection
  can't cheat it or be cheated.
- Tests: 207 headless pass (106 yard + 101 city); in the browser a whole break-out (nicked, E, every pin, out the
  back, still wanted); the two-browser e2e 64/64 and 65/65 at 110 ms.
- Cost: nothing new is drawn in the world; the lock is a 2D screen.

## RB12 (stage 2a): the cops and the cell (2026-12-09)

Blake's picks: foot cops with wanted stars 1 to 3; caught = your loot goes to the evidence room and 20 s in the cell.
- **Wanted stars:** heat 1 = one star, 3 = two, 5 = three. One cop is sent per star. The HUD shows WANTED and stars.
- **Eight police:** four walk beats round the mid ring, four wait outside the station. They ignore you until
  you're wanted.
- **The chase:** they jog to where you were last seen; one who sees you runs at you (faster than your walk, slower
  than your sprint). In reach he shouts FREEZE and winds up for half a second: be out of reach or mid-dodge (Q)
  when it lands and he misses.
- **Losing them:** they must see you. Out of sight, they search where they last saw you for 6 s and give up. Unseen
  for 6 s, your heat cools by one every 5 s.
- **Punch a cop:** he sits down for 3 s, and your heat goes up by 2.
- **Nicked:** everything you carry goes on the CONFISCATED shelf in the evidence room (anyone can take it; the
  evidence guard reacts), your heat is wiped, and you are in the holding cell for 20 s. Then you're put outside the
  front doors.
- They find their way on a half-metre grid of the whole city (built in 40 ms; the slowest route took 4 ms).
- NOT yet: the lock-picking break-out (stage 2b), stairs and the chief's office (3), the other heat sources and the
  wanted board (4). Cops don't trip on peels or get hit by cars yet.
- Tests: 206 headless pass (106 yard + 100 city; 8 new in `rebuild/test/cops.test.ts`); in the browser
  (`node tests/rb-cop-shots.mjs`): wanted, two cops sent, nicked, the cell, released; the two-browser e2e 64/64 and
  65/65 at 110 ms.
- **Cost (software renderer, relative):** with two cops in view outside the station 317 thousand triangles, 45
  draws. Cops further than 95 m aren't drawn. Network: their positions are sent 20 times a second when they move
  (about 2 KB/s by my sums; NOT measured, because the e2e runs on the yard, which has no police).

## RB12 (stage 1): the police station (2026-12-08)

Blake: "work on the cops and jail. Refer back to the old police station for the design on the outside. Refine the
inside a lot more. Make sure there is a holding cell. A chief's office upstairs overlooking outside. An evidence room.
And a reception as well. A police coffee break lounge too." His answers and the four stages:
`docs/rebuild/RB12-cops-and-jail.md`.
- **TRASHINGTON POLICE** stands in the mid ring on Binbag Avenue, north of the roundabout, facing the avenue.
- **Outside, from the old game:** pale walls, blue trim and name board, ground-floor glass, a blue canopy and lamps,
  the corner glass of the chief's office upstairs.
- **Inside (24 x 22 m):** reception with the desk sergeant and the wanted board; the booking hall; a barred holding
  cell you can see into; the coffee lounge (doughnuts, and THE EMERGENCY DOUGHNUT to steal); the evidence room
  (silly exhibits, an empty CONFISCATED shelf, a guard). Steal from it and the alarm goes, as in a high-end shop.
- NOT yet: cops on the street, being caught, the cell holding anyone, lock-picking (stage 2); the stairs and the
  chief's office (stage 3).
- Tests: 198 headless pass (106 yard + 92 city), including the layout checks on the station's plan.
- **Cost (software renderer, relative):** in front of the station 344 thousand triangles, 45 draws; inside 177 to
  478 thousand (the cell's bars seen close up are the dearest).

## RB11: four more shops (sixteen open) (2026-12-08)

Blake, away from home: "maybe at this stage you could design some more shops... Maybe a bowling alley, a cool arcadey
designed one. Tattoo parlour that is in the medium district. Maybe a sports store, and go for a fancy bags store."
His answers: four this round, spread over all three rings; no police station yet.
- **BOWL MOVEMENT** (mid, 24 x 22 m, north-east on Stain Way): an arcade at the front (lit cabinets), six lanes you
  can walk and belly slide down, ball returns, neon, scoreboards, THE GUTTER BAR and a prize counter. Loot: pins at
  the lane ends, balls, rental shoes, prize tickets, a claw-machine teddy, an arcade cabinet. Centrepiece: THE GOLDEN
  PIN, at the far end of the lanes.
- **INKOMPETENT TATTOOS** (mid, 12 x 16 m, south-west on Trolley Road): bookings, two booths behind waist-high
  screens, a back room, three doors. Centrepiece: THE CHAIR OF REGRET ("NO REFUNDS. NO SPELL CHECK.").
- **BALLS UP SPORTS** (low, 16 x 16 m, south-east by the roundabout on Binbag Avenue): a lap round four display
  stands, a strip of fake grass, a back room. Centrepiece: THE PARTICIPATION TROPHY ("EVERYONE'S A WINNER").
- **HANDBAGS AT DAWN** (high, 18 x 18 m, north-west on Little Italy): a red-carpet runway to THE OVERNIGHT BAG
  (SLEEPS FOUR), wall cases, a guard, an alarmed stockroom.
- Each is a measured plan first (`rebuild/src/sim/shops3.ts`; drawings and tables:
  `docs/rebuild/shops/RB11-four-more.md`): no problems from the layout checks; every centrepiece walks out by a door.
- **33 new loot ids with no models yet** (`rebuild/tools/loot-wanted.json`): they are boxes of the right size until
  the asset chat models them (noted in `docs/rebuild/asset-handoff.md`).
- New for plans: `decor` (painted floors, neon, wall art: drawn, never solid) and the fixture kind `cabinet`.
  A shop can now face east or west (`Plot.faceX`): two of the four do.
- **The two new mid shops are nearer home than the old four** (about 105 m, against 124 to 142 m). Fairness holds:
  every fort's trips still total within the test's 6%.
- Tests: 193 headless pass (106 yard + 87 city); the city play check passes; the two-browser e2e passes 64/64 and
  65/65 at 110 ms.
- **Cost (software renderer, relative):** from your fort 397 thousand triangles (was 392), 48 draws. A low street
  503 thousand (was 475). Looking down on the roundabout 795 thousand (was 750): further OVER the 700 thousand
  budget, because the sports shop stands beside it. To be trimmed next.

## RB10 (stage C): toy cars in two lanes, passers-by you can knock over (2026-12-08)

Blake: "make sure the cars drive on the right side of the road, allowing for oncoming cars"; "change the design of
the cars"; "I also want NPCs to be able to be hit."
- **A correction:** the cars already kept to the right-hand lane with oncoming traffic in the other (I wrongly told
  Blake the picture's mirror made them keep left). Which side is now one word, `CARS.keep` in `sim/cars.ts`
  ("right" by default); the test checks both lanes of every road are used, in opposite directions.
- **The old game's chunky toy cars, four kinds:** a hatchback, a yellow taxi with a roof sign, a van and a pickup,
  with dark windows, lights, bumpers and fat wheels. One instanced mesh a kind (4 draws for all the traffic).
- **Passers-by can be hit** (`sim/crowd.ts`): a punch or a belly slide floors one for 3.5 s, with stars and a thud;
  then they get up and walk on. 108 walkers, still worked out from the clock; only a hit is sent (one small event).
  Calling the cops comes with the cops.
- **Fixed:** slivers of sky showing at the kerb where two roads meet (the pavement slabs now have sides).
- 173 headless tests pass (106 yard + 67 city); the city play check (duck, bank, sell) passes. The two-browser e2e
  was NOT rerun this round.
- **Cost (software renderer, relative):** from your fort 46 draws, 392 thousand triangles (was 43, 384); the busiest
  street 475 thousand; looking down on the roundabout (the title screen) 750 thousand: still OVER the 700 thousand
  budget, to be trimmed next.

## RB10 (stage B): raised pavements, squared buildings, fort fences, greenery, alleys (2026-12-08)

Blake: "the curbs look really weird... have sidewalks slightly raised higher than the road"; stalls in the way on the
pavement; "little juts everywhere that are just not being used"; "one cool basketball court"; "a really trash small
wooden fence" round each fort; more grass and bushes; more texture on the dirt; better alleys.
- **Raised pavements, as the old game had:** the tarmac sits 14 cm below the pavement with a kerb stone along it, and
  yellow centre dashes. You, the cars and loose loot drop with the road (in the picture only: the rules stay flat).
- **Pavements are 3 m wide** (avenues 14 m wall to wall, ring streets 12 m). Stalls stand against the wall and lamps
  near the kerb, leaving a clear strip of about 2 m; the passers-by walk in it.
- **Buildings stand square on their line:** no set-backs, a cut corner only now and then. The strip round each real
  shop is its service yard (tarmac, bin bags, crates), where its side and back doors open.
- **One basketball court,** in the low district by the roundabout: a hoop each end, the lines painted, a bench, four
  floodlights, chain-link all round.
- **Each fort's land has a scrap-plank fence,** waist high and wonky, with a gateway to the market. It can be jumped.
- **The roundabout** has bushes, flower beds, grass tufts and a hedge inside the kerb; the forts' dirt has dry and
  damp patches, pebbles, tracks and weeds.
- **Alleys:** more in them (dumpsters, bags, pallets closer together), washing lines and wires overhead, a fire
  escape, pipes, a painted tag, a cone.
- Fairness holds (each fort's trips total 2,568 to 2,588 m). 172 headless tests pass.
- **Cost (software renderer, relative):** from your fort 384 thousand triangles (was 349), 43 draws. Looking down on
  the roundabout (the title screen) is 739 thousand: OVER the 700 thousand budget. To be trimmed.

## RB10 (stage A): windows, doors and shop glass like the old game's; bolder outlines (2026-12-08)

Blake, after playing RB9: "The windows look really weird... when you walk past buildings, there's just a few rectangle
colors and that's it... emphasize more with the black outlining."
- **Windows are the original game's:** a dark or pale frame with a black line round it, glazing bars, a diagonal
  glint; lit ones glow warm. By class: low streets have boarded and broken ones and blinds; mid streets have painted
  shutters and curtains; high streets have tall arched ones, and glass curtain walls on some towers.
- **Shopfronts:** framed glass in three panes with the stock along the bottom and a sheen, a panelled door with its
  own little window and handle, a striped awning, a plinth under the glass.
- **Outlines** are half as thick again, and sills now have them.
- **Signs** use the chunky lettering the menus use (where the font has loaded).
- The twelve real shops' upper windows match.
- **Cost:** each window is still one flat piece (the shader draws the detail), so draws are unchanged and triangles
  are about the same: 349 thousand from your fort, 456 thousand on the busiest street (budget 700 thousand).
  Software renderer: relative only.

## RB9 (stage 3): cars (2026-12-08)

Blake: "start getting just some cars going around the roads, just a basic pathing"; a hit is "a cartoon splat" and
"after you get hit queue a fart noise as well".
- **19 cars on seven fixed loops:** along each avenue, half way round the roundabout and back by the outer ring
  street; and round both ring streets. They keep right and go anticlockwise round the roundabout, as the old game's
  traffic did, at a steady 6.5 m/s.
- **Get in the way and you're run over:** thrown along the car's way and up, what you carry (and one thing from a
  pocket) on the tarmac, floored for 1.6 seconds, then safe from cars for 3. A splat, then a fart.
- **No network cost:** where a car is comes from the match's tick, so every player sees the same cars. One draw for
  all of them.
- **Basic on purpose:** they don't brake, don't stop for each other where loops cross, and drive through loose loot.
- **Tests:** 172 headless pass (2 new: every loop stays on tarmac clear of anything solid; a player in the road is
  thrown and drops the duck, one on the pavement is not).

## RB9 (stage 2b): lived-in streets, Chinatown and Little Italy (2026-12-08)

Blake: "The buildings look very bland and not lived in at all." All four parts he picked.
- **Shopfronts and signs everywhere:** most ordinary buildings have a little business on the ground floor: a fascia
  with a parody name (BAGELS & BEAGLES, ODD SOCKS ONLY, CLOSING DOWN SINCE 1987... 44 of them, many from the old
  game), an awning, a lit window of stock, a door. They are not enterable.
- **Window and wall detail:** sills on the lower floors, air-con boxes, window boxes of flowers, drainpipes.
- **Grime and clutter:** posters and painted tags on the worn streets, bins and crates at the kerb, water tanks and
  aerials on the roofs.
- **CHINATOWN** (the east ring street) and **LITTLE ITALY** (the west one), between the first ring streets: a gateway
  at each end, lanterns or bunting strung across, themed shopfronts (WOK THIS WAY, PASTA LA VISTA...), food stalls.
- **Cost (software renderer, relative only):** draws unchanged (about 40 to 50 on foot). Triangles are up: 329
  thousand from your fort (was 262), up to 430 thousand on a busy street (budget 700 thousand). Looking down over
  the roundabout, as the title screen does, is 694 thousand: at the limit. The sign sheet is now 4096 x 4096.
- **Tests:** 170 headless pass. The e2e (yard map) was not rerun: the yard is unchanged apart from the shared shader.

## RB9 (plan v6): Blake's map: landmarks own their corners, nothing crosses the outer band (2026-12-08)

Blake drew over the plan: purple = landmarks, gold = high-end, blue = mid, brown = low, red = roads to remove.
- **The outer band has no roads across it.** The avenues and the first ring street stop at the outer ring street;
  beyond it is unbroken high-end frontage between the landmarks.
- **Each landmark owns its whole corner:**
  - north-west, THE BIG PIGGY BANK: its tower in the corner, a busy plaza with a piggy fountain and flagpoles down
    one side, a park with a pond along the other;
  - north-east, THE DUSTY RELIC: a long museum across the top, a statue garden, and a fenced GOODS IN yard down the
    side with a loading bay, crates and a lorry;
  - south-west, THE BANKRUPT BALLET (new): a grand theatre with a stage tower and a gold dome, a red carpet and
    poster boards out front;
  - south-east, LUCKY DUCK CASINO, joined by a glass SKY BRIDGE (scenery for now) over low high-end buildings to
    HOTEL COST-A-LOT, which now stands on the bottom edge with a taxi rank.
- The high shops moved onto the outer ring street. Tiers are still in order in every quarter, and each fort's trips
  total 2,517 to 2,569 m (2% apart). The hotel is the one landmark nearer in than its quarter's high shop.
- Fixed: landmark buildings had lost their windows; high-end roofs were solid gold (now a gold cornice).
- **Tests:** 170 headless pass. On foot 41 draws and 262 thousand triangles from your fort (unchanged). The whole
  city from above, never seen in play, is 728 thousand triangles: over the 700 thousand budget. Software renderer.
- Not yet: Chinatown and Little Italy's dressing, landmark interiors, the ballet's curtain gag.

## RB9 (stage 2a): painted walls and ground, the old game's way (2026-12-08)

Blake: "there was texture and life to the game... the colors are bland, no texture... the grass. It's just one color".
- **The original game's surfaces are back**, drawn by the shader as shading over each thing's own colour (as the old
  game's overlays were): brick courses with odd lighter and darker bricks, peeling whitewash, cast concrete panels,
  glazed tiles, corrugated tin, clapboard, dressed stone, patchy render, and soot at the foot of every wall.
- **The ground too:** grass in lighter and darker patches with tufts, staggered paving slabs, gritty tarmac with
  mended patches, tar-and-gravel roofs, trodden dirt.
- **Walls by class, as in the old game:** low = brick, whitewash, tin, concrete, clapboard; mid = render, brick,
  clapboard, tile; high = stone.
- **Cost:** no extra draws or triangles (the pattern is worked out per pixel). Not measured on a real graphics card.
- Still to come in stage 2: shopfronts and signs on ordinary buildings, window and wall detail, grime and clutter.

## RB9 (stage 1): the city after Blake's first play: roads, roundabout, alleys (2026-12-08)

Blake played it: he likes the density, the roundabout's size and the layout. The roads felt too small for cars,
"there's a gap between every single building", the brown paths on the roundabout "don't make sense", the roads round
the landmarks "go to nowhere", the buildings on poles look empty, and the buildings are "very bland and not lived
in" (that is stage 2).
- **Roads:** the avenues are 12 m wall to wall (were 9.2), the ring streets 9 m (were 6.6), all with kerbs.
- **The roundabout** is a smooth circle with kerbs and a lane line; stone paths from each avenue to the market and
  zebra crossings replace the brown paths. Each fort's plot is about half as big again.
- **Street fronts are unbroken runs now.** A block has at most one back alley, which goes right through to the next
  street: dark tarmac, dumpsters, bin bags, pallets, a chain-link fence half across, one lamp.
- **Landmarks:** the dead-end roads are gone. Each has a paved forecourt with bollards and a showpiece (a headless
  statue, a piggy fountain, a red carpet and giant dice, a taxi rank).
- **Covered passages** (one a quarter) have walls, strip lights, posters and a stall. **Basketball courts** (at
  least one a quarter) are fenced in chain-link with a gateway.
- Fairness holds: each fort's sixteen trips total 2,430 to 2,460 m.
- **Tests:** 170 headless pass. On foot the cost is unchanged (42 draws, 260 thousand triangles from your fort;
  software renderer, relative only). The e2e was not rerun for this stage (it runs on the yard map, which is unchanged).
- **Next:** stage 2, the buildings' look (wall textures, shopfronts and signs, window detail, grime), then cars.

## RB8 (part 2): shop staff that react (2026-12-08)

Blake: "depends on the class".
- **Low shops:** take something in the keeper's sight and he shouts and comes after you. If he reaches you, what you
  carry is knocked out of your hands. Drop it, get out of his shop, or last 8 seconds and he gives up. A punch sits
  him down for 3.5 seconds.
- **Mid shops:** the keeper calls it in: HEAT +1. **High shops:** the alarm goes off (HEAT +2) and the guard chases.
- **What they notice:** you taking something while they can see you, or carrying their stock in your hands through
  their sight. Pockets are hidden.
- **Heat** (0 to 5) shows as stars on the HUD card. Nothing uses it yet: the cops will.
- **Not in yet:** the high shops' shutters, cops, jail. Details: `docs/rebuild/RB8-the-city-reacts.md`.
- **Tests:** 170 headless pass (6 new, one over a 110 ms link). A chase adds under 1.5 KB/s. No drawing cost.

## RB8 (part 1): the day and night clock (2026-12-08)

Blake: "3 minutes of day and 1 minute 30 for night time".
- **The city now runs on a clock:** three minutes of day, a minute and a half of night, the same for every player
  (it is worked out from the match's tick, so nothing extra is sent). A 35 minute match is nearly eight days.
- The HUD card shows it ("DAY 2 · 1:07"); "NIGHT FALLS" and "MORNING!" pop up at the change.
- A link with `?night=0` or `?night=1` pins the time (pictures and tests). The yard map has no clock.
- **Tests:** 164 headless pass (2 new); `node tests/rb-clock-shots.mjs <dir>` checks it in the browser (4 of 4).
  No performance change. Nothing happens differently at night yet: raiding is a later update.

## RB7: all twelve shops open (2026-12-08)

Blake: next = "the other eight shops".
- **Eight new shops, planned from his brief and checked like the first four:** WHEELIE DODGY CYCLES, OFF YOUR ROCKER,
  BASS & DISORDER, BOARD SILLY, BOLT FROM THE BLUE, CARAT & RUN, SOFA SO GOOD, RICH SOUNDS, POOR DECISIONS. Each has
  its layout, two or three doors, its centrepiece and joke, its keeper (and a guard in the high shops), and the asset
  chat's loot on the shelves.
- **A shop plan can now face any way** (`PlacedShop.turn`), so every quarter of the city has an open low, mid and
  high shop.
- **Performance:** drawing every shop's stock from everywhere doubled the cost, so loot beyond 55 m and shop insides
  beyond 34 m are no longer drawn. From your fort: 42 draws and 242 thousand triangles (56 and 240 thousand before,
  with four shops). Software renderer, so relative only.
- **Tests:** 162 headless pass (all twelve shops walked with the real movement in the city; each plan stood facing
  all four ways). Details, limits and Blake's answers for the next updates: `docs/rebuild/RB7-twelve-shops.md`.
  Pictures: `screenshots/rb7/`.

## RB6.1 (plan v4): the city closes in (2026-12-07)

Blake: "need more taller buildings... you spawn in the middle and you're overwhelmed by different sized buildings...
it just seems like an empty street and a bit too big... tight alley ways, back accesses".
- **Narrow streets:** the avenues are 9.2 m wall to wall (were 19), the ring streets 6.6 m (were 15), lanes about 3 m.
- **398 buildings (were about 100):** every lot is now a row of buildings, 1 to 12 floors mixed everywhere, each
  stepped back from its line by its own amount. The landmarks are 40 to 52 m and stand over everything.
- **Dressed by class:** LOW dark brick and tin, boarded fronts, few lights; MID brick and render, awnings, chimneys;
  HIGH pale stone, tall windows, gold cornices.
- **Back ways:** 1.5 m squeeze-throughs and 3 m lanes between buildings, 30 archways over them, 8 walk-through ground
  floors, 16 small yards tucked inside the blocks (were 62 open places). The open shops keep their back doors.
- **Less irregular:** half the alleys are now square; under half the lots are off-square.
- **Still fair:** each fort's sixteen trips total 2,372 to 2,410 m (under 2% apart).
- **Performance:** draws unchanged (47 to 62 on foot); triangles up to 140 to 336 thousand (budget 700 thousand).
  Software renderer, so relative only.
- **Tests:** 98 headless pass (2 new: height mix and class by ring; under archways and through a walk-through).
  Pictures: `screenshots/rb6_1/`.

## RB6 (the build): Trashington 350 is the map you play (2026-12-07)

Blake: "I want this to be a proper city landscape so what ever you got to do to make it feel fun and lived in."
- **The city loads at `/v2/`:** the roundabout, four forts, the four-stall market, named streets, about 100 buildings
  shaped by their lots, car parks, greens, playgrounds and scrapyards, lamps and trees, passers-by, a skyline. Day
  and night.
- **Four shops are open** (SCREW LOOSE, PLUG & PRAY, SPIN SIN, TICKED OFF); eight are shells; the landmarks are shut.
- **Renamed (Blake):** THE DUSTY RELIC (museum), LUCKY DUCK CASINO.
- **Performance:** drawn in 58 m squares, hidden beyond the haze. On foot 45 to 60 draws, 121 to 197 thousand
  triangles (budget 250 and 700 thousand). Software renderer, so relative only.
- **Tests:** 97 headless pass (4 new on the city); the e2e on the yard map; a play check in the city (duck, bank,
  sell). Details and limits: `docs/rebuild/RB6-city-build.md`. Pictures: `screenshots/rb6/`.

## RB6 (the plan, v3): Trashington 350: v1's straight streets, irregular lots (2026-12-07)

Blake on v2: "that's too much angles... honestly I was happy with the other one, just add a little bit of irregular
stuff, I just don't want every building to be square."
- **The streets are v1's again:** two straight avenues and two straight ring streets, the same in every quarter.
- **The lots are what's irregular:** alleys a few degrees off square and in a different place in every block, corners
  cut off, fronts set back, the odd taper. Over half the lots are not plain rectangles (tested).
- Kept from v2: 62 open places where blank lots were, and the landmark and street names.
- **Trips from your nearest fort:** low shop 56 to 64 m, mid 109 to 119, high 157 to 165, a landmark 182 to 197.
  Each fort's sixteen trips total 2,272 to 2,311 m (under 2% apart).
- **Tests:** 93 headless pass. Still a plan: the game loads the yard and one street. No performance change.

## RB6 (the plan, v2): Trashington 350 with four districts, nothing mirrored (2026-12-07)

Blake on v1: "too boxy... too generated... too mirrored... we need a bit more life and a bit more unpredictability",
and the grey lots near the middle should be "turned into something".
- **Four districts, each with its own street pattern:** THE LANES (crooked lanes), TERRACE ROWS (long rows and back
  alleys), THE YARDS (a skewed grid and Skint Boulevard, straight at the casino), POSH END (a crescent and a fan of
  avenues). Streets run at their own angles and are named.
- **Lots that aren't buildings are places:** 45 car parks, greens, allotments, playgrounds, scrapyards and ball
  courts you can cut across; about half the lots near the roundabout.
- **Landmarks named:** THE MUSEUM OF OLD TAT, THE BIG PIGGY BANK, CASINO ROYALLY SKINT, HOTEL COST-A-LOT.
- **Fair by measurement:** each fort's sixteen trips total 2,164 to 2,207 m (2% apart). Nearest fort to a low shop
  44 to 73 m, mid 86 to 113, high 140 to 151, a landmark 170 to 226 (the hotel is the long one).
- **Tests:** 93 headless pass (6 for the plan: tiers in order in every district, fairness within 6%, not a mirrored
  grid, places near the middle, every shop's floor fits its plot, nothing overlaps).
- Still a plan: the game loads the yard and one street. No performance change.

## RB6 (the plan, v1): Trashington 350, laid out and measured (2026-12-07)

Blake: a 350 m map; four box forts round a roundabout in the middle with a four-stall market; low, mid and high loot
the further out you go; a landmark in each corner (museum, bank, casino, luxury hotel); alleys and back lanes for
chases. His words: `docs/rebuild/city350/brief.md`.
- **The plan is data** (`rebuild/src/sim/city.ts`), drawn and measured by `tools/city-report.ts`:
  `docs/rebuild/city350/map.png` and `README.md`.
- 12 shops (his twelve, one of each tier to a quarter), 4 landmarks, 88 blocks of housing and shut shops, 52 alleys.
  52% built on.
- **Trips from your nearest fort** (routes round the buildings, paces from the real movement code): low shop 46 m
  (5 s), mid 123 m (13 s), high 172 m (18 s), landmark 219 m (23 s out; 42 s home with a heave, 60 s dragging).
- **Fair:** the four quarters are mirror images; every fort's distances match to within 8 m (tested).
- **Tests:** 91 headless pass (4 new). The checks caught two faults in my first layout (a high-tier shop further out
  than its landmark; unequal distances between forts), both fixed.
- **Not built yet:** this is a plan to agree. The game still loads the yard and one street. No performance change.

## RB5: the belly slide, punching and throwing; smaller gloves; a sparring dummy (2026-12-07)

Blake: the look is right, now make moving fun: "if running, sliding, punching and throwing feel bad, the game will
become boring." Full write-up, every rule and every tuning number: `docs/rebuild/RB5-slapstick.md`.
- **Movement** was measured and left as it is (0.13 s to walking speed, a 0.28 s skid from a sprint): it is already
  quick with a little weight. New tests cover walls at an angle, corners, a doorway, kerbs and low steps.
- **The belly slide** (sprint, then C): a dive whose speed and length depend on how fast you came in (8.7 m from a
  full sprint); a short FLOP if you aren't up to speed; a BONK off a wall (bounce back, stars, never inside the wall);
  it carries on over kerbs; a slide into someone standing bowls them over. The bean launches, splats and wobbles
  along the floor; your gloves reach out in front.
- **Punching** (click, empty hands): a 0.1 s wind-up, one target, never through a wall, 0.5 s between punches. A hit
  shoves, and knocks what they hold out of their hands. The third hit floors them; one is enough if they are sliding
  or in the air. No stun-locking: 2.5 s of immunity after getting up.
- **Throwing** (hold click or F, let go): a tap tosses, 0.7 s is the full throw. Small things fly 12 m, a toaster 9,
  THE GOLDEN DUCK about 2. Things bounce by what they are made of, come to rest and go to sleep. A hit shoves a
  player; it never knocks them down. F with empty hands throws from a pocket.
- **Your own throw shows at once** and ends within 2 cm of where the host puts it (tested at 110 ms with jitter).
- **The gloves** are smaller and rounder and each hand moves on its own; what you carry sits between them.
- **Solo has a sparring dummy** ("Dummy Dave") to punch, bowl over and throw things at.
- **Sounds, impact stars and big comic words** (POW! BONK! STRIKE!) for all of it.
- **Tests:** 87 headless pass (32 new, in a test gym); typecheck passes; the two-browser e2e gained 12 checks,
  62/62 at 0 ms and 63/63 at 110 ms.
- **Performance:** draws unchanged (43; one more while impact stars show). The host's step is 0.02 to 0.03 ms even
  with 85 things thrown at once. Sleeping things are not simulated or sent. The game's code grew 153 to 180 KB. Frame
  times on this software-rendering box are relative only and were not re-measured.
- **Clips** (frame-exact, 30 pictures a second): `screenshots/rb5/clips/`. Glove sheets at three view angles and three
  screen shapes: `screenshots/rb5/`.
- **Not judged:** the feel. No screen, speakers or hands here; the rules, numbers and pictures are checked, the feel
  needs Blake.
- **Not done:** others can't see you winding up a throw; no true slopes (the engine has boxes); staff, cops, people
  and traffic.

## RB4: it plays like the old game: the same feel, sounds and music, and a new main menu (2026-12-06)

Blake: "I want it to practically play like the old game, implement a newer version of the main menu and also add the
same music. Add the same movement. Lethal Company style movement." Full write-up: `docs/rebuild/RB4-old-feel.md`.
- **The movement rules were already the old game's** (the rebuild runs `shared/src/movement.ts`). What was missing was
  the feel around them, now carried over number for number in `rebuild/src/feel.ts`: the 90-degree-wide view (it was
  108, which made everything look slower), the wider view at a sprint, the head bob, the lean into a strafe, the
  camera dip on landing, the shake, the mouse sensitivity and look limits.
- **The old controls:** Q dodge, G drop, C crouch (Ctrl is gone: Ctrl+W shuts the tab), arrow keys. Salvage moved
  to X.
- **The same sounds and music:** `rebuild/src/audio.ts` is the old game's sound code, copied: the title tune on the
  menu; footsteps by pace, jump, landing, slide, dodge, the climbing grunt, the winded gasp; taking, pocketing,
  banking, selling, salvaging.
- **The main menu:** the old title's style over a slow drift down the new street: name, CREATE ROOM, CODE + JOIN,
  PLAY SOLO, HOW TO PLAY (new), SETTINGS; invite links (`?room=CODE`); a loading card; the PAUSED-ISH card on ESC
  with COPY INVITE LINK and LEAVE; the old settings (volumes, sensitivity, invert Y, view angle, shake, reduced
  motion) plus the pratfall cam, night and the numbers. Settings start from what you had in the old game.
- **The HUD in the old style:** the stamina bar with WINDED! and the dodge chip, slots for hands and pockets, paper
  toasts, the room card with COPY LINK. The numbers overlay is off unless you press F3.
- **Smaller hands** (26% down on RB3): at the old view angle they covered too much.
- **Tests:** 55 headless pass (5 new, `rebuild/test/feel.test.ts`); typecheck passes; two-browser e2e 51/51 at 0 ms and 52/52 at 110 ms (run before a last change to the pause card, which the tests do not use).
- **Performance:** nothing was added to the 3D scene: the yard view is still 42 meshes, 36 draws, 144 thousand
  triangles. The feel code is a few sums a frame. Sound is generated in code, so the download grew by the code only
  (the game's own code is 153 KB and its styles 11 KB before compression). Frame times on this software-rendering box are relative only and were not re-measured.
- **Not checked:** how it sounds and how the camera feels on a real screen: this box has no speakers and no GPU.
- **Not done yet from the old game:** throwing, punching, searching, staff that react, cops, people, traffic.

## RB3.1: the stutter fixed: the camera is blended between simulation steps (2026-12-06)

Blake: "I like it. It feels a bit stuttery though... see how clean [the old game] plays."
- **The cause:** both games step the rules 60 times a second. The old game draws your camera blended between the last
  two steps (`arenaScene.ts`); the rebuild drew it only at whole steps, so on a screen faster than 60 Hz the view
  moved in jumps. A mistake in the rebuild's code, not the engine.
- **The fix:** `ClientSession.renderPos` blends the same way; corrections now fade by time, not by step.
- **Measured** (headless, `rebuild/test/net.test.ts`): frame-to-frame camera movement varied by 239% at 144 Hz, 124% at
  75 Hz and 399% at 240 Hz before; 0.00% after.
- **Old game and new, run on the same box today** (the old game is the whole 940 m city; the new one is a yard and one
  street, so this compares how each is built, not equal content): load to playing 19.6 s vs 3.4 s; download 3.28 MB
  vs 1.06 MB; 3,163 meshes in the scene (682 drawn) vs 42; 1,037 materials vs 5; JS heap 615 MB vs 64 MB.
- **Tests:** 50 headless pass (one new). The two-browser e2e was not rerun for this change.

## RB3: back to the original look: beans, thick outlines, flat colour, dressed shops (2026-12-06)

Blake played RB2: "I honestly don't really like this at all, can we go back to the original Box Fort Banditz art
style... the goofy funny style I liked and the bean characters." Full write-up: `docs/rebuild/RB3-original-look.md`.
- **His answers:** the old LOOK in the NEW game (it's the better one for optimisation); beans, thick outlines on
  everything, flat bold colours, his hands in view; keep the asset chat's shapes and restyle them.
- **The shader** is flat cel shading in two bands with the old game's outline colour. No grain texture.
- **Beans** replace the rubber-hose Bandit: players in their colour with a mask and a bobble hat; five staff outfits.
  One skinned mesh each, 6,772 triangles with the outline (the Bandit was 15,040).
- **Your hands are in view**, sleeves in your colour.
- **The shops are dressed** in code from their measured plans: stocked shelves, counters with tills, washer doors,
  tiled floors, ceilings with strip lights, shopfronts with windows and awnings, upper floors with lit windows. Each
  shop has its own colours. An outlined thing on a shelf can be taken; plain blocks are decoration.
- **The street** has road paint, a zebra crossing, kerbs, bins, benches, a post box, bunting, a DODGY DELIVERIES
  van and a skyline.
- **Tests:** 49 headless; two-browser e2e 51/51 at 0 ms and 52/52 at 110 ms; the old game's 382 + 40 unit tests and
  both typechecks pass; the site build works. The old game's smoke, draw-budget and browser tests were not run.
- **Numbers** (exact; frame times on this software-rendering box are relative only): the street view is 45 meshes,
  45 draws, 205 thousand triangles (budget 250 / 250 / 700 thousand). The map's own geometry went from 15.7 to 56.9
  thousand triangles with the dressing and outlines, still one mesh. Network 5.7 to 6.4 KB/s a player.
- **Not done:** hand-made shop art (this dressing is procedural boxes), see-through shop windows, cops, crowds,
  traffic. Screw Loose is the shop to judge before the dressing is refined.
- **Pictures:** `screenshots/rb3/`.

## RB2: one street, four shops from measured plans, bank / sell / salvage (2026-12-06)

Blake's twelve-shop brief (`docs/rebuild/shops-plan.md`); the first batch blocked out and measured. Full write-up:
`docs/rebuild/RB2-shops-blockout.md`; the plans with their measurements: `docs/rebuild/shops/README.md`.
- **The map:** the yard (four box forts with bank mats, the SELL stall), its gate onto one street, and Plug & Pray,
  Screw Loose, Spin & Sin and Ticked Off side by side, with alleys and a service lane behind.
- **Shops are plans** (`rebuild/src/sim/shops.ts`): one plan gives the collision, the drawing, the loot spots, the
  keeper's post and the measurements.
- **Layout checks before decorating** (`shopcheck.ts`, `tools/shop-report.ts`): every loot spot reachable, the main
  aisle's tightest width, a second route, the centrepiece carried out with the game's own movement, what the staff
  can see. They found and fixed: Ticked Off's entrance too narrow for its centrepiece; Spin & Sin's attendant unable
  to see the washer; three back routes too narrow for the centrepiece; my plan pictures drawn mirrored.
- **Loot:** steal it, BANK it at your fort (it becomes a record), then SELL at the stall or SALVAGE at home, never
  both. Pockets hold four small things. Five materials. Cash and salvage are separate values.
- **One catalogue for both chats:** the game reads the asset chat's `loot.json` (86 kinds: ids, names, carry tiers,
  yields) and each model's real size; it adds only cash values. The asset chat's models are on the shelves.
- **Staff** stand at their posts with a view cone (V). They don't react yet.
- **Two chats in unison:** `docs/rebuild/asset-handoff.md`.
- **Tests at the end of RB2:** 49 headless; e2e 51/51 at 0 ms; at 110 ms 51 passed and 1 failed (the test's own
  upper bound on the measured round trip on this slow box, since changed to a lower bound only; it passes in RB3).

## RB1: the rebuild's technical prototype, playable at /v2/ (2026-12-06)

M2 of the rebuild (`docs/rebuild/M1-proposal.md`). One yard in the new stack, in its own folder (`rebuild/`); the old
game is untouched and still the default. Full write-up: `docs/rebuild/RB1-prototype.md`.
- **Play it:** `/v2/` on the site. HOST A YARD and share the room code, or ON MY OWN.
- **Blake's answers:** the full old move set; grab ties settled in a fair window; the human Bandit; "use the assets
  the asset chat is using".
- **The look is B**, with the workshop's Bandit, GOLDEN DUCK and box fort, and its shader brought into the game. The
  Bandit gets a skeleton at load (the model has none yet) and is posed in code.
- **The rules:** a small deterministic sim reusing the shared movement. The duck has one ownership state machine.
  Simultaneous grabs: the closest hand wins, in a window that stretches to the slowest player's connection.
  Actions are applied at most once (no double rewards).
- **Networking:** browser hosting over WebRTC behind a `Link` interface (a dedicated server can be added later);
  prediction with no corrections for an undisturbed player; a 120 s seat hold with automatic reconnect.
- **Slapstick, first taste:** banana peels (predicted), and the pratfall cam with its toggle (P).
- **The overlay** (F3): frame p50/p99, meshes, draws, triangles, memory, network, against the budgets.
- **Tests:** 24 headless; the two-browser e2e 38/38 at 0 ms and 39/39 at 110 ms; the old game's unit tests and
  typecheck still pass. The old game's smoke, draw-budget and browser tests were not run (its code didn't change).
- **Budgets and numbers:** 7 meshes, 6-7 draws, 19-34 thousand triangles, 5.7 KB/s for two players. A crowd of 60
  Bandits is 66 meshes but 620 thousand triangles: NPCs need a low-detail Bandit. Frame times are from software
  rendering and are relative only.
- **The site build** now also builds the rebuild into `client/dist/v2`.
- **Pictures:** `screenshots/rb1/`.

## AS4: the loot for all twelve shops (2026-12-06)

Blake sent the twelve-shop brief (four low-end, four mid, four high-end) and asked: "can you make all of these assets".
His answers: loot first, then the shop kit and one finished shop; shops as kit pieces plus a layout file; keep the
earlier items and stock them in the shops; I propose the scrap numbers and he tunes them.
- **86 loot items in look B**, each one mesh and one draw: 61 new shop items, 12 centrepieces (one joke per shop), and
  the 13 from AS3. The full list, with each item's carry tier and scrap yield, is `docs/rebuild/loot-list.md`.
- **The centrepieces:** THE HANDY LITTLE LADDER, THE SMART HOME SYSTEM (a tower of microwaves), THE THIRD WHEEL (a
  three-wheeled tandem), THE SLIGHTLY HAUNTED RECLINER, THE STEALTH EDITION TUBA, THE PERFECTLY BALANCED WASHER, THE
  COMMUTER (a very wide skateboard), THE MID-LIFE CRISIS (a tiny scooter, a huge exhaust), TIME IS MONEY (a giant
  watch), THE DIAMOND PIGEON, THE EXECUTIVE CHAIR (a golden toilet), THE NEIGHBOUR REMOVER 9000.
- **Scrap yields (a proposal):** low shops give 2 scraps for a pocket item, 4 for hands, 7 for heave, 12 for the
  centrepiece; mid 3, 5, 9, 15; high 4, 6, 10, 18. Luxury is nearly all in the high-end shops.
- **One file per shop** (`assets/src/shops/<shop>.py`); `assets/build.sh loot [<shop>]`; the table the game reads is
  `assets/viewer/public/models/loot/loot.json` (name, carry tier, scraps, shop, triangles).
- **How it was made:** four helpers built three shops each in parallel, looking at a screenshot of every item and
  fixing it; I checked the sheets and trimmed four AS3 items that were over budget.
- **Measured:** 89,950 triangles for all 86 (the average is about 1,050; the duck is the largest at 4,146). Budgets:
  pocket 600, hands 1,200, heave 1,800, centrepiece 4,500. One is over: the rubber chicken, 616. The files are 7.0 MB
  uncompressed. No frame times: this machine renders in software.
- **Weak items, not fixed yet:** the drive belt (looks like a snake), the scooter body panel (a blue shell), the inner
  tube, the bike chain, the designer chair's back, the gold chain (the medallion hides it), the display lamp (plain),
  and the pigeon (a smug gold bird more than a pigeon). Brass parts could be mistaken for luxury gold.
- **Not matched to the game yet:** the game chat has its own loot ids and box sizes for its first four shops (for
  example `ladder`, 3.2 m long; mine is `handy_little_ladder`, 2.6 m). Its list isn't on main yet; these get renamed
  and resized when it is.
- **Pictures:** `screenshots/as4/loot-low.png`, `loot-mid.png`, `loot-high.png`, `loot-street.png`.
- **Not done:** the shop kit, the shops, the rigged Bandit, the low-detail Bandit, LODs, collision, compression. The
  old game is untouched and its tests were not run.

## AS3: the first loot, built round the five scrap materials (2026-12-05)

Blake: "every piece of loot can be scrapped down into 5 main raw materials, which is wood scraps, metal scraps,
electronic parts, rubber scraps, and luxury scraps."
- Twelve loot items plus THE GOLDEN DUCK (`assets/src/loot.py`), each built so its materials show, with a scrap yield.
- The viewer's loot scene (`?scene=loot`, and `&item=<id>` for one item close up). Pictures: `screenshots/as3/`.

## AS2: look B chosen, player colours, a sillier duck (2026-12-05)

Blake: "I like B as well. The body shape is good... each player should get the same model, except change of color...
your hat and gloves should be blue. The duck is the correct size... a little bit more sillier."
- **The look is B:** painted cardboard with rubber-hose people. A and C stay in the viewer for comparison only.
- **Player colours:** one Bandit model for everyone. The hat and gloves take the player's colour (the game's four:
  red, blue, yellow, purple). They are marked in the model (vertex alpha 0.5) and tinted by the shader, so four players
  share one mesh. The viewer has four colour buttons.
- **THE GOLDEN DUCK, sillier:** googly eyes of two sizes looking two ways, a tongue lolling out, a tiny crown slipping
  off, a perkier tail. Same size. 4,146 triangles (was 3,686), still one draw.
- **Pictures:** `screenshots/as2/`.
- **Not done:** as AS1 (no skeleton, animations, LODs, collision or compression). The old game is untouched and its
  tests were not run.

## AS1: the asset workshop, and three art options to choose from (2026-12-05)

Blake: "I want this new chat built for making assets." His answers: start with loot, a character, forts and the SELL
stall, and a shop and street kit; show three looks first; model in Blender; review in a viewer page.
- **The workshop** (`assets/`, see `assets/README.md`): models are Blender scripts run headless, exported as `.glb`.
  Each asset is one mesh and one draw, coloured by vertex colours, with a flag for parts that glow at night.
- **The viewer** (`assets/viewer/`, three.js): the same small scene in each look, day and night, with triangle and draw
  counts.
- **Three looks of the same three assets** (a level-1 box fort, THE GOLDEN DUCK, a Bandit):
  - A: TOY TOWN. Smooth, glossy, clean colours, no outlines.
  - B: PAINTED CARDBOARD + RUBBER HOSE. Wonky, taped, painted grain; noodle limbs, big gloves and shoes; a thin
    outline on people and loot only.
  - C: COMIC BOOK. Angular, one hard shadow edge with halftone dots, thick ink on everything.
- **Measured** (the three assets together): A 19,640 triangles in 7 draws for the frame; B 12,226 in 9; C 2,292 in 10.
  The outline costs one extra draw per outlined thing.
- **Pictures:** `screenshots/as1/sheet.png` (all three side by side) and the single shots beside it.
- **Not done:** no skeleton or animations, no LODs, no collision, no file compression. Nothing in the old game changed,
  and its tests were not run.

## TR4: the park's first finished section (2026-11-20)

Blake: "finish one small area first", with his annotated reference picture. The north-west plot (F1), the SELL stall
and the north path, at the intended final quality, for his review before the other three plots and stalls.
- **The park kit** (`client/src/game/parkKit.ts`):
  - one painted texture sheet drawn in code (wood grain, cardboard with tape, striped canvas, corrugated metal, the
    tarp, the SELL board, a crown);
  - vertex-colour variation, with painted shading near the ground;
  - geometry written straight into a handful of meshes.
- **The SELL stall:** posts and braces, a waist-high counter, a sloping striped canopy with a scalloped edge, the
  SELL board, scales, a salvage crate, a cashbox, spare crates under the counter, two hanging lanterns.
- **F1's cardboard home:** mixed cardboard, folded flaps, tape, a doorway with its flap open, the owner's crown, the
  flag, a tarp awning on sticks, a tin-can lantern.
- **The yard:** patchy grass and dirt, a worn track from both gates to the mat and the fort, and a battered sofa,
  stacked pallets, tyres and crates grouped at the edges, kept out of the biggest planned fort's footprint.
- **The fence:** pallet sections with uneven planks, gaps and rails, and the odd corrugated patch.
- **Trees:** three angular low-poly crown shapes.
- **Ground:** the paved plaza and north path, with stone edging.
- **Dusk and night:** glowing lantern glass, warm painted pools of light on the ground, the kit's colours lifted a
  little. No real-time lights or shadows.
- **Measured** before and after from fixed cameras (`tests/park-measure.mjs`, `screenshots/tr4/README.md`): draws and
  meshes slightly down in every view, triangles up about 6-7k, one more material and five more textures.

## TR3: the roundabout market park (2026-11-20)

Blake played TR2 and liked the size and the timing. He sent a reference picture ("ROUNDABOUT MARKET PARK") and
answered the roadmap's questions:
- a roundabout, the forts' plots rounded to fit, the park about 15% bigger;
- no cars yet, no shadows yet, no centrepiece (it would be in the way of loot);
- whatever's cheapest for the outline;
- 8% faster, not 10%;
- no shops until he's seen this.

Still the test map only (`?map=test`).
- **The home block is a round park** inside a round road. The roundabout's centre line is at 37 m, the kerb at 33 m:
  the park is 66 m across, against the 54 m square it replaces.
  - The paved plaza in the middle (10 m) has the four market stalls on its diagonals (SELL, BUY, UPGRADE, CRAFT,
    each with a striped awning in its colour), bunting across the paths, benches, lamp posts, and the PARK NOTICES
    board at the edge of the south path.
  - The four 18 m plots are rounded at the back to the park's circle and at the front corner to the plaza, with a
    wooden fence round each, a front gate on the path, a back gate to the road, and gate posts.
  - The market's paths run out to zebra crossings, past a grass verge with trees and lamp posts.
  - The roundabout's outer pavement is cut round it, with small pavement squares at the corners.
  - Nothing in the middle of the plaza.
- **The plan** (`trashington400.ts`, `T_PARK`): a round ring road, the spokes joining it, the forts' gates and the
  stalls moved to fit. Every rule passes. The nearest landmark is 22.5 s estimated (was 22.1).
- **8% faster on foot** on the test map (was 10%).
- **No ink outline on the test map:** Blake's pictures have none, and it's a draw per outlined mesh. `?ink=on` brings
  it back.
- **The recorder's "home"** is the park's circle now.
- **Tests:** a park test (the round road, the fences, a clear walk from each mat out through both gates, the stalls on
  the plaza, nothing in the middle); the pace test at 8%.

## TR2: Trashington 400, smaller and dressed like Blake's photos (2026-11-20)

Blake, playtesting TR1: the fort yards and the square are too big, the city feels too big ("quick dopamine... iconic
little areas... not a massive big open world"). His picks: 18 m yards, a 400 x 400 m city, 10% faster on foot, the
test route dressed like his four photos, the game's own names kept. Still the test map only (`?map=test`).

- **The 400 x 400 m plan** (`shared/src/queens/trashington400.ts`).
  - The home block is 46 m across: four 18 m yards and 10 m market lanes.
  - The avenue loop is at +-100 m and the edges at +-192 m.
  - The starter shops face their spokes; the El was re-routed so it crosses each avenue cleanly.
  - Every rule passes. Walked at today's speed, the nearest landmark is **20.8 s** from every fort (about 19 s on the
    test map) and the far corner 27.3 s.
- **10% faster on the test map** (`arena.pace`, applied in the movement code; the normal game's pace is unchanged).
- **The dressed route:**
  - the home lots (dirt, grass, stones; the fort and mat at ground level);
  - Stain Way's coloured terraces with windows and lamp posts;
  - PLUG & PRAY's teal shopfront, window telly and hanging plug sign; FISHY BUSINESS's blue front;
  - the museum's GOODS IN (shutter, bollards, hatched bay, pallets, cones, banner, the duck on a red dolly);
  - Wood Havoc Lane with THE SOGGY SHAMROCK's back door (step, sign, lamp, drainpipe, wheelie bin) and lamp posts.
- **Boxes can choose their sign's colours, width and height** (`signBg`, `signFg`, `signW`, `signY`).
- **The DEPOSIT mat's lettering shows** (every map): the mat sat exactly at its rim's height and the two fought for the
  same pixels; it's 1.5 cm above the rim now.
- **Tests:** a new pace test (10% further in 3 s, walking and sprinting, the normal city unchanged); the plan, yard,
  stock, museum and recorder tests moved to the 400 m plan; `tests/trash400-report.ts` (the pictures, the walked table).

## TR1: Trashington 500, the smallest playable test (2026-11-18)

Blake's answers to the Compact questions: "500 x 500 m, landmarks out"; keep the original look and stop calling it
Queens; grey boxes first; 20 m market lanes; starter yards are junk lots that get upgraded; no WANTED list yet; "yes,
build the smallest playable test". The normal game is unchanged: the test is its own map, `?map=test`.

- **The 500 x 500 m plan** (`shared/src/queens/trashington.ts`): the same shape as the last proposal, with the loop of
  shopping avenues at +-146 m (was 118), the edge roads at +-242 m (was 196) and bigger landmark corner plots. Each
  landmark's public door is 30 m past its corner and its goods gate 34 m further on. Every rule passes (the same checker).
  - Walked with the real movement code, each fort's nearest landmark is **31.6 s** away; the others 32.5 / 34.0 / 40.9 s.
  - The nearest starter shop is 5 s away, the nearest mid 18-19 s, the nearest high-end 18-19 s (FRAME & FORTUNE and
    GUCCIO GARBAGE moved nearer their spokes so all four forts match).
- **The grey-box test map** (`shared/src/testmap.ts`, `?map=test`): the whole city as grey blocks with names, coloured
  door bands and street signs.
  - Open: PLUG & PRAY and FISHY BUSINESS on Stain Way, with shelves and stock, and the museum (forecourt, public door,
    one gallery, giants and heavies, the goods yard).
  - Both ways home: Stain Way, and Wood Havoc Lane behind the pub.
  - The home block: four junk-lot yards, rotated forts and the market.
  - No traffic, police, passers-by or city events. Two players start on the west side (F1 and F4).
- **Giants can't leave the museum by its public door** (`World.giantDoors`). Held giants don't collide with walls, so
  a doorway's width can't stop them: you're put back inside and told to use the goods yard.
- **The playtest recorder** (`shared/src/playtest.ts`): the host's game writes down every sighting (where, when, what
  each carried, what each did next), every trip (where, what came back, which way home, seen or unseen) and what was
  banked. The host's browser saves it to Downloads (JSON + a plain-English .txt) at the end of each scavenge.
- **Joining the host's map:** a player who types the room code into a page on a different map is turned away before
  getting a seat, and their page reloads onto the host's map (no ghost player left behind).
- **Tests:** 5 new unit tests (`shared/test/testmap.test.ts`); `tests/testmap-shots.mjs` (the views, with draws and
  meshes); `tests/testmap-2p.mjs` (online: host, join by code from a plain page, sighting recorded, report saved);
  `tests/trash500-report.ts` (the plan images and the walked table).

## CQ1: Compact Queens, a proposal (2026-11-18)

Planning only: **the playable game is unchanged.** Blake asked for a substantially smaller, denser Queens, sized by one
trip (each fort's mat to its nearest major landmark in ~25 s), with more shops on the streets players use and more
chances to see another bandit. The proposal, its pictures and its evidence are in `docs/queens/compact/proposal.md`.

- **408 x 408 m** (v2: 940 x 690 m). Four shopping avenues in a loop round the home block; a landmark outside each
  corner; four spokes, offset in a pinwheel so every fort's trips have the same shape.
- **Nearest landmark 24.0 s from every fort** (the game's own movement code walking the route; the estimate is 24.9 s);
  the others 24.8 / 26.7 / 33.2 s. v2: 54-56 s.
- **20 playable shops** (8 / 7 / 5): v2's 16 plus FISHY BUSINESS, THE FINAL PRINT, BATTER DAYS and LORD OF THE STRINGS,
  each placed on a street that needed it (FRAME & FORTUNE swaps with THE UPPER CRUST). Two proper shopping streets:
  Stain Way and Rooster Velt Ave.
- **Back lanes and Wood Havoc Lane behind the pub**: giant-wide hidden ways home that cost a few seconds more than the
  avenues (the one hard choice, shown both ways).
- **Measured in a planning simulation (sight.ts):** two players see each other away from home in 51% of scavenges (v2:
  35%); four players 98%. The strongest camping spot is a shopping-street corner, not a fort gate.
- **Earnings:** the shelves cap them, not the distance: the same at 8 shelves, +20-25% at 16; 1-4 minutes of every
  scavenge freed. No price changes proposed before a playtest.
- **New tools:** the checker reads any plan (`active.ts`, `usePlan`); the walking network gives routes (`net.ts`);
  line-of-sight and encounters (`sight.ts`); the planned dressing (`dressing.ts`); the report, the walk with the real
  movement code, the encounter simulation, the economy estimate and the player-height mock-ups (`tests/compact-*.ts`).
- **Tests:** 8 new plan tests (`shared/test/compact-plan.test.ts`); the v2 tests unchanged and passing.

## Q1.1: Queens layout v2, after Blake's review (2026-11-17)

Still planning only: **the playable game is unchanged.** Blake's review: v1 read as a big grid round a tiny fort
island, with coloured zones instead of neighbourhoods. v2 corrects the layout, still as checked data. What changed
and why is in `docs/queens/layout-v2.md`; the diagrams are in `docs/queens/img/`.

- **The home block is sized from the largest planned fort:**
  - four equal 36 x 36 m yards; the Mayor's Boxfort (house, shelves, safe, workbench, board, traps, mat) is laid out
    in each and checked to fit;
  - 28 m market lanes and a 28 m square;
  - 140 m kerb to kerb, the ring road round the outside.
- **Real neighbourhoods:** about 1,400 building footprints generated from five reusable block types:
  - a row with a rear service alley;
  - a corner building;
  - a courtyard block;
  - a workshop with garages;
  - a destination or landmark with its neighbours.
  Shops are units in the rows, with back doors on the alleys.
- **Room for the full roster:** 16 stores playable first (6/5/5) and 10 more reserved as real shopfronts
  (12/8/6 in all), plus the 4 landmarks, each with its own shape and approach.
- **Varied streets:**
  - Queasy Blvd is offset at the home block;
  - Rooster Velt Ave bends;
  - Stain Way jogs;
  - Astorial St and Low Road are T-streets.
- **A smaller police station**, with a footpath where the north spur was.
- **The pub and the club have their own streets.** The club faces the casino across Rooster Velt Ave: the nightlife
  strip.
- **The elevated line is a real diagonal** (the casino east of it, the club and the hotel west of it), with 23 columns
  clear of everything.
- **Borders are 39-61 s from the forts** (sprinting, estimated; average about 50 s). No empty land was added to reach 60.
- **Performance planning:** budgets, and a planning proxy for how much city is in view (2.3-4x today's). That makes
  fog culling, per-tile merging, instancing and simple shells requirements for Stage 2 (`docs/queens/perf.md`).
- **12 plan tests**, including proof that the checker catches a broken plan.
- **Tests:** unit (365 shared + 40 client) and typecheck pass; smokes, draw budget and e2e pass (normal 465/465,
  110 ms 464/464 on a rerun; the first runs hit two known flakes, recorded in the test plan).

## Q1: the Queens overhaul, Stages 0 and 1: measured baseline and the city plan (2026-11-17)

Planning only: **the playable game is unchanged.** Blake's Queens brief (a central home block, a bigger city, landmarks
at the corners, an elevated line) is now a staged plan, with the city drawn up as checked data. Blake chose 6 low,
5 mid and 5 high stores plus the four landmarks; the pub and the club move later. Everything is in `docs/queens/`.

- **Stage 0, measured with the game's own code:**
  - 60 s of running, real stamina rules: 573 m sprinting, 400 m walking (`tests/sustained-run.ts`).
  - Today's travel from all four forts with the real movement (`tests/route-matrix.ts`). Today's map is unfair by
    fort: the same low store is 4 s from one fort and 19 s from another.
  - The host's simulation vs NPC count (`tests/tick-scale.ts`): about +0.2 ms a tick for twice the live NPCs.
  - What depends on map positions: almost everything reads the map's data, so moving things is a data change.
- **Stage 1, the city plan** (`shared/src/queens/plan.ts`, checked by `check.ts`):
  - 940 x 690 m. Four equal 24 x 24 m yards round the market, inside a ring road with eight crossings.
  - Each fort's rear gate faces its own low store across the road: 5 s for all four forts.
  - The 16 stores and 4 landmarks, the police, and reserved plots for the pub and the club.
  - An elevated line on the casino side: 23 columns, all clear of every lane, pavement and path.
  - Blake's two removed roads are gone; the police yard has a footpath where the north spur was.
- **The plan's estimates** (from measured speeds; Stage 2 walks it in the game):
  - Every border is 48-71 s from every fort.
  - The average trip to the 20 businesses is within 0.3 s across the forts.
  - Two high-end heavy runs fit in a scavenge. A landmark giant dragged home alone takes about 85% of one
    (decision D-12).
- **10 new tests** (`shared/test/queens-plan.test.ts`), including proof that the checker catches a broken plan.
- **The map and the home block**, drawn from the data: `docs/queens/img/`.
- **Checks:** unit tests (363 shared + 40 client), typecheck and both smokes pass; e2e 465/465 at normal speed and at
  LATENCY=110. Draw budget: one view over (CARAT & RUN looking out, 135 draws against 129). It's the view whose people
  and cars have made it read 119-134 before, and no rendering code changed.

## R14.1: fixes from Blake's review of R14 (2026-11-15)

Blake reproduced four problems in the new loop. Each is fixed, with a regression test that runs his reproduction:
- **Store security can't be dodged by dropping the loot.** Stealing at CARAT & RUN or MAISON PONG, dropping the thing
  inside and picking it up again used to wipe security's memory of it.
  - The history now belongs to the thing: dropped, picked up again or passed to a mate, it's still stolen.
  - Security chases whoever has it now.
  - It ends only when security takes it back (the tackle) or gives up (you got away with it).
- **No more farming theft aura.** Two players stealing the same loot back and forth (re-banking it in between) used to
  earn aura every time.
  - Every loot now keeps a permanent identity through banking, theft and banking again.
  - The +2 theft aura is once per loot per cycle.
- **The banana peel works as advertised.** It's decided before the knockdown, including a punch that would knock you
  out: you keep your feet and everything you carry, and the rival goes down instead. It's used only during a task or a
  campaign.
- **The speech is 10 uninterrupted seconds.** Being knocked down (by anyone) starts it again, as walking off did.
- A source-reading test assumed Unix line endings and failed on Windows (CRLF) checkouts; fixed.

## R14: the first complete game loop: scavenge, bank, steal, build, quests, and RUN FOR MAYOR (2026-11-15)

The whole match is now one loop, built from Blake's brief and his answers (all in `docs/game-loop-plan.md`). The rules
live in `shared/src/loop/` as data: a new upgrade, recipe, aura task or boss job is one entry.

- **The cycle:** a 5 s countdown at home, then **8:00 scavenging** (5:30 day, 0:30 sunset, 2:00 night), then **2:00 PREP**
  at home. There are 8 cycles; after the last, **the most aura wins** (cash only breaks a tie). Warnings come at 2:30,
  1:00 and 0:10. READY skips the rest of PREP when everyone's ready.
- **The DEPOSIT MAT:** drop loot on your fort's mat and it's **banked after 10 s**: off the street and onto your shelves
  (one card, one sound). **Anything not banked at the deadline is deleted.** Street counters still buy, at lower rates
  (pawn 30%, specialists 45%, WEE MICKEY 60%).
- **Your fort:** 8 shelf spots and a 2-slot **SAFE** (up to 16 and 4 with upgrades). The things on your shelves are the
  real things, drawn there. Overflow goes on the lawn.
- **PREP:** sell to **Sal's van** (60%, x2 for the first of each of today's 3 wanted things), choose what goes in the
  safe, and **build** upgrades with cash plus materials by category:
  - DUCT-TAPE FORT → PLYWOOD PALACE → THE MAYOR'S FORT;
  - more shelves and safe slots, a WORKBENCH, ALARM I/II, a HAND TRUCK, a HARNESS.
  - At the **workbench** you craft a MEGAPHONE, a FAKE MOUSTACHE, BANANA PEELS, CAMPAIGN POSTERS and a CEREMONIAL SASH.
- **Night theft:** at night, aim at something on a rival's shelf and **hold E for 5 s**. Moving, being knocked down or
  sunrise stops it. The safe can't be stolen from.
  - There's **no alarm unless you build one** (Blake): ALARM I tells you who and where; ALARM II makes theft take 10 s.
  - A theft is +2 aura (each thing once a cycle).
- **Aura tasks:** **E at your fort's task board** buys a random task. The first costs $25, then x1.5 each that cycle,
  one at a time. There are 8 tasks: TOUR OF SHAME, SHOW AND TELL, HEAVY LIFTING, HANG TIME, SLIDE SHOW, HOT POTATO,
  SMASH AND DASH and STREET PERFORMER.
  - Every attempt is **LIVE**: rivals see who's going for what, and where.
  - A rival who knocks you down mid-task **interrupts** it: you lose 4 aura, they gain 3, once per pair per cycle.
  - A BANANA PEEL makes them slip instead. A MEGAPHONE gives +50% on a stunt task.
- **The bosses:** **SEAMUS O'SHORTLY** (at his bar) and **DON BINNIE** (his man at NEON FEVER's door) each have one job a
  cycle (press J by them). A job pays cash, aura and +1 reputation (0-5); a failed job costs nothing.
  - Reputation only adds perks and never locks anything: Sal pays 70%; a free banana peel each cycle; aura tasks 25%
    off; a free fake moustache each cycle.
- **STORE SECURITY** at CARAT & RUN and MAISON PONG: big, navy, a hi-vis cap and armbands, standing beside the door.
  - In order: a **warning** when you lift something, a **shove** if you walk at them with it, a **chase** if you leave
    with it (10 s, never more than 25 m from the door), then the **tackle**, and it goes back to the store.
- **The HUD:** CASH and AURA up top; a **quest tracker** (your task and job, progress, time, an arrow and distance;
  rivals' live attempts); **J** for the full panel (bosses, reputation, perks).
- **RUN FOR MAYOR:** qualify with **60 aura, $800, THE MAYOR'S FORT, posters and a sash**, then declare at your board.
  The fee and the gear are all spent at once.
  - The **4:00 campaign stops the round's clock for everyone**:
    1. shake **PRESIDENT MARMALADE**'s hand (an orange-faced giant at an announced spot);
    2. put up 5 of 8 posters ("VOTE <you> FOR MAYOR", in your colour);
    3. do two random goofy objectives;
    4. then give **the speech** at the fountain.
  - Rivals see it all, with a ping of you every 20 s. Each knockdown is a strike (-15 s); 3 strikes, an arrest or the
    time running out **fails** it: aura halved, the fort down a level, no campaign again this cycle.
  - **Win and the match ends: YOU ARE THE MAYOR OF TRASHINGTON.**
- **Fixes found on the way:**
  - A cruiser no longer clips a car stopped part-way round the next turn.
  - The pool window steps you up for your turn even if the table's news arrived before it knew who you were.
  - Pedestrians who sidestep an obstacle no longer step off the kerb in front of a car.
  - The e2e found four more, all fixed:
    - you could aim at a thing on an outer shelf and be told "Too far" (the reach is now measured to the thing);
    - a game that ended mid-PREP left the PREP screen over the title;
    - DON BINNIE's job hint hid NEON FEVER's rope prompt (job and board hints now give way to E);
    - old banners piled up behind the final card.

## R13.1: four bug fixes, a leaner frame, and CARAT & RUN replaces BONBON VIVANT (2026-11-14)

- **CARAT & RUN, "FINE JEWELLERY · FLEXIBLE MORALS"**, takes BONBON VIVANT's plot on Snob Row (still six stores). It's a
  pretentious cartoon jeweller:
  - **The building:** emerald and stone, aged brass, a recessed door off to one side, and a giant gold ring with its
    diamond hung off the corner.
  - **Inside:** the velvet wall cabinet, the vitrine (smash it for the alarm and double heat), and the appraisal bench
    (a ring mid-job, a note saying "Diamond? ...glass. Charge double.", and the CERTIFICATE OF GENUINE IMITATION).
  - **The centrepiece:** **the DIAMOND PIGEON**, dog-sized, crowned, under glass, roped off ("Priceless. The alarm is
    extra. PLEASE DO NOT FEED").
  - **The keeper:** PERCY FACET, with an enormous top hat and a monocle.
  - **Trade:** it buys rings, chains, pearls, Rolecks watches and diamond pigeons at 60%, and sells nothing. The
    sugar-rush truffle went with BONBON (the speed buff itself is still SKETCHY STEVE's).
- **E works at all six store counters.** The counters answered, but E never picked them out. Client and host now share
  one list.
- **A tug of war holds still on your own screen too.** Your game used to predict you running off mid-tug, then pull you
  back.
- **Nobody can sell half a thing.** A giant item mid tug of war can't be sold, pawned or fenced until someone wins the
  tug. Whoever was left holding a deleted item used to be stuck at a standstill; now they let go.
- **People no longer lose their look when someone leaves.** Removing one pedestrian, item or player disposed materials
  that everyone shares, so the rest were drawn with a default material. Each person's skeleton is now cleaned up with
  them too.
- **A leaner frame (test box; relative numbers):**
  - Solo copies the world's state 60 times a second, not once per drawn frame. At 240 FPS that was 240 times. Your own
    player is still checked every frame: the e2e caught a first version that let THE DROP's rising bed shove you off.
  - Glass doors are 2 meshes a leaf (it was 7).
  - Other players are 7 meshes each (it was 13).
  - Across 53 fixed views: draws −6.7%, meshes −7.5% against R13.
- **The performance checks check what they claim to.** Mesh budgets are added, and every door is covered. A view with no
  budget, missing stretches, a different machine, or any new frame over 50 ms now fails the check instead of passing.

## R13: six new stores, each a whole building in its street (2026-11-13)

- **Six stores on the new map**, in mirrored pairs (nothing else in the city moved): RUST BUCKET SALVAGE and PLUG & PRAY
  REPAIRS in The Yards, NEEDLE DROP RECORDS and PEAK FOMO OUTFITTERS in the middle, MAISON PONG and BONBON VIVANT on Snob
  Row.
- **Whole buildings** (Blake's brief): an old workshop with a sawtooth roof and CLUCKZILLA, a fibreglass chicken, on top;
  a narrow tenement on the Chinatown corner with its painted ad; a brick block between the pub and the news tower; a
  timber lodge with its name on the gable; a stone town house with a mansard and iron balconies; a pastel terrace with a
  pointed awning. Upper floors are window-and-wall shells (no hidden rooms).
- **Inside, each its own place:** RUST BUCKET's shop and workshop behind a partition, the car in its repair bay under an
  engine hoist; PLUG & PRAY's intake counter, technician's bench and the gutted arcade cabinet; NEEDLE DROP's browsing
  route, staff picks and listening booth; PEAK FOMO's hike / camp / climb zones, the expedition display and the climbing
  wall; MAISON PONG's lit niches, eye-level perfume fountain and consultation counter; BONBON's chocolate tower at the
  counter and the wrapping bench (the Mayor's order, half-wrapped). Their keepers have their own looks, and customers
  browse (1-2 each).
- **What they do:** sell the specialist what you're holding, buy the store's one thing (trail mix, a spritz that takes
  heat off, a sugar-rush truffle), rummage once a day, smash the display case, hold up the till, lift the stock. Snob Row's
  heat is double.
- **People are cheaper:** each character is one skinned mesh now (it was about seven), so the six stores, their buildings
  and 16 more people come out cheaper than before: across the 25 fixed views, draw calls -6.3% and meshes -1.6% against
  R12.9 (the test box: relative numbers).
- **Fixes found on the way:** the stores' lamps were stuck off away from the pub; a car waiting for a walker never asked
  them to move if they hovered at the edge of its path; a police car could drive through a car stopped part-way round a
  turn from the same road.

## R12.9: faster on your feet, and Blake's pub playtest list (2026-11-12)

- **Movement +15%**: walk 5.8 → 6.67 m/s, sprint 9.4 → 10.8, crouch, slide and dodge with them, and getting going and
  stopping 15% snappier so it feels the same, just quicker. **The police on foot +15% too** (run 6.5 → 7.5), so a chase
  balances like before: you still outrun a cop at a sprint, not at a walk.
- **The balcony's brackets** bolt to an iron plate on the black fascia board (they started inside it and seemed to
  float), and the two that hung in mid-air in front of the cut corner (its wall is 2 m further back) are replaced by a
  pair coming square off the angled wall.
- **The cornice** carries on round the back of the pub instead of stopping at the corners, and **stone quoins** run up
  every outside corner of the upper floor.
- **The flickering painting left of the fireplace** was a gilt mirror with pictures hung over it in its own plane (the
  west wall's mirror too): the pictures keep clear of the mirrors now.
- **The side entrance** is a proper pub doorway: two panelled red doors folded back, the name in gold in the fanlight,
  a FÁILTE ("welcome") mat. No more SIDE BAR boards.
- **The bunting** no longer hangs across the stairwell.
- **Seamus's snug** has a real wooden door (E opens it; it swings shut behind you a few seconds later, never on someone
  standing in it) and **SEAMUS'S SNUG in shamrock-green neon** over it.
- **The upstairs bar**: the gold line through THE SOGGY SHAMROCK and GUZZLE'S on the canopy is gone.
- **The balcony floor outside the French doors** is back: seen from inside the pub it vanished (it was filed under an
  upstairs room's lights-and-visibility group by mistake).

## R12.8: a steadier frame rate: one draw per outline, a fifth of the garbage, and a 240 FPS cap (2026-11-12)

Blake's BENCHMARK on R12.7: the slowest views were upstairs in the pub looking out (~160 FPS, dips to 83-98), and the
counter jumped about a lot. Two causes, both fixed at the source, with no visible downgrade:
- **Every ink outline is one draw call instead of two.** Babylon drew each outline twice (once in colour, once more
  only to write depth), so an outlined thing cost three draws. Now it's drawn once (the outline's back faces, depth
  on): two draws. **−20 to −25% draw calls in every view**: balcony 996 → 775, out of the pub window 887 → 711, the bar
  447 → 337, Little Italy 1,000 → 765, street 700 → 585. It also **flickers less** (5 of 7 test views roughly halved) and
  fixes Little Italy's arch, which looked solid green from the pub balcony (the old outline covered its stripes).
  Outline edges move by about a pixel in places; nothing goes missing or doubles up.
- **Five times less garbage**: the game's simulation made 87 MB of short-lived data a second (Blake's benchmark
  measured 80-100 MB/s); the browser has to stop and clean that up, which caused the frame-time spikes. Now about
  10 MB/s (−89%), with 6× fewer clean-ups, and the simulation runs 2.6× faster (0.94 → 0.36 ms a tick). The main
  cause: the city's 3,900 collision boxes came in 25 different object shapes, and the browser handed back a new number
  object every time collision code read one of them. They're now all built in one shape, and so are the cars;
  `Math.hypot` became a plain square root; the traffic's per-car checks reuse their scratch space.
- **Frame rate cap** (Settings): Off / 240 / 165 / 144 / 120 / 60, **240 by default**. Frames past your screen's
  refresh never show; the BENCHMARK lifts the cap while it measures.
- **Fixed**: `tests/draw-budget.mjs` didn't run at all after a last-minute edit in R12.7 (a comment swallowed the end of
  a line). The budgets are tightened to the new counts.

## R12.7: a third fewer draw calls outdoors, and a draw-call budget test (2026-11-12)

**Faster** (no visual change: before/after screenshots match pixel for pixel, apart from people and cars moving):
- **The city's outlines**: each 64 m tile had a separate mesh for each of 7 outline widths. Each piece's width now
  rides on its shape, so they share one mesh. The biggest single win.
- **Props** (street stalls, doors, vending machines...): their fixed parts are merged; a stall was 20-30 draws, now 2-3.
- **Background graffiti**: one mesh and one texture sheet instead of 40-odd.
- **Traffic lights**: one draw each (was three). **Pigeons**: one each (was two).

Draw calls per frame (test machine): balcony front 1,550 → 942 (−39%), street 1,146 → 713 (−38%), out of the pub
window 1,433 → 856 (−40%), Little Italy 1,329 → 980 (−26%), the pub bar 495 → 443 (−11%).

**New**: `tests/draw-budget.mjs` counts the draw calls in 10 fixed views and fails when one goes over its budget
(`tests/draw-budgets.json`). Draw counts are the same on any machine, so this catches what made R12.6 slower.

## R12.6b: claw back some of the pub's frame time (2026-11-09)

Blake's BENCHMARK on R12.6 was 4-29% slower than R12.5b in places (worst inside the pub: the bar +24%, the fireside +29%).
- **Wee Mickey and his gear aren't drawn from inside the pub** any more (they were, through the back wall), and his
  gear is 4 plain pieces instead of 9 outlined ones: about 13 draw calls fewer at the fireside.
- **The pub's lamps' lists** are changed without Babylon re-checking every mesh in the scene each time (a stutter
  waiting to happen whenever people came and went).
- Still to measure on a real PC: lighting the people inside with the lamps (the likely remaining cost).

## R12.6: a proper pub front, no more flicker, WEE MICKEY, and Split the G with your mates (2026-11-09)

**THE SOGGY SHAMROCK**
- **The balcony** hangs off the wall on curved iron brackets (a cantilever): nothing on the pavement holding it up.
- **The front**: deep oxblood paint, polished mahogany panels and sills, thin gold lines, cream window bars; hanging
  baskets on iron brackets instead of the strip of flowers along the top; at the corner door a hanging pub sign and
  two brass lanterns.
- Fixed: two green slabs sticking out at the corner; a ceiling triangle poking out over the door and on the roof; the
  SIDE BAR mat upside down; a sill across the side door.
- **At night the people inside are lit by the pub's lamps** (they were lit by the sky: grey-blue in a warm room), and so
  are the pool balls, cues and darts.

**No more flicker**
- **Little Italy's sign**: the arch's coloured bands fought over the same spot (and drew lines over the name board). It's
  one clean arch now.
- **Mirrors, pictures, clocks and signs** in the pub sat a hair in front of their frames and flickered (some showed as
  solid gold boards). They all sit properly clear now.

**WEE MICKEY** (new): the night fence in the pub's back yard, by the cellar hatch (in along the back of the pub from the
east street, or down the alley from the north).
- After dark he buys the loot in your hands for more than the pawn shops (75% of its worth), even the black-market
  stuff nobody else touches. Every deal is a bit of heat (more if a cop sees). By day: "come back when it's dark".
- His gear (one of each): a **LOCKPICK KIT** ($30: your next stretch in the cells is halved) and a **SMOKE BOMB** ($25:
  the next time a cop grabs or tasers you, it goes off and you slip away).

**Split the G with your mates**
- **Where you let go is your score** (the head doesn't settle on any more).
- **Everyone sees you drink**: the pint in your hand, raised to your mouth, the line going down.
- **The reveal**: your glass is set down on the bar with the distance over it, for everyone to see.
- **The G CHALLENGE**: press E on the chalk card on the bar. Anyone in the pub has 25 s to join; 3 pints each, the lowest
  total wins $10. Walk out, drop out or run out of time and you're out: nobody can hold the others up.

**Also**: the pool tables and dartboards across the room sound quieter than the one you're at; a short pool shot no
longer flashes by in one frame on a slow screen; after the BENCHMARK you're put back where you were.

**Performance**: no measurable cost (draw calls flat or down, frame times within noise, on the test box).

## R12.5b: a warning when the graphics card isn't being used, and fixes from review (2026-11-08)

**New**
- **"Your browser isn't using your graphics card"**: if the browser is drawing the game in software (hardware
  acceleration off), the title screen says so, with the steps for your browser (Chrome, Edge, Brave, Firefox).
  Blake's PC went from 180-200 FPS to 15 like this: Brave had switched it off.

**Fixed** (several found by a review Blake shared)
- **Adaptive resolution stayed blurry**: on a 60 FPS screen it never came back up (it wanted frames under 14 ms, which a
  60 Hz cap never gives). Now it comes back when the 60 FPS target's met, and waits longer each time a step up doesn't
  hold, so it doesn't flicker between sharp and soft.
- **The benchmark on a fast PC**: it stopped recording after 20,000 frames (the night views came out empty); a tab in
  the background counted as a huge freeze. Now it records any length, leaves paused moments out (and says so), and
  marks anything it couldn't measure. It also records the render scale, adaptive resolution and high-DPI settings, and
  every run starts at full resolution.
- **Split the G**: alt-tabbing (or clicking away) mid-drink kept the pint gulping. Now losing the window lets go, and the pint takes the mouse and SPACE the moment it's poured (a let-go in its first frame used to be missed).
- **Watching a mate throw darts**: you could see the dart twice (stuck in the board and flying in) and hear the
  impact twice. Now one dart, one thud.
- **Crowds**: people stepping apart now only check those next to them (it checked every pair: fine now, but it would
  have grown fast with a bigger population).

## R12.5: faster round THE SOGGY SHAMROCK, a BENCHMARK button, and a foundation for a bigger city (2026-11-07)

**Faster**
- **The whole city isn't drawn from everywhere any more.** The city used to be merged into huge meshes that each
  covered the whole map, so even from inside the pub the game drew the city behind the walls. It's now in 64 m tiles:
  what you can't see isn't drawn, and little things (sills, signs, plants) stop drawing once they're far enough to be
  lost in the fog. On the test route: **40–66% fewer triangles, every stretch 17–37% faster**, the worst frame on the
  first walk to the pub halved.
- **The pub's façade is much lighter**: its ~1,900 tiny flowers and beads and its fairy lights were drawn with far more
  detail than anyone could see (about 480,000 triangles); now a fraction of that, looking the same.
- **Fewer draw calls where it mattered**: Chinatown's lanterns and Little Italy's festoon lights are drawn in batches
  instead of one by one.
- **Loading does less**: building the city no longer slows down the more there is of it.
- **No mid-game builds**: new passers-by are built at most two a frame; the loot sparkles are made while loading.
- **Passers-by far from every player** think a bit less often (10 times a second instead of 30); anyone near any
  player, or doing anything that matters, is exactly as before.

**New**
- **BENCHMARK** (pause menu): about 3 minutes round the same route (the fort, the first road, the pub inside and out,
  pool and darts, the balcony, a city street), by day and night, then a result to copy and send to Blake.
- **Settings**: **Render scale** (50–100%: lower is faster on weaker graphics cards; the HUD stays sharp), **Adaptive
  resolution** (off by default: softens the view a little when frames run slow, never below 60%), and **Sharp on
  high-DPI screens**.
- **Show FPS** now shows the frame time, the worst frame, draw calls, triangles and the render size.

**Fixed**
- Leaving a game in the middle of a pint left the glass on screen and hid your slots in the next game; the pool and
  darts panels piled up one more each game.
- A street closed for a parade could tow a car right on top of a passing police car.

**For building the city** (docs): `docs/perf-budget.md` (the budgets), `docs/content-guide.md` (how to add buildings,
interiors, characters and activities, with the pub as the worked example), `docs/expansion-plan.md` (a staged plan and
ideas to choose from).

## R12.4: no freeze on the way to the pub, a fair Split the G, pub sounds, lit nights, small windows (2026-11-07)

**Fixed**
- **The freeze walking to the pub:** the pub's insides used to be built the moment you came within 100 m, about at the first road from the fort, in one frame of nearly 4 s on a slow machine.
  - Now it's built while the city loads, and its two floors are only drawn when you could see them.
  - On the test box the walk's worst frame went from 2.5 s to 1.4 s, and the pub's views draw up to 40% fewer meshes.
  - Loading takes a little longer instead.
- **Pool:** a newer shot that finished while you were still watching an older one used to vanish. Shots now wait in line and play in order.
- **Pool stand-up:** after your shot the camera holds for a moment, then rises smoothly back to you with the table still in view. Moving hands control straight back.
- **Darts:** after your third dart you step back from the oche as soon as it lands. A dart thrown at the other board no longer holds up yours.
- **Leaving a game** you joined over the internet no longer tries to reconnect you a few seconds later.

**Changed**
- **Split the G (Blake's choice: "visible G, fair & skilled"):**
  - The G faces you.
  - One smooth drink, with no hidden surges.
  - When you put the glass down the head settles a touch further, the same way every time, so the trick is letting go just above the bar.
  - Perfect is within 1.5 mm (the gold bar is exactly that thick), close within 5 mm.
  - Same prices: $6 a pint, $15 for a perfect, your $6 back for a close.
  - The result's marked on the glass.
- **Sound:**
  - Pool: a woody cue strike, sharper ball clicks, cushion thumps, and a ball dropping and rattling down the pocket.
  - Darts: a thwack when the dart lands, a ding for a treble, double or bull, and a clatter for a miss.
  - Split the G: swallows, the glass going down, the head fizzing, then a cheer, an "ooh" or a groan.
- **Night:**
  - The pub has five lamps: the bar, the fire (it flickers), the pool tables, the darts and the upstairs bar. It's darker and warmer, with light where you play.
  - Warm light spills onto the pavement from the door and the bay windows.
  - The street lamps' pools of light show on the pavement now; before, they were hidden under it.
  - Performance mode keeps the old look.
- **Small windows (800×600, 960×540):**
  - The controls line folds to "H: controls" after 20 s, and H opens it.
  - While you drink, the slots step aside.
  - The pool and darts rules don't pop up over the table; press H for them.

## R12.3b: pool shots play out, timers tell the truth, traffic keeps moving, pavements join cleanly (2026-11-07)

**Fixed**
- **Pool shots skipping:** sometimes the balls jumped straight to where they stopped. There were three causes:
  - The game's shared clock is sent rounded to 0.1 s. About 1 shot in 4 began just after a rounding step, looked 599.9 s old, and started at its last frame.
  - Shot numbers start again every game, so the first shot of a new game with the same number as one you'd already watched was skipped.
  - A black on the break re-racked with the shot count back at 0.

  Now each shot has its own name (game + shot), the timing copes with the clock wrapping and rounding, and a window that falls behind plays the shot from the start a bit faster until it catches up. If your tab was in the background and a whole shot came and went, it's replayed quickly. If more than one did, the game tells you how many you missed.
- **Your turn waits for the replay:** you step up to the table only once your window has finished showing the last shot.
- **Countdowns:** the shot and throw clocks, the "reconnecting" and "walked off" timers now count down on screen. They used to freeze until something else happened at the table.
- **One game finishing doesn't touch another:** a game ending at table 1 (or a board) used to pull you off your cue at table 2, or close your menu.
- **Ball in hand:** the white now stays where you put it while you aim. It used to jump back, away from the cue.
- **Pockets:** the holes in the cloth sit exactly where the balls drop. The middle ones used to start 2 cm out on the playing surface. You can also no longer see through the pocket cups to the cloth.
- **Police jams:** patrol cars and ordinary cars used to sit nose to nose, each waiting for the other, and within a minute the jam spread over the whole city for the rest of the game.
  - Police cars now drive in the lanes with everyone else. With the siren on they get through junctions first and pick their way to you.
  - A car that drops an officer off stops in its own lane, waits about 8 s and moves on, circling the area.
  - No more clipping through cars, driving on the pavement or blocking a road for good.
- **Two cars merging into the same lane** at the same moment no longer drive into each other.
- **Pavements:** they used to overlap or clip:
  - round the roundabout the square pavement ran 0.6 m into the curved pieces, at the same height, so it flickered;
  - along the two diagonal roads a smooth strip sat 2 cm above the stepped pavement you actually walk on;
  - beside some kerbs there was a thin strip with no pavement.

  Every piece is now cut to meet the next edge to edge, at one height, and the ink line only draws the kerbs, not every join.
- **The HUD:** the "SOLO SCAVENGE / Press ENTER to start" card no longer stays up for the whole game.

**Changed**
- **Pool and darts HUD:** a compact panel in the top-right corner while you aim, showing:
  - who's playing and whose turn it is;
  - the colours left, or the darts scores;
  - the clock, and your power or steadiness;
  - the keys in one line.

  The full instructions show for your first two games, then with **H**. While you aim, the home arrow, cash list and inventory step aside. Health, heat and the match clock stay, because the pub isn't a safe zone.
- **Disconnects (Blake's call):** a dropped player's seat is still held 45 s. If they're still gone after that and the other player's still here, it's a forfeit, so pulling the plug can't dodge a losing bet. If both are gone, or the host's gone, the game's called off and stakes come back. Stakes are still taken and paid out exactly once.
- **Police cars arrive a few seconds later** than before, because they now drive round the corners instead of cutting across.

## R12.3: pool and darts upstairs at THE SOGGY SHAMROCK, and one 8-minute scavenge (2026-11-06)

**Added**
- **Pool on both upstairs tables:** pub 8-ball by our house rules.
  - Reds v yellows; the first pot after the break picks your colour.
  - A foul gives the other player two visits; the white goes behind the baulk line.
  - The black early, with the white or on a foul loses; the black on the break means a re-rack.
  - **Controls:** E at the table, then crouch over the cue ball and aim with the mouse. Hold the click, pull back for power and let go to strike.
  - **Aim guide:** a line to the first ball, a ghost ball, and where both go.
  - Play HUGHIE (the regular by the pool) or a mate.
- **301 darts at both oches:** double out, three darts a visit, the bull counts as a double, and busts are explained.
  - Aim with the mouse. Your hand sways gently and the ring shows exactly where the dart will land; hold SHIFT to steady it. Pints make you sway more.
  - Play BIG DINNY or a mate. The cabinet doors chalk up the scores, with a checkout hint.
- **Bets:** optional, $5–50, taken once and paid out once.
  - NPCs bet up to $20 and can only lose $40 a cycle each.
- **Spectators and players joining late** see the real game: the balls rolling, the darts in the board, the scores.

**Changed**
- **One 8-minute scavenge:**
  - **Day:** about 5½ minutes.
  - **Sunset:** 30 seconds, and you keep playing through it.
  - **Night:** 2 minutes. Fresh x2 loot appears, fort raids are on, and the cops get tougher.
  - Nothing's wiped and nothing's lost until sunrise.
- **The pool room:**
  - The tables were moved apart, so two people can shoot at once with full-length cues.
  - They're proper 7 ft pub tables now: real-size balls, real cushions and jaws, pockets you can see down into, a ball-collection window, and a low three-shade lamp.
  - New round the room: a spectators' ledge (drinks well away from the cloth), the cue rack, chalk scoreboards, house rules, league photos and a trophy shelf.
- **The darts booths:**
  - A WDF-sized board in a mahogany cabinet, lit by brass picture lights. No ring of bulbs any more.
  - A bottle-green scoreboard and leaded glass.
  - A brass oche exactly 2.37 m from the board's face, with the bull 1.73 m up.

**Fixed**
- **The darts oche** was 16.5 cm short, and the bull rings were drawn about 60% too big.
- **The jukebox's name plate** read backwards.
- **Refusals** ("Not your turn.", "Wait for the balls to stop.") reached the player blank.
- **Server-hosted rooms** didn't show the tables, boards or scores changing.
- **The table's menu** missed a quick "1" straight after E on a slow PC.

**Rules for pub games**
- **Last orders:** no new games 90 s before sunrise.
- **Sunrise:** unfinished games are called off and stakes refunded.
- **Dropped connection:** your seat is held 45 s.
- **Walking off:** going downstairs or getting arrested forfeits. Fetching a pint is fine.

## R12.2c: SOGGY SHAMROCK fixes, a hard Split the G, Big Dessie, Seamus O'Shortly and the swarm (2026-10-28)

**Fixed**
- **The pub's front door:** some pieces round the corner door were turned 90°. The red base strip ran through the middle of the doorway and a black board stuck out through the top. They run along the wall now.
- **The sign over the door:** the hood and the clock (moved to the east front) no longer cover it.
- **The A-board:** reads the right way up.
- **Upstairs clipping:** fixed the back bar's crown, the canopy's crown and a row of pendants.
- **The round booths upstairs:** they opened onto the wall; now they open onto the room, with a table you can walk round.

**Changed**
- **Split the G is hard now.** It's first person and you can't see the G until the reveal. Perfect is within 2 mm, close within 6 mm, and every pint drains at its own uneven pace.
- **Mammy Moloney is gone.** Seamus O'Shortly, a wee leprechaun, runs the pub:
  - his jobs pay a pot of gold, and now and then a big job pays the big pot;
  - he gives tips once you have 3+ aura.

**Added**
- **The swarm:** six wee buddies swarm anyone who starts trouble in the pub. They pop in from anywhere, nip at you for 8 s (never below 20 hp), then go home.
- **Big Dessie:** a drunk dancer in front of the band, with unpredictable moves.

Tests: 254 shared + 3 client unit tests; matchmaking and server smoke tests; full browser e2e 396/396 at normal speed and with 110 ms lag.

## R12.2b: THE SOGGY SHAMROCK upstairs reworked (2026-10-26)

**Removed:** the céilí (the dance floor, the rhythm game, the band and the dancers).

**Added upstairs**
- **The island bar:** a mahogany island bar under a canopy ringed with marquee bulbs. Róisín the barmaid serves, and you can split the G there too.
- **Darts:** two Flight Club-style darts booths.
- **Pool:** two pool tables, set up for pub 8-ball (reds and yellows).
- **The lounge:** chesterfields, round booths, high tables, and a second fire with wing chairs.
- **The jukebox:** three original tunes; press E for the next one.

Tests: full browser e2e 389/389 (normal and lag).

## R12.2: upstairs at THE SOGGY SHAMROCK (2026-10-24)

- **Upstairs opened:** the function room, Mammy Moloney's whiskey snug, and the corner balcony.
- **Removed:** the square plates on every character's chest (a standing rule now).

## R12.1b: THE SOGGY SHAMROCK rebuilt (2026-10-22)

- **The building:** the whole block, with a Temple-Bar-style red front, bay windows and sash windows.
- **The bar:** a horseshoe bar in glossy mahogany.
- **Inside:** four snugs, plenty of clutter, and eight drinkers.

## R12.1: THE SOGGY SHAMROCK opens (2026-10-21)

- **The pub:** an Irish pub across from the nightclub, with a live session band.
- **Split the G:** a pint mini-game; get tipsy as you drink.

## Earlier

Phases 0–5, the city redesign (C1–C6) and rounds R2–R11.5 are written up in `docs/design-decisions.md`, from the top.
