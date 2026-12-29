BOX FORT BANDITZ
RB39 — OPEN FOR BUSINESS

CITY DENSITY, SMALL BUSINESS EXPANSION,
DISTRICT IDENTITY AND GAMEPLAY REFINEMENT

==================================================
1. PURPOSE OF THIS UPDATE
==================================================

Begin development of RB39 using the latest completed
RB38.2 Drag It Home implementation.

Verify the correct development branch before starting.

The latest independently reviewed RB38.2 commit was:

12b84e0d9a9b8ee84a31b2d79e1b214be16c0823

Preserve any legitimate subsequent development.

Blake is extremely happy with the direction of the
new loot system.

The intended gameplay loop is now considerably
closer to what he originally envisioned.

Players should enter businesses, fill their pockets
with inexpensive merchandise, discover something
valuable and attempt to transport it home.

This update should build upon that foundation.

The main goal is to make Trashington feel considerably
more explorable, detailed, diverse and alive.

We want more buildings to be enterable without
constructing enormous new destination businesses.

We also want stronger differences between low-end,
medium-end and high-end neighbourhoods.

Every business should feel individually designed.

Avoid repeatedly producing the same rectangular room
with different coloured shelving and signage.

Introduce genuine architectural variety, unusual
floor plans, believable business layouts, environmental
storytelling and ridiculous merchandise.

Continue protecting performance throughout development.

Do not introduce major landmarks during RB39.

Do not redesign Central Square.

Do not replace the existing browser engine.

Preserve existing gameplay systems and multiplayer.

==================================================
2. DEVELOPMENT PRIORITIES
==================================================

Complete this update in manageable stages.

STAGE A
Investigate potential bugs and establish performance
baselines.

STAGE B
Establish reusable small business architecture,
district rules and placement validation.

STAGE C
Implement a representative selection of the new
businesses, benchmark them and verify the approach.

STAGE D
Complete all six new businesses.

STAGE E
Improve existing compact businesses and district
identity.

STAGE F
Rebalance merchandise distribution and profitability.

STAGE G
Perform visual, performance, multiplayer and
gameplay regression testing.

Preserve working progress through separate commits.

==================================================
3. PERMANENT ART DIRECTION
==================================================

This is the permanent art direction for Box Fort
Banditz.

Gilded Age American industrial city architecture,
inspired by 1880s–1900s New York.

Dark red-brick Italianate and Romanesque Revival
row buildings, bracketed cornices, corner turrets,
iron fire escapes, ornate green and gold Victorian
cast-iron details, painted shopfronts with awnings.

A lived-in early-2000s neighbourhood atmosphere.

Stylised as a chunky low-poly cel-shaded cartoon
with thick black ink outlines.

Preserve:

- Exaggerated character proportions.
- Thick black outlines.
- Bold readable silhouettes.
- Warm brickwork.
- Colourful painted timber.
- Decorative ironwork.
- Weathered shopfronts.
- Hand-painted advertising.
- Original fictional branding.
- Distinctive cartoon merchandise.
- Handmade cardboard architecture.
- Goofy physical comedy.
- The established Central Square identity.

Avoid:

- Steampunk.
- Victorian London.
- Photorealism.
- Generic suburban shopping centres.
- Modern glass office buildings.
- Excessively blank interiors.
- Generic repetitive low-poly shelving.
- Unnecessary neon lighting.
- Excessive floating interface markers.

Businesses should look like they have been operating
for years.

The architecture is historical American architecture
that has survived into a slightly ridiculous
early-2000s neighbourhood.

This distinction is important.

==================================================
4. INVESTIGATE POTENTIAL BUGS
==================================================

The following issues were identified during an
independent review of RB38.2.

These are potential issues.

Reproduce each one where possible before changing
the implementation.

Document confirmed problems, fixes and regression
tests.

--------------------------------------------------
4.1 BANKING HEAVY MERCHANDISE OUTSIDE A FORT
--------------------------------------------------

Investigate the banking logic in sim.ts.

The current banking eligibility system appears to
use the player's position when deciding whether
held merchandise and pushed trolley contents can
begin banking.

RB38.2 introduced independent world positions for
dragged merchandise.

It may now be possible for the player to stand
inside their property while the merchandise remains
outside and still receive banking progress.

Reproduction:

1. Find a large prize.
2. Drag it towards the fort.
3. Walk just inside the property gate.
4. Leave the merchandise outside.
5. Remain stationary for ten seconds.
6. Observe whether the merchandise banks.

Repeat with:

- A piano.
- A cement mixer.
- A large rubber duck.
- An oversized trolley load.
- A loaded forklift where applicable.
- Merchandise obstructed by a gate.
- Merchandise straddling the property boundary.

Preferred behaviour:

Pocket merchandise may use the carrier's location.

Ordinary held items may follow existing rules.

Large dragged merchandise must use its own physical
world location when determining banking eligibility.

Wheeled merchandise and trolley contents must use
appropriate physical delivery positions.

Use a consistent, understandable property boundary
rule with sensible tolerance.

Prevent banking an object that remains clearly
outside the fort.

Avoid requiring players to position enormous items
with frustrating precision.

