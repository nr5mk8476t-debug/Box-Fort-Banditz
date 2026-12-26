// RB28: the four merchants as PEOPLE: where they stand, what they mutter, and the bit of business each gets up to when
// somebody is near. None of it is the simulation's: a counter works the same whatever its merchant is doing.
import { MERCHANTS, standOf, type Trade } from "./sim/square.js";
import { FLAG } from "./net/codec.js";
import type { DrawPlayer } from "./render/view.js";
import type { Mood, Outfit } from "./render/bean.js";

const G0 = FLAG.connected | FLAG.grounded;
export const VOICE: Record<Trade, number> = { sell: 1.25, scrap: 1.05, build: 0.72, gear: 0.88 };
const OUTFIT: Record<Trade, Outfit> = { sell: "penny", scrap: "steve", build: "dave", gear: "barry" };
const IDLE: Record<Trade, string[]> = {
  sell: ["Best I can do is twelve bucks.", "You call that legendary?", "I've seen better merchandise in a bin.", "Don't lean on the counter. It's a rental.", "I'm not crying. That's a receipt.", "Look with your eyes. Looking's free. Today."],
  scrap: ["If it's got a screw in it, it's mine.", "That noise is normal. It's new, but it's normal.", "Fingers are just handles you grew yourself.", "I could make something terrible out of that.", "She only bites if you feed her."],
  build: ["She's close enough to square.", "That's a structural piece of sticky tape.", "Building permit? Never heard of one.", "Should hold up unless it rains.", "Measure once, cut twice, blame the wood.", "I've only had four collapse. This week."],
  gear: ["You can never have too much rope.", "I packed for a weekend in 1998. Never unpacked.", "Is it heavy? I can't feel my legs.", "There's a smaller backpack in the backpack.", "If I go over, just roll me north."],
};
const AFTER: Record<Trade, string[]> = {
  sell: ["Pleasure doing business. Mostly for me.", "There goes my retirement.", "I hope you're proud of yourself.", "Count it. I did. Twice. Weeping."],
  scrap: ["OH, SHE LIKED THAT.", "Crunchy on the outside!", "Best part of my day, that.", "Smell that? That's progress."],
  build: ["I'll send the lads round. There's no lads. It's me.", "Done by lunchtime. Don't say which lunchtime.", "Mind the wet tape."],
  gear: ["Straps on both shoulders! Safety!", "Suits you. Everything suits you when you can't turn round.", "Bring it back heavier."],
};
export interface Act { name: string; secs: number }
const ACTS: Record<Trade, Act[]> = { sell: [{ name: "coin", secs: 3.2 }, { name: "guard", secs: 2.4 }, { name: "count", secs: 3.6 }], scrap: [{ name: "spark", secs: 3 }, { name: "spanner", secs: 2.4 }, { name: "inspect", secs: 3.2 }], build: [{ name: "thumb", secs: 3.4 }, { name: "saw", secs: 2.4 }, { name: "plan", secs: 4 }], gear: [{ name: "topple", secs: 4 }, { name: "wobble", secs: 2.6 }, { name: "flex", secs: 3 }] };
export interface Fx { say(id: Trade, text: string, secs?: number): void; cue(key: number, what: "punch" | "hit" | "bonk" | "cheer"): void; sound(id: Trade, name: string): void; burst(x: number, y: number, z: number, n: number, col: number, power: number): void }

