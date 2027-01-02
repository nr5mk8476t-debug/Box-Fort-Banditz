// Nothing plays until the player interacts with the page: browsers require it, and
// we never want to blast sound at someone who just opened a link.

import { pickupNotes } from "./mix.js";
import { settings, onSettingsChange } from "./settings.js";

let ctx: AudioContext | null = null;
let master: GainNode;
let musicBus: GainNode;
/** A3: the music's own fader (in and out of the menu), after its volume */
let musicGate: GainNode;
/** (RB43.1) the music makes a little room while BUCK talks (`musicDip`); and he has a fader of his own, apart from every other voice */
let musicRoom: GainNode, deskBus: GainNode, /** (RB43.2) the match's own music (score.ts), which makes the same room for him */ scoreRoom: GainNode;
let sfxBus: GainNode;
/** A6: seven fixed places between the ears (left .. right); a sound is sent to the nearest, so nothing is made per sound */
const PANS = 7;
type Lane = "effects" | "voice" | "city" | "score";
let lanes: Record<Lane,GainNode>;
let reflection: GainNode;
let inside = 0, farOff: BiquadFilterNode, echo: DelayNode, echoTone: BiquadFilterNode;
const routes = new Map<string, AudioNode>();
let lane: Lane = "effects", occluded = false, behind = false;

function onLane(name:Lane, fn:()=>void) {
  const old=lane;
  lane=name;
  try { fn(); } finally { lane=old; }
}
/** (RB43.1) 0 the street, 1 a shop, 2 a passage with a glass roof, 3 a brick tunnel: one echo for the lot of it (a shop's is short and dark; a passage's is later, brighter and longer off), and the city outside turned down to a murmur */
const ROOMS: [echo: number, secs: number, tone: number, city: number][] = [[0, .042, 2900, 18000], [.14, .042, 2900, 2600], [.3, .078, 4200, 1500], [.38, .094, 2300, 750]];
export function setInterior(room: 0 | 1 | 2 | 3) {
  if (!ctx || inside===room) return;
  inside=room; const [much, secs, tone, city] = ROOMS[room], t = ctx.currentTime;
  reflection.gain.setTargetAtTime(much,t,.09); if (room) { echo.delayTime.setTargetAtTime(secs,t,.02); echoTone.frequency.setTargetAtTime(tone,t,.05); } farOff.frequency.setTargetAtTime(city,t,.25);
}
/** (tests) */ export const interiorNow = () => inside;
let earL: AnalyserNode | null = null, earR: AnalyserNode | null = null;
const EAR_N = 8192, earBuf = new Float32Array(EAR_N);
let preview: number | null = null;
let unlocked = false;
const unlockListeners: (() => void)[] = [];
/** R12.4 (clips with sound): when sounds are rendered offline, each is placed at its game time */
const tOff = 0;
let clickWin = -1, clickN = 0;
const now = () => ctx!.currentTime + tOff;

function applyVolumes() {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(preview !== null ? preview : settings.muted ? 0 : settings.masterVolume, t, 0.03);
  musicBus.gain.setTargetAtTime(settings.musicVolume * 0.55, t, 0.03);
  lanes.city.gain.setTargetAtTime(settings.ambienceVolume,t,.03);
  lanes.voice.gain.setTargetAtTime(settings.voiceVolume,t,.03);
  lanes.score.gain.setTargetAtTime(settings.musicVolume,t,.03);
  sfxBus.gain.setTargetAtTime(settings.sfxVolume, t, 0.03);
  deskBus.gain.setTargetAtTime(settings.tnnVolume, t, 0.03); deskDown();
}

/** Call once at startup. Audio only starts after the first click/key press. */
export function installAudioUnlock(): void {
  const unlock = () => {
    if (unlocked) return;
    try {
      ctx = new AudioContext();
    } catch {
      return; // no audio support: game continues silently
    }
    master = ctx.createGain();
    musicBus = ctx.createGain();
    sfxBus = ctx.createGain();
    lanes = {effects:sfxBus,voice:ctx.createGain(),city:ctx.createGain(),score:ctx.createGain()};
    for (const name of ["voice","score"] as const) lanes[name].connect(master);
    farOff = ctx.createBiquadFilter(); farOff.type = "lowpass"; farOff.frequency.value = 18000; farOff.Q.value = 0.3; lanes.city.connect(farOff).connect(master);
    // One short, dark early reflection in shops. No feedback loop.
    reflection = ctx.createGain(); reflection.gain.value=0;
    const delay=ctx.createDelay(.1), wall=ctx.createBiquadFilter();
    delay.delayTime.value=.042; wall.frequency.value=2900; echo = delay; echoTone = wall;
    sfxBus.connect(delay).connect(wall).connect(reflection).connect(master);
    // gentle limiter so stacked sounds never clip harshly
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.ratio.value = 6;
    musicGate = ctx.createGain(); musicGate.gain.value = 0;
    musicRoom = ctx.createGain(); scoreRoom = ctx.createGain(); scoreRoom.connect(lanes.score); deskBus = ctx.createGain(); deskBus.gain.value = settings.tnnVolume; deskBus.connect(master);
    musicBus.connect(musicRoom).connect(musicGate).connect(master);
    sfxBus.connect(master);
    // (A7.2) recordings are far louder than the code-made sounds they replace: after the gentle compressor comes a hard
    // limiter, and after that a soft ceiling no sample can pass, however many sounds pile up
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -6; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = 0.001; limit.release.value = 0.08;
    const ceiling = ctx.createWaveShaper(), curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) { const x = (i / 1024 - 1) * 4; curve[i] = 0.94 * Math.tanh(x); }
    ceiling.curve = curve;
    const lift = ctx.createGain(); lift.gain.value = 0.25; // (the curve's input runs -4..4: this puts ordinary levels on its straight part)
    master.connect(comp).connect(limit).connect(lift).connect(ceiling).connect(ctx.destination);
    // (the meters read what actually reaches the speakers: after the limiter)
    const split = ctx.createChannelSplitter(2); ceiling.connect(split);
    earL = ctx.createAnalyser(); earR = ctx.createAnalyser(); earL.fftSize = earR.fftSize = EAR_N;
    split.connect(earL, 0); split.connect(earR, 1);
    master.gain.value = 0;
    applyVolumes();
    unlocked = true;
    void ctx.resume();
    loadClips();
    unlockListeners.splice(0).forEach((f) => f());
    window.removeEventListener("pointerdown", unlock, true);
    window.removeEventListener("keydown", unlock, true);
  };
  window.addEventListener("pointerdown", unlock, true);
  window.addEventListener("keydown", unlock, true);
  onSettingsChange(applyVolumes);
  // (A3) a tab nobody is looking at makes no sound and schedules none: the audio clock stops with it
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) { for (const f of downs) f(); void ctx.suspend(); } else void ctx.resume(); });
}

// ---------------------------------------------------------------------------
// (RB43.1) BUCK BOXLEY. buck/voice.ts decides what and when; these are the only ways in and out of the audio system
/** the sound can be made at all: somebody has clicked, the browser is playing, and it isn't muted or turned down to nothing */
export function deskReady(): boolean { return unlocked && !!ctx && ctx.state === "running" && !settings.muted && settings.masterVolume > 0.001 && settings.tnnVolume > 0.001; }
export function deskDecode(bytes: ArrayBuffer): Promise<AudioBuffer> { return ctx ? ctx.decodeAudioData(bytes) : Promise.reject(new Error("no audio yet")); }
/** (RB43.2) a broadcast: the jingle, and his voice exactly `lead` seconds into it. One thing, on the audio clock: nothing between them can slip, and stopping it stops both */
export interface Cue { /** how far the sound has really got */ at(): "sting" | "speech" | "done" | "gone"; /** seconds since his first word reached your ears (below 0 = not yet) */ said(): number; stop(secs: number): void }
export function deskCue(tune: AudioBuffer | null, voice: AudioBuffer, gain: number, lead: number, /** (RB43.3) you have come in this far into it (s) */ from = 0, /** (RB43.4) ... and it is only wanted up to here (s) */ till = Infinity): Cue | null {
  if (!deskReady()) return null; const c = ctx!, t0 = c.currentTime + 0.015, t1 = t0 + lead, last = Math.min(voice.duration, till), end = t1 + last - from, late = Math.min(0.25, c.outputLatency || c.baseLatency || 0); let dead = false, ended = false; const on: [AudioBufferSourceNode, GainNode][] = [];
  const play = (buf: AudioBuffer, at: number, g0: number, skip = 0, len?: number) => { const src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; g.gain.setValueAtTime(g0, c.currentTime); src.connect(g).connect(deskBus); if (len === undefined) src.start(at, skip); else src.start(at, skip, Math.max(0.01, len)); on.push([src, g]); return [src, g] as const; };
  if (tune) { const [src, g] = play(tune, t0, 1.25); g.gain.setValueAtTime(1.25, Math.max(t0, t1 - 0.06)); g.gain.linearRampToValueAtTime(0.5, t1 + 0.05); src.onended = () => { src.disconnect(); g.disconnect(); }; }
  const [src, g] = play(voice, t1, gain, from, last - from); src.onended = () => { ended = true; src.disconnect(); g.disconnect(); };
  return { at: () => { if (dead) return "gone"; const t = c.currentTime; return ended || t >= end + late ? "done" : t >= t1 + late ? "speech" : "sting"; }, said: () => c.currentTime - t1 - late,
    stop: (secs) => { if (dead) return; dead = true; const t = c.currentTime, off = t + Math.max(0.02, secs); for (const [src, g] of on) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(t < t1 && src === on[on.length - 1][0] ? 0 : g.gain.value, t); g.gain.linearRampToValueAtTime(0, off); try { src.stop(off + 0.02); } catch { /* it has stopped */ } } } };
}
/** the sound has gone (muted, turned right down, the tab put away): whoever is talking stops */
const downs: (() => void)[] = []; export function onDeskDown(f: () => void) { downs.push(f); }
let wasUp = false; function deskDown() { const up = deskReady(); if (wasUp && !up) for (const f of downs) f(); wasUp = up; }
/** 4 dB off the music while he talks, and back again, gently */
let dipped = false;
export function musicDip(on: boolean) { if (!ctx || on === dipped) return; dipped = on; const t = ctx.currentTime; for (const g of [musicRoom, scoreRoom]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(on ? 0.63 : 1, t, on ? 0.09 : 0.3); } }
export function deskState() { return { dipped, room: ctx ? musicRoom.gain.value : 1, state: ctx?.state ?? "none" }; }

export function isAudioUnlocked(): boolean {
  return unlocked;
}

export function whenAudioUnlocked(f: () => void): void {
  if (unlocked) f();
  else unlockListeners.push(f);
}

// ---------------------------------------------------------------------------
// Sound effects

// ---------------------------------------------------------------------------
// A6.1: where a sound comes from, how loud it is there, and which sounds may play at once.
//
// A SCOPE says where the sounds made inside it come from. Nothing outside a scope is ever placed: menu clicks, your
// own pockets, notices and purchases play in the middle at full volume, whatever was heard just before.

interface Scope { /** -1 hard left .. 1 hard right */ pan: number; /** 0..1, multiplies every sound's volume */ gain: number; /** who wins when the voices run out */ score: number }
/** your own feedback and the interface: the middle, full volume, and never pushed out by anything in the world */
const LOCAL: Scope = { pan: 0, gain: 1, score: 2 };
let scope: Scope = LOCAL;
export const HEAR = { /** metres at which a sound has faded right out */ reach: 28, /** quieter than this is not played */ floor: 0.05 };
/** how loud something `d` metres away is, 0..1 (the game's one fade curve; the sound test page uses it too) */
export function loudAt(d: number): number { return Math.max(0, Math.min(1, 1.1 - d / HEAR.reach)) ** 1.4; }
/** how far to the right, -1..1, something `dx, dz` metres from a listener facing `yaw` is (the simulation's axes:
 *  forward is (sin yaw, cos yaw), right is (cos yaw, -sin yaw)). Close things are never hard to one side. */
