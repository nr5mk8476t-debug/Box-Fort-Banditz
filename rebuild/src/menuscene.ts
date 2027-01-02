// A3: THE LIVING MENU. Behind the Signpost menu the real city is drawn from a slow camera, with its traffic and
// pedestrians, and every so often something ridiculous happens in view (Blake: "a lightweight scripted scene system...
// anticipation and a payoff... do not run a full multiplayer simulation simply to animate the menu").
//
// Nothing here is simulated. The cars and pedestrians come from the same clock formulas a match uses (`carAt`,
// `Crowd.at`), run on the menu's own clock. A GAG is a pure function of the seconds since it began: it puts a few
// actors and props where the script says for that moment. Stop calling it and it is gone: nothing to clean up but
// the props it leaves lying about ("litter"), which go at the next camera cut.
import { SQUARE } from "./sim/square.js";
import type { View, DrawPlayer, DrawItem } from "./render/view.js";
import type { Outfit } from "./render/bean.js";
import { FLAG } from "./net/codec.js";
import { LOOT } from "./sim/loot.js";
import { carAt, beatAt, CAR_COUNT, CARS, type CarAt } from "./sim/cars.js";
import type { Crowd } from "./sim/crowd.js";
import { ambient } from "./ambient.js";
import { FORK } from "./sim/gear.js";
import { sfx, sfxAt, sfxPlaced, type Weight } from "./audio.js";

type V3 = [number, number, number];
export type Sky = "day" | "dusk" | "night";
/** One camera move. `stage` is a strip of ground in view, clear of the menu's signs, that the gags play along:
 *  from `a` to `b` (the simulation's x and z). */
export interface Shot { name: string; from: V3; to: V3; look: V3; lookTo: V3; fov: number; stage: { a: [number, number]; b: [number, number] }; /** too far off for a gag to read (its props would not be drawn) */ far?: boolean }

export const MENU = {
  /** seconds a camera move lasts, and the fade between two */
  shot: 26, fade: 0.45,
  /** seconds of quiet between gags (Blake: one "every 15-30 seconds, with quieter periods"); the first comes sooner */
  gap: [15, 30] as [number, number], first: 5,
  /** how loud the scene's own sounds are under the music */
  mix: 0.42,
};

// The shots were composed by eye from screenshots (tests/rb-mainmenu-shots.mjs draws the start, middle and end of each).
// The menu's signs cover the left third, so each looks at something right of centre.
export const SHOTS: Shot[] = [
  SQUARE ? { name: "the clock tower", from: [47, 4.6, -3.4], to: [40, 5, -2.6], look: [0, 5.4, -9], lookTo: [0, 5.6, -8.5], fov: 54, stage: { a: [11, 0], b: [33, 0] } }
  : { name: "the market and the forts", from: [47, 4.4, -19], to: [41, 5.2, -9], look: [-2, 3.2, 2], lookTo: [-4, 3, 6], fov: 58, stage: { a: [9, 0], b: [33, 0] } },
  { name: "over the box forts", from: [-46, 21, 40], to: [-34, 18, 50], look: SQUARE ? [8, 3, -10] : [4, 0, -4], lookTo: SQUARE ? [14, 3, -6] : [8, 0, 2], fov: 50, stage: { a: [0, 9], b: [0, 33] } },
  { name: "outside RIVET HARDWARE", from: [10.5, 3.4, -33], to: [8.5, 4, -40], look: [-3, 3, -58], lookTo: [-3.5, 3, -63], fov: 62, stage: { a: [-6.3, -68], b: [-6.3, -40] } },
  { name: "outside BASS & DISORDER", from: [109, 3.2, 68], to: [103, 3.7, 67], look: [86, 3, 83], lookTo: [84, 3, 84], fov: 60, stage: { a: [76, 78.3], b: [104, 78.3] } },
  { name: "the east avenue", from: [45, 5.6, -2.5], to: [52, 6.4, -1.5], look: [95, 2, 3], lookTo: [100, 2, 4], fov: 56, stage: { a: [98, 0], b: [60, 0] } },
  { name: "a rooftop over the skyline", from: [-30, 34, -74], to: [-18, 36, -80], look: SQUARE ? [-14, 6, 0] : [10, 6, 0], lookTo: SQUARE ? [-11, 6, 4] : [16, 6, 6], fov: 52, stage: { a: [0, -33], b: [0, -9] }, far: true },
];

const G0 = FLAG.connected | FLAG.grounded;
const kindOf = (id: string) => Math.max(0, LOOT.findIndex((k) => k.id === id));
const ease = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
/** a thrown thing's height: up at `v` m/s from `y0`, never below `floor` */
const arc = (t: number, v: number, y0: number, floor = 0) => Math.max(floor, y0 + v * t - 4.9 * t * t);

