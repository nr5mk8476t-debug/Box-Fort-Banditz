// One step of one player: the shared movement, plus the rebuild's own rules that depend only on you and the map. The
// host and your own machine both run THIS, so a slip, a dive or a wall bonk is predicted the instant it happens.
import { SQUARE, SQ } from "./square.js";
import { stepMovement, groundHeightAt, type MoveInput, type MoveState } from "../../../shared/src/movement.js";
import { nearBoxes, footSd, type ArenaLayout } from "../../../shared/src/arena.js";
import { PLAYER, SIM_DT } from "../../../shared/src/constants.js";
import { YARD, MAP } from "./scene.js";
import { CITY } from "./city.js";
import { BIT, GEAR_FX, PUSHING, TROLLEY, DRIVING, LADEN, FORK, WETGROUND } from "./gear.js"; import { WET } from "./wet.js";
import { SLING } from "./claw.js";
import { STUCK, SNARE_FX } from "./snares.js";
import { keepOut } from "./gates.js";
import { surfaceAt, type Surface } from "./surface.js";
import { SLIDE } from "./tune.js";

/** Knockdowns have a budget (M1 proposal 6.3): 1.2 s down, then 2.5 s when nothing can knock you down again. */
export const SLIP = { down: 1.2, immune: 2.5, r: 0.5, skid: 0.6 };

/** What happened this step, if anything: you slipped on a peel, belly-slid into a wall, or started a dive. */
export type StepEvent = "" | "slip" | "bonk" | "dive" | "flop";

/** (RB15) is this spot hard going for wheels: the grass and dirt of the roundabout's middle? */
const soft = (x: number, z: number) => SQUARE ? MAP === "city" && Math.abs(x) > SQ.gap && Math.abs(x) < SQ.park[0] && Math.abs(z) > SQ.band && Math.abs(z) < SQ.park[1] : MAP === "city" && x * x + z * z < CITY.kerb * CITY.kerb && x * x + z * z > 12 * 12;

/** `gear`: what the player has bought (sim/gear.ts bits). The host and the player's own machine pass the same. */
/** A thing in the street that's in your way but isn't part of the map (a shopping trolley someone else has, or nobody has). */
export interface Solid { x: number; z: number; /** (RB19) its radius, if it isn't a trolley (a car let down off its hoist) */ r?: number }
const NO_SOLIDS: Solid[] = [];
/** would a standing player overlap a wall here? (their middle, a little off the floor) */
function blockedAt(arena: ArenaLayout, x: number, y: number, z: number): boolean {
  const r = PLAYER.radius - 0.02, cy = y + 0.9;
  for (const b of nearBoxes(arena, x, z, r + 0.5)) {
    if (cy < b.y - b.h / 2 || cy > b.y + b.h / 2) continue;
    if (b.poly) { if (footSd(b, x, z).d < r) return true; continue; } // (RB23.1: its real outline, not the square round it)
    const dx = Math.max(Math.abs(x - b.x) - b.w / 2, 0), dz = Math.max(Math.abs(z - b.z) - b.d / 2, 0);
    if (dx * dx + dz * dz < r * r) return true;
  }
  return false;
}
/** is any of the forklift's discs in a wall, with its middle here and pointing this way? */
export function forkBlocked(arena: ArenaLayout, x: number, y: number, z: number, yaw: number, slack = 0): boolean {
  const r = FORK.r - slack, cy = y + 0.9, sx = Math.sin(yaw), sz = Math.cos(yaw);
  for (const off of FORK.discs) {
    const cx = x + sx * off, cz = z + sz * off;
    for (const b of nearBoxes(arena, cx, cz, r + 0.5)) {
      if (cy < b.y - b.h / 2 || cy > b.y + b.h / 2) continue;
      if (b.poly) { if (footSd(b, cx, cz).d < r) return true; continue; }
      const dx = Math.max(Math.abs(cx - b.x) - b.w / 2, 0), dz = Math.max(Math.abs(cz - b.z) - b.d / 2, 0);
      if (dx * dx + dz * dz < r * r) return true;
    }
  }
  return false;
}
function forkEase(s: MoveState, arena: ArenaLayout, yaw: number, x0: number, z0: number) {
  const r = FORK.r, cy = s.y + 0.9, sx = Math.sin(yaw), sz = Math.cos(yaw);
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const off of FORK.discs) {
      const cx = s.x + sx * off, cz = s.z + sz * off;
      for (const b of nearBoxes(arena, cx, cz, r + 0.5)) {
        if (cy < b.y - b.h / 2 || cy > b.y + b.h / 2) continue;
        const ax = Math.abs(cx - b.x) - b.w / 2, az = Math.abs(cz - b.z) - b.d / 2;
        let nx = 0, nz = 0, push = 0;
        if (b.poly) { const q = footSd(b, cx, cz); if (q.d >= r) continue; nx = q.nx; nz = q.nz; push = r - q.d; }
        else if (ax <= 0 && az <= 0) { // the disc's middle is INSIDE the box: out by the nearer face
          if (ax > az) { nx = cx >= b.x ? 1 : -1; push = r - ax; } else { nz = cz >= b.z ? 1 : -1; push = r - az; }
        } else {
          const dx = Math.max(ax, 0) * (cx >= b.x ? 1 : -1), dz = Math.max(az, 0) * (cz >= b.z ? 1 : -1), d = Math.sqrt(dx * dx + dz * dz);
          if (d >= r) continue;
          nx = dx / d; nz = dz / d; push = r - d;
        }
        push = Math.min(push, 0.35); // (a step at a time: never thrown across the room)
        if (blockedAt(arena, s.x + nx * push, s.y, s.z + nz * push)) continue;
        s.x += nx * push; s.z += nz * push; moved = true;
        const into = s.vx * nx + s.vz * nz;
        if (into < 0) { s.vx -= nx * into; s.vz -= nz * into; }
      }
    }
    if (!moved) return;
  }
  // (still in something after three goes, as in a corner tighter than it is long: this step doesn't happen)
  if (forkBlocked(arena, s.x, s.y, s.z, yaw, 0.04) && !forkBlocked(arena, x0, s.y, z0, yaw, 0.04)) { s.x = x0; s.z = z0; s.vx = s.vz = 0; }
}
export function bellyDrag(surface: Surface): number {
  switch (surface) {
    case "carpet": case "grass": return 14;
    case "gravel": case "dirt": return 11;
    case "tiles": return 5;
    default: return 9;
  }
}

