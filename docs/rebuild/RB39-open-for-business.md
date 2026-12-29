# RB39: OPEN FOR BUSINESS (stage A: the review's bugs, and where we start from)

Blake's brief, word for word: `RB39-brief.md`. Branch `claude/rb39-open-for-business`, on top of RB38.2 (`12b84e0`, the commit the review read; nothing had been added to it since). Not merged to `main`.

**This is stage A of seven.** No new shop is built yet. Stages B to G (the six shops, the older six, the districts, the economy) wait on Blake's answers to the questions at the end.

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

## Questions for Blake before stage B

1. **Art for 36-odd new prizes and pocket things.** Each needs a model. RB38.2's were built in code (`goods.ts`). The same again, or are some coming from the asset chat?
2. **Where the six go.** I'll propose sites from the map with walked times from all four forts, as a picture, before building. Any street you already want one on? (The south-east fort has the least near it today.)
3. **High-end shops need a high-end street.** The outer band is the posh one and nothing small is open there. TICKED OFF and THE UPPER CRUST out there means a long haul with a grandfather clock. Is that the point, or should "high-end" sit on the mid ring's best corners?
4. **Two storeys in a small shop.** FLASH IN THE PAN upstairs studio and TICKED OFF's mezzanine: real floors you climb, as in the music shop. Agreed that each is a room, not a hall (about 4 x 5 m)?
5. **Budget.** Six small shops at 30,000 triangles is the allowance RB38 set. The detail you describe (15 clutter groups, signs, a joke) fits if most of it is painted on one sheet a shop, as the small shops' is now. If a shop needs more, I trim elsewhere rather than raise a limit. Agreed?
6. **Upstairs as a hiding place.** Leave it (police give up at the stairs), teach the police stairs (real work, and host cost), or have staff upstairs raise the alarm?
7. **A valuable prize every morning?** The brief suggests some small shops sometimes have none. My proposal: each small shop's prize place is bare one morning in four, never two shops on the same side of town at once. Yes?
8. **The wedding cake and the golden grandfather clock as legendaries.** Small shops can't hold a legendary today. One each, at the odds the toy shop has?
9. **Banking line.** A hauled thing banks when its middle is inside your fence. Too strict, too easy, or right?
