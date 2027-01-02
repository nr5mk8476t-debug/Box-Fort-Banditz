# Box Fort Banditz | TNN in 60 seconds

Blake approved the short Buck Boxley Voice A tutorial. Implement it on the current browser game branch. Fetch branch `audio/buck-a-60-second-tutorial` and copy only the relevant assets under `audio-handoff/buck-a-60/`. Do not merge the older game snapshot. This folder supersedes the long tutorial, including the two older pending scene entries. Keep all unrelated broadcasts and lobby features intact.

## First check the files

Read cues.json. Its 31 ordered cues use absolute millisecond offsets from the shared tutorial start. Use each cue's mp3 path for the browser, wav for editing only. cues.csv is the same list for human review. There are 29 spoken cues plus the TNN Flash and chair sound. No line is pending. The combined preview is a listening reference. Never ship it alongside individual active cues. Do not auto-import WAVs or play the previous tutorial, intro sting or old countdown simultaneously.

Inspect the current equivalents of rebuild/src/sim/tutorial.ts, sim/preshow.ts, intro.ts, premiere.ts, cues/manifest.json, cues.ts and host/client start logic. Keep scene IDs where other systems depend on them. Map multiple files to a scene using the scene number. Scene 0 is the opening sound within scene 1. Namespace new cue keys to avoid collisions. Preserve non-tutorial cue definitions. Adapt the checker for a scene containing several lines and test every referenced URL. Do not require the new sheet to have the legacy one-recording-per-shot structure.

## Make the minute count

| Seconds | Direction |
|---|---|
| 0–7 | One TNN Flash over a brief monochrome TNN card. Cut to Buck before his first word at 1.05. He straightens his tie and grins at the mother joke. |
| 7–15 | One bandit pockets a small item. Show the current interact binding. Keep the TV full-size as it wedges in the doorway. Time the tug to “Drag it home!” |
| 15–22 | Shopkeeper vaults the counter. Demonstrate sprint, dodge and slide with actual control bindings. Police arrive. Hard cut to jail on “complimentary accommodation”. Keep the demonstration separate from real physics and police state. |
| 22–29 | TV crosses the owner's fence. Show a clear 10-second banking rule. Compress the demo with a visible time jump or fast-forward icon. Confirm only when the simulated timer finishes. Never shorten real banking. |
| 29–37 | Show Penny for cash, Scrappy Steve for materials, then equipment and the upgraded fort in spoken order. Use icons. No detailed recipes. Let Buck admire the roofline on “Property development!” |
| 37–42 | A friendly wave becomes a cartoon hit and a stolen TV. Hold on Buck's offended stare for “Especially Gary.” |
| 42–50 | Display level 5 AND $2,000 cash together and mark both as required simultaneously. Then show the final-bell net-worth fallback. Check current rule constants against all spoken figures before enabling. |
| 50–60 | Go to each player's own fort in first person. Buck delivers the friendship joke over that view. Show the hands, crosshair and countdown. Keep the camera steady through GO. |

Preserve the black ink, cel-shaded cardboard comedy and red-brick Gilded Age New York streets with green and gold ironwork. Use existing shots and assets. Keep the UI simple and readable. No full-screen flashes, extra jingles or generic ambience. Respect reduced motion. Duck the existing menu groove during speech, cut it for the chair gag, restore the appropriate gameplay mix on GO.

## One clock for everyone

Joining opens Waiting for host. Only the host starts. Cancel lobby chatter on start. Full show is the first-time default. Allow the host to select countdown only. In that mode start at timeline 50000 and subtract 50000 from every scheduled offset, including GO. Preserve the complete last ten seconds. Keep individual skippers from entering play ahead of the group. Replay outside a live match must never change player state.

Publish a match identifier and the host GO tick before playback. Derive elapsed time from the synchronized simulation clock. Use one Web Audio clock for scheduled sources. Do not chain audio-ended events, accumulate per-frame deltas or round to whole seconds. Decode this small MP3 set during lobby readiness or ahead of playback. Skip stale cues on late join or resume. Captions and gameplay must continue even when audio is muted, unavailable or delayed. Stop scheduled sources on cancellation and clear the old match ID. Prevent duplicate triggers on reconnect or repeated Start.

| Cue | From full start | Before GO |
|---|---|---|
| First-person handoff | 50.000 s | 10.000 s |
| Three | 54.700 s | 5.300 s |
| Two | 55.700 s | 4.300 s |
| One | 56.700 s | 3.300 s |
| Chair effect once | 57.700 s | 2.300 s |
| Excuse | 58.500 s | 1.500 s |
| GO and movement unlock | 60.000 s | 0 |

Let players look around and hold movement plus sprint before GO. Block actual displacement, stamina loss, combat, grabs, fort actions and buffered one-shot commands. At GO, unlock input and start the match clock on the same authoritative tick. Allow the final shout to finish over live gameplay until 61.790. Exempt this sound from tutorial teardown without allowing stale voices to survive a disconnect. Never delay players until the shout ends.

## Captions and performance

Use supplied captions, wrapping at natural phrase breaks. Hold short adjacent captions together where necessary for readability. Caption the chair noise for accessible playback. Keep controls out of the caption area. Animate Buck from a lightweight envelope or existing speaking animation only when visible. Preserve speech volume and mute preferences. One TNN segment, no unrelated news until the shout ends. Reuse buffers and release tutorial-only resources when no longer needed.

## Verify and report to Blake

Test full, countdown-only, solo, two-client and four-client starts where available, including muted clients, slow load, skip, reconnect, repeated Start and a second match. Confirm 60 or 10 seconds until movement unlock, no early motion, no overlapping or missing lines, no extra ready gate, and no camera jump at GO. Check Brave at 1080p and 1440p. Measure startup bytes, peak decoded audio, frame-time spikes and GO skew. Confirm all 31 deployed files resolve and the older tutorial is excluded. Report exactly what passed, what needs a human playtest, changes made and the authorised preview link if deployed.
