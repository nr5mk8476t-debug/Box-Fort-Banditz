import { inPlot } from "../sim/forts.js";
import { hauled } from "../sim/haul.js";
// A player's side of a match (RB1): predicts your own movement the instant you press a key, replays what the host
// hasn't confirmed yet on top of each answer ("reconciliation"), and shows everyone else a moment in the past, smoothly.
// No DOM here: the browser feeds it inputs and asks it what to draw; the headless tests do the same.
import { penIn, starOf, type Broadcast } from "../sim/broadcast.js";
import { NO_HOT, type HotNews } from "../sim/hot.js";
import { TROUBLES, isOn, lorrySolids, received, type Trouble, type TroubleId } from "../sim/trouble.js";
import { hearWeather, skyAt, type Sky } from "../sim/wet.js";
import { wetHere } from "../sim/wethere.js";
import { SQUARE } from "../sim/square.js";
import { makeMoveState, cloneMoveState, sanitizeInput, type MoveInput, type MoveState } from "../../../shared/src/movement.js";
import type { ArenaLayout } from "../../../shared/src/arena.js";
import { decodeSnapshot, encodeInput, decodeInput, quantizeInput, FLAG, type Snapshot, type SnapItem, type SnapPlayer } from "./codec.js";
import { wireBytes, type Link } from "./transport.js";
import { lockedTo } from "../sim/gates.js";
import { STUCK, stuckAt } from "../sim/snares.js";
import { unpackBits } from "../sim/finds.js"; import { ownerAt } from "../sim/evidence.js";
import { PUSHING, DRIVING, LADEN, FORK_ID, forkSolids } from "../sim/gear.js";
import { CLOCK, frozenAt, timeOfDay } from "../sim/clock.js";
import { NO_SHOW, fresher, type PreState, type PreWord } from "../sim/preshow.js"; import type { Talk } from "../sim/lobby.js";
import type { Over } from "../sim/sim.js";
import { ItemState, itemRadius, itemBounce, throwStart, type ActionKind, type Rec, type SimEvent } from "../sim/sim.js";
import { stepItem, type ItemBody } from "../../../shared/src/itemPhysics.js";
import { PUNCH, THROW } from "../sim/tune.js";
import { isBig, type Material  } from "../sim/loot.js";
import { stepPlayer, type StepEvent } from "../sim/rules.js";
import type { HostMsg, RosterEntry } from "./host.js";
import { CARS, Traffic } from "../sim/cars.js"; import { policeSolids } from "../sim/squad.js";
import { MAP, PLACED, YARD, removeProp, setFortLevel } from "../sim/scene.js";
import { spotsIn } from "../sim/shops6.js";
import { HOIST, hoistsIn, hoistY, hoistSettled, type HoistState } from "../sim/shops5.js";


const TICK_MS = 1000 / 60;
/** everyone else is drawn this far in the past, between two answers from the host */
export const INTERP_MS = 100;

export type RawInput = Omit<MoveInput, "seq">;
export interface ViewPlayer extends SnapPlayer { name: string; me: boolean }
export interface ViewItem extends SnapItem { mine: boolean; pending: boolean }
export interface Inventory { /** (RB39.5) in the cell: what they took off you when you were nicked (what they were, and your gear) */ nick?: { kinds: number[]; gear: number; why: string }; /** (RB39.5) the things out in the world you have already been reported for */ booked?: number[]; /** (RB37) which pockets hold something taken at night (bits) */ nights: number; /** (RB37) lockpicks; the tick you may try a gate again; what is on its way into your stash: [item, kind, the tick it goes in] */ picks: number; pickAt: number; banking: [number, number, number][]; /** (RB37) every piece of gear that is yours, on or off */ owned: number; /** (RB33.1) loose things banking on your plot, whether or not you are there */ lying?: number; hits?: number; recoverAt?: number; /** the trolley whose handle you have (0 = none) */ push: number; /** (RB23.0) the tick your loot started going into your fort (0: it isn't) */ bankAt?: number; /** (RB32) what you are lifting from a rival's fort, and since when */ lift?: { kind: number; at: number; from: number }; held: number; pockets: number[]; bank: Rec[]; mats: Record<Material, number>; cash: number; heat: number; /** seconds left in the cell when the host last said, and the match tick then */ jail: number; jailAt: number; /** what you've bought (sim/gear.ts bits) */ gear: number }
/** a member of shop staff away from their post: where the host last said they were, and where they were before that */
export interface StaffView { x: number; z: number; yaw: number; mode: number; px: number; pz: number; at: number; /** (RB43.1) the thing he is standing over, and for how many seconds more (at `at`) */ prize?: number; left?: number; /** how long to glide from (px, pz) to (x, z), ms: the time since the last word of them (50 if left out) */ dur?: number }

