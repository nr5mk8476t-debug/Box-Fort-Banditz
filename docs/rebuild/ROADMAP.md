# Box Fort Banditz: the roadmap from RB22.7

Blake's brief of 2026-12-17 ("RB22.7 onwards: bug fixes, Fort Wars, competitive progression and the complete
gameplay loop") is summarised in `RB23-brief.md`. He asked me to own the schedule and keep this file up to date.
Newest state first; each stage gets its own doc when it starts.

**The objective:** "a complete, playable and winnable multiplayer match" that his friends replay after work.
The cycle: **Scavenge → Escape → Bank → Sell or Salvage → Upgrade → Defend → Repeat.**

## Blake's plan from here (2027-01-01): this is the order, over anything older below

| Update | What it is for |
|---|---|
| **RB43.1** | THE VOICE OF TRASHINGTON: Buck Boxley, bug fixes, making room, polish (`RB43.1-the-voice-of-trashington.md`) |
| **RB43.2** | BUCK GOES LIVE: his second take, a broadcast about every 15 seconds, jingles, music for what you are doing, the city's own noise (`RB43.2-buck-goes-live.md`). It did some of RB44's work: what is left there is voices for the police and shopkeepers, impacts, footsteps |
| **RB43.3** | WELCOME TO TRASHINGTON!: the show before a match, READY, the grand countdown, and one shared news desk in place of the chatter every 15 seconds (`RB43.3-welcome-to-trashington.md`). His new Buck recordings are still to come |
| **RB43.4** | THE BUCK-A SHOW: Voice A in the lobby, the tutorial and the countdown; the host starts it and everybody sees it together (`RB43.4-buck-a-show.md`). Scenes 2 and 3 are still to be recorded |
| **RB43.5 / RB43.6** | The tutorial in sixty seconds, all of it voiced; and Blake's own music, now and then (`RB43.5-sixty-seconds-and-a-tune.md`). The pursuit, suspicion, banking and recap tracks wait for his word |
| **RB43.7** | Radios in the shops, and the street's own sounds: footsteps that match the ground, bushes, fences, hauling (`RB43.7-store-radio.md`). More of RB44 done early: what is left there is voices, slide scrapes, the forklift and the gates |
| **RB43.8** | Slides, drags, police and shopkeeper voices; shopkeepers' body language; reliability and memory (`RB43.8-you-can-hear-it-coming.md`). Nearly all of RB44 is done: what is left is the player's own noises, the gates, the forklift and the alarms |
| **RB44** | Sound, all of it: police voices, shopkeeper voices, impacts, footsteps, the city's own noise |
| **RB45** | The economy, and the Filthy Rich loop properly finished |
| **RB46** | Forts: making one yours, upgrade pathways, home security, lockpicking |
| **RB47** | The first major landmark, with thorough performance testing |
| **RB48** | A second complete way to win |

The four ways to win he has approved: **Filthy Rich** (built), **Mayor of Trashington, Cardboard Empire, Ultimate Collector**. The Great Heist is NOT approved. Don't start a later row early.

## Where things stand

**A second track runs alongside this one from 2026-12-18:** presentation, menus and audio, stages A1 to A11, in
`A-presentation-and-audio.md`. A6.1 (the audio engine after his review) and A3 (THE SIGNPOST main menu) are done (2026-12-19). He asked that the
six fort levels (RB23.1) NOT start until he has judged the menu.

