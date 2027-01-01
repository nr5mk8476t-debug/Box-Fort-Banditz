// RB43.2: THE MUSIC OF WHAT YOU ARE DOING. Four recordings, one at a time: STROLL for walking about, SNEAK once something is in your pocket that wasn't, SCRAP when somebody hits you, CHASE when the police are after YOU. It is each player's own: nothing is sent, and your friend across town hears something else.
// `Mind` decides, and knows no browser: a test can rob it and chase it in no time. `Score` plays what it says: two recordings sound together only while one is giving way to the other, and a tune that comes back carries on from where it left off.
import { playLoop, type Loop } from "./audio.js"; import { music, trackLength } from "./pack.js";
export type Mood = "none" | "stroll" | "sneak" | "chase" | "scrap";
export const SCORE = { /** how long a theft goes on being exciting (s) */ sneak: 8, /** quiet after the last punch (s), and if it was a proper exchange */ scrap: 4, row: 7, /** the police have lost sight of you: it may be for a moment (s) */ lost: 2, /** the city has the first few seconds to itself (s) */ first: 6, /** then the tune plays for this long, and stops for this long (s) */ on: [52, 74] as const, off: [18, 30] as const,
  /** how loud each is, against one another */ level: { stroll: 0.5, sneak: 0.58, chase: 0.72, scrap: 0.66 } as Record<Exclude<Mood, "none">, number>, /** indoors, and at night, the walking tune steps back */ indoors: 0.62, night: 0.78, /** how long one takes to give way to another (s) */ fade: { stroll: 0.8, sneak: 0.55, chase: 0.35, scrap: 0.35, none: 1.2 } as Record<Mood, number> };
export interface Feel { /** seconds */ t: number; /** out and about in a round: not a menu, a cell, a pause, the round-up, the end */ playing: boolean; /** somebody in uniform is running after you, now */ chased: boolean; /** they have got you, or given up */ caught: boolean; indoors: boolean; night: boolean; /** a shop's own radio is on in here */ radio: boolean }
export class Mind {
  now: Mood = "none"; private theft = -1e9; private blow = -1e9; private blows: number[] = []; private seen = -1e9; private began = -1; private turn = 0; private resting = false;
  constructor(private readonly dice: () => number = Math.random) {}
  /** something of a shop's is yours now */ stole(t: number) { this.theft = t; }
  /** a punch landed: on you, or from you */ hit(t: number) { this.blow = t; this.blows = this.blows.filter((b) => t - b < 9); this.blows.push(t); }
  /** (RB43.3) GO! The tune is there at once: no quiet start */
  kick(t: number) { this.began = t; this.resting = false; this.turn = t + SCORE.on[0]; }
  reset() { this.now = "none"; this.theft = this.blow = this.seen = -1e9; this.blows.length = 0; this.began = -1; this.resting = false; }
  step(f: Feel): Mood {
    if (!f.playing) { this.began = -1; this.seen = this.blow = -1e9; return (this.now = "none"); } if (this.began < 0) { this.began = f.t; this.turn = f.t + SCORE.first; this.resting = true; }
    if (f.caught) this.seen = -1e9; else if (f.chased) this.seen = f.t;
    if (f.t - this.seen < SCORE.lost) return (this.now = "chase"); if (f.t - this.blow < (this.blows.length >= 3 ? SCORE.row : SCORE.scrap)) return (this.now = "scrap"); if (f.t - this.theft < SCORE.sneak) return (this.now = "sneak");
    // the walking tune comes and goes: the city is worth hearing too. (Just after any excitement it is there: silence would feel like a fault)
    if (this.now !== "stroll" && this.now !== "none") { this.resting = false; this.turn = f.t + 24; } if (f.t >= this.turn) { this.resting = !this.resting; const [a, b] = this.resting ? SCORE.off : SCORE.on; this.turn = f.t + a + this.dice() * (b - a); }
    return (this.now = this.resting || f.radio ? "none" : "stroll");
  }
}
export class Score {
  readonly mind = new Mind(); private playing: { mood: Exclude<Mood, "none">; loop: Loop } | null = null; private going: { loop: Loop; until: number } | null = null; private readonly left = new Map<Mood, number>(); /** how often it has changed (tests: a fight is one change, not one a punch) */ changes = 0;
  get mood(): Mood { return this.mind.now; } get sounding(): Mood { return this.playing?.mood ?? "none"; }
  /** how many are sounding at once (never more than two) */
  voices(now = performance.now()): number { return (this.playing ? 1 : 0) + (this.going && this.going.until > now ? 1 : 0); }
  step(f: Feel) {
    const want = this.mind.step(f), level = want === "none" ? 0 : SCORE.level[want] * (want === "stroll" ? (f.indoors ? SCORE.indoors : 1) * (f.night ? SCORE.night : 1) : 1), now = performance.now(); if (this.playing?.mood === want) { this.playing.loop.set(level, 0.9); return; }
    if (want === "none") { this.drop(SCORE.fade.none); return; }
    const buf = music(want); if (!buf) return; /* (on its way: what is playing goes on, and if things have changed again by the time it comes, it isn't started) */ if (this.going && this.going.until > now) return;
    const old = this.playing, secs = SCORE.fade[want], len = trackLength(want), beat = 0.625; let from = this.left.get(want) ?? 0; if (old && /stroll|sneak/.test(old.mood) && /stroll|sneak/.test(want)) from += (((old.loop.pos() - from) % beat) + beat) % beat; // (those two are the same tempo: the beat doesn't stumble)
    this.drop(secs); const loop = playLoop(buf, "score", from, len, level, secs); if (loop) { this.playing = { mood: want, loop }; this.changes++; }
  }
  private drop(secs: number) { const p = this.playing; if (!p) return; this.left.set(p.mood, p.loop.pos()); p.loop.stop(secs); this.going = { loop: p.loop, until: performance.now() + secs * 1000 + 40 }; this.playing = null; }
  stop(secs = 0.4) { this.mind.reset(); this.drop(secs); } reset() { this.stop(0.3); this.left.clear(); this.changes = 0; }
}
