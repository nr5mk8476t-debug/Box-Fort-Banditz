# RB37: Blake's brief, word for word (2026-12-26)

The art direction in section 2 is replaced by `art-direction.md`.

```text
BOX FORT BANDITZ
RB37 — FORTS, FORTUNE & NIGHT SHIFT

==================================================
1. OVERALL UPDATE DIRECTION
==================================================

I have been extensively playtesting the latest
implementation of Box Fort Banditz.

Overall, I am happy with the direction the game is
heading. However, I want to invest considerably more
time into developing the existing gameplay loop,
fort progression, merchant interactions, economy,
security systems and nighttime gameplay.

This update should make the game more strategic,
rewarding, understandable and entertaining.

I want players to have meaningful decisions about
what merchandise they keep, what they sell, what
they scrap, what equipment they purchase and how
they protect their fort.

I also want considerable improvements to the visual
identity and personality of each player's fort.

Please treat this as a substantial gameplay update.

Investigate the existing implementation first.

Preserve existing working systems and improve them
where possible instead of unnecessarily rebuilding
everything.

Do not begin developing additional victory conditions
or major landmarks during this update.

The current priority is making the existing Filthy
Rich gameplay loop exceptionally enjoyable.

==================================================
2. PERMANENT ART DIRECTION
VICTORIAN TRASHINGTON
==================================================

IMPORTANT CORRECTION TO PREVIOUS DEVELOPMENT BRIEFS

We are no longer pursuing the early-2000s Queens
architectural direction.

The permanent architectural direction is Victorian-
inspired Trashington.

The existing Central Square and TNN clock tower
are the visual benchmark for the entire city.

Preserve and progressively expand:

- Ornamental Victorian architecture.
- Detailed brickwork.
- Decorative stonework.
- Arched entrances and windows.
- Decorative cornices.
- Traditional shopfronts.
- Colourful striped awnings.
- Forest-green ornamental ironwork.
- Brass and gold detailing.
- Victorian streetlights.
- Decorative wrought-iron fencing.
- Cobblestone and brick paving.
- Hanging business signs.
- Distinctive chimneys and rooflines.
- Grand civic architecture.
- Warm and inviting evening lighting.

Trashington is a fictional city.

Modern merchandise, vehicles, electronics, television,
machinery and ridiculous inventions remain welcome.

The city's architecture follows the Victorian
direction while gameplay remains unrestricted by
historical accuracy.

Preserve the established Box Fort Banditz identity:

- Thick black cartoon outlines.
- Colourful stylised geometry.
- Expressive cartoon characters.
- Exaggerated proportions.
- Ridiculous physical comedy.
- White cartoon gloves.
- Handmade cardboard architecture.
- Duct tape.
- Improvised construction.
- Original funky music.
- Detailed and cluttered businesses.

The contrast between a beautiful Victorian city and
four ridiculous cardboard criminals causing complete
chaos is an important part of the game's identity.

Do not redesign Central Square unnecessarily.

Do not attempt a city-wide architectural rebuild
during this update.

==================================================
3. EQUIPMENT — EQUIP AND UNEQUIP SYSTEM
==================================================

Currently, equipment feels too permanent once it
has been purchased or equipped.

I want players to have proper control over what
they are wearing.

Every wearable piece of equipment should support
appropriate equipping and unequipping.

This includes applicable existing equipment such as:

- Backpacks.
- Carrying bags.
- Lifting belts.
- Padded slings.
- Shoes.
- Other wearable equipment.

MY STUFF

Within the existing My Stuff inventory tab, create
a clear equipment section.

Each equipment slot should communicate:

- Equipped item.
- Equipment illustration.
- Equipment name.
- What benefit it provides.
- Any disadvantages.
- Whether it is currently equipped.
- Whether an alternative is available.

Selecting an equipped item should offer:

- UNEQUIP.
- SWAP, when applicable.
- A short explanation of its effect.

Selecting owned unequipped equipment should offer:

- EQUIP.
- Compare with currently equipped equipment.

Avoid introducing unnecessary additional inventory
tabs.

Keep this within My Stuff.

EQUIPMENT STORAGE

Unequipped equipment should remain owned by the
player unless another existing legitimate mechanic
removes it.

Initially, place unequipped equipment into a small
owned-equipment section within My Stuff.

Do not force players to repurchase equipment simply
because they removed it.

Do not allow equipment to duplicate through repeated
equipping and unequipping.

CAPACITY VALIDATION

If removing a backpack would reduce pocket capacity
below the number of currently carried items:

- Prevent the removal.
- Explain how many items must be removed first.
- Allow the player to bank or drop those items.
- Do not silently destroy merchandise.
- Do not duplicate merchandise.
- Do not permit inventory capacity exploits.

Example:

"Empty 2 pockets before removing your backpack."

EQUIPMENT STATISTICS

All effects should immediately and correctly update:

- Movement speed.
- Stamina consumption.
- Carrying capacity.
- Heavy-item carrying penalties.
- Sprint eligibility where appropriate.
- Relevant HUD information.
- Multiplayer equipment appearance.

Ensure equipment remains synchronised between
players and through supported reconnections.

Preserve character visibility and the established
black-outlined visual style.

==================================================
4. GIVE EQUIPMENT DISTINCT PURPOSES
==================================================

Review the existing equipment effects.

Some equipment currently appears to overlap too
heavily in functionality.

In particular, the padded sling was originally
intended to reduce stamina consumption while
preserving the movement penalty associated with
heavy merchandise.

The current implementation appears to reduce the
movement penalty instead.

I want equipment to provide distinct strategic
benefits.

Suggested direction:

BACKPACK

- Additional pocket capacity.
- Useful for general scavenging.

LARGER CARRYING BAG

- Greater carrying capacity.
- Appropriate movement penalty if necessary.
- Useful for longer scavenging trips.

PADDED SLING

- Crafted using Fabric.
- Reduces heavy carrying stamina consumption.
- Preserves the intended heavy-item slowdown.
- Does not automatically eliminate intended sprint
  restrictions.

LIFTING BELT

- Reduces appropriate heavy carrying movement
  penalties.
- Better handling of cumbersome merchandise.
- Retains existing sensible carrying restrictions.

SHOES

- Movement or stamina benefits appropriate to
  their existing design.

SHOPPING TROLLEY

- Greater transportation capacity.
- More awkward movement.
- Exposed to physical interference.

FORKLIFT

- Industrial merchandise transportation.
- Powerful but comparatively cumbersome.

Review actual existing equipment definitions before
applying changes.

Avoid creating redundant purchases.

If heavy-item movement currently has no appropriate
stamina consumption for the sling to affect, establish
a sensible and balanced implementation.

Communicate equipment effects using simple,
understandable descriptions.

==================================================
5. EQUIPMENT ECONOMY — INCREASE PRICES
==================================================

Equipment currently feels too cheap.

Players should have to make meaningful decisions
between purchasing equipment, improving their fort,
saving money and investing in security.

I do not want players to purchase every useful piece
of equipment within the first scavenging round.

Audit all current equipment prices and compare them
against actual earnings.

Use the following as proposed starting ranges,
assuming the existing $2,000 Filthy Rich cash target
remains appropriate.

Basic equipment:
$100–$175.

Useful intermediate equipment:
$200–$325.

Powerful equipment:
$350–$500.

Specialised late-game equipment:
$450–$650 where justified.

These are starting estimates.

Do not blindly apply these prices to every item.

Consider:

- Average income per round.
- Time required to recover the investment.
- Equipment usefulness.
- Availability of high-value merchandise.
- Remaining match length.
- Opportunity cost against fort upgrades.
- Whether equipment provides a permanent benefit.

The strongest equipment should feel like a meaningful
investment.

Early-game players should still be able to obtain
something helpful without completely sacrificing
their progression.

Do not increase every price and upgrade requirement
simultaneously without measuring the impact.

==================================================
6. BANKING — INDIVIDUAL LOOT QUEUE
==================================================

This is an important quality-of-life improvement.

Whenever merchandise is placed inside a player's
fort area, I want clear feedback showing when that
merchandise will be banked.

Preserve automatic banking.

Eligible merchandise should automatically bank after
approximately 10 seconds inside the owner's fort area.

This includes applicable:

- Merchandise held in the hands.
- Pocket merchandise.
- Merchandise dropped on the ground.
- Merchandise thrown into the fort.
- Merchandise sitting in an eligible trolley.
- Merchandise transported by an eligible forklift.

INDIVIDUAL BANKING TIMERS

Each individual item should retain its own banking
timer.

An object entering the fort after another object
must not inherit the earlier object's progress.

Maintain its valid progress when transferred between
the player's hands and the ground without leaving
the fort area.

If merchandise leaves the eligible fort area, reset
its timer appropriately.

BANKING QUEUE DESIGN

Create a small, clean banking queue on the HUD.

I would prefer it positioned towards the lower-left
or another unobtrusive location that fits the current
HUD layout.

Example:

BANKING

[Hammer icon]       Hammer          2s
[Drill icon]        Power Drill     5s
[Radio icon]        Radio           8s

Each row should have:

- Small merchandise illustration.
- Short item name.
- Subtle progress indicator.
- Remaining time.
- Appropriate rarity indication.

Use compact black outlines and warm cardboard or
paper styling consistent with the existing UI.

Avoid large green backgrounds and excessive effects.

If multiple identical items are banking together,
group them where their timers are sufficiently close.

If many items are banking:

- Display approximately three individual rows.
- Show a small additional item count.
- Allow expanded information in My Stuff.
- Avoid filling the entire screen.

REMOTE BANKING

If I throw three items into my fort and immediately
run back into the city, those items should continue
banking if eligible.

The queue should remain visible in a compact form
while they are banking.

Do not require me to stand inside my fort to see
the progress of merchandise that remains there.

SUCCESSFUL BANKING

When something successfully banks:

- Play a short satisfying sound.
- Briefly show a small checkmark.
- Remove it smoothly from the queue.
- Update the inventory.
- Update the physical fort merchandise display.
- Update relevant progression tracking.

Group simultaneous banking sounds and notifications.

Do not play ten overlapping sounds if ten items
bank simultaneously.

IMPORTANT TERMINOLOGY

Banked merchandise is stored merchandise.

Banking does not automatically turn it into cash.

Selling is still required to obtain money.

Secured merchandise should remain distinguishable
from ordinary banked merchandise.

==================================================
7. BOX FORT IDENTITY — PLAYER COLOURS
==================================================

I want significantly more distinction between each
player's fort.

At present, the forts can look too similar and it
isn't always immediately obvious which property
belongs to which player.

Establish four strong, consistent player identities.

Suggested starting palette:

PLAYER 1

- Rich red.
- Crimson accents.
- Red flags and banners.

PLAYER 2

- Royal blue.
- Blue flags and banners.

PLAYER 3

- Emerald green.
- Green flags and banners.

PLAYER 4

- Golden yellow.
- Yellow flags and banners.

Assign colours consistently according to the actual
player identity and current match assignment.

PLAYER COLOUR APPLICATION

Introduce player-specific details across:

- Front gate.
- Fence accents.
- Flags.
- Roof accents.
- Door frames.
- Banners.
- Painted cardboard.
- Fort signage.
- Floor markings.
- Security equipment.
- Decorative props.
- Map markers.
- Minimap indicators.

The entire fort should not become one enormous
solid-coloured building.

Preserve natural cardboard textures and improvised
construction.

Use hand-painted details, strips of coloured tape,
painted panels and coloured flags.

Make each fort recognisable from a reasonable
distance.

PLAYER IDENTIFICATION

Include an appropriately styled nameplate near
the entrance.

For example:

"BLAKE'S FORT"

Or a more personalised name where available.

Use a secondary identification system in addition
to colour, such as distinctive symbols or flag shapes.

This should support colour-blind players.

Ensure the player's own property is particularly
easy to recognise during nighttime gameplay.

==================================================
8. COMPLETE BOX FORT VISUAL REFINEMENT
==================================================

One thing I really dislike about the existing fort
upgrades is that there appears to still be a smaller
box fort inside the upgraded building.

Please remove this design.

Each upgraded building should replace the previous
fort structure appropriately.

I want the player to feel as though they have
progressively constructed a genuinely larger and
more elaborate property.

Do not simply construct a bigger shell around the
original starter box fort.

Inspect every existing fort level.

Preserve all appropriate gameplay functionality,
including inventory storage, security, collision,
entrances, player spawning and banking.

Remove obsolete:

- Internal starter forts.
- Redundant cardboard structures.
- Hidden obsolete geometry.
- Unnecessary internal collision.
- Floating decorations.
- Overlapping walls.
- Inaccessible storage displays.
- Previous-level doorways that no longer serve
  a purpose.

EACH LEVEL SHOULD FEEL DISTINCT

LEVEL 1 — STARTER BOX FORT

A genuinely basic cardboard shelter.

- Small.
- Improvised.
- Duct-taped.
- Slightly crooked.
- Simple entrance.
- Small merchandise pile.
- Basic player flag.
- Very limited security.

LEVEL 2 — CARDBOARD COTTAGE

Use this name where consistent with the existing
progression.

- Larger cardboard property.
- More defined roof.
- Improved entrance.
- Makeshift windows.
- Additional storage.
- More visible player colour.
- Basic shelving.
- Homemade decorations.

LEVEL 3 — DEVELOPED WEALTH FORT

- More substantial construction.
- Reinforced cardboard.
- Additional architectural details.
- Clear display shelving.
- Improved security opportunities.
- Increasing signs of wealth.

LEVEL 4 — WEALTHY RESIDENCE

- Elaborate cardboard architectural features.
- Additional rooms or distinct functional areas
  where performance permits.
- Improvised Victorian-inspired columns.
- Better merchandise displays.
- Decorative banners and handmade luxury details.

LEVEL 5 — MILLIONAIRE'S MANSION

- Immediately impressive.
- Ridiculous displays of wealth.
- Gold-painted cardboard.
- Decorative entrance.
- Grand roofline.
- Improvised luxury.
- A visually satisfying achievement.

LEVEL 6 — ULTIMATE WEALTH FORT

- Excessively extravagant.
- Intentionally ridiculous.
- Gold-painted cardboard architecture.
- Elaborate decorative details.
- A unique skyline silhouette.
- Appropriate late-game functionality.

Preserve existing approved fort names and gameplay
perks unless changes are necessary.

These descriptions guide visual progression.

Do not introduce additional fort levels.

IMPORTANT

Even the most expensive property must still clearly
be constructed from cardboard, packaging, tape and
improvised materials.

Examples of appropriate visual humour:

- A cardboard chandelier.
- Fake marble made from painted boxes.
- A red carpet made from an old rug.
- A cardboard lion statue.
- A crooked dollar sign.
- A leaking improvised fountain.
- A gold-painted rubbish bin.
- A suspiciously fake security camera.
- An elaborate cardboard front door with a cheap
  plastic handle.

==================================================
9. PHYSICAL MERCHANDISE DISPLAYS AT EVERY LEVEL
==================================================

Every single fort level must display the player's
stored merchandise physically.

This includes Level 1.

I want to walk into my fort and see what I have
collected.

I also want another player who successfully breaks
into my fort to be able to see the merchandise
available to steal.

LEVEL 1

Create a small visible pile of merchandise.

Examples:

- Items stacked against the wall.
- A cardboard crate.
- Merchandise sitting on a makeshift pallet.
- Small valuables arranged on a particularly
  battered cardboard box.

It should look like a petty criminal's growing
collection of stolen goods.

LEVEL 2

- Basic shelves.
- Open cardboard boxes.
- Improved stacking.
- A larger storage area.

HIGHER LEVELS

- Better organised displays.
- Shelving.
- Merchandise racks.
- Display plinths.
- Trophy shelves.
- Lockable storage.
- Increasingly extravagant surroundings.

DISPLAY RULES

Where practical, show the actual models of the
merchandise stored.

If a player has collected:

- A power drill.
- A guitar.
- A bowling ball.
- A teddy bear.

Those items should be recognisable in their fort.

Avoid replacing every object with a generic brown
box.

When storage becomes excessive:

- Prioritise displaying valuable merchandise.
- Use additional crates for overflow.
- Group appropriate duplicate items.
- Use a compact summary of remaining items.
- Keep interactable merchandise identifiable.

Newly banked merchandise should appear promptly.

Sold, scrapped or stolen merchandise should disappear
correctly.

Secured items must be appropriately distinguished
and remain protected.

Ensure the physical display is a representation of
the authoritative inventory.

Do not create independent duplicate loot records.

PERFORMANCE

- Reuse existing merchandise geometry.
- Share materials.
- Instance repeated objects where practical.
- Avoid simulating every displayed object with
  active physics.
- Update display layouts when the inventory changes.
- Avoid rebuilding the entire display every frame.
- Reduce distant display detail when appropriate.

==================================================
10. FORT SECURITY — LOCKED PRIVATE PROPERTIES
==================================================

This is a major gameplay rule change.

I do not want nighttime to automatically give
everybody unrestricted access to another player's
fort.

A player's entire fort property should be private
and protected by default.

This includes the building and the fenced area
surrounding it.

Other players should require a lockpick to obtain
temporary access.

This should apply during both daytime and nighttime.

Introduce daytime lockpick access using the same
security rules, while preserving appropriate
restrictions during preparation and non-scavenging
periods.

If there is a serious balance issue with daytime
theft, explain it before making a different decision.

FORT BOUNDARIES

Every fort should have:

- A clearly identifiable property boundary.
- A continuous physical fence.
- A front gate.
- An appropriate lock.
- A clear owner identity.
- Secure corners.
- Consistent collision.

Fencing should match the improvised cardboard style
of the fort and Victorian surroundings.

Possible details:

- Scrap timber.
- Cardboard panels.
- Improvised metal fencing.
- Coloured flags.
- Duct-taped repairs.
- Hand-painted warning signs.
- Decorative Victorian fencing where suitable.

Prevent unauthorised players from entering through:

- Jumping over fences.
- Sprint vaulting.
- Belly sliding through gaps.
- Climbing nearby objects.
- Being pushed through a wall.
- Vehicle collisions.
- Shopping trolley interactions.
- Forklift interactions.
- Character stacking.
- Repeated movement against corners.
- Clipping through an upgraded property.
- Interacting with shelves through walls.

Use appropriate collision geometry and authoritative
property access validation.

Avoid creating obvious invisible walls far above
short fences.

Make physical boundaries visually convincing.

Preserve the owner's convenient access.

Players should never feel inconvenienced when
entering their own property.

==================================================
11. FRONT GATES AND LOCKPICKING
==================================================

Introduce a proper functioning gate at the entrance
of every player's property.

OWNER ACCESS

The gate should open automatically or through a
quick, convenient interaction for the owner.

It should close naturally afterwards.

The owner should be able to return with:

- Merchandise.
- Heavy merchandise.
- Shopping trolleys.
- Other supported transportation.

Do not allow another player to simply follow the
owner through their opening gate without authorisation.

LOCKPICK ACCESS

Players should be able to obtain a lockpick through
appropriate existing systems.

Options include:

- Finding one inside suitable shops.
- Finding one in an appropriate rare loot location.
- Crafting one through an appropriate merchant.
- Purchasing one from Shifty Pete if compatible
  with his existing role.

Lockpicks should be sufficiently uncommon that
breaking into another property is a meaningful
decision.

When approaching an enemy gate without a lockpick:

Display a small interaction prompt.

"Locked — Requires a lockpick"

When holding or carrying a lockpick:

"Pick lock"

Reuse and improve the existing lockpicking minigame
where available.

The interaction should require a short period of
concentration and expose the thief to interruption.

SUCCESSFUL LOCKPICK

- Play a satisfying lock-opening sound.
- Consume the appropriate lockpick.
- Grant the successful thief temporary access.
- Open the visible gate.
- Begin an approximately 10-second access window.
- Display a compact countdown.
- Trigger any applicable security system.

Suggested interface:

"Gate unlocked · 10s"

The access window should be meaningful enough to
allow a thief to attempt an existing five-second
theft interaction.

The thief should need to make a decision quickly.

When the timer expires:

- Prevent additional unauthorised entry.
- Prevent new unauthorised theft interactions.
- Close the gate appropriately.
- Allow a short, clearly defined exit-only grace
  period for a thief already inside.
- Cancel invalid theft attempts.
- Never permanently trap somebody inside.

Do not allow a thief to remain inside indefinitely
after the temporary access expires.

Use a safe valid exit position if an exceptional
situation requires repositioning.

FAILED LOCKPICK

- Provide clear unsuccessful feedback.
- Apply a sensible retry delay.
- Trigger appropriate security reactions if fitted.
- Ensure repeated failure cannot spam notifications.

Investigate whether the lockpick is consumed on
failure based on the intended economy.

Default recommendation:

Consume it on success and apply a short cooldown
on failure.

Preserve fair counterplay.

==================================================
12. ROBBERY IMPROVEMENTS
==================================================

Once a player has legitimately obtained temporary
access to another property, they may attempt to steal
eligible displayed merchandise.

Preserve the existing approximate five-second
interaction unless testing demonstrates a problem.

Ensure theft is interrupted when appropriate by:

- Being punched.
- Being knocked down.
- Moving too far away.
- Becoming incapacitated.
- Losing valid property access.
- The merchandise becoming secured.
- The merchandise no longer existing.
- Relevant match transitions.

Prevent duplicate merchandise when multiple thieves
attempt to steal the same item.

DISCONNECTED PLAYERS

A possible bug was identified in the robbery
objective system.

The objective selection appears to allow disconnected
players to become robbery targets while the actual
simulation prevents their merchandise being stolen.

Correct this inconsistency.

Disconnected properties should not be recommended
as available robbery targets when theft is forbidden.

Update the objective if the owner disconnects during
an existing interaction.

STOLEN MERCHANDISE RECOVERY

The current victim recovery objective appears to
continue tracking the original thief for a fixed
period even if they have already dropped or lost
the stolen merchandise.

Track the actual unique merchandise identity.

During the existing recovery period:

- Thief still carrying it — track the thief.
- Merchandise dropped — indicate the recovery point.
- Another player collects it — update appropriately.
- Original owner recovers it — end the objective.
- Merchandise becomes unavailable — clear the objective.

Do not create permanent GPS tracking.

KNOCKDOWN FAIRNESS

Currently, knocking somebody down appears to drop
their held item and most recently pocketed item.

That may allow a thief to protect recently stolen
merchandise by collecting another cheap item.

During the short recovery window, prioritise
recently stolen pocket merchandise when determining
which item is dropped during an appropriate knockdown.

Once the recovery window expires, restore normal
inventory behaviour.

==================================================
13. DODGY DAVE — COMPLETE MERCHANT REFINEMENT
==================================================

Dodgy Dave should become the main point of contact
for fort construction and home security.

When interacting with Dodgy Dave, present two
clear tabs.

TAB 1 — BUILDING

TAB 2 — HOME SECURITY

Do not combine fort upgrades and security equipment
into one confusing collection of buttons.

BUILDING TAB

Show:

- Current fort illustration.
- Next fort illustration or 3D preview.
- Current level.
- Next level.
- Upgrade name.
- Benefits.
- Cash requirement.
- Material requirements.
- Special merchandise requirements.
- What the player already owns.
- What the player is missing.
- Track upgrade button.
- Build button.

Use the existing principles regarding hidden future
construction costs.

Players can preview later appearances and general
benefits, but only the immediately available next
upgrade should reveal exact construction requirements.

BUILD PREVIEW

At present, I find it difficult to see exactly what
I am constructing.

Please improve the preview significantly.

- Zoom the camera out.
- Show the entire building.
- Keep the roof visible.
- Keep the foundation visible.
- Show the entrance.
- Include relevant fencing and flags where practical.
- Avoid clipping the building into the preview frame.
- Automatically frame different building sizes.
- Use an attractive three-quarter viewing angle.
- Use the player's actual fort colours.

Allow simple rotation through mouse dragging if
appropriate.

Avoid constant automatic spinning.

Keep construction requirements readable beside the
building.

Make the building preview the main visual feature.

Maintain good performance by reusing existing models
and avoiding unnecessary continuous rendering.

HOME SECURITY TAB

Show available and installed security equipment.

Include applicable existing security devices such as:

- Alarms.
- Trip hazards.
- Boxing glove traps.
- Reinforced locks.
- Safes.
- Other existing defensive devices.

Each item should communicate:

- What it does.
- Its price.
- Required materials.
- Installation requirements.
- Whether it is installed.
- How many security slots remain.
- Appropriate limitations.
- Whether it can be upgraded or removed.

Keep the presentation simple and consistent.

==================================================
14. HOME SECURITY — STRATEGIC DEFENCES
==================================================

Make security an investment that requires meaningful
decisions.

A wealthy property should be attractive to thieves,
but the owner should have options to protect it.

SECURITY ALARM

A basic alarm should notify the owner when someone
successfully breaks into their property.

For example:

"BREAK-IN AT YOUR FORT"

"Someone has opened your front gate."

A stronger alarm could provide additional information
where appropriate.

REINFORCED LOCK

- Increases lockpicking difficulty or time.
- Provides an additional security benefit.
- Does not make theft impossible.

SAFE

- Protects a limited number of selected merchandise
  items.
- Clearly identifies protected merchandise.
- May be upgraded through appropriate progression.

TRAPS

Preserve and refine existing traps.

Examples:

- Spring-loaded boxing glove.
- Trip mat.
- Improvised alarm bell.
- Sticky duct tape.

These should feel funny, readable and avoidable
by experienced thieves.

Avoid unavoidable instant punishment.

SECURITY BALANCE

Do not create an unbeatable defensive combination.

Security should:

- Cost meaningful money or materials.
- Occupy appropriate installation slots.
- Reward planning.
- Create counterplay.
- Remain visually understandable.

A wealthy player should have to decide between
spending money on security or progressing towards
victory.

==================================================
15. MERCHANT MENUS — FULL MOUSE INTERACTION
==================================================

This is a major usability request.

I want to be able to move my mouse around and click
the options I want when interacting with merchants.

I do not want to be forced to navigate merchant
menus entirely through keyboard shortcuts.

Apply this consistently across all appropriate
merchant interfaces.

When opening a merchant:

- Release pointer capture.
- Display a normal visible cursor.
- Prevent camera movement.
- Prevent accidental attacks.
- Allow the player to hover over items.
- Allow the player to select items with the mouse.
- Allow the player to purchase using clickable buttons.
- Allow the player to select quantities where useful.
- Allow the player to switch tabs.
- Provide a clearly visible close button.

Preserve optional keyboard controls for convenience.

Mouse interaction should be the primary intuitive
method.

HOVER FEEDBACK

When hovering over merchandise:

- Slightly highlight the selection.
- Display relevant item information.
- Communicate price and ownership.
- Show equipment benefits.
- Explain unavailable purchases.

Avoid excessive animations.

PURCHASE FEEDBACK

After purchasing:

- Update cash immediately.
- Update stock.
- Update inventory.
- Play an appropriate sound.
- Show a brief confirmation.
- Keep the menu responsive.

Prevent accidental repeated purchases.

CLOSING MENUS

Allow:

- Clicking the close button.
- Pressing Escape.
- Appropriate existing interaction shortcuts.

Restore mouse capture reliably following closure.

The click used to close a menu must never result in
an accidental punch or throw.

Test repeated opening and closing, inventory
transitions, alt-tabbing, pointer capture loss
and supported browser behaviour.

Ensure menus do not pause an online multiplayer
match.

==================================================
16. MERCHANT PERSONALITIES AND ANIMATIONS
==================================================

I want the merchants and bandits to have considerably
more goofy personality.

Preserve their existing identities.

Improve character expression through small,
efficient animations.

DODGY DAVE

- Proudly presenting questionable construction plans.
- Tapping a cardboard blueprint.
- Occasionally examining something upside down.
- A little exaggerated confidence.
- A silly reaction to an expensive purchase.

SCRAPPY STEVE

- Inspecting merchandise.
- Examining an item before scrapping it.
- Occasionally looking suspiciously pleased with
  himself.
- Short mechanical gestures.

PENNY PINCHER

- Counting money.
- Examining coins.
- A concerned reaction to large payouts.
- Occasionally polishing her counter.

SHIFTY PETE

- Looking over his shoulder.
- Adjusting his coat.
- Presenting suspicious merchandise discreetly.

BARRY

- Showing off equipment.
- Adjusting a backpack.
- Demonstrating oversized carrying gear.

Use established personalities where they differ
from these examples.

PLAYER BANDITS

Give the bandits more physical personality through:

- Expressive poses.
- Slightly crooked cardboard heads.
- Exaggerated eye reactions where supported.
- Confident or suspicious idle gestures.
- Struggling reactions when heavily loaded.
- Brief reactions to purchases.
- Funny construction and upgrade reactions.

Do not make every character constantly move.

Use occasional variation so the city feels alive.

Avoid expensive animation systems for distant NPCs.

==================================================
17. SCRAPPING — EXCLUSIVE TO SCRAPPY STEVE
==================================================

This is a firm gameplay rule change.

Players should no longer be able to scrap merchandise
directly at their own box fort.

Scrappy Steve should be the dedicated scrapping
merchant.

Remove ordinary fort-based merchandise scrapping
from:

- TAB inventory actions.
- Keyboard shortcuts.
- Fort interactions.
- Contextual prompts.
- Tooltips.
- Tutorials.
- Objective instructions.
- AI behaviour.
- Authoritative gameplay rules.
- Any obsolete secondary inventory routes.

Do not merely hide the button while leaving the
underlying gameplay action available.

SCRAPPING WORKFLOW

1. Collect merchandise.
2. Return it to your fort.
3. Allow it to bank.
4. Visit Scrappy Steve.
5. Select eligible stored merchandise.
6. Review material returns.
7. Confirm scrapping.
8. Receive the appropriate materials.

Players should be able to access their banked
merchandise through Scrappy Steve's interface.

Do not require manually transporting an entire
banked inventory back to the merchant.

Scrapping should permanently consume the selected
merchandise and award the correct materials.

Preserve confirmation for valuable or important
items.

AI rivals must follow the same rules.

Update navigation, recommendations and wishlist
instructions accordingly.

IMPORTANT NIGHTTIME RULE

Scrapping merchandise collected at night should
provide exactly the same materials as its ordinary
daytime equivalent.

The nighttime bonus applies only to eligible cash
sales.

==================================================
18. FORT UPGRADES — MORE MEANINGFUL REQUIREMENTS
==================================================

Fort progression currently feels too easy.

I want players to actively search through the city
for the correct materials and merchandise.

Increasing the cost should create more strategy,
exploration and decision-making.

Avoid turning progression into a repetitive grind.

Each fort upgrade should require a suitable
combination of:

- Cash.
- Wood.
- Metal.
- Fabric.
- Electronics.
- Rubber.
- Luxury scrap where appropriate.
- Specific physical merchandise at later levels.

Use existing material names and inventory systems.

PROPOSED STARTING RECIPES

These are initial balancing suggestions. Review
against actual merchandise availability and existing
payout calculations before finalising them.

LEVEL 1 — STARTER BOX FORT

Starting property.

No construction cost.

LEVEL 2 — CARDBOARD COTTAGE

- $150.
- 6 Wood.
- 3 Metal.
- 3 Fabric.

Purpose:

Encourage the player to visit more than one
merchandise department and understand scrapping.

LEVEL 3 — DEVELOPED WEALTH FORT

- $300.
- 8 Wood.
- 6 Metal.
- 4 Fabric.
- 2 Electronics.
- 1 actual Power Drill.

Purpose:

Introduce specific merchandise requirements.

LEVEL 4 — WEALTHY RESIDENCE

- $500.
- 10 Wood.
- 8 Metal.
- 6 Fabric.
- 4 Electronics.
- 2 Rubber.
- One appropriate construction-related merchandise
  item.

LEVEL 5 — MILLIONAIRE'S MANSION

- $750.
- 12 Wood.
- 10 Metal.
- 8 Fabric.
- 6 Electronics.
- Appropriate luxury materials.
- One or two suitable valuable merchandise items.

LEVEL 6 — ULTIMATE WEALTH FORT

- A substantial optional late-game investment.
- Advanced material requirements.
- Special luxury merchandise.
- Appropriate exclusive benefits.

Do not make Level 6 mandatory for the current
Filthy Rich victory condition unless separately
approved.

Use the existing approved names where appropriate.

IMPORTANT BALANCING WARNING

The above proposed costs are starting points.

If combined with current equipment prices and
the $2,000 victory requirement they make the game
unreasonably long, rebalance them.

Maintain the intended possibility of a competent
player winning after three to four successful
scavenging rounds.

Maintain approximately 30 minutes for a competitive
match between similarly skilled players.

==================================================
19. SPECIAL MERCHANDISE REQUIREMENTS
==================================================

This is one of the most important new progression
features.

Certain fort upgrades should require an actual
piece of merchandise.

For example, upgrading to Level 3 might require
a Power Drill.

A Power Drill must physically be found, collected
and banked.

Scrapping it into Metal and Electronics should not
satisfy the requirement.

This creates a meaningful decision:

- Sell the drill.
- Scrap the drill.
- Keep it for construction.
- Protect it inside the safe.
- Steal one from another player.

CONSTRUCTION RULES

When the player constructs the upgrade:

- Validate the cash.
- Validate the materials.
- Validate the required physical merchandise.
- Confirm the selected merchandise is legitimately
  owned.
- Consume the transaction atomically.
- Remove the required items from storage.
- Remove the corresponding physical display objects.
- Apply the fort upgrade once.
- Update multiplayer state.

Do not consume protected merchandise without clear
player confirmation.

Do not duplicate items during transactions.

WISHLIST INTEGRATION

When tracking the next upgrade:

- Highlight required merchandise subtly.
- Use a small gold star or appropriate existing
  tracking indicator.
- Indicate whether the item is carried, banked or
  secured.
- Warn before selling or scrapping an item required
  for a tracked upgrade.
- Remove obsolete tracking indicators after upgrading.

MERCHANDISE AVAILABILITY

Do not require an item that:

- Cannot spawn.
- Has an inaccessible spawn.
- Is only available extremely rarely.
- Is permanently unavailable after another player
  takes the only copy.

Ensure progression-critical merchandise appears
reliably enough through appropriate shops and
restocking.

Where needed, introduce equivalent alternative
requirements.

For example:

"1 Power Drill OR 1 Construction Tool Set"

Retain the excitement of searching for a particular
item without allowing bad luck to permanently prevent
progression.

==================================================
20. NIGHTTIME — COMPLETE GAMEPLAY REDIRECTION
==================================================

I want nighttime to become a genuine high-risk,
high-reward scavenging opportunity.

I do not want nighttime to automatically become
a dedicated period where everybody is instructed
to rob each other's forts.

Players should be able to continue exploring the
city, robbing stores, collecting merchandise and
returning home.

Raiding another fort should remain an optional
strategy requiring legitimate temporary access.

Remove automatic nighttime public access to player
properties.

Remove general nighttime instructions that always
push players towards robbing another fort.

Instead, make the city's nighttime opportunities
and increased danger the focus.

NIGHTTIME IDENTITY

- Victorian streetlights illuminate the roads.
- Warm light spills from shop windows.
- Police patrol more frequently.
- Valuable merchandise becomes more desirable.
- The city feels dangerous but still entertaining.
- TNN introduces the night shift.
- Players decide how much risk to take.

Keep the city readable.

Avoid making nighttime so dark that players cannot
see merchandise, pedestrians, fences, entrances or
police.

Maintain black cartoon outlines and strong visual
contrast.

==================================================
21. NIGHTTIME MERCHANDISE — DOUBLE CASH VALUE
==================================================

Merchandise legitimately scavenged from the city
during nighttime should be worth double its normal
selling price.

Examples:

Ordinary merchandise worth $20:
Nighttime selling value — $40.

Ordinary merchandise worth $65:
Nighttime selling value — $130.

Ordinary merchandise worth $150:
Nighttime selling value — $300.

MATERIAL RETURNS MUST REMAIN UNCHANGED.

A drill providing:

- 3 Metal.
- 2 Electronics.

Should continue providing exactly:

- 3 Metal.
- 2 Electronics.

Regardless of whether it was collected during the
day or night.

IMPORTANT IMPLEMENTATION REQUIREMENT

I want the bonus to reward actual nighttime
scavenging.

It should not simply double the value of everything
a player has saved during the day when night begins.

Recommended implementation:

Give each merchandise instance an authoritative
nighttime acquisition property when it is first
legitimately scavenged from the city.

Preserve that property through:

- Carrying.
- Dropping.
- Picking it up again.
- Trolleys.
- Banking.
- Storage.
- Supported reconnections.
- Legitimate theft between players.
- Selling after morning arrives.

An item originally collected during the day should
not become twice as valuable simply because somebody
drops and picks it up again at night.

An item legitimately obtained at night should retain
its selling bonus when banked and sold the following
morning.

Prevent:

- Repeated value multiplication.
- Trading merchandise between players to increase
  its value repeatedly.
- Dropping daytime merchandise to reclassify it.
- Rebanking merchandise for additional bonuses.
- Claiming double materials.
- Doubling unrelated cash transactions.

NIGHTTIME BONUS SCOPE

The bonus should apply to eligible scavenged
merchandise.

Do not automatically double:

- Wanted delivery bounties.
- Starting cash.
- Merchant refunds.
- Existing bank balances.
- Direct cash rewards.
- Equipment resale.
- Other special rewards that are already balanced
  separately.

Review whether Wanted merchandise should receive
the merchandise selling multiplier.

My recommendation is to keep the fixed delivery
bounty unchanged and separately evaluate its normal
merchandise sale value against the economy.

FORT SELLING BONUSES

Define a consistent calculation order.

Use one authoritative payout calculation for:

- Merchant previews.
- Final sales.
- AI economic decisions.
- Objective guidance.
- Inventory estimates.
- Relevant scoring.

Avoid accidental repeated multipliers.

VISUAL COMMUNICATION

Use a small moon icon with a subtle x2 indicator on
eligible merchandise.

When selected, clearly show:

"Night loot"

"Base value $65"

"Night bonus +$65"

"Sell value $130"

Keep the design concise and readable.

Within the shop, an eligible item's interaction
prompt should communicate its current nighttime
selling value.

==================================================
22. NIGHTTIME POLICE — INCREASED PRESENCE
==================================================

Increase the nighttime police presence substantially.

My initial preference is approximately two to three
times the normal daytime presence.

I want players to feel the difference when night
begins.

However, do not simply triple every police calculation
without profiling performance.

Use an efficient combination of:

- Additional patrols.
- Increased coverage of important roads.
- Increased patrol frequency.
- More police presence near valuable businesses.
- Sensible patrol routes.
- Appropriate response times.
- Improved coordination where affordable.

Preserve opportunities to escape.

Avoid:

- Police spawning directly in front of players.
- Police spawning inside buildings.
- Police appearing directly behind a player without
  a reasonable explanation.
- Permanent unavoidable pursuit.
- Multiple police repeatedly arresting the same
  recovering player.
- Police getting stuck at gates.
- Excessive pathfinding calculations.
- Police gaining unfair knowledge of players through
  walls.

More police should create meaningful risk without
making the nighttime period frustrating.

Use established line-of-sight and detection rules.

Avoid automatically multiplying movement speed,
damage and arrest capability as well as population.

Start by increasing actual patrol coverage.

PROFILE NIGHTTIME

Measure:

- Active police.
- Active pursuits.
- Average time spent wanted.
- Arrest frequency.
- Merchandise lost.
- Successful nighttime banking.
- AI navigation calculations.
- Host simulation performance.
- Frame-time spikes.

The intended result is that players ask themselves:

"Do I head home with what I've got, or risk one
more shop while everything is worth double?"

==================================================
23. TNN — BROCK BROADCAST OVERHAUL
==================================================

I want the Trashington News Network to feel like
a major feature of the game.

Currently, the broadcasts can occur too frequently
and are too easy to ignore.

I want fewer, more meaningful and considerably more
entertaining broadcasts.

NEW BROADCAST POSITION

Display major TNN announcements directly below the
round timer at the top centre of the screen.

Keep the existing timer visible.

Do not obscure the crosshair or the main gameplay
area.

BROADCAST APPEARANCE

Create a compact television-news-style presentation
that fits the established Box Fort Banditz aesthetic.

Suggested composition:

LEFT

- Animated portrait of Brock.
- Expressive eyebrows.
- Moving mouth.
- Occasional blink.
- Small head movements.
- Appropriate facial reactions.

CENTRE

- Small TNN branding.
- Short headline.
- Brief information about what happened.

RIGHT

- Relevant merchandise illustration.
- Player colour.
- Appropriate event icon where useful.

Use consistent black outlines.

Use subtle blue, cream, red and gold TNN branding
where compatible with the existing identity.

Avoid excessive flashing effects.

Avoid enormous mobile-game notifications.

BROCK'S PERSONALITY

Brock should be an overly serious television
presenter reporting on incredibly petty crimes.

His expressions should communicate the ridiculous
nature of each event.

Examples:

- Shock when a valuable item is stolen.
- Suspicion during a robbery.
- Smug confidence during an announcement.
- Panic during a major incident.
- Disappointment when a bandit is arrested.
- Excitement when somebody approaches victory.

Use lightweight facial animation.

A small animated portrait using reusable facial
elements or sprites may be preferable to rendering
a separate complex 3D scene.

Avoid expensive real-time rendering for a small
notification.

If no voice recording exists, use convincing
mouth movement and a short original news sting.

Do not synchronise to imaginary speech or generate
constant meaningless audio.

BROADCAST ANIMATION

- Quick entrance.
- Short recognisable TNN sound.
- Brock reacts to the event.
- Headline appears immediately.
- Remains readable for approximately 4–6 seconds.
- Smooth, quick exit.

Respect existing UI scaling.

==================================================
24. TNN — IMPORTANT EVENTS ONLY
==================================================

Be considerably more selective about what is
broadcast to the entire city.

HIGH-IMPORTANCE BROADCASTS

- Nighttime begins.
- Wanted merchandise is announced.
- Wanted merchandise is successfully banked.
- A particularly significant robbery occurs.
- A player reaches an advanced fort level.
- A player is approaching victory.
- The final round begins.
- A major city-wide event occurs.
- Somebody wins the match.

LOW-IMPORTANCE EVENTS

These should generally use small personal feedback
or remain silent.

- Ordinary merchandise collection.
- Small sales.
- Routine banking.
- Minor equipment purchases.
- Every punch.
- Every police sighting.
- Every minor ownership transfer.
- Ordinary movements between areas.
- Repeated updates about the same incident.

COOLDOWNS

Suggested starting behaviour:

- Approximately 30–45 seconds between routine
  major broadcasts.
- Critical match announcements can override the
  cooldown.
- Group closely related incidents.
- Suppress duplicate messages.
- Avoid broadcasting stale information.
- Keep important live HUD information available
  independently of Brock's broadcasts.

TNN HUMOUR

Use original headlines and short jokes.

Examples:

"NIGHT SHIFT BEGINS"

"Double the money. Triple the paperwork."

"GOLDEN TOILET STOLEN"

"Police have very little to go on."

"BLAKE BUILDS A MANSION"

"Structural engineers have declined to comment."

"TYSON BREAKS INTO A FORT"

"Residents describe the crime as deeply unboxing."

"LOCAL BANDIT NEARS VICTORY"

"Financial experts remain extremely confused."

"POLICE INCREASE NIGHT PATROLS"

"Officers have been issued additional torches
and very little training."

These demonstrate the intended tone.

Improve the jokes where possible.

Prioritise communicating the actual gameplay
information clearly.

==================================================
25. MAP FAIRNESS — NORTH-WEST FORT
==================================================

The previous simulation results identified a
significant geographical imbalance.

The north-west fort reportedly won approximately
one in seven matches across earlier testing.

In the latest RB36 testing it won only 2 of 32
matches.

Randomising starting positions helps distribute
the disadvantage but does not remove the underlying
problem.

Investigate each fort's access to:

- Nearby businesses.
- Available merchandise value.
- Required construction materials.
- Special upgrade merchandise.
- Police patrol routes.
- Central Square merchants.
- Safe routes.
- Valuable scavenging opportunities.

Measure:

- Average time to first merchandise.
- Average time to first successful banking.
- Average income after Round 1.
- Average time to Level 2.
- Average time to Level 3.
- Average income per starting location.
- Win rate per starting location.

Rotate AI personalities between starting locations
to separate map imbalance from personality effects.

Where practical, correct obvious geographical
disadvantages through existing shop access, stock
distribution or route improvements.

Do not relocate the approved Central Square.

If a new low-end shop is the best permanent solution,
identify its ideal location and report your findings.

Do not build a complete additional store during
this update unless separately approved.

==================================================
26. OUTSTANDING AI AND MERCHANDISE BUGS
==================================================

Please investigate the following outstanding concerns
from the RB36 code review.

AI THROWING WIND-UP

The AI throwing wind-up timer appears capable of
surviving certain task changes or interrupted chases.

Verify it resets appropriately when:

- A rival is punched.
- A rival is knocked down.
- A target disappears.
- A target disconnects.
- A rival abandons its chase.
- A rival changes its carried merchandise.
- A new round begins.

AI rivals should not receive an instant fully
charged throw against a different player following
an interrupted action.

AI AGGRESSION

The latest simulations reportedly increased punching
from approximately 80–90 to 118 punches per match.

Investigate whether this creates:

- Excessive pursuit.
- Repeated targeting.
- Immediate knockdowns after recovery.
- AI abandoning their economy indefinitely.
- Multiple rivals unnecessarily targeting one player.

Preserve aggressive personalities while keeping
the experience enjoyable.

UNAVAILABLE MERCHANDISE

The latest development report identifies six items
that still cannot appear through normal shop
merchandise spawning.

- Toolbox.
- Cable reel.
- Plunger.
- Copper pipe.
- Shower set.
- Giant giraffe.

Where practical, provide appropriate existing shop
display positions.

Examples:

- Floor displays.
- Display pallets.
- Vertical pipe racks.
- Wall-mounted merchandise.
- Freestanding appliances.
- Oversized toy displays.

Do not simply shrink every item until it fits on
an ordinary shelf.

Verify all merchandise required for construction
can legitimately spawn.

Prevent colliding items, floating merchandise,
duplicate items and inaccessible interaction points.

==================================================
27. COMPLETE ECONOMY AND GAMEPLAY SIMULATION
==================================================

This update introduces several changes that will
interact heavily.

- More expensive equipment.
- More expensive fort upgrades.
- Higher material requirements.
- Physical merchandise requirements.
- Scrapping exclusive to Scrappy Steve.
- Locked fort properties.
- Lockpick requirements.
- Double nighttime merchandise value.
- Increased police presence.

These changes must be balanced together.

Do not assume two expensive changes and one income
increase automatically cancel each other out.

Update AI behaviour to understand every new rule.

AI must:

- Visit Scrappy Steve to scrap.
- Preserve required construction merchandise.
- Understand special merchandise recipes.
- Calculate actual nighttime selling values.
- Make appropriate nighttime risk decisions.
- Obtain legitimate lockpicks before entering forts.
- Respect locked property boundaries.
- Understand equipment prices.
- Use valid banking rules.
- Obey the same police mechanics as human players.

Run comparable seeded simulations.

Where practical, perform at least 100 matches for
the final significant balancing pass.

Record:

- Median match duration.
- Distribution of match lengths.
- Victory round.
- Win rate per fort.
- Win rate per AI personality.
- Time to each fort level.
- Average daytime income.
- Average nighttime income.
- Average material collection.
- Average equipment spending.
- Average security spending.
- Number of successful lockpicks.
- Number of successful robberies.
- Merchandise lost to police.
- Number of arrests.
- Time spent travelling to merchants.
- Number of players blocked by unavailable recipes.
- Number of matches ending through Filthy Rich.
- Number of matches ending through timeout.

DESIRED MATCH EXPERIENCE

ROUND 1

Learn nearby shops, obtain materials and make
meaningful progress towards the first upgrade.

ROUND 2

Develop equipment and establish a reliable income.

ROUND 3

Reach more advanced properties and begin making
significant strategic decisions.

ROUND 4

The first realistic victory opportunities for
competent, efficient players.

ROUND 5

Increasing competition, valuable merchandise and
meaningful interference between players.

ROUND 6

Final opportunities and a satisfying conclusion.

Maintain approximately 30 minutes for a competitive
match.

Allow exceptionally skilled players to win earlier.

Avoid making progress depend entirely on random
merchandise availability.

Do not make the $2,000 victory requirement easier
or harder without evaluating the combined changes.

==================================================
28. PERFORMANCE — NON-NEGOTIABLE PRIORITY
==================================================

Performance remains one of my biggest concerns.

My primary computer is:

Intel Core i7-14700F.
NVIDIA RTX 5070 Ti.
Windows.
1440p display.

The game must also run smoothly on my friends'
considerably weaker computers.

The latest reported measurements include:

Current city graphics memory:
Approximately 385 MB.

Future city graphics memory:
Approximately 464 MB.

Current visible triangles:
Approximately 605,000.

Future city visible triangles:
Approximately 724,000.

The future triangle result already exceeds the
previous 700,000 reference target.

This update introduces:

- More detailed forts.
- Merchandise displays.
- Security devices.
- Animated characters.
- Additional UI.
- Increased nighttime police.
- More economic calculations.

Measure the impact of these changes individually.

OPTIMISATION REQUIREMENTS

- Share fort geometry and materials where suitable.
- Reuse Victorian architectural components.
- Remove obsolete internal fort geometry.
- Instance repeated fencing components.
- Reuse merchandise display models.
- Avoid active physics on stored merchandise.
- Update inventories and displays only when needed.
- Avoid rebuilding the banking queue every frame.
- Keep Brock's animation lightweight.
- Reduce distant NPC simulation costs.
- Avoid unnecessarily tripling police pathfinding.
- Maintain efficient interior visibility.
- Preserve existing progressive texture loading.
- Limit avoidable memory allocations during gameplay.

PROFILE THESE SCENARIOS

1. Standing in Central Square.
2. Looking towards all four upgraded forts.
3. Four fully stocked fort properties.
4. Entering a detailed Level 5 or Level 6 fort.
5. Nighttime with increased police presence.
6. Multiple simultaneous police pursuits.
7. Multiple active robbery attempts.
8. Repeatedly opening merchant menus.
9. Rapidly switching between building and security.
10. Repeatedly entering and leaving detailed shops.
11. A complete match.
12. The existing future-city stress test.

Report where available:

- Average FPS.
- 1% lows.
- Frame-time spikes.
- Draw calls.
- Visible triangle counts.
- JavaScript memory.
- Estimated graphics memory.
- AI processing time.
- Host simulation time.
- Network traffic.

Do not silently increase performance budgets.

Do not remove the visual identity of the game to
meet arbitrary performance numbers.

Clearly distinguish actual measured performance,
automated software rendering, simulated stress tests
and projected performance.

==================================================
29. MULTIPLAYER AND TRANSACTION SAFETY
==================================================

All important gameplay systems must remain
authoritative and synchronised across players.

Particularly:

- Equipment ownership.
- Equipment removal.
- Pocket capacity.
- Item banking.
- Individual banking timers.
- Physical fort merchandise displays.
- Lockpick ownership.
- Temporary property permissions.
- Gate states.
- Security alarms.
- Fort construction.
- Special merchandise consumption.
- Nighttime merchandise multipliers.
- Selling.
- Scrapping.
- Police interactions.
- Victory calculations.

Add tests ensuring:

- Merchandise cannot duplicate.
- Money cannot duplicate.
- Materials cannot duplicate.
- Unique upgrade requirements cannot be reused
  after consumption.
- Daytime merchandise cannot be converted into
  nighttime merchandise through dropping.
- Players cannot steal through walls.
- Players cannot bypass locked gates.
- Players cannot remain permanently trapped.
- Disconnected properties behave correctly.
- Multiple players cannot steal the same item.
- Equipment removal cannot create excess capacity.
- Reconnecting players receive consistent state.
- AI follows the same economic and property rules.

Test existing multiplayer functionality under
appropriate simulated latency.

Clearly state what remains unverified with four
actual remote human players.

==================================================
30. IMPLEMENTATION ORDER
==================================================

This is a substantial update.

Divide it into manageable development stages while
keeping the project in a working state.

RB37A — EQUIPMENT AND MERCHANT INTERFACES

- Equip and unequip.
- Equipment prices.
- Equipment benefits.
- Full mouse interaction.
- Scrapping exclusively at Scrappy Steve.
- Dodgy Dave's two tabs.

RB37B — FORT VISUALS AND STORAGE

- Distinct player colours.
- Improved building previews.
- Removal of obsolete internal starter forts.
- Physical merchandise displays at every level.
- Banking queue.

RB37C — FORT SECURITY

- Property boundaries.
- Front gates.
- Lockpicking.
- Temporary access.
- Security equipment.
- Robbery reliability.
- Stolen merchandise recovery.

RB37D — ECONOMY AND CONSTRUCTION

- Increased upgrade requirements.
- Required physical merchandise.
- Wishlist integration.
- Equipment balancing.
- AI economic decisions.

RB37E — NIGHT SHIFT

- Continued nighttime scavenging.
- Double merchandise selling value.
- Increased police presence.
- Nighttime objective changes.
- Lighting and gameplay refinement.

RB37F — BROCK AND CHARACTER PERSONALITY

- Top-centre TNN broadcast.
- Animated Brock.
- Reduced notification frequency.
- Merchant personality.
- Goofy bandit reactions.

RB37G — TESTING AND OPTIMISATION

- Outstanding bugs.
- Performance profiling.
- Economy simulations.
- Multiplayer regression testing.
- Starting location fairness.
- Documentation.
- Screenshots.
- Playtest deployment.

Proceed through these stages without repeatedly
asking for routine implementation approval.

If the scope cannot realistically be completed
within one working session, preserve progress in
clear commits and document exactly what remains.

Do not mark incomplete systems as finished.

==================================================
31. SCREENSHOTS AND VISUAL VERIFICATION
==================================================

Where graphical rendering is available, provide
actual screenshots of the implementation.

I particularly want to see:

- All four colour-coded starter forts.
- Every individual fort upgrade level.
- Interiors of every fort level.
- Level 1 merchandise pile.
- Advanced merchandise displays.
- Front gates.
- Lockpicking.
- Installed security devices.
- Banking queue.
- Equipment inventory.
- Dodgy Dave's building tab.
- Dodgy Dave's home security tab.
- Scrappy Steve's updated menu.
- Nighttime merchandise values.
- Nighttime police presence.
- Brock's new TNN broadcast.
- Nighttime Central Square.

Where possible, provide short recordings of:

- Gate opening and closing.
- Banking merchandise.
- Installing equipment.
- Fort construction.
- Brock's facial animation.
- Merchant reactions.
- Nighttime police pursuits.

Use real rendered evidence.

Do not substitute concept illustrations for
completed development screenshots.

==================================================
32. GITHUB AND CLOUDFLARE
==================================================

Work from the latest correct browser-game development
branch, including all relevant RB35.1 and RB36 work.

Preserve the existing game.

Do not overwrite unrelated development.

Use clear version-controlled commits for each stage.

Push completed work to the appropriate GitHub
development branch.

Follow the established Cloudflare playtest workflow.

Preserve the existing playable version and rollback
options.

Deploy the completed playtest where supported.

Verify the deployed version.

Provide a direct clickable link that I can open
in Brave.

Keep the current build number identifiable so I
can verify which version I am playing.

==================================================
33. FINAL DEVELOPMENT REPORT
==================================================

When finished, provide a detailed report in simple
English.

Include:

1. What was implemented.

2. What bugs were confirmed and corrected.

3. What remains incomplete.

4. Final equipment prices and individual benefits.

5. Final fort upgrade recipes.

6. Final security equipment prices and functionality.

7. How lockpicking and temporary access work.

8. How nighttime merchandise values work.

9. How much nighttime police presence increased.

10. Economy simulation results.

11. Starting position fairness results.

12. Performance before and after.

13. Multiplayer testing actually completed.

14. Screenshots and recordings.

15. GitHub branch and latest commit.

16. Verified Cloudflare playtest link.

17. A short checklist of things I should personally
    playtest.

HONEST PROJECT ASSESSMENT

At the end, I want you to answer the following
questions honestly.

- Is the game still technically achievable at the
  scale I am planning?
- Are the new fort displays creating a performance
  problem?
- How expensive is the increased nighttime police
  presence?
- Is the economy becoming too complicated?
- Can new players understand the objective?
- Are the equipment and upgrade prices reasonable?
- Is the risk of nighttime scavenging worthwhile?
- Is the current multiplayer architecture suitable
  for four remote players?
- How much performance headroom remains for future
  Victorian buildings, businesses and landmarks?
- What is the biggest current weakness of the game?
- What would you personally improve next?

Give each area a simple status:

GREEN — Healthy.
AMBER — Requires further testing or improvement.
RED — Significant unresolved issue.

Do not tell me what you think I want to hear.

If any of my suggestions create serious balance,
gameplay or performance problems, explain them
clearly and recommend an appropriate solution.

==================================================
FINAL OBJECTIVE
==================================================

I want a gameplay loop where every scavenging trip
creates meaningful decisions.

A player finds a power drill.

Do they sell it for money?

Scrap it for materials?

Keep it for their next fort upgrade?

Protect it inside their safe?

Risk carrying it back during nighttime for double
the money?

A player notices their rival has developed an
expensive cardboard mansion filled with valuable
merchandise.

Do they continue earning money honestly through
scavenging?

Purchase a lockpick?

Invest in their own security?

Attempt a risky break-in?

Head into the city at night while the police are
patrolling in greater numbers?

These decisions should create naturally entertaining
matches between friends.

Keep the interface simple.

Keep the world beautiful.

Keep the gameplay strategic.

Keep the physical comedy ridiculous.

Keep the performance sustainable.

Preserve the distinctive black-outlined Victorian
identity of Trashington.
```
