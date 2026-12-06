# The rebuild, M2: the technical prototype (RB1, 2026-12-06)

One small yard that proves the new stack: three.js, the shared movement rules, browser hosting over WebRTC, one
carryable item with exactly one owner, and a reconnect. It's in `rebuild/`. The old game is untouched.

**Play it:** `https://box-fort-banditz.pages.dev/v2/` (HOST A YARD, give your friend the room code; or ON MY OWN).
The matchmaking server is the free one, so the first HOST after a quiet spell can take about a minute to wake up.

## What's in it
- **The yard:** a fenced lot with the box fort, the SELL stall and its ring, crates to climb, THE GOLDEN DUCK on its
  plinth, two banana peels, lanterns, day and night (N).
- **The look is B** (Blake, AS2): painted cardboard with rubber-hose people. The Bandit, the duck and the fort are the
  asset workshop's models (`assets/viewer/public/models/options/card/`), read from where they're built, drawn with the
  workshop's shader brought into the game (`rebuild/src/render/look.ts`). The rest of the yard is merged into one mesh
  in the same paint.
- **The Bandit moves.** The workshop's model is a statue with no skeleton yet, so the skeleton is added at load
  (`rebuild/src/render/bandit.ts`): each vertex goes to a bone by where it sits on the statue. Poses: idle, walk, run,
  carry, crouch, slide, in the air, flat on the back. This is a stopgap until the workshop exports a rigged Bandit.
- **The rules** (`rebuild/src/sim/`): a small deterministic `Sim`, 60 steps a second, seeded. Movement is the old
  game's tested `stepMovement`, unchanged (Blake: the full move set).
- **The duck** follows one ownership state machine: in the world, held by one player, sold, back in the world. Only
  the host moves it between states.
- **Grab ties** (Blake: the fair window): grabs landing within 0.15 s of each other count as the same moment; the
  closest hand wins, then a seeded coin. The window stretches (up to 0.4 s) to cover the slowest player's measured
  connection, so the host's zero lag doesn't win races.
- **No double rewards:** every action carries the sender's sequence number and is applied at most once; cash is paid
  only on the held-to-sold step.
- **Networking** (`rebuild/src/net/`): the game talks to a `Link` (`transport.ts`). Today a Link is an in-memory pair
  (the host's own player; every headless test) or a WebRTC data channel (`rtc.ts`; the Colyseus server's existing
  `signal` room only introduces the players). A dedicated server later is a third kind of Link running the same
  `HostSession`.
- **Prediction:** your own player moves the instant you press a key; the host's answer carries your full movement
  state, so an undisturbed player is never corrected. Everyone else is drawn 100 ms in the past, smoothly.
- **Reconnect:** a dropped player's seat, place and cash are held for 120 s; what they carried is put down. Their
  browser reconnects by itself; reloading the page gets the same seat back too.
- **The banana peel and the pratfall cam:** step on a peel and you're down for 1.2 s, then can't be knocked down for
  2.5 s. The slip is predicted on your own machine. The camera pulls back to third person while you're down (P turns
  it off; the setting is remembered).
- **The overlay** (F3): frame p50 and p99, JS time, meshes, draws, triangles, memory, network KB/s, round trip,
  corrections, the host's tick time, each marked against its budget.

## Art options
The M2 brief asked for three in-engine art options. The asset chat did that step (AS1: three looks of the same
assets) and Blake chose B there (AS2), then asked this prototype to use those assets and the human Bandit. So the
prototype has the one chosen look; my own three variants were dropped rather than kept beside it.

## Tests (2026-12-06; only what ran)
| Test | Result |
|---|---|
| `npm run rb:test` (headless, 24 tests) | 24 passed |
| `npm run rb:typecheck` | clean |
| `node tests/rb-e2e.mjs` (two browsers over WebRTC, 0 ms) | 38 passed, 0 failed |
| `LATENCY=110 node tests/rb-e2e.mjs` | 39 passed, 0 failed |
| Old game: `npm test` | 382 + 40 passed |
| Old game: `npm run typecheck` | clean |
| The site build (`npm run build --workspace client`) | builds; `/v2/` hosts a room, `/` still serves the old game |

Not run: the old game's smoke tests, draw budget and browser e2e (nothing in `client/src`, `server/` or `shared/`
changed; `client/package.json`'s build script gained the `/v2/` step).

