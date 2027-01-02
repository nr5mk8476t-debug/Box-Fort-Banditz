// RB43.3, RB43.4: WELCOME TO TRASHINGTON. The television show before a match. The HOST presses START; the tutorial runs, once, on the host's clock, the same second of it on every screen; then the grand countdown, and GO.
// (RB43.4, Blake's brief: "Waiting for the host before commencing the tutorial. Synchronising the tutorial across all players." So there is no READY any more. Somebody who has seen it may skip it: they wait quietly for the same countdown, and when everybody has skipped there is nothing left to wait for.)
// (RB43.5: SIXTY SECONDS from the first picture to GO, or ten if the host leaves the tutorial out or everybody skips it.)
// `go` is a tick, told to everybody before anything is played, and the match's own clock (CLOCK.start) is set to it when the countdown begins. Nobody's sound, picture or slow line has any say in it.
// Pure: no browser, no network. net/host.ts asks it things and sends what it says; net/client.ts keeps the last word it heard; src/premiere.ts draws it.
import { SIM_HZ } from "../../../shared/src/constants.js"; import { SHOW } from "./tutorial.js";

/** off: no show (the lobby, or the match is on). tut: the tutorial is running, from tick `at`. count: the line-up is locked and the clock is running down. */
export type PrePhase = "off" | "tut" | "count";
/** 0 watching, 1 has skipped it (or has seen it before in this room) */
export const enum At { Watching = 0, Done = 1 }
export interface PreState {
  /** which match this is, in this room: 1, 2, 3... A word about another one is not listened to */ id: number;
  /** goes up with every change: an older word that arrives late is not listened to */ n: number;
  phase: PrePhase; /** the tick this phase began: the tutorial's own clock starts here */ at: number; /** the tick of GO: told to everybody with the first word of the show (and again, sooner, if they all skip it) */ go: number;
  /** how long the tutorial is (s; 0: there is none this time) */ secs: number; /** are Buck's recordings played in it, or is it only written? (The same for everybody) */ voice: boolean; /** which ending the countdown has (VARIANTS) */ variant: number;
  /** [slot, At], everybody who will compete */ who: [number, number][];
}
export const NO_SHOW: PreState = { id: 0, n: 0, phase: "off", at: 0, go: 0, secs: 0, voice: false, variant: 0, who: [] };
/** what a contestant tells the host: skip it; show me after all */
export type PreWord = "skip" | "back";

/** ONE ENDING OF THE COUNTDOWN. Seconds BEFORE go; the audio cues' names are those of src/cues/manifest.json. To make another: add one here, and its lines there. */
export interface Variant { id: string; /** from the lock to GO (s) */ lead: number; /** [seconds before GO, what happens, the recording] in order */ beats: readonly (readonly [number, Beat, string])[] }
export type Beat = "intro" | "bye" | "three" | "two" | "one" | "hush" | "excuse" | "go";
export const VARIANTS: readonly Variant[] = [
  { id: "chair", lead: SHOW.count, beats: [[9.9, "intro", "t60.bandits"], [8.25, "bye", "t60.friendships"], [5.3, "three", "t60.three"], [4.3, "two", "t60.two"], [3.3, "one", "t60.one"], [2.3, "hush", "t60.chair_gag"], [1.5, "excuse", "t60.excuse"], [0, "go", "t60.go"]] },
];
export const PRE = { /** everybody has skipped: this long to change their mind (s) */ settle: 0.5, /** START is pressed: the tutorial's first second is this far off, so that everybody has been told (s) */ lead: 0.4, /** the celebration after GO, before the last of the confetti is swept up (s) */ party: 6 };
/** which beat of the countdown it is, `left` seconds before GO (-1: before the first) */
export function beatAtLeft(v: Variant, left: number): number { let k = -1; for (let i = 0; i < v.beats.length; i++) if (left <= v.beats[i][0] + 1e-6) k = i; return k; }

