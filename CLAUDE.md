# Box Fort Banditz: standing rules for every session

A first-person 3D browser party game set in the city of Trashington. Babylon.js 9 + TypeScript + Vite (client/), Colyseus (server/), the shared game rules (shared/), a deterministic shared World. The owner is Blake. Read `CHANGELOG.md` (newest first), then the relevant parts of `docs/design-decisions.md` and `docs/test-plan.md`, before starting.

## THE REBUILD (RB, from 2026-12-05): read this first
Blake has started a **full replacement** of the game. The plan and his answers are in `docs/rebuild/M1-proposal.md`
(sections 4-10). In short:
- **Stack:** three.js (WebGL2) + TypeScript + Vite; `shared/`'s deterministic rules kept and reused where they fit;
  browser hosting (WebRTC) behind a transport interface, so a dedicated server can be added later.
- **Targets:** Blake and his friends' gaming PCs on Chrome and Brave. The cost to fight is CPU: count meshes and draws.
  The game must hold "heaps of stores and NPCs".
- **Length:** a match is about 35 minutes.
- **Art: THE ORIGINAL LOOK (Blake, RB3, after playing the painted-cardboard version: "go back to the original Box Fort
  Banditz art style... the goofy funny style I liked and the bean characters").** Bean people, thick dark outlines on
  everything, flat bold cel-shaded colour, your gloved hands in view. Not painted cardboard, not rubber-hose people.
- **The pratfall cam:** on, with a toggle.
- **Where:** it lives on `main` in its own folders; the old game stays as reference until the new one is playable.
- **Scope:** the city, buildings and stores can all change. The premise, the names, the voice and the content rules
  below stay.
- **Milestones:** M2 prototype → M3 THE DUCK RUN → M4 art and performance proof → M5 expand → M6 full matches.
- **The old game's rules below:** the "Every update" steps, the old smoke tests and the old "Next up" sections apply to
  the OLD game. The rebuild has its own:
  - `npm run rb:test` and `npm run rb:typecheck`;
  - with the server on 2567 and `rebuild/`'s preview on 4183 (`npx vite build && npx vite preview --port 4183`):
    `node tests/rb-e2e.mjs`, then again with `LATENCY=110`, with `OUT_DIR` set;
  - `node tests/rb-shots.mjs` for the posed screenshots and draw costs;
  - then the CHANGELOG, `docs/rebuild/`, screenshots in `screenshots/rb<n>/`, commit and push as before.
- **RB1 (M2, done):** the prototype yard, live at `/v2/` (the client's build script builds it into `client/dist/v2`).
  Read `docs/rebuild/RB1-prototype.md`. The code: `rebuild/src/sim` (rules), `net` (Link, host, client, WebRTC),
  `render` (look B, the yard, the Bandit). Budgets: `rebuild/src/budget.ts`.
  - The sim's z axis is mirrored when drawn (`rz()`, `ryaw()` in `render/world.ts`), and nowhere else.
  - The models are imported from `assets/viewer/public/models/options/card/`; don't copy them.
  - The Bandit's skeleton is added at load (`render/bandit.ts`) until the workshop exports a rigged one.
  - Known: a Bandit is 15,040 triangles with its outline; a crowd needs a low-detail one from the workshop.
- **RB2 (done):** one street off the yard with Blake's first four shops as GREY BOXES, and the loot rules. Read
  `docs/rebuild/shops-plan.md` (his twelve-shop brief), `docs/rebuild/RB2-shops-blockout.md` and
  `docs/rebuild/shops/README.md` (the measured plans).
  - A shop is a plan in `rebuild/src/sim/shops.ts` (drawn as you walk in: `u` to your right, `v` into the shop). Change
    the plan, then run `npx tsx tools/shop-report.ts` from `rebuild/` to redraw and re-measure it. The checks are
    `rebuild/src/sim/shopcheck.ts` and `rebuild/test/shops.test.ts`: run them BEFORE decorating.
  - Loot is data in `rebuild/src/sim/loot.ts`: cash and salvage are separate values. The flow is bank at your fort,
    then sell at the stall OR salvage at home. Banked things are records, not world items.
  - Shop assets come from the asset chat. A model saved as `assets/viewer/public/models/loot/<id>.glb` replaces
    that loot's grey box at the next build.
- **Two chats (Blake, RB2):** the game chat and the asset chat work in unison through
  `docs/rebuild/asset-handoff.md`. Read it before starting; add a dated note there when sizes, ids or needs change.
- **RB3 (done):** the original look in the new game. Read `docs/rebuild/RB3-original-look.md`.
  - `render/look.ts`: one flat cel shader for everything; the ink outline is built into each mesh (`withInk`).
  - `render/bean.ts`: the people (players and staff) are beans built in code, one skinned mesh each.
  - `render/dress.ts`: shops and the street are dressed in code FROM THE PLANS (stock, tills, floors, shopfronts,
    roofs, a skyline). Dressing is never solid: collision stays in the plans. In a shop, an OUTLINED thing on a shelf
    can be taken; plain blocks are decoration.
  - Roofs and upper floors are their own mesh so plan views can hide them (`?roof=0`).
- **RB4 (done):** it plays like the old game (Blake: "practically play like the old game... the same music... the same
  movement. Lethal Company style movement"). Read `docs/rebuild/RB4-old-feel.md`.
  - `rebuild/src/feel.ts`: the old game's camera feel and movement sounds, number for number. It never touches the
    simulation. `render/view.ts` takes it as `Eye.cam`. The view angle is HORIZONTAL (90 by default), as in the old game.
  - `rebuild/src/audio.ts` is the old game's sound code, copied; `settings.ts` is its settings (own storage key,
    seeded from the old game's).
  - The menu, pause, settings and HUD are `rebuild/index.html` + `src/ui.css` in the old game's style. Tests start
    a match by URL (`?solo`, `?host`, `?join=CODE` with `test=1`); people use the menu or an invite link (`?room=CODE`).
  - Keys are the old game's: Q dodge, G drop, C crouch (never Ctrl); X salvages; F is kept for throwing.
  - `node tests/rb-menu-shots.mjs <dir>` takes the menu and first-person screenshots.
- **RB5 (done):** the belly slide, punching and throwing. Read `docs/rebuild/RB5-slapstick.md` (every rule, with its
  reason, and Blake's brief).
  - **Tune in `rebuild/src/sim/tune.ts`** (SLIDE, PUNCH, THROW). The base movement numbers are still the old game's
    (`shared/src/constants.ts`); the rebuild's own movement rules wrap them in `sim/rules.ts` (`stepPlayer`: the flop,
    the dive's speed, the wall bonk, kerbs), which the host AND each player's prediction run.
  - A loose thing is a physics body (the old game's `shared/src/itemPhysics.ts`); `SimItem.y` is its BASE. Asleep
    (`rest`) = not simulated, not sent.
  - Punch and throw are actions (`Sim.swing`, `landPunch`, `throwIt`); they carry `at`, the movement step they were
    made on. `throwStart` is shared so `ClientSession.throwIt` can fly your own throw at once (the "ghost").
  - Controls: click = punch (empty hands) or hold to throw (full hands); F = throw, from a pocket if hands are empty;
    SHIFT+C = belly slide.
  - `render/hands.ts`: the gloves, two bones, one draw. `Bean.cue` / `View.cue` start one-off moves (punch, throw,
    hit, bonk). `View.burst` = impact stars.
  - Solo has a sparring dummy (`?bots=0..3`; never in tests unless asked).
  - Tests: `rebuild/test/gym.ts` (the test course), `moves.test.ts`, `moves-net.test.ts`. Numbers:
    `npx tsx tools/move-report.ts` and `tools/sim-bench.ts` from `rebuild/`.
  - Clips: `node tests/rb-clips.mjs <dir>` (frame-exact, via `?clock=manual`); gloves: `node tests/rb-hands-shots.mjs <dir>`.
  - Known: others don't see a throw being wound up (the snapshot's flag byte is full); no true slopes.
- **RB6 (the plan and the walkable map, done): TRASHINGTON 350.** Blake's brief is `docs/rebuild/city350/brief.md` (read
  it): 350 m; four forts round a ROUNDABOUT in the middle with room to grow; a market of four stalls (BUY, SELL, CRAFT,
  SCRAP); loot tiers by distance (low, mid, high); a landmark in each corner (museum, bank, casino, luxury hotel: the
  top-tier heists, their set pieces later); alleys and back lanes everywhere; night = raiding forts, defended by
  bought and crafted defences (later). He left the build order to me and wants optimisation kept in mind.
  - **The plan is v3. His verdicts:** v1 (a mirrored grid): "too boxy... the grey bits aren't being used". v2 (four
    districts on four different street patterns, diagonals, a crescent): "that's too much angles... honestly I was
    happy with the other one, just add a little bit of irregular stuff, I just don't want every building to be
    square." So v3 = v1's STRAIGHT streets (two avenues, two ring streets, the same in every quarter) with the
    irregularity in the LOTS only (alleys a few degrees off, cut corners, set-backs, tapers), plus PLACES you can cross
    where blank lots were. Don't add angled or curved streets again unless he asks. Fairness is measured by test.
    Landmarks: THE DUSTY RELIC (museum) and LUCKY DUCK CASINO (his picks), THE BIG PIGGY BANK, HOTEL COST-A-LOT.
  - The city is checked DATA: `rebuild/src/sim/city.ts` (`buildCity`), tested by `rebuild/test/city.test.ts`. Change the
    plan there, then `npx tsx tools/city-report.ts` from `rebuild/` redraws `docs/rebuild/city350/map.svg` and the
    measured table (`README.md`); `node tests/rb-svg-shot.mjs <svg> <png>` makes the picture.
  - **RB6 (the build, done): the city is walkable and is what people load.** Blake: "a proper city landscape... fun
    and lived in". Read `docs/rebuild/RB6-city-build.md`.
    - Two maps, chosen once at load by `MAP` in `sim/scene.ts`: `city` for people; `yard` (the old yard and street)
      when the URL has `test` or `shot`, unless `?map=city`. In node: `BFB_MAP=city`, else the yard. The e2e and the
      old tests run on the yard; `rebuild/test/citysim.test.ts` runs on the city (`npm run rb:test` runs both).
    - `sim/parts.ts`: the map's types and the shop emitter. `sim/cityscene.ts` (`buildCityScene`) turns the plan into
      parts: streets, the roundabout, forts, the four stalls, every lot, the landmarks, the skyline. A building is a
      `prism` part (its polygon); collision is the shared `polyBox`.
    - Drawn in 58 m squares (`CHUNK` in `render/world.ts`), hidden beyond the haze. `ambient.ts`: passers-by, decoration
      only, worked out from the match clock (no network cost), drawn only near you.
    - Only the four planned shops are open, all in the south quarters, because a shop plan can't be rotated yet. The
      other eight are shells ("OPENING SOON"); the landmarks are shut shells; BUY, CRAFT and SCRAP are signs.
    - Pictures, costs and a play check (duck, bank, sell): `node tests/rb-city-shots.mjs <dir>` (`NIGHT=1` for night).
  - **RB6.1 (plan v4, done): dense and tall.** Blake, from the pictures: "empty street... a bit too big... overwhelmed
    by different sized buildings... tight alley ways, back accesses... don't use too many irregular buildings". His
    answers (brief.md): avenues about 9 m wall to wall, ring streets 6.6 m; 1 to 12 floors MIXED EVERYWHERE (class
    shows in style, not height); about 15 small yards; 1.5 m and 3 m alleys; archways, walk-through ground floors,
    dead ends, shop back doors; low = worn brick and tin, mid = tidy with awnings, high = pale stone and gold; stay
    350 m. In `city.ts`: `row()` splits each lot into buildings, `Plot.cls` / `classAt` is the class by ring,
    `plan.arches`, kind `arcade`. Don't widen streets or thin the buildings without asking him.
  - **RB9 (in progress): after Blake's first PLAY (his words: `city350/brief.md`, "after PLAYING it").** He likes the
    density, the layout and the roundabout's size. Stage 1 (done, plan v5): avenues 12 m, ring streets 9 m, kerbs; a
    smooth roundabout with paved paths and crossings; fort plots half as big again; UNBROKEN street fronts with at
    most one through-alley a block (`plan.alleys`, dressed with dumpsters and chain-link: `fence()` in
    `cityscene.ts`); landmark forecourts (`plan.forecourts`) instead of dead-end roads; covered passages with stuff
    in; fenced basketball courts. Don't add gaps between buildings again. Stage 2 (next): the buildings' LOOK, from
    the OLD game ("always go back to the original Box Fort Banditz"): painted wall textures, shopfronts and signs on
    ordinary buildings, window and wall detail, grime and clutter, grass that isn't one colour. Stage 3: cars with
    basic pathing; a hit is a cartoon splat with a fart noise.
    - Stage 2a (done): PAINTED SURFACES. `render/look.ts` `painted()` draws the old game's wall and ground textures
      per pixel over the vertex colour; which one is in the colour's ALPHA (1 = plain, 0.98 = pattern 1, 0.96 =
      pattern 2...; 0.5 is still the player's colour, 0 still glows). `PATTERN` in `render/world.ts` maps a `Mat` to
      its pattern; a part with its own `color` gets none. New mats: `stone`, `clapboard`, `tiles`, `whitewash`.
    - Stage 2b (done): LIVED-IN STREETS, in `cityscene.ts`'s building loop: `sides` (the walls that face a street),
      a ground-floor business on the longest (`BUSINESS`, `CHINATOWN`, `LITTLE_ITALY` name lists, `FRONTS` colours),
      sills and air-con boxes in `windows()`, posters (`POSTERS`), tags (`TAGS`), bins, roof tanks, aerials; the two
      themed streets' gateways, lanterns, bunting and stalls. Costs triangles, not draws: watch the budget (the
      roundabout seen from above is at the limit). The sign sheet is 4096 x 4096, 64 px rows: every NEW sign text
      takes room, so reuse texts and colours.
    - Stage 3 (done): CARS. `rebuild/src/sim/cars.ts`: fixed loops (`ROUTES`), `carAt(i, tick)`: positions come from
      the tick (no network). They keep RIGHT, anticlockwise round the roundabout. `Sim.traffic()` (city map only)
      knocks down anyone in the way (`CARS` numbers; event `splat`; `sfx.fart`). Drawn by `View.drawCars` (one
      instanced mesh). Basic on purpose: no braking, no junction rules. If a street moves, move the loops (the test
      in `citysim.test.ts` checks every loop point is on tarmac).
    - **BLAKE'S MAP (2026-12-08, after stage 1): plan v6, DONE (`city.ts`: `grounds`, `bridge`; CHANGELOG).** Low = the blocks round the roundabout, mid = the next
      ring, high = the outer band (already how `classAt` works). NO roads cross the outer band (his red lines). Each
      landmark owns its WHOLE corner: NW THE BIG PIGGY BANK (a busy plaza or park in front), NE THE DUSTY RELIC with a
      big loading dock, SW THE BANKRUPT BALLET (a grand theatre: red velvet, gold balconies, a huge stage; steal
      instruments; the curtain can open on your robbery), SE LUCKY DUCK CASINO with a glass SKY BRIDGE (scenery for
      now) to HOTEL COST-A-LOT in the bottom middle. CHINATOWN = the east ring street (x = +126) between Stain Way and
      Rust Road; LITTLE ITALY = the west one (x = -126) between Soggy Road and Swanky Crescent: dressed streets
      (arches, lanterns or bunting, themed parody shopfronts, food stalls), no new enterable shops yet.
  - **RB10 (in progress): after Blake's SECOND play (2026-12-08).** His words: more black outline ("that cartoony Box
    Fort look"); "the windows look really weird"; pavements must leave room for a stall AND a walker; NPCs hittable;
    night is good; alleys need more detail; "when you walk past buildings, there's just a few rectangle colors";
    ONE cool basketball court, not several; kerbs "really weird": he wants the old game's slightly RAISED pavements;
    no pointless juts or unused odd shapes ("the spot next to... Beans"); more texture on the forts' dirt; more
    grass and bushes on the roundabout; "a really trash small wooden fence" round each fort plot; cars must keep to
    their own side with ONCOMING traffic, and look better. He likes the fort plots, the night, the dumpsters, the
    twelve real shops' look. His answers: pavements 3 m and raised; the old game's windows with variety by class;
    the old game's chunky toy cars in a few kinds; passers-by hittable NOW (calling the cops later); square the
    buildings off and furnish what's left; outlines about 1.5x and on windows and doors; the court in the low
    district near the roundabout; the fort fence waist high, wonky, with a gateway.
    - Stage A (done): `look.ts` `glazed()` draws windows (pattern 15 dark, 16 lit), shop glass (17), doors (18) and
      striped awnings (19) on ONE flat piece each. For 15 to 18 the part's `data` = [its random number, style / 8,
      how pale the frame is] goes in the vertex colour (it is NOT a colour), and the piece keeps its own 0..1 UVs
      (`faceUv`). Pattern ids are now 0.01 of alpha each. `INK` is 0.052. Signs use Bungee when it has loaded.
    - Stage B (done): raised 3 m pavements (the tarmac is drawn 14 cm down: `ROAD_DROP`, `View.ground`; the rules
      stay flat), squared-off buildings, ONE court, scrap fences round the forts, greenery, fuller alleys.
    - Stage C (done): `CARS.keep` ("right"; the loops always had an oncoming lane), four car kinds (`View.drawCars`,
      one instanced mesh each); passers-by are `sim/crowd.ts` (`Crowd`: positions from the tick, `hit(i, tick)` on
      the host and, via the `npc` event, on every client). Pictures: `node tests/rb-car-shots.mjs <dir>`.
    - (The roundabout view was trimmed in RB14; Blake: cars "just keep in their lane", as they do.)
- **RB7 (done): all twelve shops open.** Read `docs/rebuild/RB7-twelve-shops.md`.
  - The other eight plans are `rebuild/src/sim/shops2.ts` (`MORE_SHOPS`, `ALL_SHOPS`); the yard map still has the first
    four (`SHOPS`). A new shop also needs its colours in `render/dress.ts` (`IDENTITY`) and its keeper's outfit in
    `main.ts` (`STAFF_OUTFIT`).
  - `PlacedShop.turn` (0 north, 1 west, 2 south, 3 east). Builders draw the shop unturned (`unturned(s)`) and
    `swingPart` / `swing` put the pieces in place; `toWorld` and `toYaw(du, dv, s)` already turn. Solid pieces must
    stay plain boxes (no `ry`).
  - `test/shops.test.ts` checks whatever the loaded map has placed: four in the yard, twelve with `BFB_MAP=city`
    (`npm run rb:test` runs both). `test/turn.test.ts` stands each plan all four ways.
  - Cost rules: loot beyond `LOOT_REACH` (55 m) and a shop's inside beyond `INSIDE_REACH` (34 m) aren't drawn.
- **RB11 (done): four more shops, sixteen open.** BOWL MOVEMENT (mid, a bowling alley and arcade), INKOMPETENT
  TATTOOS (mid), BALLS UP SPORTS (low), HANDBAGS AT DAWN (high): `rebuild/src/sim/shops3.ts` (`NEW_SHOPS`; in
  `ALL_SHOPS`). One a quarter, placed by `EXTRA` in `city.ts` on blocks the first twelve don't use; `Plot.faceX` = the
  door faces east or west (turn 1 or 3 in `cityscene.ts`).
  - A plan can have `decor` (drawn, never solid: lanes, carpets, neon) and the fixture kind `cabinet` (arcade).
  - Their 33 loot ids have no models: `rebuild/tools/loot-wanted.json`, merged by `tools/loot-sync.ts` (the
    workshop's `loot.json` wins once it has the id). Plans drawn with `BFB_MAP=city npx tsx tools/shop-report.ts new`.
  - Waiting on Blake: a walk round the four; whether the bowling lanes should score (an aura task later).
- **RB12 (in progress): the police station, cops and jail.** Blake's brief, his answers and the four stages:
  `docs/rebuild/RB12-cops-and-jail.md`. Stage 1 (done): the station, a plan like a shop's in
  `rebuild/src/sim/station.ts` (`STATION`, with `CELL`, `EVIDENCE`, `RELEASE` for stage 2), placed by `STATION_AT` in
  `city.ts` (plot kind `station`; it is in `PLACED`, so tests say "16 shops and the station"). Fixture kind `bars`;
  plan fields `sign`, `civic`; outfit `cop`. Pictures: `node tests/rb-station-shots.mjs <dir>`.
  - Stage 2a (done): `rebuild/src/sim/cops.ts` (`Cops`, `Nav`: a half-metre grid of the map with A*; `CopMode`;
    `starsOf(heat)`), tuned by `COPS` in `tune.ts`. The host runs them (`Sim.cops`, `Sim.bust`, `Sim.setFree`,
    `SimPlayer.jailT`). They ride in a `cops` message (`ClientSession.cops`); the jail seconds ride in `inv`. No
    station on the map (the yard) = no police. Tests: `test/cops.test.ts` (city only);
    `node tests/rb-cop-shots.mjs <dir>`; test hooks `__rb.heat`, `__rb.cops`, `__rb.jail`.
  - Stage 2b (done): the old game's lock-picking. `rebuild/src/lockui.ts` is `client/src/game/lockpickUI.ts`
    copied; the lock itself is `shared/src/lockpick.ts`, run by the host too (actions `pickStart` and `pick` with
    `pin` and `t`; events `lock`, `lockr`; `SimPlayer.lock`). Solved = `Sim.setFree(slot, "picked")`: out the back,
    heat 1. While the screen is open the mouse and keys go to it, not to movement.
  - Stage 3 (done): STAIRS and an upper floor (the first in the rebuild). In a plan, a `Fixture` can have `y` (its
    base height), kind `step` (a block from the floor up: 12 of 28 cm make the stairs) and `unseen` (solid, not
    drawn: the window walls); `ShopPlan.upper` = { y, top, rooms, well } and `dress.ts` `dressUpper` builds the
    ceiling (with the stairwell's hole), the closed part of the upper storey and the roof. `station.ts`: `UP`,
    `CHIEF`. The layout checks and the staff's eyes ignore anything with `y >= 1.9`. Cops don't do stairs
    (`Cops.sees` is false above 2.4 m) and heat doesn't cool inside the station (`nick`). `__rb.place(slot, x, z, y)`.
  - Stage 4 (done): `Sim.report` (heat +1, event `seen`: `why` hit / loot / rob, `by` cop / walker; `SimPlayer.seenT`
    spaces them out), `Cops.anySees`, the `wanted` message (everyone's stars) and `View.board` (a painted card whose
    words change: the MOST WANTED board). Open for Blake: the questions at the end of the RB12 doc.
- **RB13 (done): faces and expressions** (Blake: the passers-by were "creepy"). `render/bean.ts`: everyone but the
  players has big eyes, brows, a smile and cheeks on face bones (`browL`, `browR`, `eyes`, `smile`, `gasp`);
  `Pose.mood` = calm / scared / angry / dizzy (`MOODS`); knocked flat is always dizzy. The face's small parts are
  added AFTER `withInk` (no outline shell: at 3 cm it swamps them). Passers-by: `Crowd.scare(i, tick)` (they hurry:
  their own clock runs ahead), `WalkerAt.mood`, `Sim.fright` and the `scare` event. `node tests/rb-face-shots.mjs
  <dir>`; test hook `__rb.mood("angry")`.
  - Cops: hat kind `police` (a peaked cap, chequered band, a gold badge on it), `belt`, `braid` (the chief), and
    `badge` (a gold shield ON THE CHEST: Blake's exception to the no-chest-plates rule, RB14, for the police only).
- **RB14 (done): Blake's calls.** Say "PEDESTRIANS", not passers-by, in messages, docs and on-screen text (the code
  keeps `Crowd` / `walkers`). A cop who merely SEES you carrying loot does nothing (the `loot` report was removed):
  cops come from a shop's call, a seen crime (hit a pedestrian, rob a rival, punch a cop) or heat. Pedestrians you
  haven't touched carry on with their day. The roundabout view is 627k triangles (budget 700k): loot is no longer
  drawn from a high camera unless the roofs are off; the face's small parts are low-detail balls (`dot`). To find
  what a view costs: `__rb.meshes()`.
- **RB15 (in progress): the BUY stall and DIRTY TRICKS.** Blake's answers: `docs/rebuild/RB15-buy-stall.md`.
  Stage 1 (done): RITA'S GEAR at the BUY stall. `rebuild/src/sim/gear.ts` (`GEAR`: id, name, slot, price, stock;
  `BIT`; `GEAR_FX`: every number). `SimPlayer.gear` is a set of bits, `spent` what they've paid; action `buy` (the
  item's number in `GEAR`, from 1); `Sim.stock` / `shopRev`, restocked when the day changes (event `restock`);
  events `buy`. The gear rides in `inv`, the stock in a `shop` message. MOVEMENT gear is applied in
  `sim/rules.ts` `stepPlayer(s, inp, arena, gear)`: the host and `ClientSession` both pass it. CARRYING gear is in
  `Sim.carry` / `canTake` (the sack's one hand-sized thing lives in `pockets`: `small()` and `sacked()` tell them
  apart). `MapMeta.buyPad` / `buyKeeper` (city only). The card is `#shop` (`openShop`, `drawShop` in `main.ts`).
  Tests: `test/gear.test.ts` (city only); `node tests/rb-shop-shots.mjs <dir>`; hooks `__rb.cash`, `__rb.shop`.
  - Stage 2 (done): DIRTY TRICKS. `gear.ts`: `TRICKS` (peel, marbles, chicken, horn: loot ids `trick_*`, shop
    `dirty_tricks`, cash 0), `TRICK_FX` (every number), `SHOP_SIZE`. A weapon is a THING: a pool of items made with
    the match (`Sim.tricks`, state Gone until bought; `spent()` puts one back). Action `buy` numbers GEAR.length + 1
    onwards put one in your hands (`buyTrick`); action `use` (with `yaw`) is the chicken's or the horn's one go;
    a peel or the marbles at rest is a trap (`SimItem.armAt`, `laidBy`; `Sim.traps`, host only, not predicted).
    Events `trap`, `use`. `Cops.deafen`. `MapMeta.tricksPad` / `tricksKeeper` (the low alley nearest the middle,
    found in `cityscene.ts`). `bank()` leaves weapons on you. Outfits `hiker` (RITA), `dealer` (`coat`).
    Tests: `test/tricks.test.ts`.
  - Tweaks (done, Blake's calls): pedestrians slip on traps (`floor(i, by, "trap")`); gear is DRAWN on players
    (`beanGeometry(outfit, gear)`, cached per combination; everyone's gear rides in a `gears` message,
    `DrawPlayer.gear`); nicked = your gear becomes a `confiscated_gear` item on the evidence shelf (`SimItem.gear`;
    grabbing it puts the gear on: event `regear`); the dealer's sales are announced.
  - Stage 3 (done): THE SHOPPING TROLLEY. `gear.ts`: `TROLLEY` (every number), `PUSHING` (a bit given to
    `stepPlayer` while your hands are on one: host and client). `Sim.trolleys` (a pool of 3; state 0 gone, 1 on its
    wheels, 2 tipped), `SimPlayer.pushing`, `SimItem.cart` (a thing riding in one is still a World item at rest),
    `trolleySpot` (shared: where a pushed one is), action `push` (R: let go / take the handle / stow what you
    hold), buy number `SHOP_SIZE + 1` (its stock is the last entry of `Sim.stock`), events `stow`, `tip`. A
    `trolleys` message (`ClientSession.trolleys`); `inv.push`. `View.drawTrolleys`. Tests: `test/trolley.test.ts`
    (city only); `node tests/rb-trolley-shots.mjs <dir>`; hooks `__rb.trolleys`, `trolleyKey`, `lootAt`, `tipCart`.
    Fort TRAPS come with the night raids, not now. A trolley is SOLID to players: `stepPlayer(s, inp, arena, gear,
    solids)` eases you out of every trolley but your own (host: `Sim.solidsFor`; client: `ClientSession.solids`).
    A fast belly slide tips one (`TROLLEY.slideSpeed`).
  - Known: item ids and the snapshot's item count are ONE BYTE (255 at most; the city has 213). Widen them in
    `net/codec.ts` before adding more loot or pooled items.
- **RB16 (done): police cars, riot cops and tasers.** Blake's answers and every rule: `docs/rebuild/RB16-cop-cars.md`.
  - `rebuild/src/sim/squad.ts`: `Squad` (two `PoliceCar`s; `CarMode` Patrol / Respond / Stopped / Return) and `Roads`
    (a graph of the avenues, ring streets and roundabout; `path()` ends at the nearest road to a spot). On patrol a
    car's place is `beatAt(id, off + tick / 60 * CARS.speed)` (`cars.ts`: nothing sent); off its beat it rides in a
    `pcars` message (`ClientSession.pcars`). Each car's crew are extra cops in `Cops.list` (`Cop.car`, mode `Ride`
    = not in the world; `Cops.enlist`, `deploy`). Numbers: `SQUAD` in `tune.ts`.
  - Riot cops: `Cop.riot` / `armor` / `zapCd` (set by `kit()` when sent after three stars), `CopMode.Aim`, `TASER`
    and `RIOT` in `tune.ts`, `CopHost.zap`, `Cops.shielded`, `Cops.floor(h, c, by, slipped)`. Outfit `riot`
    (`shield`, hat `riot`). A thrown hand-sized thing now floors any cop (`Sim.stepLoose`).
  - Tests: `test/squad.test.ts` (city only); `node tests/rb-squad-shots.mjs <dir>`; hooks `__rb.pcars`,
    `pcarsDrawn`, `riotAt`. Anything a client glides must be timed with `this.now()`, not `performance.now()`.
- **RB17 (stages A to C done; waiting on Blake's verdict on the benchmark block): his third play and the NEW ART
  DIRECTION.** Read `docs/rebuild/RB17-art-direction.md` first: his words, the brief, his answers, the questions.
  - The look to hit: an early-2000s city neighbourhood as a chunky black-outlined cartoon. Still TRASHINGTON. NO
    white, cream or pale-yellow walls: oxblood, russet, plum, petrol teal, charcoal, navy; one accent a business;
    cream only for lettering and small highlights. The posh end is dark and rich with gold.
  - Three weights of line: `Part.bold` (heavy, `INK_BOLD` in `render/world.ts`) for silhouettes, roof edges,
    awnings, big signs; the ordinary outline for frames, sills, props; `noInk` for panes and small marks.
  - `Part.hue`: a wall colour that KEEPS the material's painted pattern (`color` drops it). Building colours are
    picked per building in `cityscene.ts` (`HUES`).
  - `sim/bench.ts` (`benchBlock`, `BENCH`): BELL DELI, LAST STOP VIDEO, RIVET HARDWARE, outsides only, plain walls
    with sparse brick marks. Don't spread the style until Blake approves it. `?bench=0` = the plain building (for
    measuring). `node tests/rb-bench-shots.mjs <dir>`.
  - `sim/walks.ts` (`Walks`): the pavements, corner crossings, roundabout pavement and alleys as a small graph
    (`route`, `near`, `live`). Cops patrol on it (`Cops.newRound`; `Cop.pause` / `look` / `seed`; ALL eight patrol).
    Tests that need a cop standing at the station put one there (`stand()` in `test/cops.test.ts`).
  - Pedestrians: `crowd.ts` `days()` builds each one's DAY (stretches on their own clock: `Doing` Walk / Stand /
    Window / Shop / Chat); `Crowd.at` reads it. Pairs are walkers 2k and 2k + 1 (`PAIRS`). Still nothing sent.
    `node tests/rb-crowd-shots.mjs <dir>`.
  - Shop INSIDES are waiting for Blake's reference photos ("a massive overhaul"). A shop's floor, its tiles and any
    carpet must each be at least 1 cm apart in height, and clear of the yard strip under the shop (the flicker).
- **RB18 (in progress): Blake approved the new look; spreading it, and redoing the shops.**
  - Done: footpaths 4 m (`CITY.avenue` 8, `STREET` 14: buildings stand back, roads unchanged; don't narrow them
    again). Cars brake for PEDESTRIANS, not players (`Traffic`, `BRAKE` in `sim/cars.ts`: each car has its own clock
    that falls behind while it slows; the host decides (`Sim.brakes`), a `cars` message tells everyone; draw with
    `session.traffic.at`). Pedestrians never stop on a road (`onRoad` in `crowd.ts`).
  - Done: every ordinary building gets a DESIGN from `sim/facade.ts` (roofline x front x extras; `designs` in
    `cityscene.ts` records them). Walls are plain `color` now, not `hue` + pattern. Small marks cost triangles: the
    roundabout seen from above is near the 700k budget, so keep lintels and brick marks to the front wall.
  - **RB18.1 (done): RIVET HARDWARE is real, the first shop that isn't one box** (his photos:
    `docs/rebuild/refs/hardware/`; "Big warehouse + yard", planks, posts and cement as loot, a forklift that is a
    hazard, a keeper inside and a yard worker). The plan is `sim/shops4.ts` (`RIVET`; `FORKLIFT`, `forkliftAt`), its
    site `RIVET_AT` in `city.ts` (an L round the back of the deli and the video shop; `bench.ts` now builds only
    those two). A plan can have `cuts` (not its own floor), `yards` (open air, fenced), `shed` (roof height: a tall
    hall drawn by `dressShed` in `render/dress.ts`), `paint`, `hand` (the yard's keeper: `StaffState.yard`,
    `Staff.theirs`), and fixtures `fence` / `lumber` / `pack`. `perimeter()` and `floorRects()` in `shops.ts` give
    the outline and the floor. The forklift hits players only (`Sim.forklift`, event `splat` with `car: -1`), drawn
    by `View.drawForklift`. Item ids and the item count are TWO bytes now. `test/rivet.test.ts` (city only);
    `node tests/rb-rivet-shots.mjs <dir>`. Use this shop as the pattern for the next ones with a yard or a wing.
  - **RB19 (done): BOLT FROM THE BLUE is the MECHANIC'S** (his photos: `docs/rebuild/refs/mechanic/`; his answers
    and every rule: `docs/rebuild/RB19-mechanic.md`). A parts shop and a three-bay garage, 28 x 16 m, a `shed`.
    `sim/shops5.ts`: `BOLT`, `BAYS`, `HOIST`, `hoistY`, `hoistsIn`. Plan fields `hoists` and `chest`; a loot spot can
    be `hoist: n` (a wheel: it rides with that car, out of reach when up) or `chest: true`. Fixture kinds `hoist`,
    `tyres`, `drum`, `chest`, `tyrerack` (drawn by the dressing). A hoist is `{ up, at }`: its height comes from the
    tick it was pressed on (`Sim.pressHoist`, `hoistStep` runs BEFORE anyone moves; action `hoist`; event `hoist`;
    `splat` with `car: -2`; a `hoists` message; `ClientSession.hoists`). A lowered car is solid to players (discs:
    `Solid.r`). The roller tool chest is trolley `CHEST_ID` (`Trolley.chest`). `render/proc.ts`: the cars, hoist
    carriages, chest and stand-in loot models built in code (`procLoot`). `test/bolt.test.ts` (city only);
    `node tests/rb-bolt-shots.mjs <dir>`; hooks `__rb.shopSite`, `hoists`, `pressHoist`. A long shop (plan wider
    than 24 m) starts at its block's corner and its plot's door is its near end.
  - **RB19.1 (done): PROPER SHELVING, RIVET takes the whole corner, his calls on the mechanic's.** Blake: "proper
    shelving, with tools and items on them, I don't want just bland shelves and some random colours". In a `shed`
    plan the emitter HIDES shelves, racks, crates, benches and counters and `render/stock.ts` (`stockFixture`) draws
    them: steel shelving stocked by its LABEL (`THEME`: peg, paint, bins, screws, boxed, electric, pipes, coils,
    garden, bags, trim, ladders, oils, filters, offcuts). Add a label there for a new section; unknown labels get
    boxed cartons. Stock is `noInk` and leaves a gap round loot. Part shape `hex` = a cheap six-sided cylinder.
    RIVET is one rectangle now (`RIVET_AT.rect`, 22 x 38.6 m, one `cuts` notch at the roundabout corner); BELL DELI
    and LAST STOP VIDEO stand across the ring street on the same avenue, built MIRRORED (`cityscene.ts`, `BENCH`).
    The mechanic's: `HOIST.warn` (the buzzer), a dropped car floors cops and pedestrians too, event `sag`
    (`Sim.wheelsOn`), `handChases`, fixture kind `prop` (compressor, bumpers, exhausts). WATCH THE BUDGET: RIVET's
    inside is 76k triangles and the street past it is 695k of 700k.
  - **RB20 (done): BASS & DISORDER is the MUSIC SHOP with a MEZZANINE** (his photos: `docs/rebuild/refs/music/`; his
    answers and every rule: `docs/rebuild/RB20-music-shop.md`). 14 x 16 m, a `shed`, dark and neon. `sim/shops6.ts`:
    `BASS`, `MEZZ` (the mezzanine: 3.36 m up over the back half, a rail with a gap for the piano), `INST` (the styles
    of fixture kind `inst`), `AMP`, `DARK`, `PLAY`, `CRUSH`, `spotsIn`. Plan fields `spots` (things to USE with E:
    `amp`, `lights`, `play`) and `ground` (a shed's floor colour). Action `spot`; `Sim.spotAt`, `dark`, `useSpot`,
    `ampStep`, `crush` (a heave or drag coming DOWN faster than 5 m/s flattens whoever is under it: `splat` with
    `car: -3`); events `play`, `lights`, `amp`, `blast`; a `dark` message. Staff see 40% as far in a dark shop and
    never see anyone above 2.4 m. Part layer `loft` = inside a shop above its ceiling line (drawn with the shop's
    inside, hidden with the roofs): use it, not `roof`, for anything on a mezzanine. `render/music.ts` draws the
    instruments, slatwall, counter, front and neon; outfit `rocker`; `sfx.riff(what)`. In `main.ts` a spot within
    0.7 m beats loot for E. `test/bass.test.ts` (city only); `node tests/rb-bass-shots.mjs <dir>`; hooks
    `__rb.spots()`, `__rb.dark()`.
  - **RB21 (done): the music shop REFITTED: Blake said RB20 "feels like a nightclub".** Read
    `docs/rebuild/RB21-music-shop-refit.md`. He wants "a proper, cluttered independent instrument shop": NO neon
    strips, NO purple wash, no mirror ball. The front is copied from his photo (`refs/music/front/`): brick, a dark
    signboard, a red strip, two display windows and a recessed door in dark red timber. `ShopPlan.windows` = display
    windows in the FRONT wall (solid, but only piers, sill wall and head wall are drawn: you see in); `boards` = a
    plank floor; `FRONT` and `INST.windowBed` / `rack` / `secondHand` / `stool` in `shops6.ts`. Inside: plaster,
    timber skirting, honey slatwall with hooks, warm lamps. `Kit.mark` / `procMarks` in `render/proc.ts` = marks on
    a loot model with NO outline (the piano's DO NOT PUSH PIANO card). `?signs=0` hides every sign. This is the
    pattern for the next shops: a front from a photo, real windows dressed from inside, clutter built round how
    people use the place, fixtures low enough to see the counter from the door. The roundabout from above is
    698,874 of 700,000 triangles: trim something before adding to any front it can see. Waiting on Blake: the
    questions at the end of the RB21 doc.
  - **RB22 (in progress): RIVET HARDWARE to the music shop's standard, loot RARITY, a forklift you can steal.** His
    brief, the schedule, the audit and the open questions: `docs/rebuild/RB22-rivet-overhaul.md` (read it first).
    The music shop's level of detail is THE STANDARD for every shop now. Done: RB22.1 (a bean beyond 24 m wears a
    low-detail mesh: `beanGeometry(outfit, gear, far)`; the roundabout view is 583k of 700k; `node tests/rb-cost.mjs`
    lists a view mesh by mesh) and RB22.3a (`sim/rarity.ts`, `LootKind.rarity`; loot meshes are built with
    `withInkHalo` and drawn with the `LOOT` shader variant: per-instance `aRare` (colour, halo width) and `aFx`
    (rim + shimmer); `View.aimed`, `View.rareMode`, `?rare=A|B|C|0`; `node tests/rb-rarity-shots.mjs <dir>`; hook
    `__rb.putItem`). Blake's answers: highlight C; rarity belongs to the KIND (slots roll a rarity at restock); shops
    restock every MORNING; a stolen forklift can go ANYWHERE. RB22.4 (done): `target()` in `main.ts` takes the thing
    under the crosshair (else the nearest in front); `sightBlocked` / `eyeOf` / `reachPoint` in `sim/sim.ts` (the
    host's `claim()` checks it too); `lootCard()` and `.lootcard`; a banked shop thing sets `SimItem.sold` and stays
    gone until `Sim.restockShops()` at the day change (event `stocked`); `SimItem.serial` / `Rec.serial`.
    `test/ownership.test.ts` (both maps); `node tests/rb-loot-shots.mjs <dir>`. RB22.3b (done): `sim/stockroll.ts`
    (`ODDS`, `DEPTS`, `WILD`, `rollKind`); a `LootSpot` with `dept` is a SLOT rolled at the start and at each
    restock (`SimItem.slot`); prices per thing in `CASH`, rarity from the price. RB22.2 (done): `render/rivet.ts`
    (`rivetFixture`, `rivetDress`), `PROP` and `PA` in `shops4.ts`; a material NAME given to its `add` keeps the
    pattern (block walls = `brick` + `hue`). `test/stockroll.test.ts`; `ONLY=02,18 node tests/rb-rivet-shots.mjs`
    takes just those views. Watch: the e2e's two-player grab race failed once in six normal-speed runs (not
    reproduced). RB22.4b (done, a source review's fixes):
    `sightBlocked` lets a reach pass through the shelf a thing is IN only as far as the thing sits from its own face
    (`REACH_IN`), so tests must stand on the thing's own side (`standBy` in `test/gear.test.ts`); trolley loads are
    checked too; `settle()` rechecks sight; loot meshes grow (`lootMesh` in `view.ts`) and are made at first draw;
    `TABLES` in `stockroll.ts` = a slot with its own weighted table (the trophy cabinet; event `prize`); a loot kind
    is TWO bytes on the wire (203 kinds). Hook `__rb.allOf(kindId, n)`.
    RB22.5 (done): Rivet's PEOPLE. `StaffState.role` (keeper, guard, hand, cashier, manager; plan fields `cashier`,
    `manager`; `KeeperPost.role`), `StaffMode.Duck`, `Staff.trouble` / `punched` / `hittable`, `angry`, `rage`,
    `grudge`; numbers in `STAFF` (`duck`, `beside`, `sawSpeed`, `sawGiveUp`, `sawDown`, `grudge`, `shove`). ALL staff in
    every shop can be punched at their posts now (`Sim.hitStaff`: +1 if seen, `seen` event `by: "staff"`). Events
    `duck`, `outrage`, `nab` with `saw`. Outfits `cashier`, `manager` (`saw`). Pedestrians browse shops listed in
    `CROWD.browse` (`crowd.ts`). `ShopPlan.jokeY`. `test/people.test.ts` (city only);
    `node tests/rb-people-shots.mjs <dir>`. Changing the pedestrians' days moves everyone: tests that assume where
    a pedestrian or a clear road is must look for one.
    RB22.6 (done, a first version for his play): THE FORKLIFT. `gear.ts`: `FORK_ID`, `FORK` (every number),
    `DRIVING` / `LADEN` (bits for `stepPlayer`), `forkSolids`. `Sim.fork` { mode 0 at work / 1 stopped / 2 stolen,
    `lag` } and `forkStep` / `forkHits` / `forkBack`; off its loop it is trolley `FORK_ID` (`Trolley.fork`): you SIT
    on it (its place is yours), it loads and banks as a trolley. KEV is staff `role: "driver"` (plan field `driver`).
    A `fork` message (`ClientSession.fork`); event `fork` (off / stolen / back). The steering limit is in `main.ts`
    (`wheelYaw`). `test/fork.test.ts` (city only); `node tests/rb-fork-shots.mjs <dir>`; hooks `__rb.fork`,
    `forkOff`, `forkLoad`. The HUD's prompt is redrawn every 250 ms: a picture script must wait 20 frames to read it.
    RB22.7 (done): a second review's fixes and the measurements. `cartFits` / `cartRoomFor` in `gear.ts` is the ONE
    rule for what a trolley, the chest or the forklift carries (loading, the prompt, `Sim.check`). `buyTrolley` sells
    only the pool's trolleys (`Sim.trolleysLeft`). In the seat no worn gear applies (`gear &= DRIVING | LADEN`). The
    forklift's body for walls is `FORK.discs` (`forkEase`, `forkBlocked` in `rules.ts`). `Sim.stepOff`. A seen theft
    of the forklift = `report(p, 1, "fork", ...)`, once. Cops on their beats are sent 4 times a second
    (`COP_BEAT_EVERY`; `StaffView.dur`). Staff routes: `way()` and `gridOf()` in `shopcheck.ts` (don't call `path` or
    `makeGrid` in a match). `tools/net-report.ts`; `tests/rb-city-net.mjs` (two browsers on the city: needs both
    servers); `test/wire.test.ts`. A test's own action `seq` must come from its `act()` helper, or later actions
    are dropped as stale.
  - **FROM RB23: FORT WARS and the winnable match.** Blake's brief: `docs/rebuild/RB23-brief.md`. THE SCHEDULE IS
    `docs/rebuild/ROADMAP.md` (with his answers): keep it up to date. Never raise a budget to fit a feature.
  - **RB23.0 (done): THE MATCH.** `sim/clock.ts`: `CLOCK` now has `prep`, `start`, `rounds` (0 = the plain clock, as in
    every old test); `timeOfDay().phase` (ready / day / night / prep / over), `frozenAt`, `scavengeLeft`. The HOST
    sets the clock before making the match (`HostSession({ match: { rounds, prep?, start?, day?, night? } })`) and
    sends it in `welcome`; `Sim.matchOn`, `Sim.phase`, `matchStep` (auto-banking: `SimPlayer.bankAt`, `MATCH.bank` 10 s;
    the bell: `forfeit`), `Sim.over` / `scoreOf`, events `phase` and `over`, an `over` message each second. In a
    match E does NOT bank. People get `ROUNDS` = 6 (`main.ts`); tests get none unless the link has `?rounds=` (also
    `?day=`, `?dark=`, `?prep=`, `?ready=` in seconds). `matchHud` in `main.ts`; `#bankbar`, `#matchend`.
    `test/match.test.ts` (both maps; it sets `CLOCK` and puts it back); `node tests/rb-match-shots.mjs <dir>`; hook
    `__rb.match()`. NEXT: RB23.1, the six fort levels (a comparison sheet for Blake before the detail).
  - **RB23.1 (done, block-out art): THE SIX FORT LEVELS, built.** His answers: pay CASH at your fort; banking counts
    anywhere inside your fence; the gate is always open; start at level 1; bigger jumps; a room from level 3; his
    colour on flags and trim; a quick build gag; ONE fence, the plot's own, upgraded by level (never a second one).
    `sim/forts.ts`: `fortBuild(level, slot, f)` = { parts, solids } in the fort's frame (`u` right, `v` toward the
    market; `fortFrame`: `at`, `board`, `pad`, `yard`), `inPlot`, `PLOT`, `FORT_SIZE`, `FORT_BACK`, `TEAM`. Every
    level's solids are in `yardArena()` from the start, switched off: `setFortLevel(arena, slot, level)` (host AND
    each client: the `forts` message). `Sim.fortLv`, action `fortUp`, `setFort` (evicts whoever is in a new wall,
    `cops.refit`), `home(p)`, events `fort` / `fortup`, `Score.fort`; `FORT` in `tune.ts` (placeholder costs).
    A fort's walls are at 45 degrees: any NEW wall check must use a box's real outline when it has `poly`
    (`footSd`, `clipPoly`), never just its `w` and `d`. `View.setFort`, `buildLoose`; a fort's sign words must be in
    the sign sheet at load (`fortWords`). `test/forts.test.ts` (city only); `node tests/rb-fort-shots.mjs <dir>`
    (pictures and a play check); hooks `__rb.fortLv`, `fortAt`, `fortSet`; `?fort=1..6|9`. RB23.2 followed.
  - **RB23.2 (done): THE STASH ON DISPLAY.** His answers: real models on shelves; overflow into crates (never a
    hard limit); everyone sees it. `forts.ts`: `FortBuild.slots` (`small`, `big`, `crates`), `stashLayout(level, slot,
    f, kinds)` (dearest first; the same on every machine), `shelfSized`. `Sim.stashRev` goes up when a stash
    changes; a `stash` message (`ClientSession.stash`, `stashRev`); `main.ts` pushes the laid-out things into the
    loot draw list (negative ids) and the crates into `view.drawCrates` (64 at most, shared with the build gag).
    Shelving a stash stands on must be OPEN (a closed block hides it). Hooks `__rb.stashGive(slot, n | ids)`,
    `stashShown(slot)`. Not measured: four full forts in one view. Watch: `rb-e2e` at 110 ms failed once (14
    checks) and then passed twice. NEXT: RB23.3 (the safe, real costs from an economy simulation).
  - **RB23.0.2 (done): NET WORTH and SUDDEN DEATH.** `Sim.scoreOf` = cash + stash + parts (`MATCH.mats`) + 40% of worn
    gear (`MATCH.gear`). Level at the top: `suddenStart` (`CLOCK.sudden` 90 s, phase `sudden`, the rubber duck back at
    `duckHome`, no truce), `finish(winner)`; a `sudden` message and event; `over.duck`. A new `Sim` resets
    `CLOCK.sudden`. His calls: cars may still floor you in the preparation; NEXT IS RB23.1, the six fort levels
    (a comparison sheet for him before any detail).
  - **RB23.0.1 (done): a review's six match bugs.** At the bell loose shop loot off its shelf is swept (`swept` in the
    `phase` event); each thing banks ten seconds after IT reached the fort (`SimItem.fortAt`, `Sim.fortIds`,
    `bank(p, only)`; `bankAt` is the next one's start, for the bar); `Sim.truce` (not day or night in a match): no
    bowling, no players' traps; a level finish is a draw (`over.winner` -1, `over.tied`). `audio.ts` must stay
    importable in node (the `import.meta.glob` is in a try). A7.2: 108 CC0 clips from kenney.nl in
    `rebuild/src/sfx/` via `rebuild/tools/sfx-import.py` (`SOURCES.md`); a limiter and ceiling on the output;
    `CLIP.level`, `CLIP.burst`. This session's network allows kenney.nl and opengameart.org.
  - **THE A TRACK (from 2026-12-18): presentation, menus and audio**, beside the gameplay roadmap. His brief, the
    audit, the schedule (A1 to A11) and how sound is checked: `docs/rebuild/A-presentation-and-audio.md`. KEEP the
    original title tune (the pattern at the end of `rebuild/src/audio.ts`). He picked menu A (THE SIGNPOST) and logos
    1 + 4 (`screenshots/a2/`, mock-up `docs/rebuild/concepts/menu-concepts.html`); places the rebuild lacks are
    skipped. A6 and A6.1 are done: in `audio.ts` every source calls `room()` then `track()` (64 at once;
    never create a source any other way), a place is SCOPED (`sfxAt(dx, dz, yaw, fn, weight)`; in `main.ts`
    `hear(at, fn, weight)`; `gainAt` is pure; sounds outside a `hear` are centred), `loudest()` for sirens,
    `ears`, `previewVolume`, `stopAllSfx`; `soundtest.ts` = the page at `?sounds`; `node tests/rb-sound.mjs <dir>`
    (its own probe on the browser's audio calls). I cannot hear: every
    sound needs a way for him to judge it.
  - **A7 / A7.1 (2026-12-19): game sounds, and RECORDED sounds.** Blake found the code-made effects "not that
    great": a file in `rebuild/src/sfx/` named for a sound's key (`bonk.ogg`, `step.grass_1.ogg`; the key is the
    `sfx` function's name, then its word arguments joined by dots) replaces it at the next build (`clipFor`,
    `playClip`, `CLIP_GAIN`, `fileState`, `useRecorded`, `addTestClip` in `audio.ts`). The list he is filling:
    `docs/rebuild/sound-list.md`. Don't spend more effort polishing code-made effects he will replace. Also done:
    `sim/surface.ts` (`surfaceAt`: ten surfaces), `feel.surface`, `footfalls()` in `main.ts` (others' feet and
    slides), `thump()` (loot's own sound, else its material's), `golden_toilet` (WILD at RIVET), sixteen
    pedestrian looks (`w0`..`w9` in `bean.ts`). His answers: six rounds stay.
  - **A3 (done): THE SIGNPOST main menu.** `index.html` `#title`, the A3 block of `ui.css` (sized in `--u`),
    `src/menuscene.ts` (`SHOTS`, `GAGS`, `MENU`, `MenuScene`: a gag is a pure function of time, drawn with the
    match's own renderer; `Stage` helpers; litter goes at a camera cut), `View.setSky("dusk")`, `View.drawCrates`,
    `audio.ts` `startTitleMusic` / `stopMusic` (fades, one copy), `cityWash`, `sfx.paper` / `knock` / `confirm` /
    `card`. The old ids are kept (`#name`, `#host`, `#solo`, `#joincode`, `#join`, `#invite`). Links: `?sky=`,
    `?visit=`. Hooks `__rb.menu.state / hold / play / run / sky`, `__rb.musicState`. Tests:
    `node tests/rb-mainmenu.mjs <dir>` (both servers), `tests/rb-mainmenu-shots.mjs` (`WHAT=shots|skies|gags`,
    `ONLY=`), `tests/rb-menu-perf.mjs <label> [visit...]`, `tests/rb-menu-clip.mjs <dir>` (silent mp4). A camera
    shot must be composed from pictures (subject right of the signs, never inside a building). Blake APPROVED the menu
    (2026-12-19), which lifts his hold on the six fort levels.
  - WAITING ON BLAKE: `docs/rebuild/RB18-shop-designs.md`: a design for each of the NINETEEN shops (the three new
    ones become real), each with an annexe or yard of its trade. He approves or changes the list, then build RIVET
    HARDWARE with its lumber yard and BOLT FROM THE BLUE with the mechanic's garage first and show him. His store
    reference photos for the insides are still to come.
- **RB8 (in progress): what the city does.** Part 1 (done): the day and night clock, `rebuild/src/sim/clock.ts`
  (`CLOCK`: day 180 s, night 90 s; `timeOfDay(tick)`). The city follows it unless the link has `?night=`. Test hook
  `__rb.skip(n)` runs ticks without drawing; `node tests/rb-clock-shots.mjs <dir>`. Read
  `docs/rebuild/RB8-the-city-reacts.md`.
  - Part 2 (done): shop staff react. `rebuild/src/sim/staff.ts` (the host runs it: `Sim.staff`), tuned by `STAFF` in
    `sim/tune.ts`. Low = the keeper chases and knocks loot out of your hands (`Sim.nab`); mid = calls it in (heat
    +1); high = alarm (heat +2) and the guard chases. `SimPlayer.heat` rides in the `inv` message; staff off their
    posts ride in a `staff` message (`ClientSession.staff`). A staff id is its index in `KEEPERS`. Staff walk the
    shop's own grid (`shopcheck.path`), so they stop at the door. Tests: `test/staff.test.ts`;
    `node tests/rb-staff-shots.mjs <dir>`.
  - Still to do, in order: the high shops' SHUTTERS (a wall that appears mid-match: prediction must agree, nobody
    trapped), cops + jail + lock-picking + the police station, passers-by who react, heat cooling off.
- **Blake's answers for what comes next (RB7 doc, the last section):** day 3 min + night 1 min 30; staff by class
  (low chases, mid calls the cops, high alarms and shutters); caught = 20 s in jail with the lock-picking game as in
  the OLD game, and "a really cool police station"; you WIN by becoming mayor with AURA from a daily list of goofy
  tasks broadcast to everyone (gone once someone does one); BUY sells carrying gear, movement gear, silly weapons;
  more passers-by who react; a few slow cars. He has asked for a police station and (in an aura example) a bowling
  alley: ask where they go before adding them.
- **Waiting on Blake:** a play of `/v2/` and his verdict on the FEEL of RB5 (slide length, punch timing, throw
  distances, how much the view moves, glove size: the questions in RB5's section 10) and his calls on section 11.
  Then: tuning from his play, staff that react, and M3's cops (THE DUCK RUN, proposal section 7).

- **RB27 (in progress, branch `claude/rb27-central-square`): TRASHINGTON CENTRAL SQUARE** replaces the roundabout. Read
  `docs/rebuild/RB27-central-square.md` first (Blake's brief and every answer). NOT to be merged to `main` without his approval. RB27.0
  is a grey-box in `rebuild/src/sim/square.ts` behind `SQUARE` (`?square=1`, `BFB_SQUARE=1`, `window.BFB_SQUARE`); no detail until he
  approves the layout. `test/square.test.ts`; `node tests/rb-square-shots.mjs <dir>`; `tools/play-page.mjs <out> --square` packs his preview.

- **RB27.1 (done, same branch): INTERIOR STREAMING.** Read `docs/rebuild/RB27.1-room-to-grow.md`. `render/stream.ts` (`Streamer`, `STREAM`): shops'
  insides are built in time slices before they can be seen and dropped when you're clear; drawing only, never the simulation. Static meshes are
  `seal`ed (`geo.ts`): their arrays are dropped after upload, so don't read or grow them, and give `View.restore` a way to make them again.
  Budgets: heap 400 MB (Blake), `gpuMB` 512, 250 draws, 700k triangles; `ALLOW` in `budget.ts` per place (checked by `test/stream.test.ts`: measure a
  new shop there BEFORE dressing it). `node tests/rb-stream.mjs`, `rb-stream-net.mjs` (needs the server), `rb-same-look.mjs` + `.py` (pixels, two builds),
  `rb-memory.mjs`, `rb-stress.mjs`, `rb-soak.mjs` (half an hour); `BFB_MAP=city BFB_SQUARE=1 npx tsx tools/host-bench.ts`. `?stream=0` = everything
  always loaded. Cloudflare builds every branch: `https://<branch, / as ->.box-fort-banditz.pages.dev/v2/` (no merge to `main` needed).

- **RB28 (done, on `claude/rb28-clock-tower`, NOT merged to `main`): CENTRAL SQUARE 2.0, THE CLOCK TOWER.** Read `docs/rebuild/RB28-clock-tower.md`
  first. Blake's picture (`docs/rebuild/refs/square/central-square-2.jpg`) is the primary reference. One tower with FOUR counters replaced the eight stalls.
  - The square is ON by default in a browser (`?square=0` = the old roundabout). In node it is on only with `BFB_SQUARE=1`, so the older tests still test
    the roundabout; several take `BFB_SQUARE=1` too (test spots that assumed an empty middle moved).
  - `sim/square.ts` = every measurement (`SQ`, `MERCHANTS`, `padOf`, `atCounter`, `PROPS`, `PODIUM`). `render/tower.ts` + `towerart.ts` = the building and its
    one painted sheet; `View.raiseTower` puts it up (again, after a lost graphics card). `src/tnn.ts` = the screens and the newsroom's rules (`DESK`);
    `src/merchants.ts` = what the four of them do and say; `render/pigeons.ts`. All of that is each player's own screen: nothing is sent.
  - Selling only at PENNY's, scrapping at STEVE's or your fort, `fortUp` only at DAVE's (`YARD.buildPad`), gear only at BARRY's. STEVE also sews the padded
    sling (action `spot`). Traps don't go off at a counter, but players using one CAN be punched (Blake: "Leave them punchable"). `counterAt()` in `main.ts` decides which one E means.
  - `test/square.test.ts`, `test/counters.test.ts`; `node tests/rb-square-play.mjs <dir>` (`PART=stash|shops|card|clock`, run them side by side),
    `rb-square-shots.mjs`, `rb-square-bench.mjs` (twelve situations; `PART=1|6`), `rb-square-walk.mjs` (a silent clip). THE BUDGET: RIVET's stop in the stress test is 696k
    of 700k triangles; `inkLast` / `farAway` (`geo.ts`) and `beanSpeck` leave off outlines under a pixel. `knock()` in `net/rtc.ts` retries a join. A flower or knob is a `bud` (20 triangles), not a ball.

- **RB29 (done, on `claude/rb29-architecture`, NOT merged to `main`): THE ARCHITECTURE. Blake APPROVED the look ("I am so happy with").** Read
  `docs/rebuild/RB29-architecture.md` first (his brief in short, the kit, costs, proposals for the real shops' outsides and landmarks, questions).
  - CHINATOWN and LITTLE ITALY are OUT of the game (Blake, 2026-12-24). Don't bring them back unless he asks; older notes above that mention them are history.
  - It's the default everywhere (`ARCH` in `sim/archi.ts`: `all`); `?arch=0` / `BFB_ARCH=0` = the city before, `1` = the first sample. `restyle()` dresses a
    building: a long wall is a ROW of `house()`s; `corner()` = turrets; `alley` walls are backs. What changes the outline is real; what you see face on is a
    picture on `render/archiart.ts`'s sheet (part shape `art`; name + `+` = lamplit). NOTHING in it may be solid (`test/archi.test.ts`).
  - Shape `blob` = a cheap ball. `Part.out` = fixed to a wall: its hidden face isn't drawn. `thinOut` (`geo.ts`): blocks leave off thin outlines past 58 m, heavy
    ones and trims past 100 m, only with the look on.
  - **RB29.2 (done): ROOM, AND THE PROOF.** Read `docs/rebuild/RB29.2-will-it-fit.md`. `render/sight.ts` (`Sight`: what buildings hide; `rooms`: shops are seen into only
    through doors, `windows` and `GLASSY` sides) and `render/batch.ts` (`Batch`: streets, roofs, fronts, one draw each). Anything new that draws itself must ask `View.seen` /
    `shopSeen`. After any change to these, or a new shop: `node tests/rb-sight.mjs 40 <seed>` (`NEAR=x,z,r`, `HIGH=1`, `EXTRA="&future=1"`): it must differ by no more than a few dozen pixels.
  - `?future=1` / `BFB_FUTURE=1` (`sim/future.ts`) = 15 more shops and 4 landmarks in full-weight stand-ins: run `rb-stress.mjs <out> "&future=1"` before and after big features.
    Today 605k triangles and 104 draws; packed 715k and 142. `worstView` in the report says where. Ids sent between players must never depend on decoration.
  - `node tests/rb-arch-shots.mjs <dir>` and `rb-street-shots.mjs <dir>` (`ARCH=0|1|all`, `HOUR=`, `ONLY=`, `SCALE=`); `node tests/rb-stress.mjs <out.json>`.

- **RB30 (done, on `claude/rb30-filthy-rich`, NOT merged to `main`): THE FILTHY RICH UPDATE.** Read `docs/rebuild/RB30-filthy-rich.md` first.
  - **The win:** fort level 5 and $25,000 CASH, both at once (`sim/wealth.ts` `WEALTH`; `Sim.wealthCheck`, once a step, host only). `Over.how` = rich / time / duck;
    `CLOCK.end` stops the clock early. `payout()` is the ONE sum for what Penny pays (host and till). Forts take materials (`FORT.parts`); spent ones go in `matsUsed` (the
    books in `Sim.check`). A fort counts for `FORT.worth` 1.5 when time runs out: at 1, never building won most.
  - **Prices:** `PAY` in `loot.ts` (5.5) multiplies every price but legendaries'. Change the economy THERE and rerun `BFB_MAP=city BFB_SQUARE=1 node --import tsx tools/wealth-lab.ts`.
    Tests take prices from the data, never as typed numbers.
  - **Another match:** `HostSession.rematch(hold)` / `begin()`; the client makes a new `ClientSession` on the same link (`onRematch`) and `freshMatch()` in `main.ts` forgets the last one:
    ANY new state kept in `main.ts` during a match must be reset there. The lobby is `holding()` (the countdown held); hosting from the menu starts in it, tests don't.
  - **A pathway** = an entry in `PATHS` + a dressing file (`sim/fortwealth.ts`) + its own win check. Never show buttons for pathways that aren't built.
  - **Interface:** `src/ui/`: `icons.ts` (the only icon set: no emoji), `hud.ts` + `hud.css` (sized in em from `--hud`; setters only write what changed), `guide.ts` (what next: pure, tested),
    `counter.ts` (Dave, Barry, the coat), `party.ts` + `render/party3d.ts`, `results.ts`; `box.ts` (TAB = look only). Item and fort pictures: `render/portraits.ts`, taken once at load.
    `toast(text, colour, icon)`: red = important, stays longest; long lines are cut at a sentence. After any change: `PART=hud|box|counters|forts|end node tests/rb-ui-shots.mjs <dir>` (side by side).
  - **Stutters:** `src/stutter.ts` (F8; pause menu). Police routes are sliced (`COPS.squares`) and regions are labelled: never call `nav.path` in a match. Every shader is built behind the menu
    (`View.shaders`): after adding a material or a new kind of mesh run `node tests/rb-firstuse.mjs` (it must say none was built in play).
  - `node tests/rb-rich-net.mjs` = a win, rematch and lobby between two browsers. Fort preview: `?tour&solo&map=city`.

- **RB31.1 (done, on `claude/rb31-cardboard-folder`, NOT merged to `main`): THE CARDBOARD FOLDER.** Read `docs/rebuild/RB31-cardboard-folder.md` first. It replaces RB30's inventory tabs.
  - TAB = exactly three pages (`ui/folder.ts`, pure text from a `Stand`; `box.ts` is the window and the tills). Never add a fourth, or a materials / equipment / stash page. All prices and targets come from
    the shared rules: never type an example number into a page.
  - `ui/track.ts` = the wishlist. What is owned, what scrapping COULD give, and what is still to find are never added together. `track` in `main.ts` is private to the player and never sent.
  - A gold star = "your fort needs this", nowhere else (legendary's mark is a crown). FIND ... buttons only show the way (`track.errand`, `ERRANDS` in `guide.ts`).
  - `worthOf` in `sim/wealth.ts` is the ONE sum for final worth. Style names inside the folder are scoped under `#lootbox`; the till's `article` has the classes `sell` / `salvage`: don't reuse those names.
  - After any change: `PART=box|more|counters node tests/rb-ui-shots.mjs <dir>`, `node tests/rb-folder-perf.mjs`, `node tests/rb-folder-net.mjs` (three browsers; both servers). The hooks `__rb.cash` / `mats` ADD.
  - Blake's three reference pictures and the RB31 economy brief never reached the session that built this: compare when they come.

- **RB31.2 (done, on `claude/rb31-economy`, NOT merged): THE ECONOMY.** Read `docs/rebuild/RB31.2-economy.md`. Every price, rarity, cap, fort and gear cost and the win are in `sim/economy.ts`; change it
  there, run `tools/economy-lab.ts`, then the tests. Win = level 5 + $2,000. Nothing is `hands`-sized any more except tricks: small things are `pocket`, big ones `heave` or `drag` (`isBig`). In tests put a
  known thing in a place by setting its `kind`: what stands on a shelf is rolled each morning. New goods' models: `render/goods.ts`. Level 6 as a real choice is Blake's call (the doc's last section).
- **RB31.3 (done, on `claude/rb31-hands-and-map`, NOT merged): ARMS, THE HELD FOLDER, THE FOLDING MAP.** Read `docs/rebuild/RB31.3-arms-and-map.md`.
  - `HeldUp` (`render/held.ts`) is the ONE owner of what is in view in your hands. The game only says what it wants up (`view.want`, from `box.open` / `chart.open`); never animate the board or the page another way.
  - `shapeOf` (`render/boardart.ts`) is the one sum for where the board is: picture, page and gloves all use it. Keep the page off the rim: the thumbs are there.
  - `stillHands` = the arms and board don't move. `reducedMotion` is the camera only, and is ON by default: never tie anything else to it.
  - After a change: `test/arms.test.ts`; `ONLY=pages|map|keys|anim SIZE=WxH UI= REDUCED=1 node tests/rb-held-shots.mjs <dir>`, `rb-arms-shots.mjs`, `rb-held-perf.mjs`, `rb-held-clip.mjs`; the workbench is `tools/lab/arms.html`.
- **RB31.5 (done, on `claude/rb31-ui-concepts`, NOT merged): THE SCRAPBOOK.** Read `docs/rebuild/RB31.5-scrapbook.md`. Blake's taste, in order: the first pages were "childish... cheap mobile game"; the next "too muted, brown,
  serious"; a close copy of his own picture "still looks like a cheaply draw AI... work on your own accord". What worked: things from the GAME (staged photographs of the real bandit) on real-looking paper.
  - Never put smooth vector mascots, one-weight icon sets, or gradient-and-rounded-corner panels in the interface. Make a texture (`rebuild/tools/art/paper.py`), stage a photograph (`photos.ts`), or draw it in pen (`scenes.ts`).
  - PRINT (Fira Sans Extra Condensed) = a fact; PEN (Covered By Your Grace) = the bandit talking. If a fort's look changes, retake its photograph (`node tools/art/bake.mjs photos <dir> fort3`).
  - After a change: `ONLY=win|fort|stuff|map SIZE=WxH node tests/rb-page-shots.mjs <dir>`. Only goods the shops stock have models: bank stocked things in tests, or they show as a box.

- **RB32 (done, on `claude/rb32-night-raids`, on top of RB31.5; NOT merged): NIGHT RAIDS and THE SAFE.** Read `docs/rebuild/RB32-night-raids.md`. Numbers: `sim/raid.ts` (`RAID`, `SAFE`). The host runs it (`Sim.liftStart`,
  `raidStep`, `safeKeep`; actions `lift` with `ids: [fort, place, kind]` and `safe`; events `lift`, `liftoff`, `raid`). A lifted thing is a `loan` from a pool of 12 (`SimItem.loan`): never restocked. `Rec.safe` is off the shelves
  (`onShow` is what everyone is sent); `Rec.favourite` only means "not for sale". ALL unit tests pass now: a red one is news. `node tests/rb-raid-net.mjs <dir>` (two browsers); hooks `__rb.shelf(slot)`, `aim()`, `check()`.

- **RB33 (done, on `claude/rb33-home-security`, on top of RB32; NOT merged): HOME SECURITY.** Read `docs/rebuild/RB33-home-security.md`. `sim/snares.ts`: the four, `SNARE_FX`, `SNARE_ROOM`, places (`patchOf`, per fort level: the
  test checks each is clear of every wall), look (`snareParts`, part of the fort's one mesh). Host: `Sim.snareStep`; the tape is the `STUCK` bit to `stepPlayer`, so both machines predict it. Action `snare` (1 to 4) at DAVE's; events `fitted`,
  `snare`. PENNY shuts at night in a match (`RAID.pennyShuts`, `pennyShut()`; Blake hasn't agreed to it yet): tests that sell must do it by day or at the bell. "Trap" in the code still means a thrown peel or marbles. `node tests/rb-snare-shots.mjs <dir>`; hooks `__rb.snareSet(slot, bits)`, `snares()`.

- **RB33.1 (done, on `claude/rb33-1-polish`, on top of RB33; NOT merged): HOLD IT PROPERLY.** Read `docs/rebuild/RB33.1-refinement.md`.
  - `render/grips.ts` = how each thing is held (looks only). A new loot kind gets a grip by its shape; add to `OWN` only if it looks wrong. Check: `ONLY=hold,throw THINGS=<id> node tests/rb-held-things.mjs <dir>` (it prints how much of it you can see).
  - Loose loot banks for whoever's fence it is inside (`Sim.strays`). A theft is tied to a RECORD (`Lift.rec`), never a shelf place. Future fort prices are never shown: only the next level's.
  - `__rb.skip` runs the host without the player's own inputs, so a knock-down never wears off under it: use `advance`.
  - `rb-e2e.mjs` runs on the YARD by name (`map=yard&square=0`): index.html gives any link without a map the city. `SIZE=240x135` on a machine that draws in software.
  - After a change: `rb-windup.mjs`, `rb-raid3-net.mjs` (needs the server), `test/raid.test.ts`, `test/arms.test.ts`. Raid numbers: `tools/economy-lab.ts raids`. Films: `rb-polish-clip.mjs`.

- **RB34 and RB35 (done, on `claude/rb34-arms-and-room`, on top of RB33.1; NOT merged): RIVALS, AND THE WANTED THING.** Read `docs/rebuild/RB34-35-rivals-and-wanted.md`.
  - `sim/rival.ts` = computer bandits for solo (`HostSession.rivals`, `Crew`; link `?rivals=0..3&skill=1..3`; setting `rivals`). A rival only ever sends inputs and actions: never give one anything a player hasn't got. A new thing to do in a match = teach them it.
  - **Balance questions: play matches, don't argue.** `bash`-parallel `BFB_MAP=city BFB_SQUARE=1 npx tsx tools/rival-lab.ts <matches> <seed> usual [secs=4 traps=0 raid=0 hot=0 ...]` (about 11 s a match).
  - Traps: `TAPE` and `GLOVE` in `snares.ts` are placed from a map of the ways in. If a fort's walls or shelves move, `test/snares.test.ts` says which trap is no longer on the way.
  - `sim/hot.ts` = the wanted thing (`HOT`, `HOTS`); `Sim.hotStep`; a `hot` message; event `hot`. Its kinds have shop `hot` and are in no shop's stock.
  - The arms: `RUN` in `hands.ts`; the fist is locked to the forearm in a sprint (Blake: less wrist, more arm). `node tests/rb-run-frames.mjs <png> [run|walk]`.
  - Memory: `node tests/rb-heap.mjs` says who holds what. Anything copied into a batch must be let go of; `Geo.clear()` scratch that a closure would keep.
  - `DRAW=0` on `rb-e2e`, `rb-folder-net`, `rb-raid-net`, `rb-raid3-net`, `rb-rich-net`: run them so on a machine that draws in software.

- **RB35.1 (done, on `claude/rb35-1-refine`, on top of RB35; NOT merged): REFINEMENT.** Read `docs/rebuild/RB35.1-refinement.md`, and `docs/rebuild/city-growth-plan.md` before adding any place.
  - What the card says goes by ONE written order (`nextStep` in `ui/guide.ts`). A new kind of step gets a place in that order and a line in `test/guide.test.ts`. Never promise an outcome that isn't certain.
  - One event is told ONCE. If the news banner says it, there is no note as well; `Story.fact` = the banner shows the line you need, `tower` = the tower's screens only.
  - The host decides who has the wanted thing and where it was seen (`hotStep`, `hotLook`); places in words are `sim/places.ts`.
  - `HostSession` `order` = who gets which fort (dealt out for people, not in tests). Never assume the host is slot 0. The north-west fort has no shop near it: the next low-end shop goes there.
  - Rivals use the players' own sums (`payout`). `PEOPLE` in `rival.ts` is their character.
  - Arms: `Weight` (springs) and `SWAY` in `hands.ts`. A thing's size and grip come from its real points (`holdOf`). After a change: `test/arms.test.ts`, `rb-held-all.mjs`.
  - Anything built mid-match is built in slices (`planFort`, `looseSteps`, `inkSteps`). After a change that builds things: `node tests/rb-cpu.mjs <out.json> 14400` must show no frame over 16.7 ms that comes back at the same place every run.

- **RB36 (done, on `claude/rb36-room-and-rivals`, on top of RB35.1; NOT merged): ROOM, AND RUDER RIVALS.** Read `docs/rebuild/RB36-room-and-rivals.md`.
  - A place with a picture of its own hands its canvas to `Picture` (`render/picture.ts`), once everything on it is painted: never a `CanvasTexture` that stays all match. `node tests/rb-pictures-near.mjs <dir>` (`OLD=` another build).
  - Rivals: `lob`, `heckle`, `armed` in `rival.ts`. A dirty trick in the hand isn't loot: any new rule that asks "is `p.held` set?" must ask `armed` too, or they stand about for ever.
  - `facing` in `stockroll.ts` says which way round a thing goes on a shelf. `src/slow.ts` tells a struggling computer what to change; never lower anybody's graphics for them.

- **RB37 (on `claude/rb37-night-shift`, on top of RB36; NOT merged): FORTS, FORTUNE & NIGHT SHIFT.** Read `docs/rebuild/RB37-night-shift.md`; Blake's brief is `RB37-brief.md`.
  - **THE ART DIRECTION is permanent: `docs/rebuild/art-direction.md`** (Gilded Age American industrial city; NOT steampunk, NOT Victorian London). The audit, palette and order of work: `art-audit.md`. RIVET's outside
    (`render/rivetfront.ts`) is the pattern.
  - `sim/gates.ts`: forts are PRIVATE in a match, day and night. `keepOut` runs inside `stepPlayer` on both machines (bits 26 to 29 = locked to you); going out is never stopped. `Sim.letIn` / `canPick` / `gateStep`; `picks` is
    a count, not an item; a pass is ten seconds. Tests that put a thief in a fort must call `sim.grant(slot, fort, secs)`. `raided` counts a whole ROUND now.
  - `sim/fortyard.ts`: fences by level, each owner's emblem and flag shape, the gate's leaves (`View.setGates` swings them). TEAM = `PLAYER_COLORS`. The starter box is level 1's only. Never put a fort inside a fort again.
  - `owned` (yours) and `gear` (on) are different; `wear` / `unwear`. Scrapping only at STEVE's (`YARD.scrapPad`); the old maps with no Steve still do it at home.
  - `FORT_GOODS` (`economy.ts`): things Dave wants WHOLE; `goodsFrom` is the one rule for which of yours it would be. `STAPLES` in `stockroll.ts` keeps them in the shops each morning.
  - FELL OFF A LORRY (`DROP` in `stockroll.ts`, `YARD.drop`): eight of RIVET's things on the pavement up north, put there so the four forts win evenly. After anything that moves loot or prices, check the seats again: `tools/rival-lab.ts` (about 200 matches).
  - NIGHT: `SimItem.taken` / `night`, `Rec.night`, set once by the host; every price goes through `saleValue` / `paysFor` in `wealth.ts`. Never multiply by two anywhere else.
  - The night shift of police: `COPS.nights` (`Cops.clockOn`). TNN flashes: `ui/brock.ts`, a story with `tower: true` is on the tower only. Banking card: `ui/bankq.ts`. Dave's model: `render/fortview.ts`.
  - After a change: `test/gates`, `goods`, `night`; `rb-gate-shots.mjs`, `rb-dave-shots.mjs` (`PART=dave|night`), `rb-tnn-shots.mjs`, `rb-fort37-shots.mjs`; `tools/rival-lab.ts` (`recipe=old|soft|half|brief`), `tools/block-lab.ts`
    (what holds forts up).

- **RB38 (stages D to H, on `claude/rb38-every-street`, on top of RB37; NOT merged): EVERY STREET HAS A STORY.** Read `docs/rebuild/RB38-every-street.md`; the brief is `RB38-amendment-brief.md`.
  - Its missing stages A to C arrived as a new brief and are RB38.1 (next entry).
  - `sim/finds.ts` = things you can search (`FINDS`: odds, coins, who minds). The host rolls (`Sim.search`); a `finds` message carries which are empty. Legendary finds never double at night. Drawn by `render/rummage.ts`. Where they stand is worked out LAST in
    `cityscene.ts`, and must not depend on the look (`?arch=`): everybody's list has to be the same.
  - A SMALL SHOP = a plan with `nook` in `sim/shops7.ts` + a line in `NOOKS` (which building) + colours and a few props in `render/nook.ts` + goods in `economy.ts` + a model and a line in `goods.ts` / `quips.ts`. `minds: "camera" | "bell"`, `unmanned`. Don't build another
    big shop unless he asks. Allowance: 30,000 triangles; run `tools/nook-report.ts`. `?nooks=0|2` = without them, for measuring.
  - `skim` / `unbury` (`geo.ts`) drop what can't be seen (undersides, plank ends inside posts). Roads lie BELOW zero: never drop by height alone. Check with `VIEWS=square,plan,street node tests/rb-same-look.mjs`.
  - More to steal = shorter matches. After adding any, run `tools/rival-lab.ts` (about 100 matches: 50 can mislead you by a lot on which fort wins).

- **RB38.1 (on `claude/rb38-1-polish`, on top of RB38; NOT merged): MULTIPLAYER, GAMEPLAY & CITY POLISH.** Read `docs/rebuild/RB38.1-polish.md`; the brief is `RB38.1-brief.md`.
  - THE NEWS REPLACED THE GRACE PERIOD. The clock's phase is still called `prep`, but it is TNN's round-up: everybody is frozen and `Sim.apply` refuses every action. `sim/broadcast.ts` = what BROCK says (a line may only be said when its
    condition is true; `f.best` is -1 when the thing is in a safe, so ask `f.best >= 0` first), the awards, the timing. The host writes it once (`Sim.broadcast`), a `tnn` message carries it, `ui/show.ts` draws it. Never put gameplay in it.
  - Combat numbers: `PUNCH` in `tune.ts` (`down`, `rise`, `immune`, `steady`, `spill`). Anything that attacks must call `bare(p)`. Look: `Bean.tumble` (five falls, chosen by the event's `fall`).
  - Things too big to pick up are HAULED: `sim/haul.ts` (`haulStep`, run by the host and by your own machine). Never draw a small copy in the hands. How a thing is carried goes by its size: `byHand` in `loot.ts`.
  - Small shops' own details: `render/nookfun.ts` (part of the room's one mesh). A sign on a right-hand wall is turned by +90 degrees, on a left-hand one by -90.
  - Surprises: `LIVES` in `finds.ts` says which live where. A banana peel out of a bin is a real one.
  - `test/fuzz.test.ts` = four players doing anything at all: run it after any change to the rules. `tools/ways-lab.ts <way> <matches> <seed>` = ten ways of making a living; `GIVE=skates` = what a piece of gear is worth.
  - After a change: `test/combat`, `broadcast`, `refine`, `fuzz`; `rb-combat-shots.mjs`, `rb-show-shots.mjs`, `rb-nook-shots.mjs`.

- **RB38.2 (done, on `claude/rb38-2-loot-loop`, on top of RB38.1; NOT merged): DRAG IT HOME.** Read `docs/rebuild/RB38.2-loot-loop.md`; the brief is `RB38.2-brief.md`.
  - THE RULE: common and uncommon go in a pocket and are cheap; rare, epic and legendary are big and hauled. No exceptions in any shop or bin (`test/loop.test.ts`). A new good gets a rarity, a price in `WORTH`, `p` or `d`, and a believable size; never make a small thing dear or a dull thing heavy.
  - Two kinds of place (`stockroll.ts`): a shelf, and a PRIZE place (its plan's `item` is something hauled; `room: [across, deep]` = the floor there is). After adding or moving one: `BFB_MAP=city BFB_SQUARE=1 npx tsx tools/prizes.ts` (it must say nothing is in anything), then `test/routes.test.ts`.
  - `sim/haul.ts`: the thing has a place of its OWN (`Haul`), checked by its whole outline (`inInto`, `footClear`); host and your own machine run the same `haulStep`. Whatever ends a haul goes through `Sim.setDown`; loose big things move by `stepBig`, never `stepItem` (that is for balls). Put a big thing into the world with `roomFor`.
  - `RETIRED` = known, in nobody's stock (tests and pictures still use some). `PRIZES` in `goods.ts` = the big models.
  - `src/seat.ts` = whose seat is whose, by Web Locks. Never clear a token before the host has answered. `node tests/rb-tab-net.mjs`.
  - A swing calls `bare(p)` when it STARTS (`Sim.swing`), not when it lands.
  - The lorry's pile (`DROP`) is what evens out the four forts: move it, then play about 100 matches. After any change to stock: `tools/rival-lab.ts`, `tools/ways-lab.ts` (13 ways).

- **RB39 (done, on `claude/rb39-open-for-business`, on top of RB38.2; NOT merged): OPEN FOR BUSINESS.** Read `docs/rebuild/RB39-open-for-business.md`; the brief is `RB39-brief.md`, his nine decisions `RB39-decisions.md`.
  - Six new SMALL shops (`sim/shops8.ts`, drawn by `render/nook8.ts`, models `render/goods39.ts`): STAN'S and SOLE SURVIVOR (low), SNIP HAPPENS and FLASH IN THE PAN (mid), TICKED OFF and THE UPPER CRUST (high). Twelve small ones in all. Sites are in `NEWEST` (`shops7.ts`); before moving
    or adding one: `tools/shop-map.ts` (walks from all four forts; `.py` draws it).
  - A shop's class is its plan's `tier` and nowhere else. `LEGENDS` (`economy.ts`) = the only shops that may hold a legendary. `ROUNDS` + `SMALL_BARE` = a small shop's `main` prize place is bare one morning in four, never two of one round together.
  - `rollSlot` may answer `NOTHING` (-1). `pool()` never lets in what doesn't fit; `MISFITS` lists places nothing fits (`tools/prizes.ts` fails on any).
  - A prize must not stand BEHIND its shopkeeper: the pawn shop's did for a day, and nobody got it home. In a posh small shop a pocketed thing is one star, the prize two (`witness` in `staff.ts`).
  - Upstairs: `aloft` in a plan = somebody working up there; who sees whom is a real line (`sightBlocked` with `rails`). Police and staff never climb: they wait at `holdSpots`. Outer walls carry on to the roof by themselves (`upperWalls`). After any upstairs change: `test/vertical`, `test/upstairs`.
  - Banking goes by the THING's place when it has one: `Sim.delivered` (a hauled thing, a trolley, the forklift); pockets by where the bandit stands. Client: `haulHome`, `cartHome`.
  - The lorry's pile (`DROP`) is on the west avenue's south pavement now. After ANY new shop: about 50 matches (`tools/rival-lab.ts`), and move it if a fort sinks. Four places were wrong before this one. A small shop's guard waits `STAFF.radio` before he chases.
  - After a change: `ONLY=stan,flash VIEWS=street,in node tests/rb-shops39-shots.mjs <dir>` (covers all twelve), `tests/rb-spot-shot.mjs` (any spot), `node tests/rb-shops39-net.mjs` (two browsers). Don't use `__rb.skip` in a live two-browser match. Baselines: `docs/rebuild/perf/rb39/`.

- **RB39.2 (done, on `claude/rb39-2-after-review`, on top of RB39.1; NOT merged): THE SECOND LOOK.** Read `docs/rebuild/RB39.2-second-look.md`; the brief (it also says what to ask Blake before doing) is `RB39.2-brief.md`.
  - ONE THEFT IS ONE OFFENCE: `Staff.witness` / `book` go by the item TAKEN (its `serial`), never by what is in the hands. Only something WORSE breaks the six quiet seconds. The prize of a posh small shop is never less than two STARS: say it with `COPS.stars` / `starsOf`, never add 2 to `heat`.
  - A small shop's joke belongs on something in its room: `jokeOwn: true` in its plan and draw it in `nook8.ts`. No two shops with the same ceiling, lamp or counter. `test/planes.test.ts` fails on two surfaces in one plane (they shimmer): set a shelf's back 5 cm into the wall.
  - Graphics memory: `node tests/rb-gpu-bill.mjs` is the itemised bill (`LAP=1` = the most on a lap); `meter.ts` and `rb-memory.mjs` agree with it. None of them counts the screen itself.
  - What a trip pays: `tools/trip-lab.ts`, `tools/dash-lab.ts`. Which fort wins: `tools/fair-lab.ts` (the four characters change seats: MAVIS wins twice as often as GREG, so never compare forts without it) and `tools/fair-report.py`.
  - If the game can't start or the card is lost: the script in `index.html`, `src/lostcard.ts`, `node tests/rb-boot.mjs`.
  - A browser that is shut takes several seconds to be noticed: a two-browser test of a dropped line must wait for `connected === false` on the host, or the player just comes back still holding everything. `node tests/rb-alarm-net.mjs` = the alarm on the thief's own screen.

- **RB39.3 (done, same branch as RB39.2; NOT merged): SAME CITY, EVERY SCREEN.** Read `docs/rebuild/RB39.3-same-city.md`.
  - Anything NEW the host tells everybody: send it when it changes AND when `everything` is true (each second, and at once when somebody sits down), and add a line to `wrong()` in `test/agree.test.ts`. That test compares every screen with the host.
  - A card may not offer what the host will refuse: after changing `canTake`, `protectedItem` or `target()`, run `node tests/rb-prompts.mjs 1/4` (to `4/4`).
  - A test file that skips itself by map goes in the city lists in `package.json` (`test/listed.test.ts` checks).

- **RB39.4 (done, same branch; NOT merged): TWELVE DIFFERENT SHOPS.** Read `docs/rebuild/RB39.4-twelve-different-shops.md`. The older six small shops' ceilings, lamps, counters and jokes are `render/nook39.ts` (`room39`, `counter39`, `back39`); the newer six's are in `nook8.ts`. Every small shop is `jokeOwn` now.
  Look at all twelve together before changing one: `VIEWS=in,back node tests/rb-shops39-shots.mjs <dir>`.

- **RB43.8 (done, on `claude/rb43-8-slides`, on top of RB43.7; NOT merged): YOU CAN HEAR IT COMING.** Read `docs/rebuild/RB43.8-you-can-hear-it-coming.md`.
  - Deciding and playing are apart: `src/slides.ts`, `drags.ts`, `reactions.ts`, `keepers.ts` are pure and tested; main.ts plays with `take` / `held` (`audio.ts`). Never put a recording on `sfx.scrape`: that is the code-made grain, used only when there is no take.
  - A recording that lasts is a `Held`: whatever starts one must be able to stop it (let go, banked, gone, paused, `freshMatch`). Everything in a frame goes by `frameT`, or `sweep` / `gone` end it at once.
  - Takes are fetched when first `want`ed, levelled as they arrive (`measure`), and let go of past `TAKES.keep`. New ones: a file in `assets/audio/rb43-8/`, its name in the glob. `?takes` = the listening page.
  - A new big thing: if its scrap would mislead, name it in `drags.ts`.
  - **Left and right: a bone turns the other way from the map.** Use `aside` (`render/world.ts`) for `Pose.glance` and `Pose.toward`, never `atan2 - yaw`.
  - Staff chasing out of a door: `line` / `wary` in `staff.ts`. After a change there: `test/doorway`, `tools/dither-lab.ts`, `tools/fate-lab.ts`.
- **RB43.7 (done, on `claude/rb43-7-store-radio`, on top of RB43.6; NOT merged): SOMEBODY LEFT THE RADIO ON.** Read `docs/rebuild/RB43.7-store-radio.md`; the brief is `RB43.7-brief.md`.
  - TWO questions about the ground: `surfaceAt` is the RULES' (how far a belly slides: never change it for a sound), `underfoot` is only for the ears. A new kind of floor or plot needs a line in `underfoot` (`sim/surface.ts`).
  - Shop radios: where in `sim/radio.ts` (`on` = for everybody; the rest wait for Blake), looks in `render/radio.ts`, rules in `SET` and `Dj` (`src/dj.ts`). One player for ALL music: never a second. `?radio=all` / `0`.
  - Street recordings: `assets/audio/street/`, `IS` in `audio.ts` says which sound each is; a file not in `IS` isn't even downloaded. They are brought in one at a time once you are playing (`bringStreet`). A sound needs something you can SEE happen: no new mechanics for a sound.
  - After a change: `test/radio`, `test/dj`; `PART=all|rules|manners node tests/rb-radio.mjs`, `node tests/rb-street-sounds.mjs` (`GONE=1`).
- **RB43.5 and RB43.6 (done, on `claude/rb43-5-tnn-in-60`, on top of RB43.4; NOT merged): SIXTY SECONDS AND A TUNE.** Read `docs/rebuild/RB43.5-sixty-seconds-and-a-tune.md`; the briefs are `RB43.5-brief.md` and `RB43.6-brief.md`.
  - The show is ONE schedule of 31 lines in seconds from its start (`LINES` in `sim/tutorial.ts`, `VARIANTS` in `sim/preshow.ts`), and it is the pack's (`assets/audio/tnn60/cues.json`; `test/tutorial.test.ts` compares them). GO is told with the first word. `Speaker.follow` plays it: nothing is ever set off by the end of a sound. Replaces RB43.4's scenes and times.
  - Pictures (`intro.ts`, `ON_AIR` in `ui/studio.ts`) go by seconds of the SCENE, on the words. No static at the cuts. All ten of the last seconds are the player's own view.
  - Music: `src/dj.ts`. `Dj` decides (pure; `DJ` has every number), `Music` plays, `piece()` in `audio.ts` is the only way to play one. Silence is the normal state: never a playlist, never filler. `OPENERS` = the openers Blake has approved (one). Tracks 11 to 15 stay off until he says. RB43.2's tunes (`score.ts`) are off; `?oldscore`.
  - After a change: `test/tutorial`, `preshow`, `dj`; `tests/rb-pre-ear.mjs` (also `TEN=1`, `SLOW=3000`, `OPENER=3`), `tests/rb-music.mjs` (`RAIN=1`, `NIGHT=1`), `rb-pre-net.mjs`, `rb-pre-shots.mjs`, `rb-pre-record.mjs`.
- **RB43.4 (done, on `claude/rb43-4-buck-a-show`, on top of RB43.3; NOT merged): THE BUCK-A SHOW.** Read `docs/rebuild/RB43.4-buck-a-show.md`; the brief is `RB43.4-brief.md`. **Buck's voice is Voice A** (Blake's pick): never mix in another, never make a stand-in.
  - There is no READY: the host's START begins it (`PreShow.begin`), the tutorial runs on the host's clock for everybody, words are `skip` and `back`. Don't bring READY back.
  - A recording's times are its own: `intro.ts` and `ui/studio.ts` go by seconds into the LINE. New MP3 in `assets/audio/rb43-3/` (WAV masters in `assets/audio/masters/`, never imported), then `tools/buck/show-pack.py`, captions and faces, `tools/cues-check.ts`.
  - `VOICED` (`main.ts`): the tutorial is only written until all seven scenes are recorded; `?voice=1` on the host's link. Blake decides on turning a half-voiced one on.
  - What he says while people wait: `sim/lobby.ts`. A number he says out loud that is no longer true keeps the take quiet (`honest`).
  - After a change: `test/preshow`, `tutorial`; `tests/rb-pre-net.mjs` (`N=4 LATENCY=110`, `RELOAD=1`, `SLOW=1`, `MUTE=1 CALM=1`), `rb-pre-ear.mjs` (names every recording that really sounded and when; also `RIVALS=1 SKIP=1`), `rb-pre-shots.mjs`, `rb-pre-record.mjs`.
- **RB43.3 (done, on `claude/rb43-3-welcome-to-trashington`, on top of RB43.2; NOT merged; Blake asked for the branch preview on 2027-01-02): WELCOME TO TRASHINGTON!** Read `docs/rebuild/RB43.3-welcome-to-trashington.md`; the brief is `RB43.3-brief.md`.
  - The show before a match is the host's: `sim/preshow.ts` (`PreShow`; GO is a tick; `VARIANTS` = countdown gags), sent as `pre`. `Sim.staged` = the city stands still: any new system must do nothing while it is true. People always get the show, tests only with `?show=1` (`&tut=0`).
  - Drawn by `premiere.ts`, staged by `intro.ts`, his desk `ui/studio.ts`, `render/cannons.ts`. What the tutorial says is `sim/tutorial.ts`: numbers are read from the game, never typed. If a rule or a key changes, change its scene.
  - **What is news is decided ONCE, on the host: `sim/editor.ts`** (`DESK_RULES`, `tip(event, weight, key)`). `buck/desk.ts` only plays it. Never let a client choose a line, never tip a player's private business, and give a tip `still: () => ...` if it can stop being true.
  - New recordings: `src/cues/manifest.json` + a file in `assets/audio/rb43-3/`, then `npx tsx tools/cues-check.ts [list]`. Nothing else changes. Never invent a voice for him.
  - After a change: `test/preshow`, `editor`, `air`, `buck`; `node tests/rb-pre-net.mjs` (`N=4 LATENCY=110 LAUNCHES=3`), `rb-pre-shots.mjs`, `rb-pre-record.mjs` (the film), `rb-buck-live.mjs` (about 3 to 8 reports in five minutes is normal).
- **RB43.2 (done, on `claude/rb43-2-buck-goes-live`, on top of RB43.1.1; NOT merged): BUCK GOES LIVE.** Read `docs/rebuild/RB43.2-buck-goes-live.md`; the brief is `RB43.2-brief.md`, every line `RB43.2-buck-lines.md`. His sounds are `assets/audio/rb43-2/` (Blake's pack: never add generated speech or music).
  - `buck/desk.ts` plays (pure, tested; `RANK` = who talks over whom; the pace is the host's since RB43.3); `buck/voice.ts` plays the jingle and his voice as ONE thing on the audio clock. A recording is used up when his VOICE starts. Give an offer `still: () => ...` if it can stop being true before he opens his mouth. Muted = `deaf`, which is not a failure.
  - Music: `score.ts` (`Mind` decides, pure; four moods, each player's own). City sounds: `pack.ts` (`beds`, `CityBed`). Nothing about sound is ever sent.
  - TEST BY EAR: `node tests/rb-buck-live.mjs <url of a /v2/ build> 300` names every recording that really sounded (`tests/ear.mjs`; `PAUSE=1`, `OFFAT=`, `MUTE=1`, `SLOW=`, `GONE=`), `tests/rb-sounds-net.mjs` (who hears what, two browsers), `rb-buck-record.mjs` (a film with its sound), `rb-audio-bench.mjs` (two builds). `?buckdev` = what the desk is thinking; `?buck` = the audition page.
- **RB43.1 (done, on `claude/rb43-1-the-voice-of-trashington`, on top of RB43; NOT merged): THE VOICE OF TRASHINGTON.** Read `docs/rebuild/RB43.1-the-voice-of-trashington.md`; the brief is `RB43.1-brief.md`. **Blake's plan from here is the first table in `docs/rebuild/ROADMAP.md` (RB44 sound, RB45 economy, RB46 forts, RB47 a landmark, RB48 a second win).**
  - **Buck Boxley** replaced Brock. What EVERYBODY hears is the host's (`sim/buck.ts`, event `buck`: a recording's number, never sound); (since RB43.3 the host decides all of it: `sim/editor.ts`); `buck/desk.ts` plays it (pure, tested). He never says a thing that isn't true: a line with nothing to set it off goes in `DORMANT` (`sim/buck.ts`). His face is the 2D drawing in `ui/buck.ts` (Blake: "I kind of like the 2d buck Boxley look"): don't bring the sculpted one back.
    New recordings: put them in `assets/audio/tnn/`, run `tools/buck/envelopes.py`. `?buck` = the audition page. After a change: `test/buck.test.ts`, `tests/rb-buck.mjs <dir> files|card|page`, `tests/rb-buck-net.mjs`.
  - **His face and quotation marks appear ONLY with a recording** (RB43.1.1; Blake: "he's not talking"). A written headline has neither. After a change to the news or the sound: `node tests/rb-buck-live.mjs <url of a /v2/ build> 300` (no test switches, the real menu): every card with his face must have a SOUND.
  - ONE TACKLE, ONE THING (`Sim.nab`): never let a tackle spill as well. `Staff` guards by the thing's `serial`. `test/tackle.test.ts`.
  - Anything worked out from the weather must ask for the weather AT THAT TICK (`WEATHER.log`, `skyFor`), never today's setting.
  - Pedestrians wait for what has stopped in front of them (`Crowd.waits`, `hold`); a car they are waiting for doesn't wait for them (`polite` in `cars.ts`), or both stand there for ever.
  - Static meshes: `yardBuilt` builds a square of the city at a time and `View.sendNow` hands it over at once. `seal` tucks `ink` into the normal's fourth byte: read either only before sealing. `strip` in `sun.ts` takes the unused colour picture off shadow maps.
  - `Look.overcast` may be called without `setHour`: it puts the hour back first. Never multiply a fog distance by itself from frame to frame.
  - Heap PEAKS are mostly rubbish not yet swept up and differ by 100 MB between two runs of the same build: compare kept memory, and run a peak several times (`rb-load-heap.mjs`).
- **RB43 (done, on `claude/rb43-a-city-with-character`, on top of RB42; NOT merged): A CITY WITH CHARACTER** (Blake's brief "RB39.8", his own playtest). Read `docs/rebuild/RB43-a-city-with-character.md`; the brief is `RB43-brief.md`.
  - **The oddities:** `sim/oddities.ts` decides what, where and when from the seed and the clock (nothing is sent; `ODDLY` is off in tests unless `?odd=1`); `src/oddities.ts` is one small act each: a pure function of seconds. A new one = a row in `ODDS`, an act in `ACTS`, props in `render/oddprops.ts`. They pay nothing, are never solid, never announced. `tests/rb-odd-shots.mjs` (`ONLY=`, `AT=x,z`), hook `__rb.oddPut(id, x, z, secs, luck)`.
  - **The passages** (`sim/shops9.ts`, drawn by `render/nook43.ts`) are small shop plans with `through: true` and a back door of kind `entrance`. A site with `rect` in `NOOKS` cuts through as many buildings as it takes. Stock is `ALSO` only: no new goods. There is no floor below the street. Blake (2027-01-01): keep the Underpass at street level.
  - In plan coordinates a box's `rz` must be NEGATED (the plan is mirrored when drawn): arches and roof ribs bend the wrong way otherwise.
  - Outsides of BOWL, BEARLY and BASS: `sim/fronts43.ts`. Awnings: `AWNING` in `render/nook.ts` (small shops), `awning` in `sim/archi.ts` (ordinary buildings). Alley sorts: `sort` in `cityscene.ts`.
  - The sign sheet is packed widest first (`paintSigns`); it warns when full, and then signs show rubbish.
  - Shop chases, tackles, gloating, `warned`: `sim/staff.ts`, `STAFF` in `tune.ts`. Police: `assault` and `hunch` in `cops.ts`; cars `squad.ts` (`plan`, `drive`). After a change: `tools/nab-lab.ts`, `chase-lab.ts`, `corner-lab.ts`, `police-lab.ts`; `test/consequences.test.ts`.
  - TNN: whoever is on the screen may move in their own plot (`starOf`, `penIn` in `sim/broadcast.ts`), and is put back after (`Sim.backstage`).
  - Weather: `WEATHER.force` (-1 dynamic, 0 to 3, 4 = always raining), set by whoever makes the room.
  - Loot further off than `LOOT_INK` is drawn without its outline.
- **RB42 (done but for three events, on `claude/rb42-trouble-in-trashington`, on top of RB41; NOT merged): TROUBLE IN TRASHINGTON.** Read `docs/rebuild/RB42-trouble-in-trashington.md`. The list and the planner: `sim/trouble.ts` (a new event is a row in `TROUBLES`, a branch in `Troublemaker.start`, words in `src/troubles.ts`). Host only: `sim/troublemaker.ts`. **Goods are MOVED off shelves, never made; extras go on the plain price and are capped for each player.** Off in tests unless `TROUBLING.on` / `BFB_TROUBLE=1`. Weather is worked out from the seed (`sim/wet.ts`), never sent; wet ground is a bit in the movement flags (`WETGROUND`), so host and client agree. Rain is `render/weather.ts`; wet streets and power cuts are `uWet` and `uCut` in `render/look.ts`. Still to build: Storage Wars, the Estate Sale, the Auction.
- **RB41 (done, on `claude/rb41-bringing-trashington-to-life`, on top of RB40; NOT merged): BRINGING TRASHINGTON TO LIFE.** Read `docs/rebuild/RB41-bringing-trashington-to-life.md`, and `docs/rebuild/CHECKLIST.md` for what is next. Pedestrians' benches and reading are in `sim/crowd.ts` (`Doing.Sit`, `Doing.Read`); reactions are drawn only (`ambient.ts` `fuss`). Things in the road: `Sim.roadJunk`, `Traffic.decide(..., junk)`; cars still don't brake for players. Wheels, brake lights and drivers are three instanced meshes (`View.underneath`, `RUNNING` in `render/cars.ts`: a new car needs a row there). Police ranks: `Style.rank`. `?loot=A..F` (`sim/scarcity.ts`): **the default stays A until Blake says**. A jammed find keeps its prize (`Sim.jammed`). `render/watch.ts` notes a lost camera or an empty picture (`__rb.perf().seen`).
- **RB40 (done, on `claude/rb40-the-old-precinct`, on top of RB39.5; NOT merged): THE OLD PRECINCT.** Read `docs/rebuild/RB40-the-old-precinct.md`. The station's building is `render/precinct.ts` (its furniture is still `render/station.ts`); the plan's
  solids didn't change. A roof-layer part is ALWAYS inked, whatever `noInk` says: use `clean: true`. The cars are `render/cars.ts`; a loop's `at` is metres AT FULL SPEED, so corners are slower on every machine with nothing sent; `Traffic.clearAhead` is giving way;
  `Traffic.soon` is where a car will really be. The police wear `STYLE.police` (`BEAT`, `BARE`); one badge everywhere (`badge` in precinct.ts). Don't write a closure that is kept (`makers`) inside `beanGeometry`: it kept 100 MB. Labs: `tools/street-lab.ts`, `tools/patrol-lab.ts`;
  pictures: `tests/rb-lineup-shots.mjs`. Any picture test must wait for `__rb.warmed()`.
- **RB39.5 (done, on `claude/rb39-5-crime-and-consequences`, on top of RB39.4; NOT merged): CRIME & CONSEQUENCES.** Read `docs/rebuild/RB39.5-crime-and-consequences.md`; the brief is `RB39.5-brief.md` (section 17: what to ask Blake before doing).
  - What the police hold is a RECORD (`sim/evidence.ts`, `Sim.impound`), never a place on a shelf. `it.held` = theirs. A thing used again goes through `renew()`; a pool asks `idle()`, not `state === Gone`. Places: `EVIDENCE` in `station.ts`.
  - Whose a thing is: `Staff.shopOf(it)`, worked out each time; every screen has it (`session.shopOf(id)`, the `held` message). Never cache it, never guess it from where a thing stands.
  - `COPS.answer` / `answerPosh` = seconds before anybody is sent when a SHOP rings (`unanswered` in `cops.ts`). They hold the posh shops' difficulty where Blake approved it: after any change to shop security run `tools/fate-lab.ts 18 100`, and compare with an older commit. About 0.35 arrests a minute is normal.
  - Staff and police go round things: no way exactly there = as near as they can walk (`nearest` in `shopcheck.ts`), never a straight line. After a change to either: `tools/police-lab.ts 5 1` must say "nothing wrong"; `test/lawful`.
  - Aiming: the crosshair's line against the thing's real box (`meets` in `main.ts`). After a change: `tests/rb-firsttry.mjs 1/3` to `3/3`.
  - `render/station.ts` = the station's look (its own plan coordinates); `copgags.ts` = police comedy, this screen only: a `DrawItem` with `prop: true` never gets the coloured outline that means "you can take this".
  - `tests/rb-evidence-net.mjs` (two browsers), `rb-session.mjs` (memory over ten matches), `rb-load-heap.mjs`. The browser's memory peak is rubbish left by loading: judge KEPT memory, not the peak.

## The asset workshop (AS, from 2026-12-05)
- Assets for the rebuild are made in `assets/` (read `assets/README.md`): Blender scripts in `assets/src/`, built with
  `assets/build.sh`, viewed in `assets/viewer/` (three.js), screenshots with `node assets/shots.mjs <dir>`.
- Every asset: one mesh, one draw, vertex colours (alpha 0 = glows at night, 0.5 = the player's colour), origin at the base, facing +Z, metres.
- **The look changed at RB3** (see "Art" above and `docs/rebuild/asset-handoff.md`): Blake chose the ORIGINAL style
  after playing look B (painted cardboard, rubber-hose people; his AS2 pick). His call for the existing models: keep
  the shapes, restyle them; the game's shader already draws them flat with a thick outline. Confirm with Blake before
  building more in look B.
- **Players:** everyone has the same Bandit model; the hat and gloves take the player's colour (`team=True` parts,
  vertex alpha 0.5, tinted by the shader's `uTeam`). Blake approved the body shape and the duck's size.
- **Loot scraps into five raw materials** (Blake, AS3): wood, metal, electronic, rubber, luxury. Every loot item has a
  scrap yield and is modelled so its materials show. The list and the rules (sizes, triangle budgets, yields by tier)
  are `docs/rebuild/loot-list.md`.
- **AS4: 86 loot items** for Blake's twelve shops: one file per shop in `assets/src/shops/` (`_example.py` is the
  template), the first batch in `assets/src/loot.py`. Build: `assets/build.sh loot [<shop>]`; the game's table is
  `models/loot/loot.json`; view one: `?scene=loot&item=<id>`; sheets: `node assets/shots-loot.mjs <dir>`; one item
  from two sides: `node assets/shot-item.mjs <dir> <id>` (dev server on 4181).
- **Work with the game chat** through `docs/rebuild/asset-handoff.md`: read it before each asset and add a note when
  something lands. The game takes its loot from `models/loot/loot.json` (ids, names, carry tiers, scraps) and reads each
  model's size from its `.glb`: keep that file's fields stable (id, name, tier, scrap, shop, shopTier, centrepiece)
  and note any change in the handoff file. The game's FIXTURE sizes win.
- Blake's AS4 answers: loot first, then the shop kit and ONE finished shop for him to check; shops are kit pieces plus
  a layout file, not one model each; he tunes the scrap numbers.
- Next: fix AS4's weak items (CHANGELOG); the rigged Bandit and a
  low-detail one (1,000-1,500 triangles); the shop fixture kit at the handoff's sizes; then shopfronts.
- A Bandit must not resemble any existing game's character (AS1's first try, a red cap and a dark grin, was changed).

## Working with Blake
- Ask Blake numbered questions about design choices before building. He likes plenty of questions ("ask me loads of questions"). Use the AskUserQuestion tool where it's available.
- Before a big feature, state the approach, the risks and the test plan.
- Never claim tests passed when they didn't. Report: a summary, the files changed, the tests, the limitations, and what's next.

## Content rules
- Characters: no flat boxes or plates on the chest or front (no vests, shirt panels, ties, badges, tee prints, aprons or buttons). `npcRenderer` throws away any part named in `NO_CHEST`. One exception (Blake, RB14): the police wear a badge on the chest.
- Cartoon parody brands only. No real pub or brand names. The pub is THE SOGGY SHAMROCK; its drinks are GUZZLE'S, KILLKENNEL, HARPY LAGER and O'BINLID'S.
- No real-money monetization; in-game cash only. No realistic drug presentation.
- Don't add landmarks unless Blake asks.
- The old 100-file cap is lifted (Blake, R12.5: "if you need to add more files more than 100, do so, and add accordingly to github"). Add files where they make the code clearer, commit them, and don't pad the repo.
- **New stores (Blake, R15):** proper businesses with character, not a shell with a sign and shelves.
  - About 2x the existing shops' usable floor AREA.
  - Planned first: footprint, style, interior, entrances, loot, escape routes, fit with the street.
  - The ground floor of a taller building where it suits the street.
  - Real interiors: entrance, counter, sections, stockroom; varied layouts; aisles wide enough for bulky loot and
    chases.
  - The district shows (low worn, mid established, high refined); goofy labels and jokes; good at night.
  - Efficient: atlases, instancing, merged static decoration, culling, simple collision.
  - Show Blake the first finished shop (street, inside, night, wide street view) before copying the approach.
  - Finish with a walk-through of every store.
  - Full brief: `docs/shop-plan.md`.
- New content follows `docs/content-guide.md` and stays inside `docs/perf-budget.md` (check with the BENCHMARK and `tests/perf-compare.mjs`).

## Every update ("slice")
1. Unit tests: `npm test` (shared + client), and `npm run typecheck`.
2. Smoke tests, with the server running from server/ (`npx tsx src/index.ts`): `npx tsx tests/signal-smoke.ts` and `npx tsx tests/server-smoke.ts`. The server smoke checks the NPC count; update it when NPCs are added or removed.
2b. The draw-call budget (vite preview on 4173): `node tests/draw-budget.mjs`. Over budget = find what it costs and fix that; raise a budget only on purpose (`UPDATE=1`).
3. The browser e2e: `node tests/e2e-phase0.mjs`, with vite preview on port 4173 started from client/ (`npx vite preview --port 4173`), and `OUT_DIR` set for the screenshots.
   - Run it twice: at normal speed and with `LATENCY=110`.
   - Keep the machine idle during the run.
   - It uses `/opt/pw-browsers/chromium` (or `PW_CHROME`) when Playwright's own browser is missing.
4. Do a visual review of the screenshots.
5. Update `docs/design-decisions.md` and `docs/test-plan.md` (newest round first in the test plan).
6. Add a `CHANGELOG.md` entry at the top, and put the round's screenshots in `screenshots/<round>/` (e.g. `screenshots/r12_3/`).
7. Commit as Blake Stokes <blake.stokes12@outlook.com>, ending the message with:
   ```
   Co-Authored-By: Claude
   ```
8. **Push to `main` on GitHub (nr5mk8476t-debug/box-fort-banditz) every update.** Never force-push.

## Performance (saved R12.6, from Blake's brief)
- Target: a steady 60 FPS at 1920x1080 on Blake's PC (the reference; CPU bound by MESHES drawn, ~7 µs each: R12.8 cut
  draws 20% with meshes unchanged and the frame didn't move, so count meshes, not just draws). Budgets
  live in `docs/perf-budget.md`; the per-change budget: median +10%, 99th +20%, draws +15%, triangles +15%, no new
  frames over 50 ms on any stretch of the BENCHMARK route (`tests/perf-compare.mjs` flags it).
- Measure before and after every content or rendering change (the BENCHMARK, `tests/perf-route.mjs`, or fixed views)
  on the same machine and settings. The test box renders in software: its numbers are relative only; say so.
- Fix what a change costs at its source (merge, LOD, interior areas, fewer lights); never pay for it by turning the
  whole game's graphics down, and ask Blake before any visible downgrade.
- No blanket depth-bias changes. Mounted things sit clear of their backing's ink outline (it writes depth, 4-12 mm
  proud, with a bias that grows at grazing angles): 1.5-2.5 cm.
- Don't invent universal NPC or building limits without measurements.
- Every update's report has a short **performance impact note**: what was measured, what changed, any regression or
  trade-off, what's unverified.
- New content: `docs/content-guide.md` (where things live, interior areas, lights: 6 per mesh, 4 per floor).

## Process safety
- Never `pkill` (or `pgrep -f`, or a kill loop over grep) a pattern that appears in your own command line. Kill by PID, in a separate command from the launches. List with `ps -o pid,args -p ...` first.

## Next up (as of TR4: the park's first finished section)
- Blake's TR4 brief: finish ONE section first (F1's fort and yard, the SELL stall, the north path, the fence, the trees,
  day and night) and show it with numbers before copying it. It's built by `client/src/game/parkKit.ts`:
  - one procedural atlas;
  - merged meshes;
  - the game's collision boxes kept and hidden.

  The section's data is `arena.park` (built in `shared/src/testmap.ts`). Measure it with `tests/park-measure.mjs`, with
  the before/after table in `screenshots/tr4/README.md`.
- Known to fix before spreading:
  - the canopy's scallops read flat;
  - the SELL board is cut off close up;
  - the gate lantern is oversized;
  - the night pools are faint;
  - back faces are drawn (fill cost);
  - the atlas is painted at load (+1.6 s).
- Waiting on Blake: his play and verdict on the section. Only then apply it to F2-F4 and the BUY, CRAFT and UPGRADE
  stalls.

## Earlier: Next up (as of TR3: the roundabout market park)
- Blake (2026-11-20) likes the 400 m size and the timing. The plan is `docs/trashington400/roadmap.md`. He wants one
  thing at a time: no cars, no shadows, no shops until he's happy with the park. The test map has no ink outline (cheaper)
  and is 8% faster on foot.
- The home block is a round park (`T_PARK` in `trashington400.ts`: plaza 10 m, fences 31 m, kerb 33 m, the road's
  centre line 37 m). It's built in `shared/src/testmap.ts`: the plaza, the stalls, rounded fenced plots with two gates,
  the verge, the trees, the bunting.
- Waiting on Blake: a play of the park, then which stage next (roadmap Stage 1b: the full massing; or Stage 2: the style
  kit on one street).

## Earlier: Next up (as of TR2: Trashington 400, smaller and dressed)
- Blake (2026-11-20, after playing TR1): too big. The plan is now 400 x 400 m with 18 m yards
  (`shared/src/queens/trashington400.ts`, `TRASH400`; pictures and walked times: `npx tsx tests/trash400-report.ts` ->
  `docs/trashington400/`). He wants "quick dopamine... iconic little areas", an arcade loop, not an open world.
- The test map (`?map=test`, `shared/src/testmap.ts`) is built from `TRASH400`. It's 10% faster on foot
  (`arena.pace`) and the route is dressed like his photos (home lots, Stain Way, PLUG & PRAY, the museum's GOODS IN,
  Wood Havoc Lane). Boxes can choose their sign colours (`signBg`/`signFg`/`signW`/`signY`).
- Known: `canonBoxes` drops `wallKind`/`winKind` on every map (the R13 stores' upper floors never got theirs); the
  test map keeps them itself (`canonTest`). Fixing it for the normal city changes its look: ask Blake first.
- Waiting on Blake: a play of the 400 m test with Tyson, the reports, his verdict on size and pace, what to dress or open
  next.

## Earlier: Next up (as of TR1: Trashington 500, the smallest playable test)
- Blake (2026-11-18): "500 x 500 m, landmarks out"; keep the original look and DON'T SAY "QUEENS" (in messages, docs,
  names: it's Trashington); grey boxes first; 20 m market lanes; junk-lot starter yards; no WANTED list yet.
- The plan: `shared/src/queens/trashington.ts` (`TRASH500`; the folder keeps its old name for now), checked by
  `check.ts` (`usePlan(TRASH500)`). Pictures and the walked table: `npx tsx tests/trash500-report.ts` ->
  `docs/trashington500/`.
- The playable test: `?map=test` (`shared/src/testmap.ts`). The whole city as grey boxes; PLUG & PRAY, FISHY BUSINESS
  and the museum open; giants leave the museum by the goods yard only (`arena.giantDoors`); two players start west
  (`TEST_SLOT`). The recorder `shared/src/playtest.ts` (host only) saves a report at each PREP. How to play it:
  `docs/trashington500/README.md`.
- Waiting on Blake: a play with Tyson, the saved reports, and both answers to "did spotting the other player change
  what you decided to do?" Then his calls on the size (500 m), the landmark distance (31.6 s) and what to open next.

## Earlier: Next up (as of CQ1: Compact Queens, a proposal)
- Blake asked for a smaller, denser Queens sized by the trip to the nearest landmark (~25 s). The proposal:
  `docs/queens/compact/proposal.md`; the plan `shared/src/queens/compact.ts`, checked by the same `check.ts`
  (`usePlan(COMPACT)`; `active.ts` holds the plan being checked). Decisions D-29 to D-36 in `docs/queens/decisions.md`.
- Its tools: `net.ts` (routes), `sight.ts` (line of sight, encounters over time), `dressing.ts`; the report, the walk with
  the real movement code, the encounter simulation, the economy estimate and the mock-ups are `tests/compact-*.ts`.
- Waiting on Blake: his review of the pictures and `docs/queens/questions.md` (the Compact questions). Don't build the
  playable test until he approves it.

## Earlier: Next up (as of Q1: the Queens overhaul)
- Blake's Queens brief is a staged plan in `docs/queens/`. Read `plan.md` first, then `decisions.md` (D-01..D-18).
  Stages 0 and 1 are done.
- The city is checked DATA: `shared/src/queens/plan.ts`, validated by `check.ts`. Change the plan there, then run
  `npx tsx tests/queens-plan-report.ts` to redraw the map and tables. It is not wired into the game until the Stage 2
  blockout is accepted.
- The roster (Blake): 6 low / 5 mid / 5 high + 4 landmarks; the pub and the club later (plots reserved).
- Measure travel with the REAL movement: `tests/route-matrix.ts`, `tests/sustained-run.ts`, `tests/tick-scale.ts`.
- Q1.1 (layout v2, after Blake's review): every building footprint is generated by `shared/src/queens/layout.ts` from
  the block's typology. The home block is sized from `FORT_MAX`, the largest fort. Waiting on Blake:
  `docs/queens/questions.md`.
- Next: Stage 0b (validate and merge R15's shop stock from `claude/new-session-wsgpbp`), then Stage 2 (the `queens`
  blockout of v2: grey boxes, measured travel, fog culling, draw budgets).

## Earlier: Next up (as of R14)
- R14: the first complete loop. The rules are in `shared/src/loop/` (catalog, fort, aura, quests, security, mayor), all
  data-driven; Blake's answers are in `docs/game-loop-plan.md`.
  - Banked things are RECORDS, not world items.
  - Per-player loop state rides in the player view's `shop` JSON field (the schema is at its 63-field limit):
    `World.loopJson`, cached by a version key. A new system adds `view(p)` and `version(p)` there.
  - Quest places come from `questLocs` (only what's on the map).
  - New tests: `shared/test/{loop,quests,security,mayor}.test.ts`; `tests/{loop-shots,fort-levels,quest-shots,mayor-shots}.mjs`.
- Waiting on Blake: a play of the full loop (are 8 cycles too long? task prices, the -4/+3, the van at 60%), his calls on
  my fairness choices (design-decisions R14), whether the President may stand in the road at Chinatown, and a
  BENCHMARK with a friend.
- Then: Blake's pick (the pub brawl, the quiz, the G-split champ, R13's alleys), plus balance from playtests.

## Earlier: Next up (as of R13.1)
- R13.1: four bugs fixed (E at the store counters: `eUsable()` is the ONE list of what E targets; a carry speed of 0
  survives to the client; a giant mid tug can't be sold; removing a character no longer disposes SHARED materials:
  use `disposeOwned()`, never `dispose(false, true)`, and `shareMat()` for a new cache). Solo refreshes only on a new
  state; door leaves and remote players merged; CARAT & RUN (the jeweller, the DIAMOND PIGEON, PERCY FACET) replaced
  BONBON VIVANT (the sugar-rush truffle is gone, not moved). Budgets hold meshes; unbudgeted views fail.
- Waiting on Blake: a BENCHMARK on R13.1 (solo at his refresh rate, and hosting with a friend), a walk round CARAT & RUN,
  and his call on the remote players' outlines (one skinned mesh would save 6 more meshes a player but thins the outline).
- Then: Blake's pick (the pub brawl, the quiz, the G-split champ, R13's alleys).

## Earlier: Next up (as of R13)
- R13: six stores as whole buildings (`shared/src/stores.ts` for plots, shells, upper floors, trade; the look in
  `client/src/game/storeDressing.ts` through a kit in each store's own frame; pictures on one shared sheet). People are one
  skinned mesh each (`look.ts` skinBody; `?skin=0` for the old way). New buildings: upper floors are façade shells
  (`wallKind`/`winKind` on the box), roofs as merged prisms.
- Waiting on Blake: a BENCHMARK on R13 (the people change should show), a walk round the six stores.
- Then: Blake's pick (the pub brawl, the quiz, the G-split champ, R13's alleys).

## Earlier: Next up (as of R12.9)
- R12.9: movement +15% (cops on foot too); Blake's pub list fixed (brackets, cornice + quoins, fireplace mirror flicker,
  side doorway, stair bunting, Seamus's snug door + neon, the canopy's gold line, the balcony floor from inside).
  Building outside pieces from inside the pub's build: wrap them in `outsideOnly` or they're filed into a room.
- Next: Blake's pick (the pub brawl, the quiz, the G-split champ, R13's alleys); still waiting on his verdict on
  Mickey's prices and a proper play of Split the G.

## Earlier: Next up (as of R12.8)
- R12.8: ink outlines are one draw, not two (`client/src/game/inkOutline.ts`; `?ink=old` for the old way): −20 to −25%
  draws everywhere. The simulation's garbage 87 → ~10 MB/s (`canonBoxes`, `carSim`, `hyp()`): keep shared objects that
  hot code reads (boxes, cars, move states) in ONE shape, and use `hyp()` not `Math.hypot` in per-tick code. A 240 FPS
  cap (Settings) by default; the BENCHMARK lifts it.
- Measuring garbage: `node --trace-gc` on the shared code compiled with `tsc` (not `tsx`: it wraps every function to keep
  its name, which defeats V8's optimisations) gives the real figure; the sampling profiler only ranks.
- Waiting on Blake: a BENCHMARK on R12.8 (the upstairs views). Then back to features unless it shows a problem.

## Earlier: Next up (as of R12.7)
- R12.7: the city's outline widths share one mesh per tile, props' fixed parts merged, graffiti one mesh, traffic lights
  one draw: outdoor views −26% to −40% draw calls. `tests/draw-budget.mjs` guards it.
- Next performance work: the people (4-6 outlined pieces each), the club crowd seen from the crossroads, memory churn.

## Earlier: Next up (as of R12.6)
- R12.6 shipped: the cantilever balcony and the oxblood/mahogany/gold façade (hanging baskets, the corner sign and
  lanterns), the flicker fixes (Little Italy's arch; decorations clear of their outlines; `tests/flicker-find.mjs`), the
  pub's lamps lighting the people and the games' pieces, WEE MICKEY (night fence + gear) in the back yard, Split the
  G social (release = result, the glass in hand for everyone, the reveal on the bar, the 3-pint challenge), quieter
  far-off pub-game sounds, the benchmark putting you back where you were.
- Waiting on Blake: a play of Split the G (and the challenge) before polishing it; his verdict on Mickey's prices
  (x0.75, black market x0.9, kit $30, smoke $25); his and his mate's BENCHMARK results; picks from
  `docs/expansion-plan.md`.
- Then: the pub brawl, the quiz and the G-split champ; R13: the alleys and fire escapes.