/** What a gag draws with for one frame. Distances are metres along the stage from its `a` end; `side` is to the
 *  right of that direction. */
interface Crate { x: number; y: number; z: number; yaw: number; roll: number }
export class Stage {
  L = 1; ax = 0; az = 0; ux = 0; uz = 1; yawF = 0; cam: V3 = [0, 0, 0]; camYaw = 0;
  players: DrawPlayer[] = []; extras: DrawPlayer[] = []; items: DrawItem[] = [];
  /** props a gag has finished with, left where they fell until the next camera cut (one entry a prop) */
  litter = new Map<number, DrawItem>();
  fork: { x: number; z: number; yaw: number; y: number } | null = null;
  /** cardboard boxes (the view's own instanced mesh), and the ones left lying about */
  crates: Crate[] = []; crateLitter = new Map<number, Crate>();
  private done = new Set<string>();
  constructor(readonly view: View) {}
  set(s: Shot) { const [ax, az] = s.stage.a, [bx, bz] = s.stage.b; this.ax = ax; this.az = az; this.L = Math.hypot(bx - ax, bz - az); this.ux = (bx - ax) / this.L; this.uz = (bz - az) / this.L; this.yawF = Math.atan2(this.ux, this.uz); }
  begin() { this.done.clear(); }
  /** the props left lying about are cleared away (a camera cut) */
  sweep() { this.litter.clear(); this.crateLitter.clear(); }
  clear() { this.players.length = 0; this.extras.length = 0; this.items.length = 0; this.crates.length = 0; this.fork = null; }
  /** a cardboard box on the stage; `rest` = it has landed and stays until the camera cuts */
  crate(n: number, d: number, side: number, y: number, yaw = 0, roll = 0, rest = false) { const [x, z] = this.at(d, side), c = { x, y, z, yaw, roll }; if (rest) this.crateLitter.set(n, c); else this.crates.push(c); }
  /** a box in the arms of whoever stands at `d, side` facing `yaw` */
  crateHeld(d: number, side: number, yaw: number, y = 0.8, reach = 0.5) { const [x, z] = this.at(d, side); this.crates.push({ x: x + Math.sin(yaw) * reach, y, z: z + Math.cos(yaw) * reach, yaw, roll: 0 }); }
  /** the world place `d` metres along and `side` metres to the right (right of (ux, uz) is (uz, -ux)) */
  at(d: number, side = 0): [number, number] { return [this.ax + this.ux * d + this.uz * side, this.az + this.uz * d - this.ux * side]; }
  /** a heading: 1 = toward `b`, -1 = back toward `a` */
  yaw(dir = 1) { return dir >= 0 ? this.yawF : this.yawF + Math.PI; }
  /** facing the camera from a place */
  toCam(x: number, z: number) { return Math.atan2(this.cam[0] - x, this.cam[2] - z); }
  bandit(slot: number, d: number, side: number, yaw: number, o: { speed?: number; flags?: number; held?: boolean; y?: number; mood?: "calm" | "scared" | "angry" | "dizzy" } = {}) {
    const [x, z] = this.at(d, side);
    this.players.push({ slot, x, y: o.y ?? 0, z, yaw, pitch: 0, speed: o.speed ?? 0, flags: o.flags ?? G0, held: o.held ? 1 : 0, me: false, connected: true, pose: o.mood ? { mood: o.mood } : undefined });
    return { x, z };
  }
  extra(key: number, outfit: Outfit, d: number, side: number, yaw: number, o: { speed?: number; flags?: number; mood?: "calm" | "scared" | "angry" | "dizzy"; look?: number } = {}) {
    const [x, z] = this.at(d, side);
    this.extras.push({ slot: o.look ?? key % 4, x, y: 0, z, yaw, pitch: 0, speed: o.speed ?? 0, flags: o.flags ?? G0, held: 0, me: false, connected: true, outfit, key: 3000 + key, pose: { mood: o.mood ?? "calm" } });
    return { x, z };
  }
  /** a prop at a world place (`n` keeps it the same thing from frame to frame) */
  prop(n: number, kind: number, x: number, y: number, z: number, yaw = 0, rest = false) { const it = { id: 60000 + n, kind, x, y, z, yaw, hidden: false, inMyHands: false }; if (rest) this.litter.set(n, it); else this.items.push(it); }
  /** a prop on the stage */
  thing(n: number, kind: number, d: number, side: number, y: number, yaw = 0, rest = false) { const [x, z] = this.at(d, side); this.prop(n, kind, x, y, z, yaw, rest); }
  /** a prop in the arms of whoever stands at `d, side` facing `yaw` */
  carried(n: number, kind: number, d: number, side: number, yaw: number, y = 0.95, reach = 0.5) { const [x, z] = this.at(d, side); this.prop(n, kind, x + Math.sin(yaw) * reach, y, z + Math.cos(yaw) * reach, yaw); }
  /** run `fn` the first frame at or after `when` (a sound, a puff of stars, a punch) */
  once(tag: string, t: number, when: number, fn: () => void) { if (t >= when && !this.done.has(tag)) { this.done.add(tag); if (!this.past) fn(); } }
  /** (RB43.4) this picture was come into half-way: what has happened already isn't heard all at once */ past = false;
  /** a sound from a place on the stage, as the camera hears it, kept under the music */
  /** how loud (the menu keeps its gags under the music; the tutorial is the music) */ mix = MENU.mix;
  sound(d: number, side: number, fn: () => void, weight: Weight = "ambient") { const [x, z] = this.at(d, side); sfxPlaced(0, this.mix, () => sfxAt(x - this.cam[0], z - this.cam[2], this.camYaw, fn, weight)); }
  stars(d: number, side: number, y = 1.1, n = 8, hex = 0xffe02e) { const [x, z] = this.at(d, side); this.view.burst(x, y, z, n, hex, 1.1); }
  punch(slot: number) { this.view.cue(slot, "punch"); }
  cheer(slot: number) { this.view.cue(slot, "cheer"); }
}

