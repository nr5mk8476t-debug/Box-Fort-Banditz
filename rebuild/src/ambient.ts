// PEOPLE IN THE STREET, drawn (the rules are sim/crowd.ts): only the passers-by near the camera are handed to the view
// (a bean is the costly thing in a frame), each keeping the same bean from frame to frame.
import type { DrawPlayer } from "./render/view.js";
import type { Outfit } from "./render/bean.js";
import { Crowd, CROWD_COUNT, type WalkerAt } from "./sim/crowd.js";
import { FLAG } from "./net/codec.js";

// (A3) sixteen looks; a walker's number is spread across them so the two in a pair, and neighbours, differ
const OUTFITS: Outfit[] = ["keeper", "w0", "repair", "w1", "attendant", "w2", "posh", "w3", "w4", "hiker", "w5", "w6", "w7", "rocker", "w8", "w9"];
/** how many are drawn at once, and from how far */
export const AMBIENT = { most: 14, reach: 70, count: CROWD_COUNT };
const SIDESTEP = 0.3, smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const all: (WalkerAt & { d: number; id: number })[] = Array.from({ length: CROWD_COUNT }, (_, id) => ({ x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0, mood: 0, doing: 0, d: 0, id }));
const near: (typeof all)[number][] = [];

/** Add the passers-by near (cx, cz) at this tick to the list of people to draw. */
export function ambient(crowd: Crowd, tick: number, cx: number, cz: number, into: DrawPlayer[], flags: number) {
  near.length = 0;
  for (const w of all) {
    crowd.at(w.id, tick, w);
    w.d = Math.hypot(w.x - cx, w.z - cz);
    if (w.d < AMBIENT.reach) near.push(w);
  }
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
    const yaw = n.speed === 0 && !n.down && n.doing !== 4 ? n.yaw + Math.sin(tick * 0.021 + n.id * 1.7) * (n.doing === 2 ? 0.3 : 0.75) : n.yaw;
    into.push({ slot: n.look % 4, x: n.x + sx, y: 0, z: n.z + sz, yaw, pitch: 0, speed: n.speed, flags: n.down ? flags | FLAG.knocked : flags, held: 0, me: false, connected: true, outfit: OUTFITS[(n.look * 7) % OUTFITS.length], key: 1000 + n.id, pose: { mood: n.mood === 1 ? "scared" : n.mood === 2 ? "angry" : "calm" } });
  }
}
