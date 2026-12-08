// The numbers to tune by playtesting (RB5): the belly slide, punching, throwing. Everything here is read by the rules
// on the host AND by each player's own prediction, so a change needs no other edit. Speeds are m/s, times seconds.
// The basic movement numbers (walk, sprint, acceleration, jump, stamina) are the old game's: shared/src/constants.ts.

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
  bowlSpeed: 6,
  bowlReach: 0.9,
  bowlDown: 1.0,
  bowlKeep: 0.55,
};

export const PUNCH = {
  /** seconds from the click to the fist landing (the wind-up everyone can see), and before the next punch */
  windup: 0.1,
  cooldown: 0.5,
  /** how far a fist reaches (feet to feet) and how wide (radians either side of where you look) */
  reach: 1.9,
  cone: 0.9,
  tall: 1.3,
  /** what a hit does: a shove, a flinch, and whatever was in their hands pops out */
  shove: 4.5,
  flinch: 0.25,
  /** the third hit on the same player inside this many seconds knocks them down; so does any hit while they're sliding or in the air */
  count: 3,
  window: 6,
  down: 1.2,
  immune: 2.5,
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
  bounce: { rubber: 0.62, metal: 0.36, wood: 0.3, electronics: 0.2, luxury: 0.26 } as Record<string, number>,
  /** time between throws */
  cooldown: 0.25,
};

/** Shop staff (RB8): what they notice and how they come after you. */
export const STAFF = {
  /** how wide and how far they see (radians, metres) */
  fov: (Math.PI * 2) / 3, range: 16,
  /** a look round for someone carrying their stock: every this many ticks */
  lookEvery: 15,
  /** running after you (between your walk, 6.67, and your sprint, 10.81), and walking back */
  speed: 7.6, walk: 3.4,
  /** close enough to knock it out of your hands */
  reach: 1.05,
  /** they give up after this long, or once you're this far outside their shop */
  giveUp: 8, leash: 2.2,
  /** punched: sat on the floor for this long */
  down: 3.5,
  /** after a fuss, this long before the same shop raises another about the same player */
  calm: 6,
  /** a new way to you is planned every this many ticks */
  repathEvery: 18,
  /** heat: a mid shop calling it in, a high shop's alarm, and the most you can have */
  heatCall: 1, heatAlarm: 2, heatMax: 5,
  /** how long you stagger when they knock your loot out of your hands */
  stagger: 0.5,
};
