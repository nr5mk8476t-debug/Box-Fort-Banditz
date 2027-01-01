// RB43.1: BUCK BOXLEY'S RUNNING ORDER, on your own machine. Things happen (sim/buck.ts tells everybody the shared ones, beat.ts notices your own); this decides whether he says anything about it, and when. Blake: "THIS IS EXTREMELY IMPORTANT. Buck is an enhancement to the game...
// Leave room for conversation". So: one voice at a time; a joke now and then, never two the same within two rounds; a joke that is late isn't told; nothing talks over the clock; and when in doubt he says nothing.
// It knows no browser and no clock of its own: a test can run a whole evening through it in a moment.
import { Hat, clipOf } from "../sim/buck.js";
import type { Clip } from "../sim/buckclips.js";

/** 0 off, 1 essential only (the clock, the winner), 2 reduced, 3 everything */
export type Chatty = 0 | 1 | 2 | 3;
/** who talks over whom */
export const RANK = { win: 6, end: 5, half: 4, ten: 4, news: 3, recap: 3, rare: 2, joke: 1 } as const;
/** `gap`: seconds after anything at all before another joke (somewhere between the two); `news`: the same for news; `each`: before he talks about the same sort of thing again; `chance`: in 100, that he bothers with a joke; `local`: how many street oddities he remarks on in a round */
export const PACE: Record<2 | 3, { gap: [number, number]; news: number; each: number; chance: number; local: number }> = { 2: { gap: [35, 50], news: 18, each: 100, chance: 90, local: 2 }, 3: { gap: [20, 32], news: 10, each: 60, chance: 100, local: 3 } };
export const AIR = { /** a line may wait this long for another to finish (s); how long he takes to stop when something better comes in (s) */ wait: 1.5, cut: 0.1, /** quiet before a mark on the clock (s) */ hush: 0.6, /** ... and no jokes at all from this near the bell (s) */ last: 34 };
export interface Offer { /** what it is about: the manifest's word for it */ event: string; /** this very incident: heard of once, whatever the network says twice */ key: string; rank: number; /** the host has picked the recording */ clip?: string; /** let the joke land first (s) */ after?: number; /** too late to mention after this long (s, from when it happened) */ life?: number; /** the next part of a story he has started (the ducks): said whatever the gaps, or not at all if he never told the first part */ story?: string; part?: number; /** only recordings that suit */ fits?: (c: Clip) => boolean; /** one of the city's oddities */ odd?: boolean; /** (the audition page) say it now */ force?: boolean }
interface Waiting extends Offer { from: number; until: number }
export interface Now { /** seconds, any clock that only goes forward */ t: number; round: number; /** seconds to the bell; Infinity when there is none coming */ bell: number; mode: Chatty }
export interface OnAir { clip: Clip; rank: number; event: string; key: string; from: number; until: number; story?: string }
export interface Note { t: number; event: string; key: string; clip: string; what: string }