export function sideOf(dx: number, dz: number, yaw: number): number {
  const d = Math.hypot(dx, dz);
  if (d < 0.6) return 0;
  return Math.max(-1, Math.min(1, ((dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d) * Math.min(1, d / 5) * 0.9));
}
/** threat = the police, alarms, something about to hit you; ambient = the city getting on with its day */
export type Weight = "threat" | "normal" | "ambient";
const scoreOf = (gain: number, w: Weight) => (w === "threat" ? gain + 0.5 : w === "ambient" ? gain * 0.5 : gain);
/** Play the sounds `fn` makes from `dx, dz` metres away from a listener facing `yaw`. Returns how loud that is
 *  (0 = too far: `fn` was not run). The place applies ONLY inside `fn`. */
export function sfxAt(dx: number, dz: number, yaw: number, fn: () => void, weight: Weight = "normal", blocked = false): number {
  const g = loudAt(Math.hypot(dx, dz));
  if (g <= HEAR.floor) return 0;
  const previous=occluded, lastBehind=behind, volume=g*(blocked ? .46 : 1);
  occluded=blocked;
  behind=dx*Math.sin(yaw)+dz*Math.cos(yaw)<-1.5;
  try { sfxPlaced(sideOf(dx,dz,yaw),volume,fn,weight); }
  finally { occluded=previous; behind=lastBehind; }
  return volume;
}
/** the same with the side and the loudness given outright (the sound test page; `sfxAt` for the game) */
export function sfxPlaced(pan: number, gain: number, fn: () => void, weight: Weight = "normal"): void {
  const was = scope;
  scope = { pan: Math.max(-1, Math.min(1, pan)), gain: was.gain * gain, score: Math.min(was.score, scoreOf(gain, weight)) };
  try { if (weight==="ambient") onLane("city",fn); else fn(); } finally { scope = was; }
}

/** one playing (or scheduled) source */
interface Slot { src: AudioScheduledSourceNode; g: GainNode; score: number; /** when it stops, on the audio clock (Infinity = until told) */ end: number }
const live = new Set<Slot>();
export const VOICES = { max: 64, /** once half are in use, a sound scoring below this is not started */ quiet: 0.2, /** a newcomer must score this much more than the sound it pushes out */ margin: 0.1 };
let dropped = 0, stolen = 0;
/** the bus the next sound goes to */
// Cache at most seven pan positions per lane and acoustic state, never per source.
function out(target:Lane=lane):AudioNode {
  if (!scope.pan && !occluded && !behind) return lanes[target];
  const index=Math.round((scope.pan+1)*.5*(PANS-1));
  const key=target+index+(occluded?"wall":behind?"rear":"open");
  const hit=routes.get(key);
  if (hit) return hit;
  const pan=ctx!.createStereoPanner();
  pan.pan.value=.84*(index*2/(PANS-1)-1);
  pan.connect(lanes[target]);
  if (occluded || behind) {
    const f=ctx!.createBiquadFilter();
    f.type="lowpass"; f.frequency.value=occluded ? 950 : 3500; f.Q.value=.45;
    f.connect(pan); routes.set(key,f); return f;
  }
  routes.set(key,pan); return pan;
}
/** silence a source now and free its place */
function cut(v: Slot): void {
  live.delete(v);
  try { const t = ctx!.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(0, t); v.src.stop(t); } catch { /* it had already stopped */ }
}
/** Is there a place for one more source at the scope's score? Every source asks BEFORE it makes a node. When all the
 *  places are taken, the lowest-scoring sound gives its place up if it scores lower than the newcomer. */
function room(): boolean {
  if (!ctx || scope.gain <= 0.001) return false; // (a silenced scope makes no nodes at all)
  const sc = scope.score;
  playing();
  if (live.size < VOICES.max) { if (live.size >= VOICES.max / 2 && sc < VOICES.quiet) { dropped++; return false; } return true; }
  let low: Slot | null = null;
  for (const v of live) if (!low || v.score < low.score) low = v;
  if (low && low.score < sc - VOICES.margin) { cut(low); stolen++; dropped++; return true; }
  dropped++;
  return false;
}
/** how many sources are playing or waiting to: those whose time is up are forgotten here, without waiting for the
 *  browser's `ended` event (it arrives a moment late, and not at all while the page is busy) */
function playing(): number {
  if (!ctx) return 0;
  const t = ctx.currentTime;
  for (const v of live) if (v.end <= t) live.delete(v);
  return live.size;
}
/** Count a source until `end` (when it is scheduled to stop). The browser's `ended` event frees it too, which is
 *  what covers a source stopped early or cut. */
function track(src: AudioScheduledSourceNode, g: GainNode, end = Infinity): Slot {
  const v: Slot = { src, g, score: scope.score, end };
  live.add(v);
  src.addEventListener("ended", () => { live.delete(v); });
  return v;
}
/** (RB42, RB44) RAIN. It was a loop of made-up noise, which is just what Blake can't stand; it is his own recording of rain on canvas now: clear and close under an awning, thinner out in the open, and a dull drumming on the roof indoors.
 *  (A recording of a wet street is on the list for the next pack.) `cover`: 0 out in it, 0.5 under an awning, 1 under a roof */
let drops: Runner | null = null, wetNow = 0;
export function rainSound(amount: number, cover: number) {
  const k = settings.muted || settings.ambienceVolume === 0 ? 0 : amount; wetNow = k; if (k < 0.02) { drops?.stop(1.2); return; } drops ??= runner("rain_on_canvas_awning", 1, "city", 0.4);
  const out = 1 - Math.min(1, cover * 2), roof = Math.max(0, cover * 2 - 1); drops.set((0.35 + 0.65 * k) * (1 - 0.4 * out) * (1 - 0.45 * roof), 0, 1 - 0.06 * out, 5200 * (1 - roof) + 1300 * roof + 2600 * out);
}
/** is it raining in the loudspeakers (tests) */
export const raining = (): boolean => wetNow >= 0.02 && !!drops?.on;
/** stop every effect now (the sound test page; leaving a match) */
export function stopAllSfx(): void { for (const v of [...live]) cut(v); }
/** The real output, read AFTER the limiter: each ear's loudness (root mean square) and the largest sample of the last
 *  0.17 s (1 = full scale: anything at or above it clips), with how many sources are playing right now. */
export function ears(): { l: number; r: number; peak: number; voices: number; dropped: number; stolen: number } {
  let peak = 0;
  const rms = (a: AnalyserNode | null) => { if (!a) return 0; a.getFloatTimeDomainData(earBuf); let q = 0; for (let i = 0; i < earBuf.length; i++) { const x = earBuf[i]; q += x * x; if (x > peak) peak = x; else if (-x > peak) peak = -x; } return Math.sqrt(q / earBuf.length); };
  const l = rms(earL), r = rms(earR);
  return { l, r, peak, voices: playing(), dropped, stolen };
}
export function resetDropped(): void { dropped = 0; stolen = 0; }
/** a volume for this visit only, in place of the saved one (the sound test page); null = the saved settings again */
export function previewVolume(v: number | null): void { preview = v; applyVolumes(); }
function env(g: GainNode, t: number, a: number, peak: number, d: number) {
  peak *= scope.gain;
  if (!(peak > 0.0001)) peak = 0.0001; // (C5c.3: a sound faded right out must never be 0 here: that throws and stops the frame)
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

function blip(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, when = 0) {
  if (!ctx || !room()) return;
  const t = now() + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  track(o, g, t + dur + 0.05);
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  env(g, t, 0.005, vol, dur);
  o.connect(g).connect(out());
  o.start(t);
  o.stop(t + dur + 0.05);
}

let noiseBuf: AudioBuffer | null = null;
let sprayHiss: AudioBufferSourceNode | null = null;
/** one second of white noise, made once and shared by every hiss, thump and snare (it plays nothing itself) */
function noiseBuffer(): AudioBuffer {
  if (!noiseBuf) {
    noiseBuf = ctx!.createBuffer(1, ctx!.sampleRate, ctx!.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}
function noise(dur: number, vol: number, filterFreq: number, when = 0, q = 1): AudioBufferSourceNode | null {
  if (!ctx || !room()) return null;
  const t = now() + when;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer();
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = filterFreq;
  f.Q.value = q;
  const g = ctx.createGain();
  track(src, g, t + dur + 0.05);
  env(g, t, 0.003, vol, dur);
  src.connect(f).connect(g).connect(out());
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
  return src;
}

export const sfx = {
  bigSwing() { sweepNoise(.078,.16,420,2500); blip(155,.075,"sine",.09,62); },
  fabric() { noise(.095,.017,1700+Math.random()*650,0,.7); noise(.07,.013,3400,.05); },
  rattle() { const p=310+Math.random()*65; blip(p,.09,"triangle",.034,p*.7); noise(.065,.033,1800,.035); },
  pant() { onLane("voice",()=>{ sweepNoise(.26,.048,740,1480); noise(.26,.036,720,.31,.8); }); },
  haymakerHit() {
    const p=1+Math.random()*.1;
    blip(125*p,.25,"sine",.36,39); noise(.058,.23,2300*p);
    blip(430*p,.115,"triangle",.085,92,.018);
    noise(.17,.115,245,.065,.65);
    // A rubbery two-note recoil behind the initial thud.
    blip(210*p,.065,"triangle",.069,540*p,.073);
    blip(540*p,.115,"triangle",.05,135*p,.133);
  },
  koVoice() { voice([1.52,1.04,.63],.82+Math.random()*.28,.085,.08); },
  lootChime(tier=0) {
    const notes=pickupNotes[tier] ?? pickupNotes[0];
    notes.forEach((hz,i)=>blip(hz,i===notes.length-1?.31:.13,"sine",.093,undefined,.028+i*.061));
    if(tier===4) blip(1976,.48,"sine",.043,undefined,.295);
  },
  depositTick(n=3) { blip(n===1?1109:n===2?880:740,.085,"triangle",.079); noise(.028,.039,1750); },
  packingTape() { sweepNoise(.27,.085,980,4300); noise(.064,.092,790,.245); },
  hammer() { const p=135+Math.random()*36; noise(.051,.13,1500); blip(p,.15,"triangle",.14,p*.5); },
  tyreRoll(speed=1) { noise(.36,.043*speed,490+850*speed,0,.58); },
  brakeHiss() { sweepNoise(.34,.083,3100,480); blip(950,.18,"sine",.023,710); },
  birds(night=false) {
    if(night) { for(let i=0;i<4;i++) blip(3770+i*17,.068,"sine",.017,4010,i*.102); }
    else { const f=1710+Math.random()*400; blip(f,.13,"sine",.036,f*1.6); blip(f*1.45,.155,"sine",.028,f*.95,.18); }
  },
  breeze() { sweepNoise(.52,.047,420,1220); noise(.47,.038,820,.34,.6); },
  shopRadio(step=0) {
    onLane("score",()=>{
      const bass=[110,147,165,98][(step>>2)%4];
      blip(bass,.31,"triangle",.12,bass*.97);
      blip(bass*[4,6,5,3][step%4],.19,"sine",.081,undefined,.115);
      noise(.052,.047,3700,.21);
    });
  },
  finalBeat(step=0) {
    onLane("score",()=>{
      const note=[110,110,131,147,110,165,147,98][(step>>1)%8];
      if(step%2===0) {
        blip(126,.17,"sine",.21,42);
        blip(note,.26,"triangle",.135,note*.975,.018);
        if(step%4===2) noise(.115,.081,1580);
      } else {
        noise(.06,.043,5700);
        if(step>=80) blip(note*4,.105,"triangle",.055);
      }
    });
  },
  fenceVault() {
    noise(.12,.085,1600); blip(165,.14,"triangle",.065,410);
    noise(.08,.07,550,.22); blip(96,.09,"sine",.075,54,.24);
  },
  breakProp(wood:boolean) {
    if (wood) {
      noise(.075,.19,920); blip(195,.105,"triangle",.14,65);
      for(let i=0;i<3;i++) blip(340-i*73,.075,"triangle",.08,112,.065+i*.062);
    } else {
      noise(.18,.135,3600); noise(.22,.105,1700,.065); noise(.09,.065,5400,.2);
    }
  },
  strain() { blip(145,.105,"triangle",.043,89); noise(.065,.035,680,.05); },
  // A3: the menu is cardboard and paper: a rustle under the pointer, a knock on a press, a knock and two notes to go
  paper() { noise(0.045, 0.03, 2400 + Math.random() * 900, 0, 0.7); noise(0.03, 0.018, 5200, 0.03, 1); },
  knock() { blip(190, 0.07, "sine", 0.16, 105); noise(0.03, 0.09, 850, 0, 0.9); },
  confirm() { blip(190, 0.07, "sine", 0.16, 105); noise(0.03, 0.09, 850, 0, 0.9); blip(523, 0.09, "triangle", 0.09, undefined, 0.05); blip(784, 0.14, "triangle", 0.09, undefined, 0.13); },
  card() { noise(0.09, 0.08, 320, 0, 0.7); noise(0.05, 0.03, 3000, 0.04, 0.8); },
  // (RB31.3) the board in your hands. Recorded takes are in sfx/ (Blake's pack, docs/rebuild/refs/hands-and-map/events.json); these play for the ones that never arrived
  boardLift() { noise(0.09, 0.08, 320, 0, 0.7); noise(0.05, 0.03, 3000, 0.02, 0.8); },
  hinge() { noise(0.06, 0.03, 900, 0, 2); noise(0.05, 0.03, 1300, 0.05, 2); },
  boardStop() { blip(120, 0.06, "sine", 0.13, 70); noise(0.035, 0.05, 520, 0, 0.8); },
  tapeFlick() { noise(0.03, 0.035, 4200, 0, 1.2); },
  tapePeel() { for (let i = 0; i < 7; i++) noise(0.03, 0.05, 2200 + i * 260, i * 0.035, 1.4); },
  boxBonk() { blip(170, 0.12, "triangle", 0.16, 80); noise(0.05, 0.08, 480); },
  boardAway() { noise(0.07, 0.055, 420, 0, 0.8); blip(105, 0.06, "sine", 0.09, 62, 0.05); },
  mapFold() { noise(0.16, 0.035, 3300, 0, 0.7); noise(0.09, 0.03, 1900, 0.08, 0.7); },
  mapSnap() { noise(0.05, 0.06, 2600, 0, 0.8); },
  insert() { noise(0.035, 0.045, 1500, 0, 0.8); blip(210, 0.035, "sine", 0.06, 150); },
  pick() { blip(420, 0.03, "triangle", 0.06, 330); },
  pencil() { for (let i = 0; i < 6; i++) noise(0.045, 0.034 + 0.012 * Math.random(), 3100 + (i % 2) * 900, i * 0.055, 2.2); },
  stampDown() { blip(150, 0.07, "sine", 0.2, 72); noise(0.04, 0.11, 640, 0, 0.8); noise(0.05, 0.02, 2400, 0.06, 1); },
  uiClick() { blip(660, 0.06, "square", 0.12, 880); noise(0.03, 0.08, 3000); },
  uiHover() { blip(520, 0.03, "triangle", 0.05); },
  uiBack() { blip(500, 0.08, "square", 0.1, 300); },
  copied() { blip(780, 0.07, "square", 0.12); blip(1170, 0.1, "square", 0.12, undefined, 0.07); },
  join() { [523, 659, 784].forEach((f, i) => blip(f, 0.12, "triangle", 0.15, undefined, i * 0.07)); },
  error() { blip(220, 0.18, "sawtooth", 0.12, 150); },
  // Phase 0 movement hooks (Phase 1 replaces these with proper footstep sets)
  jump() { blip(300, 0.12, "triangle", 0.1, 520); noise(0.05, 0.05, 1200); },
  land(strength: number) { noise(0.08, Math.min(0.25, 0.08 + strength * 0.02), 400, 0, 0.7); blip(90, 0.08, "sine", 0.15 * Math.min(1, strength / 6)); },
/** A7: one footfall on a surface. Each surface has its own colour; every step differs a little in pitch and weight. */
  step(kind: "walk" | "sprint" | "sneak", on: string = "concrete") {
    const k = kind === "sneak" ? 0.38 : kind === "sprint" ? 1.5 : 1, p = 0.88 + Math.random() * 0.26, w = (0.85 + Math.random() * 0.3) * k;
    switch (on) {
      case "asphalt": noise(0.045, 0.06 * w, 1050 * p, 0, 0.8); noise(0.02, 0.022 * w, 3400 * p, 0.012, 1.2); break; // gritty
      case "wetgrass": case "leaves": case "grass": noise(0.075, 0.034 * w, 2700 * p, 0, 0.5); noise(0.05, 0.02 * w, 5200, 0.03, 0.7); break; // a soft brush
      case "dirt": noise(0.06, 0.06 * w, 400 * p, 0, 0.9); noise(0.03, 0.016 * w, 1900, 0.02, 1); break; // a dull pat
      case "gravel": for (let i = 0; i < 3; i++) noise(0.022, 0.045 * w, (2500 + Math.random() * 2200) * p, i * 0.018, 1.6); noise(0.04, 0.03 * w, 600, 0, 0.8); break; // stones
      case "timber": blip(150 * p, 0.075, "sine", 0.085 * w, 105 * p); noise(0.03, 0.045 * w, 520 * p, 0, 1.2); break; // hollow
      case "tiles": noise(0.028, 0.09 * w, 2800 * p, 0, 3); blip(1700 * p, 0.03, "triangle", 0.03 * w); break; // a sharp click
      case "metal": blip(410 * p, 0.11, "triangle", 0.05 * w); blip(1130 * p, 0.05, "sine", 0.022 * w); noise(0.025, 0.04 * w, 1900, 0, 1.4); break; // a clunk that rings
      case "carpet": noise(0.06, 0.05 * w, 320 * p, 0, 0.6); break; // muted
      case "cardboard": noise(0.06, 0.06 * w, 1500 * p, 0, 0.6); noise(0.05, 0.04 * w, 560 * p, 0.022, 0.8); break; // a crunch and a crease
      default: noise(0.045, 0.062 * w, 720 * p, 0, 1.4); blip(115 * p, 0.045, "sine", 0.03 * w); // concrete: a solid shoe
    }
    if (kind === "sprint" && on !== "carpet" && on !== "grass") blip(110 + Math.random() * 20, 0.05, "sine", 0.045); // the heavier slap of a run
  },
  // ---- A7: the belly slide, in order: the dive, the belly landing, the scrape (called a few times a second while it lasts), getting up
  diveWhoosh() { sweepNoise(0.2, 0.11, 600, 2300); },
  belly() { blip(95, 0.16, "sine", 0.24, 52); noise(0.07, 0.14, 380, 0, 0.7); blip(520, 0.09, "square", 0.035, 760, 0.03); },
  /** one grain of the slide's scrape; `speed` in m/s */
  scrape(on: string = "concrete", speed = 6) {
    const v = Math.max(0.25, Math.min(1, speed / 8)), p = 0.9 + Math.random() * 0.2;
    switch (on) {
      case "timber": blip(900 * p, 0.1, "sine", 0.035 * v, 1300 * p); noise(0.1, 0.05 * v, 800, 0, 1); break; // it squeaks
      case "tiles": blip(1250 * p, 0.09, "sine", 0.03 * v, 1700 * p); noise(0.08, 0.04 * v, 2200, 0, 1.2); break; // a squeal
      case "wetgrass": case "leaves": case "grass": noise(0.13, 0.05 * v, 3000 * p, 0, 0.5); break; // a brush
      case "dirt": case "gravel": noise(0.12, 0.085 * v, 1300 * p, 0, 0.6); noise(0.03, 0.04 * v, 3800, 0.04, 1.6); break; // grit and stones
      case "metal": blip(330 * p, 0.12, "triangle", 0.035 * v); noise(0.1, 0.06 * v, 2600 * p, 0, 2); break; // a rattle
      case "carpet": noise(0.13, 0.05 * v, 500 * p, 0, 0.5); break; // a burn
      case "cardboard": noise(0.12, 0.085 * v, 1100 * p, 0, 0.5); break;
      default: noise(0.13, 0.085 * v, (on === "asphalt" ? 1700 : 1250) * p, 0, 0.7); // a rough scrape
    }
  },
  getUp(voicePitch = 1) { voice([0.85, 1.15], voicePitch, 0.055); noise(0.07, 0.035, 1300, 0.05, 0.8); },
  /** the one slide in a dozen that sounds like a rubber duck being sat on */
  squeakSlide() { for (let i = 0; i < 4; i++) blip(1150 + i * 90, 0.09, "square", 0.045, 1600 + i * 90, i * 0.13); },
  // ---- A7: slapstick extras
  boing() { blip(180, 0.42, "sine", 0.14, 520); blip(360, 0.3, "triangle", 0.05, 900, 0.04); },
  /** (RB39.5) what a big thing being hauled adds to its own scrape, a little of it every few strides: what it's made of, or what it is. `n`: which stride */
  dragged(id: string, made: string, wheels: boolean, n: number) {
    const p = 0.92 + Math.random() * 0.16;
    if (/duck/.test(id)) { if (n % 3 === 0) { blip(1150 * p, 0.09, "square", 0.035, 1650 * p); blip(1450 * p, 0.1, "square", 0.022, 900 * p, 0.09); } return; }
    if (/piano|organ/.test(id)) { if (n % 4 === 0) [131, 165, 208, 262].forEach((f, i) => blip(f * p * (0.97 + Math.random() * 0.06), 0.7, "triangle", 0.03, f, i * 0.02)); return; }
    if (/clock|tuba|cymbal|drum/.test(id) && n % 5 === 0) { blip(392 * p, 0.9, "sine", 0.035, 388); blip(988 * p, 0.6, "sine", 0.014, 980, 0.01); return; }
    if (wheels) { if (n % 5 === 0) blip(2050 * p, 0.16, "sine", 0.02, 2600 * p); return; } // (one wheel always wants oil)
    if (n % 2) return;
    if (made === "metal" || made === "electronics") { blip(290 * p, 0.14, "triangle", 0.03, 250 * p); noise(0.09, 0.035, 3100 * p, 0, 2.2); }
    else if (made === "wood" || made === "luxury") { blip(150 * p, 0.12, "sawtooth", 0.022, 118 * p); blip(720 * p, 0.07, "sine", 0.014, 1010 * p, 0.03); }
    else if (made === "rubber") blip(520 * p, 0.09, "sine", 0.03, 760 * p); else noise(0.12, 0.03, 900 * p, 0, 0.7);
  },
  squeak() { blip(1250, 0.1, "square", 0.07, 1750); blip(1500, 0.13, "square", 0.05, 950, 0.1); },
  slip() { blip(420, 0.3, "sine", 0.1, 1500); noise(0.12, 0.14, 320, 0.3, 0.7); blip(85, 0.14, "sine", 0.16, 50, 0.3); },
  /** A7: what a particular thing does when it lands. Returns false if it is not one of the memorable ones. */
  thing(id: string, speed: number): boolean {
    const v = Math.min(1, speed / 10);
    if (v < 0.12) return false;
    if (/guitar|bass_guitar|ukulele|banjo/.test(id)) { [196, 247, 311, 370, 494].forEach((f, i) => blip(f * (0.98 + Math.random() * 0.05), 0.55, "sawtooth", 0.035 * v, f * 0.99, i * 0.012)); noise(0.05, 0.08 * v, 900); return true; } // an accidental chord
    if (/tv|telly|monitor/.test(id)) { noise(0.3, 0.1 * v, 5200, 0.04, 0.4); blip(15600 / 8, 0.25, "square", 0.012 * v, undefined, 0.04); noise(0.07, 0.12 * v, 500, 0, 0.8); return true; } // a burst of static
    if (/duck/.test(id)) { blip(1300, 0.09, "square", 0.08 * v + 0.02, 1900); blip(1600, 0.14, "square", 0.06 * v, 900, 0.09); return true; } // squeak squeak
    if (/tool_?chest|toolbox|box_of_(screws|hinges)/.test(id)) { for (let i = 0; i < 6; i++) blip(1400 + Math.random() * 1800, 0.04, "triangle", 0.03 * v, undefined, i * 0.035 + Math.random() * 0.02); noise(0.1, 0.1 * v, 700, 0, 0.8); return true; } // a rattle of tools
    if (/toilet|sink|basin/.test(id)) { blip(310, 0.3, "sine", 0.12 * v, 290); blip(820, 0.2, "sine", 0.05 * v, 800, 0.005); noise(0.04, 0.08 * v, 1500); return true; } // a ceramic clunk
    if (/washer|washing|dryer|fridge|oven/.test(id)) { blip(70, 0.3, "sine", 0.26 * v, 42); noise(0.16, 0.16 * v, 420, 0, 0.7); blip(230, 0.4, "triangle", 0.05 * v, 215, 0.03); return true; } // a heavy mechanical bang
    return false;
  },
  /** long cardboard-on-pavement scrape */
  slide() { sweepNoise(0.65, 0.16, 1400, 500); blip(260, 0.12, "triangle", 0.07, 160); },
  /** quick whoosh */
  dodge() { sweepNoise(0.22, 0.14, 700, 2600); },
  /** gibberish "hup!" grunt while hauling yourself up */
  mantle(voicePitch = 1) { voice([0.9, 1.25], voicePitch, 0.07); noise(0.06, 0.05, 900, 0.1); },
  /** out of breath */
  winded(voicePitch = 1) { onLane("voice",()=>{ for (let i = 0; i < 3; i++) { noise(0.14, 0.05, 1600 - i * 200, i * 0.22, 0.8); } voice([0.8], voicePitch * 0.9, 0.05, 0.5); }); },
  /** cartoon "whoa" slide-whistle down after a big fall */
  stumble() { blip(900, 0.5, "sine", 0.09, 260); noise(0.1, 0.12, 300, 0, 0.7); },
  heavyLand() { noise(0.14, 0.22, 250, 0, 0.6); blip(70, 0.14, "sine", 0.25, 40); },

  // ---- Phase 2: loot ----
  /** `bite`: how hard the thing is, 1 a spanner, 0.35 a teddy bear */
  grab(bite = 1) { blip(420, 0.07, "triangle", 0.14, 760); noise(0.04, 0.05, 2200); },
  pocket() { sweepNoise(0.16, 0.08, 1800, 5200); blip(900, 0.05, "square", 0.05, 1300); },
  drop() { noise(0.07, 0.09, 600, 0, 0.8); },
  // (RB43.2) from Blake's pack; these play only if the recording isn't there
  doorBell() { sfx.shopBell(); }, till() { blip(1568, 0.06, "square", 0.07); blip(2093, 0.18, "square", 0.07, undefined, 0.06); }, collapse() { noise(0.3, 0.14, 420, 0, 0.6); noise(0.2, 0.08, 900, 0.1, 0.6); }, carHorn(gain = 1) { sfx.honk(gain); },
  throw(strength: number) { sweepNoise(0.18 + strength * 0.15, 0.08 + strength * 0.1, 500, 2000 + strength * 1500); },
  whiff() { sweepNoise(0.14, 0.07, 1500, 500); blip(300, 0.08, "triangle", 0.05, 200, 0.04); },
  full() { blip(240, 0.08, "square", 0.07); blip(200, 0.1, "square", 0.07, undefined, 0.09); },
  /** item hits something: sound depends on what it's made of */
  impact(material: string, speed: number, gain = 1) {
    const v = Math.min(1, speed / 12) * gain;
    if (v < 0.05) return;
    switch (material) {
      case "rubber": blip(700 + Math.random() * 200, 0.18, "square", 0.08 * v + 0.03, 1400); break; // squeak!
      case "metal": blip(520 + Math.random() * 80, 0.35, "triangle", 0.1 * v + 0.03); blip(1310, 0.25, "sine", 0.05 * v); noise(0.05, 0.08 * v, 3000); break; // clang
      case "glass": blip(1800, 0.2, "sine", 0.06 * v + 0.02); noise(0.12, 0.1 * v, 4500, 0, 2); break; // tink/crunch
      case "cardboard": noise(0.09, 0.12 * v + 0.03, 350, 0, 0.7); break; // thump
      case "trash": noise(0.12, 0.12 * v + 0.03, 800, 0, 0.5); blip(1600, 0.05, "square", 0.03 * v, undefined, 0.03); break; // jingle-crunch
      // A7: four more materials
      case "wood": blip(210 + Math.random() * 40, 0.09, "sine", 0.11 * v + 0.02, 150); noise(0.035, 0.08 * v, 620, 0, 1.3); break; // a hollow knock
      case "plastic": for (let i = 0; i < 3; i++) noise(0.025, 0.07 * v, 1900 + Math.random() * 1500, i * 0.03, 2); blip(640, 0.04, "triangle", 0.03 * v); break; // a clatter
      case "heavy": blip(62, 0.34, "sine", 0.28 * v + 0.04, 38); noise(0.2, 0.16 * v, 260, 0, 0.6); blip(190, 0.3, "triangle", 0.04 * v, 180, 0.02); break; // deep, industrial
      case "luxury": [1568, 2093, 2637].forEach((f, i) => blip(f, 0.3, "sine", 0.035 * v + 0.012, undefined, i * 0.035)); noise(0.03, 0.05 * v, 5200, 0, 2); break; // it sounds expensive
      default: noise(0.07, 0.1 * v + 0.03, 700, 0, 0.9); blip(160, 0.07, "sine", 0.08 * v);
    }
  },
  bonk() { blip(300, 0.25, "sine", 0.18, 900); blip(900, 0.2, "triangle", 0.08, 300, 0.05); },
  tumble() { noise(0.35, 0.2, 300, 0, 0.6); blip(120, 0.3, "sawtooth", 0.08, 60); },

  // ---- Phase 2.5: punching + pedestrians (all synthesized placeholders) ----
  punchWhoosh() { sweepNoise(0.12, 0.09, 900, 2800); },
  /** cartoon BONK on a pedestrian (gain = distance falloff) */
  punchHit(gain = 1) { blip(240, 0.22, "sine", 0.2 * gain, 700); blip(1200, 0.12, "square", 0.05 * gain, 400, 0.02); noise(0.05, 0.12 * gain, 1500); },
  /** meatier smack for player-vs-player */
  punchPlayer(gain = 1) { noise(0.08, 0.2 * gain, 900, 0, 0.8); blip(160, 0.25, "sine", 0.22 * gain, 520); blip(700, 0.18, "triangle", 0.08 * gain, 250, 0.04); },
  blocked() { blip(1400, 0.08, "square", 0.06); blip(1000, 0.1, "square", 0.05, undefined, 0.06); },
  knockdown() { blip(600, 0.6, "sine", 0.14, 120); noise(0.2, 0.18, 300, 0.15, 0.6); [1568, 1318, 1568].forEach((f, i) => blip(f, 0.08, "triangle", 0.05, undefined, 0.35 + i * 0.1)); },
  ko(gain = 1) { [784, 988, 1175, 1568].forEach((f, i) => blip(f, 0.09, "triangle", 0.08 * gain, undefined, i * 0.06)); },
  /** (RB28) the clock tower's bell: `n` strokes, each a big soft bell with its hum under it */
  chime(n = 3) { for (let i = 0; i < n; i++) { const t = i * 0.85; blip(523, 1.6, "sine", 0.13, 519, t); blip(262, 2.0, "sine", 0.1, 260, t); blip(1244, 0.7, "sine", 0.035, 1236, t); noise(0.02, 0.05, 2600, t, 1.2); } },
  /** (RB28) a flock of pigeons going up */
  // ---- RB43.7: Blake's street pack. Each has three takes (assets/audio/street); what is written here is what plays until they are in, or if they won't come
  /** through a bush */ foliage() { for (let i = 0; i < 4; i++) noise(0.05, 0.05, 2600 + Math.random() * 1500, i * 0.045, 0.7); },
  /** a shoulder in the chain-link */ fence() { for (let i = 0; i < 5; i++) { blip(900 + Math.random() * 1500, 0.07, "triangle", 0.03, undefined, i * 0.06); noise(0.04, 0.03, 3600, i * 0.06, 1.2); } },
  /** an arm in the rubbish */ rummage() { for (let i = 0; i < 3; i++) noise(0.08, 0.05, 1200 + Math.random() * 1800, i * 0.13, 0.7); },
  /** cloth over an arm */ cloth() { noise(0.12, 0.04, 1900, 0, 0.6); noise(0.1, 0.03, 3100, 0.08, 0.6); }, /** hangers along a rail */ hangers() { for (let i = 0; i < 4; i++) blip(1900 + Math.random() * 700, 0.05, "triangle", 0.03, undefined, i * 0.05); },
  /** a book, flat */ book() { noise(0.06, 0.12, 420, 0, 0.8); blip(130, 0.07, "sine", 0.08, 80); }, /** a paper bag */ paperBag() { noise(0.12, 0.05, 3400, 0, 0.7); noise(0.1, 0.04, 2600, 0.1, 0.7); },
  /** a big wall switch */ lightSwitch() { blip(1100, 0.02, "square", 0.05); blip(520, 0.03, "square", 0.05, undefined, 0.03); }, /** one wheel wants oil */ cart() { blip(2050, 0.16, "sine", 0.02, 2600); },
  /** two gloves on a ledge */ grip() { noise(0.05, 0.12, 700, 0, 0.9); noise(0.05, 0.1, 800, 0.03, 0.9); }, /** the electronic sort of door */ doorChime() { blip(880, 0.22, "square", 0.05); blip(660, 0.3, "square", 0.05, undefined, 0.24); },
  // ---- RB44: Blake's city library. What is written here only plays if the recording never comes
  /** what a hand finds, by what it is made of (the pocket's own noise comes after) */ metalUp() { sfx.grab(1); }, glassUp() { sfx.grab(0.6); }, woodUp() { sfx.grab(0.75); }, boxUp() { sfx.grab(0.6); },
  /** a box, put down */ setDown() { sfx.drop(); }, /** a ball, bouncing */ ball(k = 1) { sfx.impact("rubber", 8 * k); }, /** the claw machine's motor */ claw() { sfx.beep(0.6); }, /** a can, in the tray */ canDrop() { sfx.impact("metal", 5); }, /** a dumpster's lid */ lid() { sfx.impact("metal", 9); }, chains() { sfx.fence(); },
  /** a fort's gate */ gate() { sfx.hinge(); }, /** a shutter coming down */ shutter() { sfx.impact("metal", 6); }, tillKeys() { sfx.uiClick(); }, coins() { sfx.cash(); }, ratchet() { sfx.rattle(); },
  flutter() { for (let i = 0; i < 11; i++) noise(0.035, 0.09 * (1 - i / 14), 900 + (i % 3) * 260, i * 0.055 + Math.random() * 0.02, 0.7); },
  /** (RB28) TNN's jingle: four self-important notes and a flourish it can't quite afford; the big news one leans on the last */
  tnn(big = false) { const l = big ? [523, 523, 698, 1046] : [523, 659, 784]; l.forEach((f, i) => { blip(f, 0.14, "square", 0.05, undefined, i * 0.13); blip(f / 2, 0.14, "triangle", 0.06, undefined, i * 0.13); }); blip(l[l.length - 1] * 1.5, 0.3, "triangle", 0.05, undefined, l.length * 0.13); },
  /** pedestrian gibberish: kind pitch + gain by distance */
  npcVoice(pitch: number, gain = 1, angry = false) {
    const n = 2 + Math.floor(Math.random() * 3);
    voice(Array.from({ length: n }, () => (angry ? 1.1 : 0.9) + Math.random() * 0.4), pitch, 0.06 * gain);
  },
  scream(gain = 1, pitch = 1) { blip(700 * pitch, 0.5, "sawtooth", 0.035 * gain, 1100 * pitch); voice([1.8, 2.0], pitch * 1.2, 0.03 * gain, 0.05); },
  slapWindup(gain = 1) { sweepNoise(0.3, 0.05 * gain, 400, 1600); },
  cameraFlash() { noise(0.04, 0.15, 5000); blip(2600, 0.05, "square", 0.05, undefined, 0.02); blip(4000, 0.25, "sine", 0.03, 2000, 0.05); },
  // (RB43) the oddities' own: a skateboard, a duck, small dogs, a bush, duct tape and somebody who thinks he is a hero
  quack(pitch = 1, gain = 1) { for (let i = 0; i < (pitch > 1.4 ? 2 : 1 + Math.floor(Math.random() * 2)); i++) { blip(520 * pitch, 0.11, "sawtooth", 0.045 * gain, 330 * pitch, i * 0.16); blip(1040 * pitch, 0.08, "square", 0.014 * gain, 640 * pitch, i * 0.16); } },
  skateRoll() { for (let i = 0; i < 5; i++) noise(0.11, 0.035, 480 + i * 30, i * 0.1, 0.8); noise(0.02, 0.05, 1500, 0.24, 1.5); },
  skatePop() { noise(0.03, 0.13, 1700, 0, 1.2); blip(210, 0.06, "square", 0.05, 120); },
  yap() { for (let i = 0; i < 4; i++) blip(880 + Math.random() * 420, 0.06, "sawtooth", 0.04, 520, i * 0.13 + Math.random() * 0.05); },
  rustle() { for (let i = 0; i < 4; i++) noise(0.05, 0.05, 2600 + Math.random() * 1500, i * 0.045, 0.7); },
  gust() { noise(0.9, 0.05, 620, 0, 0.6); noise(0.5, 0.035, 1100, 0.25, 0.6); },
  slap() { noise(0.05, 0.16, 1300, 0, 0.8); blip(190, 0.07, "sine", 0.08, 90); },
  hum() { [392, 440, 494, 392, 330].forEach((f, i) => blip(f, 0.16, "sine", 0.05, f * 1.01, i * 0.2)); },
  poof() { noise(0.28, 0.14, 700, 0, 0.5); blip(300, 0.2, "sine", 0.06, 900); },
  tapeShot() { noise(0.42, 0.13, 2400, 0, 2.2); for (let i = 0; i < 9; i++) noise(0.03, 0.06, 1800 + i * 240, i * 0.045, 2); blip(140, 0.1, "square", 0.06, 420); },
  heroTune() { ([[392, 0], [392, 0.14], [523, 0.28], [659, 0.56]] as const).forEach(([f, t]) => { blip(f, 0.2, "sawtooth", 0.05, f, t); blip(f / 2, 0.2, "square", 0.03, f / 2, t); }); },
  ignition() { for (let i = 0; i < 4; i++) noise(0.07, 0.08, 260, i * 0.11, 1); noise(0.5, 0.12, 200, 0.46, 0.8); blip(62, 0.6, "sawtooth", 0.06, 96, 0.46); },
  brollyUp() { noise(0.05, 0.07, 1500, 0, 1); noise(0.16, 0.1, 620, 0.05, 0.6); },
  drip() { blip(1250 + Math.random() * 500, 0.05, "sine", 0.022, 700); },
  coo(gain = 1) { for (let i = 0; i < 3; i++) blip(300 + Math.random() * 60, 0.18, "sine", 0.07 * gain, 240, i * 0.14 + Math.random() * 0.05); },
  mimeBox() { blip(200, 0.12, "square", 0.06, 180); blip(200, 0.12, "square", 0.06, 180, 0.2); noise(0.04, 0.06, 2000, 0.4); },
  // ---- Phase 3: round loop + city events (synthesized placeholders) ----
  roundIntro() { [392, 523, 659].forEach((f, i) => blip(f, 0.16, "square", 0.08, undefined, i * 0.12)); },
  roundStart() { [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.14, "square", 0.1, undefined, i * 0.08)); noise(0.3, 0.08, 3000, 0.3); },
  hurry() { for (let i = 0; i < 3; i++) blip(880, 0.12, "sawtooth", 0.07, 660, i * 0.2); },
  tick(urgent = false) { blip(urgent ? 1320 : 990, 0.05, "square", urgent ? 0.09 : 0.05); },
  timeUp() { blip(1800, 0.5, "sine", 0.12, 1500); blip(1800, 0.3, "sine", 0.1, 1500, 0.55); },
  /** R12.1: the pint: pouring at the tap, a gulp (glug glug), the pub cheering a split G */
  pour() { noise(0.9, 0.05, 900, 0, 0.8); blip(180, 0.5, "sine", 0.04, 120, 0.1); },
  gulp(on: boolean) { if (on) for (let i = 0; i < 4; i++) blip(150 + i * 12, 0.09, "sine", 0.12, 90, i * 0.32); else blip(320, 0.08, "sine", 0.06, 500); },
  // R12.4: Split the G: a swallow every ~0.42 s while you drink (deeper as the glass empties), the glass set down on
  // the bar, the head settling (a soft fizz), and the result's sting (perfect: a bright run; close: "ooh"; miss: a groan)
  swallow(k = 0) { const f = 175 - Math.min(40, k * 4); blip(f, 0.13, "sine", 0.14, f * 0.55); noise(0.07, 0.05, 520, 0.02, 1.2); blip(900, 0.04, "sine", 0.025, 1500, 0.09); },
  glassDown() { blip(140, 0.06, "sine", 0.12, 90); noise(0.03, 0.08, 1300, 0, 1.5); blip(2100, 0.07, "triangle", 0.035, undefined, 0.01); blip(3150, 0.1, "sine", 0.02, undefined, 0.012); noise(0.6, 0.03, 6500, 0.06, 0.6); },
  pintResult(grade: string) {
    if (grade === "perfect") [784, 988, 1175, 1568].forEach((f, i) => blip(f, 0.14, "triangle", 0.09, undefined, i * 0.07));
    else if (grade === "close") { blip(520, 0.35, "triangle", 0.06, 430); blip(392, 0.4, "triangle", 0.05, 330, 0.12); noise(0.5, 0.04, 900, 0, 0.6); }
    else { blip(260, 0.5, "sawtooth", 0.035, 150); noise(0.6, 0.05, 500, 0.05, 0.6); }
  },
  cheer(g = 1) { noise(1.4, 0.16 * g, 1200, 0, 0.5); noise(1.0, 0.1 * g, 2400, 0.15, 0.7); for (let i = 0; i < 5; i++) blip(380 + i * 70, 0.2, "triangle", 0.05 * g, 520 + i * 90, 0.05 + i * 0.12); },
  /** R12.2b: the jukebox: a clunk and a needle drop */
  // R12.3: the pub's games (quiet: it's a pub, not an arcade)
  // R12.4: pool and darts with more body: the cue tip's woody "tock", the hard phenolic click of the balls (bright, two
  // partials), a dull rubber thump off the cushions, the drop into the pocket and the rattle down the return; the dart's
  // whoosh, its thwack into the sisal, a little ding for a treble, a double or the bull, a clatter off the wall for a miss
  cueStrike(power = 1) { blip(1150, 0.035, "triangle", 0.07 + 0.08 * power, 700); blip(430, 0.06, "sine", 0.06 + 0.07 * power, 300); noise(0.02, 0.05 + 0.07 * power, 3200, 0, 2); },
  ballClick(speed = 1) { const g = Math.min(1, speed / 3); if (g < 0.04 || !ctx) return;
    // (the break: thirty touches at once: at most 4 clicks in any 30 ms, or it's a harsh blast)
    const n0 = now(); if (n0 - clickWin > 0.03) { clickWin = n0; clickN = 0; } if (++clickN > 4) return; blip(2900 + Math.random() * 400, 0.035, "sine", 0.12 * g, 2600); blip(5300 + Math.random() * 500, 0.02, "sine", 0.04 * g); noise(0.012, 0.06 * g, 6000, 0, 2); },
  cushion(speed = 1) { const g = Math.min(1, speed / 3); if (g < 0.05) return; blip(120, 0.08, "sine", 0.13 * g, 80); noise(0.05, 0.06 * g, 600, 0, 0.8); },
  pocketDrop() { blip(220, 0.07, "sine", 0.1, 150); noise(0.06, 0.08, 800, 0, 1.5); for (let i = 0; i < 3; i++) blip(330 - i * 40, 0.04, "triangle", 0.05 - i * 0.012, undefined, 0.1 + i * 0.09); noise(0.3, 0.04, 420, 0.12, 0.7); },
  dartThunk(gain = 1) { noise(0.025, 0.16 * gain, 2400, 0, 1.2); blip(260, 0.07, "sine", 0.12 * gain, 180); noise(0.08, 0.05 * gain, 700, 0.01, 0.8); },
  dartSting(label: string, gain = 1) {
    if (label === "MISS") { noise(0.05, 0.1 * gain, 900, 0, 0.8); for (let i = 0; i < 3; i++) blip(1700 - i * 300, 0.05, "triangle", 0.03 * gain, undefined, 0.04 + i * 0.07); }
    else if (label === "BULL") [1318, 1760, 2093].forEach((f, i) => blip(f, 0.16, "sine", 0.07 * gain, undefined, 0.03 + i * 0.07));
    else if (/^[TD]/.test(label) || label === "25") { blip(label[0] === "T" ? 1568 : 1318, 0.18, "sine", 0.06 * gain, undefined, 0.03); }
  },
  dartLand(label: string, gain = 1) { if (label !== "MISS") sfx.dartThunk(gain); sfx.dartSting(label, gain); },
  dartWhoosh() { sweepNoise(0.16, 0.05, 2600, 700); },
  checkout() { [659, 784, 988, 1318].forEach((f, i) => blip(f, 0.12, "triangle", 0.07, undefined, i * 0.08)); },
  juke() { blip(120, 0.12, "square", 0.08, 80); noise(0.08, 0.08, 2400, 0.1); blip(880, 0.08, "triangle", 0.05, 1320, 0.2); },
  cash() { blip(1568, 0.06, "square", 0.08); blip(2093, 0.18, "square", 0.08, undefined, 0.06); noise(0.08, 0.06, 5000, 0.02); },
  /** R14: loot banked (one sound for the whole batch): a cardboard THUNK into the fort, then a quick rising "cha-ching"
   *  chord that gets one note longer for a bigger haul */
  banked(n = 1) {
    noise(0.12, 0.16, 420); blip(96, 0.18, "sine", 0.28, 52);
    const notes = [784, 988, 1175, 1568], k = Math.min(4, 2 + Math.floor(n / 2));
    notes.slice(0, k).forEach((f, i) => blip(f, 0.15, "triangle", 0.08, undefined, 0.1 + i * 0.065));
    blip(2093, 0.28, "sine", 0.05, undefined, 0.12 + k * 0.065);
  },
  lost() { [392, 330, 262].forEach((f, i) => blip(f, 0.22, "triangle", 0.1, f * 0.9, i * 0.18)); },
  truckHorn() { blip(233, 0.5, "sawtooth", 0.1); blip(277, 0.5, "sawtooth", 0.08); blip(233, 0.6, "sawtooth", 0.1, undefined, 0.65); blip(277, 0.6, "sawtooth", 0.08, undefined, 0.65); },
  rumble(gain = 1) { noise(0.32, 0.12 * gain, 140, 0, 0.7); },
  plane() { sweepNoise(2.5, 0.06, 300, 900); blip(110, 2.2, "sawtooth", 0.03, 140); },
  happyHour() { [523, 659, 784, 659, 784, 1046].forEach((f, i) => blip(f, 0.1, "triangle", 0.09, undefined, i * 0.09)); },
  chitter(gain = 1) { for (let i = 0; i < 5; i++) blip(1800 + Math.random() * 900, 0.04, "square", 0.04 * gain, 2600, i * 0.06); },
  // ---- Phase 3.5: loot sources, hold-ups, traffic ----
  search(gain = 1) { noise(0.35, 0.14 * gain, 900, 0, 0.6); blip(140, 0.12, "square", 0.06 * gain, 90, 0.05); noise(0.1, 0.1 * gain, 3000, 0.3); },
  // C4b: spray paint: a rattle, then a hiss while you hold it (cut short if you let go)
  spray(gain = 1) {
    for (let i = 0; i < 3; i++) blip(2600, 0.03, "square", 0.03 * gain, 1800, i * 0.07);
    sprayHiss?.stop(); sprayHiss = noise(1.6, 0.09 * gain, 6500, 0.22, 0.7);
  },
  sprayStop() { try { sprayHiss?.stop(); } catch { /* already done */ } sprayHiss = null; },
  // C5b: Chinatown: the parade's drum and gong, firecrackers, a seafood tank bursting
  drum(gain = 1) { blip(80, 0.18, "sine", 0.22 * gain, 50); noise(0.06, 0.08 * gain, 300); },
  gong() { [98, 147, 196].forEach((f, i) => blip(f, 2.2, "sine", 0.1, f * 0.97, i * 0.01)); noise(0.4, 0.05, 2500); },
  firecracker(gain = 1) { for (let i = 0; i < 9; i++) noise(0.04, 0.2 * gain, 4000, i * 0.07 + Math.random() * 0.04, 2); },
  // C5c: the bank heist + golden stashes
  drill(gain = 1) { blip(180 + Math.random() * 30, 0.4, "sawtooth", 0.05 * gain, 220); noise(0.35, 0.1 * gain, 4200, 0, 2); },
  vault(gain = 1) { noise(0.6, 0.2 * gain, 250, 0, 0.6); blip(70, 0.8, "sine", 0.2 * gain, 45); [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.14, "triangle", 0.08 * gain, undefined, 0.6 + i * 0.08)); },
  stash(gain = 1) { [1318, 1568, 2093, 2637].forEach((f, i) => blip(f, 0.12, "sine", 0.08 * gain, undefined, i * 0.06)); noise(0.2, 0.04 * gain, 7000, 0.2); },
  // C5c.2: Le Dumpstère's grand piano, played badly
  // C5c.3: THE COMPACTOR: the bass drum (and a hat) through the walls, THE DROP, a record scratch; PAWN-O-RAMA's case
  kick(gain = 1) { blip(110, 0.16, "sine", 0.3 * gain, 42); noise(0.03, 0.05 * gain, 900); },
  hat(gain = 1) { noise(0.03, 0.04 * gain, 9000); },
  clubDrop(gain = 1) { sweepNoise(1.2, 0.08 * gain, 400, 6000); blip(55, 0.9, "sine", 0.4 * gain, 30, 1.0); noise(0.5, 0.3 * gain, 200, 1.0, 0.6); [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.12, "square", 0.05 * gain, undefined, 1.05 + i * 0.05)); for (let i = 0; i < 6; i++) noise(0.25, 0.05 * gain, 1500 + i * 300, 1.1 + i * 0.07, 0.5); },
  scratch(gain = 1) { for (let i = 0; i < 4; i++) sweepNoise(0.09, 0.12 * gain, i % 2 ? 3000 : 600, i % 2 ? 600 : 3000); blip(180, 0.4, "sawtooth", 0.06 * gain, 90, 0.36); },
  glass(gain = 1) { for (let i = 0; i < 7; i++) blip(2400 + Math.random() * 2400, 0.12, "triangle", 0.05 * gain, 1800, i * 0.035); noise(0.3, 0.2 * gain, 5200, 0, 1.5); },
  piano(gain = 1) { [262, 330, 392, 311, 523, 247, 440, 349].forEach((f, i) => { blip(f, 0.35, "triangle", 0.09 * gain, f * 0.995, i * 0.16); blip(f * 2, 0.2, "sine", 0.03 * gain, undefined, i * 0.16); }); },
  // C5a: the lobby mini-games
  target(pts: number, gain = 1) { noise(0.06, 0.12 * gain, 2200); blip(pts === 3 ? 1318 : 880, 0.08, "square", 0.08 * gain); if (pts === 3) blip(1760, 0.14, "square", 0.08 * gain, undefined, 0.08); },
  gameStart() { [392, 523, 659].forEach((f, i) => blip(f, 0.1, "square", 0.08, undefined, i * 0.12)); blip(1046, 0.3, "square", 0.08, undefined, 0.4); },
  checkpoint() { blip(988, 0.07, "triangle", 0.1); blip(1318, 0.1, "triangle", 0.1, undefined, 0.07); },
  gameDone() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => blip(f, 0.1, "triangle", 0.1, undefined, i * 0.09)); },
  // C4b: the old lady yelling out of her window
  oldLady(gain = 1) { [620, 540, 700, 480].forEach((f, i) => blip(f, 0.12, "sawtooth", 0.05 * gain, f * 0.8, i * 0.14)); },
  smash(kind: string, gain = 1) {
    // C4a: glass shatters, wood cracks, a hydrant clanks
    if (kind === "shopglass" || kind === "busstop") { noise(0.5, 0.28 * gain, 6000, 0, 3); [2637, 3136, 2349, 3520].forEach((f, i) => blip(f, 0.12, "triangle", 0.05 * gain, undefined, 0.05 + i * 0.07)); return; }
    if (kind === "bench" || kind === "pallet" || kind === "table") { noise(0.18, 0.22 * gain, 1400, 0, 1); blip(180, 0.15, "square", 0.08 * gain, 90); return; }
    if (kind === "fishtank") { noise(0.4, 0.25 * gain, 5000, 0, 3); noise(1.0, 0.12 * gain, 900, 0.1, 0.5); return; } // (glass, then a big splash)
    if (kind === "hydrant") { blip(520, 0.3, "square", 0.08 * gain, 260); noise(1.2, 0.12 * gain, 2500, 0.1, 0.5); return; }
    if (kind === "car" || kind === "vending" || kind === "phone") { noise(0.3, 0.2 * gain, 5200, 0, 2); blip(2400, 0.2, "triangle", 0.06 * gain, 1200, 0.02); }
    blip(kind === "meter" ? 900 : 300, 0.2, "square", 0.08 * gain, kind === "meter" ? 600 : 160);
    noise(0.08, 0.14 * gain, 900, 0, 0.8);
  },
  alarm(kind: string, gain = 1) {
    const n = kind === "car" ? 8 : 6;
    for (let i = 0; i < n; i++) blip(i % 2 ? 1320 : 990, 0.18, "square", 0.05 * gain, undefined, i * 0.25);
  },
  robStart() { blip(220, 0.4, "sawtooth", 0.07, 330); },
  crash(gain = 1) { noise(0.5, 0.3 * gain, 600, 0, 0.6); blip(90, 0.4, "sine", 0.25 * gain, 40); sweepNoise(0.4, 0.1 * gain, 3000, 400); [1568, 1318, 1568].forEach((f, i) => blip(f, 0.08, "triangle", 0.05 * gain, undefined, 0.5 + i * 0.1)); },
  /** D1: hit by a car: a cartoon crunch, a spring BOING and a slide-whistle up as you fly */
  /** RB9 (Blake: "after you get hit queue a fart noise as well"): a moment after the splat */
  /** (RB20) the music shop: a go on an instrument; the piano hitting the floor ("crash"); the big amp winding up and going off */
  riff(what: string, gain = 1) {
    const g = gain;
    if (what === "drums") { [0, 0.3].forEach((t) => blip(120, 0.14, "sine", 0.3 * g, 45, t)); [0.15, 0.45].forEach((t) => { noise(0.1, 0.22 * g, 2200, t); blip(190, 0.06, "triangle", 0.1 * g, 150, t); }); [0, 0.075, 0.15, 0.225, 0.3, 0.375, 0.45].forEach((t) => noise(0.03, 0.07 * g, 8000, t)); [0.6, 0.66, 0.72].forEach((t, i) => blip([220, 170, 120][i], 0.1, "sine", 0.22 * g, [180, 130, 80][i], t)); noise(0.7, 0.14 * g, 6000, 0.8); blip(60, 0.2, "sine", 0.3 * g, 40, 0.8); }
    else if (what === "keys") [262, 330, 392, 523, 392, 330].forEach((f, i) => { blip(f, 0.16, "square", 0.05 * g, undefined, i * 0.1); blip(f * 2, 0.1, "triangle", 0.04 * g, undefined, i * 0.1); });
    else if (what === "piano") { [[262, 330, 392], [294, 349, 440], [330, 392, 494], [262, 330, 523]].forEach((c, i) => c.forEach((f) => { blip(f, 0.5, "triangle", 0.09 * g, undefined, i * 0.22); blip(f * 2, 0.2, "sine", 0.03 * g, undefined, i * 0.22); })); }
    else if (what === "harp") for (let i = 0; i < 14; i++) blip(262 * Math.pow(2, [0, 2, 4, 7, 9][i % 5] / 12 + Math.floor(i / 5)), 0.5, "sine", 0.07 * g, undefined, i * 0.05);
    else if (what === "marimba") [523, 659, 784, 1046, 784, 659, 523].forEach((f, i) => { blip(f, 0.12, "sine", 0.12 * g, undefined, i * 0.09); blip(f * 4, 0.03, "sine", 0.03 * g, undefined, i * 0.09); });
    else if (what === "crash") { [55, 58, 65, 69, 82, 87, 98, 110, 139, 147, 233, 247, 370, 392].forEach((f, i) => blip(f, 1.6 - i * 0.06, i % 2 ? "triangle" : "sawtooth", 0.07 * g, f * 0.97, i * 0.006)); noise(0.5, 0.4 * g, 500, 0, 0.6); noise(1.2, 0.12 * g, 3000, 0.05); blip(70, 0.5, "sine", 0.35 * g, 35); }
    else if (what === "whine") { blip(180, 0.7, "sawtooth", 0.06 * g, 2400); blip(60, 0.7, "sine", 0.1 * g, 60); }
    else if (what === "blast") { [82, 123, 164, 247].forEach((f) => blip(f, 1.1, "sawtooth", 0.14 * g, f * 0.98)); noise(0.9, 0.45 * g, 400, 0, 0.5); blip(2600, 0.9, "sine", 0.04 * g, 3300, 0.25); blip(50, 0.6, "sine", 0.4 * g, 30); }
    else if (what === "bell") { blip(2093, 0.5, "sine", 0.16 * g); blip(4186, 0.25, "sine", 0.06 * g); blip(3136, 0.35, "triangle", 0.05 * g, undefined, 0.01); }
    else if (what === "saw") [0, 0.13, 0.26, 0.39].forEach((t, i) => { noise(0.11, 0.16 * g, i % 2 ? 1500 : 2300, t); blip(i % 2 ? 150 : 210, 0.1, "sawtooth", 0.05 * g, i % 2 ? 210 : 150, t); }); // (RB22.5) the manager's handsaw: rasp, rasp
    else if (what === "pa") { blip(660, 0.4, "sine", 0.1 * g); blip(523, 0.55, "sine", 0.1 * g, undefined, 0.38); noise(0.2, 0.02 * g, 2500, 0.95); }
    else if (what === "switch") { blip(900, 0.03, "square", 0.08 * g); blip(140, 0.12, "sine", 0.12 * g, 70, 0.03); }
  },
  fart(gain = 1) { blip(96, 0.42, "sawtooth", 0.17 * gain, 52, 0.6); blip(140, 0.1, "square", 0.07 * gain, 84, 0.6); blip(70, 0.16, "sawtooth", 0.12 * gain, 44, 1.02); },
  splat(gain = 1) { noise(0.3, 0.28 * gain, 500, 0, 0.6); blip(80, 0.3, "sine", 0.25 * gain, 40); blip(300, 0.45, "square", 0.08 * gain, 900, 0.05); blip(500, 0.7, "sine", 0.1 * gain, 1700, 0.15); [1568, 1318, 1568, 1318].forEach((f, i) => blip(f, 0.08, "triangle", 0.05 * gain, undefined, 0.9 + i * 0.1)); },
  respawn() { [392, 523, 659].forEach((f, i) => blip(f, 0.1, "triangle", 0.09, undefined, i * 0.07)); },
  honk(gain = 1) { blip(370, 0.35, "square", 0.08 * gain); blip(440, 0.35, "square", 0.06 * gain); },
  /** (RB22.7) the forklift: its chug (higher the faster it goes), and the beep of it backing up */
  chug(gain = 1, rate = 1) { noise(0.16, 0.05 * gain, 180 * rate, 0, 0.8); blip(58 * rate, 0.15, "sawtooth", 0.035 * gain, 66 * rate); },
  beep(gain = 1) { blip(1320, 0.2, "square", 0.045 * gain); },
  engine(gain = 1) { noise(0.38, 0.07 * gain, 220, 0, 0.8); blip(70, 0.35, "sawtooth", 0.03 * gain, 75); },
  bigShot() { [784, 988, 1175, 1568].forEach((f, i) => blip(f, 0.12, "square", 0.08, undefined, i * 0.07)); noise(0.1, 0.06, 5000, 0.3); blip(2093, 0.25, "triangle", 0.08, undefined, 0.35); },
  // ---- Phase 4: police + jail
  /** one "wee-woo" of a siren (call about every 0.9 s while a cruiser is near) */
  siren(gain = 1) { blip(700, 0.42, "square", 0.045 * gain, 1000); blip(1000, 0.42, "square", 0.045 * gain, 700, 0.45); },
  whistle(gain = 1) { blip(2400, 0.12, "sine", 0.12 * gain, 2600); blip(2400, 0.35, "sine", 0.12 * gain, 2500, 0.16); },
  radio() { noise(0.25, 0.05, 2400, 0, 0.5); blip(1200, 0.05, "square", 0.04, undefined, 0.26); },
  /** (RB39.5) a policeman's radio: a click, somebody talking with their mouth full, a click. No words: there never are */
  chatter() { blip(1250, 0.03, "square", 0.03); noise(0.75, 0.018, 2600, 0.03, 0.7); for (let i = 0, t = 0.08; i < 7; i++) { const d = 0.05 + Math.random() * 0.07; blip(190 + Math.random() * 130, d, "sawtooth", 0.03, 150 + Math.random() * 160, t); t += d + 0.015 + (i === 3 ? 0.09 : 0); } blip(980, 0.06, "square", 0.03, 820, 0.82); },
  cuffs() { blip(1800, 0.05, "square", 0.08); noise(0.05, 0.1, 5000, 0.02); blip(1400, 0.06, "square", 0.08, undefined, 0.12); noise(0.05, 0.1, 5000, 0.13); },
  cellDoor() { noise(0.4, 0.2, 400, 0, 0.6); blip(110, 0.5, "sawtooth", 0.1, 60); blip(1200, 0.08, "square", 0.05, undefined, 0.35); },
  pickTick() { blip(2200 + Math.random() * 300, 0.02, "square", 0.03); },
  pickSet() { blip(1400, 0.04, "square", 0.1); noise(0.03, 0.08, 4000); blip(700, 0.08, "triangle", 0.07, 500, 0.03); },
  pickSlip() { sweepNoise(0.18, 0.1, 3000, 800); blip(300, 0.12, "sawtooth", 0.06, 180); },
  pickDrop() { for (let i = 0; i < 4; i++) blip(1600 - i * 200, 0.04, "square", 0.05, undefined, i * 0.05); },
  guard() { voice([0.7, 0.9, 0.6], 0.8, 0.09, 0.02); blip(180, 0.3, "sawtooth", 0.08, 140); },
  unlock() { blip(900, 0.05, "square", 0.1); blip(600, 0.3, "triangle", 0.1, 1200, 0.06); [784, 988, 1318].forEach((f, i) => blip(f, 0.1, "triangle", 0.09, undefined, 0.3 + i * 0.08)); },
  // ---- Phase 5A
  raidAlarm() { for (let i = 0; i < 4; i++) { blip(1100, 0.16, "square", 0.09, 700, i * 0.34); blip(700, 0.16, "square", 0.09, 1100, i * 0.34 + 0.17); } },
  /** C1.1: falling in the canal */
  splash(g = 1) { sweepNoise(0.45, 0.14 * g, 3000, 300); blip(180, 0.2, "sine", 0.06 * g, 90, 0.05); },
  /** C1: the raid siren wailing across Tent Town (g = loudness by distance) */
  raidSiren(g = 1) { for (let i = 0; i < 3; i++) blip(620, 0.55, "sawtooth", 0.07 * g, 1250, i * 0.6); },
  tugStart() { blip(180, 0.25, "sawtooth", 0.1, 260); voice([0.8, 1.1], 0.9, 0.06); },
  tugPull() { blip(160 + Math.random() * 40, 0.06, "triangle", 0.07, 220); noise(0.04, 0.05, 900); },
  tugWin() { [523, 784, 1046].forEach((f, i) => blip(f, 0.1, "square", 0.09, undefined, i * 0.07)); },
  taserAim() { blip(2600, 0.5, "sine", 0.05, 3200); blip(60, 0.3, "square", 0.03); },
  zap(gain = 1) { for (let i = 0; i < 6; i++) { noise(0.05, 0.14 * gain, 3000 + Math.random() * 3000, i * 0.07, 0.5); blip(80 + Math.random() * 60, 0.05, "sawtooth", 0.08 * gain, undefined, i * 0.07); } },
  nightfall() { [330, 294, 262, 196].forEach((f, i) => blip(f, 0.35, "triangle", 0.07, f * 0.98, i * 0.22)); },
  shopBell() { blip(2093, 0.4, "sine", 0.1, 2080); blip(2637, 0.5, "sine", 0.07, 2620, 0.12); },
  haggleUp() { blip(523, 0.08, "square", 0.08); blip(784, 0.12, "square", 0.08, undefined, 0.08); },
  offended() { voice([0.6, 0.5], 0.7, 0.09); blip(200, 0.35, "sawtooth", 0.08, 120); },
    dodgeNpc(gain = 1) { sweepNoise(0.2, 0.08 * gain, 2400, 600); blip(500, 0.1, "triangle", 0.05 * gain, 900, 0.08); },
};

