# RB17: Blake's third play, and the new art direction

## Blake's words (2026-12-09, with six pictures)
1. **Pedestrians:** "all the pedestrians are just in line, and they look like they have no soul or life. Can you make
   it so their pathing can be unpredictable, changed, and like each NPC practically has their own pathing or like
   their own somehow thinking ability?"
2. **Shops:** "in most of the stores, the floor is flickering. I don't like how any of the stores look. We need a
   massive overhaul of them. I will send you heaps of photos and reference pictures of what I want."
3. **Cops:** "the police station and how the cops just stand at the front. It looks very weird. The cops need to be
   roaming around. They need to be observing people; they can't just be standing there."
4. **Building colours:** "It's very white and yellow. I don't want light contrast colors. I want a bit darker
   colors because it's not such an eyesore... more realistic to have darker, like a dark blue, dark purple, look."
5. **Blank walls:** "it's just a big brick wall. There's no detail. There's no windows. There's no vegetation. It's
   bland. It's ugly. Please fix that."
6. **The art direction** (a reference street scene and a written brief): an early-2000s New York borough
   neighbourhood as a chunky, black-outlined 3D cartoon. In this project the city is still called TRASHINGTON; the
   reference is the STYLE.

## The brief, in short (his pasted prompt)
- **Outlines in three weights:** heavy near-black round silhouettes, roof edges, awnings, projecting signs, big
  openings; medium round door frames, recessed windows, sills, cornices, big props; sparse fine marks for bricks and
  slats, with plenty of plain wall colour left. Outlining every brick would shimmer.
- **Flat colour with a clear shadow tone:** the underside of an awning, the inside of a doorway and the side of a
  building each read as their own shape. Legible at a sprint or mid belly-slide.
- **A real neighbourhood:** adjoining buildings of different widths, ages and heights on a shared pavement line;
  apartments over some shops with their own narrow door or stoop; an alley or loading bay here and there; a few
  details that belong to each building (fire escapes, window air-con boxes, blinds at different heights).
- **Tall buildings:** a recognisable entrance, grouped window bays, a change in depth, a deliberate roofline. No huge
  blank sides where the player can see them.
- **Colour:** oxblood brick, russet brown, muted plum, petrol teal and charcoal for the big surfaces; one memorable
  accent a business (bottle green, cobalt, burnt orange); cream only for lettering and small highlights. Still
  colourful by day; at night windows, signs and lamps pick out entrances and routes.
- **Three benchmark shops:** BELL DELI (a three-storey oxblood corner walk-up, the door cut across the corner, a
  green awning round both faces, produce crates, a side door upstairs, a fire escape); LAST STOP VIDEO (a narrow
  two-storey plum building, a cobalt fascia, posters in the windows, an oversized VHS cassette hanging over the
  pavement); RIVET HARDWARE (a squat wide teal workshop, a stepped parapet, a burnt-orange sign, an oversized
  hanging spanner, a recessed roller door open on timber racks).
- **Prove it on ONE block first,** somewhere players pass leaving a fort; keep the movement lines clear; measure the
  frame cost before and after; show it from the player's eyes (across the road, along the pavement toward the
  signs, through the hardware entrance with the gloves in view).
- **His test:** "Meet me under the giant VHS tape" should work at a sprint, and a screenshot should read as Box
  Fort Banditz with the HUD hidden.

## His answers (2026-12-09)
1. The benchmark: **three NEW shops, outsides first** (shut for now; insides wait for his store reference photos).
2. Pedestrians: **all four**: own routes and errands; stop and do things; cross roads and use alleys; go in and out
   of shops.
3. Cops: **everyone patrols.** Nobody stands in a row.
4. The posh district: **dark and rich**: charcoal and deep navy stone, plum and bottle-green fronts, gold trim.

## Stage A (done): the quick fixes
- **The flickering floors:** a shop's floor was at exactly the height of the yard strip under it. The yard is now
  lower, the floor and its tiles are each 13 mm clear of what's under them, and carpets and painted lines are lifted
  clear of the tiles.
