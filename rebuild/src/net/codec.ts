// Binary messages (RB1). A snapshot is ~270 bytes for two players and one item, 20 times a second: about 5 KB/s per
// player before any delta compression. Your own movement state goes at full precision, so the prediction on your
// machine and the host's answer are the SAME numbers and an undisturbed player is never corrected.
import { MOVE_NUM_KEYS, MOVE_BOOL_KEYS, makeMoveState, type MoveInput, type MoveState } from "../../../shared/src/movement.js";
import { neverDoubles, type Sim, type SimPlayer } from "../sim/sim.js";
import { PUNCH } from "../sim/tune.js";

export const MSG_SNAP = 1;
export const MSG_INPUT = 2;

export const FLAG = { connected: 1, grounded: 2, crouching: 4, sliding: 8, knocked: 16, dodging: 32, mantling: 64, claiming: 128 };

export interface SnapPlayer { slot: number; flags: number; held: number; cash: number; x: number; y: number; z: number; yaw: number; pitch: number; speed: number }
export interface SnapItem { id: number; kind: number; state: number; owner: number; x: number; y: number; z: number; yaw: number; /** (RB38.1) never sells for double, whenever it is taken: a legendary thing out of a bin, or the wanted thing */ flat?: boolean; /** (RB37) taken at night (it sells for double); has anybody taken it since it was put out? */ night?: boolean; taken?: boolean }
export interface Snapshot { tick: number; ackSeq: number; ackAct: number; own: MoveState | null; players: SnapPlayer[]; items: SnapItem[] }

/** (RB29.2: 16 KB held about 700 things, and the finished city has more than that; an item is 22 bytes) */
const buf = new ArrayBuffer(1 << 16);
/** an item that hasn't changed for this many ticks isn't sent (a full list goes out every second and to a new arrival) */
export const ITEM_FRESH = 30;
const dv = new DataView(buf);

function playerFlags(p: SimPlayer): number {
  const m = p.move;
  return (p.connected ? FLAG.connected : 0) | (m.grounded ? FLAG.grounded : 0) | (m.crouching ? FLAG.crouching : 0) | (m.slideT > 0 ? FLAG.sliding : 0)
    | (m.knockT > PUNCH.rise ? FLAG.knocked : 0) | (m.dodgeT > 0 ? FLAG.dodging : 0) | (m.mantleT > 0 ? FLAG.mantling : 0) | (p.claiming ? FLAG.claiming : 0);
}

/** The world as one player needs it: their own full movement state, everyone's pose, and the items that changed lately (`full`: all of them). */
export function encodeSnapshot(sim: Sim, forSlot: number, full = true): ArrayBuffer {
  const me = sim.players.get(forSlot);
  let o = 0;
  dv.setUint8(o, MSG_SNAP); o += 1;
  dv.setUint32(o, sim.tick); o += 4;
  dv.setUint32(o, me ? me.ackSeq : 0); o += 4;
  dv.setUint32(o, me ? me.actSeq : 0); o += 4;
  dv.setUint8(o, me ? 1 : 0); o += 1;
  dv.setUint8(o, sim.players.size); o += 1;
  const itemCountAt = o; o += 2; // (RB18: item ids, what you hold and the count are two bytes: more than 255 things)
  if (me) {
    for (const k of MOVE_NUM_KEYS) { dv.setFloat64(o, me.move[k]); o += 8; }
    let bits = 0, i = 0;
    for (const k of MOVE_BOOL_KEYS) { if (me.move[k]) bits |= 1 << i; i++; }
    dv.setUint8(o, bits); o += 1;
  }
  for (const p of sim.players.values()) {
    const m = p.move;
    dv.setUint8(o, p.slot); o += 1;
    dv.setUint8(o, playerFlags(p)); o += 1;
    dv.setUint16(o, p.held); o += 2;
    dv.setUint32(o, p.cash); o += 4;
    dv.setFloat32(o, m.x); o += 4; dv.setFloat32(o, m.y); o += 4; dv.setFloat32(o, m.z); o += 4;
    dv.setFloat32(o, m.yaw); o += 4;
    dv.setInt8(o, Math.round(Math.max(-1.5, Math.min(1.5, m.pitch)) * 80)); o += 1;
    dv.setUint8(o, Math.min(255, Math.round(Math.sqrt(m.vx * m.vx + m.vz * m.vz) * 10))); o += 1;
  }
  let ni = 0;
  for (const it of sim.items) {
    if (!full && sim.tick - it.moved > ITEM_FRESH) continue;
    dv.setUint16(o, it.id); dv.setUint16(o + 2, it.kind); dv.setUint8(o + 4, it.state | (it.night ? 16 : 0) | (it.taken ? 32 : 0) | (neverDoubles(it) ? 64 : 0)); dv.setInt8(o + 5, it.owner); o += 6; // (RB22.4b: the kind is two bytes: there are over 200 kinds)
    dv.setFloat32(o, it.x); o += 4; dv.setFloat32(o, it.y); o += 4; dv.setFloat32(o, it.z); o += 4;
    dv.setFloat32(o, it.yaw); o += 4;
    ni++;
  }
  dv.setUint16(itemCountAt, ni);
  return buf.slice(0, o);
}