// ---------------------------------------------------------------------------
// A7.1: RECORDED SOUNDS. Blake, on the code-made effects: "the sounds arnt that great. is there another way we can
// get proper sounds in the game". Any audio file dropped in rebuild/src/sfx/ REPLACES the code-made sound of the same
// name at the next build; a sound with no file keeps its code-made version, so the game is never silent.
//
// A file's name is the sound's key, then an optional variant number: `bonk.ogg`, `step.grass_1.ogg`,
// `step.grass_2.ogg`, `impact.metal_3.wav`, `thing.rubber_duck.mp3`. A key is the function's name in `sfx`, then its
// word arguments joined by dots; the most exact name wins (step.sprint.grass, then step.grass, then step).
// Files go through the same allocator, places and fades as everything else: nothing about the mix changes.

// (the build tool turns this call into a table of the files; run outside it, as the unit tests are, there is no such
//  call and no recordings: the code-made sounds stand)
let FILES: Record<string, string> = {};
try { FILES = import.meta.glob("./sfx/*.{ogg,mp3,wav,m4a,webm}", { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build */ }
interface Clip { /** (RB43.2) out of Blake's pack: it only varies a hair */ own?: boolean; urls: string[]; bufs: AudioBuffer[]; last: number; /** (the same clip many times in one instant is one loud clip, not many: at most CLIP.burst starts every CLIP.window seconds) */ at?: number; n?: number }
const bank = new Map<string, Clip>();
for (const [path, url] of Object.entries(FILES)) {
  const key = path.slice(path.lastIndexOf("/") + 1).replace(/\.[a-z0-9]+$/i, "").replace(/[_-]\d+$/, "").toLowerCase();
  let c = bank.get(key); if (!c) bank.set(key, (c = { urls: [], bufs: [], last: -1 }));
  c.urls.push(url);
}
// (RB43.2) Blake's sound pack: the ones that stand in for a sound we had. (The long ones, the city and the music, are pack.ts: they aren't wanted all at once.)
let PACK: Record<string, string> = {};
try { PACK = import.meta.glob("../../assets/audio/rb43-2/audio/{jab,bonk,collapse,door,till,grab,pocket}.mp3", { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build */ }
const STANDS: Record<string, string> = { jab: "punchplayer", bonk: "punchplayer", collapse: "collapse", door: "doorbell", till: "till", grab: "grab", pocket: "pocket", horn: "carhorn" }, packed = new Set(["punchplayer", "collapse", "doorbell", "till", "grab", "pocket", "carhorn"]);
for (const [path, url] of Object.entries(PACK)) { const key = STANDS[path.slice(path.lastIndexOf("/") + 1, -4)]; let c = bank.get(key); if (!c) bank.set(key, (c = { urls: [], bufs: [], last: -1 })); c.own = packed.has(key); c.urls.push(url); }
/** (RB43.7) ... and his street pack: three takes of everything, and the pigeons. They are brought in one at a time once you are playing (`bringStreet`), and made mono: they are all somewhere, and that is half the memory. The ones with nothing to set them off in this city are not in the list, so they are never asked for (docs/rebuild/RB43.7-store-radio.md says which, and why) */
let STREET: Record<string, string> = {}; try { STREET = import.meta.glob("../../assets/audio/street/{wet_grass_step,dry_leaves_step,bush_brush,fence_rattle,bin_search,coat_hangers,clothes_rustle,book_shelf,paper_bag,light_switch,cart_wheel,vault_grip,pigeons_wings}_*.mp3", { query: "?url", import: "default", eager: true }) as Record<string, string>; Object.assign(STREET, import.meta.glob("../../assets/audio/rb43-8/shop_chime_*.mp3", { query: "?url", import: "default", eager: true })); /* (RB43.8: his second door, which rings and dies away; the first stopped dead) */
  Object.assign(STREET, import.meta.glob(["../../assets/audio/rb44/{horn_short,horn_long}.mp3", "../../assets/audio/city/{hammer_wood,packing_tape_rip,umbrella_pop,skateboard_pass,duck_pair_quack,tnn_clock_bell,metal_item_pickup,glass_clink,wood_impact,box_set_down,toy_duck_squeak,ball_bounce,claw_motor_close,vending_can_drop,dumpster_metal_lid_slam,chain_rattle,gate_bolt,metal_gate_latch_clack,shop_shutter_close,till_keys,coins_counter,sleeve_whoosh,cardboard_box_flex,ratchet,footsteps_puddle_splash_sequence,shop_door_bell}*.mp3"], { query: "?url", import: "default", eager: true })); /* (RB44: everything in Blake's city library that something in the game really does) */ } catch { /* not in a build */ }
const IS: Record<string, string> = { wet_grass_step: "step.wetgrass", dry_leaves_step: "step.leaves", bush_brush: "foliage rustle", fence_rattle: "fence", bin_search: "rummage", coat_hangers: "hangers", clothes_rustle: "cloth", book_shelf: "book", paper_bag: "paperbag", light_switch: "lightswitch", cart_wheel: "cart", vault_grip: "grip", shop_chime: "doorchime", pigeons_wings: "flutter",
  horn_short: "honk", horn_long: "honk", hammer_wood: "hammer", packing_tape_rip: "packingtape tapeshot", umbrella_pop: "brollyup", skateboard_pass: "skateroll", duck_pair_quack: "quack", tnn_clock_bell: "chime", metal_item_pickup: "metalup", glass_clink: "glassup", wood_impact: "woodup smash.pallet smash.crate smash.bench breakprop", box_set_down: "setdown", toy_duck_squeak: "thing.rubber_duck", ball_bounce: "ball", claw_motor_close: "claw", vending_can_drop: "candrop", dumpster_metal_lid_slam: "lid crash", chain_rattle: "chains", gate_bolt: "unlock", metal_gate_latch_clack: "gate", shop_shutter_close: "shutter", till_keys: "tillkeys", coins_counter: "coins", sleeve_whoosh: "punchwhoosh dodge whiff divewhoosh bigswing slapwindup throw", footsteps_puddle_splash_sequence: "splash", shop_door_bell: "shopbell", cardboard_box_flex: "boxup", ratchet: "ratchet" };
const street: [Clip[], string][] = []; for (const [path, url] of Object.entries(STREET)) { const keys = IS[path.slice(path.lastIndexOf("/") + 1, -4).replace(/_(\d+|takeoff)$/, "")]; if (!keys) continue; /* (RB44: one recording can do for several noises: it is unpacked once) */ const to = keys.split(" ").map((key) => { let c = bank.get(key); if (!c) bank.set(key, (c = { urls: [], bufs: [], last: -1, own: true })); return c; }); street.push([to, url]); }
let streetBusy = false; const mono = (b: AudioBuffer): AudioBuffer => { if (b.numberOfChannels < 2) return b; const m = ctx!.createBuffer(1, b.length, b.sampleRate), d = m.getChannelData(0), l = b.getChannelData(0), r = b.getChannelData(1); for (let i = 0; i < d.length; i++) d[i] = (l[i] + r[i]) / 2; return m; };
/** the next of them, if there is one still to come and nothing else is on its way (called a few times a second) */
export function bringStreet(): void { if (streetBusy || !street.length || !ctx || ctx.state !== "running") return; const [to, url] = street.shift()!; streetBusy = true; void fetch(url).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => ctx!.decodeAudioData(b)).then((b) => { const m = mono(b); for (const c of to) c.bufs.push(m); filesLoaded++; }).catch(() => { filesFailed++; }).finally(() => { streetBusy = false; }); }
export const streetState = (): { files: number; toCome: number; bytes: number } => ({ files: Object.keys(STREET).length, toCome: street.length, bytes: Object.values(IS).reduce((n, k) => n + (bank.get(k)?.bufs ?? []).reduce((m, b) => m + b.length * b.numberOfChannels * 4, 0), 0) });
let useFiles = true, filesLoaded = 0, filesFailed = 0;
/** fetch and decode every clip in the background, once the sound is on (a clip plays from the moment it is ready) */
function loadClips(): void {
  for (const c of bank.values()) for (const url of c.urls) {
    fetch(url).then((r) => r.arrayBuffer()).then((b) => ctx!.decodeAudioData(b)).then((buf) => { c.bufs.push(buf); filesLoaded++; }, () => { filesFailed++; });
  }
}
/** how loud a recorded clip plays for each sound's arguments (the code-made versions do this inside themselves) */
/** every recording is saved at one level (its peak 3 dB under full scale); this is where that sits in the mix */
export const CLIP = { level: 0.3, burst: 4, window: 0.05 };
const CLIP_GAIN: Record<string, (a: unknown[]) => number> = {
  step: (a) => (a[0] === "sneak" ? 0.22 : a[0] === "sprint" ? 0.75 : 0.55) * (a[1] === "wetgrass" ? 1.7 : a[1] === "leaves" ? 1.25 : 1) /* (those two are quieter recordings) */, foliage: () => 0.8, fence: () => 0.95, rummage: () => 1.2, cloth: () => 0.75, hangers: () => 0.6, book: () => 0.6, paperBag: () => 0.9, lightSwitch: () => 0.95, cart: () => 0.34, grip: () => 0.95, doorChime: () => 0.47, flutter: () => 1.05, honk: (a) => 1.1 * Number(a[0] ?? 1), siren: (a) => 0.6 * Number(a[0] ?? 1), chug: (a) => 0.5 * Number(a[0] ?? 1), cash: () => 1.2, hammer: () => 0.9, packingTape: () => 0.8, brollyUp: () => 0.7, skateRoll: () => 1.3, quack: (a) => 0.7 * Number(a[1] ?? 1), chime: () => 1.1, metalUp: () => 0.85, glassUp: () => 0.6, woodUp: () => 0.6, boxUp: () => 0.7, setDown: () => 0.9, ball: (a) => Number(a[0] ?? 1), claw: () => 0.8, canDrop: () => 1, lid: () => 0.9, chains: () => 0.9, unlock: () => 1.1, gate: () => 1.1, shutter: () => 0.9, tillKeys: () => 0.9, coins: () => 1, ratchet: () => 1.1, dodge: () => 0.75, whiff: () => 0.7, diveWhoosh: () => 0.9, bigSwing: () => 0.9, slapWindup: () => 0.8, splash: () => 1.4, shopBell: () => 0.9, rustle: () => 0.8, tapeShot: () => 0.9, crash: () => 1, smash: () => 0.9, belly: () => 1.3, punchPlayer: (a) => 1.7 * Number(a[0] ?? 1), punchHit: (a) => 1.2 * Number(a[0] ?? 1),
  paper: () => 0.5, boardLift: () => 0.5, hinge: () => 0.26, tapeFlick: () => 0.3, tapePeel: () => 0.4, boxBonk: () => 0.5, mapFold: () => 0.55, mapSnap: () => 0.7, pick: () => 0.4, punchWhoosh: () => 0.7, fabric: () => 0.3, grab: (a) => 1.5 * Number(a[0] ?? 1), pocket: () => 1.9, till: () => 2.1, doorBell: () => 1.5, collapse: () => 1.3, carHorn: (a) => 1.2 * Number(a[0] ?? 1),
  impact: (a) => Math.min(1, Number(a[1] ?? 8) / 12) * Number(a[2] ?? 1), thing: (a) => Math.min(1, Number(a[1] ?? 8) / 10),
  scrape: (a) => Math.max(0.3, Math.min(1, Number(a[1] ?? 6) / 8)), land: (a) => Math.min(1, 0.4 + Number(a[0] ?? 3) / 10),
  throw: (a) => 0.5 + Number(a[0] ?? 0.5) * 0.5, npcVoice: (a) => Number(a[1] ?? 1), riff: (a) => Number(a[1] ?? 1),
};
/** the clip for a call, most exact name first; null = none loaded (the code-made sound plays) */
function clipFor(name: string, a: unknown[]): Clip | null {
  if (!bank.size) return null;
  const words = a.filter((x) => typeof x === "string").map((x) => String(x).toLowerCase()), n = name.toLowerCase();
  // (a plain name stands in for every variant only where the variants are the same kind of noise: feet and scrapes.
  //  An impact with no clip for its material keeps its code-made sound: a rubber squeak must not become a thud.)
  const plain = words.length === 0 || name === "step" || name === "scrape";
  const tries = [words.length ? `${n}.${words.join(".")}` : "", words.length > 1 ? `${n}.${words[words.length - 1]}` : "", words.length > 1 ? `${n}.${words[0]}` : "", plain ? n : ""];
  for (const k of tries) { const c = k ? bank.get(k) : undefined; if (c && c.bufs.length) return c; }
  return null;
}
function playClip(c: Clip, gain: number, rate = 1): void {
  if (!ctx) return;
  const t0 = ctx.currentTime;
  if (c.at === undefined || t0 - c.at > CLIP.window) { c.at = t0; c.n = 0; }
  if ((c.n = (c.n ?? 0) + 1) > CLIP.burst) { dropped++; return; }
  if (!room()) return;
  let i = Math.floor(Math.random() * c.bufs.length);
  if (c.bufs.length > 1 && i === c.last) i = (i + 1) % c.bufs.length; // (never the same take twice running)
  c.last = i;
  const src = ctx.createBufferSource(), g = ctx.createGain(), t = now(), buf = c.bufs[i];
  src.buffer = buf; src.playbackRate.value = rate * (c.own ? 0.975 + Math.random() * 0.05 : 0.96 + Math.random() * 0.08);
  g.gain.value = Math.max(0, gain) * CLIP.level * scope.gain;
  track(src, g, t + buf.duration / src.playbackRate.value + 0.05);
  src.connect(g).connect(out());
  src.start(t);
}
/** (RB44, Blake: "Blake strongly dislikes cheap, artificial, computer-generated background noises... random oscillator noises, synthetic wind, artificial bird noises") the street's own noises are recordings or they are nothing. The day a file with one of these names turns up in src/sfx or the city pack, it plays */
export const HUSHED = new Set(["birds", "breeze", "gust", "drip", "tyreRoll", "brakeHiss", "shopRadio", "coo", "yap"]);
// every sound in `sfx` first looks for a recorded clip
for (const name of Object.keys(sfx)) {
  const made = (sfx as unknown as Record<string, (...a: unknown[]) => unknown>)[name];
  (sfx as unknown as Record<string, (...a: unknown[]) => unknown>)[name] = (...a: unknown[]) => {
    const c = useFiles ? clipFor(name, a) : null;
    if (!c) return HUSHED.has(name) ? undefined : made(...a);
    const g = CLIP_GAIN[name]?.(a) ?? (typeof a[0] === "number" && a.length === 1 ? Math.min(1.5, a[0] as number) : 1);
    if (g > .04) {
      const play=()=>playClip(c,g,name==="chug" ? Number(a[1] ?? 1) : 1);
      if (["npcVoice","scream","winded","koVoice","pant"].includes(name)) onLane("voice",play);
      else play();
    }
    return name === "thing" ? true : undefined;
  };
}
/** A7.1, for the sound test page: is this call played from a recording? how many clips are in the build and loaded? */
export function fromFile(name: string, a: unknown[] = []): boolean { return !!clipFor(name, a); }
export function fileState(): { keys: string[]; files: number; loaded: number; failed: number; on: boolean } { return { keys: [...bank.keys()].sort(), files: Object.keys(FILES).length, loaded: filesLoaded, failed: filesFailed, on: useFiles }; }
/** tests: put a clip in the bank as if its file had been in the build (`seconds` of a `hz` tone) */
export function addTestClip(key: string, hz = 440, seconds = 0.2): void {
  if (!ctx) return;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.sin((i / ctx.sampleRate) * hz * Math.PI * 2) * 0.3 * Math.min(1, (d.length - i) / 400);
  let c = bank.get(key); if (!c) bank.set(key, (c = { urls: [], bufs: [], last: -1 }));
  c.bufs.push(buf);
}
/** play the recordings (true) or the code-made sounds (false): for comparing the two */
export function useRecorded(on: boolean): void { useFiles = on; }

/** Rising "wind-up" tone while charging a throw. Returns a function that stops it. */
export function chargeTone(): () => void {
  if (!ctx || !room()) return () => {};
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const slot = track(o, g); // (held until the tone is stopped: the browser's `ended` frees it)
  o.type = "triangle";
  o.frequency.setValueAtTime(220, t);
  o.frequency.linearRampToValueAtTime(660, t + 0.8);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.05, t + 0.05);
  o.connect(g).connect(out());
  o.start(t);
  let done = false;
  return () => {
    if (!ctx || done || !live.has(slot)) return; // (stopped twice, or already pushed out: nothing to do)
    done = true;
    const n = ctx.currentTime;
    g.gain.cancelScheduledValues(n);
    g.gain.setValueAtTime(g.gain.value, n);
    g.gain.exponentialRampToValueAtTime(0.0001, n + 0.05);
    o.stop(n + 0.08);
    slot.end = n + 0.08;
  };
}

/** filtered noise whose pitch sweeps from f0 to f1 */
function sweepNoise(dur: number, vol: number, f0: number, f1: number) {
  if (!ctx || !room()) return;
  const t = now();
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer();
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  track(src, g, t + dur + 0.05);
  env(g, t, 0.02, vol, dur);
  src.connect(f).connect(g).connect(out());
  src.start(t, Math.random() * 0.4);
  src.stop(t + dur + 0.05);
}

/**
 * Gibberish voice: a few short vowel-ish syllables (sawtooth through two formant filters).
 * Each player gets a different voicePitch so everyone sounds distinct.
 */
function voice(syllables: number[], pitch: number, vol: number, delay = 0) {
  if (!ctx) return;
  let t = now() + delay;
  for (const syl of syllables) {
    const dur = 0.09 + Math.random() * 0.05;
    if (!room()) { t += dur * 0.9; continue; }
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    const f0 = 190 * pitch * syl;
    o.frequency.setValueAtTime(f0 * 1.15, t);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.9, t + dur);
    const f1 = ctx.createBiquadFilter(); f1.type = "bandpass"; f1.frequency.value = 700 + Math.random() * 300; f1.Q.value = 5;
    const f2 = ctx.createBiquadFilter(); f2.type = "bandpass"; f2.frequency.value = 1300 + Math.random() * 600; f2.Q.value = 6;
    const g = ctx.createGain();
    track(o, g, t + dur + 0.05);
    env(g, t, 0.01, vol, dur);
    o.connect(f1).connect(g);
    o.connect(f2).connect(g);
    g.connect(out("voice"));
    o.start(t);
    o.stop(t + dur + 0.05);
    t += dur * 0.9;
  }
}

// ---------------------------------------------------------------------------
// Title music: the old game's generated funky loop.

let musicTimer: number | null = null;
let musicStep = 0;
let nextNoteTime = 0;

const BPM = 104;
const STEP = 60 / BPM / 4; // 16th notes
// bass pattern (semitones from A1, null = rest), 32 steps
const BASS = [0, null, 0, 12, null, 0, null, 10, 7, null, 7, null, 5, null, 3, null,
  0, null, 0, 12, null, 0, null, 10, 12, null, 10, null, 7, 5, 3, null];
const CHORDS = [[12, 15, 19], [12, 15, 19], [10, 14, 17], [8, 12, 15]];

function note(semi: number, base: number) {
  return base * Math.pow(2, semi / 12);
}

function scheduleMusicStep(step: number, t: number) {
  if (!ctx) return;
  const s = step % 32;
  const bar = Math.floor(step / 32) % 4;
  const b = BASS[s];
  if (b !== null) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    o.type = "sawtooth";
    o.frequency.value = note(b + (bar === 2 ? -2 : bar === 3 ? -4 : 0), 55);
    f.type = "lowpass";
    f.frequency.setValueAtTime(900, t);
    f.frequency.exponentialRampToValueAtTime(200, t + STEP * 1.6);
    env(g, t, 0.005, 0.22, STEP * 1.6);
    o.connect(f).connect(g).connect(musicBus);
    o.start(t);
    o.stop(t + STEP * 2);
  }
  // off-beat "chk" chord stabs
  if (s % 8 === 4) {
    for (const c of CHORDS[bar]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "square";
      o.frequency.value = note(c, 220);
      env(g, t, 0.004, 0.035, STEP * 0.9);
      o.connect(g).connect(musicBus);
      o.start(t);
      o.stop(t + STEP);
    }
  }
  // drums: kick, snare, hats
  if (s % 8 === 0 || s === 22) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    env(g, t, 0.002, 0.5, 0.14);
    o.connect(g).connect(musicBus);
    o.start(t);
    o.stop(t + 0.2);
  }
  if (s % 8 === 4 && noiseBuf) {
    playNoiseAt(t, 0.12, 0.18, 1800);
  }
  if (s % 2 === 0) playNoiseAt(t, 0.025, s % 4 === 2 ? 0.07 : 0.035, 8000);
}

