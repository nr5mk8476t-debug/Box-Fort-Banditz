// A player's side of a match (RB1): predicts your own movement the instant you press a key, replays what the host
// hasn't confirmed yet on top of each answer ("reconciliation"), and shows everyone else a moment in the past, smoothly.
// No DOM here: the browser feeds it inputs and asks it what to draw; the headless tests do the same.
import { makeMoveState, cloneMoveState, sanitizeInput, type MoveInput, type MoveState } from "../../../shared/src/movement.js";
import type { ArenaLayout } from "../../../shared/src/arena.js";
import { decodeSnapshot, encodeInput, decodeInput, quantizeInput, FLAG, type Snapshot, type SnapItem, type SnapPlayer } from "./codec.js";
import { wireBytes, type Link } from "./transport.js";
import type { ActionKind, Rec, SimEvent } from "../sim/sim.js";
import type { Material } from "../sim/loot.js";
import { stepPlayer } from "../sim/rules.js";
import type { HostMsg, RosterEntry } from "./host.js";

const TICK_MS = 1000 / 60;
/** everyone else is drawn this far in the past, between two answers from the host */
export const INTERP_MS = 100;

export type RawInput = Omit<MoveInput, "seq">;
export interface ViewPlayer extends SnapPlayer { name: string; me: boolean }
export interface ViewItem extends SnapItem { mine: boolean; pending: boolean }
export interface Inventory { held: number; pockets: number[]; bank: Rec[]; mats: Record<Material, number>; cash: number }

export class ClientSession {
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
  inv: Inventory = { held: 0, pockets: [], bank: [], mats: { wood: 0, metal: 0, electronics: 0, rubber: 0, luxury: 0 }, cash: 0 };
  /** every item as last heard: the state before and the newest, with the host tick of each */
  private table = new Map<number, { prev: SnapItem & { tick: number }; cur: SnapItem & { tick: number } }>();
  readonly stats = { in: 0, out: 0, snaps: 0, corrections: 0, maxCorrection: 0, rttMs: 0 };
  onStatus: (s: ClientSession["status"]) => void = () => {};

  private seq = 0;
  private actSeq = 0;
  private pending: MoveInput[] = [];
  private snaps: (Snapshot & { at: number })[] = [];
  private off: number | null = null;
  private grab: { item: number; seq: number; at: number } | null = null;
  private pings = new Map<number, number>();
  private pingId = 0;
  private fresh = true;

  constructor(private link: Link, private arena: ArenaLayout, opts: { name: string; token?: string }, private now: () => number = () => performance.now()) {
    link.onMessage = (d) => {
      this.stats.in += wireBytes(d);
      if (typeof d === "string") this.onText(d); else this.onSnap(d);
    };
    link.onClose = () => { if (this.status !== "full") this.setStatus("closed"); };
    this.sendRaw(JSON.stringify({ t: "hello", name: opts.name, token: opts.token || undefined }));
  }

  private setStatus(s: ClientSession["status"]) { if (this.status !== s) { this.status = s; this.onStatus(s); } }
  private sendRaw(d: string | ArrayBuffer) { if (!this.link.open) return; this.stats.out += wireBytes(d); this.link.send(d); }

  private onText(text: string) {
    let m: HostMsg;
    try { m = JSON.parse(text); } catch { return; }
    if (m.t === "welcome") {
      this.slot = m.slot; this.token = m.token; this.back = m.back;
      this.seq = m.ackSeq; this.actSeq = m.actSeq; this.pending = []; this.fresh = true; this.grab = null; this.table.clear();
      this.setStatus("live");
    } else if (m.t === "full") this.setStatus("full");
    else if (m.t === "roster") this.roster = m.players;
    else if (m.t === "inv") this.inv = { held: m.held, pockets: m.pockets, bank: m.bank, mats: m.mats, cash: m.cash };
    else if (m.t === "ev") this.events.push(...m.e);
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
    // the host's clock as seen from here: the earliest arrival wins, so late (jittered) answers don't speed things up
    const off = at - s.tick * TICK_MS;
    this.off = this.off === null ? off : Math.min(off, this.off + 0.02);
    for (const it of s.items) {
      const e = this.table.get(it.id), cur = { ...it, tick: s.tick };
      if (e) { e.prev = e.cur; e.cur = cur; } else this.table.set(it.id, { prev: cur, cur });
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
    for (const inp of this.pending) stepPlayer(s, inp, this.arena);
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
    return out;
  }

  /** One 60 Hz step of your own player: predict it now, tell the host. */
  input(raw: RawInput) {
    if (this.status !== "live") return;
    const wire = encodeInput(quantizeInput({ ...raw, seq: ++this.seq }));
    const inp = sanitizeInput(decodeInput(wire))!; // exactly what the host will step
    this.pending.push(inp);
    if (this.pending.length > 240) this.pending.shift();
    this.prev.x = this.me.x; this.prev.y = this.me.y; this.prev.z = this.me.z;
    stepPlayer(this.me, inp, this.arena);
    this.sendRaw(wire);
  }

  /** Ask the host for something. Each ask has its own number, so the host can never apply it twice. */
  act(k: ActionKind, item?: number): number {
    if (this.status !== "live") return 0;
    const seq = ++this.actSeq;
    this.sendRaw(JSON.stringify({ t: "a", s: seq, k, i: item }));
    if (k === "grab" && item) this.grab = { item, seq, at: this.now() };
    return seq;
  }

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
      items.push({
        id: c.id, kind: c.kind, state: c.state, owner: c.owner,
        x: a.x + (c.x - a.x) * kk, y: a.y + (c.y - a.y) * kk, z: a.z + (c.z - a.z) * kk, yaw: c.yaw,
        mine: c.owner === this.slot, pending: this.grab?.item === c.id,
      });
    }
    items.sort((p, q) => p.id - q.id);
    return { players, items };
  }
}
