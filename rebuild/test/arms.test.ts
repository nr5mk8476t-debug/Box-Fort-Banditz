// RB31.3: your own arms, and the board they hold: an arm never stretches or comes apart, the gloves rest where they should, and the board goes where it is told from wherever it is.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { BACK, Hands, type HandsState } from "../src/render/hands.ts";
import { forgetHolds, holdOf } from "../src/render/grips.ts";
import { LOOT, kindOf } from "../src/sim/loot.ts";
import { PUNCH } from "../src/sim/tune.ts";
// (the board's pictures are painted on a canvas: here, one that swallows paint)
const swallow: unknown = new Proxy(function () {}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === Symbol.toPrimitive ? () => 0 : swallow), apply: () => swallow, set: () => true });
Object.assign(globalThis, { document: { createElement: () => ({ width: 1, height: 1, getContext: () => swallow }) }, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, Path2D: class {} });
const { HeldUp, HELD } = await import("../src/render/held.ts"); const { shapeOf } = await import("../src/render/boardart.ts");

const hold = (id: string) => { const k = LOOT[kindOf(id)], [x, y, z] = k.size; return holdOf(kindOf(id), new THREE.Box3(new THREE.Vector3(-x / 2, 0, -z / 2), new THREE.Vector3(x / 2, y, z / 2))); };
const base: HandsState = { speed: 0, phase: 0, sprint: false, carrying: false, charge: -1, sliding: false, dip: 0, k: 1.6, aspect: 16 / 9, reduced: false }, hands = () => new Hands(new THREE.MeshBasicMaterial());
const whole = (h: Hands, say: string) => { for (const i of [0, 1]) { const u = h.shoulder[i].distanceTo(h.elbow[i]), f = h.elbow[i].distanceTo(h.wrist[i]); assert.ok(Math.abs(u - 0.42) < 2e-3, `${say}: upper arm ${u}`); assert.ok(Math.abs(f - 0.4) < 2e-3, `${say}: forearm ${f}`); } for (const b of h.mesh.skeleton.bones) assert.ok(b.matrix.elements.every(Number.isFinite), say); };
const settle = (h: Hands, o: Partial<HandsState>, n = 60) => { for (let i = 0; i < n; i++) h.update(1 / 60, { ...base, ...o, phase: i * 0.3 }); };
const poses: [string, Partial<HandsState>][] = [["idle", {}], ["walking", { speed: 5 }], ["sprinting", { speed: 9, sprint: true }], ["falling", { air: true, vy: -8 }], ["tired", { winded: true }], ["sliding", { sliding: true, steer: 1 }], ["a drill in the hand", { carrying: true, hold: hold("power_drill"), kind: 1 }], ["a telly in both arms", { carrying: true, hold: hold("crt_tv"), kind: 2, sway: 0.4 }], ["throwing a piano", { carrying: true, hold: hold("grand_piano"), kind: 3, charge: 1 }], ["winding up", { charge: 1 }], ["pushing", { push: true, speed: 4 }], ["down", { down: true }]];

