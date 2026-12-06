// The camera feel, headless: the old game's numbers, and nothing that can throw the camera off at a bad frame rate.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Feel, Spring } from "../src/feel.ts";
import { settings } from "../src/settings.ts";
import { makeMoveState, stepMovement, type MoveInput } from "../../shared/src/movement.ts";
import { PLAYER } from "../../shared/src/constants.ts";
import { yardArena } from "../src/sim/scene.ts";

const arena = yardArena();
const inp = (seq: number, o: Partial<MoveInput> = {}): MoveInput => ({ seq, mx: 0, mz: 0, yaw: Math.PI, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...o });
/** play `secs` of one held input at `fps`, the way the game's frame loop does */
function run(feel: Feel, s: ReturnType<typeof makeMoveState>, o: Partial<MoveInput>, secs: number, fps = 60) {
  let acc = 0, seq = 0, out = feel.out;
  for (let f = 0; f < secs * fps; f++) {
    acc += 1 / fps;
    while (acc >= 1 / 60) { stepMovement(s, inp(seq++, o), arena); feel.step(s); acc -= 1 / 60; }
    out = feel.frame(1 / fps, s, o.mx ?? 0, true);
  }
  return out;
}
const fresh = () => { settings.reducedMotion = false; settings.fov = 90; settings.screenShake = 1; return { feel: new Feel(), s: makeMoveState(0, -4, Math.PI) }; };

test("standing still: the old game's view (eyes at 1.55 m, 90 degrees wide, level)", () => {
  const { feel, s } = fresh(), o = run(feel, s, {}, 1);
  assert.ok(Math.abs(o.eyeY - PLAYER.eyeHeight) < 1e-3);
  assert.equal(Math.round(o.fov * 100) / 100, 90);
  assert.ok(Math.abs(o.roll) < 1e-6 && Math.abs(o.dPitch) < 1e-6 && Math.abs(o.dYaw) < 1e-6);
});

test("a sprint widens the view by 5 degrees and bobs the head; walking doesn't widen it", () => {
  const { feel, s } = fresh();
  assert.ok(Math.abs(run(feel, s, { mz: 1 }, 1.5).fov - 90) < 0.05, "walking keeps 90");
  let lo = 9, hi = 0, fov = 0;
  for (let i = 0; i < 60; i++) { const o = run(feel, s, { mz: 1, sprint: true }, 1 / 30); lo = Math.min(lo, o.eyeY); hi = Math.max(hi, o.eyeY); fov = o.fov; }
  assert.ok(fov > 94.5 && fov <= 95.01, `sprint view ${fov}`);
  assert.ok(hi - lo > 0.05 && hi - lo < 0.1, `bob of ${(hi - lo).toFixed(3)} m (the old game's is 0.09 at full sprint)`);
});

test("crouching brings the eyes down to 1.0 m; a strafe leans the view the way you go", () => {
  const { feel, s } = fresh();
  assert.ok(Math.abs(run(feel, s, { crouch: true }, 1).eyeY - PLAYER.crouchEyeHeight) < 0.01);
  const b = fresh();
  assert.ok(run(b.feel, b.s, { mx: 1 }, 0.6).roll < -0.01, "strafing right leans right");
  assert.ok(run(b.feel, b.s, { mx: -1 }, 0.8).roll > 0.01, "strafing left leans left");
});

test("reduced motion: no bob, no widening, no lean", () => {
  const { feel, s } = fresh();
  settings.reducedMotion = true;
  let lo = 9, hi = 0, o = feel.out;
  for (let i = 0; i < 60; i++) { o = run(feel, s, { mz: 1, mx: 1, sprint: true }, 1 / 30); lo = Math.min(lo, o.eyeY); hi = Math.max(hi, o.eyeY); }
  settings.reducedMotion = false;
  assert.ok(hi - lo < 1e-6 && Math.abs(o.fov - 90) < 1e-6 && Math.abs(o.roll) < 1e-6);
});

test("a jump dips the camera on landing and it settles; at 10 frames a second nothing blows up", () => {
  for (const fps of [144, 60, 10]) {
    const { feel, s } = fresh();
    run(feel, s, { jump: true }, 0.1, fps);
    let low = 9;
    for (let i = 0; i < 30; i++) low = Math.min(low, run(feel, s, {}, 0.1, fps).eyeY);
    const end = run(feel, s, {}, 1.5, fps);
    assert.ok(Number.isFinite(low) && low > 1.2, `${fps} fps: lowest eye ${low}`);
    if (fps >= 60) assert.ok(low < PLAYER.eyeHeight - 0.02, `${fps} fps: the landing dips (${low.toFixed(3)})`);
    assert.ok(Math.abs(end.eyeY - PLAYER.eyeHeight) < 0.005, `${fps} fps: settles (${end.eyeY})`);
  }
  const sp = new Spring(170, 20);
  sp.kick(-50);
  for (let i = 0; i < 20; i++) sp.update(0.4);
  assert.ok(Number.isFinite(sp.value) && Math.abs(sp.value) < 1e-3);
});
