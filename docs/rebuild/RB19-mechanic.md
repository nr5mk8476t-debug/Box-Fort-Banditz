# RB19: BOLT FROM THE BLUE, the mechanic's (2026-12-11)

## Blake's brief
"Can you work on a mechanics shop now, this is reference pictures I like, I want full detail full thought into this,
I do not want any mistakes, clutter, cool cars on hoists, tool boxes, grime, etc, full detail, please design this."
His three photos and what was taken from each: `docs/rebuild/refs/mechanic/`.

## His answers
1. **Which shop:** BOLT FROM THE BLUE (mid district) becomes the mechanic's. SCREW LOOSE becomes the scrapyard later.
2. **Layout:** a parts shop with a three-bay garage on the side.
3. **Hoists:** a button on each DROPS the car; whoever is under it is flattened; press again and it goes back up.
4. **Loot:** all four: the engine on the pallet (the prize), wheels off the cars, the big tool chest you push out,
   and small stuff everywhere.

## The design
One building, 28 x 16 m inside (448 m2: twice an ordinary shop), under a 5.6 m tin roof on steel trusses with
skylights and strip lights. Navy walls, a yellow fascia right across the front, a giant yellow lightning bolt hung
out over the pavement. Pictures: `screenshots/rb19/`; the plan from above is `bolt-19`.

| Part | What is in it |
|---|---|
| **The parts shop** (front left, 8 x 8.6 m) | Its own street door under a yellow canopy, glass either side with tyres in the window. Chequered lino. The PARTS counter with the keeper behind it; shelves of OILS, PLUGS and FILTERS. A doorway through to the workshop. |
| **The store and office** (behind it) | A wall of PARTS BINS, the office desk, a staff door to the back lane. A wide way through to the workshop. |
| **The workshop** (20 x 16 m) | Three bays, each behind its own 3.8 m roller door on the street, each with a blue two-post hoist in a yellow painted box. Along the back: the long BENCH under a pegboard and a wall of little bins, then tall shelving of BINS, a tall tool chest, the back door. Down the right wall: the tyre rack. On the floor: tyre stacks (one with a red tray of bits on top), three oil drums (red, green with a funnel left in it, blue), a tool chest against a pier, the roller chest between bays 2 and 3, drip trays, a jack, a milk crate, oil stains and tyre marks. Overhead: a fume pipe, a hose reel over each bay, somebody's bonnet hung on chains. |
| **The cars** | A red one and a navy one up on their hoists; a black one on the floor, already a wheel short (it lies by the wall). Low, wide, striped, with a wing and twin exhausts, and an underside (you walk under them). |
| **The prize** | THE ENGINE, strapped to a pallet under a yellow engine crane ("ONE CAREFUL OWNER"). A drag: slow, heavy, worth the most. |

## The rules
- **The hoists** (`HOIST` in `sim/shops5.ts`). Each has a box with a big red button on its right-hand post, street side.
  E within 1.5 m of it: an up car comes down in 0.55 s; a down car goes up in 2.6 s. Nothing happens while one is
  moving. A raised car hangs with its wheels 2.7 m up: you can run underneath, and its wheels are out of reach.
- **Under it when it comes down** = flattened for 2 s and spat out sideways (the splat and a clang). That goes for
  you, a rival and the mechanic, who works under the red car. Whoever pressed the button is beside it and is fine.
- **A car on the floor is in your way** (solid, like a trolley). The aisles between the bays stay clear.
- **Wheels** are loot standing at the cars' corners. They ride up and down with their car, so to take one you bring
  the car down first. A car is left on its hubs: the brake discs show. Twelve in all.
- **The roller tool chest** is a trolley by the rules: R takes its handle, it goes where you go, a car or a belly
  slide tips it. It starts with two RATTLE GUNS and a toolbox on its lid, and holds what a trolley holds.
- **Staff:** mid district, so they don't chase: seen stealing = the police are called (heat +1). Two pairs of eyes:
  the keeper at the parts counter and the mechanic in the workshop.
