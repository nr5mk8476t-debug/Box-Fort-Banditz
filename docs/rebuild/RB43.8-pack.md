# Claude • RB43.8 • Make movement sound physical

Blake’s priorities are satisfying belly slides, a clear difference between dragging light and heavy loot, and expressive wordless police and shopkeeper reactions. Then keep working down the independent backlog below. Work on the active browser game, in a separate development branch. Fetch audio/rb43-8-slides-and-reactions and take only audio-handoff/slides-and-reactions. Do not replace newer game work with this branch’s base. The reference reviewed was RB43.7 commit 7b48c9c406e738d6ce83a9cd5b2c78db42575c9a. Check what changed since.

## How to use the pack

Open LISTEN.html in the extracted folder. cues.json and cues.csv give relative paths, intended trigger, generation-independent variant number, measured duration and provisional gain. The MP3s are generated foley and nonverbal performances, not field recordings. Every file is a one-shot. Never import preview reels. Select one variant per action, avoid immediate repetition, and avoid loud random pitch changes. Preserve all music, voice, SFX, mute, guide, reduced motion and still-hands settings. No changes to speed, collision, slide length, prices, loot balance, police detection, damage or match rules.

- test = integrate on the playtest branch for the corresponding confirmed action.
- compare = audition against the current recording at matched perceived levels. Retain the better one. Never layer both.
- optional = only enable after the actual matching event or surface is verified. Otherwise document the unused asset. Do not create mechanics to justify samples.
- No generic noise bed, artificial crowd loops or new dialogue. Avoid hard dependencies on missing assets. Keep current fallbacks until a sample has decoded, then choose one path only.

## P0 • Slide audio lifecycle

Inspect rebuild/src/main.ts where FLAG.sliding, FLAG.grounded, f.sliding, f.scrape and tread(at) are evaluated. In the reviewed code the slide requests sfx.scrape every 0.11 seconds. Dragging also calls that function. Never attach whole slide clips to the shared repeated call. Keep sfx.belly for the initial impact if it still sounds clean. Check whether the new sample's first thump doubles the old landing and attenuate one if needed.

1. Use one local source handle per sliding actor, keyed by stable actor ID. Start on the first actual grounded contact, including a slide started in the air. No slide scraping while airborne, stationary, knocked out or in a menu preview. Handle a remote actor arriving mid-slide without replaying a barrage of landings.
2. Resolve the audible surface separately from physics. Reuse the existing foot material logic, including wetness, leaf patches, heights and fort floors. Check that wetness does not depend on loading a footstep file. Alias hard pavement and asphalt to concrete, tiles to tile, timber to wood, and soil to dirt as appropriate. Only trigger puddle on actual water contact. Rain alone does not make every floor a puddle. Never select cardboard merely because the player is in a fort.
3. Scale loudness with ground speed. Use a short ramp when speed changes. Debounce material changes for about 70 ms to avoid kerb chatter, except a confirmed splash. Crossfade once over roughly 75 ms. Stop the scrape within about 100 ms of release, impact stop, KO, lost ground, despawn, pause or scene reset. Let a splash tail decay if safe. For unusually long slides, play a different take only near the end of the previous one, with a short overlap and no repeated attack. Avoid infinite loops, per-frame allocations and timer races.
4. Use the existing hear() distance and priority path, including local and remote pan. Do not spawn extra sources per player observing the event. Keep vault, landing and get-up distinct.

Acceptance: record a 10-second trace of source starts, stops and surface changes. Test a short slide, held slide, dry pavement to grass, wet grass to pavement, shop threshold, rough ground, raised fort and a stop against a wall. Match baseline displacement and stamina. No normal footsteps during slide. No machine-gun effect. No persistent scrape after banking, menu transition or returning to lobby.

## P0 • Dragging

Trace haulSound, onWheels, HARD, HEAVY, fromFile, heavyDrag and sfx.dragged in main.ts and audio.ts. Preserve wheeled item audio as a separate case. The current non-heavy path advances by distance and also uses sfx.scrape. Do not accidentally keep that generic scrape audible underneath the new audio.

- Resolve by explicit loot ID or material and contact type. Prefer an explicit override for a TV, rigid metal object, wooden crate, soft bag or plastic tub. Weight alone cannot identify the material. Avoid using the most valuable salvage material as the only decision. Keep an ordinary fallback for unknown kinds. Use the existing TV scrape as the comparison baseline.
- Start only on confirmed ground movement. Keep the existing movement threshold as a starting point. Accumulate real travel distance and gate the next sample by the previous sample's duration. Light pulls should sound shorter and quieter. Heavy items should scrape at a slower cadence with pauses. Avoid playing a new sound for every centimetre or network correction. Keep the true item scale and existing movement behaviour.
- Pause on stop or lift. Cancel on sale, banking, confiscation, theft, disconnect or despawn. Clear a stale owner timer on transfer. Do not play both the heavy and light branches or both the legacy and new scrape. Never trigger a drag from pocketing merchandise. Leave unused item types dormant.
- Test two players hauling different things, transferring an object, entering a shop, crossing from pavement to lawn, dropping, re-grabbing, and banking. Check high and low frame rates. Compare the number of active item handles before and after repeated turnovers.

