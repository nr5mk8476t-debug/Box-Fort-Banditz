# Box Fort Banditz rebuild: Milestone 1, audit and technical proposal (RB0, 2026-12-05)

Status: **a proposal, waiting on Blake's answers (section 9).** Nothing in the game has changed. This file is written so
another assistant (e.g. ChatGPT) can review it without the chat.

Sources read: `CLAUDE.md`, `CHANGELOG.md` (TR4 down to R14), `docs/design-decisions.md` ("Locked by Blake", the tech
stack, TR1-TR4), `docs/game-loop-plan.md`, `docs/perf-budget.md`, `docs/trashington400/roadmap.md`,
`screenshots/tr4/README.md`, `shared/src/loop/catalog.ts`, `client/src/p2p/hostRoom.ts`, the code's size by file.

**Not seen:** the four art-direction images (A Chunky Toy Town, B Painted Cardboard Chaos, C Comic Book Mayhem,
D Rubber-Hose Rascals). They didn't reach this session. Section 5 is based on their names and the brief. Its verdict
can change once the images are in `docs/rebuild/art-options/`.

---

## 1. What's worth preserving

**The premise.** Four rival bandits in cardboard forts in the middle of a scrappy city. They race from rags to Mayor by
stealing ridiculous things, out-running cops and robbing each other at night. It's competitive rather than co-op, so
**betrayal is the core fun** (Blake's own priority list: 1 betrayal chaos, 2 police chases, 4 fort-building fantasy,
5 a short, punchy shop break).

**The comic voice.** Trashington, THE SOGGY SHAMROCK, Seamus O'Shortly, DON BINNIE, PRESIDENT DUMPSTERFIRE, the golden
toilet seat, a smelly fish delivered to MAISON PONG. The names and jokes are the game's best asset and cost nothing
to render.

**Systems that already work and should carry over:**

| What | Where | Why keep it |
|---|---|---|
| One deterministic rules engine shared by host, server and tests | `shared/` (`World`, seeded `makeRng`, 60 Hz `SIM_DT`) | It's engine-agnostic. It's the right foundation for authority, replays and tests. |
| Own-player prediction and reconciliation; others interpolated | `localSession.ts`, `main.ts`, `p2p/sync.ts` | Movement feels right under 110 ms of lag (tested). |
| The loop as data | `shared/src/loop/` (catalog, fort, aura, quests, security, mayor) | Balance can be tuned without touching code. Banked items are records, never world objects. |
| The 400 m Trashington plan and the roundabout park | `trashington400.ts`, `testmap.ts` | Blake approved the size and timing (TR3). |
| Measurement habits | `draw-budget.mjs`, `perf-compare.mjs`, two-browser e2e with `LATENCY=110`, the BENCHMARK route | These are rare, and valuable. |
| The lesson from R12.8 | `perf-budget.md` | On Blake's PC the frame follows **meshes drawn (~7 µs each)**, not draw calls. |
| TR4's approach | `parkKit.ts` | One atlas, merged meshes, hidden collision boxes, painted light pools rather than real lights. |

## 2. What's brittle or expensive

- **Monoliths.**
  - `cityRenderer.ts` (6,967 lines), `city.ts` (3,525), `arenaScene.ts` (2,432) and `world.ts` (2,400).
  - `main.ts` (1,545) mixes input, UI, networking and rendering.
  - These are hard for any assistant to change safely.
- **Geometry is code, not assets.**
  - Every building, prop and character is built from primitives in TypeScript.
  - There's no editable source an artist (or ChatGPT) can open, no proper UVs or pivots, no LODs.
  - This is the main reason it still reads as boxes.
- **Load time and memory for a small scene.**
  - The park test loads in 5.3 → 6.9 s, with 126 MB of textures, 142 materials and 60 textures.
  - TR4's atlas is painted in the browser at load (+1.6 s).
- **The network schema is full.**
  - The player view is at Colyseus's 63-field limit.
  - The loop state rides as JSON inside one string field (`World.loopJson`).
  - Snapshots aren't delta-compressed per field or filtered by interest.
- **Host failure.**
  - Online games run in the room creator's browser (Phase 4.6).
  - If the host closes the tab, the match ends. There's no migration.
  - The host also plays with zero latency, which is unfair in chases and tugs.
