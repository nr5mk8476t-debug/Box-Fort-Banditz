// The rebuild's rules engine (RB1): small, deterministic, engine-free. The host runs it; tests run it headless.
//
// What M2 proves here:
//  - movement is the shared, tested `stepMovement` (the same code predicts on each client);
//  - an item follows ONE ownership state machine and only this file moves it between states:
//        WORLD -> HELD(p) -> WORLD (dropped)   or   HELD(p) -> SOLD -> WORLD (back at its home)
//  - simultaneous grabs are settled in a short FAIR WINDOW (Blake, RB1): grabs landing within GRAB_WINDOW of each other
//    count as the same moment; the closest hand wins, then a seeded coin. Exactly one owner, always.
//  - every action carries the sender's sequence number and is applied at most once (no double rewards).
import { stepMovement, makeMoveState, sanitizeInput, type MoveInput, type MoveState, groundHeightAt } from "../../../shared/src/movement.js";
import type { ArenaLayout } from "../../../shared/src/arena.js";
import { SIM_DT, SIM_HZ } from "../../../shared/src/constants.js";
import { YARD, yardArena } from "./scene.js";
import { stepPlayer } from "./rules.js";

export { SIM_DT, SIM_HZ };
export const MAX_PLAYERS = 4;
/** grabs this close together in time are "simultaneous" (ticks: 9 = 0.15 s) */
export const GRAB_WINDOW = 9;
/** the window stretches to cover the slowest player's connection (set by the host from measured round trips), up to 0.4 s */
export const GRAB_WINDOW_MAX = 24;
/** how far your hands reach (m, feet to item, on the ground plane) */
export const GRAB_REACH = 2.4;
export const RESPAWN_S = 3;
/** where a carried thing sits: in front of you, its base this far up (the duck's head ends up over yours) */
export const CARRY = { fwd: 0.8, up: 0.5 };
/** most inputs taken from one player in a tick (a burst after a hitch), and their allowance (a speed-hack guard) */
const MAX_INPUTS_PER_TICK = 6;
const INPUT_ALLOWANCE = 24;

export const ItemState = { World: 0, Held: 1, Sold: 2 } as const;
export type ItemState = (typeof ItemState)[keyof typeof ItemState];
export interface ItemKind { name: string; value: number; carryMul: number; heavy: boolean }
export const ITEM_KINDS: ItemKind[] = [
  { name: "GOLDEN DUCK", value: 150, carryMul: 0.78, heavy: true }, // a heave: slower, no sprint (it's 1.2 m of duck)
];

export interface SimItem {
  id: number; kind: number; state: ItemState;
  /** the holder's slot, or -1 */
  owner: number;
  x: number; y: number; z: number; vy: number; yaw: number;
  homeX: number; homeZ: number;
  respawnT: number;
}
export interface SimPlayer {
  slot: number; name: string; move: MoveState;
  queue: MoveInput[]; allowance: number;
  /** the last input sequence applied, the last action sequence accepted */
  ackSeq: number; actSeq: number;
  held: number; // item id, 0 = empty hands
  cash: number;
  connected: boolean;
  /** the item this player has a grab pending on (0 = none) */
  claiming: number;
}
export type ActionKind = "grab" | "drop" | "sell";
export interface Action { seq: number; k: ActionKind; item?: number }
export type SimEvent =
  | { t: "grab"; item: number; by: number; rivals: number[] }
  | { t: "lost"; item: number; p: number; to: number }
  | { t: "drop"; item: number; by: number }
  | { t: "sold"; item: number; by: number; cash: number }
  | { t: "respawn"; item: number }
  | { t: "slip"; p: number };

interface Claim { slot: number; dist: number }
interface Contest { item: number; closeTick: number; claims: Claim[] }