- **Colour:** every building picks its own dark colour by what it's made of and its street's class
  (`Part.hue`: a colour that keeps the wall's painted pattern). Brick is oxblood and russet; tin and concrete are
  petrol and charcoal; rendered and boarded walls are plum, teal, navy and bottle green; the posh end is charcoal,
  navy and aubergine with its gold. The landmarks and the pale shops (CARAT & RUN, the sofa shop, HANDBAGS AT DAWN,
  TICKED OFF, the police station) are repainted to match.
- **Blank walls:** a wall against a neighbour used to get no windows at all. Now it's blank only as high as the
  neighbour stands; above that it has its windows, and some have ivy growing up from the neighbour's roof.
- **Cops:** all eight patrol. Each starts somewhere of his own, picks a place 40 to 170 m off, walks there by the
  pavements and crossings (`rebuild/src/sim/walks.ts`), stops to look up and down the street, and picks again.

## Stage B (done): pedestrians with days of their own
- **84 pedestrians, each with their own day** (`rebuild/src/sim/crowd.ts`), worked out once from their number: a
  place to start, then four to six errands, then home to start again. A day lasts 6 to 30 minutes and no two are the
  same length, so the street never repeats.
- **An errand** is a walk to somewhere 25 to 150 m off by the pavements, the corner crossings and the alleys
  (`walks.ts`), at their own pace (1.1 to 1.75 m/s) and on their own side of the pavement. On the way they stop to
  stand about; when they get there they look in a window; one errand in three is popping into a shop, standing
  inside a while, and coming out.
- **Twelve pairs** walk side by side and stop to chat, face to face.
- Stood still, they look this way and that. About one in five is doing something other than walking at any moment.
- It still costs nothing to send: where anyone is comes from the match's clock, and being hit or frightened works as
  before (their own clock falls behind or runs ahead).
- Known: they don't sit, and the "phone" and "lean on a wall" poses need arm animation the beans don't have yet.
  Cars don't stop for them and they aren't run over. They don't go into the three benchmark shops (shut).

## Stage C (done, for Blake's verdict): the benchmark block
The first building on the west side of the south avenue, at the corner of the first ring street: the block you run
past leaving the southern forts. `rebuild/src/sim/bench.ts`.

| Shop | Built |
|---|---|
| **BELL DELI** | Three storeys of oxblood wall. The door cut across the corner in a dark green frame. A bottle-green awning right round both street faces with a scalloped cream edge and the name on both. Shop windows with risers, sills and posts; three slanted crates of fruit with price cards; a newspaper box. A narrow door of its own for the flats. Two floors of framed windows with air-con boxes. Gold bells on the wall. A cornice with brick teeth. A fire escape on the side-street face. |
| **LAST STOP VIDEO** | A narrow two-storey plum building. A cobalt fascia with the name and orange stripes. A glass door in a deep frame, a window of rental posters. **The giant VHS tape** on an iron arm over the pavement, above head height, turned so both ways down the street see it. |
| **RIVET HARDWARE** | A squat, wide teal workshop with a stepped parapet. A burnt-orange sign with a rivet each end. **The giant spanner** hung over the pavement. An iron-grid workshop window. The roller door rolled up on a bay you can step into: timber racks one side, shelves of tins the other, the middle clear. Its name painted big on the end wall. |

- **Three weights of line.** `Part.bold` is a new HEAVY outline (11 cm against the usual 5): building silhouettes,
  roof edges, awnings, fascias, the tape and the spanner. The ordinary outline is on frames, sills, cornices and
  props. Panes, posters, price cards and the few brick marks have none. Every ordinary building's body and roof edge
  in the city now has the heavy outline too.
- **Plain colour, sparse marks:** the three shops' walls are flat colour with a few bricks picked out in twos and
  threes, as the brief asks. (The rest of the city still has the old all-over brick pattern: to change when this
  block is approved.)
- **Movement:** only the masses are solid. Crates, posts and the newspaper box hug the walls and aren't solid; the
  tape, the spanner and the awning are above head height.
- **Cost** (the test box renders in software: relative only). Against the plain building that stood there, the seven
  views change by between -10,000 and +15,000 triangles (about 3%) and by -4 to +1 draws; the heaviest view is
  535k triangles and 51 draws against budgets of 700k and 250.
- Pictures: `node tests/rb-bench-shots.mjs <dir>` (`NIGHT=1` for night; it also measures the cost against
  `?bench=0`, the plain building).

## Questions for Blake
1. Is the benchmark block the look? What's wrong with it before I spread it?
2. Spread it how: restyle every ordinary building this way (plain walls, sparse bricks, framed windows), or only
   the shops and the street fronts players pass most?
3. The sixteen real shops' OUTSIDES: redo them in this style now, or wait for your store reference photos and do
   outside and inside together?
4. Pedestrians: more of them, or about right? Should some carry shopping bags?
5. Should cars stop for pedestrians at the crossings?