Ensure the banking countdown accurately represents
the merchandise currently eligible for banking.

--------------------------------------------------
4.2 FULL INVENTORY NIGHTTIME PRICING
--------------------------------------------------

Investigate the full inventory interaction prompt
in main.ts.

The ordinary merchandise inspection card receives
an individual item identity for nighttime valuation.

The full-inventory card appears to omit this identity.

Ensure merchandise displays its correct value
regardless of:

- Available pocket space.
- Full pockets.
- Occupied hands.
- Full trolley.
- Existing heavy merchandise.
- Nighttime status.
- Previous ownership.
- Special legendary street loot exceptions.

The displayed merchandise value should agree with
the authoritative sale calculation.

Add regression tests comparing the same item under
different inventory conditions.

--------------------------------------------------
4.3 OVERSIZED MERCHANDISE PLACEMENT FALLBACK
--------------------------------------------------

Investigate stockroll.ts and its merchandise pool
selection behaviour.

The current fitting logic appears to return the
original merchandise selection when none of the
eligible items physically fit.

This could allow incorrectly sized merchandise
to appear inside shelving, walls or other objects.

Implement reliable placement validation.

Every merchandise position should have a valid
selection of items that fit its physical dimensions.

If no merchandise fits:

- Select an appropriate validated alternative.
- Leave the location empty where appropriate.
- Report the invalid merchandise configuration
  during development.

Do not silently place oversized merchandise into an
invalid location.

Ensure validation accounts for:

- Width.
- Height.
- Depth.
- Rotation.
- Nearby shelving.
- Neighbouring merchandise.
- Decorative objects.
- Walls.
- Ceiling clearance.
- Player access.
- Extraction routes.

--------------------------------------------------
4.4 MERCHANDISE RARITY CAP FALLBACK
--------------------------------------------------

Investigate the fallback inside rollSlot.

When ordinary merchandise selection fails, the
current implementation appears capable of choosing
the cheapest item from the original merchandise pool.

Verify whether this can bypass shop rarity limits.

All fallback selection should respect:

- Shop tier.
- Allowed merchandise.
- Rarity caps.
- Physical dimensions.
- Merchandise handling category.
- Protected or retired item rules.

An empty merchandise position is preferable to an
invalid rarity or physically impossible item.

Test deliberately invalid merchandise configurations.

--------------------------------------------------
4.5 UPSTAIRS MERCHANDISE AND VERTICAL COLLISION
--------------------------------------------------

RB38.2's automated hauling route report excludes
three existing merchandise positions on the music
shop mezzanine.

Before introducing more upstairs interiors, expand
testing to cover vertical gameplay.

Investigate:

- Dragging merchandise downstairs.
- Carrying merchandise upstairs.
- Dropping oversized objects from a mezzanine.
- Merchandise passing through ceilings.
- Collecting merchandise through floors.
- Objects becoming lodged beneath stairs.
- Players colliding with invisible ceilings.
- Police navigation between floors.
- Player knockdowns on stairs.
- Jumping from upper-level railings.
- Objects becoming permanently unreachable.

Every valuable merchandise position must have a
reliable extraction method.

Do not rely on an untested assumption that merchandise
will simply fall downstairs correctly.

==================================================
5. SMALL BUSINESS DESIGN PHILOSOPHY
==================================================

The existing six compact businesses are:

- Desperate Measures.
- Suds & Duds.
- The Daily Grind.
- Battery Included.
- Reel Trouble.
- Cheap Thrills.

An independent review identified that five of these
are currently low-end businesses, one is medium-end
and all six are defined as one-room layouts.

RB39 should introduce six additional compact
businesses.

Target distribution for the six new businesses:

- Two low-end.
- Two medium-end.
- Two high-end.

This will create twelve compact businesses overall.

The intention is to fill appropriate existing
streetfronts and underused neighbourhoods.

Do not enlarge the city unnecessarily.

Do not remove existing successful businesses.

Do not replace major stores.

Do not position businesses merely because the
geometry happens to fit.

Consider their gameplay value, district location,
travel times, nearby competitors and access routes.

--------------------------------------------------
5.1 VARIED FOOTPRINTS
--------------------------------------------------

Each new business must have a recognisably different
physical layout.

Possible architectural approaches include:

- Narrow deep shops.
- Wide shallow stores.
- L-shaped interiors.
- Corner businesses.
- Recessed entrances.
- Small rear workshops.
- Split rooms.
- Angled entrances.
- Small back offices.
- Internal partition walls.
- Partial mezzanines.
- Small second-storey rooms.
- Rear alley exits.
- Side entrances.
- Display windows projecting into the floor plan.
- Counter arrangements that influence movement.

Create genuine differences in how players move,
navigate and escape.

Avoid solving variety purely through decorative
changes or colour swaps.

At least two of the new businesses should feature
a genuinely accessible upper-level area.

At least two should have a useful secondary entrance
or rear escape route where the street layout permits.

At least one should occupy a corner position with
a distinctive architectural entrance.

Most businesses should remain quick to enter,
understand and leave.

A useful ordinary scavenging visit should generally
be possible within approximately 5–20 seconds.

