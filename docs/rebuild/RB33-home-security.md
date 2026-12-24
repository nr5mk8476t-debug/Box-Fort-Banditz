# RB33: HOME SECURITY

Built overnight on top of the night raids (RB32), from part 8 of Blake's Fort Wars brief: "a look you can recognise, a clear trigger, a cooldown or charges, a sound, a funny reaction, a way for the observant to avoid it. No knock-down loops." Its own branch. The raids work without it.

## The four
| | Costs | Does | The way past | Works again |
| --- | --- | --- | --- | --- |
| THE UNWELCOME MAT, in the gateway | $60, 1 rubber | Throws you back out of the gate, on your feet | Hop it, walk round its edge, or go in while it winds up | after 8 s |
| THE DIVORCE BELL, by the gate | $40, 1 metal | Tells the owner who is in, wherever they are | Creep in crouched, and stay crouched | once a visit (20 s away) |
| THE STICKY SITUATION, at the door | $70, 1 fabric | A crawl, no jumping or running, in and out | Jump it | always |
| THE BOXING DAY SPECIAL, before the shelves | $110, 1 rubber, 1 metal | Flat on your back, everything you carry goes flying | Crouch: it goes over you | after 15 s |

- **Night only, and never its owner.** By day a rival's fort is just somewhere to walk past.
- **Room for 1, 1, 2, 3, 4, 4** by fort level. Early on it is a choice. By level 5 you can have all four, so an early choice is never one you regret.
- The mat only works on people coming IN: on the way out it would be a lift home for the thief.
- Everything avoids a loop: after any knockdown nobody can be knocked down again for a while (the game's own rule), on top of the waits above.
- What you spend counts towards what you're worth at the end, like the fort itself.

## Why these four
They cover a thief's whole trip (gate, yard, door, shelf) and each is beaten with a different thing your body already does: hop, creep, jump, duck. Nothing new to learn or hold.

## PENNY goes home at dusk
Working on this turned up a hole in RB32: **there was never anything to raid.** PENNY's counter is 25 m from every fort and paid all night, so anyone sensible sold the moment they banked. I taught the economy simulator about raids (`tools/economy-lab.ts raids`, 400 matches a row, four usual players):

| PENNY at night | Won by FILTHY RICH | Typical win | The raider wins (25% is even) | Things lifted | Worth |
| --- | --- | --- | --- | --- | --- |
| open, one raider | 100% | 19:26, round 4 | 25% | **0** | $0 |
| shut, nobody raids | 100% | 19:38, round 4 | | | |
| shut, one raider, 6 in 10 raids go wrong | 100% | 19:38 | 18% | 2.5 | $94 |
| shut, 4 in 10 go wrong | 100% | 19:38 | 19% | 3.7 | $142 |
| shut, 2 in 10 go wrong | 100% | 19:38 | 22% | 5.1 | $192 |
| shut, everybody raids | 100% | 21:14, round 5 | | 3.1 each | $104 |

So she shuts from dusk to the bell. What you bring in at night stands on your shelves for the rest of it, and you guard it, trap it or lock the best of it up. Selling happens at the bell, before the next morning. On the last night there is no selling: what is banked counts at its price, as it always did. PENNY'S COUSIN, at a level 6 fort, never shuts: one more thing level 6 is good for.

**This is a rule Blake hasn't agreed to.** `RAID.pennyShuts = false` in `sim/raid.ts` puts it back. How often raids go wrong is a guess in the simulator, not a measurement.

## Not known
- **Nobody has played against them.** Are they a laugh, or a nuisance? The first numbers to change are in `SNARE_FX`.
- The mat may be too kind to somebody who hops everything.
- The economy simulator doesn't know about home security. A full set is $280 of the $2,000 you need, plus materials.

## For Blake
0. PENNY shut at night: yes or no?
1. Are these the right first four? Still in the drawer from his list: The Slippery Mortgage, The Sprinkler of Shame, The Cardboard Decoy, The Banana Security System, The Emergency Chicken, The False Floor.
2. Should you be able to choose WHERE they go? Today each has one place.
3. All match, or should they wear out so you buy them again?
