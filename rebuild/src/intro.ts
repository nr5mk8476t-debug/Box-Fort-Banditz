// RB43.3: THE TUTORIAL'S SEVEN PICTURES. Nothing here is the match: the city is the stage set it is standing in (the host has stopped the clock), the actors are drawn and nothing more, and each scene is a pure function of the seconds since it began, so it can be skipped, seen again, or come into half-way.
import { FLAG } from "./net/codec.js"; import { LOOT } from "./sim/loot.js"; import { Stage } from "./menuscene.js"; import { PLACED, YARD } from "./sim/scene.js"; import { doorPoints, toWorld, toYaw } from "./sim/shops.js"; import { CELL } from "./sim/station.js"; import { fortFrame, stashLayout } from "./sim/forts.js"; import { MERCHANTS, padOf, type Trade } from "./sim/square.js"; import { BIT } from "./sim/gear.js"; import { MATCH } from "./sim/tune.js"; import { WEALTH, saleValue } from "./sim/wealth.js"; import { sfx } from "./audio.js"; import type { SceneDef } from "./sim/tutorial.js";
export type Cam = [number, number, number, number, number, number, number];
/** what goes on the screen besides the picture (premiere.ts writes it): a tag over the action, a bar, a price going up, the forts */
export interface Extra { tag?: string; /** green for safely banked, red for not yet */ good?: boolean; bar?: [number, string]; pop?: string; fort?: number; cash?: number; done?: boolean; parts?: [string, number][]; big?: string }
export interface Ctx { s: Stage; slot: number; /** the one who spoils everything */ rival: number; reduced: boolean }
const G0 = FLAG.connected | FLAG.grounded, KNOCK = G0 | FLAG.knocked, kind = (id: string) => Math.max(0, LOOT.findIndex((k) => k.id === id)), TV = kind("big_telly"), DRILL = kind("power_drill"), ease = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
const shop = (id: string) => PLACED.find((p) => p.plan.id === id);
/** a strip of stage straight out of a shop's front door: d = 0 is the threshold, and it goes toward the street */
function doorway(s: Stage, id: string, far = 12): { u: number; v: number } | null { const p = shop(id); if (!p) return null; const d = p.plan.doors.find((q) => q.kind === "entrance") ?? p.plan.doors[0], q = doorPoints(p.plan, d), [x0, z0] = toWorld(p, ...q.inside), [x1, z1] = toWorld(p, ...q.outside), l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; s.set({ name: id, from: [0, 0, 0], to: [0, 0, 0], look: [0, 0, 0], lookTo: [0, 0, 0], fov: 50, stage: { a: [mx, mz], b: [mx + ux * far, mz + uz * far] } }); return { u: ux, v: uz }; }
const from = (s: Stage, d: number, side: number, y: number, ld: number, lside: number, ly: number, fov: number): Cam => { const [x, z] = s.at(d, side), [lx, lz] = s.at(ld, lside); return [x, y, z, lx, ly, lz, fov]; };
/** a big thing being dragged backwards out of somewhere: whoever it is looks the way they're going, and leans */
function drag(s: Stage, slot: number, n: number, k: number, d: number, side: number, dir: number, speed: number, t: number) { const w = LOOT[k].size, back = 0.62 + w[2] / 2; s.bandit(slot, d, side, s.yaw(dir), { speed }); const me = s.players[s.players.length - 1]; me.pose = { toward: Math.PI, lean: 0.16 }; s.thing(n, k, d - dir * back, side, Math.abs(Math.sin(t * 11)) * (speed > 0.2 ? 0.03 : 0), s.yaw(dir)); }

const welcome = (c: Ctx, t: number): [Cam, Extra] => { const k = ease(Math.max(0, t - 4.6) / 3.4), f = YARD.forts[c.slot] ?? YARD.forts[0]; return [[mix(-44, -30, k), mix(19, 13, k), mix(40, 46, k), mix(2, f.x * 0.3, k), 3, mix(-6, f.z * 0.3, k), 50], {}]; };

