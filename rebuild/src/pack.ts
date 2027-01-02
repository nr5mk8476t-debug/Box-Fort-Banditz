// RB43.2: BLAKE'S LONG RECORDINGS: four tunes (the city's own noise is scape.ts since RB44). They are 3 MB to download and would be 60 MB unpacked, so: nothing is fetched before the first click; they come one at a time; the street and the market are unpacked at half the samples (they are a murmur under everything else); and no more than three tunes are kept unpacked.
import { audioOn, unpack } from "./audio.js";
let URLS: Record<string, string> = {};
try { URLS = import.meta.glob("../../assets/audio/rb43-2/audio/{stroll,sneak,chase,scrap}.mp3", { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build: the tests */ }
const urlOf = new Map(Object.entries(URLS).map(([p, u]) => [p.slice(p.lastIndexOf("/") + 1, -4), u]));
/** how long each really is (audio.json `frames`): a packed file is a hair longer, and that hair is a hiccup in a loop */
const LEN: Record<string, number> = { stroll: 960000 / 48000, sneak: 720000 / 48000, chase: 718752 / 48000, scrap: 822864 / 48000, street: 1128000 / 48000, market: 888000 / 48000 };
export const trackLength = (id: string): number => LEN[id] ?? 0;
const TUNES = new Set(["stroll", "sneak", "chase", "scrap"]), HALF = 24000; export const TUNES_KEPT = 3;
const held = new Map<string, { buf: AudioBuffer; used: number }>(), packed = new Map<string, ArrayBuffer>(), coming = new Set<string>(), failed = new Map<string, number>(); let clock = 0, busy = 0;
const bytes = (b: AudioBuffer) => b.length * b.numberOfChannels * 4;
async function fetchIt(id: string): Promise<ArrayBuffer | null> { const have = packed.get(id); if (have) return have; const url = urlOf.get(id); if (!url) return null; try { const r = await fetch(url); if (!r.ok) throw 0; const b = await r.arrayBuffer(); packed.set(id, b); return b; } catch { failed.set(id, performance.now()); return null; } }
/** the recording, or null while it is on its way (asking sends for it) */
export function long(id: string): AudioBuffer | null {
  const h = held.get(id); if (h) { h.used = ++clock; return h.buf; } if (!audioOn() || coming.has(id) || performance.now() - (failed.get(id) ?? -1e9) < 30000 || !urlOf.has(id) || (busy && !TUNES.has(id))) return null; coming.add(id); busy++;
  void (async () => { try { const b = await fetchIt(id); if (!b) return; const buf = await unpack(b.slice(0), TUNES.has(id) ? 0 : HALF); held.set(id, { buf, used: ++clock }); if (TUNES.has(id)) { const l = [...held].filter(([k]) => TUNES.has(k)).sort((a, b) => a[1].used - b[1].used); while (l.length > TUNES_KEPT) held.delete(l.shift()![0]); } } catch { failed.set(id, performance.now()); } finally { coming.delete(id); busy--; } })(); return null;
}
export const music = (id: string): AudioBuffer | null => long(id);
let order = 0; /** a little at a time, in the order they are likely to be wanted: the street, the walking tune, the chase (it has to be there at once), the rest; the other tunes only as far as their downloads */
export function bringPack(tunes = false) { if (!audioOn() || busy) return; const first = ["stroll", "chase", "sneak"].filter((id) => tunes || !TUNES.has(id)); while (order < first.length && (held.has(first[order]) || !urlOf.has(first[order]))) order++; if (order < first.length) { long(first[order]); return; } if (tunes && !packed.has("scrap")) { busy++; void fetchIt("scrap").finally(() => busy--); } }
export function packState() { let tunes = 0, city = 0; for (const [k, h] of held) if (TUNES.has(k)) tunes += bytes(h.buf); else city += bytes(h.buf); return { held: [...held.keys()], tunes, city, downloaded: [...packed.values()].reduce((n, b) => n + b.byteLength, 0), files: urlOf.size, failed: [...failed.keys()] }; }