export const KEY = 3100;
/** they all stand on a crate back there: it is a high counter */
const STAND = 0.36;
export class Merchants {
  readonly draw: DrawPlayer[]; private act: (Act & { t: number; beat: number })[] = []; private next: number[]; private talk: number[]; private turn = [0, 0, 0, 0]; private line = [0, 0, 0, 0]; soot = 0; private readonly face: ({ mood: Mood; secs: number } | undefined)[] = [];
  constructor(private readonly fx: Fx) {
    this.draw = MERCHANTS.map((m, i) => { const s = standOf(m); return { slot: 0, x: s.x, y: STAND, z: s.z, yaw: s.yaw, pitch: 0, speed: 0, flags: G0, held: 0, me: false, connected: true, outfit: OUTFIT[m.id], key: KEY + i, pose: {} }; });
    this.next = MERCHANTS.map((_, i) => 5 + i * 3.1); this.talk = MERCHANTS.map((_, i) => 3 + i * 2);
  }
  /** what somebody just did at this counter */
  thank(id: Trade, big = false) { const i = MERCHANTS.findIndex((m) => m.id === id), l = AFTER[id]; this.act[i] = undefined!;
    // (RB37) PENNY hates to see it go; the other three have had a good day
    this.face[i] = { mood: id === "sell" ? (big ? "scared" : "shifty") : "pleased", secs: big ? 3.4 : 2.2 }; this.fx.cue(KEY + i, id === "sell" ? (big ? "bonk" : "hit") : "cheer"); this.fx.say(id, l[this.line[i]++ % l.length]); this.talk[i] = 9; }
  /** (RB33) PENNY has gone home for the night: nobody at the pink counter, nobody talking there */
  pennyOut = false;
  /** you came with nothing to trade */
  empty(what: "sell" | "scrap") { this.fx.say(what, what === "sell" ? "You've brought me... nothing. How thoughtful." : "She's hungry and you've brought her NOTHING?"); }
  /** Steve's shredder has just eaten something (which materials) */
  ate(parts: string[]) {
    const m = MERCHANTS[1], x = m.n[0] * 6 + m.n[1] * 1.3, z = m.n[1] * 6 - m.n[0] * 1.3; const LOOK: Record<string, [number, string]> = { fabric: [0xfff1f6, "puff"], metal: [0xcfd6df, "crunch"], wood: [0xc98d4f, "crunch"], electronics: [0xfff27a, "zap"], rubber: [0x55525e, "squeak"], luxury: [0xf2cb67, "crunch"] };
    parts.slice(0, 3).forEach((p) => { const l = LOOK[p]; if (!l) return; this.fx.burst(x, 1.9, z, 9, l[0], 0.9); this.fx.sound("scrap", l[1]); }); if (parts.length > 2) this.soot = 4;
  }
  /** `px`, `pz`: you; nothing goes on when nobody is there to see it */
  step(dt: number, px: number, pz: number, calm: boolean) {
    const near = px * px + pz * pz < 24 * 24; this.soot = Math.max(0, this.soot - dt);
    MERCHANTS.forEach((m, i) => {
      const d = this.draw[i], s = standOf(m), a = this.act[i], pose = (d.pose ??= {}); d.x = s.x; d.z = s.z; d.y = STAND; d.flags = G0; d.pitch = 0; d.yaw = s.yaw; pose.mood = m.id === "sell" ? "angry" : "calm"; pose.carrying = false;
      if (!near || (this.pennyOut && m.id === "sell")) { this.act[i] = undefined!; return; }
      { const f = this.face[i]; if (f) { pose.mood = f.mood; if ((f.secs -= dt) <= 0) this.face[i] = undefined; } }
      // they look at you if you're on their side
      const ex = px - s.x, ez = pz - s.z, front = ex * m.n[0] + ez * m.n[1]; if (front > 0.8) { let t = Math.atan2(ex, ez) - s.yaw; t = Math.atan2(Math.sin(t), Math.cos(t)); d.yaw = s.yaw + Math.max(-0.7, Math.min(0.7, t)); }
      if (this.soot > 0 && m.id === "scrap") pose.mood = "dizzy";
      if ((this.talk[i] -= dt) <= 0) { this.talk[i] = 14 + ((i * 7 + this.line[i] * 3) % 9); if (front > 1 && ex * ex + ez * ez < 49) { const l = IDLE[m.id]; this.fx.say(m.id, l[this.line[i]++ % l.length]); } }
      if (!a) { if (!calm && (this.next[i] -= dt) <= 0) { const l = ACTS[m.id]; this.act[i] = { ...l[this.turn[i]++ % l.length], t: 0, beat: 0 }; this.next[i] = 11 + ((i * 5 + this.turn[i] * 3) % 8); } return; }
      a.t += dt; const k = a.t, beat = (n: number, at: number) => a.beat === n && k >= at && (a.beat++, true), X = (u: number, r: number): [number, number] => [m.n[0] * r + m.n[1] * u, m.n[1] * r - m.n[0] * u];
      if (a.name === "coin") { if (beat(0, 0.1)) { this.fx.sound(m.id, "coin"); const [x, z] = X(0.6, 6.4); this.fx.burst(x, 1.25, z, 3, 0xf2cb67, 0.5); this.fx.say(m.id, "MY COIN! Come back!", 1.8); } d.yaw += Math.sin(k * 9) * 0.5; const sh = Math.sin(Math.min(1, k / 1.2) * Math.PI) * 1.1, [x, z] = X(sh, 5.3); d.x = x; d.z = z; pose.mood = "scared"; if (k > 1.3 && k < 2.2) { d.flags |= FLAG.crouching; } }
      else if (a.name === "guard") { pose.mood = "scared"; pose.carrying = true; const [x, z] = X(0.75, 5.2); d.x = x; d.z = z; d.yaw = s.yaw + Math.sin(k * 5) * 0.8; if (beat(0, 0.2)) this.fx.say(m.id, "Hands where the till can see them.", 2); }
      else if (a.name === "spark") { if (beat(0, 0.5) || beat(1, 0.9) || beat(2, 1.2)) { const [x, z] = X(1.3, 6); this.fx.burst(x, 1.9, z, 7, 0xfff27a, 1); this.fx.sound(m.id, "zap"); } if (k > 1.2) { pose.mood = "dizzy"; if (beat(3, 1.4)) { this.fx.cue(KEY + i, "bonk"); this.fx.say(m.id, "She does that. She does that.", 2); } } }
      else if (a.name === "spanner") { if (beat(0, 0.3)) this.fx.sound(m.id, "clang"); if (k > 0.4 && k < 1.7) d.flags |= FLAG.crouching; if (beat(1, 1.8)) this.fx.say(m.id, "Found it. And someone's sandwich.", 2); }
      else if (a.name === "thumb") { if (beat(0, 0.2) || beat(1, 0.65)) { this.fx.cue(KEY + i, "punch"); this.fx.sound(m.id, "hammer"); } if (beat(2, 1.15)) { this.fx.cue(KEY + i, "punch"); this.fx.sound(m.id, "ow"); const [x, z] = X(-0.5, 5.9); this.fx.burst(x, 1.5, z, 8, 0xffe02e, 1); this.fx.say(m.id, "ME THUMB! ...That's load-bearing, that.", 2.2); } if (k > 1.2) { pose.mood = "scared"; d.x += Math.sin(k * 30) * 0.03; } }
      else if (a.name === "saw") { d.yaw += 0.5; d.pitch = -0.3; if (beat(0, 0.2) || beat(1, 0.8) || beat(2, 1.4)) this.fx.sound(m.id, "saw"); d.x += m.n[1] * Math.sin(k * 12) * 0.05; d.z -= m.n[0] * Math.sin(k * 12) * 0.05; }
      else if (a.name === "topple") { if (k < 0.9) { d.yaw += Math.sin(k * 14) * 0.25; pose.mood = "scared"; if (beat(0, 0.1)) this.fx.say(m.id, "Whoa. Whoa. WHOA.", 1.2); } else if (k < 3) { d.flags = FLAG.connected | FLAG.knocked | FLAG.grounded; pose.mood = "dizzy"; if (beat(1, 0.95)) this.fx.sound(m.id, "thump"); if (beat(2, 1.9)) this.fx.say(m.id, "I meant to do that. Still open!", 2); } }
      // (RB37) a third bit of business each
      else if (a.name === "count") { pose.carrying = k < 3; d.pitch = -0.35; if (beat(0, 0.3) || beat(1, 0.8) || beat(2, 1.3) || beat(3, 1.8)) this.fx.sound(m.id, "coin"); if (beat(4, 0.35)) this.fx.say(m.id, "One for you. One for me. Two for me.", 2.6); if (k > 3) pose.mood = "pleased"; }
      else if (a.name === "inspect") { pose.carrying = true; pose.mood = "shifty"; d.pitch = -0.45 + Math.sin(k * 3) * 0.2; d.yaw += Math.sin(k * 2.2) * 0.35; if (beat(0, 0.4)) this.fx.say(m.id, "Hm. Hmm. ... Yep. That's a thing.", 2.6); if (k > 2.6) { pose.mood = "pleased"; pose.carrying = false; } }
      else if (a.name === "plan") { pose.carrying = true; d.pitch = -0.4; if (beat(0, 0.2)) this.fx.say(m.id, "So THIS is the front, and that's the...", 1.6); if (beat(1, 1.9)) { this.fx.sound(m.id, "puff"); this.fx.say(m.id, "It was upside down. Explains the sewer.", 2.2); } pose.mood = k < 1.8 ? "pleased" : "scared"; if (k > 1.8 && k < 2.2) d.yaw += (k - 1.8) * 3; }
      else if (a.name === "flex") { pose.mood = "pleased"; if (beat(0, 0.2)) { this.fx.cue(KEY + i, "cheer"); this.fx.say(m.id, "Forty kilos! On each strap!", 2.2); } if (beat(1, 1.6)) { this.fx.sound(m.id, "creak"); this.fx.cue(KEY + i, "bonk"); } }
      else if (a.name === "wobble") { d.x += m.n[1] * Math.sin(k * 6) * 0.09; d.z -= m.n[0] * Math.sin(k * 6) * 0.09; d.yaw += Math.sin(k * 6) * 0.3; if (beat(0, 0.3)) this.fx.sound(m.id, "creak"); }
      if (k >= a.secs) this.act[i] = undefined!;
    });
  }
}
