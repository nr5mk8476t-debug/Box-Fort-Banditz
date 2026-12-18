// A6: THE SOUND TEST page (`?sounds`). Blake's ask: "a developer-only sound testing menu where I can individually
// preview sounds, adjust their volume and compare alternatives". I can't hear, so this is how sounds get judged.
// A6.1: the side and the distance are separate and use the GAME's own fade and side rules (`sfxAt`); the volume here
// is for this page only (the saved settings are not touched); replay, repeat, stop, search, categories, true meters.
import { fromFile, fileState, useRecorded, soundList, sfxAt, sideOf, loudAt, ears, resetDropped, stopAllSfx, previewVolume, isAudioUnlocked, startTitleMusic, stopMusic, VOICES, HEAR } from "./audio.js";
import { settings } from "./settings.js";

const CATS: [string, RegExp][] = [
  ["Interface", /^(ui|copied|join$|error|full|blocked|respawn|checkout|tick|hurry|timeUp|round|happyHour|beep|bigShot|nightfall)/],
  ["Movement", /^(jump|land|step|slide|dodge$|mantle|winded|stumble|heavyLand)/],
  ["Fighting and falling", /^(bonk|tumble|punch|knockdown|ko$|slapWindup|splat|fart|whiff|tug)/],
  ["Loot and money", /^(grab|pocket$|drop|throw|impact|cash|banked|lost|stash|search|smash|glass$|vault)/],
  ["Police and alarms", /^(siren|whistle|radio|cuffs|cellDoor|alarm|raid|taser|zap|guard|unlock|pick|robStart)/],
  ["Vehicles", /^(honk|truckHorn|engine|chug|crash|rumble|plane)/],
  ["Voices", /^(npcVoice|scream|oldLady|offended|coo|chitter|cheer|dodgeNpc)/],
  ["Shops and instruments", /^(riff|shopBell|piano|drum|gong|kick|hat|scratch|clubDrop|juke|haggle|drill|spray)/],
];
const catOf = (name: string) => CATS.find(([, re]) => re.test(name))?.[0] ?? "Old game: pub, darts, pool and the rest";

