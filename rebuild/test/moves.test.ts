// RB5: the belly slide, punching and throwing, tested TOGETHER in the gym (test/gym.ts), headless, with the real rules.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Gym, GYM, KIND, GX, GZ } from "./gym.ts";
import { ItemState, itemRadius } from "../src/sim/sim.ts";
import { PUNCH, SLIDE, THROW } from "../src/sim/tune.ts";
import { PLAYER } from "../../shared/src/constants.ts";

const N = 0, E = Math.PI / 2, S = Math.PI, W = -Math.PI / 2;
const sprint = () => ({ mz: 1, sprint: true });
const R = PLAYER.radius;
/** sprint north for `s` seconds then press crouch for one tick */
function dive(g: Gym, slot = 0, s = 1.2) { g.seconds(s, { [slot]: sprint }); g.run(1, { [slot]: () => ({ mz: 1, sprint: true, crouch: true }) }); }

// ------------------------------------------------------------------------------------------------ the belly slide
test("sprint -> belly slide -> back on your feet: faster than a sprint at first, slowed by friction, and it ends", () => {
  const g = new Gym(); g.place(0, 0, -18, N);
  dive(g);
  assert.ok(g.move(0).slideT > 0, "sliding");
  assert.ok(Math.abs(g.speed(0) - PLAYER.sprintSpeed * SLIDE.entryBoost) < 0.3, `dive speed ${g.speed(0)}`);
  const z0 = g.at(0).z; let last = g.speed(0), t = 0;
  while (g.move(0).slideT > 0) { g.run(1); assert.ok(g.speed(0) <= last + 1e-9, "never speeds up mid-slide"); last = g.speed(0); assert.ok(++t < 80, "the slide ends"); }
  const d = g.at(0).z - z0;
  assert.ok(d > 7 && d < 10, `slid ${d.toFixed(2)} m`);
  assert.ok(!g.move(0).crouching && g.move(0).stumbleT === 0, "up again, no stagger");
  g.seconds(0.3, { 0: sprint });
  assert.ok(g.speed(0) > PLAYER.walkSpeed, "and straight back into a run");
  // no chaining: the next dive has to wait for the cooldown
  g.run(1, { 0: () => ({ mz: 1, sprint: true, crouch: true }) });
  assert.equal(g.move(0).slideT, 0, "can't slide again at once");
  assert.deepEqual(g.problems, []);
});

test("the slower you come in, the shorter the slide; from a near standstill it's a short flop", () => {
  const dist = (runUp: number) => {
    const g = new Gym(); g.place(0, 0, -18, N);
    dive(g, 0, runUp);
    const z0 = g.at(0).z; const v = g.speed(0);
    while (g.move(0).slideT > 0) g.run(1);
    return { d: g.at(0).z - z0, v };
  };
  const full = dist(1.2), short = dist(0.15), flop = dist(0.04);
  assert.ok(short.v < full.v - 1 && short.d < full.d - 1, `short run-up: ${short.v.toFixed(1)} m/s, ${short.d.toFixed(1)} m vs ${full.d.toFixed(1)} m`);
  assert.ok(Math.abs(flop.v - SLIDE.flopSpeed) < 0.2 && flop.d > 1.5 && flop.d < 4, `flop: ${flop.v.toFixed(1)} m/s, ${flop.d.toFixed(1)} m`);
  // crouching while WALKING is still just crouching (sneaking), not a flop
  const g = new Gym(); g.place(0, 0, -18, N);
  g.seconds(0.5, { 0: () => ({ mz: 1 }) }); g.run(3, { 0: () => ({ mz: 1, crouch: true }) });
  assert.equal(g.move(0).slideT, 0);
  assert.ok(g.move(0).crouching);
});

test("you can steer a slide a little, and jump out of it keeping your speed", () => {
  const g = new Gym(); g.place(0, 0, -18, N);
  dive(g);
  g.seconds(0.5, { 0: () => ({ mx: 1 }) });
  const m = g.move(0);
  assert.ok(m.vx > 0.5 && m.vx < 3, `steered ${m.vx.toFixed(2)} m/s sideways`);
  const v = g.speed(0);
  g.run(1, { 0: () => ({ jump: true }) });
  assert.ok(!g.move(0).grounded && g.move(0).slideT === 0 && g.speed(0) > v - 0.5, "jumped out with the speed");
});

