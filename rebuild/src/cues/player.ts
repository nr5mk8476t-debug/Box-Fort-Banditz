// RB43.3, RB43.4: BUCK'S LINES IN THE SHOW, played. The show says "this line, and by the host's clock it is this far in"; this finds the recording, puts it on the AUDIO clock in the right place (a quarter of a second ahead, so that no slow picture can make him late), and says what is written, what his face does and how wide his mouth is.
// With no recording, or no sound, it is written, and the clock runs just the same. Nothing in the game ever waits for a sound, or listens for the end of one.
import { CUES, captionAt, cueOf, faceAt, honest, mouthAt, type Cue } from "./cues.js"; import { deskCue, deskDecode, deskReady, musicDip, onDeskDown, type Cue as Sound } from "../audio.js"; import type { Mood } from "../ui/buck.js";
let URLS: Record<string, string> = {}; try { URLS = import.meta.glob("../../../assets/audio/rb43-3/*.mp3", { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build: the tests */ }
const url = new Map(Object.entries(URLS).map(([p, u]) => [p.slice(p.lastIndexOf("/") + 1), u])), held = new Map<string, AudioBuffer>(), asked = new Set<string>(), told = new Set<string>();
/** unpacked sound kept at once (bytes). A long line is 4 MB: the one that is on, and the next */ export const KEEP = 12 * 1048576; const size = (b: AudioBuffer) => b.length * b.numberOfChannels * 4, sum = () => [...held.values()].reduce((n, b) => n + size(b), 0);
/** the sheet says it is recorded and the file is in this build (anything else is said once in the console, and never asked for again) */
export function recorded(c: Cue): boolean { if (c.status !== "recorded") return false; if (url.has(c.file)) return true; if (!told.has(c.id)) { told.add(c.id); console.warn(`[cues] ${c.id} is marked as recorded, but ${c.file} isn't in this build: it will be written instead`); } return false; }
export const cueUrl = (c: Cue): string | undefined => url.get(c.file);
/** have it unpacked by the time it is wanted. Once: a file that won't come is not asked for over and over */
export function fetchCue(id: string) { const c = cueOf(id); if (!c || asked.has(id) || !deskReady() || !recorded(c) || !honest(c)) return; asked.add(id);
  void (async () => { try { const r = await fetch(url.get(c.file)!); if (!r.ok) throw new Error(String(r.status)); held.set(id, await deskDecode(await r.arrayBuffer())); while (sum() > KEEP && held.size > 1) { const k = held.keys().next().value!; held.delete(k); asked.delete(k); } } catch (e) { if (!told.has(id)) { told.add(id); console.warn(`[cues] ${id} won't load (${String(e)}): it will be written instead`); } } })(); }
/** a stretch of a recording that isn't true just now: not heard (from, to: s) */
export type Gap = readonly [number, number] | null; export const AHEAD = 0.25;
interface Playing { key: string; id: string; snd: Sound; /** where in the recording it was started */ from: number; /** seconds of the show's clock minus its own, when last compared */ off: number }
export class Speaker {
  cue: Cue | null = null; /** seconds into it, by the show's clock */ t = 0; private live: Playing[] = []; private done = new Set<string>(); /** how many have been begun, and how many of those were heard (tests) */ begun = 0; heard = 0; readonly log: string[] = [];
  constructor() { onDeskDown(() => { for (const p of this.live) p.snd.stop(0.05); this.live.length = 0; this.done.clear(); }); }
  /** this line is on, `t` seconds in (null: nobody is speaking). Called every picture. `quiet`: written only. `gap`: not that part */
  say(id: string | null, t: number, o: { quiet?: boolean; gap?: Gap } = {}) {
    this.sweep(); if ((this.cue?.id ?? null) !== id) { const c = id ? cueOf(id) ?? null : null; if (this.cue) this.stop(this.cue.id); this.cue = null; if (c && t >= 0 && t < c.ms / 1000) { this.cue = c; this.begun++; this.log.push(id!); if (this.log.length > 60) this.log.shift(); } else if (c && t < 0) this.soon(id!, t, o); }
    if (!this.cue) return; this.t = t; if (!o.quiet) this.plan(this.cue, t, o.gap ?? null);
  }
  /** it is nearly time for this one (`t` below 0): on the audio clock now, so that it is on the dot */
  soon(id: string, t: number, o: { quiet?: boolean; gap?: Gap } = {}) { const c = cueOf(id); if (c && !o.quiet && t > -AHEAD) this.plan(c, t, o.gap ?? null); }
  private plan(c: Cue, t: number, gap: Gap) {
    const end = c.ms / 1000, parts: [number, number][] = gap ? [[0, gap[0]], [gap[1], end + 0.05]] : [[0, end + 0.05]];
    for (const [a, z] of parts) { const key = `${c.id}:${a}`, on = this.live.find((p) => p.key === key); if (on) { const off = t - (on.from + on.snd.said()); on.off += (off - on.off) * 0.2; if (Math.abs(on.off) > 0.45) { on.snd.stop(0.04); this.live = this.live.filter((p) => p !== on); this.done.delete(key); } continue; } /* (the host stumbled, or this tab slept: he comes back in where the others are) */
      if (this.done.has(key) || t < a - AHEAD || t > z - 0.12) continue; if (!recorded(c) || !honest(c)) { this.done.add(key); continue; } const b = held.get(c.id), late = t - a; if (!b) { fetchCue(c.id); continue; } if (late > 0.4 && z - t < 1.2) { this.done.add(key); continue; } /* (hardly any of it left: it is written) */
      const snd = deskCue(null, b, c.gain ?? 1, Math.max(0, -late), a + Math.max(0, late), Math.min(z, b.duration)); if (!snd) continue; this.done.add(key); this.live.push({ key, id: c.id, snd, from: a + Math.max(0, late), off: 0 }); this.heard++; musicDip(true); }
  }
  private sweep() { const n = this.live.length; if (!n) return; this.live = this.live.filter((p) => { const at = p.snd.at(); return at !== "done" && at !== "gone"; }); if (!this.live.length) musicDip(false); }
  private stop(id: string) { for (const p of this.live) if (p.id === id && !(p.snd.at() === "done")) p.snd.stop(0.08); this.live = this.live.filter((p) => p.id !== id); for (const k of [...this.done]) if (k.startsWith(id + ":")) this.done.delete(k); if (!this.live.length) musicDip(false); }
  hush() { for (const p of this.live) p.snd.stop(0.08); this.live.length = 0; this.done.clear(); musicDip(false); this.cue = null; }
  /** is his voice really coming out just now? */ get sounding(): boolean { return !!this.cue && this.live.some((p) => p.id === this.cue!.id); }
  get text(): string { return this.cue ? captionAt(this.cue, this.t) : ""; } get face(): Mood { return this.cue ? faceAt(this.cue, this.t) : "compose"; } get mouth(): number { return this.cue ? mouthAt(this.cue, this.t) : 0; } get on(): boolean { return !!this.cue && this.t <= this.cue.ms / 1000; }
}
export const soundsHeld = () => held.size; export const cueFiles = () => ({ inBuild: [...url.keys()], held: [...held.keys()], bytes: sum(), pending: CUES.filter((c) => c.status !== "recorded").length, missing: [...told] });
