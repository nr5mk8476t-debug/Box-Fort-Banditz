# RB36: ROOM, AND RUDER RIVALS (overnight, 2026-12-25)

For Blake. Branch `claude/rb36-room-and-rivals`, on top of RB35.1. NOT merged. No new shop, no new way to win and no change to the look: those are your calls.

## What changed
1. **A shop's own picture is only on the graphics card near that shop** (`render/picture.ts`). BOWL MOVEMENT and BEARLY LEGAL each kept a big one there all match. Now there is a quarter-size copy everywhere, and the full one comes in, a slice a frame, from 72 m and goes again past 92 m. Compared with RB35.1 pixel by pixel in six views: 0.3% of pixels differ at worst. Every future shop with its own picture should use it.
2. **Rivals throw things.** Something worth $45 or less, off the top of their pockets, at somebody they're chasing, or somebody passing with their arms full. They stop, wind up as long as you have to, and aim where you will be. About two a match.
3. **Some of them buy a rubber chicken.** Sticky Vicky mostly, Mad Mavis half the time, for the going price, late in the afternoon. It does to you what yours does to them. Used about once every three matches.
4. **Six goods that could never turn up now can:** the tool set, the combo kit, the box of hinges, the chain hoist, the bass guitar and the pinball table. They only fitted sideways, or by a finger's breadth. Still can't: the toolbox, the cable reel, the plunger, the copper pipe, the shower set and the giant giraffe. They need a place of their own on a floor.
5. **"Running slowly?"** Under 42 frames a second for 12 of 15 seconds, the game says once which graphics setting would help. It never changes the setting itself (`src/slow.ts`).
6. **Rivals who didn't come after you** (an old bug). Hit or robbed on their way to a shop, a rival said "right!" and then walked to the shop anyway: the route it had asked for arrived late and it followed it. Now a search for somewhere they no longer want to go is dropped (`findWays` in `cops.ts`). Punches a match between four rivals: about 80 to 90 before, 118 now. **They'll feel more aggressive.** `temper` in `rival.ts` is the knob if it's too much.
7. **67 drawing calls the graphics card refused** while loading: the shadow maps weren't there yet when the first things looked at them. Nobody would have seen it. It's none now.

## Balance
The finished version, 32 matches between four rivals: 26.6 minutes in the middle (26.5 before), 29 of 32 won by getting Filthy Rich, 3.3 thefts a match, 2.4 throws, the books right every time. That is a small set: it would show something badly wrong, not a small shift. The host's old corner (north-west) is still the worst place to start: 2 wins of 32. That needs a shop near it.

## Tests
On the finished code: 236 unit tests on the yard, 249 on the city, 60 in the Central Square group, none failing. In the browser: the end-to-end run (64 of 64; 65 of 65 with 110 ms of delay), wins and rematches, raids with two and three players, the folder with three, seats, rivals, wind-up, shaders (none built during play), and the new pictures check. All on one computer, drawn in software or not at all.

| Stress tour | RB35.1 | RB36 | Limit |
| --- | --- | --- | --- |
| Graphics memory, today's city | 405 MB | 385 MB | 512 |
| Graphics memory, packed future city | 483 MB | 464 MB | 512 |
| Triangles, today / packed | 605,000 / 722,000 | 605,000 / 724,000 | 700,000 |
| Browser memory, uncleared peak, today | 218 MB | 248 MB | 400 |

The browser-memory figure is a dozen samples of memory not yet tidied, so it moves about by luck: 267, 218 and 248 in three rounds.
Three tests changed: two that depended on one roll of the dice now play more matches or go on longer, and one allows for the bell standing people on their own mats.

## Looked at and left
- **Loot in far shop windows** is the dearest thing in the packed city's worst view. Its outline is still about half a pixel wide where dropping it would help, so you might see it go. Your call.
