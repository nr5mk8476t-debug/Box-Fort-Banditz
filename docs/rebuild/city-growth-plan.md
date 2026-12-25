# How the city grows without slowing down (RB35.1)

For Blake: the plan for adding about 15 shops, four landmarks and more detail. Read with `rebuild/src/budget.ts`, `RB27.1-room-to-grow.md` and `RB29.2-will-it-fit.md`.

## The three limits, in the order we will hit them
1. **Graphics memory** (512 MB): 402 today, 484 with everything packed in. The tightest.
2. **Triangles in one view** (700,000): about 600,000 today, 725,000 packed. Tight in one place only: Central Square, where you can see furthest.
3. **The host's processor**: comfortable today. It pays for all four players at once, wherever they are.

Draw calls (110 of 250; 149 packed) and browser memory (167 to 184 MB kept when packed, limit 400) have room.

The packed city is stand-ins that weigh what finished shops should weigh. It says what a full city would COST. It isn't finished content, and it leaves out new systems (a presidential race, a rocket, more people).

## What each new place may spend
| | Triangles inside | Memory for its shape | Its own pictures |
| --- | --- | --- | --- |
| Low or mid shop | 90,000 | 10 MB | 5 MB, and let go of with the shop |
| High shop | 110,000 | 12 MB | 5 MB, the same |
| Landmark | 220,000, as rooms, half in view at most | 24 MB | 11 MB, room by room |
| Fort, any level | 40,000 | 4.5 MB | none of its own |

These are not to be spent all at once. Buildings hide each other, and a shop's inside is only built within about 70 m of you, so what matters is the worst PLACE to stand. `rb-stress.mjs <out> "&future=1"` finds it: run it before and after each new place.

**New: pictures.** Bowl Movement and Bearly Legal each keep big pictures of their own on the graphics card all match (32 MB the two together). Two shops can. Fifteen can't: that alone would be about 240 MB. So from now on:
- signs, labels and posters go on the city's one shared sheet, or in the shop's own colours with no picture at all;
- a shop that must have its own gets one small sheet, loaded and dropped with its inside;
- **(RB36) done for these two:** `render/picture.ts` keeps a quarter-size copy everywhere and brings the full one in, a slice a frame, near the shop.

## Rules that keep it cheap
- **Share.** One paint for the whole city, one mesh for each kind of loot however many there are. A new material is a new shader: ask why first.
- **Insides come and go.** Built in slices before you can see them, dropped well after you leave. A landmark is several insides, so you never hold a whole one.
- **Far off means simple.** No thin outlines past about 52 m, no heavy ones past 100 m, simple people past 24 m. All of it is already under a pixel wide by then.
- **Loot from across the street.** In the packed city the biggest single thing in the worst view is loot seen through shop windows (235,000 triangles). The next step, when we need it: past about 40 m a shop window shows a few large things and not forty small ones. That is a change you could see, so it's Blake's call.
- **Never merge districts** into one mesh: what can't be hidden can't be left out.

## What the host pays, even for places nobody near it can see
One player's computer runs the match for everybody. If four players are in four shops, the host works out four sets of staff, four chases and four piles of thrown loot, though it only draws one.
- Asleep costs nothing: loot at rest, trolleys nobody pushes, shops with nobody in them.
- Police share one pathfinding queue, however many are chasing. So do the rivals.
- For new systems: people in a shop with no players in it should think once a second, not sixty times.
- Whoever has the best computer should host. The lobby could say so.

## Graphics settings we will want
Today: low, medium, high, and old lighting. Next, for weaker computers, in the order they help:
1. how sharply the picture is drawn (three quarters size, stretched): the biggest win on a weak graphics card;
2. shadows from the city only, or none;
3. how far off people and loot are drawn;
4. how many pedestrians.

Nothing here should change what a player can know: a rival across the square is drawn on every setting.

## Before each new place goes in
1. A grey box with its real shape, checked for routes, then the packed test.
2. Its budget line in `src/budget.ts` (`ALLOW`), so a test fails if it goes over.
3. The stress test from the same computer, before and after.
4. Every five shops or so: a run on Blake's PC **and on the weakest friend's**. No number from this development machine can stand in for that: it has no graphics card.
