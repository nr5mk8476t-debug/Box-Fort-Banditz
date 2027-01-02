// HAULING (RB38.1, Blake: "If an object is enormous on the ground, it should remain enormous while being transported"; RB38.2: all of it, not just its middle). A thing too big to pick up is dragged along the ground at its own
// size: beside you and a little ahead in the open, where you can see past it, and trailing behind you like something on a rope where there's no room for that (a doorway, an aisle, a corner).
//   It has a place of its own in the world. Each step it tries to get to where it should be round you, turning and sliding, and EVERY CORNER of it must stay clear of whatever is solid: nothing is drawn in through a wall.
//   It stands on the ground under IT, not under you: jump, and it stays where it is.
//   Where it can't follow, you lose hold of it (`lost`), and it stands where it stuck, for anybody. Off a ledge it falls.
// It is a RULE, not physics: nothing can fling it, and it can't push you. The host works it out (Sim, once a step); your own machine works out yours the same way, so it moves the moment you do.
import { footSd, nearBoxes, type ArenaLayout, type Box } from "../../../shared/src/arena.js";
import { LOOT } from "./loot.js";
import { inPlot } from "./forts.js";
import { MAP, YARD } from "./scene.js";

export const HAUL = {
  /** daylight between you and it (m) */ gap: 0.5, /** (RB44) ... and this much more where there is plenty of room all round it, so that you can see what you have got hold of: you used to see one corner of a giant duck, behind the map. It is drawn in again, quickly, before anything narrow */ ahead: 0.48, spare: 0.42, reachOut: 1.3, drawIn: 5,
  /** how fast it comes round after you (a share a second), and on wheels, which are happier going straight; and the most it swings and turns (radians a second) */ follow: 5.5, wheels: 3.6, swing: 4.2, spin: 5,
  /** a step or kerb this high is no trouble; how fast it goes up and down one (m/s); dropped by more than this under its middle, it goes over the edge */ step: 0.42, rise: 3.5, sink: 5, ledge: 1.4,
  /** this much further off than it should be, for this long (or this much at once), and you've lost hold of it */ slack: 0.35, strain: 0.7, snap: 1.1,
  /** and if you are this far above or below it */ height: 2.3,
  /** how soon it changes its mind about which side of you to be (s) */ settle: 0.35,
};
/** (RB39) a big loose thing standing across a drop of more than `tilt` slides downhill at `slide` m/s until all of it is on one level */
export const STAIR = { tilt: 0.2, slide: 1.7 };
/** these have wheels of their own: quicker than dragging, slower to turn, and they rumble */
const WHEELED = new Set(["cement_mixer", "copper_barrow", "air_compressor", "pressure_washer", "tool_chest", "cable_drum", "flight_case", "fur_rail", "popcorn_cart", "the_commuter", "the_third_wheel", "mid_life_crisis", "the_executive_chair", "generator", "camera_trunk", "film_processor", /* (RB39.2: a posh shop wheels things about) */ "clock_safe", "watch_cabinet", "dough_mixer", "pastry_case", "choc_fountain"]);
export const onWheels = (kind: number): boolean => WHEELED.has(LOOT[kind]?.id);
export const hauled = (kind: number): boolean => LOOT[kind]?.carry === "drag";
/** where it is, which way it faces, and what the rule remembers from one step to the next */
export interface Haul { x: number; y: number; z: number; yaw: number;
  /** which side of you it is making for, and how long it has been wanting another */ side: number; want: number; wait: number; /** how long it has been left behind (s) */ strain: number;
  /** (RB44) how far it is held out (0 to 1) */ out?: number;
  /** what it stood in when you took hold of it (its shelf, its plinth): that doesn't stop it coming out */ free: Box[] | null; /** where you were last step */ px: number; pz: number;
  /** set when you've lost it: it caught on something, or went over an edge */ lost?: "stuck" | "fell" }