export function soundTest(): void {
  const el = document.createElement("section");
  el.id = "soundtest";
  el.innerHTML = `
    <h1>SOUND TEST <small>click a sound to hear it from where the sliders say. Nothing here changes your saved settings.</small></h1>
    <div class="st-bar">
      <div class="st-row">
        <label>Preview volume <input id="st-vol" type="range" min="0" max="1" step="0.05" value="0.8"><b id="st-vol-v">80%</b></label>
        <label>Side <input id="st-side" type="range" min="-90" max="90" step="5" value="0"><b id="st-side-v"></b></label>
        <label>Distance <input id="st-dist" type="range" min="0" max="30" step="1" value="0"><b id="st-dist-v"></b></label>
        <span id="st-place" class="st-place"></span>
      </div>
      <div class="st-row">
        <button id="st-replay" title="R">REPLAY <span id="st-last">(nothing yet)</span></button>
        <label class="st-check"><input id="st-loop" type="checkbox"> repeat every <input id="st-every" type="range" min="200" max="3000" step="100" value="1000"><b id="st-every-v">1.0 s</b></label>
        <button id="st-stop" title="Esc">STOP ALL</button>
        <button id="st-reset">RESET SLIDERS</button>
        <button id="st-music">TITLE MUSIC: OFF</button>
        <button id="st-storm">PLAY 100 AT ONCE</button>
      </div>
      <div class="st-row">
        <span class="st-ears">L <i><u id="st-l"></u></i> R <i><u id="st-r"></u></i> peak <b id="st-peak">0%</b></span>
        <span id="st-n"></span>
        <button id="st-zero" class="st-small">RESET COUNTS</button>
        <button id="st-files" class="st-small on"></button>
        <span id="st-filenote" class="st-place"></span>
        <span id="st-mute" class="st-mute"></span>
      </div>
      <div class="st-row">
        <input id="st-find" type="search" placeholder="Search sounds (bonk, siren, step...)" autocomplete="off">
        <span id="st-cats" class="st-cats"></span>
      </div>
    </div>
    <div id="st-list" class="st-list"></div>
    <label class="st-notes">Your notes (type "bonk: too quiet", then copy them to me)
      <textarea id="st-notes" rows="4" placeholder="step (sprint): sounds like paper, wants more thump"></textarea></label>
    <p class="st-foot">Every sound here is made in code. A sound closer than 5 m is pulled toward the middle and one past ${HEAR.reach} m is silent, exactly as in the game. Keys: R replays, Esc stops. <a href="./">back to the game</a></p>`;
  document.body.appendChild(el);
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const vol = $<HTMLInputElement>("st-vol"), side = $<HTMLInputElement>("st-side"), dist = $<HTMLInputElement>("st-dist"), every = $<HTMLInputElement>("st-every"), loop = $<HTMLInputElement>("st-loop"), find = $<HTMLInputElement>("st-find");
  previewVolume(Number(vol.value));

  /** where the sliders put a sound: `d` metres away, `a` degrees round to the right of straight ahead */
  const spot = () => { const a = (Number(side.value) * Math.PI) / 180, d = Number(dist.value); return { dx: Math.sin(a) * d, dz: Math.cos(a) * d, d }; };
  const play = (fn: () => void) => { const p = spot(); if (p.d === 0) fn(); else sfxAt(p.dx, p.dz, 0, fn); };
  const readout = () => {
    const p = spot(), deg = Number(side.value), pan = sideOf(p.dx, p.dz, 0), g = p.d === 0 ? 1 : loudAt(p.d);
    $("st-side-v").textContent = deg === 0 ? "ahead" : `${Math.abs(deg)}° ${deg < 0 ? "left" : "right"}`;
    $("st-dist-v").textContent = p.d === 0 ? "on you" : `${p.d} m`;
    $("st-place").textContent = g <= HEAR.floor ? "too far to hear" : `heard at ${Math.round(g * 100)}% loudness, ${pan === 0 ? "in the middle" : `${Math.round(Math.abs(pan) * 100)}% to the ${pan < 0 ? "left" : "right"}`}`;
    $("st-vol-v").textContent = `${Math.round(Number(vol.value) * 100)}%`;
    $("st-every-v").textContent = `${(Number(every.value) / 1000).toFixed(1)} s`;
  };
  vol.oninput = () => { previewVolume(Number(vol.value)); readout(); };
  side.oninput = dist.oninput = every.oninput = readout;

  // the list, grouped
  const marks: (() => void)[] = [];
  const list = $("st-list"), all = soundList(), buttons: { b: HTMLButtonElement; label: string; cat: string }[] = [];
  let last: { label: string; play: () => void; b: HTMLButtonElement } | null = null, timer = 0;
  const fire = (x: NonNullable<typeof last>) => {
    last = x; $("st-last").textContent = x.label;
    play(x.play);
    x.b.classList.add("hit"); setTimeout(() => x.b.classList.remove("hit"), 160);
  };
  const rearm = () => { clearInterval(timer); timer = 0; if (loop.checked && last) timer = window.setInterval(() => last && fire(last), Number(every.value)); };
  const cats = [...CATS.map(([c]) => c), catOf("zzz")];
  for (const cat of cats) {
    const mine = all.filter((s) => catOf(s.name) === cat);
    if (!mine.length) continue;
    const h = document.createElement("h2"); h.textContent = `${cat} (${mine.length})`; h.dataset.cat = cat; list.appendChild(h);
    for (const s of mine) {
      const b = document.createElement("button");
      b.textContent = s.label; b.dataset.sound = s.label; b.dataset.cat = cat;
      marks.push(() => b.classList.toggle("rec", fromFile(s.name, s.args)));
      b.onclick = () => { fire({ label: s.label, play: s.play, b }); rearm(); };
      list.appendChild(b); buttons.push({ b, label: s.label.toLowerCase(), cat });
    }
  }
  let only = "";
  const filter = () => {
    const q = find.value.trim().toLowerCase(), seen = new Set<string>();
    for (const x of buttons) { const on = (!only || x.cat === only) && (!q || x.label.includes(q)); x.b.hidden = !on; if (on) seen.add(x.cat); }
    list.querySelectorAll<HTMLElement>("h2").forEach((h) => { h.hidden = !seen.has(h.dataset.cat!); });
  };
  const chips = $("st-cats");
  for (const c of ["", ...cats]) {
    const b = document.createElement("button");
    b.className = "st-small"; b.textContent = c ? c.split(":")[0] : "All"; b.dataset.cat = c;
    b.onclick = () => { only = c; chips.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); filter(); };
    if (!c) b.classList.add("on");
    chips.appendChild(b);
  }
  find.oninput = filter;

  const stop = () => { loop.checked = false; rearm(); stopAllSfx(); if (music) $("st-music").click(); };
  $("st-replay").onclick = () => { if (last) { fire(last); rearm(); } };
  loop.onchange = rearm; every.onchange = rearm;
  $("st-stop").onclick = stop;
  $("st-reset").onclick = () => { side.value = "0"; dist.value = "0"; vol.value = "0.8"; every.value = "1000"; previewVolume(0.8); readout(); rearm(); };
  let music = false;
  $("st-music").onclick = () => { music = !music; if (music) startTitleMusic(); else stopMusic(); $("st-music").textContent = `TITLE MUSIC: ${music ? "ON" : "OFF"}`; };
  // (the voice limit: a hundred sounds in one go must neither clip nor all play)
  $("st-storm").onclick = () => { for (let i = 0; i < 100; i++) play(all[(i * 7) % all.length].play); };
  $("st-zero").onclick = resetDropped;
  // (A7.1) recordings against the code-made sounds: a green edge marks a sound that has a recording
  let rec = true;
  $("st-files").onclick = () => { rec = !rec; useRecorded(rec); };
  setInterval(() => { const f = fileState(); for (const m of marks) m(); $("st-files").textContent = rec ? "PLAYING: RECORDINGS" : "PLAYING: CODE-MADE"; $("st-files").classList.toggle("on", rec); $("st-filenote").textContent = f.files ? `${f.loaded} of ${f.files} recorded clips loaded for ${f.keys.length} sounds${f.failed ? `, ${f.failed} would not decode` : ""} (green edge = recorded)` : "no recorded clips in this build yet: every sound is made in code"; }, 500);
  window.addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.code === "KeyR") $("st-replay").click(); else if (e.code === "Escape") stop();
  });

  const notes = $<HTMLTextAreaElement>("st-notes");
  try { notes.value = localStorage.getItem("bfb.rb.soundnotes") ?? ""; } catch { /* storage blocked */ }
  notes.oninput = () => { try { localStorage.setItem("bfb.rb.soundnotes", notes.value); } catch { /* storage blocked */ } };

  const l = $("st-l"), r = $("st-r"), n = $("st-n"), pk = $("st-peak"), mute = $("st-mute");
  let held = 0, heldAt = 0;
  const tick = (now: number) => {
    const e = ears(), w = (v: number) => `${Math.min(100, Math.round(v * 320))}%`;
    l.style.width = w(e.l); r.style.width = w(e.r);
    if (e.peak >= held || now - heldAt > 1500) { held = e.peak; heldAt = now; }
    pk.textContent = `${Math.round(held * 100)}%`; pk.classList.toggle("clip", held >= 0.98);
    n.textContent = `${e.voices} of ${VOICES.max} sounds playing · ${e.dropped} not played${e.stolen ? ` (${e.stolen} gave way to louder ones)` : ""}`;
    const why = !isAudioUnlocked() ? "SOUND IS OFF: click anywhere to turn it on" : Number(vol.value) === 0 ? "MUTED: the preview volume is at 0" : settings.muted ? "Your game is muted in Settings. This page plays anyway." : "";
    mute.textContent = why; mute.hidden = !why;
    requestAnimationFrame(tick);
  };
  readout();
  requestAnimationFrame(tick);
}
