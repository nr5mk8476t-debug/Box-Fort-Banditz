// RB43.8: WHO MAKES A NOISE, AND HOW OFTEN. Wordless: a whistle, an "Oi", a gasp, a breath, a sulk. Every one comes from a particular policeman or shopkeeper, who always has the same voice, and nobody goes on about it. Pure, and tested (test/reactions.test.ts). Playing them is main.ts's, and what they MEAN is still on the screen for anybody with the sound off.
export type Cue = "police_whistle" | "police_radio" | "cop_alert" | "cop_run" | "cop_lost" | "keeper_alert" | "keeper_gasp" | "keeper_effort";
/** three people did three takes each. Sorted by how high they are (measured), so somebody who starts deep stays deep: [take, take, take] for low, middle, high */
const SETS: Record<Cue, [number, number, number]> = { cop_alert: [2, 3, 1], cop_lost: [1, 2, 3], cop_run: [1, 3, 2], keeper_alert: [1, 2, 3], keeper_gasp: [2, 3, 1], keeper_effort: [1, 2, 3], police_whistle: [1, 2, 3], police_radio: [1, 2, 3] };
export type Register = 0 | 1 | 2;
export const takeFor = (cue: Cue, v: Register): number => SETS[cue][v];
/** a policeman's: the four on the beat look different, so they sound it. Sergeant, traffic, veteran, rookie (BEAT in main.ts), and in riot gear everybody is a big lad */
export const copVoice = (id: number, riot: boolean): { v: Register; rate: number } => ({ v: riot ? 0 : ([0, 1, 0, 2] as Register[])[id % 4], rate: (id % 4 === 2 ? 0.93 : 1) + ((id * 7) % 5 - 2) * 0.012 });
/** and a shopkeeper's, by what they look like */
const LOW = new Set(["bear", "guard", "manager", "hivis", "driver"]), HIGH = new Set(["attendant", "cashier"]);
export const keeperVoice = (id: number, outfit: string): { v: Register; rate: number } => ({ v: LOW.has(outfit) ? 0 : HIGH.has(outfit) ? 2 : 1, rate: (outfit === "bear" ? 0.84 : outfit === "guard" || outfit === "manager" ? 0.92 : 1) + ((id * 11) % 7 - 3) * 0.012 });
export const MANNERS = { /** the same one, again (s) */ each: 4, /** out of breath again (s) */ breath: 14, /** this long after somebody before the first breath (s) */ after: 7, /** mouths open at once, near you, for anything that isn't a warning */ mouths: 2, /** how long one takes, near enough (s) */ lasts: 0.9, /** the radio goes once an incident (s) */ call: 20 };
/** a real warning: it is always heard, whoever else is talking */ const WARNING = new Set<Cue>(["police_whistle", "cop_alert", "keeper_alert", "keeper_effort"]);
export class Reactions {
  private readonly last = new Map<string, number>(); private readonly breath = new Map<string, number>(); private readonly after = new Map<string, number>(); private open: number[] = []; private called = -1e9; readonly log: { t: number; who: string; cue: Cue; ok: boolean }[] = [];
  /** may they? `quiet` = Buck is on, or the match hasn't started. `urgent` = he is about to hit you: even if he has only just shouted */
  may(who: string, cue: Cue, t: number, quiet: boolean, urgent = false): boolean {
    const warn = WARNING.has(cue); this.open = this.open.filter((q) => q > t); let ok = warn || (!quiet && this.open.length < MANNERS.mouths); if (ok && !urgent && t - (this.last.get(who) ?? -1e9) < MANNERS.each) ok = false;
    if (ok && cue === "police_radio") { if (t - this.called < MANNERS.call) ok = false; else this.called = t; } if (ok && cue === "cop_run" && t - (this.breath.get(who) ?? -1e9) < MANNERS.breath) ok = false;
    if (ok) { this.last.set(who, t); this.open.push(t + MANNERS.lasts); if (cue === "cop_run") this.breath.set(who, t); } this.log.push({ t, who, cue, ok }); if (this.log.length > 60) this.log.shift(); return ok;
  }
  /** who is running after somebody, and how far off (m), a few times a second. The nearest who has been at it a while is out of breath */
  running(list: readonly { who: string; d: number }[], t: number): string | null { const now = new Set(list.map((c) => c.who)); for (const k of this.after.keys()) if (!now.has(k)) this.after.delete(k); let best: string | null = null, bd = 14; for (const c of list) { if (!this.after.has(c.who)) this.after.set(c.who, t); if (c.d < bd) { bd = c.d; best = c.who; } } return best && t - this.after.get(best)! >= MANNERS.after && t - (this.breath.get(best) ?? -1e9) >= MANNERS.breath ? best : null; }
  clear() { this.last.clear(); this.breath.clear(); this.after.clear(); this.open = []; this.called = -1e9; }
}
