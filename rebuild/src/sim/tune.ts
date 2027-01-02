// The numbers to tune by playtesting (RB5): the belly slide, punching, throwing. Everything here is read by the rules
// on the host AND by each player's own prediction, so a change needs no other edit. Speeds are m/s, times seconds.
// The basic movement numbers (walk, sprint, acceleration, jump, stamina) are the old game's: shared/src/constants.ts.

import { FINAL, FORT_COST, FORT_PARTS } from "./economy.js";
export const SLIDE = {
  /** the dive multiplies the speed you came in at (a full sprint, 10.8, becomes 12.8), up to maxSpeed */
  entryBoost: 1.18,
  maxSpeed: 13.5,
  /** sprint + crouch before you're up to slide speed: a short belly flop instead of nothing */
  flopSpeed: 7.4,
  flopTime: 0.5,
  flopStamina: 0.06,
  /** going at least this fast and losing more than this share of your speed in one step is hitting a wall */
  bonkMinSpeed: 5.5,
  bonkLoss: 0.5,
  /** the bonk: you bounce back this fast and see stars this long */
  bonkRebound: 1.8,
  bonkStun: 0.55,
  /** a slide carries on down a kerb or step this high instead of ending in mid-air */
  kerbSnap: 0.45,
  /** bowling: a slide this fast into someone standing knocks them over (they then can't be knocked down for a while) */
  bowlSpeed: 5,
  tumbleSpeed: 10.5,
  bowlReach: 0.9,
  bowlDown: 2.4,
  bowlKeep: 0.55,
};

export const PUNCH = {
  /** seconds from the click to the fist landing (the wind-up everyone can see), and before the next punch */
  windup: 0.1,
  chargeTime: 0.5,
  haymakerWindup: 4 / 60, // release to contact, shared with both glove animations
  haymakerCooldown: 0.9,
  haymakerShove: 9.5,
  cooldown: 0.5,
  /** how far a fist reaches (feet to feet) and how wide (radians either side of where you look) */
  reach: 1.9,
  cone: 0.9,
  tall: 1.3,
  /** what a hit does: a shove and a flinch. Carried loot only bursts out on a KO */
  shove: 4.5,
  flinch: 0.25,
  /** a punch or hard throw refreshes the combo window. Only the third floors them */
  count: 3,
  window: 6,
  // (RB38.1, Blake: "players often remained in the same location repeatedly punching each other... Knocked-down state: approximately 3-4 seconds... protection approximately 2 seconds after regaining control")
  /** on the floor, all of it: the tumble (0.6 s), flat out, and `rise` getting up. Then this long when nobody can floor you again, unless you hit somebody or snatch something from under their nose */
  down: 4,
  rise: 0.6,
  immune: 2,
  /** ... and if you throw that away by hitting out at once, you can be hit back, but not floored again until this long after you got up */
  steady: 1.2,
  /** what a knock-out shakes out of your pockets besides what you're holding: this many things, not the lot */
  spill: 2,
  /** after flooring someone your next punch takes longer (no stun-locking) */
  afterKo: 1.2,
  /** a punch with nobody in reach boots a loose thing in front of you */
  punt: 6,
  puntUp: 3.2,
};

export const THROW = {
  /** hold to wind up: a tap is a gentle toss (min), this long is the full throw (max) */
  chargeTime: 0.7,
  /** by how the thing is carried: pocket things fly, a two-handed heave doesn't */
  speed: { pocket: [6, 17], hands: [5, 14], heave: [4, 7.5], drag: [2.5, 4] } as Record<string, [number, number]>,
  /** you stagger after heaving something big */
  stagger: { pocket: 0, hands: 0, heave: 0.4, drag: 0.5 } as Record<string, number>,
  /** how much of your own speed the throw keeps, and the lob added to where you look */
  inherit: 0.5,
  lob: 0.12,
  /** it leaves from this far in front of your eyes (closer if a wall is in the way) */
  reach: 0.55,
  /** how heavy a thing hits, by how it's carried (0..1) */
  mass: { pocket: 0.15, hands: 0.4, heave: 0.8, drag: 1 } as Record<string, number>,
  /** a thrown thing only counts as a hit while it's going at least this fast */
  hitSpeed: 5,
  /** how bouncy things are, by what they're mostly made of */
  bounce: { rubber: 0.62, metal: 0.36, wood: 0.3, electronics: 0.2, luxury: 0.26, fabric: .18 } as Record<string, number>,
  /** time between throws */
  cooldown: 0.25,
};

/** Shop staff (RB8): what they notice and how they come after you. */
/** (RB23.0) THE MATCH. Banking: stand in your own fort with loot for this long (Blake: "Remaining inside for ten seconds
 *  completes banking"). */