export class ClientSession {
  /** (RB27.1) the host is on the other map (Central Square, or the city without it): this page must load that one */
  wrongMap = false;
  status: "hello" | "live" | "full" | "closed" = "hello";
  slot = -1;
  token = "";
  /** true when the welcome said we got our old seat back */
  back = false;
  me: MoveState = makeMoveState(0, 0);
  /** the leftover of the last correction, fading out (add it to `me` when drawing) */
  err = { x: 0, y: 0, z: 0 };
  /** where your player was one step ago (the camera is blended from here to `me`) */
  prev = { x: 0, y: 0, z: 0 };
  roster: RosterEntry[] = [];
  events: SimEvent[] = [];
  /** what you carry and own (sent by the host when it changes) */
  inv: Inventory = { held: 0, pockets: [], bank: [], mats: { wood: 0, metal: 0, electronics: 0, rubber: 0, luxury: 0, fabric: 0 }, cash: 0, heat: 0, jail: 0, jailAt: 0, nights: 0, picks: 0, pickAt: 0, banking: [], gear: 0, owned: 0, push: 0 };
  /** the BUY stall's stock today, by GEAR's order */
  stock: number[] = [];
  /** what gear every player wears, by slot */
  gears: number[] = [0, 0, 0, 0];
  /** (RB23.1) each fort's level, as the host has it: this machine's own walls follow (so what you predict is what the host decides) */
  readonly smashed = new Set<number>();
  forts: number[] = YARD.forts.map(() => 1);
  /** (RB33) the home security fitted at each fort */
  snares: number[] = YARD.forts.map(() => 0);
  /** on a rival's tape? (the host works it out the same way) */
  /** (RB37) who may go into whose fort, and until when; who is working on whose gate */
  passes: { p: number; fort: number; until: number }[] = []; atGates: { p: number; fort: number }[] = [];
  /** are the forts private? (the host's own rule: Sim.locksOn) */
  get locksOn(): boolean { return SQUARE && MAP === "city" && CLOCK.rounds > 0 && !this.over && !CLOCK.sudden; }
  /** may you go into that fort, and take things there, now? */
  letIn(fort: number): boolean { const t = this.latest?.tick ?? 0; return fort === this.slot || !this.locksOn || this.passes.some((p) => p.p === this.slot && p.fort === fort && t < p.until); }
  private get locks(): number { if (!this.locksOn) return 0; const t = this.latest?.tick ?? 0, mine = this.passes.find((p) => p.p === this.slot && t < p.until); return lockedTo(this.slot, mine ? mine.fort : -1); }
  private stuck(s: { x: number; y: number; z: number }): number { return MAP === "city" && this.snares.some((m) => m) && timeOfDay(this.latest?.tick ?? 0).phase !== "prep" && stuckAt(YARD.forts, this.forts, this.snares, this.slot, s.x, s.y, s.z) ? STUCK : 0; }
  /** (RB23.2) everyone's stash, by kind (the host's word), and a count that goes up when it changes */
  stash: number[][] = [[], [], [], []]; stashRev = 0;
  /** (RB33.1) tonight, as the host has it: how many things have gone from each fort, and everybody who has their hands on something right now. (State, not a story pieced together from events: two thieves, a dropped line or a late joiner can't confuse it.) */
  /** (RB35) the wanted thing, as the news has it */
  hot: HotNews = { ...NO_HOT };
  /** (RB42) what is going on in the city, as the host last said; and the seed the weather goes by */
  troubles: Trouble[] = []; skySeed = 0;
  /** (RB43) is one of the shop's people standing over this big thing? (They are drawn there, pleased with themselves; the host won't let you have it till they are hit) */
  guarded(it: { id: number }): boolean { for (const q of this.staff.values()) if (q.mode === 5 && q.prize === it.id) return true; return false; } // (RB43.1: the host says which. It used to be anything big near somebody looking pleased)
  trouble(id: TroubleId): Trouble | undefined { return isOn(this.troubles, id, this.latest?.tick ?? 0); }
  sky(): Sky { return skyAt(this.skySeed, this.latest?.tick ?? 0); }
  raided: number[] = [0, 0, 0, 0]; lifts: { by: number; from: number; kind: number; rec: number }[] = [];
  /** the shopping trolleys, as last heard (and where each was before that, to glide from) */
  trolleys = new Map<number, { id: number; state: number; x: number; y: number; z: number; yaw: number; pusher: number; load: number[]; px: number; pz: number; pyaw: number; at: number }>();
  /** the trolleys in your way (every one but yours), kept up to date as the host reports them */
  private solids: { x: number; z: number; r?: number }[] = [];
  private resolid() {
    this.solids = []; for (const t of this.troubles) if (TROUBLES[t.def]?.category === "goods" && TROUBLES[t.def].id !== "mustgo") this.solids.push(...lorrySolids(t));
    for (const t of this.trolleys.values()) if (t.state !== 0 && t.id !== this.inv.push) { if (t.id === FORK_ID) forkSolids(t, this.solids); else this.solids.push(t); }
    for (const c of this.pcars.values()) if (c.mode === 2 || c.mode === 4) policeSolids(c, this.solids); // (RB43)
    // (RB19) a car let down off its hoist is in your way too, exactly when the host says it is
    const tick = this.latest?.tick ?? 0;
    this.hoistMoving = false;
    this.hoistAt.forEach((h, k) => { const st = this.hoists[k]; if (!hoistSettled(st, tick)) this.hoistMoving = true; if (hoistY(st, tick) < HOIST.low) this.solids.push(...h.discs); });
  }
  /** (RB19) the car hoists: where each stands, and which way each was last sent (the host's word) */
  readonly hoistAt = hoistsIn(PLACED);
  /** (RB38) the bins that have been searched this round (the map's list, `YARD.finds`) */
  findRev = 0; finds: boolean[] = (YARD.finds ?? []).map(() => false);
  hoists: HoistState[] = this.hoistAt.map((h) => ({ up: h.up0, at: -1e6 }));
  private hoistMoving = false;
  /** (RB20) the things you can use (instruments, the amp, the lights), and the shops whose lights are off */
  readonly spotAt = spotsIn(PLACED);
  readonly dark: boolean[] = PLACED.map(() => false);
  /** (RB39.5) whose things are, as the host has it; and what the police have in the back (small, gear, big), what is next out of the hatch, and the name on each bag of gear */
  owners = ""; inBack: [number, number, number] = [0, 0, 0]; backNext = 0; bagTags = new Map<number, { by: number; gear: number }>();
  /** (RB41) what is waiting behind the hatch: [its number in the book, what it is (-1: a bag of gear), taken at night, the gear] */
  backList: [number, number, number, number][] = [];
  /** the shop (or the police) this thing belongs to, by its place in `PLACED`; -1: nobody's */
  shopOf(id: number): number { return this.owners ? ownerAt(this.owners, id) : -1; }
  /** what the movement code is told: your gear, and whether your hands are on a trolley */
  private get gearNow(): number {
    if (!this.inv.push) return this.inv.gear;
    if (this.inv.push !== FORK_ID) return this.inv.gear | PUSHING;
    // (RB22.6) in the forklift's seat; slower with a big thing on the forks
    const load = this.trolleys.get(FORK_ID)?.load ?? [];
    return this.inv.gear | DRIVING | (load.some((id) => { const it = this.table.get(id)?.cur; return !!it && isBig(it.kind); }) ? LADEN : 0);
  }
  /** (RB43.3) the show before the match, as the host last said; and a word of yours about it (the same word twice is nothing: each has its own number) */
  /** (RB43.4) the last thing Buck said in the lobby */ lob: Talk | null = null; pre: PreState = { ...NO_SHOW }; private preSeq = 0;
  say(k: PreWord) { this.sendRaw(JSON.stringify({ t: "pre", id: this.pre.id, q: ++this.preSeq, k })); }
  /** (RB23.0) how the match ended, once it has */
  over: Over | null = null;
  /** (RB38.1) the round-up between rounds, as the host wrote it (the last one that was on) */
  tnn: Broadcast | null = null;
  /** (RB23.0.2) sudden death: who is level (null: it isn't on) */
  sudden: number[] | null = null;
  /** (RB22.6) RIVET's forklift, as last heard: 0 at work (where the yard's loop says, `lag` ticks behind the clock), 1 stopped, 2 driven off */
  fork = { mode: 0, lag: 0, x: 0, z: 0, yaw: 0 };
  /** the police, by id (as the staff: where the host last said, and before that) */
  readonly cops = new Map<number, StaffView & { riot?: boolean; target?: number }>();
  /** the traffic's brakes, as the host last said (main.ts steps it on with the match's clock) */
  readonly traffic = new Traffic();
  /** the police cars: mode 0 = on its beat (its place comes from the clock and `off`), else where the host last said */
  readonly pcars = new Map<number, { id: number; mode: number; x: number; z: number; yaw: number; off: number; px: number; pz: number; at: number; v: number; side: number; tick: number }>();
  /** everyone's wanted stars, by slot */
  wanted: number[] = [0, 0, 0, 0];
  /** shop staff who aren't at their posts, by id */
  readonly staff = new Map<number, StaffView>();
  /** every item as last heard: the state before and the newest, with the host tick of each */
  private table = new Map<number, { prev: SnapItem & { tick: number }; cur: SnapItem & { tick: number } }>();
  readonly stats = { in: 0, out: 0, snaps: 0, corrections: 0, maxCorrection: 0, rttMs: 0 };
  onStatus: (s: ClientSession["status"]) => void = () => {};
  /** (RB30) the host has started another match: whoever owns this session makes a new one on the same link */
  onRematch: () => void = () => {};

