# The city against the art direction: an audit (RB37, 2026-12-26)

The direction is `art-direction.md`: a **Gilded Age American industrial city**, 1880s to 1900s New York, lived in since; chunky, cel-shaded, thick black outlines. This page says what already
fits, what doesn't, which pieces to build with, and in what order. Phase A of the plan. Phase B (RIVET HARDWARE's outside) is done; its before and after are in `screenshots/rb37/`.

## What already fits
| Place | Verdict |
|---|---|
| Central Square and the clock tower | The reference. Leave alone. |
| Ordinary buildings (RB29's kit, `sim/archi.ts`) | Right: red and brown brick, arched and flat-headed windows, cornices, corner turrets, fire escapes, painted shopfronts |
| BASS & DISORDER | Right outside and in (RB21) |
| BEARLY LEGAL | The shop is right. The building over it is plain |
| The forts | Now copy the grand houses badly, in cardboard: that is the joke |

## What doesn't, worst first
1. **RIVET HARDWARE** (done in RB37): was one flat teal box beside brick houses. It stands on the square's corner, so everybody sees it all match.
2. **BOWL MOVEMENT:** a modern front. Wants the old entertainment hall: brick arches, a proper marquee.
3. **The police station:** blue panels. Wants pale stone steps, a brick front, green lamps.
4. **BEARLY LEGAL's upper floors:** a department store's rounded corner and cornice.
5. **The twelve shells ("opening soon")** follow the general kit, so they fit, but several share a front.
6. **The outer band and the landmarks' shells** are the plainest walls in the city. They wait for their own designs.
7. **Street furniture is thin for the 2000s half of the idea:** payphones, newspaper boxes, parking meters, hydrants, satellite dishes, window air conditioners. Cheap, and they do a lot.

## The palette
| Use | Colours |
|---|---|
| Brick | `7f3a2c` dark red, `5f2a22` piers, `6d3226` faded painted signs, `8a4a34` weathered |
| Stone (lintels, sills, caps) | `b79a74`, key stones `cbb18a` |
| Cast iron | `1f4a3b` green, `2a2e36` window bars, `5a3428` rust |
| Gold | `c9973a`, one thin line; more only for civic pride or money |
| Shop colour | One strong accent a business (RIVET's orange `c8581f`), on its sign, its awning and one big silly object |
| Never | White, cream or pale yellow walls; teal or blue panels as a whole building; bare grey boxes |

## The kit (reuse, don't redraw)
- `sim/archi.ts` and `render/archiart.ts`: windows, doors, friezes, railings, shop windows as pictures (2 triangles each).
- `render/rivetfront.ts` (new): brick piers with stone feet and caps, tall iron windows with a flat stone arch, a bracketed iron cornice, a landing with a ladder, drainpipes, lamps, a roof tank,
  a painted-on old advertisement. Written for one shop, but each is a small function: lift them out when the second building needs them.
- `sim/fortyard.ts` (new): fences and gates in the square's ironwork.
- A material by NAME (`"brick"`) keeps its painted pattern; a bare colour doesn't.

## What it costs
RIVET's new outside: see the table in `RB37-night-shift.md`. The budgets stay 250 draws, 700,000 triangles, 400 MB of heap and 512 MB on the card. A pictured window costs 2 triangles, a built one about 700:
build them on the building you want looked at, picture them everywhere else.

## Next
RIVET's inside is still painted teal block. Then BOWL MOVEMENT's front, the station's front, BEARLY LEGAL's upper floors; then street furniture; then the shells. One at a time, each with before and
after pictures from the same camera and its cost.
