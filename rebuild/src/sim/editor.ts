// RB43.3: THE NEWS DESK, and there is one of it. Blake: "I want players to become excited when Buck appears. Every broadcast should have a reason to exist... All players should hear the same public broadcast, the same joke variation and the same recording at approximately the same time. The host should make the editorial decision."
// The HOST notices what has happened (`hear`, `look`), decides whether it is news, which one thing out of several, which recording, and the tick it goes out on; each machine plays it or doesn't (its own settings), and nobody rolls for a different one. Nothing here says where anybody is or what they are carrying.
// It goes quiet on purpose: 35 seconds between ordinary reports, a real lull before anything daft, and no joke twice in a match.
import { clipOf, clipsFor } from "./buck.js"; import type { Clip } from "./buckclips.js"; import type { SimEvent } from "./sim.js"; import { LOOT } from "./loot.js"; import { hauled } from "./haul.js"; import { odditiesAt, ODDLY } from "./oddities.js"; import { duckFamily, TROUBLING } from "./trouble.js"; import { skyAt } from "./wet.js"; import type { Phase } from "./clock.js"; import { starsOf } from "./cops.js"; import { SIM_HZ } from "../../../shared/src/constants.js";
/** 1 breaking, 2 news, 3 entertainment */
export type Weight = 1 | 2 | 3;
export const DESK_RULES = { /** seconds from the end of one report to the next ordinary one */ gap: 35, /** ... to the next BREAKING one */ breaking: 4, /** how long nothing at all must have happened before he fills the time (s), a fresh number each time */ quiet: [75, 120] as const, /** things that happen this close together are one report: the best of them (s) */ settle: 1.4, /** it is told to everybody this long before it starts, so that all of them have it in hand (s) */ lead: 1.3, /** and this late it isn't worth starting (s) */ late: 1.6, /** how long each stays news while it waits for its turn (s) */ life: { 1: 14, 2: 7, 3: 5 } as Record<Weight, number>, /** the jingle and the look at the end, on top of the recording (s) */ around: 0.7, /** clear air before thirty, ten and the bell (s) */ hush: 1, /** nothing in the first moments after GO or a change of day (s) */ settleIn: 12, /** this many different things within `many` seconds is a story of its own (s) */ pile: 3, many: 6 };
export interface Report { /** its number in this match */ n: number; clip: string; /** the tick it starts on, and the last tick worth starting it */ at: number; exp: number; w: Weight; /** what it is about */ event: string }
interface Tip { event: string; w: Weight; key: string; at: number; until: number; still?: () => boolean; fits?: (c: Clip) => boolean }
/** everybody, as the desk may know them */
export interface Who { slot: number; name: string; x: number; z: number; heat: number; level: number; worth: number; held: number; jailed: boolean }
export interface Floor { seed: number; tick: number; phase: Phase; left: number; people: readonly Who[]; /** cars standing still [x, z] */ stuck: readonly [number, number][] }
/** who the game itself calls "he": the only ones a line with "he", "guy" or "businessman" may be about */
const HE = /^(greedy greg|nervous nigel)$/i, HIS = new Set(["BB018", "BB022", "BB024"]);
/** what has been recorded for each kind of story: the manifest's own event, unless it is one of the city's odd jobs */
const CITY = ["BX001", "BX002", "BX003", "BX004", "BX005", "BX006", "BX008"]; const ODD_EVENT: Record<string, [event: string, from: number, to: number]> = { skate: ["skater", 3.4, 7], movers: ["movers", 7, 18], bush: ["bush", 4, 18], tourist: ["tourist", 5, 18], pizza: ["pizza", 1.6, 6], statue: ["statue", 4, 18], tyre: ["tyre", 1.5, 8], tape: ["tape", 3.5, 9], knight: ["knight", 5, 16], policeduck: ["policeduck", 5, 16], pigeons: ["pigeons", 9, 20] };
/** the new recordings that are to come (src/cues/manifest.json), by story: told to the desk at load, when there are any */
export const NEW_LINES = new Map<string, Clip[]>();
export class Editor {
  private tips: Tip[] = []; private readonly heard = new Set<string>(); readonly used = new Set<string>(); private n = 0; private endsAt = -1e9; private quietTo = -1; private was: Phase | null = null; private since = 0; private blows: { t: number; a: number; b: number }[] = []; private chase = new Map<number, { from: number; stars: number }>(); private feud = new Set<string>(); private leader = -1; private leadAt = 0; private out: { r: Report; still?: () => boolean } | null = null; private now = 0; private jam = 0; /** what each was carrying a moment ago (by the time a knock-out is heard of, it is on the floor) */ private readonly holding = new Map<number, number>(); private recent: number[] = []; /** why things weren't said (tests, the development view) */ readonly why: Record<string, number> = {}; readonly log: Report[] = [];
  constructor(private readonly dice: () => number, private readonly send: (r: Report) => void, private readonly stop: (n: number) => void) {}
  private no(why: string) { this.why[why] = (this.why[why] ?? 0) + 1; }
  /** something somebody ought to know. Each incident is told to the desk once */
  tip(event: string, w: Weight, key: string, o: { after?: number; life?: number; still?: () => boolean; fits?: (c: Clip) => boolean } = {}) { if (this.heard.has(key)) return; this.heard.add(key); const at = this.now + (o.after ?? 0) * SIM_HZ; if (w < 3) this.recent.push(this.now); this.tips.push({ event, w, key, at, until: at + (o.life ?? DESK_RULES.life[w]) * SIM_HZ, still: o.still, fits: o.fits }); }
  hear(e: SimEvent, f: Floor) {
    const k = `${f.tick}`, who = (s: number) => f.people.find((p) => p.slot === s), his = (s: number) => { const ok = HE.test(who(s)?.name ?? ""); return (c: Clip) => ok || !HIS.has(c.id); };
    if (e.t === "bust") { this.chase.delete(e.p); this.tip("arrest", 2, `bust:${k}:${e.p}`, { after: 0.8, fits: his(e.p) }); }
    else if (e.t === "cop" && e.p >= 0) { const p = who(e.p); if (!p) return; if (e.how === "down") this.tip("assault", 2, `cop:${k}`, { after: 0.5 }); else if (e.how === "oi" && !this.chase.has(e.p)) { const stars = starsOf(p.heat); this.chase.set(e.p, { from: f.tick, stars }); if (stars >= 3) this.pursuit(e.p, f.tick); } }
    else if (e.t === "pcar" && e.how === "called" && e.p >= 0) { const c = this.chase.get(e.p); if (c && c.stars >= 3) this.tip("backup", 2, `backup:${c.from}:${e.p}`, { after: 1, still: () => this.chase.has(e.p), fits: his(e.p) }); }
    else if (e.t === "punch" && e.hit >= 0 && !e.blocked) { this.blows = this.blows.filter((b) => f.tick - b.t < 11 * SIM_HZ); this.blows.push({ t: f.tick, a: e.by, b: e.hit }); if (new Set(this.blows.flatMap((b) => [b.a, b.b])).size >= 3 && this.blows.length >= 6) { this.blows.length = 0; this.tip("brawl", 2, `brawl:${k}`, { after: 0.2 }); }
      // (a knock-out is news when it cost somebody something: an ordinary punch-up isn't)
      if (e.ko) { const way = `${e.by}>${e.hit}`, back = `${e.hit}>${e.by}`, again = this.feud.has(back), held = this.holding.get(e.hit) ?? -1; this.feud.add(way); if ((e.spilled ?? 0) >= 2 || (held >= 0 && hauled(held))) { const he = his(e.hit); this.tip(NEW_LINES.has("news.knockout") && this.fresh("news.knockout") ? "news.knockout" : "ko", 2, `ko:${k}:${e.hit}`, { after: 0.4, fits: (c) => he(c) && (c.id === "BB026" ? again : true) }); } } }
    else if (e.t === "trap" && e.what === "peel" && e.p >= 0 && e.by >= 0 && e.by !== e.p) this.tip("slip", 2, `slip:${k}:${e.p}`, { after: 0.6 });
    else if (e.t === "splat" && e.car >= 0 && e.p >= 0) this.tip("car", 2, `car:${k}:${e.p}`, { after: 0.7 });
    // (everybody has been told of these in writing since RB37: a legendary thing that has gone from a shop, or come out of a bin)
    else if (e.t === "find" && !e.again && e.loot >= 0 && LOOT[e.loot].rarity === 4) { this.heard.add(`got:${e.loot}`); this.tip("bin", 1, `bin:${k}`, { after: 0.8 }); }
    else if (e.t === "grab" && LOOT[e.kind].rarity === 4 && LOOT[e.kind].shop !== "hot") this.tip("legend", 1, `got:${e.kind}`, { after: 0.8 });
    // (an alarm can be heard streets away, so that a posh shop has lost its best thing is no secret. Who has it is not said. And that a FORT has been robbed stays between the two of them)
    else if (e.t === "spotted" && e.how === "alarm") { const held = who(e.p)?.held ?? -1; if (held >= 0 && hauled(held)) this.tip("news.robbery", 1, `rob:${e.shop}:${Math.floor(f.tick / 3600)}`, { after: 1.5 }); }
    else if (e.t === "fortup" && e.level >= 4) this.tip("news.fort", 2, `fort:${e.slot}:${e.level}`, { after: 1 });
  }
  /** a chase is news when it is a big one: three stars, whenever it gets there, and once */
  private pursuit(p: number, from: number) { this.tip("pursuit", 2, `chase:${from}:${p}`, { after: 0.8, still: () => this.chase.has(p) }); }
  /** twice a second: what there is to see, and how everybody stands */
  private look(f: Floor) {
    for (const [s, c] of this.chase) { const p = f.people.find((q) => q.slot === s); if (!p || p.jailed) this.chase.delete(s); else { c.stars = Math.max(c.stars, starsOf(p.heat)); if (c.stars >= 3) this.pursuit(s, c.from); if (p.heat <= 0) { this.chase.delete(s); if (c.stars >= 2 && f.tick - c.from > 10 * SIM_HZ) this.tip("escape", 2, `away:${c.from}:${s}`, { after: 0.4 }); } } }
    const rich = [...f.people].sort((a, b) => b.worth - a.worth); if (rich.length > 1 && rich[0].worth >= 300 && rich[0].worth > rich[1].worth * 1.1) { const s = rich[0].slot; if (this.leader >= 0 && s !== this.leader && f.tick - this.leadAt > 20 * SIM_HZ) { this.tip("news.lead", 1, `lead:${f.tick}`, { still: () => this.leader === s }); this.leadAt = f.tick; } this.leader = s; }
    if (f.phase !== "day" && f.phase !== "night") return; const near = (x: number, z: number, r: number) => f.people.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r);
    // (the city's own entertainments: reported when somebody is there to see that it's true)
    if (ODDLY.on) for (const o of odditiesAt(f.seed, f.tick)) { const l = ODD_EVENT[o.kind.id]; if (!l) continue; const t = (f.tick - o.t0) / SIM_HZ, q = o.site.trail.pts[0]; if (t > l[1] + 0.5 && t < l[2] && near(q[0], q[1], 45)) this.tip(l[0], 3, `odd:${o.n}`, { life: l[2] - t }); }
    let ducks = false; if (TROUBLING.on && f.phase === "day") { const d = duckFamily(f.seed, f.tick); if (d && d[0].v > 0) { ducks = true; if (near(d[0].x, d[0].z, 45) && f.stuck.some(([x, z]) => Math.hypot(x - d[0].x, z - d[0].z) < 25)) this.tip("ducks", 3, `ducks:${Math.floor(f.tick / 9000)}`, { life: 4 }); } }
    // (four cars nose to tail, and still there three seconds later: a jam, and nobody knows why)
    const jam = !ducks && f.stuck.some(([x, z]) => near(x, z, 40) && f.stuck.filter(([a, b]) => Math.hypot(a - x, b - z) < 22).length >= 4); if (!jam) this.jam = 0; else if (++this.jam === 6) this.tip("jam", 3, `jam:${f.tick}`, { still: () => this.jam > 0 });
  }
  private lines(event: string): Clip[] { return event === "city" ? CITY.map((id) => clipOf(id)!) : NEW_LINES.get(event) ?? clipsFor(event); }
  private fresh(event: string, fits?: (c: Clip) => boolean): Clip[] { return this.lines(event).filter((c) => !this.used.has(c.id) && (!fits || fits(c))); }
  private pick(event: string, fits?: (c: Clip) => boolean): Clip | null { const l = this.fresh(event, fits); return l.length ? l[Math.min(l.length - 1, Math.floor(this.dice() * l.length))] : null; }
  private room(c: Clip, f: Floor): boolean { const end = DESK_RULES.lead + DESK_RULES.around + c.ms / 1000 + DESK_RULES.hush; for (const mark of [30, 10, 0]) { const to = f.left - mark; if (to > -0.5 && to < end) return false; } return true; }
  /** something else has the air (the clock, the round-up, a winner): until then, nothing */
  busy(tick: number, secs: number) { this.endsAt = Math.max(this.endsAt, tick + secs * SIM_HZ); }
  step(f: Floor) {
    this.now = f.tick; for (const p of f.people) this.holding.set(p.slot, p.held); if (f.phase !== this.was) { this.was = f.phase; this.since = f.tick; this.quietTo = -1; if (this.out && f.tick < this.out.r.exp) this.stop(this.out.r.n); this.out = null; for (const t of this.tips) if (t.event !== "night") this.no("the day has moved on"); this.tips = this.tips.filter((t) => t.event === "night"); this.chase.clear(); this.blows.length = 0; } if (f.phase !== "day" && f.phase !== "night") { this.tips.length = 0; return; }
    if (f.tick % 30 === 7) this.look(f);
    // still true? Asked again right up to the moment it starts
    if (this.out) { if (f.tick >= this.out.r.at) this.out = null; else if (this.out.still && !this.out.still()) { this.stop(this.out.r.n); this.no("no longer true"); this.endsAt = f.tick; this.out = null; } }
    if (this.tips.length) this.tips = this.tips.filter((t) => { if (f.tick > t.until) { this.no("too late to mention"); return false; } if (f.tick >= t.at && t.still && !t.still()) { this.no("no longer true"); return false; } return true; }); if (f.tick % 6) return;
    const free = (f.tick - this.endsAt) / SIM_HZ, young = f.tick - this.since < DESK_RULES.settleIn * SIM_HZ; if (free < DESK_RULES.breaking) return; const ripe = this.tips.filter((t) => f.tick >= t.at && (t.w === 1 || f.tick >= t.at + DESK_RULES.settle * SIM_HZ) && (t.w === 1 ? true : t.event === "night" ? free >= DESK_RULES.breaking : free >= DESK_RULES.gap && !young));
    if (ripe.length) {
      // several things at once: one report, and it is the best of them (or about all of it, once he has recorded one)
      this.recent = this.recent.filter((t) => f.tick - t < DESK_RULES.many * SIM_HZ); if (this.recent.length >= DESK_RULES.pile && this.fresh("news.pileup").length && ripe.every((t) => t.w > 1)) ripe.unshift({ event: "news.pileup", w: 2, key: `pile:${f.tick}`, at: f.tick, until: f.tick });
      for (const t of ripe.sort((a, b) => a.w - b.w || b.at - a.at)) { const c = this.pick(t.event, t.fits); if (!c) { this.no("nothing new to say about it"); this.tips = this.tips.filter((q) => q !== t); continue; } if (!this.room(c, f)) { this.no("it would run into the clock"); continue; } const rest = this.tips.filter((q) => q !== t && q.w >= t.w && f.tick >= q.at); for (const _ of rest) this.no("part of a bigger story"); this.tips = this.tips.filter((q) => q !== t && !rest.includes(q)); this.air(c, t, f); return; }
      return;
    }
    // a lull, a real one: nothing newsworthy waiting, nothing said for a good while
    if (this.quietTo < 0 || this.endsAt > this.quietTo - DESK_RULES.quiet[0] * SIM_HZ) { const [a, b] = DESK_RULES.quiet; this.quietTo = Math.max(this.endsAt, this.since) + (a + this.dice() * (b - a)) * SIM_HZ; } if (f.tick < this.quietTo || this.tips.some((t) => t.w < 3)) return;
    const sky = skyAt(f.seed, f.tick), fine = f.phase === "day" && sky.rain < 0.05 && sky.cloud < 0.3, kinds = ["fun.laugh", "fun.linda", "fun.gary", "fun.story", "fun.technical"].filter((k) => this.fresh(k).length), event = kinds.length && this.dice() < 0.75 ? kinds[Math.min(kinds.length - 1, Math.floor(this.dice() * kinds.length))] : "city", c = this.pick(event, (q) => q.id !== "BX004" || fine); if (!c) { this.quietTo = f.tick + 30 * SIM_HZ; return; } if (this.room(c, f)) this.air(c, { event, w: 3, key: "", at: f.tick, until: f.tick }, f);
  }
  private air(c: Clip, t: Tip, f: Floor) { const at = f.tick + Math.round(DESK_RULES.lead * SIM_HZ), r: Report = { n: 1000 + ++this.n, clip: c.id, at, exp: at + Math.round(DESK_RULES.late * SIM_HZ), w: t.w, event: t.event }; this.used.add(c.id); this.out = { r, still: t.still }; this.endsAt = at + Math.round((DESK_RULES.around + c.ms / 1000) * SIM_HZ); this.quietTo = -1; this.log.push(r); this.send(r); }
}