  private seq = 0;
  private actSeq = 0;
  private pending: MoveInput[] = [];
  private snaps: (Snapshot & { at: number })[] = [];
  private off: number | null = null;
  private grab: { item: number; seq: number; at: number } | null = null;
  private pings = new Map<number, number>();
  private pingId = 0;
  private fresh = true;
  /**
   * YOUR OWN THROW, shown at once: the thing you just threw is flown here with the same physics the host uses, so it
   * leaves your hand the instant you let go instead of a round trip later. `id` is the host's item (0 until we know
   * which pocketed thing it was). When it lands, is caught or hits someone, the host's answer takes over (`fade`
   * slides the last few centimetres).
   */
  private ghost: { id: number; kind: number; b: ItemBody; px: number; py: number; pz: number; age: number } | null = null;
  private fade: { id: number; x: number; y: number; z: number; at: number } | null = null;
  private blendK = 1;
  /** seconds until you can punch / throw again (mirrors the host's, so a refused click isn't animated) */
  private punchReadyTick = Infinity;
  private throwReadyTick = Infinity;
  punchCd = 0;
  throwCd = 0;
  /** what your last own step did (a dive, a flop, a wall bonk, a slip): for sounds and the camera */
  lastStep: StepEvent = "";

  constructor(private link: Link, private arena: ArenaLayout, opts: { name: string; token?: string; /** (RB38.2) and those of this browser's windows that have been shut */ spares?: string[] }, private now: () => number = () => performance.now()) {
    link.onMessage = (d) => {
      this.stats.in += wireBytes(d);
      if (typeof d === "string") this.onText(d); else this.onSnap(d);
    };
    link.onClose = () => { if (this.status !== "full") this.setStatus("closed"); };
    this.sendRaw(JSON.stringify({ t: "hello", name: opts.name, token: opts.token || undefined, spares: opts.spares?.length ? opts.spares : undefined }));
  }

