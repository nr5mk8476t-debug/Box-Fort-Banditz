// RB26.2, THE SKY LAB (Blake: "a separate playtest in the play section where it could simulate from day to night a bit
// more quickly. Or like a slider, like I could slide where the sun is and I could see how everything looks"). A panel
// over an ordinary solo walk round the city. It only moves the LIGHT: the match's own clock isn't touched.
export interface SkyLab { hour: number; step(dt: number): void; wheel(dy: number): void; toggle(): void; show(on: boolean): void; free(on: boolean): void }
const NAMES: [number, string][] = [[0, "DUCK MOON"], [4.6, "NEARLY DAWN"], [5.6, "SUNRISE"], [8, "MORNING"], [11.5, "MIDDAY"], [14, "AFTERNOON"], [16.8, "GOLDEN HOUR"], [18.8, "SUNSET"], [19.8, "DUSK"], [20.8, "DUCK MOON"]];
const JUMPS: [string, number][] = [["Sunrise", 6.6], ["Midday", 12.5], ["Golden hour", 17.8], ["Sunset", 19], ["Duck moon", 23]];
/** seconds for a whole day and night at each speed (0 = held still) */
const SPEEDS: [string, number][] = [["Hold", 0], ["1 minute", 60], ["20 seconds", 20]];

export function createSkyLab(freeMouse: () => void): SkyLab {
  const el = document.createElement("div"); el.id = "skylab"; el.className = "hidden";
  el.innerHTML = `<div class="sl-top"><b id="sl-name"></b><span id="sl-time"></span></div>
    <input id="sl-hour" type="range" min="0" max="24" step="0.02" aria-label="Time of day" />
    <div class="sl-row" id="sl-jumps">${JUMPS.map(([n], i) => `<button data-i="${i}">${n}</button>`).join("")}</div>
    <div class="sl-row" id="sl-speeds"><span>A whole day takes</span>${SPEEDS.map(([n], i) => `<button data-i="${i}">${n}</button>`).join("")}</div>
    <p class="sl-help"><kbd>SCROLL</kbd> moves the sun &middot; <kbd>T</kbd> <span id="sl-t">frees the mouse for the slider</span> &middot; <kbd>Y</kbd> speed &middot; <kbd>F4</kbd> old look</p>`;
  document.body.append(el);
  const $ = <T extends HTMLElement>(id: string) => el.querySelector<T>("#" + id)!, slider = $<HTMLInputElement>("sl-hour");
  let speed = 1, held = false, last = "";
  const lab: SkyLab = {
    hour: 16,
    step(dt) { const s = SPEEDS[speed][1]; if (s && !held) lab.hour = (lab.hour + (24 / s) * Math.min(dt, 0.1)) % 24; draw(); },
    wheel(dy) { lab.hour = (lab.hour + Math.max(-1, Math.min(1, dy / 100)) * 0.3 + 24) % 24; setSpeed(0); },
    toggle() { setSpeed((speed + 1) % SPEEDS.length); },
    show(on) { el.classList.toggle("hidden", !on); },
    free(on) { el.classList.toggle("free", on); $("sl-t").textContent = on ? "back to looking round" : "frees the mouse for the slider"; },
  };
  const setSpeed = (i: number) => { speed = i; el.querySelectorAll("#sl-speeds button").forEach((b, k) => b.classList.toggle("on", k === i)); draw(); };
  const draw = () => {
    const h = Math.floor(lab.hour), m = Math.floor(((lab.hour % 1) * 60) / 5) * 5, t = `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h % 24 < 12 ? "am" : "pm"}`;
    if (document.activeElement !== slider || !held) slider.value = String(lab.hour);
    if (t === last) return; last = t; $("sl-time").textContent = t; $("sl-name").textContent = NAMES.filter((n) => n[0] <= lab.hour).pop()![1];
  };
  slider.addEventListener("pointerdown", () => { held = true; setSpeed(0); });
  slider.addEventListener("input", () => { lab.hour = Math.min(23.99, Number(slider.value)); setSpeed(0); });
  for (const e of ["pointerup", "change", "pointercancel"]) slider.addEventListener(e, () => { held = false; slider.blur(); }); // (or W A S D would go to the slider)
  $("sl-jumps").addEventListener("click", (e) => { const i = (e.target as HTMLElement).dataset.i; if (i) { lab.hour = JUMPS[+i][1]; setSpeed(0); (e.target as HTMLElement).blur(); } });
  $("sl-speeds").addEventListener("click", (e) => { const i = (e.target as HTMLElement).dataset.i; if (i) { setSpeed(+i); (e.target as HTMLElement).blur(); } });
  el.addEventListener("pointerdown", (e) => { e.stopPropagation(); freeMouse(); });
  setSpeed(1);
  return lab;
}
