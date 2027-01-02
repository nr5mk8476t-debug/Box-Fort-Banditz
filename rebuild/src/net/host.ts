// The host's side of a match (RB1): it owns the Sim, seats players, and sends each one the world 20 times a second.
// It has no idea what a browser is: the same class runs in the creator's tab today, in the headless tests, and in a
// dedicated server later.
import { showSecs, type Broadcast } from "../sim/broadcast.js";
import type { HotNews } from "../sim/hot.js";
import { sending } from "../sim/trouble.js";
import { WEATHER } from "../sim/wet.js";
import { onShow } from "../sim/raid.js";
import { SQUARE } from "../sim/square.js";
import { Crew, type Skill } from "../sim/rival.js";
import { starsOf } from "../sim/cops.js";
import { Sim, GRAB_WINDOW, GRAB_WINDOW_MAX, type Action, type Rec, type SimEvent } from "../sim/sim.js";
import type { Material } from "../sim/loot.js";
import { encodeSnapshot, decodeInput } from "./codec.js";
import { wireBytes, type Link, type Wire } from "./transport.js";
import { CAR_COUNT } from "../sim/cars.js";
import { CLOCK, HOLD, holding } from "../sim/clock.js";
import { PreShow, type PreState, type PreWord } from "../sim/preshow.js"; import { LobbyTalk, type Talk } from "../sim/lobby.js"; import { tutorialSecs } from "../sim/tutorial.js";
import { MAP } from "../sim/scene.js";
const ALL_CARS = Array.from({ length: CAR_COUNT }, (_, i) => i);


/** send the world every this many ticks (3 = 20 times a second) */
import type { Over } from "../sim/sim.js";
export const SNAP_EVERY = 3;
/** a cop walking his beat is sent every this many snapshots (4 times a second) */
const COP_BEAT_EVERY = 5;
/** how long a player who lost their connection keeps their seat, place and cash (seconds) */
export const SEAT_HOLD_S = 120;

export interface Seat { token: string; slot: number; name: string; link: Link | null; dropTick: number;
  /** this player's last few round trips, in ticks (the host's ping, their pong) */
  rtt: number[];
  /** the inventory version last sent, and whether the next snapshot must carry every item */
  invSent: number; needFull: boolean }
