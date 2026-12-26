// NIGHT RAIDS (RB32; Blake's Fort Wars brief, part 7: "Reach the thing; it must be stealable; five uninterrupted seconds with a bar; moving off or being knocked down cancels; carry it
// home and bank it as usual; the owner can win it back; no two thieves on one thing... Never impossible to raid"). What stands on a rival's shelves can be lifted at night. What
// is in their SAFE can't, and isn't on the shelf, so a thief only ever sees what can be taken. The host runs it (sim.ts, `raidStep`); the numbers and the shared sums are here.
import { LOOT } from "./loot.js";
import { stashLayout, type Spot } from "./forts.js";
import type { Rec } from "./sim.js";
export const RAID = {
  /** seconds stood still to lift one thing */ secs: 5,
  /** how near (m), and how far you may shuffle before it doesn't count */ reach: 2.4, drift: 0.6,
  /** the most that can go from one fort in one night, whoever takes it: a bad night, never an empty fort */ perNight: 3,
  /** PENNY goes home at dusk (RB33): what you bring in at night stands on your shelves until the bell, for you to guard. With her there all night everybody sells on the spot
   *  and a raider finds nothing, ever (tools/economy-lab.ts, "raids"). `false` = she never shuts, as before */
  pennyShuts: true,
  /** (RB37) for this long after a theft the owner is shown where the thing is, and a knock shakes IT out of a pocket first (s) */ fresh: 30,
  /** things on the move at once, over the whole match */ pool: 12,
} as const;
/** is PENNY's till shut? Only in a match, only at night. (Her cousin at a level 6 fort keeps his own hours.) */
export const pennyShut = (phase: string, inMatch: boolean): boolean => RAID.pennyShuts && inMatch && phase === "night";
/** how many things each fort level's safe holds (Blake: two to start, then three, four, five, six) */
export const SAFE = [0, 2, 2, 3, 4, 5, 6];
/** what stands on show: everything that isn't in the safe */
export const onShow = (bank: readonly Rec[]): number[] => bank.filter((r) => !r.safe).map((r) => r.kind);
/** the things a thief can reach for, and where each stands. (Taped crates of overflow stay shut: only what you can see can go) */
export const liftable = (level: number, slot: number, f: { x: number; z: number }, kinds: number[]): { kind: number; at: Spot }[] => stashLayout(level, slot, f, kinds).shown;
/** near enough to put a hand on it? */
export const inReach = (x: number, y: number, z: number, at: Spot, kind: number): boolean => Math.hypot(at.x - x, at.z - z) <= RAID.reach + Math.max(LOOT[kind].size[0], LOOT[kind].size[2]) / 2 && Math.abs(at.y - y) < 2.4;
/** WHICH individual thing stands in that place? Things of one kind stand side by side in the order they were banked, so the third drill on show is the third drill in the books. */
export function recordAt(shown: readonly { kind: number }[], n: number, bank: readonly Rec[]): Rec | undefined {
  const kind = shown[n]?.kind; if (kind === undefined) return undefined;
  let nth = 0; for (let i = 0; i < n; i++) if (shown[i].kind === kind) nth++;
  return bank.filter((r) => r.kind === kind && !r.safe)[nth];
}
/** somebody lifting something: whose, which place on show, WHICH ONE of the owner's things (its record: never another like it), and since when */
export interface Lift { from: number; n: number; rec: number; level: number; kind: number; at: number; x: number; z: number }