| Stage | What | State |
|---|---|---|
| RB22.7 | The second review's eight findings; wire and host measurements; the two-browser city check | DONE (2026-12-17) |
| RB23.0 | **A first winnable match**: rounds, ten-second banking, loss at the bell, the scoreboard | DONE (2026-12-18): needs his play |
| RB23.0.1 / .2 | A review's six match bugs; net worth scoring; THE GOLDEN DUCK sudden death | DONE (2026-12-19) |
| RB23.1 | Fort architecture: six levels, solid, bought with cash at your fort's board (block-out art; placeholder prices) | DONE |
| RB23.2 | Banking by standing in your fort (10 s, anywhere inside your fence), the stash on display (real models, overflow in crates) | DONE |
| RB23.3 | Secure storage (the safe: done in RB32), upgrade costs from an economy simulation (RB31.2) | DONE |
| RB24.1 | The round: day 5 min, night 3 min, preparation 2 min; countdown start; warnings | (its clock arrives in RB23.0) |
| **RB24.2 = RB32** | Night robberies of forts, and the safe (`RB32-night-raids.md`) | done on its own branch; wants a match with friends |
| RB24.3 | Preparation phase, the round summary and its silly awards | then |
| RB25.1 | Crafting and equipment slots (from what RITA sells now) | then |
| **RB25.2 = RB33** | Home security, a first four (`RB33-home-security.md`) | done on its own branch; wants a match with friends |
| **RB33.1** | Fort Wars refinement, arms, held things, folder and map (`RB33.1-refinement.md`) | done on its own branch; wants a match with friends |
| **RB38.1** | Combat, hauling, TNN round-up instead of the preparation, economy measured, small shops (`RB38.1-polish.md`) | done on its own branch; wants a match with friends |
| **RB38.2** | The loot loop: cheap things for pockets, one prize dragged home; hauling, protection and shut-tab fixes (`RB38.2-loot-loop.md`) | done on its own branch; wants a match with friends |
| **RB39** | OPEN FOR BUSINESS: six more small shops (two with an upstairs), the older six improved, mornings without a prize, rules for being upstairs (`RB39-open-for-business.md`) | done on its own branch; wants a match with friends |
| **RB39.2** | THE SECOND LOOK: an outside review of RB39.1, each finding reproduced first: the posh alarm, two stars for a prize, honest failure messages, posh shops worth the walk, six rooms less alike, the memory figures put right (`RB39.2-second-look.md`) | done on its own branch; wants the BENCHMARK on Blake's PC and a match with friends |
| **RB39.3** | SAME CITY, EVERY SCREEN: a hunt for bugs by machine: four screens against the host, every card in the city against what E does, every fort level hauled in and out of (`RB39.3-same-city.md`) | done on the same branch |
| **RB39.4** | TWELVE DIFFERENT SHOPS: the six older small shops each get their own ceiling, lamps, counter and sign (`RB39.4-twelve-different-shops.md`) | done on the same branch |
| **RB39.5** | CRIME & CONSEQUENCES: the outside review's three bugs, a proper police station and evidence room, staff and police who go round things, first-try pickup (`RB39.5-crime-and-consequences.md`) | done on `claude/rb39-5-crime-and-consequences` |
| **RB40 to RB42** | THE OLD PRECINCT, BRINGING TRASHINGTON TO LIFE, TROUBLE IN TRASHINGTON (made on Duet) | done, each on its own branch |
| **RB43** | A CITY WITH CHARACTER: his playtest's bugs, crime with consequences, oddities, passages, architecture (`RB43-a-city-with-character.md`) | done on its own branch; **next: a match with friends** |
| **RB34** | Arms, memory halved, rival bandits for solo, traps moved (`RB34-35-rivals-and-wanted.md`) | done on its own branch; wants Blake's play |
| **RB26.1 = RB35** | The citywide WANTED item | done, same branch as RB34 |
| **RB35.1** | Refinement: arms, rivals, the wanted thing, the map, the hitch on upgrades (`RB35.1-refinement.md`) | done on its own branch; **next: a playtest with friends, then a low-end shop in the north-west** |
| **RB36** | Room on the graphics card, rivals who throw things, six more goods, a hint for slow computers (`RB36-room-and-rivals.md`) | done on its own branch; next: Blake's playtest, and his yes or no to the north-west shop |
| **RB37** | Private forts, lockpicks, Dave's new counter, the night shift, Brock's flashes, and the permanent art direction started on RIVET's outside (`RB37-night-shift.md`, `art-direction.md`, `art-audit.md`) | done on its own branch, except art phases C to E; next: a playtest with real people, then the art of the city's streets |
| **RB38 (D to H)** | Bins you can punch, six small shops, lighter forts (`RB38-every-street.md`, `RB38-amendment-brief.md`) | done on its own branch; **stages A to C (knock-downs, TNN round reports, full-size merchandise) wait for the first RB38 brief, which never arrived** |
| RB26.2 | Random events (one or two a round) | then |
| RB26.3 | Aura and bought challenges | then |
| **RB27.0** | Central Square, a walkable grey-box (its own branch; `RB27-central-square.md`) | waiting on Blake's walk |
| **RB27.1** | Interior streaming and memory (`RB27.1-room-to-grow.md`) | done, on the same branch |
| **RB28** | Central Square 2.0: the clock tower and its four merchants (`RB28-clock-tower.md`) | done on its own branch; waiting on Blake's walk |
| RB28.1 | Stabilising the square (parked on its own local branch) | waiting on two answers from Blake |
| **RB29** | The architecture of Trashington (`RB29-architecture.md`) | approved and city-wide on its own branch; next: the four real shops' outsides |
| **RB29.2** | Room made, and a packed trial city (`RB29.2-will-it-fit.md`) | done; wants a report from Blake's PC |
| **RB30** | THE FILTHY RICH UPDATE: the first way to win, the Wealth forts, a new interface, stutters (`RB30-filthy-rich.md`; it also does RB24.3's awards and RB23.3's costs) | done on its own branch; wants a match with friends |
| **RB31.1** | THE CARDBOARD FOLDER: three pages, the fort wishlist, a quieter HUD (`RB31-cardboard-folder.md`) | done on its own branch; wants Blake's three reference pictures and a first-time player |
| **RB31.2** | THE ECONOMY: one file of numbers, 77 new goods, win at level 5 + $2,000 (`RB31.2-economy.md`) | done on its own branch; Blake to decide whether level 6 needs less cash |
| **RB31.3** | ARMS, the folder in your hands, the folding map (`RB31.3-arms-and-map.md`) | done on its own branch; concept approved, its graphics are not |
| **RB31.5** | THE SCRAPBOOK: the folder's look (`RB31.5-scrapbook.md`) | done: waiting for Blake's verdict |
| next | The second pathway (Builder, Mayor or Collector): Blake's pick | after his playtest |
| later | The mayoral campaign and the win | then |
| RB28 | More city and businesses | last |