/** `solids`: the trolleys in your way (not the one you push). You're eased out of them: the host and your own machine agree, since both know where they stand. */
export function stepPlayer(s: MoveState, inp: MoveInput, arena: ArenaLayout, gear = 0, solids: Solid[] = NO_SOLIDS): StepEvent {
  const x0 = s.x, z0 = s.z, ev = stepBody(s, inp, arena, gear, solids);
  keepOut(s, x0, z0, gear); // (RB37) PRIVATE PROPERTY: the last word on where that step ended (gates.ts)
  return ev;
}
function stepBody(s: MoveState, inp: MoveInput, arena: ArenaLayout, gear: number, solids: Solid[]): StepEvent {
  const startHeight = s.y;
  const wasSliding = s.slideT > SIM_DT, slideLeft = s.slideT, wasGrounded = s.grounded;
  const sp0 = Math.sqrt(s.vx * s.vx + s.vz * s.vz), dx0 = sp0 > 1e-6 ? s.vx / sp0 : Math.sin(inp.yaw), dz0 = sp0 > 1e-6 ? s.vz / sp0 : Math.cos(inp.yaw);
  let ev: StepEvent = "";
  // PUSHING A TROLLEY (RB15): both hands on the handle, so no jumping, sliding or dodging
  const pushing = (gear & PUSHING) !== 0;
  if (pushing && (inp.jump || inp.crouch || inp.dodge)) inp = { ...inp, jump: false, crouch: false, dodge: false };
  // DRIVING THE FORKLIFT (RB22.6): it goes where it points (no sidestep, no sprint, no jumping about), slower backwards
  const driving = (gear & DRIVING) !== 0, x0 = s.x, z0 = s.z;
  if (driving) {
    inp = { ...inp, mx: 0, mz: inp.mz < 0 ? inp.mz * FORK.reverse : inp.mz, sprint: false, jump: false, crouch: false, dodge: false };
    // (RB22.7, the review: roller skates made it coast 5 m after you let go) What you WEAR is for your own feet.
    // In the seat none of it applies: not the skates, the shoes, the springs nor the pads. You still have it on.
    gear &= DRIVING | LADEN;
  }

  // (RB33) ON SOMEBODY'S TAPE: no running, jumping, dodging or sliding, just big slow sticky steps
  const taped = (gear & STUCK) !== 0 && s.knockT <= 0;
  if (taped) { inp = { ...inp, sprint: false, jump: false, dodge: false, crouch: inp.crouch && s.crouching }; s.slideT = 0; s.dodgeT = 0; }

  // THE FLOP: sprint + crouch before you're up to slide speed. Short, silly, and it still gets you under things.
  const crouchPressed = inp.crouch && !s.crouchLatch;
  if (crouchPressed && inp.sprint && inp.mz > 0.1 && s.grounded && sp0 < PLAYER.slideMinSpeed && s.slideT <= 0 && s.slideCd <= 0
    && s.stumbleT <= 0 && s.dodgeT <= 0 && s.knockT <= 0 && s.mantleT <= 0 && !s.carryHeavy && !s.winded) {
    const fx = sp0 > 2 ? dx0 : Math.sin(inp.yaw), fz = sp0 > 2 ? dz0 : Math.cos(inp.yaw);
    s.vx = fx * SLIDE.flopSpeed; s.vz = fz * SLIDE.flopSpeed;
    s.slideT = SLIDE.flopTime; s.crouching = true;
    s.stamina = Math.max(0, s.stamina - SLIDE.flopStamina); s.staminaDelay = PLAYER.staminaRegenDelay;
    ev = "flop";
  }

  // ---- gear that changes the step itself (RB15)
  const stamina0 = s.stamina, winded0 = s.winded, vx0 = s.vx, vz0 = s.vz, carry0 = s.carryMul, skates = (gear & BIT.skates) !== 0;
  if (skates) s.carryMul = carry0 * (soft(s.x, s.z) ? GEAR_FX.skateSlow : GEAR_FX.skateFast);
  if (pushing) s.carryMul *= soft(s.x, s.z) ? TROLLEY.soft : TROLLEY.speed; // (wheels: fine on tarmac, hopeless on grass)
  if (taped) s.carryMul *= SNARE_FX.tapeSlow;
  // (the forklift carries the load, not you: its speed is its own whatever is on it or in your pockets)
  const heavy0 = s.carryHeavy;
  if (driving) { s.carryMul = FORK.speed * (gear & LADEN ? FORK.laden : 1) * (soft(s.x, s.z) ? FORK.soft : 1); s.carryHeavy = false; }
  // Only query floor materials during a slide. Prediction and host use the same plan.
  const drag = s.slideT > 0 ? bellyDrag(surfaceAt(s.x, s.z, s.y)) * (gear & WETGROUND ? WET.slide : 1) : undefined;
  stepMovement(s, inp, arena, SIM_DT, drag);
  s.carryMul = carry0; s.carryHeavy = heavy0;
  // ITS BODY (RB22.7): four discs along its length, turned the way it points. Where one of them is in a wall the
  // whole machine is eased out of it, so it can't drive its forks or its tail through one, and turning beside a wall
  // pushes it away from the wall instead of through it. Never eased to where YOU wouldn't fit.
  if (driving) forkEase(s, arena, inp.yaw, x0, z0);
  // A TROLLEY IN THE WAY (Blake: "make it solid"): you can't walk through it, though you can jump it
  if (solids.length && s.y < TROLLEY.over) for (const t of solids) {
    const dx = s.x - t.x, dz = s.z - t.z, d2 = dx * dx + dz * dz, min = PLAYER.radius + (t.r ?? TROLLEY.r);
    if (d2 >= min * min) continue;
    const d = Math.sqrt(d2), nx = d > 1e-4 ? dx / d : Math.sin(inp.yaw + Math.PI), nz = d > 1e-4 ? dz / d : Math.cos(inp.yaw + Math.PI);
    const ex = t.x + nx * min, ez = t.z + nz * min;
    if (blockedAt(arena, ex, s.y, ez)) continue; // (never shoved into a wall: squeeze past instead)
    s.x = ex; s.z = ez;
    const into = s.vx * nx + s.vz * nz;
    if (into < 0 && s.slideT <= 0) { s.vx -= nx * into; s.vz -= nz * into; } // (a belly slide keeps its speed: it's about to tip the thing)
  }
  // RUNNING SHOES: some of what the sprint cost comes back
  if (gear & BIT.shoes && s.stamina < stamina0) s.stamina += (stamina0 - s.stamina) * GEAR_FX.shoesSave;
  // (RB37) THE PADDED SLING: hauling a big thing tires you as you walk (stepMovement); most of that comes back. You're no quicker for it
  if (gear & SLING && s.carryHeavy && !pushing && !driving && s.stamina < stamina0) { s.stamina += (stamina0 - s.stamina) * GEAR_FX.slingSave; if (s.stamina > 0 && !winded0) s.winded = false; }
  // SPRING BOOTS: a jump leaves the ground faster
  if (gear & BIT.springs && wasGrounded && !s.grounded && inp.jump && s.vy > PLAYER.jumpSpeed * 0.9 && s.vy < PLAYER.jumpSpeed * 1.05) s.vy *= GEAR_FX.jump;
  // ROLLER SKATES: stop pushing and you roll on
  if (skates && s.grounded && wasGrounded && s.slideT <= 0 && s.knockT <= 0 && Math.abs(inp.mx) < 0.1 && Math.abs(inp.mz) < 0.1 && !soft(s.x, s.z)) {
    const was = Math.sqrt(vx0 * vx0 + vz0 * vz0), now = Math.sqrt(s.vx * s.vx + s.vz * s.vz);
    if (was > 0.6 && now < was && now > was * 0.5) { s.vx = vx0 * GEAR_FX.coast; s.vz = vz0 * GEAR_FX.coast; } // (not into a wall: that stop is real)
  }

  if (!wasSliding && ev === "" && s.slideT > 0 && slideLeft <= 0) {
    // THE DIVE: the faster you came in, the faster (and further) you go
    const pads = (gear & BIT.pads) !== 0; // KNEE PADS: faster, and for longer
    const sp = Math.sqrt(s.vx * s.vx + s.vz * s.vz), want = Math.min(SLIDE.maxSpeed, sp0 * SLIDE.entryBoost) * (pads ? GEAR_FX.slideSpeed : 1);
    if (sp > 1e-6) { s.vx *= want / sp; s.vz *= want / sp; }
    if (pads) s.slideT *= GEAR_FX.slideTime;
    ev = "dive";
  } else if (wasSliding) {
    const sp1 = Math.sqrt(s.vx * s.vx + s.vz * s.vz);
    if (sp0 >= SLIDE.bonkMinSpeed && sp1 < sp0 * (1 - SLIDE.bonkLoss) && s.knockT <= 0) {
      // BONK: belly-first into a wall. You bounce off it and see stars; you never stick to it or go through it.
      s.slideT = 0; s.slideCd = PLAYER.slideCooldown; s.crouching = false;
      s.stumbleT = Math.max(s.stumbleT, SLIDE.bonkStun);
      s.vx = -dx0 * SLIDE.bonkRebound; s.vz = -dz0 * SLIDE.bonkRebound;
      ev = "bonk";
    } else if (s.slideT > 0 && !s.grounded && wasGrounded && s.vy <= 0) {
      // off a kerb or a low step: keep sliding down it instead of standing up in mid-air
      const g = groundHeightAt(s.x, s.z, arena.boxes, s.y + 0.01);
      if (s.y - g <= SLIDE.kerbSnap) { s.y = g; s.vy = 0; s.grounded = true; }
    }
  }

  // Descending shallow steps converts the drop to speed. Preserve any speed
  // earned by knee pads, but never add more above the downhill limit.
  const drop = startHeight - s.y;
  if (wasSliding && wasGrounded && s.grounded && s.slideT > 0 && drop > 0 && drop <= SLIDE.kerbSnap) {
    const speed = Math.hypot(s.vx, s.vz);
    if (speed > 0.1 && speed < SLIDE.maxSpeed) {
      const gain = Math.min(SLIDE.maxSpeed, Math.sqrt(speed * speed + 2 * PLAYER.gravity * drop)) / speed;
      s.vx *= gain; s.vz *= gain;
    }
  }
  if (!s.grounded || s.knockT > 0 || s.immuneT > 0 || s.y > 0.3) return ev;
  for (const p of YARD.peels) {
    const dx = s.x - p.x, dz = s.z - p.z;
    if (dx * dx + dz * dz < SLIP.r * SLIP.r) {
      s.knockT = SLIP.down; s.immuneT = SLIP.down + SLIP.immune;
      s.vx *= SLIP.skid; s.vz *= SLIP.skid; s.slideT = 0; s.dodgeT = 0;
      return "slip";
    }
  }
  return ev;
}
