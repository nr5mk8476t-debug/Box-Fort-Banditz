// RIVAL BANDITS (RB34): somebody to play against when your friends aren't about. A rival is a player like any other: it has a fort, pockets, a safe, stars and a cell to sit in,
// and all it can do is what you can: walk, look, and send the same actions, which the match checks the same way. It is given NOTHING: no speed, no extra money, no sight through
// walls worth having (it does know what a shop stocks, as anyone does who has been in). It runs on the host only; what it needs from the others is what they do in front of it.
//
// How it thinks: it picks ONE job (shop, go home, sell, build, raid, guard, get somebody back), does it, and picks another. `PERSON` is who they are; `SKILL` is how good.
import type { Sim, SimEvent, SimItem, SimPlayer, Action } from "./sim.js";
import { clearOf, eyeOf, GRAB_REACH, ItemState, makeRng, reachPoint, sightBlocked, throwSpeed } from "./sim.js";
import type { Walker } from "./cops.js";
import { PLACED, YARD } from "./scene.js";
import { toWorld } from "./shops.js";
import { LOOT, MATERIALS, autoPocket, type Material } from "./loot.js";
import { fortFrame, inPlot, FORT_MAX } from "./forts.js";
import { FORT, PUNCH, THROW } from "./tune.js";
import { ITEM_GRAVITY } from "../../../shared/src/itemPhysics.js";
import { PLAYER } from "../../../shared/src/constants.js";
import { fitsWant, goodsFrom, partsShort, paysFor, stashValue, PRIVATE_SALE, WEALTH } from "./wealth.js";
import { atGate, gateAt, GATES } from "./gates.js";
import { bindingPin, pinPos } from "../../../shared/src/lockpick.js";
import { inReach, liftable, onShow, pennyShut, RAID, SAFE } from "./raid.js";
import { inFrame, patchOf, snareBit, snareCount, SNARES, SNARE_ROOM, type SnareId } from "./snares.js";
import { SHOP_SIZE, BIT, GEAR, GEAR_FX, TRICK_FX, TRICKS } from "./gear.js";
import { CAR_COUNT, CARS, type CarAt } from "./cars.js";
import { Squad } from "./squad.js";
import { CLOCK, scavengeLeft, timeOfDay } from "./clock.js";
import { starOf } from "./broadcast.js";
import { FINDS } from "./finds.js";

/** how good they are: seconds to look something over before taking it; how long to notice being hit; how often they remember the way past a trap, throw a punch when they could, and keep running; how well they choose */
export const SKILL = {
  easy: { look: 1.5, notice: 0.7, trap: 0.25, punch: 0.45, run: 0.45, wits: 0.45 },
  usual: { look: 0.8, notice: 0.4, trap: 0.5, punch: 0.7, run: 0.75, wits: 0.75 },
  sharp: { look: 0.4, notice: 0.2, trap: 0.8, punch: 0.9, run: 1, wits: 1 },
};
export type Skill = keyof typeof SKILL;
/** who they are: how keen on raiding, on staying in to guard, on security, on getting their own back; whether they like a bag.
 *  (RB35.1) `greed`: how much more they think of a dear thing than of what it'd fetch; `build`: how much more of what the next fort wants; `enough`: loot worth this much on them and they go home ($);
 *  `early`: seconds they leave spare before the bell; `hot`: how likely they are to go for the wanted thing;
 *  `dirty` (RB36): how likely they are to go down the alley for a rubber chicken before a night out;
 *  `safe`: they bother to lock up anything worth this much ($). Everybody locks up a good thing; only the careful lock up a paintbrush */
export interface Person { name: string; raid: number; guard: number; security: number; temper: number; bag: number; greed: number; build: number; enough: number; early: number; hot: number; dirty: number; safe: number;
  /** (RB38.1, the simulator only: tools/ways-lab.ts) one way of making a living and no other. `only`: the street's bins, the six small shops, or the big ones; `hands`: big things only, or pocketfuls only; `night`: sleeps all day */
  way?: { only?: "street" | "small" | "major"; hands?: "big" | "pocket"; night?: boolean; /** (RB39) only shops of one class */ tier?: "low" | "mid" | "high" } }
export const PEOPLE: Person[] = [
  // THE TROUBLEMAKER: other people's shelves, other people's loot, other people's evening
  { name: "Sticky Vicky", raid: 0.95, guard: 0.05, security: 0.3, temper: 0.6, bag: 0.6, greed: 0.2, build: 0.2, enough: 1e9, early: 17, hot: 0.7, dirty: 0.75, safe: 180 },
  // THE GREEDY ONE: walks past ten good things for one dear one, and cuts it fine
  { name: "Greedy Greg", raid: 0.3, guard: 0.1, security: 0.5, temper: 0.3, bag: 1, greed: 1, build: 0, enough: 1e9, early: 13, hot: 0.95, dirty: 0.2, safe: 180 },
  // THE BUILDER: everything is for the fort, and heaven help whoever touches it
  { name: "Mad Mavis", raid: 0.35, guard: 0.45, security: 0.9, temper: 0.95, bag: 0.2, greed: 0, build: 1, enough: 1e9, early: 18, hot: 0.4, dirty: 0.5, safe: 30 },
  // THE CAREFUL ONE: little and often, everything in the safe, home before dark
  { name: "Nervous Nigel", raid: 0.15, guard: 0.6, security: 1, temper: 0.15, bag: 0.8, greed: 0, build: 0.4, enough: 60, early: 28, hot: 0.2, dirty: 0, safe: 0 }, // (three rivals and you make four: he only gets a game in the lab)
];
type Job =
  /** (RB38) hitting a bin */ | { k: "rummage"; n: number; until: number }
  | { k: "wait"; until: number }
  | { k: "shop"; /** how many small things so far */ small?: number; /** the second shop of one trip */ on?: boolean; shop: number; item: number; spot: [number, number] | null; ready: number; asked: number; waited?: number; until: number }
  | { k: "home" } | { k: "stow"; until: number } | { k: "sell" } | { k: "scrap" } | { k: "build" } | { k: "bag" } | { k: "chicken" } | { k: "secure"; what: number }
  | { k: "getpick" }
  | { k: "raid"; from: number; n: number; kind: number; spot: [number, number]; got: number; inside: boolean; tricks: Partial<Record<SnareId, boolean>>; until: number; asked: number }
  | { k: "guard"; until: number } | { k: "chase"; who: number; until: number };
