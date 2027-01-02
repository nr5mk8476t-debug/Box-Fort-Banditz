// How moving FEELS: the old game's camera and its movement sounds, carried over number for number (RB4, Blake: "I want
// it to practically play like the old game"). The movement RULES were already the old game's (shared/src/movement.ts);
// what the rebuild lacked was this layer: the head bob, the lean into a strafe, the wider view at a sprint, the dip on
// landing, the shake, footsteps, the jump, the landing thump, the winded gasp. None of it touches the simulation.
import { movePose, horizontalSpeed, type MoveState, type MovePose } from "../../shared/src/movement.js";
import { PLAYER, SIM_DT } from "../../shared/src/constants.js";
import { settings } from "./settings.js";
import { sfx } from "./audio.js";

/** A damped spring that stays stable at any frame rate (the old game's: small fixed slices). */
export class Spring {
  value = 0;
  velocity = 0;
  constructor(private stiffness: number, private damping: number) {}
  kick(v: number) { this.velocity += v; }
  update(dt: number): number {
    let left = Math.min(dt, 0.5);
    while (left > 1e-9) {
      const h = Math.min(1 / 240, left);
      this.velocity += (-this.stiffness * this.value - this.damping * this.velocity) * h;
      this.value += this.velocity * h;
      left -= h;
    }
    if (!Number.isFinite(this.value) || !Number.isFinite(this.velocity)) { this.value = 0; this.velocity = 0; }
    return this.value;
  }
}

/** What the camera adds to "eyes at the player's feet + yaw + pitch" this frame. */
export interface CamFeel {
  /** eyes above the feet (stance + bob + the landing dip) */
  eyeY: number;
  /** horizontal field of view, degrees (the setting + the sprint kick) */
  fov: number;
  /** radians; + looks up, + turns right, + leans left */
  dPitch: number; dYaw: number; roll: number;
  /** the walk cycle (for the hands and what's in them) and how far the hands have been knocked down */
  phase: number; hands: number;
  /** reduced motion is on (the gloves and what you hold keep still too) */
  reduced: boolean;
}

export class Feel {
  private headBob = 0;
  private fovKick = 0;
  private roll = 0;
  private lie = 0;
  private trauma = 0;
  private time = 0;
  private eye: number = PLAYER.eyeHeight;
  private camDip = new Spring(170, 20);
  private handDip = new Spring(140, 16);
  private lastPose: MovePose = "idle";
  private wasGrounded = true;
  private wasWinded = false;
  private breath = 0;
  private stride = 0;
  private lastVy = 0;
  private stepDist = 0; private steps = 0; private stride1 = 1.9;
  /** (RB33.1) THE GAIT: half a turn for every footstep you hear, so an arm comes forward as a foot lands, walking or sprinting. (The arms used to run on the head's bob, half as fast again as the feet: a blur, not a run.) */
  private gait = 0;
  private slideTip = 0;
  /** (RB35.1) you came down hard: how fast (m/s) */
  onThump: (speed: number) => void = () => {};
  /** every player grunts at their own pitch */
  voicePitch = 1;
  readonly out: CamFeel = { eyeY: PLAYER.eyeHeight, fov: 90, dPitch: 0, dYaw: 0, roll: 0, phase: 0, hands: 0, reduced: false };
  /** a quick nod of the view (a dive throws it forward, a punch jolts it): a spring, in radians */
  private nod = new Spring(120, 15);
  private twist = new Spring(140, 16);

  addTrauma(t: number) { this.trauma = Math.min(1, this.trauma + t); }