test("jump -> land -> slide", () => {
  const g = new Gym(); g.place(0, 0, -18, N);
  g.seconds(1, { 0: sprint });
  g.run(1, { 0: () => ({ mz: 1, sprint: true, jump: true }) });
  let t = 0; while (!g.move(0).grounded) { g.run(1, { 0: sprint }); assert.ok(++t < 60); }
  g.run(1, { 0: () => ({ mz: 1, sprint: true, crouch: true }) });
  assert.ok(g.move(0).slideT > 0 && g.speed(0) > PLAYER.sprintSpeed, "straight into a slide off the landing");
});

test("slide -> wall: a BONK. You bounce off, see stars briefly, never end up inside the wall, then walk away", () => {
  const g = new Gym(); g.place(0, 0, GYM.wallZ - 8, N);
  dive(g, 0, 0.5);
  let maxZ = -99;
  for (let i = 0; i < 90; i++) { g.run(1); maxZ = Math.max(maxZ, g.at(0).z); }
  assert.equal(g.took("bonk").length, 1, "one bonk");
  assert.ok(maxZ <= GYM.wallZ - R + 1e-6, `never past the wall's face (${maxZ.toFixed(3)})`);
  assert.equal(g.move(0).slideT, 0);
  assert.equal(g.move(0).stumbleT, 0, "the daze has worn off");
  assert.ok(GYM.wallZ - g.at(0).z < 1.5, "bounced back less than a metre and a half");
  g.seconds(0.5, { 0: () => ({ mz: 1, yaw: S }) });
  assert.ok(g.speed(0) > PLAYER.walkSpeed * 0.9, "walking away normally");
});

test("a glancing slide along a wall is not a bonk; a slide through a 1.3 m doorway goes through", () => {
  const g = new Gym(); g.place(0, -10, GYM.wallZ - 3, E);
  // sprint east, drifting into the long wall at a shallow angle
  g.seconds(0.6, { 0: () => ({ mz: 1, sprint: true, yaw: E - 0.35 }) });
  g.run(1, { 0: () => ({ mz: 1, sprint: true, crouch: true, yaw: E - 0.35 }) });
  const x0 = g.at(0).x;
  while (g.move(0).slideT > 0) g.run(1, { 0: () => ({ yaw: E - 0.35 }) });
  assert.equal(g.took("bonk").length, 0, "no bonk for a glance");
  assert.ok(g.at(0).x - x0 > 5, "kept sliding along it");
  assert.ok(g.at(0).z <= GYM.wallZ - R + 1e-6);

  const d = new Gym(); d.place(0, GYM.doorX - 9, 0, E);
  d.seconds(0.6, { 0: () => ({ mz: 1, sprint: true, yaw: E }) });
  d.run(1, { 0: () => ({ mz: 1, sprint: true, crouch: true, yaw: E }) });
  while (d.move(0).slideT > 0) d.run(1, { 0: () => ({ yaw: E }) });
  assert.equal(d.took("bonk").length, 0);
  assert.ok(d.at(0).x > GYM.doorX + 1, `through the doorway (x ${d.at(0).x.toFixed(1)})`);
});

test("kerbs and low steps don't end a slide or trip a run: down a kerb, up a kerb, up a flight of 12 cm steps", () => {
  // down off the kerb (heading north off its edge)
  const g = new Gym(); g.place(0, 0, GYM.kerbZ - 7, N); g.move(0).y = GYM.kerbH;
  dive(g, 0, 0.45);
  assert.ok(g.at(0).z < GYM.kerbZ, "still on the kerb when the dive starts");
  let slidOff = false;
  while (g.move(0).slideT > 0) { g.run(1); if (g.at(0).z > GYM.kerbZ + 0.5 && g.move(0).slideT > 0) slidOff = true; }
  assert.ok(slidOff && g.at(0).y === 0, "slid off the kerb and kept sliding on the road");
  // up onto the kerb (heading south)
  const u = new Gym(); u.place(0, 0, GYM.kerbZ + 7, S);
  u.seconds(0.45, { 0: () => ({ mz: 1, sprint: true, yaw: S }) }); u.run(1, { 0: () => ({ mz: 1, sprint: true, crouch: true, yaw: S }) });
  let up = false;
  while (u.move(0).slideT > 0) { u.run(1, { 0: () => ({ yaw: S }) }); if (u.at(0).y > 0.1 && u.move(0).slideT > 0) up = true; }
  assert.ok(up, "slid up onto the kerb");
  assert.equal(u.took("bonk").length, 0);
  // running up the steps: no loss of speed, no stumble
  const s = new Gym(); s.place(0, GYM.stepsX - 6, 0, E);
  s.seconds(1.3, { 0: () => ({ mz: 1, sprint: true, yaw: E }) });
  assert.ok(s.at(0).y > GYM.stepRise * GYM.steps - 0.01, `at the top (${s.at(0).y.toFixed(2)} m up)`);
  assert.ok(s.speed(0) > PLAYER.sprintSpeed * 0.95 && s.move(0).stumbleT === 0, "at full speed");
});

