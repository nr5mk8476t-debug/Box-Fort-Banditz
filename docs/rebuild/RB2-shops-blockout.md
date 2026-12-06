# RB2: the first street, four grey-box shops, and bank / sell / salvage (2026-12-06)

Blake's twelve-shop brief is in `docs/rebuild/shops-plan.md`. This round blocks out his first batch (**Screw Loose,
Plug & Pray, Spin & Sin, Ticked Off**) as grey boxes on a street off the yard, with the loot rules as data, and
measures every floorplan before anything is decorated. Nothing here is final art: the shop assets are being made in
the asset chat (`docs/rebuild/asset-handoff.md`).

**Play it:** `/v2/` on the site. Walk out of the yard's gate (south) onto the street. V shows or hides what the staff
can see.

## Blake's answers this round
1. All four grey boxes together (the "show one first" rule applies when they're dressed).
2. A first street off the yard.
3. The rules as data, plus loot on its spots.
4. A standing keeper with a view cone (no chasing yet).
5. Work in unison with the asset chat and use its assets where they exist.

## What's in it
- **The map** (`rebuild/src/sim/scene.ts`): the yard now has four box forts (one a player, each with a bank mat), the
  SELL stall at the north end, tall boards on three sides and a low pallet fence to the street (you can vault it).
  South of it: one street, the four shops side by side with alleys between and at both ends, their back doors on a
  service lane.
- **The shops are plans** (`rebuild/src/sim/shops.ts`): walls, doors, fixtures, loot spots, the keeper's post and the
  staff-only floor, written as you see them walking in. The same plan gives the collision, the drawing, the loot and
  the measurements.
- **Loot** (`rebuild/src/sim/loot.ts`): the catalogue is the asset chat's `models/loot/loot.json` (86 kinds for all
  twelve shops: id, name, carry tier, what it scraps into), copied into the game with each model's real size by
  `rebuild/tools/loot-sync.ts`. One list, one set of ids, for both chats. The game adds only the cash value (a first
  guess: by carry tier and how posh the shop is, plus a premium for luxury scrap). 28 kinds are on shelves in this
  batch, plus THE GOLDEN DUCK.
  - Carry tiers: **pocket** (up to four, hands free), **hands**, **heave** (slower, no sprint), **drag** (slow).
  - Materials: wood, metal, electronics, rubber, luxury scrap. All five can be found in this batch. Luxury scrap is
    a trickle outside Ticked Off.
- **Bank, then sell OR salvage** (`rebuild/src/sim/sim.ts`):
  - Carry it to your own fort's mat and press E: everything you carry leaves the world and becomes a record in
    your stash.
  - At your fort, G salvages the next record into materials.
  - At the SELL stall, E sells the next record for cash.
  - A record is used up either way. Shop stock comes back after 45 s for now.