const loot = (c: Ctx, t: number): [Cam, Extra] => {
  const { s, slot } = c; doorway(s, "stan"); const ex: Extra = {};
  // in he goes; out with something small; it is gone into a pocket before he has stopped walking; in again; and out backwards with a television
  if (t < 1.1) s.bandit(slot, 6.4 - t * 6.2, 0, s.yaw(-1), { speed: 5.2 });
  else if (t >= 1.5 && t < 3.0) { const d = -0.6 + Math.min(1, (t - 1.5) / 0.9) * 2.6, here = t < 2.35; s.bandit(slot, d, 0, s.yaw(1), { speed: t < 2.4 ? 3 : 0, held: here, mood: "calm" }); const me = s.players[s.players.length - 1]; if (here) s.carried(1, DRILL, d, 0, s.yaw(1), 1.05, 0.48); else me.pose = { arms: [-0.2, 0.3, 0.35 + Math.sin(t * 9) * 0.1, 0.5], lean: 0.05 }; s.once("bag", t, 2.35, () => { s.sound(d, 0, () => { sfx.grab(0.9); setTimeout(() => sfx.pocket(), 170); }); s.stars(d + 0.3, -0.2, 0.8, 7); }); if (!here) { ex.tag = "IN A POCKET"; ex.good = true; } }
  else if (t >= 3.0 && t < 3.6) s.bandit(slot, 2 - (t - 3) * 5, 0, s.yaw(-1), { speed: 4.6 });
  else if (t >= 4.1) { const d = -0.2 + (t - 4.1) * 1.75; drag(s, slot, 2, TV, d, 0, 1, 1.9, t); s.once("drag", t, 4.15, () => s.sound(0.5, 0, () => sfx.dragged("big_telly", "electronic", false, 1))); for (let k = 1; k < 4; k++) s.once("drag" + k, t, 4.15 + k * 0.8, () => s.sound(2, 0, () => sfx.scrape("paving", 3.5))); ex.tag = "TOO BIG FOR A POCKET: DRAG IT"; }
  if (t > 4.5) s.extra(7, "w1", 3.4, 3.4, s.yawF - Math.PI / 2, { mood: "scared", look: 1 });
  const k = ease(t / 7.6); return [from(s, mix(8.2, 7.2, k), mix(-3.6, -2.8, k), 2.2, mix(1.0, 1.9, k), 0.2, 1.05, 48), ex];
};

