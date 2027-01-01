// RB43.1 to RB43.3: BUCK BOXLEY'S MICROPHONE, on your own machine. WHAT he reports, which recording and when is settled once, by the host (sim/editor.ts; the clock, the bell and the winner: sim/buck.ts), so that everybody hears the same thing at the same moment. This plays it: one voice at a time, never late, never over the clock, and never at all if it has stopped being true.
// (RB43.3, Blake: "Replace frequent personal commentary with meaningful, shared multiplayer broadcasts." The notices each machine used to make up for itself, one every fifteen seconds, are gone, and so is their pacing.)
// Every broadcast is: picked -> both sounds in hand -> the jingle -> his voice -> a look into the camera. A recording counts as heard when his VOICE starts, and not before: not when it is picked, not when it fails, not when somebody switches him off half-way through the jingle.
// It knows no browser and no clock of its own: a test can run a whole evening through it in a moment.
import { clipOf, clipsFor } from "../sim/buck.js";
import type { Clip } from "../sim/buckclips.js";

/** 0 off, 1 essential only (the clock, the winner), 2 the news, 4 everything: the news, and a joke when it is quiet. (Any other number there has ever been counts as 4) */
export type Chatty = 0 | 1 | 2 | 3 | 4;
/** who talks over whom */
export const RANK = { win: 6, end: 5, half: 4, ten: 4, news: 3, recap: 3, joke: 1 } as const;
export type Sting = "flash" | "opener";
/** seconds from the first note of the jingle to his first word (audio.json's `leadMs`) */
export const LEAD: Record<Sting, number> = { flash: 0.35, opener: 1.04 };
export const AIR = { /** a thing is worth mentioning for this long unless it says otherwise (s) */ wait: 6, /** how long he takes to stop when something better comes in (s) */ cut: 0.1, /** clear air before a mark on the clock, on top of its own jingle (s) */ hush: 0.5, /** the look into the camera after he has finished (s) */ hold: 0.24, /** this late for a mark on the clock and it isn't said (s) */ late: 0.7, /** how long both sounds may take to arrive (s) */ fetch: 2.5, /** quiet after something has failed (s) */ backoff: 4 };
export interface Offer { /** what it is about: the manifest's word for it */ event: string; /** this very incident: heard of once, whatever the network says twice */ key: string; rank: number; /** the host has picked the recording */ clip?: string; /** let the joke land first (s) */ after?: number; /** too late to mention after this long (s, from when it happened) */ life?: number; /** only recordings that suit */ fits?: (c: Clip) => boolean;
  /** is it STILL true? asked again the moment before he opens his mouth */ still?: () => boolean; /** his first word belongs exactly this many seconds before the bell */ mark?: number; /** the long jingle */ big?: boolean; /** he must have finished this many seconds from now (the round-up's pictures change) */ by?: number }
interface Waiting extends Offer { from: number; until: number; end: number; /** when its recordings were first asked for */ asked?: number; pick?: Clip; }
export interface Now { /** seconds, any clock that only goes forward */ t: number; /** seconds to the bell; Infinity when there is none coming */ bell: number; mode: Chatty; /** no sound is coming out at all (muted, turned right down, not allowed yet): then he isn't on, and nothing has gone wrong */ deaf?: boolean }
export type Phase = "sting" | "speech" | "hold";
export interface OnAir { clip: Clip; rank: number; event: string; key: string; sting: Sting; phase: Phase; /** the jingle's first note */ from: number; /** his first word, once he has said it */ spoke: number; until: number; }
export interface Note { t: number; event: string; key: string; clip: string; what: string }
/** the hands that do it: voice.ts in a browser, a few numbers in a test */
export interface Studio {
  /** are this recording and this jingle here and unpacked? ("no" = they never will be). Asking fetches them */ ready(clip: Clip, sting: Sting): "yes" | "wait" | "no";
  /** start the jingle now, and his voice after it. False = it couldn't be done */ play(on: OnAir): boolean;
  /** how far the sound has really got */ at(): "sting" | "speech" | "done" | "gone";
  /** let it all go, over this long */ stop(secs: number, why: string): void;
  /** the picture needs changing */ turned?(on: OnAir | null): void;
}
/** what has gone out, for the tests and the development view */
export interface Tally { offered: number; stings: number; spoken: number; finished: number; cut: number; failed: number; repeats: number; starts: number[]; ids: string[]; /** why things weren't said */ why: Record<string, number> }