What the headless tests cover: one owner in every arrival order; the closer hand wins at 0, 110 and 360 ms; 300 races
at random latencies with jitter; a four-player fuzz of 20,000 ticks with repeated and old action numbers; a sell sent
five times and replayed after a reconnect pays once; zero prediction corrections at 0, 110 and 250 ms; the peel; the
seat hold and its expiry; a fifth player is told the yard is full; under 30 KB/s a player.

**One failure on the way, kept as a test:** with the window fixed at 0.15 s, a 110 ms run on this slow box (real
round trip about 390 ms) gave the host a race the friend was closer for. The window now follows the measured
connection.

## Budgets (per frame, the worst view, 1920x1080 on Blake's PC) and the prototype against them
`rebuild/src/budget.ts`. Set for the FULL city with many stores and NPCs in view.

| | Budget | Why | Prototype (2 players) |
|---|---|---|---|
| Frame, 99th percentile | 20 ms | 60 FPS with room | not measurable here (software rendering) |
| Meshes drawn | 250 | the old engine cost about 7 µs a mesh on Blake's PC; 250 leaves the frame mostly free | 7 |
| Draw calls | 250 | as meshes | 6-7 |
| Triangles | 700,000 | a gaming GPU's comfortable range at 1080p | 19-34 thousand |
| Network, each way | 30 KB/s | M1 proposal | 5.7 down, 1.0 up |
| Textures | 64 MB | | 3.0 MB |
| JS heap | 250 MB | | 13-30 MB |
| The host's step | 2 ms | every NPC included | 0.04 ms (no NPCs yet) |
| Load to first frame | 4 s | M1 proposal | assets 10-35 ms, build 140-200 ms on this box (local files) |
| Download | 5 MB | M1 proposal | 1.6 MB before gzip (JS 236 KB gzip, models and grain 765 KB raw) |

The posed yard (4 Bandits, the duck): 10 meshes, 10 draws, 78.9 thousand triangles by day; 11 meshes, 12 draws at
night (`screenshots/rb1/draw-costs.json`).

**A crowd** (`?solo=1&npcs=N`, Bandits walking in circles, 960x540):

| Bandits | Meshes | Draws | Triangles | JS a frame |
|---|---|---|---|---|
| 0 | 6 | 6 | 18,680 | 0.47 ms |
| 30 | 36 | 29 | 365,020 | 1.12 ms |
| 60 | 66 | 46 | 621,120 | 1.98 ms |
| 120 | 126 | 106 | 1,524,360 | 4.28 ms |

**What this says, before going further:** meshes and draws scale fine (one each per Bandit), but the Bandit is 7,520
triangles and its built-in outline doubles that to 15,040. Sixty in view is already 620 thousand, close to the whole
budget. "Heaps of NPCs" needs a low-detail Bandit (about 1,000-1,500 triangles, no outline) beyond roughly 12 m. That's
a request for the asset workshop. The outline in the same draw (rather than a second draw, as in the viewer) is the
right trade for Blake's PC: draws are the scarce thing, triangles are not until a crowd.

**All frame times above are from a test box that renders in software. They are relative only.** Meshes, draws and
triangles are exact.

## Limitations
- One yard, one item. No cops, shops, day cycle, banking or rounds: that's M3.
- The load-time skeleton is approximate: the gloves and shoes are rigid, shoulders pinch a little. First person shows
  no hands or body of your own (only what you carry).
- If the host closes their tab the match ends (the friend is told). Host migration is a later goal.
- Friends behind very strict networks may need a relay (TURN); none is set up.
- The models aren't compressed or welded yet (workshop's list).
- The grab window's size comes from live measurements, so a replay must log it; no replay log exists yet.
- The signs are painted in the browser at load (a few ms); M4 bakes them.

## Run it here
```bash
npm run rb:test && npm run rb:typecheck
(cd server && npx tsx src/index.ts)                        # matchmaking, port 2567
(cd rebuild && npx vite build && npx vite preview --port 4183)
OUT_DIR=screenshots/rb1 node tests/rb-e2e.mjs              # then again with LATENCY=110
OUT_DIR=screenshots/rb1 node tests/rb-shots.mjs            # the posed screenshots and draw costs
```
