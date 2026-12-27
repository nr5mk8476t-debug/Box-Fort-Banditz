// RB38.1: HAULING (Blake: "If an object is enormous on the ground, it should remain enormous while being transported"). A thing too big to pick up is dragged along the ground at its own size, a little ahead of you and to one
// side, where you can see it and see past it. It trails after your turns, and swings round behind you where there's no room (a doorway, an aisle). It is a RULE for where it is, not a body on a rope: nothing can fling it, and
// nothing about it can push you. The host works it out (Sim, once a step); your own machine works out yours the same way, so it moves the moment you do.
import type { ArenaLayout } from "../../../shared/src/arena.js";
import { LOOT } from "./loot.js";
import { walled } from "./sim.js";
import { inPlot } from "./forts.js";
import { MAP, YARD } from "./scene.js";

/** `gap`: daylight between you and it (m); `follow`: how fast it comes round after you (a share a second), and on wheels, which are happier going straight */
export const HAUL = { gap: 0.5, follow: 5.5, wheels: 3.6 };
/** these have wheels of their own: quicker than dragging, slower to turn, and they rumble */
const WHEELED = new Set(["cement_mixer", "wheelbarrow", "air_compressor", "pressure_washer", "the_commuter", "the_third_wheel", "mid_life_crisis", "the_executive_chair", "generator"]);
export const onWheels = (kind: number): boolean => WHEELED.has(LOOT[kind]?.id);
export const hauled = (kind: number): boolean => LOOT[kind]?.carry === "drag";
/** which way it lies from you (radians, the world's), and how far off */
export interface Haul { a: number; r: number }
const turn = (d: number) => { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
/** how far round to your right: far enough that its near edge clears the middle of your view, whatever its size */
export const haulSide = (kind: number): number => { const s = LOOT[kind].size, half = Math.max(s[0], s[2]) / 2; return Math.max(0.55, Math.min(1.15, Math.asin(Math.min(0.95, (half + 0.12) / (half + HAUL.gap))))); };
/** how far its middle is from yours with nothing in the way */
export const haulReach = (kind: number): number => HAUL.gap + Math.max(LOOT[kind].size[0], LOOT[kind].size[2]) / 2;
export function haulStep(arena: ArenaLayout, h: Haul | undefined, m: { x: number; y: number; z: number; yaw: number }, kind: number, dt: number, mine = -1): Haul {
  const full = haulReach(kind), half = full - HAUL.gap, y = m.y + 0.5;
  // (room for it there: nothing solid between you and its far edge)
  const plot = (x: number, z: number) => MAP === "city" ? YARD.forts.findIndex((f) => inPlot(f, x, z, -0.1)) : -1, here = plot(m.x, m.z);
  // (nor over a rival's fence line, unless you're in there yourself: nobody posts a piano through a locked gate)
  const over = (x: number, z: number) => { const p = plot(x, z); return p >= 0 && p !== mine && p !== here; };
  const room = (a: number, r: number) => !over(m.x + Math.sin(a) * (r + half * 0.8), m.z + Math.cos(a) * (r + half * 0.8)) && !walled(arena, m.x, m.z, m.x + Math.sin(a) * (r + half * 0.8), m.z + Math.cos(a) * (r + half * 0.8), y);
  const side = haulSide(kind); let want = m.yaw + side, r = full; let found = false;
  for (const o of [side, 0.12, -side, 2.5, -2.5, Math.PI]) if (room(m.yaw + o, full)) { want = m.yaw + o; found = true; break; }
  if (!found) { want = m.yaw + Math.PI; r = 0.35; }
  if (!h) return { a: want, r };
  const k = 1 - Math.exp(-dt * (onWheels(kind) ? HAUL.wheels : HAUL.follow)); h.a += turn(want - h.a) * k; if (h.a > Math.PI * 4 || h.a < -Math.PI * 4) h.a = turn(h.a);
  // (part way round, a wall may be nearer than the two ends of the swing: it is drawn in close to you, never through)
  if (!room(h.a, h.r)) h.r = Math.max(0.3, h.r - dt * 9); else h.r += (r - h.r) * k;
  while (h.r > 0.3 && (over(m.x + Math.sin(h.a) * h.r, m.z + Math.cos(h.a) * h.r) || walled(arena, m.x, m.z, m.x + Math.sin(h.a) * h.r, m.z + Math.cos(h.a) * h.r, y))) h.r = Math.max(0.3, h.r - 0.15);
  return h;
}
