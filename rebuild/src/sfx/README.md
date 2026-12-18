# Recorded sounds

Drop an audio file here and it REPLACES the code-made sound of the same name at the next build. Anything without a
file keeps its code-made version. The full list of names, lengths and what each should sound like is
`docs/rebuild/sound-list.md`.

- Format: `.ogg` (best), `.mp3`, `.wav` or `.m4a`. Mono, 44.1 or 48 kHz. Trim the silence off both ends.
- Name: the sound's key, then an optional take number: `bonk.ogg`, `step.grass_1.ogg`, `step.grass_2.ogg`.
- Several takes of one sound are picked from at random (never the same one twice running).
- Only sounds you made, generated, or that are CC0 / royalty-free with no attribution needed. Note where each came
  from in `SOURCES.md` in this folder.