The player may spend longer if exploring additional
rooms or extracting valuable merchandise.

--------------------------------------------------
5.2 VISUAL DENSITY
--------------------------------------------------

Blake wants considerably more environmental detail
and clutter.

Businesses should feel full, believable and lived in.

Include suitable details across walls, counters,
floors, windows, shelving and ceilings.

Examples:

- Crooked wall advertisements.
- Price tags.
- Sale signs.
- Employee photographs.
- Receipts.
- Telephone directories.
- Small radios.
- Coffee mugs.
- Delivery boxes.
- Packing material.
- Old tills.
- Misplaced merchandise.
- Half-open drawers.
- Cabinets.
- Damaged floor tiles.
- Wall clocks.
- Fire extinguishers.
- Cleaning equipment.
- Hanging tools.
- Fictional product branding.
- Noticeboards.
- Staff schedules.
- Ridiculous workplace regulations.

Use environmental details appropriate to the
individual business.

Every shop should have its own visual personality.

Aim for approximately:

- Three to five distinctive feature props.
- Eight to fifteen smaller clutter arrangements.
- Several original signs and advertisements.
- At least one memorable environmental joke.
- A distinctive colour palette.
- Suitable floor and wall treatments.
- An individual exterior silhouette.

These are creative targets, not mandatory separate
rendering objects.

Merge, instance and texture details intelligently.

Maintain clear movement routes and readable loot.

The player must distinguish collectible merchandise
from decorative stock.

==================================================
6. NEW LOW-END BUSINESS
SOLE SURVIVOR
==================================================

BUSINESS TYPE

An old shoe repair and leather workshop.

LOCATION

Low-end district.

FOOTPRINT

A narrow L-shaped business with a small customer
area at the front and a workshop tucked behind a
partition.

Suggested approximate footprint:

5–7 metres wide.
8–10 metres deep.

Adapt to available buildings.

EXTERIOR

- Dark green painted timber.
- Faded gold lettering.
- Slightly damaged striped awning.
- An enormous hanging leather boot.
- Weathered brickwork.
- Shoe advertisements.
- Narrow display window.
- A crooked opening-hours notice.

INTERIOR

- Worn timber floor.
- Leather repair benches.
- Old shoes hanging in pairs.
- Shoe polish tins.
- Shoelaces.
- Small hammers.
- Leather scraps.
- Mismatched boots.
- An ancient cash register.
- A suspiciously large collection of umbrellas.
- Handwritten repair tickets.
- A slightly chaotic rear workshop.

POCKET MERCHANDISE

- Shoe polish.
- Leather scraps.
- Shoelaces.
- Small repair tools.
- Rubber soles.
- Belt buckles.
- Fabric offcuts.

HEAVY PRIZES

- Industrial shoe polishing machine.
- Heavy leather stitching machine.
- Oversized boot display.

MATERIAL IDENTITY

Reliable rubber, fabric and small amounts of metal.

COMEDY

Possible signage:

"WE FIX EVERYTHING EXCEPT YOUR MARRIAGE."

"LEFT SHOES HALF PRICE."

A polishing machine could briefly spin or make a
ridiculous mechanical noise when disturbed.

Keep the business quick to enter and relatively
low risk.

==================================================
7. NEW LOW-END BUSINESS
SECOND HAND STAN'S
==================================================

BUSINESS TYPE

A chaotic second-hand furniture and household goods
business.

FOOTPRINT

A compact split-room business.

The front room is filled with mismatched furniture.

A smaller rear storage area contains boxes and
unusual merchandise.

Provide a rear exit into an existing alleyway where
appropriate.

This business should create a useful pedestrian
shortcut and occasional chase route.

EXTERIOR

- Faded burgundy signage.
- Weathered timber frames.
- Handwritten bargain signs.
- A hanging second-hand lamp.
- Old furniture displayed near the window.
- Slightly battered awning.

INTERIOR

- Mismatched furniture.
- Old televisions.
- Framed photographs.
- Unfashionable ornaments.
- Crooked lampshades.
- Stacked dinner plates.
- Broken clocks.
- Floral wallpaper.
- A ridiculously ugly armchair.
- Cardboard boxes labelled with questionable
  descriptions.
- An old carpet beneath the sales counter.

POCKET MERCHANDISE

- Cutlery.
- Small ornaments.
- Old toys.
- Decorative pins.
- Picture frames.
- Household tools.
- Remote controls.

HEAVY PRIZES

- Floral armchair.
- Old television cabinet.
- Heavy ornamental statue.
- Vintage sewing machine.

COMEDY

Possible signage:

"PREVIOUSLY LOVED. OCCASIONALLY CURSED."

"NO REFUNDS. WE DON'T WANT IT BACK."

"ONE CAREFUL OWNER. SEVEN OTHER OWNERS."

A particularly ugly armchair should be immediately
recognisable from across the street when somebody
is dragging it home.

==================================================
8. NEW MEDIUM-END BUSINESS
SNIP HAPPENS
==================================================

BUSINESS TYPE

An established neighbourhood barbershop.

FOOTPRINT

