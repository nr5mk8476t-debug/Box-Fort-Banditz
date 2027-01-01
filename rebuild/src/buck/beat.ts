// RB43.1: WHAT BUCK NOTICES ON YOUR OWN SCREEN. What you did, what was done to you, and the daft things you can actually see: nobody else is told, and he never says where anybody is, nor what they are carrying. Each of these is a real incident with a beginning: a policeman picking
// another way round, a thing dropped and picked up again, a duck that is still walking, are not news. Whether he says anything is the desk's business (desk.ts).
import { RANK, type Offer } from "./desk.js";
import type { SimEvent } from "../sim/sim.js";
import { LOOT } from "../sim/loot.js";
import { DUCK, duckFamily } from "../sim/trouble.js";
import { onRoad } from "../sim/city.js";
import { SIM_HZ } from "../../../shared/src/constants.js";

/** how far off something still counts as in front of you (m) */
export const NEAR = { fight: 16, odd: 20, ducks: 24, jam: 40, /** how long a belly slide, and how far a fall, before it is worth a word (m) */ slide: 12.5, fall: 4.5 };
/** the city's oddities he has something to say about: [the recordings, seconds into the act at which the joke has landed, and the last moment it is still fresh] */
export const ODD_LINES: Record<string, [event: string, from: number, to: number]> = { skate: ["skater", 3.4, 6], movers: ["movers", 7, 16], bush: ["bush", 4, 16], tourist: ["tourist", 5, 15], pizza: ["pizza", 1.6, 5], statue: ["statue", 4, 14], tyre: ["tyre", 1.5, 6], tape: ["tape", 3.5, 7], knight: ["knight", 5, 14], policeduck: ["policeduck", 5, 14], pigeons: ["pigeons", 9, 18] };
/** who the game itself calls "he": the only ones a line with "he", "guy" or "businessman" in it may be about */
export const HE = /^(greedy greg|nervous nigel)$/i; const HIS = new Set(["BB018", "BB022", "BB024"]);
/** what you can see and what has become of you, each frame */
export interface Where { /** under no roof */ out: boolean; /** the shop you are in (its plan's id), or "" */ shop: string; /** it watches you: a camera, a bell, a guard */ eyes: boolean; /** seconds since you came in */ inFor: number; /** how long since you touched anything (s) */ idle: number; /** broad daylight and not a cloud */ fine: boolean; /** seconds you have been dragging something enormous (0 = you aren't) */ hauling: number; /** inside your own fence */ home: boolean; /** when you last put the map away, and when a shop's bell last rang for you (the same clock as `t`) */ map: number; bell: number }
export interface Scene { /** (RB43.2) what you are up to, for when nothing else is going on */ you?: Where; t: number; tick: number; seed: number; me: number; phase: string; round: number; name(slot: number): string; /** metres from you to them (you: 0), and whether you could see them from where you are */ dist(slot: number): number; sees(x: number, z: number): number; /** how wanted you are (0 to 5), and how many of them are after you */ heat: number; after: number; /** cars standing still near you, and how long the longest has (s) */ stuck: number; odd: readonly { id: string; n: number; x: number; z: number; t: number }[]; /** metres of the slide you are in; metres you have just fallen (once, as you land) */ slid: number; fell: number; ducks: boolean }