  private setStatus(s: ClientSession["status"]) { if (this.status !== s) { this.status = s; this.onStatus(s); } }
  private sendRaw(d: string | ArrayBuffer) { if (!this.link.open) return; this.stats.out += wireBytes(d); this.link.send(d); }

  private onText(text: string) {
    let m: HostMsg;
    try { m = JSON.parse(text); } catch { return; }
    if (m.t === "welcome") {
      this.wrongMap = !!m.sq !== SQUARE;
      this.slot = m.slot; this.token = m.token; this.back = m.back;
      CLOCK.sudden = CLOCK.end = 0;
      if (m.clock) { [CLOCK.day, CLOCK.night, CLOCK.prep, CLOCK.start, CLOCK.rounds] = m.clock; CLOCK.end = m.clock[5] ?? 0; CLOCK.pre = m.clock[6] ?? 0; } // (RB23.0: this match's clock, as its host set it)
      this.seq = m.ackSeq; this.actSeq = m.actSeq; this.pending = []; this.fresh = true; this.grab = null; this.table.clear();
      this.setStatus("live");
    } else if (m.t === "rematch") this.onRematch();
    else if (m.t === "clock") { [CLOCK.day, CLOCK.night, CLOCK.prep, CLOCK.start, CLOCK.rounds] = m.clock; CLOCK.end = m.clock[5] ?? 0; CLOCK.pre = m.clock[6] ?? 0; }
    else if (m.t === "pre") { if (fresher(this.pre, m.s)) this.pre = m.s; }
    else if (m.t === "lob") this.lob = m.s;
    else if (m.t === "full") this.setStatus("full");
    else if (m.t === "roster") this.roster = m.players;
    else if (m.t === "inv") this.inv = { lying: m.lying ?? 0, hits: m.hits, recoverAt: m.recoverAt, held: m.held, pockets: m.pockets, bank: m.bank, mats: m.mats, cash: m.cash, heat: m.heat ?? 0, jail: m.jail ?? 0, jailAt: this.latest?.tick ?? 0, gear: m.gear ?? 0, owned: m.own ?? 0, nights: m.pn ?? 0, picks: m.picks ?? 0, pickAt: m.pickAt ?? 0, banking: m.bq ?? [], push: m.push ?? 0, bankAt: m.bankAt ?? 0, lift: m.lift, nick: m.nick, booked: m.bk ?? [] }, this.resolid();
    else if (m.t === "over") { if (m.end) CLOCK.end = m.end; const { t: _t, end: _e, ...o } = m; this.over = o; }
    else if (m.t === "tnn") this.tnn = m.b;
    else if (m.t === "sudden") { CLOCK.sudden = m.secs; this.sudden = m.tied; }
    else if (m.t === "shop") this.stock = m.stock;
    else if (m.t === "gears") this.gears = m.g;
    else if (m.t === "trouble") { this.troubles = m.l.map(received); this.skySeed = m.s; hearWeather(m.w !== -2, m.f ?? [[-1e9, Math.max(-1, m.w)]]); this.resolid(); } else if (m.t === "hot") this.hot = m.h; else if (m.t === "gates") { this.passes = m.p.map(([p, fort, until]) => ({ p, fort, until })); this.atGates = m.w.map(([p, fort]) => ({ p, fort })); } else if (m.t === "raids") { this.raided = m.n; this.lifts = (m.l as number[][]).map(([by, from, kind, rec]) => ({ by, from, kind, rec })); }
    else if (m.t === "stash") { this.stash = m.k; this.stashRev++; }
    else if (m.t === "forts") {
      this.snares = m.sn ?? this.snares;
      for (const id of m.broken ?? []) if (!this.smashed.has(id)) {
        this.smashed.add(id); removeProp(this.arena,id);
      }
       (m.lv as number[]).forEach((lv, slot) => { if (this.forts[slot] !== lv) { this.forts[slot] = lv; setFortLevel(this.arena, slot, lv); } }); }
    else if (m.t === "finds") this.findRev++, this.finds = unpackBits(m.b as string, YARD.finds?.length ?? 0);
    else if (m.t === "held") { this.owners = m.o; this.inBack = m.b; this.backNext = m.k; this.backList = (m.l as typeof this.backList) ?? []; this.bagTags = new Map((m.g as [number, number, number][]).map(([id, by, gear]) => [id, { by, gear }])); }
    else if (m.t === "dark") { this.dark.fill(false); for (const i of m.s as number[]) this.dark[i] = true; }
    else if (m.t === "hoists") { for (const [k, up, at] of m.c as number[][]) if (this.hoists[k]) this.hoists[k] = { up: !!up, at }; this.resolid(); }
    else if (m.t === "fork") { const [mode, lag, x, z, yaw] = m.f; this.fork = { mode, lag, x, z, yaw }; if (mode === 0) this.trolleys.delete(FORK_ID); }
    else if (m.t === "trolleys") for (const c of m.c as number[][]) {
      const old = this.trolleys.get(c[0]), at = this.now();
      this.trolleys.set(c[0], { id: c[0], state: c[1], x: c[2], z: c[3], yaw: c[4], pusher: c[5], y: c[6], load: c.slice(7), px: old ? old.x : c[2], pz: old ? old.z : c[3], pyaw: old ? old.yaw : c[4], at });
      this.resolid();
    }
    else if (m.t === "wanted") this.wanted = m.w;
    else if (m.t === "cops") { for (const [id, x, z, yaw, mode, riot, target] of m.c) { const old = this.cops.get(id), at = this.now(); this.cops.set(id, { x, z, yaw, mode, riot: riot === 1, target: target ?? -1, px: old && old.mode !== 8 ? old.x : x, pz: old && old.mode !== 8 ? old.z : z, at, dur: old ? Math.max(50, Math.min(300, at - old.at)) : 50 }); } }
    else if (m.t === "cars") this.traffic.hear(m.c as number[][]);
    else if (m.t === "pcars") { for (const [id, mode, x, z, yaw, off, v = CARS.speed, side = 0, tick = 0] of m.c as number[][]) { const old = this.pcars.get(id); this.pcars.set(id, { id, mode, x, z, yaw, off, px: old ? old.x : x, pz: old ? old.z : z, at: this.now(), v, side, tick }); if (old ? old.mode !== mode : mode === 2 || mode === 4) this.resolid(); } }
    else if (m.t === "staff") {
      for (const [id, x, z, yaw, mode, prize = 0, left = 0] of m.s) {
        const old = this.staff.get(id);
        if (mode === 0) this.staff.delete(id);
        else this.staff.set(id, { x, z, yaw, mode, px: old ? old.x : x, pz: old ? old.z : z, at: this.now(), prize, left: left / 10 });
      }
    }
    else if (m.t === "crowd") this.events.push({ t: "crowdset", s: m.s } as never); // (in its place among the events: what came before is in it, what comes after isn't)
    else if (m.t === "ev") {
      this.events.push(...m.e);
      for (const e of m.e) if (e.t === "over") { const { t: _t, ...o } = e; this.over = o; if (e.how === "rich") CLOCK.end = e.secs + CLOCK.start; }
      for (const e of m.e) if (e.t === "punch" && e.by === this.slot && e.ko) {
        this.punchCd = PUNCH.afterKo;
        this.punchReadyTick = (this.latest?.tick ?? 0) + Math.ceil(PUNCH.afterKo * 60) + 3;
      }
      // the host says our throw hit someone or was caught: its version of events takes over from ours
      for (const e of m.e) if (this.ghost && this.ghost.id && (e.t === "hit" || e.t === "grab") && e.item === this.ghost.id) this.endGhost();
    }
    else if (m.t === "ping") this.sendRaw(JSON.stringify({ t: "pong", id: m.id }));
    else if (m.t === "pong") {
      const t0 = this.pings.get(m.id);
      if (t0 !== undefined) { this.pings.delete(m.id); this.stats.rttMs = this.now() - t0; }
    }
  }

