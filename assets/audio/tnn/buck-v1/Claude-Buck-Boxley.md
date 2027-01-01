# Box Fort Banditz | Give TNN a voice

Claude, implement the first playable Buck Boxley broadcast system in the browser game. Buck is the approved Trashington News Network presenter. Voice A is the confident, dramatic New York sportscaster. His greatest gift is reporting a duck crossing like the last ten seconds of a championship game.

## Bring in the pack safely

Work from the latest active browser development branch. The audio branch is based on RB43. Check for newer work before integrating. Keep existing changes and the playable deployment intact. Fetch the branch and import only the audio directory into your integration branch.

    git fetch origin refs/heads/audio/buck-boxley-voice-a-v1
    git ls-tree -r FETCH_HEAD -- assets/audio/tnn/buck-v1
    git restore --source=FETCH_HEAD -- assets/audio/tnn/buck-v1

Check for local edits at the destination before restoring. If using the ZIP, copy audio/ and manifest.json together into assets/audio/tnn/buck-v1/. Keep WAV masters and the preview outside the web build. Check the actual build and public asset paths, especially relative URLs on Cloudflare. Use the existing audio manager, round clock, TNN overlay, recap sequence, room events and saved preferences wherever feasible. Read the current project instructions and tests. Do not migrate engines or rebalance gameplay.

## First playable pass

1. Trace the existing TNN event producers, visibility rules, replication, timer and recap camera. List each manifest event as wired, conditional or unavailable, with its actual code location. The event names in the manifest describe intent. Map them to real game events. Leave unsupported triggers dormant. Never invent a robbery, winner or weather change to use a file.
2. Replace visible presenter references to Brock with Buck Boxley. Preserve stable internal keys and save compatibility. Never reuse an old take that introduces Brock. The manifest lists only recorded files. Missing slots are intentional. Use existing text and timer cues for events without a recording. No runtime speech generation.
3. First connect timer crossings, weather changes, high-profile pursuits, the duck family, the fort recap and the confirmed Filthy Rich result. Then connect valid local reactions. Ship an in-development audition screen with play, stop, clip ID, transcript, duration, event and skip reason. Keep it out of normal matches.
4. Keep Buck funny by letting the city breathe. Put a compact TNN portrait and a readable two-line caption just below the centred timer. Use his navy suit, red tie, gold pin, swept hair and square jaw. Match the thick black outlines and green and gold cast iron of the Gilded Age New York streets. Animate eyebrows, blinks and two or three mouth shapes from a cheap amplitude envelope only while speaking. Respect reduced motion. Never cover the reticle, steal pointer capture, move the camera, or block movement and belly slides during a fort showcase.

## Scheduling and multiplayer

