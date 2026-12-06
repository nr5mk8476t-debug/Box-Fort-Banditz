# RB3: back to the original look (2026-12-06)

Blake played RB2 and said: "I honestly don't really like this at all, can we go back to the original Box Fort
Banditz art style. I think that worked best with the goofy funny style I liked and the bean characters."

## Blake's answers
1. **Old look or old game?** He asked which is better for optimisation. Answer: the old LOOK in the NEW game. The old
   game is slow because of how it's built (hundreds to thousands of meshes; 126 MB of textures and 5-7 s to load the
   park test), not because of how it looks. The new game draws this whole map in about 45 meshes. The original style
   is also cheaper than the painted one: flat colour needs no grain texture.
2. **What matters:** the bean characters, thick dark outlines on everything, flat bold colours, his hands in view.
3. **The asset chat's models:** keep the shapes, restyle them.
4. **What he disliked:** the characters, the grey-box shops, the painted grainy surfaces, and that it felt empty.

## What changed (drawing only: the rules, the map, the plans and the network are RB2's)
- **The shader** (`rebuild/src/render/look.ts`): flat cel shading in two hard bands, no grain, the old game's
  outline colour (`#1b1420`). One program for everything, as before.
- **Thick ink on everything.** The world's standing geometry carries a 3.5 cm outline in the same mesh; loot 2 cm;
  beans 2.8 cm. Ground sheets, floor tiles and shelf stock have none. So in a shop, **an outlined thing on a shelf is
  one you can take**; the plain coloured blocks are decoration.
- **Beans** (`rebuild/src/render/bean.ts`): the people are built in the game to the old game's proportions: a fat
  bean of a body, a ball head with dot eyes, stubby arms and legs, mitten hands, a hat. One skinned mesh each.
  - Players: the whole bean in the player's colour, a bandit mask, a bobble hat.
  - Staff: the shopkeeper (green, flat cap, moustache), the repair man (orange, cap), the attendant (pink), the
    watch consultant (dark green, top hat, monocle), the guard (navy, cap, shades).
  - Nothing flat on the chest, as the content rules say.
  - A bean is 6,772 triangles with its outline (the rubber-hose Bandit was 15,040).
- **Your hands in view:** two mittens on sleeves in your colour. They bob as you walk and come up when you carry.
- **Dressing** (`rebuild/src/render/dress.ts`): built in code from the same measured plans, so it follows any change
  to a plan. Shelves get boards and stock, counters a top, a till and a bell, benches their clutter, washers and
  dryers their doors, display islands a glass top; tiled floors; a ceiling with strip lights; a shopfront with a
  window, door posts and a striped awning; an upper floor with lit windows.
  - Each shop has its own colours: Screw Loose brick red and yellow, Plug & Pray blue and yellow, Spin & Sin teal
    and pink, Ticked Off cream, black and gold with a red carpet.
- **The street:** road paint and a zebra crossing at the yard's gate, kerbs, bins, benches, a post box, a hydrant,
  bunting, a parked DODGY DELIVERIES van, and a skyline of flat blocks with lit windows beyond the fences.
- **The loot** is still the asset chat's models, unchanged: its vertex colours simply draw flat now.
- **Staff sight cones** are off by default (V shows them).

**Blake's shop rule (show the first finished shop before copying):** the dressing is one kit applied to all four
plans, so all four changed together. **Screw Loose is the one to judge.** If its dressing is wrong, the kit changes and
the other three follow.

## What it costs
The test box renders in software: frame times are relative only. Meshes, draws and triangles are exact; see
`screenshots/rb3/draw-costs.json` and the changelog entry for the measured figures.
- Dressing added triangles, not draws: the map is one mesh plus one each for the signs, the roofs and the skyline.
- The beans are less than half the triangles of the Bandit they replace.
- The grain texture is no longer sampled.

## Limitations
- The dressing is procedural boxes: it reads as a shop, but it is not hand-made art. The asset chat's fixture kit
  and shopfronts would replace it piece by piece.
- Shopfront windows are opaque glass: you can't see in from the street.
- Only one bean body shape; no walk-cycle polish; pocketed loot isn't shown on the bean.
- Still no cops, crowd or traffic, so the street is furnished but not yet alive. That is the next milestone.
- `rebuild/src/render/bandit.ts` (the rubber-hose rig) is no longer used.