  private onSnap(ab: ArrayBuffer) {
    const s = decodeSnapshot(ab);
    if (!s) return;
    const at = this.now();
    this.stats.snaps++;
    // When rendering stalls, predicted input ticks can fall behind the host.
    // Expire stale cooldowns against game time, never wall time while paused.
    if (s.tick >= this.punchReadyTick) this.punchCd = 0;
    if (s.tick >= this.throwReadyTick) this.throwCd = 0;
    // the host's clock as seen from here: the earliest arrival wins, so late (jittered) answers don't speed things up
    const off = at - s.tick * TICK_MS;
    this.off = this.off === null ? off : Math.min(off, this.off + 0.02);
    for (const it of s.items) {
      const e = this.table.get(it.id), cur = { ...it, tick: s.tick };
      if (e) { e.prev = e.cur; e.cur = cur; } else this.table.set(it.id, { prev: cur, cur });
      // a pocketed thing we threw: now we know which one it was
      const g = this.ghost;
      if (g && !g.id && e && it.kind === g.kind && it.state === ItemState.World && e.prev.state === ItemState.Pocket && e.prev.owner === this.slot) g.id = it.id;
    }
    this.snaps.push(Object.assign(s, { at }));
    if (this.snaps.length > 40) this.snaps.shift();
    if (s.own && this.status === "live") this.reconcile(s.own, s.ackSeq);
    const g = this.grab;
    if (g && s.ackAct >= g.seq) {
      const mine = s.players.find((p) => p.slot === this.slot);
      if (!mine || !(mine.flags & FLAG.claiming)) this.grab = null; // settled: the snapshot says who holds it
    }
  }

