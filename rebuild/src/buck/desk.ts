// RB43.1, RB43.2: BUCK BOXLEY'S RUNNING ORDER, on your own machine. Things happen (sim/buck.ts tells everybody the shared ones, beat.ts notices your own, and what you are in the middle of); this decides which of them he talks about, and when.
// RB43.2, Blake: "approximately one entertaining broadcast every 15 seconds". So nothing is turned away for being too soon any more: it WAITS, for as long as it is still news, and when the next window opens the best of what is true just then goes out.
// Every broadcast is: picked -> both sounds in hand -> the jingle -> his voice -> a look into the camera. A recording counts as heard when his VOICE starts, and not before: not when it is picked, not when it fails, not when somebody switches him off half-way through the jingle.
// It knows no browser and no clock of its own: a test can run a whole evening through it in a moment.
import { clipOf, clipsFor } from "../sim/buck.js";
import type { Clip } from "../sim/buckclips.js";

/** 0 off, 1 essential only (the clock, the winner), 2 reduced, 3 often, 4 LIVE */
export type Chatty = 0 | 1 | 2 | 3 | 4;
/** who talks over whom */
export const RANK = { win: 6, end: 5, half: 4, ten: 4, news: 3, recap: 3, rare: 2, joke: 1, /** something you are doing anyway */ small: 0 } as const;
export type Sting = "flash" | "opener";
/** seconds from the first note of the jingle to his first word (audio.json's `leadMs`) */
export const LEAD: Record<Sting, number> = { flash: 0.35, opener: 1.04 };
/** `gap`: seconds from the start of one broadcast to the next one's window; `first`: and to the first, once you are in control; `news`: news needn't wait for the window, only this long after he last stopped; `each`: before the same SORT of thing again (if there is anything else);
 *  `rest`: before the same recording again, and that much again by `tired` each time it has been heard; `chance`: in 100, that he bothers; `local`: street oddities in a round */
export const PACE: Record<2 | 3 | 4, { gap: [number, number]; first: [number, number]; news: number; each: number; rest: number; tired: number; chance: number; local: number }> = {
  2: { gap: [40, 56], first: [14, 24], news: 18, each: 100, rest: 300, tired: 0.5, chance: 90, local: 2 },
  3: { gap: [24, 36], first: [8, 14], news: 10, each: 55, rest: 180, tired: 0.4, chance: 100, local: 3 },
  4: { gap: [12, 18], first: [5, 8], news: 4, each: 26, rest: 78, tired: 0.2, chance: 100, local: 99 },
};
export const AIR = { /** a thing is worth mentioning for this long unless it says otherwise (s) */ wait: 6, /** how long he takes to stop when something better comes in (s) */ cut: 0.1, /** clear air before a mark on the clock, on top of its own jingle (s) */ hush: 0.5, /** REDUCED: no jokes at all from this near the bell (s) */ last: 34, /** the look into the camera after he has finished (s) */ hold: 0.24, /** this late for a mark on the clock and it isn't said (s) */ late: 0.7, /** how long both sounds may take to arrive (s) */ fetch: 2.5, /** quiet after something has failed (s) */ backoff: 4, /** nothing to say: look again in (s) */ again: 1.5 };
export interface Offer { /** what it is about: the manifest's word for it */ event: string; /** this very incident: heard of once, whatever the network says twice */ key: string; rank: number; /** the host has picked the recording */ clip?: string; /** let the joke land first (s) */ after?: number; /** too late to mention after this long (s, from when it happened) */ life?: number; /** the next part of a story he has started (the ducks): said whatever the gaps, or not at all if he never told the first part */ story?: string; part?: number; /** only recordings that suit */ fits?: (c: Clip) => boolean; /** one of the city's oddities */ odd?: boolean;
  /** is it STILL true? asked again the moment before he opens his mouth */ still?: () => boolean; /** his first word belongs exactly this many seconds before the bell */ mark?: number; /** the long jingle */ big?: boolean; /** he must have finished this many seconds from now (the round-up's pictures change) */ by?: number; /** (the audition page) say it now */ force?: boolean }
