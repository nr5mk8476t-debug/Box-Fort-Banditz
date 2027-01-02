// RB43.1, RB43.2: HIS VOICE, and the jingle in front of it. Eighty recordings are 3.3 MB to download but about 50 MB once unpacked, so they come down one at a time in the background, are unpacked when they are wanted, and only the last few are kept. The two jingles are small, used every time, and stay.
// A broadcast is ONE thing on the audio clock: the jingle at a moment, his first word exactly so long after it. If either sound isn't in hand nothing starts: no voice without its jingle, no jingle without its voice, and no pretending.
import { CLIPS, type Clip } from "../sim/buckclips.js"; import { clipOf } from "../sim/buck.js"; import { deskCue, deskDecode, deskReady, musicDip, onDeskDown, type Cue } from "../audio.js"; import { settings } from "../settings.js"; import { LEAD, type Sting } from "./desk.js";
let URLS: Record<string, string> = {}, TNN: Record<string, string> = {};
try { URLS = import.meta.glob("../../../assets/audio/rb43-2/buck/*.mp3", { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build: the tests */ }
try { TNN = import.meta.glob("../../../assets/audio/rb43-2/tnn/*.mp3", { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* the same */ }
import { CUES } from "../cues/cues.js"; import { recorded, cueUrl } from "../cues/player.js"; import { enlist } from "../cues/enlist.js";
const named = (l: Record<string, string>) => Object.entries(l).map(([p, u]) => [p.slice(p.lastIndexOf("/") + 1, -4), u] as const), urlOf = new Map(named(URLS)), FILE: Record<Sting, string> = { flash: "TNN-Flash", opener: "TNN-Opener" }; for (const [k, u] of named(TNN)) urlOf.set(k, u);
// (RB43.3: and any new ones that have arrived since)
enlist(recorded); for (const c of CUES) { const u = recorded(c) ? cueUrl(c) : undefined; if (u) urlOf.set(c.id, u); }
export const KEEP = { /** unpacked recordings kept (bytes), besides the jingles */ bytes: 8 * 1024 * 1024 };
interface Held { buf: AudioBuffer; bytes: number; used: number }
const held = new Map<string, Held>(), packed = new Map<string, ArrayBuffer>(), coming = new Map<string, Promise<AudioBuffer | null>>(), broken = new Map<string, { why: string; at: number; n: number }>(), stings = new Set(Object.values(FILE)); let clock = 0, fetched = 0, unpacked = 0;
const sum = () => { let n = 0; for (const [k, h] of held) if (!stings.has(k)) n += h.bytes; return n; }, hopeless = (id: string) => { const b = broken.get(id); return !!b && (b.n >= 2 || performance.now() - b.at < 20000); };
function keep(id: string, buf: AudioBuffer) { const bytes = buf.length * buf.numberOfChannels * 4; held.set(id, { buf, bytes, used: ++clock }); while (sum() > KEEP.bytes) { let old = "", at = Infinity; for (const [k, h] of held) if (!stings.has(k) && h.used < at && k !== id && k !== saying) { at = h.used; old = k; } if (!old) break; held.delete(old); } }
const downs = new Map<string, Promise<ArrayBuffer>>();
/** the file itself, once, whether it is wanted now or only coming down in the background */
function download(id: string): Promise<ArrayBuffer> {
  const was = downs.get(id); if (was) return was; const job = (async () => { const url = urlOf.get(id); if (!url) throw new Error("no such file in this build"); const r = await fetch(url); if (!r.ok) throw new Error(`the server says ${r.status}`); const b = await r.arrayBuffer(); if (b.byteLength < 2000) throw new Error("the file is empty"); packed.set(id, b); fetched++; return b; })();
  downs.set(id, job); void job.catch(() => undefined).finally(() => downs.delete(id)); return job;
}
/** fetch it and unpack it, once however many ask; null if it can't be had (it is tried once more, much later) */
export function load(id: string): Promise<AudioBuffer | null> {
  const h = held.get(id); if (h) { h.used = ++clock; return Promise.resolve(h.buf); } if (hopeless(id)) return Promise.resolve(null); const c = coming.get(id); if (c) return c;
  const job = (async () => { try { const bytes = packed.get(id) ?? (await download(id));
    const buf = await deskDecode(bytes.slice(0)); unpacked++; broken.delete(id); keep(id, buf); return buf; } catch (e) { packed.delete(id); broken.set(id, { why: e instanceof Error ? e.message : String(e), at: performance.now(), n: (broken.get(id)?.n ?? 0) + 1 }); return null; } finally { coming.delete(id); } })(); coming.set(id, job); return job;
}
/** bring the next recording down, so that in a few minutes they are all here and no slow line can make him late. Only the download, one at a time: it is unpacked when it is wanted */
let bringing = false; const skip = new Set<string>();
export function bring(): boolean { if (bringing || !deskReady()) return false; const c = CLIPS.find((c) => !packed.has(c.id) && !coming.has(c.id) && !skip.has(c.id)); if (!c) return false; if (!urlOf.has(c.id)) return false; bringing = true;
  void download(c.id).catch(() => { skip.add(c.id); /* (not over and over) */ }).finally(() => { bringing = false; }); return true; }
/** have this one ready: it will be wanted in a moment */
export function ready(id: string) { if (deskReady() && !held.has(id) && !coming.has(id)) void load(id); }
/** both jingles, and whatever he is likely to say first */
export function warm(ids: readonly string[] = []) { for (const k of [...stings, ...ids]) ready(k); }
/** are both in hand? Asking sends for them */
export function inHand(clip: Clip, sting: Sting): "yes" | "wait" | "no" {
  if (!deskReady()) return "no"; const need = settings.tnnJingle ? [FILE[sting], clip.id] : [clip.id]; let all = true; for (const id of need) { const h = held.get(id); if (h) { h.used = ++clock; continue; } if (hopeless(id)) return "no"; all = false; ready(id); } return all ? "yes" : "wait";
}
/** (RB43.4) the station's own few notes, once, at the top of the show: the recorded ones if they are here, else the old ones */
export function ident(): boolean { if (!deskReady()) return false; const h = held.get(FILE.opener); if (h) return !!deskCue(null, h.buf, 0.9, 0); void load(FILE.opener); return false; }
let saying = "", cue: Cue | null = null, live: Clip | null = null, begun = false;
/** the recording he is in the middle of (from the jingle on), and whether his own voice has started */
export const speaking = { get clip(): Clip | null { return live; }, get sound(): boolean { return begun; } };
/** the jingle now, his voice after it. False = it can't be done, and nothing has been started */
export function speak(clip: Clip, sting: Sting): boolean {
  silence(0.03); if (inHand(clip, sting) !== "yes") return false; const voice = held.get(clip.id)!.buf, tune = settings.tnnJingle ? held.get(FILE[sting])!.buf : null, c = deskCue(tune, voice, clip.gain, LEAD[sting]); if (!c) return false;
  cue = c; live = clip; saying = clip.id; begun = false; musicDip(true); return true;
}
/** how far the SOUND has got, by the audio clock: a browser that has gone to sleep hasn't said anything */
export function stage(): "sting" | "speech" | "done" | "gone" {
  const c = cue; if (!c) return "gone"; const p = c.at(); if (p === "speech" && !begun) begun = true; if (p === "done" || p === "gone") { over(); return p; } return p;
}
function over() { cue = null; live = null; saying = ""; begun = false; musicDip(false); }
/** stop, over this long. The music comes back whatever way he stops */
export function silence(secs = 0.1) { const c = cue; if (!c) return; over(); c.stop(secs); }
onDeskDown(() => silence(0.05));
/** how wide his mouth is now, 0 to 1 (0 whenever there is no sound coming out of it): the numbers are read against the audio clock, so his first movement and his first consonant are the same moment */
export function mouthNow(): number { const c = live; if (!c || !cue || !begun) return 0; const f = cue.said() * 16, i = Math.floor(f); if (i < 0 || i >= c.env.length) return 0; const a = c.env.charCodeAt(i) - 48, b = i + 1 < c.env.length ? c.env.charCodeAt(i + 1) - 48 : 0; return (a + (b - a) * (f - i)) / 9; }
/** (the audition page, tests, the development view) */
export function voiceState() { return { held: [...held.keys()], bytes: sum(), jingles: [...stings].reduce((n, k) => n + (held.get(k)?.bytes ?? 0), 0), most: KEEP.bytes, packed: packed.size, packedBytes: [...packed.values()].reduce((n, b) => n + b.byteLength, 0), coming: [...coming.keys()], broken: Object.fromEntries([...broken].map(([k, v]) => [k, v.why])), fetched, unpacked, files: [...urlOf.keys()].filter((k) => !stings.has(k)).length, clips: CLIPS.length, missing: [...CLIPS.map((c) => c.id), ...stings].filter((k) => !urlOf.has(k)), saying }; }
export const fileOf = (id: string): string | undefined => (clipOf(id) ? urlOf.get(id) : undefined);