  /** Start again from the host's answer, then redo every input it hasn't seen yet. */
  private reconcile(own: MoveState, ackSeq: number) {
    const bx = this.me.x, by = this.me.y, bz = this.me.z;
    let i = 0;
    while (i < this.pending.length && this.pending[i].seq <= ackSeq) i++;
    if (i) this.pending.splice(0, i);
    const s = cloneMoveState(own);
    { const star = this.starring(); for (const inp of this.pending) { stepPlayer(s, inp, this.arena, this.gearNow | this.locks | this.stuck(s) | wetHere(this.skySeed, this.latest?.tick ?? 0, s), this.solids); if (star) penIn(YARD.forts[this.slot], s); } }
    this.me = s;
    const dx = bx - s.x, dy = by - s.y, dz = bz - s.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (this.fresh) { this.fresh = false; this.err.x = this.err.y = this.err.z = 0; this.prev.x = s.x; this.prev.y = s.y; this.prev.z = s.z; return; } // first answer: that's simply where we are
    // (the step before moves with the answer, so the blend between the two steps doesn't jump)
    this.prev.x -= dx; this.prev.y -= dy; this.prev.z -= dz;
    if (d > 1e-6) {
      this.stats.corrections++;
      if (d > this.stats.maxCorrection) this.stats.maxCorrection = d;
      if (d < 3) { this.err.x += dx; this.err.y += dy; this.err.z += dz; } // small: slide to it. Big (a respawn): just be there
      else { this.err.x = this.err.y = this.err.z = 0; this.prev.x = s.x; this.prev.y = s.y; this.prev.z = s.z; }
    }
  }

  /**
   * Where to DRAW your own player this frame. The rules step 60 times a second; a screen may draw 144. So the camera
   * is blended between the last two steps (`k` = how far the frame is into the next step, 0..1), as the original game
   * does: without it the view moves in 60 Hz jumps on a faster screen. `dt` fades any correction left over.
   */
  renderPos(k: number, dt: number, out: { x: number; y: number; z: number }) {
    const f = Math.exp(-dt * 14);
    this.err.x *= f; this.err.y *= f; this.err.z *= f;
    out.x = this.prev.x + (this.me.x - this.prev.x) * k + this.err.x;
    out.y = this.prev.y + (this.me.y - this.prev.y) * k + this.err.y;
    out.z = this.prev.z + (this.me.z - this.prev.z) * k + this.err.z;
    this.blendK = k;
    return out;
  }

  /** (RB43) it is your turn on the television: you may run about in your own plot (the host decides; this only agrees with it) */
  starring(): boolean { const t = this.latest?.tick ?? 0; return SQUARE && !!this.tnn && !this.over && timeOfDay(t).phase === "prep" && starOf(this.tnn, t) === this.slot && inPlot(YARD.forts[this.slot], this.me.x, this.me.z, 0.3); }
  /** One 60 Hz step of your own player: predict it now, tell the host. */
  input(raw: RawInput) {
    if (this.status !== "live") return;
    // (RB23.0) the countdown before the first morning, and after the match ends: nobody moves (the host says the same)
    if ((frozenAt(this.latest?.tick ?? 0) && !this.starring()) || this.over) raw = { ...raw, mx: 0, mz: 0, sprint: false, jump: false, crouch: false, dodge: false };
    const wire = encodeInput(quantizeInput({ ...raw, seq: ++this.seq }));
    const inp = sanitizeInput(decodeInput(wire))!; // exactly what the host will step
    this.pending.push(inp);
    if (this.pending.length > 240) this.pending.shift();
    this.prev.x = this.me.x; this.prev.y = this.me.y; this.prev.z = this.me.z;
    if (this.hoistMoving) this.resolid();
    this.lastStep = stepPlayer(this.me, inp, this.arena, this.gearNow | this.locks | this.stuck(this.me) | wetHere(this.skySeed, this.latest?.tick ?? 0, this.me), this.solids); if (this.starring()) penIn(YARD.forts[this.slot], this.me);
    this.sendRaw(wire);
    if (this.punchCd > 0) this.punchCd -= 1 / 60;
    if (this.throwCd > 0) this.throwCd -= 1 / 60;
    const g = this.ghost;
    if (g) {
      g.px = g.b.x; g.py = g.b.y; g.pz = g.b.z;
      stepItem(g.b, itemRadius(g.kind), itemBounce(g.kind), this.arena, 1 / 60);
      g.age++;
      const host = g.id ? this.table.get(g.id)?.cur : undefined;
      // over when it lands; or the host never let it go (refused) or someone has it now; or it's been 4 seconds
      if (g.b.resting || g.age > 240 || (g.age > 45 && host && host.state !== ItemState.World)) this.endGhost();
    }
  }

  private endGhost() {
    const g = this.ghost;
    if (!g) return;
    if (g.id) this.fade = { id: g.id, x: g.b.x, y: g.b.y - itemRadius(g.kind), z: g.b.z, at: this.now() };
    this.ghost = null;
  }