/** the host's side */
export class PreShow {
  state: PreState = { ...NO_SHOW }; /** goes up when there is something new to tell */ get rev(): number { return this.state.n; }
  private readonly who = new Map<number, At>(); private allAt = -1; private heard = new Map<number, number>();
  /** who has been through the tutorial in this room, by seat: they needn't sit through it again */ readonly seen = new Set<string>(); private readonly keys = new Map<number, string>();
  private put(o: Partial<PreState>) { this.state = { ...this.state, ...o, n: this.state.n + 1, who: [...this.who].sort((a, b) => a[0] - b[0]) }; }
  get on(): boolean { return this.state.phase !== "off"; } get locked(): boolean { return this.state.phase === "count"; }
  /** START. Once: a second press finds it already going. `bots`: computer bandits need no telling. `secs`: how long the tutorial is (0: none) */
  begin(tick: number, secs: number, voice: boolean, people: readonly { slot: number; key: string; bot?: boolean }[], variant = 0): boolean {
    if (this.on) return false; this.who.clear(); this.keys.clear(); this.heard.clear(); this.allAt = -1; this.state = { ...this.state, id: this.state.id + 1, phase: "tut", at: tick + Math.round(PRE.lead * SIM_HZ), go: 0, secs, voice, variant: VARIANTS[variant] ? variant : 0 }; this.state.go = this.state.at + Math.round((secs + VARIANTS[this.state.variant].lead) * SIM_HZ); for (const p of people) this.sit(p.slot, p.key, !!p.bot); this.put({}); return true;
  }
  private sit(slot: number, key: string, bot: boolean) { this.heard.delete(slot); this.keys.set(slot, key); this.who.set(slot, bot || !this.state.secs || this.seen.has(key) ? At.Done : At.Watching); }
  /** somebody has come in, or come back: while the tutorial is on they come into it where it is; after it they wait for GO like everybody else, and nothing starts again */
  join(slot: number, key: string, bot = false) { if (this.state.phase !== "tut") return; this.sit(slot, key, bot); this.put({}); }
  /** gone, or the line has dropped: nobody waits for them */
  leave(slot: number) { if (this.state.phase === "tut" && this.who.delete(slot)) this.put({}); }
  /** a contestant's word. `seq` is their own count: the same one twice, or an old one, is nothing. Returns whether anything changed */
  hear(slot: number, _key: string, m: { id: number; seq: number; k: PreWord }): boolean {
    if (this.state.phase !== "tut" || !this.state.secs || m.id !== this.state.id || !this.who.has(slot) || !(m.seq > (this.heard.get(slot) ?? 0))) return false; this.heard.set(slot, m.seq); const at = this.who.get(slot)!, to = m.k === "skip" ? At.Done : m.k === "back" ? At.Watching : at;
    if (to === at) return false; this.who.set(slot, to); this.put({}); return true;
  }
  /** each step of the host. Returns the tick of GO, once, at the moment the countdown begins: when the tutorial has run its course, or when nobody is watching it */
  step(tick: number): number {
    if (this.state.phase !== "tut" || !this.who.size) return 0; const ended = tick >= this.state.at + Math.round(this.state.secs * SIM_HZ); if ([...this.who.values()].every((a) => a === At.Done)) { if (this.allAt < 0) this.allAt = tick; } else this.allAt = -1; if (!ended && !(this.allAt >= 0 && tick - this.allAt >= PRE.settle * SIM_HZ)) return 0;
    if (this.state.secs) for (const s of this.who.keys()) { const k = this.keys.get(s); if (k) this.seen.add(k); } const go = tick + Math.round(VARIANTS[this.state.variant].lead * SIM_HZ); this.put({ phase: "count", at: tick, go }); return go;
  }
  /** GO has been and gone (or the room is starting again) */
  end() { if (this.on) { this.who.clear(); this.put({ phase: "off" }); } }
}
/** a client's side: is this word newer than the one it has? */
export const fresher = (now: PreState, m: PreState): boolean => m.id > now.id || (m.id === now.id && m.n > now.n);
