// RB43.1: HIS VOICE. Sixty recordings are 2.4 MB to download but about 30 MB once unpacked, so they are fetched when they are wanted, unpacked one at a time, and only the last few kept. If one isn't there in time his words go up on the screen and the game goes on: nothing waits for him.
import { CLIPS, type Clip } from "../sim/buckclips.js"; import { clipOf } from "../sim/buck.js"; import { deskDecode, deskPlay, deskReady, musicDip } from "../audio.js";
let URLS: Record<string, string> = {};
try { URLS = import.meta.glob("../../../assets/audio/tnn/buck-v1/audio/*.mp3", { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build: the tests */ }
const urlOf = new Map(Object.entries(URLS).map(([p, u]) => [p.slice(p.lastIndexOf("/") + 1, -4), u]));
export const KEEP = { /** unpacked recordings kept (bytes) */ bytes: 8 * 1024 * 1024, /** this late and it isn't worth starting (s) */ late: 1.6 };
interface Held { buf: AudioBuffer; bytes: number; used: number }
const held = new Map<string, Held>(), packed = new Map<string, ArrayBuffer>(), coming = new Map<string, Promise<AudioBuffer | null>>(), broken = new Map<string, string>(); let clock = 0, fetched = 0, unpacked = 0;
const sum = () => { let n = 0; for (const h of held.values()) n += h.bytes; return n; };
function keep(id: string, buf: AudioBuffer) { const bytes = buf.length * buf.numberOfChannels * 4; held.set(id, { buf, bytes, used: ++clock }); while (sum() > KEEP.bytes && held.size > 1) { let old = "", at = Infinity; for (const [k, h] of held) if (h.used < at && k !== id && k !== saying) { at = h.used; old = k; } if (!old) break; held.delete(old); } }
/** fetch it and unpack it, once however many ask; null if it can't be had (and it isn't asked for again) */
export function load(id: string): Promise<AudioBuffer | null> {
  const h = held.get(id); if (h) { h.used = ++clock; return Promise.resolve(h.buf); } if (broken.has(id)) return Promise.resolve(null); const c = coming.get(id); if (c) return c;
  const job = (async () => { try { let bytes = packed.get(id); if (!bytes) { const url = urlOf.get(id); if (!url) throw new Error("no such file in this build"); const r = await fetch(url); if (!r.ok) throw new Error(`the server says ${r.status}`); bytes = await r.arrayBuffer(); if (bytes.byteLength < 2000) throw new Error("the file is empty"); packed.set(id, bytes); fetched++; }
    const buf = await deskDecode(bytes.slice(0)); unpacked++; keep(id, buf); return buf; } catch (e) { broken.set(id, e instanceof Error ? e.message : String(e)); return null; } finally { coming.delete(id); } })(); coming.set(id, job); return job;
}
/** (RB43.1.1) bring the next recording down, so that in a few minutes they are all here and no slow line can make him late. Only the download (2.3 MB in all, one at a time): it is unpacked when it is wanted */
let bringing = false;
export function bring(): boolean { if (bringing || !deskReady()) return false; const c = CLIPS.find((c) => !packed.has(c.id) && !coming.has(c.id) && !broken.has(c.id)); if (!c) return false; const url = urlOf.get(c.id); if (!url) return false; bringing = true;
  void fetch(url).then(async (r) => { const b = r.ok ? await r.arrayBuffer() : null; if (b && b.byteLength > 2000 && !packed.has(c.id)) { packed.set(c.id, b); fetched++; } }, () => undefined).finally(() => { bringing = false; }); return true; }
/** have this one ready: it will be wanted in a moment */
export function ready(id: string) { if (deskReady() && !held.has(id)) void load(id); }
let saying = "", halt: ((secs: number) => void) | null = null, turn = 0, endMute = 0, began = 0; export const speaking = { /** the recording he is in the middle of, when it began (ms, performance.now), and whether there is any sound to it */ clip: null as Clip | null, at: 0, sound: false };
/** start him off. `done`: how it went ("played", or why not), for the audition page */
export function speak(clip: Clip, done?: (how: string) => void) {
  silence(0.05); const me = ++turn; speaking.clip = clip; speaking.at = performance.now(); speaking.sound = false; window.clearTimeout(endMute); const t0 = speaking.at; endMute = window.setTimeout(() => { if (me === turn) over(); }, clip.ms + 180);
  if (!deskReady()) { done?.("no sound: captions only"); return; } void load(clip.id).then((buf) => { if (me !== turn) return; if (!buf) { done?.(`captions only: ${broken.get(clip.id)}`); return; } const late = (performance.now() - t0) / 1000; if (late > KEEP.late || !deskReady()) { done?.(`captions only: ${late.toFixed(1)} s late`); return; }
    saying = clip.id; speaking.sound = true; speaking.at = performance.now(); began = speaking.at - t0; window.clearTimeout(endMute); endMute = window.setTimeout(() => { if (me === turn) over(); }, clip.ms + 600); musicDip(true); halt = deskPlay(buf, clip.gain, 0, () => { if (me === turn) over(); }); done?.("played"); });
}
function over() { halt = null; saying = ""; speaking.clip = null; speaking.sound = false; window.clearTimeout(endMute); musicDip(false); }
/** stop, over this long. The music comes back whatever way he stops */
export function silence(secs = 0.1) { if (!speaking.clip && !halt) return; turn++; halt?.(secs); over(); }
/** how wide his mouth is now, 0 to 1 (0 whenever there is no sound coming out of it) */
export function mouthNow(now = performance.now()): number { const c = speaking.clip; if (!c || !speaking.sound) return 0; const f = ((now - speaking.at) / 1000) * 16, i = Math.floor(f); if (i < 0 || i >= c.env.length) return 0; const a = c.env.charCodeAt(i) - 48, b = i + 1 < c.env.length ? c.env.charCodeAt(i + 1) - 48 : 0; return (a + (b - a) * (f - i)) / 9; }
/** (the audition page, tests) */
export function voiceState() { return { held: [...held.keys()], bytes: sum(), most: KEEP.bytes, packed: packed.size, packedBytes: [...packed.values()].reduce((n, b) => n + b.byteLength, 0), coming: [...coming.keys()], broken: Object.fromEntries(broken), fetched, unpacked, files: urlOf.size, clips: CLIPS.length, missing: CLIPS.filter((c) => !urlOf.has(c.id)).map((c) => c.id), saying, lag: Math.round(began) }; }
export const fileOf = (id: string): string | undefined => (clipOf(id) ? urlOf.get(id) : undefined);