## His answers (2026-12-18)

1. Build order: **the winnable match first.**
2. Until the campaign exists, the winner is **the richest after the last round** (cash + what the stash would sell for).
3. Round length: "Can we bring it down to **3 minute days and 1 minute 30 nights**" (not the brief's 5 and 3). He did
   not say how many rounds or how long the preparation is: I set SIX rounds and ONE minute (about 32 minutes), in
   `ROUNDS` (`main.ts`) and `HostSession`'s `match` option. To confirm with him.
4. Loot still carried when scavenging stops: **lost.**

## What I would change in his order, and why

1. **A winnable match first (RB23.0), before the fort art.** His own suggestion: "an early, simplified playable match
   with a temporary victory condition". Everything else (how long a round should be, what things should cost, whether
   raids are fun) can only be tuned once four people can play a match to an end. RB23.0 is small because most of it
   exists: the host's clock, banking, selling, salvage, the BUY stall. It needs the three phases on the host's clock
   (with the countdown start and the 60 / 30 / 10 s warnings), standing-in-your-fort banking, a scoreboard and a
   temporary way to win. Fort levels then land INTO a game that already ends.
2. **The round clock moves from RB24.1 to RB23.0**, for the same reason. RB24.1 keeps the polish (the evening
   transition, music, ready-up).
3. **Costs come from a simulation, not a table.** His proposed upgrade costs are a starting point. Before RB23.3 I
   will run the economy tool he asks for (1, 2 and 4 players sharing the SAME shelves, emptied shelves, raids, cash
   against salvage) and show him what a round really yields.
4. **Traps before crafting is tempting but waits**: traps need raids (RB24.2) to mean anything, and crafting needs
   materials to have a second use (RB23.3 is their first).

## Things in the brief that touch what exists (decisions to confirm with him)

- **Banking** today is one press of E on your mat. The brief makes it ten seconds stood in your fort, with a bar, and
  includes what is on your trolley or forklift. A forklift is 2.5 m long: each fort needs a marked bay it can back
  into (checked in RB23.2).
- **The clock** today is day 180 s + night 90 s, and shops restock every morning. The brief's round is 5 + 3 + 2
  minutes. A 30 to 45 minute match is then three or four rounds: not enough rounds to climb six fort levels and run a
  campaign unless levels are cheap or the match is longer. This is the first thing the economy simulation must answer.
- **Staff, cops and heat carry across phases?** In preparation "hostile player interactions" are off; I will also
  stand the police down and clear stars at the start of preparation unless he says otherwise.
- **Six fort levels x four plots** must hold the budgets. The roundabout from above is 578k of 700k triangles today,
  and all four forts are in that view. A level-6 fort gets a triangle allowance (to be set in RB23.1, about 6k each)
  and one or two draws.

## Standing rules for every stage (his Part 14 and 15)

- Budgets stay 250 draws and 700,000 triangles and are never raised to fit a feature. Every report says what was
  measured and that this box renders in software.
- The host decides; every ownership change is checked; nothing is duplicated; joining late and dropping out mid-action
  are tested.
- Before a major system: what exists, what is reused, the design, the cost, questions for Blake, how "done" is
  measured. Commit tested work often. Real screenshots; clips where they can be made (`tests/rb-clips.mjs`).
- Tools that now exist for this: `rebuild/tools/net-report.ts` (wire bytes by message, host tick time),
  `tests/rb-city-net.mjs` (two browsers on the city), `tests/rb-cost.mjs` (a view's cost mesh by mesh).
