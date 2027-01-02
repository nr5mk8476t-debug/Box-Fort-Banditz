# Claude brief • Trashington Store Radio and street effects

Blake wants each business to sound distinct, with quiet streets between musical moments. Fetch audio/trashington-store-radio and inspect audio-handoff/store-radio. Apply only selected files to the current browser game branch. Do not merge this snapshot of the game. Open LISTEN.html locally after extracting the pack to audition. The previews and player stay outside the client build.

## Read before choosing assets

index.json and index.csv are equivalent. Paths are relative to this folder. Duration is in milliseconds. Initial gains are suggested trims before the player's category sliders. Multiple effects sharing a cue are alternatives. Choose one per event, with no immediate repeats. All tracks and effects were generated for this pack and edited for game use. They are not field recordings. Try means start in a controlled playtest. Optional means audition separately and leave off until the underlying event is confirmed. Never force a sound onto a different action just because it exists.

## Pigeons and grass first

The checked snapshot is f46a3abf670d424d343ffd4971903fcf2338dcdb. Compare it with your active branch.

- In rebuild/src/main.ts, the positive result from view.pigeons?.update already calls hear at the flock location with sfx.flutter() and a bird or coo response. See render/pigeons.ts and audio.ts. Replace just the generated flutter with the bundled 2.4 s wing take at reuse/pigeons_wings_takeoff.mp3. It is the same asset as audio-handoff/buck-a-city/sfx/world/pigeons_wings_takeoff.mp3. Reuse an existing import if present. Never play two copies. Play one sound for the whole flock, never one per bird or frame. Retain flutter only if the sample fails. Check the coo separately and lower or remove it if it masks the wings. Test two players approaching from opposite sides, leaving the area, and returning after the flock settles.
- The game already has rebuild/src/sfx/step.grass_1.ogg through step.grass_5.ogg and a material fallback in audio.ts. First verify playtest URLs, the ground/material query under both feet, and the actual step.grass variant selection at runtime. Crossing a kerb into grass should change on the next contact. Preserve dry grass. Only substitute wet_grass_step when grass is genuinely wet and use dry_leaves_step only where leaves exist. Never layer extra footsteps. If a surface flag is unavailable, keep the original. Do not infer rain indoors. Trigger bush_brush on actual passage through soft foliage with a per-player cooldown. Never imply a solid hedge is walkable.

## Four radios for the first test

1. Bowl Movement (bowl). Place the disco tune near the lanes. Leave room for pins, footsteps and the shopkeeper.
2. Bearly Legal (bearly). Put the toy tune near the interior attraction. Keep the claw mechanism distinct.
3. Rivet Hardware (rivet). A counter radio playing garage funk. Keep drills and impacts readable.
4. Bass & Disorder (bass). A shop sound system with punchy bass. Check existing speaker or instrument interactions and stop the radio if the player activates one.

Only after those work, audition Ticked Off (tock), The Gilded Passage (gilded), The Daily Grind (grind), Suds & Duds (suds), Board Silly (boardsilly), Desperate Measures (pawn), Reel Trouble (reel) and The Upper Crust (crust). Check the placed shop ID, not just its display name. Earlier plans also use tickedoff. Resolve the active instance once. Do not enable both. A shop nested in the arcade takes precedence over the arcade music. Remove inactive mappings without changing store layouts.

## Make each piece feel like it belongs to the room

Use one shared music controller with the volume 1 exploration scheduler. No soundtrack on every doorway crossing. First test the chosen stores in a developer audition mode with deterministic starts. For normal play:

- Wait 0.65 seconds inside a real shop interior, excluding roofs, adjacent walls and passersby. Start only on a safe entry with no active news, countdown, pursuit or another music cue. Try a 55% chance once per eligible visit. Use a 45-second global gap after a shop track and a three-minute cooldown per location. An unlucky roll means a quiet visit. Never roll continuously while inside.
- Fade in over 0.45 s. Start around −16 dB, adjusted by ear. Use subtle stereo placement relative to the apparent radio. Do not create a permanent live node in every shop. Fade on exit over 0.6 s and cancel pending loads. No restart when hovering at the entrance. Stop at the natural ending after 24 seconds. No looping. Entering an interior while exploration music is already playing should fade that music without immediately starting another track. Restart the exploration wait when returning outdoors.
- Preserve the original menu groove, launch burst, TNN intro and Buck A. Duck a shop radio under speech. Fade it quickly when a chase or combat needs attention. Never layer the shop track, exploration cue and chase score. Keep sirens, alarms and pickup sounds clear. Keep existing music and effect preferences independent.

## Prop cues

Only play a drag scrape when the item is grounded and actually moving. Pick cardboard or heavy appliance, never both. Trigger on a start or surface change, then at uneven intervals of at least one second while moving. Stop on release or banking. A fence rattle needs a real collision. Play bin search only when the object visibly moves, and a mailbox flap only if the flap opens. Keep the shop chime distinct from the existing door bell. Select one sound for a given doorway. Hangers, fabric, watches, bags, books, drawers, carts and switches require the corresponding animated interaction. Do not introduce new mechanics or idle loops. Hand contact for vaulting is one sound per successful vault. Ignore rejected actions and deduplicate replicated events.

## Performance and handoff

Load only the selected tune once the room is eligible. Stream or release long clips. Pool short one-shots. Use the existing AudioContext and avoid frame-by-frame allocation. Never broadcast audio bytes over multiplayer. Keep any preload list small. Shop music is local. Do not make a remote player's entry restart it.

Test in Brave on a quiet street, in adjacent shops, during a pursuit and with two local clients. Test a slow connection, a failed asset load, muted audio and rapid enter/exit. Confirm all asset paths, one active music source, no stuck voices, no audible pop on cancellation, and no doubled steps or wings. Measure startup bytes, peak decoded audio and frame-time spikes. Return a short report with what was enabled, what stayed off, actual tests and the authorised Cloudflare playtest link if deployed.