test("an arm is always the same length and never comes apart, whatever it's doing, at every frame rate and window", () => {
  for (const aspect of [4 / 3, 16 / 9, 21 / 9, 32 / 9]) for (const hz of [30, 60, 144]) for (const [n, o] of poses) { const h = hands(); for (let i = 0; i < hz; i++) { h.update(1 / hz, { ...base, aspect, phase: i * 0.2, ...o }); whole(h, `${n} at ${hz}`); } h.cue("punch", n === "idle"); for (let i = 0; i < hz * 0.6; i++) { h.update(1 / hz, { ...base, aspect, ...o }); whole(h, `${n}, punching`); } h.cue("throw"); h.cue("bonk"); for (let i = 0; i < hz * 0.6; i++) { h.update(1 / hz, { ...base, aspect, ...o }); whole(h, `${n}, bonked`); } }
});
test("at rest the gloves are out of the way: near 22% and 78% across, in the lower quarter", () => {
  const h = hands(); settle(h, {}); for (const [i, want] of [[0, 0.22], [1, 0.78]] as const) { const w = h.wrist[i], d = BACK - w.z, x = 0.5 + w.x / (2 * 0.4885 * (16 / 9) * d), y = 0.5 - w.y / (2 * 0.4885 * d); assert.ok(Math.abs(x - want) < 0.04, `across ${x.toFixed(3)}`); assert.ok(y > 0.75 && y < 0.95, `down ${y.toFixed(3)}`); }
});
test("sprinting is one arm then the other, never both; and it stops when you do, whatever you're pressing", () => {
  const h = hands(); let both = 0, most = 0; settle(h, { speed: 9, sprint: true }); const rest = hands(); settle(rest, {});
  for (let i = 0; i < 120; i++) { h.update(1 / 60, { ...base, speed: 9, sprint: true, phase: i * 0.25 }); const a = rest.wrist[0].z - h.wrist[0].z, b = rest.wrist[1].z - h.wrist[1].z; most = Math.max(most, a, b); if (a > 0.05 && b > 0.05) both++; } assert.ok(most > 0.07, `they swing ${most.toFixed(2)}`); assert.equal(both, 0);
  settle(h, { speed: 0, sprint: false }, 90); assert.ok(h.wrist[0].distanceTo(rest.wrist[0]) < 0.03);
});
test("RB33.1, how much they move, as a share of the screen's height: a walk about one part in a hundred each way, a sprint two to four, sideways always less; one up while the other is down; tired, they hang", () => {
  const swing = (o: Partial<HandsState>) => { const h = hands(); settle(h, o); const ys: number[] = [], xs: number[] = [], zs: number[] = []; for (let i = 0; i < 240; i++) { h.update(1 / 60, { ...base, ...o, phase: i * 0.2 }); const w = h.wrist, y = (k: number) => w[k].y / (2 * 0.4885 * (BACK - w[k].z)), x = (k: number) => w[k].x / (2 * 0.4885 * (BACK - w[k].z)); ys.push(y(1)); zs.push(y(0)); xs.push(x(1)); } const half = (a: number[]) => (Math.max(...a) - Math.min(...a)) / 2, mean = (a: number[]) => a.reduce((n, v) => n + v, 0) / a.length, my = mean(ys), mz = mean(zs); let opp = 0; ys.forEach((v, i) => { if ((v - my) * (zs[i] - mz) < 0) opp++; }); return { y: half(ys), x: half(xs), opp: opp / ys.length, at: my }; };
  const walk = swing({ speed: 6.5 }), run = swing({ speed: 10.8, sprint: true }), idle = swing({}), tired = swing({ winded: true });
  assert.ok(walk.y > 0.008 && walk.y < 0.018, `walk ${walk.y.toFixed(4)}`); assert.ok(run.y > 0.02 && run.y < 0.035, `run ${run.y.toFixed(4)}`); assert.ok(run.x < run.y && walk.x < walk.y, `sideways ${walk.x.toFixed(4)} ${run.x.toFixed(4)}`); assert.ok(run.opp > 0.8 && walk.opp > 0.7, `taking turns ${run.opp} ${walk.opp}`); assert.ok(idle.y < 0.006); assert.ok(tired.at < idle.at - 0.02, "they hang");
});
test("RB33.1, WHAT YOU HOLD IS WHAT YOU SEE: clear of the crosshair, on the screen, held where the glove is, through the whole wind-up, for everything there is to hold, at every window", () => {
  const p = new THREE.Vector3(); for (const aspect of [4 / 3, 16 / 9, 21 / 9]) LOOT.forEach((k, kind) => { if (k.carry === "drag") return; // (RB38.1: hauled along the ground at its own size: haul.ts and combat.test.ts)
   
    const g = hold(k.id), h = hands(); for (const charge of [-1, 0.5, 1]) { for (let i = 0; i < 40; i++) h.update(1 / 60, { ...base, aspect, carrying: true, hold: g, kind, charge });
      p.set(g.mid.x, g.mid.y, g.mid.z).applyMatrix4(h.thing); const d = BACK - p.z, y = p.y / (0.4885 * d), x = p.x / (0.4885 * aspect * d), top = (p.y + g.hy) / (0.4885 * d), left = (p.x - g.hx) / (0.4885 * aspect * d);
      assert.ok(y > (g.two ? -1.25 : -1) && Math.abs(x) < 0.75, `${k.id} at ${charge}: its middle is on the screen (${x.toFixed(2)}, ${y.toFixed(2)})`); assert.ok(top < 0.02 || left > 0.03, `${k.id} at ${charge}: off the crosshair (top ${top.toFixed(2)}, left ${left.toFixed(2)})`);
      assert.ok(h.wrist[1].distanceTo(p) < Math.hypot(g.hx, g.hy) + 0.45, `${k.id}: the glove is at it`); whole(h, k.id); } });
});
test("the fist is out when the punch lands, and home before the next one", () => {
  const h = hands(); settle(h, {}); const from = h.wrist[0].clone(), side = () => (h.side < 0 ? 0 : 1); h.cue("punch"); const i = side(), start = h.wrist[i].z; let far = 0, when = 0; for (let t = 0; t < 0.5; t += 1 / 240) { h.update(1 / 240, base); if (t >= PUNCH.windup + 0.05 && t < PUNCH.windup + 0.05 + 1 / 240) h.cue("land"); const d = start - h.wrist[i].z; if (d > far) { far = d; when = t; } } void from;
  assert.ok(when >= PUNCH.windup && when < PUNCH.windup + 0.07, `out at ${when.toFixed(3)} s`); assert.ok(far > 0.3); settle(h, {}, 10); assert.ok(Math.abs(h.wrist[i].z - start) < 0.03);
});

