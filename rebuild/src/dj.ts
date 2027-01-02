// RB43.6: MUSIC, NOW AND THEN. Blake's own pack (assets/audio/music1, tracks.json). Ten seconds of it at GO, for everybody, the same one; and after that the city is left alone: once in a few minutes, when you are strolling about and nobody is after you, one piece that suits where you are, once through, and then quiet again. It is never a playlist, and it is never filler.
// `Dj` decides, and knows no browser: a test plays it ten minutes in no time. `Music` does what it says. Each player's own (but the opener, which goes by the match's number): nothing about it is sent.
import pack from "../../assets/audio/music1/tracks.json"; import { audioOn, piece, unpack, type Piece } from "./audio.js";
export interface Track { id: string; title: string; path: string; ms: number; trigger: string; description: string; status: string; initial_trim_db: number }
export const TRACKS = pack as Track[]; export const trackOf = (id: string): Track | undefined => TRACKS.find((t) => t.id === id || t.id.startsWith(id + "_"));
let URLS: Record<string, string> = {}; try { URLS = import.meta.glob("../../assets/audio/music1/*.mp3", { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build: the tests */ }
const urlOf = (t: Track) => Object.entries(URLS).find(([p]) => p.endsWith("/" + t.path.split("/").pop()))?.[1];
/** the openers that are on: Blake's first choice. When he has picked others, add them here: they take turns by the match's number, so that friends hear the same one (`?opener=2` to 4 on your own link: to compare) */
export const OPENERS: readonly string[] = ["01_go_first_out_the_gate"]; export const openerFor = (match: number): Track => trackOf(OPENERS[((match % OPENERS.length) + OPENERS.length) % OPENERS.length])!;
export const DJ = { /** quiet after the opener, and after a piece has finished (s) */ first: [50, 85] as const, after: [80, 150] as const, /** it was a bad moment: ask again in (s) */ again: [15, 25] as const, /** this long without trouble first (s), and this far on foot (m) */ calm: 8, walked: 9, /** nothing starts this near the end of a round, its own length on top (s) */ end: 30, /** and no more than this many in this long (s) */ cap: 2, window: 300, /** in, and out when something happens (s) */ fadeIn: 1.5, out: 0.32, /** under the news (dB) */ news: -10, /** how near the clock tower is "at the square" (m) */ square: 34, /** a piece that is sent for and isn't here by then is let go (s) */ wait: 6 };
/** the opener, to the moment (Blake's brief): [s, dB], straight lines between. Loud; down under his GOOOO; up; and gone at ten */
export const OPENING: readonly (readonly [number, number])[] = [[0, -8], [0.11, -13], [1.65, -13], [2.1, -4], [9.4, -4], [10, -60]];
export interface Ear { /** seconds */ t: number; /** out there, in a round: not a menu that stops you, the tutorial, a cell, the round-up, the end */ live: boolean; /** the countdown is on: the opener may be on the clock already */ counting?: boolean; /** they are after you, somebody has just hit you, you have just robbed somebody */ danger: boolean; /** a page, a counter, a pause: nothing starts, but what is playing plays on */ busy: boolean; /** under a roof */ indoors: boolean; /** Buck is on, jingle and all */ news: boolean; /** how far you have walked, all told (m) */ walked: number; /** to the end of the round (s) */ left: number; rain: number; hour: number; night: boolean; /** from the clock tower (m) */ tower: number }
/** what suits this moment, and how well */
export function pool(e: Ear): [string, number][] { const out: [string, number][] = []; if (e.indoors) return out; if (e.rain > 0.25) out.push(["05_rain_awning_drizzle", 4]); if (e.tower < DJ.square && !e.night && e.rain <= 0.25) out.push(["10_square_saturday_at_the_square", 3]); if (e.hour >= 16.5 && e.hour < 19.8) out.push(["07_dusk_water_tower_sunset", 3]); else if (e.night) out.push(["09_night_after_the_last_tram", 2]); else if (e.rain <= 0.25) out.push(["06_day_pocket_change", 1], ["08_day_two_blocks_home", 1]); return out; }
export interface Order { /** play this, once */ play?: string; /** whatever is playing: fade away (s) */ stop?: number; /** make room for Buck, or stop making it */ duck?: boolean }
export class Dj {
  private next = Infinity; private calm = -1; private from = 0; private ends = -1; now: string | null = null; private ducked = false; readonly last: string[] = []; readonly starts: number[] = []; readonly tally = { played: [] as [number, string][], dropped: 0, cut: 0, capped: 0, nothing: 0 };
  constructor(private readonly dice: () => number = Math.random) {}
  private between([a, b]: readonly [number, number]) { return a + this.dice() * (b - a); }
  /** the match is off: the opener has the first ten seconds (whether it was heard or not) */
  go(t: number) { this.next = t + 10 + this.between(DJ.first); this.calm = -1; this.ends = -1; this.now = null; }
  reset() { this.next = Infinity; this.calm = this.ends = -1; this.now = null; this.ducked = false; this.last.length = this.starts.length = 0; }
  /** it never came, or something stopped it */
  gone(t: number) { if (this.now) { this.now = null; this.ends = -1; this.ducked = false; this.next = t + this.between(DJ.after); } }
  /** a few times a second. Most of the time: nothing */
  step(e: Ear): Order | null {
    if (this.now && e.t >= this.ends) this.gone(this.ends); if (this.now && (!e.live || e.danger)) { this.tally.cut++; this.gone(e.t); this.calm = -1; return { stop: DJ.out }; }
    if (this.now) { if (e.news === this.ducked) return null; this.ducked = e.news; return { duck: e.news }; }
    if (!e.live) { this.calm = -1; return null; } if (this.next === Infinity) this.next = e.t + this.between(DJ.first); /* (you came in late: the same wait) */
    if (e.danger || e.busy || e.indoors) this.calm = -1; else if (this.calm < 0) { this.calm = e.t; this.from = e.walked; }
    if (e.t < this.next) return null; /* (this is a chance. It is taken, or it is gone: nothing is saved up) */ const late = e.t - this.next > 5; this.next = e.t + this.between(DJ.again);
    if (late || this.calm < 0 || e.t - this.calm < DJ.calm || e.walked - this.from < DJ.walked || e.news) { this.tally.dropped++; return null; }
    if (this.starts.filter((s) => e.t - s < DJ.window).length >= DJ.cap) { this.tally.capped++; return null; }
    const l = pool(e).filter(([id]) => !this.last.includes(id) && e.left > DJ.end + trackOf(id)!.ms / 1000); if (!l.length) { this.tally.nothing++; return null; } let k = this.dice() * l.reduce((n, q) => n + q[1], 0), id = l[l.length - 1][0]; for (const q of l) if ((k -= q[1]) < 0) { id = q[0]; break; }
    this.now = id; this.ends = e.t + trackOf(id)!.ms / 1000; this.ducked = false; this.last.push(id); if (this.last.length > 2) this.last.shift(); this.starts.push(e.t); if (this.starts.length > 8) this.starts.shift(); this.tally.played.push([e.t, id]); return { play: id };
  }
  /** it has been sent for, and is only starting now */
  began(t: number) { if (this.now) this.ends = t + trackOf(this.now)!.ms / 1000; }
}
export class Music {
  readonly dj = new Dj(); private on: { id: string; p: Piece } | null = null; private opener: { id: string; buf: AudioBuffer } | null = null; private asked = ""; private ready: { id: string; buf: AudioBuffer } | null = null; private sent = 0; private armed = -1; readonly log: { id: string; t: number; what: string }[] = []; fetched = 0;
  constructor(private readonly pick = "") {}
  private note(id: string, what: string) { this.log.push({ id, t: performance.now() / 1000, what }); if (this.log.length > 60) this.log.shift(); }
  private async bring(id: string): Promise<AudioBuffer | null> { const t = trackOf(id), u = t && urlOf(t); if (!u) return null; try { const r = await fetch(u); if (!r.ok) return null; const a = await r.arrayBuffer(); this.fetched += a.byteLength; return await unpack(a); } catch { return null; } }
  /** the show is on, or people are waiting for it: this match's opener, and only that */
  prepare(match: number) { const id = (this.pick && trackOf(this.pick)?.trigger === "GO" ? trackOf(this.pick)! : openerFor(match)).id; if (match === this.armed || this.asked === id || !audioOn()) return; /* (this match has had its own) */ this.asked = id; this.opener = null; void this.bring(id).then((buf) => { if (buf && this.asked === id) this.opener = { id, buf }; else if (this.asked === id) this.asked = ""; }); }
  /** the last quarter of a second before GO (`left`), and GO itself (0): it goes on the audio clock once. Not here yet? Then there isn't one: never late */
  go(left: number, match: number) { if (this.armed === match || left > 0.25) return; if (left < -0.12) { this.armed = match; this.note("", "too late"); return; } const o = this.opener; if (!o) { if (left <= 0) { this.armed = match; this.note(this.asked, "not here in time"); } return; } this.armed = match; this.stop(0.05); const p = piece(o.buf, Math.max(0, left), OPENING, trackOf(o.id)!.ms / 1000); if (p) { this.on = { id: o.id, p }; this.note(o.id, "opener"); } this.opener = null; this.asked = ""; }
  /** the match is on */ launched(t: number) { this.dj.go(t); }
  step(e: Ear) {
    if (this.on?.p.done()) this.on = null; if (this.on && !this.dj.now && !e.live && !e.counting) this.stop(0.3); const o = this.dj.step(e);
    if (o?.stop) { this.sent++; this.ready = null; this.stop(o.stop); } if (o?.duck !== undefined) this.on?.p.duck(o.duck ? DJ.news : 0, o.duck ? 0.15 : 0.8);
    if (o?.play && !audioOn()) this.dj.gone(e.t); else if (o?.play) { const id = o.play, n = ++this.sent, by = e.t + DJ.wait; void this.bring(id).then((buf) => { if (n === this.sent && buf) this.ready = { id, buf }; else if (n === this.sent) this.by = 0; }); this.by = by; }
    if (this.dj.now && !this.on) { if (this.ready?.id === this.dj.now) { const t = trackOf(this.ready.id)!, s = t.ms / 1000, g = t.initial_trim_db, p = piece(this.ready.buf, 0, [[0, -60], [DJ.fadeIn * 0.35, g - 12], [DJ.fadeIn, g], [s, g]], s); this.ready = null; if (p) { this.on = { id: t.id, p }; this.dj.began(e.t); this.note(t.id, "interlude"); if (e.news) p.duck(DJ.news, 0.05); } else this.dj.gone(e.t); } else if (this.by && e.t > this.by || !this.by) { this.sent++; this.note(this.dj.now, "didn't come"); this.dj.gone(e.t); } }
  } private by = 0;
  stop(secs = 0.3) { if (this.on) { this.note(this.on.id, "stopped"); this.on.p.stop(secs); this.on = null; } }
  /** (the audition page) any of them, as the game would play it */
  async try(id: string, over = true) { const t = trackOf(id); if (!t) return; const n = ++this.sent, buf = await this.bring(t.id); if (!buf || n !== this.sent) return; this.stop(0.15); const s = t.ms / 1000, p = piece(buf, 0.05, over && t.trigger === "GO" ? OPENING : [[0, -60], [0.3, t.initial_trim_db], [s, t.initial_trim_db]], s); if (p) this.on = { id: t.id, p }; }
  get sounding(): string { return this.on && !this.on.p.done() ? this.on.id : ""; } hush() { this.sent++; this.stop(0.2); }
  reset() { this.sent++; this.ready = null; this.stop(0.3); this.dj.reset(); this.armed = -1; }
  state() { return { sounding: this.sounding, opener: this.opener?.id ?? null, log: this.log, fetched: this.fetched, tally: this.dj.tally, bytes: [this.opener?.buf, this.ready?.buf, this.on ? null : null].reduce((n, b) => n + (b ? b.length * b.numberOfChannels * 4 : 0), 0) }; }
}