export class Beat {
  private chase = 0; private chased = false; private from = 0; private busted = false; private feuds = new Map<string, number>(); private blows: { t: number; a: number; b: number }[] = []; private bins = new Map<number, number>(); private slide = false; private slides = 0; private falls = 0; private jams = 0; private jam = false; private jamAt = 0; private told = new Set<string>(); private wasHome: boolean | null = null; private big = -99; private banked = -99; private chaseAt = 0; private now: Scene | null = null;
  constructor(private readonly desk: (o: Offer) => void) {}
  /** each incident is put to the desk once, however many frames it lasts */
  private offer(o: Offer) { if (this.told.has(o.key)) return; this.told.add(o.key); this.desk(o); }
  reset() { this.chase = 0; this.chased = this.busted = this.slide = false; this.wasHome = null; this.big = this.banked = -99; this.chaseAt = 0; this.now = null; this.feuds.clear(); this.blows.length = 0; this.bins.clear(); this.slides = this.falls = this.jams = this.jamAt = 0; this.jam = false; this.told.clear(); }
  private he(slot: number, s: Scene) { const ok = HE.test(s.name(slot)); return (c: { id: string }) => ok || !HIS.has(c.id); }
  hear(e: SimEvent, s: Scene) {
    const k = `${s.round}:${s.tick}`, near = (slot: number) => slot === s.me || (slot >= 0 && s.dist(slot) < NEAR.fight);
    if (e.t === "cop" && e.p === s.me) {
      if (e.how === "oi" && !this.chased) { this.chased = true; this.busted = false; this.from = this.chaseAt = s.t; this.offer({ event: "pursuit", key: `chase:${++this.chase}`, rank: RANK.news, after: 0.7, life: 3, still: () => this.chased }); }
      else if (e.how === "down") this.offer({ event: "assault", key: `cop:${k}`, rank: RANK.news, after: 0.5, life: 2.5 });
    } else if (e.t === "pcar" && e.p === s.me && this.chased && (e.how === "called" || e.how === "stopped")) this.offer({ event: "backup", key: `backup:${this.chase}`, rank: RANK.news, after: 1, life: 6, still: () => this.chased, fits: (c) => this.he(s.me, s)(c) && (c.id !== "BB018" || s.after >= 4) });
    else if (e.t === "bust" && near(e.p)) { if (e.p === s.me) { this.chased = false; this.busted = true; } this.offer({ event: "arrest", key: `bust:${k}:${e.p}`, rank: RANK.news, after: 0.8, life: 3, fits: this.he(e.p, s) }); }
    else if (e.t === "punch" && e.hit >= 0 && !e.blocked) {
      if (!near(e.hit) && !near(e.by)) return; this.blows = this.blows.filter((b) => s.t - b.t < 11); this.blows.push({ t: s.t, a: e.by, b: e.hit }); const who = new Set(this.blows.flatMap((b) => [b.a, b.b]));
      if (who.size >= 3 && this.blows.length >= 5) { this.blows.length = 0; this.offer({ event: "brawl", key: `brawl:${k}`, rank: RANK.joke, after: 0.2, life: 2 }); }
      if (e.ko) { const back = `${e.hit}>${e.by}`, way = `${e.by}>${e.hit}`, again = (this.feuds.get(back) ?? 0) + (this.feuds.get(way) ?? 0); this.feuds.set(way, (this.feuds.get(way) ?? 0) + 1); const he = this.he(e.hit, s); this.offer({ event: "ko", key: `ko:${k}:${e.hit}`, rank: RANK.joke, after: 0.45, life: 1.6, fits: (c) => he(c) && (c.id === "BB026") === again > 0 }); } }
    else if (e.t === "bop" && e.by === s.me) this.offer({ event: "ko", key: `bop:${k}`, rank: RANK.joke, after: 0.45, life: 1.6, fits: (c) => c.id === "BB024" }); // (a shopkeeper: the game calls them all he)
    else if (e.t === "trap" && e.what === "peel" && e.p >= 0 && near(e.p)) this.offer({ event: "slip", key: `slip:${k}:${e.p}`, rank: RANK.joke, after: 0.6, life: 1.6 });
    else if (e.t === "splat" && e.car >= 0 && near(e.p)) this.offer({ event: "car", key: `car:${k}:${e.p}`, rank: RANK.joke, after: 0.7, life: 1.8 });
    else if (e.t === "find" && e.by === s.me && !e.again && e.loot >= 0 && LOOT[e.loot].rarity === 4) { this.bins.set(e.loot, s.t); this.offer({ event: "bin", key: `bin:${e.n}:${s.round}`, rank: RANK.rare, after: 0.7, life: 3 }); }
    // (yours, and only yours to hear about: and the first time you have your hands on that very thing)
    else if (e.t === "bank" && e.by === s.me && e.kinds.length) { const more = s.t - this.banked < 14; this.banked = s.t; if (!more) this.offer({ event: "bank", key: `bank:${k}`, rank: RANK.small, after: 0.9, life: 14 }); }
    else if (e.t === "grab" && e.by === s.me && LOOT[e.kind].shop !== "hot") { if (LOOT[e.kind].shop !== "dirty_tricks" && LOOT[e.kind].id !== "confiscated_gear") { if (LOOT[e.kind].carry === "pocket") this.offer({ event: "pocket", key: `pocket:${e.item}:${k}`, rank: RANK.small, after: 1.1, life: 14, fits: (c) => (this.now?.t ?? s.t) - s.t < 6 || c.id === "BX012" || c.id === "BX013" /* ("straight into the pocket" is for when it has just gone in) */ }); else this.big = s.t; } const r = LOOT[e.kind].rarity; if (r === 4 && s.t - (this.bins.get(e.kind) ?? -99) > 40) this.offer({ event: "legend", key: `got:${e.item}:${s.round}`, rank: RANK.rare, after: 0.5, life: 3 }); else if (r === 3) this.offer({ event: "epic", key: `got:${e.item}:${s.round}`, rank: RANK.joke, after: 0.5, life: 2.5 }); }
  }
  step(s: Scene) {
    this.now = s; { const y = s.you; if (y) { if (this.wasHome === false && y.home) this.offer({ event: "home", key: `home:${s.tick}`, rank: RANK.small, after: 0.8, life: 14, still: () => !!this.now?.you?.home }); this.wasHome = y.home; } }
    if (this.chased && s.heat > 0 && s.t - this.chaseAt > 15 && s.after > 0) { this.chaseAt = s.t; this.offer({ event: "pursuit", key: `still:${this.chase}:${Math.round(s.t)}`, rank: RANK.rare, life: 8, still: () => this.chased && (this.now?.after ?? 0) > 0 }); } // (they are still after you, and he is still watching)
    if (this.chased && s.heat <= 0) { this.chased = false; if (!this.busted && s.t - this.from > 8) this.offer({ event: "escape", key: `away:${this.chase}`, rank: RANK.news, after: 0.4, life: 4 }); }
    if (s.slid > NEAR.slide && !this.slide) { this.slide = true; this.offer({ event: "slide", key: `slide:${++this.slides}`, rank: RANK.joke, after: 0.5, life: 1.6 }); } else if (s.slid <= 0) this.slide = false;
    if (s.fell > NEAR.fall) this.offer({ event: "fall", key: `fall:${++this.falls}`, rank: RANK.joke, after: 0.5, life: 1.6 });
    for (const o of s.odd) { const l = ODD_LINES[o.id]; if (!l || o.t < l[1] + 0.5 || o.t > l[2] || s.sees(o.x, o.z) > NEAR.odd) continue; this.offer({ event: l[0], key: `odd:${o.n}`, rank: o.id === "tape" || o.id === "knight" || o.id === "policeduck" ? RANK.rare : RANK.joke, odd: true, life: 1.5 }); }
    if (s.ducks) this.family(s); this.traffic(s);
  }
  /** (RB43.2) nothing has happened: what are you in the middle of? Every one of these is true at this moment, and if none is he keeps quiet. Blake: "commentary about ordinary activities, including walking, shopping, taking merchandise, putting items into pockets, dragging valuable merchandise and returning home" */
  small(): Offer[] {
    const s = this.now, y = s?.you; if (!s || !y || this.chased || s.after > 0) return []; const out: Offer[] = [], add = (event: string, fits: (id: string) => boolean = () => true) => out.push({ event, key: event, rank: RANK.small, fits: (c) => fits(c.id) });
    if (y.hauling > 2.5) add("haul");
    if (y.shop && y.inFor > 1.5) add("shop", (id) => (id === "BX007" ? y.eyes : id === "BX008" ? y.shop === "rivet" || y.inFor > 9 : id === "BX009" ? s.t - this.big < 14 : id === "BX010" ? s.t - y.bell < 16 : true));
    if (y.out && !y.home ? y.idle < 75 : y.out && y.idle < 30) add("walk", (id) => (id === "BX004" ? y.fine : id === "BX006" ? s.t - y.map < 15 : true));
    else if (y.shop && y.inFor > 20 && y.idle < 75) add("walk", (id) => id !== "BX004" && id !== "BX006"); // (you have been in here a good while, and there are only four lines about shops: a word from the city in general is as true indoors as out)
    return out;
  }
  /** a tiny story in three parts: they cross and the traffic waits; one of them has been left behind; he catches up. He only tells the next bit if he told the last */
  private family(s: Scene) {
    const f = duckFamily(s.seed, s.tick); if (!f) return; const secs = s.tick / SIM_HZ + (s.seed % 97), n = Math.floor(secs / DUCK.every), t = secs % DUCK.every, m = f[0], key = `ducks:${n}`, d = s.sees(m.x, m.z); if (d > NEAR.ducks) return; const gap = Math.hypot(f[5].x - f[4].x, f[5].z - f[4].z);
    if (t < 11 && m.v > 0 && s.stuck > 0 && onRoad(m.x, m.z)) this.offer({ event: "ducks", key, story: key, part: 1, rank: RANK.rare, after: 0.8, life: 2.5 });
    else if (gap > 2.5 && f[0].v === 0 && t > 12.5 && t < 19) this.offer({ event: "lag", key: key + ":lag", story: key, part: 2, rank: RANK.rare, life: 3 });
    else if (t > 21 && t < 27 && gap < 1.4) this.offer({ event: "catch", key: key + ":catch", story: key, part: 3, rank: RANK.rare, after: 0.2, life: 3 });
  }
  /** four cars standing about near you for a good while, and no ducks to blame */
  private traffic(s: Scene) { if (s.stuck < 3) { this.jamAt = 0; this.jam = false; return; } if (s.stuck < 4) return; if (!this.jamAt) this.jamAt = s.t; if (s.t - this.jamAt > 9 && !this.jam) { this.jam = true; if (!duckFamily(s.seed, s.tick)) this.offer({ event: "jam", key: `jam:${++this.jams}`, rank: RANK.joke, life: 3 }); } }
}
/** recordings nothing in the game sets off yet, and why: they stay in their box */
export const DORMANT: Record<string, string> = { BB046: "no trolley in the game runs away by itself", BB048: "there is no garbage truck to spill anything" };
