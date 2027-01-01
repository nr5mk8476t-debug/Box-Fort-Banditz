// RB43.3: ONE LINE OF THE SHOW, played. The show says "this line, and it began this long ago"; this finds the recording if there is one, starts it in the right place, and says what is written under it, what his face does and how wide his mouth is. With no recording, or no sound, it is written and the clock runs just the same. A line that is half over when you get there is joined half-way; one that is over isn't begun.
import { CUES, captionAt, cueOf, faceAt, mouthAt, type Cue } from "./cues.js"; import { deskCue, deskDecode, deskReady, musicDip, onDeskDown, type Cue as Sound } from "../audio.js"; import type { Mood } from "../ui/buck.js";
let URLS: Record<string, string> = {}; try { URLS = import.meta.glob("../../../assets/audio/rb43-3/*.{mp3,ogg,wav}", { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build: the tests */ }
const url = new Map(Object.entries(URLS).map(([p, u]) => [p.slice(p.lastIndexOf("/") + 1), u])), held = new Map<string, AudioBuffer>(), asked = new Set<string>(), told = new Set<string>(); const KEEP = 10;
/** the sheet says it is recorded and the file is in this build (anything else is said once in the console, and never asked for again) */
export function recorded(c: Cue): boolean { if (c.status !== "recorded") return false; if (url.has(c.file)) return true; if (!told.has(c.id)) { told.add(c.id); console.warn(`[cues] ${c.id} is marked as recorded, but ${c.file} isn't in this build: it will be written instead`); } return false; }
export const cueUrl = (c: Cue): string | undefined => url.get(c.file);
/** have it unpacked by the time it is wanted */
export function fetchCue(id: string) { const c = cueOf(id); if (!c || asked.has(id) || !deskReady() || !recorded(c)) return; asked.add(id);
  void (async () => { try { const r = await fetch(url.get(c.file)!); if (!r.ok) throw new Error(String(r.status)); held.set(id, await deskDecode(await r.arrayBuffer())); while (held.size > KEEP) { const k = held.keys().next().value!; held.delete(k); asked.delete(k); } } catch (e) { if (!told.has(id)) { told.add(id); console.warn(`[cues] ${id} won't load (${String(e)}): it will be written instead`); } } })(); }
export class Speaker {
  cue: Cue | null = null; /** seconds into it, by the show's clock */ t = 0; private sound: Sound | null = null; private tried = false; /** how many have been begun, and how many of those were heard (tests) */ begun = 0; heard = 0; readonly log: string[] = [];
  constructor() { onDeskDown(() => { this.sound?.stop(0.05); this.sound = null; }); }
  /** this line is on, `t` seconds in (null: nobody is speaking). Called every picture: it is only begun once */
  say(id: string | null, t: number) {
    if ((this.cue?.id ?? null) !== id) { this.hush(); const c = id ? cueOf(id) ?? null : null; if (c && t < c.ms / 1000) { this.cue = c; this.tried = false; this.begun++; this.log.push(id!); if (this.log.length > 60) this.log.shift(); } } if (!this.cue) return; this.t = t; const c = this.cue;
    if (!this.tried && recorded(c)) { const b = held.get(c.id); if (b) { this.tried = true; if (t < b.duration - 0.15) { this.sound = deskCue(null, b, 1, 0.0, t > 0.08 ? t : 0); if (this.sound) { this.heard++; musicDip(true); } } } else { fetchCue(c.id); if (t > 0.8) this.tried = true; /* (too late to be worth it: it is written) */ } }
    if (t > c.ms / 1000 + 0.05 && this.sound) { this.sound = null; musicDip(false); }
  }
  hush() { if (this.sound) { this.sound.stop(0.08); this.sound = null; musicDip(false); } this.cue = null; }
  get text(): string { return this.cue ? captionAt(this.cue, this.t) : ""; } get face(): Mood { return this.cue ? faceAt(this.cue, this.t) : "compose"; } get mouth(): number { return this.cue ? mouthAt(this.cue, this.t) : 0; } get on(): boolean { return !!this.cue && this.t <= this.cue.ms / 1000; }
}
export const soundsHeld = () => held.size; export const cueFiles = () => ({ inBuild: [...url.keys()], pending: CUES.filter((c) => c.status !== "recorded").length, missing: [...told] });
