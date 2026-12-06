// Player settings, remembered in this browser only (localStorage). The old game's, less its Babylon graphics switches.
// Every read/write is wrapped: some browsers block storage, and the game must still work.
// The first time, they start from what you had set in the old game (its sound, mouse and view settings).

export interface Settings {
  masterVolume: number; // 0..1
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
  mouseSensitivity: number; // 0.2..3 (1 = default)
  invertY: boolean;
  fov: number; // horizontal degrees, as in the old game
  reducedMotion: boolean;
  screenShake: number; // 0..1
  showFps: boolean;
  night: boolean;
  /** the pratfall cam: the camera pops out to watch you fall over (Blake, RB0: on, with a toggle) */
  pratfall: boolean;
  playerName: string;
}

const KEY = "bfb.rb.settings.v1", OLD_KEY = "bfb.settings.v1";

function defaults(): Settings {
  const prefersReduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  return {
    masterVolume: 0.8, musicVolume: 0.5, sfxVolume: 0.8, muted: false,
    mouseSensitivity: 1, invertY: false, fov: 90,
    reducedMotion: prefersReduced, screenShake: prefersReduced ? 0 : 1,
    showFps: false, night: false, pratfall: true, playerName: "",
  };
}

function load(): Settings {
  const out = defaults();
  try {
    const take = (raw: string | null) => {
      if (!raw) return false;
      const parsed = JSON.parse(raw) as Partial<Settings>;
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
  } catch { /* storage blocked or garbled: the defaults */ }
  return out;
}

type Listener = (s: Settings) => void;
const listeners = new Set<Listener>();
export const settings: Settings = load();

export function updateSettings(patch: Partial<Settings>): void {
  Object.assign(settings, patch);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage blocked: settings still apply for this visit */ }
  listeners.forEach((l) => l(settings));
}

export function onSettingsChange(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
