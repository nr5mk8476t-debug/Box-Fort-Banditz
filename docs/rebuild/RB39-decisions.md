# RB39: Blake's answers and orders for the rest (2026-12-29), word for word

Continue Box Fort Banditz RB39 — OPEN FOR BUSINESS.

Start from the latest claude/rb39-open-for-business branch. The last reviewed commit was:
440b43fcff9e6243d6ddb4e64b94b60ecf8bb5e3

Check for newer legitimate work and preserve it. Do not start from the older main branch or overwrite subsequent changes.

Read:
- CLAUDE.md
- docs/rebuild/RB39-brief.md
- docs/rebuild/RB39-open-for-business.md

Stage A is complete. Continue the remaining stages, using the decisions below to resolve the outstanding design questions. Make routine creative and implementation decisions yourself; do not stop for another questionnaire unless there is a genuinely blocking conflict.

MAIN GOAL

Make Trashington feel denser, more varied and more enjoyable to explore through SMALL, detailed, enterable businesses.

I do not want large, spacious new stores yet.

Most ordinary shop visits should take roughly 5–20 seconds: walk in, grab some cheap merchandise, spot something valuable, and decide whether to drag it home.

Preserve the loot identity:
- Common and uncommon merchandise is small, inexpensive and pocketable.
- Rare, epic and legendary merchandise is a substantial prize that must be dragged or transported.
- Filling your pockets and bringing home one good prize should remain a satisfying trip.

Do not expand the city unnecessarily, redesign Central Square, introduce major landmarks, or change engines.

DECISIONS FOR YOUR NINE QUESTIONS

1. MERCHANDISE ART

Continue using the existing code-built asset workflow for this update. Do not wait for assets from another chat.

Give new merchandise distinctive silhouettes, sensible proportions and readable colours. Reuse suitable materials and geometry where it helps performance, while avoiding obvious copies of the same object.

2. SHOP LOCATIONS

Choose locations using the existing map, street access and measured travel times from all four forts.

Pay particular attention to the south-east fort’s weaker nearby selection.

Prepare a simple annotated placement overview and record your reasoning, then proceed. This is a review artifact, not another approval checkpoint.

Do not place shops solely because their rectangles fit.

3. HIGH-END LOCATIONS

Keep the new high-end shops in the established high-end outer district.

The longer journey home with a valuable prize is intentional. Balance that journey through rewards, access and escape routes rather than moving every desirable shop towards the centre.

Avoid concentrating the best routes around one fort.

4. UPSTAIRS ROOMS

Proceed with the proposed upstairs studio in FLASH IN THE PAN and mezzanine in TICKED OFF, provided those remain the current designs.

These should be genuinely compact, usable spaces—approximately 4 × 5 metres where suitable—not oversized halls.

Provide proper stairs, clear headroom, reliable collisions and a tested extraction route for every possible valuable item.

5. DETAIL AND PERFORMANCE BUDGET

Keep the existing performance limits.

Treat 30,000 interior triangles per small shop as a ceiling, not a target or an allowance that every shop must consume.

Use shared materials, atlases, instancing, appropriate batching and existing interior streaming. Reserve actual geometry for details that affect silhouette, movement or the close-up experience.

If the proposed detail exceeds the budget, simplify or optimise it. Do not quietly increase the limit.

6. UPSTAIRS AND POLICE

Do not make upstairs rooms a guaranteed consequence-free hiding place.

Investigate the existing detection, wanted-level and navigation systems before choosing an implementation.

For this update, prefer a modest solution:
- Appropriately positioned staff can detect upstairs theft or suspicious activity through valid sightlines.
- Active detection continues to report the player rather than letting wanted status disappear automatically.
- Police can respond at accessible exits where the existing system supports it.
- Breaking sight and successfully hiding should still work.

Avoid omniscient detection through floors or walls, permanent wanted status, or teleporting police.

Do not undertake a large police-navigation rewrite unless a small, reliable extension already fits the architecture. Clearly document any remaining limitation.

7. PRIZE AVAILABILITY

Use approximately a 25% chance that a small shop’s designated prize location is empty on a given morning.

Preserve cheap pocket loot so a visit is still useful.

Coordinate prize availability so nearby shops do not all become unrewarding together. Define this using actual neighbourhoods or scavenging routes rather than an ambiguous “side of town.”

Respect physical fit and rarity caps in every case. An invalid prize should never be forced into a slot just to satisfy availability targets.

8. SMALL-SHOP LEGENDARIES

Allow the proposed wedding cake and golden grandfather clock as rare legendary opportunities in their respective high-end shops.