  /** Can you punch right now, as far as your own machine can tell? (Empty hands, on your feet, not mid-slide.) */
  canPunch(): boolean {
    const m = this.me;
    return this.status === "live" && this.punchCd <= 0 && !this.inv.held && !this.inv.push && m.knockT <= 0 && m.stumbleT <= 0 && m.slideT <= 0 && m.mantleT <= 0;
  }
  /** Throw a punch where you're looking. Returns false if you can't right now. The host decides what it hit. */
  windFist(on: boolean) {
    if (this.status === "live") this.sendRaw(JSON.stringify({ t: "a", s: ++this.actSeq, k: "wind", c: on ? 1 : 0 }));
  }
  punch(yaw: number, heavy = false): boolean {
    if (!this.canPunch()) return false;
    this.punchCd = heavy ? PUNCH.haymakerCooldown : PUNCH.cooldown;
    this.punchReadyTick = (this.latest?.tick ?? 0) + Math.ceil(this.punchCd * 60) + 3;
    this.sendRaw(JSON.stringify({ t: "a", s: ++this.actSeq, k: "punch", y: yaw, c: heavy ? 1 : 0, at: this.seq }));
    return true;
  }
  /** (RB38.1) E on a bin: a fist for that and nothing else */
  search(n: number, at: { x: number; z: number }): boolean {
    if (!this.canPunch()) return false; this.punchCd = PUNCH.cooldown; this.punchReadyTick = (this.latest?.tick ?? 0) + Math.ceil(this.punchCd * 60) + 3; void at;
    this.act("search", n); return true;
  }
  /** What a throw would be right now: the kind of thing, or -1 (nothing to throw, or you can't). */
  throwable(pocket: boolean): number {
    const m = this.me;
    if (this.status !== "live" || this.throwCd > 0 || this.ghost || m.knockT > 0 || m.mantleT > 0) return -1;
    if (this.inv.held) return this.table.get(this.inv.held)?.cur.kind ?? -1;
    return pocket && this.inv.pockets.length ? this.inv.pockets[this.inv.pockets.length - 1] : -1;
  }
  /** Throw what's in your hands (or, hands empty, the last thing you pocketed): `c` is the wind-up, 0..1. */
  throwIt(c: number, yaw: number, pitch: number, pocket = true): boolean {
    const kind = this.throwable(pocket);
    if (kind < 0) return false;
    const id = this.inv.held;
    this.sendRaw(JSON.stringify({ t: "a", s: ++this.actSeq, k: "throw", c, y: yaw, p: pitch, at: this.seq, pk: pocket ? 1 : 0 }));
    this.throwCd = THROW.cooldown;
    this.throwReadyTick = (this.latest?.tick ?? 0) + Math.ceil(this.throwCd * 60) + 3;
    const t = throwStart(this.arena, this.me, kind, yaw, pitch, c), r = itemRadius(kind);
    const b: ItemBody = { x: t.x, y: t.y + r, z: t.z, vx: t.vx, vy: t.vy, vz: t.vz, rot: yaw, spin: 7, resting: false };
    this.ghost = { id, kind, b, px: b.x, py: b.y, pz: b.z, age: 0 };
    if (hauled(kind)) this.ghost = null; // (RB38.2: a shove, not a throw: the host moves it)
    this.fade = null;
    // your hands are empty the instant you let go (the host's next inventory message says the same)
    if (id) this.inv = { ...this.inv, held: 0 }; else this.inv = { ...this.inv, pockets: this.inv.pockets.slice(0, -1) };
    return true;
  }

  /** Ask the host for something. Each ask has its own number, so the host can never apply it twice. */
  trade(k:"sell"|"salvage"|"fortUp",ids:number[],confirm:boolean) {
    if(this.status==="live")this.sendRaw(JSON.stringify({t:"a",s:++this.actSeq,k,ids,confirm}));
  }
  /** (RB32) hands on the thing at place `n` on show in fort `from` */
  lift(from: number, n: number, kind: number) { if (this.status === "live") this.sendRaw(JSON.stringify({ t: "a", s: ++this.actSeq, k: "lift", ids: [from, n, kind] })); }
  act(k: ActionKind, item?: number): number {
    if (this.status !== "live") return 0;
    const seq = ++this.actSeq;
    this.sendRaw(JSON.stringify({ t: "a", s: seq, k, i: item }));
    if (k === "grab" && item) this.grab = { item, seq, at: this.now() };
    return seq;
  }

  /** An action that says which way you're looking (using a weapon). */
  sendAct(k: ActionKind, yaw: number) { if (this.status === "live") this.sendRaw(JSON.stringify({ t: "a", s: ++this.actSeq, k, y: yaw })); }
  /** A press on the cell's lock: which pin, and when on the lock's clock. */
  pick(pin: number, t: number) { if (this.status === "live") this.sendRaw(JSON.stringify({ t: "a", s: ++this.actSeq, k: "pick", pin, lt: Math.round(t * 1000) / 1000 })); }

  ping() {
    const id = ++this.pingId;
    this.pings.set(id, this.now());
    if (this.pings.size > 8) this.pings.delete(this.pings.keys().next().value!);
    this.sendRaw(JSON.stringify({ t: "ping", id }));
  }