export interface RosterEntry { slot: number; name: string; connected: boolean }
export type HostMsg =
  | { t: "welcome"; /** (RB27.1) the host is on the Central Square map */ sq?: 1; slot: number; token: string; seed: number; tick: number; ackSeq: number; actSeq: number; back: boolean; /** (RB23.0) the match's clock: seconds of day, night and preparation, the countdown, how many rounds */ clock: number[] }
  /** (RB23.0) the match is over: sent again each second, for anyone who joined or came back late */
  | ({ t: "over"; /** the second the clock stopped, if it was won early */ end?: number } & Over)
  /** (RB23.0.2) SUDDEN DEATH: the clock has this many more seconds, for these level bandits (sent each second while it lasts) */
  /** (RB38.1) the round-up between rounds, every word of it */
  | { t: "tnn"; b: Broadcast }
  | { t: "sudden"; secs: number; tied: number[] }
  /** (RB30) the clock's settings have changed (the host has pressed START in the lobby) */
  | { t: "clock"; clock: number[] }
  /** (RB30) another match, in the same room with the same people: say hello again and be welcomed into it */
  | { t: "rematch" }
  | { t: "full" }
  /** (RB43.3) the show before the match: where it is up to, who is READY, and the tick of GO (sim/preshow.ts): when it changes, each second, and to whoever has just sat down */
  | { t: "pre"; s: PreState }
  | { t: "lob"; /** (RB43.4) in the lobby: what Buck says now, to everybody in it */ s: Talk }
  | { t: "roster"; players: RosterEntry[] }
  | { t: "ev"; e: SimEvent[] }
  /** (RB43.1) what has happened to the pedestrians before you came in */
  | { t: "crowd"; s: number[][] }
  | { t: "pong"; id: number }
  | { t: "ping"; id: number }
  | { t: "inv"; nick?: { kinds: number[]; gear: number; why: string }; bk?: number[]; /** (RB37) which pockets hold something taken at night (bits) */ pn?: number; own?: number; /** (RB37) lockpicks; the tick they may try a gate again; what is banking: [item, kind, the tick it goes in] */ picks?: number; pickAt?: number; bq?: [number, number, number][]; /** (RB33.1) loose things banking on your plot */ lying?: number; hits?: number; recoverAt?: number; held: number; pockets: number[]; bank: Rec[]; mats: Record<Material, number>; cash: number; heat: number; jail: number; gear: number; push: number; /** (RB23.0) the tick your loot started going into your fort (0: it isn't) */ bankAt: number; lift?: { kind: number; at: number; from: number } }
  /** the BUY stall's stock today, by GEAR's order: sent when it changes */
  | { t: "shop"; stock: number[] }
  /** what gear every player wears, by slot (so it can be drawn on them): sent when it changes */
  | { t: "gears"; g: number[] }
  /** each trolley: id, state, x, z, yaw, pusher, y, then the ids of what's in it */
  | { t: "trolleys"; c: number[][] }
  /** (RB22.6) the forklift: [mode, ticks behind the clock, where it stopped: x, z, yaw] */
  | { t: "fork"; f: number[] }
  /** (RB19) the car hoists that changed: [number, up, the tick it was pressed on] */
  | { t: "hoists"; c: number[][] }
  /** (RB20) the shops whose lights are off */
  | { t: "dark"; s: number[] }
  /** (RB39.5) whose each thing is, a letter for each in order of its number (see `Sim.ownersKey`): the rule the staff go by, so a card can't say otherwise. `b`: how much the police have in the back, small, gear and big; `k`: what comes out of the hatch next (-1: gear); `g`: the bags of gear standing out: [the bag, who it was taken off, what's in it] */
  | { t: "held"; /** (RB41) the back, thing by thing (Sim.heldNow) */ l: [number, number, number, number][]; o: string; b: [number, number, number]; k: number; g: [number, number, number][] }
  /** (RB38) which of the bins have been searched, a bit each */
  | { t: "finds"; b: string }
  /** (RB23.1) each fort's level */
  | { t: "forts"; lv: number[]; /** (RB33) what security is fitted at each */ sn?: number[]; broken?: number[] }
  /** (RB33.1) the night's raids as they stand: how many things have gone from each fort, and who has their hands on what [thief, whose, kind, which record] */
  | { t: "raids"; n: number[]; l: number[][] }
  /** (RB37) who may go into whose fort, and until when; who is working on whose gate */
  | { t: "gates"; p: number[][]; w: number[][] }
  /** (RB35) the wanted thing, as everyone has been told of it */
  | { t: "hot"; h: HotNews }
  /** (RB42) what is going on (sim/trouble.ts `sending`), and the weather: -1 = as the seed has it, -2 = none, or the one somebody has insisted on */
  | { t: "trouble"; l: number[][]; w: number; /** the seed the clouds go by */ s: number; /** (RB43.1) every weather that has been chosen this match, and when */ f: [number, number][] }
  /** (RB23.2) what each bandit has banked, by kind: it is on display in their fort for everyone to see */
  | { t: "stash"; k: number[][] }
  /** each police car: id, mode, x, z, yaw, how far round its beat it was at tick 0 */
  | { t: "pcars"; c: number[][] }
  /** the traffic's brakes: [car, may it go, seconds it is behind the clock, its speed 0..1] */
  | { t: "cars"; c: number[][] }
  /** shop staff who are away from their posts (or have just got back): [id, x, z, yaw, mode] each */
  | { t: "staff"; s: number[][] }
  /** the police who have moved since the last one: [id, x, z, yaw, mode] each */
  | { t: "cops"; c: number[][] }
  /** everyone's wanted stars, by slot (for the board in the police station): sent when it changes */
  | { t: "wanted"; w: number[] };

