// THE WANTED THING (RB35; Blake's Fort Wars brief, part 10: "Imagine somebody escaping Rivet Hardware with a solid gold toilet on a stolen forklift while three other players chase them down the
// street. That is exactly the kind of gameplay I want"). One a round. Early in the day the news says what it is and which shop has it. It takes both arms and slows you down.
// Everybody is told when it's taken and by whom, and every so often roughly where it was seen: never a tracker. Get it home and there is a reward on top of the thing itself. Still out
// at the bell, it's gone. The host runs it (sim.ts, `hotStep`); the numbers, the names and the shared sums are here.
import type { Yield } from "./loot.js";
export const HOT = {
  /** seconds into the day it is announced: somewhere between these two, a different moment each round (RB35.1); and it isn't if there is less than this left of the scavenging (s) */ after: [20, 55], least: 60,
  /** the reward for getting it home ($), on top of what it sells for */ bounty: 100, worth: 250,
  /** a sighting every this many seconds while it's out, this far wrong (m) */ every: 15, rough: 11,
  /** (RB35.1) new hands, or dropped: a fresh sighting straight away, but never two closer together than this (s: ten rough guesses in ten seconds would add up to a tracker); no two
   *  announcements of new hands closer than `hush` (it is said when the scuffle settles); and it has lain on the ground this long before that is news */ fresh: 3, hush: 5, lying: 2.5,
  /** the first round that has one */ from: 1,
} as const;
export interface HotKind { id: string; name: string; size: [number, number, number]; parts: Yield; /** Brock, when it is announced */ says: string }
export const HOTS: HotKind[] = [
  { id: "hot_toilet", name: "THE SOLID GOLD TOILET", size: [0.56, 0.86, 0.72], parts: { luxury: 2, metal: 3 }, says: "It has never been used. Officially." },
  { id: "hot_chair", name: "THE MAYOR'S MASSAGE CHAIR", size: [0.8, 1.05, 0.85], parts: { luxury: 2, fabric: 3 }, says: "The mayor says it's for his back. The mayor's back says nothing." },
  { id: "hot_barrow", name: "THE PLATINUM WHEELBARROW", size: [0.62, 0.62, 1.15], parts: { luxury: 2, metal: 3 }, says: "Experts agree it is a wheelbarrow." },
  { id: "hot_toaster", name: "THE WORLD'S MOST EXPENSIVE TOASTER", size: [0.72, 0.5, 0.42], parts: { luxury: 2, electronics: 3 }, says: "It does two slices. They come out the same as yours." },
  { id: "hot_case", name: "THE EXTREMELY IMPORTANT BRIEFCASE", size: [0.74, 0.56, 0.24], parts: { luxury: 2, fabric: 2 }, says: "We don't know what's in it. The man who does has stopped blinking." },
  { id: "hot_blower", name: "THE DIAMOND LEAF BLOWER", size: [0.4, 0.5, 1.05], parts: { luxury: 3, electronics: 2 }, says: "It moves leaves. Beautifully." },
];
/** what everyone knows. `state` 0 none, 1 in a shop, 2 out and about, 3 got home, 4 gone at the bell; `by`: who has it (or got it home; -1 nobody); `x`, `z`: the shop, or the last sighting; `at`: the tick of it */
export interface HotNews { state: 0 | 1 | 2 | 3 | 4; kind: number; shop: number; by: number; x: number; z: number; at: number }
export const NO_HOT: HotNews = { state: 0, kind: 0, shop: -1, by: -1, x: 0, z: 0, at: 0 };