test("walls and corners: you slide along a wall you run into at an angle and never stick in a corner", () => {
  const g = new Gym(); g.place(0, 0, GYM.wallZ - 2, N);
  g.seconds(1.5, { 0: () => ({ mz: 1, sprint: true, yaw: 0.6 }) }); // 34 degrees off square
  assert.ok(g.speed(0) > 4, `still moving along the wall at ${g.speed(0).toFixed(1)} m/s`);
  // into the corner, then straight back out: no sticking
  const c = new Gym(); c.place(0, -9, -9, S + 0.78);
  c.seconds(1.5, { 0: () => ({ mz: 1, sprint: true, yaw: -Math.PI * 0.75 }) });
  const at = c.at(0);
  assert.ok(at.x > -12 + R - 1e-6 && at.z > -12 + R - 1e-6, "pressed into the corner, not through it");
  c.seconds(0.4, { 0: () => ({ mz: 1, yaw: Math.PI / 4 }) });
  assert.ok(Math.hypot(c.at(0).x - at.x, c.at(0).z - at.z) > 1.5, "walked straight back out");
});

test("bowling: a belly slide into someone standing knocks them over, once, and they can't be knocked again at once", () => {
  const g = new Gym(2); g.place(0, 0, -18, N); g.place(1, 0, -8, S);
  const duck = g.give(1, KIND.toaster);
  g.place(0, 0, -18, N);
  dive(g, 0, 0.4);
  while (g.move(0).slideT > 0) g.run(1);
  assert.equal(g.took("bowl").length, 1);
  assert.ok(g.move(1).knockT > 0 || g.move(1).immuneT > 0, "they went down");
  assert.equal(duck.state, ItemState.World, "and dropped the toaster");
  g.seconds(SLIDE.bowlDown + 0.2);
  assert.equal(g.move(1).knockT, 0, "up again");
  assert.ok(g.move(1).immuneT > 0, "and safe for a moment");
  assert.deepEqual(g.problems, []);
});

// ------------------------------------------------------------------------------------------------ punching
const face = (g: Gym, a: number, b: number) => Math.atan2(g.move(b).x - g.move(a).x, g.move(b).z - g.move(a).z);
function punch(g: Gym, by: number, yaw: number) { g.do(by, { k: "punch", yaw }); g.run(Math.round(PUNCH.windup * 60) + 1); }

test("a punch lands after its wind-up, in reach and in front only, on ONE player, and never through a wall", () => {
  const g = new Gym(3); g.place(0, 0, 0, N); g.place(1, 0, 1.4, S); g.place(2, 0.5, 1.7, S);
  g.do(0, { k: "punch", yaw: N });
  g.run(Math.round(PUNCH.windup * 60) - 1);
  assert.equal(g.took("swing").length, 1, "everyone is told a fist is coming");
  assert.equal(g.took("punch").length, 0, "nothing lands during the wind-up");
  g.run(2);
  const hits = g.took("punch");
  assert.equal(hits.length, 1);
  assert.equal((hits[0] as any).hit, 1, "the nearer one");
  assert.ok(g.move(1).vz > 2 && g.move(1).stumbleT > 0, "shoved back and flinching");
  assert.equal(g.move(2).stumbleT, 0, "the other is untouched");
  // out of reach, behind you, and through a wall: all misses
  for (const [x, z, yaw, why] of [[0, PUNCH.reach + 0.4, N, "too far"], [0, -1.2, N, "behind"]] as const) {
    const m = new Gym(2); m.place(0, 0, 0, N); m.place(1, x, z, S);
    punch(m, 0, yaw);
    assert.equal((m.took("punch")[0] as any).hit, -1, why);
  }
  const w = new Gym(2); w.place(0, GYM.thinX + 0.6, 0, W); w.place(1, GYM.thinX - 0.8, 0, E);
  punch(w, 0, W);
  assert.equal((w.took("punch")[0] as any).hit, -1, "not through the thin wall");
});