A relatively wide, shallow corner business with
an angled entrance and a small staff room.

Create a layout that differs substantially from
the narrow repair and furniture businesses.

EXTERIOR

- Decorative barber pole.
- Navy blue and cream painted shopfront.
- Gold lettering.
- Arched windows where appropriate.
- Traditional striped awning.
- Hanging scissors sign.
- Ornamental iron detailing.

INTERIOR

- Black-and-white tiled flooring.
- Decorative wall panels.
- Victorian barber chairs.
- Stylised mirrors.
- Grooming equipment.
- Hair clippings.
- Waiting chairs.
- Old magazines.
- Bottles of hair tonic.
- A small radio.
- Crooked hairstyle photographs.
- Towels and cleaning equipment.
- A cramped staff room.

Avoid expensive real-time mirror rendering.

Use stylised reflective materials or inexpensive
illustrated reflections.

POCKET MERCHANDISE

- Combs.
- Clippers.
- Scissors.
- Hair products.
- Towels.
- Small mirrors.
- Electrical accessories.

HEAVY PRIZES

- Victorian barber chair.
- Industrial hair dryer.
- Heavy brass salon cabinet.

COMEDY

An employee photograph wall featuring progressively
more ridiculous hairstyles.

Possible signage:

"YOUR HAIR WILL GROW BACK."

"WE CAN'T ALL BE HANDSOME."

A disturbed barber chair may swivel or squeak
briefly.

SECURITY

Appropriate medium-level staff or existing shop
security behaviour.

==================================================
9. NEW MEDIUM-END BUSINESS
FLASH IN THE PAN
==================================================

BUSINESS TYPE

An early-2000s photography and film development shop.

FOOTPRINT

A narrow two-storey business.

Downstairs:

- Customer counter.
- Camera display shelves.
- Film development equipment.
- Small printing area.

Upstairs:

- Compact photography studio.
- Painted backdrops.
- Costume storage.
- Photography equipment.

The upstairs area should remain modest in size.

Create a genuine internal staircase with appropriate
collision, head clearance and railing details.

EXTERIOR

- Deep blue painted timber.
- Large hanging camera sign.
- Gold window lettering.
- Old photograph advertisements.
- Attractive upper windows.
- Fictional film-processing advertisements.

INTERIOR DETAILS

- Film canisters.
- Camera bags.
- Tripods.
- Photo albums.
- Printed photographs.
- Family portrait advertisements.
- Old computers.
- Camera repair accessories.
- Studio umbrellas.
- Ridiculous costume accessories.
- Painted beach and mountain backdrops.

POCKET MERCHANDISE

- Film rolls.
- Batteries.
- Camera accessories.
- Memory cards.
- Small lenses.
- Disposable cameras.

HEAVY PRIZES

- Antique studio camera.
- Industrial film processor.
- Professional lighting rig.
- Large photography equipment case.

Ensure upstairs prizes have a tested extraction
method.

If the staircase cannot accommodate a particular
prize, provide a believable alternative or place
that prize downstairs.

COMEDY

Occasionally trigger a short camera shutter sound
and harmless flash when appropriate.

Avoid excessive screen flashes.

A wall of terrible customer portraits would be
a particularly good environmental joke.

==================================================
10. NEW HIGH-END BUSINESS
TICKED OFF
==================================================

BUSINESS TYPE

An expensive watchmaker and antique clock business.

LOCATION

A genuinely high-end neighbourhood.

FOOTPRINT

A narrow, elegant business containing a partial
upper mezzanine overlooking the main showroom.

A small watchmaker's workshop should be accessible
behind or above the showroom.

EXTERIOR

- Deep emerald timber.
- Gold lettering.
- Ornate cast-iron pillars.
- Decorative arched windows.
- Large projecting clock.
- Burgundy or cream awning.
- Polished brass details.

INTERIOR

- Dark timber cabinetry.
- Decorative patterned floor.
- Glass display cases.
- Brass clocks.
- Pocket watch displays.
- Velvet presentation cushions.
- Fine repair tools.
- Small drawers.
- Ornate wall clocks.
- A cramped watchmaker's desk.
- Decorative mezzanine railing.
- An expensive grandfather clock.

POCKET MERCHANDISE

- Watch components.
- Small repair tools.
- Decorative chains.
- Brass fittings.
- Watch straps.
- Small inexpensive timepieces.

Preserve the RB38.2 pocket rarity and value rules.

Represent expensive collections using larger
display pieces or cases that require hauling.

HEAVY PRIZES

- Grandfather clock.
- Antique astronomical clock.
- Luxury watch display cabinet.
- Heavy clockmaker's safe.

POTENTIAL LEGENDARY PRIZE

A ridiculously ornate golden grandfather clock.

Introduce legendary eligibility only if economy
testing supports it.

COMEDY

Every clock displays a slightly different time.

Occasionally several clocks chime together.

Possible signage:

"WE'VE BEEN HERE FOR AGES."

"TIME IS MONEY. OURS IS VERY EXPENSIVE."

SECURITY

Use stronger existing security mechanics suitable
for a wealthy business.

Consider:

