// (RB30) THE STUTTER RECORDER: what this machine's frames were really like in a real match, and what was going on in every slow one. It is always
// on, because a stutter that only shows with friends in hour two can't be asked to happen again. So it must cost nothing you could feel: counts in
// fixed arrays, a few numbers a frame, and never more than KEEP slow frames remembered. Nothing is sent anywhere. F8 (or the pause menu) copies it.
import { FrameCounter, type FrameStats } from "./framestats.js";

/** what one frame's time went on, filled in as it happens (all in ms unless it says otherwise) */
export interface Bag {
  /** the host's simulation steps since the last frame: their time, how many, the longest one, and of that the police and the staff */
  host: number; steps: number; hostWorst: number; npc: number;
  /** working out the frame, preparing and drawing the picture, the shops' insides being built, the writing on the screen */
  game: number; draw: number; stream: number; ui: number;
  /** things made for the graphics card for the first time: shaders, meshes, pictures; and the city's shadow drawn again */
  shaders: number; meshes: number; pictures: number; shadow: number;
  /** messages in from the host, and the longest wait for one */
  messages: number; wait: number;
}
const empty = (): Bag => ({ host: 0, steps: 0, hostWorst: 0, npc: 0, game: 0, draw: 0, stream: 0, ui: 0, shaders: 0, meshes: 0, pictures: 0, shadow: 0, messages: 0, wait: 0 });
export interface Slow extends Bag { ms: number; at: number; tick: number; x: number; z: number; doing: string; freed: number; why: string; sure: boolean }
export interface Where { tick: number; x: number; z: number; doing: string }
const KEEP = 60;

/** The likeliest reason for a slow frame. `sure`: we measured the time being spent there. Otherwise it is a guess, and says so. */
export function reason(b: Bag, ms: number, freed: number): { why: string; sure: boolean } {
  const parts: [number, string][] = [[b.host, b.npc > b.host / 2 ? "the host's step (police and staff)" : b.steps > 3 ? `the host catching up (${b.steps} steps at once)` : "the host's step"], [b.stream, "a shop's inside being built"], [b.draw - b.stream, b.shaders ? "drawing, with new shaders built" : b.meshes + b.pictures > 3 ? "drawing, with new things sent to the graphics card" : "preparing and drawing the picture"], [b.game, "the game's own work"], [b.ui, "the writing on the screen"]];
  parts.sort((p, q) => q[0] - p[0]);
  if (parts[0][0] > ms * 0.45) return { why: parts[0][1], sure: true };
  if (b.shaders) return { why: "new shaders (built by the graphics driver)", sure: false };
  if (freed > 6) return { why: `memory being tidied up (${freed.toFixed(0)} MB let go)`, sure: false };
  if (b.shadow) return { why: "the city's shadow drawn again (graphics card)", sure: false };
  if (b.meshes + b.pictures > 3) return { why: "new things sent to the graphics card", sure: false };
  return { why: "outside the game's code: the graphics card, the browser or another program", sure: false };
}