test("mashing the button doesn't punch faster; a punch does nothing with your hands full", () => {
  const g = new Gym(2); g.place(0, 0, 0, N); g.place(1, 0, 1.2, S);
  for (let i = 0; i < 60; i++) { g.do(0, { k: "punch", yaw: N }); g.run(1); }
  const n = g.took("swing").length;
  assert.ok(n >= 2 && n <= Math.ceil(1 / PUNCH.cooldown) + 1, `${n} punches in a second of mashing`);
  const h = new Gym(2); h.place(0, 0, 0, N); h.place(1, 0, 1.2, S);
  h.give(0, KIND.tv);
  punch(h, 0, N);
  assert.equal(h.took("swing").length, 0, "hands full: no punch");
});

test("punch three knocks what you hold and two of your pockets out of you (not the lot, RB38.1), then you are safe for a moment", () => {
  const g = new Gym(2); g.place(1, 0, 1.2, S);
  const pockets = [KIND.can, KIND.drill, KIND.chicken].map(k => g.give(1, k));
  const toaster = g.give(1, KIND.tv);
  const count = g.sim.items.length;
  g.place(0, 0, 0, N); g.place(1, 0, 1.2, S);
  punch(g, 0, N);
  assert.equal(toaster.state, ItemState.Held);
  assert.equal(g.sim.players.get(1)!.held, toaster.id);
  assert.equal(g.move(1).knockT, 0, "one punch isn't a knockdown");
  for (let i = 1; i <= 2; i++) {
    assert.equal(g.sim.players.get(1)!.hits, i);
    assert.equal(toaster.state, ItemState.Held);
    assert.ok(pockets.every(it => it.state === ItemState.Pocket));
    g.seconds(PUNCH.cooldown); g.place(1, 0, 1.2, S); punch(g, 0, face(g, 0, 1));
  }
  const all = [toaster, ...pockets.filter(it => it.state === ItemState.World)];
  assert.equal(all.length, 1 + PUNCH.spill, "(RB38.1) the thing in your hands and two from your pockets");
  assert.equal(g.sim.items.length, count);
  assert.equal(g.sim.players.get(1)!.pockets.length, pockets.length - PUNCH.spill, "the rest is still yours");
  assert.equal(g.sim.players.get(1)!.held, 0);
  assert.ok(all.every(it => it.state === ItemState.World && it.owner === -1 && it.vy > 5 && it.by === -1));
  assert.equal(new Set(all.map(it => Math.atan2(it.vx, it.vz))).size, all.length);
  assert.equal(g.took("drop").length, all.length);
  assert.ok(g.move(1).knockT > PUNCH.down - 0.1 && g.move(1).knockT <= PUNCH.down);
  const kos = g.took("punch").filter((e: any) => e.ko);
  assert.equal(kos.length, 1, "the third one");
  assert.ok(g.move(1).knockT > 0);
  // can't be hit while down, and is immune for a while after getting up
  g.seconds(PUNCH.down + 0.2); g.place(1, 0, 1.2, S);
  g.seconds(PUNCH.afterKo);
  punch(g, 0, face(g, 0, 1));
  const last = g.took("punch").at(-1) as any;
  assert.ok(last.blocked && !last.ko, "blocked: no stun-locking");
  assert.equal(g.move(1).knockT, 0);
  // Every dropped ID can be claimed again, with no extra stock.
  g.seconds(3);
  assert.ok(all.every(it => it.rest));
  for (const it of all) {
    const m = g.move(0); m.x = it.x; m.z = it.z - 0.5; m.vx = m.vz = 0;
    g.do(0, { k: "grab", item: it.id }); g.run(12);
    assert.equal(it.owner, 0);
  }
  assert.equal(g.sim.items.length, count);
  // ...and the punches are forgotten if you stop
  const f = new Gym(2); f.place(0, 0, 0, N); f.place(1, 0, 1.2, S);
  punch(f, 0, N); f.seconds(PUNCH.cooldown); f.place(1, 0, 1.2, S); punch(f, 0, N);
  f.seconds(PUNCH.window + 0.5); f.place(1, 0, 1.2, S); punch(f, 0, N);
  assert.equal(f.took("punch").filter((e: any) => e.ko).length, 0, "two, a long pause, one more: still standing");
  assert.deepEqual(g.problems, []);
});