- A security bell.
- An appropriate existing guard.
- A camera.
- Increased attention when valuable merchandise
  is removed.

Avoid creating unnecessarily expensive new NPC
simulation.

==================================================
11. NEW HIGH-END BUSINESS
THE UPPER CRUST
==================================================

BUSINESS TYPE

An unnecessarily luxurious patisserie specialising
in elaborate cakes and expensive pastries.

FOOTPRINT

A curved or angled corner storefront with a compact
showroom, central display island and small rear
preparation kitchen.

Where the block allows, provide a rear service exit.

Make the layout immediately distinctive.

EXTERIOR

- Burgundy and cream striped awnings.
- Brass lettering.
- Decorative Victorian timberwork.
- Elaborate hanging cake sign.
- Arched display windows.
- Ornamental gold trim.
- Attractive window pastry displays.

INTERIOR

- Decorative floor tiles.
- Glass cake cabinets.
- Brass display stands.
- Elaborate cakes.
- Cupcakes.
- Pastries.
- Flour sacks.
- Mixing bowls.
- Rolling pins.
- Baking trays.
- Expensive coffee equipment.
- Recipe cards.
- Cake decorating tools.
- A compact commercial kitchen.

POCKET MERCHANDISE

- Small baking tools.
- Chocolates.
- Decorative packaging.
- Silverware.
- Cake decorations.
- Small kitchen accessories.

HEAVY PRIZES

- Commercial dough mixer.
- Expensive pastry display cabinet.
- Giant chocolate fountain.
- Elaborate wedding cake.

SIGNATURE LEGENDARY POSSIBILITY

An absurdly expensive multi-tiered wedding cake.

It should remain full-sized during transportation.

Introduce a small amount of cosmetic wobble when
turning or moving quickly.

The cake should be immediately recognisable from
a distance.

Do not introduce complicated destruction or cake
damage mechanics during this update.

COMEDY

Possible signage:

"OUR PRICES WILL LEAVE YOU IN TIERS."

"PLEASE DO NOT LICK THE WINDOW."

A cake decoration could briefly wobble after
the merchandise is dropped.

==================================================
12. IMPROVE EXISTING SMALL BUSINESSES
==================================================

The original six compact businesses must remain
relevant and visually consistent with the new ones.

Review each existing shop individually.

Avoid unnecessarily rebuilding successful artwork.

Introduce selective improvements to footprint,
visual identity, clutter and gameplay.

DESPERATE MEASURES

- Improve the second-hand display character.
- Add interesting wall merchandise.
- Introduce mismatched display cases.
- Consider a small partitioned valuation room.
- Preserve appropriate neighbourhood balance.

SUDS & DUDS

- More laundry baskets.
- Forgotten clothes.
- Detergent displays.
- Maintenance notices.
- A damaged machine.
- A distinctive missing-sock joke.
- Consider a small maintenance area.

THE DAILY GRIND

- Additional coffee-making details.
- Pastry displays.
- Coffee sacks.
- Menu chalkboards.
- An interesting seating arrangement.
- Consider a small kitchen partition.

BATTERY INCLUDED

- Repair benches.
- Electrical components.
- Old computer equipment.
- Broken radios.
- Tangled cable details.
- Tool drawers.
- An appropriately cluttered workshop atmosphere.

REEL TROUBLE

- Fictional VHS packaging.
- Original film posters.
- Returns counter.
- Old television display.
- Staff recommendations.
- More interesting aisles.
- A small stockroom where suitable.

CHEAP THRILLS

- Chaotic discount merchandise.
- Clearance displays.
- Ridiculous advertising.
- Inexpensive household merchandise.
- More varied shelf silhouettes.
- Carefully positioned delivery boxes.

Where feasible, alter at least two existing layouts
to provide meaningful architectural variety.

Maintain collision safety and merchandise extraction
routes.

==================================================
13. DISTRICT IDENTITY AND TIER SYSTEM
==================================================

Ensure players can recognise low-end, medium-end
and high-end businesses through their surroundings.

LOW-END BUSINESSES

Visual characteristics:

- Weathered painted timber.
- Faded advertising.
- Patched awnings.
- Mismatched furnishings.
- Older equipment.
- Slightly disorganised merchandise.
- Cheaper materials.

Gameplay characteristics:

- Easy entry.
- Limited security.
- Reliable inexpensive pocket merchandise.
- Useful construction materials.
- Occasional valuable prizes.
- Minimal epic availability.
- No ordinary legendary shop spawns.

MEDIUM-END BUSINESSES

Visual characteristics:

- Better-maintained shopfronts.
- Attractive signage.
- More organised interiors.
- Specialised merchandise.
- Improved decorative finishes.
- More professional equipment.

Gameplay characteristics:

- Moderate security.
- Better-quality pocket merchandise.
- Greater prize variety.
- More reliable rare merchandise.
- Meaningful epic opportunities.
- Carefully restricted legendary eligibility.

HIGH-END BUSINESSES

Visual characteristics:

- Ornate Victorian detailing.
- Rich timber.
- Brass accents.
- Decorative glass.
- Elaborate advertising.
- Expensive-looking merchandise.
- More deliberate presentation.
- Distinctive architectural details.