/** what they did, for the tests and the balance report */
export interface Deeds { /** (RB38) */ bins: number; taken: number; snags: number; raids: number; lifted: number; spoiled: number; snared: Record<SnareId, number>; passed: Record<SnareId, number>; punches: number; /** (RB36) things thrown at somebody, and wallops with the chicken */ throws: number; wallops: number; stuck: number }
/** the chicken's number at the counter */
const CHICKEN = GEAR.length + 1 + TRICKS.findIndex((t) => t.id === "chicken");
const V: [number, number][] = Array.from({ length: 16 }, (_, i) => [Math.sin(i * Math.PI / 8), Math.cos(i * Math.PI / 8)]);
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Rival {
  readonly body: Walker = { x: 0, z: 0, route: [], ri: 0, ask: null };
  job: Job = { k: "wait", until: 0 };
  readonly deeds: Deeds = { bins: 0, taken: 0, snags: 0, raids: 0, lifted: 0, spoiled: 0, snared: { mat: 0, bell: 0, tape: 0, glove: 0, lock: 0 }, passed: { mat: 0, bell: 0, tape: 0, glove: 0, lock: 0 }, punches: 0, throws: 0, wallops: 0, stuck: 0 };
  private yaw = 0; private to: [number, number] | null = null; private rng: () => number; private seq = 0; private acts = 0;
  private hotFor = 0; private hotAgain = 0; private bad = new Map<number, number>(); private nextRaid = 0; private grudge = -1; private hitAt = 0; private punchAt = 0;
  private jam = 0; private jamX = 0; private jamZ = 0; private side = 0; private hop = 0; private slow = false; private moving = false;
  constructor(readonly slot: number, readonly person: Person, readonly skill: Skill, seed: number) { this.rng = makeRng(seed * 131 + slot * 977 + 5); }

  // ------------------------------------------------------------------------------------------------------ doing
  private act(sim: Sim, k: Action["k"], o: Partial<Action> = {}) { sim.action(this.slot, { seq: ++this.acts, k, ...o } as Action); }
  /** go there, by the police's map of the streets; true once within `near` */
  private go(sim: Sim, p: SimPlayer, x: number, z: number, near = 0.5): boolean {
    const b = this.body, m = p.move, d = Math.hypot(x - m.x, z - m.z); if (d <= near) { this.to = null; b.route = []; b.ask = null; this.moving = false; return true; }
    if (!this.to || Math.hypot(this.to[0] - x, this.to[1] - z) > 0.6) { this.to = [x, z]; b.route = []; b.ri = 0; b.ask = [x, z]; }
    if (!b.ask && b.ri >= b.route.length) { if (d < 3 || sim.cops!.clear(m.x, m.z, x, z)) { this.aim = [x, z]; this.moving = true; return false; } b.ask = [x, z]; }
    while (b.ri < b.route.length && Math.hypot(b.route[b.ri][0] - m.x, b.route[b.ri][1] - m.z) < (b.ri === b.route.length - 1 ? near : 0.55)) b.ri++;
    if (b.ri < b.route.length) { this.aim = b.route[b.ri]; this.moving = true; }
    return false;
  }
  private aim: [number, number] = [0, 0]; private face: number | null = null;

  /** one step of the match: what they do, and the keys they hold down */
  step(sim: Sim) {
    const p = sim.players.get(this.slot); if (!p) return; const m = p.move, b = this.body, tod = timeOfDay(sim.tick); this.dark = sim.matchOn && tod.phase === "night"; b.x = m.x; b.z = m.z; this.moving = false; this.face = null; this.slow = false; let crouch = false, jump = false;
    const still = !!sim.over || p.jailT > 0 || m.knockT > 0 || (sim.matchOn && (tod.phase === "ready" || tod.phase === "prep")); // (RB38.1: they watch the news like everybody else)
    if (still || m.stumbleT > 0 || p.lift || p.lockOn) this.windAt = 0; // (RB37: a wind-up left over from before a fall used to go off the instant they were up, with no warning)
    if (still) { if (p.jailT > 0 || m.knockT > 0) { if (this.job.k === "raid") this.deeds.spoiled++; this.drop(); } }
    else { this.wresting = false; this.think(sim, p, tod); if (!this.wresting) this.work(sim, p, tod); if (this.job.k !== "chase") this.heckle(sim, p); }
    let mz = 0, mx = 0, star = false; const want = this.moving ? Math.atan2(this.aim[0] - m.x, this.aim[1] - m.z) : this.face;
    if (want !== null) { const d = turn(want - this.yaw); this.yaw = turn(this.yaw + Math.max(-0.16, Math.min(0.16, d))); if (this.moving) mz = Math.abs(d) < 0.9 ? 1 : 0.25; }
    // (RB43) their turn on the television: round and round, a jump, a slide at the camera. They have waited all day for this
    if (still && sim.matchOn && tod.phase === "prep" && starOf(sim.show, sim.tick) === this.slot) { const u = (sim.tick - sim.show!.at) / 60, f = YARD.forts[this.slot], A = u * 1.9 + this.slot, q = fortFrame(f).at(Math.sin(A) * 5.5, 7 + Math.cos(A) * 1.6); this.yaw = Math.atan2(q[0] - m.x, q[1] - m.z); mz = 1; const k = (u + this.slot) % 3; jump = k < 0.08; crouch = k > 1.5 && k < 2.1; star = true; }
    // stuck on something the map doesn't show (a trolley, a parked car, each other): hop, and lean to one side
    if (this.moving) { if (++this.jam % 45 === 0) { if (Math.hypot(m.x - this.jamX, m.z - this.jamZ) < 0.6) { this.side = this.side ? -this.side : this.rng() < 0.5 ? 1 : -1; this.hop = 14; if (this.jam > 200) { this.deeds.stuck++; this.give(sim); this.jam = 0; } else { b.route = []; b.ask = this.to; } } else { this.side = 0; this.jam = 0; } this.jamX = m.x; this.jamZ = m.z; } } else { this.jam = 0; this.side = 0; }
    if (this.side && this.moving) mx = this.side * 0.8; if (this.hop > 0) { this.hop--; jump = this.hop === 10; }
    if (this.job.k === "raid" && this.moving) { const t = this.tricks(sim, p, this.job); crouch = t.crouch; jump ||= t.jump; }
    const far = this.to ? Math.hypot(this.to[0] - m.x, this.to[1] - m.z) : 0, hurry = this.job.k === "chase" || p.heat >= 1 || sim.tick < this.flee || (p.pockets.length > 0 && this.job.k === "home");
    // (RB35.1) a car is coming: wait for it, or if we are already in its way, don't stop
    if (this.moving && mz === 1 && this.careful(sim, m)) { mz = 0; mx = 0; jump = false; this.jam = Math.max(0, this.jam - 1); }
    this.puff = m.winded || m.stamina < 0.15 ? true : m.stamina > 0.75 ? false : this.puff;
    const sprint = mz === 1 && !crouch && !this.slow && !this.puff && (hurry || far > 9) && (hurry || this.pace > 0);
    if (sim.tick % 240 === this.slot * 17) this.pace = this.rng() < SKILL[this.skill].run ? 1 : 0;
    const dodge = !!this.duck && sim.tick >= this.duck && m.knockT <= 0; if (dodge) { if (sim.tick > this.duck + 2) this.duck = 0; mx = this.slot % 2 ? 1 : -1; }
    sim.pushInput(this.slot, { seq: ++this.seq, mx, mz, yaw: this.yaw, pitch: 0, sprint: sprint || star, jump, crouch, dodge });
  }
  private puff = false; private pace = 1; private waits = 0; private yet = false; private static readonly CAR: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 }; private static readonly WILL: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 };
  /** would the next second of walking put us under a car? (Asked ten times a second. A second and a half of waiting is the most: a jam isn't worth a night) */
  private careful(sim: Sim, m: SimPlayer["move"]): boolean {
    if (sim.tick % 6 === this.slot) {
      this.yet = false; const dx = this.aim[0] - m.x, dz = this.aim[1] - m.z, l = Math.hypot(dx, dz) || 1, sp = Math.max(3.5, Math.hypot(m.vx, m.vz)), vx = (dx / l) * sp, vz = (dz / l) * sp, c = Rival.CAR;
      const all = CAR_COUNT + sim.squad.cars.length; for (let i = 0; i < all && !this.yet; i++) { const pc = i >= CAR_COUNT ? sim.squad.cars[i - CAR_COUNT] : null; if (pc) { if (!Squad.rolling(pc)) continue; c.x = pc.x; c.z = pc.z; c.yaw = pc.yaw; } else sim.cars.at(i, sim.tick, c); const rx = c.x - m.x, rz = c.z - m.z; if (rx * rx + rz * rz > 200) continue; const v = pc ? CARS.speed * 1.4 : CARS.speed * sim.cars.v[i], sx = Math.sin(c.yaw), sz = Math.cos(c.yaw); if (v < 1) continue;
        const hit = (x: number, z: number, t: number) => { let cx = c.x + sx * v * t, cz = c.z + sz * v * t, hx = sx, hz = sz; if (!pc) { const w = sim.cars.soon(i, sim.tick, t, Rival.WILL); cx = w.x; cz = w.z; hx = Math.sin(w.yaw); hz = Math.cos(w.yaw); } /* (RB40: along the road it is on: one coming round the corner of the square was judged to be going straight on) */ const ax = x - cx, az = z - cz, along = ax * hx + az * hz, side = Math.abs(ax * hz - az * hx); return side < CARS.halfW + 0.75 && along > -CARS.halfLen - 0.6 && along < CARS.halfLen + 1; };
        const stay = [0.2, 0.5, 0.8, 1.1, 1.4].some((t) => hit(m.x, m.z, t)); if (stay) continue; // (in its way already: keep going)
        if ([0.15, 0.35, 0.55, 0.75, 0.95].some((t) => hit(m.x + vx * t, m.z + vz * t, t))) this.yet = true; }
      this.waits = this.yet ? this.waits + 1 : 0; if (this.waits > 25) { this.yet = false; if (this.waits > 45) this.waits = 0; }
    }
    return this.yet;
  }
  /** (RB43) somebody is coming for them: run (until this tick), and the tick they throw themselves aside (0 = not going to) */
  private flee = 0; private duck = 0; /** whoever is standing over what was theirs (staff), the thing, and until when they'll try for it */ private wrest: { st: number; item: number; until: number } | null = null; /** a shop to keep away from for a while */ private shun = -1; private shunT = 0;
  private drop() { this.windAt = 0; this.job = { k: "wait", until: 0 }; this.to = null; this.body.route = []; this.body.ask = null; }
  private give(sim: Sim) { const j = this.job; if (j.k === "shop" && j.item) this.bad.set(j.item, sim.tick + 3600); if (j.k === "raid") { this.deeds.spoiled++; this.nextRaid = sim.tick + 1800; } this.drop(); this.job = { k: "wait", until: sim.tick + 20 }; }

  /** what the match says happened: being hit, robbed, or having somebody at the shelves */
  hear(sim: Sim, e: SimEvent) {
    const p = sim.players.get(this.slot); if (!p) return; const S = SKILL[this.skill], late = sim.tick + S.notice * 60 | 0;
    // (RB37: one good wallop settles it. They used to swap punches till the bell: 120 to 230 a match, nearly all of it two of them hitting each other back)
    if (e.t === "punch" && e.by === this.slot && e.ko) { this.calm = sim.tick + 60 * 25; if (this.job.k === "chase" && this.job.who === e.hit) this.drop(); }
    if (e.t === "punch" && e.hit === this.slot && e.by >= 0 && e.by !== this.slot && sim.tick > this.calm && this.job.k !== "chase" && this.rng() < this.person.temper * 0.6) { this.grudge = e.by; this.hitAt = late; }
    if ((e.t === "lift" || e.t === "raid") && e.from === this.slot && this.job.k !== "raid") { const w = sim.players.get(e.by)!, d = Math.hypot(w.move.x - p.move.x, w.move.z - p.move.z); if (d < 28 + 25 * this.person.temper) { this.grudge = e.by; this.hitAt = late; } }
    // (RB35) somebody comes past with the wanted thing in their arms
    if (e.t === "hot" && (e.how === "taken" || e.how === "seen") && e.by >= 0 && e.by !== this.slot && this.job.k !== "home") { const w = sim.players.get(e.by); if (w && Math.hypot(w.move.x - p.move.x, w.move.z - p.move.z) < 24 && this.rng() < 0.3 + 0.6 * this.person.temper) { this.grudge = e.by; this.hitAt = late; } }
    // (RB43) a shopkeeper has seen them: they run for it. One goes for them, or a policeman has his hands out: half the time, a quick one sees it coming and dodges, as a person would
    if (e.t === "nab" && e.p === this.slot && e.guards && this.rng() < 0.35 + 0.5 * this.person.temper) { const st = sim.staff.list.find((s) => s.id === e.staff); if (st) this.wrest = { st: e.staff, item: st.prize, until: sim.tick + 420 }; }
    if (e.t === "nab" && e.p === this.slot) { this.shun = PLACED.findIndex((s) => s.plan.id === e.shop); this.shunT = sim.tick + 60 * 100; if (this.job.k === "shop") this.drop(); } // (not there again for a while)
    if (e.t === "spotted" && e.p === this.slot) this.flee = sim.tick + 600;
    if ((e.t === "lunge" || (e.t === "cop" && e.how === "freeze")) && e.p === this.slot && this.rng() < 0.25 + 0.4 * S.wits) this.duck = sim.tick + (e.t === "lunge" ? 5 : 22) + Math.floor(this.rng() * 8);
    if (e.t === "grab" && e.by === this.slot) this.deeds.taken++;
    if (e.t === "snag" && e.by === this.slot) { this.deeds.snags++; this.snags.set(e.item, (this.snags.get(e.item) ?? 0) + 1); this.looked = 0; if (this.job.k === "home" || this.job.k === "shop") this.drop(); }
    if (e.t === "raid" && e.by === this.slot) { this.deeds.lifted++; if (this.job.k === "raid") this.job.got++; }
    if (e.t === "snare" && e.p === this.slot) { this.deeds.snared[e.what]++; if (this.job.k === "raid") this.job.tricks[e.what] = undefined; }
    if (e.t === "phase") { this.bad.clear(); this.snags.clear(); if (this.job.k === "raid" || this.job.k === "shop" || this.job.k === "guard") this.drop(); }
  }

  /** a dirty trick in their hands (it isn't loot: nothing to take home) */
  private armed(sim: Sim, p: SimPlayer): boolean { return p.held > 0 && LOOT[sim.item(p.held)!.kind].shop === "dirty_tricks"; }
  private dirtyFor = 0; private windAt = 0; private windOn = -1; private windIt = 0; private throwAt = 0; private pickFor = 0; private calm = 0; private nextPin = 0;
  /** (RB36) SOMETHING CHEAP AT THE BACK OF THEIR HEAD. Only what is on top in their pockets, only if it is worth next to nothing, and wound up for as long as anybody has to */
  private lob(sim: Sim, p: SimPlayer, q: SimPlayer, d: number) {
    const m = p.move, S = SKILL[this.skill], id = p.pockets[p.pockets.length - 1], it = id ? sim.item(id) : undefined;
    if (!it || p.held || p.throwCd > 0 || LOOT[it.kind].cash > 20 || d < 2.2 || d > 14 || q.move.knockT > 0 || sim.tick < this.throwAt || sightBlocked(sim.arena, m.x, eyeOf(m), m.z, q.move.x, q.move.y + 1, q.move.z)) { this.windAt = 0; return; }
    if (this.windAt && (this.windOn !== q.slot || this.windIt !== id || sim.tick - this.windAt > 90)) this.windAt = 0; // (somebody else, another thing, or an old one: wind up again)
    if (!this.windAt) { this.windAt = sim.tick + Math.round(THROW.chargeTime * 60); this.windOn = q.slot; this.windIt = id; return; } if (d > 3.5) { this.moving = false; this.face = Math.atan2(q.move.x - m.x, q.move.z - m.z); } /* (stops to take aim, as you would) */ if (sim.tick < this.windAt) return; this.windAt = 0; this.throwAt = sim.tick + (2.5 + 4 * this.rng() + 3 * (1 - S.punch)) * 60 | 0;
    // where they will be when it gets there, and how high to aim for it to drop on them
    const v = throwSpeed(it.kind, 1), up = q.move.y + 1 - (m.y + PLAYER.eyeHeight - 0.15); let t = d / v, dx = 0, dz = 0; for (let i = 0; i < 3; i++) { dx = q.move.x - m.x + (q.move.vx - m.vx * THROW.inherit) * t; dz = q.move.z - m.z + (q.move.vz - m.vz * THROW.inherit) * t; t = Math.hypot(dx, dz) / v; }
    const wide = (0.02 + 0.2 * (1 - S.punch)) * (this.rng() * 2 - 1), yaw = Math.atan2(dx, dz) + wide; if (Math.abs(turn(yaw - this.yaw)) > 0.6) return;
    this.deeds.throws++; this.act(sim, "throw", { pocket: true, c: 1, yaw, pitch: Math.asin(Math.max(-0.9, Math.min(0.9, (up + ITEM_GRAVITY / 2 * t * t) / t / v))) - THROW.lob });
  }

  private mark = -1; private markT = 0;
  /** (RB36) going about their business, with somebody just ahead who has their arms full: too good to miss. Once in a while, and only for some of them */
  private heckle(sim: Sim, p: SimPlayer) {
    if (this.mark < 0) { if (sim.tick % 20 !== this.slot || sim.tick < this.markT || !p.pockets.length || p.held || timeOfDay(sim.tick).phase === "prep") return;
      for (const q of sim.players.values()) { if (q.slot === this.slot || !q.connected || q.jailT > 0 || !q.held || q.move.knockT > 0) continue; const dx = q.move.x - p.move.x, dz = q.move.z - p.move.z, d = Math.hypot(dx, dz); if (d < 3.5 || d > 11 || Math.abs(turn(Math.atan2(dx, dz) - this.yaw)) > 0.9) continue; this.markT = sim.tick + 900; if (this.rng() < this.person.temper) { this.mark = q.slot; this.markT = sim.tick + 90; } return; }
      return; }
    const q = sim.players.get(this.mark); if (!q || !q.held || sim.tick > this.markT) { this.mark = -1; this.markT = sim.tick + 900; this.windAt = 0; return; }
    const n = this.deeds.throws; this.lob(sim, p, q, Math.hypot(q.move.x - p.move.x, q.move.z - p.move.z)); if (this.deeds.throws > n) { this.mark = -1; this.markT = sim.tick + 1800; }
  }

  /** (RB43) up, hit him, and take it back; true while that is what they are doing */
  private wresting = false;
  private fight(sim: Sim, p: SimPlayer): boolean {
    const w = this.wrest!, st = sim.staff.list.find((s) => s.id === w.st)!, it = sim.item(w.item); this.wresting = true; if (sim.tick > w.until || !it || p.held || it.state !== ItemState.World) { this.wresting = false; return false; }
    if (this.job.k !== "wait") this.drop(); this.job = { k: "wait", until: sim.tick + 2 };
    if (st.mode === 5) { if (this.go(sim, p, st.x, st.z, 1.15)) { this.face = Math.atan2(st.x - p.move.x, st.z - p.move.z); if (sim.tick % 24 === 0) this.act(sim, "punch", { yaw: this.face }); } }
    else if (this.go(sim, p, it.x, it.z, 1.5)) { this.face = Math.atan2(it.x - p.move.x, it.z - p.move.z); if (sim.tick % 20 === 0) this.act(sim, "grab", { item: it.id }); }
    return true;
  }
  // ------------------------------------------------------------------------------------------------------ choosing
  private think(sim: Sim, p: SimPlayer, tod: ReturnType<typeof timeOfDay>) {
    if (this.grudge >= 0 && sim.tick >= this.hitAt) { const w = sim.players.get(this.grudge); this.grudge = -1; if (w && (!p.held || this.armed(sim, p)) && this.job.k !== "chase" && p.heat < 2) { this.drop(); this.job = { k: "chase", who: w.slot, until: sim.tick + (300 + 300 * this.person.temper | 0) }; this.calm = Math.max(this.calm, sim.tick + 60 * 18); } }
    if (this.wrest) { if (this.fight(sim, p)) return; this.wrest = null; }
    const j = this.job, f = YARD.forts[this.slot], loaded = p.pockets.length + Number(!!p.held && !this.armed(sim, p)), out = tod.phase === "day" || tod.phase === "night" || tod.phase === "sudden" || !sim.matchOn, left = sim.matchOn ? scavengeLeft(tod) : 999;
    // the bell is coming: whatever they're doing, what they carry has to be home ten seconds before it
    if (loaded && out && j.k !== "home" && left < Math.hypot(f.x - p.move.x, f.z - p.move.z) / (6 * Math.max(0.5, p.held ? p.move.carryMul : 1)) + this.person.early) { this.drop(); this.job = { k: "home" }; return; }
    // (RB43) seen, with something of theirs: out of there, and home. (They went on shopping, and were tackled for one thing after another)
    if (sim.tick < this.flee && loaded && out && j.k === "shop" && sim.staff.list.some((s) => s.mode === 1 && s.target === this.slot && Math.hypot(s.x - p.move.x, s.z - p.move.z) < 11)) {
      const from = j.shop; this.shun = from; this.shunT = sim.tick + 2700; this.flee = sim.tick + 240; const s = p.held || loaded >= 3 || p.heat >= 2 ? -1 : this.pickShop(sim, p, left); this.drop(); this.job = s >= 0 && s !== from ? { k: "shop", shop: s, item: 0, spot: null, ready: 0, asked: 0, until: sim.tick + 60 * 75 } : { k: "home" }; return; }
    if (sim.hot.state === 2 && sim.hot.by < 0 && out && (j.k === "wait" || j.k === "guard" || (j.k === "shop" && !loaded)) && this.wantHot(sim, p, left)) return;
    if (j.k !== "wait" || sim.tick < j.until) return;
    // (RB35.1) something of theirs, or anybody's, lying in the street right here
    if (out && p.heat < 2 && left > 25 && this.loose(sim, p)) return;
    if (loaded && out) { this.job = { k: "home" }; return; }
    if (p.bank.length && sim.home(p) && this.stowable(sim, p)) { this.job = { k: "stow", until: sim.tick + 240 }; return; }
    const biz = this.business(sim, p, tod.phase); if (biz) { this.job = biz; return; }
    if (!out) { this.job = { k: "guard", until: sim.tick + 240 }; return; }
    if (tod.phase === "night" || tod.phase === "day") {
      const raid = (p.picks > 0 || !sim.locksOn) && sim.tick >= this.nextRaid && left > 34 && this.rng() < this.person.raid ? this.pickRaid(sim, p) : null; if (raid) { this.deeds.raids++; this.job = raid; return; }
      if (raid === null && p.picks > 0 && sim.tick >= this.nextRaid) this.nextRaid = sim.tick + 900; // (thought about it: not worth it just now)
      if (tod.phase === "night" && p.bank.some((r) => !r.safe) && this.rng() < this.person.guard * 0.5) { this.job = { k: "guard", until: sim.tick + 1200 }; return; }
    }
    // (RB35.1) wanted, with nothing to lose yet: stay in till it blows over
    if (p.heat >= 1.2 && sim.home(p)) { this.job = { k: "guard", until: sim.tick + 240 }; return; }
    // (RB39) two stars and empty pockets out in the street: home, and wait it out. (Going shopping is given up on at two stars, so this used to be picked and dropped sixty times a second, standing still)
    if (p.heat >= 2) { this.job = { k: "guard", until: sim.tick + 240 }; return; }
    // (RB35) the thing on the news: go and get it, if it's still there and there's time to carry it home
    if (this.wantHot(sim, p, left)) return;
    const way = this.person.way; if (way?.night && tod.phase === "day") { this.job = { k: "guard", until: sim.tick + 300 }; return; }
    if (way?.only === "street" && left > 30) { let n = -1, bd = Infinity; const m = p.move, f = YARD.forts[this.slot]; for (let i = 0; i < sim.finds.length; i++) { if (sim.searched[i] || (this.shunned.get(i) ?? 0) > sim.tick) continue; const q = sim.finds[i], d = Math.hypot(q.x - m.x, q.z - m.z) + Math.hypot(q.x - f.x, q.z - f.z) * 0.15; if (d < bd) { bd = d; n = i; } } if (n >= 0) { this.job = { k: "rummage", n, until: sim.tick + 60 * 45 }; return; } }
    if (left > 45 && way?.only !== "street") { const s = this.pickShop(sim, p, left); if (s >= 0) { this.job = { k: "shop", shop: s, item: 0, spot: null, ready: 0, asked: 0, until: sim.tick + 60 * 75 }; return; } }
    this.job = { k: "guard", until: sim.tick + 300 };
  }
  private wantHot(sim: Sim, p: SimPlayer, left: number): boolean {
    const h = sim.hot, day = timeOfDay(sim.tick).day; if ((h.state !== 1 && h.state !== 2) || left < 40 || p.held || p.heat >= 2 || sim.tick < this.hotAgain) return false; this.hotAgain = sim.tick + 300;
    const it = sim.items.find((i) => i.state === ItemState.World && i.kind === h.kind && i.rest && !i.cart); if (!it || (this.bad.get(it.id) ?? 0) > sim.tick) return false;
    if (h.state === 1) { if (this.hotFor === day || this.rng() > this.person.hot) { this.hotFor = day; return false; } }
    else if (Math.hypot(it.x - p.move.x, it.z - p.move.z) > 40 && Math.hypot(h.x - p.move.x, h.z - p.move.z) > 25) return false; // (dropped somewhere: only if it was near them, or they were near where it was last seen)
    const spot = this.standBy(sim, it.x, it.y, it.z, it.kind, (x, z) => Math.hypot(x - it.x, z - it.z) < GRAB_REACH - 0.3); if (!spot) return false;
    this.drop(); this.job = { k: "shop", shop: h.shop, item: it.id, spot, ready: 0, asked: 0, until: sim.tick + 60 * 60 }; return true;
  }
  /** WHAT PENNY WOULD REALLY PAY (RB35.1): the counter's own sum, fort bonus and all. There is no second set of prices for rivals */
  private pays(sim: Sim, p: SimPlayer, keep?: Set<number>): number { const rows = keep?.size ? p.bank.filter((r) => !keep.has(r.id)) : p.bank; return paysFor(rows, sim.fortLv[this.slot]).total; }
  /** at the counters and the workbench: what is worth doing now, if anything. In order: win; build; scrap for the build; sell; and only then, with money to spare, buy something */
  private business(sim: Sim, p: SimPlayer, phase: string): Job | null {
    const lv = sim.fortLv[this.slot], cost = lv < FORT_MAX ? FORT.cost[lv] : Infinity, ready = lv >= WEALTH.level, need = ready ? {} : partsShort(lv, p.mats), short = Object.keys(need).length > 0, stock = this.goods(p, lv), tod = timeOfDay(sim.tick);
    const open = lv >= PRIVATE_SALE || !pennyShut(phase, sim.matchOn), all = open && p.bank.length ? this.pays(sim, p) : 0, togo = WEALTH.cash - p.cash;
    if (ready && togo > 0 && all >= togo) return { k: "sell" }; // (that's the match)
    if (!ready && p.cash >= cost && !short && !stock.lacks) return { k: "build" };
    if (short && this.toScrap(p, need, lv).length) return { k: "scrap" };
    const worth = all && !ready ? this.pays(sim, p, new Set([...stock.keep, ...(short ? this.toScrap(p, need, lv) : [])])) : all, dusk = sim.matchOn && lv < PRIVATE_SALE && phase === "day" && tod.left < 45, goal = ready ? WEALTH.cash : cost;
    if (worth > 0 && (worth >= 90 || p.cash + worth >= goal || (dusk && worth >= 35) )) return { k: "sell" };
    if (this.spare(sim, p, tod)) {
      // a bag pays for itself in trips: two more pockets of ordinary loot each time out
      if (this.person.bag > 0.5 && !(p.owned & BIT.backpack) && lv >= 2 && sim.stock[0] > 0 && this.affords(p, GEAR[0].price, goal) && this.trips(sim) * (GEAR_FX.pockets - 4) * 20 > GEAR[0].price * 1.5) return { k: "bag" };
      const snare = this.pickSnare(sim, p, lv, goal); if (snare) return { k: "secure", what: snare };
      // (RB37) a lockpick, once a day at most, for those who like that sort of thing: only when somebody has something worth it
      if (sim.locksOn && phase === "day" && tod.day >= 2 && tod.left > 30 && this.pickFor !== tod.day && p.picks === 0 && YARD.tricksPad && !p.pushing && p.cash >= GATES.price + 40 && (sim.stock[SHOP_SIZE + 1] ?? 0) > 0 && !(goal - p.cash > 0 && goal - p.cash < 60)
        && [...sim.players.values()].some((q) => q.slot !== this.slot && q.connected && stashValue(q.bank.filter((r) => !r.safe)) > GATES.price)) { this.pickFor = tod.day; if (this.rng() < this.person.raid) return { k: "getpick" }; }
      // (RB36) and for the evening: once a day, late in the afternoon, some of them fancy a chicken
      if (sim.matchOn && phase === "day" && tod.day >= 2 && tod.left < 75 && tod.left > 25 && this.dirtyFor !== tod.day && !p.held && YARD.tricksPad) { this.dirtyFor = tod.day; if (this.rng() < this.person.dirty && sim.stock[CHICKEN - 1] > 0 && this.affords(p, TRICKS[CHICKEN - GEAR.length - 1].price, goal)) return { k: "chicken" }; }
    }
    return null;
  }
  /** trips to a shop there is still time for, roughly */
  private trips(sim: Sim): number { if (!sim.matchOn) return 99; const tod = timeOfDay(sim.tick), len = CLOCK.day + CLOCK.night; return ((CLOCK.rounds - tod.day) * len + scavengeLeft(tod)) / 75; }
  /** is this a time to be buying things at all? Not with the win in reach, nor on the last night */
  private spare(sim: Sim, p: SimPlayer, tod: ReturnType<typeof timeOfDay>): boolean { return !(sim.matchOn && tod.day >= CLOCK.rounds) && !(sim.fortLv[this.slot] >= WEALTH.level && p.cash >= WEALTH.cash * 0.6); }
  /** can they buy it and still be on their way to what they're saving for? */
  private affords(p: SimPlayer, price: number, goal: number): boolean { const near = goal - p.cash; return p.cash >= price && (near > price || p.cash - price >= goal) && p.cash - price >= Math.min(60, goal * 0.1); }
  private pickSnare(sim: Sim, p: SimPlayer, lv: number, goal: number): number {
    if (snareCount(sim.snares[this.slot]) >= SNARE_ROOM[lv] || timeOfDay(sim.tick).day < 2 || this.rng() > this.person.security) return 0;
    const order: SnareId[] = this.person.temper > 0.6 ? ["glove", "bell", "mat", "tape"] : ["bell", "mat", "glove", "tape"];
    for (const id of order) { const n = SNARES.findIndex((s) => s.id === id), w = SNARES[n]; if (sim.snares[this.slot] & snareBit(id) || !this.affords(p, w.price, goal)) continue; if (Object.entries(w.parts).every(([k, v]) => p.mats[k as Material] >= v!)) return n + 1; }
    return 0;
  }
  /** THE SAFE (RB35.1): the dearest things go in, and something cheaper comes out for them. The next thing to do about it: a record, in or out; null when it's as it should be */
  private stowable(sim: Sim, p: SimPlayer): { id: number; into: boolean } | null {
    const room = SAFE[sim.fortLv[this.slot]], v = (r: { kind: number }) => LOOT[r.kind].cash; let best: SimPlayer["bank"][number] | null = null, worst: SimPlayer["bank"][number] | null = null, n = 0;
    for (const r of p.bank) if (r.safe) { n++; if (!worst || v(r) < v(worst)) worst = r; } else if (v(r) >= this.person.safe && (!best || v(r) > v(best))) best = r;
    if (!best) return null; if (n < room) return { id: best.id, into: true }; return worst && v(best) > v(worst) ? { id: worst.id, into: false } : null;
  }
  /** something worth having on the ground close by (spilled, thrown, dropped by a thief), not on a shelf where it belongs */
  private loose(sim: Sim, p: SimPlayer): boolean {
    if (sim.tick < this.looked) return false; this.looked = sim.tick + 45; const m = p.move; let best: SimItem | null = null, bs = 8;
    for (const i of sim.items) { if (i.state !== ItemState.World || !i.rest || i.cart || i.gear) continue; const dx = i.x - m.x, dz = i.z - m.z; if (dx * dx + dz * dz > 100 || Math.abs(i.y - m.y) > 1.5 || Math.hypot(i.x - i.homeX, i.z - i.homeZ) < 1 || (this.bad.get(i.id) ?? 0) > sim.tick || LOOT[i.kind].shop === "dirty_tricks" || inPlot(YARD.forts[this.slot], i.x, i.z) || !sim.canTake(p, i)) continue; if ((this.snags.get(i.id) ?? 0) >= 4) continue; const v = LOOT[i.kind].cash; if (v > bs) { bs = v; best = i; } }
    if (!best) return false; const it = best, spot = this.standBy(sim, it.x, it.y, it.z, it.kind, (x, z) => Math.hypot(x - it.x, z - it.z) < GRAB_REACH - 0.3); if (!spot) { this.bad.set(it.id, sim.tick + 1200); return false; }
    this.drop(); this.job = { k: "shop", shop: -1, item: it.id, spot, ready: 0, asked: 0, until: sim.tick + 60 * 12 }; return true;
  }
  /** (RB38.2) how often each big thing has caught on something: after a few goes it is left where it is */ private readonly snags = new Map<number, number>();
  private looked = 0; private hitBin = 0;
  /** (RB38) a bin on the way: with a pocket free, somebody walking past one nobody has been through gives it a wallop. A few steps out of their way at most; the ones who like their loot go further for it. What comes out is `loose`'s business */
  private rummage(sim: Sim, p: SimPlayer): boolean {
    if (sim.tick < this.sniff || (this.job.k === "shop" && this.job.spot && Math.hypot(this.job.spot[0] - p.move.x, this.job.spot[1] - p.move.z) < 9) || p.held || p.pushing || p.heat >= 1 || p.pockets.length >= sim.pocketsOf(p)) return false; this.sniff = sim.tick + 40; const m = p.move, r = 5 + 7 * this.person.greed; let n = -1, bd = r;
    for (let i = 0; i < sim.finds.length; i++) { if (sim.searched[i]) continue; const f = sim.finds[i], d = Math.hypot(f.x - m.x, f.z - m.z); if (d >= bd || (this.shunned.get(i) ?? 0) > sim.tick) continue; if (f.kind === "vending" && sim.cops.anySees(sim, p) >= 0) continue; bd = d; n = i; }
    if (n < 0) return false; this.was = this.job; this.to = null; this.body.route = []; this.body.ask = null; this.job = { k: "rummage", n, until: sim.tick + 60 * 7 }; return true;
  }
  private sniff = 0; private was: Job | null = null; private readonly shunned = new Map<number, number>();
  /** the cheapest of their own things that give what the next fort is short of */
  /** (RB37) what the next fort wants whole: the ones they'd hand over, and is anything still missing? */
  private goods(p: SimPlayer, lv: number): { keep: Set<number>; lacks: boolean } { const g = lv < WEALTH.level ? goodsFrom(lv, p.bank) : [], used = new Set(g.map((x) => x.rec?.id)), next = lv + 1 < WEALTH.level ? goodsFrom(lv + 1, p.bank.filter((r) => !used.has(r.id))) : []; /* (and for the one after, if they happen to have it: what it will take is Dave's secret, but anybody who has played before remembers) */ return { keep: new Set([...g, ...next].filter((x) => x.rec).map((x) => x.rec!.id)), lacks: g.some((x) => !x.rec) }; }
  private toScrap(p: SimPlayer, need: Partial<Record<Material, number>>, lv = 1): number[] {
    const hold = this.goods(p, lv).keep, want = { ...need }, out: number[] = [], rows = p.bank.filter((r) => LOOT[r.kind].rarity < 4 && !hold.has(r.id)).sort((a, b) => LOOT[a.kind].cash - LOOT[b.kind].cash);
    for (const m of MATERIALS) for (const r of rows) { if (!(want[m]! > 0)) break; const g = LOOT[r.kind].salvage[m]; if (!g || out.includes(r.id) || LOOT[r.kind].cash > 20 * Math.min(g, want[m]!) + 14) continue; /* (what it gives that is WANTED: nobody shreds a $330 tool set for two bits of metal) */ out.push(r.id); for (const q of MATERIALS) if (want[q]) want[q] = want[q]! - (LOOT[r.kind].salvage[q] ?? 0); }
    return out;
  }
  /** what one thing is worth to them now: its price, and more for what the next fort wants */
  private onMe(sim: Sim, p: SimPlayer): number { let n = p.held ? LOOT[sim.item(p.held)!.kind].cash : 0; for (const id of p.pockets) n += LOOT[sim.item(id)!.kind].cash; return n; }
  private dark = false; // (RB37: is it the night shift? Then what is on the shelves is worth double to sell)
  private value(p: SimPlayer, lv: number, kind: number): number { const k = { ...LOOT[kind], cash: LOOT[kind].cash * (this.dark ? 2 : 1) }, need = lv < WEALTH.level ? partsShort(lv, p.mats) : {}; let v = k.cash * (1 + this.person.greed * Math.min(1, k.cash / 200)); for (const m of MATERIALS) if (need[m] && k.salvage[m]) v += (9 + 9 * this.person.build) * Math.min(need[m]!, k.salvage[m]!); if (lv < WEALTH.level && goodsFrom(lv, p.bank).some((g) => !g.rec && fitsWant(g.want, kind))) v += 240 + 80 * this.person.build; /* (RB37: it goes straight to the shop that has one, as you would) */ return v; }
  private stockOf(sim: Sim, p: SimPlayer, shop: number): SimItem[] {
    if (shop === PLACED.length) return sim.items.filter((i) => i.slot?.drop && i.state === ItemState.World && i.rest && Math.hypot(i.x - i.homeX, i.z - i.homeZ) < 0.1 && (this.bad.get(i.id) ?? 0) < sim.tick && sim.canTake(p, i)); // (RB37: FELL OFF A LORRY, a shop with no walls)
    const s = PLACED[shop], a = toWorld(s, 0, 0), b = toWorld(s, s.plan.W, s.plan.D), x0 = Math.min(a[0], b[0]) - 0.5, x1 = Math.max(a[0], b[0]) + 0.5, z0 = Math.min(a[1], b[1]) - 0.5, z1 = Math.max(a[1], b[1]) + 0.5;
    return sim.items.filter((i) => i.state === ItemState.World && i.rest && !i.cart && !i.loan && i.x > x0 && i.x < x1 && i.z > z0 && i.z < z1 && i.y < 2 && LOOT[i.kind].cash > 0 && LOOT[i.kind].shop !== "hot" && (!this.person.way?.hands || (this.person.way.hands === "pocket") === (LOOT[i.kind].carry === "pocket")) && (this.bad.get(i.id) ?? 0) < sim.tick && sim.canTake(p, i));
  }
  private pickShop(sim: Sim, p: SimPlayer, left: number, /** (RB38.2) pockets full already: only somewhere with a prize to drag home */ prizeOnly = false): number {
    let best = -1, bs = 0; const lv = sim.fortLv[this.slot], S = SKILL[this.skill];
    [...PLACED, ...(YARD.drop ? [null] : [])].forEach((s, i) => { if (s?.plan.civic || (i === this.shun && sim.tick < this.shunT)) return; const [x, z] = s ? toWorld(s, s.plan.doors[0].at, -1) : [YARD.drop!.x, YARD.drop!.z], d = Math.hypot(x - p.move.x, z - p.move.z), home = Math.hypot(x - YARD.forts[this.slot].x, z - YARD.forts[this.slot].z); if (d / 6 + home / 4 + 34 > left) return;
      const w = this.person.way; if (w?.only && ((w.only === "small") !== !!s?.plan.nook)) return; if (w?.tier && s?.plan.tier !== w.tier) return; const all = this.stockOf(sim, p, i), hands = this.person.way?.hands, prize = hands === "pocket" ? 0 : Math.max(0, ...all.filter((t) => !autoPocket(t.kind)).map((t) => this.value(p, lv, t.kind))), v = prize + (hands === "big" ? 0 : all.filter((t) => autoPocket(t.kind)).map((t) => this.value(p, lv, t.kind)).sort((a, b) => b - a).slice(0, sim.pocketsOf(p)).reduce((a, b) => a + b, 0)), crowd = [...sim.players.values()].filter((q) => q.slot !== this.slot && Math.hypot(q.move.x - x, q.move.z - z) < 25).length;
      if (prizeOnly && !prize) return; const score = (v / (d / 6.5 + home / (prize ? 4 : 6.5) + 24)) * (1 - 0.2 * crowd) * (1 - (1 - S.wits) * this.rng()); if (score > bs) { bs = score; best = i; } });
    return best;
  }
  private pickRaid(sim: Sim, p: SimPlayer): Job | null {
    let best: Job | null = null, bs = 25;
    for (const q of sim.players.values()) { if (q.slot === this.slot || !q.connected || sim.raided[q.slot] >= RAID.perNight || sim.fortBusy(q.slot)) continue; const f = YARD.forts[q.slot], d = Math.hypot(f.x - p.move.x, f.z - p.move.z), show = liftable(sim.fortLv[q.slot], q.slot, f, onShow(q.bank));
      const owner = Math.hypot(q.move.x - f.x, q.move.z - f.z) < 12 ? 0.35 + 0.4 * (1 - SKILL[this.skill].wits) : 1;
      show.forEach((s, n) => { const heavy = !autoPocket(s.kind); if (heavy && p.held) return; const v = this.value(p, sim.fortLv[this.slot], s.kind) * owner * (heavy ? 0.7 : 1) * (0.75 + 0.5 * this.rng()) - d * 0.3; if (v <= bs || [...sim.players.values()].some((o) => o.lift?.from === q.slot && o.lift.n === n)) return; const spot = this.standBy(sim, s.at.x, s.at.y, s.at.z, s.kind, (x, z) => inReach(x, 0, z, s.at, s.kind)); if (!spot) return; bs = v; best = { k: "raid", from: q.slot, n, kind: s.kind, spot, got: 0, inside: false, tricks: {}, until: sim.tick + 60 * 45, asked: 0 }; }); }
    return best;
  }
  /** somewhere to stand with a hand on it: clear ground, within reach, nothing solid between */
  private standBy(sim: Sim, x: number, y: number, z: number, kind: number, near: (x: number, z: number) => boolean): [number, number] | null {
    let best: [number, number] | null = null, bd = Infinity; const at = reachPoint(kind, y), eye = eyeOf({ y: 0, crouching: false } as never);
    for (const r of [0.8, 1.15, 1.5, 1.9, 2.2]) { for (const [s, c] of V) { const sx = x + s * r, sz = z + c * r; if (!near(sx, sz) || !sim.cops!.free(sx, sz) || !clearOf(sim.arena, sx, 0.9, sz, 0.36)) continue; const d = Math.hypot(sx - this.body.x, sz - this.body.z); if (d >= bd || sightBlocked(sim.arena, sx, eye, sz, x, at, z)) continue; bd = d; best = [sx, sz]; } if (best) return best; }
    return best;
  }

  // ------------------------------------------------------------------------------------------------------ working
  private work(sim: Sim, p: SimPlayer, tod: ReturnType<typeof timeOfDay>) {
    const j = this.job, m = p.move, f = YARD.forts[this.slot], fr = fortFrame(f), done = (wait = 0) => { this.drop(); this.job = { k: "wait", until: sim.tick + wait }; };
    const counter = (pad: { x: number; z: number; r: number } | undefined, then: () => void, home = false) => { if (home) { const [x, z] = fr.at(1.5, 5.5); pad = { x, z, r: 1.5 }; } if (!pad) return done(); if (this.go(sim, p, pad.x, pad.z, pad.r * 0.55)) { then(); done(18 + this.rng() * 30 | 0); } };
    switch (j.k) {
      case "wait": return;
      case "home": { if (this.rummage(sim, p)) return; if (!p.pockets.length && (!p.held || this.armed(sim, p))) return done(2); const [x, z] = fr.at(1.3 * (this.slot % 2 ? 1 : -1), 5.4); if (this.go(sim, p, x, z, 0.6)) { this.face = fr.yaw; this.stow(sim, p); } return; }
      case "stow": { if (sim.tick > j.until || !sim.home(p)) return done(); if (!this.stowable(sim, p)) return done(); this.stow(sim, p); return; }
      case "sell": return counter(YARD.sellPad, () => { const need = sim.fortLv[this.slot] < WEALTH.level ? partsShort(sim.fortLv[this.slot], p.mats) : {}, at = sim.fortLv[this.slot], keep = new Set([...this.goods(p, at).keep, ...(Object.keys(need).length ? this.toScrap(p, need, at) : [])]), ids = p.bank.filter((r) => !keep.has(r.id)).sort((a, b) => LOOT[b.kind].cash - LOOT[a.kind].cash).map((r) => r.id).slice(0, 64); if (ids.length) this.act(sim, "sell", { ids, confirm: true }); }, sim.fortLv[this.slot] >= PRIVATE_SALE);
      case "scrap": { const go = () => { const ids = this.toScrap(p, partsShort(sim.fortLv[this.slot], p.mats), sim.fortLv[this.slot]); if (ids.length) this.act(sim, "salvage", { ids, confirm: true }); }; if (!YARD.scrapPad) { const [x, z] = fr.at(1.5, 5.5); if (this.go(sim, p, x, z, 1)) { go(); done(30); } return; } return counter(YARD.scrapPad, go); }
      case "build": return counter(YARD.buildPad ?? fr.pad, () => this.act(sim, "fortUp", { confirm: true }));
      case "secure": return counter(YARD.buildPad ?? fr.pad, () => this.act(sim, "snare", { item: j.what }));
      case "bag": return counter(YARD.buyPad, () => this.act(sim, "buy", { item: 1 }));
      case "getpick": return counter(YARD.tricksPad, () => this.act(sim, "buy", { item: SHOP_SIZE + 2 }));
      case "chicken": return counter(YARD.tricksPad, () => this.act(sim, "buy", { item: CHICKEN }));
      case "guard": { // about the yard, looking at the gate; anybody who comes in is seen off
        if (sim.tick > j.until) return done(); const [x, z] = fr.at(Math.sin(sim.tick / 400 + this.slot) * 2.4, 5.1); if (this.go(sim, p, x, z, 0.8)) this.face = fr.yaw + Math.sin(sim.tick / 90) * 0.7;
        if (tod.phase === "night" || tod.phase === "day") for (const q of sim.players.values()) if (q.slot !== this.slot && q.jailT <= 0 && inPlot(f, q.move.x, q.move.z)) { this.grudge = q.slot; this.hitAt = sim.tick + SKILL[this.skill].notice * 60 | 0; } return; }
      case "chase": { const q = sim.players.get(j.who); if (!q || !q.connected || q.jailT > 0 || sim.tick > j.until || (q.move.knockT > 0 && !q.lift && sim.tick > j.until - 240)) return done(12);
        const d = Math.hypot(q.move.x - m.x, q.move.z - m.z); if (d > 40) return done(12); this.go(sim, p, q.move.x, q.move.z, 1.15); if (d < 1.5) this.face = Math.atan2(q.move.x - m.x, q.move.z - m.z);
        if (this.armed(sim, p)) { const y = Math.atan2(q.move.x - m.x, q.move.z - m.z); if (d < PUNCH.reach * TRICK_FX.chickenReach - 0.25 && sim.tick >= this.punchAt && Math.abs(turn(y - this.yaw)) < 0.4) { this.punchAt = sim.tick + 40; this.deeds.wallops++; this.act(sim, "use", { yaw: this.yaw }); } return; }
        this.lob(sim, p, q, d);
        if (d < PUNCH.reach - 0.15 && sim.tick >= this.punchAt && !p.held) { const y = Math.atan2(q.move.x - m.x, q.move.z - m.z); if (Math.abs(turn(y - this.yaw)) < 0.5) { this.punchAt = sim.tick + (PUNCH.cooldown + 0.1 + (1 - SKILL[this.skill].punch) * this.rng()) * 60 | 0; this.deeds.punches++; this.act(sim, "punch", { yaw: this.yaw, at: this.seq }); } } return; }
      case "rummage": { const s = sim.finds[j.n], back = () => { const w = this.was; this.drop(); if (w) this.job = w; this.sniff = sim.tick + 30; if (this.loose(sim, p)) return; };
        if (sim.searched[j.n]) { if (sim.tick > (this.hitBin || sim.tick) + 50) { this.hitBin = 0; back(); } return; } if (sim.tick > j.until) { this.shunned.set(j.n, sim.tick + 3600); back(); return; }
        const d = FINDS[s.kind].r + 0.7, x = s.x + Math.sin(s.yaw) * d, z = s.z + Math.cos(s.yaw) * d; if (this.go(sim, p, x, z, 0.4)) { this.face = Math.atan2(s.x - m.x, s.z - m.z); if (Math.abs(turn(this.face - this.yaw)) < 0.25 && sim.tick > this.hitBin + 40) { this.hitBin = sim.tick; this.deeds.bins++; this.act(sim, "punch", { yaw: this.face }); } } return; }
      case "shop": if (this.rummage(sim, p)) return; return this.shopping(sim, p, j, done);
      case "raid": return this.raiding(sim, p, j, done);
    }
  }
  /** at home, twice a second: one thing in or out of the safe */
  private stow(sim: Sim, p: SimPlayer) { if (sim.tick % 24 !== 0) return; const s = this.stowable(sim, p); if (s) this.act(sim, s.into ? "safe" : "unsafe", { item: s.id }); }
  /** (RB38.1: something for one hand goes in the hand whenever the hand is free, pockets full or not, as it would for you) */
  private shopping(sim: Sim, p: SimPlayer, j: Extract<Job, { k: "shop" }>, done: (w?: number) => void) {
    const m = p.move, S = SKILL[this.skill]; if (sim.tick > j.until || p.heat >= 2) return done();
    const it = j.item ? sim.item(j.item) : undefined;
    if (it && it.owner === this.slot) { j.item = 0; j.ready = sim.tick + S.look * (0.5 + this.rng()) * 60 | 0; return; }
    if (it && (it.state !== ItemState.World || !it.rest)) j.item = 0;
    if (!j.item) {
      if (sim.tick < j.ready) return; if (j.shop < 0 || (this.onMe(sim, p) >= this.person.enough && p.held)) return done(); const full = p.pockets.length >= sim.pocketsOf(p), lv = sim.fortLv[this.slot], stock = this.stockOf(sim, p, j.shop);
      // (RB38.2, Blake: "filling your pockets with cheap, low-rarity items, then dragging home a good piece of loot") Pockets first, from what is nearest and useful, for as long as it is worth the steps; the prize last, and straight home with it
      let best = null as SimItem | null, bs = 0; const small = !full && this.person.way?.hands !== "big" && (j.small ?? 0) < 5, pick = (l: SimItem[]) => { for (const i of l) { if (LOOT[i.kind].carry === "drag" && (this.snags.get(i.id) ?? 0) >= 4) continue; const s = this.value(p, lv, i.kind) / (Math.hypot(i.x - m.x, i.z - m.z) + 5) * (1 - (1 - S.wits) * this.rng()) * (sim.staff.watched(sim, i.x, i.z) ? (LOOT[i.kind].carry === "drag" ? 0.25 : 0.55) : 1); if (s > bs) { bs = s; best = i; } } }; // (RB43: what nobody is looking at is worth more)
      if (small) { pick(stock.filter((i) => autoPocket(i.kind))); if (best) j.small = (j.small ?? 0) + 1; } if (!best && !p.held && this.person.way?.hands !== "pocket") pick(stock.filter((i) => !autoPocket(i.kind)));
      // (RB38.2) pockets lined and nothing here to drag home: on to where there is, as you would, before turning for the fort. Once a trip
      if (!best && !p.held && !j.on && p.pockets.length && this.person.way?.hands !== "pocket" && p.heat < 1) { const s = this.pickShop(sim, p, sim.matchOn ? scavengeLeft(timeOfDay(sim.tick)) : 999, true); if (s >= 0) { this.drop(); this.job = { k: "shop", on: true, shop: s, item: 0, spot: null, ready: 0, asked: 0, until: sim.tick + 60 * 75 }; return; } }
      if (!best || (p.held && !this.armed(sim, p))) return done(); const spot = this.standBy(sim, best.x, best.y, best.z, best.kind, (x, z) => Math.hypot(x - best!.x, z - best!.z) < GRAB_REACH - 0.3); if (!spot) { this.bad.set(best.id, sim.tick + 7200); return; }
      j.item = best.id; j.spot = spot; j.asked = 0; j.waited = 0; return;
    }
    if (this.go(sim, p, j.spot![0], j.spot![1], 0.45)) { this.face = Math.atan2(it!.x - m.x, it!.z - m.z); if (!j.asked) { j.asked = sim.tick + 12; } else if (sim.tick === j.asked) { if (it && LOOT[it.kind].carry === "drag" && (j.waited ?? 0) < 14 * S.wits && sim.staff.watched(sim, m.x, m.z)) { j.waited = (j.waited ?? 0) + 1; j.asked = sim.tick + 45; } else this.act(sim, "grab", { item: j.item }); } /* (RB43: for a big one they wait till his back is turned, for a while) */ else if (sim.tick > j.asked + 55) { this.bad.set(j.item, sim.tick + 3600); j.item = 0; } }
  }
  private raiding(sim: Sim, p: SimPlayer, j: Extract<Job, { k: "raid" }>, done: (w?: number) => void) {
    const f = YARD.forts[j.from]; if (sim.tick > j.until || j.got || sim.raided[j.from] >= RAID.perNight) { if (!j.got) this.deeds.spoiled++; this.nextRaid = sim.tick + (j.got ? 120 : 900); return done(); }
    if (!sim.letIn(p, j.from)) { // (RB37) at the gate: the same lock as anybody's, one pin at a time, and mistakes
      if (j.inside && j.asked) { this.nextRaid = sim.tick + 1200; return done(); } // (time's up: out)
      const g = gateAt(j.from), lk = p.lockOn ? p.lock : null; this.face = g.out > 0 ? Math.PI : 0;
      if (lk) { if (sim.tick < this.nextPin) return; const t = (sim.tick - p.lockT0) / 60, want = bindingPin(lk), pin = lk.def.pins[want], h = pinPos(pin, t); if (t < lk.lockUntil || h < pin.lo || h > pin.hi) return;
        const slip = this.rng() < 0.28 * (1.2 - SKILL[this.skill].trap); this.act(sim, "pick", { pin: slip ? (want + 1) % lk.def.pins.length : want, t }); this.nextPin = sim.tick + (0.6 + 0.9 * this.rng() + 0.6 * (1 - SKILL[this.skill].trap)) * 60 | 0; return; }
      if (p.picks <= 0) { this.deeds.spoiled++; return done(); }
      if (this.go(sim, p, g.x, g.z + g.out * 1.15, 0.5) && atGate(j.from, p.move.x, p.move.z) && sim.tick % 20 === 0 && sim.tick >= p.pickAt) { this.nextPin = sim.tick + 60; this.act(sim, "gate", { item: j.from }); }
      return; }
    if (p.lift) { j.asked = sim.tick; return; } // (hands on it: don't move)
    if (!j.inside && Math.hypot(f.x - p.move.x, f.z - p.move.z) < 14) { j.inside = true; const mask = sim.snares[j.from]; for (const s of SNARES) if (mask & snareBit(s.id)) { j.tricks[s.id] = this.rng() < SKILL[this.skill].trap; } }
    if (this.go(sim, p, j.spot[0], j.spot[1], 0.35)) { if (Math.hypot(p.move.vx, p.move.vz) > 0.3) return; if (!j.asked) { j.asked = sim.tick; for (const s of SNARES) if (j.tricks[s.id]) this.deeds.passed[s.id]++; this.act(sim, "lift", { ids: [j.from, j.n, j.kind] }); } else if (sim.tick > j.asked + 20) { this.deeds.spoiled++; this.nextRaid = sim.tick + 600; done(); } }
  }
  /** the way past each trap, when they remember it: hop the mat and the tape, duck the glove, creep past the bell */
  private tricks(sim: Sim, p: SimPlayer, j: Extract<Job, { k: "raid" }>): { jump: boolean; crouch: boolean } {
    const m = p.move, lv = sim.fortLv[j.from], [u, v] = inFrame(YARD.forts[j.from], m.x, m.z), o = { jump: false, crouch: false }; if (Math.abs(u) > 12 || Math.abs(v) > 13 || j.got) return o;
    if (j.tricks.bell && inPlot(YARD.forts[j.from], m.x, m.z, -1.6)) o.crouch = true;
    for (const id of ["mat", "tape", "glove"] as const) { if (!j.tricks[id]) continue; const q = patchOf(id, lv), dv = v - q.v - q.hv; if (Math.abs(u - q.u) > q.hu + 0.8) continue; if (id === "glove") { if (dv < 1.3 && v > q.v - q.hv - 0.5) o.crouch = true; } else if (dv < 0.75 && dv > 0.05 && m.grounded) { o.jump = true; o.crouch = false; } else if (dv < 1.6 && v > q.v - q.hv - 0.2) o.crouch = false; }
    return o;
  }
}

/** THE CREW: every rival in a match. The host makes one, and gives it a turn before each step. */
export class Crew {
  readonly rivals: Rival[] = [];
  constructor(readonly sim: Sim, n: number, readonly skill: Skill = "usual", people: Person[] = PEOPLE) {
    for (let i = 0; i < n && i < people.length; i++) { const p = sim.addPlayer(people[i].name); if (!p) break; const r = new Rival(p.slot, people[i], skill, sim.seed + i); this.rivals.push(r); sim.cops?.guests.push(r.body); }
  }
  step() { for (const r of this.rivals) r.step(this.sim); }
  hear(events: readonly SimEvent[]) { for (const e of events) for (const r of this.rivals) r.hear(this.sim, e); }
  /** somebody real wants the seat: the last one in goes */
  leave(): number { const r = this.rivals.pop(); if (!r) return -1; const g = this.sim.cops?.guests, i = g ? g.indexOf(r.body) : -1; if (g && i >= 0) g.splice(i, 1); this.sim.removePlayer(r.slot); return r.slot; }
}
