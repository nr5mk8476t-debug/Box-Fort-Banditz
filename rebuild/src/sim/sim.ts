// The rebuild's rules engine: small, deterministic, engine-free. The host runs it; tests run it headless.
//
//  - Movement is the shared, tested `stepMovement` (the same code predicts on each client).
//  - A thing you can steal follows ONE ownership state machine, and only this file moves it between states:
//        WORLD -> HELD or POCKET (one player) -> WORLD (dropped)
//        HELD or POCKET -> banked at your fort: the thing leaves the world and becomes a RECORD in your stash
//        a RECORD -> SOLD at the SELL stall (cash) or SALVAGED at your fort (materials). Never both.
//  - Simultaneous grabs are settled in a short FAIR WINDOW (Blake, RB1): grabs landing within it count as the same
//    moment; the closest hand wins, then a seeded coin. Exactly one owner, always.
//  - Every action carries the sender's sequence number and is applied at most once (no double rewards).
import { sanitizeInput, makeMoveState, groundHeightAt, stepMovement, type MoveInput, type MoveState } from "../../../shared/src/movement.js";
import type { ArenaLayout } from "../../../shared/src/arena.js";
import { SIM_DT, SIM_HZ } from "../../../shared/src/constants.js";
import { YARD, LOOT_SPAWNS, yardArena } from "./scene.js";
import { stepPlayer } from "./rules.js";
import { LOOT, CARRY, POCKETS, MATERIALS, DUCK, kindOf, type Material } from "./loot.js";

export { SIM_DT, SIM_HZ };
export const MAX_PLAYERS = 4;
/** grabs this close together in time are "simultaneous" (ticks: 9 = 0.15 s) */
export const GRAB_WINDOW = 9;
/** the window stretches to cover the slowest player's connection (set by the host from measured round trips), up to 0.4 s */
export const GRAB_WINDOW_MAX = 24;
/** how far your hands reach (m, feet to item, on the ground plane) */
export const GRAB_REACH = 2.4;
/** how long before a banked thing is back on its shelf (s): the duck, and shop stock */
export const RESPAWN_S = 3;
export const RESTOCK_S = 45;
/** where a carried thing sits: in front of you, its base this far up */
export const CARRY_AT = { heave: { fwd: 0.8, up: 0.5 }, hands: { fwd: 0.55, up: 0.9 } };
const MAX_INPUTS_PER_TICK = 6;
const INPUT_ALLOWANCE = 24;

export const ItemState = { World: 0, Held: 1, Gone: 2, Pocket: 3 } as const;
export type ItemState = (typeof ItemState)[keyof typeof ItemState];