const TV = kindOf("crt_tv"), TOILET = kindOf("golden_toilet"), TYRE = kindOf("car_tyre"), PIANO = kindOf("grand_piano"), PEEL = kindOf("trick_peel");
const KNOCK = G0 | FLAG.knocked;
/** A gag: draw the moment `t` seconds in. Returns false once it is over. `hit` = something landed (the logo wobbles). */
export type Gag = (s: Stage, t: number, hit: () => void) => boolean;

/** 1. A bandit legs it with an enormous television; the one chasing him gets it anyway. */
const tvChase: Gag = (s, t, hit) => {
  const v = 5.6, dTrip = s.L * 0.5, tTrip = (dTrip + 3) / v, dTv = dTrip + 2.3;
  const tPick = (dTv - 0.6 + 7.5) / v, up = tTrip + 1.5;
  // the one with the telly
  if (t < tTrip) { s.bandit(2, -3 + v * t, 0, s.yaw(), { speed: v, held: true }); s.carried(1, TV, -3 + v * t, 0, s.yaw()); }
  else if (t < up) s.bandit(2, dTrip + Math.min(0.9, (t - tTrip) * 3), 0, s.yaw(), { flags: KNOCK });
  else s.bandit(2, dTrip + 0.9 + 6 * (t - up), 0, s.yaw(), { speed: 6, mood: "angry" });
  s.once("trip", t, tTrip, () => { s.sound(dTrip, 0, () => { sfx.tumble(); sfx.knockdown(); }); s.stars(dTrip, 0); hit(); });
  // the telly: thrown ahead as he goes over, then lying there
  if (t >= tTrip && t < tPick) { const k = Math.min(1, (t - tTrip) / 0.55); s.thing(1, TV, dTrip + 0.5 + (dTv - dTrip - 0.5) * k, 0.5, arc(t - tTrip, 2.6, 0.95), s.yaw() + k * 0.8); }
  // the one behind: scoops it up without breaking stride, and keeps going
  const dC = t < tPick ? -7.5 + v * t : dTv - 0.6 + 5.6 * Math.max(0, t - tPick - 0.3);
  s.bandit(0, dC, 0.5, s.yaw(), { speed: t >= tPick && t < tPick + 0.3 ? 0 : v, held: t >= tPick, flags: t >= tPick && t < tPick + 0.3 ? G0 | FLAG.crouching : G0 });
  if (t >= tPick) s.carried(1, TV, dC, 0.5, s.yaw());
  s.once("yoink", t, tPick, () => s.sound(dTv, 0.5, () => sfx.grab()));
  return dC < s.L + 4 || dTrip + 0.9 + 6 * (t - up) < s.L + 4;
};