function playNoiseAt(t: number, dur: number, vol: number, freq: number) {
  if (!ctx || !noiseBuf) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = freq > 5000 ? "highpass" : "bandpass";
  f.frequency.value = freq;
  const g = ctx.createGain();
  env(g, t, 0.002, vol, dur);
  src.connect(f).connect(g).connect(musicBus);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

let wantMusic = false, stopTimer = 0;
/** Start the title tune, fading in. Asking twice never starts a second copy; asking before the first click waits
 *  for it, and a `stopMusic` in between cancels the wait. */
export function startTitleMusic(fade = 0.8): void {
  wantMusic = true;
  whenAudioUnlocked(() => {
    if (!ctx || !wantMusic) return;
    clearTimeout(stopTimer); stopTimer = 0;
    const t = ctx.currentTime;
    musicGate.gain.cancelScheduledValues(t); musicGate.gain.setValueAtTime(musicGate.gain.value, t); musicGate.gain.linearRampToValueAtTime(1, t + fade);
    if (musicTimer !== null) return;
    noiseBuffer();
    musicStep = 0;
    nextNoteTime = ctx.currentTime + 0.1;
    musicTimer = window.setInterval(() => {
      if (!ctx) return;
      while (nextNoteTime < ctx.currentTime + 0.2) {
        scheduleMusicStep(musicStep++, nextNoteTime);
        nextNoteTime += STEP;
      }
    }, 50);
  });
}

/** Fade the tune out over `fade` seconds, then stop scheduling it. */
export function stopMusic(fade = 0.5): void {
  wantMusic = false;
  if (musicTimer === null || !ctx) return;
  const t = ctx.currentTime;
  musicGate.gain.cancelScheduledValues(t); musicGate.gain.setValueAtTime(musicGate.gain.value, t); musicGate.gain.linearRampToValueAtTime(0, t + fade);
  clearTimeout(stopTimer);
  stopTimer = window.setTimeout(() => { stopTimer = 0; if (!wantMusic && musicTimer !== null) { clearInterval(musicTimer); musicTimer = null; } }, fade * 1000 + 60);
}
/** is the tune being scheduled, and how many times (it must never be more than once) */
export function musicState(): { on: boolean; wanted: boolean; step: number; ctx: string; gate: number; t: number } { return { on: musicTimer !== null, wanted: wantMusic, step: musicStep, ctx: ctx?.state ?? "none", gate: ctx ? musicGate.gain.value : 0, t: ctx?.currentTime ?? 0 }; }

// ---------------------------------------------------------------------------
// (RB43.2) LONG RECORDINGS: the match's music and the city's own noise (score.ts, pack.ts). The same context, the same lanes, the same count of sources.

/** unpack it, at this many samples a second if it needn't be as fine as the speakers (a street at half the rate is half the memory and sounds the same) */
export function unpack(bytes: ArrayBuffer, rate = 0): Promise<AudioBuffer> { if (!ctx) return Promise.reject(new Error("no audio yet")); return rate && rate < ctx.sampleRate && typeof OfflineAudioContext !== "undefined" ? new OfflineAudioContext(2, 1, rate).decodeAudioData(bytes) : ctx.decodeAudioData(bytes); }
export interface Loop { /** how loud, over this long */ set(gain: number, secs: number): void; /** seconds into it */ pos(): number; stop(secs: number): void; gain(): number }
/** play a recording round and round from `from` seconds in. `len` = its true length: what the packing adds at the end is never played */
export function playLoop(buf: AudioBuffer, to: "score" | "city", from: number, len: number, gain: number, secs: number): Loop | null {
  if (!ctx) return null; const c = ctx, src = c.createBufferSource(), g = c.createGain(), t = c.currentTime + 0.01, end = Math.min(len, buf.duration), slot: Slot = { src, g, score: 9, end: Infinity }; let want = gain, off = false;
  src.buffer = buf; src.loop = true; src.loopStart = 0; src.loopEnd = end; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + Math.max(0.01, secs)); src.connect(g).connect(to === "score" ? scoreRoom : lanes.city); src.start(t, from % end); live.add(slot); src.onended = () => { live.delete(slot); src.disconnect(); g.disconnect(); };
  return { set: (v, secs) => { if (off || Math.abs(v - want) < 0.004) return; want = v; const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(v, n + Math.max(0.01, secs)); }, pos: () => (from + Math.max(0, c.currentTime - t)) % end, gain: () => (off ? 0 : want),
    stop: (secs) => { if (off) return; off = true; const n = c.currentTime, z = n + Math.max(0.02, secs); g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, z); try { src.stop(z + 0.02); } catch { /* it has stopped */ } slot.end = z + 0.02; } };
}
/** play one once; gives back the way to fade it out (it carries its own coming and going, so it is never given a place as well) */
export function playOnce(buf: AudioBuffer, gain: number, to: "effects" | "city", pan = 0): ((secs: number) => void) | null {
  if (!ctx) return null; let stop: ((secs: number) => void) | null = null;
  sfxPlaced(pan, 1, () => { if (!room()) return; const c = ctx!, src = c.createBufferSource(), g = c.createGain(), t = c.currentTime; src.buffer = buf; g.gain.value = gain; const slot = track(src, g, t + buf.duration + 0.05); src.connect(g).connect(out(to)); src.start(t); stop = (secs) => { if (!live.has(slot)) return; const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, n + secs); try { src.stop(n + secs + 0.02); } catch { /* over */ } slot.end = n + secs + 0.02; }; }, to === "city" ? "ambient" : "normal");
  return stop;
}
/** (RB43.6) one piece of music, once through (dj.ts). `curve`: [s, dB] from its start, straight lines between; it can make room (`duck`), or go. It has the music fader and the mute, and nothing else between it and them */
export interface Piece { duck(db: number, secs: number): void; stop(secs: number): void; done(): boolean; /** (RB43.7) where it is from where you stand: how much fainter (dB), and how far to one side (-1 to 1) */ place(db: number, pan: number): void }
export function piece(buf: AudioBuffer, delay: number, curve: readonly (readonly [number, number])[], len: number, placed = false): Piece | null {
  if (!ctx || ctx.state !== "running") return null; const c = ctx, src = c.createBufferSource(), g = c.createGain(), room = c.createGain(), far = placed ? c.createGain() : null, pan = placed ? c.createStereoPanner() : null, t = c.currentTime + 0.01 + delay, end = t + Math.min(len, buf.duration), v = (db: number) => (db <= -60 ? 0 : 10 ** (db / 20)), slot: Slot = { src, g, score: 9, end }; let over = false;
  src.buffer = buf; g.gain.setValueAtTime(v(curve[0][1]), t); for (const [s, db] of curve.slice(1)) g.gain.linearRampToValueAtTime(v(db), t + s); src.connect(g).connect(room); if (far && pan) room.connect(far).connect(pan).connect(lanes.score); else room.connect(lanes.score); src.start(t, 0, Math.min(len, buf.duration)); live.add(slot); src.onended = () => { over = true; live.delete(slot); src.disconnect(); g.disconnect(); room.disconnect(); far?.disconnect(); pan?.disconnect(); src.buffer = null; };
  return { duck: (db, secs) => { const n = c.currentTime; room.gain.cancelScheduledValues(n); room.gain.setTargetAtTime(v(db), n, secs / 3); }, stop: (secs) => { if (over) return; const n = c.currentTime; room.gain.cancelScheduledValues(n); room.gain.setTargetAtTime(0, n, secs / 4); try { src.stop(n + secs); } catch { /* it had stopped */ } }, done: () => over, place: (db, p) => { const n = c.currentTime; far?.gain.setTargetAtTime(v(db), n, 0.15); pan?.pan.setTargetAtTime(p, n, 0.15); } };
}
export const audioOn = (): boolean => unlocked && !!ctx && ctx.state === "running" && !settings.muted;
/** (RB43.7) ... and music would be heard: turned right down, it is not even sent for */ export const musicOn = (): boolean => audioOn() && settings.masterVolume > 0 && settings.musicVolume > 0;