export function decodeSnapshot(ab: ArrayBuffer): Snapshot | null {
  const d = new DataView(ab);
  if (d.byteLength < 16 || d.getUint8(0) !== MSG_SNAP) return null;
  let o = 1;
  const tick = d.getUint32(o); o += 4;
  const ackSeq = d.getUint32(o); o += 4;
  const ackAct = d.getUint32(o); o += 4;
  const hasOwn = d.getUint8(o) === 1; o += 1;
  const np = d.getUint8(o); o += 1;
  const ni = d.getUint16(o); o += 2;
  let own: MoveState | null = null;
  if (hasOwn) {
    own = makeMoveState(0, 0);
    for (const k of MOVE_NUM_KEYS) { own[k] = d.getFloat64(o); o += 8; }
    const bits = d.getUint8(o); o += 1;
    let i = 0;
    for (const k of MOVE_BOOL_KEYS) { own[k] = (bits & (1 << i)) !== 0; i++; }
  }
  const players: SnapPlayer[] = [];
  for (let i = 0; i < np; i++) {
    const slot = d.getUint8(o), flags = d.getUint8(o + 1), held = d.getUint16(o + 2), cash = d.getUint32(o + 4); o += 8;
    const x = d.getFloat32(o), y = d.getFloat32(o + 4), z = d.getFloat32(o + 8), yaw = d.getFloat32(o + 12); o += 16;
    const pitch = d.getInt8(o) / 80, speed = d.getUint8(o + 1) / 10; o += 2;
    players.push({ slot, flags, held, cash, x, y, z, yaw, pitch, speed });
  }
  const items: SnapItem[] = [];
  for (let i = 0; i < ni; i++) {
    const id = d.getUint16(o), kind = d.getUint16(o + 2), bits = d.getUint8(o + 4), state = bits & 15, owner = d.getInt8(o + 5); o += 6;
    items.push({ id, kind, state, owner, night: (bits & 16) !== 0, taken: (bits & 32) !== 0, flat: (bits & 64) !== 0, x: d.getFloat32(o), y: d.getFloat32(o + 4), z: d.getFloat32(o + 8), yaw: d.getFloat32(o + 12) }); o += 16;
  }
  return { tick, ackSeq, ackAct, own, players, items };
}

/** What the wire can carry of an input. The client predicts with THIS (not the raw keys), so both sides step the same numbers. */
export function quantizeInput(inp: MoveInput): MoveInput {
  return {
    seq: inp.seq,
    mx: Math.round(Math.max(-1, Math.min(1, inp.mx)) * 127) / 127,
    mz: Math.round(Math.max(-1, Math.min(1, inp.mz)) * 127) / 127,
    yaw: Math.fround(inp.yaw % (Math.PI * 2)),
    pitch: Math.fround(Math.max(-1.5, Math.min(1.5, inp.pitch))),
    sprint: inp.sprint, jump: inp.jump, crouch: inp.crouch, dodge: inp.dodge,
  };
}

/** 16 bytes an input, 60 a second: about 1 KB/s up. */
export function encodeInput(inp: MoveInput): ArrayBuffer {
  const ab = new ArrayBuffer(16), d = new DataView(ab);
  d.setUint8(0, MSG_INPUT);
  d.setUint32(1, inp.seq);
  d.setInt8(5, Math.round(inp.mx * 127));
  d.setInt8(6, Math.round(inp.mz * 127));
  d.setFloat32(7, inp.yaw);
  d.setFloat32(11, inp.pitch);
  d.setUint8(15, (inp.sprint ? 1 : 0) | (inp.jump ? 2 : 0) | (inp.crouch ? 4 : 0) | (inp.dodge ? 8 : 0));
  return ab;
}

export function decodeInput(ab: ArrayBuffer): MoveInput | null {
  if (ab.byteLength !== 16) return null;
  const d = new DataView(ab);
  if (d.getUint8(0) !== MSG_INPUT) return null;
  const b = d.getUint8(15);
  return { seq: d.getUint32(1), mx: d.getInt8(5) / 127, mz: d.getInt8(6) / 127, yaw: d.getFloat32(7), pitch: d.getFloat32(11), sprint: (b & 1) !== 0, jump: (b & 2) !== 0, crouch: (b & 4) !== 0, dodge: (b & 8) !== 0 };
}