  /** A dive or a flop begins: the view pitches forward as you commit to it. A wall bonk: stars. */
  /** (A7) what you are standing on: main.ts sets it each step, from the map */
  surface = "concrete";
  /** (RB23.0.1) sat in a vehicle: no footsteps, no slide */
  seated = false;
  private scrapeT = 0; private slides = 0;
  dive(flop: boolean) { sfx.diveWhoosh(); this.nod.kick(flop ? -1.4 : -2.2); this.camDip.kick(flop ? -0.5 : -0.9); this.handDip.kick(-0.5); }
  bonk() { this.lastPose = "stumble"; sfx.bonk(); sfx.tumble(); this.addTrauma(0.75); this.nod.kick(3.2); this.camDip.kick(-1.1); }
  /** your punch going out (`side`: which fist), your punch landing, a throw leaving, something hitting YOU */
  punchOut(side: number, heavy = false) { if (heavy) sfx.bigSwing(); else sfx.punchWhoosh(); this.twist.kick(-side * 0.9); this.nod.kick(-0.5); }
  punchLanded(heavy = false) { this.addTrauma(heavy ? 0.31 : 0.22); }
  threw(strength: number) { sfx.throw(strength); this.nod.kick(-0.9 - strength); this.handDip.kick(-0.3); }
  hurt(amount: number) { this.addTrauma(Math.min(0.8, amount)); this.camDip.kick(-0.7 * amount); this.twist.kick((this.time % 1 < 0.5 ? 1 : -1) * 2 * amount); }

  /** After each REAL step of your own player (never a replay): the sounds and one-off jolts movement sets off. */
  step(s: MoveState) {
    const pose = movePose(s), last = this.lastPose;
    if (pose !== last) {
      // (A7) the slide: the belly lands, then it scrapes for as long as it lasts (below); one in twelve squeaks
      if (pose === "slide") { sfx.belly(); if (++this.slides % 12 === 7) sfx.squeakSlide(); this.scrapeT = 0; this.addTrauma(0.2); this.handDip.kick(-0.4); }
      if (this.lastPose === "slide" && pose !== "knocked" && pose !== "stumble") sfx.getUp(this.voicePitch);
      if (this.lastPose === "knocked") sfx.getUp(this.voicePitch);
      if (pose === "dodge") { sfx.dodge(); this.addTrauma(0.15); }
      if (pose === "mantle") {
        sfx.grip(); /* (RB43.7) */ if (horizontalSpeed(s)>7) this.handDip.kick(-.8);
        else sfx.mantle(this.voicePitch);
      }
      if (pose === "stumble") { sfx.stumble(); this.addTrauma(0.6); }
      if (pose === "knocked") { sfx.knockdown(); this.addTrauma(0.5); }
      if (last === "mantle") { this.handDip.kick(-0.5); this.camDip.kick(-0.6); }
    }
    this.lastPose = pose;
    if (this.wasGrounded && !s.grounded && s.vy > 0 && pose !== "mantle" && pose !== "dodge") sfx.jump();
    if (!this.wasGrounded && s.grounded && last !== "mantle") {
      const impact = Math.abs(this.lastVy);
      if (impact > 9) { sfx.heavyLand(); this.onThump(impact); this.addTrauma(Math.min(0.7, impact / 25)); } else sfx.land(impact);
      this.handDip.kick(-Math.min(1.2, impact * 0.08));
      this.camDip.kick(-Math.min(1.6, impact * 0.12));
    }
    if (s.winded && !this.wasWinded) sfx.winded(this.voicePitch);
    this.breath -= SIM_DT;
    if (s.winded && !this.wasWinded) this.breath=1.1;
    if ((s.winded || (pose==="sprint" && s.stamina < .32)) && this.breath <= 0) {
      this.breath = .87 + s.stamina*.6;
      sfx.pant();
    }
    this.wasWinded = s.winded;
    this.wasGrounded = s.grounded;
    this.lastVy = s.vy;
    const hs = horizontalSpeed(s);
    if (s.grounded && hs > 0.5 && pose !== "slide" && pose !== "knocked" && !this.seated) {
      this.stepDist += hs * SIM_DT;
      const kind = s.crouching ? "sneak" : pose === "sprint" ? "sprint" : "walk";
      this.stride1 = kind === "sprint" ? 2.5 : kind === "sneak" ? 1.3 : 1.9;
      if (this.stepDist > this.stride1) { this.stepDist = 0; this.steps++; sfx.step(kind, this.surface);
        if (kind==="sprint") sfx.fabric();
        if (s.carryHeavy) { if (++this.stride%2) sfx.rattle(); else sfx.strain(); } }
    }
    if (pose === "slide" && s.grounded && (this.scrapeT -= SIM_DT) <= 0) { this.scrapeT = 0.11; sfx.scrape(this.surface, hs); }
  }

