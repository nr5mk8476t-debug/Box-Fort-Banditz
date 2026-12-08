# RB8: the city starts to react (2026-12-08)

Built from Blake's answers (recorded in `RB7-twelve-shops.md`), in parts.

## Part 1: the day and night clock
- "3 minutes of day and 1 minute 30 for night time." `rebuild/src/sim/clock.ts`: `CLOCK = { day: 180, night: 90 }`.
- Worked out from the match's tick, so every player has the same time and nothing extra is sent.
- The HUD card shows "DAY 2 · 1:07". "NIGHT FALLS" and "MORNING!" pop up at the change.
- `?night=0` or `?night=1` pins the time. The yard map has no clock.
- Nothing plays differently at night yet. Raiding forts is a later update.

## Part 2: shop staff that react ("depends on the class")
The host runs the staff (`rebuild/src/sim/staff.ts`); the numbers are `STAFF` in `sim/tune.ts`.

### What they notice
1. You TAKING something while one of the shop's staff can see you (where you stand, not the shelf).
2. You CARRYING one of their things in your hands across their sight, even if nobody saw you take it.
3. Not what is in your pockets: once a small thing is pocketed out of sight, it is hidden.

They see 120 degrees wide and 16 m far, and not through anything taller than their eye line: the same sight check
the floorplan tests use.

### What they do
| Class | Shops | Reaction |
|---|---|---|
| Low | Screw Loose, Plug & Pray, Wheelie Dodgy, Off Your Rocker | The keeper shouts and comes after you himself. |
| Mid | Spin & Sin, Bass & Disorder, Board Silly, Bolt From the Blue | The keeper stays put and calls it in: HEAT +1. |
| High | Ticked Off, Carat & Run, Sofa So Good, Rich Sounds | The alarm goes off (HEAT +2) and the guard comes after you. |

### The chase
- Speed 7.6 m/s: faster than your walk (6.67), slower than your sprint (10.81). With hands-sized loot you can
  outrun him; with a heave or a drag you can't sprint, so you drop it, dodge him round the fixtures, or get a friend.
- If he gets within about a metre, what you carry is knocked out of your hands (and one thing from a pocket) and you
  stagger for half a second. It lies on the floor for anyone.
- He gives up when: you drop everything of his, you get more than 2.2 m outside his shop, or 8 seconds pass.
- **Punch him** and he sits on the floor for 3.5 seconds. You need empty hands to punch, so the thief needs a friend
  (or drops the loot, punches, and grabs it again).
- The same shop won't raise a second fuss about the same player for 6 seconds.

### Heat
- 0 to 5, shown on the HUD card as stars once you have any. Only mid and high shops raise it.
- Nothing spends or uses heat yet: it is what the cops will come for (next part).

### Network
Only staff who are off their posts are sent (20 times a second, about 30 bytes each), plus one message when they
get back. A full chase for two players added under 1.5 KB/s in the test (budget 30 KB/s).

### Tests
- `test/staff.test.ts` (6): the low chase and knock-out; what is and isn't seen (out of sight, pockets, carried into
  sight); drop it, leave the shop, punch him; mid and high reactions and the heat cap; every keeper and guard in the
  game can walk from their post to their front door; the whole thing over a 110 ms link for two players.
- `test/clock.test.ts` (2).
- Browser: `node tests/rb-clock-shots.mjs <dir>` and `node tests/rb-staff-shots.mjs <dir>`.

## Not done yet (in this order)
1. **Shutters** on the high shops. Blake asked for "alarms and shutters"; the alarm and the guard are in, the
   shutters are not. A shutter is a wall that appears mid-match, and every player's movement prediction has to agree
   about it: it needs doing carefully, with a rule that nobody can be trapped.
2. **Cops, jail and the lock-picking game** (as in the old game), and the police station. Waiting on where the
   station goes.
3. **More passers-by who react.**
4. Heat cooling off over time; staff remembering a thief who comes back.

## Known limits
- Staff keep to their own shop floor. They stop at the door.
- A chasing keeper walks through other players and loose loot (he follows the floor plan's clear paths only).
- Others see a chasing keeper about a twentieth of a second behind the host.
- Staff have no voice lines, only the old game's grumble sound, the whistle and the alarm.
- Not judged by a person yet: the keeper's speed, how far he follows and how long he stays down are first guesses.
