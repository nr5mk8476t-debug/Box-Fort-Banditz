// A6: THE SOUND TEST page (`?sounds`). Blake's ask: "a developer-only sound testing menu where I can individually
// preview sounds, adjust their volume and compare alternatives". I can't hear, so this is how sounds get judged:
// every effect on its own button, from any side and distance, with a meter for each ear and a notes box to copy.
import { soundList, aim, aimOff, sfxFrom, ears, startTitleMusic, stopMusic, VOICES } from "./audio.js";
import { settings, updateSettings } from "./settings.js";

export function soundTest(): void {
  const el = document.createElement("section");
  el.id = "soundtest";
  el.innerHTML = `
    <h1>SOUND TEST <small>click a sound to hear it. Press the same one again to compare after moving a slider.</small></h1>
    <div class="st-bar">
      <label>Volume <input id="st-vol" type="range" min="0" max="1" step="0.05" value="${settings.masterVolume}"></label>
      <label>Side <input id="st-side" type="range" min="-1" max="1" step="0.1" value="0"><b id="st-side-v">middle</b></label>
      <label>Distance <input id="st-dist" type="range" min="0" max="28" step="1" value="0"><b id="st-dist-v">0 m</b></label>
      <button id="st-music">TITLE MUSIC: OFF</button>
      <button id="st-storm">PLAY 60 AT ONCE</button>
      <span class="st-ears">L <i><u id="st-l"></u></i> R <i><u id="st-r"></u></i> <em id="st-n"></em></span>
    </div>
    <div id="st-list" class="st-list"></div>
    <label class="st-notes">Your notes (type "bonk: too quiet", then copy them to me)
      <textarea id="st-notes" rows="4" placeholder="step (sprint): sounds like paper, wants more thump"></textarea></label>
    <p class="st-foot">Every sound here is made in code. Sounds marked with a name in brackets take that option. <a href="./">back to the game</a></p>`;
  document.body.appendChild(el);
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const side = $<HTMLInputElement>("st-side"), dist = $<HTMLInputElement>("st-dist");
  const play = (fn: () => void) => {
    const s = Number(side.value), d = Number(dist.value);
    // (a listener facing +z: `s` metres to the right, then pushed out to the chosen distance)
    aim(s * Math.max(5, d), s === 0 ? 0 : 0.001, 0);
    try { sfxFrom(d * 16 / 28, fn); } finally { aimOff(); }
  };
  const list = $("st-list");
  let group = "";
  for (const s of soundList()) {
    if (s.name[0] !== group) { group = s.name[0]; const h = document.createElement("h2"); h.textContent = group.toUpperCase(); list.appendChild(h); }
    const b = document.createElement("button");
    b.textContent = s.label; b.dataset.sound = s.label;
    b.onclick = () => { play(s.play); b.classList.add("hit"); setTimeout(() => b.classList.remove("hit"), 160); };
    list.appendChild(b);
  }
  $<HTMLInputElement>("st-vol").oninput = (e) => updateSettings({ masterVolume: Number((e.target as HTMLInputElement).value), muted: false });
  side.oninput = () => { const v = Number(side.value); $("st-side-v").textContent = v === 0 ? "middle" : `${Math.abs(v) === 1 ? "hard " : ""}${v < 0 ? "left" : "right"}`; };
  dist.oninput = () => { $("st-dist-v").textContent = `${dist.value} m`; };
  let music = false;
  $("st-music").onclick = () => { music = !music; if (music) startTitleMusic(); else stopMusic(); $("st-music").textContent = `TITLE MUSIC: ${music ? "ON" : "OFF"}`; };
  // (the voice limit: sixty knocks in one go must neither clip nor all play)
  $("st-storm").onclick = () => { const all = soundList(); for (let i = 0; i < 60; i++) play(all[(i * 7) % all.length].play); };
  const notes = $<HTMLTextAreaElement>("st-notes");
  try { notes.value = localStorage.getItem("bfb.rb.soundnotes") ?? ""; } catch { /* storage blocked */ }
  notes.oninput = () => { try { localStorage.setItem("bfb.rb.soundnotes", notes.value); } catch { /* storage blocked */ } };
  const l = $("st-l"), r = $("st-r"), n = $("st-n");
  const tick = () => {
    const e = ears(), w = (v: number) => `${Math.min(100, Math.round(v * 320))}%`;
    l.style.width = w(e.l); r.style.width = w(e.r);
    n.textContent = `${e.voices} of ${VOICES.max} playing${e.dropped ? `, ${e.dropped} dropped` : ""}`;
    requestAnimationFrame(tick);
  };
  tick();
}
