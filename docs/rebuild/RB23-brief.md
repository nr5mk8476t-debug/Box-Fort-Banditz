# Blake's brief of 2026-12-17: "RB22.7 onwards"

A summary of his message, part by part, with his numbers and names kept exactly. It is long; this is what a later
session needs. (His full text is in the chat of that date.) The schedule made from it is `ROADMAP.md`.

**His words on the aim:** "a complete, playable and winnable multiplayer match"; "a game that my friends and I can
repeatedly play together, with every match producing different, unexpected and hilarious situations"; "someone who is
losing to still have opportunities to make an incredible comeback"; "Prioritise fun, responsiveness, replayability,
personality and performance." He likes "the cartoonish presentation, black outlines, colours, environmental detail and
ridiculous slapstick interactions". "You have considerable creative freedom... take ownership of the development
schedule... Surprise me with ideas I haven't considered."

## Part 1: RB22.7 bug fixes (a second review). All eight done: see the CHANGELOG.
Buying the forklift as the fourth trolley; roller skates changing its braking; a full forklift failing the match's
own check; its round collision shape; hits through walls; getting on and off; a star for stealing it where seen (and
the PA line "ATTENTION CUSTOMERS. Whoever has taken the forklift is reminded that we do not offer a vehicle rental
service."); prompts that agree with the host.

## Part 2: RB23 FORT WARS
"The box fort should become the heart of the game." You should be able to "look across the central park and
immediately recognise which player is becoming wealthy, powerful or particularly dangerous".
Six levels, each physically transforming the fort while keeping the last one's character (names are suggestions):

| Level | Name | Look |
|---|---|---|
| 1 | Cardboard Catastrophe | cardboard boxes, rubbish bags, milk crates; flattened cardboard walls, tape, a makeshift mattress, a handwritten ownership sign, a cheap secure container. "Charmingly pathetic." |
| 2 | The Humble Dump | timber posts, pallets, a tarpaulin roof, an improvised workbench, shelving, hanging lights, salvaged furniture |
| 3 | Fort Knockoff | plywood panels, exposed timber framing, reinforced corners, a working perimeter gate, a crafting area, more storage |
| 4 | Suburban Stronghold | corrugated metal, a reinforced gate, security lighting, alarm equipment, a better workbench and safe, stolen merchandise as decoration |
| 5 | Cardboard Kingdom | a lookout platform, banners, security systems, premium storage, a trophy display, a place for a future bodyguard, silly luxury furniture |
| 6 | The Mayor's Mansion | gold-painted cardboard columns, red carpet, campaign posters, a homemade podium, fancy fencing, an oversized throne, flags, a big personalised campaign sign. "A wealthy idiot has attempted to construct a presidential mansion using stolen construction materials." Unlocks the campaign. |

Construction must be believable: posts under platforms, beams that connect, gates joined to their fences, nothing
floating, real thicknesses, no overlapping or flickering geometry. All four plots stay equal. **Show him comparisons of
the levels before the final detail.**

## Part 3: economy
Five materials stay (wood, metal, electronics, rubber, luxury). Every return home is a choice: sell or salvage.
His starting costs, to be checked against real yields:

| Upgrade | Cash | Wood | Metal | Electronics | Rubber | Luxury |
|---|---|---|---|---|---|---|
| Level 2 | $150 | 10 | 4 | 0 | 2 | 0 |
| Level 3 | $400 | 20 | 12 | 4 | 5 | 0 |
| Level 4 | $850 | 30 | 25 | 12 | 10 | 3 |
| Level 5 | $1,500 | 40 | 40 | 25 | 15 | 10 |
| Level 6 | $2,500 | 50 | 60 | 35 | 25 | 25 |

Simulate 1, 2 and 4 players competing for the SAME stock (emptied shelves, theft, failed trips, different starting
plots, cash against salvage). A match is "approximately 30-45 minutes, subject to playtesting".

## Part 4: fort upgrades
Storage shelves, secure safe, perimeter and gate (always together), alarm, crafting bench, processing station, trophy
cabinet, security lighting. No two upgrades that do the same thing. The safe: 2 protected slots to start, then
3, 4, 5, 6; the player picks which things; protected things can't be taken in a raid, and it is always clear which
they are.

## Part 5: physical storage
Banked things SHOW in the fort (tools on shelves, timber against a wall, the legendary thing on a special stand):
"Imagine walking past another player's fort and seeing the golden spanner you have been searching for."
Banking: enter your fort's area with loot, it starts by itself, **ten seconds** inside completes it, with a progress
bar, clear interruptions, a sound, a list of what went in, and it includes trolley and forklift cargo (check a loaded
forklift can back in; give it a bay if not). Fixed display spots, instancing, extras shown as labelled boxes, no
physics, the inventory record is the truth, never both a world item and a record.

## Part 6: RB24 the round
Day **5 min** (a countdown, everyone starts together at their forts, "that initial Hunger Games-style excitement";
rival forts are protected by day). Night **3 min** (a warning first, an evening transition, lit shopfronts, its own
music, an announcement that forts are now open to raids). Preparation **2 min** (everyone returned to their fort, no
hostile acts, the market open for selling, salvage, crafting, upgrading; what you collected shown; a countdown to
morning). Unbanked loot at the boundary: his preference is that you must have banked it ("avoid allowing the
end-of-round teleport to become a free loot delivery service"). Warnings at 60, 30 and 10 s. Perhaps a ready-up. The
host owns every timer.

## Part 7: night robberies
Reach the thing; it must be stealable; **five uninterrupted seconds** with a bar; moving off or being knocked down
cancels; carry it home and bank it as usual; the owner can win it back; no two thieves on one thing. Defences:
perimeter, alarms, traps, the safe, being there, later a bodyguard. Never impossible to raid.

## Part 8: traps (start with the best few)
The Unwelcome Mat (launches you back), The Slippery Mortgage, The Sticky Situation (slows), The Divorce Bell
(announces you), The Sprinkler of Shame, The Cardboard Decoy, The Banana Security System, The Boxing Day Special (a
spring-loaded glove), The Emergency Chicken, The False Floor. Each: a look you can recognise, a clear trigger, a
cooldown or charges, a sound, a funny reaction, a way for the observant to avoid it. No knock-down loops.

## Part 9: RB25 crafting and equipment
From the five materials; review what RITA already sells and don't duplicate. His list: Skedaddle Sneakers, Bottomless
Backpack, Five-Finger Discount Gloves, The Belly Buffer, Dodgy Disguise, Emotional Support Helmet, Suspicious
Shopping Bag, Pocket Trampoline, Bargain Binoculars, Questionable Energy Drink, Getaway Skateboard, Cardboard Decoy.
Limited slots so players build a style (fast, hauler, defender, disruptor, sneak). Few menus.

## Part 10: the citywide WANTED item
One featured prize a round (The Golden Plunger, The Mayor's Missing Toupee, The Solid Gold Toilet, The World's Most
Expensive Toaster, The Diamond-Encrusted Leaf Blower, The Last Remaining VHS Tape, The Platinum Wheelbarrow, The
Mayor's Massage Chair, The Million-Dollar Rubber Duck, The Extremely Important Briefcase). A radio bulletin a little
into the round gives a rough place; taking it is announced; rough location updates now and then, never constant
tracking; banking it pays extra cash and Aura. "Imagine somebody escaping Rivet Hardware with a solid gold toilet on a
stolen forklift while three other players chase them down the street. That is exactly the kind of gameplay I want."

## Part 11: random events (after the loop is stable; one or two a round)
Black Friday, The Great Blackout, Moving Day, Payday, The Mayor's Visit, Free Samples, Forklift Certification Day,
Double Aura, Police Appreciation Day, Everything Must Go, The Golden Duck, Employee Strike.

## Part 12: Aura and the campaign
Aura for memorable things (stealing the forklift, escaping a pursuit, banking a legendary, robbing a fort...), not
farmable. Bought challenges that get dearer, which rivals can interrupt for a share of the Aura. The campaign needs a
level 6 fort, Aura, cash and campaign materials, sends the candidate round the city (posters, a speech, hands to
shake), and rivals can stop it. Failing costs (proposed) half your Aura, a fort level and a cooldown. Winning ends the
match with a celebration. "Avoid turning the finale into three minutes of stationary fort defence."

## Part 13: the screen
Keep the old game's look. Add where it helps: cash, Aura, fort level, round, phase, time left, stars, the objective,
banking and theft bars, event notices. An end-of-round summary with awards (Most Valuable Haul, Most Wanted, Employee
of the Month's Worst Nightmare, Most NPCs Flattened, Most Embarrassing Knockdown, Biggest Robbery, Most Aura Earned,
Worst Forklift Driver, Most Time Spent in Jail, Most Unnecessary Purchase).

## Part 14: optimisation
It is a browser game and much more is coming (about 12 low, 8 mid and 6 high shops, four landmarks, The Soggy
Shamrock, Neon Fever, more vehicles and people). Keep 250 draws and 700,000 triangles as upper limits with headroom;
instance, batch, share materials, cull insides, LOD; no upgrade may leave the old level's geometry drawing underneath.
Fixed timestep, no per-frame garbage, no global searches. Host decides; joining late and dropping out mid-action
handled; repeated messages never pay twice. Measure before and after (draws, triangles, frame times and spikes,
simulation cost, memory, load time, network, counts of people and things) in the heavy cases (four maxed forts, a
market brawl, several loaded vehicles, traps going off, a full hardware store, night, a pursuit, round changes, a long
match). Say plainly what is software rendering.

## Part 15 and 16: how to work, and his suggested order
Review, reuse, explain, cost, ask, define done. Milestones, a playable build, commits, the changelog, real pictures
and clips, before-and-after, limits, what needs a human. His order: RB22.7 fixes, RB22.8 multiplayer and performance,
RB23.1 forts, RB23.2 banking and storage, RB23.3 upgrades and the safe, RB24.1 the round, RB24.2 night raids, RB24.3
preparation and summaries, RB25.1 crafting, RB25.2 traps, RB26.1 the wanted item, RB26.2 events, RB26.3 Aura, RB27 the
campaign, RB28 more city. "This roadmap is flexible... Consider introducing an early, simplified playable match with a
temporary victory condition."