export class Stutter {
  bag = empty();
  readonly stats = new FrameCounter();
  /** the slowest KEEP frames, slowest first; the last KEEP slow frames, newest last */
  readonly worst: Slow[] = []; readonly recent: Slow[] = [];
  readonly tasks: { at: number; ms: number; what: string }[] = [];
  private last = 0; private heap = 0; private began = 0;
  corrections = 0; furthest = 0;
  constructor() {
    if (typeof document === "undefined") return;
    document.addEventListener("visibilitychange", () => { this.last = 0; });
    try { // (what the browser itself says held it up, where it can say: Chrome names the script)
      const types = PerformanceObserver.supportedEntryTypes ?? [], type = types.includes("long-animation-frame") ? "long-animation-frame" : types.includes("longtask") ? "longtask" : "";
      if (type) new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { scripts?: { invoker?: string; duration: number }[] })[]) { const s = e.scripts?.slice().sort((a, b) => b.duration - a.duration)[0]; this.tasks.push({ at: e.startTime, ms: e.duration, what: s ? `${s.invoker ?? "script"} ${s.duration.toFixed(0)} ms` : "" }); if (this.tasks.length > KEEP) this.tasks.shift(); } }).observe({ type });
    } catch { /* an older browser: do without */ }
  }
  /** a match begins: start again */
  reset() { this.stats.clear(); this.worst.length = this.recent.length = this.tasks.length = 0; this.bag = empty(); this.last = 0; this.began = performance.now(); }
  /** At the very start of a frame. `now`: the browser's own clock for it. The time since the last one is what the player saw; the bag is what filled it. */
  frame(now: number, where: () => Where) {
    const ms = this.last ? now - this.last : 0; this.last = now;
    const b = this.bag;
    if (ms > 0 && ms < 5000) {
      this.stats.add(ms);
      if (ms > 16.67 && ms > this.stats.typical * 1.8) {
        const h = ((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) / 1048576, freed = Math.max(0, this.heap - h); this.heap = h;
        const e: Slow = { ...b, ...where(), ms, at: (now - this.began) / 1000, freed, ...reason(b, ms, freed) };
        this.recent.push(e); if (this.recent.length > KEEP) this.recent.shift();
        if (this.worst.length < KEEP || ms > this.worst[this.worst.length - 1].ms) { let i = this.worst.length; while (i > 0 && this.worst[i - 1].ms < ms) i--; this.worst.splice(i, 0, e); if (this.worst.length > KEEP) this.worst.pop(); }
      } else if (this.stats.frames % 30 === 0) this.heap = ((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) / 1048576;
    }
    for (const k in b) (b as unknown as Record<string, number>)[k] = 0;
  }
  /** what it amounts to, in words anyone can read, then the numbers */
  report(about: Record<string, unknown>): string {
    const s = this.stats.summary(), f = (n: number) => n.toFixed(1), by = new Map<string, { n: number; ms: number; sure: boolean }>();
    for (const e of this.worst) { const k = (e.sure ? "measured: " : "suspected: ") + e.why.replace(/\(\d+.*?\)/, "").trim(), o = by.get(k) ?? { n: 0, ms: 0, sure: e.sure }; o.n++; o.ms = Math.max(o.ms, e.ms); by.set(k, o); }
    const line = (e: Slow) => `  ${f(e.ms).padStart(6)} ms  ${Math.floor(e.at / 60)}:${String(Math.floor(e.at % 60)).padStart(2, "0")}  (${f(e.x)}, ${f(e.z)})  ${e.doing}  ${e.sure ? "MEASURED" : "SUSPECTED"} ${e.why}  [host ${f(e.host)} game ${f(e.game)} draw ${f(e.draw)} shop ${f(e.stream)} ui ${f(e.ui)}${e.shaders ? ` shaders ${e.shaders}` : ""}${e.meshes ? ` meshes ${e.meshes}` : ""}${e.pictures ? ` pictures ${e.pictures}` : ""}]`;
    return [`BOX FORT BANDITZ STUTTER REPORT`, ...Object.entries(about).map(([k, v]) => `${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`), "",
      s ? `${s.frames} frames, ${f(s.fps)} FPS average, 1% low ${f(s.low1)}, 0.1% low ${f(s.low01)}` : "no frames yet",
      ...(s ? [`median ${f(s.median)} ms, 95th ${f(s.p95)}, 99th ${f(s.p99)}, worst ${f(s.worst)}`, `frames over 16.67 ms: ${s.over[0]}, over 33.33: ${s.over[1]}, over 50: ${s.over[2]}, over 100: ${s.over[3]}; most slow frames in a row: ${s.streak}`] : []),
      "", "WHAT THE SLOW FRAMES WERE", ...([...by].sort((a, b) => b[1].ms - a[1].ms).map(([k, o]) => `  ${o.n} x ${k} (worst ${f(o.ms)} ms)`)), ...(by.size ? [] : ["  there were none"]),
      "", "THE WORST", ...this.worst.slice(0, 20).map(line), "", "THE LATEST", ...this.recent.slice(-10).map(line),
      ...(this.tasks.length ? ["", "WHAT THE BROWSER SAYS HELD IT UP", ...this.tasks.slice().sort((a, b) => b.ms - a.ms).slice(0, 10).map((t) => `  ${f(t.ms)} ms at ${f((t.at - this.began) / 1000)} s ${t.what}`)] : [])].join("\n");
  }
  summary(): FrameStats | null { return this.stats.summary(); }
}