const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.08, 100), up = () => { const h = new HeldUp(), said: string[] = []; h.onSound = (s) => said.push(s); return { h, said, run: (want: "none" | "folder" | "map" | "till", ms: number, hz = 60) => { for (let t = 0; t < ms - 0.01; t += 1000 / hz) h.update(1 / hz, want, cam, false); } }; };
test("the folder is up in a fifth of a second at 30, 60 and 240 frames, once, with each noise once; flat and in place at the end", () => {
  for (const hz of [30, 60, 240]) { const { h, said, run } = up(); run("folder", 260, hz); assert.equal(h.t, HELD.open.folder); assert.equal(h.reveal, 1); assert.equal(h.hold.w, 1); assert.deepEqual([...said].sort(), ["flick", "hinge", "lift", "settle"]); run("folder", 500, hz); assert.equal(said.length, 4, "and then it's quiet"); run("none", 220, hz); assert.equal(h.kind, "none"); assert.equal(h.node.visible, false); assert.equal(h.hold.w, 0); }
});
test("asked for something else half way, it turns round where it stands; nothing is queued", () => {
  const { h, said, run } = up(); run("folder", 100); const t = h.t; run("none", 17); assert.ok(h.t < t && h.t > 0); run("folder", 17); assert.ok(h.t > 0); run("folder", 300); assert.equal(h.reveal, 1); assert.equal(said.filter((s) => s === "lift").length, 1, "no second noise");
  run("map", 100); assert.ok(h.turn > 0); assert.equal(h.reveal, 0, "no page on a turning board"); run("folder", 400); assert.equal(h.kind, "folder"); assert.equal(h.turn, 0); assert.equal(h.reveal, 1); run("map", 400); assert.equal(h.kind, "map"); assert.equal(h.reveal, 1);
  let n = 0; for (const w of ["none", "map", "folder", "none", "folder", "map", "none", "none", "map", "folder", "till", "none"] as const) run(w, 17 * (1 + (n++ % 4))); run("none", 400); assert.equal(h.node.visible, false); assert.equal(h.kind, "none"); assert.equal(h.reveal, 0);
});
test("still hands: it is simply there, and simply gone", () => { const h = new HeldUp(); h.update(1 / 60, "folder", cam, true); assert.equal(h.t, HELD.open.folder); for (let i = 0; i < 6; i++) h.update(1 / 60, "folder", cam, true); assert.equal(h.reveal, 1); h.update(1 / 60, "none", cam, true); assert.equal(h.node.visible, false); });
test("the board fits every window, with room for a glove either side", () => { for (const [w, h] of [[1280, 720], [1920, 1080], [2560, 1440], [3440, 1440], [1024, 768], [5120, 1440]]) { const s = shapeOf(w, h); assert.ok(s.y >= 0 && s.y + s.h <= h + 1, `${w}x${h}: ${s.y} + ${s.h}`); assert.ok(s.x > w * 0.1, "room for the hands"); assert.ok(s.w / s.bh > 1.3 && s.w / s.bh < 1.75, `shape ${s.w / s.bh}`); } });
test("RB34, the fist you see cocked is the fist that flies: left, right, left, a light one or a haymaker; a thing thrown from a pocket is always the right", () => {
  const h = hands(); settle(h, {}); const rest = [h.wrist[0].y, h.wrist[1].y];
  for (let n = 0; n < 5; n++) { settle(h, { charge: 0.9, fist: true }, 30); const cocked = h.wrist[0].y - rest[0] > h.wrist[1].y - rest[1] ? 0 : 1; assert.ok(h.wrist[cocked].y - rest[cocked] > 0.08, "one fist is plainly up"); const z = [h.wrist[0].z, h.wrist[1].z]; h.cue("punch", n % 2 === 0); assert.equal(h.side < 0 ? 0 : 1, cocked, `punch ${n}`);
    let far = [0, 0]; for (let i = 0; i < 24; i++) { h.update(1 / 60, base); far = far.map((f, k) => Math.max(f, z[k] - h.wrist[k].z)); } assert.ok(far[cocked] > 0.3 && far[1 - cocked] < 0.12, `out went ${far.map((f) => f.toFixed(2))}, cocked ${cocked}`); settle(h, {}); }
  for (let n = 0; n < 2; n++) { settle(h, { charge: 0.9 }, 30); assert.ok(h.wrist[1].y - rest[1] > 0.08 && h.wrist[0].y - rest[0] < 0.05, "a throw is the right arm's"); settle(h, {}); h.cue("punch"); settle(h, {}); }
});
test("RB34, a sprint is in the ARM, not the wrist: the fist stays in line with the forearm while the forearm swings", () => {
  const h = hands(), f = new THREE.Vector3(), d = new THREE.Vector3(), bend: number[] = [], swing: number[] = []; settle(h, { speed: 10.8, sprint: true });
  for (let i = 0; i < 200; i++) { h.update(1 / 60, { ...base, speed: 10.8, sprint: true, phase: i * 0.2 }); f.subVectors(h.wrist[1], h.elbow[1]).normalize(); d.setFromMatrixColumn(h.mesh.skeleton.bones[13].matrix, 2).negate().normalize(); bend.push(d.angleTo(f) * 57.3); swing.push(Math.atan2(f.y, -f.z) * 57.3); }
  const range = (a: number[]) => Math.max(...a) - Math.min(...a); assert.ok(range(bend) < 4, `the wrist flops ${range(bend).toFixed(1)} degrees`); assert.ok(range(swing) > 12, `the forearm swings ${range(swing).toFixed(1)}`);
});