/** 2. A cop chases a bandit with THE GOLDEN TOILET. The bandit has thought ahead. */
const copChase: Gag = (s, t, hit) => {
  const vb = 5.8, vc = 6.2, dPeel = s.L * 0.5, tDrop = (dPeel + 3) / vb, tSlip = (dPeel + 9) / vc, up = tSlip + 1.7;
  s.once("oi", t, 0.2, () => s.sound(0, 0, () => sfx.whistle(), "threat"));
  if (t >= tDrop && t < tSlip) s.thing(2, PEEL, dPeel, 0, 0.02);
  // the cop: flat out, then flat
  if (t < tSlip) s.extra(1, "cop", -9 + vc * t, 0, s.yaw(), { speed: vc, mood: "angry" });
  else if (t < up) s.extra(1, "cop", dPeel + Math.min(2.2, (t - tSlip) * 5), 0, s.yaw(), { flags: KNOCK });
  else s.extra(1, "cop", dPeel + 2.2 + 5.4 * (t - up), 0, s.yaw(), { speed: 5.4, mood: "angry" });
  s.once("slip", t, tSlip, () => { s.sound(dPeel, 0, () => { sfx.tumble(); sfx.knockdown(); sfx.fart(0.7); }); s.stars(dPeel + 1, 0); hit(); });
  // the bandit: stops to admire it, then is away
  const dStop = -3 + vb * tSlip, wait = 1.1, dB = t < tSlip ? -3 + vb * t : t < tSlip + wait ? dStop : dStop + 6.4 * (t - tSlip - wait);
  const look = t >= tSlip + 0.15 && t < tSlip + wait;
  s.bandit(1, dB, 0.4, look ? s.yaw(-1) : s.yaw(), { speed: t >= tSlip && t < tSlip + wait ? 0 : vb, held: true });
  s.carried(2 + 10, TOILET, dB, 0.4, look ? s.yaw(-1) : s.yaw(), 0.7, 0.55);
  s.once("ha", t, tSlip + 0.4, () => s.sound(dStop, 0.4, () => sfx.npcVoice(1.5, 0.8)));
  return dPeel + 2.2 + 5.4 * (t - up) < s.L + 4;
};

/** 3. A stolen forklift with far too many boxes, and KEV, who would like it back. */
const forkRun: Gag = (s, t, hit) => {
  const v = 3.5, d = -5 + v * t, yaw = s.yaw(), [fx, fz] = s.at(d, 0);
  s.fork = { x: fx, z: fz, yaw, y: 0 };
  s.bandit(3, d, 0, yaw, { y: FORK.seatY, flags: G0 | FLAG.crouching });
  s.once("honk", t, 0.6, () => s.sound(d, 0, () => sfx.honk(), "threat"));
  if (Math.floor(t / 0.24) !== Math.floor((t - 1 / 60) / 0.24)) s.sound(d, 0, () => sfx.chug(0.7, 1.1));
  const dDrop = s.L * 0.5, tDrop = (dDrop + 5) / v;
  for (let i = 0; i < 5; i++) {
    const sway = Math.sin(t * 2.6 + i * 0.7) * 0.035 * i, top = i === 4;
    if (top && t >= tDrop) { const k = t - tDrop, kk = Math.min(k, 0.75); s.crate(20 + i, dDrop + 1.3 - Math.min(1.4, k * 2.4), Math.min(0.9, k * 1.6), arc(kk, 1.2, 0.2 + i * 0.4), yaw + kk * 2, kk * 4, k > 0.75); }
    else s.crate(20 + i, d + 1.5, sway, 0.2 + i * 0.4, yaw + sway * 3);
  }
  // KEV, on foot, gaining slowly, until the box
  const vk = 3.9, tHit = (dDrop + 13) / vk, up = tHit + 1.6, dBox = dDrop - 0.1;
  const dK = t < tHit ? -13 + vk * t : t < up ? dBox : dBox + vk * (t - up);
  s.extra(2, "driver", dK, t < tHit ? 0.3 : 0.9, yaw, { speed: t < tHit || t >= up ? vk : 0, flags: t >= tHit && t < up ? KNOCK : G0, mood: "angry" });
  s.once("kev", t, 1.2, () => s.sound(dK, 0, () => sfx.npcVoice(0.7, 1, true)));
  s.once("trip", t, tHit, () => { s.sound(dBox, 0.9, () => { sfx.tumble(); sfx.impact("cardboard", 9); }); s.stars(dBox, 0.9); hit(); });
  return d < s.L + 5 || dK < s.L + 4;
};

