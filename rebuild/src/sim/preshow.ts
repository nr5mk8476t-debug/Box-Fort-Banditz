// RB43.3: WELCOME TO TRASHINGTON. The television show before a match: the tutorial (each bandit's own: watch it, skip it, watch it again), everybody lined up in front of the clock tower, READY, and the grand countdown.
// The HOST runs it, in ticks, and it is the only one who says when the match begins: `go` is a tick, told to everybody the moment the line-up is locked, and the match's own clock (CLOCK.start) is set to it. Nobody's sound, picture or slow line has any say in it.
// Pure: no browser, no network. net/host.ts asks it things and sends what it says; net/client.ts keeps the last word it heard; src/premiere.ts draws it.
import { SIM_HZ } from "../../../shared/src/constants.js";

/** off: no show (the lobby, or the match is on). meet: tutorials and READY. count: the line-up is locked and the clock is running down. */
export type PrePhase = "off" | "meet" | "count";
/** how far each contestant has got: 0 watching the tutorial, 1 in front of the tower, 2 READY */
export const enum At { Watching = 0, Waiting = 1, Ready = 2 }
export interface PreState {
  /** which match this is, in this room: 1, 2, 3... A word about another one is not listened to */ id: number;
  /** goes up with every change: an older word that arrives late is not listened to */ n: number;
  phase: PrePhase; /** the tick this phase began */ at: number; /** the tick of GO (0: not settled yet) */ go: number;
  /** is there a tutorial this time? */ tut: boolean; /** which ending the countdown has (VARIANTS) */ variant: number;
  /** [slot, At], everybody in the line-up */ who: [number, number][];
}
export const NO_SHOW: PreState = { id: 0, n: 0, phase: "off", at: 0, go: 0, tut: false, variant: 0, who: [] };
/** what a contestant tells the host */
export type PreWord = "done" | "ready" | "unready" | "again";

/** ONE ENDING OF THE COUNTDOWN. Seconds BEFORE go; the audio cues' names are those of src/cues/manifest.json. To make another: add one here, and its lines there. */
export interface Variant { id: string; /** from the lock to GO (s) */ lead: number; /** [seconds before GO, what happens, the recording] in order */ beats: readonly (readonly [number, Beat, string])[] }
export type Beat = "intro" | "three" | "two" | "one" | "hush" | "excuse" | "go";
export const VARIANTS: readonly Variant[] = [
  { id: "chair", lead: 9.4, beats: [[9, "intro", "ready.all"], [5, "three", "launch.three"], [4, "two", "launch.two"], [3, "one", "launch.one"], [2, "hush", "launch.fart"], [1.25, "excuse", "launch.excuse"], [0, "go", "launch.go"]] },
];
export const PRE = { /** how long after everybody is ready before it is locked: time to change your mind (s) */ settle: 0.5, /** Buck's remarks while somebody is taking their time: the first, the second, and no more (s) */ nag: [20, 55] as const, /** the celebration after GO, before the last of the confetti is swept up (s) */ party: 6, /** you are back behind your own eyes this long before GO (s) */ home: 1.25 };
/** which beat of the countdown it is, `left` seconds before GO (-1: before the first) */
export function beatAtLeft(v: Variant, left: number): number { let k = -1; for (let i = 0; i < v.beats.length; i++) if (left <= v.beats[i][0] + 1e-6) k = i; return k; }

/** the host's side */
export class PreShow {
  state: PreState = { ...NO_SHOW }; /** goes up when there is something new to tell */ get rev(): number { return this.state.n; }
  private readonly who = new Map<number, At>(); private allAt = -1; private heard = new Map<number, number>();
  /** who has been through the tutorial in this room, by seat: they needn't sit through it again */ readonly seen = new Set<string>();
  private put(o: Partial<PreState>) { this.state = { ...this.state, ...o, n: this.state.n + 1, who: [...this.who].sort((a, b) => a[0] - b[0]) }; }
  get on(): boolean { return this.state.phase !== "off"; } get locked(): boolean { return this.state.phase === "count"; }
  /** START. Once: a second press finds it already going. `bots`: computer bandits need no telling */
  begin(tick: number, tut: boolean, people: readonly { slot: number; key: string; bot?: boolean }[], variant = 0): boolean {
    if (this.on) return false; this.who.clear(); this.heard.clear(); this.allAt = -1; this.state = { ...this.state, id: this.state.id + 1, phase: "meet", at: tick, go: 0, tut, variant: VARIANTS[variant] ? variant : 0 }; for (const p of people) this.who.set(p.slot, p.bot ? At.Ready : this.start(p.key)); this.put({}); return true;
  }
  private start(key: string): At { return this.state.tut && !this.seen.has(key) ? At.Watching : At.Waiting; }
  /** somebody has come in, or come back: before the lock they join the line-up (and must say READY themselves); after it they wait for GO like everybody else, and nothing starts again */
  join(slot: number, key: string, bot = false) { if (this.state.phase !== "meet") return; this.heard.delete(slot); this.who.set(slot, bot ? At.Ready : this.start(key)); this.put({}); }
  /** gone, or the line has dropped: nobody waits for them */
  leave(slot: number) { if (this.state.phase === "meet" && this.who.delete(slot)) this.put({}); }
  /** a contestant's word. `seq` is their own count: the same one twice, or an old one, is nothing. Returns whether anything changed */
  hear(slot: number, key: string, m: { id: number; seq: number; k: PreWord }): boolean {
    if (this.state.phase !== "meet" || m.id !== this.state.id || !this.who.has(slot) || !(m.seq > (this.heard.get(slot) ?? 0))) return false; this.heard.set(slot, m.seq); const at = this.who.get(slot)!;
    const to = m.k === "done" && at === At.Watching ? At.Waiting : m.k === "ready" && at === At.Waiting ? At.Ready : m.k === "unready" && at === At.Ready ? At.Waiting : m.k === "again" && this.state.tut && at !== At.Watching ? At.Watching : at;
    if (to === at) return false; if (at === At.Watching) this.seen.add(key); this.who.set(slot, to); this.put({}); return true;
  }
  /** each step of the host. Returns the tick of GO, once, at the moment the line-up is locked */
  step(tick: number): number {
    if (this.state.phase !== "meet") return 0; const all = this.who.size > 0 && [...this.who.values()].every((a) => a === At.Ready); if (!all) { this.allAt = -1; return 0; } if (this.allAt < 0) this.allAt = tick; if (tick - this.allAt < PRE.settle * SIM_HZ) return 0;
    const go = tick + Math.round(VARIANTS[this.state.variant].lead * SIM_HZ); this.put({ phase: "count", at: tick, go }); return go;
  }
  /** GO has been and gone (or the room is starting again) */
  end() { if (this.on) { this.who.clear(); this.put({ phase: "off" }); } }
}
/** the client's side: is this news? (a word from an older match, or an older word from this one, isn't) */
export const fresher = (now: PreState, m: PreState): boolean => m.id > now.id || (m.id === now.id && m.n > now.n);