interface Waiting extends Offer { from: number; until: number; end: number; /** when its recordings were first asked for */ asked?: number; pick?: Clip; drawn?: boolean }
export interface Now { /** seconds, any clock that only goes forward */ t: number; round: number; /** seconds to the bell; Infinity when there is none coming */ bell: number; mode: Chatty; /** there is nothing else going on that a joke would be in the way of (not a menu, a cell, a pause, the round-up) */ free?: boolean; /** no sound is coming out at all (muted, turned right down, not allowed yet): then he isn't on, and nothing has gone wrong */ deaf?: boolean }
export type Phase = "sting" | "speech" | "hold";
export interface OnAir { clip: Clip; rank: number; event: string; key: string; sting: Sting; phase: Phase; /** the jingle's first note */ from: number; /** his first word, once he has said it */ spoke: number; until: number; story?: string; odd?: boolean; part?: number }
export interface Note { t: number; event: string; key: string; clip: string; what: string }
/** the hands that do it: voice.ts in a browser, a few numbers in a test */
export interface Studio {
  /** are this recording and this jingle here and unpacked? ("no" = they never will be). Asking fetches them */ ready(clip: Clip, sting: Sting): "yes" | "wait" | "no";
  /** start the jingle now, and his voice after it. False = it couldn't be done */ play(on: OnAir): boolean;
  /** how far the sound has really got */ at(): "sting" | "speech" | "done" | "gone";
  /** let it all go, over this long */ stop(secs: number, why: string): void;
  /** nothing has happened lately: what is the player in the middle of? */ fill?(now: Now): Offer[];
  /** the picture needs changing */ turned?(on: OnAir | null): void;
}
/** what has gone out, for the tests and the development view */
export interface Tally { offered: number; stings: number; spoken: number; finished: number; cut: number; failed: number; repeats: number; starts: number[]; ids: string[]; /** why things weren't said */ why: Record<string, number> }

