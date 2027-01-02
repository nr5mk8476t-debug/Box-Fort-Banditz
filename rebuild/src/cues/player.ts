// RB43.3, RB43.4: BUCK'S LINES IN THE SHOW, played. The show says "this line, and by the host's clock it is this far in"; this finds the recording, puts it on the AUDIO clock in the right place (a quarter of a second ahead, so that no slow picture can make him late), and says what is written, what his face does and how wide his mouth is.
// With no recording, or no sound, it is written, and the clock runs just the same. Nothing in the game ever waits for a sound, or listens for the end of one.
import { CUES, captionAt, cueOf, faceAt, honest, mouthAt, type Cue } from "./cues.js"; import { deskCue, deskDecode, deskReady, musicDip, onDeskDown, type Cue as Sound } from "../audio.js"; import type { Mood } from "../ui/buck.js";
let URLS: Record<string, string> = {}; try { URLS = import.meta.glob(["../../../assets/audio/rb43-3/*.mp3", "../../../assets/audio/tnn60/*.mp3"], { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build: the tests */ }
const url = new Map(Object.entries(URLS).map(([p, u]) => [p.split("/").slice(-2).join("/"), u])), held = new Map<string, AudioBuffer>(), asked = new Set<string>(), told = new Set<string>();
/** unpacked sound kept at once (bytes). Half a minute of him: the lines of the next few seconds, and the last few */ export const KEEP = 6 * 1048576; const size = (b: AudioBuffer) => b.length * b.numberOfChannels * 4, sum = () => [...held.values()].reduce((n, b) => n + size(b), 0);
/** the sheet says it is recorded and the file is in this build (anything else is said once in the console, and never asked for again) */
export function recorded(c: Cue): boolean { if (c.status !== "recorded") return false; if (url.has(c.file)) return true; if (!told.has(c.id)) { told.add(c.id); console.warn(`[cues] ${c.id} is marked as recorded, but ${c.file} isn't in this build: it will be written instead`); } return false; }
export const cueUrl = (c: Cue): string | undefined => url.get(c.file);
/** have these downloaded, packed as they are (the whole show is 0.8 MB): while people wait in the lobby, and while the city loads. Each once */
const packed = new Map<string, Promise<ArrayBuffer | null>>(); const get = (c: Cue): Promise<ArrayBuffer | null> => { let p = packed.get(c.id); if (!p) packed.set(c.id, (p = fetch(url.get(c.file)!).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).catch((e) => { if (!told.has(c.id)) { told.add(c.id); console.warn(`[cues] ${c.id} won't load (${String(e)}): it will be written instead`); } return null; }))); return p; };
export function warm(ids: readonly string[]) { for (const id of ids) { const c = cueOf(id); if (c && !packed.has(id) && recorded(c)) void get(c); } }
/** have it unpacked by the time it is wanted */
export function fetchCue(id: string) { const c = cueOf(id); if (!c || asked.has(id) || !deskReady() || !recorded(c) || !honest(c)) return; asked.add(id);
  void (async () => { const a = await get(c); if (!a) return; try { held.set(id, await deskDecode(a.slice(0))); while (sum() > KEEP && held.size > 1) { const k = held.keys().next().value!; held.delete(k); asked.delete(k); } } catch { asked.delete(id); } })(); }
/** the show is over: what was unpacked for it is let go of */
export function letGo() { for (const k of [...held.keys()]) if (!k.startsWith("lobby.")) { held.delete(k); asked.delete(k); } }
export const AHEAD = 0.25; /** the music stays down between two lines closer together than this (s) */ const BREATH = 1.1;
interface Playing { id: string; snd: Sound; /** where in the recording it was started */ from: number; /** seconds of the show's clock minus its own, when last compared */ off: number }
export class Speaker {
  cue: Cue | null = null; /** seconds into it, by the show's clock */ t = 0; private live: Playing[] = []; private done = new Set<string>(); private dipped = 0; /** how many have been begun, and how many of those were heard (tests) */ begun = 0; heard = 0; readonly log: string[] = [];
  constructor() { onDeskDown(() => { for (const p of this.live) p.snd.stop(0.05); this.live.length = 0; this.done.clear(); }); }
  /** A WHOLE SCHEDULE: [line, when it starts (s)], in order; `T`: what the show's clock says. What should be heard now, the next one on the audio clock before its time, and the ones after that unpacked. Nothing is set off by the end of anything else */
  follow(lines: readonly (readonly [string, number])[], T: number, o: { quiet?: boolean } = {}) { let i = -1; while (i + 1 < lines.length && lines[i + 1][1] <= T) i++; if (!o.quiet) for (let k = Math.max(0, i); k < lines.length && lines[k][1] < T + 8; k++) fetchCue(lines[k][0]); this.say(i < 0 ? null : lines[i][0], i < 0 ? 0 : T - lines[i][1], o); const n = lines[i + 1]; if (n) this.soon(n[0], T - n[1], o); }
  /** this line is on, `t` seconds in (null: nobody is speaking). Called every picture. `quiet`: written only */
  say(id: string | null, t: number, o: { quiet?: boolean } = {}) {
    this.sweep(); if ((this.cue?.id ?? null) !== id) { const c = id ? cueOf(id) ?? null : null, was = this.cue; if (was && !(c && this.t > was.ms / 1000 - 0.4)) this.stop(was.id); /* (the last breath of a line is left to end by itself when the next one follows on) */ this.cue = null; if (c && t >= 0 && t < c.ms / 1000) { this.cue = c; this.begun++; this.log.push(id!); if (this.log.length > 80) this.log.shift(); } else if (c && t < 0) this.soon(id!, t, o); }
    if (!this.cue) return; this.t = t; if (!o.quiet) this.plan(this.cue, t);
  }
  /** it is nearly time for this one (`t` below 0): on the audio clock now, so that it is on the dot */
  soon(id: string, t: number, o: { quiet?: boolean } = {}) { const c = cueOf(id); if (c && !o.quiet && t > -AHEAD) this.plan(c, t); }
  private plan(c: Cue, t: number) {
    const end = c.ms / 1000, on = this.live.find((p) => p.id === c.id); if (on) { const off = t - (on.from + on.snd.said()); on.off += (off - on.off) * 0.2; if (Math.abs(on.off) > 0.45) { on.snd.stop(0.04); this.live = this.live.filter((p) => p !== on); this.done.delete(c.id); } return; } /* (the host stumbled, or this tab slept: he comes back in where the others are) */
    if (this.done.has(c.id) || t < -AHEAD || t > end - 0.12) return; if (!recorded(c) || !honest(c)) { this.done.add(c.id); return; } const b = held.get(c.id); if (!b) { fetchCue(c.id); return; } if (t > 0.4 && end - t < 1.2) { this.done.add(c.id); return; } /* (hardly any of it left: it is written) */
    const snd = deskCue(null, b, c.gain ?? 1, Math.max(0, -t), Math.max(0, t), Math.min(end + 0.05, b.duration)); if (!snd) return; this.done.add(c.id); this.live.push({ id: c.id, snd, from: Math.max(0, t), off: 0 }); this.heard++; if (c.says[0] !== "[") this.dip(true);
  }
  /** the music goes down under him, and stays down from one line to the next */
  private dip(on: boolean) { if (on) { if (!this.dipped) musicDip(true); this.dipped = performance.now(); } else if (this.dipped) { this.dipped = 0; musicDip(false); } }
  private sweep() { if (this.live.length) { this.live = this.live.filter((p) => { const at = p.snd.at(); return at !== "done" && at !== "gone"; }); if (this.live.length && this.dipped) this.dipped = performance.now(); } if (this.dipped && performance.now() - this.dipped > BREATH * 1000) this.dip(false); }
  private stop(id: string) { for (const p of this.live) if (p.id === id && !(p.snd.at() === "done")) p.snd.stop(0.08); this.live = this.live.filter((p) => p.id !== id); this.done.delete(id); }
  hush() { for (const p of this.live) p.snd.stop(0.08); this.live.length = 0; this.done.clear(); this.dip(false); this.cue = null; }
  /** is his voice really coming out just now? */ get sounding(): boolean { return !!this.cue && this.live.some((p) => p.id === this.cue!.id); }
  get text(): string { return this.cue ? captionAt(this.cue, this.t) : ""; } get face(): Mood { return this.cue ? faceAt(this.cue, this.t) : "compose"; } get mouth(): number { return this.cue ? mouthAt(this.cue, this.t) : 0; } get on(): boolean { return !!this.cue && this.t <= this.cue.ms / 1000; }
}
export const soundsHeld = () => held.size; export const cueFiles = () => ({ inBuild: [...url.keys()], held: [...held.keys()], bytes: sum(), pending: CUES.filter((c) => c.status !== "recorded").length, missing: [...told] });
