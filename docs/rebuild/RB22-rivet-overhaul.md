# RB22: Rivet Hardware overhaul, loot rarity, the interactive forklift

Blake's brief (2026-12-14) is long; its headings are kept here as the checklist. He is happy with the refitted music
shop ("I want to establish this level of detail as the new visual standard") and wants RIVET HARDWARE brought up to
it, plus systems for the whole game: a loot RARITY system, a better pickup card, no item duplication, a forklift
you can steal and drive, every NPC punchable with their own reactions, store personality, and optimisation first
("the elevated roundabout view was already at 698,874 triangles against a 700,000-triangle budget. We need to address
this before adding significant additional geometry"). "You have creative freedom. Surprise me."

## The schedule (his milestones, in the order I am doing them)
| Stage | What | State |
|---|---|---|
| RB22.1 | Performance headroom and an audit of what exists | DONE |
| RB22.3a | Rarity: the data, three highlight styles to compare | DONE: he picked C |
| RB22.4 | Aim-based pickup, the info card, depletion until a restock, ownership tests | DONE |
| RB22.3b | Rarity rolled per slot at restock; values re-tuned; the hardware loot list | DONE |
| RB22.2 | The warehouse: walls, floor, ceiling, every department, the personality | DONE |
| RB22.4b | A source review's nine findings, fixed | DONE |
| RB22.5 | Shopkeeper, cashier, customers, manager: punchable, each with their own reaction | DONE |
| RB22.6 | The forklift: the driver, the theft, driving, carrying | DONE (a first version for his play) |
| RB22.7 | The second review, measurements, the two-browser city check | DONE: see the CHANGELOG and `ROADMAP.md` |

## RB22.1: what the audit found
**Where the roundabout view's 698,874 triangles went** (`node tests/rb-cost.mjs`, a new tool that lists any view mesh
by mesh): the city 423k, PEOPLE 190k (32 beans at about 5,900 each, drawn in full from 46 m up), loot 30k, roofs
25k, cars 19k.
- **Fixed:** a bean further than 24 m away wears a low-detail mesh (the same bones, a quarter of the triangles;
  `beanGeometry(outfit, gear, far)`, `BEAN_FAR` / `BEAN_NEAR` in `render/view.ts`). People: 190k to 59k. The view:
  **698,874 to 567,846**. With the rarity halo added (below) it is 583,040, so there are 117k triangles of headroom.
- No budget was raised.

**What already exists, and what doesn't** (read from the code, not assumed):
| His requirement | Today |
|---|---|
| Every collectible an individual, authoritative object | Yes: `SimItem` has an id; the host owns every change; two-player grabs go through a fair contest window. |
| Taking it removes it for everyone | Yes (snapshots). |
| Shelves stay empty until a restock EVENT | No: a banked shop item comes back after 45 s (`RESTOCK_S`), a street one after 3 s. |
| E takes what you AIM at | No: `target()` in `main.ts` takes the NEAREST thing within reach, whichever way you look. |
| No pickup through shelving or walls | Not checked: reach is a distance and a height, nothing else. |
| Decoration never looks like loot | Mostly: stock leaves a gap round loot, but nothing marked loot as loot until now. |
| The shopkeeper can be punched | Yes (`Staff.floor`, event `bop`), but every member of staff reacts the same way. |
| Customers can be punched | Yes, they are pedestrians (`Crowd.hit`). |
| The forklift | A fixed loop worked out from the clock; it hits players only; nobody drives it. |
| Sensible values | No: cash is carry tier x shop class (+ luxury). A power drill is $10; two street items had no price at all (fixed: they were NaN). |

## RB22.3a: rarity, and three ways to show it
- `sim/rarity.ts`: `RARITY` (common, uncommon, rare, epic, legendary: his colours, each with a WORD and a SYMBOL
  so it never depends on colour alone: ● ◆ ▲ ✚ ★). `LootKind.rarity`, for now straight from today's cash (up to
  $30, $80, $200, $500, above). With today's prices the city's 254 items are 53% common, 18% uncommon, 21% rare,
  5% epic, 3% legendary (the seven high-shop centrepieces).
