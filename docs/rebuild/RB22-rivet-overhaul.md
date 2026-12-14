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
| RB22.3a | Rarity: the data, three highlight styles to compare | DONE, waiting on his pick |
| RB22.4 | Aim-based pickup, the info card, depletion until a restock, ownership tests | next |
| RB22.3b | Rarity rolled per slot at restock; values re-tuned; the hardware loot list | after his answers |
| RB22.2 | The warehouse: walls, floor, ceiling, every department, the personality | then |
| RB22.5 | Shopkeeper, cashier, customers, manager: punchable, each with their own reaction | then |
| RB22.6 | The forklift: the driver, the theft, driving, carrying | then |
| RB22.7 | Multiplayer testing, measurements, polish, the twelve pictures and clips | last |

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

## Questions for Blake (asked 2026-12-14)
1. Which highlight: A, C, or C with changes?
2. Is rarity a property of the KIND of thing (a golden spanner is always legendary; what varies is which thing a
   shelf slot gets at restock), or of each COPY (any drill could be common or legendary, worth more)?
3. When do shops restock: each morning, or only at the start of the match's rounds once those exist?
4. The forklift: may it leave the yard and be driven round the city (and how far: anywhere, or roads only)?