export interface SimItem {
  id: number; kind: number; state: ItemState;
  /** the carrier's slot, or -1 */
  owner: number;
  x: number; y: number; z: number; vy: number; yaw: number;
  homeX: number; homeY: number; homeZ: number;
  respawnT: number;
  /** still where it was put (on its shelf): no gravity */
  rest: boolean;
  /** the last tick anything about it changed (what the host needs to send) */
  moved: number;
}
/** A banked thing: no longer in the world, just a line in your stash. */
export interface Rec { id: number; kind: number }
export interface SimPlayer {
  slot: number; name: string; move: MoveState;
  queue: MoveInput[]; allowance: number;
  ackSeq: number; actSeq: number;
  /** the item in your hands (0 = empty), and the small things in your pockets */
  held: number; pockets: number[];
  bank: Rec[]; mats: Record<Material, number>; cash: number;
  /** bumped whenever pockets, stash, materials or cash change (the host sends your inventory when it moves) */
  invRev: number;
  connected: boolean;
  claiming: number;
}
export type ActionKind = "grab" | "drop" | "bank" | "sell" | "salvage";
/** `item` is an item id for grab, a record id for sell and salvage (0 or missing = the first in the stash) */
export interface Action { seq: number; k: ActionKind; item?: number }
export type SimEvent =
  | { t: "grab"; item: number; kind: number; by: number; rivals: number[] }
  | { t: "lost"; item: number; p: number; to: number }
  | { t: "drop"; item: number; by: number }
  | { t: "bank"; by: number; kinds: number[] }
  | { t: "sold"; by: number; kind: number; cash: number }
  | { t: "salvage"; by: number; kind: number }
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
const noMats = (): Record<Material, number> => ({ wood: 0, metal: 0, electronics: 0, rubber: 0, luxury: 0 });
const inRing = (m: MoveState, c: { x: number; z: number; r: number }) => { const dx = m.x - c.x, dz = m.z - c.z; return dx * dx + dz * dz <= c.r * c.r; };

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
  private nextRec = 1;
  /** every reward ever given (tests check nothing is paid twice): cash from a sale, or materials from salvage */
  readonly ledger: { tick: number; slot: number; rec: number; kind: number; cash: number; salvaged: boolean }[] = [];

  /** `stock: false` leaves the shops empty (tests that only want the duck). */
  constructor(readonly seed = 1, arena: ArenaLayout = yardArena(), stock = true) {
    this.arena = arena;
    this.rng = makeRng(seed);
    this.addItem(kindOf(DUCK), YARD.duckHome.x, groundHeightAt(YARD.duckHome.x, YARD.duckHome.z, arena.boxes, 50), YARD.duckHome.z);
    if (stock) for (const l of LOOT_SPAWNS) this.addItem(l.kind, l.x, l.y, l.z);
  }

  addItem(kind: number, x: number, y: number, z: number): SimItem {
    const it: SimItem = { id: this.items.length + 1, kind, state: ItemState.World, owner: -1, x, y, z, vy: 0, yaw: 0, homeX: x, homeY: y, homeZ: z, respawnT: 0, rest: true, moved: 0 };
    this.items.push(it);
    return it;
  }
  item(id: number): SimItem | undefined { return this.items[id - 1]; }

  // ------------------------------------------------------------------------------------------------- players
  addPlayer(name: string): SimPlayer | null {
    let slot = 0;
    while (this.players.has(slot)) slot++;
    if (slot >= MAX_PLAYERS) return null;
    const sp = this.arena.spawns[slot % this.arena.spawns.length];
    const p: SimPlayer = { slot, name, move: makeMoveState(sp.x, sp.z, sp.yaw), queue: [], allowance: INPUT_ALLOWANCE, ackSeq: 0, actSeq: 0, held: 0, pockets: [], bank: [], mats: noMats(), cash: 0, invRev: 1, connected: true, claiming: 0 };
    this.players.set(slot, p);
    return p;
  }
  /** A lost connection: the seat (place, cash, stash) is kept; whatever was carried is put down so nobody's stuck waiting. */
  setConnected(slot: number, on: boolean) {
    const p = this.players.get(slot);
    if (!p || p.connected === on) return;
    p.connected = on;
    p.queue.length = 0;
    if (!on) { this.putDownAll(p); this.unclaim(p); }
  }
  removePlayer(slot: number) {
    const p = this.players.get(slot);
    if (!p) return;
    this.putDownAll(p); this.unclaim(p);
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
    const n = Number(a.item) | 0;
    if (a.k === "grab") this.claim(p, n);
    else if (a.k === "drop") this.putDown(p);
    else if (a.k === "bank") this.bank(p);
    else if (a.k === "sell") this.sell(p, n);
    else if (a.k === "salvage") this.salvage(p, n);
    return true;
  }

  private dist(p: SimPlayer, it: SimItem): number {
    const dx = p.move.x - it.x, dz = p.move.z - it.z;
    return Math.sqrt(dx * dx + dz * dz);
  }
  /** Is there room for this thing: a free pocket for small things, empty hands for the rest? */
  canTake(p: SimPlayer, it: SimItem): boolean {
    return LOOT[it.kind].carry === "pocket" ? p.pockets.length < POCKETS : p.held === 0;
  }

  private claim(p: SimPlayer, itemId: number) {
    const it = this.item(itemId);
    if (!it || it.state !== ItemState.World || p.claiming || p.move.knockT > 0 || !this.canTake(p, it)) return;
    const d = this.dist(p, it);
    if (d > GRAB_REACH || Math.abs(p.move.y - it.y) > 2.2) return;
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
      if (p && p.connected && p.move.knockT <= 0 && this.canTake(p, it) && this.dist(p, it) <= GRAB_REACH + 1) live.push(cl);
    }
    if (it.state !== ItemState.World || !live.length) return;
    // the closest hand wins; hands within a centimetre of each other toss the match's seeded coin
    let best = live[0].dist;
    for (const cl of live) if (cl.dist < best) best = cl.dist;
    const top = live.filter((cl) => cl.dist <= best + 0.01).sort((a, b) => a.slot - b.slot);
    const win = top.length === 1 ? top[0] : top[Math.floor(this.rng() * top.length)];
    const w = this.players.get(win.slot)!;
    it.owner = w.slot; it.vy = 0; it.rest = false; it.moved = this.tick;
    if (LOOT[it.kind].carry === "pocket") { it.state = ItemState.Pocket; w.pockets.push(it.id); }
    else { it.state = ItemState.Held; w.held = it.id; }
    w.invRev++;
    this.carry(w);
    const rivals = live.filter((cl) => cl.slot !== w.slot).map((cl) => cl.slot);
    this.events.push({ t: "grab", item: it.id, kind: it.kind, by: w.slot, rivals });
    for (const r of rivals) this.events.push({ t: "lost", item: it.id, p: r, to: w.slot });
  }

  /** What's in your hands slows you (the client predicts with the same numbers: they ride in the move state). */
  private carry(p: SimPlayer) {
    const tier = p.held ? CARRY[LOOT[this.item(p.held)!.kind].carry] : null;
    p.move.carryMul = tier ? tier.speed : 1;
    p.move.carryHeavy = !!tier && tier.noSprint;
    p.move.handsFull = !!tier;
  }

  private release(p: SimPlayer, it: SimItem, spread = 0) {
    const lim = this.arena.halfSize - 1;
    it.state = ItemState.World; it.owner = -1; it.rest = false; it.moved = this.tick;
    it.x = Math.max(-lim, Math.min(lim, p.move.x + Math.sin(p.move.yaw + spread) * 0.9));
    it.z = Math.max((this.arena.southZ ?? -lim) + 1, Math.min(lim, p.move.z + Math.cos(p.move.yaw + spread) * 0.9));
    it.y = p.move.y + 0.6; it.vy = 0; it.yaw = p.move.yaw;
    this.events.push({ t: "drop", item: it.id, by: p.slot });
  }
  /** Q: put down what's in your hands, or (hands empty) the last thing you pocketed. */
  private putDown(p: SimPlayer) {
    const id = p.held || p.pockets[p.pockets.length - 1];
    const it = id ? this.item(id) : undefined;
    if (!it) return;
    if (p.held === id) p.held = 0; else p.pockets.pop();
    this.release(p, it);
    p.invRev++;
    this.carry(p);
  }
  private putDownAll(p: SimPlayer) {
    let k = 0;
    for (const id of [p.held, ...p.pockets]) { const it = id ? this.item(id) : undefined; if (it) this.release(p, it, (k++ - 1) * 0.7); }
    if (p.held || p.pockets.length) p.invRev++;
    p.held = 0; p.pockets = [];
    this.carry(p);
  }

  /** At your own fort's mat: everything you carry leaves the world and becomes records in your stash. */
  private bank(p: SimPlayer) {
    const fort = YARD.forts[p.slot];
    if (!fort || !inRing(p.move, fort.mat)) return;
    const ids = [p.held, ...p.pockets].filter((id) => id > 0);
    if (!ids.length) return;
    const kinds: number[] = [];
    for (const id of ids) {
      const it = this.item(id)!;
      it.state = ItemState.Gone; it.owner = -1; it.moved = this.tick;
      it.respawnT = LOOT[it.kind].shop === "street" ? RESPAWN_S : RESTOCK_S;
      p.bank.push({ id: this.nextRec++, kind: it.kind });
      kinds.push(it.kind);
    }
    p.held = 0; p.pockets = []; p.invRev++;
    this.carry(p);
    this.events.push({ t: "bank", by: p.slot, kinds });
  }
  private takeRec(p: SimPlayer, recId: number): Rec | null {
    const i = recId ? p.bank.findIndex((r) => r.id === recId) : 0;
    if (i < 0 || i >= p.bank.length) return null;
    return p.bank.splice(i, 1)[0];
  }
  /** At the SELL stall: one record becomes cash. The record is gone, so it can't be paid for (or salvaged) again. */
  private sell(p: SimPlayer, recId: number) {
    if (!inRing(p.move, YARD.sellPad)) return;
    const r = this.takeRec(p, recId);
    if (!r) return;
    const cash = LOOT[r.kind].cash;
    p.cash += cash; p.invRev++;
    this.ledger.push({ tick: this.tick, slot: p.slot, rec: r.id, kind: r.kind, cash, salvaged: false });
    this.events.push({ t: "sold", by: p.slot, kind: r.kind, cash });
  }
  /** At your fort: one record becomes materials. */
  private salvage(p: SimPlayer, recId: number) {
    const fort = YARD.forts[p.slot];
    if (!fort || !inRing(p.move, fort.mat)) return;
    const r = this.takeRec(p, recId);
    if (!r) return;
    const y = LOOT[r.kind].salvage;
    for (const m of MATERIALS) p.mats[m] += y[m] ?? 0;
    p.invRev++;
    this.ledger.push({ tick: this.tick, slot: p.slot, rec: r.id, kind: r.kind, cash: 0, salvaged: true });
    this.events.push({ t: "salvage", by: p.slot, kind: r.kind });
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
        if (stepPlayer(p.move, inp, this.arena)) { // a slip: what's in your hands goes flying, and one thing from a pocket
          this.unclaim(p);
          const ids = [p.held, p.pockets[p.pockets.length - 1]].filter((id) => id > 0);
          if (p.held) p.held = 0;
          else if (ids.length) p.pockets.pop();
          if (ids.length === 2) p.pockets.pop();
          ids.forEach((id, k) => this.release(p, this.item(id)!, k ? 1.2 : 0));
          if (ids.length) p.invRev++;
          this.carry(p);
          this.events.push({ t: "slip", p: p.slot });
        }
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
      if (it.state === ItemState.Held || it.state === ItemState.Pocket) {
        const p = this.players.get(it.owner);
        if (!p) { it.state = ItemState.World; it.owner = -1; it.rest = false; it.moved = this.tick; continue; }
        const at = it.state === ItemState.Pocket ? { fwd: 0, up: 0.6 } : LOOT[it.kind].carry === "hands" ? CARRY_AT.hands : CARRY_AT.heave;
        it.x = p.move.x + Math.sin(p.move.yaw) * at.fwd; it.z = p.move.z + Math.cos(p.move.yaw) * at.fwd;
        it.y = p.move.y + at.up; it.yaw = p.move.yaw; it.moved = this.tick;
      } else if (it.state === ItemState.World) {
        if (it.rest) continue;
        const g = groundHeightAt(it.x, it.z, this.arena.boxes, it.y + 0.3);
        if (it.y > g) { it.vy -= 26 * SIM_DT; it.y = Math.max(g, it.y + it.vy * SIM_DT); it.moved = this.tick; }
        else { it.y = g; it.vy = 0; it.rest = true; it.moved = this.tick; }
      } else if ((it.respawnT -= SIM_DT) <= 0) {
        it.state = ItemState.World; it.x = it.homeX; it.y = it.homeY; it.z = it.homeZ; it.yaw = 0; it.vy = 0; it.rest = true; it.moved = this.tick;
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
    const ps = [...this.players.values()];
    for (const it of this.items) {
      const hands = ps.filter((p) => p.held === it.id), pockets = ps.filter((p) => p.pockets.includes(it.id));
      const carriers = hands.length + pockets.length;
      if (it.state === ItemState.Held) {
        if (hands.length !== 1 || pockets.length) bad.push(`item ${it.id} is HELD with ${hands.length} hands and ${pockets.length} pockets on it`);
        else if (hands[0].slot !== it.owner) bad.push(`item ${it.id}: owner ${it.owner} but slot ${hands[0].slot} holds it`);
      } else if (it.state === ItemState.Pocket) {
        if (pockets.length !== 1 || hands.length) bad.push(`item ${it.id} is POCKETED by ${pockets.length} players (and in ${hands.length} hands)`);
        else if (pockets[0].slot !== it.owner) bad.push(`item ${it.id}: owner ${it.owner} but it's in slot ${pockets[0].slot}'s pocket`);
      } else {
        if (carriers) bad.push(`item ${it.id} is not carried, yet ${carriers} player(s) carry it`);
        if (it.owner !== -1) bad.push(`item ${it.id} is not carried, yet has owner ${it.owner}`);
      }
    }
    const recs = new Set<number>();
    for (const p of ps) {
      if (p.pockets.length > POCKETS) bad.push(`slot ${p.slot} has ${p.pockets.length} things in ${POCKETS} pockets`);
      if (new Set(p.pockets).size !== p.pockets.length) bad.push(`slot ${p.slot} has the same thing in two pockets`);
      const paid = this.ledger.filter((l) => l.slot === p.slot).reduce((s, l) => s + l.cash, 0);
      if (paid !== p.cash) bad.push(`slot ${p.slot}: cash ${p.cash} but the ledger says ${paid}`);
      for (const m of MATERIALS) {
        const got = this.ledger.filter((l) => l.slot === p.slot && l.salvaged).reduce((s, l) => s + (LOOT[l.kind].salvage[m] ?? 0), 0);
        if (got !== p.mats[m]) bad.push(`slot ${p.slot}: ${p.mats[m]} ${m} but the ledger says ${got}`);
      }
      for (const r of p.bank) { if (recs.has(r.id)) bad.push(`record ${r.id} is in two stashes`); recs.add(r.id); }
    }
    for (const l of this.ledger) if (recs.has(l.rec)) bad.push(`record ${l.rec} was paid out and is still in a stash`);
    if (new Set(this.ledger.map((l) => l.rec)).size !== this.ledger.length) bad.push("a record was paid out twice");
    return bad;
  }

  /** A fingerprint of the whole state (two runs of the same seed and inputs must match). */
  hash(): string {
    const r = (v: number) => Math.round(v * 1e6) / 1e6;
    const ps = [...this.players.values()].map((p) => [p.slot, r(p.move.x), r(p.move.y), r(p.move.z), r(p.move.vx), r(p.move.vz), p.held, p.pockets.join("."), p.bank.length, p.cash, p.ackSeq, p.actSeq]);
    const is = this.items.map((i) => [i.id, i.state, i.owner, r(i.x), r(i.y), r(i.z)]);
    return JSON.stringify([this.tick, ps, is]);
  }
}
