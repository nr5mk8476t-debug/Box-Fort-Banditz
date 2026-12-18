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
  for (let i = 0; i < Math.min(AMBIENT.most, near.length); i++) {
    const n = near[i];
    // (stood about or looking in a window: they look this way and that; chatting, they keep facing each other)
    const yaw = n.speed === 0 && !n.down && n.doing !== 4 ? n.yaw + Math.sin(tick * 0.021 + n.id * 1.7) * (n.doing === 2 ? 0.3 : 0.75) : n.yaw;
    into.push({ slot: n.look % 4, x: n.x, y: 0, z: n.z, yaw, pitch: 0, speed: n.speed, flags: n.down ? flags | FLAG.knocked : flags, held: 0, me: false, connected: true, outfit: OUTFITS[(n.look * 7) % OUTFITS.length], key: 1000 + n.id, pose: { mood: n.mood === 1 ? "scared" : n.mood === 2 ? "angry" : "calm" } });
  }
}
