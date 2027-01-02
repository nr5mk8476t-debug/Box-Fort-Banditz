// RB43.2: BLAKE'S LONG RECORDINGS: four tunes, the street, the market, and the city's passing noises. They are 3 MB to download and would be 60 MB unpacked, so: nothing is fetched before the first click; they come one at a time; the street and the market are unpacked at half the samples (they are a murmur under everything else); and no more than three tunes are kept unpacked.
import { audioOn, playLoop, playOnce, unpack, type Loop } from "./audio.js";
let URLS: Record<string, string> = {};
try { URLS = import.meta.glob("../../assets/audio/rb43-2/audio/{stroll,sneak,chase,scrap,street,market,birds,traffic-rise,siren-approach}.mp3", { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build: the tests */ }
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
export function bringPack(tunes = false) { if (!audioOn() || busy) return; const first = ["street", "stroll", "chase", "sneak", "market", "birds", "traffic-rise", "siren-approach"].filter((id) => tunes || !TUNES.has(id)); while (order < first.length && (held.has(first[order]) || !urlOf.has(first[order]))) order++; if (order < first.length) { long(first[order]); return; } if (tunes && !packed.has("scrap")) { busy++; void fetchIt("scrap").finally(() => busy--); } }
export function packState() { let tunes = 0, city = 0; for (const [k, h] of held) if (TUNES.has(k)) tunes += bytes(h.buf); else city += bytes(h.buf); return { held: [...held.keys()], tunes, city, downloaded: [...packed.values()].reduce((n, b) => n + b.byteLength, 0), files: urlOf.size, failed: [...failed.keys()] }; }

/** what the city is like where you are standing */
export interface Air { /** seconds */ t: number; playing: boolean; indoors: boolean; night: boolean; /** metres from the market in the middle */ market: number; /** is the market open? */ open: boolean; rain: number; /** is there a tune playing? the street steps forward in between */ tune: boolean }
/** (pure: how loud each of the two beds should be) */
export function beds(a: Air): { street: number; market: number } {
  if (!a.playing) return { street: 0, market: 0 }; const near = Math.max(0, Math.min(1, (46 - a.market) / 34)), roof = a.indoors ? 0.4 : 1, late = a.night ? 0.55 : 1, calm = 1 - 0.3 * Math.min(1, a.rain);
  return { street: 0.34 * roof * late * calm * (a.tune ? 0.8 : 1) * (1 - 0.35 * near), market: a.open ? 0.36 * near * near * roof * late * calm : 0.05 * near * roof };
}
export class CityBed {
  private street: Loop | null = null; private market: Loop | null = null; private stopSiren: ((secs: number) => void) | null = null; private stopCar: ((secs: number) => void) | null = null; private birdAt = 0; private carAt = 0; private sirenAt = -1e9; private sirenEnds = 0; private carEnds = 0;
  step(a: Air) {
    const b = beds(a); for (const k of ["street", "market"] as const) { const on = this[k], v = b[k]; if (on) { if (v <= 0.002 && !a.playing) { on.stop(0.8); this[k] = null; } else on.set(v, a.playing ? 0.7 : 0.4); continue; } if (v <= 0.01) continue; const buf = long(k); if (buf) this[k] = playLoop(buf, "city", 0, LEN[k], v, 1.6); }
    if (!a.playing) this.hush();
  }
  /** birds on a roof, or the ones you have just put up: a while apart, by day */
  birds(t: number, gain: number, pan = 0, soon = false) { if (t < this.birdAt && !soon) return false; if (soon && t < this.birdAt - 9) return false; const buf = long("birds"); if (!buf) return false; this.birdAt = t + 15 + Math.random() * 16; playOnce(buf, gain, "city", pan); return true; }
  /** one car, coming and going: it does that by itself, so it isn't given a side or a distance. True while it is playing (the other engine noise keeps down) */
  car(t: number, gain: number): boolean { if (t < this.carAt) return false; const buf = long("traffic-rise"); if (!buf) return false; this.carAt = t + 17 + Math.random() * 12; this.carEnds = t + 5.6; this.stopCar = playOnce(buf, gain, "city"); return true; }
  driving(t: number): boolean { return t < this.carEnds; }
  /** a cruiser is on its way TO YOU: once, for as long as it is still coming */
  siren(t: number): boolean { if (t - this.sirenAt < 30) return false; const buf = long("siren-approach"); if (!buf) return false; this.sirenAt = t; this.sirenEnds = t + 9.6; this.stopSiren = playOnce(buf, 0.34, "effects"); return true; }
  wailing(t: number): boolean { return t < this.sirenEnds; }
  calledOff(secs = 0.9) { this.stopSiren?.(secs); this.stopSiren = null; this.sirenEnds = 0; }
  private hush() { if (this.stopSiren) this.calledOff(0.5); this.stopCar?.(0.5); this.stopCar = null; this.carEnds = 0; }
  stop() { this.street?.stop(0.5); this.market?.stop(0.5); this.street = this.market = null; this.hush(); }
  state() { return { street: this.street?.gain() ?? 0, market: this.market?.gain() ?? 0 }; }
}