/** (RB23.1) THE FORT'S LEVELS. `cost[n]`: cash to go from level n to n + 1 (PLACEHOLDERS until the economy simulation
 *  of RB23.3); `build`: seconds of hammering before the new level stands; `worth`: the share of what a fort cost that
 *  counts toward its owner's net worth. */
export const FORT = { /** what each level costs to reach, from the one before (index = the level you are AT) */ cost: FORT_COST,
  /** ... and the materials it takes: a little of what the thing is made of (scrap your junk at STEVE's) */
  parts: FORT_PARTS as Partial<Record<string, number>>[],
  build: 2, /** when time runs out, how many times what went into a fort it counts for (economy.ts) */ worth: FINAL.fort };
export const MATCH = { bank: 10, /** (RB44) home with full pockets: this long inside your fence (steps) before the first thing goes on the ground to bank by itself, and then one every so often */ unpack: { wait: 24, every: 8 },
  /** (RB23.0.2) SUDDEN DEATH, when the richest are level: seconds to settle it, and how long THE GOLDEN DUCK must be held in your fort */
  sudden: 90, duck: 5,
  /** (RB23.0.2) NET WORTH: what a unit of each material scores (about three quarters of what its loot would have sold for), and the share of your worn gear's price that counts */
  mats: FINAL.mats as Record<string, number>, gear: FINAL.gear };
export const STAFF = {
  /** (RB22.5) the cashier stays under the counter this long (s); she ducks for trouble within this far (m) */
  duck: 7, duckNear: 14, /** trouble this close to one of the staff is noticed whichever way they face (m) */ beside: 2.6,
  /** (RB22.5) the manager and his handsaw: how fast, how long before he gives up (s, all told), how long you're on
   *  the floor when he catches you (s). (Staff slow at each corner of their way, so 9.4 is about 7.3 m/s over the
   *  ground: faster than your walk, 6.67, slower than your sprint, 10.81.) Staff who were punched for nothing come after you for `grudge` seconds, and
   *  being caught by one puts you down for `shove`. */
  sawSpeed: 7.9, /* (RB43: 9.4 on paper, 7.3 over the ground, when staff lost part of a step at every corner. They don't now) */ sawGiveUp: 16, sawDown: 1.6, grudge: 7, shove: 0.9,
  /** how wide and how far they see (radians, metres) */
  fov: (Math.PI * 2) / 3, range: 16,
  /** a look round for someone carrying their stock: every this many ticks */
  lookEvery: 15,
  /** running after you (between your walk, 6.67, and your sprint, 10.81), and walking back */
  speed: 7.6, walk: 3.4,
  /** (RB43) by the shop's class: how fast they come after you, how far down the street (m from their shop) and for how long (s) once you are out of the door. (They used to stop on the step: out was away.) `null` distance = they stay in */
  run: { low: 7.0, mid: 7.3, high: 8.2 }, street: { low: 7, mid: 13, high: 22 }, streetFor: { low: 2.5, mid: 4, high: 6.5 },
  /** (RB43) the tackle: he goes for it from this near, for this long, this much faster; missed, he stands there puffing for this long. A dodge or a slide at the right moment beats him */
  tackle: { from: 2.0, secs: 0.32, boost: 1.3, puff: 1.1 },
  /** (RB43) what he takes back when he has you: "one" of his shop's things (the one in your hands, else the dearest in your pockets), "all" of them, or "none" (it only falls out of your hands, as it used to) */
  /** (RB43) from seeing you to moving (s), by class: an OI!, and then his feet */
  /** (RB43) having tackled you off something BIG he stands over it, pleased with himself, this long (s). Hit him and it is anybody's again; leave him to it and it is gone for good */
  gloat: 4.2, guards: 2.1,
  react: { low: 1.4, mid: 1.5, high: 0.5 },
  takes: "one" as "one" | "all" | "none",
  /** close enough to knock it out of your hands */
  reach: 1.05,
  /** they give up after this long, or once you're this far outside their shop */
  giveUp: 8, leash: 2.2,
  /** (RB39) seconds a small shop's guard spends on his radio before he moves */
  radio: 2.5,
  /** punched: sat on the floor for this long */
  down: 3.5,
  /** after a fuss, this long before the same shop raises another about the same player */
  calm: 6, /** (RB43) ... and for something small, in a medium shop: they have rung once */ calmMid: 22, /** ... and a first warning holds good for this long (s) */ warned: 60,
  /** a new way to you is planned every this many ticks */
  repathEvery: 18,
  /** heat: a mid shop calling it in, a high shop's alarm, and the most you can have */
  heatCall: 1, heatAlarm: 2, heatMax: 5,
  /** how long you stagger when they knock your loot out of your hands */
  stagger: 0.5,
};