Gameplay characteristics:

- More demanding security.
- More desirable unusual prizes.
- Greater epic opportunities.
- Carefully controlled legendary opportunities.
- Greater transport effort.
- Stronger incentives to take risks.

Every business must have an explicit gameplay tier
and geographically appropriate placement.

Verify that the visual shop definition and economy
classification agree.

Inspect the separate tier definitions currently
used by the shop and merchandise systems.

Prevent future businesses from accidentally using
a default low-end merchandise table because their
economy registration was forgotten.

Prefer a single authoritative shop-tier definition
where practical.

==================================================
14. ECONOMY REBALANCING
==================================================

RB38.2 established the following approved direction.

COMMON

Pocket merchandise.
Approximately $4–$14.

UNCOMMON

Pocket merchandise.
Approximately $16–$36.

RARE

Dragged or wheeled merchandise.
Approximately $180–$300.

EPIC

Dragged or wheeled merchandise.
Approximately $360–$560.

LEGENDARY

Dragged or wheeled merchandise.
Approximately $750–$1,000.

Preserve this basic structure.

Do not reintroduce ordinary heavy common or
uncommon merchandise.

Do not make valuable ordinary shop prizes fit
inside pockets.

Preserve specifically approved special items and
their individual gameplay rules.

--------------------------------------------------
14.1 SMALL SHOP PROFITABILITY
--------------------------------------------------

The previous RB38.2 simulation reported approximately:

Small businesses only: $185 per minute.
Mixed cash-focused trips: $168 per minute.
Balanced mixed scavenging: $132 per minute.
Large businesses only: $120 per minute.
Pocket merchandise only: $65 per minute.
Environmental searches only: $60 per minute.

These figures suggest that small shops could be
too profitable relative to larger businesses.

The existing sample sizes are limited.

Investigate before making major changes.

Introducing six additional small shops could amplify
this imbalance.

We want small businesses to provide convenient,
interesting opportunities.

We also want meaningful incentives to visit existing
larger stores.

Investigate:

- Guaranteed prize availability.
- Distance between shops and forts.
- Prize extraction time.
- Security.
- Number of prize positions.
- Actual merchandise value.
- Restocking frequency.
- Competition between players.
- Availability of construction materials.
- Nighttime profitability.

Consider introducing variable prize availability
instead of guaranteeing a valuable object inside
every compact business every morning.

Some compact businesses may occasionally contain
excellent pocket merchandise and no large prize.

Avoid creating businesses that are consistently
worthless.

Higher-tier businesses should generally offer
better rewards in exchange for their additional
risk and travel requirements.

Do not simply increase climbing prices or reduce
all player earnings.

Preserve the approximately 30-minute match target.

--------------------------------------------------
14.2 MERCHANDISE VARIETY
--------------------------------------------------

Avoid repeatedly filling every shop with identical
merchandise across every match.

Each business should have:

- A recognisable specialist merchandise identity.
- Several possible pocket merchandise combinations.
- Multiple possible oversized prizes where feasible.
- Different believable stock arrangements.
- Appropriate rarity limits.
- Consistent material sources.

A player should learn which businesses are useful
without knowing every exact item location in advance.

Retain reproducible host-authoritative randomisation.

Preserve retired item exclusions.

--------------------------------------------------
14.3 SHOP-SPECIFIC MATERIALS
--------------------------------------------------

Provide meaningful reasons to visit specific shops.

Suggested specialities:

Sole Survivor:
Rubber and fabric.

Second Hand Stan's:
Wood and mixed household materials.

Snip Happens:
Metal, electrical components and fabric.

Flash in the Pan:
Electronics and specialist components.

Ticked Off:
Metal, electronics and luxury scrap.

The Upper Crust:
Metal, electrical equipment and decorative materials.

Use existing material categories.

Avoid introducing additional raw material systems
unless independently approved.

Ensure fort requirements remain achievable across
multiple reliable routes.

==================================================
15. MAP PLACEMENT AND COMPETITIVE FAIRNESS
==================================================

Before placing businesses, inspect the actual map.

Identify:

- Underused streets.
- Existing inaccessible storefronts.
- Long stretches without meaningful interactions.
- Empty neighbourhoods.
- Existing district boundaries.
- High-end areas lacking destinations.
- Useful alleyway connections.
- Travel times from all four forts.

Distribute new businesses intelligently.

Avoid concentrating the most profitable locations
near a single fort.

Preserve the existing scale of Central Square.

Do not increase city size simply to accommodate
the six new businesses.

Reuse suitable existing building footprints and
inactive storefronts.

Allow upper stories to retain their established
street silhouettes.

Avoid removing attractive architecture unnecessarily.

After placement, calculate:

- Nearest three businesses to each fort.
- Travel time to an ordinary prize.
- Travel time to higher-tier opportunities.
- Material availability.
- Estimated profit per route.
- Relevant street scavenging opportunities.
- Security difficulty.

Compare all four starting locations.

Use actual navigable routes where possible.

Straight-line distance alone is insufficient.

Check whether the existing special merchandise
availability rules for individual neighbourhoods
are still appropriate after adding more shops.