- **Staff:** a keeper at each post and a guard in Ticked Off (the workshop's Bandit with a cream or dark hat). They
  stand; they don't react yet. Their view is drawn on the floor (yellow for keepers, red for the guard).
- **Grey boxes:** walls are tinted by tier (low: brick red, mid: blue-grey, high: cream); fixtures are plain boxes
  with their names painted on.
- **The loot is real:** every thing on a shelf is the asset chat's model (AS4), as are the duck, the Bandit and the
  forts. A model is picked up by its id from `assets/viewer/public/models/loot/<id>.glb` at build, with no code
  change; anything without a model would be drawn as a box coloured by its main material. Only the models this map
  stocks are downloaded.
- **Real sizes in the checks:** the layout checks use each centrepiece's true width from its model (TIME IS MONEY is
  1.57 m across and needs 1.67 m; Ticked Off's 1.8 m entrance takes it).

## The floorplans, measured
Pictures and tables: `docs/rebuild/shops/README.md` (made by `rebuild/tools/shop-report.ts`; the street is at the
bottom of each plan, as you walk in).

| Shop | Inside | Main aisle at its tightest | Doors | The centrepiece gets out by | Walked in / out with it |
|---|---|---|---|---|---|
| Plug & Pray Repairs | 12 x 16 m | 1.80 m | entrance 1.8, side 1.9 | either door | 0.7 s / 1.1 s front, 3.1 s side |
| Screw Loose Hardware | 16 x 14 m | 2.00 m | entrance 2.0, loading 2.2 | either door | 2.3 s / 4.0 s front, 4.1 s loading |
| Spin & Sin Laundrette | 16 x 18 m | 2.20 m | entrance 2.2, service 1.9 | either door | 0.9 s / 1.6 s front, 6.2 s service |
| Ticked Off | 14 x 18 m | 1.80 m | entrance 1.8, staff exit 1.3 | the front only | 2.1 s / 3.7 s |

Two players passing need 1.52 m. Times are walked with the game's own movement code in the real collision.

**What the checks changed** (each was a real problem in my first drawing of the plan):
- Ticked Off's entrance was 1.6 m, exactly the width its centrepiece needs: it couldn't be carried out at all. Now
  1.8 m. Its staff exit stays at 1.3 m on purpose, so the big prize has to leave past the guard.
- Spin & Sin's attendant, behind the service hatch, couldn't see the rocking washer (the washer island was in the
  way). The washer moved to the front-left, in view.
- In three shops the centrepiece fitted out of the front door only: stockroom doorways and back doors were under
  1.6 m. Screw Loose's stockroom doorway, Plug & Pray's side door and Spin & Sin's service door were widened.
- My first plan drawings were mirrored left-to-right. They're now drawn the way the game is.

**Against Blake's rules:**
- Main aisles are 1.8-2.2 m at their tightest point, under his 2-2.5 m starting figure at the pinch (most of each
  aisle is wider). Plug & Pray's pinch is the 1.8 m gap beside the service counter, which is the brief's "clear
  decision" point. Ticked Off's is between the watch islands. I've left them for Blake to walk before widening.
- Every shop has a second route. Dead ends are only the optional ones (Screw Loose's stockroom shelf, Plug & Pray's
  parts cage, Ticked Off's secure stockroom) and things behind a counter.
- Something in every shop is in the staff's view and something isn't.

## Tests (2026-12-06; only what ran)
See the round's entry in `CHANGELOG.md` for the final counts.
- Headless (`npm run rb:test`): rules, network and the shop checks.
- Two-browser e2e at 0 ms and at `LATENCY=110`, now covering bank, sell, salvage and pocketing a watch in Ticked Off.
- The old game's unit tests and typecheck.

## Numbers
The test box renders in software: frame times are relative only. Meshes, draws and triangles are exact.
See `screenshots/rb2/draw-costs.json` and the e2e's `e2e-*-numbers.json`.

- The whole map's static geometry is one mesh of about 15.7 thousand triangles, plus one mesh for all signs.
- All grey-box loot is one instanced draw; the four forts are one instanced draw.
- The five staff are full Bandits: 75 thousand triangles between them. This is the same finding as RB1: a crowd
  needs the low-detail Bandit (asked for in the handoff file).
- The sign sheet is 2048 x 2048 (about 21 MB with mip levels) because every fixture label is painted on it. That's
  blockout dressing; real assets carry their own signs.
- 37 things in the world cost about 5.5-6.5 KB/s a player: only items that changed are sent, with a full list once
  a second.

## Limitations
- Staff don't react. No cops, no alarm, no closing time.
- No roofs on the shops (so the top-down pictures and the walk-through are readable). Doors are open gaps.
- A dragged thing is carried in front like any other, just slowly. The two-ended tug is M3.
- Pocketed loot isn't shown on the Bandit.
- Materials can't be spent yet: there are no fort upgrades or crafting.
- Loot values and yields are first guesses for the balance pass; no economy simulation has been run.
- The other eight shops are in the brief but not built.
- The map is one always-drawn mesh; splitting it by block comes when there's more than one street.
