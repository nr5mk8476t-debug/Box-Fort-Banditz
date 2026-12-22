# Box Fort Banditz release checklist

For every playable update, change the version, title and player-facing notes in src/release.json in the same change as the game. The main menu’s What’s New tab and build label read this file. Include the controls for new actions and only describe features present in the build. Keep previous releases in docs/rebuild.

Before publishing, run the movement and city checks and open What’s New from the menu. Confirm the version matches the build label, the text fits or scrolls, and Play Solo works. Preserve the private playtest audience.

## Performance and creative direction

Keep this a responsive browser multiplayer game accessible to older PCs. Preserve expressive outlined cartoon detail, goofy physical comedy and fast controls. Review CPU, GPU, memory, bandwidth, physics, draw calls, visible triangles, loading and city scaling for every feature. Flag expensive ideas with alternatives. Never claim gains without comparable measurements. Keep budget.ts unchanged unless explicitly reviewed (250 draws, 700,000 triangles, 20 ms P99, 250 MiB heap, 30 KiB/s each way per player, 2 ms host tick).

Reference system is Blake’s i7-14700F, RTX 5070 Ti, Brave, 1000 Mbps FTTP. Goals pending verification are 144+ FPS where supported, 90+ midrange, 60 older PCs on reduced settings and 30–60 on low-end laptops. Do not extrapolate from software rendering, headless tests or a single PC. Wait for Blake’s benchmark before optimisation. See docs/rebuild/RB24.5.md for the approved sequence.