const wrap = (d: number) => { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
/** a long thing is hauled by its end, so its narrow way is what has to fit through a door */
const endOn = (kind: number): number => (LOOT[kind].size[0] > LOOT[kind].size[2] * 1.1 ? Math.PI / 2 : 0);
/** how far round to your right: far enough that its near edge clears the middle of your view, whatever its size */
export const haulSide = (kind: number): number => { const s = LOOT[kind].size, half = Math.max(s[0], s[2]) / 2; return Math.max(0.55, Math.min(1.15, Math.asin(Math.min(0.95, (half + 0.12) / (half + HAUL.gap))))); };
/** how far its middle is from yours with nothing in the way */
export const haulReach = (kind: number): number => HAUL.gap + Math.max(LOOT[kind].size[0], LOOT[kind].size[2]) / 2;

// ---- its footprint against the city's
const OUT = { x: 0, z: 0 };
/** How far this footprint (middle x, z; turned by yaw; half sizes) is into a box, and the shortest way out of it (OUT). 0 = clear. */
export function inInto(b: Box, x: number, z: number, yaw: number, hw: number, hd: number): number {
  const s = Math.sin(yaw), c = Math.cos(yaw); let best = Infinity, ox = 0, oz = 0;
  // (its own two sides: across is (c, -s), along is (s, c); and the box's sides: a rectangle's two, or each side of an angled one)
  const test = (nx: number, nz: number, lo: number, hi: number): boolean => { const r = hw * Math.abs(nx * c - nz * s) + hd * Math.abs(nx * s + nz * c), m = x * nx + z * nz, up = hi - (m - r), dn = m + r - lo; if (up <= 1e-6 || dn <= 1e-6) return false; if (up < best) { best = up; ox = nx; oz = nz; } if (dn < best) { best = dn; ox = -nx; oz = -nz; } return true; };
  if (!b.poly) {
    const w = b.w / 2, d = b.d / 2;
    if (!test(1, 0, b.x - w, b.x + w) || !test(0, 1, b.z - d, b.z + d)) return 0;
    for (const [nx, nz] of [[c, -s], [s, c]]) { const m = b.x * nx + b.z * nz, r = w * Math.abs(nx) + d * Math.abs(nz); if (!test(nx, nz, m - r, m + r)) return 0; }
  } else {
    const P = b.poly, span = (nx: number, nz: number) => { let lo = Infinity, hi = -Infinity; for (const p of P) { const v = p[0] * nx + p[1] * nz; if (v < lo) lo = v; if (v > hi) hi = v; } return test(nx, nz, lo, hi); };
    if (!span(c, -s) || !span(s, c)) return 0;
    for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l > 1e-6 && !span((B[1] - A[1]) / l, -(B[0] - A[0]) / l)) return 0; }
  }
  OUT.x = ox; OUT.z = oz; return best;
}
/** what could stop it, out of what is near: solid between a step up from its base and its top */
function stops(near: readonly Box[], y: number, tall: number, free: readonly Box[] | null, out: Box[]): Box[] {
  out.length = 0; for (const b of near) if (b.y + b.h / 2 > y + HAUL.step && b.y - b.h / 2 < y + tall - 0.02 && !free?.includes(b)) out.push(b); return out;
}
const hits = (l: readonly Box[], x: number, z: number, yaw: number, hw: number, hd: number, skin = 0.004): boolean => { for (const b of l) if (inInto(b, x, z, yaw, hw, hd) > skin) return true; return false; };
/** Is the whole of this thing, standing here, clear of everything solid? (For the rule, the tests and whatever puts big things into the world.) */
export function footClear(arena: ArenaLayout, kind: number, x: number, y: number, z: number, yaw: number, pad = 0): boolean {
  const s = LOOT[kind].size; return !hits(stops(nearBoxes(arena, x, z, Math.hypot(s[0], s[2]) / 2 + pad), y, s[1], null, []), x, z, yaw, s[0] / 2 + pad, s[2] / 2 + pad);
}
/** the highest thing it would stand on, no higher than `top`: under its middle, or under any of its corners */
function under(near: readonly Box[], x: number, z: number, yaw: number, hw: number, hd: number, top: number, middle = false): number {
  let g = 0; const s = Math.sin(yaw), c = Math.cos(yaw);
  for (let i = middle ? 4 : 0; i < 5; i++) { const a = i === 4 ? 0 : (i & 1 ? 0.85 : -0.85) * hw, b = i === 4 ? 0 : (i & 2 ? 0.85 : -0.85) * hd, px = x + a * c + b * s, pz = z - a * s + b * c;
    for (const o of near) { const t = o.y + o.h / 2; if (t > g && t <= top && (o.poly ? footSd(o, px, pz).d < 0.02 : Math.abs(px - o.x) < o.w / 2 && Math.abs(pz - o.z) < o.d / 2)) g = t; } }
  return g;
}
/** (RB39) Is it standing ACROSS a drop (half on one stair and half on the next, say)? Which way is down (OUT), and by how much the floor under its corners differs. Flat ground, or all of it on one step: 0. */
function slope(near: readonly Box[], x: number, z: number, yaw: number, hw: number, hd: number, top: number): number {
  const s = Math.sin(yaw), c = Math.cos(yaw); let lo = Infinity, hi = -Infinity, gx = 0, gz = 0;
  for (let i = 0; i < 4; i++) { const a = (i & 1 ? 0.85 : -0.85) * hw, b = (i & 2 ? 0.85 : -0.85) * hd, ox = a * c + b * s, oz = -a * s + b * c, px = x + ox, pz = z + oz; let g = 0;
    for (const o of near) { const t = o.y + o.h / 2; if (t > g && t <= top && (o.poly ? footSd(o, px, pz).d < 0.02 : Math.abs(px - o.x) < o.w / 2 && Math.abs(pz - o.z) < o.d / 2)) g = t; }
    if (g < lo) lo = g; if (g > hi) hi = g; gx += g * ox; gz += g * oz; }
  const l = Math.hypot(gx, gz); if (l < 1e-6) return 0; OUT.x = -gx / l; OUT.z = -gz / l; return hi - lo;
}
/** you've just taken hold of it, where it stands */
export function haulFrom(it: { x: number; y: number; z: number; yaw: number }, m: { x: number; z: number }): Haul { return { x: it.x, y: it.y, z: it.z, yaw: it.yaw, side: 0, want: 0, wait: 0, strain: 0, free: null, px: m.x, pz: m.z }; }