const police = (c: Ctx, t: number): [Cam, Extra] => {
  const { s, slot } = c, CUT = 4.3;
  if (t < CUT) { doorway(s, "stan"); // out he comes with the telly; the shopkeeper; a whistle; he lets go of it and legs it along the pavement
    const tSee = 0.9, v = 5.9; if (t < tSee) drag(s, slot, 3, TV, 1.2 + t * 1.5, 0, 1, 1.9, t); else { s.thing(3, TV, 1.55, 0, 0, s.yaw(1)); const k = Math.max(0, t - tSee - 0.35), run = k * v; s.bandit(slot, 2.55 + Math.min(1, k * 2) * 0.8, -run, k > 0 ? s.yawF - Math.PI / 2 : s.yaw(-1), { speed: k > 0 ? v : 0, mood: "scared" }); }
    if (t > 0.45) s.extra(1, "hivis", -0.1 + Math.min(1, (t - 0.45) * 3) * 0.7, 0.1, s.yaw(1), { mood: "angry" }); if (t > 0.9) { const b = s.extras[s.extras.length - 1]; b.pose = { mood: "angry", arms: [-2.5 + Math.sin(t * 22) * 0.25, 0.3, -2.5 + Math.cos(t * 22) * 0.25, 0.3] }; }
    s.once("hey", t, 0.6, () => { s.sound(0, 0, () => sfx.npcVoice(0.9, 1, true)); s.stars(0.5, 0, 2.2, 5, 0xff5a3c); }); s.once("oi", t, 1.25, () => s.sound(3, 5, () => sfx.whistle(), "threat"));
    if (t > 1.2) { const d = -7.5 + (t - 1.2) * 6.5; s.extra(2, "cop", 3.5, -d, s.yawF - Math.PI / 2, { speed: 6.3, mood: "angry" }); const e = d - 2.4 - Math.sin(t) * 0.3; s.extra(3, "cop3", 4.3, -e, s.yawF - Math.PI / 2, { speed: 6.1, mood: "angry" }); if (t > 2) s.once("boots", t, 2, () => s.sound(3, 0, () => sfx.chatter())); }
    const pan = ease((t - 1.3) / 2.6); return [from(s, 6.9, mix(-1.2, -4.6, pan), 2.3, mix(1.6, 2.6, pan), mix(-0.4, -7.2, pan), 1.15, 60), t > 1.3 ? { tag: "WANTED ★★" } : {}]; }
  const st = shop("police")!, T = t - CUT, [bx, bz] = toWorld(st, 2.0, 14.95), [cx, cz] = toWorld(st, 3.3, 11.4), [gx, gz] = toWorld(st, 3.5, 13.3); s.once("clang", T, 0.05, () => { sfx.impact("metal", 13, 0.9); setTimeout(() => sfx.hinge(), 120); });
  s.players.push({ slot, x: bx, y: 0, z: bz, yaw: toYaw(0, -1, st), pitch: 0, speed: 0, flags: G0, held: 0, me: false, connected: true, pose: { mood: "scared", arms: [-1.5, -0.1, -1.5, -0.1], lean: 0.1, glance: Math.sin(t * 2.2) * 0.5 } }); s.extras.push({ slot: 0, x: gx, y: 0, z: gz, yaw: toYaw(-0.1, -1, st), pitch: 0, speed: 0, flags: G0, held: 0, me: false, connected: true, outfit: "cop", key: 3010, pose: { mood: "calm", arms: [0.35, 0.75, 0.35, 0.75], lean: -0.1 } });
  const [lx, lz] = toWorld(st, 2.6, CELL.v0); return [[cx, 1.65, cz, lx, 1.2, lz, 54 - Math.min(4, T * 2)], { tag: "NICKED. THEY KEEP THE LOOT" }];
};

const bank = (c: Ctx, t: number): [Cam, Extra] => {
  const { s, slot } = c, f = fortFrame(YARD.forts[slot]), p = YARD.forts[slot], IN = 2.5, FULL = 5.1, [ax, az] = f.at(0, 11.5), [bx, bz] = f.at(0, 0); s.set({ name: "home", from: [0, 0, 0], to: [0, 0, 0], look: [0, 0, 0], lookTo: [0, 0, 0], fov: 50, stage: { a: [ax, az], b: [bx, bz] } });
  const stop = 8.6, d = Math.min(stop, 1 + (t / IN) * (stop - 1)), lay = stashLayout(1, slot, p, [TV]).shown[0]?.at; const ex: Extra = {};
  if (t < FULL) { drag(s, slot, 4, TV, d, 0, 1, t < IN ? 2.6 : 0, t); if (t >= IN) s.players[s.players.length - 1].pose = { toward: undefined, arms: [0.3, 0.7, 0.3, 0.7], glance: Math.sin(t * 2.6) * 0.8 }; for (let k = 0; k < 3; k++) s.once("dr" + k, t, 0.2 + k * 0.8, () => s.sound(3, 0, () => sfx.scrape("paving", 3.5)));
    if (t < IN) ex.tag = d < 4 ? "CARRYING IT. NOT YOURS YET" : "THROUGH THE GATE..."; else { const k = (t - IN) / (FULL - IN); ex.bar = [k, `BANKING · ${Math.max(0, Math.ceil(MATCH.bank * (1 - k)))}s`]; for (let n = 0; n < 5; n++) s.once("tick" + n, t, IN + 0.2 + n * 0.5, () => sfx.depositTick(1)); } }
  else { s.bandit(slot, stop, 0, s.toCam(...s.at(stop, 0)), {}); s.once("in", t, FULL, () => { sfx.till(); s.cheer(slot); s.stars(stop, 0, 1.6, 14, 0x8fe07a); }); if (lay) { const k = ease((t - FULL) / 0.45), [x0, z0] = s.at(stop - 1, 0); s.prop(4, TV, mix(x0, lay.x, k), mix(0, lay.y, k) + Math.sin(Math.PI * k) * 1.4, mix(z0, lay.z, k), lay.yaw + (1 - k) * 4); } ex.tag = "BANKED! NOW IT'S YOURS"; ex.good = true; }
  const k = ease(t / 7), pan = ease((t - 1.1) / 1.6), [x, z] = f.at(6.3, mix(3.6, 5.2, k)), [lx, lz] = f.at(mix(0, -0.6, pan), mix(8.4, 1.9, pan)); return [[x, 2.7, z, lx, 1.05, lz, 52], ex];
};

