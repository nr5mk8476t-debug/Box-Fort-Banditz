// RB43.1: BUCK BOXLEY, TNN's man at the desk: what EVERYBODY hears. The host decides it, once: which recording, and when; it sends the recording's number, never the sound. What only concerns you (a chase, a punch, a find) your own machine decides: src/buck/beat.ts.
// Every one of these is a real crossing of something real: a clock going past thirty seconds, the sky changing, a fort and a pile of money. Nothing here changes the game.
import { CLIPS, type Clip } from "./buckclips.js";
import { WEATHER, forceAt, skyAt, skyFor } from "./wet.js";
import { CLOCK, type Phase } from "./clock.js";
import { WEALTH } from "./wealth.js";
import type { Facts } from "./broadcast.js";

/** the recordings there are, and (RB43.3) any of the new ones on the cue sheet that have been made (src/cues/enlist.ts puts them here) */
export const EXTRA = new Map<string, Clip>(); export const clipOf = (id: string): Clip | undefined => CLIPS.find((c) => c.id === id) ?? EXTRA.get(id);
/** recorded, but for things that don't happen in the game: never said */
export const DORMANT: Record<string, string> = { BB046: "no trolley in the game runs away by itself", BB048: "there is no garbage truck to spill anything", ...Object.fromEntries(CLIPS.filter((c) => /^(slide|fall|epic|lag|catch|pocket|haul|home|bank)$/.test(c.event) || ["BX007", "BX009", "BX010"].includes(c.id)).map((c) => [c.id, "about one player's own business: reports are for everybody now"])) };
export const clipsFor = (event: string): Clip[] => CLIPS.filter((c) => c.event === event);
export const BUCK = { /** (RB43.2) the thirty- and ten-second calls are given out this long before (s), so that each machine has the recording in hand and his first word lands on the second */ ahead: 5, /** how near the winning money somebody has to be, with a winner's fort, before he says so */ close: 0.8, /** a recording isn't heard again for this many rounds */ rest: 2, /** the most of a bandit's turn on the news that a remark may take (s short of the end) */ spare: 0.6, /** at most this many remarks in one round-up, however much there is to say */ remarks: 3 };
/** out of a hat: every recording about this once before any comes round again, and none within two rounds */
export class Hat {
  private readonly last = new Map<string, number>();
  constructor(private readonly dice: () => number) {}
  /** `must`: something has to be said (a countdown, a winner): the one heard longest ago, then. Otherwise null = better to say nothing */
  pull(event: string, round: number, must = false, fits: (c: Clip) => boolean = () => true): Clip | null {
    const all = clipsFor(event).filter(fits), rested = all.filter((c) => round - (this.last.get(c.id) ?? -99) >= BUCK.rest), from = rested.length ? rested : must ? [...all].sort((a, b) => (this.last.get(a.id) ?? -99) - (this.last.get(b.id) ?? -99)).slice(0, 1) : []; if (!from.length) return null;
    const never = from.filter((c) => !this.last.has(c.id)), l = never.length ? never : from; return l[Math.min(l.length - 1, Math.floor(this.dice() * l.length))];
  }
  used(c: Clip, round: number) { this.last.set(c.id, round); }
  forget() { this.last.clear(); }
}
/** what the host's desk sees each step */
export interface Seen { seed: number; tick: number; round: number; phase: Phase; /** seconds of scavenging left before the bell */ left: number; /** everybody there: their fort, their money */ bandits: readonly { slot: number; level: number; cash: number }[]; over: null | "rich" | "time" | "duck" }
export class HostDesk {
  readonly hat: Hat; private was = Infinity; private phase: Phase | null = null; private wet: boolean | null = null; private rev = WEATHER.rev; private readonly told = new Set<number>(); private readonly rung = new Set<number>(); private done = false; private n = 0;
  constructor(dice: () => number, private readonly say: (clip: Clip, n: number) => void, /** (RB43.3) everything but the clock, the bell and the winner goes to the editor, who decides whether and when (editor.ts). Left out: said at once, as it was */ private readonly tip: ((event: string, w: 1 | 2 | 3, life: number, fits?: (c: Clip) => boolean) => void) | null = null) { this.hat = new Hat(dice); }
  private out(event: string, round: number, must: boolean, fits?: (c: Clip) => boolean) { if (this.tip && !must) { this.tip(event, event === "close" ? 1 : event === "night" ? 2 : 3, event === "close" ? 20 : 25, fits); return; } const c = this.hat.pull(event, round, must, fits); if (!c) return; this.hat.used(c, round); this.say(c, ++this.n); }
  step(s: Seen) {
    if (s.over) { if (!this.done) { this.done = true; if (s.over === "rich") this.out("win", s.round, true); else if (s.over === "time" && (this.phase === "day" || this.phase === "night")) this.out("end", s.round, true); } this.phase = s.phase; return; }
    const out = s.phase === "day" || s.phase === "night", was = this.was, same = this.phase === s.phase || (this.phase === "day" && s.phase === "night");
    // the clock. A real step DOWN past the mark: not a jump over it (a tab that slept, a match joined), and not the clock being put right
    if (out && same) for (const [mark, event] of [[30, "half"], [10, "ten"]] as const) if (was > mark + BUCK.ahead && s.left <= mark + BUCK.ahead && was - s.left < 1.5 && !this.rung.has(s.round * 100 + mark)) { this.rung.add(s.round * 100 + mark); this.out(event, s.round, true); }
    this.was = out ? s.left : Infinity;
    if (this.phase !== s.phase) { const from = this.phase; this.phase = s.phase; if (s.phase === "prep" && (from === "night" || from === "day")) this.out("end", s.round, true); else if (s.phase === "night" && from === "day") this.out("night", s.round, false); }
    if (s.tick % 30 === 0 && out) this.sky(s);
    if (s.tick % 30 === 15 && out) for (const b of s.bandits) if (b.level >= WEALTH.level && b.cash >= WEALTH.cash * BUCK.close && b.cash < WEALTH.cash && !this.told.has(b.slot)) { this.told.add(b.slot); this.out("close", s.round, false); }
  }
  /** it has started to rain, or stopped. Whatever it was doing when they came in is not news; and where it ALWAYS rains, rain never is */
  private sky(s: Seen) {
    const sky = skyAt(s.seed, s.tick), rain = this.wet ? sky.rain > 0.06 : sky.rain > 0.2, chosen = this.rev !== WEATHER.rev; if (this.wet === null) { this.wet = rain; this.rev = WEATHER.rev; return; } if (rain === this.wet) return;
    this.wet = rain; this.rev = WEATHER.rev; if (!rain) { this.out("clear", s.round, false); return; } if (forceAt(s.tick) >= 0 && !chosen) return;
    // (by now the sky knows what it is going to be: a light shower, or a proper one. "Heavy rain tonight" only if it will still be at it after dark)
    const f = forceAt(s.tick), heavy = (f >= 0 ? f === 3 || (f === 4 && sky.kind === 3) : sky.kind === 3), whole = CLOCK.day + CLOCK.night, dusk = CLOCK.start * 60 + ((s.round - 1) * (whole + CLOCK.prep) + CLOCK.day + 15) * 60, tonight = heavy && (s.phase === "night" || skyFor(f, s.seed, dusk).rain > 0.6);
    if (heavy && !(tonight && this.n % 2)) this.out("heavy", s.round, false); else this.out("rain", s.round, false, (c) => !/tonight/i.test(c.says) || tonight);
  }
}
/** The round-up on the news: what he says out loud about each of them, if there is something TRUE worth saying: never about a tie, never "the poorest" of one. `worth`: what each has, all told. Returns a recording for each (or null), in the order they are on */
export function remarks(facts: readonly Facts[], worth: ReadonlyMap<number, number>, hat: Hat, round: number, secs: number): (Clip | null)[] {
  const many = facts.length > 1, only = (key: (f: Facts) => number, sign: 1 | -1): number => { let best = -Infinity, who = -1, tie = false; for (const f of facts) { const v = key(f) * sign; if (v > best + 1e-9) { best = v; who = f.slot; tie = false; } else if (Math.abs(v - best) <= 1e-9) tie = true; } return tie ? -1 : who; }, w = (f: Facts) => worth.get(f.slot) ?? 0;
  const top = only(w, 1), low = only(w, -1), nicked = only((f) => f.r.arrests, 1), fists = only((f) => f.r.kos, 1), most = only((f) => f.r.banked, 1);
  const fits = (c: Clip) => c.ms / 1000 < secs - BUCK.spare; let n = 0;
  return facts.map((f) => { const can: string[] = []; if (f.r.metres < 60 && f.r.banked === 0 && f.money <= 0 && f.r.arrests === 0) can.push("empty"); if (nicked === f.slot && f.r.arrests >= 3) can.push("jailstat"); if (fists === f.slot && f.r.kos >= 3) can.push("kostats"); if (most === f.slot && f.r.banked >= 8) can.push("lootstat"); if (many && top === f.slot && w(f) >= 200 && f.money >= 150) can.push("richest"); if (many && low === f.slot && round > 1 && w(f) < 150) can.push("poorest");
    if (n >= BUCK.remarks) return null; for (const e of can) { const c = hat.pull(e, round, false, fits); if (c) { hat.used(c, round); n++; return c; } } return null; });
}
