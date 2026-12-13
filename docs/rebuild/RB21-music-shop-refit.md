# RB21: BASS & DISORDER refitted as a proper instrument shop

Blake (2026-12-13), after seeing RB20, with two photos of real shopfronts (`docs/rebuild/refs/music/front/`): "a
proper, cluttered independent instrument shop. From the footpath, I should be able to spot a guitar in the window.
When I walk in, it should feel like the owner has spent twenty years finding room for one more instrument." RB20's
pink strip, cyan edges, purple walls and open floor "make the place feel like a nightclub". His full brief asked for:
the front copied from the clearest photo; clutter built round how people use the shop (guitar wall, counter, middle,
drums, upstairs); a detail pass on walls and floor; shop lighting; and three gameplay views checked.
This replaces RB20's LOOK. RB20's rules (the piano, the amp, the lights, playing instruments) are unchanged.

## The front (photo 1 for proportions, photo 2 for the hanging sign)
- Brick above, with four sash windows in pale surrounds and a dark coping.
- A dark signboard with fat orange-red letters under a dentil cornice, corbels at its ends, and a red strip of small
  print under it: STRINGS - REPAIRS - EXCHANGE - EXCUSES.
- A display window either side of a RECESSED door, all in dark red timber: deep sills that run through the wall,
  jambs, two mullions and a transom each, and stall risers lettered BASS & / DISORDER (as the photo's are).
- **The windows are real.** `ShopPlan.windows`: the front wall is still solid, but only its piers, the wall under
  each sill and the wall over each head are drawn, so you see the stock from the street. Each window has a raised
  display (`INST.windowBed`) with instruments on stands facing out, hand-written price cards, a little amp or a
  snare, and room to see past them. A warm strip under each head and a lit display top carry it at night.
- Piano keys painted across the pavement, a boarded ramp, a mat let into the floor of the recess, an A-board
  (START A BAND NOW / NO TALENT REQUIRED), and at the corner a blade sign on iron arms with a lit marquee (LIVE
  NOISE / COLD TEA / NO REFUNDS) and a giant yellow guitar through it.
- No real names or phone numbers: the photos gave the layout and feel only.

## Inside
- **Guitar wall:** honey slatwall with dark grooves and visible hooks; two STAGGERED rows of electrics, acoustics and
  basses; little amps along the floor; a hard case and a tweed case stood at the ends; a hook with a SOLD card; a
  stool, scuffs on the boards round it and a lead to the amp the guitar is leaning on. THE BIG AMP stands at the
  far end of this wall now, facing the room, with a hand-written card taped to it.
- **Counter:** a panelled timber counter with the glass pedal display let into its front (each pedal has a
  footswitch, two knobs and a label), a worn top, a till, a jar of plectrums. Behind it: packets of strings, straps
  hanging full length, coiled leads on hooks, and a guitar half restrung on a work mat.
- **Middle:** a low two-sided guitar rack (1.15 m: you see the counter over it) with a slot where one has sold, a
  table of second-hand gear on its end with spare stock boxed underneath, and a half stack on the left. The way
  from the door to the counter is 4.4 m wide and to the stairs 1.5 m. A test checks nothing over 1.3 m stands in it.
- **Drums:** each kit has a throne, a kick pedal and a bucket of sticks within reach, on a faded rug.
- **Upstairs:** DO NOT PUSH PIANO is now a yellow card on the piano itself, lettered by hand (it goes where the
  piano goes). The sign under the mezzanine is gone.
- **Walls and floor:** plaster (sage) on every wall up to the roof, timber skirting carried round and stopped at
  the door frames, a picture rail, shelf brackets, eighteen overlapping gig flyers by the stairs. The floor is warm
  boards (the painted plank pattern), with daylight lying on them inside each window, a pale patch where customers
  stand at the till, and curved stool scuffs.
- **Light:** no neon, no purple, no mirror ball, no stage truss. Green enamel lamps on cords under two timber
  beams, warm panels under the mezzanine (two over the counter), a strip inside the counter.

## How it is built
- `sim/shops.ts`: plan fields `windows` and `boards`. `sim/parts.ts`: the windowed front wall; a boarded floor.
- `sim/shops6.ts`: the new plan; `FRONT`; `INST.windowBed`, `rack`, `secondHand`, `stool`.
- `render/music.ts`: rewritten. `render/proc.ts`: `Kit.mark` and `procMarks` (small marks that get NO outline:
  the piano card's lettering). `render/world.ts` exports `join`.
- `?signs=0` hides every painted sign (`View.signMesh`), to check that a shop reads without its labels.
- Tests: `test/bass.test.ts` has 7 (the new one: windows solid, the door lets you in, the view to the till is
  clear). `node tests/rb-bass-shots.mjs <dir>` takes his three views first, both signs-hidden views, and checks
  you can't walk in through a window.

## Checked views (screenshots/rb21)
- `bass-01`: across the street at an angle. `bass-02`: just inside, towards the till. `bass-03`: the wall and floor
  junction by the guitars. `bass-25` and `bass-26`: the entrance and street views with the signs hidden: guitars,
  pedals, drums and an amp to try can all still be picked out.

## Limits, said plainly
- The windows have no glass you can see, only frames and a glint: the shader has no see-through surfaces.
- The shop is 14 m wide and the photo's is about 5 m, so each window has three bays where the photo has one.
- The brick is a warm brown, darker than the photo's pale stock brick (the standing rule is no pale-yellow walls).
- The lights switch still works; with the lights off the lamps still glow.
- Loot that is upstairs still shows in a roofs-off plan view.

## Questions for Blake
1. The brick: keep the warm brown, or go as pale as the photo (breaking the no-pale-walls rule for this shop)?
2. The plaster is sage green. Would you rather cream, mustard or oxblood?
3. Should the lights switch stay now the shop isn't dark and neon?
4. The mirror ball and the giant pink guitar are gone. Miss either?
5. Which shop next, and should it get the same treatment (real windows, a front from a photo)?