function newToken(): string {
  const b = new Uint8Array(12);
  globalThis.crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export class HostSession {
  sim: Sim;
  readonly seats = new Map<string, Seat>();
  readonly stats = { out: 0, in: 0 };
  private holdTicks: number;
  private cartSent = 0;
  private forkSent = 0;
  private copBeatSent = 0;
  private hoistSent = 0;
  private spotSent = 1; private heldSent = "";
  private fortSent = 1;
  private stashSent = 1; private raidSent = 1; private gateSent = 1; private hotSent = 1; private findSent = 1;
  private staffSent = 0; private newsSent = 1;
  private wantedSent = "";
  private shopSent = 0;
  private gearSent = 0;
  /** events for whoever runs the host (logs, tests) */
  onEvent: (e: SimEvent) => void = () => {};

  /** (RB34) computer rivals in the empty seats: how many are wanted, how good, and the ones in this match. They sit down after the first person has (so you are always bandit 1) */
  rivals: { n: number; skill: Skill } | null = null; crew: Crew | null = null;
  private seatRivals() { if (!this.rivals?.n || this.crew || !this.seats.size || MAP !== "city") return; this.crew = new Crew(this.sim, this.rivals.n, this.rivals.skill); this.roster(); }

  /** (RB35.1) WHO GETS WHICH FORT. Two hundred matches between rivals: the first seat's fort (the north-west one, with no shop near it) wins about one match in seven, not one in four, and the first seat was
   *  always the host's. So the seats are handed out in a shuffled order, and everybody moves round one for a rematch. (Not given, as in most tests: first come, first fort.) */
  private order: number[] | null;
  private freeSeat(): number | undefined { return this.order?.find((s) => !this.sim.players.has(s)); }
  constructor(opts: { /** the order the forts are handed out in */ order?: number[]; seed?: number; seatHoldS?: number; stock?: boolean; /** (RB23.0) a match with rounds: how many, and (for tests) other lengths in seconds */ match?: { /** (RB43.3) a television show first: the tutorial (`tut`, unless they have all seen it in this room; `voice`: with its recordings) and the countdown */ show?: { tut: boolean; voice?: boolean; variant?: number }; /** (RB30) wait in the lobby for `begin` */ hold?: boolean; rounds: number; prep?: number; start?: number; day?: number; night?: number } } = {}) {
    // (the clock is set BEFORE the match is made: the match reads it to know whether it has rounds)
    const mt = opts.match;
    CLOCK.sudden = CLOCK.end = CLOCK.pre = 0; this.show = mt?.show ? { tut: mt.show.tut, voice: !!mt.show.voice, variant: mt.show.variant ?? 0 } : null;
    CLOCK.rounds = mt ? mt.rounds : 0; CLOCK.prep = mt ? mt.prep ?? showSecs(4) : 0; this.autoShow = !!mt && mt.prep === undefined; CLOCK.start = mt ? mt.start ?? 5 : 0;
    if (mt?.day) CLOCK.day = mt.day; if (mt?.night) CLOCK.night = mt.night;
    this.plan = { rounds: CLOCK.rounds, prep: CLOCK.prep, start: CLOCK.start, stock: opts.stock ?? true };
    if (mt?.hold) CLOCK.start = HOLD; this.order = opts.order ?? null;
    this.sim = new Sim(opts.seed ?? 1, undefined, this.plan.stock);
    this.holdTicks = Math.round((opts.seatHoldS ?? SEAT_HOLD_S) * 60); if (!mt?.hold) this.openShow();
  }

  /** (RB38.1) the round-up is as long as there are bandits to talk about: settled once, at the first dusk, and everybody told */
  private readonly autoShow: boolean; private showSet = false;
  private readonly plan: { rounds: number; prep: number; start: number; stock: boolean };
  /** (RB30) AGAIN: a new match for the same people in the same seats, with nothing of the last one left in it. `hold`: into the lobby, until `begin`. */
  rematch(hold = false, seed = (this.sim.seed * 7 + 13) & 0xffff) {
    CLOCK.sudden = CLOCK.end = CLOCK.pre = 0; this.pre.end(); this.talk = new LobbyTalk(); CLOCK.rounds = this.plan.rounds; CLOCK.prep = this.plan.prep; CLOCK.start = hold ? HOLD : this.plan.start;
    const profile = this.sim.profile;
    WEATHER.force = WEATHER.force; // (RB43.1: a new match, a new history: it has always been like this)
    this.sim = new Sim(seed || 1, undefined, this.plan.stock); this.sim.profile = profile;
    this.crew = null; this.showSet = false;
    this.findSent = this.cartSent = this.forkSent = this.copBeatSent = this.hoistSent = this.staffSent = this.shopSent = this.gearSent = 0; this.spotSent = this.fortSent = this.stashSent = this.raidSent = this.gateSent = this.hotSent = this.troubleSent = 1; this.weatherSent = -1; this.wantedSent = ""; this.newsSent = 1; this.heldSent = "";
    if (this.order) for (const seat of this.seats.values()) seat.slot = (seat.slot + 1) % 4;
    for (const seat of [...this.seats.values()].sort((a, b) => a.slot - b.slot)) {
      this.sim.addPlayer(seat.name, seat.slot); seat.invSent = 0; seat.needFull = true; seat.dropTick = 0;
      if (!seat.link) this.sim.setConnected(seat.slot, false);
    }
    this.all({ t: "rematch" }); if (!hold) this.openShow();
  }
  /** (RB43.3) THE SHOW BEFORE THE MATCH: whether this room has one, and whether it begins with the tutorial (the host may say, up to the moment they press START) */
  show: { tut: boolean; voice: boolean; variant: number } | null = null; /** (RB43.4) what Buck says while they wait */ private talk = new LobbyTalk(); readonly pre = new PreShow(); private preSent = 0;
  private keyOf(slot: number): string { for (const s of this.seats.values()) if (s.slot === slot) return s.token; return ""; }
  private openShow(): boolean {
    if (!this.show || this.pre.on || !CLOCK.rounds) return false; CLOCK.start = HOLD; CLOCK.pre = 1; this.sim.lineUp();
    return this.pre.begin(this.sim.tick, this.show.tut ? tutorialSecs() : 0, this.show.voice, [...this.sim.players.values()].filter((p) => p.connected).map((p) => ({ slot: p.slot, key: this.keyOf(p.slot), bot: !this.keyOf(p.slot) })), this.show.variant);
  }
  /** one step of it: whoever is here is in the line-up, whoever isn't isn't; when the tutorial is over, or they have all skipped it, the line-up is locked and everybody is told the tick of GO */
  private showStep() {
    const pre = this.pre, tick = this.sim.tick; if (!pre.on) { if (this.show && holding()) { const t = this.talk.step(tick, [...this.sim.players.values()].filter((p) => p.connected).map((p) => p.slot)); if (t) this.all({ t: "lob", s: t }); } return; }
    if (!pre.locked) { const here = new Set<number>(); for (const p of this.sim.players.values()) if (p.connected) { here.add(p.slot); if (!pre.state.who.some((w) => w[0] === p.slot)) { const k = this.keyOf(p.slot); pre.join(p.slot, k, !k); } } for (const [s] of pre.state.who) if (!here.has(s)) pre.leave(s); }
    const go = pre.step(tick); if (go) { CLOCK.start = go / 60; this.all({ t: "clock", clock: this.clock() }); } else if (pre.locked && tick >= pre.state.go) { pre.end(); CLOCK.pre = 0; }
    if (pre.rev !== this.preSent) { this.preSent = pre.rev; this.all({ t: "pre", s: pre.state }); }
  }
  /** the lobby is over: a short countdown, everybody at their own fort */
  begin() {
    if (!holding() || this.pre.on) return; if (this.openShow()) { this.all({ t: "clock", clock: this.clock() }); return; }
    CLOCK.start = this.sim.tick / 60 + this.plan.start; this.sim.lineUp();
    this.all({ t: "clock", clock: this.clock() });
  }

  /** A new connection. Nothing happens until it says hello. */
  accept(link: Link) {
    let seat: Seat | null = null;
    link.onMessage = (d) => {
      this.stats.in += wireBytes(d);
      if (typeof d !== "string") {
        if (!seat || seat.link !== link) return;
        const inp = decodeInput(d);
        if (inp) this.sim.pushInput(seat.slot, inp);
        return;
      }
      let m: any;
      try { m = JSON.parse(d); } catch { return; }
      if (!m || typeof m !== "object") return;
      if (m.t === "hello") { if (!seat) seat = this.hello(link, m); else if (seat.link === link) { seat.needFull = true; seat.invSent = 0; this.welcome(link, seat, false); this.roster(); } return; }
      if (m.t === "ping") { this.send(link, { t: "pong", id: Number(m.id) || 0 }); return; }
      if (!seat || seat.link !== link) return;
      if (m.t === "pong") { const r = this.sim.tick - (Number(m.id) || 0); if (r >= 0 && r < 600) { seat.rtt.push(r); if (seat.rtt.length > 3) seat.rtt.shift(); } return; }
      if (m.t === "a") this.sim.action(seat.slot, { seq: m.s, k: m.k, item: m.i, ids:m.ids, confirm:m.confirm===true, yaw: m.y, pitch: m.p, c: m.c, at: m.at, pocket: m.pk === 1, pin: m.pin, t: m.lt } as Action);
      else if (m.t === "pre") this.pre.hear(seat.slot, seat.token, { id: Number(m.id) || 0, seq: Number(m.q) || 0, k: m.k as PreWord });
      else if (m.t === "bye") { this.leave(seat); link.close(); }
    };
    link.onClose = () => {
      if (!seat || seat.link !== link) return;
      seat.link = null;
      seat.dropTick = this.sim.tick;
      this.sim.setConnected(seat.slot, false);
      this.roster();
    };
  }

  private hello(link: Link, m: { name?: unknown; token?: unknown; spares?: unknown }): Seat | null {
    const token = typeof m.token === "string" ? m.token : "";
    let seat = token ? this.seats.get(token) ?? null : null;
    // (RB38.2) or one of the seats this browser's shut windows had: BEFORE a new one is handed out, whether or not there is one free
    if (!seat && Array.isArray(m.spares)) for (const t of m.spares.slice(0, 8)) { const s = typeof t === "string" ? this.seats.get(t) : undefined; if (s) { seat = s; break; } }
    let back = false;
    if (seat) {
      // back in their seat: the same slot, place and cash. An older connection still hanging on is let go.
      const old = seat.link;
      seat.link = link; seat.rtt = []; seat.invSent = 0; seat.needFull = true;
      if (old && old !== link) old.close();
      this.sim.setConnected(seat.slot, true);
      back = true;
    } else {
      const name = String(m.name ?? "").replace(/[^\w '\-]/g, "").trim().slice(0, 16) || "Bandit";
      let p = this.sim.addPlayer(name, this.freeSeat());
      if (!p && this.crew && this.crew.leave() >= 0) p = this.sim.addPlayer(name, this.freeSeat()); // (a real bandit always gets the seat)
      if (!p) { this.send(link, { t: "full" }); this.leaving.push({ link, at: this.sim.tick + 120 }); return null; } // (RB38.1: told, and only THEN hung up on. In the same breath, a slow line lost the word and the page kept knocking)
      seat = { token: newToken(), slot: p.slot, name, link, dropTick: 0, rtt: [], invSent: 0, needFull: true };
      this.seats.set(seat.token, seat);
    }
    this.welcome(link, seat, back);
    this.roster();
    return seat;
  }
  private clock(): number[] { return [CLOCK.day, CLOCK.night, CLOCK.prep, CLOCK.start, CLOCK.rounds, CLOCK.end, CLOCK.pre]; }
  private welcome(link: Link, seat: Seat, back: boolean) {
    const p = this.sim.players.get(seat.slot)!;
    this.send(link, { t: "welcome", ...(SQUARE ? { sq: 1 as const } : {}), slot: seat.slot, token: seat.token, seed: this.sim.seed, tick: this.sim.tick, ackSeq: p.ackSeq, actSeq: p.actSeq, back, clock: this.clock() });
  }

  private leave(seat: Seat) {
    this.seats.delete(seat.token);
    this.sim.removePlayer(seat.slot);
    seat.link = null;
    this.roster();
  }

  private send(link: Link, m: HostMsg | Wire) {
    if (!link.open) return;
    const d = typeof m === "string" || m instanceof ArrayBuffer ? m : JSON.stringify(m);
    this.stats.out += wireBytes(d);
    link.send(d);
  }
  private all(m: HostMsg) {
    const s = JSON.stringify(m);
    for (const seat of this.seats.values()) if (seat.link) this.send(seat.link, s);
  }
  private roster() {
    const players: RosterEntry[] = [...this.sim.players.values()].map((p) => ({ slot: p.slot, name: p.name, connected: p.connected }));
    this.all({ t: "roster", players });
  }

  private troubleSent = 1; private weatherSent = -1;
  /** people there was no room for: their line is closed two seconds after they were told */
  private leaving: { link: Link; at: number }[] = [];
  /** One 60 Hz step of the match. */
  tick() {
    const sim = this.sim;
    if (this.leaving.length) this.leaving = this.leaving.filter((l) => { if (sim.tick < l.at && sim.tick > l.at - 200) return true; l.link.close(); return false; });
    this.seatRivals(); this.crew?.step();
    sim.step(); this.showStep();
    if (this.autoShow && !this.showSet && CLOCK.rounds && sim.phase === "night") { // (at the first dusk: by then everybody who is coming has come; and the first news is still ahead, so no clock that has been read is changed)
      this.showSet = true; CLOCK.prep = showSecs([...sim.players.values()].filter((p) => p.connected).length); this.all({ t: "clock", clock: this.clock() }); }
    if (sim.showRev !== this.newsSent) { this.newsSent = sim.showRev; if (sim.show) this.all({ t: "tnn", b: sim.show }); }
    const ev = sim.drainEvents(); this.crew?.hear(ev);
    if (ev.length) { this.all({ t: "ev", e: ev }); for (const e of ev) this.onEvent(e); }
    for (const seat of [...this.seats.values()]) {
      if (!seat.link && sim.tick - seat.dropTick > this.holdTicks) this.leave(seat);
    }
    // the traffic's brakes: a car that must stop (or may go again) is told at once; every car's clock once a second
    if (sim.cars.news.length) { this.all({ t: "cars", c: sim.cars.tell(sim.cars.news) }); sim.cars.news.length = 0; }
    if (sim.tick % 60 === 30 && MAP === "city") this.all({ t: "cars", c: sim.cars.tell(ALL_CARS) });
    if (sim.tick % 60 === 0) {
      // the fair grab window covers the slowest connected player's one-way trip (plus a little), so a grab pressed at
      // the same moment as the host's always lands inside it
      let worst = 0;
      for (const seat of this.seats.values()) {
        if (!seat.link) continue;
        this.send(seat.link, { t: "ping", id: sim.tick });
        for (const r of seat.rtt) if (r > worst) worst = r;
      }
      sim.grabWindow = Math.max(GRAB_WINDOW, Math.min(GRAB_WINDOW_MAX, Math.ceil(worst / 2) + 5));
    }
    if (sim.tick % SNAP_EVERY === 0) {
      // (RB39.3) or somebody has just sat down, or come back: they are told all of it now. It used to wait for the next whole second, and the shelves for five: a bandit came back to four bare forts, and to walls that weren't there yet
      let late = false; for (const seat of this.seats.values()) if (seat.link && seat.needFull) late = true;
      const everything = late || sim.tick % 60 === 0; if (everything && (this.pre.on || late)) this.all({ t: "pre", s: this.pre.state });
      // shop staff: only the ones on the move (the rest are at posts every player already knows)
      const r2 = (v: number) => Math.round(v * 100) / 100;
      const on = sim.staff.list.filter((st) => st.moved > this.staffSent || (everything && st.mode !== 0));
      if (on.length) this.all({ t: "staff", s: on.map((st) => st.mode === 5 ? [st.id, r2(st.x), r2(st.z), r2(st.yaw), 5, st.prize, Math.ceil(st.t * 10)] /* (RB43.1: what he is stood over, and for how much longer) */ : [st.id, r2(st.x), r2(st.z), r2(st.yaw), st.mode]) });
      { const w = [0, 1, 2, 3].map((s) => { const p = sim.players.get(s); return p && p.jailT <= 0 ? starsOf(p.heat) : 0; }), key = w.join("");
        if (key !== this.wantedSent || (everything && key !== "0000")) { this.wantedSent = key; this.all({ t: "wanted", w }); } }
      if (sim.gearRev !== this.gearSent || everything) { this.gearSent = sim.gearRev; this.all({ t: "gears", g: [0, 1, 2, 3].map((s) => sim.players.get(s)?.gear ?? 0) }); }
      if (sim.shopRev !== this.shopSent || everything) { this.shopSent = sim.shopRev; this.all({ t: "shop", stock: sim.stock }); }
      if (sim.spotRev !== this.spotSent || (everything && sim.spotRev > 1)) { this.spotSent = sim.spotRev; this.all({ t: "dark", s: sim.dark.map((d, i) => (d ? i : -1)).filter((i) => i >= 0) }); }
      { const h = sim.heldNow(), key = JSON.stringify(h); if (key !== this.heldSent || late || (sim.tick % 300 === 0 && MAP === "city")) { this.heldSent = key; this.all({ t: "held", ...h }); } }
      if (sim.fortRev !== this.fortSent || (everything && sim.fortRev > 1)) { this.fortSent = sim.fortRev; this.all({ t: "forts", lv: sim.fortLv, sn: sim.snares, broken: [...sim.smashed] }); }
      if (sim.gateRev !== this.gateSent || (everything && sim.gateRev > 1)) { this.gateSent = sim.gateRev; const ps = [...sim.players.values()]; this.all({ t: "gates", p: ps.filter((p) => p.pass).map((p) => [p.slot, p.pass!.fort, p.pass!.until]), w: ps.filter((p) => p.lockOn).map((p) => [p.slot, p.lockOn!.fort]) }); }
      if (sim.finds.length && (sim.findRev !== this.findSent || (everything && sim.findRev > 1))) { this.findSent = sim.findRev; this.all({ t: "finds", b: sim.findBits }); }
      if (sim.raidRev !== this.raidSent || (everything && sim.raidRev > 1)) { this.raidSent = sim.raidRev; this.all({ t: "raids", n: sim.raided, l: [...sim.players.values()].filter((p) => p.lift).map((p) => [p.slot, p.lift!.from, p.lift!.kind, p.lift!.rec]) }); }
      if ((sim.trouble || WEATHER.on || WEATHER.force >= 0) && ((sim.trouble?.rev ?? 1) !== this.troubleSent || late || this.weatherSent !== WEATHER.rev || sim.tick % 300 === 0)) { this.troubleSent = sim.trouble?.rev ?? 1; this.weatherSent = WEATHER.rev; this.all({ t: "trouble", l: (sim.trouble?.on ?? []).map(sending), w: WEATHER.on || WEATHER.force >= 0 ? WEATHER.force : -2, s: sim.seed, f: WEATHER.log }); }
      if (sim.hotRev !== this.hotSent || (everything && sim.hotRev > 1)) { this.hotSent = sim.hotRev; this.all({ t: "hot", h: { ...sim.hot, x: r2(sim.hot.x), z: r2(sim.hot.z) } }); }
      if (sim.stashRev !== this.stashSent || ((late || sim.tick % 300 === 0) && sim.stashRev > 1)) { this.stashSent = sim.stashRev; this.all({ t: "stash", k: [0, 1, 2, 3].map((s) => { const b = sim.players.get(s)?.bank; return b ? onShow(b) : []; }) }); }
      if (sim.hoists.length && (sim.hoistRev !== this.hoistSent || everything)) { this.hoistSent = sim.hoistRev; this.all({ t: "hoists", c: sim.hoists.map((h, k) => [k, h.up ? 1 : 0, h.at]) }); }
      { const f = sim.fork; // (RB22.6) the forklift: when it changes, and each second once it has ever stopped (for whoever joined late)
        if (f.rev !== this.forkSent || (everything && (f.mode !== 0 || f.lag > 0))) { this.forkSent = f.rev; this.all({ t: "fork", f: [f.mode, f.lag, r2(f.x), r2(f.z), r2(f.yaw)] }); } }
      // the shopping trolleys: when one changes hands, load or state, while one is moving, and all of them each second
      { const ts = sim.trolleys.filter((t) => t.state !== 0 && (everything || sim.cartRev !== this.cartSent || t.moved > this.staffSent));
        if (ts.length || sim.cartRev !== this.cartSent) { this.cartSent = sim.cartRev; this.all({ t: "trolleys", c: ts.map((t) => [t.id, t.state, r2(t.x), r2(t.z), r2(t.yaw), t.pusher, r2(t.y), ...t.load]) }); } }
      // (RB22.7: measured, the eight cops walking their beats were 4.6 of the 12.7 kB/s every player is sent, twenty
      //  times a second for a stroll. A cop ON HIS BEAT is now sent four times a second and glided between; one who
      //  is after somebody, or doing anything else, is sent every time as before.)
      const beat = sim.tick % (SNAP_EVERY * COP_BEAT_EVERY) === 0;
      if (everything && sim.sudden) this.all({ t: "sudden", secs: CLOCK.sudden, tied: sim.sudden.tied });
      if (everything && sim.over) this.all({ t: "over", ...sim.over, end: CLOCK.end || undefined });
      const cops = sim.cops.list.filter((c) => everything || (c.mode === 0 ? beat && c.moved > this.copBeatSent : c.moved > this.staffSent));
      if (beat) this.copBeatSent = sim.tick;
      if (cops.length) this.all({ t: "cops", c: cops.map((c) => [c.id, r2(c.x), r2(c.z), r2(c.yaw), c.mode, c.riot ? 1 : 0, c.target]) });
      // the police cars: on patrol a car's place comes from the clock (told once); off its beat, where it is
      { const pc = sim.squad.cars.filter((c) => everything || c.moved > this.staffSent);
        if (pc.length) this.all({ t: "pcars", c: pc.map((c) => [c.id, c.mode, r2(c.x), r2(c.z), r2(c.yaw), r2(c.off), r2(c.v), r2(c.side), sim.tick]) }); }
      this.staffSent = sim.tick;
      for (const seat of this.seats.values()) {
        if (!seat.link) continue;
        this.send(seat.link, encodeSnapshot(sim, seat.slot, everything || seat.needFull));
        if (seat.needFull) this.send(seat.link, { t: "crowd", s: sim.crowd.save() });
        if (seat.needFull && sim.show && sim.phase === "prep") this.send(seat.link, { t: "tnn", b: sim.show }); // (back in the middle of it)
        seat.needFull = false;
        const p = sim.players.get(seat.slot);
        if (p && p.invRev !== seat.invSent) { // your pockets, stash, materials and cash: only when they change
          seat.invSent = p.invRev;
          this.send(seat.link, { t: "inv", hits: p.hits, recoverAt: p.hits ? sim.tick + Math.ceil(p.hitT * 60) : 0, held: p.held, pockets: p.pockets.map((id) => sim.item(id)!.kind), bank: p.bank, mats: p.mats, cash: p.cash, heat: p.heat, jail: Math.ceil(p.jailT / 60), gear: p.gear, own: p.owned, push: p.pushing, bankAt: p.bankAt, ...((n) => (n ? { pn: n } : {}))(p.pockets.reduce((n, id, i) => n | (sim.item(id)!.night ? 1 << i : 0), 0)), ...(p.picks ? { picks: p.picks } : {}), ...(p.pickAt > sim.tick ? { pickAt: p.pickAt } : {}), ...(p.banking.length ? { bq: p.banking } : {}), ...(p.lying ? { lying: p.lying } : {}), ...(p.jailT > 0 && p.nicked ? { nick: p.nicked } : {}), ...((b) => (b.length ? { bk: b } : {}))(sim.staff.knownThings(p.slot, sim.items, p.heat)), ...(p.lift ? { lift: { kind: p.lift.kind, at: p.lift.at, from: p.lift.from } } : {}) });
        }
      }
    }
  }

  close() {
    for (const seat of this.seats.values()) seat.link?.close();
    this.seats.clear();
  }
}
