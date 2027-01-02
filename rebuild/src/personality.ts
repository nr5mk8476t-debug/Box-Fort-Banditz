// RB44: THINGS WITH A MIND OF THEIR OWN. The giant duck squeaks when you drag it, and everybody laughs; it squeaked every third step, on the dot, and after a minute nobody does. Now it squeaks when it feels like it, louder after a knock, and never the same squeak twice running.
// It is a list, not code: a line says which things, what noise, when. A noise with no recording yet is simply not made (`pending`): it is on the list for the next pack (docs/rebuild/RB44-sounds-to-record.md), and the day the file arrives it works. None of it is a rule: nobody hears you any better for it.
import { LOOT } from "./sim/loot.js";
export interface Character { /** which things */ is: RegExp; /** the noise (a name in `sfx`, with what to give it), or a recording that hasn't been made */ says: string; pending?: string; /** while it is being hauled: this far apart (s), and the odds each time */ hauled?: [from: number, to: number, chance: number]; /** when it lands or is bumped (from this hard, m/s) */ bumped?: number; /** when a hand closes on it */ taken?: boolean; /** how loud while it is hauled, against a bump */ soft?: number }
export const CHARACTERS: readonly Character[] = [
  { is: /^(rubber_duck|huge_duck|cheap_duck|trick_chicken|rubber_chicken|squeak_bean)$/, says: "duck", hauled: [0.7, 3.4, 0.75], bumped: 1.2, taken: true, soft: 0.55 },
  { is: /ball$|^(football|tennis_balls|glow_ball)$/, says: "ball", bumped: 1.5 },
  { is: /^(robot_butler|coffee_robot)$/, says: "robot", pending: "robot_butler_grumble", hauled: [5, 14, 0.7], bumped: 2, taken: true },
  { is: /^(windup_buddy|tin_robot|robot_dog)$/, says: "windup", pending: "toy_windup", hauled: [3, 9, 0.6], taken: true },
  { is: /^(old_alarm|travel_clock|egg_timer)$/, says: "alarmclock", pending: "alarm_clock_ring", bumped: 2, taken: true },
  { is: /^(brick_phone|old_mobile|lost_phone)$/, says: "phone", pending: "phone_ring_old", bumped: 2 },
  { is: /^(big_telly|crt_tv|tiny_telly|crt_monitor|telly_cabinet)$/, says: "telly", pending: "tv_static_burst", bumped: 3 },
  { is: /^(yodel_doll|cuddle_cub|claw_teddy|king_cub)$/, says: "teddy", pending: "talking_bear", hauled: [7, 18, 0.5] },
  { is: /^(cuckoo|tall_clock|grandfather_clock|star_clock)$/, says: "cuckoo", pending: "cuckoo_clock", bumped: 2 },
];
const of = new Map<number, Character | null>(); export const characterOf = (kind: number): Character | null => { let c = of.get(kind); if (c === undefined) of.set(kind, (c = CHARACTERS.find((q) => q.is.test(LOOT[kind].id)) ?? null)); return c; };
/** decides when a thing being hauled pipes up. `step` is asked often; it says yes now and then */
export class Moods { private readonly next = new Map<number, number>(); constructor(private readonly dice: () => number = Math.random) {}
  step(id: number, kind: number, moving: boolean, t: number): Character | null { const c = characterOf(kind); if (!c?.hauled || c.pending) return null; const [a, b, k] = c.hauled, n = this.next.get(id); if (n === undefined) { this.next.set(id, t + a * 0.5 + this.dice() * a); return null; } if (!moving || t < n) return null; this.next.set(id, t + a + this.dice() * (b - a)); return this.dice() < k ? c : null; }
  gone(id: number) { this.next.delete(id); } clear() { this.next.clear(); } }
