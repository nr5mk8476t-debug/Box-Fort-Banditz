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
}

const KEY = "bfb.rb.settings.v1", OLD_KEY = "bfb.settings.v1";

function defaults(): Settings {
  const prefersReduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  return {
    masterVolume: 0.8, musicVolume: 0.5, sfxVolume: 0.8, ambienceVolume: .6, voiceVolume: .8, muted: false,
    mouseSensitivity: 0.5, invertY: false, fov: 110,
    reducedMotion: true, stillHands: prefersReduced, screenShake: prefersReduced ? 0 : 1,
    graphics: 2, rain: 2, sunlight: true, showFps: false, night: false, pratfall: true, playerName: "", uiScale: 1, guide: 2, rivals: 2,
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
      const { fov, mouseSensitivity, reducedMotion } = defaults();
      Object.assign(out, { fov, mouseSensitivity, reducedMotion });
      localStorage.setItem(KEY, JSON.stringify({ ...out, cameraRevision: 2 }));
    }
  } catch { /* storage blocked or garbled: the defaults */ }
  if (![0,1,2].includes(out.graphics)) out.graphics = 2;
  return out;
}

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
