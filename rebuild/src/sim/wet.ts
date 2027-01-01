// RB42: THE WEATHER. Nobody sends it: every machine works it out from the match's seed and the clock, so everybody is under the same cloud. Mostly fine. It changes slowly, it is never the same two rounds running if it was wet, and all it does to the game is this: ON WET GROUND A BELLY SLIDE GOES A
// BIT FURTHER (`WET.slide`, sim/rules.ts), for everybody, on the host's say-so. It does nothing at all to cardboard. (Blake: "Rain must NOT damage forts".)
import { CLOCK, timeOfDay } from "./clock.js";
export type Weather = "clear" | "overcast" | "light" | "heavy"; export const WEATHERS: Weather[] = ["clear", "overcast", "light", "heavy"];
export const WET = { /** in 100: how often a round is each of them */ odds: [58, 18, 15, 9], /** how long it takes to turn (s), how long the ground takes to dry */ turn: 22, dry: 45, /** (RB43.1) and when the host changes it (s) */ change: 7, /** a slide on wet ground meets this much less friction */ slide: 0.85, from: 0.35 };
/** a look at one kind: how much rain is falling, how grey it is */
const RAIN = [0, 0, 0.42, 1], CLOUD = [0, 0.7, 0.82, 1];
const G = globalThis as unknown as { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
const word = typeof G.location?.search === "string" ? new URLSearchParams(G.location.search).get("weather") : G.process?.env?.BFB_WEATHER ?? null, testing = typeof G.location?.search === "string" ? new URLSearchParams(G.location.search).has("test") : true;
/** what whoever makes the room can choose (RB43): as it comes, or always the same. 4 = always raining, light one round and heavy another */
export const WEATHER_CHOICES: [number, string][] = [[-1, "Changes by itself"], [0, "Always clear"], [1, "Always overcast"], [4, "Always raining"], [2, "Always light rain"], [3, "Always heavy rain"]];
/** `force`: this one, always (?weather=heavy on the host's link; everybody is told); `on`: false = always clear (?weather=0, and the tests unless they ask) */
export const WEATHER: { on: boolean; /** what is chosen just now (setting it = it was always so; to change it in the middle of a match: `turnWeather`) */ force: number; /** (RB43.1) what was chosen, and since which tick: the whole match's. Somebody who joins later, or comes back, is given it, so what was decided by the weather an hour ago (sim/oddities.ts) comes out the same for them */ log: [tick: number, force: number][]; rev: number } = {
  on: word !== "0" && !(testing && !word), log: [[-1e9, word ? WEATHERS.indexOf(word as Weather) : -1]], rev: 0,
  get force() { return this.log[this.log.length - 1][1]; }, set force(f: number) { this.log = [[-1e9, f]]; this.rev++; },
};
/** the host changes the weather, from this tick on. Nobody sends the weather: they send this */
export function turnWeather(force: number, tick: number) { const l = WEATHER.log, last = l[l.length - 1]; if (last[1] === force) return; if (last[0] === tick) last[1] = force; else l.push([tick, force]); if (l.length > 60) l.splice(1, 1); WEATHER.rev++; }
/** the history, as the host tells it */
export function hearWeather(on: boolean, log: [number, number][]) { WEATHER.on = on; const l = WEATHER.log; if (l.length === log.length && l.every((e, i) => e[0] === log[i][0] && e[1] === log[i][1])) return; WEATHER.log = log.map(([a, b]) => [a, b]); WEATHER.rev++; }
/** which entry of it holds at this tick */
const entryAt = (tick: number): number => { const l = WEATHER.log; let i = l.length - 1; while (i > 0 && l[i][0] > tick) i--; return i; };
export const forceAt = (tick: number): number => WEATHER.log[entryAt(tick)][1];
const roll = (seed: number, round: number): number => { let h = (Math.imul(seed + 101, 2654435761) ^ Math.imul(round, 40503) ^ 0x5bd1e995) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
/** what this round has in store (the first is always fine; it never rains two rounds running) */
export function forecast(seed: number, round: number): number { if (!WEATHER.on || round <= 1) return 0; let r = roll(seed, round) * 100, k = 0; while (k < 3 && r >= WET.odds[k]) r -= WET.odds[k++]; return k >= 2 && forecast(seed, round - 1) >= 2 ? 1 : k; }
export interface Sky { kind: number; rain: number; cloud: number; /** how wet the ground is */ wet: number }
const out: Sky = { kind: 0, rain: 0, cloud: 0, wet: 0 };
/** the weather at this tick. (The same object each time) */
export function skyAt(seed: number, tick: number): Sky {
  const i = entryAt(tick), [at, f] = WEATHER.log[i]; skyFor(f, seed, tick); const k = i ? (tick - at) / (WET.change * 60) : 1; if (k >= 1) return out;
  // (RB43.1: it comes over in a few seconds when the host changes it. It used to go from blue sky to a downpour between two frames)
  const { kind, rain, cloud, wet } = out; skyFor(WEATHER.log[i - 1][1], seed, tick); out.rain += (rain - out.rain) * k; out.cloud += (cloud - out.cloud) * k; out.wet += (wet - out.wet) * k; if (k > 0.3) out.kind = kind; return out;
}
/** ... if this had been chosen */
export function skyFor(force: number, seed: number, tick: number): Sky {
  if (force >= 0) { out.kind = force === 4 ? (roll(seed + 3, timeOfDay(tick).day) < 0.6 ? 2 : 3) : force; out.rain = RAIN[out.kind]; out.cloud = CLOUD[out.kind]; out.wet = Math.min(1, out.rain * 1.4); return out; }
  if (!WEATHER.on || !CLOCK.rounds) { out.kind = 0; out.rain = out.cloud = out.wet = 0; return out; }
  const t = timeOfDay(tick), whole = CLOCK.day + CLOCK.night, now = forecast(seed, t.day), into = t.phase === "day" ? t.into : t.phase === "night" ? CLOCK.day + t.into : t.phase === "prep" ? whole : 0;
  // (it comes over part of the way through the day, and has gone by the end of the night)
  const a = CLOCK.day * (0.18 + roll(seed + 7, t.day) * 0.3), b = whole - CLOCK.night * (0.1 + roll(seed + 9, t.day) * 0.3), up = Math.max(0, Math.min(1, (into - a) / WET.turn)), down = Math.max(0, Math.min(1, (into - b) / WET.turn)), k = Math.min(up, 1 - down);
  out.kind = k > 0.02 ? now : 0; out.cloud = CLOUD[now] * k; const wetK = Math.max(0, Math.min(1, (into - a - WET.turn * 0.4) / WET.turn)); out.rain = RAIN[now] * Math.max(0, wetK * (1 - down)); out.wet = Math.min(1, RAIN[now] * 1.4) * wetK * (1 - Math.max(0, Math.min(1, (into - b - WET.turn) / WET.dry))); return out;
}