test("punching a moving player: sliding and jumping players use the same three-hit rule", () => {
  const g = new Gym(2); g.place(0, 1.0, -8, W); g.place(1, 0, -18, N);
  dive(g, 1, 0.4);
  // throw the punch as they come past
  let done = false;
  for (let i = 0; i < 60 && !done; i++) {
    if (Math.abs(g.at(1).z - g.at(0).z) < 1.3 && g.move(1).slideT > 0) { g.do(0, { k: "punch", yaw: face(g, 0, 1) }); done = true; }
    g.run(1);
  }
  g.run(10);
  assert.ok(done && g.took("punch").some((e: any) => e.hit === 1 && !e.ko), "caught mid-slide: one hit");
  const a = new Gym(2); a.place(0, 0, 0, N); a.place(1, 0, 1.2, S);
  a.run(1, { 1: () => ({ jump: true }) }); a.do(0, { k: "punch", yaw: N }); a.run(8);
  assert.ok(a.took("punch").some((e: any) => e.hit === 1 && !e.ko), "caught in the air");
});

test("a punch with nobody there boots a small loose thing; it can then hit someone", () => {
  const g = new Gym(2); g.place(0, 0, 0, N); g.place(1, 0, 4, S);
  const can = g.item(KIND.can, 0, 0.9);
  punch(g, 0, N);
  assert.equal((g.took("punch")[0] as any).item, can.id);
  assert.ok(can.vz > 3 && !can.rest);
  g.seconds(3);
  assert.ok(can.rest && can.z - GZ > 2, "it flew off and came to rest");
});

// ------------------------------------------------------------------------------------------------ throwing
test("a throw leaves from just in front of you, never inside you or a wall, and can't hit the thrower", () => {
  for (const kind of [KIND.can, KIND.toaster, KIND.duck]) {
    const g = new Gym(); g.place(0, 0, -15, N);
    const it = g.give(0, kind);
    g.do(0, { k: "throw", c: 1, yaw: N, pitch: 0, pocket: true }); g.run(1);
    assert.equal(it.state, ItemState.World);
    const d = Math.hypot(it.x - g.move(0).x, it.z - g.move(0).z);
    assert.ok(d > R && d < 1.6, `starts ${d.toFixed(2)} m in front`);
    assert.equal(g.sim.players.get(0)!.held, 0);
    g.seconds(4);
    assert.equal(g.took("hit").length, 0, "never hits the thrower");
    assert.ok(it.rest, "came to rest");
    assert.deepEqual(g.problems, []);
  }
});

test("how hard: a tap is a toss, a full wind-up goes far; small things fly, a heave doesn't; you stagger after a heave", () => {
  const dist = (kind: number, c: number) => {
    const g = new Gym(); g.place(0, 0, -15, N);
    const it = g.give(0, kind);
    g.do(0, { k: "throw", c, yaw: N, pitch: 0, pocket: true }); g.run(1);
    const stag = g.move(0).stumbleT;
    g.seconds(6);
    return { d: it.z - GZ + 15, stag, rest: it.rest };
  };
  const tap = dist(KIND.can, 0), full = dist(KIND.can, 1), toaster = dist(KIND.toaster, 1), duck = dist(KIND.duck, 1);
  assert.ok(tap.d > 2 && tap.d < 6 && full.d > tap.d * 2, `can: tap ${tap.d.toFixed(1)} m, full ${full.d.toFixed(1)} m`);
  assert.ok(toaster.d < full.d && duck.d < toaster.d / 2, `toaster ${toaster.d.toFixed(1)} m, the duck ${duck.d.toFixed(1)} m`);
  assert.ok(duck.stag > 0 && tap.stag === 0, "a heave staggers you");
  assert.ok(tap.rest && full.rest && toaster.rest && duck.rest);
});

