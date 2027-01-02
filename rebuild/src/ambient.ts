// PEOPLE IN THE STREET, drawn (the rules are sim/crowd.ts): only the passers-by near the camera are handed to the view
// (a bean is the costly thing in a frame), each keeping the same bean from frame to frame.
import type { DrawPlayer } from "./render/view.js";
import { hasPaper, type Outfit } from "./render/bean.js";
import { Crowd, CROWD_COUNT, type WalkerAt } from "./sim/crowd.js";
import { FLAG } from "./net/codec.js";

// (A3) sixteen looks; a walker's number is spread across them so the two in a pair, and neighbours, differ
const OUTFITS: Outfit[] = ["keeper", "w0", "repair", "w1", "attendant", "w2", "posh", "w3", "w4", "hiker", "w5", "w6", "w7", "rocker", "w8", "w9", "w10", "w11", "w12", "w13", "w14", "w15", "w16", "w17", "w18", "w19"];
/** how many are drawn at once, and from how far */
export const AMBIENT = { most: 14, reach: 70, count: CROWD_COUNT };
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const SIDESTEP = 0.3, smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const all: (WalkerAt & { d: number; id: number })[] = Array.from({ length: CROWD_COUNT }, (_, id) => ({ x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0, mood: 0, doing: 0, d: 0, id }));
const near: (typeof all)[number][] = [];

/** (RB41) NOTICING THINGS: something has happened there. A few of whoever is near look round, or jump out of their skin (`big`), each at their own speed; the same person not twice in a while. Only how they are DRAWN: where they are is the host's business, as ever, and so is who is
 *  really frightened (`Crowd.scare`) */