const NEAR: Box[] = [], SOLID: Box[] = [];
export function haulStep(arena: ArenaLayout, h: Haul, m: { x: number; y: number; z: number; yaw: number }, kind: number, dt: number, mine = -1): Haul {
  const S = LOOT[kind].size, hw = S[0] / 2, hd = S[2] / 2, off = endOn(kind), near = haulReach(kind), half = near - HAUL.gap, most = near + HAUL.ahead; let full = near + HAUL.ahead * (h.out ?? 0);
  const vx = dt > 0 ? clamp((m.x - h.px) / dt, -9, 9) : 0, vz = dt > 0 ? clamp((m.z - h.pz) / dt, -9, 9) : 0; const wx = h.px, wz = h.pz; h.px = m.x; h.pz = m.z;
  // (every box that anything below could touch)
  const reach = most + half + 1.4 + HAUL.spare, all = nearBoxes(arena, m.x, m.z, reach); NEAR.length = 0; for (const b of all) if (Math.abs(b.x - m.x) < reach + b.w / 2 && Math.abs(b.z - m.z) < reach + b.d / 2) NEAR.push(b);
  if (!h.free) h.free = NEAR.filter((b) => b.y + b.h / 2 > h.y + 0.02 && b.y - b.h / 2 < h.y + S[1] && inInto(b, h.x, h.z, h.yaw, hw, hd) > 0.004);
  else if (h.free.length) h.free = h.free.filter((b) => inInto(b, h.x, h.z, h.yaw, hw, hd) > 0.004);
  const l = stops(NEAR, h.y, S[1], h.free, SOLID);
  // (nor over a rival's fence line, unless you're in there yourself: nobody posts a piano through a locked gate)
  const plot = (x: number, z: number) => MAP === "city" ? YARD.forts.findIndex((f) => inPlot(f, x, z, -0.1)) : -1, here = plot(m.x, m.z), was = plot(h.x, h.z);
  const over = (x: number, z: number, yaw: number) => { if (MAP !== "city") return false; const s = Math.sin(yaw), c = Math.cos(yaw); for (let i = 0; i < 4; i++) { const a = i & 1 ? hw : -hw, b = i & 2 ? hd : -hd, p = plot(x + a * c + b * s, z - a * s + b * c); if (p >= 0 && p !== mine && p !== here && p !== was) return true; } return false; };
  const bad = (x: number, z: number, yaw: number) => hits(l, x, z, yaw, hw, hd) || over(x, z, yaw);
  // ---- which side of you: to your right and a little ahead if the whole of it fits there, now and a third of a second on; else the left; else behind you, like something on a rope
  let now = Math.atan2(h.x - m.x, h.z - m.z); const side = haulSide(kind), ax = m.x + vx * 0.3, az = m.z + vz * 0.3;
  const fits = (o: number) => { const a = m.yaw + o, s = Math.sin(a), c = Math.cos(a); return !bad(m.x + s * near, m.z + c * near, a + off) && !bad(ax + s * near, az + c * near, a + off); };
  const going = Math.hypot(vx, vz) > 0.8, trail = going ? wrap(Math.atan2(-vx, -vz) - m.yaw) : wrap(now - m.yaw), room = fits(side) ? 1 : fits(-side) ? 2 : 3;
  if (h.side === 0) h.side = room; else if (room !== h.side) { if (h.want !== room) { h.want = room; h.wait = 0; } h.wait += dt; if (room > h.side || h.wait > HAUL.settle) { h.side = room; h.wait = 0; } } else h.want = room;
  // (RB44: held out in front where there's room to spare all round it, here and half a second on; drawn in the moment there isn't)
  { const o = h.side === 1 ? side : -side, s = Math.sin(m.yaw + o), c = Math.cos(m.yaw + o), pad = HAUL.spare, free = (x: number, z: number) => !hits(l, x + s * most, z + c * most, m.yaw + o + off, hw + pad, hd + pad) && !over(x + s * most, z + c * most, m.yaw + o + off), open = h.side < 3 && m.y - h.y < 0.3 && free(m.x, m.z) && free(m.x + vx * 0.5, m.z + vz * 0.5); h.out = clamp((h.out ?? 0) + (open ? HAUL.reachOut : -HAUL.drawIn) * dt, 0, 1); full = near + HAUL.ahead * h.out; }
  // (beside you it is carried along with you; behind you it is only pulled)
  let r0 = Math.hypot(h.x - m.x, h.z - m.z); if (h.side < 3 && Math.hypot(m.x - wx, m.z - wz) < 0.5) { now = Math.atan2(h.x - wx, h.z - wz); r0 = Math.hypot(h.x - wx, h.z - wz); }
  const to = m.yaw + (h.side === 1 ? side : h.side === 2 ? -side : trail), k = 1 - Math.exp(-dt * (onWheels(kind) ? HAUL.wheels : HAUL.follow));
  const da = clamp(wrap(to - now) * k, -HAUL.swing * dt, HAUL.swing * dt), a = now + da;
  // (on a rope: never further than it should be; nearer, it is eased out, or pushed if you walk into it)
  const r = r0 > full ? full : Math.max(r0 + (full - r0) * k, Math.min(full, half * 0.6 + 0.3));
  const tx = m.x + Math.sin(a) * r, tz = m.z + Math.cos(a) * r, dy = wrap((a + off - h.yaw) * 2) / 2, ty = h.yaw + clamp(dy * k * 1.6, -HAUL.spin * dt, HAUL.spin * dt);
  // ---- and there, a hand's breadth at a time, sliding along whatever it meets
  const mx = tx - h.x, mz = tz - h.z, mt = ty - h.yaw, n = Math.min(12, Math.max(1, Math.ceil(Math.max(Math.hypot(mx, mz), Math.abs(mt) * Math.hypot(hw, hd)) / 0.09)));
  // (what it stood in to begin with may be left, but never gone deeper into: it can't come out on the other side)
  const free = h.free!, deepIn = free.map((b) => inInto(b, h.x, h.z, h.yaw, hw, hd));
  const settle = (x: number, z: number, yaw: number): boolean => {
    for (let i = 0; i < 5; i++) { let deep = 0.004, ox = 0, oz = 0; for (const b of l) { const d = inInto(b, x, z, yaw, hw, hd); if (d > deep) { deep = d; ox = OUT.x; oz = OUT.z; } } if (!ox && !oz) break; if (deep > 0.3) return false; x += ox * (deep + 0.001); z += oz * (deep + 0.001); }
    if (bad(x, z, yaw)) return false; for (let i = 0; i < free.length; i++) { const d = inInto(free[i], x, z, yaw, hw, hd); if (d > deepIn[i] + 0.004) return false; deepIn[i] = d; } h.x = x; h.z = z; h.yaw = yaw; return true;
  };
  for (let i = 0; i < n; i++) { const sx = mx / n, sz = mz / n, st = mt / n; if (!settle(h.x + sx, h.z + sz, h.yaw + st) && !settle(h.x + sx, h.z + sz, h.yaw) && !settle(h.x + sx, h.z, h.yaw) && !settle(h.x, h.z + sz, h.yaw)) settle(h.x, h.z, h.yaw + st); }
  // ---- on the ground that is under it
  const g = under(NEAR, h.x, h.z, h.yaw, hw, hd, h.y + HAUL.step);
  if (g >= h.y) h.y = Math.min(g, h.y + HAUL.rise * dt); else h.y = Math.max(g, h.y - HAUL.sink * dt);
  h.lost = undefined;
  if (h.y - under(NEAR, h.x, h.z, h.yaw, hw, hd, h.y + HAUL.step, true) > HAUL.ledge) h.lost = "fell";
  const left = Math.hypot(h.x - m.x, h.z - m.z) - full; h.strain = left > HAUL.slack ? h.strain + dt : 0;
  if (!h.lost && (left > HAUL.snap || h.strain > HAUL.strain || Math.abs(m.y - h.y) > HAUL.height)) h.lost = "stuck";
  return h;
}