// ---------------------------------------------------------------------------
// (RB43.8) TAKES: Blake's slides, drags and voices. Three of each, fetched the first time something like it might be wanted, one file at a time, and the ones nobody has used for longest are let go again. Each is measured as it arrives: where the noise really starts (they have up to a tenth of a second of nothing in front), where its body ends, and how loud it is, because three takes of one thing are as much as 8 dB apart.
let HAND: Record<string, string> = {}; try { HAND = import.meta.glob("../../assets/audio/rb43-8/{slide_concrete,slide_tile,slide_grass,slide_wet_grass,slide_gravel,slide_wood,slide_carpet,slide_dirt,slide_metal,slide_leaves,drag_light_plastic,drag_fabric,drag_wood_crate,drag_heavy_tv,drag_steel_safe,police_whistle,police_radio,cop_alert,cop_run,cop_lost,keeper_alert,keeper_gasp,keeper_effort}_*.mp3", { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build */ }
/** (RB44) ... and the ones the city needs now and then: engines, sirens, cars going by, rain on canvas, thunder. Same shelf: fetched when wanted, let go when they haven't been for a while. One take each, and the two that go by you keep both their sides */
let NOW: Record<string, string> = {}; try { NOW = import.meta.glob(["../../assets/audio/rb44/{engine_idle,siren_yelp,car_driveby,siren_driveby,escape_button}.mp3", "../../assets/audio/city/{rain_on_canvas_awning,distant_thunder,car_tyres_puddle_pass_by}.mp3", "./sfx/{siren,chug}.ogg"], { query: "?url", import: "default", eager: true }) as Record<string, string>; } catch { /* not in a build */ } const SIDES = new Set(["car_driveby", "siren_driveby", "escape_button"]);
export interface Take { buf: AudioBuffer; /** the body of it (s) */ from: number; to: number; /** what makes it as loud as the rest */ trim: number }
interface Shelf { urls: string[]; got: (Take | null)[]; /** 0 not asked for, 1 coming, 2 here, 3 it won't come */ state: number; last: number; used: number }
const shelf = new Map<string, Shelf>(); for (const [path, url] of Object.entries(HAND).sort()) { const m = /([a-z_]+)_(\d+)\.mp3$/.exec(path); if (!m) continue; let c = shelf.get(m[1]); if (!c) shelf.set(m[1], (c = { urls: [], got: [], state: 0, last: -1, used: 0 })); c.urls[Number(m[2]) - 1] = url; }
for (const [path, url] of Object.entries(NOW)) shelf.set(path.slice(path.lastIndexOf("/") + 1).replace(/\.[a-z0-9]+$/, ""), { urls: [url], got: [], state: 0, last: -1, used: 0 });
export const TAKES = { /** as loud as they are all made, on average, over their bodies */ level: 0.1, /** never turned up or down by more than this */ most: 2.6, /** kept unpacked, in all (bytes) */ keep: 9 * 1048576 };
/** where the noise is in this, and how loud: in hundredths of a second */
export function measure(d: Float32Array, rate: number): { from: number; to: number; trim: number } {
  const w = Math.max(1, Math.round(rate / 100)), n = Math.floor(d.length / w), e = new Float32Array(n); let top = 0; for (let i = 0; i < n; i++) { let q = 0; for (let k = i * w; k < (i + 1) * w; k++) q += d[k] * d[k]; e[i] = Math.sqrt(q / w); if (e[i] > top) top = e[i]; } if (!top) return { from: 0, to: d.length / rate, trim: 1 };
  let a = 0; while (a < n - 1 && e[a] < top * 0.06) a++; const soft = (i: number) => { let q = 0, c = 0; for (let k = Math.max(0, i - 3); k <= Math.min(n - 1, i + 3); k++) { q += e[k] * e[k]; c++; } return Math.sqrt(q / c); }; let high = 0; for (let i = a; i < n; i++) high = Math.max(high, soft(i)); let z = n - 1; while (z > a + 5 && soft(z) < high * 0.22) z--;
  let q = 0; for (let i = a; i <= z; i++) q += e[i] * e[i]; return { from: Math.max(0, a / 100 - 0.005), to: (z + 1) / 100, trim: Math.max(1 / TAKES.most, Math.min(TAKES.most, TAKES.level / Math.sqrt(q / (z - a + 1)))) };
}
const waiting: string[] = []; let fetching = false; const sizeOf = (c: Shelf) => c.got.reduce((n, k) => n + (k ? k.buf.length * k.buf.numberOfChannels * 4 : 0), 0);
function next(): void {
  if (fetching || !ctx || ctx.state !== "running") return; const cue = waiting.shift(); if (!cue) return; const c = shelf.get(cue)!; fetching = true;
  void (async () => { for (let i = 0; i < c.urls.length; i++) { try { const r = await fetch(c.urls[i]); if (!r.ok) throw 0; const raw = await ctx!.decodeAudioData(await r.arrayBuffer()), b = SIDES.has(cue) ? raw : mono(raw); c.got[i] = { buf: b, ...measure(b.getChannelData(0), b.sampleRate) }; filesLoaded++; } catch { c.got[i] = null; filesFailed++; } }
    c.state = c.got.some(Boolean) ? 2 : 3; c.used = ctx!.currentTime; let all = [...shelf.values()].reduce((n, k) => n + sizeOf(k), 0); for (const k of [...shelf.values()].filter((k) => k !== c && k.state === 2).sort((x, y) => x.used - y.used)) { if (all <= TAKES.keep) break; all -= sizeOf(k); k.got = []; k.state = 0; } fetching = false; next(); })();
}
/** somebody might want this soon. It costs nothing to ask again */
export function want(cue: string): void { const c = shelf.get(cue); if (!c || !useFiles) return; if (!c.state) { c.state = 1; waiting.push(cue); } next(); /* (asked for before the sound was on: now it may go) */ }
/** there is one to hand. (If not, it is sent for) */
export function ready(cue: string): boolean { const c = shelf.get(cue); if (!c || !useFiles) return false; if (c.state === 2) return true; want(cue); return false; }
/** one of the three: never the same twice running; or the one asked for (1 to 3: somebody's own voice) */
export function take(cue: string, which = 0): Take | null { const c = shelf.get(cue); if (!c || c.state !== 2 || !ctx) return null; c.used = ctx.currentTime; if (which) return c.got[which - 1] ?? c.got.find(Boolean) ?? null; const l = c.got.map((k, i) => i).filter((i) => c.got[i] && (i !== c.last || c.got.filter(Boolean).length === 1)); const i = l[Math.floor(Math.random() * l.length)]; c.last = i; return c.got[i]; }
export const takesState = () => ({ kept: [...shelf].filter(([, c]) => c.state === 2).map(([k]) => k), failed: [...shelf].filter(([, c]) => c.state === 3).map(([k]) => k), bytes: [...shelf.values()].reduce((n, c) => n + sizeOf(c), 0), files: [...shelf.values()].reduce((n, c) => n + c.urls.length, 0), waiting: waiting.length });
/** a take being played that can still be turned up and down, moved about, and told to stop. It starts where the scope it is made in says (`hear`), and takes one place among the voices */
/** on the people's fader (shopkeepers, police, pedestrians) */ export const onVoice = (fn: () => void): void => onLane("voice", fn);
export interface Held { /** how loud (0 to 1, on top of its own level), and where: as `loudAt` and `sideOf` say */ set(loud: number, gain: number, pan: number): void; stop(secs: number): void; /** of its body, still to come (s) */ left(): number; done(): boolean }
export function held(k: Take, o: { /** how far into its body to start (0 to 1) */ into?: number; fade?: number; db: number; loud?: number; rate?: number; soft?: boolean }): Held | null {
  if (!ctx || ctx.state !== "running" || !room()) return null; const c = ctx, src = c.createBufferSource(), g = c.createGain(), far = c.createGain(), pan = c.createStereoPanner(), dull = o.soft || occluded || behind ? c.createBiquadFilter() : null, t = c.currentTime + 0.005, rate = o.rate ?? 0.98 + Math.random() * 0.04, at = k.from + (k.to - k.from) * (o.into ?? 0), level = 10 ** (o.db / 20) * k.trim, fade = o.fade ?? 0.01, end = t + (k.buf.duration - at) / rate; let over = false, was = -1, side = -9, body = t + (k.to - at) / rate;
  src.buffer = k.buf; src.playbackRate.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + fade); far.gain.value = was = (o.loud ?? 1) * scope.gain; pan.pan.value = side = scope.pan * 0.84; src.connect(g).connect(far); if (dull) { dull.type = "lowpass"; dull.frequency.value = occluded ? 950 : o.soft ? 1400 : 3500; dull.Q.value = 0.4; far.connect(dull).connect(pan); } else far.connect(pan); pan.connect(lanes[lane]); src.start(t, at); track(src, g, end);
  src.addEventListener("ended", () => { over = true; src.disconnect(); g.disconnect(); far.disconnect(); dull?.disconnect(); pan.disconnect(); src.buffer = null; });
  return { set: (loud, gain, p) => { const v = loud * gain, q = p * 0.84; if (over) return; if (Math.abs(v - was) > 0.015) { was = v; far.gain.setTargetAtTime(v, c.currentTime, 0.03); } if (Math.abs(q - side) > 0.03) { side = q; pan.pan.setTargetAtTime(q, c.currentTime, 0.04); } },
    stop: (secs) => { if (over) return; const n = c.currentTime; body = Math.min(body, n); g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, n + secs); try { src.stop(n + secs + 0.01); } catch { /* it had stopped */ } }, left: () => (over ? 0 : Math.max(0, body - c.currentTime)), done: () => over };
}

