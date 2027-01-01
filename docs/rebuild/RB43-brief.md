# Blake's brief "RB39.8", word for word (2027-01-01)

Built as RB43, because Duet's two briefs became RB40 to RB42.

```
BOX FORT BANDITZ
RB39.8 — A CITY WITH CHARACTER

FIRSTHAND PLAYTEST FEEDBACK, POLICE DIFFICULTY,
TRAFFIC REFINEMENT, DISTRICT PROGRESSION,
ALLEYWAYS, SHOPPING ARCADES, NPC PERSONALITY,
RANDOM ENCOUNTERS AND CITY POLISH

==================================================
1. IMPORTANT DEVELOPMENT CONTEXT
==================================================

Blake has personally been playtesting the latest
version of Box Fort Banditz.

The feedback in this document comes directly from
his experience playing the game.

Overall, Blake is extremely happy with the direction
the game is heading.

He particularly likes:

- The current vehicle designs.
- The redesigned police officers.
- The newly introduced small businesses.
- The architectural design of corner buildings.
- The appearance and atmosphere of rainfall.
- The dense alleyway containing the trench-coat
  merchant.
- The random encounter involving a mother duck
  and her ducklings.
- The increasing personality of Trashington.

Preserve these successful elements.

The purpose of RB39.8 is to reinforce what is
working, improve weak areas and make the city
feel considerably more alive.

Blake does not want to lose the existing visual
identity of the city.

Begin by inspecting the latest legitimate
development branch.

Preserve all previous confirmed bug fixes,
weather improvements, event systems, merchandise
scarcity work and multiplayer features.

If existing approved development remains underway,
integrate compatible progress carefully.

Do not accidentally overwrite newer implementation.

Continue independently through the approved
development stages.

If a significant decision requires Blake's
confirmation, ask him directly.

Use simple multiple-choice options where suitable.

Continue other independent work while awaiting
a response.

Maintain an accurate development checklist and
preserve active progress through meaningful commits.

==================================================
2. PRIMARY OBJECTIVES
==================================================

This update has twelve primary objectives.

1. Improve ordinary vehicle movement.
2. Fix police vehicle shaking and obstruction.
3. Substantially improve police responsiveness
   and criminal consequences.
4. Make shopkeepers more threatening.
5. Establish clearer business tier progression.
6. Improve the architecture and purpose of alleyways.
7. Introduce compact pedestrian shopping arcades.
8. Improve NPC diversity and pedestrian behaviour.
9. Introduce additional random environmental
   encounters.
10. Improve existing business architecture.
11. Refine settings, weather controls and interaction
    readability.
12. Improve the end-of-round TNN presentation.

Optimisation, multiplayer consistency and regression
testing remain mandatory throughout development.

Do not expand the geographical size of the city.

Do not introduce a major landmark during this update.

Make better use of the city that already exists.

==================================================
3. PERMANENT ART DIRECTION
==================================================

Gilded Age American industrial city architecture,
inspired by 1880s–1900s New York.

Dark red-brick Italianate and Romanesque Revival
row buildings, bracketed cornices, corner turrets,
iron fire escapes, ornate green and gold Victorian
cast-iron details, painted shopfronts with awnings.

A lived-in early-2000s neighbourhood atmosphere.

Stylised as a chunky low-poly cel-shaded cartoon
with thick black ink outlines.

This visual direction applies consistently to:

- Residential buildings.
- Commercial buildings.
- Industrial buildings.
- Police station.
- Businesses.
- Alleyways.
- Shopping arcades.
- Street furniture.
- Vehicles.
- Existing major stores.
- Temporary event architecture.
- NPCs.
- Environmental merchandise.
- Decorative props.

Preserve the ornate green and gold Victorian
architecture of Central Square.

Use the current successful corner buildings as
a quality reference.

Avoid:

- Generic modern retail buildings.
- Blank rectangular commercial boxes.
- Excessively plain warehouse façades.
- Photorealism.
- Steampunk.
- Victorian London.
- Excessively futuristic architecture.
- Generic unoutlined low-poly assets.
- Excessive visual clutter that obscures gameplay.

The city should look architecturally connected,
with businesses expressing their individual
personalities through signage, merchandise,
shopfronts and interior design.

==================================================
4. VEHICLE MOVEMENT REFINEMENT
==================================================

FIRSTHAND PLAYTEST OBSERVATIONS

Blake really likes the current visual direction
of the cars.

However:

- Cars appear slightly too slow.
- Cars sometimes nearly stop when turning corners.
- Cars take an unnecessarily long time negotiating
  ordinary turns.
- Police vehicles have been observed shaking at
  intersections.
- A police vehicle was observed stuttering behind
  a parked car.

These issues should be investigated directly.

--------------------------------------------------
4.1 ORDINARY TRAFFIC SPEED
--------------------------------------------------

Increase ordinary vehicle travel speed slightly.

Suggested initial experiment:

Approximately 10–15% faster cruising speed.

Inspect actual current speeds before deciding.

The intention is to make traffic feel more alive
and purposeful.

Avoid making streets excessively dangerous or
difficult to cross.

Preserve reasonable stopping distances.

Different vehicle categories may have slightly
different speed characteristics.

Examples:

- Family sedans maintain normal speeds.
- Taxis are slightly more impatient.
- Delivery trucks accelerate more slowly.
- Older vehicles travel slightly more cautiously.
- Emergency vehicles use distinct response speeds.

Avoid exaggerated speed differences that cause
constant traffic congestion.

--------------------------------------------------
4.2 CORNER TURNING
--------------------------------------------------

Investigate why vehicles appear to stop or take
too long when negotiating corners.

Review:

- Turning speed calculations.
- Waypoint arrival behaviour.
- Sequential road node transitions.
- Intersection reservations.
- Steering interpolation.
- Obstacle detection during turns.
- Acceleration and braking.
- Vehicle following behaviour.
- Curvature of road paths.

Vehicles should smoothly decelerate towards a turn,
maintain reasonable momentum through it and
accelerate naturally afterwards.

An unobstructed ordinary corner should not require
a complete stop.

Use appropriate curved paths or steering
interpolation.

Consider looking ahead to upcoming road segments.

Avoid abrupt changes between individual waypoints.

Retain stops where genuinely required by:

- Traffic lights.
- Occupied intersections.
- Pedestrian crossings.
- Blocked roads.
- Existing right-of-way rules.

--------------------------------------------------
4.3 POLICE VEHICLE SHAKING
--------------------------------------------------

HIGH PRIORITY REPORTED BUG.

Blake observed police vehicles shaking at an
intersection.

Investigate potential causes including:

- Competing steering targets.
- Repeated path recalculation.
- Oscillation between adjacent navigation nodes.
- Vehicles alternating between accelerating
  and braking.
- Conflicting collision avoidance.
- Multiple simultaneous intersection reservations.
- Rotation corrections from multiplayer snapshots.
- Collision correction repeatedly reversing movement.

Reproduce this using deterministic traffic scenarios.

Record vehicle position, heading, velocity, route,
target and braking state.

Establish the actual cause.

Avoid hiding the issue with visual smoothing alone.

Correct the underlying movement or navigation
conflict.

--------------------------------------------------
4.4 POLICE VEHICLES BEHIND PARKED CARS
--------------------------------------------------

HIGH PRIORITY REPORTED BUG.

Blake observed a police car stuttering behind
a stationary parked vehicle.

Police cars must recognise the difference between:

- A temporarily stopped moving vehicle.
- A permanently parked vehicle.
- A vehicle waiting at traffic lights.
- An abandoned obstacle.
- A blocked road.
- A temporary environmental event.

Provide appropriate responses.

Examples:

1. Slow down.
2. Assess the obstruction.
3. Wait briefly where appropriate.
4. Navigate around the obstruction when safe.
5. Select an alternative route when available.
6. Recover if genuinely trapped.

Avoid permanently repeating the same failed
navigation decision.

Do not allow police vehicles to repeatedly
accelerate into parked cars.

Prevent civilian traffic from becoming permanently
trapped behind the affected vehicle.

--------------------------------------------------
4.5 REMOVE WINDSCREEN CHARACTER PRINTS
--------------------------------------------------

Blake does not like the flat printed representation
of a character on vehicle windscreens.

Remove this presentation.

Use appropriately stylised vehicle windows.

Possible alternatives:

- Darkened tinted windows.
- Subtle painted highlights.
- Simplified interior geometry.
- Basic visible seats.
- A lightweight actual driver model where affordable.

Do not replace the existing print with another
flat face texture.

Preserve the successful exterior vehicle designs.

==================================================
5. POLICE PRESENCE AND DIFFICULTY
==================================================

THIS IS A MAJOR GAMEPLAY PRIORITY.

FIRSTHAND PLAYTEST OBSERVATIONS

Blake has deliberately punched police officers
and sometimes received little or no meaningful
pursuit.

He currently feels police are too easy to escape.

Players are getting away with stealing merchandise
too frequently.

The police should become a meaningful threat.

Their presence should create tension when players
are carrying particularly valuable merchandise.

Blake likes the current police character designs.

Preserve their existing visual direction.

--------------------------------------------------
5.1 POLICE RESPONDING TO DIRECT ATTACKS
--------------------------------------------------

Investigate every route through which a player
can strike a police officer.

Include:

- Ordinary punch.
- Charged punch.
- Thrown merchandise.
- Belly slide.
- Vehicle collision.
- Environmental knockdown.
- Repeated attacks.
- Attacking multiple officers.
- Attacking while already wanted.
- Attacking during another pursuit.
- Attacking during an existing recovery animation.

For deliberate attacks, verify that:

- The authoritative simulation recognises the
  responsible player.
- The appropriate wanted consequence occurs.
- The officer responds when physically capable.
- Nearby officers receive appropriate assistance
  information.
- The attacking player cannot repeatedly hit
  officers without consequences.
- Shop telephone response delays do not incorrectly
  apply to directly witnessed police assaults.

A knocked-down officer may need to recover before
personally pursuing the player.

Nearby available officers should be capable of
responding.

Do not create instant unavoidable arrests.

--------------------------------------------------
5.2 MORE DETERMINED POLICE PURSUITS
--------------------------------------------------

Review the following:

- Pursuit speed.
- Acceleration.
- Time spent searching after losing sight.
- Detection distance.
- Response time.
- Navigation around corners.
- Ability to pursue through alleyways.
- Ability to pursue through shops.
- Ability to navigate upstairs.
- Assistance from nearby officers.
- Repeated pursuit abandonment.
- Wanted-level decay.
- Police reaction to carrying stolen merchandise.

Experiment with stronger pursuit behaviour.

Suggested starting experiments:

- Approximately 10–15% improvement in pursuit
  movement where needed.
- Longer search behaviour following visual loss.
- Better use of the suspect's last known position.
- More meaningful response to repeat offenders.
- Improved coordination between available officers.

Do not simply increase every officer's speed
until escape becomes impossible.

Players should escape through:

- Clever movement.
- Building shortcuts.
- Alleyways.
- Belly slides.
- Breaking line of sight.
- Using existing equipment.
- Taking a calculated risk.
- Abandoning valuable merchandise where necessary.

The police should feel dangerous but understandable.

--------------------------------------------------
5.3 WANTED LEVEL IDENTITY
--------------------------------------------------

Review the existing wanted levels.

Where compatible with current mechanics, establish
clear differences between escalation levels.

LOW WANTED LEVEL

- One nearby officer investigates or pursues.
- Reasonable opportunity to escape.

MEDIUM WANTED LEVEL

- More determined pursuit.
- Additional available officers may respond.
- A police vehicle may be dispatched.

HIGH WANTED LEVEL

- Coordinated police response.
- Police vehicles attempt to intercept.
- More persistent searching.
- Greater pressure on common escape routes.

Preserve the existing approved number of wanted
levels unless a change is confirmed.

Ensure low-level shop theft does not immediately
produce the entire police department.

Directly punching an officer should be considerably
more serious than taking an inexpensive household
item.

--------------------------------------------------
5.4 PARKED POLICE CARS AT THE STATION
--------------------------------------------------

Blake would like to see several police cruisers
parked outside the police station.

Create approximately two to four appropriate
parking positions, depending on the available
architecture and road layout.

The station should feel like an operational
police headquarters.

Suggested details:

- Painted parking bays.
- POLICE ONLY markings.
- Decorative metal bollards.
- Reserved police parking signs.
- A small station vehicle entrance or driveway.
- Existing police cruiser models.

Police cars should remain visibly parked when
not required.

When an appropriate call occurs:

1. An available police cruiser becomes active.
2. Its emergency lights activate.
3. Its siren begins where appropriate.
4. It pulls out of the parking bay.
5. It enters the road network.
6. It travels towards the reported incident.
7. It attempts an appropriate interception.
8. It eventually returns to patrol or the station.

Use existing officers and vehicles where possible.

Do not maintain separate duplicate station vehicles
and response vehicles unnecessarily.

Avoid visible spawning directly beside the suspect.

The visual departure of police vehicles should
give players a sense that the city is responding
to their actions.

--------------------------------------------------
5.5 POLICE DISPATCH LOGIC
--------------------------------------------------

Ensure responding police cars travel towards a
valid reported location.

Avoid giving police omniscient knowledge of
a hidden player's exact position.

Use:

- Witness reports.
- Last known positions.
- Legitimate officer sightings.
- Relevant existing detection rules.

An officer who loses sight of a player should
investigate sensible nearby routes.

Vehicles should stop at appropriate locations
when a suspect enters a pedestrian-only arcade,
building or inaccessible alleyway.

Where supported, have an officer continue the
pursuit on foot.

Do not drive police cruisers through buildings
or pedestrian-only corridors.

Limit simultaneous emergency responses according
to measured performance and gameplay requirements.

==================================================
6. SHOPKEEPER DIFFICULTY AND CONFISCATION
==================================================

FIRSTHAND PLAYTEST FEEDBACK

Blake feels that shopkeepers currently allow
players to escape with merchandise too easily.

He wants stealing to involve greater risk.

--------------------------------------------------
6.1 SHOPKEEPER RESPONSE
--------------------------------------------------

Review shopkeeper:

- Detection.
- Awareness.
- Reaction time.
- Pursuit speed.
- Ability to navigate around counters.
- Ability to use real doorways.
- Tackle range.
- Tackle wind-up.
- Recovery after missing.
- Response to repeat theft.
- Response to valuable merchandise.

Shopkeepers should have distinct personalities
and security competence.

LOW-END STORES

- Easier opportunities.
- Less sophisticated security.
- Occasionally angry shopkeepers.
- Shorter pursuits where appropriate.

MEDIUM-END STORES

- More capable shopkeepers.
- More persistent pursuit.
- Better protection of expensive merchandise.
- Appropriate security systems.

HIGH-END STORES

- Stronger security presence.
- Greater consequences.
- More reliable alarms.
- More challenging extraction.

Do not allow NPCs to walk through counters or
solid scenery.

--------------------------------------------------
6.2 SHOPKEEPERS CONFISCATING MERCHANDISE
--------------------------------------------------

When a shopkeeper successfully tackles and knocks
down a player, the shopkeeper should be capable
of recovering merchandise stolen from their business.

Blake would prefer that successfully confiscated
merchandise is removed from active circulation.

It should not simply land on the pavement immediately
beside the player, allowing them to pick it up again.

Preferred behaviour:

- Identify eligible stolen merchandise belonging
  to that particular business.
- Prioritise the currently exposed stolen prize
  where appropriate.
- Remove the confiscated merchandise from the
  player's ownership.
- Mark it as unavailable for the remainder of
  the appropriate scavenging period.
- Prevent immediate respawning.
- Allow later legitimate restocking according
  to the existing scarcity rules.

The confiscated merchandise should not automatically
return to the shop floor.

Do not confiscate unrelated merchandise from
another business without an approved reason.

Do not remove purchased equipment.

Do not delete the player's entire inventory for
one ordinary tackle.

Preserve a meaningful distinction between:

SHOPKEEPER CONFISCATION

Merchandise is recovered by the business and
removed from active circulation.

POLICE CONFISCATION

Eligible merchandise enters the police evidence
system and may be recovered through existing
gameplay.

--------------------------------------------------
6.3 CONFISCATION PRESENTATION
--------------------------------------------------

Make the consequence easy to understand.

Possible presentation:

- Shopkeeper grabs the merchandise.
- Brief triumphant gesture.
- Merchandise disappears behind the counter
  or into a business recovery animation.
- A short receipt-style notification.

Example:

CONFISCATED

Rivet Hardware recovered your cement mixer.

Or:

NICE TRY.

The shopkeeper took back the barber chair.

Use short, readable notifications.

Preserve slapstick humour.

Avoid lengthy forced animations.

--------------------------------------------------
6.4 BALANCING
--------------------------------------------------

Test shopkeeper difficulty alongside:

- RB39.6 loot scarcity.
- Existing police improvements.
- High-end merchandise profitability.
- Nighttime difficulty.
- Player combat.
- Merchandise extraction.

Avoid producing a situation where one failed
escape removes nearly every useful merchandise
opportunity from a round.

Keep the severity configurable while testing.

==================================================
7. SEARCHABLE ENVIRONMENTAL OBJECT READABILITY
==================================================

Blake would like a subtle visual indication that
certain environmental objects can be punched
or searched.

Applicable objects include:

- Dumpsters.
- Rubbish bins.
- Mailboxes where interactive.
- Cardboard boxes.
- Crates.
- Vending machines.
- Washing machines.
- Other genuinely searchable environmental props.

Introduce a small occasional cartoon sparkle.

Suggested appearance:

- Tiny four-point sparkle.
- White or warm pale-yellow highlight.
- Brief appearance.
- Subtle scaling.
- Gentle fade.
- Small amount of variation in timing.

The effect should communicate that the object
is interactive.

Do not indicate that the object contains guaranteed
valuable merchandise.

Do not use a full glowing outline around every
searchable object.

Avoid making the streets look like a mobile
collectathon.

Suggested implementation:

- Only visible within an appropriate nearby range.
- Only when the object is available.
- Occasional appearance approximately every
  3–7 seconds, with random variation.
- Limited simultaneous visible sparkles.
- No sparkling through walls.
- No sparkle after the object has been searched.
- Restore appropriately when search availability
  legitimately resets.

Use shared sprites, batched geometry or an existing
lightweight effect system.

Do not create a permanent independent particle
system for every environmental object.

==================================================
8. BUSINESS TIER RESTRUCTURING
==================================================

Blake has reached a new conclusion regarding
business progression.

He particularly likes the compact businesses as
quick and convenient low-end scavenging destinations.

He wants players to have a natural incentive to
progress towards larger and more demanding stores.

--------------------------------------------------
8.1 LOW-END BUSINESSES
--------------------------------------------------

The majority of compact neighbourhood businesses
should be classified as low-end.

Review the existing businesses including:

- Desperate Measures.
- Suds & Duds.
- The Daily Grind.
- Battery Included.
- Cheap Thrills.
- Reel Trouble.
- Sole Survivor.
- Second Hand Stan's.
- Snip Happens.
- Flash in the Pan.

Where sensible, classify or balance these as
low-end neighbourhood scavenging opportunities.

The architectural quality of these businesses
must remain high.

Low-end does not mean visually unfinished.

They should offer:

- Quick entry.
- Quick exit.
- Useful construction materials.
- Inexpensive pocket merchandise.
- Limited oversized merchandise.
- Occasional valuable surprises.
- Lower security difficulty.
- Relatively short extraction routes.

Preserve the unique characteristics of each
existing shop.

Do not unnecessarily remove upper levels or
interesting floor plans.

--------------------------------------------------
8.2 MEDIUM-END BUSINESSES
--------------------------------------------------

The following major businesses should all be
classified as medium-end destinations:

- RIVET HARDWARE.
- BEARLY LEGAL.
- BOWL MOVEMENT.
- BASS & DISORDER.

Adjust relevant classifications, map presentation,
merchandise tables and security behaviour.

These should represent more substantial scavenging
opportunities than small neighbourhood stores.

Provide:

- More desirable merchandise.
- More valuable oversized prizes.
- Better opportunities for rare merchandise.
- Greater epic merchandise potential.
- Carefully controlled legendary possibilities.
- More specialised construction materials.
- More capable staff.
- Increased extraction challenges.
- Interesting interactive features.

Players should feel motivated to travel towards
these destinations.

Maintain their unique gameplay attractions.

--------------------------------------------------
8.3 HIGH-END BUSINESSES
--------------------------------------------------

Preserve TICKED OFF as a high-end specialist shop.

The Upper Crust may remain a high-end specialist
destination where appropriate.

Small businesses can be high-end when their
identity and merchandise justify it.

These should remain exceptions to the broader
compact-business progression.

Future high-end destinations and landmarks will
provide more late-game opportunities.

Do not introduce those major landmarks during
this update.

--------------------------------------------------
8.4 MAP AND ECONOMY CONSISTENCY
--------------------------------------------------

Verify business classification is consistent across:

- Map labels.
- Merchant information.
- Merchandise definitions.
- Stock generation.
- Security.
- Police reporting.
- Economic simulations.
- Automated opponents.
- Event eligibility.
- Future restocking definitions.

Avoid changing physical building positions without
first assessing accessibility, existing relationships
and competitive fairness.

Prioritise intelligent use of current locations.

Rebalance through measurable comparisons.

Preserve approximately 30-minute match duration.

==================================================
9. CITY ARCHITECTURE AND BUILDING REFINEMENT
==================================================

Blake likes the irregular shapes of existing
buildings.

He particularly loves the corner buildings.

However, the city now follows a square layout and
some areas could benefit from better architectural
composition.

Do not straighten every building into an identical
rectangular block.

Preserve irregularity and visual diversity.

Improve how buildings relate to one another.

Investigate:

- Awkward gaps.
- Excessively exposed blank walls.
- Abrupt height changes.
- Unnecessary empty spaces.
- Repeated façades.
- Repetitive window arrangements.
- Streets lacking destinations.
- Blocks with unnatural dead spaces.
- Architectural details that appear disconnected.

Introduce appropriate variation through:

- Recessed storefronts.
- Small corner entrances.
- Different roof heights.
- Ornamental cornices.
- Bay windows.
- Decorative brickwork.
- Cast-iron details.
- Fire escapes.
- Projecting signage.
- Residential entrances.
- Narrow passages.
- Small service yards.
- Connecting pedestrian routes.
- Varied shopfront widths.

Use successful corner buildings as a reference
for visual quality throughout the city.

Do not sacrifice the established red-brick
American industrial appearance.

==================================================
10. ALLEYWAY OVERHAUL
==================================================

THIS IS A MAJOR CREATIVE PRIORITY.

Blake particularly likes the dense alleyway where
the trench-coat merchant is located.

He describes this area as dense, interesting and
somewhere that makes him want to explore.

Inspect this location carefully.

Identify what makes it successful and use those
qualities as a reference for improving other
alleyways.

--------------------------------------------------
10.1 ALLEYWAYS SHOULD HAVE PURPOSE
--------------------------------------------------

Alleyways should provide meaningful reasons to
explore them.

Potential purposes:

- Connecting two streets.
- Reaching a hidden business.
- Reaching a merchant.
- Finding environmental merchandise.
- Accessing the rear entrance of a store.
- Escaping a police pursuit.
- Discovering a temporary event.
- Reaching a small courtyard.
- Finding an unusual NPC encounter.
- Taking a shortcut towards another district.

Avoid filling the city with identical narrow gaps
that lead nowhere.

Some dead ends are acceptable when they contain
a worthwhile destination or visual discovery.

Not every alley requires valuable merchandise.

--------------------------------------------------
10.2 ALLEYWAY TYPES
--------------------------------------------------

Introduce a reusable family of distinct alleyways.

A. NARROW SERVICE ALLEY

- Tight brick walls.
- Pipes.
- Air-conditioning units.
- Fire escapes overhead.
- Metal bins.
- Delivery doors.
- A narrow escape route.

B. COMMERCIAL BACK LANE

- Rear shop entrances.
- Delivery bays.
- Stacked parcels.
- Commercial signage.
- Occasional loading activity.

C. RESIDENTIAL COURTYARD

- Clotheslines.
- External staircases.
- Potted plants.
- Bicycles.
- Apartment entrances.
- Small seating areas.

D. HIDDEN MERCHANT ALLEY

- Hanging signs.
- Dim warm lamps.
- Small illegal-looking fictional businesses.
- Posters.
- Decorative clutter.
- A clear reason to investigate.

E. THROUGH-ALLEY

- A genuine shortcut between streets.
- Multiple possible entry points.
- Different widths.
- A useful police escape route.

F. DEAD-END DISCOVERY

- A hidden courtyard.
- An unusual character.
- A searchable object.
- A temporary storage unit.
- A small environmental joke.
- An occasional valuable opportunity.

--------------------------------------------------
10.3 VARIED DIMENSIONS
--------------------------------------------------

Avoid identical alley widths.

Experiment with:

- Very narrow pedestrian passages.
- Medium-width service lanes.
- Wider delivery alleys.
- Small open courtyards.
- Angled passages.
- L-shaped connecting alleys.
- Short covered sections.

Ensure geometry respects existing player movement.

Some routes may be unsuitable for oversized
merchandise, provided that this is physically
obvious and an alternative route exists.

Do not create accidental one-way traps.

--------------------------------------------------
10.4 TRENCH-COAT MERCHANT AREA
--------------------------------------------------

The existing trench-coat merchant location is a
particularly successful piece of environmental design.

Preserve its atmosphere.

Blake would like the buildings in this area to
contain enterable small businesses.

Introduce approximately two suitable compact
businesses within or beside this area, subject to
the existing available architecture.

Suggested original concepts:

THE BACK DOOR

A suspiciously small second-hand electronics and
repair business.

- Old radios.
- Questionable household appliances.
- Exposed wiring.
- Repair benches.
- An excessive number of extension leads.
- A small selection of collectible merchandise.

ODDS & SODS

A cramped miscellaneous business containing
unusual household items and salvaged furniture.

- Crooked pictures.
- Lamps.
- Decorative ornaments.
- Salvaged tools.
- Unusual collectibles.
- Small pockets of interesting clutter.

Use original names appropriate to the surrounding
neighbourhood.

Maintain the existing merchant's accessibility.

Do not add excessive additional merchandise to
the overall economy.

Redistribute existing small-business opportunities
where appropriate.

==================================================
11. COVERED SHOPPING ARCADES AND PEDESTRIAN TUNNELS
==================================================

Blake would like to introduce a couple of compact
shopping arcades that connect one street to another.

IMPORTANT:

An arcade in this context means a covered pedestrian
shopping passage.

It does not mean a video-game arcade.

The intended experience is a narrow, interesting
passage lined with small businesses, shortcuts,
signage and environmental details.

--------------------------------------------------
11.1 INITIAL LOCATIONS
--------------------------------------------------

Investigate approximately two appropriate locations
inside existing city blocks.

ARCADE ONE — THE GILDED PASSAGE

An ornate Victorian American covered shopping lane.

Suggested details:

- Decorative green iron columns.
- Gold trim.
- Glazed or simplified glass roof.
- Decorative hanging lamps.
- Patterned floor tiles.
- Narrow painted shopfronts.
- Hanging business signs.
- Decorative entrance arch.
- Small window displays.
- Recessed doorways.
- Occasional benches.
- A genuine exit onto another street.

Possible businesses:

- A small hat shop.
- A compact stationery business.
- An unusual confectionery shop.
- A narrow jewellery repair counter.

ARCADE TWO — THE UNDERPASS

A slightly darker, lower-level commercial tunnel.

Suggested details:

- Arched brick ceiling.
- Exposed pipes.
- Industrial lamps.
- Painted directional signage.
- Old wall advertisements.
- Painted iron supports.
- A small stairway or ramp.
- Distinctive acoustic atmosphere.
- Compact shopfronts recessed into the walls.

Possible businesses:

- Small record retailer.
- Shoe repair counter.
- Watch repair booth.
- Small newsagent.
- Odd second-hand merchandise counter.

Prefer using physical geometry within existing
blocks.

A ground-level covered passage is acceptable for
one location.

Investigate a genuinely sunken or underground
passage for the other where supported by the
existing architecture.

If a true underground level requires foundational
changes to the world collision, rendering or
navigation systems, present the technical findings
and options to Blake before undertaking that work.

--------------------------------------------------
11.2 GAMEPLAY FUNCTION
--------------------------------------------------

Arcades should function as:

- Shortcuts.
- Interesting scavenging destinations.
- Sheltered routes during rainfall.
- Alternative police escape routes.
- Potential encounter locations.
- Small commercial destinations.

Include a modest initial number of genuinely
enterable shops.

Decorative storefronts may fill remaining spaces
where appropriate.

Avoid creating another enormous permanent shopping
centre.

Test:

- Walking through both entrances.
- Sprinting.
- Belly sliding.
- Collecting merchandise.
- Police pursuit.
- Pedestrian navigation.
- Merchandise extraction.
- Indoor rain exclusion.
- Lighting.
- Multiplayer visibility.
- Camera collision.

Ensure the passage actually connects useful
locations.

==================================================
12. EXISTING MAJOR STORE ARCHITECTURE
==================================================

Blake has explicitly identified that BOWL MOVEMENT
and BEARLY LEGAL do not visually belong in the
same city as the successful Victorian American
architecture.

This needs attention.

Do not remove their individual identities.

Integrate their identities into the surrounding
architecture.

--------------------------------------------------
12.1 BOWL MOVEMENT
--------------------------------------------------

Rework the exterior using the approved city style.

Suggested direction:

A historic American entertainment building that
has been converted into an early-2000s bowling venue.

Include:

- Dark red-brick construction.
- Large Romanesque Revival entrance arches.
- Decorative masonry.
- Ornamental roof cornice.
- Tall industrial windows.
- Decorative cast-iron entrance supports.
- A projecting original bowling marquee.
- Painted bowling pin signage.
- A restrained illuminated entrance.
- Vintage fictional advertising.
- Decorative ticket or reception entrance.

Preserve the bowling identity.

Retain bowling lanes, existing interactive features,
merchandise, interior accessibility and gameplay.

Avoid presenting the business as a generic modern
suburban bowling warehouse.

--------------------------------------------------
12.2 BEARLY LEGAL
--------------------------------------------------

Preserve the approved teal shopfront identity,
oversized bear mascot and ridiculous toy-store
personality.

Integrate the building into an ornate historic
American commercial structure.

Suggested direction:

- Dark red-brick upper floors.
- Decorative corner turret where suitable.
- Teal painted cast-iron shopfront.
- Gold decorative trim.
- Large arched toy displays.
- Striped awnings.
- Oversized bear signage.
- Painted toy advertisements.
- Elaborate decorative cornice.
- Industrial windows above the shopfront.

The building should resemble a historic department
store converted into an extravagant toy business.

Preserve:

- Giant working claw machine.
- Interior-only claw machine interaction.
- Existing toy merchandise.
- Bear mascot.
- Existing chase routes.
- Existing ball pit and bouncy attractions where
  implemented.
- Established security behaviour.

--------------------------------------------------
12.3 OTHER MAJOR BUSINESSES
--------------------------------------------------

Review Rivet Hardware and Bass & Disorder against
the approved architectural direction.

Preserve their successful interior detail.

Improve external integration where needed.

Do not unnecessarily rebuild successful artwork.

==================================================
13. AWNING VARIETY
==================================================

Blake would like more varied shop awnings that
project further over the pavement.

Create several reusable original awning styles.

Suggested variations:

1. Traditional striped canvas.
2. Solid painted canvas with gold lettering.
3. Scalloped-edge decorative awning.
4. Rounded entrance canopy.
5. Folding mechanical-arm awning.
6. Ornamental metal-supported canopy.
7. Slightly weathered canvas awning.
8. Elegant high-end fabric awning.
9. Small individual window awnings.
10. Larger corner-building wraparound awning.

Vary:

- Projection depth.
- Width.
- Colour.
- Pattern.
- Support brackets.
- Fabric shape.
- Decorative trim.
- Signage.

Allow selected awnings to project further over
the pavement.

Create attractive sheltered storefronts during
rainfall.

Maintain:

- Player head clearance.
- Traffic clearance.
- Police navigation.
- Merchandise extraction.
- Appropriate camera visibility.
- Existing storefront access.
- Efficient rain exclusion.

Avoid repeated identical awnings throughout
an entire street.

==================================================
14. PEDESTRIAN MOVEMENT AND STREET LIFE
==================================================

Blake would like more life throughout the streets.

Improve the quality and variety of existing
pedestrians before simply increasing their numbers.

--------------------------------------------------
14.1 CROSSWALK BEHAVIOUR
--------------------------------------------------

Blake specifically wants pedestrians to use
marked pedestrian crossings.

Review existing pedestrian route networks.

Introduce:

- Pavement routes.
- Crossing approach points.
- Waiting positions.
- Valid crossing destinations.
- Appropriate traffic awareness.
- Walking across marked intersections.
- Returning to pavement routes.

Pedestrians should generally:

1. Approach the crossing.
2. Check whether crossing is appropriate.
3. Wait briefly where needed.
4. Cross at a sensible pace.
5. Continue along their planned route.

Vehicles should respond appropriately to occupied
crossings.

Prevent permanent deadlocks between vehicles
and pedestrians.

Occasional intentional comedic exceptions may
exist as special encounters.

Ordinary pathfinding should remain sensible.

--------------------------------------------------
14.2 PEDESTRIAN VISUAL DIVERSITY
--------------------------------------------------

Introduce more individual accessories and character
combinations.

Examples:

- Funny oversized hats.
- Tiny hats.
- Beanies.
- Baseball caps.
- Oversized glasses.
- Moustaches.
- Colourful backpacks.
- Enormous hiking backpacks.
- Grocery bags.
- Briefcases.
- Coffee cups.
- Newspapers.
- Cameras.
- Umbrellas.
- Work uniforms.
- Skateboards.

Maintain original fictional designs.

Use reusable modular geometry.

Do not construct an expensive unique character
for every pedestrian.

--------------------------------------------------
14.3 NPC EYES
--------------------------------------------------

Blake has noticed that some NPCs have black
rectangular features around their eyes that look
strange.

Inspect these features closely in actual rendered
screenshots.

Determine whether they are:

- Intended eyebrows.
- Existing glasses.
- Incorrect eye geometry.
- Unwanted dark outlines.
- Clipping.
- Incorrect material placement.
- A visual effect from distant rendering.

Improve their appearance.

Use simple expressive cartoon eyes consistent
with the existing characters.

Preserve intentional glasses and character-specific
facial accessories where they look appropriate.

Avoid accidentally removing the established
identity of the bandits.

--------------------------------------------------
14.4 NPC UMBRELLAS
--------------------------------------------------

Blake loves the rain but feels pedestrian umbrellas
could be improved.

Review:

- Canopy shape.
- Handle position.
- Connection to hands.
- Relationship to character height.
- Clipping against heads.
- Unnatural floating.
- Rain coverage.
- Outline readability.

Create several inexpensive visual variants.

Suggested types:

- Traditional black umbrella.
- Bright striped umbrella.
- Polka-dot umbrella.
- Oversized yellow umbrella.
- Tiny inadequate umbrella.
- Elegant expensive umbrella.
- Slightly damaged umbrella.

Introduce subtle movement during walking.

Keep rain shelter visually believable.

Prevent umbrellas from obstructing gameplay or
creating expensive independent collision.

--------------------------------------------------
14.5 SKATEBOARDING NPC
--------------------------------------------------

Introduce an occasional skateboarding pedestrian.

Behaviour:

- Travels along suitable pavement routes.
- Uses appropriate available open spaces.
- Occasionally performs a harmless small trick.
- Sometimes lands badly.
- Looks embarrassed.
- Picks up or returns to the skateboard.
- Continues their journey.

Use existing movement and collision systems.

Avoid physically simulating every wheel independently.

This NPC is initially a background character.

Do not introduce a complete playable skateboarding
mechanic during this update.

==================================================
15. TRASHINGTON ODDITIES
RANDOM ENVIRONMENTAL ENCOUNTERS
==================================================

THIS IS A MAJOR CREATIVE REQUEST FROM BLAKE.

During his live playtest, Blake encountered a
mother duck walking around with ducklings following.

He absolutely loved this.

He wants many more unexpected, ridiculous and
memorable moments of this kind.

These experiences should reward paying attention
to the world.

Players should occasionally witness something
completely unexpected and call their friends over
to see it.

These moments do not need traditional objectives,
cash rewards or merchandise.

Their purpose is to make Trashington memorable.

--------------------------------------------------
15.1 SEPARATE ODDITIES FROM MAJOR EVENTS
--------------------------------------------------

Establish a lightweight environmental encounter
system.

Where practical, extend the existing event
architecture rather than creating an unrelated
second event framework.

Separate categories:

AMBIENT PERSONALITY

Small amusing behaviour variations.

LOCAL ODDITIES

Short self-contained interactions that players
can discover.

RARE SIGHTINGS

Unusual occurrences that may only appear across
several matches.

LEGENDARY SIGHTINGS

Extremely rare absurd encounters intended to
become stories among friends.

Most environmental oddities should:

- Provide no direct cash.
- Provide no guaranteed merchandise.
- Have no large interface notification.
- Require no formal quest.
- Receive no global TNN announcement.
- Resolve naturally.
- Have a limited lifetime.
- Leave no permanent physics debris.

Rare sightings should remain surprising.

Do not generate a ridiculous spectacle on every
street corner.

--------------------------------------------------
15.2 PRESERVE THE DUCK FAMILY
--------------------------------------------------

Preserve the existing mother duck and ducklings
encounter.

Review its current appearance and behaviour.

Where practical:

- Ducklings follow the mother in a slightly
  imperfect line.
- One occasionally falls behind.
- The mother pauses to wait.
- The family crosses the street.
- Nearby traffic slows appropriately.
- Occasional quiet quacking.
- A duckling briefly investigates a puddle.

Do not overcomplicate the encounter.

Its existing simplicity is part of its charm.

--------------------------------------------------
15.3 THE AMAZING TAPE MAN
--------------------------------------------------

Introduce an original ridiculous Trashington
superhero.

Name:

THE AMAZING TAPE MAN

He is an overconfident neighbourhood resident
who appears to believe that duct tape can solve
absolutely every problem.

Original visual identity:

- Homemade cardboard costume.
- Ridiculous protective goggles.
- Yellow and deep purple colour scheme.
- Cardboard chest armour.
- A large original roll-of-tape emblem.
- Oversized work boots.
- A short homemade cape.
- Two visible duct-tape launchers.
- An unnecessarily serious expression.
- Thick black cartoon outlines.

Keep the design visually original and consistent
with Box Fort Banditz.

Possible encounter:

1. A character appears on a rooftop.
2. He strikes an absurdly heroic pose.
3. A strip of duct tape launches towards a
   suitable nearby building.
4. He swings dramatically across the street.
5. He either disappears behind another building
   or misjudges the landing.
6. Occasionally he ends up stuck against a wall,
   billboard or an appropriate soft surface.

Use authored paths, appropriate attachment points
and believable swinging arcs.

Avoid expensive rope physics across the entire city.

The tape can use lightweight animated geometry.

He should appear rarely.

No global announcement is necessary.

Players should occasionally look up and wonder
what on earth they just witnessed.

--------------------------------------------------
15.4 THE MATTRESS MOVERS
--------------------------------------------------

Two removalists are attempting to carry an enormous
mattress through a doorway.

They:

- Approach sideways.
- Rotate the mattress.
- Get stuck.
- Gesture angrily at each other.
- Attempt a different angle.
- Eventually succeed or give up.

Use an appropriate residential doorway.

Keep the encounter clear of important player
routes.

--------------------------------------------------
15.5 THE BALLOON MAN
--------------------------------------------------

A pedestrian carries an absurdly large collection
of colourful balloons.

Occasionally:

- His feet briefly leave the pavement.
- He attempts to grab a lamp post.
- He floats a short controlled distance.
- He returns to the ground.
- He continues as though nothing happened.

Use lightweight shared balloon models.

Avoid individual balloon physics.

--------------------------------------------------
15.6 THE SUSPICIOUS BUSH
--------------------------------------------------

An unusually suspicious bush sits beside an
alleyway or residential wall.

Occasionally:

- Two cartoon eyes appear.
- The bush moves a short distance.
- It stops again.
- A pair of boots briefly becomes visible.

This is an environmental gag.

It does not interfere with ordinary shop security,
police or player detection.

--------------------------------------------------
15.7 THE PIGEON MAN
--------------------------------------------------

An elderly resident feeds pigeons in a suitable
public location.

More pigeons approach.

Eventually, the resident is surrounded by an
unreasonable number of pigeons.

Use a small number of actual animated pigeons.

Suggest a larger crowd through economical visual
techniques if appropriate.

When disturbed, the pigeons scatter.

Do not introduce dozens of independent bird AI
systems.

--------------------------------------------------
15.8 THE RUNAWAY BRIDE
--------------------------------------------------

A bride runs along the pavement carrying flowers.

A visibly exhausted groom attempts to catch up.

Possible details:

- The bride turns a corner.
- The groom briefly loses sight of her.
- A loose flower falls.
- A pedestrian watches in confusion.

Keep it short and harmless.

--------------------------------------------------
15.9 THE PIZZA DELIVERY DISASTER
--------------------------------------------------

An original fictional pizza delivery worker
misjudges a corner.

Several pizza boxes tumble to the pavement.

The worker attempts to gather them before continuing.

Use cosmetic boxes where possible.

Avoid generating an additional source of ordinary
valuable merchandise.

Possible fictional company:

PIZZA MY MIND.

--------------------------------------------------
15.10 THE WORLD'S STRONGEST RESIDENT
--------------------------------------------------

An unusually tiny civilian casually carries an
enormous refrigerator down the pavement.

The character appears completely unbothered.

Other pedestrians occasionally look towards them.

This refrigerator is a cosmetic encounter prop.

Make it distinguishable from genuine collectible
merchandise.

--------------------------------------------------
15.11 THE LOST TOURIST
--------------------------------------------------

A pedestrian holds an enormous paper map upside
down.

They repeatedly:

- Look at the map.
- Look at a building.
- Rotate the map.
- Turn around.
- Walk in the wrong direction.
- Return to the same location.

Use inexpensive animation and an existing pavement
destination.

--------------------------------------------------
15.12 THE DOG WALKER
--------------------------------------------------

A pedestrian attempts to walk several small
energetic dogs.

The dogs suddenly become interested in something.

The walker is briefly pulled along behind them.

Use a shared group path with local animated offsets
where practical.

Avoid simulating separate complex navigation
systems for every dog.

--------------------------------------------------
15.13 THE HUMAN STATUE
--------------------------------------------------

A street performer stands completely still near
Central Square.

When a nearby player looks away or passes:

- The performer changes position.
- Adjusts their hat.
- Returns to a different dramatic pose.

Use an appropriate low-cost observation check.

Avoid excessive camera queries.

--------------------------------------------------
15.14 THE POLICE DUCK
--------------------------------------------------

An ordinary duck wearing a ridiculously oversized
police hat walks confidently along the pavement.

It may occasionally patrol beside an officer.

An officer briefly notices the duck and continues
walking.

This should be an extremely rare encounter.

Do not provide an explanation.

--------------------------------------------------
15.15 THE STREET MAGICIAN
--------------------------------------------------

An overconfident magician performs a street trick.

He removes an impossibly large object from a
very small hat.

Possible objects:

- An enormous rubber chicken.
- A traffic cone.
- A grandfather clock.
- A small cardboard fort.
- A garden chair.

The object disappears again as part of the trick.

Avoid creating genuine collectible merchandise.

--------------------------------------------------
15.16 THE FLYING NEWSPAPER
--------------------------------------------------

A gust of wind carries a newspaper along a pavement.

The original reader attempts to catch it.

Every time they get close, it moves slightly
further away.

Eventually, the newspaper lands on their face.

--------------------------------------------------
15.17 THE WINDOW CLEANER
--------------------------------------------------

A window cleaner works on an appropriate external
building façade.

Occasionally:

- They repeatedly clean the same exceptionally
  stubborn window.
- A sponge drops.
- They accidentally clean the wrong window.
- They slowly descend past an apartment window.

Use a safe authored movement path.

--------------------------------------------------
15.18 ADDITIONAL ENCOUNTER IDEAS
--------------------------------------------------

Prepare further reusable opportunities where
existing assets make them affordable.

Examples:

- Two businessmen arguing over a taxi.
- A pedestrian walking an invisible dog.
- A person carrying too many grocery bags.
- A cardboard knight challenging a parking meter.
- A man attempting to photograph a pigeon.
- A street musician being ignored.
- Someone chasing a rolling tyre.
- A shopper fighting with a broken umbrella.
- A pedestrian trying to fold an enormous map.
- A person carrying a ridiculous houseplant.
- A runaway shopping trolley containing a mannequin.
- A delivery worker attempting to stack too many
  cardboard boxes.

Use creativity.

The world should occasionally feel completely
absurd while maintaining its internal consistency.

--------------------------------------------------
15.19 IMPLEMENTATION PRIORITIES FOR ODDITIES
--------------------------------------------------

Prioritise these encounters first:

1. Existing duck family improvements.
2. Skateboarding pedestrian.
3. The Mattress Movers.
4. The Amazing Tape Man.
5. The Suspicious Bush.
6. The Lost Tourist.
7. The Pigeon Man.
8. The Balloon Man.
9. The Police Duck.
10. The Flying Newspaper.

Implement the remaining encounters progressively
using shared systems.

Do not create permanent complex AI for every
individual encounter.

==================================================
16. RANDOM ENCOUNTER PERFORMANCE
==================================================

The city should support a large LIBRARY of
encounters with a small number active at once.

Suggested initial limits for evaluation:

- Approximately 2–4 active local ambient encounters
  across relevant player areas.
- Approximately one significant rare sighting
  active at a time.
- Individual encounter durations of approximately
  5–30 seconds where appropriate.
- Longer cooldowns for memorable encounters.
- Exceptional sightings that may not occur for
  several complete matches.

These limits are configurable.

Do not require large numbers of simultaneously
active characters.

Use:

- Shared geometry.
- Existing NPC bodies.
- Modular accessories.
- Reusable animations.
- Authored movement paths.
- Lightweight event state.
- Pooled temporary objects.
- Distance-based rendering.
- Offscreen preparation.
- Appropriate event cleanup.

Avoid repeatedly spawning characters in direct
view of players.

Avoid obvious disappearance in direct view.

Synchronise shared memorable encounters so friends
standing together witness the same event.

If Blake sees Tape Man swinging across a street,
Tyson standing beside him should see it too.

The host may transmit:

- Event identifier.
- Location.
- Start time.
- Duration.
- Variation seed.

Clients can reconstruct cosmetic animation locally.

Do not transmit unnecessary individual limb,
particle or decorative physics positions.

Ensure random encounters do not:

- Permanently block important entrances.
- Interfere with competitive merchandise.
- Consume the merchandise scarcity budget.
- Provide unapproved cash sources.
- Break police pursuits.
- Override player controls.
- Block TNN presentations.
- Create persistent memory growth.

==================================================
17. WEATHER AND SETTINGS IMPROVEMENTS
==================================================

Blake is extremely happy with the current rain.

Preserve the visual direction and atmosphere.

He would like additional control over weather.

--------------------------------------------------
17.1 WEATHER SETTINGS
--------------------------------------------------

Introduce appropriate selectable weather options.

Suggested options:

- Dynamic weather.
- Always clear.
- Always overcast.
- Always raining.
- Always light rain.
- Always heavy rain where performance permits.

For multiplayer:

The host selects shared gameplay weather.

Individual players may customise cosmetic weather
quality independently.

Do not allow local settings to change authoritative
movement, visibility rules or gameplay wetness.

Where appropriate, expose weather selection in
custom lobby settings.

Preserve dynamic weather as the ordinary default
unless Blake approves an alternative.

--------------------------------------------------
17.2 WEATHER QUALITY
--------------------------------------------------

Provide simple individual settings where suitable:

- Rain effect density.
- Puddle detail.
- Splash effects.
- Weather sound volume.
- Environmental effects quality.

Retain sensible lower-quality options for players
with weaker computers.

Avoid making the settings menu excessively complex.

--------------------------------------------------
17.3 REDUCE MOTION AND STILL HANDS
--------------------------------------------------

Blake wants the full intended animation experience
to be enabled when new players join.

Default settings:

REDUCE MOTION — OFF.

STILL HANDS — OFF.

Ensure these settings remain available for players
who prefer them.

Respect an explicit player preference after it
has been selected.

Preserve previously saved intentional accessibility
settings.

Do not silently re-enable the settings for new
players because the gameplay guide is active.

Inspect whether the guide or onboarding system
currently changes these options unintentionally.

Review system accessibility integration carefully
and clearly communicate any relevant explicit
accessibility override.

--------------------------------------------------
17.4 ADDITIONAL SETTINGS
--------------------------------------------------

Review the current settings menu.

Where missing and practical, consider:

- Master volume.
- Music volume.
- Sound effects volume.
- Ambient volume.
- Weather volume.
- TNN voice volume when available.
- Mouse sensitivity.
- Field of view.
- Camera movement intensity.
- Graphics quality.
- Rain quality.
- Shadow quality.
- FPS limit.
- Tutorial guide.
- Subtitles.
- Performance display.

Keep settings organised into simple categories.

Avoid a large intimidating menu presented to
first-time players.

Preserve the cardboard visual direction.

==================================================
18. END-OF-ROUND TNN IMPROVEMENTS
==================================================

Blake likes the idea of viewing what other players
have achieved during a round.

However, he believes the existing motion and
presentation could be easier to understand.

--------------------------------------------------
18.1 CAMERA PRESENTATION
--------------------------------------------------

Improve the existing player showcase camera.

Investigate:

- Camera starting position.
- Orbit speed.
- Distance from the fort.
- Camera height.
- Rotation direction.
- Transition timing.
- Obstruction by trees or architecture.
- Visibility of the player.
- Visibility of the upgraded fort.
- Readability of displayed statistics.

The player should immediately understand:

- Whose fort is being shown.
- Which fort level they have achieved.
- How much progress they made.
- What impressive or ridiculous thing they did.

Use smooth, deliberate movement.

Avoid overly fast spinning or disorientating
transitions.

Consider a slower partial orbit followed by a
short, stable presentation angle.

Provide an appropriate reduced-motion alternative.

--------------------------------------------------
18.2 SIMPLIFIED REPORTS
--------------------------------------------------

Use clean, readable TNN presentation.

Example:

TYSON

PENNY PINCHER'S PALACE
FORT LEVEL 3

$486 EARNED
12 ITEMS BANKED
3 KNOCKOUTS

ROUND HIGHLIGHT

"Tyson spent forty seconds attempting to steal
the same barber chair."

Use real authoritative match statistics.

Avoid excessive numbers, tiny writing and
unnecessary decorative banners.

Prioritise approximately two to four meaningful
statistics at a time.

Preserve important cumulative progress where
appropriate.

Avoid exposing protected merchandise or hidden
security information.

--------------------------------------------------
18.3 ALLOW PLAYERS TO MOVE DURING THEIR SHOWCASE
--------------------------------------------------

Blake would like to experiment with allowing a
player to move around their own fort while their
achievements are being showcased.

This is intended as a fun social and comedic
opportunity.

Suggested permitted actions:

- Walking.
- Running.
- Jumping.
- Crouching.
- Belly sliding.
- Turning.
- Harmless cosmetic gestures where available.

Other players should be able to see the featured
player performing these movements.

Imagine Tyson running in circles, jumping onto
a cardboard box and belly sliding past the camera
while Brock discusses his achievements.

Use a safe presentation-only movement state or
a carefully constrained authoritative implementation.

During the presentation:

- Players remain inside their own permitted area.
- No attacking.
- No stealing.
- No merchandise collection.
- No fort upgrades.
- No selling.
- No shopping.
- No active police pursuit.
- No banking exploitation.
- No travelling towards the next round's prizes.
- No entering another player's fort.

Preserve the gameplay state that should exist
when the next round begins.

Where required, restore the appropriate starting
position at the end of the presentation.

Ensure the showcase camera remains readable
while the player moves.

Test:

- A player jumping during the transition.
- A player belly sliding into a fence.
- A player disconnecting during their showcase.
- Another player joining while the showcase
  is active.
- Four players moving simultaneously.
- Round countdown completion.
- Input and camera recovery.

==================================================
19. REMOVE THE CENTRAL GOLDEN RUBBER DUCK
==================================================

Blake explicitly dislikes the golden rubber duck
that still appears in the middle of the player
fort area.

Remove the central golden duck and its associated
display pad from ordinary gameplay.

Investigate:

- Its original purpose.
- Historical test functionality.
- Remaining tutorial references.
- Associated collision.
- Associated interaction prompts.
- Map markers.
- Associated lighting.
- Old debug or showcase systems.
- References from automated tests.

Remove obsolete supporting geometry and invisible
collision associated with the pad.

Do not accidentally remove:

- Ordinary collectible rubber ducks.
- Bearly Legal merchandise.
- Legitimate environmental discoveries.
- Duck family encounters.
- Existing event merchandise.
- Required match-resolution logic.

If the central duck currently serves an essential
sudden-death or tie-breaking function, preserve
that function through an appropriate separate
conditional presentation.

It must not remain permanently visible in the
centre of the forts.

Restore an appropriate natural appearance to
the vacated location.

Avoid replacing it with another unnecessary
permanent attraction.

==================================================
20. SOUND AND ENVIRONMENTAL FEEDBACK
==================================================

Support the new behaviours with appropriate
original sound effects.

Suggested improvements:

- Better vehicle acceleration.
- Turning tyre sounds.
- Occasional traffic horns.
- Police vehicle ignition.
- Police station vehicle departure.
- Distance-based police sirens.
- Emergency braking.
- Police radio.
- Shopkeeper tackle.
- Confiscation receipt.
- Umbrella opening.
- Skateboard wheels.
- Skateboard landing.
- Ducklings.
- Pigeons.
- Alleyway ambience.
- Covered arcade ambience.
- Water dripping from awnings.
- Footsteps inside tiled shopping passages.
- A ridiculous duct-tape release sound for
  The Amazing Tape Man.

Use original or appropriately authorised audio.

Reuse existing successful sound effects.

Avoid excessive overlapping sounds.

Use sensible spatial attenuation, variation and
simultaneous sound limits.

The dedicated Brock voice and broader character
dialogue update may remain a separate future
development stage.

==================================================
21. OPTIMISATION REQUIREMENTS
==================================================

Blake continues to be concerned about long-term
performance.

This update introduces additional architecture,
NPC diversity, traffic behaviour and environmental
encounters.

Optimisation must be considered before and during
implementation.

Maintain existing targets:

- Approximately 700,000 visible triangles.
- Approximately 250 draw calls.
- 512 MiB estimated graphics memory.
- 400 MiB comparable browser memory.

Do not automatically increase these limits.

Reference computer:

Intel Core i7-14700F.
NVIDIA RTX 5070 Ti.
Windows.
Brave browser.

The intended game must also remain suitable for
friends using significantly weaker computers.

--------------------------------------------------
21.1 ARCHITECTURE OPTIMISATION
--------------------------------------------------

Use:

- Shared architectural components.
- Reusable storefront modules.
- Instanced windows.
- Shared materials.
- Texture atlases.
- Merged static geometry.
- Simplified collision.
- Interior visibility management.
- Room-based rendering.
- Distance-based detail.
- Reusable awning components.
- Efficient upper-storey visibility.
- Efficient covered passage rendering.

Avoid permanently drawing the interiors of
buildings located several streets away.

Investigate visibility through arcade entrances
and alleys so hidden buildings are not unnecessarily
rendered.

Preserve all important gameplay sightlines.

--------------------------------------------------
21.2 NPC AND TRAFFIC OPTIMISATION
--------------------------------------------------

Avoid:

- Full-city pathfinding every frame.
- Unbounded route requests.
- Repeated unnecessary path recalculation.
- Per-character expensive physics.
- Identical independent geometry.
- Continuous distant animation calculations.
- Excessive real-time vehicle lights.
- Permanent active emergency vehicles when
  unnecessary.

Use a shared road and pedestrian network.

Cache suitable navigation data.

Stagger expensive decision updates.

Use distance-appropriate local presentation.

Consider all connected players when determining
authoritative simulation priorities.

Do not make NPCs disappear or stop functioning
because the host is far away.

--------------------------------------------------
21.3 RANDOM ENCOUNTER OPTIMISATION
--------------------------------------------------

Maintain strict active encounter limits.

Avoid loading every possible encounter simultaneously.

Reuse ordinary pedestrian models.

Use authored motion and shared event paths.

Avoid permanent physics debris.

Ensure completed encounters release their temporary
resources.

Test repeated encounter activation across multiple
matches.

--------------------------------------------------
21.4 PERFORMANCE BENCHMARKS
--------------------------------------------------

Establish a baseline before implementation.

Measure again after each substantial development
stage.

Test:

- Central Square.
- Existing trench-coat merchant alley.
- New dense alleyways.
- Covered shopping arcades.
- Improved major business façades.
- Busy road intersections.
- Parked police vehicles.
- Several active emergency vehicles.
- Multiple simultaneous police pursuits.
- Pedestrians using crosswalks.
- Heavy rain.
- Active umbrellas.
- Multiple environmental encounters.
- Four players in separate districts.
- TNN player showcases.
- Repeated rematches.
- Existing packed future-city scenario.

Measure where supported:

- Average FPS.
- 1% low FPS.
- Frame-time percentiles.
- Simulation time.
- Navigation processing time.
- Visible triangles.
- Draw calls.
- Estimated graphics memory.
- Peak browser memory.
- Retained browser memory.
- Network usage.
- Temporary allocation rates.
- Long-frame frequency.
- Active NPC and vehicle counts.
- Active environmental encounters.

Clearly distinguish real gaming hardware results
from headless or software-rendered measurements.

Do not claim performance on Blake's computer
without genuine measurements.

==================================================
22. TESTING AND GAMEPLAY BALANCE
==================================================

Run existing regression tests and introduce
additional tests for the new systems.

--------------------------------------------------
22.1 VEHICLE TESTS
--------------------------------------------------

- Unobstructed left turns.
- Unobstructed right turns.
- Multiple consecutive intersections.
- Parked vehicle obstruction.
- Police cruiser responding from the station.
- Multiple police cars selecting the same route.
- Civilian traffic responding to police.
- Pedestrians crossing the road.
- Heavy merchandise obstructing a lane.
- Players repeatedly entering the road.
- Delivery vehicles during emergency responses.
- Long-running gridlock tests.

Measure oscillations, repeated braking, stuck time
and navigation recovery.

--------------------------------------------------
22.2 POLICE TESTS
--------------------------------------------------

- Punch an officer directly.
- Attack an officer already pursuing someone.
- Knock an officer down.
- Attack an officer during a shop investigation.
- Escape through an alley.
- Escape through a shopping arcade.
- Escape through a business.
- Enter a fort while wanted.
- Lose line of sight.
- Commit repeat offences.
- Disconnect while wanted.
- Be arrested with full pockets and a prize.
- Reconnect during an arrest.

Verify police remain threatening without becoming
unavoidably punishing.

--------------------------------------------------
22.3 SHOPKEEPER TESTS
--------------------------------------------------

- Shopkeeper confiscates their own merchandise.
- Shopkeeper cannot remove unrelated merchandise.
- Confiscated merchandise does not immediately
  respawn.
- Confiscation cannot duplicate merchandise.
- Two shopkeepers cannot confiscate the same item.
- Police arrest during an existing shopkeeper
  tackle.
- Valuable merchandise confiscated during an event.
- Confiscation immediately before a round transition.

--------------------------------------------------
22.4 ECONOMY TESTS
--------------------------------------------------

Compare equivalent simulated matches before and
after this update.

Measure:

- Average cash earned.
- Average materials earned.
- Delivery success.
- Police arrests.
- Merchandise confiscations.
- Fort progression.
- Merchandise deprivation.
- Average match duration.
- Player encounter frequency.
- High-end shop profitability.
- Small-store profitability.
- Medium-store profitability.
- Starting fort fairness.
- Frequency of Filthy Rich victories.
- Frequency of matches decided by time.

Preserve approximately 30-minute match duration
where practical.

Verify that increased police difficulty and
merchandise scarcity do not combine to make
ordinary progression excessively frustrating.

Identify changes that require real human feedback.

==================================================
23. DEVELOPMENT STAGES
==================================================

STAGE A — DIRECT PLAYTEST BUGS

- Investigate police failing to pursue attackers.
- Investigate vehicle shaking.
- Investigate parked-car obstruction.
- Improve corner turning.
- Slightly increase vehicle movement.
- Remove windscreen character prints.
- Remove central duck and associated display pad.
- Correct default movement settings.

STAGE B — CRIME AND CONSEQUENCES

- Improve police pursuit.
- Establish visible station vehicle dispatch.
- Improve police navigation.
- Improve shopkeeper reactions.
- Implement merchandise confiscation.
- Test crime and economy balance.

STAGE C — BUSINESS PROGRESSION

- Reclassify appropriate compact businesses.
- Establish the four approved medium-end businesses.
- Preserve specialist high-end stores.
- Update merchandise distribution.
- Validate material availability.
- Compare progression and profitability.

STAGE D — CITY ARCHITECTURE

- Improve square city block composition.
- Improve alleyways.
- Introduce meaningful alley destinations.
- Improve trench-coat merchant neighbourhood.
- Introduce compact businesses there.
- Build shopping arcade prototypes.
- Improve shop awnings.
- Improve Bowl Movement architecture.
- Improve Bearly Legal architecture.

STAGE E — STREET LIFE

- Crosswalk behaviour.
- Improved civilian accessories.
- NPC eye refinement.
- Umbrella improvements.
- Skateboarding NPC.
- Additional visual diversity.

STAGE F — TRASHINGTON ODDITIES

- Establish reusable encounter system.
- Preserve duck family.
- Implement priority encounters.
- Implement additional encounters progressively.
- Verify multiplayer synchronisation.
- Measure encounter overhead.

STAGE G — WEATHER AND PRESENTATION

- Weather selection.
- Additional settings.
- Environmental sparkle feedback.
- TNN motion refinement.
- Improved statistic readability.
- Showcase movement experiment.
- Additional contextual sounds.

STAGE H — OPTIMISATION AND VALIDATION

- Performance comparisons.
- Automated gameplay tests.
- Extended traffic simulations.
- Extended police simulations.
- Multiplayer regression tests.
- Long-session memory testing.
- Screenshots and recordings.
- Development report.
- Playable preview.

Commit functional stages separately.

Do not sacrifice critical bug fixes to rush
optional environmental content.

==================================================
24. REQUIRED VISUAL EVIDENCE
==================================================

Provide actual game-rendered screenshots or
recordings.

VEHICLES

- Improved windscreen appearance.
- Ordinary vehicle turning.
- Police vehicles parked outside the station.
- Police vehicle departing the station.
- Police navigating around a parked vehicle.
- Traffic using intersections.

CITY

- Existing trench-coat alley improvements.
- Newly accessible businesses.
- Different alleyway types.
- Small courtyard.
- The Gilded Passage.
- The Underpass.
- Improved awning variety.
- Revised Bowl Movement exterior.
- Revised Bearly Legal exterior.

NPCS

- Improved pedestrian faces.
- Different hats.
- Different backpacks.
- Umbrellas.
- Pedestrians crossing.
- Skateboarding pedestrian.
- Improved civilian variety.

RANDOM ENCOUNTERS

- Duck family.
- The Amazing Tape Man.
- Mattress Movers.
- The Suspicious Bush.
- The Balloon Man.
- Other implemented encounters.

GAMEPLAY

- Environmental sparkle effect.
- Shopkeeper confiscation.
- Active police pursuit.
- Weather settings.
- TNN player showcase.
- Player moving during the showcase.

Provide before-and-after comparisons where possible.

Use short recordings for movement-related changes
where supported.

Do not substitute unrelated concept artwork for
implemented features.

==================================================
25. REQUIRED FINAL DEVELOPMENT REPORT
==================================================

Provide Blake with a detailed, understandable report.

Begin with a concise summary appropriate for reading
on his phone.

Include:

1. Which firsthand playtest issues were confirmed.

2. Which issues were fixed.

3. What caused vehicle shaking and stuttering.

4. Why police sometimes failed to pursue players.

5. How police vehicle dispatch now works.

6. How shopkeeper confiscation works.

7. How store tiers and merchandise availability
   have changed.

8. What architectural improvements were made.

9. Which new alleyways and arcades were implemented.

10. Which random encounters were implemented.

11. How frequently encounters appear.

12. How weather and accessibility settings work.

13. How the TNN showcase has changed.

14. Additional independently discovered bugs.

15. A before-and-after performance comparison.

16. Multiplayer testing results.

17. Economy and difficulty comparisons.

18. Remaining known problems.

19. Decisions requiring Blake's confirmation.

20. Recommended next development update.

Provide an honest assessment of whether Box Fort
Banditz remains sustainable at its intended
finished scale.

Consider:

- Additional businesses.
- Four future landmarks.
- Further world events.
- Weather.
- NPC diversity.
- Traffic.
- Four-player multiplayer.
- Additional victory conditions.
- Voice acting.
- Environmental audio.

Explain genuine technical concerns.

Do not hide performance problems.

Do not increase performance budgets merely to
make the results appear successful.

Separate measured results, estimates, simulations
and unverified human gameplay assumptions.

==================================================
26. DELIVERY AND CONTINUITY
==================================================

Preserve all completed work in GitHub through the
established development workflow.

Maintain meaningful working commits.

Provide the existing authorised Cloudflare
playtest deployment where available.

Return:

- Direct playable link for Brave.
- Current branch.
- Latest commit.
- Development report.
- Screenshots.
- Recordings where supported.
- Remaining development checklist.
- Recommended police difficulty.
- Recommended merchandise balance.
- Recommended settings.
- Questions requiring Blake's confirmation.

Do not claim successful preview verification
unless it has actually been verified.

Continue independently through remaining approved
work while the environment permits.

==================================================
27. FINAL CREATIVE DIRECTION
==================================================

Blake wants Trashington to become a city that
players talk about outside the game.

The mother duck and ducklings encounter is a
perfect example.

It does not require a reward.

It does not need a mission.

It does not need a dramatic announcement.

It simply makes the world feel alive and funny.

We want more moments like that.

Imagine somebody cautiously dragging an expensive
grandfather clock down a narrow brick alley.

A police cruiser races past the other end.

Two removalists are struggling to get a mattress
through a doorway.

A pedestrian on a skateboard falls over.

A suspicious bush moves when nobody is looking.

Rain begins falling across the street.

The player ducks underneath a covered shopping
arcade to escape the police.

They emerge onto another street just in time
to witness a homemade cardboard superhero swing
between two buildings and crash into a billboard.

Nobody explains what happened.

That is Box Fort Banditz.

The ordinary gameplay should remain satisfying.

The city should reward curiosity.

The police should create meaningful tension.

Valuable merchandise should feel worth protecting.

Alleyways should invite exploration.

Every neighbourhood should have personality.

Every match should have the potential to produce
a completely different story.

Protect performance.

Preserve the approved visual identity.

Keep the humour physical, unexpected and original.

Begin RB39.8.
```