/** let go of it: this is where it stands from now on (on the ground, facing the way it did) */
export function haulRest(arena: ArenaLayout, kind: number, it: { x: number; y: number; z: number; yaw: number }): number {
  const s = LOOT[kind].size, g = under(nearBoxes(arena, it.x, it.z, Math.hypot(s[0], s[2]) / 2 + 0.2), it.x, it.z, it.yaw, s[0] / 2, s[2] / 2, it.y + HAUL.step); return g;
}
/** Somewhere near here that the whole of a big thing can stand, on the same floor, with nothing solid between: the nearest there is, or null. (What comes out of a dumpster, or off somebody's shelf.) */
export function roomFor(arena: ArenaLayout, kind: number, x: number, y: number, z: number, yaw: number, from = 0, ok: (x: number, z: number) => boolean = () => true): { x: number; z: number; yaw: number } | null {
  for (let r = from; r < from + 2.6; r += 0.3) for (let i = 0; i < (r ? 12 : 1); i++) { const a = yaw + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (!ok(px, pz)) continue;
    for (const t of [yaw, yaw + Math.PI / 2, a, a + Math.PI / 2]) if (footClear(arena, kind, px, y, pz, t, 0.05) && Math.abs(under(nearBoxes(arena, px, pz, 2), px, pz, t, LOOT[kind].size[0] / 2, LOOT[kind].size[2] / 2, y + HAUL.step) - y) < 0.3 && !crossed(arena, x, z, px, pz, y + 0.6)) return { x: px, z: pz, yaw: t }; }
  return null;
}
const crossed = (arena: ArenaLayout, x0: number, z0: number, x1: number, z1: number, y: number): boolean => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / 0.1); for (let i = 1; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; for (const b of nearBoxes(arena, x, z, 0.1)) if (Math.abs(b.y - y) < b.h / 2 && footSd(b, x, z).d < 0) return true; } return false; };

