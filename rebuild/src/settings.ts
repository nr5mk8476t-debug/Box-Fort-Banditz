// Player settings, remembered in this browser only (localStorage). The old game's, less its Babylon graphics switches.
// Every read/write is wrapped: some browsers block storage, and the game must still work.
// The first time, they start from what you had set in the old game (its sound, mouse and view settings).

import { bridgeVolume } from "./mix.js";
export interface Settings {
  masterVolume: number; // 0..1
  musicVolume: number; // 0..1
  ambienceVolume: number;
  voiceVolume: number;
  sfxVolume: number; // 0..1
  muted: boolean;
  mouseSensitivity: number; // 0.2..3 (0.5 = default)
  invertY: boolean;
  fov: number; // horizontal degrees, as in the old game
  reducedMotion: boolean;
  /** (RB31.3) your own arms don't swing and the folder doesn't unfold: it is simply there. Apart from `reducedMotion`, which is about the CAMERA and is on unless you turn it off */
  stillHands: boolean;
  screenShake: number; // 0..1
  graphics: number; /** (RB42) how much rain is drawn: 0 none, 1 a little, 2 usual, 3 all of it. It is only the picture: it rains the same for everybody */ rain: number;
  /** (RB26.1) the new lighting: sun, shadows, sky, lamps (off = the flat look as it was) */
  sunlight: boolean;
  showFps: boolean;
  night: boolean;
  /** the pratfall cam: the camera pops out to watch you fall over (Blake, RB0: on, with a toggle) */
  pratfall: boolean;
  playerName: string;
  /** (RB30) how big the interface is drawn (1 = normal), and how much the guide says (2 all of it, 1 the words only, 0 nothing) */
  uiScale: number; guide: number;
  /** (RB34) who is about when you play on your own: 0 nobody but the dummy, 1 easy rivals, 2 usual, 3 sharp */
  rivals: number;
  /** (RB43) the weather when YOU make the room (sim/wet.ts WEATHER_CHOICES): everybody in it gets the same. -1 = it changes by itself */
  weather: number; /** how loud the rain is */ weatherVolume: number;
  /** (RB43.1) BUCK BOXLEY: how much he says (0 off, 1 the clock and the winner, 2 reduced, 3 often, 4 LIVE: about every fifteen seconds), how loud, and whether his words are written out */
  /** (RB43.3) Buck's one-minute tutorial before the first match in a room */ tutorial: boolean; tnnMode: number; tnnVolume: number; tnnSubtitles: boolean; /** (RB43.2) TNN's jingle in front of every report */ tnnJingle: boolean;
}

/** nobody has played here before */ let fresh = false;
const KEY = "bfb.rb.settings.v1", OLD_KEY = "bfb.settings.v1";

function defaults(): Settings {
  return {
    masterVolume: 0.8, musicVolume: 0.5, sfxVolume: 0.8, ambienceVolume: .6, voiceVolume: .8, muted: false,
    mouseSensitivity: 0.5, invertY: false, fov: 110,
    // (RB43, Blake: both OFF for somebody new: "the full intended animation experience". Reduced motion was ON for everybody, and still hands copied Windows without saying so. What the computer asks for is SAID instead: `motionNote`)
    reducedMotion: false, stillHands: false, screenShake: 1,
    graphics: 2, rain: 2, sunlight: true, showFps: false, night: false, pratfall: true, playerName: "", uiScale: 1, guide: 2, rivals: 2, weather: -1, weatherVolume: 0.8, tnnMode: 4, tnnVolume: 0.9, tnnSubtitles: true, tnnJingle: true, tutorial: true,
  };
}

function load(): Settings {
  const out = defaults();
  try {
    let currentCamera = false;
    const take = (raw: string | null) => {
      if (!raw) return false;
      const parsed = JSON.parse(raw) as Partial<Settings> & { cameraRevision?: number };
      Object.assign(out, bridgeVolume(parsed));
      currentCamera = parsed.cameraRevision === 2;
      for (const k of Object.keys(out) as (keyof Settings)[]) if (typeof parsed[k] === typeof out[k]) (out as any)[k] = parsed[k];
      return true;
    };
    fresh = !localStorage.getItem(KEY) && !localStorage.getItem(OLD_KEY); if (fresh) localStorage.setItem("bfb.rb.tnnlive.v1", "1");
    if (!take(localStorage.getItem(KEY))) {
      take(localStorage.getItem(OLD_KEY));
      out.showFps = false;
      // (RB1-RB3 kept these three on their own)
      const name = localStorage.getItem("rb.name");
      if (name) out.playerName = name;
      if (localStorage.getItem("rb.night") === "1") out.night = true;
      if (localStorage.getItem("rb.pratfall") === "0") out.pratfall = false;
    }
    // Apply the new camera preset once, even to existing saves. Keep volume,
    // name and other preferences intact, and respect every subsequent edit.
    if (!currentCamera) {
      const { fov, mouseSensitivity } = defaults();
      Object.assign(out, { fov, mouseSensitivity });
      localStorage.setItem(KEY, JSON.stringify({ ...out, cameraRevision: 2 }));
    }
  } catch { /* storage blocked or garbled: the defaults */ }
  if (![0,1,2].includes(out.graphics)) out.graphics = 2;
  return out;
}

/** (RB43) something to say once, in words, about movement: a new player whose computer asks for less of it; or somebody whose saved settings have it turned down because that used to be how the game came. Nothing is ever changed for them */
export function motionNote(): string | null {
  try {
    if (localStorage.getItem("bfb.rb.motion.v1")) return null; const old = fresh ? false : settings.reducedMotion, asks = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    localStorage.setItem("bfb.rb.motion.v1", "1"); return old ? "Camera movement is turned down in your settings. It used to start that way. SETTINGS has it if you want it." : asks && !settings.reducedMotion ? "Your computer asks for less movement. REDUCED MOTION is in SETTINGS." : null;
  } catch { return null; }
}
/** (RB43.2) somebody who played before LIVE existed has the old setting saved, and there is no telling whether they chose it or it came with the game: so they are ASKED, once. Off and Essential were certainly chosen: left alone */
const LIVE_KEY = "bfb.rb.tnnlive.v1";
export function askLive(): boolean { try { return !fresh && !localStorage.getItem(LIVE_KEY) && (settings.tnnMode === 2 || settings.tnnMode === 3); } catch { return false; } }
export function answeredLive(): void { try { localStorage.setItem(LIVE_KEY, "1"); } catch { /* they'll be asked again */ } }
type Listener = (s: Settings) => void;
const listeners = new Set<Listener>();
export const settings: Settings = load();

export function updateSettings(patch: Partial<Settings>): void {
  Object.assign(settings, patch);
  try { localStorage.setItem(KEY, JSON.stringify({ ...settings, cameraRevision: 2 })); } catch { /* storage blocked: settings still apply for this visit */ }
  listeners.forEach((l) => l(settings));
}

export function onSettingsChange(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