## P1 • Give the pursuit a personality

Wordless reactions only. Buck stays the only news presenter. Select a consistent matching set per actor. An actor should not change vocal character between events. If a performance does not match the model, hold it for another NPC. Keep police and keeper reactions localised to the actor. Preserve warnings and captions for anyone playing muted.

- Police: in the reviewed main.ts, oi calls a shared whistle and freeze calls npcVoice. Map police_whistle only to the police attention event. The global whistle also marks round transitions and robbery alerts, so do not replace it globally. Choose cop_alert OR the whistle for one sighting. Keep the critical attack windup audible. Optional cop_run should be a rare breath from the closest officer after sustained pursuit, never a panting loop. Trigger cop_lost once on a genuinely broken pursuit and only in earshot. The radio squelch belongs at a confirmed dispatch, once per incident, not on every vehicle or unrelated chase.
- Keepers: inspect the existing staff how values. A warning may use keeper_alert OR keeper_gasp. Pair a matching keeper_effort with a visible lunge if that event exists. Do not play all three in sequence. Preserve the functional alarm, call or checkout bell. Suppress only the equivalent synthetic vocal when the selected clip is ready.
- Suggested starting limits: one nonessential reaction per actor every four seconds, one loss response per incident, no more than two nearby NPC voices, and at least 12 seconds between exertion sounds for the same NPC. A real threat warning has priority. Suppress incidental chatter under Buck or the countdown. Avoid reproducing the same reaction from both predicted and confirmed events. Verify on solo, host and guest.

## P1 • Loudness and performance follow-up

Use the comparisons folder for wet grass, leaf steps and door chimes. The current step gain already has boosts for wet grass and leaves. Inspect the door gain too. Do not boost twice. Compare old vs new on the same walk at fixed mixer settings. Check clean starts on low-end speakers and headphones. If the original wins, keep it. Do not add a door chime on top of the existing bell.

Measure a clean RB43.7 baseline and the candidate build under the same renderer, seed, player count, scripted route, cache policy and duration. Alternate at least five runs each where capacity allows. RB43.7 reported peaks of 436 and 301 MB against Blake’s 400 MB working target. Do not dismiss the first peak or claim a leak from one sample. Separate peak, median and retained post-reset memory. State precisely which memory metric you can measure and which you cannot. Track live and decoded audio, load time, transfer size by eight seconds after GO, cold first-slide stalls and p95/p99 frame time. Record renderer draw calls and triangle maxima on the same route. Preserve the existing art, outlines, shop detail and city density.

Avoid decoding all variants on startup. Keep common local surfaces ready incrementally. Lazy-load rare cues, bound caches, deduplicate in-flight fetches, expire detached listeners, and release references after disposal. Do not send sound data over multiplayer. A failed download must choose a single fallback and must never block input or match start. Look for monotonically growing buffers over five match-to-lobby cycles. If the 400 MB target is exceeded, identify the responsible category before changing assets. Leave the target intact.

## Independent queue after audio

Keep working in the current authorised session through these checks. Commit small reversible changes separately. If a choice requires Blake, ask once and move to an independent task. Stop at a verified checkpoint once this queue is complete. Do not invent work, spend money, publish releases or rebalance the economy to stay busy.

1. Reproduce and fix confirmed surface mapping gaps on parks outside Central Square, shop carpets, stair landings, upper floors, wet grass under cover and all fort tiers. Compare footstep and slide audio decisions without changing surface physics. Add regression fixtures.
2. Exercise NPC navigation at shop doors, narrow alleys, stair transitions, crosswalks and parked-car blockages. Log repeated path reversals and stalled movement. Reproduce before changing code. Prefer a small fix for proven jitter over a traffic rewrite. Do not make officers stronger or alter shop theft rules.
3. Run pickup/drop/bank/KO/disconnect races with two clients. Verify exactly one item owner, one bank notification and no phantom scrape. Check loss of possession at 9.9 seconds, re-entry, round transition and late join. Preserve existing rules.
4. Check the TNN minute and countdown-only flow with a muted guest and late asset loads. Verify first-person view before THREE, audible chair pause, GO at 60 or 10 seconds, held sprint and no early movement. No shop radio or officer chatter over the tutorial.
5. Verify the four active radios and the additional seven using the existing preview switch. Keep unapproved tracks behind preview controls. Run a ten-minute visit route and log the combined time occupied by shop music, the opening and exploration. No overlapping tunes, no stale callbacks or globally muted effects after leaving a shop. Check repeated door crossings and Buck ducking. Leave music choices to Blake.
6. Test at 1440p and 1080p where available. Check that inventory, banking timer and alerts stay readable while sliding or carrying a big item. Fix confirmed clipping and input traps without redesigning the UI.

## Deliver

Run the repo's actual build, unit and browser checks. Add focused tests for timing, variant selection, surface switches, asset path resolution and cleanup. Use an audio audition switch or the existing sound test page for comparisons. Keep debug displays off for ordinary players. Use the normal authorised preview workflow. Give Blake a working Cloudflare preview link if deployed, branch and commit, a plain-language recommendation about performance headroom, enabled and held clips, remaining risks, and a five-minute listening route. Separate real Brave or multiplayer observations from automated tests. Never claim a human listened based on source counters.
