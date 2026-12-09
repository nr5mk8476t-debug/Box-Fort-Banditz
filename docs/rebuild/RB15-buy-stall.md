# RB15: the BUY stall, and DIRTY TRICKS

## Blake's answers (2026-12-09)
1. Buying: E opens a shop menu.
2. Carrying gear: all four (backpack, shopping trolley, sack, lifting belt).
3. Movement gear: all four (running shoes, spring boots, knee pads, roller skates).
4. Silly weapons: all four (banana peels, rubber chicken, bag of marbles, air horn), and: "Can we have a separate
   stall of weapons/traps you can buy?"
5. Keeping it: gear for the match; weapons are used up.
6. Prices: cheap weapons, dear gear.
7. Limits: one of each kind (one carrying item, one movement item, one weapon).
8. Stock: limited each day, restocked each morning.
9. The weapons stall: a shady stall in a back alley, called DIRTY TRICKS, always open, in a low-district alley near
   the roundabout.
10. Fort traps: with the night raids, not now.
11. The trolley: after the rest of the gear.
12. Keepers: BUY is a cheery outdoors type; DIRTY TRICKS is a shifty man in a long coat. They can't be robbed.

## Stage 1: RITA'S GEAR (done)
| # | Thing | Sort | Price | What it does |
|---|---|---|---|---|
| 1 | BACKPACK | carrying | $180 | six pockets, not four |
| 2 | SWAG SACK | carrying | $150 | a second hand-sized thing; 8% slower with it full |
| 3 | LIFTING BELT | carrying | $260 | a load slows you half as much; sprint with a heave |
| 4 | RUNNING SHOES | movement | $200 | a sprint costs 40% less stamina (about 13 s, not 8) |
| 5 | SPRING BOOTS | movement | $280 | jump speed x1.36: about 2.2 m, not 1.2 m |
| 6 | KNEE PADS | movement | $160 | the belly slide 18% faster and 30% longer; bowls people over from 35 cm further |
| 7 | ROLLER SKATES | movement | $240 | 22% quicker on tarmac and paving, 28% slower on the roundabout's grass; you roll on |

Two of each a day. Every number is in `rebuild/src/sim/gear.ts`.

Decisions I made that Blake may want changed:
- Buying a second item of the same sort replaces the first with no refund.
- Everyone is told who bought what.
- A thing the old gear was holding (the sack's load, the backpack's extra two) is put down when the gear is replaced.
- The gear isn't lost when you're nicked.
- The gear isn't drawn on your bean yet.

## Blake's answers for the weapons
13. Using one: it goes in your hands. 14. Uses: one each, very cheap. 15. On the police: yes, all of them.
16. Your own peels and marbles: they can get you after a second.

## Stage 2: DIRTY TRICKS (done)
| # | Thing | Price | How | What it does |
|---|---|---|---|---|
| 1 | BANANA PEEL | $10 | throw (hold click) or drop (G) | after 1 s at rest: the next one to step on it is down 1.2 s and spills |
| 2 | BAG OF MARBLES | $15 | throw or drop | a 1.5 m patch for 15 s: everyone who runs over it is down 1.2 s |
| 3 | LOADED RUBBER CHICKEN | $15 | click | one swing, 1.6 fists' reach, floors the nearest in front for 1.6 s |
| 4 | AIR HORN | $15 | click | players within 7 m stagger 1 s and drop what they hold; pedestrians within 12 m take fright |

Six of each a day. Every number is in `TRICK_FX` in `rebuild/src/sim/gear.ts`.

Decisions I made that Blake may want changed:
- Using one on a cop: a peel, the marbles or the chicken counts as punching him (heat +2); the horn near one is +1.
- A weapon can be knocked out of your hands and picked up by someone else, and a laid peel can be picked up again.
- A weapon can go in the SWAG SACK like any hand-sized thing.
- Purchases at DIRTY TRICKS aren't announced; RITA's are.
- Pedestrians don't slip on peels or marbles yet.

## Questions for Blake
1. Are the prices right, now that a weapon is one use: $10 to $15, against a low shop item selling for $10 to $45?
2. Should pedestrians slip on peels and marbles too?
3. Should a second weapon fit in a pocket, or is one in your hands the limit (plus the sack)?
4. Should the gear show on your bean (a backpack on your back, skates on your feet)?
5. Should being nicked cost you your gear?

## Blake's answers (after stage 2)
- Pedestrians slip on peels and marbles: yes. Gear shown on your character: yes. Being nicked costs you your gear:
  yes. Announce the dealer's sales: yes. (All done: CHANGELOG "RB15 (tweaks)".)
- The trolley: you push it and it's a thing in the world; it holds one heavy thing and three hand-sized; a punch
  tips it over; anyone can wheel it away; useless on stairs and grass; cars send it flying.

## Stage 3: THE SHOPPING TROLLEY (done)
RITA sells it: key 8 on her card, $300, one a day, three in a match at most. Every number is `TROLLEY` in
`rebuild/src/sim/gear.ts`.

| Rule | How it works |
|---|---|
| You push it | It's wheeled out with your hands on it, 1.15 m ahead of you. **R** lets go or takes the handle. Pushing: 85% speed, no jumping, sliding, dodging or punching. |
| It holds one heavy thing and three hand-sized | While pushing, **E** on loot puts it straight in the basket. By a parked one, **R** puts in what you hold. Small things still go in your pockets. |
| It's a thing in the world | The load stays in the basket when you let go. Anyone can lift things out with E. Banking at your fort banks the load of the trolley you're pushing. |
| A punch tips it over | The load goes flying, its pusher staggers 0.6 s, and it lies on its side for 4 s. |
| Anyone can wheel it away | There are no owners: R on any trolley that's on its wheels with nobody on it. |
| Useless on stairs and grass | 40% speed on the roundabout's grass; you lose your grip on the second stair. |
| Cars send it flying | A car tips it and knocks it down the road at 11 m/s. |

You also lose your grip when you're knocked down or nicked.

Decisions I made that Blake may want changed:
- You can sprint with it (at 85% of your sprint).
- The police and shop staff ignore a trolley; loot in it isn't "carried", so a low-shop keeper can't knock it out.
- Weapons from DIRTY TRICKS can ride in it. They aren't banked with the rest.
- A trolley bought on day 1 is still there on day 2; RITA's fresh one makes two (three at most).

Known limits:
- A trolley is solid to players (Blake's call) but cops, staff and pedestrians walk through it.
- Your own trolley takes a moment (your ping) to appear on the handle after you press R.
- The match can hold 255 loose things and has 213: the count is sent as one byte. To grow before more loot is added.

## Blake's answers (after stage 3)
- Slides tip it: yes (done). Make it solid: yes (done, for players). Price: keep $300, one a day.
- Next: cop cars and tasers (`docs/rebuild/RB16-cop-cars.md`).