/** 4. A runaway tyre, and three pedestrians who have seen it. */
const tyreRun: Gag = (s, t, hit) => {
  const vt = 6.6, vp = 4.7, dT = -6 + vt * t;
  let hop = 0, alive = false;
  for (let i = 0; i < 3; i++) {
    const d0 = 2 + i * 2.6, tCatch = (d0 + 6) / (vt - vp), dCatch = d0 + vp * tCatch, caught = i < 2 && t >= tCatch;
    const side = (i - 1) * 0.7;
    if (caught) { s.extra(10 + i, i === 1 ? "posh" : "attendant", dCatch + Math.min(1.2, (t - tCatch) * 4), side, s.yaw(), { flags: KNOCK, look: i }); if (t - tCatch < 0.5) hop = Math.max(hop, arc(t - tCatch, 3, 0)); }
    else { s.extra(10 + i, i === 1 ? "posh" : i ? "keeper" : "attendant", d0 + vp * t, side, s.yaw(), { speed: vp, mood: "scared", look: i }); if (d0 + vp * t < s.L + 4) alive = true; }
    if (i < 2) s.once("bowl" + i, t, tCatch, () => { s.sound(dCatch, side, () => { sfx.punchPlayer(); sfx.knockdown(); sfx.npcVoice(1.2 + i * 0.3, 1, true); }); s.stars(dCatch, side); hit(); });
  }
  s.once("eek", t, 0.4, () => s.sound(4, 0, () => sfx.scream(0.8, 1.2)));
  s.thing(30, TYRE, dT, 0, hop, s.yaw() + Math.PI / 2);
  return alive || dT < s.L + 5;
};

/** 5. Two bandits fight over a box. A third has a better idea. */
const boxFight: Gag = (s, t) => {
  const c = s.L * 0.5, v = 5.5, tMeet = (c + 3 - 0.75) / v;
  const tTake = tMeet + 3.4, tSee = tTake + 1.5, tGo = tSee + 0.7;
  // the two: in from either end, then at each other
  const run = (slot: number, dir: number) => {
    const home = c - dir * 0.75;
    if (t < tMeet) { s.bandit(slot, dir > 0 ? -3 + v * t : s.L + 3 - (s.L + 3 - home) * (t / tMeet), dir * 0.1, s.yaw(dir), { speed: v }); return; }
    if (t < tSee) { s.bandit(slot, home + Math.sin(t * 9 + slot) * 0.08, 0, s.yaw(dir), { mood: "angry" }); return; }
    if (t < tGo) { s.bandit(slot, home, 0, s.yaw(1), { mood: "scared" }); return; }
    s.bandit(slot, home + 6 * (t - tGo), slot ? 0.6 : -0.3, s.yaw(1), { speed: 6, mood: "angry" });
  };
  run(0, 1); run(1, -1);
  if (t >= tMeet && t < tSee) { const n = Math.floor((t - tMeet) / 0.42); s.once("p" + n, t, tMeet + n * 0.42, () => { s.punch(n % 2); s.sound(c, 0, () => (n % 3 ? sfx.punchWhoosh() : sfx.punchPlayer(0.6))); }); }
  // the third: strolls up, helps himself, strolls off; then doesn't stroll
  const vw = 2.1, tIn = tTake - (c + 3) / vw, dW = t < tTake ? -3 + vw * Math.max(0, t - tIn) : t < tGo ? c + vw * (t - tTake) : c + vw * (tGo - tTake) + 6.6 * (t - tGo);
  if (t >= tIn) s.bandit(2, dW, 1.1, s.yaw(), { speed: t < tGo ? vw : 6.6, held: t >= tTake, mood: t >= tGo ? "scared" : "calm" });
  if (t < tTake) s.crate(40, c + (t >= tMeet ? Math.sin(t * 9) * 0.16 : 0), 0, t >= tMeet ? 0.75 : 0, s.yaw() + 0.3);
  else s.crateHeld(dW, 1.1, s.yaw());
  s.once("take", t, tTake, () => s.sound(c, 1, () => sfx.pocket()));
  s.once("hey", t, tSee, () => s.sound(c, 0, () => { sfx.npcVoice(0.9, 1, true); sfx.npcVoice(1.3, 1, true); }));
  return dW < s.L + 4 || c + 6 * (t - tGo) < s.L + 4;
};