- **How it is drawn:** no new draw calls, no lights, no post-processing. Each loot model gets a THIRD shell (like
  the black outline's) that the shader pushes out past the black line by that instance's own width, in its rarity's
  colour; plus an optional rim of colour on the thing and a slow band of light on epic and legendary. One shader
  variant (`LOOT`), two per-instance attributes. It is ordinary geometry, so walls and shelves hide it. It fades out
  between 11 and 24 m, is stronger on the thing E would take, and is off on what's in your hands. Decoration is
  never touched.
- **The three styles** (`?rare=A|B|C|0`; pictures in `screenshots/rb22_1/`, `node tests/rb-rarity-shots.mjs <dir>`):
  - **A**: the coloured line outside the black outline only.
  - **B**: the rim on the thing only. Honest verdict: too faint to tell loot from decoration on its own.
  - **C** (what is live now): the line, widening with rarity (9 mm to 36 mm), plus the rim, plus the band of light
    on epic and legendary.
- Cost: loot meshes are half as big again (30k to 45k triangles in the roundabout view). Draws unchanged.

## RB22.4: pickup, the card, depletion, ownership
- **Aim:** of the things in reach AND in sight, the one under your crosshair wins (`target()` in `main.ts`); with
  nothing under it, the nearest thing in front of you. Nothing behind you is offered. The thing offered wears the
  stronger highlight and is the thing E asks the host for, so what is lit is what you get.
- **Not through walls or shelving:** `sightBlocked()` in `sim/sim.ts`, a straight line from your eye to just above
  the thing's base against every solid box except the ones the thing itself stands in. The HOST checks it in
  `claim()`; each player's machine asks the same question before offering.
- **The card** (`lootCard()`, `.lootcard` in `ui.css`): rarity symbol and name, the rarity's word, "Worth about $",
  what it scraps into, and what E does: Take, one hand / both hands, POCKETS FULL, HANDS FULL, TROLLEY FULL.
- **Depletion:** a shop thing that is banked no longer comes back after 45 s. Its place stays empty until MORNING,
  when `Sim.restockShops()` fills every emptied shelf (event `stocked`). Street things still turn up after 3 s.
- **Identity:** every individual thing has a `serial`; a stash record carries the serial of the thing it was; what
  restocks is a new thing with a new serial.
- **Tests** (`test/ownership.test.ts`, 7, run on both maps): hammering E makes no second copy; two players on the
  same tick, one winner; banked = a record of that very thing and an empty shelf a minute later, restocked next
  morning as a different thing; a record is sold OR salvaged, once; no reaching through a shop's outside wall, and
  every thing in every shop CAN be reached from where its plan says you stand; leaving the match puts your loot
  down once; 220 random grabs, drops, throws, banks and sales by two players with every serial in exactly one place
  after each. In the browser: `node tests/rb-loot-shots.mjs <dir>` (7 checks).
- Already true before this stage, now proven by those tests: the host owns every change of hands, and a thing is
  in one state at a time (world, held, pocket, gone).
- Not covered yet: forklift cargo (RB22.6), and re-rolling WHICH thing a slot gets at restock (RB22.3b, with
  Rivet's new loot list).

## RB22.3b: what a slot gets
- `sim/stockroll.ts`: `ODDS` (his table), `DEPTS` (each department's things), `WILD` (a shop's hidden legendary: a
  legendary roll in ANY of its departments gives it), `rollKind`. A `LootSpot` with `dept` is a slot; the item it
  names is only what the layout checks measure with. `SimItem.slot`; the stock has its own dice (`stockRng`).
- Prices are set per thing in `CASH` (`sim/loot.ts`); rarity is `rarityFor(cash)`: up to $30 common, $80 uncommon,
  $200 rare, $500 epic, more legendary.
- Rivet's departments: hand (hammer, screwdrivers, toolbox), fixings (screws, hinges, bolts, brackets), power
  (battery, drill, impact driver), electrical (lead, batteries, cable reel), plumbing (brass fittings, copper pipe,
  gold tap), rope (straps, rope, chain), garden (hose, sprinkler, boots, leaf blower), paint (tin, sprayer), heavy
  (cement, welder, generator). Fixed: the yard's timber (planks, premium hardwood, posts), the cement mixer.
- Other shops still stock what they always did; they get slots as each is overhauled.

## RB22.2: the warehouse
`render/rivet.ts`: `rivetFixture` (the trophy cabinet, the display toilet, the coffee machine: `PROP` in
`sim/shops4.ts`) and `rivetDress` (walls, floor, overhead, character). A material's NAME passed to its `add`
keeps the painted pattern (block = `brick` with a `hue`, `tin`). Inside-and-high things use the `loft` layer. `PA`
in `shops4.ts` is the announcements; the bell is a `spots` entry (`play`, `bell`).

## RB22.4b: the source review (2026-12-16)

Blake pasted a review of the RB22.3b push (it says it was read, not played). Each finding, checked against the code:

| Finding | True? | What changed |
|---|---|---|
| Steal through double-sided shelving | Yes: `sightBlocked` skipped the box the thing is in | A reach may run through that box only as far as the thing's distance to its nearest side face + `REACH_IN` (0.3 m). On top of, under or against a box is as before. |
| Trolley contents skip the check | Yes, on host and client | The bypass is gone. A trolley isn't a wall, so its own load is still reachable. |
| 12 instances a kind, the rest invisible | Yes (`PER_KIND`, and 160 boxes) | `lootMesh()` in `render/view.ts`: a mesh starts with room for 8 and is remade twice the size when needed. |
| Full pockets pick a different thing | Yes | `target()` scores what you can and can't carry separately; an AIMED thing you can't carry wins and says so. |
| The 150 ms contest: an extra metre, no sight recheck | Yes | Sight is rechecked in `settle()`. The metre stays, on purpose (you kept running for 150 ms). |
| Epic 0.1%, rarer than legendary | Yes (my own measurement) | 15 new kinds; every shelf department has common, uncommon, rare and epic. Measured 60.8 / 29.9 / 7.4 / 1.7 / 0.2 %. |
| A guaranteed legendary spanner | Yes | `TABLES.trophy` in `stockroll.ts`: silver 50, platinum 30, golden 15, diamond 5. Event `prize`, a PA line in the shop. |
| Kind is one byte | Yes | Two bytes in `net/codec.ts`. |
| Every rollable model loaded up front | Partly: downloads yes, and each got its outline and mesh at load | Outline and mesh are made at first draw. Downloads are unchanged. |

Open for Blake: the cabinet's odds and the four spanners' prices ($180, $360, $650, $1,200); whether the PA line
should also bring the keeper running.

## RB22.5: Rivet's people (2026-12-16)

His answers: (1) customers: "Can we just have npcs from the streets who sometimes just path in, browse a bit then
exit?" (2) hitting staff: +1 star if seen. (3) the manager: "If the manager sees you, he will chase you with a
handsaw". (4) Rivet only first.

| Who | Where | Punched | Sees a theft |
|---|---|---|---|
| The shopkeeper (keeper) | the trade counter | down 4 s, then after you for `STAFF.grudge` 7 s; caught = floored `shove` 0.9 s | chases, knocks it out of your hands (as before) |
| DOREEN (cashier) | the till beside him | down, then under the counter | under the counter for `STAFF.duck` 7 s; she reports nothing |
| MR. GRIMSHAW (manager) | the back of aisle 1, under his office | down, then after whoever hit him | the handsaw: `sawSpeed`, `sawGiveUp` 16 s of rage in all, caught = floored `sawDown` 1.6 s and loot knocked away |
| The yard hand | the yard | as the shopkeeper, in the yard only | chases in the yard (as before) |
| Customers (pedestrians) | walk in, browse, leave | floored 3.5 s, glare, the others hurry off | nothing yet |

Rules, with their reasons:
- A punch on staff is reported (+1) if another member of staff sees you (their sight cone, or within `STAFF.beside`
  2.6 m whichever way they face: nobody misses it at arm's length), or a pedestrian near enough with a clear line, or
  a cop. Otherwise it is free.
- One floored in the MIDDLE of a chase doesn't come again (or a punch would start a loop). The manager is the
  exception, and his rage is one budget of 16 seconds however often he is floored.
- The manager goes for whoever hit him LAST.
- The cashier can't be hit under the counter: that is what ducking is for.
- In shops that call the police rather than chase (mid), a keeper who is punched calls it in when he gets up.
- Customers: `CROWD.browse` (shop ids), `shelves`, `look`, `share` in `sim/crowd.ts`. The stops are the places the
  plan says you stand to reach its loot, indoors only. Ways across the floor are the cops' `Nav.path`.

Open for Blake: should customers react to a THEFT they see (gasp, point, tell the shopkeeper)? Should the manager be
able to follow you out onto the pavement? Is 16 seconds of handsaw the right length? Spread staff roles and browsing
customers to the other shops as they are redone?

## RB22.6: the forklift (2026-12-16)

His answers: punch the driver off, then climb on; "a bit faster than a walk"; cargo "yes. I'm interested to see how
you can just make it work, and then we can go from there"; "it knocks people flat. And everyone, yes."; anywhere on
the map (asked earlier).

The decision that made it small: once its driver is off it, the forklift IS A TROLLEY (`FORK_ID` in `gear.ts`) that
you sit on instead of push. Loading (E from the seat, R by hand), banking (the trolley's load is banked with you),
the `trolleys` message and the drawing of what rides on it were all there already.

| State (`Sim.fork.mode`) | Where it is | Who can do what |
|---|---|---|
| 0 at work | `forkliftWorld(tick - lag)`: the yard's loop, `lag` ticks behind the clock | KEV rides it; it knocks down players in its way; punch KEV (or have him chase a thief) and it stops |
| 1 stopped | where it stopped; trolley `FORK_ID` appears there | R climbs on; KEV, back at that spot with it still there, climbs on again (mode 0, `lag` grows by the time lost) |
| 2 stolen | wherever its driver is, or wherever it was left | anyone may take it; the morning's restock sends an empty-seated one home |

Every number is `FORK` in `gear.ts`: `speed` 1.2 x your walk, `laden` 0.85, `soft` 0.65, `reverse` 0.5, `r` 0.72
(its body for walls), `ends` / `endR` (the two discs a walker bumps into), `turn` and `steer` (the wheel), `big` 1,
`hands` 4, `reach` 2.4, `hit` 2.2 m/s (slower than this hurts nobody), `down`, `launch`, `seats`.

Rules, with their reasons:
- Movement is the PLAYER's movement with a `DRIVING` bit (`rules.ts`), so the host and the driver's own machine run
  the same code and the driving is predicted like walking. The forklift has no state of its own while driven.
- It points where you look. The steering "feel" is on the driver's machine only: the yaw it sends may change no
  faster than `FORK.turn`. (A proper wheelbase would need its own state in the predicted move; not yet.)
- A punch, a belly slide or a car doesn't tip it (they tip a trolley). The driver is knocked off like anyone.
- KEV is `role: "driver"`, a yard member of staff: he chases in the yard only. His home is wherever it stopped.
- A forklift left with a load: the load is put down beside it when it goes home.

Open for Blake after a play: speed and turning; whether the forks should lift; sounds; whether KEV should chase it
down the street; whether a stolen forklift should raise a star on its own; whether cops should be able to stop it.

## His answers (2026-12-14)
1. Highlight: **C** (line + rim + shimmer). 2. Rarity belongs to the **kind**; slots roll a rarity at restock.
3. Shops restock **every morning**. 4. A stolen forklift can go **anywhere on the map**.

## Questions for Blake (asked 2026-12-14)
1. Which highlight: A, C, or C with changes?
2. Is rarity a property of the KIND of thing (a golden spanner is always legendary; what varies is which thing a
   shelf slot gets at restock), or of each COPY (any drill could be common or legendary, worth more)?
3. When do shops restock: each morning, or only at the start of the match's rounds once those exist?
4. The forklift: may it leave the yard and be driven round the city (and how far: anywhere, or roads only)?
