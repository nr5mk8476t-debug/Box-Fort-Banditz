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