const notes = Array.from({ length: CROWD_COUNT }, () => ({ from: -1e9, until: -1e9, again: -1e9, x: 0, z: 0, big: false })), faced = new Float32Array(CROWD_COUNT).fill(NaN); let lastTick = 0;
export function fuss(x: number, z: number, tick: number, big = false, reach = 11, most = 4) {
  let n = 0; for (const w of [...near].sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))) { const d = Math.hypot(w.x - x, w.z - z); if (d > reach || n >= most) break; const q = notes[w.id]; if (w.down || w.doing === 3 || tick < q.again || (!big && (w.id * 7 + (tick >> 6)) % 3 === 0)) continue;
    const late = Math.round(6 + d * 1.6 + (w.id % 5) * 3); q.from = tick + late; q.until = q.from + (big ? 100 : 75) + (w.id % 7) * 9; q.again = q.until + 420; q.x = x; q.z = z; q.big = big && d < 6; n++; }
}
/** (RB43.1) how high somebody has to go at this spot to get over what has parked there (m): 0 = nothing in the way. The game gives it the cars */
export let climb: (x: number, z: number) => number = () => 0; export const climbWith = (f: typeof climb) => { climb = f; };
/** Add the passers-by near (cx, cz) at this tick to the list of people to draw. */
export function ambient(crowd: Crowd, tick: number, cx: number, cz: number, into: DrawPlayer[], flags: number) {
  near.length = 0; const dt = Math.max(0, Math.min(0.1, (tick - lastTick) / 60)); lastTick = tick;
  for (const w of all) {
    crowd.at(w.id, tick, w);
    w.d = Math.hypot(w.x - cx, w.z - cz);
    if (w.d < AMBIENT.reach) near.push(w);
  }
  for (const w of all) if (w.d >= AMBIENT.reach) faced[w.id] = NaN;
  near.sort((p, q) => p.d - q.d);
  const many = Math.min(AMBIENT.most, near.length);
  for (let i = 0; i < many; i++) {
    const n = near[i]; let sx = 0, sz = 0;
    // (RB40) two people whose ways cross step round each other: each to their own right if they meet head on, away from the other if not. Only as they are DRAWN, and never further than SIDESTEP: the host, who decides who was hit, has them within a hand's breadth
    if (!n.down && n.doing !== 3) for (let j = 0; j < many; j++) { const o = near[j]; if (j === i || o.down) continue; const dx = o.x - n.x, dz = o.z - n.z, d = Math.hypot(dx, dz); if (d >= 1.7) continue;
      if (n.speed > 0) { const fx = Math.sin(n.yaw), fz = Math.cos(n.yaw), meet = o.speed > 0 && fx * Math.sin(o.yaw) + fz * Math.cos(o.yaw) < -0.3, across = dx * fz - dz * fx; if (!meet && Math.abs(across) > 0.75) continue; const k = SIDESTEP * smooth(1.7, 0.6, d) * (meet ? 1 : across > 0 ? -1 : 1) * (meet || Math.abs(across) < 0.02 && n.id < o.id ? 1 : smooth(0, 0.08, Math.abs(across))); sx += fz * k; sz -= fx * k; }
      else if (o.speed === 0 && d < 0.6) { const a = d > 0.02 ? Math.atan2(dx, dz) : n.id * 2.4 + (n.id < o.id ? 0 : Math.PI); sx -= Math.sin(a) * (0.6 - d) / 2; sz -= Math.cos(a) * (0.6 - d) / 2; } }
    { const l = Math.hypot(sx, sz); if (l > SIDESTEP) { sx *= SIDESTEP / l; sz *= SIDESTEP / l; } }
    // (stood about or looking in a window: they look this way and that; chatting, they keep facing each other)
    let yaw = n.speed === 0 && !n.down && n.doing !== 4 && n.doing !== 5 ? n.yaw + Math.sin(tick * 0.021 + n.id * 1.7) * (n.doing === 2 ? 0.3 : n.doing === 6 ? 0.1 : 0.75) : n.yaw;
    const outfit = OUTFITS[(n.look * 7) % OUTFITS.length], q = notes[n.id], on = tick >= q.from && tick < q.until && !n.down; let glance = 0, hop = 0;
    if (on) { const a = Math.atan2(q.x - n.x, q.z - n.z), off = turn(a - yaw); if (n.speed === 0 && n.doing !== 5) yaw += off; else glance = Math.max(-1.25, Math.min(1.25, -off)); /* (a bone turns the other way round from the map: `aside` in render/world.ts) */ if (q.big) hop = Math.max(0, Math.sin(Math.min(1, (tick - q.from) / 18) * Math.PI)) * 0.22; }
    // (RB41: nobody spins on the spot: they come round, quicker the further there is to go)
    { const was = faced[n.id]; if (Number.isNaN(was) || n.down || dt === 0 && Math.abs(turn(yaw - was)) > 2.8) faced[n.id] = yaw; else faced[n.id] = was + turn(yaw - was) * Math.min(1, dt * 9); yaw = faced[n.id]; }
    // (RB43.1) held up by a car, or by ducks: they stand; look at a watch; and then shake a fist at whoever is driving. One who has had enough goes over the bonnet
    const w = n.wait ?? 0; let arms: [number, number, number, number] | undefined, lean: number | undefined; if (w > 1.6 && !n.down) { const k = (w + (n.id % 5) * 0.4) % 5.2; if (k > 1.4 && k < 2.9) { arms = [-1.25, -0.5, 0, 0.1]; lean = 0.1; glance = 0.2; } else if (k > 3.2 && w > 3) { arms = [0, 0.1, -2.3 + Math.sin(tick * 0.42) * 0.35, 0.2]; lean = 0.08; } }
    if (!n.down && !w && n.speed > 0) { const up = climb(n.x, n.z); if (up > 0) { hop = Math.max(hop, up); arms = [-1.9, 0.5, -1.9, 0.5]; } }
    into.push({ slot: n.look % 4, x: n.x + sx, y: hop, z: n.z + sz, yaw, pitch: 0, speed: n.speed, flags: n.down ? flags | FLAG.knocked : flags, held: 0, me: false, connected: true, outfit, key: 1000 + n.id, pose: { mood: on && q.big ? "scared" : n.mood === 1 ? "scared" : n.mood === 2 || w > 3 ? "angry" : "calm", glance, ...(arms ? { arms, lean } : {}), sit: n.doing === 5 && !n.down, read: n.doing === 6 && !on && !n.down && hasPaper(outfit) } });
  }
}