/** The police (RB12, sim/cops.ts). Speeds are the old game's: your walk 6.67 < a cop's run 7.48 < your sprint 10.81. */
export const COPS = {
  /** how many there are, and how many of them walk a beat (the rest wait outside the station) */
  count: 8, beat: 4, /** (RB37) and this many more on foot at night */ nights: 10,
  walk: 2.0, jog: 4.4, /** (RB43) on the way to somebody he has been sent after: he runs. (He jogged at 4.4, and your stars had cooled before he got there) */ rush: 5.8, /** (RB43: 7.48) still slower than your sprint, 10.81, and faster than your walk, 6.67 */ run: 7.8,
  /** how far they see by day and by night, how wide (radians), and how near they notice you whatever way they face */
  sight: 24, sightNight: 30, fov: (Math.PI * 200) / 180, near: 3,
  /** the grab: starts this near, takes this long, lands if you're still this near; then this long before another */
  grabRange: 1.3, windup: 0.55, grabReach: 2.0, grabRest: 1.1,
  /** out of sight this long and he goes to look where he last saw you, for this long */
  lose: 0.9, /** (RB43: 6, all of it stood on one spot) */ search: 10, /** (RB43) they look on ahead of where you were going, this far (m), and round about there */ lead: 11, comb: 24, /** (RB39) with you upstairs and out of sight, they hold the exits this long before they start to wonder (s) */ hold: 12,
  repathEvery: 20,
  /** (RB30) how many squares of the map all of them together may look at in one step while working out their ways (about a fifth of a millisecond) */
  squares: 1500,
  /** punched: on the floor this long; the heat it costs you */
  down: 3, /** (RB43: 2, which was one star: the same as nicking a toaster) */ heatPunch: 3,
  /** heat for one, two and three stars; cops sent per star; the most heat there is */
  stars: [1, 3, 5], perStar: 1, heatMax: 5,
  /** unseen this long, your heat starts to cool: one off every so many seconds */
  coolAfter: 6, coolEvery: 5, /** (RB43) ... and slower, by this share each, for every policeman you have hit this match (four at most) */ grudge: 0.25,
  /** (RB39.5) a shop rings the police about somebody nobody was after: this long (s) before anybody is sent, or a police car minds. (A bug had shops minding only the first thief of the match. Put right, not one prize in forty got home
   *  from THE UPPER CRUST or TICKED OFF; tools/fate-lab.ts) `posh`: from a posh SMALL shop, whose guard is never two steps from anything: it is his alarm that counts, not the telephone */ answer: 4, answerPosh: 10,
  /** seconds in the cell; your heat if you break out */
  jail: 20, breakoutHeat: 1,
};

// ---------------------------------------------------------------------------------------------- RB16: police cars, riot cops
// Blake: cars "always patrolling"; a car "drives to you, cops jump out"; two cars, "a bit faster than you"; nothing
// stops one ("it's a hazard"); "flashing lights and a siren". Tasers: "only 3 star cops, make them look like they are
// in riot gear"; short range, dodgeable; riot cops take two punches and carry a shield.
export const SQUAD = {
  /** how many cars, and the cops in each */
  cars: 2, crew: 2, /** (RB43) and this many more parked in the station's two driveways until somebody is wanted; the most that ever come for one bandit */ parked: 2, most: 3,
  /** on patrol it keeps the traffic's pace; on a call it's faster than your sprint (10.8) */
  fast: 13.6, // (RB43: 12.5, when they drove THROUGH the traffic)
  /** on patrol it notices a wanted player this near, ahead of it */
  sight: 24,
  /** stars at which the nearest car is called to you, and at which every car is */
  callAt: 2, allAt: 3,
  /** it pulls up this near to where you were last seen; thinks again about the way this often (ticks) */
  stopAt: 11, replan: 90,
  /** where the crew stand when they get out: this far to the kerb side, this far apart */
  doorOut: 1.9, doorGap: 1.3,
  /** (RB43) at the wheel (m/s, m/s2): getting going and braking, with the siren on and without; through a right angle; the room it stops with behind something, so it can still pull out round it; how long (s) it puts up with being stuck before it
   *  pushes through */
  drive: { pull: 6, pullLit: 9, brake: 11, brakeLit: 16, corner: 5.2, cornerLit: 7.2, gap: 3.6, fedUp: 7, fedUpLit: 4 },
};
export const TASER = {
  /** fired from no further than this, and no nearer (he grabs instead) */
  range: 8, min: 2.2,
  /** how long he aims (you see the line and hear the whine); a dodge or a slide in the last part of it makes him miss */
  aim: 1.0, duck: 0.3,
  /** hit: flat and twitching this long; then this long before he can fire again; after a broken aim, this long */
  down: 2.0, reload: 5, lostAim: 1.5,
  /** how much further than `range` you must get before the shot falls short */
  slack: 1.5,
};
export const RIOT = {
  /** the punches a helmet soaks up before one floors him; how long a soaked punch stops him grabbing */
  armor: 1, shaken: 0.9,
  /** a thrown thing coming at his front, within this angle of where he faces, bounces off the shield */
  shield: (Math.PI * 70) / 180,
};