const trade = (c: Ctx, t: number): [Cam, Extra] => {
  const { s, slot } = c, cuts: [number, Trade][] = [[0, "sell"], [2.1, "scrap"], [4.2, "scrap"], [5.7, "gear"], [7.2, "build"]]; let i = 0; while (i + 1 < cuts.length && t >= cuts[i + 1][0]) i++; const T = t - cuts[i][0], m = MERCHANTS.find((q) => q.id === cuts[i][1])!, pad = padOf(m), ex: Extra = {}, rx = m.n[1], rz = -m.n[0];
  const at = (out: number, side: number): [number, number] => [m.n[0] * out + rx * side, m.n[1] * out + rz * side], [x, z] = [pad.x, pad.z], yaw = Math.atan2(-m.n[0], -m.n[1]); s.players.push({ slot, x, y: 0, z, yaw, pitch: 0, speed: 0, flags: G0, held: 0, me: false, connected: true, gear: i === 3 && T > 0.7 ? BIT.skates | BIT.backpack : 0, pose: { mood: "calm", ...(T < 0.6 ? { arms: [-1.3, 0, -1.3, 0] as [number, number, number, number] } : {}) } });
  const out = Math.hypot(pad.x, pad.z), put = (n: number, k: number, k0: number) => { const e = ease(T / 0.5), [px, pz] = at(mix(out - 0.5, 6.0, e), 0.35); s.prop(n, k, px, mix(0.9, 1.14, e), pz, yaw + 0.4); void k0; };
  if (i === 0) { if (T < 1.0) put(5, TV, 0); s.once("sell", t, 1.0, () => { sfx.cash(); }); if (T >= 1.0) ex.pop = `+$${saleValue({ kind: TV })}`; ex.tag = "PENNY PAYS CASH"; }
  else if (i === 1) { if (T < 0.9) put(6, kind("toaster"), 0); s.once("crunch", t, 3.0, () => sfx.smash("pallet", 0.8)); if (T >= 0.9) ex.parts = Object.entries(LOOT[kind("toaster")].salvage as Record<string, number>).filter((e) => e[1] > 0).slice(0, 3); ex.tag = "STEVE TURNS IT INTO PARTS"; }
  else if (i === 2) { s.once("make", t, 4.6, () => sfx.impact("metal", 6, 0.8)); ex.tag = "AND MAKES YOU LOCKPICKS"; ex.big = "lockpick"; }
  else if (i === 3) { s.once("buy", t, 6.4, () => { sfx.cash(); }); ex.tag = "BARRY SELLS GEAR"; if (T > 0.7) ex.big = "skates"; }
  else { s.once("build", t, 7.9, () => sfx.hammer()); ex.tag = "DAVE BUILDS BIGGER FORTS"; ex.fort = T < 0.8 ? 1 : 2; }
  const [cx, cz] = at(out + 3.3 - T * 0.15, -2.5), [lx, lz] = at(6.1, 0.35); return [[cx, 2.05, cz, lx, 1.35, lz, 50], ex];
};