test("throwing on the run and in the air keeps some of your speed", () => {
  const first = (prep: (g: Gym) => void) => {
    const g = new Gym(); g.place(0, 0, -15, N);
    const it = g.give(0, KIND.can); g.place(0, 0, -15, N);
    prep(g);
    g.do(0, { k: "throw", c: 0.5, yaw: N, pitch: 0, pocket: true }); g.run(1, { 0: sprint });
    return it.vz;
  };
  const still = first(() => {}), running = first((g) => g.seconds(1, { 0: sprint }));
  const jumping = first((g) => { g.seconds(1, { 0: sprint }); g.run(8, { 0: () => ({ mz: 1, sprint: true, jump: true }) }); });
  assert.ok(running > still + PLAYER.sprintSpeed * THROW.inherit * 0.8, `running ${running.toFixed(1)} vs standing ${still.toFixed(1)} m/s`);
  assert.ok(jumping > still + 3, "and from mid-jump");
});

test("throwing right up against a wall: the thing stays on your side of it", () => {
  for (const [kind, c] of [[KIND.can, 1], [KIND.toaster, 1], [KIND.drill, 1], [KIND.can, 0]] as const) { // (what is hauled is shoved, not thrown: test/hauling.test.ts)
    const g = new Gym(); g.place(0, 0, GYM.wallZ - R - 0.02, N);
    const it = g.give(0, kind); g.place(0, 0, GYM.wallZ - R - 0.02, N);
    g.do(0, { k: "throw", c, yaw: N, pitch: 0.1, pocket: true });
    for (let i = 0; i < 300; i++) { g.run(1); assert.ok(it.z - GZ <= GYM.wallZ + 1e-6, `never past the wall's face (${(it.z - GZ).toFixed(3)})`); }
    assert.ok(it.rest && it.y > -0.01, "resting on the floor on this side");
  }
});

test("a full-speed throw doesn't tunnel through a 20 cm wall, at any angle tried, even point blank", () => {
  for (const from of [0.6, 1.5, 3, 8]) for (const pitch of [-0.3, 0, 0.3, 0.8]) for (const off of [-0.4, 0, 0.4]) {
    const g = new Gym(); g.place(0, GYM.thinX + from, 2, W + off);
    const it = g.give(0, KIND.can); g.place(0, GYM.thinX + from, 2, W + off);
    g.do(0, { k: "throw", c: 1, yaw: W + off, pitch, pocket: true });
    let over = false; // (a high lob may go OVER the 3 m wall: that's fair. Through it is not.)
    for (let i = 0; i < 240; i++) {
      g.run(1);
      if (it.x - GX > GYM.thinX - 0.2 && it.y > 2.9) over = true;
      if (!over) assert.ok(it.x - GX >= GYM.thinX - 1e-6, `through the wall from ${from} m, pitch ${pitch}, off ${off}: x ${(it.x - GX).toFixed(2)}, y ${it.y.toFixed(2)}`);
    }
  }
});

test("things come to rest and STAY at rest: no jitter, no endless bouncing, on the floor, a kerb or the steps", () => {
  const g = new Gym(); g.place(0, 0, 0, N);
  const drops: [number, number, number][] = [[0, 5, KIND.can], [1, 5, KIND.chicken], [2, 5, KIND.toaster], [3, 5, KIND.duck], [0, GYM.kerbZ - 2, KIND.can], [GYM.stepsX + 1.2, 0, KIND.chicken], [GYM.stepsX + 2.3, 1, KIND.can], [GYM.ledge.x, GYM.ledge.z, KIND.toaster]];
  const items = drops.map(([x, z, k], i) => { const it = g.item(k, x, z, 3 + i * 0.3); it.rest = false; it.vx = (i % 3) - 1; it.vz = 0.5; return it; });
  g.seconds(8);
  for (const it of items) assert.ok(it.rest, `item ${it.id} is still moving after 8 s (y ${it.y.toFixed(2)}, v ${Math.hypot(it.vx, it.vy, it.vz).toFixed(2)})`);
  const before = items.map((it) => [it.x, it.y, it.z, it.moved]);
  g.seconds(5);
  items.forEach((it, i) => assert.deepEqual([it.x, it.y, it.z, it.moved], before[i], "nothing moved (or was re-sent) once asleep"));
  for (const it of items) assert.ok(it.y > -0.01, "nothing fell through the floor");
});