/** One step of a big thing on its own (shoved, or over an edge): it falls and slides as the whole of itself, never through anything. The same answers as `stepItem`, which is for things the size of a ball */
export function stepBig(arena: ArenaLayout, kind: number, b: { x: number; y: number; z: number; vx: number; vy: number; vz: number; rot: number; spin: number; resting: boolean }, dt: number): { impact: number; outOfBounds: boolean } {
  const S = LOOT[kind].size, hw = S[0] / 2, hd = S[2] / 2, near = nearBoxes(arena, b.x, b.z, Math.hypot(hw, hd) + 1), res = { impact: 0, outOfBounds: false }, was = b.y;
  // (half over an edge, its middle with nothing under it: it slides off, and only falls once it is clear)
  const mid = under(near, b.x, b.z, b.rot, hw, hd, was + 0.05, true); let off: Box | null = null; for (const o of near) { const t = o.y + o.h / 2; if (t > mid + HAUL.ledge && t < was + 0.05 && t > was - 0.3 && inInto(o, b.x, b.z, b.rot, hw, hd) > 0) off = o; }
  if (off) { const f = footSd(off, b.x, b.z); b.x += f.nx * 3 * dt; b.z += f.nz * 3 * dt; b.vx = f.nx * 1.5; b.vz = f.nz * 1.5; b.vy = 0; return res; }
  b.vy -= 24 * dt; const l = stops(near, b.y, S[1], null, []), inside = hits(l, b.x, b.z, b.rot, hw, hd), n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vz) * dt / 0.08));
  if (!inside) for (let i = 0; i < n; i++) { const x = b.x + b.vx * dt / n, z = b.z + b.vz * dt / n; if (!hits(l, x, b.z, b.rot, hw, hd)) b.x = x; else { res.impact = Math.max(res.impact, Math.abs(b.vx)); b.vx = 0; } if (!hits(l, b.x, z, b.rot, hw, hd)) b.z = z; else { res.impact = Math.max(res.impact, Math.abs(b.vz)); b.vz = 0; } } else b.vx = b.vz = 0;
  b.y += b.vy * dt; const fast = Math.hypot(b.vx, b.vz), g = under(near, b.x, b.z, b.rot, hw, hd, was + (b.vy < -1 ? 0.05 : HAUL.step), b.vy < -1);
  if (b.y <= g) { if (b.vy < 0) res.impact = Math.max(res.impact, -b.vy); b.y = g; b.vy = b.vy < -4 ? -b.vy * 0.15 : 0; const f = Math.max(0, 1 - 3.2 * dt); b.vx *= f; b.vz *= f;
    // (RB39, the review: "objects becoming lodged beneath stairs". Let go of on a staircase, a wide thing came to rest across three steps, part of it IN the ones above, and stayed there. Nothing rests across a
    //  drop now: it bumps on down, a step at a time, to the first place the whole of it stands level. It may leave whatever it has ended up in, never go into anything new.)
    const tilt = b.vy === 0 ? slope(near, b.x, b.z, b.rot, hw, hd, b.y + 0.05) : 0;
    if (tilt > STAIR.tilt) { const dx = OUT.x, dz = OUT.z, nx = b.x + dx * STAIR.slide * dt, nz = b.z + dz * STAIR.slide * dt, into = l.filter((o) => inInto(o, b.x, b.z, b.rot, hw, hd) <= 0.004);
      // (straight downhill if it can; else along whichever wall is in the way)
      for (const [mx, mz] of [[nx, nz], [nx, b.z], [b.x, nz]]) if ((mx !== b.x || mz !== b.z) && Math.hypot(mx - b.x, mz - b.z) > STAIR.slide * dt * 0.3 && !hits(into, mx, mz, b.rot, hw, hd)) { b.vx = (mx - b.x) / dt; b.vz = (mz - b.z) / dt; b.x = mx; b.z = mz; b.resting = false; return res; } }
    if (b.vy === 0 && fast < 0.3) { b.vx = b.vz = b.spin = 0; b.resting = true;
      // (RB39) and where it has come down a hand's breadth inside something (it fell off the open side of a staircase, against the steps): eased out the short way, if that way is clear
      const at = stops(near, b.y, S[1], null, []); for (let i = 0; i < 4; i++) { let deep = 0.004, ox = 0, oz = 0; for (const o of at) { const d = inInto(o, b.x, b.z, b.rot, hw, hd); if (d > deep) { deep = d; ox = OUT.x; oz = OUT.z; } } if ((!ox && !oz) || deep > 0.35) break; b.x += ox * (deep + 0.002); b.z += oz * (deep + 0.002); } } }
  const lim = arena.halfSize + 2; if (!Number.isFinite(b.x + b.y + b.z) || b.y < -5 || Math.abs(b.x) > lim || Math.abs(b.z) > lim) res.outOfBounds = true;
  return res;
}
