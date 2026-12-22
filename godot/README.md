# G2 - Screw Loose Hardware

An offline Windows prototype on Godot 4.8 standard. Open project.godot with the 4.8 editor and press F5. See PLAY.txt for controls. This project and its export are independent of the browser project. G1 remains in the parent commit.

## Game slice

One unturned 16 - 14 m store, front entrance and rear loading door. The original shelf generator produced 899 details grouped into two MultiMeshes. The shell, red getaway van, lighting, animated gloves, impact reaction, HUD and getaway objective are new Godot work. The original bandit geometry is preserved. The rival is a practice target with a scripted tumble, without AI or a skeletal ragdoll.

Carry one item. Three deposits finish the timed challenge. Compare high-value routes or beat a previous time. Items follow world - held - banked or held - air - world. A centre ray and distance check gate each pickup. Throws bounce against the static world by raycast, with recovery for out-of-bounds objects. Oversize models use a simplified travel path and can overlap scenery. The nearby red van accepts deposits. Each slot has a distinct identity, including both drills. R resets all state.

## Rebuild and verification

From godot/ run godot --headless --import and then godot --headless -- --g2-test. A passing run prints G2 PASS. A graphical run also checks capture and logs a short uncapped stationary shop sample after 40 warmup frames. Set G2_SHOTS to an existing output directory for PNGs. The harness supplies synthetic commands and positions the player at test locations. It does not simulate a continuous human speedrun. Run the same check with the Windows EXE by passing -- --g2-test. For a normal session launch without arguments.

With matching export templates installed, use Project - Export - Windows Desktop or bash tools/build.sh on Linux. No cloud build or hosted game is required. The G1 workflow is scoped to the earlier branch.

## Asset provenance

The checked-in GLBs and JSON mean no Node installation is needed to play or edit. To regenerate the shop data only, use Node with three and tsx installed from the repository root, run node --import tsx godot/tools/shop.cts . and reimport in Godot. The converter reads rebuild/src/sim/shops.ts, loot.ts, render/stock.ts and the viewer models at RB26.0. It preserves the fixture plan, loot values, IDs and rarity, serialising stock transforms as deflated JSON. A few pickup positions are moved to the shelf lip to avoid reaching through steel. The audio uses the browser's 104 BPM title bass pattern with a new PCM arrangement and short synthesised effects.

## Boundaries

This is one local run. No online services, paid SDKs, city streaming, NPC navigation, fort progression or persistent inventory. Full multiplayer authority, network reconciliation, browser performance parity and audio mix parity are unverified. The three-item challenge is a prototype objective only.