Use the toy shop’s existing legendary probability as an initial reference, then check the economy.

Make these explicit shop-specific permissions. Do not accidentally enable legendary spawning in every compact business.

Both must remain transportable physical prizes with tested routes home.

9. BANKING BOUNDARY

Keep the new rule: a dragged item counts as delivered when its centre is inside the fort boundary. Normal trolley loads use the trolley’s position.

Make the banking feedback agree with the authoritative rules, including when the player and their item are on different sides of the gate.

Check the forklift path separately before claiming that all transport methods use the same rule.

SHOP DESIGN REQUIREMENTS

Add six compact businesses:
- Two low-end.
- Two medium-end.
- Two high-end.

Follow the business concepts in the existing brief unless implementation reveals a concrete problem.

Every shop needs a recognisably different layout and movement experience.

Across the six, include:
- Narrow and deep layouts.
- Wide and shallow layouts.
- A corner shop with a distinctive entrance.
- Internal partitions, a rear work area or an L-shaped arrangement.
- At least two accessible upstairs areas.
- At least two useful secondary exits where the surrounding streets permit them.

Do not produce six rectangular rooms with different shelving colours.

Keep entrances, loot access and extraction routes readable. Clutter must enrich the space without constantly snagging the player or valuable objects.

VISUAL DIRECTION

Preserve the current established art direction:
- Historic American brick city architecture surviving into an early-2000s neighbourhood.
- Chunky cartoon forms and strong black outlines.
- Warm brick, painted shopfronts, decorative ironwork and distinctive awnings.
- Original fictional businesses and merchandise.
- Goofy environmental storytelling.

Make each business feel used and individually owned.

Include suitable details such as crooked advertising, receipts, boxes, cleaning supplies, staff notices, worn surfaces and ridiculous workplace rules.

Aim for a few memorable feature props, several small clutter arrangements and at least one environmental joke per business.

Improve the existing six compact shops too, while preserving their identities and quick visits.

IMPLEMENTATION ORDER

1. Verify the starting branch and Stage A fixes.
2. Establish reusable layout and placement validation.
3. Consolidate shop tier definitions so appearance, staff behaviour and merchandise cannot silently disagree.
4. Build a representative batch covering low, medium and high-end shops, including an upstairs layout.
5. Benchmark that batch before completing the remaining shops.
6. Finish all six and improve the existing compact businesses.
7. Rebalance stock, travel rewards and fort access.
8. Complete regression and multiplayer testing.

Make separate, reviewable commits for meaningful stages. Continue through the work without requesting approval after each stage.

PERFORMANCE VERIFICATION

The existing future-city report is already around 680,781 visible triangles against a 700,000 target, before these six shops.

Reproduce the baseline using consistent settings and camera positions.

Check both:
- The actual playable city with all new shops.
- The packed future-city scenario with the new small shops added exactly once.

Measure busy exterior views, adjacent shop interiors, upstairs views and repeated entry/exit streaming.

Track draw calls, visible triangles and estimated graphics memory. Also watch collision/simulation cost; invisible geometry can still affect performance.

Software-rendered measurements are useful for relative comparisons but must not be presented as real gaming-PC FPS.

If a limit is exceeded, optimise and remeasure before declaring the stage complete.

TESTING

Run the existing checks and add meaningful coverage for new behaviour.

Specifically verify:
- Every allowed prize fits its spawn location.
- Every prize can be reached and extracted.
- Upstairs loot comes down safely.
- Nothing can be collected through walls or floors.
- Players cannot escape through upper exterior walls.
- Dropped objects do not become permanently lodged on stairs.
- Rarity caps and legendary exceptions work.
- Empty-prize mornings behave as designed.
- Banking eligibility and its HUD agree.
- Nighttime prices remain correct with full pockets, hands or trolley.
- New shops do not obstruct streets, forts or existing businesses.
- All four forts have reasonable access to useful scavenging routes.

Run two-client multiplayer checks for grabbing, dropping, hauling, banking, restocking and reconnecting.

If a test cannot run in your environment, state exactly what remains unverified. Do not substitute unit-test results for multiplayer or human playtesting.

DELIVERY REPORT

When finished, provide:
- Branch and final commit.
- What is implemented and what remains incomplete.
- Each shop’s name, tier, location and layout.
- Screenshots of every new exterior and interior, including upstairs rooms.
- Before/after performance measurements under matching conditions.
- Test results, separating independently run checks from assumptions.
- Known bugs and remaining limitations.
- A short playtest route for me and my friends.

Keep the release title and notes accurate to what is actually complete.

The priority is a city full of small, memorable places that are fun to loot—not bigger stores for the sake of size.
