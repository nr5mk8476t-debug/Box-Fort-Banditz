# Trashington • economy and victory direction

Approved for planning on 23 December 2026. The intended standard match runs about 30 minutes including its finale. Players may pursue any number of routes at once and change plans during a match. Part 1 retains the existing match clock, net worth standings and sudden death. The following independent wins are future work.

* **Mayor of Trashington.** Build a campaign, reach the Mayor’s Fort, gather campaign resources and complete objectives. Finish with an election speech. A future AI moderator asks questions and uses published criteria to assess campaigning, creativity, persuasion and humour.
* **Filthy Rich.** Reach a playtested qualifying liquid cash balance by scavenging, trading and selling. Stashed merchandise does not qualify. No threshold has been set.
* **Cardboard Empire.** Progress through the six fort levels, source components and materials, assemble a ridiculous homemade rocket and successfully launch out of Trashington.
* **Ultimate Collector.** Find six identifiable, valuable and stealable unique treasures obtainable in a normal match. Detailed acquisition and win rules remain open. Ordinary random legendaries are separate.
* The Great Heist, bank robbery victory and heist preparation board are excluded.

## Trashington News Network

TNN should explain major changes in a match with short, funny cardboard TV bulletins. Brock B. Boxman is the proposed newsreader. Use animated banners and an original short jingle. Cover the start of campaigns, proximity to a cash win, major fort upgrades, rocket construction, treasure milestones, major burglaries and legendary discoveries. Suppress repeats per player and milestone, coalesce bursts and apply a global cooldown. Never publish live coordinates, exact balances or private inventory lists.

The host's onEvent hook can observe grab, bank, sold, salvage, trade and fort events. Resolve rarity on the host. Trigger headlines on milestone crossings rather than each transaction. Add future events when those systems ship. No broadcast UI, burglary, AI evaluation or victory checks in this release.

## Ownership rules

A carried individual has a serial and can be dropped. Four strikes in the recovery window knock the carrier down. Ordinary knockdown leaves banked records, installed upgrades, balances and gear alone. Banking turns the serial into a stash record with a new monotonic record ID. A star is a confirmation preference, not theft protection. Keep a future protected-storage allocation separate from both. Gear and fort jobs are installations, not merchandise. The match host owns records, balances and reward history. Rejoining an existing seat restores its live state. No permanent wallet across matches.

## Resource identities

| Material | Main purpose |
|---|---|
| Wood | Structural construction and basic crafting |
| Metal | Reinforcement, tools and mechanical components |
| Electronics | Gadgets, security and advanced equipment |
| Rubber | Mobility, mechanical components and traps |
| Fabric | Carrying equipment, utility and protection |
| Luxury Scrap | Prestige construction and advanced upgrades |

These are design roles. Only Fabric currently buys a recipe, the four-unit padded sling at Bearly Legal. Keep fort upgrades cash-based until more sinks are playtested. Do not make a rare material mandatory without a repeatable fallback source.
