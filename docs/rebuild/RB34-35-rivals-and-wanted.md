# RB34: ARMS, ROOM AND RIVALS. RB35: WANTED

Branch `claude/rb34-arms-and-room`, on top of RB33.1. Not on `main`. Blake was away from his computer and said to keep going, so the choices marked (mine) are his to overrule.

## His notes on RB33.1
| He said | It was | Now |
| --- | --- | --- |
| "one fist closes up, but then the other arm fires" | The wind-up cocked the fist that punched LAST; the fists took turns at the moment of the punch | `Hands.cocks`: the one whose turn is next. A thing from a pocket is always the right |
| "the wrists move a little bit too much... more arm movement" | In a sprint the wrist bent through 32 degrees and the forearm swung 5.6 | The fist is locked in line with the forearm; the forearm swings 17 and the shoulder goes with it (`RUN` in `render/hands.ts`). The fist rises 2.8% of the screen each way (it was 4.4%; he had asked for 3.5% at most) |
| The drill, 65% visible | A fist the size of the handle | A smaller fist on handles, a bigger tool: 72%, still a little short of the 75% asked for |
| The lagged match test | This machine draws in software, too slowly for the 150 ms fair-grab window | `?draw=0` (`DRAW=0`): nothing is drawn. 65 of 65 at 110 ms. The three-browser folder test had the same trouble |

## Memory
What the game KEEPS in the square: **240 MB before, 117 MB now.** The peak in the stress tour (which counts rubbish not yet cleared): 363 MB, now 235. The limit we set is 400.
- 75 MB was the original pieces of the streets, roofs and fronts, copied into one batch in RB29.2 and never let go of (`layEnd`).
- 37 MB was the city builder's scratch, kept alive because the shops' insides are built later from the same place (`Geo.clear`).
- **Packed with the 15 shops and 4 landmarks to come** (`&future=1`): it keeps 167 to 184 MB. That tour's uncleared peak was 486 MB. What is really tight there: 725k triangles of 700k, and 484 MB of 512 on the graphics card.
- It didn't grow: two laps of every shop ended lower than they began.
- Same picture: `rb-same-look`, and `rb-card-reset.mjs` for a graphics card that resets mid-match. `rb-heap.mjs` says where memory goes.

## RIVAL BANDITS (`sim/rival.ts`)
Three when you play solo (Settings: sharp, usual, easy, nobody). (mine)
- A rival is a player: it sends the same keys and actions, and the match checks them the same. No extra speed, money or information, except that it knows what a shop stocks. It shares the police's path queue (`Cops.guests`).
- It picks one job at a time: shop, go home, sell, scrap, build, buy a bag, buy security, raid, guard, chase. `PEOPLE` is who they are (Sticky Vicky raids, Greedy Greg shops, Mad Mavis holds grudges); `SKILL` is how good.
- The host pays about 5 microseconds a rival a step.
- A real player always gets the seat (`Crew.leave`). They are not offered in rooms with friends: that is a question for Blake.

**`tools/rival-lab.ts` plays whole matches** with them, through the real rules. What it says, 16 to 20 matches a row:
| | Won by getting rich | Middle match | Thefts a match |
| --- | --- | --- | --- |
| Traps as they stand now | 19 of 20 | 28.3 min | 4.6 |
| No traps | 19 of 20 | 24.2 | 5.2 |
| 4 seconds a theft, not 5 | 18 of 20 | 28.5 | 4.1 |
| No raids at all | 18 of 20 | 28.9 | 0 |
| With the wanted thing | 16 of 16 | 28.3 | 4.9 |

- **4 seconds makes no difference. I had suggested it; I withdraw it.**
- One sharp, two usual and one easy: sharp won 8 of 20, easy 1.
- These are computers being sensible. They can't say what is fun.

## The traps had been in the wrong places
The lab's thieves never once met the boxing glove, the dearest of the four. Mapping every way in: it was on 2 of 12 routes or fewer from level 4 up, and at level 2 nobody trod on any of them. Now the mat fills the gate, the tape is on the doorstep and the present faces the door. A test holds each to at least 80% of the ways in (60% at levels 1 and 2). In 20 matches the glove now catches 32.

## THE WANTED THING (`sim/hot.ts`; part 10 of his Fort Wars brief)
- One a round, 25 seconds into the day. The news says what and which shop. Six, never one twice running: gold toilet, massage chair, platinum wheelbarrow, most expensive toaster, extremely important briefcase, diamond leaf blower.
- Two hands, 22% slower, no sprint. Everybody hears who has it, and every 15 s roughly where (up to 11 m out). Knock them down and it's anyone's.
- Home: $100 at once, and the thing itself sells for $250. Still out at the bell: gone. (numbers mine)
- With rivals: 5.5 announced a match, each picked up three or four times, 3.6 got home. Match length didn't move.
- `node tests/rb-hot-shots.mjs <dir>`; `test/hot.test.ts`.

## Not known
- Nobody has played any of this. Whether rivals are good company, and whether three is a crowd, needs Blake.
- Rivals don't look before crossing the road: each is run over about five times a match. I left it, because it's funny. (mine)
- They don't use trolleys, dirty tricks, the forklift or the claw machine, and they don't throw things.