  leave() { this.sendRaw(JSON.stringify({ t: "bye" })); this.link.close(); }
  /** tests: cut the wire without saying goodbye */
  drop() { this.link.close(); }

  get latest(): Snapshot | null { return this.snaps.length ? this.snaps[this.snaps.length - 1] : null; }
  /** every item, as last heard from the host */
  itemKind(id:number) { return this.table.get(id)?.cur.kind ?? -1; }
  get items(): SnapItem[] { return [...this.table.values()].map((e) => e.cur).sort((a, b) => a.id - b.id); }
  /** the item we've asked to grab and not heard about yet (shown in hand at once) */
  get pendingGrab(): number { return this.grab ? this.grab.item : 0; }

  /** What to draw right now: everyone else and the items, a moment in the past, between two of the host's answers. */
  view(): { players: ViewPlayer[]; items: ViewItem[] } {
    const n = this.snaps.length;
    if (!n || this.off === null) return { players: [], items: [] };
    const t = (this.now() - this.off - INTERP_MS) / TICK_MS; // the host tick to show
    let b = n - 1;
    while (b > 0 && this.snaps[b - 1].tick >= t) b--;
    const B = this.snaps[b], A = b > 0 ? this.snaps[b - 1] : B;
    const k = A === B ? 1 : Math.max(0, Math.min(1, (t - A.tick) / (B.tick - A.tick)));
    const L = this.snaps[n - 1];
    const names = new Map(this.roster.map((r) => [r.slot, r.name]));
    const players: ViewPlayer[] = [];
    for (const pb of B.players) {
      const pa = A.players.find((p) => p.slot === pb.slot) ?? pb;
      const lat = L.players.find((p) => p.slot === pb.slot) ?? pb;
      let dy = pb.yaw - pa.yaw;
      if (dy > Math.PI) dy -= Math.PI * 2; else if (dy < -Math.PI) dy += Math.PI * 2;
      players.push({
        ...pb, held: lat.held, cash: lat.cash, flags: pb.flags,
        x: pa.x + (pb.x - pa.x) * k, y: pa.y + (pb.y - pa.y) * k, z: pa.z + (pb.z - pa.z) * k,
        yaw: pa.yaw + dy * k, pitch: pa.pitch + (pb.pitch - pa.pitch) * k, speed: pa.speed + (pb.speed - pa.speed) * k,
        name: names.get(pb.slot) ?? "", me: pb.slot === this.slot,
      });
    }
    const items: ViewItem[] = [];
    for (const e of this.table.values()) {
      const a = e.prev, c = e.cur;
      // between two consecutive answers: slide. Otherwise (a thing that sat still, was sold, came back): no slide across the map
      const near = c.tick - a.tick <= 4 && a.state === c.state && Math.abs(c.x - a.x) + Math.abs(c.z - a.z) < 6;
      const kk = !near ? (t >= c.tick ? 1 : 0) : Math.max(0, Math.min(1, (t - a.tick) / Math.max(1, c.tick - a.tick)));
      let dyaw = (c.yaw - a.yaw) % (Math.PI * 2);
      if (dyaw > Math.PI) dyaw -= Math.PI * 2; else if (dyaw < -Math.PI) dyaw += Math.PI * 2;
      const v: ViewItem = {
        id: c.id, kind: c.kind, state: c.state, owner: c.owner,
        x: a.x + (c.x - a.x) * kk, y: a.y + (c.y - a.y) * kk, z: a.z + (c.z - a.z) * kk, yaw: near ? a.yaw + dyaw * kk : c.yaw,
        mine: c.owner === this.slot, pending: this.grab?.item === c.id,
      };
      const g = this.ghost, f = this.fade;
      if (g && g.id === c.id) {
        // our own throw, flown here: between its last two steps, like the camera
        const r = itemRadius(g.kind), bk = this.blendK;
        v.state = ItemState.World; v.owner = -1; v.mine = false;
        v.x = g.px + (g.b.x - g.px) * bk; v.y = g.py + (g.b.y - g.py) * bk - r; v.z = g.pz + (g.b.z - g.pz) * bk; v.yaw = g.b.rot;
      } else if (f && f.id === c.id) {
        const w = (this.now() - f.at) / 220;
        if (w >= 1 || c.state !== ItemState.World) this.fade = null;
        else { v.x = f.x + (v.x - f.x) * w; v.y = f.y + (v.y - f.y) * w; v.z = f.z + (v.z - f.z) * w; }
      }
      items.push(v);
    }
    const g = this.ghost;
    if (g && !g.id) { // a thing from a pocket, before the host has said which one it was
      const r = itemRadius(g.kind), bk = this.blendK;
      items.push({ id: -1, kind: g.kind, state: ItemState.World, owner: -1, x: g.px + (g.b.x - g.px) * bk, y: g.py + (g.b.y - g.py) * bk - r, z: g.pz + (g.b.z - g.pz) * bk, yaw: g.b.rot, mine: false, pending: false });
    }
    items.sort((p, q) => p.id - q.id);
    return { players, items };
  }
}
