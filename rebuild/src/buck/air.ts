// RB43.1: BUCK ON THE AIR: the one place where what he says (desk.ts), his voice (voice.ts), his face (ui/buck.ts) and the card under the clock come together. The written news (tnn.ts) uses the same card: when he has something to say about the same thing it is one card, not two.
import type { Story } from "../tnn.js"; import { Buck, type Mood } from "../ui/buck.js"; import { icon } from "../ui/icons.js"; import { lootPic } from "../render/portraits.js"; import { settings } from "../settings.js"; import { sfx } from "../audio.js";
import { clipOf } from "../sim/buck.js"; import { Beat, type Scene } from "./beat.js"; import { Desk, RANK, type Chatty, type Now, type OnAir, type Offer } from "./desk.js"; import { bring, mouthNow, ready, silence, speak, speaking } from "./voice.js"; import type { SimEvent } from "../sim/sim.js";
/** what the card says over his words, by what they are about; the little picture; the look on his face */
export const CARD: Record<string, [head: string, icon: string, mood: Mood]> = {
  half: ["THIRTY SECONDS", "clock", "panic"], ten: ["TEN SECONDS", "clock", "panic"], end: ["THAT'S TIME", "clock", "news"], pursuit: ["POLICE PURSUIT", "police", "chase"], backup: ["MORE POLICE", "police", "chase"], assault: ["OFFICER DOWN", "police", "shock"], arrest: ["ARREST REPORT", "police", "smug"], escape: ["SUSPECT AT LARGE", "police", "suspicious"],
  ko: ["STREET FIGHT", "fist", "shock"], brawl: ["STREET BRAWL", "fist", "thrilled"], slip: ["FRUIT INCIDENT", "warn", "suspicious"], slide: ["PAVEMENT NEWS", "warn", "smug"], car: ["TRAFFIC NEWS", "car", "shock"], fall: ["PHYSICS NEWS", "warn", "news"], epic: ["A GOOD FIND", "loot", "money"], legend: ["LEGENDARY FIND", "crown", "thrilled"], bin: ["LEGENDARY FIND", "scrap", "shock"],
  rain: ["RAIN", "warn", "suspicious"], heavy: ["HEAVY RAIN", "warn", "smug"], clear: ["IT'S STOPPED", "clock", "news"], night: ["NIGHTFALL", "moon", "suspicious"], ducks: ["TRAFFIC TROUBLE", "car", "news"], lag: ["DUCK LATEST", "warn", "panic"], catch: ["DUCK LATEST", "crown", "thrilled"], jam: ["TRAFFIC TROUBLE", "car", "news"], trolley: ["TRAFFIC TROUBLE", "car", "panic"], pigeons: ["PIGEON NEWS", "warn", "panic"], spill: ["TRAFFIC TROUBLE", "scrap", "thrilled"],
  recap: ["PROPERTY REPORT", "fort", "news"], richest: ["PROPERTY REPORT", "crown", "money"], poorest: ["PROPERTY REPORT", "fort", "smug"], jailstat: ["CRIME REPORT", "cuffs", "smug"], kostats: ["CRIME REPORT", "fist", "thrilled"], lootstat: ["CRIME REPORT", "loot", "shock"], empty: ["MISSING PERSON", "warn", "suspicious"], close: ["FINANCIAL NEWS", "crown", "money"], win: ["WE HAVE A WINNER", "crown", "thrilled"],
  skater: ["SPORT", "warn", "news"], movers: ["PROPERTY NEWS", "fort", "news"], bush: ["GARDENING", "warn", "suspicious"], tourist: ["TRAVEL", "warn", "news"], pizza: ["FOOD NEWS", "warn", "sad"], statue: ["THE ARTS", "warn", "suspicious"], tyre: ["TRAFFIC TROUBLE", "car", "news"], tape: ["LOCAL HERO", "crown", "thrilled"], knight: ["FASHION", "crown", "thrilled"], policeduck: ["POLICE NEWS", "police", "news"],
};
/** the written story and the spoken line are about the same thing */
const SAME: [RegExp, RegExp][] = [[/NIGHT SHIFT/, /^night$/], [/RAIN/, /^(rain|heavy)$/], [/^POLICE AFTER/, /^(pursuit|backup)$/], [/LEGENDARY|FOUND IN A/, /^(legend|bin)$/], [/NICKED/, /^arrest$/], [/WINS TRASHINGTON/, /^win$/], [/^TIME!/, /^end$/], [/WEALTHY|FINANCIAL|ALL THE MONEY|HALFWAY/, /^close$/]];
const about = (s: Story, event: string) => SAME.some(([h, e]) => h.test(s.head) && e.test(event));
const $ = (id: string) => document.getElementById(id)!;
export class Air {
  readonly desk: Desk; readonly beat: Beat; private story: Story | null = null; private line: OnAir | null = null; private going = 0; private next = 0; private shown = ""; private now: Now = { t: 0, round: 0, bell: Infinity, mode: 2 }; /** how the last one went, for the audition page */ how = "";
  constructor(readonly face: Buck, /** is the round-up on? Then he is at that desk, not in the corner */ private readonly atDesk: () => boolean, private readonly colours: readonly string[], private readonly iconOf: (k: Story["icon"]) => string, private readonly moodOf: (s: Story) => Mood) {
    this.desk = new Desk(Math.random, (on) => { this.line = on; this.how = "asked for"; speak(on.clip, (h) => { this.how = h; }); this.card(); }, (secs) => { silence(secs); this.line = null; this.card(); }, (c) => ready(c.id)); this.beat = new Beat((o) => this.offer(o));
  }
  get talking(): boolean { return !!speaking.clip && speaking.sound; }
  offer(o: Offer): string { return this.desk.offer(o, this.now); }
  /** something the host says he says, to everybody */
  shared(clip: string, n: number, match: number) { const c = clipOf(clip); if (!c) return; this.offer({ event: c.event, clip, key: `all:${match}:${n}`, rank: c.event === "win" ? RANK.win : c.event === "end" ? RANK.end : c.rank === "timer" ? RANK.half : c.rank === "news" ? RANK.news : RANK.rare, life: c.event === "win" ? 4 : c.rank === "timer" ? 1 : 3, after: c.event === "win" ? 0.6 : c.rank === "timer" ? 0 : 1.2 }); }
  /** on the round-up, as its picture comes up: `left` = how long that picture stays (s) */
  remark(clip: string, key: string, left: number, opening: boolean) { const c = clipOf(clip); if (c && (opening || c.ms / 1000 < left - 0.2)) this.offer({ event: c.event, clip, key: `recap:${key}`, rank: RANK.recap, life: opening ? 2.8 : 0.9, after: opening ? 0.2 : 0.35 }); }
  hear(e: SimEvent, s: Scene) { if (this.now.mode > 1) this.beat.hear(e, s); }
  /** each frame of a match. `far` = seconds to the bell */
  step(s: Scene, bell: number, watch: boolean) {
    this.now = { t: s.t, round: s.round, bell, mode: settings.tnnMode as Chatty }; const was = this.desk.onAir; this.desk.step(this.now); if (was && !this.desk.onAir && this.line) { this.line = null; this.card(); }
    if (watch && this.now.mode > 1) this.beat.step(s);
    // (what will certainly be wanted in a moment is fetched now)
    if (this.now.mode > 0) { if (s.t > this.next) { this.next = s.t + 1.2; bring(); } if (bell < 50 && bell > 31) ready("BB011"); if (bell < 26 && bell > 11) { ready("BB012"); ready("BB013"); } }
  }
  expect(event: "win") { if (this.now.mode > 0 && event === "win") { ready("BB059"); ready("BB060"); } }
  /** the written news: a story goes up, or comes down. May it, just now? (Not over his shoulder in the middle of a line about something else, unless it is BREAKING) */
  free(next?: Story | null): boolean { return !this.line || !next || about(next, this.line.event); } // (RB43.1.1: nor for BREAKING news. He is never more than five seconds)
  write(s: Story | null) { this.story = s; this.card(!!s && !s.tower); }
  private card(fresh = false) {
    const el = $("tnn"), s = this.story && !this.story.tower ? this.story : null, l = this.line, subs = settings.tnnSubtitles; clearTimeout(this.going);
    const c = l ? CARD[l.event] ?? ["NEWS", "clock", "news"] : null, mood: Mood = c ? c[2] : this.story ? this.moodOf(this.story) : "news"; this.face.still = settings.stillHands || settings.reducedMotion; if (l || this.story) { if (!this.face.on || this.face.mood !== mood || fresh || l) this.face.start(mood, performance.now()); } else this.face.stop();
    if (this.atDesk()) return; if (!s && !l) { if (this.shown) { this.shown = ""; el.classList.add("going"); this.going = window.setTimeout(() => { el.classList.add("hidden"); el.classList.remove("going"); }, 170); } return; }
    if (!$("tnn-buck").contains(this.face.cv)) $("tnn-buck").append(this.face.cv);
    const pair = !!s && !!l && about(s, l.event), use = s && (!l || pair) ? s : null, head = use ? use.head : c![0], quote = l ? (subs ? `"${l.clip.says}"` : "") : "", says = use ? (use.fact || !quote ? `${use.sub ? use.sub + "." : ""}${l && quote ? " " + quote : ""}` : l ? quote : use.sub || use.says) : quote, key = head + says + (l ? "+" : ""); if (key === this.shown) return;
    const again = !!this.shown; this.shown = key; el.classList.remove("going"); $("tnn-head").textContent = head; $("tnn-tag").textContent = use ? (use.big ? "Breaking" : use.tag ?? "News, probably") : "Buck Boxley"; $("tnn-says").textContent = says; $("tnn-says").classList.toggle("hidden", !says);
    $("tnn-pic").innerHTML = use?.kind !== undefined ? lootPic(use.kind) : icon(use ? this.iconOf(use.icon) : c![1]); el.style.setProperty("--who", use?.who !== undefined ? this.colours[use.who % 4] : "transparent"); el.classList.toggle("big", !!use?.big); el.classList.toggle("air", !!l); el.classList.toggle("written", !l);
    if (!again) { el.classList.add("hidden"); void el.offsetWidth; } el.classList.remove("hidden"); if (use && fresh) sfx.tnn(!!use.big);
  }
  /** everything stops: the match is left, or over and another begins, or the line has gone */
  reset() { this.desk.reset(); this.beat.reset(); silence(0.12); this.line = this.story = null; this.now = { ...this.now, t: 0 }; this.next = 0; this.face.stop(); this.shown = "x"; this.card(); }
  turn() { this.desk.turn(); }
  /** (the settings) a word from him, to hear how loud that is */
  sample() { const c = clipOf("BB015"); if (c && !speaking.clip && settings.tnnMode > 0) speak(c); }
  /** his mouth, for whoever draws him */
  static mouth = () => mouthNow();
}
