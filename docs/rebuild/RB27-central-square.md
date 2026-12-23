# RB27: TRASHINGTON CENTRAL SQUARE

Blake's brief, 2026-12-23, with his "Concept B" picture. This file is the brief, his answers, the plan and what is measured.
His words win over anything here. **Nothing goes to `main` without his approval.**

## The brief, in short
"The heart of Trashington... the most recognisable location in the entire game": a historic public park taken over by
ridiculous cardboard entrepreneurs. A large rectangular park; four equal fort plots; four main ways in; EIGHT permanent
merchant pavilions, each known from a distance by an ENORMOUS ROOFTOP OBJECT; a four-sided Victorian CLOCK TOWER that is
also the TV station TNN; roads round the outside. Terracotta brick, dark green ironwork, gold trim, ornamental fences,
warm lamps, bunting, stylised trees. Preserve prices, recipes and rules unless separately approved. All six fort levels
stay; test with FOUR maximum forts; no meaningful head start for anyone. Optimisation is a major priority, without losing
the cartoon look.

## His answers
1. **Engine:** the BROWSER game, not Godot.
2. **Size:** about 88 x 88 m, in the roundabout's place.
3. **The merchants' jobs:** PENNY PINCHER sells loot. SCRAPPY STEVE scraps for materials. DODGY DAVE fort building and upgrades.
   BIG BACKPACK BARRY carrying gear. PROFESSOR BONKERS inventions and rocket parts. SHIFTY PETE pranks, traps, sabotage.
   INDIANA BONES rare treasures. MAYOR MCMONEY reputation and campaigns.
4. **All eight work from day one:** no empty screens, no "coming soon". Bonkers: three cheap, useful, slapstick inventions made
   from existing materials. Bones: appraisal, rotating premium buying requests, treasure hunts. McMoney: funny council
   contracts and SIDE QUESTS for cash and, where it means something, reputation: **his priority**, because scavenging is
   nearly all there is to do now, alone especially. Each: own dialogue, idle moves, sounds, goods. Modular; reuse what
   exists; nothing expensive simulated all the time. NOT yet: the full rocket, Ultimate Collector or election.
5. **Dave:** you pay him; the building gag happens at your fort. The board at home only shows level and price.
6. **RITA** becomes a TRAVELLING bargain seller: a different place each round, limited stock, cheap materials, second-hand
   gear, mystery boxes; TNN says where. **The man in the coat** stays in his alley as THE FENCE: dear, rare, risky black-market
   goods Pete doesn't sell, burglary gear and contracts as those systems arrive; maybe night only.
7. **People:** the beans stay. The picture is the reference for the place, not the characters.
8. **Clock:** one big hand goes round once a round, over painted day and night; exact seconds on the screens.
9. **TNN:** real events now (fort upgrades, legendary finds, the lead, jailbreaks, stolen forklifts, chases, round ends);
   campaigns, rockets and burglaries when they exist. Full show on the tower, a small headline banner for everyone; at least
   45 s apart, big news first, small news dropped. Brock talks GIBBERISH with captions. News says WHAT, never WHERE, nor exact
   cash or stash. (Rita's whereabouts are the exception: that is an advert.)
10. **Edge arcades:** the four ways in, dressed as shallow scenery, clearly not shops.
11. **Fighting:** while scavenging, full slapstick and dropped-loot theft, but merchants and people using a counter are
    protected and no offensive traps at counters. In the preparation the whole square is safe (moving about and comedy stay).
    TNN's stage is protected during official events.
12. **Queens, fictional:** red, white and blue bunting is kept, with boxes, crowns and bandit masks instead of national symbols;
    THE TRASHINGTON RACCOONS are the main team; a decorative elevated railway far off if it is cheap (no trains). Made-up
    businesses, papers and streets everywhere, with running jokes between them.
13. **First:** a walkable grey-box, approved before any detail.

## RB27.0: the grey-box (`rebuild/src/sim/square.ts`; `?square=1`; off = the city as it was)
- **The plan.** Park 70 x 62.8 m, an 8 m road round it, 3 m of pavement. A plot 24 x 16.4 m in each corner. A 30 m strip across the
  middle: the tower, and merchants in two rows facing each other. The north and south ways in are 22 m wide between plots.
- **Why not quite square:** RIVET HARDWARE's wall stands at 42.4 m south. A square's corners also reach where a circle's
  don't: ordinary buildings there are cut back or gone. No shop, landmark or the station is touched (tested).
- **Merchants:** the four everyone needs (sell, build, gear, scrap) stand nearest the middle, so nobody is far from any.
- Selling at PENNY's and RITA's stock at BARRY's work now. The other six are shapes. Dave isn't wired: use your own board.
- `test/square.test.ts` (`BFB_MAP=city BFB_SQUARE=1`), `node tests/rb-square-shots.mjs <dir>`; in play, L steps all four forts
  through the six levels.

### Measured walks (seconds at an ordinary run, from inside each fort's door, four mansions standing)
| To | Fort 1 | Fort 2 | Fort 3 | Fort 4 |
|---|---|---|---|---|
| Penny Pincher | 6.3 | 2.5 | 6.6 | 3.9 |
| Dodgy Dave | 2.6 | 5.9 | 3.7 | 6.9 |
| Big Backpack Barry | 3.8 | 6.6 | 2.5 | 6.3 |
| Scrappy Steve | 6.9 | 3.7 | 6.0 | 2.6 |
| Average of all eight merchants | 5.3 | 5.1 | 5.1 | 5.3 |
| Average of the four ways out | 8.6 | 8.5 | 8.5 | 8.6 |

Nobody is luckier overall. For any ONE merchant the worst head start is 4.4 s (to Penny or Dave).

### Measured cost (four Mayor's Mansions; the test box draws in software, so only the counts mean anything)
From overhead 87 draws, 408k triangles; from above the south road 93, 536k; at your gate 104, 486k; in the middle 88, 382k; between the
merchants 86, 350k; the south way in 99, 467k; inside your fort 111, 497k; across the four forts 92, 455k. Shadows add 13 to 33 draws.
Budgets: 250 draws, 700k triangles. Memory 243 to 256 MB against a budget of 250, so AT the limit. No frame rates: they need Blake's PC.

### Known in the grey-box
Two taxis can overlap at the park's south-west corner; from right beside the tower its clock is above your view; an inner pavilion
stands between each gate and the tower (its back now has its sign on, and Dave's hammer lies low so the clock shows).

## Risks, as developer and design director
- **Too much at once.** Eight new interfaces, a quest system, a TV show and new art are several updates, not one.
- **The memory limit** (250 MB) is already reached. The square must be paid for by trimming something.
- **RB26.0's failing tests** (45) must be sorted before new rules are stacked on top.
- **Names:** INDIANA BONES is close to a famous film character and TNN was a real TV network. Fine among friends; think again
  before selling the game.

## Proposed order
27.1 the finished square (look, tower, eight pavilions) with sell, scrap, build, gear and tricks working · 27.2 TNN and Brock ·
27.3 MAYOR MCMONEY's jobs · 27.4 Bonkers and Bones · 27.5 Rita on the road and THE FENCE.
