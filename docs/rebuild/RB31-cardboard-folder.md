# RB31: THE CARDBOARD FOLDER (TAB), the wishlist, HOW TO WIN

Blake's brief (2026-12-24): one folder with exactly three pages, so a friend who has never played understands the game from it. Design A.

**Two things the brief leans on had not arrived when this was built:** the three reference pictures (MY STUFF, MY FORT, HOW TO WIN), and an earlier RB31
gameplay and economy brief. It was built from his written description of Design A. Every price, target and rate is read from the shared rules, so a new economy
(his examples: a $45 drill, a $5,000 win) will show in the folder by itself. When the pictures come: compare proportions, colours and the headings' lettering.

## What is where
| File | What it does |
|---|---|
| `src/box.ts` | the window: opening, closing, one click listener, keys, and the two tills (PENNY, STEVE) |
| `src/ui/folder.ts` | the three pages as text. Pure: a `Stand` goes in, a page comes out (`test/track.test.ts` runs all of them) |
| `src/ui/track.ts` | the wishlist's sums: `needsOf`, `bestScrap`, `wanted`, `sums`, `afterBuild` |
| `src/ui/art.ts` | the drawings (rocket, podium, chest, empty pockets, empty fort): SVG in code, a few hundred bytes each |
| `src/box.css` | the look, sized from `--fold` (the window, and the player's INTERFACE SIZE) |
| `src/render/portraits.ts` | small pictures of everything (one sheet), the six forts (one sheet), and `bigPic`: a large one, taken the first time you inspect a thing; 40 kept |

## The rules worth knowing
- **Tracking is private.** `track` in `main.ts` is never sent. A rematch clears it. After a build it carries on with the next fort; once level 5 is up it turns to
  the money. Level 6 can still be tracked by hand.
- **Owned, could be, still to find** are never added together. A drill in the stash is not metal: the page says "Scrap your Power Drill".
- **A gold star means "your fort needs this".** So a LEGENDARY's own mark is now a crown. Stars in the world: the nearest four in sight within 6 m, only while tracking.
- **FIND ... buttons only show the way.** They shut the folder and set `track.errand`; the guide sends you there unless something is more urgent. No business can be done from the street.
- **The guide with a tracked fort** says SCRAP before SELL, so it never tells you to sell what your fort needs.
- **What you're worth** (`worthOf` in `sim/wealth.ts`) is now ONE sum, used by the host's final count and by HOW TO WIN.
- Keys: 1, 2, 3 turn to a page, arrows move about, Enter presses; Z held shows everybody's scores; J rolls up the tracked list.
- The HUD: cash and fort level once each, one line for who is in front, scores on Z. Inside the folder the clock, the police stars, messages and the banking bar stay in front.

## Numbers (this machine, which draws in software: only compare them with each other)
| | RB30 | RB31 | Budget |
|---|---|---|---|
| Most triangles / draws in the stress test | 605,485 / 103 | 584,615 / 104 | 700,000 / 250 |
| Sampled memory peak | 365 MB | 349 MB | 400 MB |
| Graphics card memory | 387 MB | 393 MB | 512 MB |
| 99th-percentile frame / worst | 633 / 817 ms | 650 / 883 ms | |
| Host's step | 0.20 ms | 0.22 ms | 2 ms |

The frame differences are within what two runs of the same build vary by here. The folder at 1920 x 1080 with 120 things banked: opens in 8.5 ms (2.8 with nothing), a page turns in 3.2, a
thing is inspected in 1.9 (medians). After hundreds of each: memory 35.4 -> 35.5 MB, page elements, listeners, meshes and pictures all level. The folder never costs a frame while nothing changes.

## Tests
- `test/track.test.ts` . Whole suites: yard 189 pass, 14 fail; city 323 pass, 32 fail: the same failures as RB29.2 and RB30, none new.
- `tests/rb-ui-shots.mjs` `PART=box|more|counters|hud|end`: Blake's acceptance tests 1 to 12 and his pictures, at 1280 x 720, 1366 x 768, 1920 x 1080, 2560 x 1440, 3440 x 1440 and
  3840 x 2160 (box, more, counters); `UI=0.8` and `UI=1.35`.
- `tests/rb-folder-perf.mjs` (test 13). `tests/rb-folder-net.mjs` (test 14): THREE real browsers over WebRTC on one machine. Not remote players.
- `rb-rich-net`, `rb-match-shots`, `rb-square-play` (stash, shops, card), `rb-firstuse` (still no shader built in play).

## Found and mended on the way
- The goal note piled up shop names ("Try A. Try B. Try C."): from RB30.
- Seventeen things with no model yet (the police station's, the dirty tricks) had blank pictures: from RB30. Now a drawn icon.
- Penny's till came out tilted, its names scrambled (a style shared by accident); the last page's "LEVEL 6 / 5".

## Not known, or left
- Whether a stranger understands it in a minute: only a stranger can say.
- "Reduced motion" follows the computer's own setting. The game's own camera setting is on for everybody, so using that would have switched the folder's animation off for everyone.
- Choosing a pathway is not built; the three future cards can't be pressed.
- The three future ways to win have drawn pictures. When one is built, its card becomes a real one (`SOON` in `folder.ts`).