/** 6. A belly slide across the road, with a stack of boxes at the end of it. */
const slideCrash: Gag = (s, t, hit) => {
  const dS = s.L * 0.66, v = 6.6, dDive = dS - 7, tDive = (dDive + 3) / v, vs = 7.4, tHit = tDive + 7 / vs, up = tHit + 1.5;
  if (t < tDive) s.bandit(3, -3 + v * t, 0, s.yaw(), { speed: v });
  else if (t < tHit) s.bandit(3, dDive + vs * (t - tDive), 0, s.yaw(), { speed: vs, flags: G0 | FLAG.sliding });
  else if (t < up) s.bandit(3, dS + 0.4, 0, s.yaw(), { flags: KNOCK });
  else s.bandit(3, dS + 0.4 + 2 * (t - up), 0, s.yaw(), { speed: 2, mood: "dizzy" });
  s.once("dive", t, tDive, () => s.sound(dDive, 0, () => sfx.slide()));
  s.once("crash", t, tHit, () => { s.sound(dS, 0, () => { sfx.bonk(); sfx.impact("cardboard", 12); sfx.crash(0.5); }); s.stars(dS, 0, 1.2, 12); hit(); });
  // six boxes: three, two, one; then everywhere
  for (let i = 0; i < 6; i++) {
    const row = i < 3 ? 0 : i < 5 ? 1 : 2, col = i < 3 ? i - 1 : i < 5 ? i - 3.5 : 0;
    if (t < tHit) { s.crate(50 + i, dS + 0.9, col * 0.6, row * 0.4, s.yaw() + (i % 2 ? 0.12 : -0.08)); continue; }
    const k = t - tHit, fwd = 2.4 + (i % 3) * 1.3, out = (col + (i % 2 ? 0.4 : -0.4)) * 2.2, air = 0.9 + (i % 3) * 0.22, kk = Math.min(k, air);
    s.crate(50 + i, dS + 0.9 + fwd * kk, col * 0.6 + out * kk, arc(kk, 4.2 + (i % 2), row * 0.4), s.yaw() + i * 0.2 + kk * (3 + i), k > air ? 0 : kk * (5 + i), k > air);
  }
  return t < up + 3.5;
};

/** 7. Sneaking a grand piano past a police officer. It nearly works. */
const sneak: Gag = (s, t, hit) => {
  const dC = s.L * 0.5, v = 2.1, away = s.yawF + Math.PI / 2, toStage = away + Math.PI;
  const d1 = dC - 4.5, t1 = (d1 + 3) / v, hold = 1.9, d2 = dC + 3.5, t2 = t1 + hold + (d2 - d1) / v, tRun = t2 + 0.8;
  // the cop: his back to the road, a look round, back again, and then a proper look
  const turn = (from: number, k: number) => from + Math.PI * ease(k);
  let cy = away, cd = dC, cside = 2.6, cv = 0;
  if (t >= t1 && t < t1 + hold) cy = t < t1 + 0.35 ? turn(away, (t - t1) / 0.35) : t < t1 + hold - 0.35 ? toStage : turn(toStage, (t - (t1 + hold - 0.35)) / 0.35);
  else if (t >= t2 && t < tRun) cy = turn(away, (t - t2) / 0.3);
  else if (t >= tRun) { cv = 5.9; cd = dC + cv * (t - tRun) * 0.92; cside = Math.max(0.3, 2.6 - (t - tRun) * 3); cy = s.yaw(); }
  s.extra(3, "cop", cd, cside, cy, { speed: cv, mood: t >= t2 ? "angry" : "calm" });
  // the bandit: creeping, frozen, creeping, caught, gone
  const frozen = (t >= t1 && t < t1 + hold) || (t >= t2 && t < tRun);
  const dB = t < t1 ? -3 + v * t : t < t1 + hold ? d1 : t < t2 ? d1 + v * (t - t1 - hold) : t < tRun ? d2 : d2 + 5.2 * (t - tRun);
  s.bandit(1, dB, 0, s.yaw(), { speed: frozen ? 0 : t >= tRun ? 5.2 : v, flags: t < tRun ? G0 | FLAG.crouching : G0, held: true, mood: t >= t2 ? "scared" : "calm" });
  s.carried(60, PIANO, dB, 0, s.yaw(), 0.35, 1.5);
  s.once("oi", t, t2 + 0.3, () => { s.sound(dC, 2.6, () => sfx.whistle(), "threat"); s.stars(dC, 2.6, 2.1, 5, 0xff5a3c); hit(); });
  s.once("clonk", t, tRun, () => s.sound(d2, 0, () => sfx.riff("piano", 0.5)));
  return dB < s.L + 6 || cd < s.L + 4;
};