test("several loose things thrown into the same corner all settle", () => {
  const g = new Gym(4);
  const its = [KIND.can, KIND.chicken, KIND.toaster, KIND.drill].map((k, i) => { g.place(i, -6 + i * 0.9, -6, -Math.PI * 0.75); return g.give(i, k); });
  for (let i = 0; i < 4; i++) { g.place(i, -6 + i * 0.9, -6, -Math.PI * 0.75); g.do(i, { k: "throw", c: 0.8, yaw: -Math.PI * 0.75, pitch: 0.1, pocket: true }); }
  g.seconds(6);
  for (const it of its) { assert.ok(it.rest, "at rest"); assert.ok(it.x - GX > -12 && it.z - GZ > -12, "inside the corner, not through it"); }
  assert.deepEqual(g.problems, []);
});

test("a thrown thing hits another player ONCE: a shove and one strike, then it's harmless", () => {
  const g = new Gym(3); g.place(0, 0, 0, N); g.place(1, 0, 5, S); g.place(2, 0, 6.2, S);
  const held = g.give(1, KIND.drill); // (a pocket thing: it stays in the pocket)
  const toaster = g.give(0, KIND.toaster);
  g.place(0, 0, 0, N); g.place(1, 0, 5, S); g.place(2, 0, 6.2, S);
  g.do(0, { k: "throw", c: 1, yaw: N, pitch: 0.02, pocket: true });
  g.seconds(3);
  const hits = g.took("hit") as any[];
  assert.equal(hits.length, 1, "one hit from one throw");
  assert.equal(hits[0].p, 1); assert.equal(hits[0].by, 0);
  assert.equal(g.move(1).knockT, 0, "one hit is not a knockout");
  assert.ok(g.at(1).z > 5.02, "shoved back");
  assert.equal(held.state, ItemState.Pocket, "pockets are safe");
  assert.ok(toaster.rest);
  assert.deepEqual(g.problems, []);
});

test("pick up, throw, pick up, drop, thirty times over: still one of each thing, one owner, nothing lost", () => {
  const g = new Gym(2); g.place(0, 0, 0, N); g.place(1, 1.5, 0, N);
  const a = g.item(KIND.tv, 0, 0.8), b = g.item(KIND.can, 1.5, 0.8);
  const n0 = g.sim.items.length;
  for (let i = 0; i < 30; i++) {
    for (const [slot, it] of [[0, a], [1, b]] as const) {
      const m = g.move(slot); m.x = it.x; m.z = it.z - 0.6; m.vx = m.vz = 0; // step up to wherever it ended up
      g.do(slot, { k: "grab", item: it.id });
    }
    g.run(12);
    assert.equal(a.state, ItemState.Held); assert.equal(b.state, ItemState.Pocket);
    if (i % 3 === 2) { g.do(0, { k: "drop" }); g.do(1, { k: "drop" }); }
    else { g.do(0, { k: "throw", c: (i % 5) / 4, yaw: i * 0.7, pitch: 0.2 }); g.do(1, { k: "throw", c: 1, yaw: i * 1.3, pitch: -0.1, pocket: true }); }
    g.do(0, { k: "throw", c: 1, yaw: 0, pitch: 0 }); // a second throw with nothing in hand does nothing
    g.seconds(2.5);
    assert.equal(a.state, ItemState.World); assert.equal(b.state, ItemState.World);
  }
  assert.equal(g.sim.items.length, n0, "no item was created or lost");
  assert.deepEqual(g.problems, []);
});

