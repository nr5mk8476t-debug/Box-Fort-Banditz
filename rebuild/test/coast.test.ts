import { test } from "node:test";
import assert from "node:assert/strict";
import { makeMoveState, stepMovement } from "../../shared/src/movement.ts";
import { PLAYER, SIM_DT } from "../../shared/src/constants.ts";
import { bellyDrag, stepPlayer } from "../src/sim/rules.ts";
import { SLIDE } from "../src/sim/tune.ts";
import type { Surface } from "../src/sim/surface.ts";
import { gymArena, GX, GZ, GYM } from "./gym.ts";

function coast(surface?: Surface, forward = 1) {
  const arena = gymArena(), s = makeMoveState(GX, GZ);
  s.vz = PLAYER.sprintSpeed;
  s.grounded = true;
  for (let seq = 1; seq <= 90; seq++) {
    const input = { seq, mx: 0, mz: forward, yaw: 0, pitch: 0, sprint: true, jump: false, crouch: seq === 1, dodge: false };
    if (surface && seq > 1) stepMovement(s, input, arena, SIM_DT, bellyDrag(surface));
    else stepPlayer(s, input, arena);
    if (s.slideT <= 0) return s.z - GZ;
  }
  throw Error("Slide never ended");
}

test("a full pavement dive travels 6–8 m even holding forward, with distinct soft and smooth floors", () => {
  const pavement = coast(), grass = coast("grass"), tiles = coast("tiles");
  console.log({ pavement, grass, tiles });
  assert.ok(pavement >= 6 && pavement <= 8);
  assert.ok(Math.abs(coast("concrete", 0) - coast("concrete")) < 0.12);
  assert.ok(grass < pavement && coast("carpet") < pavement && tiles > pavement);
});

test("descending a kerb gains speed but stays below the downhill limit", () => {
  const arena = gymArena(), s = makeMoveState(GX, GZ + GYM.kerbZ - 0.5);
  s.y = GYM.kerbH;
  s.vz = 12;
  s.slideT = 0.7;
  s.grounded = true;
  for (let seq = 1; seq <= 15; seq++) {
    const speed = s.vz;
    stepPlayer(s, { seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false }, arena);
    assert.ok(s.vz <= SLIDE.maxSpeed);
    if (s.y === 0) { assert.ok(s.vz > speed); return; }
  }
  assert.fail("Didn't reach the lower pavement");
});
