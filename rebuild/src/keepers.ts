// RB43.8: WHAT A SHOPKEEPER'S BODY SAYS. He watches you; he narrows his eyes when your arms are full; he knows you from last time; he winds himself up, runs with his hands out, throws himself at you, stands with his hands on his knees, and shakes a fist at your back.
// Looks only, on your own screen, from things every screen has been told already. It changes no time, no reach and no decision: those are the host's (sim/staff.ts), and every one of these fits inside one of its own. Pure, and tested (test/keepers.test.ts).
import type { Pose } from "./render/bean.js";
export const BODY = { /** he watches you from this near (m), this far round (rad) */ near: 6.5, round: 1.9, /** he puts two and two together: this long (s) */ knows: 1.5, /** up on his toes before he runs (s) */ up: 0.32, /** hands out from this near (m) */ reach: 3.4, /** the leap (s: STAFF.tackle.secs is how long it really is) */ leap: 0.4, /** stood still this soon after one, he is out of breath (s) */ puffs: 1.7, /** he shakes his fist for this long (s) */ fist: 1.5 };
export interface Keeping { /** StaffMode, or -1 = at his post */ mode: number; /** how long he has been in it (s) */ since: number; speed: number; /** since he last threw himself at somebody (s) */ leapt: number; /** whoever he is looking at: how far (m), which way from straight ahead (rad), have they got something big, does he know them from before (s since they came near, -1 = he doesn't) */ you: { d: number; turn: number; loaded: boolean; knows: number } | null }
type Look = Partial<Pose>; const swing = (t: number, f: number) => Math.sin(t * f);
export function body(k: Keeping, t: number): Look | undefined {
  const g = k.you ? Math.max(-1.15, Math.min(1.15, k.you.turn)) : 0;
  if (k.mode === 1) { // after somebody
    if (k.leapt < BODY.leap) return { mood: "angry", lean: 0.95, arms: [-2.5, 0.12, -2.5, 0.12] }; // flat out, both hands first
    if (k.since < BODY.up) { const q = k.since / BODY.up; return { mood: "angry", lean: -0.3 * (1 - q), arms: [-2.7 + q, 0.5, -2.7 + q, 0.5] }; } // WHAT?!
    if (k.speed < 0.3 && k.leapt > BODY.puffs) { const q = Math.min(1, (k.since - BODY.up) / 0.5); return { mood: "angry", lean: 0.1 + 0.16 * q, glance: g * 0.5, arms: [-0.7 * q + 0.25 * q * swing(t, 15), 0.3, -0.7 * q - 0.25 * q * swing(t, 15), 0.3] }; } // he can't believe it yet: fists going, about to come (STAFF.react is how long he really takes)
    if (k.speed < 0.3) return { mood: "dizzy", lean: 0.62 + 0.05 * swing(t, 9), arms: [-0.55, 0.05, -0.55, 0.05] }; // missed: hands on knees, puffing
    if (k.you && k.you.d < BODY.reach) return { mood: "angry", lean: 0.3, arms: [-1.5 + 0.16 * swing(t, 17), 0.22, -1.5 - 0.16 * swing(t, 17), 0.22] }; // grabbing at you
    return { mood: "angry", lean: 0.14 };
  }
  if (k.mode === 2) return k.since < BODY.fist ? { mood: "angry", lean: 0.05, arms: [0, 0.1, -2.5 + 0.38 * swing(t, 19), 0.25], glance: g } : { mood: "angry", lean: 0.2 }; // ... and stay out. Then home, muttering
  if (k.mode !== -1 || !k.you) return undefined;
  if (k.you.knows >= 0) { if (k.you.knows < 0.4) return { mood: "scared", glance: g, lean: -0.16 }; if (k.you.knows < BODY.knows) return { mood: "angry", glance: g, lean: 0.12, arms: [0, 0.1, -1.5, 0.05] }; return { mood: "angry", glance: g, arms: [-0.95, -0.55, -1.05, -0.55] }; } // YOU. (A finger, then folded arms)
  return k.you.loaded ? { mood: "shifty", glance: g, lean: 0.1, arms: [-0.5, 0.55, -0.5, 0.55] } : { mood: "calm", glance: g }; // hands on hips: and where are you going with that?
}
