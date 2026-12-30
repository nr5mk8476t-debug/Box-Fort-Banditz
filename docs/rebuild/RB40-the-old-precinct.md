# RB40: THE OLD PRECINCT

Branch `claude/rb40-the-old-precinct`, on top of RB39.5 (`8a18a0e`). Not on `main`. Two briefs of Blake's: the police station, then "NPC pathing, vehicle pathing, car detail and police character identity".

**Nobody has played this, over a real connection or on a real graphics card.** It was checked by machine: unit tests, two browsers on one computer, simulations, and pictures drawn in software.

## 1. What changed

**The station, outside** (`rebuild/src/render/precinct.ts`, new). A red-brick American station house of the 1890s, still at work in the early 2000s: piers and bays, a stone foot, cream sills and lintels, sash windows one by one, a cornice on corbels, a parapet stepped up over the door with the badge on it. A broad stone arch, green double doors folded back into the thickness of the wall, a fanlight, a pair of blue lamps. Bolted on since: a camera, an intercom, opening hours (24 HOURS, NOT IN A ROW), a noticeboard, the chief's air conditioner, conduit, an aerial. Same footprint. The canopy that stood on posts over the pavement has gone.

**The station, inside.** Cream plaster over a green dado, bare brick left in the cell and evidence room, a boarded ceiling on dark beams (it was the same stone as the walls), smaller floor checks. The cell is built into the room: a brick kerb and head, piers, a gate with a lock. Computers, telephones, a radio, a map of PLACES WE HAVE LOOKED, a ROTA (PINK = BREAK). Upstairs has floorboards and proper windows. The chief's Zs are Zs (they were three blank white blocks).

**Traffic** (`sim/cars.ts`, `sim/squad.ts`). Cars slow for corners, turn steadily, and give way where their loops cross. Police cars on their beat wait for traffic and pedestrians. The host decides, as before.

**Pedestrians** (`sim/crowd.ts`, `ambient.ts`). The two in a pair look for somewhere else to stand when there is no room beside them. Strangers step round each other (drawn only, 30 cm at most).

**Cars** (`render/cars.ts`, new). A hatchback, a saloon, a taxi, an estate, a van and a pickup, and a police car in the uniform's blue with the badge and POLICE on its doors. Still one draw a kind.

**The police** (`render/bean.ts`). One uniform, four faces: a royal blue nobody else wears, a cap half as big again, shoulders, collar and tie, a radio, a proper belt with a doughnut on it. They strut on patrol, lean in when they have seen something, and otherwise talk into the radio, write things down, straighten the cap or hitch the belt, each in his own time. The badge is a gold shield with a dustbin on it: the same on the gable, the car and every chest.

## 2. Bugs found and fixed

| Found by | What | Before | After |
|---|---|---|---|
| `tools/street-lab.ts`, 30 min | Two cars in one place | 47.1 s | 0.5 s |
| | Corners of cars off the tarmac (samples) | 82 | 0 |
| | Two pedestrians standing inside each other | 2,448 pair-seconds | 1,218 |
| turn per frame, square map | Sharpest jerk in a car's heading | 18.9 degrees | 1.5 |
| `tools/patrol-lab.ts`, 10 min | A police car inside another car | 7.6 s | 0 |
| pictures | Ink lines ruled over the station's ceilings and back wall | yes | no |

Made and caught on the way: a car flicking 48 degrees for one frame on the square's cut corners; rivals walking under cars because they judged a gap as if every car went straight on; a friend browsing inside a prize; 100 MB of memory kept by one misplaced closure.

**Not bugs in the game.** The "empty 3D view" in RB39.5's notes: the picture test took its picture while the game was still getting ready. The belly-slide check in `rb-e2e`: a fixed wait, too short on a slow machine. Both tests are fixed.

**The lavender floor.** Not in the station. `staffFloor` in `world.ts` (0xbba8d6) is lavender and is what other shops' staff areas are painted with. Left alone.

## 3. What was tested

- Unit tests: 286, 336 and 390, none failing.
- Two browsers, normal speed: 64 of 64. The arrest test (`rb-evidence-net`): 23 of 23.
- Two browsers with 110 ms added: **fails on this machine, and untouched RB39.5 fails the same way with two more**. Run it on a faster one.
- Five matches of machine play (`police-lab`): 178 call-outs, 38 arrests, nothing wrong.
- Every solid shape in the city (1,235) is identical to RB39.5's, so collision, routes and hauling in the station have not changed. It also means no snagging was looked for by hand.
- `rb-firsttry` ran once, before the traffic and uniforms, and still lists a few looks that name the thing beside the one meant. Not compared with RB39.5.

## 4. What it costs (software drawing on one slow machine: compare, don't quote)

| | RB39.5 | RB40 |
|---|---|---|
| Processor time a frame | 1.17 to 1.21 ms | 1.25 ms |
| Triangles, over the roundabout | 455,745 | 489,419 |
| Most triangles, five views of the square (limit 700,000) | 534,581 | 549,635 |
| Most draws, the same views (limit 250) | 172 | 173 |
| Graphics memory, the same views (limit 512 MB) | 389 | 393 |
| Memory kept after loading, today's city | 144 MB | 157 MB |

## 5. Not done, and worth knowing

- Average traffic speed is down from 5.35 to 4.78 m/s: corners and giving way.
- Pedestrians walk through a car that has stopped on a crossing (61 car-seconds in 30 minutes; 41 before, because cars stop more).
- Officers' route finding was left as it is: the simulation found nothing to fix. No new destinations (noticeboards, benches) were added for pedestrians.
- Wheels don't turn or steer: each kind of car is one mesh.
- The reception desk is open at both ends already, so no gate was added.
- The regression list in the first brief (bank timing, KO length, merchant mouse use and the rest) was covered only as far as the unit and browser tests cover it.
- The shop guard's navy jacket is the nearest thing to a police uniform in the city. Worth a look.
