// RB43.1: BUCK ON THE AIR: the one place where what he says (desk.ts), his voice (voice.ts), his face (ui/buck.ts) and the card under the clock come together. The written news (tnn.ts) uses the same card: when he has something to say about the same thing it is one card, not two.
import type { Story } from "../tnn.js"; import { Buck, type Mood } from "../ui/buck.js"; import { icon } from "../ui/icons.js"; import { lootPic } from "../render/portraits.js"; import { settings } from "../settings.js"; 
import { clipOf } from "../sim/buck.js"; import { Beat, type Scene } from "./beat.js"; import { Desk, RANK, type Chatty, type Now, type OnAir, type Offer } from "./desk.js"; import { bring, inHand, mouthNow, ready, silence, speak, speaking, stage, warm } from "./voice.js"; import { deskReady } from "../audio.js"; import { Snow } from "../ui/snow.js"; import type { SimEvent } from "../sim/sim.js";
/** what the card says over his words, by what they are about; the little picture; the look on his face */
export const CARD: Record<string, [head: string, icon: string, mood: Mood]> = {
  half: ["THIRTY SECONDS", "clock", "panic"], ten: ["TEN SECONDS", "clock", "panic"], end: ["THAT'S TIME", "clock", "news"], pursuit: ["POLICE PURSUIT", "police", "chase"], backup: ["MORE POLICE", "police", "chase"], assault: ["OFFICER DOWN", "police", "shock"], arrest: ["ARREST REPORT", "police", "smug"], escape: ["SUSPECT AT LARGE", "police", "suspicious"],
  ko: ["STREET FIGHT", "fist", "shock"], brawl: ["STREET BRAWL", "fist", "thrilled"], slip: ["FRUIT INCIDENT", "warn", "suspicious"], slide: ["PAVEMENT NEWS", "warn", "smug"], car: ["TRAFFIC NEWS", "car", "shock"], fall: ["PHYSICS NEWS", "warn", "news"], epic: ["A GOOD FIND", "loot", "money"], legend: ["LEGENDARY FIND", "crown", "thrilled"], bin: ["LEGENDARY FIND", "scrap", "shock"],
  rain: ["RAIN", "warn", "suspicious"], heavy: ["HEAVY RAIN", "warn", "smug"], clear: ["IT'S STOPPED", "clock", "news"], night: ["NIGHTFALL", "moon", "suspicious"], ducks: ["TRAFFIC TROUBLE", "car", "news"], lag: ["DUCK LATEST", "warn", "panic"], catch: ["DUCK LATEST", "crown", "thrilled"], jam: ["TRAFFIC TROUBLE", "car", "news"], trolley: ["TRAFFIC TROUBLE", "car", "panic"], pigeons: ["PIGEON NEWS", "warn", "panic"], spill: ["TRAFFIC TROUBLE", "scrap", "thrilled"],
  recap: ["PROPERTY REPORT", "fort", "news"], richest: ["PROPERTY REPORT", "crown", "money"], poorest: ["PROPERTY REPORT", "fort", "smug"], jailstat: ["CRIME REPORT", "cuffs", "smug"], kostats: ["CRIME REPORT", "fist", "thrilled"], lootstat: ["CRIME REPORT", "loot", "shock"], empty: ["MISSING PERSON", "warn", "suspicious"], close: ["FINANCIAL NEWS", "crown", "money"], win: ["WE HAVE A WINNER", "crown", "thrilled"],
  walk: ["AROUND TOWN", "clock", "smug"], shop: ["CONSUMER NEWS", "loot", "smug"], pocket: ["FASHION", "pocket", "smug"], haul: ["FREIGHT NEWS", "crate", "news"], home: ["REAL ESTATE", "fort", "smug"], bank: ["FINANCIAL NEWS", "fort", "money"],
  skater: ["SPORT", "warn", "news"], movers: ["PROPERTY NEWS", "fort", "news"], bush: ["GARDENING", "warn", "suspicious"], tourist: ["TRAVEL", "warn", "news"], pizza: ["FOOD NEWS", "warn", "sad"], statue: ["THE ARTS", "warn", "suspicious"], tyre: ["TRAFFIC TROUBLE", "car", "news"], tape: ["LOCAL HERO", "crown", "thrilled"], knight: ["FASHION", "crown", "thrilled"], policeduck: ["POLICE NEWS", "police", "news"],
};
/** the written story and the spoken line are about the same thing */
const SAME: [RegExp, RegExp][] = [[/NIGHT SHIFT/, /^night$/], [/RAIN/, /^(rain|heavy)$/], [/^POLICE AFTER/, /^(pursuit|backup)$/], [/LEGENDARY|FOUND IN A/, /^(legend|bin)$/], [/NICKED/, /^arrest$/], [/WINS TRASHINGTON/, /^win$/], [/^TIME!/, /^end$/], [/WEALTHY|FINANCIAL|ALL THE MONEY|HALFWAY/, /^close$/]];
const about = (s: Story, event: string) => SAME.some(([h, e]) => h.test(s.head) && e.test(event));
const $ = (id: string) => document.getElementById(id)!;
export class Air {
  readonly desk: Desk; readonly beat: Beat; private story: Story | null = null; private line: OnAir | null = null; private going = 0; private next = 0; private shown = ""; private now: Now = { t: 0, round: 0, bell: Infinity, mode: 2 }; private readonly snow = new Snow(); /** how the last one went, for the audition page */ how = "";
  constructor(readonly face: Buck, /** is the round-up on? Then he is at that desk, not in the corner */ private readonly atDesk: () => boolean, private readonly colours: readonly string[], private readonly iconOf: (k: Story["icon"]) => string) {
    this.beat = new Beat((o) => this.offer(o));
    this.desk = new Desk(Math.random, { ready: (c, s) => inHand(c, s), play: (on) => { const ok = speak(on.clip, on.sting); this.how = ok ? "jingle" : "the sound wouldn't start"; return ok; }, at: stage, stop: (secs) => silence(secs), fill: () => this.beat.small(), turned: (on) => this.turned(on) });
  }
  /** his own voice, not the jingle */
  get talking(): boolean { return speaking.sound; }
  get still(): boolean { return settings.stillHands || settings.reducedMotion; }
  offer(o: Offer): string { this.now.mode = settings.tnnMode as Chatty; /* (as it is now, not as it was a picture ago) */ return this.desk.offer(o, this.now); }
  /** something the host says he says, to everybody. The thirty and the ten are told a few seconds early: his first word belongs ON the mark */
  shared(clip: string, n: number, match: number) { const c = clipOf(clip); if (!c) return; const mark = c.event === "half" ? 30 : c.event === "ten" ? 10 : undefined; this.offer({ event: c.event, clip, key: `all:${match}:${n}`, rank: c.event === "win" ? RANK.win : c.event === "end" ? RANK.end : c.rank === "timer" ? RANK.half : c.rank === "news" ? RANK.news : RANK.rare, mark, big: c.event === "win" || c.event === "close", life: c.event === "win" ? 4 : c.event === "end" ? 1.6 : c.rank === "news" ? 8 : 12, after: c.event === "win" ? 0.6 : c.rank === "timer" ? 0 : 1.2 }); }
  /** on the round-up, as its picture comes up: `left` = how long that picture stays (s) */
  remark(clip: string, key: string, left: number, opening: boolean) { const c = clipOf(clip); if (c) this.offer({ event: c.event, clip, key: `recap:${key}`, rank: RANK.recap, big: opening, life: opening ? 4.2 : 2.4, after: opening ? 0.05 : 0.1, by: opening ? left + 1.6 : left - 0.1 }); }
  hear(e: SimEvent, s: Scene) { if (e.t === "bust" && e.p === s.me && /^(pursuit|backup|escape)$/.test(this.desk.onAir?.event ?? "")) this.desk.cut("they have got you"); /* ("a suspect is fleeing", over a cell door, would be a lie) */ if (this.now.mode > 1) this.beat.hear(e, s); }
  /** each frame of a match. `bell` = seconds to it. `watch` = he may notice things; `free` = a joke would be in nobody's way */
  step(s: Scene, bell: number, watch: boolean, free = watch) {
    this.now = { t: s.t, round: s.round, bell, mode: settings.tnnMode as Chatty, free, deaf: !deskReady() }; if (watch && this.now.mode > 1) this.beat.step(s); this.desk.step(this.now);
    const t = performance.now(); if (this.line?.phase === "sting") this.snow.step(t, this.still);
    // (what will certainly be wanted is fetched now, and the rest comes down in the background, one at a time)
    if (this.now.mode > 0 && s.t > this.next) { this.next = s.t + 1.2; warm(this.desk.tally.spoken ? [] : ["BX002", "BX001", "BX003"]); if (bell < 50 && bell > 31) ready("BB011"); if (bell < 26 && bell > 11) { ready("BB012"); ready("BB013"); } bring(); }
  }
  expect(event: "win") { if (this.now.mode > 0 && event === "win") { ready("BB059"); ready("BB060"); } }
  /** nothing else for a moment: your own hands are making a noise worth hearing */
  hold(secs: number) { this.desk.hold(secs); }
  /** the game has stopped (paused, the line gone): so does he */
  halt(why: string) { this.desk.cut(why); this.desk.hush(why); }
  /** what the desk between rounds should be showing for this recording */
  stageOf(clip: string | undefined): "sting" | "speech" | "off" { const l = this.line; return l && clip && l.clip.id === clip ? (l.phase === "sting" ? "sting" : "speech") : "off"; }
  get tuning(): Snow { return this.snow; }
  /** the written news: a story goes up, or comes down. May it, just now? (Never over his shoulder in the middle of a line about something else: he is never more than five seconds) */
  free(next?: Story | null): boolean { return !this.line || !next || about(next, this.line.event); }
  write(s: Story | null) { this.story = s; this.card(!!s && !s.tower); }
  /** the jingle; then his first word; then the look into the camera; then nothing */
  private turned(on: OnAir | null) {
    const t = performance.now(); this.line = on; this.how = on ? on.phase : this.how; if (!on) { this.face.stop(); this.snow.stop(); } else if (on.phase === "sting") { this.face.stop(); this.snow.start(t, this.still); } else if (on.phase === "speech") { this.snow.stop(); this.face.still = this.still; this.face.start((CARD[on.event] ?? CARD.recap)[2], t); } else this.face.dry(t); this.card();
  }
  private card(fresh = false) {
    const el = $("tnn"), l = this.line, s = this.story && !this.story.tower ? this.story : null, subs = settings.tnnSubtitles; clearTimeout(this.going);
    if (this.atDesk()) return; if (!s && !l) { if (this.shown) { this.shown = ""; el.classList.add("going"); this.going = window.setTimeout(() => { el.classList.add("hidden"); el.classList.remove("going"); }, 170); } return; }
    if (this.face.cv.parentElement !== $("tnn-buck")) $("tnn-buck").append(this.face.cv); if (this.snow.el.parentElement !== el) el.append(this.snow.el); const c = l ? CARD[l.event] ?? ["NEWS", "clock", "news"] : null, tuning = l?.phase === "sting";
    const pair = !!s && !!l && about(s, l.event), use = s && (!l || pair) ? s : null, head = use ? use.head : c![0], quote = l && !tuning && subs ? `"${l.clip.says}"` : "", says = use ? (l ? `${use.fact && use.sub ? use.sub + ". " : ""}${quote}` || use.sub : use.sub || use.says) : quote, key = `${head}|${says}|${l ? l.phase === "sting" ? "s" : "+" : ""}`; if (key === this.shown) return;
    const again = !!this.shown; this.shown = key; el.classList.remove("going"); $("tnn-head").textContent = head; $("tnn-tag").textContent = use ? (use.big ? "Breaking" : use.tag ?? "News, probably") : "Buck Boxley"; $("tnn-says").textContent = says; $("tnn-says").classList.toggle("hidden", !says);
    $("tnn-pic").innerHTML = use?.kind !== undefined ? lootPic(use.kind) : icon(use ? this.iconOf(use.icon) : c![1]); el.style.setProperty("--who", use?.who !== undefined ? this.colours[use.who % 4] : "transparent"); el.classList.toggle("big", !!use?.big); el.classList.toggle("air", !!l); el.classList.toggle("written", !l); el.classList.toggle("tuning", tuning); el.classList.toggle("calm", this.still);
    if (!again) { el.classList.add("hidden"); void el.offsetWidth; } el.classList.remove("hidden"); void fresh;
  }
  /** everything stops: the match is left, or over and another begins, or the line has gone */
  reset() { this.desk.reset(); this.beat.reset(); silence(0.12); this.line = this.story = null; this.now = { ...this.now, t: 0 }; this.next = 0; this.face.stop(); this.snow.stop(); this.shown = "x"; this.card(); }
  turn() { this.desk.turn(); }
  /** (the settings) a word from him, jingle and all, to hear how loud that is */
  private sampling = 0;
  sample() { const c = clipOf("BX003"); if (!c || speaking.clip || this.sampling || settings.tnnMode === 0) return; let n = 0, on = false; this.sampling = window.setInterval(() => { if (!on) { on = inHand(c, "flash") === "yes" && speak(c, "flash"); if (!on && ++n < 30) return; } const at = on ? stage() : "gone"; if (at === "done" || at === "gone" || this.desk.onAir) { clearInterval(this.sampling); this.sampling = 0; } }, 100); }
  /** his mouth, for whoever draws him */
  static mouth = () => mouthNow();
}
