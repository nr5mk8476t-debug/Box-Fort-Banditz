# Box Fort Banditz: the asset workshop

Where the rebuild's 3D assets are made. Models are written as Blender scripts (Blender runs here as the `bpy` Python
module, no window needed), exported as `.glb`, and looked at in a small three.js viewer.

## Make and look

```bash
assets/build.sh options
```

Builds the art options. `assets/build.sh loot` builds all the loot, and `assets/build.sh loot <shop>` one shop. The first run installs Blender into `assets/.venv` (needs Python 3.13, about 1 GB, not committed).

```bash
cd assets/viewer && npm install && npm run dev
```

Opens the viewer. Keys: `1` `2` `3` change the look, `N` is night, drag to orbit. It shows the triangle and draw counts.

```bash
node assets/shots.mjs screenshots/<round>
```

Takes the screenshots (with `npx vite preview --port 4180` running in `assets/viewer` after `npm run build`).

## Where things are

| Path | What |
|---|---|
| `src/lib.py` | The kit: coloured parts (spheres, boxes, tubes, domes, rings), merged into one mesh per asset |
| `src/duck.py`, `fort.py`, `bandit.py` | One file per asset; `build(style, path)` |
| `src/loot.py`, `src/shops/*.py`, `build_loot.py` | The loot: one function per item, one file per shop, with names, carry tiers and scrap yields |
| `src/build_options.py` | Builds every asset in every look, plus the grain texture and `report.json` (triangles, file size) |
| `viewer/src/looks.ts` | The three looks: one shader each, and which things get an outline |
| `viewer/public/models/` | The built `.glb` files (committed, so the viewer works without Blender) |

## Rules every asset follows

- One mesh, one material, one draw. Colour is in the vertex colours. Alpha 0 marks parts that glow at night; alpha 0.5
  marks parts that take the player's colour (`team=True` in the kit).
- UVs are box-projected in metres, for one shared tiling grain texture.
- The origin is the centre of the base. The asset faces +Z in the game. Sizes are in metres.
- Characters have nothing flat on the chest (see `CLAUDE.md`), and only parody brands appear anywhere.

## Not done yet

- The files are not compressed or indexed (45-330 KB each). `gltf-transform` (weld, meshopt) comes when a look is chosen.
- The Bandit is a standing statue: no skeleton, no animations, no LODs.
- No collision boxes are exported yet.