/* RB35.1 (Blake's review, part 9): weight */
const lag = (o: Partial<HandsState>[], hz = 60) => { const h = hands(); settle(h, {}); const at = h.wrist.map((w) => w.clone()), out: number[][] = []; for (const q of o) { h.update(1 / hz, { ...base, ...q }); out.push([h.wrist[1].x - at[1].x, h.wrist[1].y - at[1].y, h.wrist[1].z - at[1].z, h.wrist[0].x - at[0].x]); } return out; };
const times = (n: number, q: Partial<HandsState>) => Array.from({ length: n }, () => q);
test("RB35.1: turn and the arms trail after you, stop and they swing back past and settle; the same at 30, 60 and 240 frames a second; keep still means still", () => {
  const at = (hz: number) => { const l = lag([...times(hz / 2, { turn: 3 }), ...times(hz, {})], hz), mid = l[hz / 2 - 1], after = l.slice(hz / 2), end = l.at(-1)!; return { x: mid[0], over: Math.max(...after.map((v) => v[0])), end: end[0] }; };
  const a = [30, 60, 240].map(at); for (const r of a) { assert.ok(r.x < -0.02 && r.x > -0.09, `trails ${r.x.toFixed(3)}`); assert.ok(r.over > 0.003, "past the middle"); assert.ok(Math.abs(r.end) < 0.008, `settled ${r.end.toFixed(4)}`); } assert.ok(Math.max(...a.map((r) => r.x)) - Math.min(...a.map((r) => r.x)) < 0.006, `one speed for everybody: ${a.map((r) => r.x.toFixed(3))}`);
  const s = lag(times(60, { turn: 6, reduced: true })); assert.ok(s.every((v) => Math.abs(v[0]) < 0.012)); // (what's left is the settling from the pose before)
});
test("RB35.1: pull up from a sprint and the arms carry on forward, then come back; a landing pushes them down, a big one further", () => {
  const h = hands(); settle(h, { speed: 10, sprint: true }); let far = 0; const rest = hands(); settle(rest, {}); for (let i = 0; i < 40; i++) { h.update(1 / 60, { ...base, speed: 0 }); far = Math.max(far, rest.wrist[0].z - h.wrist[0].z); } assert.ok(far > 0.02, `forward ${far.toFixed(3)}`); for (let i = 0; i < 90; i++) h.update(1 / 60, base); assert.ok(h.wrist[0].distanceTo(rest.wrist[0]) < 0.03);
  const land = (vy: number) => Math.min(...lag([...times(30, { air: true, vy }), ...times(20, {})]).slice(30).map((v) => v[1])); assert.ok(land(-9) < land(-3) && land(-9) < -0.02, `${land(-9)} ${land(-3)}`);
});
test("RB35.1: a punch into nothing goes further than one that meets somebody, which stops and comes back; both are over in the same time", () => {
  const go = (hit: boolean) => { const h = hands(); settle(h, {}); h.cue("punch"); const i = h.side < 0 ? 0 : 1, start = h.wrist[i].z; let far = 0, back = 9; for (let t = 0; t < 0.6; t += 1 / 240) { if (hit && Math.abs(t - 0.13) < 1 / 480) h.cue("land"); h.update(1 / 240, base); const d = start - h.wrist[i].z; far = Math.max(far, d); if (t > 0.2 && d < 0.05) back = Math.min(back, t); } return { far, back }; };
  const hit = go(true), miss = go(false); assert.ok(miss.far > hit.far + 0.03, `${miss.far.toFixed(3)} ${hit.far.toFixed(3)}`); assert.ok(miss.back < PUNCH.cooldown + 0.05 && hit.back <= miss.back, `${miss.back} ${hit.back}`);
});
test("RB35.1: nose to a wall, what you hold comes in to you; a load in both arms is never quite still, and still in view", () => {
  const p = new THREE.Vector3(), mid = (g: ReturnType<typeof hold>, h: Hands) => p.set(g.mid.x, g.mid.y, g.mid.z).applyMatrix4(h.thing).clone(), g = hold("power_drill"), h = hands(); settle(h, { carrying: true, hold: g, kind: 1 }); const free = mid(g, h); settle(h, { carrying: true, hold: g, kind: 1, near: 1 }); assert.ok(mid(g, h).z > free.z + 0.05);
  const tv = hold("crt_tv"), k = hands(); settle(k, { carrying: true, hold: tv, kind: 2 }); const ys: number[] = []; for (let i = 0; i < 300; i++) { k.update(1 / 60, { ...base, carrying: true, hold: tv, kind: 2, speed: 4, phase: i * 0.15 }); ys.push(mid(tv, k).y); } assert.ok(Math.max(...ys) - Math.min(...ys) > 0.02 && Math.max(...ys) - Math.min(...ys) < 0.09);
});
test("RB35.1: how big a thing looks goes by its outline, not its box: a ball is as wide as a ball, and its bottom clears the pockets", () => {
  forgetHolds(); const ball = new THREE.SphereGeometry(0.11, 24, 16); ball.computeBoundingBox(); const kind = LOOT.findIndex((k, i) => k.carry === "heave" && i > 40), h = holdOf(kind, ball.boundingBox!, ball.getAttribute("position")); assert.ok(Math.abs(h.hx - h.hy) < 0.02 && h.hy >= 0.11 && h.hy < 0.2, `${h.hx} ${h.hy}`);
  const a = hands(); settle(a, { carrying: true, hold: h, kind }); const c = new THREE.Vector3(h.mid.x, h.mid.y, h.mid.z).applyMatrix4(a.thing); assert.ok((c.y - h.hy) / (0.4885 * (BACK - c.z)) > -0.86);
});