const rivals = (c: Ctx, t: number): [Cam, Extra] => {
  const { s, slot, rival } = c; s.set({ name: "street", from: [0, 0, 0], to: [0, 0, 0], look: [0, 0, 0], lookTo: [0, 0, 0], fov: 50, stage: { a: [2.5, 40], b: [2.5, 58] } }); const v = 1.9, HIT = 2.55, ex: Extra = {}, dA = 3.5 + Math.min(t, HIT) * v, dTv = dA - 0.62 - LOOT[TV].size[2] / 2;
  if (t < HIT) { drag(s, slot, 7, TV, dA, 0, 1, v, t); } else { const k = Math.min(1, (t - HIT) / 0.5); s.bandit(slot, dA + 1.9 * k, 0.7 * k, s.yaw(1) + 0.5, { flags: KNOCK, y: Math.sin(Math.PI * k) * 0.7 }); }
  // the friend: alongside, a thumb up, an arm drawn back; then very busy
  const wind = t > 1.75 && t < HIT, TAKE = HIT + 0.75, away = Math.max(0, t - TAKE - 0.2); if (t < TAKE) { s.bandit(rival, mix(dA - 1.3, dA - 0.5, ease((t - 1.2) / 1.1)), -1.25 + (t > HIT ? (t - HIT) * 1.2 : 0), t > 1.5 ? s.yawF - Math.PI / 2 + 0.7 : s.yaw(1), { speed: t < HIT ? v : 1.5 }); const r = s.players[s.players.length - 1]; if (t > 0.35 && t < 1.6) r.pose = { arms: [0, 0.1, -1.45, 0.25], glance: -0.7, mood: "pleased" }; else if (wind) r.pose = { arms: [-1.2, 0.2, 0.9 + Math.sin(t * 40) * 0.05, 0.5], mood: "shifty" }; }
  else drag(s, rival, 7, TV, dTv + 0.7 - away * 3.4, -0.2, -1, away > 0 ? 3.6 : 0, t);
  if (t >= HIT && t < TAKE) s.thing(7, TV, dTv, 0, 0, s.yaw(1)); s.once("pow", t, HIT, () => { s.punch(rival); s.sound(dA, 0, () => { sfx.punchPlayer(1.2); sfx.haymakerHit(); sfx.knockdown(); }, "threat"); s.stars(dA, 0, 1.2, 16, 0xff5a3c); }); s.once("mine", t, TAKE, () => s.sound(dTv, 0, () => { sfx.grab(0.9); sfx.npcVoice(1.5, 0.8); }));
  if (t > 0.4 && t < 1.9) ex.tag = '"TRUST ME."'; else if (t > HIT) ex.tag = t > TAKE ? "AND AWAY IT GOES" : "POW!"; const k = ease(t / 5); return [from(s, mix(14.6, 15.4, k), mix(2.6, 3.0, k), 1.9, mix(6, 8, k), 0, 0.95, 46), ex];
};

const win = (c: Ctx, t: number): [Cam, Extra] => {
  const { s, slot } = c, f = fortFrame(YARD.forts[slot]), UP = 4.0, k = Math.min(1, t / UP), lv = Math.min(WEALTH.level, 1 + Math.floor(k * WEALTH.level * 0.999)), cash = Math.round((WEALTH.cash * ease(k)) / 10) * 10, a = f.yaw + 0.5 - t * 0.05, [x, z] = f.at(0, 6.4); s.players.push({ slot, x, y: 0, z, yaw: a, pitch: 0, speed: 0, flags: G0, held: 0, me: false, connected: true, pose: t > UP ? { mood: "pleased", arms: [-2.7 + Math.sin(t * 16) * 0.15, 0.35, -2.7 - Math.sin(t * 16) * 0.15, 0.35] } : { arms: [0.3, 0.7, 0.3, 0.7] } });
  for (let n = 2; n <= WEALTH.level; n++) s.once("lv" + n, t, ((n - 1) / WEALTH.level) * UP, () => { sfx.hammer(); sfx.cash(); }); s.once("rich", t, UP, () => { sfx.lootChime(4); s.view.burst(x, 2.2, z, 18, 0xffd438, 1.5); });
  return [[x + Math.sin(a) * 6.6, 2.4, z + Math.cos(a) * 6.6, x, 1.5, z, 50], { fort: lv, cash, done: t > UP, tag: t > 4.8 ? "OR: MOST NET WORTH AT THE FINAL BELL" : undefined }];
};
export const PICTURES: Record<SceneDef["id"], (c: Ctx, t: number) => [Cam, Extra]> = { welcome, loot, police, bank, trade, rivals, win };
export const NET_WORTH = "Net worth = cash + what's on your shelves + parts, gear and your fort";
