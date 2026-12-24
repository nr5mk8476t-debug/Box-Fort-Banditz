# Blake's RB31 economy brief (2026-12-24), as sent

```
BOX FORT BANDITZ
RB31 — THE GREAT TRASHINGTON ECONOMY OVERHAUL

==================================================
1. PROJECT OBJECTIVE
==================================================

Blake has completed further playtesting and considers
the current economy one of the largest remaining
problems with Box Fort Banditz.

The economy currently does not feel intuitive,
rewarding or appropriately balanced.

We need to establish a complete and enjoyable
gameplay economy before continuing with major
landmarks, additional victory pathways and numerous
new businesses.

The primary objective is to make collecting loot,
selling merchandise, scrapping items, purchasing
equipment and upgrading forts feel genuinely
satisfying.

This update should establish the economic foundation
for the entire finished game.

The game should reward:

- Exploration.
- Intelligent merchandise selection.
- Risk-taking.
- Efficient transportation.
- Strategic spending.
- Fort construction.
- Successful robberies.
- Interacting with other players.
- Adapting to changing circumstances.

Players should have meaningful decisions to make
throughout an entire match.

Avoid creating an economy where the most effective
strategy is repeatedly robbing the nearest business.

==================================================
2. PRESERVE EXISTING DEVELOPMENT
==================================================

Before beginning implementation:

- Inspect the latest development branch.
- Identify the latest working release.
- Review all existing RB31 implementation.
- Review the previously completed TAB menu changes.
- Review the new wishlist system.
- Review all existing economy configuration.
- Establish baseline performance measurements.
- Preserve a recoverable working version.

The three supplied interface reference pictures
remain the approved visual direction.

Preserve:

- MY STUFF.
- MY FORT.
- HOW TO WIN.
- Cardboard folder presentation.
- Illustrated merchandise.
- Wishlist tracking.
- Contextual gold stars.
- Automatic banking.
- Existing merchant locations.
- Existing Central Square.
- Existing city architecture.
- Existing multiplayer functionality.
- Existing cartoon art direction.
- Existing optimisation improvements.

Do not unnecessarily rebuild completed systems.

This update focuses on the economy and associated
gameplay systems.

If the room server requires separate work, keep
that work isolated from the economy implementation.

Do not purchase hosting or commit to paid external
services without Blake's approval.

==================================================
3. THE INTENDED GAMEPLAY LOOP
==================================================

The fundamental gameplay loop should be:

1. Leave your cardboard fort.

2. Choose a business to rob.

3. Search for valuable or useful merchandise.

4. Decide what to collect based on money,
   construction requirements and transportation.

5. Escape the shopkeeper, police and rival players.

6. Return merchandise to your fort.

7. Automatically bank eligible merchandise.

8. Decide whether to sell or scrap each item.

9. Purchase useful equipment.

10. Upgrade your cardboard fort.

11. Explore more dangerous and profitable areas.

12. Progress towards your chosen victory condition.

Every part of this loop should provide a satisfying
reason to continue playing.

The player should regularly experience the feeling
of discovering something exciting.

The game should remain accessible to beginners
while rewarding experienced players who understand
the economy.

==================================================
4. INTENDED MATCH PROGRESSION
==================================================

This is a critical balancing requirement.

Blake wants the Wealth victory pathway to require
approximately THREE TO FOUR SUCCESSFUL SCAVENGING
ROUNDS under normal successful gameplay.

An exceptional player may threaten victory earlier.

A competitive, chaotic multiplayer match may last
five or six rounds.

Preserve the opportunity for the game to continue
through all existing rounds.

Do not automatically truncate matches to four rounds.

--------------------------------------------------
ROUND ONE — GETTING ESTABLISHED
--------------------------------------------------

The player should:

- Understand the basic economy.
- Collect common and uncommon merchandise.
- Learn automatic banking.
- Visit the merchants.
- Make their first selling decision.
- Discover scrapping.
- Purchase an introductory piece of equipment.
- Collect basic construction materials.
- Have a realistic opportunity to reach Level 2.

The opening round should feel generous enough
for meaningful progress.

Players should not become rich immediately.

--------------------------------------------------
ROUND TWO — DEVELOPING A STRATEGY
--------------------------------------------------

The player should:

- Begin specialising their fort.
- Reach approximately Fort Level 3.
- Start targeting particular materials.
- Explore medium-tier businesses.
- Improve their equipment.
- Understand the advantages of travelling further.
- Begin making meaningful purchasing decisions.

--------------------------------------------------
ROUND THREE — SERIOUS COMPETITION
--------------------------------------------------

The player should:

- Reach approximately Fort Levels 4–5.
- Begin targeting high-value merchandise.
- Consider dangerous, rewarding robberies.
- Decide whether to continue upgrading or save.
- Become increasingly aware of rival progress.

Exceptional players may achieve victory during
this round.

Ordinary successful players should be approaching
the final stages of their strategy.

--------------------------------------------------
ROUND FOUR — PRIMARY VICTORY WINDOW
--------------------------------------------------

Players who have made consistently good decisions
should have a realistic opportunity to win.

Competition should become intense.

Rival players should recognise who is approaching
victory.

Taking risks should become increasingly worthwhile.

--------------------------------------------------
ROUNDS FIVE AND SIX — DESPERATION AND CHAOS
--------------------------------------------------

These rounds should accommodate:

- Close matches.
- Beginners.
- Particularly chaotic multiplayer matches.
- Players recovering from setbacks.
- Rival interference.
- Last-minute robberies.
- Final victory attempts.

Preserve a meaningful fallback ending.

Review whether the existing round durations remain
compatible with the intended overall match length
of approximately 30 minutes.

Report any disagreement between match length and
the three-to-four-round progression target.

Do not silently change the entire match structure.

==================================================
5. COMPLETE ECONOMY AUDIT
==================================================

Investigate the current implementation of:

- Merchandise prices.
- Merchandise rarity.
- Merchandise quantities.
- Merchandise restocking.
- Shop profitability.
- Resource availability.
- Scrapping yields.
- Equipment prices.
- Equipment benefits.
- Pocket capacity.
- Heavy merchandise transportation.
- Trolley transportation.
- Forklift transportation.
- Fort construction costs.
- Fort material requirements.
- Fort bonuses.
- Banking duration.
- Travel times.
- Shopkeeper difficulty.
- Police interference.
- Jail time.
- Merchandise loss.
- Multiplayer competition.
- Victory requirements.
- Final net-worth calculations.

Identify any mechanics that unintentionally
inflate the economy.

Identify any mechanics that make progression
unnecessarily slow.

Establish a centralised, data-driven balancing
configuration.

Avoid scattering economic values across numerous
unrelated files.

Make future adjustments straightforward.

==================================================
6. CORRECT THE EXISTING ECONOMY SIMULATOR
==================================================

Review the existing economy simulation tool,
including wealth-lab.ts or its current equivalent.

Previous investigation identified potential
inaccuracies requiring attention.

--------------------------------------------------
A. SIMULATED ROBBERY
--------------------------------------------------

The simulated robbery strategy appeared capable
of receiving stolen items directly into its bank
with an extremely small time penalty.

This may artificially exaggerate the effectiveness
of robbing other players.

Account for:

- Finding an opponent.
- Travelling towards the opponent.
- Attempting an interception.
- Failed interceptions.
- Combat.
- Losing the fight.
- Recovering merchandise.
- Available carrying capacity.
- Escaping.
- Returning home.
- Banking.
- Potential police interference.

Do not weaken actual multiplayer stealing based
on inaccurate simulated behaviour.

--------------------------------------------------
B. TRANSACTIONS AFTER MATCH DEADLINES
--------------------------------------------------

Investigate whether previously simulated players
can finish selling, banking or upgrading after
the applicable match deadline.

Previously observed logic appeared capable of
allowing late transactions to influence fallback
net-worth results.

Correct any discrepancies.

The simulator must follow the same transaction
and timing rules as the live game.

--------------------------------------------------
C. OUTDATED PRICE FILTERS
--------------------------------------------------

Previous economic adjustments multiplied ordinary
merchandise values considerably.

Some simulated strategies appeared to retain
older fixed price thresholds.

Review all hardcoded price filters.

Ensure expensive-item strategies actually target
valuable merchandise under the new economy.

--------------------------------------------------
D. REALISTIC PLAYER STRATEGIES
--------------------------------------------------

Simulate a variety of strategies.

- Immediate fort upgrading.
- Gradual fort upgrading.
- Equipment-first progression.
- Selling everything.
- Prioritising construction materials.
- Targeting expensive merchandise.
- Targeting distant shops.
- Robbing other players.
- Using transportation equipment.
- Recovering from poor opening rounds.
- New players making inefficient decisions.
- Experienced players making informed decisions.

Include actual travel distances.

Include actual available merchandise.

Include limited stock and competition between
players.

Include the risk of losing merchandise.

Include differences between fort starting positions.

Use deterministic seeds for comparable testing.

Clearly document any invented assumptions.

Never present simulated gameplay as real human
playtesting.

==================================================
7. RESTRUCTURE MERCHANDISE VALUES
==================================================

Blake would like a more understandable and rewarding
economy.

Currently, ordinary merchandise can feel excessively
valuable and diminish the excitement of discovering
rare items.

Use the following values as initial balancing
candidates.

COMMON
$10–$35

UNCOMMON
$40–$90

RARE
$100–$225

EPIC
$250–$500

LEGENDARY
$650–$1,200

These are starting ranges for investigation.

They may be adjusted following economic testing.

Do not simply divide all current prices by the
same number.

Assign merchandise prices based on:

- Rarity.
- Physical size.
- Transportation difficulty.
- Security.
- Shop accessibility.
- Travel distance.
- Scarcity.
- Scrapping usefulness.
- Risk.
- Opportunity cost.

An ordinary screwdriver should feel ordinary.

An expensive professional tool should feel like
a worthwhile discovery.

A legendary object should feel genuinely exciting.

Avoid extreme inflation where every item appears
to be worth hundreds of dollars.

==================================================
8. LOW, MEDIUM AND HIGH-END DISTRICTS
==================================================

This is one of the most important changes.

The economic identity of each district needs to
become considerably more distinct.

There must be a strong reason to travel further
away from Central Square.

Create dedicated merchandise tables for:

- LOW-END BUSINESSES.
- MEDIUM-END BUSINESSES.
- HIGH-END BUSINESSES.
- SPECIAL LANDMARKS.

Assign each business an appropriate economic tier.

Use reusable data-driven merchandise tables.

--------------------------------------------------
PROPOSED LOW-END DISTRIBUTION
--------------------------------------------------

Common       68%
Uncommon     28%
Rare         3.8%
Epic         0.2%
Legendary    0%

Low-end shops should provide reliable ordinary
merchandise and basic construction materials.

Most visits should reveal:

- Plenty of common merchandise.
- Plenty of uncommon merchandise.
- Occasional rare merchandise.
- Extremely occasional epic discoveries.

A low-end business should normally contain
no epic merchandise.

Maximum one epic item per restock, subject to an
additional appropriately calibrated shop-level
allocation chance.

Do not allow ordinary legendary merchandise
to spawn in low-end businesses.

--------------------------------------------------
PROPOSED MEDIUM-END DISTRIBUTION
--------------------------------------------------

Common       35%
Uncommon     43%
Rare         19%
Epic         2.8%
Legendary    0.2%

Medium-end businesses should provide:

- Improved average selling values.
- Reliable uncommon merchandise.
- Consistent rare discoveries.
- Occasional epic merchandise.
- Extremely unusual legendary discoveries.
- More specialised materials.
- Increased difficulty and danger.

--------------------------------------------------
PROPOSED HIGH-END DISTRIBUTION
--------------------------------------------------

Common       10%
Uncommon     30%
Rare         45%
Epic         13%
Legendary    2%

High-end businesses should provide:

- Considerably greater potential earnings.
- Consistent rare merchandise.
- Meaningful epic discoveries.
- Exciting legendary opportunities.
- Valuable specialist materials.
- More difficult security.
- Longer escape routes.
- Greater consequences for failure.

--------------------------------------------------
SPECIAL LANDMARKS
--------------------------------------------------

Prepare the economic architecture for:

- Unique legendary merchandise.
- Victory pathway components.
- Special collectible items.
- Unique robbery rewards.
- High-risk gameplay opportunities.

Do not implement complete landmark systems during
this update.

--------------------------------------------------
IMPORTANT STOCK GENERATION RULE
--------------------------------------------------

Do not blindly roll these percentages independently
across hundreds of merchandise objects.

A large warehouse could otherwise generate far
too many premium discoveries.

Use appropriate:

- Per-store rarity limits.
- Shop-level allocation rolls.
- Merchandise value budgets.
- Available item pools.
- Restocking restrictions.
- Limits on exceptionally valuable objects.

Calculate the probability that a complete business
contains at least one rare, epic or legendary item.

Report these probabilities alongside individual
merchandise distribution.

An epic discovery in a low-end store should feel
like a genuine surprise.

==================================================
9. MERCHANDISE PHYSICAL CLASSIFICATION
==================================================

Blake wants considerably more merchandise to fit
inside pockets.

Ordinary shopping trips should feel fast,
responsive and enjoyable.

Dragging should be reserved primarily for valuable
or unusually large merchandise.

Use the following catalogue-wide targets as an
initial guide.

COMMON

98% pocketable.
2% requiring dragging.

UNCOMMON

90% pocketable.
10% requiring dragging.

RARE

60% pocketable.
40% requiring dragging.

EPIC

20% pocketable.
80% requiring dragging.

LEGENDARY

10% pocketable.
90% requiring dragging.

These percentages describe the overall merchandise
catalogue.

Do not randomly change the physical behaviour of
identical merchandise every match.

Each item definition should have a consistent
transportation classification.

Consider both the overall catalogue and the actual
frequency with which players encounter these items.

Most merchandise encountered during ordinary
low-end scavenging should comfortably fit inside
pockets.

A valuable pocket-sized epic object should be an
especially exciting discovery.

==================================================
10. POCKETING EXAMPLES
==================================================

RIVET HARDWARE

COMMON — POCKET

- Screws.
- Bolts.
- Paintbrushes.
- Measuring tape.
- Duct tape.
- Sandpaper.
- Screwdrivers.
- Electrical tape.
- Small fittings.
- Nails.

UNCOMMON — POCKET

- Hammer.
- Power drill.
- Socket set.
- Battery pack.
- Adjustable wrench.
- Small grinder.
- Spirit level.
- Pliers.
- Work light.

RARE — POCKET

- Premium nail gun.
- Laser level.
- Professional impact driver.
- Expensive drill kit.
- Specialist measuring equipment.

RARE — DRAG

- Circular saw in an oversized case.
- Portable air compressor.
- Large toolbox.

EPIC — DRAG

- Industrial welder.
- Expensive generator.
- Specialised machinery.
- Large professional tool chest.

EPIC — POCKET

- Golden measuring tape.
- Limited-edition specialist tool.

Not every example must appear inside Rivet Hardware.

Ensure the actual store tier and premium stock
restrictions continue to apply.

The exaggerated cartoon universe allows slightly
ridiculous objects to fit into pockets.

Preserve believable and consistent gameplay rules.

==================================================
11. IMPROVE HEAVY MERCHANDISE
==================================================

Dragging an object must justify the additional
effort, danger and lost time.

Compare the potential earnings from:

- Filling ordinary pockets.
- Dragging a single heavy object.
- Using an upgraded backpack.
- Using a trolley.
- Using a forklift.
- Using relevant carrying equipment.

Calculate approximate earnings per minute.

If four common pocket objects are consistently
more profitable and safer than dragging a valuable
machine, investigate the balance.

Players should have a genuine reason to use
transportation equipment.

Preserve:

- Movement slowdown.
- Stamina consumption.
- Weight.
- Physical momentum.
- Emergency release.
- Multiplayer synchronisation.
- Existing equipment benefits.

Improve:

- Object wobble.
- Turning.
- Corner navigation.
- Ground interaction.
- Obstacle handling.
- Visual feedback.
- Recovery from awkward positions.

Do not make heavy merchandise continuously snag
on doorways or furniture.

Use slapstick physical comedy where appropriate.

Examples:

- A generator rattling behind a player.
- An oversized plush toy bouncing.
- Furniture swinging around corners.
- A loose bowling ball rolling away.
- A bandit struggling to pull something enormous.

Avoid uncontrolled physics behaviour that makes
the game frustrating or expensive to simulate.

==================================================
12. MERCHANDISE VARIETY
==================================================

Increase the variety of merchandise available
throughout existing businesses.

Blake wants the stores to feel stocked with many
different interesting objects.

A larger merchandise catalogue does not require
a larger number of simultaneously rendered objects.

Use rotating stock.

Rivet Hardware should eventually support approximately
60–80 distinct merchandise types where practical.

Expand progressively and reuse existing components.

--------------------------------------------------
RIVET HARDWARE
--------------------------------------------------

HAND TOOLS

- Hammers.
- Chisels.
- Pliers.
- Screwdrivers.
- Spanners.
- Hand saws.
- Measuring tapes.
- Clamps.
- Spirit levels.
- Utility tools.

POWER TOOLS

- Drills.
- Impact drivers.
- Circular saws.
- Grinders.
- Sanders.
- Jigsaws.
- Nail guns.
- Batteries.
- Chargers.
- Heat guns.

PAINTING

- Paint tins.
- Brushes.
- Rollers.
- Trays.
- Drop sheets.
- Masking tape.
- Paint scrapers.

FASTENERS

- Screws.
- Nails.
- Bolts.
- Brackets.
- Hinges.
- Chains.
- Padlocks.
- Door handles.

ELECTRICAL

- Extension leads.
- Work lights.
- Power boards.
- Light bulbs.
- Electrical cable.

PLUMBING

- Taps.
- Shower heads.
- Pipes.
- Pipe fittings.
- Plungers.

SAFETY

- Hard hats.
- Gloves.
- Earmuffs.
- Safety glasses.
- Reflective vests.

GARDENING

- Hoses.
- Sprinklers.
- Hedge clippers.
- Gardening tools.

MACHINERY

- Pressure washers.
- Tool cabinets.
- Generators.
- Air compressors.
- Welders.

--------------------------------------------------
BASS & DISORDER
--------------------------------------------------

Expand the existing music shop catalogue.

Examples:

- Guitar picks.
- Guitar strings.
- Drumsticks.
- Headphones.
- Microphones.
- Vinyl records.
- Portable music players.
- Guitar pedals.
- Speakers.
- Amplifiers.
- Electric guitars.
- Acoustic guitars.
- Keyboards.
- Drum equipment.
- Collectible instruments.

Preserve the cluttered early-2000s music shop
appearance.

--------------------------------------------------
BOWL MOVEMENT
--------------------------------------------------

Examples:

- Bowling gloves.
- Bowling shoes.
- Bowling balls.
- Bowling pins.
- Bowling bags.
- Trophies.
- Cleaning supplies.
- Arcade prizes.
- Championship merchandise.
- Novelty objects.

--------------------------------------------------
BEARLY LEGAL
--------------------------------------------------

Where supported by the existing implementation:

- Small teddy bears.
- Collectible plush toys.
- Action figures.
- Dolls.
- Toy cars.
- Remote-control toys.
- Building sets.
- Board games.
- Oversized plush toys.
- Rare collector figures.
- Ridiculous novelty toys.

Preserve the approved toy warehouse identity.

Do not expand into unfinished store construction
without identifying the dependency.

==================================================
13. ITEM DEFINITIONS
==================================================

Every interactable merchandise definition should
support appropriate data for:

- Unique identifier.
- Display name.
- Store category.
- Economic tier.
- Department.
- Rarity.
- Base selling value.
- Scrapping yield.
- Transportation classification.
- Weight.
- Physical dimensions.
- Inventory portrait.
- Description.
- Relevant special behaviour.
- Spawn restrictions.
- Restocking rules.

Use shared definitions.

Avoid duplicating merchandise data across inventory,
merchant, world and multiplayer systems.

All associated interfaces should read from the same
authoritative definitions.

Ensure that changing a merchandise value updates
every relevant interface.

==================================================
14. MATERIALS AND SCRAPPING
==================================================

Maintain all six approved raw materials.

WOOD
METAL
ELECTRONICS
RUBBER
FABRIC
LUXURY SCRAP

Each material should have meaningful applications.

Each shop should have recognisable resource
specialisation.

RIVET HARDWARE

Primary resources:

- Wood.
- Metal.

Secondary resources:

- Electronics.
- Rubber.
- Fabric where appropriate.

BASS & DISORDER

Primary resources:

- Electronics.
- Specialist instrument components.

Secondary resources:

- Metal.
- Wood.
- Rubber.
- Fabric.

BOWL MOVEMENT

Primary resources:

- Rubber.
- Relevant sporting materials.

Secondary resources:

- Fabric.
- Wood.
- Metal.

BEARLY LEGAL

Primary resources:

- Fabric.
- Electronics.

Secondary resources:

- Rubber.
- Wood.
- Suitable specialist materials.

Avoid making every item provide every resource.

Players should gradually learn which businesses
to visit for particular construction requirements.

--------------------------------------------------
SELLING VS SCRAPPING
--------------------------------------------------

Selling and scrapping must remain mutually exclusive
decisions for an individual item.

Selling provides money.

Scrapping provides materials.

The player should regularly face meaningful decisions.

Example:

A Power Drill is worth $65.

It provides:

3 Metal.
2 Electronics.

The player needs 2 Metal to finish their next fort.

Do they sell the drill for money or scrap it to
complete construction?

Support this decision through the existing wishlist
and merchandise inspection interface.

Avoid creating merchandise that is obviously
incorrect to sell or obviously incorrect to scrap
in almost every situation.

Investigate the opportunity cost associated with
different resource yields.

==================================================
15. MERCHANDISE RESTOCKING
==================================================

Improve replayability through rotating merchandise.

Players should encounter different useful objects
when revisiting the same business in future rounds.

Maintain logical shelf departments.

Do not place completely unrelated objects in
inappropriate sections.

Prevent:

- Duplicate overlapping merchandise.
- Multiple objects occupying identical positions.
- Immediate replacement of stolen merchandise.
- Merchandise respawning inside players.
- Repeated premium merchandise in identical locations.
- Infinite farming of valuable merchandise.
- Restocking items already owned by a player.

Use host-authoritative deterministic stock generation.

All connected players must see the same merchandise.

Reuse existing shelf locations and visual components.

Avoid rebuilding complete shop interiors when
only merchandise needs to change.

==================================================
16. FORT CONSTRUCTION ECONOMY
==================================================

Use the following introductory balancing candidates.

LEVEL 1
THE SHOEBOX

Cost: Free.

LEVEL 2
CARDBOARD COTTAGE

Proposed cost: $75.

LEVEL 3
PENNY PINCHER'S PALACE

Proposed cost: $200.

LEVEL 4
CASHFLOW CASTLE

Proposed cost: $400.

LEVEL 5
MILLIONAIRE'S MANSION

Proposed cost: $700.

LEVEL 6
THE CARDBOARD TYCOON

Proposed cost: $1,000.

Total proposed cash investment through Level 5:

$1,375.

Total proposed cash investment through Level 6:

$2,375.

Construction materials remain necessary.

Review and rebalance the material requirements
alongside these proposed costs.

Entry-level upgrades should use readily available
materials.

Later upgrades should encourage exploration of
additional businesses.

Avoid requiring exceptionally rare resources for
introductory progression.

Ensure material requirements are compatible with
the actual businesses currently available.

Never require a resource that players cannot
reasonably obtain.

==================================================
17. FORT UPGRADE BENEFITS
==================================================

Each upgrade should provide a meaningful improvement
to the player's experience.

The existing percentage-based selling bonuses
are a useful foundation.

However, investigate additional functional benefits.

Proposed progression:

LEVEL 1

- Basic banking.
- Basic storage.

LEVEL 2

- Improved storage.
- Two protected storage slots where supported.

LEVEL 3

- 5% total selling bonus.
- Wealth specialisation.
- Functioning safe where supported.

LEVEL 4

- 10% total selling bonus.
- Investigate a meaningful convenience benefit.

LEVEL 5

- 15% total selling bonus.
- Wealth victory eligibility.
- Recognisable millionaire appearance.

LEVEL 6

- 20% total selling bonus.
- Additional premium merchandise benefit.
- Investigate private selling facilities.
- Maximum Wealth specialisation.

Selling bonuses should represent the total active
level bonus unless specifically designed otherwise.

Avoid accidentally stacking every previous bonus.

Review each proposed additional ability against
existing implemented systems.

Do not duplicate functionality.

--------------------------------------------------
LEVEL 6 BALANCE PROBLEM
--------------------------------------------------

The highest upgrade must provide a genuine reason
for purchase.

Previously, an upgrade from 15% to 20% selling
bonus provided only five additional percentage
points.

A $1,000 upgrade would require $20,000 of ordinary
subsequent sales to recover its price through that
increment alone.

That remains difficult to justify within an economy
with a $5,000 example victory threshold.

Calculate the actual expected return.

Account for:

- Remaining match time.
- Additional earnings.
- Premium item bonuses.
- Convenience.
- Transportation time saved.
- Security.
- Final net worth.
- Opportunity cost of spending cash.

Investigate a private selling counter inside
the maximum-level fort.

Possible character:

A ridiculous cardboard accountant wearing a fake
moustache, sitting behind a miniature desk with
an oversized calculator.

This would allow Level 6 players to sell directly
from their fort.

Evaluate the idea and report whether it provides
a meaningful balanced incentive.

Avoid introducing unnecessary new systems if a
simpler solution produces better gameplay.

==================================================
18. EQUIPMENT AND CONSUMABLE ECONOMY
==================================================

Rebalance all existing equipment against the new
merchandise prices.

Include:

- Backpacks.
- Carrying upgrades.
- Movement equipment.
- Padded loot sling.
- Existing wearable equipment.
- Trolleys where applicable.
- Consumable tricks.
- Banana peels.
- Other current merchant products.

Base prices on the number of successful scavenging
trips required to obtain each upgrade.

Suggested economic roles:

INTRODUCTORY EQUIPMENT

Affordable during the opening round.

MID-TIER EQUIPMENT

Requires deliberate investment and provides
a noticeable advantage.

PREMIUM EQUIPMENT

Requires significant investment and supports
a specialised strategy.

CONSUMABLE TRICKS

Affordable enough to encourage entertaining
multiplayer interactions.

Do not make consumable prices so expensive that
nobody uses the funny gameplay mechanics.

Avoid creating equipment that is essential to
remaining competitive but unaffordable to beginners.

Simulate the expected return from equipment purchases.

Compare equipment-first and construction-first
strategies.

==================================================
19. FILTHY RICH VICTORY CONDITION
==================================================

Preserve Filthy Rich as the currently playable
specialised victory pathway.

Initially maintain the minimum requirement of
Fort Level 5.

Simulate the following spendable cash thresholds:

$4,000.
$5,000.
$6,000.

Also test alternative values supported by the
resulting evidence.

Use the existing threshold as a comparison baseline.

The objective is to determine which configuration
best supports three to four successful scavenging
rounds.

Do not assume $5,000 is automatically correct.

The player must simultaneously satisfy:

- Required fort level.
- Required spendable cash.

Do not include:

- Unsold merchandise.
- Materials.
- Equipment.
- Fort valuation.

These may contribute to the fallback net worth,
but they do not satisfy immediate cash victory.

The host must authoritatively determine victory.

Verify:

- Correct timing.
- Correct simultaneous qualification.
- Correct winner.
- Correct cash.
- Correct fort level.
- Correct results.
- Correct rematch reset.

Ensure exact qualifying ties do not unfairly
favour a particular player slot.

Investigate the existing Golden Duck mechanism
for genuinely tied qualifying players.

==================================================
20. FALLBACK VICTORY AND NET WORTH
==================================================

Review the existing end-of-match calculation.

The previous system reportedly included:

- Cash.
- Banked merchandise.
- Materials.
- A percentage of equipment value.
- Fort investment multiplied by 1.5.

Reevaluate whether these weightings remain appropriate
under the new economy.

Investigate potential exploits involving:

- Deliberately avoiding upgrades.
- Purchasing unnecessary upgrades immediately
  before the final deadline.
- Converting money into artificially inflated
  fort valuation.
- Exploiting material values.
- Purchasing equipment solely to manipulate score.
- Repeated buying and selling.
- Stockpiling merchandise without engaging with
  the intended gameplay loop.

Ensure the fallback calculation is understandable.

Players should understand why someone won.

Display immediate cash victory and end-of-match
net worth as distinct concepts.

Preserve the Golden Duck sudden-death system where
appropriate.

==================================================
21. SHOP PROFITABILITY
==================================================

The previous economy report indicated that Rivet
Hardware represented approximately 43% of simulated
income.

Investigate this result before introducing additional
businesses.

Calculate for every implemented business:

- Average merchandise value.
- Average available stock value.
- Average number of pocketable objects.
- Average number of heavy objects.
- Resource availability.
- Distance from individual forts.
- Expected travel time.
- Average successful trip value.
- Average risk-adjusted earnings per minute.
- Expected merchandise losses.
- Relative strategic usefulness.

Do not require every business to generate identical
earnings.

Different shops may specialise in different goals.

However, no single business should be the universally
superior choice for almost every player.

A nearby hardware store should be convenient.

A distant premium business should reward the
additional travel and danger.

==================================================
22. FUTURE MARKET EVENT COMPATIBILITY
==================================================

Prepare the economic configuration so that future
temporary market events can be introduced cleanly.

Examples:

- Musical instruments worth 40% more.
- Temporary rubber shortage.
- Increased demand for plush toys.
- Construction boom.
- Premium electronics buyer.
- Temporary police crackdown.

Do not implement the complete event system during
this economy update.

Avoid architecture that would make these future
features difficult to introduce.

Support centralised economic modifiers where practical.

Ensure any future price modifier can be reflected
consistently in inventory, merchandise cards,
merchant previews and actual host payouts.

==================================================
23. AUTOMATIC BANKING
==================================================

Preserve the approved automatic banking design.

Normal duration:

10 continuous seconds.

Eligible merchandise should include:

- Pocket merchandise.
- Held merchandise.
- Dragged merchandise.
- Eligible deposited loose merchandise inside
  the player's own fort.

Players should not need to manually transfer
ordinary merchandise into storage.

A deposited eligible object remaining inside a fort
should continue banking even when the player leaves.

An object removed from eligibility should stop
banking appropriately.

Preserve independent banking progress for merchandise
arriving at different times.

Ensure no duplication occurs.

The economy simulator must account for the actual
banking system and its time cost.

==================================================
24. INTEGRATION WITH THE THREE TAB MENU
==================================================

Use the three supplied Design A reference pictures
as the approved visual direction.

MY STUFF

Ensure:

- Correct pocket classifications.
- Correct selling values.
- Correct merchandise rarity.
- Correct scrapping outcomes.
- Correct equipment effects.
- Correct carried value.
- Correct banked value.
- Correct wishlist relevance.

MY FORT

Ensure:

- Correct upgrade prices.
- Correct resource requirements.
- Correct missing materials.
- Correct completed requirements.
- Correct upgrade benefits.
- Correct construction availability.
- Correct tracking behaviour.

HOW TO WIN

Ensure:

- Correct active cash threshold.
- Correct minimum fort level.
- Accurate progress indicators.
- Correct remaining amount.
- Correct fallback explanation.
- Correct instant victory eligibility.

Never hardcode the illustrative $5,000 victory
threshold shown in the reference picture unless
that becomes the actual selected balanced value.

All three menu screens must use the same underlying
economic definitions as live gameplay.

==================================================
25. WISHLIST AND MERCHANDISE DECISIONS
==================================================

Ensure the gold wishlist star works correctly
with the revised merchandise catalogue.

The player should be able to:

- Track Penny Pincher's Palace.
- Discover exactly which materials are missing.
- Enter an appropriate business.
- Identify relevant merchandise.
- Choose whether to sell or scrap it.
- Complete their resource requirements.
- Locate Dodgy Dave.
- Construct their next upgrade.

Distinguish actual owned materials from potential
scrapping materials.

Do not mark potential materials as already owned.

Prevent the wishlist from incorrectly identifying
an item after its resource yield changes.

Avoid excessive gold stars covering an entire store.

The objective is useful information with minimal
visual clutter.

==================================================
26. SLAPSTICK AND FUN
==================================================

The economy must support the ridiculous personality
of Box Fort Banditz.

Avoid designing a system that encourages players
to spend the entire match calculating percentages.

Players should want to:

- Steal something enormous.
- Escape using a forklift.
- Intercept another player.
- Drop a banana peel.
- Steal somebody's valuable merchandise.
- Risk a dangerous shop.
- Discover a ridiculously expensive collectible.
- Attempt a desperate last-minute robbery.
- Build an unnecessarily extravagant cardboard fort.

Consumables and physical entertainment should
remain financially accessible.

The most efficient economic strategy should not
completely discourage interacting with friends.

Preserve the humour, physical comedy and unpredictable
multiplayer moments.

==================================================
27. OPTIMISATION REQUIREMENTS
==================================================

Blake intends to continue expanding Box Fort Banditz.

The intended finished game includes numerous shops,
four major landmarks, additional merchants,
additional merchandise, dynamic events and four
different victory pathways.

Performance remains a permanent priority.

Blake's reference computer:

Intel Core i7-14700F
NVIDIA RTX 5070 Ti
Windows
Brave browser

The game must also remain accessible to friends
using considerably weaker computers.

Preserve the existing performance budgets as
provisional engineering targets.

- 250 visible draw calls.
- 700,000 visible triangles.
- 400 MB sampled JavaScript memory.
- 512 MB estimated graphics memory.

A larger item catalogue must not result in every
possible merchandise object being built and
rendered simultaneously.

Use appropriate:

- Shared geometry.
- Shared materials.
- Instanced merchandise.
- Texture atlases.
- Cached item portraits.
- Reusable components.
- Object pooling.
- Efficient restocking.
- Interior visibility management.
- Sleeping inactive physics objects.
- Event-driven inventory updates.

Avoid:

- Expensive per-frame merchandise searches.
- Rebuilding entire stores during restocking.
- Recalculating the entire economy every frame.
- Repeated geometry creation.
- Unnecessary multiplayer messages.
- Persistent memory growth.
- New frame stutters.

Preserve the existing F8 stutter reporting system.

Measure performance before and after this update
using comparable test scenarios.

Investigate loading, restocking, banking, merchant
transactions and construction spikes.

Do not use software-rendering benchmarks as proof
of real gaming computer performance.

Disclose any concerns about long-term expansion.

==================================================
28. MULTIPLAYER AUTHORITY
==================================================

The host must remain authoritative over:

- Merchandise generation.
- Merchandise rarity.
- Merchandise prices.
- Ownership.
- Item pickup.
- Pocket capacity.
- Dragging.
- Banking.
- Selling.
- Scrapping.
- Equipment purchases.
- Construction.
- Cash balances.
- Material quantities.
- Victory.
- Final results.

Prevent duplication and double transactions.

Test simultaneous attempts to collect merchandise.

Test multiple players selling and scrapping.

Test competing purchases of upgrades.

Test transaction timing near phase changes.

Test interrupted connections.

Test rematches.

Ensure local interfaces cannot award money or
materials without host validation.

Preserve compatibility with existing browser
multiplayer.

==================================================
29. REQUIRED ECONOMY SIMULATIONS
==================================================

Once the initial economy has been implemented,
run substantial comparative simulations.

Where practical, use at least 1,000 simulated
matches per important configuration.

Test:

- Solo beginners.
- Solo average players.
- Solo experienced players.
- Two beginners.
- Two average players.
- Two experienced players.
- Four beginners.
- Four average players.
- Four experienced players.
- Mixed-skill four-player groups.

Compare different victory thresholds.

Compare different shop distributions.

Compare different equipment prices.

Compare different fort construction costs.

Compare different player strategies.

Return understandable tables showing:

- Average income per trip.
- Average income per round.
- Average number of successful trips.
- Average merchandise lost.
- Average money spent on equipment.
- Average money spent on construction.
- Average resource collection.
- Typical round reaching Level 2.
- Typical round reaching Level 3.
- Typical round reaching Level 4.
- Typical round reaching Level 5.
- Typical round reaching Level 6.
- Typical winning round.
- Median match duration.
- Percentage achieving Filthy Rich.
- Percentage reaching the time limit.
- Shop profitability.
- Relative success of different strategies.
- Recovery after poor opening rounds.

Report the distribution of outcomes.

Do not rely exclusively on average values.

Compare the previous economy with the proposed
economy using the same corrected simulation rules.

Clearly identify any assumptions that remain
unverified by human playtesting.

==================================================
30. TARGET BALANCING OUTCOMES
==================================================

Use the following as provisional design objectives.

They are targets to investigate rather than numbers
that should be artificially forced.

- First meaningful purchase during Round 1.
- Level 2 reasonably achievable during Round 1.
- Wealth specialisation during Round 2.
- Meaningful medium-tier exploration during Round 2.
- Level 4–5 progression during Round 3.
- Exceptional players threatening victory in Round 3.
- Successful ordinary players capable of winning
  around Round 4.
- Chaotic matches extending into Rounds 5–6.
- Meaningful recovery potential after a poor start.
- No universally dominant shop.
- No universally dominant purchasing strategy.
- A meaningful reason to purchase Level 6.
- Rare merchandise feeling valuable.
- Epic merchandise feeling exciting.
- Legendary merchandise feeling extraordinary.

Investigate whether approximately 70–85% of
reasonably experienced four-player matches can
finish through the intended Wealth objective.

Do not manipulate simulation assumptions solely
to achieve this percentage.

Actual player enjoyment and human playtesting
take priority over artificial numerical targets.

==================================================
31. REQUIRED ACCEPTANCE TESTS
==================================================

TEST 1

Start a fresh match.

Rob a low-end business.

Confirm most merchandise is common, uncommon
and pocketable.

TEST 2

Inspect merchandise across numerous restocks.

Confirm low-end epic merchandise is exceptionally
uncommon.

Confirm ordinary legendary merchandise does not
appear in low-end businesses.

TEST 3

Visit medium and high-tier businesses where
implemented.

Confirm their expected rewards justify travelling
further.

TEST 4

Collect multiple pocket items.

Confirm inventory quantities, values and capacity
remain accurate.

TEST 5

Transport a heavy valuable object.

Confirm it behaves correctly and provides a
meaningful potential reward.

TEST 6

Automatically bank merchandise.

Confirm no duplicate merchandise and correct
banked value.

TEST 7

Sell merchandise to Penny.

Confirm the displayed value matches the actual
received cash.

TEST 8

Scrap merchandise with Steve.

Confirm the exact displayed materials are awarded.

Confirm merchandise cannot also be sold.

TEST 9

Purchase equipment.

Confirm cash deductions, gameplay benefits and
inventory information agree.

TEST 10

Track a fort upgrade.

Collect and scrap relevant merchandise.

Confirm remaining requirements update correctly.

TEST 11

Construct every fort level through legitimate
gameplay or clearly identified test fixtures.

Confirm prices, materials and benefits.

TEST 12

Reach the cash threshold without the required
fort level.

Confirm immediate victory does not occur.

TEST 13

Reach the required fort level without sufficient
cash.

Confirm immediate victory does not occur.

TEST 14

Reach both victory requirements.

Confirm the host awards the correct winner.

TEST 15

Reach the final match deadline.

Confirm fallback net worth is calculated correctly.

TEST 16

Perform repeated rematches.

Confirm no retained money, materials, inventory,
fort progression or inappropriate tracking.

TEST 17

Perform multiplayer transactions under latency.

Confirm economic consistency between players.

TEST 18

Compare performance against the previous build.

Investigate any new stuttering or memory growth.

==================================================
32. DEVELOPMENT AND RELEASE ORDER
==================================================

Complete the economy overhaul in manageable
development stages.

STAGE ONE

- Existing economy audit.
- Baseline measurements.
- Correct simulation inaccuracies.
- Identify outstanding gameplay defects.

STAGE TWO

- Centralised economy configuration.
- Merchandise pricing.
- Shop tiers.
- Rarity distributions.
- Premium stock restrictions.

STAGE THREE

- Pocketing classifications.
- Heavy merchandise balancing.
- Equipment prices.
- Material yields.
- Construction costs.

STAGE FOUR

- Wealth victory balancing.
- Fallback valuation.
- Level 6 viability.
- Full comparative simulations.

STAGE FIVE

- Merchandise variety.
- Stock rotation.
- Store specialisation.
- Wishlist integration.

STAGE SIX

- Automated testing.
- Multiplayer testing.
- Performance comparisons.
- Human playtest release.
- Final economy recommendations.

Keep the project playable throughout development.

Preserve completed work through version control.

==================================================
33. GITHUB AND CLOUDFLARE
==================================================

After each completed playable release stage:

- Commit the verified work.
- Push the appropriate development branch.
- Preserve the existing stable version.
- Publish a Cloudflare playtest preview using the
  existing authorised deployment workflow.
- Verify the deployed release.
- Provide Blake with a direct clickable game link
  suitable for opening in Brave.
- Explain exactly what Blake should playtest.

Do not claim deployment success without verification.

Do not merge into the stable main branch without
the appropriate existing authorisation.

==================================================
34. REQUIRED FINAL REPORT
==================================================

Provide Blake with a detailed but easy-to-understand
report.

Explain:

1. What was wrong with the previous economy.

2. What has been changed.

3. How much money ordinary merchandise is now worth.

4. How much money rare merchandise is now worth.

5. How low, medium and high-end shops differ.

6. How pocketing and dragging now work.

7. How much every fort upgrade costs.

8. Which materials every fort upgrade requires.

9. What each fort upgrade provides.

10. How much equipment costs.

11. The selected Filthy Rich victory threshold.

12. Why that threshold was selected.

13. How many rounds an average player is expected
    to require.

14. Whether Level 6 is economically worthwhile.

15. Which businesses are most profitable.

16. Whether any strategy is excessively powerful.

17. Whether the player can recover from a bad start.

18. What was actually tested.

19. What remains uncertain.

20. What Blake and his friends should playtest.

21. Whether performance has improved or declined.

22. Any risks associated with future expansion.

23. GitHub branch and latest commit.

24. Verified Cloudflare playtest link.

25. Your honest recommendation for the next update.

Use plain English.

Include comparison tables where useful.

Do not provide unsupported reassurance.

If the economy remains problematic, explain exactly
where and why.

If additional human playtesting is necessary,
provide specific things to investigate.

==================================================
35. FINAL QUALITY STANDARD
==================================================

The economy should be simple to understand and
interesting to master.

A new player should feel rewarded for completing
their first successful robbery.

An experienced player should benefit from understanding
where valuable merchandise is located, what materials
are required and when to invest in equipment.

Travelling further should have a genuine purpose.

Discovering an epic or legendary object should
be memorable.

Upgrading a cardboard fort should feel exciting.

The player should regularly face interesting choices
between money, materials, equipment and progression.

The game should encourage hilarious interactions
between friends.

The economy must support the slapstick rather than
discourage it.

The ultimate goal is for Blake and his friends to
finish a match, immediately discuss what happened,
laugh about their failed robberies and want to
play another game.

Preserve the existing Box Fort Banditz identity.

Begin the economy audit and implementation.

```