test("catching: two players grab a thing in flight; exactly one gets it, and it stops being a missile", () => {
  const g = new Gym(3); g.place(0, 0, 0, N); g.place(1, -0.7, 5, S); g.place(2, 0.7, 5, S);
  const can = g.give(0, KIND.chicken);
  g.place(0, 0, 0, N);
  g.do(0, { k: "throw", c: 0.3, yaw: N, pitch: 0.5, pocket: true });
  let asked = false;
  for (let i = 0; i < 200; i++) {
    g.run(1);
    if (!asked && can.state === ItemState.World && can.z - GZ > 3.6) { g.do(1, { k: "grab", item: can.id }); g.do(2, { k: "grab", item: can.id }); asked = true; }
  }
  assert.ok(asked);
  const owners = [1, 2].filter((s) => g.sim.players.get(s)!.pockets.includes(can.id));
  assert.equal(owners.length, 1, "one catcher");
  assert.equal(can.state, ItemState.Pocket);
  assert.equal(can.by, -1);
  assert.deepEqual(g.problems, []);
});

test("thrown loot can still be banked, sold and salvaged exactly once (no duplicates through a throw)", () => {
  // (the yard's own arena: forts and the stall live there)
  const { Sim } = await_sim;
  const sim = new Sim(3, undefined, false);
  sim.addPlayer("A");
  const p = sim.players.get(0)!, duck = sim.items[0];
  let seq = 0, act = 0;
  const run = (n: number) => { for (let i = 0; i < n; i++) { sim.pushInput(0, { seq: ++seq, mx: 0, mz: 0, yaw: p.move.yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false }); sim.step(); assert.deepEqual(sim.check(), []); } };
  const at = (x: number, z: number) => { p.move.x = x; p.move.z = z; p.move.vx = p.move.vz = 0; };
  at(duck.x, duck.z - 1); sim.action(0, { seq: ++act, k: "grab", item: duck.id }); run(12);
  assert.equal(p.held, duck.id);
  sim.action(0, { seq: ++act, k: "throw", c: 1, yaw: 0, pitch: 0 });
  sim.action(0, { seq: ++act, k: "bank" }); // too late: it's in the air
  run(120);
  assert.equal(p.bank.length, 0, "you can't bank what you've thrown");
  at(duck.x, duck.z - 1); sim.action(0, { seq: ++act, k: "grab", item: duck.id }); run(12);
  const fort = yardForts[0]; at(fort.mat.x, fort.mat.z);
  sim.action(0, { seq: ++act, k: "bank" }); sim.action(0, { seq: ++act, k: "throw", c: 1, yaw: 0, pitch: 0 }); run(5);
  assert.equal(p.bank.length, 1); assert.equal(duck.state, ItemState.Gone, "banked: it's a record now, not a thing to throw");
  const bankedId=p.bank[0].id;
  sim.action(0, { seq: ++act, k: "salvage", item: bankedId }); sim.action(0, { seq: ++act, k: "salvage", item: bankedId }); run(5);
  assert.equal(sim.ledger.length, 1, "salvaged once");
});

test("the same seed and the same inputs give the same throws, bounces and punches", () => {
  const play = () => {
    const g = new Gym(2); g.place(0, 0, 0, N); g.place(1, 0, 3, S);
    g.give(0, KIND.chicken); g.place(0, 0, 0, N);
    g.do(0, { k: "throw", c: 0.9, yaw: 0.3, pitch: 0.4, pocket: true });
    g.seconds(1, { 0: sprint, 1: () => ({ mz: 1, yaw: S }) });
    g.do(1, { k: "punch", yaw: S }); g.seconds(2);
    return g.sim.hash();
  };
  assert.equal(play(), play());
});

import * as await_sim from "../src/sim/sim.ts";
import { YARD } from "../src/sim/scene.ts";
const yardForts = YARD.forts;
void itemRadius;

test("a hard rubber rebound can finish a two-hit combo on its thrower, only once", () => {
  const g = new Gym(2);
  for (let i = 0; i < 2; i++) {
    g.place(0, 0, 0, N); g.place(1, 0, 1.2, S);
    punch(g, 1, S); g.seconds(PUNCH.cooldown);
  }
  g.place(0, 0, GYM.wallZ - 2.2, N);
  const chicken = g.give(0, KIND.chicken);
  g.do(0, { k: "throw", c: 1, yaw: N, pitch: 0, pocket: true });
  g.seconds(1);
  const hits = g.took("hit");
  assert.equal(hits.length, 1);
  assert.ok(hits[0].t === "hit" && hits[0].ko && hits[0].p === 0 && hits[0].by === 0);
  assert.equal(chicken.by, -1);
  assert.deepEqual(g.problems, []);
});