- **Several maps at once.** The old 940 m city, the `?map=test` 400 m map and the Queens plan data all live in the same
  code paths. `canonBoxes` silently drops fields on one map and not another.
- **Characters.**
  - Even skinned into one mesh, the proportions and animation are stiff.
  - The comedy (stumbles, carrying strain, pratfalls) is barely visible to other players.

## 3. Decisions that have changed since the older documents

| Older document said | Newest decision |
|---|---|
| Match ~25-30 min; scavenge ~3 min; finale defends the fort (Locked by Blake, 2026-09) | R14: 8:00 scavenge + 2:00 PREP, **up to 8 cycles (~80 min)**; the mayor finale is a city-wide campaign (handshake, posters, goofy tasks, speech). |
| Colyseus authoritative server (tech stack, 2026-09-25) | Phase 4.6: the creator's browser hosts over WebRTC; Colyseus only for matchmaking (`?net=server` still works). |
| Thick ink outlines everywhere | TR3: no outline on the test map (cheaper; Blake's references have none). |
| 940 m city → Compact Queens 408 m → 500 m | **400 x 400 m with a roundabout park, 8% faster on foot** (TR2/TR3). |
| WANTED screen | Removed (C5c.1); bounties and citizen's arrests instead. |
| No shops until the park is approved | Still true: TR4 waits on Blake's verdict about the park section. |

**I'll flag one conflict rather than resolve it myself:** 8 cycles is close to 80 minutes, about three times the
locked 25-30 minutes. See question Q6.

---

## 4. The engine: shortlist and recommendation

The rebuild keeps **TypeScript + Vite + the shared deterministic sim** whatever renders it. The choice is the renderer,
the network authority and the asset pipeline.

| | Babylon.js 9 (current) | three.js (r17x, WebGL2 + WebGPU renderer) | PlayCanvas engine (open source) | Godot 4 web export |
|---|---|---|---|---|
| Download | Large core; tree-shaking helps a little | Small core; you pay for what you import | Small/medium | Big WASM runtime; slow first load |
| Per-object CPU cost | Measured ~7 µs a mesh on Blake's PC (scene graph, matrices, material binding) | Lower per object; `InstancedMesh` / `BatchedMesh` put many objects in one draw | Low; strong batching; built for mobile web | OK, but the web build is its weakest platform |
| Built-ins | Lots (inspector, Havok, GUI, node materials) | Few: we choose the pieces | Medium | Lots, but in an editor, not in code |
| Assets | glTF | glTF (the best-supported path) | glTF; its editor is a hosted service | Its own scenes; glTF import |
| Maintainability by another assistant | Good, and the existing code is in it | **Best:** the most examples, docs and LLM familiarity | Fewer examples | Code plus editor scenes, harder to diff |
| Licence / cost | Apache 2.0, free | MIT, free | MIT engine; the editor is a paid service above its free tier | MIT, free |
| Cost of switching | None | Rewrite the renderer. It's largely being replaced by real assets anyway; `shared/` stays. | Same as three.js | Rewrite everything, including the sim. Rejected. |

Unity and other native engines with web export were left out: they're too large to download, have threading problems
in the browser, and Unity has licence terms to manage.

**Recommendation: three.js for the rebuild's renderer, decided by a measured bake-off, not on taste.**
- Why: the bottleneck we measured is CPU per object. three.js's batched and instanced meshes attack it directly.
- Its core is a fraction of the download.
- It's the easiest stack for ChatGPT or any later assistant to read.
- **Decision rule (the bake-off in M2a):** the same scene in both engines. It has:
  - one dressed street;
  - four forts;
  - 24 animated characters;
  - 300 loot items;
  - night lights.

  We measure on Blake's PC and a modest laptop. **Switch only if three.js is ≥25% cheaper in median CPU frame time, or
  its download is ≥40% smaller to first playable, with no worse 99th percentile.** Otherwise stay on Babylon, fix the
  architecture, and keep the existing code. (Version numbers and feature status are checked against the current docs
  when the bake-off is built.)

**Physics:** no general rigid-body physics in authoritative gameplay. The shared sim keeps kinematic capsules against
boxes, plus scripted motion for items (carry, throw arcs, slides) at 60 Hz. It's deterministic, cheap and identical on
every machine. Wobble, ragdoll flops and debris are cosmetic only (springs or a small pooled physics budget): they
never decide ownership or hits.

**Network authority: recommend a small dedicated server running the same `World` (Colyseus or plain WebSockets).**
- It's fair: no host advantage.
- It survives any player leaving.
- It allows reconnection.
- The host's CPU and upload stop being a limit.
- Cost: an always-on small instance (about $7-25 a month; Render in Singapore, as already chosen).
- Browser hosting stays as a free fallback for private or LAN games.
- See Q4.

**What changes in the protocol:**
- Binary delta snapshots, and only nearby detail sent to each client.
- Each action carries a client sequence number, and the server applies it at most once. That stops double rewards on
  banking, selling, crafting and theft.
- Items follow one ownership state machine: `world → held(p) → pending(fort) → banked record → sold`. Only the server
  moves an item between states, with a tiebreak by server tick, then by sequence.
- An event log plus the seed lets any match be replayed headless.

---

## 5. Art direction

**My recommendation (assuming the images match their names): B's painted cardboard world with D's rubber-hose
characters, held together by one shared rule set.**

- **Environment (B):**
  - painted, slightly wonky cardboard, tape, pallets, corrugated metal, all from **one or two trim sheets** plus
    vertex colour (dirt near the ground, corner shading baked in);
  - chunky bevelled kit pieces;
  - hand-lettered parody signs on one sign atlas.
  - It's TR4's park kit made reusable, and it renders cheaply.
- **Characters (D):**
  - big readable silhouettes, noodle limbs and oversized gloves and shoes;
  - squash and stretch done with bone scaling (cheap, no blend shapes).
  - Exaggerated poses carry the comedy to *other* players:
    - straining under a giant duck;
    - windmilling on a banana peel;
    - flat on the back for a second.
  - It has to be an original rubber-hose look, not a copy of any existing game.
- **Readability glue:**
  - a thin inverted-hull outline on **characters and carryable loot only** (cheap, and a strong signal), with none on
    the city;
  - loot gets a rim tint by value tier at a distance.
- **Night:**
  - emissive windows and signs;
  - TR4's painted light pools;
  - at most a handful of real lights near the player.

  No real-time global illumination; soft shadows maybe only near the player (Blake's call).
- **Why not the others alone:**
  - A (toy town): the most readable and cheapest, but it loses the scrappy, salvaged identity.
  - C (comic book): halftone and hard inks are costly at full screen and noisy in busy fights.
  - D everywhere: rubber-hose buildings are distracting and hard to make modular.
  - This assessment comes from the option names, not the images (see above).

**Perspective:** stay first person (locked). Two additions keep the comedy visible:
1. Your own body reacts in view: hands strain on heavy loot, the view tips on a slip, the camera wobbles (with a
   reduce-shake setting).
2. A **pratfall cam:** on a knockdown, the camera pulls back to third person for about 1 s so you see your own
   pratfall. You're stunned during it anyway, so you lose no control.

---

## 6. Gameplay improvements

**A starting set of five mechanics that combine with each other:**
1. **Carrying in tiers:**
   - pocket: small items, no penalty;
   - hands: you can't punch;
   - heave: big things, slower, and you can't sprint;
   - **drag**: giant things. You're slow and you leave a scrape trail, and anyone can grab the other end (a tug).

   Wobble is cosmetic; item position and owner are decided by the server.
2. **Drop, throw and contest:** a hit makes you drop what you carry, and the item gets a short "loose" window.
   Simultaneous grabs are settled by server tick. A thrown object is an arc the sim computes, not physics.
3. **Slips and knockdowns with a budget.** A knockdown lasts at most 1.2 s. Then you're immune to knockdowns for 2.5 s,
   and a second knockdown within 6 s is halved. There are no stun chains, and every source has a cue you can see or
   hear: a peel on the ground, a cop's wind-up, a puddle's sheen.
4. **One gadget to start: the banana peel** (crafted from junk). Then marbles or a smoke puff once the first one is
   proven.
5. **Cops who telegraph:**
   - a "?" when they spot you, then "!";
   - a visible wind-up before a tackle;
   - they lose you if you break line of sight long enough;
   - **they trip on hazards too**, which is where the duck scramble comes from.

**Environmental shortcuts:** one vaultable fence or alley per street, which loot that's too big can't fit through.
Small loot goes through the short way; big loot must go the long way round, past your rivals.

**The economy (so cheap junk matters, not just jewellery):**
- Upgrades need **categories** (construction, furnishing, trophy), which R14 already does. Jewellery is worth a lot but
  builds nothing.
- Sal's **WANTED TODAY** pays x2 for silly items, published at the start of each scavenge so routes change.
- Junk crafts into gadgets (peel, posters).
- **The value-density rule:** the bigger an item, the more it pays per trip, but it's slower and more exposed.
  Jewellery goes in a pocket, but every high-end shop has a guard; a giant duck pays the most but has to be dragged.
- A simulated economy check (as in `compact-economy.ts`) must show that a jewellery-only strategy loses to a mixed one.

**Pacing:**
- Keep 8:00 / 2:00 / 10 s banking / 2 safe slots / a 5 s night theft as the starting values.
- Fix the match length (Q6). My proposal is about 3 cycles plus the campaign, around 35 minutes, with the mayor
  threshold tuned to it.
- Short calm beats: the 2:00 PREP, the 10 s bank ring, a 3 s "safe" bubble on your own yard by day.

---

## 7. The smallest prototype that proves fun: "THE DUCK RUN"

It's a single-block map, about 120 x 80 m, that runs in the new stack:
- 2 forts (rising to 4) around a small park with the SELL stall;
- one street with an alley shortcut;
- **one robbable shop**, with pocket loot, heave loot and one **giant golden duck** (drag);
- one cop and banana peels lying about.

A round:
- a 4:00 scavenge with the last 1:00 at night (theft on);
- 10 s banking;
- a 1:00 PREP with one upgrade (HAND TRUCK: drag at walking speed);
- 3 rounds, then a winner on cash.

**It proves the game is fun if**, over 3 playtests with friends:
- encounters average ≥1 a minute per player (logged);
- at least one theft or reversal happens per round;
- players can say why they lost an item;
- Blake wants "one more round".

**It proves the tech if**, at the agreed target:
- 60 FPS with a p99 ≤ 20 ms;
- under 4 s to playable on a broadband link;
- under 5 MB of download for the slice;
- under 30 KB/s a client;
- the two-browser tests pass at 110 ms of latency.

---

## 8. Staged plan (each stage playable, documented, measured)

| # | Milestone | Done when |
|---|---|---|
| M1 | This audit and proposal | Blake has answered Q1-Q9 and chosen the art direction. |
| M2a | **The engine bake-off** | The same benchmark scene in Babylon and three.js. The numbers (Blake's PC plus a modest laptop; download, load, median/p99 frame time, meshes, draws, memory) are in `docs/rebuild/bakeoff.md`. The engine is decided by the rule in section 4. |
| M2b | Technical prototype (`rebuild/` folder, old game untouched) | It loads in a browser with an instrumentation overlay (frame p50/p99, meshes, draws, triangles, memory, net KB/s). Two players move with prediction. One carryable item, with simultaneous grabs settled by the server. Headless tests: one owner always, no duplicates. The two-browser e2e passes at 0 and 110 ms. Disconnect/reconnect works. |
| M3 | The Duck Run (section 7) | The criteria above, plus playtest logs and seeded replays of any bug. |
| M4 | Art and performance proof | A finished character (rigged, about 12 animations, 2 LODs), a fort at levels 1-4, the SELL stall, one shop inside and out, 12 loot items. Day and night screenshots and a short capture. The benchmark is inside the budgets. Every asset has a reproducible source, collision and naming (`docs/rebuild/assets.md`). |
| M5 | Expand in batches | Streets and shops 2-3 at a time; then bosses, the pub and the club as destinations, then the mayor campaign. A budget check runs on every batch. |
| M6 | Full-match testing | Repeated 4-player matches. Memory flat after 5 rounds. A host or server failure is handled. Only then does it replace the default game. |

**Asset pipeline (proposal):**
- Generator scripts in the repo write glTF with real UVs, pivots, LODs and collision boxes. They're reproducible and
  reviewable as code: `assets/src/*.ts` → `client/public/assets/*.glb`, compressed with `gltf-transform` (meshopt +
  KTX2).
- Blender (if Blake uses it, or headless here if it installs) is optional for hand-tuning characters.
- When something can't be made well this way (for example, painted sign art or reference sheets), the gap gets a
  precise ChatGPT brief in `docs/rebuild/asset-briefs/`, never a silent substitute.

**Working model (Blake's instruction, 2026-12-05):** this Opus session is for planning and answering questions. Building
starts in a **new session running Fable 5.2**, given a standalone brief from this document and Blake's answers.

---

## 9. Questions for Blake (each has a recommended default)

1. **The art images.** They didn't reach this session. Can you add them (to the repo, `docs/rebuild/art-options/`, or
   re-attach them)? *Default: I keep the B+D recommendation and confirm it once I've seen them.*
2. **Art direction:** B environments + D characters, thin outline on characters and loot only? *Default: yes.*
3. **Engine:** OK to run the bake-off (M2a, about one round) before committing, with the decision rule in section 4?
   *Default: yes; three.js is the favourite, Babylon if it doesn't win clearly.*
4. **Hosting:** a dedicated small server (about $7-25 a month, fair, no host advantage, survives leavers), or stay
   browser-hosted (free)? *Default: a dedicated server, with browser hosting kept as a fallback.*
5. **Target hardware and browsers:**
   - The second reference machine: a modest laptop with integrated graphics at 1080p?
   - Chrome, Edge and Firefox on desktop?
   - Is Safari or mobile needed? *Default: Safari later; mobile out.*
6. **Match length:** R14 allows 8 cycles (~80 min), but the locked target was 25-30 min. Which? *Default: about 35 min,
   3 cycles plus the campaign.*
7. **Where the rebuild lives:** a `rebuild/` workspace in the same repo, pushed to `main` each milestone, with the old
   game untouched and still the default? Or a long-lived branch? *Default: the `rebuild/` folder on `main`, previewed at
   `?v=2`.*
8. **The pratfall cam:** about 1 s of third person on your own knockdown, and stay first person otherwise? *Default:
   yes, with an option to turn it off.*
9. **TR4 park section:** is it waiting on your verdict, or should it be superseded by the rebuild's art pass? *Default:
   superseded; its approach (one atlas, merged meshes) carries over.*

---

## 10. Blake's answers (2026-12-05, by voice) and the decisions taken from them

| Question | Blake | Decision |
|---|---|---|
| Q1/Q2 art | "You decide... show me a few options. Cartoony, slapstick, goofy." | The builder renders **three in-engine art options** (real screenshots of the same small scene, not generated concepts), recommends one, and goes ahead with it unless Blake objects. The favourite is B+D (painted cardboard world, rubber-hose characters). |
| Q3 engine | "You decide." Rich content: heaps of stores and NPCs. The CPU and draw calls are the concern. | **three.js** (WebGL2) + TypeScript + Vite, with `shared/`'s deterministic rules kept. Reasons: lower CPU per object, `BatchedMesh`/`InstancedMesh` for crowds and dressing, a smaller download, and the easiest stack for other assistants. It's a full replacement, so there's no existing renderer to keep. The bake-off becomes a check inside M2: the prototype's numbers must meet the budgets, and if they don't, that's reported before going further. |
| Q4 hosting | Browser hosting; no server yet; leave it open | The creator's browser hosts over WebRTC; Colyseus is only for matchmaking (as today). The game talks to a **transport interface**, so a dedicated server running the same `World` can be dropped in later. Leaving: seats are held for players; host leaving is reported clearly (host migration is a later stretch goal). |
| Q5 hardware | Friends all have gaming PCs; Chrome and Brave | Desktop Chromium only (Chrome, Brave). The budget is CPU: **meshes and draws per frame**, plus JS time for NPCs. Mobile and Safari are out. |
| Q6 length | About 35 min | About 3 cycles plus the mayor campaign, ~35 min. The timings get re-tuned to fit (in the playtests). |
| Q7 where | On `main`; no one is playing the old one | The new game is developed on `main` in its own folders. The old game stays in the repo as reference until the new one is playable, then it's removed from the default build (git history keeps it). |
| Q8 pratfall cam | "You decide." | **Yes:** ~0.9 s of third person on your own knockdown, with a Settings toggle. |
| Q9 / scope | "A full replacement... adjustments to the city, buildings, all is a possibility." | The city, buildings and stores can all be redesigned. Kept: the premise, the comic voice and names, the content rules in `CLAUDE.md`, the ~400 m compact scale, the loop's shape (scavenge → bank → prep → mayor). |

**Who builds:** a new session on **Fable 5.2** (Blake's instruction); this Opus session answers questions.