Revisit older balancing exceptions such as the
lorry pile and deliberately thinned merchandise
where the new locations change their purpose.

Do not remove them blindly.

==================================================
16. MULTI-STOREY BUSINESS REQUIREMENTS
==================================================

Second-storey businesses should provide memorable
experiences without becoming enormous destinations.

An upper area might contain:

- A small workshop.
- A photography studio.
- An upstairs office.
- A mezzanine display.
- A valuable storage area.
- A secondary exit.
- A small service balcony where appropriate.

Requirements:

- Proper staircase collision.
- Suitable head clearance.
- Appropriate landing space.
- Clear floor separation.
- No accidental access through walls.
- No interaction through ceilings.
- Correct first-person camera behaviour.
- Reliable merchandise extraction.
- Functional NPC access where required.
- Appropriate interior visibility.
- No permanently active expensive upper-level
  simulation when nobody is nearby.

Test movement using:

- Ordinary walking.
- Sprinting.
- Jumping.
- Sliding where supported.
- Knockdowns.
- Dragging.
- Wheeling.
- Two players passing one another.
- A player attempting to escape another player.

Do not allow architectural detail to create
unintentional traps.

==================================================
17. OPTIMISATION AND SCALABILITY
==================================================

This is a mandatory part of RB39.

Blake wants highly detailed interiors, significant
environmental clutter and future large landmarks.

We must achieve this through sensible rendering
and simulation architecture.

Current reported RB38.2 measurements:

Busiest view:
Approximately 596,000 triangles.
Approximately 132 draw calls.

Packed future city test:
Approximately 675,000 triangles.
Approximately 163 draw calls.
Approximately 480 MB estimated graphics memory.

Current targets:
700,000 visible triangles.
250 draw calls.
512 MB estimated graphics memory.
400 MB comparable retained browser memory target.

Do not automatically increase these targets.

Investigate what the future stress test already
represents so new businesses are counted correctly.

Avoid double-counting planned future content.

--------------------------------------------------
17.1 INTERIOR VISIBILITY
--------------------------------------------------

Ensure shop interiors do not impose unnecessary
rendering costs across the entire city.

Use the existing visibility architecture where
appropriate.

Consider:

- Distance-based interior activation.
- Room and portal visibility.
- Upper-floor visibility management.
- Frustum culling.
- Appropriate occlusion.
- Preloading before entering a doorway.
- Lightweight distant window displays.
- Shared geometry and material resources.
- Unloading genuinely unused interior resources
  when beneficial.

Do not introduce obvious popping when walking
towards shops.

Do not unload authoritative multiplayer merchandise
simply because a local player cannot see it.

Keep rendering visibility separate from shared
gameplay state.

--------------------------------------------------
17.2 DECORATIVE CLUTTER
--------------------------------------------------

Businesses should contain considerably more visual
detail without every object becoming an independent
rendering or physics expense.

Prioritise:

- Instanced repeated merchandise.
- Shared texture atlases.
- Merged static meshes.
- Shared materials.
- Reusable shelves and counters.
- Reusable workplace clutter arrangements.
- Simple collision representations.
- Texture-painted labels.
- Inexpensive stylised shading.
- Appropriate shadow optimisation.
- Distant simplified geometry.
- Limited dynamic lights.

Decorative cups, books, shoes, photographs, bottles,
cakes and boxes do not each require independent
physics and network synchronisation.

Reserve detailed interactive behaviour for objects
that genuinely contribute to gameplay.

Avoid real-time mirrors, excessive glass passes,
unnecessary transparent layers and permanent
particle simulation.

Preserve thick black outlines.

Do not remove the established art direction to
meet performance targets.

--------------------------------------------------
17.3 PERFORMANCE TESTS
--------------------------------------------------

Benchmark before implementation.

Benchmark after the first representative business.

Benchmark again after all six businesses.

Include:

- Central Square.
- Busiest new commercial street.
- Inside each new business.
- Looking into several shops simultaneously.
- Upstairs windows.
- Looking across the city from an upper level.
- Rapidly entering and leaving businesses.
- Nighttime lighting.
- Four players in different shops.
- Four players inside one compact business.
- Multiple police pursuits.
- Several oversized items being transported.
- Multiple rounds and rematches.

Measure where available:

- Average FPS.
- 1% low FPS.
- Frame-time percentiles.
- Long frames.
- Draw calls.
- Visible triangles.
- Estimated graphics memory.
- Retained browser memory.
- Temporary allocation spikes.
- Host simulation cost.
- Network usage.
- Interior activation cost.

Clearly distinguish real graphics hardware results
from software-rendered or headless measurements.

Do not claim the update runs smoothly on Blake's
friends' computers without real hardware evidence.

Blake's reference machine remains:

Intel Core i7-14700F.
NVIDIA RTX 5070 Ti.
Windows.
Brave browser.

==================================================
18. AUTOMATED GAMEPLAY AND ECONOMY TESTING
==================================================

Extend the existing automated test coverage.

Run enough repeated matches to assess meaningful
differences.

Compare equivalent seeds and strategies before
and after RB39.

Test:

- Small businesses exclusively.
- Large businesses exclusively.
- Mixed routes.
- Low-end businesses exclusively.
- Medium-end businesses exclusively.
- High-end businesses exclusively.
- Street scavenging.
- Heavy merchandise exclusively.
- Balanced pocket and heavy merchandise.
- Fort progression.
- Opportunistic stealing.
- Nighttime scavenging.

Report:

- Money per minute.
- Materials per round.
- Average trip duration.
- Time spent transporting prizes.
- Store visit frequency.
- Percentage of unused businesses.
- Fort upgrade timing.
- Victory frequency.
- Match duration.
- Wins by starting fort.
- Number of legendary discoveries.
- Earnings by district.
- Frequency of empty prize positions.

Investigate any business that:

- Is consistently ignored.
- Becomes overwhelmingly profitable.
- Creates an unfair fort advantage.
- Contains inaccessible merchandise.
- Has excessive entry or extraction time.
- Causes repeated NPC navigation failures.

Do not manipulate results simply to create perfectly
equal starting positions.

Look for substantial and repeatable imbalances.

==================================================
19. MULTIPLAYER ACCEPTANCE TESTS
==================================================

Test the following scenarios:

1. Four players entering separate new businesses.
2. Four players entering the same small business.
3. Two players collecting the same merchandise.
4. Two players contesting a staircase.
5. A player dragging merchandise downstairs.
6. A heavy item being dropped during a knockdown.
7. A player disconnecting upstairs.
8. A player disconnecting while dragging a prize.
9. Merchandise being pushed through a doorway.
10. Police pursuing players through rear exits.
11. Merchandise entering a fort boundary.
12. Merchandise remaining outside a fort boundary.
13. Banking during a round transition.
14. Late joining or rejoining an existing match.
15. Repeated rematches.
16. Nighttime item valuations.
17. Store replenishment between rounds.
18. Multiplayer interactions under simulated latency.

Verify that no player can:

- Duplicate merchandise.
- Collect merchandise through walls or floors.
- Enter locked forts through adjacent architecture.
- Bank merchandise clearly outside their property.
- Become permanently trapped.
- Exploit shop unloading to respawn merchandise.
- Obtain repeated rewards from one transaction.
- Acquire invalid rarity combinations.
- Permanently block a shop through abandoned items.

Preserve host-authoritative gameplay.

==================================================
20. REQUIRED SCREENSHOTS
==================================================

Provide visual evidence for this update.

For every new business, capture:

- Exterior from the opposite pavement.
- Exterior from a pedestrian approach.
- Interior from the entrance.
- Interior facing back towards the entrance.
- Signature merchandise.
- Any upper-level environment.
- Relevant rear entrances.
- A player extracting its largest merchandise.

Additionally provide:

- One low-end commercial street.
- One medium-end commercial street.
- One high-end commercial street.
- A comparison of daylight and nighttime.
- A map showing all enterable businesses.
- An overview of the new business distribution.

Screenshots should use the actual game renderer
where supported.

Do not substitute unrelated concept artwork.

Clearly identify any screenshot limitations.

==================================================
21. FINAL DEVELOPMENT REPORT
==================================================

Provide Blake with a detailed but understandable
report when the work is complete.

Include:

1. Everything implemented.

2. Which independently identified bugs were
   confirmed and fixed.

3. Any additional bugs discovered during development.

4. A description of each new business.

5. The location, tier, footprint and security
   behaviour of every new business.

6. A complete list of new merchandise.

7. Changes made to existing businesses.

8. Before-and-after economy comparisons.

9. Before-and-after performance comparisons.

10. Any remaining multiplayer concerns.

11. Any remaining architecture or scalability risks.

12. A candid assessment of whether the current
    game can support the planned future landmarks,
    additional businesses and gameplay systems.

13. A recommended next development update.

14. A practical checklist for Blake and his friends
    to complete during their next multiplayer match.

Explain what was actually tested.

Separate measured results, automated simulations,
estimates and unverified assumptions.

Do not claim successful human multiplayer testing
when only automated clients were used.

Preserve all work in GitHub using the established
development workflow.

Deploy the updated browser playtest to the existing
Cloudflare preview workflow where available.

Provide a direct playable link for Blake to open
in Brave.

==================================================
22. FINAL CREATIVE DIRECTION
==================================================

We want Trashington to become a city players enjoy
exploring even when they are not actively pursuing
their next fort upgrade.

A player should be able to run past a business,
notice something ridiculous through the window,
change their plans and immediately decide to steal it.

One player might emerge from a barbershop dragging
an entire Victorian barber chair.

Another might be attempting to get a grandfather
clock through a doorway.

Somebody else might be sprinting down an alleyway
with their pockets full of stolen shoes while their
friend tries to transport a giant wedding cake.

These are the moments that give Box Fort Banditz
its identity.

Every street should offer opportunities.

Every business should have personality.

Every neighbourhood should feel recognisably different.

Maintain the established black-outlined cartoon style.

Be creative with the architecture.

Be generous with environmental detail.

Preserve ridiculous slapstick humour.

Keep interactions simple and readable.

Protect performance.

Begin RB39 now.