  /** Once a drawn frame. `strafe` is the A/D axis; `thirdPerson` = the pratfall cam has the camera (no lying back). */
  frame(dt: number, s: MoveState, strafe: number, thirdPerson: boolean): CamFeel {
    this.time += dt;
    const pose = movePose(s), hs = horizontalSpeed(s), reduced = settings.reducedMotion, o = this.out;
    const ease = (rate: number) => 1 - Math.exp(-dt * rate);
    const down = pose === "knocked" || pose === "tumble";

    // eye height follows the stance
    const eyeTarget = down ? 0.35 : pose === "slide" ? PLAYER.slideEyeHeight : s.crouching ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight;
    this.eye += (eyeTarget - this.eye) * ease(12);

    this.gait += (Math.PI * (this.steps + Math.min(1, this.stepDist / this.stride1)) - this.gait) * ease(22);
    // head bob (off with reduced motion)
    if (s.grounded && hs > 0.5 && pose !== "slide") this.headBob += dt * hs * 1.9;
    const bob = Math.sin(this.headBob * 2) * (reduced ? 0 : Math.min(1, hs / PLAYER.sprintSpeed) * (s.crouching ? 0.02 : 0.045));

    // the view widens when you go fast
    const kick = reduced ? 0 : pose === "slide" ? 10 : pose === "dodge" ? 8 : pose === "sprint" ? 5 : 0;
    this.fovKick += (kick - this.fovKick) * ease(6);

    // a slight lean into strafes, more when sliding; a wobble when you stumble
    const rollTarget = (down && !thirdPerson ? (reduced ? 0.2 : 0.55) : 0)
      + (reduced ? 0 : pose === "mantle" && hs>7 ? .13*Math.sin(s.mantleT*11) : 0)
      + (reduced ? 0 : (pose === "slide" ? 0.05 : 0) - strafe * 0.018 + (pose === "stumble" ? Math.sin(this.time * 18) * 0.05 : 0));
    this.roll += (rollTarget - this.roll) * ease(8);

    // shake: trauma squared, so small bumps stay subtle
    this.trauma = Math.max(0, this.trauma - dt * 1.8);
    const amt = reduced ? 0 : this.trauma * this.trauma * settings.screenShake;
    const n = (f: number, ph: number) => Math.sin(this.time * f + ph) * Math.sin(this.time * f * 0.63 + ph * 2.1);

    // knocked down with the pratfall cam off: you're looking up at the sky from the pavement
    this.lie += ((down && !thirdPerson ? 0.55 : 0) - this.lie) * ease(8);

    const dip = this.camDip.update(dt), hands = this.handDip.update(dt), nod = this.nod.update(dt), twist = this.twist.update(dt);
    // (the belly slide tips the view down a touch for as long as it lasts: you're looking along the floor)
    this.slideTip += ((pose === "slide" ? -0.07 : 0) - this.slideTip) * ease(9);
    const still = reduced ? 0 : 1;
    o.eyeY = this.eye + bob + (reduced ? 0 : dip);
    o.fov = settings.fov + this.fovKick;
    o.dPitch = n(41, 0) * 0.035 * amt + this.lie + (nod * 0.03 + this.slideTip) * still;
    o.dYaw = n(37, 3) * 0.035 * amt + twist * 0.012 * still;
    o.reduced = reduced;
    o.roll = Math.max(-0.6, Math.min(0.6, this.roll + n(29, 7) * 0.05 * amt));
    o.phase = this.gait * 2;
    o.hands = hands; // (your gloves only, not the view: `stillHands` is the setting for those)
    return o;
  }
}