export class Desk {
  onAir: OnAir | null = null; readonly log: Note[] = []; tally: Tally = { offered: 0, stings: 0, spoken: 0, finished: 0, cut: 0, failed: 0, repeats: 0, starts: [], ids: [], why: {} };
  private queue: Waiting[] = []; private heard = new Set<string>(); private readonly plays = new Map<string, { at: number; n: number }>(); private lastEnd = -1e9; private window = Infinity; private free = false; private readonly since = new Map<string, number>(); private lastEvent = ""; private story = ""; private part = 0; private odds: [number, number] = [0, 0]; private was = -1; private round = 0; private rested = -1e9; private look = -1e9; private readonly lost = new Map<string, number>(); private quiet = -1e9; private n = 0;
  constructor(private readonly dice: () => number, private readonly studio: Studio) {}
  private note(o: { event: string; key: string }, clip: string, what: string, count = true) { this.log.push({ t: this.was, event: o.event, key: o.key, clip, what }); if (this.log.length > 240) this.log.shift(); if (count) this.tally.why[what] = (this.tally.why[what] ?? 0) + 1; }
  private pace(mode: Chatty) { return PACE[mode >= 4 ? 4 : mode === 3 ? 3 : 2]; }
  private between([a, b]: readonly [number, number]) { return a + this.dice() * (b - a); }
  /** something has happened. Returns why not, or "" if it is going out, or waiting for its moment */
  offer(o: Offer, now: Now): string {
    if (this.was < 0) this.was = now.t; this.tally.offered++; const no = (why: string) => { this.note(o, o.clip ?? "", why); return why; };
    if (this.heard.has(o.key)) return no("heard already"); this.heard.add(o.key); if (this.heard.size > 600) this.heard = new Set([...this.heard].slice(-300));
    if (now.mode === 0) return no("commentary is off"); if (now.deaf) return no("no sound"); if (now.mode === 1 && o.rank < RANK.half) return no("essential only");
    if (o.story && (o.part ?? 0) > 1 && !(o.story === this.story && (o.part ?? 0) === this.part + 1)) return no("never told the beginning");
    if (o.clip && !clipOf(o.clip)) return no("no such recording"); const from = now.t + (o.after ?? 0), q: Waiting = { ...o, from, until: o.mark !== undefined ? now.t + 30 : from + (o.life ?? AIR.wait), end: o.by !== undefined ? now.t + o.by : Infinity };
    this.queue.push(q); if (o.clip) this.studio.ready(clipOf(o.clip)!, o.big ? "opener" : "flash"); return "";
  }
  /** which recording: one he hasn't used; failing that the one heard longest ago, if it has been long enough. Nothing is used up by asking */
  private draw(q: Waiting, now: Now): Clip | null {
    if (q.clip) return clipOf(q.clip) ?? null; const p = this.pace(now.mode), all = clipsFor(q.event).filter((c) => (this.lost.get(c.id) ?? -1e9) < now.t - 120 && (!q.fits || q.fits(c))), rest = (c: Clip) => { const h = this.plays.get(c.id); return !h ? true : q.force || q.rank >= RANK.half || now.t - h.at >= (q.rank === RANK.news ? 0.5 : 1) * p.rest * (1 + p.tired * Math.min(3, h.n - 1)); };
    const can = all.filter(rest); if (!can.length) return null; const never = can.filter((c) => !this.plays.has(c.id)); if (never.length) return never[Math.min(never.length - 1, Math.floor(this.dice() * never.length))]; return can.sort((a, b) => this.plays.get(a.id)!.at - this.plays.get(b.id)!.at)[0];
  }
  /** from the first note to the end of the look into the camera */
  private length(c: Clip, s: Sting) { return LEAD[s] + c.ms / 1000 + AIR.hold; }
  /** would it still be going at a mark on the clock, or after it has to be over? */
  private clash(c: Clip, s: Sting, q: Waiting, now: Now): string {
    const end = this.length(c, s); if (now.t + end - AIR.hold > q.end) return "it wouldn't fit"; if (q.rank >= RANK.half) return "";
    for (const mark of [30, 10, 0]) { const to = now.bell - mark; if (to > -0.3 && to < end + AIR.hush + (mark ? LEAD.flash : 0)) return "it would talk over the clock"; } return "";
  }
  /** may this go out now, or must it wait? ("" = now; anything that isn't a wait is final) */
  private gate(q: Waiting, now: Now): "" | "wait" | string {
    const p = this.pace(now.mode); if (q.force || q.rank >= RANK.half) return ""; if (now.t < this.quiet || now.t < this.rested) return "wait"; if (q.key.startsWith("recap")) return ""; if (now.free === false && q.rank < RANK.news) return "wait";
    if (q.story && (q.part ?? 0) > 1) return q.story === this.story && (q.part ?? 0) === this.part + 1 ? (now.t - this.lastEnd < 1.2 ? "wait" : "") : "never told the beginning";
    if (q.rank === RANK.news) return now.t - this.lastEnd < p.news ? "wait" : "";
    if (now.mode < 3 && now.bell < AIR.last) return "the clock matters more"; if (q.odd && this.odds[0] === now.round && this.odds[1] >= p.local) return "enough oddities this round";
    if (now.t < this.window) return "wait"; if (!q.drawn) { q.drawn = true; if (this.dice() * 100 >= p.chance) return "let it pass"; } return "";
  }
  step(now: Now) {
    // (a tab that has been asleep: none of that is news any more)
    if (this.was >= 0 && now.t - this.was > 2.5) { this.hush("asleep"); this.cut("asleep"); this.window = Math.max(this.window === Infinity ? now.t : this.window, now.t + 3); } this.was = now.t;
    if (now.round !== this.round) { this.round = now.round; this.odds = [now.round, 0]; }
    if (now.mode === 0 || now.deaf) { const why = now.mode === 0 ? "commentary is off" : "no sound"; this.cut(why); this.hush(why); return; } if (now.mode === 1) { this.hush("essential only", RANK.half); if (this.onAir && this.onAir.rank < RANK.half) this.cut("essential only"); }
    const free = now.free !== false; if (free !== this.free) { this.free = free; if (free) this.window = Math.min(now.t + this.between(this.pace(now.mode).first), this.window === Infinity ? Infinity : Math.max(now.t + 3, this.window)); }
    this.follow(now);
    for (let i = this.queue.length - 1; i >= 0; i--) { const q = this.queue[i], stale = q.mark !== undefined ? (now.bell < q.mark - AIR.late || now.bell > q.mark + 20 ? "the clock has moved on" : "") : now.t > q.until ? "too late to mention" : now.t >= q.from && q.still && !q.still() ? "no longer true" : ""; if (stale) { this.note(q, q.pick?.id ?? q.clip ?? "", stale); this.queue.splice(i, 1); } }
    // a mark on the clock: the jingle starts just ahead of it, so that the word lands on it
    for (const q of this.queue) if (q.mark !== undefined) { const c = clipOf(q.clip!)!; this.studio.ready(c, "flash"); if (now.bell - q.mark > LEAD.flash + 0.012) continue; if (this.onAir) this.cut("the clock"); this.queue.splice(this.queue.indexOf(q), 1); if (this.studio.ready(c, "flash") === "yes") this.start(q, c, "flash", now); else this.fail(q, c, now, "the recording wasn't here in time"); return; }
    const ready = this.queue.filter((q) => q.mark === undefined && now.t >= q.from); if (this.onAir) { const q = ready.filter((q) => q.rank > this.onAir!.rank && (q.rank >= RANK.half || (q.rank === RANK.news && this.onAir!.phase === "sting" && this.onAir!.rank < RANK.rare))).sort((a, b) => b.rank - a.rank)[0]; if (!q) return; const c = (q.pick ??= this.draw(q, now) ?? undefined); if (!c) return; if (this.studio.ready(c, q.big ? "opener" : "flash") !== "yes") return; this.cut("something better"); q.from = now.t + AIR.cut; return; }
    if (this.choose(ready, now) || now.mode < 2 || !this.studio.fill || !free) return;
    // nothing has happened: what are they up to?
    if (now.t >= this.window && now.t >= this.look && now.t >= this.quiet && now.t >= this.rested && !this.queue.some((q) => q.asked !== undefined)) { this.look = now.t + AIR.again; const l = this.studio.fill(now).map((o): Waiting => ({ ...o, key: `${o.key}~${++this.n}`, from: now.t, until: now.t + AIR.fetch + 1, end: Infinity })); if (l.length && !this.choose(l, now, true)) { const w = l.find((q) => q.asked !== undefined); if (w) this.queue.push(w); } }
  }
  /** the best of these that may go out now. True = he is on, or about to be (its sounds are on the way) */
  private choose(l: Waiting[], now: Now, fresh = false): boolean {
    const p = this.pace(now.mode), stale = (q: Waiting) => (now.mode < 4 && q.rank === RANK.small ? (now.t - (this.since.get(q.event) ?? -1e9) < p.each / 2 ? 1 : 0) /* (what you are doing anyway: walking is still walking a minute later) */ : q.event === this.lastEvent ? 2 : now.t - (this.since.get(q.event) ?? -1e9) < p.each ? 1 : 0), order = [...l].sort((a, b) => b.rank - a.rank || stale(a) - stale(b) || b.from - a.from), drop = (q: Waiting, why: string) => { if (fresh) return; this.note(q, q.pick?.id ?? q.clip ?? "", why); const i = this.queue.indexOf(q); if (i >= 0) this.queue.splice(i, 1); };
    for (const q of order) {
      const g = this.gate(q, now); if (g === "wait") continue; if (g) { drop(q, g); continue; }
      if (now.mode < 4 && q.rank <= RANK.rare && !q.force && !q.story && stale(q)) { drop(q, "about that again already"); continue; }
      const c = (q.pick ??= this.draw(q, now) ?? undefined), s: Sting = q.big ? "opener" : "flash"; if (!c) { drop(q, "nothing new to say about it"); continue; }
      const bad = this.clash(c, s, q, now); if (bad) { if (bad === "it wouldn't fit") { const other = q.clip ? undefined : clipsFor(q.event).filter(q.fits ?? (() => true)).find((o) => !this.clash(o, s, q, now)); if (other && other !== c) { q.pick = other; } drop(q, bad); } continue; }
      const r = this.studio.ready(c, s); if (r === "yes") { const i = this.queue.indexOf(q); if (i >= 0) this.queue.splice(i, 1); this.start(q, c, s, now); return true; }
      q.asked ??= now.t; if (r === "no" || now.t - q.asked > AIR.fetch) { const i = this.queue.indexOf(q); if (i >= 0) this.queue.splice(i, 1); this.fail(q, c, now, r === "no" ? "the recording won't load" : "the recording was too slow"); return false; }
      q.until = Math.max(q.until, now.t + 0.2); return !fresh; // (on its way: nothing lesser goes instead)
    } return false;
  }
  private start(q: Waiting, clip: Clip, sting: Sting, now: Now) {
    const on: OnAir = { clip, rank: q.rank, event: q.event, key: q.key, sting, phase: "sting", from: now.t, spoke: -1, until: now.t + this.length(clip, sting), story: q.story, odd: q.odd, part: q.part }; this.onAir = on;
    if (!this.studio.play(on)) { this.onAir = null; this.fail(q, clip, now, "the sound wouldn't start"); return; } this.tally.stings++; this.note(q, clip.id, "jingle", false); this.studio.turned?.(on);
  }
  /** it never got as far as his voice: nothing is used up, and it isn't tried again */
  private fail(q: { event: string; key: string }, c: Clip, now: Now, why: string) { this.tally.failed++; if (/load/.test(why)) this.lost.set(c.id, now.t); /* (the others on the same subject aren't lost) */ this.rested = now.t + AIR.backoff; this.note(q, c.id, why); }
  /** what the sound has really done since last time */
  private follow(now: Now) {
    const on = this.onAir; if (!on) return; if (on.phase === "hold") { if (now.t >= on.until) { this.onAir = null; this.lastEnd = now.t; this.studio.turned?.(null); } return; } /* (the sound is over: there is nothing left to ask it) */ const at = this.studio.at();
    if (at === "gone") { this.onAir = null; if (on.phase === "sting") this.fail(on, on.clip, now, "the sound stopped before he spoke"); else { this.lastEnd = now.t; this.note(on, on.clip.id, "stopped early"); } this.studio.turned?.(null); return; }
    if (on.phase === "sting" && (at === "speech" || at === "done")) { on.phase = "speech"; on.spoke = now.t; this.aired(on, now); this.studio.turned?.(on); }
    if (on.phase === "speech" && at === "done") { on.phase = "hold"; on.until = now.t + (on.rank >= RANK.half || now.bell < 31 ? 0 : AIR.hold); this.tally.finished++; this.studio.turned?.(on); }
  }
  /** his voice has started. THIS is when a recording has been used, and when the next one's window is set */
  private aired(on: OnAir, now: Now) {
    const h = this.plays.get(on.clip.id); this.plays.set(on.clip.id, { at: now.t, n: (h?.n ?? 0) + 1 }); this.tally.spoken++; if (h) this.tally.repeats++; this.tally.starts.push(on.from); this.tally.ids.push(on.clip.id); if (this.tally.starts.length > 400) { this.tally.starts.shift(); this.tally.ids.shift(); }
    this.since.set(on.event, now.t); this.lastEvent = on.event; if (on.odd) this.odds[1]++; if (on.story) { this.story = on.story; this.part = on.part ?? 1; } else this.story = ""; this.window = on.from + this.between(this.pace(now.mode).gap); this.note(on, on.clip.id, "ON AIR", false);
  }
  /** whatever he was going to say, never mind */
  hush(why = "moved on", below = 99) { for (const q of this.queue) if (q.rank < below) this.note(q, q.pick?.id ?? "", why); this.queue = this.queue.filter((q) => q.rank >= below); }
  /** and stop talking: the jingle, the voice, the words and the picture, together */
  cut(why: string, secs: number = AIR.cut) { const on = this.onAir; if (!on) return; this.tally.cut++; this.note(on, on.clip.id, on.phase === "sting" ? `${why} (before he spoke)` : why); this.onAir = null; this.lastEnd = Math.max(this.lastEnd, this.was); this.studio.stop(secs, why); this.studio.turned?.(null); }
  /** don't start anything for this long (s): your hand is in your pocket, and that sound is worth hearing */
  hold(secs: number) { if (this.onAir?.phase === "sting" && this.onAir.rank <= RANK.joke) this.cut("your hands were busy"); /* (only in the jingle: he never stops in the middle of a word for it) */ this.quiet = Math.max(this.quiet, this.was + secs); }
  /** the day, the night, the news, the end: jokes about a minute ago belong to a minute ago */
  turn() { this.hush("the round has moved on", RANK.half); if (this.onAir && this.onAir.rank < RANK.half) this.cut("the round has moved on"); }
  /** out of the match, into another: nothing of this one comes along */
  reset() { this.hush("another match"); this.cut("another match"); this.heard.clear(); this.plays.clear(); this.lost.clear(); this.since.clear(); this.lastEvent = this.story = ""; this.window = Infinity; this.free = false; this.lastEnd = this.rested = this.look = this.quiet = -1e9; this.odds = [0, 0]; this.was = -1; this.tally = { offered: 0, stings: 0, spoken: 0, finished: 0, cut: 0, failed: 0, repeats: 0, starts: [], ids: [], why: {} }; }
  /** (tests, the development view) */
  get waiting(): readonly Offer[] { return this.queue; } get quietFor(): number { return Math.max(0, this.window === Infinity ? 0 : this.window - Math.max(0, this.was)); }
}
