# RB32: NIGHT RAIDS AND THE SAFE

Built overnight from Blake's Fort Wars brief (`RB23-brief.md`, parts 4 and 7) while he slept. It is on its own branch: if he doesn't like it, nothing else is touched.

## The rules
| Rule | Number | From |
| --- | --- | --- |
| When | night only, in a match; not in sudden death | his brief: "rival forts are protected by day" |
| What | anything on show on a rival's shelves or floor. Taped crates stay shut | "It must be stealable" |
| How | E, then five seconds within 0.6 m of where you started, hands free (or a pocket, for small things) | "five uninterrupted seconds with a bar; moving off or being knocked down cancels" |
| Then | it's in your hands: home, ten seconds, yours. At the bell it is lost like anything else | "carry it home and bank it as usual" |
| Winning it back | floor the thief and it falls; pick it up; bank it | "the owner can win it back" |
| Two thieves | the second gets nothing while the first has hands on it | "no two thieves on one thing" |
| The most in a night | **three things from any one fort**, whoever takes them | **mine**: at five seconds each, a night is long enough to empty a fort |
| The safe | 2, 2, 3, 4, 5, 6 things by fort level; put in and taken out only from home; not from under a thief's hand | "2 protected slots to start, then 3, 4, 5, 6" |
| Dropped out | not robbed | mine |

## What you see and hear
- **Thief**: "LIFT ANN'S GOLDEN TAPE MEASURE", the bar, "Stand still. They've heard you", then GOT IT.
- **Owner**, wherever they are: an alarm, BREAK-IN, who and what, and the arrow points home. After a theft it points at the thief for eight seconds.
- **Everyone near the fort** hears the alarm. TNN has a bulletin after a theft (never where the thief is).
- **The guide** suggests the fort most worth a visit when you're empty-handed at night with time to get there.
- What's in a safe is not on the shelf on anybody's screen, and the count sent to other players doesn't include it.

## Not known
- **Whether it's fun, and whether five seconds is right.** Nobody has played it. The first things to change are in `sim/raid.ts`: `secs`, `perNight`, `SAFE`.
- What it does to match length. The economy simulator doesn't model it.
- Forts have no defences yet beyond being there and the safe. The brief's fort traps (part 8) are the natural next step.

## For Blake
1. Five seconds, three things a night: right?
2. Should the alarm be there from level 1, or something you earn with a better fort?
3. Which four traps first? His list: The Unwelcome Mat, The Slippery Mortgage, The Sticky Situation, The Divorce Bell, The Sprinkler of Shame, The Cardboard Decoy, The Banana Security System, The Boxing Day Special, The Emergency Chicken, The False Floor.
