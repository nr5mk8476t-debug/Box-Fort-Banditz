# Claude • Trashington music volume 1

Implement a listening test on the current browser game branch. Fetch audio/trashington-music-vol-1 and copy the approved subset from audio-handoff/music-vol-1. Do not merge the branch snapshot or import the preview reels. This is a set of original instrumental pieces. Keep the existing procedural menu groove and Buck's existing TNN ident. Nothing here replaces them.

Start with the opening and occasional exploration music only. Leave the remaining event tracks off behind developer audition controls. LISTEN.html is an offline audition page for the extracted folder, never part of the game build. tracks.json is the selection list. Milliseconds are measured file lengths. Trim values are provisional relative gains before the user's music fader. Recheck them in the actual mix.

## First ten seconds

- Read audio-handoff/buck-a-60/cues.json. Use the existing authoritative GO tick. Both full tutorial and countdown-only starts must call the same scheduling path. The latter has GO at its own 10-second mark. Do not start the new music when the tutorial opens.
- Fade any older score out before THREE. Leave the numbers, chair and “That was the chair” clear. Launch 01 First Out the Gate once on GO. Use 02–04 as selectable alternatives in playtests. After Blake chooses favourites, rotate only those, with no immediate repeat. Synchronise the selection with match ID so friends hear the same start. Play on the first match launch, never on player respawn, reconnect or every ordinary round unless explicitly enabled.
- Start at about −8 dB for the impact. Duck to −13 dB over 110 ms under Buck's GO. Keep down until +1.65 s, then lift smoothly to roughly −4 dB by +2.1 s. Fade the last 600 ms to silence at +10 s. These are total cue gains, not additional cuts on top of the index trim. Let the music slider and mute control everything. Do not clip Buck's shout or delay movement. An undecoded launch track means skip it and proceed. Never start it late.
- No news chatter in these ten seconds unless critical. Keep footsteps and pickup confirmation audible. Keep real police alerts audible at all times.

## Let the city breathe

Use a single local exploration scheduler and one music bus. Silence between pieces means no score. Leave positional world sounds intact. Avoid generated street beds, looping sirens or background chatter added solely to fill gaps.

1. After the launch track ends, choose a random 50–85 second wait. Only begin an interlude after 8 uninterrupted seconds of low-risk free movement. Exclude menus, tutorial, chase, combat, active theft, jail, match-end, TNN speech and the last 30 seconds of a round. Drop expired opportunities rather than queuing them. Try again after 15–25 seconds if busy.
2. Build a pool from actual conditions. 05 for outdoor rain, 06 or 08 for ordinary daytime wandering, 07 at sunset, 09 at night, 10 near Central Square. Weight rain or square when eligible. Never trigger merely on crossing a boundary. If there is no match, allow silence.
3. Play once at low volume. Fade in over 1.5 seconds, let the ending ring out, then wait 80–150 seconds after it finishes. Avoid the two most recent choices when alternatives exist. Leave a gap instead of repeating the only eligible piece. Cap at two exploration pieces per five minutes. Leave less than 25% of free-roam time scored as a tuning target. No continuous playlists.
4. If danger starts, fade out in 250–400 ms. For ordinary TNN, lower by another 10 dB beneath the jingle and report, restoring only if still eligible. Never restart the interrupted track. Stopping, skipping or finishing must clear pending callbacks. Avoid double playback when a suspended tab returns.

## Audition only until approved

11 is for sustained suspicion, never each pickup. 12 and 13 are alternate pursuit intensities, never simultaneous. If later enabled, use confirmed pursuit state, no sirens in music, and a short release delay after escape. Do not restart on every hit, change of officer or line-of-sight flicker. 14 is a rare high-value bank celebration, never a routine deposit. 15 is a recap alternative and must never play over the existing news jingle. Skip any unavailable event. Do not use these as filler. Keep earlier held music disabled.

## Performance and acceptance

Use the existing audio context and clock. Preload one selected opening MP3, not every track. Stream one exploration piece or decode only the chosen next buffer. Use local playback without network audio streaming between players. Respect volume, mute, autoplay locks, disconnect and session reset. No per-frame polling or extra audio contexts.

Verify in Brave with headphones and speakers. Test tutorial, skip, host and guest, held sprint, slow network, reload, late join, tab suspension, overlapping chase and news, rain changes and leaving the match. Check that the chair is clear, movement starts on GO, only one burst plays, and music is silent at +10 seconds. Use a seeded simulation of 10 minutes to report selections, gaps, aborted plays, overlap and repeat count. Measure transfer size, decoded memory, first-frame latency and dropped frames against baseline. Give Blake a listening link when deployed through the normal authorised workflow, list what was enabled and explain any limitations.
