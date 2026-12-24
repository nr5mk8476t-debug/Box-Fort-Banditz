// (RB30) FILTHY RICH: ten silly seconds at the winner's fort before the results. A script worked out from the time alone (`scene(t)`), the same on every
// machine because everyone starts it from the same news from the host; nothing in it is physics, and nothing is sent. Any key skips it, for you alone.
import { WEALTH } from "../sim/wealth.js";
export const PARTY = {
  length: 11, /** can't be skipped in the first moment (a key you were already holding) */ grace: 0.7,
  fly: [0.9, 2.7] as const, glasses: 3.3, crown: 4.3, rain: [4.3, 11] as const, dance: [4.6, 7.7] as const, bag: 7.9, title: 8.7, notes: 64,
};
const ease = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
/** how far a thing dropped on at `at` still has to fall (1 = up in the air, 0 = on, with one small bounce) */
const drop = (t: number, at: number, secs = 0.4): number => { const k = (t - at + secs) / secs; if (k <= 0) return 1; if (k < 1) return 1 - k * k; const b = (t - at) / 0.3; return b < 1 ? 0.12 * Math.sin(Math.PI * b) : 0; };
export interface Scene { /** the camera: 0 where you were, 1 at the fort; and how far round it has crept */ fly: number; orbit: number; /** each prop: is it there, how high above its place (0..1) */ glasses: number | null; crown: number | null; bag: number | null; crouch: boolean; hop: number; spin: number; down: boolean; rain: boolean; caption: number }
export function scene(t: number): Scene {
  const P = PARTY, dancing = t > P.dance[0] && t < P.dance[1], beat = (t - P.dance[0]) * 2.2, hit = t >= P.bag;
  return {
    fly: ease((t - P.fly[0]) / (P.fly[1] - P.fly[0])), orbit: Math.max(0, t - P.fly[1]) * 0.055,
    glasses: t < P.glasses - 0.4 ? null : drop(t, P.glasses), crown: t < P.crown - 0.4 ? null : hit ? 0 : drop(t, P.crown), bag: t < P.bag - 0.45 ? null : hit ? 0 : 1 - ((t - P.bag + 0.45) / 0.45) ** 2,
    crouch: dancing && beat % 1 < 0.45, hop: dancing ? Math.max(0, Math.sin(beat * Math.PI * 2)) * 0.16 : 0, spin: dancing ? Math.sin(beat * Math.PI) * 0.5 + (beat > 4.5 ? (beat - 4.5) * Math.PI : 0) : 0,
    down: hit, rain: t > P.rain[0] && t < P.rain[1], caption: t < P.fly[1] - 0.6 ? 0 : t < P.crown + 0.3 ? 1 : t < P.bag ? 2 : t < P.title ? 3 : 4,
  };
}
/** where note `i` of the money rain is, round the winner: it loops, so it needs no memory */
export function note(i: number, t: number, out: { x: number; y: number; z: number; a: number; b: number }) {
  const h = (n: number) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); }, fall = 1.5 + h(1) * 1.1, k = ((t - PARTY.rain[0]) * fall) / 4 + h(2) - 1, cyc = k - Math.floor(k), sway = Math.sin(t * (2 + h(3) * 2) + i);
  out.x = (h(4) - 0.5) * 7 + sway * 0.5; out.z = (h(5) - 0.5) * 6 + Math.cos(t * 1.7 + i) * 0.3; out.y = k < 0 ? -10 : 7 * (1 - cyc); out.a = t * (2 + h(6) * 4) + i; out.b = sway;
}
export const CAPTIONS = (name: string, level: number): { head: string; sub: string }[] => [
  { head: "WE INTERRUPT THIS PROGRAMME", sub: "Something terrible has happened to the economy" },
  { head: `${name} IS FILTHY RICH`, sub: `Level ${level} fort. $${WEALTH.cash.toLocaleString("en-AU")} in cash. No comment from the police` },
  { head: "LIVE FROM THE CROWNING", sub: "The crown is cardboard. The smugness is real" },
  { head: "BONK", sub: "Their money has come down to earth" },
  { head: "FILTHY RICH", sub: `${name} wins Trashington` },
];
