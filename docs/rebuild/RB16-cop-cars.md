# RB16: police cars, riot cops and tasers

## Blake's answers (2026-12-09)
1. When do police cars turn up? **"Always patrolling."**
2. What does a car do when it reaches you? **It drives to you and the cops jump out.** It only knocks you over if
   you're in the road.
3. How does the taser work? **Short range, dodgeable.** About 8 m, a second's aim you can see and hear; break line of
   sight, dodge or slide and it misses; a hit puts you flat for 2 s.
4. Who carries one? **"Do only 3 star cops, make them look like they are in riot gear."**
5. Can players do anything to a police car? **Nothing: it's a hazard.**
6. How many, how fast? **Two, a bit faster than you.**
7. What else is different about riot cops? **They take two punches to floor, and they carry a riot shield.**
8. Siren and lights? **Yes: flashing lights and a siren.**

## What was built

### Police cars (`rebuild/src/sim/squad.ts`, numbers in `SQUAD` in `tune.ts`)
| Rule | How it works |
|---|---|
| Always patrolling | Two cars, each on its own loop: one round the first ring street, one round the outer ring street. Same pace as the traffic (6.5 m/s). |
| One star | A patrol car that SEES you in the road ahead of it (24 m) goes for you. Otherwise it's the cop on foot, as before. |
| Two stars | The nearest patrolling car is called to where you were last seen. |
| Three stars | Both cars are called. |
| The dash | Lights and siren. 12.5 m/s (your sprint is 10.8). It takes the roads only: the avenues, the two ring streets and the roundabout. |
| The stop | It pulls up about 11 m from where you were last seen. Its crew of two get out on the kerb side and chase on foot. |
| Afterwards | When its crew have walked back and got in, it drives back to its loop. |
| A hazard | A moving police car knocks you (and a trolley) flying like any car. A parked one doesn't. Nothing stops one. |

The crew count toward the cops your stars call for, so a car arriving doesn't add to them forever: at two stars
you have two cops after you whether they walked or drove.

### Riot cops (`cops.ts`; numbers in `RIOT` and `TASER` in `tune.ts`)
- **Who:** every cop sent after someone with three stars, on foot or out of a car. On foot they come from the
  station, not off a beat. They change back when they go home.
- **The look:** a dark helmet with a clear visor and a chequered band, shoulder pads, a see-through shield on the
  left arm, the police badge.
- **Two punches:** the helmet soaks up the first (CLANG, and he can't grab or fire for 0.9 s). The second floors him.
- **The shield:** a thrown thing coming at his front (within 70 degrees of where he faces) bounces off. From behind it
  counts as a punch. A banana peel or marbles floor him whatever he wears.
- **The taser:** from 2.2 to 8 m with a clear line to you he stops and aims for 1 s. Everyone sees the crackling line
  and hears the wind-up. Then:
  - get a wall between you before the second is up: no shot at all (and 1.5 s before he can try again);
  - dodge (Q) or belly-slide in the last 0.3 s: he fires and misses;
  - be more than 9.5 m away when it fires: it falls short;
  - otherwise you're flat on your back for 2 s and what you carry spills. He then walks up and grabs as usual.
  - Five seconds before he can fire again.

### A new rule for ALL cops
- A thrown hand-sized or heavier thing floors an ordinary cop (it used to pass through them). It costs the same heat
  as punching him.

## Decisions I made that Blake may want changed
- At one star a car only comes if it happens to see you. I didn't want a single star to bring three cops.
- A police car drives the wrong way round the roundabout if that's much shorter.
- A parked police car isn't solid: you can walk through it.
- Police cars pass through the traffic and each other, as the traffic does.
- Riot cops run as fast as ordinary cops.

## Known limits
- Cops still don't climb stairs.
- The crew walk back to the car even if it's a long way; the car waits for them with its lights on.
- The taser's hit is judged on the host. At 110 ms of lag the 0.3 s window still leaves time to dodge, but it hasn't
  been played by people yet.

## Tests
- `rebuild/test/squad.test.ts` (city only, 8 tests): the road graph and beats are on tarmac; patrol; spotted at one
  star; called at two stars, by road, faster than a sprint; both cars and riot gear at three; the taser's hit, miss
  and no-shot; the helmet, the shield and the peel; run over by a moving car, not a parked one.
- `node tests/rb-squad-shots.mjs <dir>`: the same in the browser, with pictures. Hooks: `__rb.pcars`, `__rb.riotAt`.

## Questions for Blake
1. Is one star right as it is (a car only if it sees you), or should a car always come?
2. Should a parked police car be solid, like the trolley now is?
3. Riot cops: the same speed as other cops, or slower in all that gear?
4. Should a thrown thing floor an ordinary cop, as it now does?
5. Taser: is 8 m and a one-second aim fair once you've played it?