/** (RB44) A THING THAT RUNS: an engine, a siren. A recording of one goes on and on for as long as it is told where it is (`set`, several times a second), and stops by itself a second after nobody has. It is laid down a piece at a time, each
 *  overlapping the last, so it can change its note as it speeds up, and there is no seam where the recording comes round */
export interface Runner { /** how loud (0 to 1), how far to the side, how fast it turns over, and how much of its top end gets here (Hz) */ set(loud: number, pan: number, rate: number, tone: number): void; stop(secs?: number): void; readonly on: boolean }
export const RUNS = { piece: 0.9, ahead: 0.35 };
export function runner(cue: string, db: number, to: Lane = "city", cross = 0.18): Runner {
  let bus: { g: GainNode; f: BiquadFilterNode; p: StereoPannerNode } | null = null, end = 0, at = 0, slots: Slot[] = []; const v = 10 ** (db / 20);
  const off = (secs = 0.25) => { if (!bus || !ctx) return; const b = bus, n = ctx.currentTime; bus = null; b.g.gain.cancelScheduledValues(n); b.g.gain.setTargetAtTime(0, n, secs / 4); for (const q of slots) { try { q.src.stop(n + secs); } catch { /* it had stopped */ } } slots = []; setTimeout(() => { b.g.disconnect(); b.f.disconnect(); b.p.disconnect(); }, secs * 1000 + 120); };
  return { get on() { return !!bus && !!ctx && end > ctx.currentTime; }, stop: off,
    set(loud, pan, rate, tone) {
      if (!ctx || ctx.state !== "running" || loud <= 0.008) { off(); return; } if (!ready(cue)) return; const k = shelf.get(cue)!.got[0]; if (!k) return; shelf.get(cue)!.used = ctx.currentTime; const n = ctx.currentTime;
      if (!bus) { const g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner(); g.gain.value = 0; f.type = "lowpass"; f.frequency.value = tone; f.Q.value = 0.3; p.pan.value = pan * 0.84; f.connect(g).connect(p).connect(lanes[to]); bus = { g, f, p }; end = 0; }
      bus.g.gain.setTargetAtTime(loud * v, n, 0.09); bus.p.pan.setTargetAtTime(pan * 0.84, n, 0.08); bus.f.frequency.setTargetAtTime(tone, n, 0.1); slots = slots.filter((q) => q.end > n);
      if (end - n > RUNS.ahead) return; const from = k.from, last = k.to, len = Math.min(RUNS.piece, (last - from) / rate - 0.02), X = Math.min(cross, len / 3), t = end > n ? end - X : n + 0.01; if (at < from || at + len * rate > last) at = from; const b = bus;
      sfxPlaced(0, 1, () => { if (!room()) return; const src = ctx!.createBufferSource(), e = ctx!.createGain(); src.buffer = k.buf; src.playbackRate.value = rate; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + X); e.gain.setValueAtTime(1, t + len - X); e.gain.linearRampToValueAtTime(0, t + len); src.connect(e).connect(b.f); src.start(t, at); src.stop(t + len + 0.01); slots.push(track(src, e, t + len + 0.02)); src.addEventListener("ended", () => { src.disconnect(); e.disconnect(); }); end = t + len; at += (len - X) * rate; }, to === "city" ? "ambient" : "threat");
    } };
}

