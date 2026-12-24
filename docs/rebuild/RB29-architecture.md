# RB29: THE ARCHITECTURE OF TRASHINGTON (stage 1: the sample streets)

Branch `claude/rb29-architecture` (from RB28's clock tower). NOT on `main`. **Waiting on Blake's review before it goes any further than the sample.**

Blake: "take the architectural language, visual richness, material quality and personality of the town centre and extend it throughout the entire city...
Do not immediately rebuild the entire city... Allow Blake to review the visual direction before applying it throughout Trashington."

- `?arch=1` = the SAMPLE: the south avenue from Central Square to the posh end, both of its junctions, the ring streets either side, and one back alley.
- `?arch=all` = every ordinary building in the city, for MEASURING only. It hasn't been looked over street by street.
- Nothing = the city exactly as it was (a test compares them piece for piece). An invite link carries the look.

## The direction
A borough built in the 1890s, patched ever since. ONE kit everywhere; what changes with money is the stone, the ironwork, the paint and the upkeep.

| | LOW | MID | HIGH |
|---|---|---|---|
| Brick | red, burnt orange, brown, plum-brown | mostly red and orange, with teal, green, navy and purple painted fronts | oxblood, navy, emerald, plum, sandstone, charcoal |
| Trim | worn brown stone | warm sandstone, green-black iron | pale-gold stone, emerald iron, gold |
| Windows | flat stone heads, some boarded, some barred | arched and square, flower boxes, curtains | round arches with stone surrounds, pediments |
| Fronts | crooked signs, patched awnings, shutters, CLOSING DOWN | food and craft shops, striped awnings, tables outside, planters | display windows, gilded columns, topiary, a two-metre red carpet |
| Up top | water towers, aerials, chimneys | turrets with copper hats, chimneys, water towers | slate storeys, turrets, gilded cornices |
| Extras | fire escapes, washing, air-con boxes, bin bags, newspaper boxes, graffiti | balconies, some fire escapes, bays | balconies, bays, door surrounds with lanterns |
| Heights | 2 to 4 floors | 3 to 6 | 4 to 8 |

- A long wall is a ROW: houses about 7.4 m wide, each with its own brick, paint, shop and roofline.
- Where two streets meet, a middling or posh building gets an eight-sided corner turret.
- A wall facing a narrow gap is the BACK of something: barred windows, shutters, pipes, a door nobody paints, fire escapes, one lamp.
- Notices: STRUCTURALLY ACCEPTABLE SINCE 1904, INSPECTED BY DODGY DAVE, WE'RE GETTING AROUND TO IT, NO LOITERING LOOTING OR BELLY SLIDING, THREE MAYORS, VOTE
  MCMONEY; TRASHINGTON RACCOONS, LAST WON 1911; the DAILY SCRAP: DUCK DENIES IT ALL.

## The kit
- `sim/archi.ts` decides and places. `render/archiart.ts` paints the ARCHITECT'S SHEET (one 2048 x 2560 picture, painted in code).
- The rule: **what changes a building's outline is real; what you only ever see face on is a picture.** A window with its arch, sill, shadow and curtains is
  2 triangles. Cornices, bays, balconies, awnings, columns, turrets, chimneys and fire-escape landings are real.
- Railings are see-through pictures. Lamplight in windows is in the picture too: it glows after dark and costs nothing. No new lights.
- **Nothing in the kit is solid.** A test checks that everything you can walk into is where it was, in the sample and in the whole city.

## What it costs
The game's own stress test (eight stops, four bandits), on this box, which draws in SOFTWARE: triangles, draws and memory are real; the times only compare with each other.

| | Before (three runs) | Sample | Whole city | Budget |
|---|---|---|---|---|
| Most triangles | 689,433 to 696,245 | **636,162** | **732,734 (4.7% over)** | 700,000 |
| Most draws | 182 | 192 | 217 | 250 |
| Graphics card | 297 MB | 345 MB | 388 MB | 512 MB |
| Browser memory, peak | 188 to 281 MB | 260 MB | 278 MB | 400 MB |
| Frames a second (software) | 3.4 to 3.6 | 3.7 | not comparable (it shared the machine) | - |
| Host's work per step | 0.24 to 0.27 ms | 0.21 ms | not comparable | - |

Triangles, by stop: before | sample | whole city:

| Stop | Before | Sample | Whole city |
|---|---|---|---|
| Central Square | 637k | 539k | 679k |
| Busy streets | 678k | 610k | 704k |
| RIVET HARDWARE | 696k | 607k | 733k |
| BASS & DISORDER | 519k | 447k | 578k |
| Round the clock tower | 685k | 636k | 727k |

**Why the sample is cheaper than what it replaces:** each block of the city is stored so that detail can be left off with distance. Past 58 m the thin outlines
go (under a pixel wide at 1080p); past 100 m the heavy ones and the small trims go. This is ON ONLY with the new look (`thinOut` in `render/geo.ts`), so part
of the saving comes from that and not from the kit. In some close views the kit costs more: looking down the avenue is 154k against 122k.

**Spreading it over the city:** the first version came to 1,025,913. Cheaper shrubs and the distance steps brought it to 732,734. The last 33,000 must come off
BEFORE it is rolled out, and landmarks and thirteen more shops need room too. Next savings, in order: join the quiet backs of blocks, a plain
version of a block past 100 m, and fewer trims on walls nobody walks past. No budget has been raised.

## Tests
- `rebuild/test/archi.test.ts` (7, new): the rest of the city is unchanged piece for piece; nothing solid moved; break ids agree; no pale walls; every picture exists.
- Square, counters and the above with the new look on: 20 of 20.
- Yard suite 171 pass, 14 fail; city suite 146 pass, 31 fail, the same with the look on and off. Every failing name was already failing on RB28.0; none is new.
- Browser, with the new look on: streaming (including a lost graphics card), two players in two shops, and the square's shops, stash and match clock: all pass.
  (One time limit in the streaming test failed once while three browsers shared the machine; it passed alone.)
- With the look off, eleven fixed views match RB28.0 to within the ordinary movement of pedestrians between two runs.
- Not run: `rb-e2e` (it stops at "the friend runs north" on old and new code alike). Not tried: a real graphics card.

## A real fault found on the way
A shop's breakable back grate was numbered by how many pieces the city had been built from. Two players with different looks would have disagreed about which
grate broke. The numbers no longer depend on decoration (`emitShop` in `sim/parts.ts`), and a test covers it. Also: the stress test's page used to drop
`square`, `stream` and any other switch from its link; it keeps them now.

## Not in the sample yet
- Flickering signs in the low district; fountains, gardens and street trees in planters in the high and middle ones; cracked or patched paving.
- The four real shops' outsides are untouched (below), and so are BELL DELI and LAST STOP VIDEO, whose white window panes now look plain next to the kit.
- The old towers in the skyline and the landmarks are untouched, so the hotel looms behind the sample as a plain slab.
- Same-looking shop windows: there are three kinds. More are cheap (a picture each).

## Proposed, not built: the real shops' outsides
- **RIVET HARDWARE:** a converted warehouse: red brick between exposed green steel, tall small-paned windows, the loading door as it is, a saw-tooth roof line.
- **BASS & DISORDER:** its red-timber front stays exactly as it is; two floors of flats in the kit's brick go on top, with a vintage hanging sign.
- **BEARLY LEGAL:** keeps its teal corner, red steel, claw-machine window and bear. Only a cornice and a brick base from the kit.
- **BOWL MOVEMENT:** keeps its colours; a brick upper storey and a projecting marquee with bulbs.

## Proposed, not built: the landmarks
Each keeps its own outline, and none is a bigger clock tower.
- **Casino:** a 1900s music hall wearing 2003's signage: a curved marquee, too many bulbs, brass doors.
- **Hotel:** a wedding cake: rows of balconies, a glass-and-iron canopy, a steep slate roof with round windows.
- **Bank:** squat and heavy: six fat columns, tiny windows, iron gates, one more padlock than makes sense.
- **Museum:** wide steps, a long row of tall windows, statues of people nobody remembers.

## Questions for Blake
1. Is this the look? Is anything too much, or not enough?
2. Is the LOW end scruffy enough, or should it have more clutter, graffiti and broken things?
3. How colourful should the MIDDLE be? It's now about 6 brick fronts to 4 painted ones.
4. Corner turrets: every good corner, or only some, so they stay special?
5. After approval, which goes first: the rest of the streets, or the outsides of the four real shops?