/** 8. A cardboard tower, and the extremely proud bandit who built it. */
const tower: Gag = (s, t, hit) => {
  const dT = s.L * 0.5, side = 1.7, v = 3, tAt = (dT - 1.2 + 3) / v, tPlace = tAt + 0.5, tProud = tPlace + 0.9, tLean = tProud + 1.8, tFall = tLean + 1.4, N = 7;
  const [tx, tz] = s.at(dT, 0);
  const face = s.toCam(tx, tz);
  if (t < tAt) { s.bandit(0, -3 + v * t, side - 0.4, s.yaw(), { speed: v, held: true }); s.crateHeld(-3 + v * t, side - 0.4, s.yaw()); }
  else if (t < tProud) s.bandit(0, dT - 1.2, side - 0.4, s.yaw(), {});
  else if (t < tFall + 0.45) s.bandit(0, dT - 0.2, 0, face, {});
  else s.bandit(0, dT - 0.2, 0, face, { flags: KNOCK });
  s.once("yes1", t, tProud + 0.4, () => { s.punch(0); s.sound(dT, 0, () => sfx.npcVoice(1.3, 0.8)); });
  s.once("yes2", t, tProud + 1.0, () => s.punch(0));
  s.once("creak", t, tLean, () => s.sound(dT, side, () => sfx.slapWindup(1.2)));
  s.once("down", t, tFall + 0.45, () => { s.sound(dT, 0, () => { sfx.impact("cardboard", 12); sfx.tumble(); sfx.knockdown(); }); s.stars(dT - 0.2, 0, 1.3, 12); hit(); });
  for (let i = 0; i <= N; i++) {
    if (i === N && t < tPlace) continue; // (the last one is still in his arms)
    const lean = t < tLean ? Math.sin(t * 2) * 0.004 * i : Math.min(1, (t - tLean) / (tFall - tLean)) ** 2 * 0.085 * i;
    if (t < tFall) { s.crate(70 + i, dT, side - lean * i * 0.55, i * 0.4, s.yaw() + (i % 2 ? 0.12 : -0.1)); continue; }
    const k = t - tFall, air = 0.3 + i * 0.075, kk = Math.min(k, air), base = side - 0.085 * i * i * 0.55;
    s.crate(70 + i, dT + (i % 2 ? 0.5 : -0.5) * kk * i * 0.4, base - (1.2 + i * 0.5) * kk, arc(kk, 0.5, i * 0.4), s.yaw() + kk * (2 + i), k > air ? 0 : kk * (3 + i), k > air);
  }
  return t < tFall + 3.6;
};

export const GAGS: { name: string; play: Gag }[] = [
  { name: "the telly chase", play: tvChase }, { name: "the cop and the golden toilet", play: copChase }, { name: "the stolen forklift", play: forkRun },
  { name: "the runaway tyre", play: tyreRun }, { name: "the box fight", play: boxFight }, { name: "the belly slide", play: slideCrash },
  { name: "the piano and the policeman", play: sneak }, { name: "the cardboard tower", play: tower },
];