// ---------------------------------------------------------------------------
// (RB44) MOUTHS. Every grunt, gasp, "hup" and puff was two notes of a buzzer. Blake: no "generic robotic voices". His pack has nine wordless noises by three performers: these are they, at each bandit's and pedestrian's own pitch. (Silence while one is still coming: never the buzzer.)
const MOUTH: Record<string, (a: unknown[]) => [cue: string, db: number, pitch: number, /** not again this soon (s) */ rest: number]> = {
  getUp: (a) => ["keeper_effort", -18, 0.12 + Number(a[0] ?? 1), 0.8], mantle: (a) => ["keeper_effort", -19, 0.18 + Number(a[0] ?? 1), 0.8], koVoice: () => ["keeper_gasp", -13, 1.02 + Math.random() * 0.2, 0.3], winded: (a) => ["cop_run", -16, 0.12 + Number(a[0] ?? 1), 2.5], pant: () => ["cop_run", -21, 1.14, 2.2], strain: () => ["keeper_effort", -24, 1.1, 4.5],
  npcVoice: (a) => [a[2] ? "keeper_alert" : "keeper_gasp", -14 + 20 * Math.log10(Math.max(0.05, Number(a[1] ?? 1))), Number(a[0] ?? 1), 0.12], scream: (a) => ["keeper_gasp", -11 + 20 * Math.log10(Math.max(0.05, Number(a[0] ?? 1))), 1.18 * Number(a[1] ?? 1), 0.12],
};
const mouthAt = new Map<string, number>(); for (const [name, of] of Object.entries(MOUTH)) { const made = (sfx as unknown as Record<string, (...a: unknown[]) => unknown>)[name]; (sfx as unknown as Record<string, (...a: unknown[]) => unknown>)[name] = (...a: unknown[]) => {
  const [cue, db, pitch, rest] = of(a), c = shelf.get(cue); if (!ctx || !useFiles || !c || c.state === 3) return made(...a); const t = ctx.currentTime; if (t < (mouthAt.get(name) ?? -1)) return; if (!ready(cue)) return; const k = take(cue); if (!k) return; mouthAt.set(name, t + rest); onLane("voice", () => held(k, { db, rate: Math.max(0.84, Math.min(1.22, pitch)) })); }; }