- One voice at a time. Terminal result outranks phase changes, which outrank warnings, major news and flavour. Discard stale jokes. Fade out a lower priority line in roughly 100 ms for urgent cues. Never let queued speech spill into a new round, menu or lobby. Cancel delayed loads on scene change. No backlog after tab sleep.
- Start with one optional interruption every 60 seconds, no repeat of the same ID for two rounds, and a shuffled bag per event. These are tuning suggestions. Mandatory countdowns and results bypass optional limits. Skip a joke if it would cover an upcoming warning. Prefer silence to repeating a one-line joke. During a showcase allow one opening and at most one relevant remark per featured player if the camera dwell permits. Do not extend the phase for audio.
- Use the existing authoritative host event for shared news. Select one clip ID for all clients with match, round, unique event ID and host timestamp. Deduplicate echoes and repeated snapshots. Send identifiers only. Clients apply local mute, subtitles and expiry. Joining late must not replay history. Keep purely personal mishaps and private discoveries local. Never reveal a hidden player's position, inventory or route.
- Fire BB011 and BB012 only on real downward crossings of 30 and 10 seconds. Fire BB013 once at confirmed scavenge end. Handle skipped frames, clock corrections and late joining. Give the result priority over the round outro. Keep the visible clock accurate even when audio fails.
- BB014–023 need real pursuit, reinforcement, officer hit, arrest or escape transitions. A repeated hit, path recalculation or siren tick isn't a new incident. Only use lines with actor or vehicle details when accurate. BB024–031 require a real knockout, brawl, slip, unusually long slide, vehicle impact or substantial fall. Gate gendered wording to suitable contexts.
- BB032–036 are for first acquisition of the relevant rarity. A legendary dumpster find gets BB036 instead of the general legendary line. No triggering on hover, inventory moves, re-pickups or ordinary loot. Never change rarity, prices or spawns for a broadcast.
- BB037–041 follow weather and time changes. Only play the heavy rain tonight forecast when accurate. Always Rain should stay quiet after entry. BB042 introduces the crossing. BB043 requires a genuine straggler and BB044 requires that same duckling catching up. Treat those as one short story with a shared incident ID, no overlapping lines and no follow-up if the player has left or higher priority news interrupts. BB045–048 need the actual incident, not just a passing vehicle or pigeon.
- BB049–056 use final round stats. Put usernames on screen. Skip tied rankings, zero achievements and unsupported stats. Only make the stayed-home joke if movement history supports it. Never label a solo player poorest. BB057–058 require a legitimate near-win based on current fort AND money rules, once per contender. BB059–060 are exclusively for a confirmed Filthy Rich winner. Other victory paths and sudden death must keep their own rules.

## Audio and performance

- Resolve MP3 paths relative to manifest.json. Unlock playback with an existing user gesture. Reuse the audio context and route speech through its own gain control. Start by gently ducking music 4 dB under Buck and restore it smoothly on every exit, including cancellation. Keep police cues, nearby footsteps and voice chat intelligible.
- Offer Full, Reduced, Essential only and Off. Default to Reduced for playtesting. Give TNN a saved volume slider and independent captions. Keep important written notices available even with sound muted. Allow larger text, correct wrapping and high contrast at 720p, 1080p and 1440p. Never require voice to understand the objective.
- Fetch metadata once. Preload only imminent cues. Bound the decoded cache by measured bytes, start around 8 MiB and evict least recently used idle buffers. Share pending requests. Avoid decoding the full pack at launch. On missing, slow, unsupported or corrupt media show the caption on time and skip late playback. Remove listeners and disconnect nodes on teardown.
- Compare initial transfer size, decoded memory, first-cue delay and p95 frame time with TNN off and on along the same rainy route through Central Square. Repeat during a chase and a recap. Report actual hardware and browser. Flag untested weaker PCs.

## Acceptance and handoff

Validate every ID, path, subtitle, duration and HTTP MIME type in the built game. Automate scheduler tests with a fake clock and repeated network events. Test high-priority interruption, muted and subtitle-only modes, a missing MP3, mid-round join, reset, rematch, two simultaneous arrests and rain during a duck crossing. Confirm a host and client hear the same shared call once. Show that a private find stays private. Verify fort movement, slide controls, mouse capture and music restoration. Test Brave after a cold load. Separate simulated clients from real online sessions.

Return a short plain-English summary for Blake, a trigger coverage table, listening instructions, measured performance changes, known issues, tests actually run and the integration commit. If a preview deployment is available through the established workflow include its verified link. Leave production untouched. Ask before paid services or major gameplay changes.

## RB43 bonus reactions

BB061 through BB070 are local observations of the skateboarder, mattress movers, suspicious bush, lost tourist, pizza disaster, human statue, runaway tyre, Amazing Tape Man, cardboard knight and police duck, respectively. Match these to the current oddity IDs by behaviour. For visual gags, let the player see the joke first. Wait roughly half a second after the relevant beat. Require a clear, nearby view, then roll once per encounter. Play at most one of these per player per round initially. Never trigger just because a district loaded or because another player saw an oddity. Avoid repeated calls for the same NPC after streaming or crossing a visibility boundary. If a rare sighting conflicts with the countdown, let the timer win.