export class MenuScene {
  readonly stage: Stage;
  sky: Sky = "day";
  /** the menu's own clock, in simulation ticks (60 a second): what the traffic and the pedestrians run on */
  tick: number;
  shot = 0; private shotT = 0;
  gag = -1; private gagT = 0; private lastGag = -1; private nextGag = MENU.first;
  private cars: CarAt[] = Array.from({ length: CAR_COUNT }, () => ({ x: 0, z: 0, yaw: 0, colour: 0 }));
  private cop: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 };
  private horn = 9;
  /** tests hold these still */
  frozen: { shot?: number; k?: number; gag?: number; t?: number } | null = null;
  onHit: () => void = () => {};
  onCut: (fading: boolean) => void = () => {};
  /** plays: how many gags have run (returning players get a different order: it starts from the visit count) */
  played = 0;
  constructor(private view: View, private crowd: Crowd, private opts: { visit: number; reduced: () => boolean; sounds: () => boolean }) {
    this.stage = new Stage(view);
    this.tick = 4000 + opts.visit * 977;
    this.shot = opts.visit % SHOTS.length;
    this.lastGag = (opts.visit * 3) % GAGS.length;
    this.stage.set(SHOTS[this.shot]);
    view.touring = true; view.stream.holds = SHOTS.flatMap((s) => [s.from, s.to]).map((p) => ({ x: p[0], z: -p[2] })); // (RB27.1: every shop a camera cut can land beside is kept loaded while the menu is up)
  }
  /** a match is starting: only what is near the player matters now */
  leave() { this.view.touring = false; this.view.stream.holds = []; }
  setSky(sky: Sky) { this.sky = sky; this.view.setSky(sky); }
  /** One frame: the camera, the city's own life, and the gag if one is on. Fills the lists it is given. */
  frame(dt: number, players: DrawPlayer[], items: DrawItem[], extras: DrawPlayer[]) {
    const s = this.stage, f = this.frozen, still = this.opts.reduced();
    this.tick += dt * 60;
    // ---- the camera
    if (f?.shot !== undefined && f.shot !== this.shot) { this.shot = f.shot % SHOTS.length; s.set(SHOTS[this.shot]); s.sweep(); this.shotT = 0; }
    this.shotT += dt;
    if (!f && this.gag < 0 && this.shotT > MENU.shot) this.cut();
    const sh = SHOTS[this.shot], k = f?.k ?? (still ? 0.5 : ease(Math.min(1, this.shotT / MENU.shot)));
    const L = (a: V3, b: V3, i: number) => a[i] + (b[i] - a[i]) * k;
    s.cam = [L(sh.from, sh.to, 0), L(sh.from, sh.to, 1), L(sh.from, sh.to, 2)];
    const look: V3 = [L(sh.look, sh.lookTo, 0), L(sh.look, sh.lookTo, 1), L(sh.look, sh.lookTo, 2)];
    s.camYaw = Math.atan2(look[0] - s.cam[0], look[2] - s.cam[2]);
    this.view.lookFrom(s.cam[0], s.cam[1], s.cam[2], look[0], look[1], look[2], sh.fov);
    // ---- the city's own life: traffic, a patrol car, pedestrians
    for (let i = 0; i < CAR_COUNT; i++) carAt(i, this.tick, this.cars[i]);
    this.view.drawCars(this.cars);
    beatAt(0, (this.tick / 60) * CARS.speed, this.cop);
    this.view.drawPolice([{ x: this.cop.x, z: this.cop.z, yaw: this.cop.yaw, lights: false }], this.tick * (1000 / 60));
    const c = this.view.camera.position;
    ambient(this.crowd, Math.floor(this.tick), c.x, -c.z, extras, G0);
    if (this.opts.sounds() && (this.horn -= dt) <= 0) { // (a far-off horn now and then: the city, under the music)
      this.horn = 14 + Math.random() * 18;
      const car = this.cars[Math.floor(Math.random() * CAR_COUNT)];
      sfxPlaced(0, MENU.mix * 0.7, () => sfxAt((car.x - s.cam[0]) * 0.5, (car.z - s.cam[2]) * 0.5, s.camYaw, () => sfx.honk(), "ambient"));
    }
    // ---- the gag
    s.clear();
    if (f?.gag !== undefined) { if (this.gag !== f.gag) { this.gag = f.gag; s.begin(); s.sweep(); } const was = this.gagT; this.gagT = f.t ?? this.gagT + dt; if (this.gagT < was) { s.sweep(); s.begin(); } }
    else if (this.gag < 0) { if ((this.nextGag -= dt) <= 0 && this.shotT < MENU.shot - 4 && !SHOTS[this.shot].far) this.start(this.pick()); }
    else this.gagT += dt;
    if (this.gag >= 0) {
      const quiet = !this.opts.sounds();
      const on = quiet ? sfxMuted(() => GAGS[this.gag].play(s, this.gagT, this.onHit)) : GAGS[this.gag].play(s, this.gagT, this.onHit);
      if (!on && f?.gag === undefined) { s.clear(); this.gag = -1; this.played++; this.nextGag = MENU.gap[0] + Math.random() * (MENU.gap[1] - MENU.gap[0]); }
    }
    for (const p of s.players) players.push(p);
    for (const e of s.extras) extras.push(e);
    for (const i of s.items) items.push(i);
    for (const i of s.litter.values()) items.push(i);
    this.view.drawForklift(s.fork);
    for (const c of s.crateLitter.values()) s.crates.push(c);
    this.view.drawCrates(s.crates);
    // ---- the fade across a cut
    const fading = !f && this.shotT < MENU.fade && this.cuts > 0;
    if (fading !== this.wasFading) { this.wasFading = fading; this.onCut(fading); }
  }
  private wasFading = false; private cuts = 0;
  private pick(): number { let g = (this.lastGag + 1 + Math.floor(Math.random() * (GAGS.length - 1))) % GAGS.length; if (g === this.lastGag) g = (g + 1) % GAGS.length; return g; }
  start(g: number) { this.gag = g % GAGS.length; this.lastGag = this.gag; this.gagT = 0; this.stage.begin(); }
  private cut() { this.cuts++; this.shot = (this.shot + 1) % SHOTS.length; this.shotT = 0; this.stage.set(SHOTS[this.shot]); this.stage.sweep(); }
  /** Gameplay is starting: put away everything the menu drew. */
  stop() { this.stage.clear(); this.stage.sweep(); this.gag = -1; this.view.drawForklift(null); this.view.drawCrates([]); this.view.drawCars([]); this.view.drawPolice([], 0); }
  state() { return { cam: [...this.stage.cam], shotT: this.shotT, shot: this.shot, name: SHOTS[this.shot].name, gag: this.gag, gagName: this.gag >= 0 ? GAGS[this.gag].name : "", t: this.gagT, played: this.played, actors: this.stage.players.length + this.stage.extras.length, props: this.stage.items.length + this.stage.litter.size + this.stage.crates.length, sky: this.sky }; }
}
/** run a gag's frame with its sounds swallowed (the sound is off, or the page is in the background) */
function sfxMuted<T>(fn: () => T): T { let r!: T; sfxPlaced(0, 0, () => { r = fn(); }); return r; }
