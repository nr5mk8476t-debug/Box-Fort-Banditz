// RB43.3: THE CUE SHEET. Every line of the show before a match, and every new broadcast, has a place here before anybody has recorded it: manifest.json says what it is, when it is said, how long it should be, what is written under it and what his face does. A recording that arrives is one file in `folder`
// and one word changed in the manifest; nothing else in the game needs to know. Until then the words are written and the clock runs exactly as long as if he had said them: no timing anywhere waits for a sound.
import sheet from "./manifest.json"; import { WEALTH } from "../sim/wealth.js"; import { MATCH } from "../sim/tune.js"; import type { Mood } from "../ui/buck.js";
export interface Cue { id: string; file: string; /** pending: not recorded yet. recorded: the file is in the folder */ status: string; /** word for word. {cash}, {level} and {bank} are the game's own numbers, in words ({Cash}: with a capital) */ says: string; /** how long it is (ms) */ ms: number; /** quiet before the first word, if the file has any (ms) */ lead: number;
  /** [second, what is written from then on] */ captions: [number, string][]; /** [second, the look on his face from then on] */ faces: [number, Mood][]; /** show, launch, breaking, news, fun */ priority: string; /** with no recording: "caption" (written), "sfx:name" (one of the game's own noises), "none" (it isn't said at all) */ fallback: string; /** the show can't be finished without it */ required: boolean; /** when it is said: for whoever records it */ where: string; /** the numbers he says out loud: checked against the game */ claims?: Record<string, number>; /** (RB43.4, tools/buck/show-pack.py) his mouth, 16 numbers a second, 0 to 9; and what brings every take to one loudness */ env?: string; gain?: number }
export const SHEET = sheet as unknown as { version: number; folder: string; cues: Cue[] }; export const CUES: readonly Cue[] = SHEET.cues; const by = new Map(CUES.map((c) => [c.id, c])); export const cueOf = (id: string): Cue | undefined => by.get(id);
/** the game's own numbers, as he would say them */
export const FACTS = (): Record<string, number> => ({ cash: WEALTH.cash, level: WEALTH.level, bank: MATCH.bank });
const ONES = ["nought", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
export const inWords = (n: number): string => (ONES[n] ?? (n >= 1000 && n % 1000 === 0 && ONES[n / 1000] ? `${ONES[n / 1000]} thousand` : n >= 100 && n < 1000 && n % 100 === 0 ? `${ONES[n / 100]} hundred` : n.toLocaleString("en-US")));
export const written = (s: string): string => s.replace(/\{(\w+)\}/g, (_, k: string) => { const w = inWords(FACTS()[k.toLowerCase()] ?? 0).replace(" ", "\u00a0"); return /^[A-Z]/.test(k) ? w[0].toUpperCase() + w.slice(1) : w; });
const at = <T>(l: readonly (readonly [number, T])[], t: number): T | undefined => { let v: T | undefined; for (const [s, x] of l) if (t >= s) v = x; return v; };
/** what is written, and what his face is doing, `t` seconds into it ("" before and after) */
export const captionAt = (c: Cue, t: number): string => (t < 0 || t > c.ms / 1000 + 1.2 ? "" : written(at(c.captions, t) ?? ""));
export const faceAt = (c: Cue, t: number): Mood => at(c.faces, Math.max(0, t)) ?? "news";
/** (RB43.4) what he says out loud is still what the game does. A number that has changed since the take was made: the take stays quiet, and the right number is written, until he has read it again */
export const honest = (c: Cue, facts = FACTS()): boolean => Object.entries(c.claims ?? {}).every(([k, v]) => facts[k] === v);
/** how wide his mouth is: by the recording where there is one; when there is only writing: it goes by the letters, a syllable at a time */
export function mouthAt(c: Cue, t: number): number { if (t < 0 || t > c.ms / 1000 || !c.says || c.says[0] === "[") return 0; if (c.env) { const f = t * 16, i = Math.floor(f), a = c.env.charCodeAt(i) - 48, b = (c.env.charCodeAt(i + 1) || 48) - 48; return a >= 0 ? (a + (b - a) * (f - i)) / 9 : 0; } const s = written(c.says), k = (t / (c.ms / 1000)) * s.length, ch = s[Math.floor(k)] ?? " "; return /[.,!?]/.test(ch) || ch === " " ? 0.05 : /[aeiouy]/i.test(ch) ? 0.45 + 0.35 * Math.abs(Math.sin(k * 1.7)) : 0.22; }
/** everything wrong with the sheet (tools/cues-check.ts prints it; a test reads it). `has`: is the file there, and how long is it (ms; 0: can't tell) */
export function faults(cues: readonly Cue[], needs: readonly string[], beats: readonly (readonly [number, string, string])[], has: (file: string) => number | null, facts = FACTS()): string[] {
  const out: string[] = [], seen = new Set<string>();
  for (const c of cues) {
    if (seen.has(c.id)) out.push(`${c.id}: twice in the sheet`); seen.add(c.id); if (!(c.ms >= 150 && c.ms <= 30000)) out.push(`${c.id}: ${c.ms} ms is not a length`); if (!["pending", "recorded"].includes(c.status)) out.push(`${c.id}: status "${c.status}"`);
    const real = has(c.file); if (c.status === "recorded") { if (real === null) out.push(`${c.id}: recorded, but ${c.file} isn't there`); else if (real && Math.abs(real - c.ms) > 120) out.push(`${c.id}: the sheet says ${c.ms} ms, the file is ${real} ms`); if (!c.says) out.push(`${c.id}: recorded, but nobody has written down what he says`); } else if (real !== null) out.push(`${c.id}: ${c.file} is there, but the sheet still says pending`);
    for (const l of [c.captions, c.faces] as [number, string][][]) for (let i = 0; i < l.length; i++) { if (l[i][0] * 1000 > c.ms) out.push(`${c.id}: something at ${l[i][0]} s, after the end`); if (i && l[i][0] <= l[i - 1][0]) out.push(`${c.id}: out of order at ${l[i][0]} s`); }
    for (const [k, v] of Object.entries(c.claims ?? {})) if (facts[k] !== v) out.push(`${c.id}: he says ${k} is ${v}; in the game it is ${facts[k]}`); for (const [, k] of [c.says, ...c.captions.map((q) => q[1])].join(" ").matchAll(/\{(\w+)\}/g)) if (c.claims?.[k.toLowerCase()] === undefined) out.push(`${c.id}: {${k}} is said but not in claims`);
  }
  for (const n of needs) if (!seen.has(n)) out.push(`${n}: the show needs it and it isn't in the sheet`);
  for (let i = 0; i + 1 < beats.length; i++) { const c = cues.find((q) => q.id === beats[i][2]), room = (beats[i][0] - beats[i + 1][0]) * 1000; if (c && c.ms > room + 1) out.push(`${c.id}: ${c.ms} ms, and the next one starts after ${Math.round(room)}`); }
  return out;
}