/** A small seeded generator (mulberry32): the same seed gives the same match on every machine. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NEUTRAL = (seq: number, m: MoveState): MoveInput => ({ seq, mx: 0, mz: 0, yaw: m.yaw, pitch: m.pitch, sprint: false, jump: false, crouch: false, dodge: false });

export class Sim {
  tick = 0;
  readonly arena: ArenaLayout;
  readonly players = new Map<number, SimPlayer>();
  readonly items: SimItem[] = [];
  private contests: Contest[] = [];
  /** the fair window right now, in ticks (GRAB_WINDOW..GRAB_WINDOW_MAX) */
  grabWindow = GRAB_WINDOW;
  private rng: () => number;
  private events: SimEvent[] = [];
  /** every reward ever paid (tests check there are no duplicates) */
  readonly ledger: { tick: number; slot: number; item: number; cash: number }[] = [];

  constructor(readonly seed = 1, arena: ArenaLayout = yardArena()) {
    this.arena = arena;
    this.rng = makeRng(seed);
    this.addItem(0, YARD.duckHome.x, YARD.duckHome.z);
  }

  addItem(kind: number, x: number, z: number): SimItem {
    const it: SimItem = { id: this.items.length + 1, kind, state: ItemState.World, owner: -1, x, y: groundHeightAt(x, z, this.arena.boxes, 50), z, vy: 0, yaw: 0, homeX: x, homeZ: z, respawnT: 0 };
    this.items.push(it);
    return it;
  }
  item(id: number): SimItem | undefined { return this.items[id - 1]; }

  // ------------------------------------------------------------------------------------------------- players
  /** Seat a player in the lowest free slot. Returns null when the yard is full. */
  addPlayer(name: string): SimPlayer | null {
    let slot = 0;
    while (this.players.has(slot)) slot++;
    if (slot >= MAX_PLAYERS) return null;
    const sp = this.arena.spawns[slot % this.arena.spawns.length];
    const p: SimPlayer = { slot, name, move: makeMoveState(sp.x, sp.z, sp.yaw), queue: [], allowance: INPUT_ALLOWANCE, ackSeq: 0, actSeq: 0, held: 0, cash: 0, connected: true, claiming: 0 };
    this.players.set(slot, p);
    return p;
  }
  /** A lost connection: the seat (place, cash) is kept; whatever was in hand is put down so nobody's stuck waiting. */
  setConnected(slot: number, on: boolean) {
    const p = this.players.get(slot);
    if (!p || p.connected === on) return;
    p.connected = on;
    p.queue.length = 0;
    if (!on) { this.putDown(p); this.unclaim(p); }
  }
  removePlayer(slot: number) {
    const p = this.players.get(slot);
    if (!p) return;
    this.putDown(p); this.unclaim(p);
    this.players.delete(slot);
  }

  // ------------------------------------------------------------------------------------------------- inputs
  pushInput(slot: number, raw: Partial<MoveInput>) {
    const p = this.players.get(slot);
    if (!p || !p.connected) return;
    const inp = sanitizeInput(raw);
    if (!inp) return;
    const lastQueued = p.queue.length ? p.queue[p.queue.length - 1].seq : p.ackSeq;
    if (inp.seq <= lastQueued) return; // old or repeated: each input moves you once
    if (p.queue.length >= 120) p.queue.shift();
    p.queue.push(inp);
  }

  // ------------------------------------------------------------------------------------------------- actions
  /** Apply an action at most once. Returns whether it was NEW (an old or repeated sequence number does nothing). */
  action(slot: number, a: Action): boolean {
    const p = this.players.get(slot);
    if (!p || !p.connected || !a || !Number.isInteger(a.seq)) return false;
    if (a.seq <= p.actSeq) return false;
    p.actSeq = a.seq;
    if (a.k === "grab") this.claim(p, Number(a.item) | 0);
    else if (a.k === "drop") this.putDown(p);
    else if (a.k === "sell") this.sell(p);
    return true;
  }

  private dist(p: SimPlayer, it: SimItem): number {
    const dx = p.move.x - it.x, dz = p.move.z - it.z;
    return Math.sqrt(dx * dx + dz * dz);
  }

  private claim(p: SimPlayer, itemId: number) {
    const it = this.item(itemId);
    if (!it || it.state !== ItemState.World || p.held || p.claiming || p.move.knockT > 0) return;
    const d = this.dist(p, it);
    if (d > GRAB_REACH || Math.abs(p.move.y - it.y) > 2) return;
    let c = this.contests.find((x) => x.item === itemId);
    if (!c) { c = { item: itemId, closeTick: this.tick + this.grabWindow, claims: [] }; this.contests.push(c); }
    c.claims.push({ slot: p.slot, dist: d });
    p.claiming = itemId;
  }
  private unclaim(p: SimPlayer) {
    if (!p.claiming) return;
    const c = this.contests.find((x) => x.item === p.claiming);
    if (c) c.claims = c.claims.filter((x) => x.slot !== p.slot);
    p.claiming = 0;
  }

  private settle(c: Contest) {
    const it = this.item(c.item)!;
    const live: Claim[] = [];
    for (const cl of c.claims) {
      const p = this.players.get(cl.slot);
      if (p) p.claiming = 0;
      if (p && p.connected && !p.held && p.move.knockT <= 0 && this.dist(p, it) <= GRAB_REACH + 1) live.push(cl);
    }
    if (it.state !== ItemState.World || !live.length) return;
    // the closest hand wins; hands within a centimetre of each other toss the match's seeded coin
    let best = live[0].dist;
    for (const cl of live) if (cl.dist < best) best = cl.dist;
    const top = live.filter((cl) => cl.dist <= best + 0.01).sort((a, b) => a.slot - b.slot);
    const win = top.length === 1 ? top[0] : top[Math.floor(this.rng() * top.length)];
    const w = this.players.get(win.slot)!;
    it.state = ItemState.Held; it.owner = w.slot; it.vy = 0;
    w.held = it.id;
    this.carry(w);
    const rivals = live.filter((cl) => cl.slot !== w.slot).map((cl) => cl.slot);
    this.events.push({ t: "grab", item: it.id, by: w.slot, rivals });
    for (const r of rivals) this.events.push({ t: "lost", item: it.id, p: r, to: w.slot });
  }

  /** What's in your hands slows you (the client predicts with the same numbers: they ride in the move state). */
  private carry(p: SimPlayer) {
    const k = p.held ? ITEM_KINDS[this.item(p.held)!.kind] : null;
    p.move.carryMul = k ? k.carryMul : 1;
    p.move.carryHeavy = !!k && k.heavy;
    p.move.handsFull = !!k;
  }

  private putDown(p: SimPlayer) {
    const it = p.held ? this.item(p.held) : undefined;
    if (!it || it.state !== ItemState.Held || it.owner !== p.slot) { p.held = 0; this.carry(p); return; }
    const lim = this.arena.halfSize - 0.5;
    it.state = ItemState.World; it.owner = -1;
    it.x = Math.max(-lim, Math.min(lim, p.move.x + Math.sin(p.move.yaw) * 0.9));
    it.z = Math.max(-lim, Math.min(lim, p.move.z + Math.cos(p.move.yaw) * 0.9));
    it.y = p.move.y + CARRY.up; it.vy = 0; it.yaw = p.move.yaw;
    p.held = 0;
    this.carry(p);
    this.events.push({ t: "drop", item: it.id, by: p.slot });
  }

  private sell(p: SimPlayer) {
    const it = p.held ? this.item(p.held) : undefined;
    if (!it || it.state !== ItemState.Held || it.owner !== p.slot) return;
    const pad = YARD.sellPad, dx = p.move.x - pad.x, dz = p.move.z - pad.z;
    if (dx * dx + dz * dz > pad.r * pad.r) return;
    // HELD -> SOLD is the only place cash is paid, and it can happen once per time the item is in the world
    const cash = ITEM_KINDS[it.kind].value;
    it.state = ItemState.Sold; it.owner = -1; it.respawnT = RESPAWN_S;
    p.held = 0; p.cash += cash;
    this.carry(p);
    this.ledger.push({ tick: this.tick, slot: p.slot, item: it.id, cash });
    this.events.push({ t: "sold", item: it.id, by: p.slot, cash });
  }

  // ------------------------------------------------------------------------------------------------- the step
  step() {
    this.tick++;
    for (const p of this.players.values()) {
      if (!p.connected) { stepMovement(p.move, NEUTRAL(p.ackSeq, p.move), this.arena); continue; } // settles to a stop
      p.allowance = Math.min(INPUT_ALLOWANCE, p.allowance + 1);
      let n = 0;
      while (p.queue.length && n < MAX_INPUTS_PER_TICK && p.allowance >= 1) {
        const inp = p.queue.shift()!;
        if (stepPlayer(p.move, inp, this.arena)) { this.unclaim(p); this.putDown(p); this.events.push({ t: "slip", p: p.slot }); }
        p.ackSeq = inp.seq;
        p.allowance--; n++;
      }
    }
    if (this.contests.length) {
      const due = this.contests.filter((c) => c.closeTick <= this.tick);
      if (due.length) {
        this.contests = this.contests.filter((c) => c.closeTick > this.tick);
        for (const c of due) this.settle(c);
      }
    }
    for (const it of this.items) {
      if (it.state === ItemState.Held) {
        const p = this.players.get(it.owner);
        if (!p) { it.state = ItemState.World; it.owner = -1; continue; }
        it.x = p.move.x + Math.sin(p.move.yaw) * CARRY.fwd; it.z = p.move.z + Math.cos(p.move.yaw) * CARRY.fwd;
        it.y = p.move.y + CARRY.up; it.yaw = p.move.yaw;
      } else if (it.state === ItemState.World) {
        const g = groundHeightAt(it.x, it.z, this.arena.boxes, it.y + 0.3);
        if (it.y > g) { it.vy -= 26 * SIM_DT; it.y = Math.max(g, it.y + it.vy * SIM_DT); if (it.y === g) it.vy = 0; }
        else { it.y = g; it.vy = 0; }
      } else if ((it.respawnT -= SIM_DT) <= 0) {
        it.state = ItemState.World; it.x = it.homeX; it.z = it.homeZ; it.yaw = 0; it.vy = 0;
        it.y = groundHeightAt(it.x, it.z, this.arena.boxes, 50);
        this.events.push({ t: "respawn", item: it.id });
      }
    }
  }

  /** The events since the last call (the host sends them on). */
  drainEvents(): SimEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  /** The rules that must hold after every tick, whatever the players did. Returns what's broken (empty = fine). */
  check(): string[] {
    const bad: string[] = [];
    for (const it of this.items) {
      const holders = [...this.players.values()].filter((p) => p.held === it.id);
      if (it.state === ItemState.Held) {
        if (holders.length !== 1) bad.push(`item ${it.id} is HELD with ${holders.length} holders`);
        else if (holders[0].slot !== it.owner) bad.push(`item ${it.id}: owner ${it.owner} but slot ${holders[0].slot} holds it`);
      } else {
        if (holders.length) bad.push(`item ${it.id} is not held, yet ${holders.length} player(s) hold it`);
        if (it.owner !== -1) bad.push(`item ${it.id} is not held, yet has owner ${it.owner}`);
      }
    }
    for (const p of this.players.values()) {
      if (p.held && this.item(p.held)?.owner !== p.slot) bad.push(`slot ${p.slot} holds item ${p.held} without owning it`);
      const paid = this.ledger.filter((l) => l.slot === p.slot).reduce((s, l) => s + l.cash, 0);
      if (paid !== p.cash) bad.push(`slot ${p.slot}: cash ${p.cash} but the ledger says ${paid}`);
    }
    return bad;
  }

  /** A fingerprint of the whole state (two runs of the same seed and inputs must match). */
  hash(): string {
    const r = (v: number) => Math.round(v * 1e6) / 1e6;
    const ps = [...this.players.values()].map((p) => [p.slot, r(p.move.x), r(p.move.y), r(p.move.z), r(p.move.vx), r(p.move.vz), p.held, p.cash, p.ackSeq, p.actSeq]);
    const is = this.items.map((i) => [i.id, i.state, i.owner, r(i.x), r(i.y), r(i.z)]);
    return JSON.stringify([this.tick, ps, is]);
  }
}