export class Desk {
  onAir: OnAir | null = null; readonly log: Note[] = []; tally: Tally = { offered: 0, stings: 0, spoken: 0, finished: 0, cut: 0, failed: 0, repeats: 0, starts: [], ids: [], why: {} };
  private queue: Waiting[] = []; private heard = new Set<string>(); private readonly plays = new Map<string, { at: number; n: number }>(); private was = -1; private rested = -1e9; private readonly lost = new Map<string, number>();
  constructor(private readonly dice: () => number, private readonly studio: Studio) {}
  private note(o: { event: string; key: string }, clip: string, what: string, count = true) { this.log.push({ t: this.was, event: o.event, key: o.key, clip, what }); if (this.log.length > 240) this.log.shift(); if (count) this.tally.why[what] = (this.tally.why[what] ?? 0) + 1; }
  /** something to be said. Returns why not, or "" if it is going out, or waiting for its moment */
  offer(o: Offer, now: Now): string {
    if (this.was < 0) this.was = now.t; this.tally.offered++; const no = (why: string) => { this.note(o, o.clip ?? "", why); return why; };
    if (this.heard.has(o.key)) return no("heard already"); this.heard.add(o.key); if (this.heard.size > 600) this.heard = new Set([...this.heard].slice(-300));
    if (now.mode === 0) return no("commentary is off"); if (now.deaf) return no("no sound"); if (now.mode === 1 && o.rank < RANK.half) return no("essential only");
    if (o.clip && !clipOf(o.clip)) return no("no such recording"); const from = now.t + (o.after ?? 0), q: Waiting = { ...o, from, until: o.mark !== undefined ? now.t + 30 : from + (o.life ?? AIR.wait), end: o.by !== undefined ? now.t + o.by : Infinity };
    this.queue.push(q); if (o.clip) this.studio.ready(clipOf(o.clip)!, o.big ? "opener" : "flash"); return "";
  }
  /** which recording: one he hasn't used; failing that the one heard longest ago, if it has been long enough. Nothing is used up by asking */
  private draw(q: Waiting, now: Now): Clip | null {
    if (q.clip) return clipOf(q.clip) ?? null; const all = clipsFor(q.event).filter((c) => (this.lost.get(c.id) ?? -1e9) < now.t - 120 && (!q.fits || q.fits(c))), never = all.filter((c) => !this.plays.has(c.id)); if (never.length) return never[Math.min(never.length - 1, Math.floor(this.dice() * never.length))]; return all.sort((a, b) => this.plays.get(a.id)!.at - this.plays.get(b.id)!.at)[0] ?? null;
  }
  /** from the first note to the end of the look into the camera */
  private length(c: Clip, s: Sting) { return LEAD[s] + c.ms / 1000 + AIR.hold; }
  /** would it still be going at a mark on the clock, or after it has to be over? */
  private clash(c: Clip, s: Sting, q: Waiting, now: Now): string {
    const end = this.length(c, s); if (now.t + end - AIR.hold > q.end) return "it wouldn't fit"; if (q.rank >= RANK.half) return "";
    for (const mark of [30, 10, 0]) { const to = now.bell - mark; if (to > -0.3 && to < end + AIR.hush + (mark ? LEAD.flash : 0)) return "it would talk over the clock"; } return "";
  }
  step(now: Now) {
    // (a tab that has been asleep: none of that is news any more)
    if (this.was >= 0 && now.t - this.was > 2.5) { this.hush("asleep"); this.cut("asleep"); } this.was = now.t;
    if (now.mode === 0 || now.deaf) { const why = now.mode === 0 ? "commentary is off" : "no sound"; this.cut(why); this.hush(why); return; } if (now.mode === 1) { this.hush("essential only", RANK.half); if (this.onAir && this.onAir.rank < RANK.half) this.cut("essential only"); }
    this.follow(now);
    for (let i = this.queue.length - 1; i >= 0; i--) { const q = this.queue[i], stale = q.mark !== undefined ? (now.bell < q.mark - AIR.late || now.bell > q.mark + 20 ? "the clock has moved on" : "") : now.t > q.until ? "too late to mention" : now.t >= q.from && q.still && !q.still() ? "no longer true" : ""; if (stale) { this.note(q, q.pick?.id ?? q.clip ?? "", stale); this.queue.splice(i, 1); } }
    // a mark on the clock: the jingle starts just ahead of it, so that the word lands on it
    for (const q of this.queue) if (q.mark !== undefined) { const c = clipOf(q.clip!)!; this.studio.ready(c, "flash"); if (now.bell - q.mark > LEAD.flash + 0.012) continue; if (this.onAir) this.cut("the clock"); this.queue.splice(this.queue.indexOf(q), 1); if (this.studio.ready(c, "flash") === "yes") this.start(q, c, "flash", now); else this.fail(q, c, now, "the recording wasn't here in time"); return; }
    const ready = this.queue.filter((q) => q.mark === undefined && now.t >= q.from); if (this.onAir) { const q = ready.filter((q) => q.rank > this.onAir!.rank && (q.rank >= RANK.half || (q.rank === RANK.news && this.onAir!.phase === "sting" && this.onAir!.rank < RANK.news))).sort((a, b) => b.rank - a.rank)[0]; if (!q) return; const c = (q.pick ??= this.draw(q, now) ?? undefined); if (!c) return; if (this.studio.ready(c, q.big ? "opener" : "flash") !== "yes") return; this.cut("something better"); q.from = now.t + AIR.cut; return; }
    if (now.t >= this.rested || ready.some((q) => q.rank >= RANK.half)) this.choose(ready, now);
  }
  /** the best of these that may go out now. True = he is on, or about to be (its sounds are on the way) */
  private choose(l: Waiting[], now: Now): boolean {
    const order = [...l].sort((a, b) => b.rank - a.rank || b.from - a.from), drop = (q: Waiting, why: string) => { this.note(q, q.pick?.id ?? q.clip ?? "", why); this.queue = this.queue.filter((w) => w !== q); };
    for (const q of order) {
      const c = (q.pick ??= this.draw(q, now) ?? undefined), s: Sting = q.big ? "opener" : "flash"; if (!c) { drop(q, "nothing new to say about it"); continue; }
      const bad = this.clash(c, s, q, now); if (bad) { if (bad === "it wouldn't fit") { const other = q.clip ? undefined : clipsFor(q.event).filter(q.fits ?? (() => true)).find((o) => !this.clash(o, s, q, now)); if (other && other !== c) { q.pick = other; } drop(q, bad); } continue; }
      const r = this.studio.ready(c, s); if (r === "yes") { const i = this.queue.indexOf(q); if (i >= 0) this.queue.splice(i, 1); this.start(q, c, s, now); return true; }
      q.asked ??= now.t; if (r === "no" || now.t - q.asked > AIR.fetch) { const i = this.queue.indexOf(q); if (i >= 0) this.queue.splice(i, 1); this.fail(q, c, now, r === "no" ? "the recording won't load" : "the recording was too slow"); return false; }
      q.until = Math.max(q.until, now.t + 0.2); return true; // (on its way: nothing lesser goes instead)
    } return false;
  }
  private start(q: Waiting, clip: Clip, sting: Sting, now: Now) {
    const on: OnAir = { clip, rank: q.rank, event: q.event, key: q.key, sting, phase: "sting", from: now.t, spoke: -1, until: now.t + this.length(clip, sting) }; this.onAir = on;
    if (!this.studio.play(on)) { this.onAir = null; this.fail(q, clip, now, "the sound wouldn't start"); return; } this.tally.stings++; this.note(q, clip.id, "jingle", false); this.studio.turned?.(on);
  }
  /** it never got as far as his voice: nothing is used up, and it isn't tried again */
  private fail(q: { event: string; key: string }, c: Clip, now: Now, why: string) { this.tally.failed++; if (/load/.test(why)) this.lost.set(c.id, now.t); /* (the others on the same subject aren't lost) */ this.rested = now.t + AIR.backoff; this.note(q, c.id, why); }
  /** what the sound has really done since last time */
  private follow(now: Now) {
    const on = this.onAir; if (!on) return; if (on.phase === "hold") { if (now.t >= on.until) { this.onAir = null; this.studio.turned?.(null); } return; } /* (the sound is over: there is nothing left to ask it) */ const at = this.studio.at();
    if (at === "gone") { this.onAir = null; if (on.phase === "sting") this.fail(on, on.clip, now, "the sound stopped before he spoke"); else this.note(on, on.clip.id, "stopped early"); this.studio.turned?.(null); return; }
    if (on.phase === "sting" && (at === "speech" || at === "done")) { on.phase = "speech"; on.spoke = now.t; this.aired(on, now); this.studio.turned?.(on); }
    if (on.phase === "speech" && at === "done") { on.phase = "hold"; on.until = now.t + (on.rank >= RANK.half || now.bell < 31 ? 0 : AIR.hold); this.tally.finished++; this.studio.turned?.(on); }
  }
  /** his voice has started. THIS is when a recording has been used, and when the next one's window is set */
  private aired(on: OnAir, now: Now) {
    const h = this.plays.get(on.clip.id); this.plays.set(on.clip.id, { at: now.t, n: (h?.n ?? 0) + 1 }); this.tally.spoken++; if (h) this.tally.repeats++; this.tally.starts.push(on.from); this.tally.ids.push(on.clip.id); if (this.tally.starts.length > 400) { this.tally.starts.shift(); this.tally.ids.shift(); }
    this.note(on, on.clip.id, "ON AIR", false);
  }
  /** (RB43.3) this one isn't true any more: gone from the queue, and out of the jingle if it has got that far */
  drop(key: string) { const q = this.queue.find((w) => w.key === key); if (q) { this.note(q, q.clip ?? "", "no longer true"); this.queue = this.queue.filter((w) => w !== q); } if (this.onAir?.key === key && this.onAir.phase === "sting") this.cut("no longer true"); }
  /** whatever he was going to say, never mind */
  hush(why = "moved on", below = 99) { for (const q of this.queue) if (q.rank < below) this.note(q, q.pick?.id ?? "", why); this.queue = this.queue.filter((q) => q.rank >= below); }
  /** and stop talking: the jingle, the voice, the words and the picture, together */
  cut(why: string, secs: number = AIR.cut) { const on = this.onAir; if (!on) return; this.tally.cut++; this.note(on, on.clip.id, on.phase === "sting" ? `${why} (before he spoke)` : why); this.onAir = null; this.studio.stop(secs, why); this.studio.turned?.(null); }
  /** the day, the night, the news, the end: jokes about a minute ago belong to a minute ago */
  turn() { this.hush("the round has moved on", RANK.half); if (this.onAir && this.onAir.rank < RANK.half) this.cut("the round has moved on"); }
  /** out of the match, into another: nothing of this one comes along */
  reset() { this.hush("another match"); this.cut("another match"); this.heard.clear(); this.plays.clear(); this.lost.clear(); this.rested = -1e9; this.was = -1; this.tally = { offered: 0, stings: 0, spoken: 0, finished: 0, cut: 0, failed: 0, repeats: 0, starts: [], ids: [], why: {} }; }
  /** (tests, the development view) */
  get waiting(): readonly Offer[] { return this.queue; }
}
