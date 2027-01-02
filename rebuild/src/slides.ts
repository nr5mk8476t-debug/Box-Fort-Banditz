// RB43.8: THE SOUND OF A BELLY SLIDE. It used to be a code-made grain nine times a second; now it is one recording for each slider, looked after from the moment the belly is really on the ground to the moment it isn't.
// Everything here is a decision, worked out from what the slider is doing and the clock: pure, and tested (test/slides.test.ts). The playing is somebody else's (`Bed`: main.ts, with `held` in audio.ts). Nothing is sent, and the slide itself is never touched.
export const SCRAPE = {
  /** slower than this is not a scrape (m/s), and as loud as it gets at this */ slow: 0.9, full: 10.5, /** how much of it is left at a crawl (0 to 1) */ least: 0.16,
  /** off the ground this long and it has gone (s): a kerb is shorter than that */ air: 0.06, /** how long it takes to go (s) */ out: 0.09,
  /** a new floor has to last this long to count (s), and the one fades into the other over this (s) */ settle: 0.07, cross: 0.075,
  /** one take runs out and the slide hasn't: the next comes in this much before its end (s), from this far into itself (0 to 1), past its thump */ lap: 0.13, into: 0.2,
  /** the first take comes in this fast (s): the belly's own thump is a sound already */ fade: 0.045,
  /** how often the old code-made grain goes, when there is no recording (s) */ grain: 0.11,
};
/** which recording a floor has. Not in the list = it hasn't one, and the code-made grain does it */
const TAKES: Record<string, string> = { concrete: "slide_concrete", asphalt: "slide_concrete", tiles: "slide_tile", grass: "slide_grass", wetgrass: "slide_wet_grass", gravel: "slide_gravel", timber: "slide_wood", carpet: "slide_carpet", dirt: "slide_dirt", metal: "slide_metal", leaves: "slide_leaves", cardboard: "slide_cardboard" };
export const slideCue = (floor: string): string | null => TAKES[floor] ?? null;
/** how loud at this speed, 0 to 1 */
export const scrapeLoud = (v: number): number => { const k = Math.max(0, Math.min(1, (v - SCRAPE.slow) / (SCRAPE.full - SCRAPE.slow))); return v < SCRAPE.slow ? 0 : SCRAPE.least + (1 - SCRAPE.least) * k ** 0.8; };
export interface Voice { /** 0 to 1, and it gets there smoothly */ loud(v: number): void; stop(secs: number): void; /** how much of its body is still to come (s); 0 = it has finished */ left(): number }
export interface Bed { /** there is a take of this to hand (and if there isn't, somebody is fetching one) */ ready(cue: string): boolean; play(cue: string, o: { into: number; fade: number; loud: number }): Voice | null; /** the code-made one, once */ grain(floor: string, speed: number): void }
export interface Slider { sliding: boolean; grounded: boolean; speed: number; floor: string }
interface One { floor: string; next: string; since: number; voice: Voice | null; made: boolean; grain: number; air: number; seen: number }
export class Slides {
  private readonly on = new Map<number, One>(); /** the last hundred things it did, for the tests and `__rb.slides()` */ readonly log: { t: number; who: number; what: "start" | "more" | "floor" | "stop"; cue: string }[] = [];
  private note(t: number, who: number, what: "start" | "more" | "floor" | "stop", cue: string) { this.log.push({ t, who, what, cue }); if (this.log.length > 100) this.log.shift(); }
  /** once a frame for everybody near enough to matter. `t`: seconds */
  step(who: number, s: Slider, t: number, bed: Bed) {
    let o = this.on.get(who); const going = s.sliding && s.speed >= SCRAPE.slow;
    if (!o) { if (!going || !s.grounded) return; this.on.set(who, (o = { floor: s.floor, next: s.floor, since: t, voice: null, made: false, grain: -1, air: -1, seen: t })); this.begin(o, who, t, s, bed, 0, SCRAPE.fade, "start"); return; }
    o.seen = t; if (!going) { this.end(who, t); return; }
    if (!s.grounded) { if (o.air < 0) o.air = t; if (t - o.air > SCRAPE.air) this.end(who, t); return; } o.air = -1;
    if (s.floor === o.floor) o.next = o.floor; else { if (s.floor !== o.next) { o.next = s.floor; o.since = t; } if (t - o.since >= SCRAPE.settle) { const same = !o.made && slideCue(o.floor) === slideCue(s.floor); o.floor = s.floor; if (!same) { o.voice?.stop(SCRAPE.cross); this.begin(o, who, t, s, bed, SCRAPE.into, SCRAPE.cross, "floor"); } } }
    if (o.made) { if (t >= o.grain) { o.grain = t + SCRAPE.grain; bed.grain(o.floor, s.speed); } return; }
    o.voice?.loud(scrapeLoud(s.speed)); if (!o.voice || o.voice.left() < SCRAPE.lap) { o.voice?.stop(SCRAPE.lap); this.begin(o, who, t, s, bed, SCRAPE.into, SCRAPE.lap, "more"); }
  }
  private begin(o: One, who: number, t: number, s: Slider, bed: Bed, into: number, fade: number, what: "start" | "more" | "floor") { const cue = slideCue(o.floor); o.voice = cue && bed.ready(cue) ? bed.play(cue, { into, fade, loud: scrapeLoud(s.speed) }) : null; o.made = !o.voice; if (o.made) o.grain = t; this.note(t, who, what, o.made ? "made:" + o.floor : cue!); }
  private end(who: number, t: number) { const o = this.on.get(who); if (!o) return; this.on.delete(who); o.voice?.stop(SCRAPE.out); this.note(t, who, "stop", o.floor); }
  /** anybody who wasn't stepped this frame has gone: out of earshot, out of the game, into a cell */
  sweep(t: number) { for (const [who, o] of this.on) if (o.seen < t) this.end(who, t); }
  clear(t = 0) { for (const who of [...this.on.keys()]) this.end(who, t); }
  get count() { return this.on.size; }
}