- **Loot:** 40 things. New: THE ENGINE, ALLOY WHEEL (HOT), NEARLY ROUND TYRE, SOMEBODY'S BONNET, JERRY CAN,
  FLAT-ISH CAR BATTERY, BOTTLE OF SLIPPY OIL, SPANNER SET (ONE MISSING), BOX OF SPARK PLUGS, NUMBER PLATE (N0 1D34),
  RATTLE GUN. Kept from the old shop: the oil barrel, the body panel, the wiring loom, the controller and THE
  MID-LIFE CRISIS (the scooter, in the corner).
- **Ways out:** the parts shop door, three roller doors, the workshop's back door, the store's staff door.

## How it is built
- The plan: `rebuild/src/sim/shops5.ts` (`BOLT`, `BAYS`, `HOIST`, `hoistY`, `hoistsIn`). New plan fields: `hoists`,
  `chest`; loot spots can be `hoist: n` (a wheel on that car) or `chest: true` (starts on the roller chest). New
  fixture kinds, all drawn by the dressing: `hoist` (a post), `tyres`, `drum`, `chest`, `tyrerack`.
- A hoist's state is `{ up, at }` (which way, and the tick it was pressed on); its height comes from that, so the
  host, the wire (`hoists` message) and each player's machine agree. `Sim.pressHoist`, `Sim.hoistStep` (run BEFORE
  anyone moves in a tick, so the car catches whoever is under it and only then is in the way), event `hoist`,
  `splat` with `car: -2`. Solid cars reach `stepPlayer` as discs (`Solid.r`).
- The roller chest is trolley number `CHEST_ID` (after the pool), made with the match (`Trolley.chest`).
- The look: `boltDress` and the new fixture kinds in `render/dress.ts`; the cars, the hoist carriages, the roller
  chest and stand-in models for ten loot ids are built in code in `render/proc.ts` until the workshop models them.
- Tests: `rebuild/test/bolt.test.ts` (city only). Pictures and a play check: `node tests/rb-bolt-shots.mjs <dir>`.

## Left out, and why
- **No forecourt with a jacked-up car:** the shop fronts straight onto the 4 m footpath; there is no land for one
  without moving the building back. The black car on the floor in bay 3 does that job indoors.
- **Staff, cops and pedestrians walk through a lowered car** (only players are stopped by one).
- **A hoist does not lift a player standing on the car.**

## Questions for Blake
1. The drop: 0.55 s is nearly instant. Right, or should there be a half-second warning (a buzzer, the button flashing)?
2. Should a dropped car flatten cops and pedestrians too?
3. Wheels: $70 each, twelve of them. Too generous? Should taking the fourth wheel do something (the car sags, an alarm)?
4. Should the mechanic chase you himself (like a low shop) as well as the police being called?
5. A forecourt: worth standing the building back a few metres for a jacked-up car and a tyre display outside?
6. Which shop next: the scrapyard (SCREW LOOSE), or one from the mid or high district?

## RB19.1: Blake's answers (2026-12-13)
"The drop is fine. Maybe just like a quick buzzer and then it drops. A dropped car should flatten anyone. When you
take the fourth wheel off a car, yes, the car sags. Yes, the mechanic should chase you." All four are in: `HOIST.warn`
0.45 s; cops and pedestrians under a falling car go down; event `sag` and the car drops 0.2 m onto its discs; the
mechanic chases (`handChases`) and the police are still called. He also asked for more detail and proper shelving:
see the CHANGELOG's RB19.1 entry. Still open: the wheel price ($70 x 12), a forecourt, which shop next.

## RB19.2: Blake's answers (2026-12-13)
- Alloy wheels: lower the price. Now $40 each (`CASH` in `sim/loot.ts`), down from $70.
- He did not ask for the forecourt, and did not object to BELL DELI and LAST STOP VIDEO's new spot: both left as they are.
- Next shop: **BASS & DISORDER** (the music shop, mid district), at its CURRENT size, and he will send reference
  photos first. Don't design it until they arrive.