// ---------------------------------------------------------------------------
// A6: every sound, for the SOUND TEST page (`?sounds`). A sound not named in ARGS is played with no arguments.

const ARGS: Record<string, unknown[][]> = {
  lootChime:[[0],[1],[2],[3],[4]], birds:[[false],[true]], depositTick:[[3],[2],[1]], finalBeat:[[0],[81]],
  step: [["walk", "concrete"], ["sprint", "concrete"], ["sneak", "concrete"], ["walk", "asphalt"], ["walk", "grass"], ["walk", "dirt"], ["walk", "gravel"], ["walk", "timber"], ["walk", "tiles"], ["walk", "metal"], ["walk", "carpet"], ["walk", "cardboard"]], land: [[4]], throw: [[0.3], [1]],
  scrape: [["concrete"], ["timber"], ["tiles"], ["grass"], ["gravel"], ["metal"], ["carpet"]],
  thing: [["acoustic_guitar", 9], ["crt_tv", 9], ["rubber_duck", 9], ["toolbox", 9], ["golden_toilet", 9], ["washer_drum", 9]],
  impact: [["wood", 9], ["metal", 9], ["rubber", 9], ["plastic", 9], ["glass", 9], ["cardboard", 9], ["heavy", 9], ["luxury", 9], ["trash", 9]],
  npcVoice: [[1, 1, false], [0.7, 1, true], [1.6, 1, true]], pintResult: [["perfect"]], dartSting: [["BULLSEYE"]],
  smash: [["glass"]], alarm: [["shop"]], riff: [["guitar"], ["piano"], ["keys"], ["drums"], ["harp"], ["marimba"], ["bell"], ["crash"], ["whine"], ["blast"], ["pa"], ["saw"]],
};
export function soundList(): { name: string; label: string; args: unknown[]; play: () => void }[] {
  const list: { name: string; label: string; args: unknown[]; play: () => void }[] = [];
  for (const name of Object.keys(sfx).sort()) {
    for (const a of ARGS[name] ?? [[]]) list.push({ name, label: a.length ? `${name} (${a.join(", ")})` : name, args: a, play: () => (sfx as unknown as Record<string, (...a: unknown[]) => void>)[name](...a) });
  }
  return list;
}