export class Desk {
  onAir: OnAir | null = null; readonly log: Note[] = []; private queue: Waiting[] = []; private heard = new Set<string>(); readonly hat: Hat; private lastEnd = -1e9; private nextJoke = 0; private readonly since = new Map<string, number>(); private lastEvent = ""; private story = ""; private part = 0; private odds: [number, number] = [0, 0]; private was = -1; private round = 0;
  constructor(private readonly dice: () => number, private readonly play: (on: OnAir) => void, /** let him trail off over this long */ private readonly stop: (secs: number, why: string) => void, /** he is about to want this one */ private readonly soon: (clip: Clip) => void = () => {}) { this.hat = new Hat(dice); }
  private note(o: { event: string; key: string }, clip: string, what: string) { this.log.push({ t: this.was, event: o.event, key: o.key, clip, what }); if (this.log.length > 60) this.log.shift(); }
  /** something has happened. Returns why not, or "" if it is going out (or waiting for its moment) */
  offer(o: Offer, now: Now): string {
    this.was = now.t; const no = (why: string) => { this.note(o, o.clip ?? "", why); return why; };
    if (this.heard.has(o.key)) return no("heard already"); if (now.mode === 0) { this.heard.add(o.key); return no("commentary is off"); } if (now.mode === 1 && o.rank < RANK.half) { this.heard.add(o.key); return no("essential only"); }
    this.heard.add(o.key); if (this.heard.size > 400) this.heard = new Set([...this.heard].slice(-200));
    const pace = PACE[now.mode === 3 ? 3 : 2];
    if (!o.force && o.rank <= RANK.rare) {
      const next = o.story && o.story === this.story && (o.part ?? 0) === this.part + 1; if (o.story && (o.part ?? 0) > 1 && !next) return no("never told the beginning");
      if (!next) { if (now.t < this.nextJoke) return no("too soon after the last one"); if (o.event === this.lastEvent) return no("the same sort of thing twice running"); if (now.t - (this.since.get(o.event) ?? -1e9) < pace.each) return no("about that again already"); if (o.odd && this.odds[0] === now.round && this.odds[1] >= pace.local) return no("enough oddities this round"); if (this.dice() * 100 >= pace.chance) return no("let it pass"); }
      if (now.bell < AIR.last) return no("the clock matters more");
    } else if (!o.force && o.rank === RANK.news && o.event !== "recap" && !o.key.startsWith("recap")) { if (now.t - this.lastEnd < pace.news) return no("too soon after the last one"); if (now.t - (this.since.get(o.event) ?? -1e9) < pace.each * 0.6) return no("about that again already"); }
    // (which one, settled now: so it can be fetched while the joke is landing)
    const clip = o.clip ? clipOf(o.clip) : this.hat.pull(o.event, now.round, o.rank >= RANK.half, o.fits); if (!clip) return no(o.clip ? "no such recording" : "nothing new to say about it"); this.soon(clip);
    this.queue.push({ ...o, clip: clip.id, from: now.t + (o.after ?? 0), until: now.t + (o.after ?? 0) + (o.life ?? AIR.wait) }); this.step(now); return "";
  }
  step(now: Now) {
    // (a tab that has been asleep: none of that is news any more)
    if (this.was >= 0 && now.t - this.was > 2.5) { this.hush("asleep"); if (this.onAir && now.t >= this.onAir.until) this.onAir = null; } this.was = now.t;
    if (now.round !== this.round) { this.round = now.round; this.odds = [now.round, 0]; }
    if (this.onAir && now.t >= this.onAir.until) this.finish(now);
    if (now.mode === 0 && this.onAir) this.cut("commentary is off");
    for (let i = this.queue.length - 1; i >= 0; i--) if (now.t > this.queue[i].until) { this.note(this.queue[i], "", "too late to mention"); this.queue.splice(i, 1); }
    if (!this.queue.length) return; const ready = this.queue.filter((q) => now.t >= q.from); if (!ready.length) return; const q = ready.reduce((a, b) => (b.rank > a.rank ? b : a));
    if (this.onAir) { if (q.rank <= this.onAir.rank) return; this.stop(AIR.cut, "something better"); this.note(this.onAir, this.onAir.clip.id, "cut short"); this.lastEnd = now.t; this.onAir = null; this.story = ""; q.from = now.t + AIR.cut; return; }
    this.queue.splice(this.queue.indexOf(q), 1);
    const clip = clipOf(q.clip!)!;
    // nothing talks over a mark on the clock: if it would still be going then, it isn't said
    if (!q.force && q.rank < RANK.half) { const end = clip.ms / 1000 + AIR.hush; for (const mark of [30, 10, 0]) { const to = now.bell - mark; if (to > 0 && to < end) { this.note(q, clip.id, "it would talk over the clock"); return; } } }
    this.hat.used(clip, now.round); this.onAir = { clip, rank: q.rank, event: q.event, key: q.key, from: now.t, until: now.t + clip.ms / 1000 + 0.12, story: q.story }; this.since.set(q.event, now.t); this.lastEvent = q.event; if (q.odd) this.odds[1]++; if (q.story) { this.story = q.story; this.part = q.part ?? 1; } else this.story = "";
    { const [lo, hi] = PACE[now.mode === 3 ? 3 : 2].gap; this.nextJoke = Math.max(this.nextJoke, this.onAir.until + lo + this.dice() * (hi - lo)); } // (from the moment he opens his mouth: a second joke used to be able to wait behind the first)
    this.note(q, clip.id, "ON AIR"); this.play(this.onAir);
  }
  private finish(now: Now) { this.onAir = null; this.lastEnd = now.t; }
  /** whatever he was going to say, never mind */
  hush(why = "moved on", below = 99) { for (const q of this.queue) if (q.rank < below) this.note(q, "", why); this.queue = this.queue.filter((q) => q.rank >= below); }
  /** and stop talking */
  cut(why: string, secs: number = AIR.cut) { if (!this.onAir) return; this.note(this.onAir, this.onAir.clip.id, why); this.onAir = null; this.story = ""; this.stop(secs, why); }
  /** the day, the night, the news, the end: jokes about a minute ago belong to a minute ago */
  turn() { this.hush("the round has moved on", RANK.half); if (this.onAir && this.onAir.rank < RANK.half) this.cut("the round has moved on"); }
  /** out of the match, into another: nothing of this one comes along */
  reset() { this.hush("another match"); this.cut("another match"); this.heard.clear(); this.hat.forget(); this.since.clear(); this.lastEvent = this.story = ""; this.nextJoke = 0; this.lastEnd = -1e9; this.odds = [0, 0]; this.was = -1; }
  /** (tests, the audition page) */
  get waiting(): readonly Offer[] { return this.queue; } get quietFor(): number { return Math.max(0, this.nextJoke - Math.max(0, this.was)); }
}
