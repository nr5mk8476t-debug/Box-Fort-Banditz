// The rebuild's prototype client: boot, menu, the host or join wiring, the frame loop, the HUD and the numbers.
import { View, type DrawItem, type DrawPlayer, type Eye } from "./render/view.js";
import { HostSession, SEAT_HOLD_S } from "./net/host.js";
import { ClientSession, type RawInput } from "./net/client.js";
import { memoryPair, type Link } from "./net/transport.js";
import { hostListen, joinHost, type Listening } from "./net/rtc.js";
import { FLAG } from "./net/codec.js";
import { yardArena, YARD, KEEPERS, PLACED, LOOT_SPAWNS as stockSpots } from "./sim/scene.js";
import { toWorld } from "./sim/shops.js";
import { CARRY_AT, GRAB_REACH, ItemState, type SimEvent } from "./sim/sim.js";
import { LOOT, MATERIALS, MATERIAL_NAME, POCKETS, CARRY, DUCK, yieldText, kindOf } from "./sim/loot.js";
import { PLAYER_COLORS } from "../../shared/src/constants.js";
import { BUDGET } from "./budget.js";
import { settings, updateSettings, onSettingsChange, type Settings } from "./settings.js";
import { installAudioUnlock, whenAudioUnlocked, sfx, startTitleMusic, stopMusic } from "./audio.js";
import { Feel } from "./feel.js";
import "./ui.css";

declare const __BFB_BUILD__: string;
const q = new URLSearchParams(location.search);
const $ = (id: string) => document.getElementById(id)!;
const TEST = q.has("test");
const SHOT = q.has("shot");
const LAG = TEST ? (Number(q.get("lag")) || 0) / 2 : 0; // each end delays what it sends by half the round trip
if (q.has("night")) settings.night = q.get("night") !== "0"; // (a link can ask for day or night: this visit only)
/** the numbers (F3): off unless you ask, as in the old game */
let overlay = q.has("hud") ? q.get("hud") === "1" : settings.showFps;
installAudioUnlock();
const arena = yardArena();
const view = await View.create($("view") as HTMLCanvasElement, settings.night);
const loadMs = performance.now();
view.conesShown = q.get("cones") === "1" || /Top$/.test(q.get("cam") ?? ""); // what the staff can see: off unless asked for (V in play)
if (q.get("roof") === "0" || /Top$|^map$|^block$/.test(q.get("cam") ?? "")) view.roofsShown = false; // plan views look down into the shops
addEventListener("resize", () => view.resize());

// ------------------------------------------------------------------------------------------------ the match
let host: HostSession | null = null;
let listening: Listening | null = null;
let session: ClientSession | null = null;
let roomCode = "";
let mode: "menu" | "host" | "join" | "solo" | "shot" = "menu";
let hostTickMs = 0;
let reconnecting = false;
let ended = "";
const name = () => (q.get("name") || settings.playerName || "Bandit").slice(0, 16);

/** A timer that keeps going in a background tab (the host's match mustn't stop when they alt-tab). */
function backgroundTimer(ms: number, fn: () => void): () => void {
  try {
    const src = `let h=setInterval(()=>postMessage(0),${ms});onmessage=()=>{clearInterval(h);close()}`;
    const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
    const w = new Worker(url);
    URL.revokeObjectURL(url);
    w.onmessage = () => fn();
    return () => { w.postMessage(0); w.terminate(); };
  } catch { const h = setInterval(fn, ms); return () => clearInterval(h); }
}

function startHosting(online: boolean): Promise<void> {
  host = new HostSession({ seed: (Date.now() & 0xffff) + 1, seatHoldS: Number(q.get("seathold")) || SEAT_HOLD_S });
  const h = host;
  let last = performance.now(), acc = 0;
  backgroundTimer(1000 / 60, () => {
    const now = performance.now();
    acc = Math.min(acc + (now - last), 250); last = now;
    while (acc >= 1000 / 60) { const t0 = performance.now(); h.tick(); hostTickMs += (performance.now() - t0 - hostTickMs) * 0.05; acc -= 1000 / 60; }
  });
  const [mine, theirs] = memoryPair(); // the host is a player too, on a link with no wire in it
  h.accept(theirs);
  attach(mine);
  if (!online) return Promise.resolve();
  return hostListen((l) => h.accept(l), LAG).then((ls) => { listening = ls; roomCode = ls.code; });
}

function attach(link: Link, token?: string) {
  const s = new ClientSession(link, arena, { name: name(), token });
  session = s;
  s.onStatus = (st) => {
    if (st === "live") { reconnecting = false; if (roomCode) { try { sessionStorage.setItem("rb.seat." + roomCode, s.token); } catch { /* fine */ } } }
    else if (st === "full") ended = "That yard is full (4 bandits).";
    else if (st === "closed" && mode === "join" && session === s && !ended) void reconnect(s.token);
  };
}

async function join(code: string) {
  roomCode = code.trim().toUpperCase();
  let token: string | undefined;
  try { token = sessionStorage.getItem("rb.seat." + roomCode) ?? undefined; } catch { /* fine */ }
  attach(await joinHost(roomCode, LAG), token);
}

/** The wire dropped: keep trying to get our seat back for as long as the host holds it. */
async function reconnect(token: string) {
  if (reconnecting) return;
  reconnecting = true;
  const until = performance.now() + SEAT_HOLD_S * 1000;
  while (reconnecting && performance.now() < until) {
    try { attach(await joinHost(roomCode, LAG, 8000), token); return; }
    catch (e) {
      if (/closed the game|not found|no rooms|invalid/i.test(String((e as Error)?.message ?? e))) break;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  reconnecting = false;
  ended = "The host has left: this match is over.";
}

// ------------------------------------------------------------------------------------------------ input
// (the old game's controls: Q dodges, G drops, C crouches; never Ctrl, because Ctrl+W shuts the tab)
const keys = new Set<string>();
let yaw = 0, pitch = 0, yawSet = false;
let paused = false;
let drive: Partial<RawInput> | null = null; // tests steer with this instead of the keyboard
const canvas = view.renderer.domElement;
const playing = () => mode === "host" || mode === "join" || mode === "solo";
const locked = () => document.pointerLockElement === canvas;
function grabMouse() {
  if (TEST) return;
  // (a browser refuses for about a second after ESC: the pause card comes back, so you are never left without the mouse)
  const refused = () => { if (playing() && !ended) pause(true); };
  try { (canvas.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(refused); } catch { refused(); }
}
function pause(on: boolean) {
  paused = on;
  if (on) keys.clear();
  $("pause").classList.toggle("hidden", !on);
  $("pause-note").textContent = mode === "solo" ? "Nobody else is here: take your time." : "The game keeps running for everyone else.";
  $("btn-pause-copy").classList.toggle("hidden", !roomCode);
}
canvas.addEventListener("click", () => { if (playing() && !paused) grabMouse(); });
document.addEventListener("pointerlockchange", () => { if (locked()) pause(false); else if (playing() && !TEST && !ended) pause(true); });
addEventListener("mousemove", (e) => {
  if (!locked()) return;
  // (a browser sometimes reports one huge jump as the mouse is captured: drop it, as the old game does)
  const dx = Math.abs(e.movementX) > 400 ? 0 : e.movementX, dy = Math.abs(e.movementY) > 400 ? 0 : e.movementY;
  const k = 0.0022 * settings.mouseSensitivity, lim = Math.PI / 2 - 0.05;
  yaw += dx * k;
  pitch = Math.max(-lim, Math.min(lim, pitch - dy * k * (settings.invertY ? -1 : 1)));
});
addEventListener("keydown", (e) => {
  if ((e.target as HTMLElement)?.tagName === "INPUT") return;
  if (e.code === "F3" || e.code === "Tab") e.preventDefault();
  if (e.repeat) return;
  if (e.code === "F3") { overlay = !overlay; updateSettings({ showFps: overlay }); return; }
  if (e.code === "Escape" && playing() && !locked() && !TEST) { closeCards(); pause(!paused); if (!paused) grabMouse(); return; }
  if (!playing() || paused) return;
  keys.add(e.code);
  if (e.code === "KeyE") interact();
  else if (e.code === "KeyX") salvage();
  else if (e.code === "KeyG") { if (session?.inv.held) sfx.drop(); session?.act("drop"); }
  else if (e.code === "KeyN") updateSettings({ night: !settings.night });
  else if (e.code === "KeyP") { updateSettings({ pratfall: !settings.pratfall }); toast(`Pratfall cam ${settings.pratfall ? "ON" : "OFF"}`); }
  else if (e.code === "KeyV") { view.conesShown = !view.conesShown; toast(`What the shop staff can see: ${view.conesShown ? "shown" : "hidden"}`); }
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
addEventListener("pagehide", () => listening?.close()); // (a joiner says nothing: their seat is held, so a reload gets it back)

function readInput(): RawInput {
  if (drive) return { mx: 0, mz: 0, yaw, pitch, sprint: false, jump: false, crouch: false, dodge: false, ...drive };
  const k = (...c: string[]) => !paused && c.some((x) => keys.has(x));
  return {
    mx: (k("KeyD", "ArrowRight") ? 1 : 0) - (k("KeyA", "ArrowLeft") ? 1 : 0), mz: (k("KeyW", "ArrowUp") ? 1 : 0) - (k("KeyS", "ArrowDown") ? 1 : 0), yaw, pitch,
    sprint: k("ShiftLeft", "ShiftRight"), jump: k("Space"), crouch: k("KeyC"), dodge: k("KeyQ"),
  };
}

const inRing = (c: { x: number; z: number; r: number }) => { const m = session!.me, dx = m.x - c.x, dz = m.z - c.z; return dx * dx + dz * dz <= c.r * c.r; };
type Target = { k: "grab"; item: number; kind: number } | { k: "bank" } | { k: "sell"; kind: number } | { k: "home" } | { k: "full"; kind: number } | null;
/** The thing E would act on right now. */
function target(): Target {
  const s = session;
  if (!s || s.status !== "live" || s.slot < 0) return null;
  const inv = s.inv, carrying = inv.held > 0 || inv.pockets.length > 0, fort = YARD.forts[s.slot];
  if (carrying && fort && inRing(fort.mat)) return { k: "bank" };
  if (inv.bank.length && inRing(YARD.sellPad)) return { k: "sell", kind: inv.bank[0].kind };
  if (s.pendingGrab || s.me.knockT > 0) return null;
  let best = 0, bk = 0, bd = GRAB_REACH, full = -1;
  for (const it of s.items) {
    if (it.state !== ItemState.World) continue;
    const d = Math.hypot(it.x - s.me.x, it.z - s.me.z);
    if (d >= bd || Math.abs(it.y - s.me.y) > 2.2) continue;
    const pocket = LOOT[it.kind].carry === "pocket";
    if (pocket ? inv.pockets.length >= POCKETS : inv.held > 0) { full = it.kind; continue; }
    bd = d; best = it.id; bk = it.kind;
  }
  if (best) return { k: "grab", item: best, kind: bk };
  if (full >= 0) return { k: "full", kind: full };
  return inv.held > 0 ? { k: "home" } : null;
}
function interact() {
  const t = target();
  if (t?.k === "grab") session!.act("grab", t.item);
  else if (t?.k === "bank") session!.act("bank");
  else if (t?.k === "sell") session!.act("sell");
  else if (t?.k === "full") sfx.full();
}
/** G at your fort: break the first thing in your stash down into materials. */
function canSalvage(): number {
  const s = session;
  if (!s || s.status !== "live" || !s.inv.bank.length) return -1;
  const fort = YARD.forts[s.slot];
  return fort && inRing(fort.mat) ? s.inv.bank[0].kind : -1;
}
function salvage() { if (canSalvage() >= 0) session!.act("salvage"); }

// ------------------------------------------------------------------------------------------------ HUD
function toast(text: string, colour = "#1b1420") {
  const d = document.createElement("div");
  d.className = "toast"; d.textContent = text; d.style.borderLeftColor = colour;
  $("toasts").appendChild(d);
  setTimeout(() => d.remove(), 2500);
  while ($("toasts").children.length > 3) $("toasts").firstChild!.remove();
}
const who = (slot: number) => (slot === session?.slot ? "You" : session?.roster.find((r) => r.slot === slot)?.name ?? "Someone");
function onEvent(e: SimEvent) {
  const me = session!.slot;
  if (e.t === "grab") {
    const n = LOOT[e.kind].name;
    if (e.by === me) { if (LOOT[e.kind].carry === "pocket") sfx.pocket(); else sfx.grab(); toast(e.rivals.length ? `YOINK! ${cap(the(n))} is yours.` : `Got ${the(n)}.`, "#ffcf3a"); }
    else if (e.rivals.includes(me) || LOOT[e.kind].carry === "drag" || LOOT[e.kind].id === DUCK) toast(`${who(e.by)} grabbed ${the(n)}!`, PLAYER_COLORS[e.by]);
  } else if (e.t === "lost" && e.p === me) { sfx.whiff(); toast(`${who(e.to)} beat you to it!`, "#ff5a3c"); }
  else if (e.t === "bank" && e.by === me) { sfx.banked(e.kinds.length); toast(`BANKED: ${e.kinds.length === 1 ? LOOT[e.kinds[0]].name : e.kinds.length + " things"}`, "#5fc35f"); }
  else if (e.t === "sold") { if (e.by === me) { sfx.cash(); toast(`SOLD ${the(LOOT[e.kind].name)}: +$${e.cash}`, "#5fc35f"); } }
  else if (e.t === "salvage" && e.by === me) { sfx.smash("pallet"); toast(`SALVAGED: ${yieldText(LOOT[e.kind].salvage)}`, "#2fb6ff"); }
  else if (e.t === "slip") { if (e.p !== me) sfx.tumble(); toast(e.p === me ? "WHOOPS!" : `${who(e.p)} hit a banana peel!`, "#ffe02e"); }
}

let hudT = 0, netT = performance.now(), netIn = 0, netOut = 0, kbIn = 0, kbOut = 0, pingT = 0, jsMs = 0;
function hud(now: number) {
  if (now - hudT < 250) return;
  hudT = now;
  const s = session;
  if (s) {
    const dt = (now - netT) / 1000;
    if (dt >= 1) { kbIn = (s.stats.in - netIn) / dt / 1024; kbOut = (s.stats.out - netOut) / dt / 1024; netIn = s.stats.in; netOut = s.stats.out; netT = now; }
    if (now - pingT > 2000) { pingT = now; s.ping(); }
  }
  $("perf").style.display = overlay ? "" : "none";
  if (overlay) {
    const p = view.perf(), mark = (v: number, max: number) => `<span class="${v <= max ? "ok" : "bad"}">${v <= max ? "ok" : "OVER"}</span>`;
    const hostOut = host ? `\nhost   tick ${hostTickMs.toFixed(2)} ms   players ${host.sim.players.size}   items ${host.sim.items.length}` : "";
    $("perf").innerHTML =
      `<b>BFB rebuild ${__BFB_BUILD__}</b>  ${view.night ? "night" : "day"}  ${innerWidth}x${innerHeight}\n` +
      `frame  p50 ${p.p50.toFixed(1)} ms  p99 ${p.p99.toFixed(1)} ms  (${p.fps.toFixed(0)} fps)  ${mark(p.p99, BUDGET.frameP99Ms)}\n` +
      `js     ${jsMs.toFixed(2)} ms a frame (sim + pose + draw calls)\n` +
      `meshes ${p.meshes} / ${BUDGET.meshes}   draws ${p.draws} / ${BUDGET.draws}  ${mark(Math.max(p.meshes / BUDGET.meshes, p.draws / BUDGET.draws), 1)}\n` +
      `tris   ${(p.triangles / 1000).toFixed(1)}k / ${BUDGET.triangles / 1000}k  ${mark(p.triangles, BUDGET.triangles)}\n` +
      `memory heap ${p.heapMB.toFixed(0)} MB  textures ${p.textureMB.toFixed(1)} MB (${p.textures})  geometries ${p.geometries}\n` +
      `net    down ${kbIn.toFixed(1)} KB/s  up ${kbOut.toFixed(1)} KB/s  / ${BUDGET.netKBs}  ${mark(Math.max(kbIn, kbOut), BUDGET.netKBs)}\n` +
      `       rtt ${s ? s.stats.rttMs.toFixed(0) : "-"} ms  corrections ${s ? s.stats.corrections : 0}${s && s.stats.maxCorrection ? ` (max ${s.stats.maxCorrection.toFixed(2)} m)` : ""}${hostOut}`;
  }
  const snap = s?.latest;
  $("roster").innerHTML = snap && s ? s.roster.map((r) => {
    const p = snap.players.find((x) => x.slot === r.slot);
    return `<li class="${r.connected ? "" : "away"}"><span class="dot" style="background:${PLAYER_COLORS[r.slot]}"></span>${esc(r.name)}${r.slot === s.slot ? ' <span class="tag">YOU</span>' : ""}${r.connected ? "" : " (away)"}<span class="cash">$${p?.cash ?? 0}</span></li>`;
  }).join("") : "";
  $("lp-code-row").classList.toggle("hidden", !roomCode);
  $("lp-code").textContent = roomCode;

  // what you carry, your stash and your materials
  const live = !!s && s.status === "live" && mode !== "shot";
  if (live) {
    const inv = s!.inv, held = inv.held ? s!.items.find((i) => i.id === inv.held) : undefined;
    const slot = (id: string, text: string | undefined) => { const el = $(id); el.textContent = text ?? "empty"; el.classList.toggle("filled", !!text); };
    slot("slot-hand", held && LOOT[held.kind].name);
    for (let i = 0; i < POCKETS; i++) slot("slot-" + i, inv.pockets[i] !== undefined ? LOOT[inv.pockets[i]].name : undefined);
    const tier = held ? CARRY[LOOT[held.kind].carry] : null;
    $("weight").innerHTML = tier && tier.speed < 1 ? `<b>HEAVY LOAD</b> ${Math.round((1 - tier.speed) * 100)}% slower${tier.noSprint ? ", too heavy to sprint" : ""}` : "";
    const stashCash = inv.bank.reduce((n, r) => n + LOOT[r.kind].cash, 0);
    $("stash").innerHTML =
      `<b>STASH</b> ${inv.bank.length ? `${inv.bank.length} banked, worth $${stashCash}<br>next out: ${LOOT[inv.bank[0].kind].name}` : "nothing banked yet"}<br>` +
      `<b>PARTS</b> ${MATERIALS.map((m) => `${inv.mats[m]} ${MATERIAL_NAME[m]}`).join(" &middot; ")}`;
  }

  const t = target(), sv = canSalvage(), key = (k: string, text: string) => `<kbd>${k}</kbd>${text}`;
  let prompt = "";
  if (live && s!.me.knockT <= 0) {
    if (s!.pendingGrab) prompt = "...";
    else if (t?.k === "grab") { const k = LOOT[t.kind]; prompt = key("E", `take ${the(k.name)}`) + `<small>sells for $${k.cash} &middot; salvage: ${yieldText(k.salvage)} &middot; ${CARRY[k.carry].label}</small>`; }
    else if (t?.k === "bank") prompt = key("E", "BANK what you're carrying");
    else if (t?.k === "sell") prompt = key("E", `SELL ${the(LOOT[t.kind].name)} for $${LOOT[t.kind].cash}`);
    else if (t?.k === "full") prompt = LOOT[t.kind].carry === "pocket" ? "Your pockets are full" : `Your hands are full &nbsp; ${key("G", "drop")}`;
    else if (t?.k === "home") prompt = `Get it home to your fort to bank it &nbsp; ${key("G", "drop")}`;
    if (sv >= 0) prompt += `${prompt ? "<br>" : ""}${key("X", `SALVAGE ${the(LOOT[sv].name)}`)}<small>gives ${yieldText(LOOT[sv].salvage)} (or take it to the SELL stall for $${LOOT[sv].cash})</small>`;
  }
  $("prompt").innerHTML = prompt;
  const b = $("banner");
  const msg = ended || (reconnecting ? "Connection lost. Getting your seat back..." : s && s.status === "hello" && mode !== "menu" ? "Joining..." : "");
  b.style.display = msg ? "block" : "none"; b.textContent = msg;
}

/** "the ladder", but never "the THE GOLDEN DUCK" */
const the = (n: string) => (/^the /i.test(n) ? n : "the " + n), cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** The stamina bar and the dodge chip: every frame, but the page is only touched when they change. */
let stamW = -1, stamWinded = false, dodgeReady = true;
function vitals() {
  const m = session!.me, w = Math.round(m.stamina * 100), ready = m.dodgeCd <= 0 && !m.carryHeavy;
  if (w !== stamW) { stamW = w; $("stamina-fill").style.width = w + "%"; }
  if (m.winded !== stamWinded) { stamWinded = m.winded; $("stamina").classList.toggle("winded", m.winded); }
  if (ready !== dodgeReady) { dodgeReady = ready; $("dodge-pip").classList.toggle("ready", ready); }
}

// ------------------------------------------------------------------------------------------------ the frame
const feel = new Feel();
let lastT = performance.now(), acc = 0;
const players: DrawPlayer[] = [], items: DrawItem[] = [];
const G0 = FLAG.connected | FLAG.grounded;
/** the shop staff: standing at their posts (cream hats; the guard's is dark) */
const STAFF_OUTFIT: Record<string, "keeper" | "repair" | "attendant" | "posh"> = { screwloose: "keeper", plugpray: "repair", spinsin: "attendant", tickedoff: "posh" };
const staff: DrawPlayer[] = KEEPERS.map((k) => ({ slot: 0, x: k.x, y: 0, z: k.z, yaw: k.yaw, pitch: 0, speed: 0, flags: G0, held: 0, me: false, connected: true, outfit: k.guard ? "guard" as const : STAFF_OUTFIT[k.shop] }));
const crowd: (DrawPlayer & { a: number; r: number; w: number })[] = [];
{ const n = Number(q.get("npcs")) || 0; for (let i = 0; i < n; i++) crowd.push({ slot: i % 4, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, flags: G0, held: 0, me: false, connected: true, a: i * 2.4, r: 4 + (i % 9) * 1.5, w: (i % 2 ? 1 : -1) * (0.25 + (i % 5) * 0.06) }); }

function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  const t0 = performance.now();
  if (mode === "shot") { showcase(dt); jsMs += (performance.now() - t0 - jsMs) * 0.1; hud(now); return; }
  const s = session;
  let eye: Eye | null = null;
  players.length = 0; items.length = 0;
  const eyePos = { x: 0, y: 0, z: 0 };
  if (s && s.status === "live") {
    if (!yawSet && s.latest?.own) { yaw = s.latest.own.yaw; yawSet = true; }
    acc = Math.min(acc + dt, 0.25);
    while (acc >= 1 / 60) { s.input(readInput()); feel.step(s.me); acc -= 1 / 60; }
    feel.voicePitch = 0.85 + Math.max(0, s.slot) * 0.12;
    for (const e of s.events.splice(0)) onEvent(e);
    const m = s.me, v = s.view();
    const speed = Math.hypot(m.vx, m.vz), knocked = m.knockT > 0;
    // (the camera is blended between the last two 60 Hz steps, so it glides on a 144 Hz screen instead of stepping)
    const at = s.renderPos(acc * 60, dt, eyePos);
    eye = { x: at.x, y: at.y, z: at.z, yaw, pitch, knocked, speed, cam: feel.frame(dt, m, readInput().mx, settings.pratfall) };
    vitals();
    for (const p of v.players) {
      if (p.me) {
        const flags = FLAG.connected | (m.grounded ? FLAG.grounded : 0) | (m.crouching ? FLAG.crouching : 0) | (m.slideT > 0 ? FLAG.sliding : 0) | (knocked ? FLAG.knocked : 0) | (m.mantleT > 0 ? FLAG.mantling : 0);
        players.push({ slot: p.slot, x: eye.x, y: eye.y, z: eye.z, yaw, pitch, speed, flags, held: p.held, me: true, connected: true });
      } else if (p.flags & FLAG.connected) players.push({ slot: p.slot, x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, speed: p.speed, flags: p.flags, held: p.held, me: false, connected: true });
    }
    for (const it of v.items) {
      items.push({
        id: it.id, kind: it.kind, x: it.x, y: it.y, z: it.z, yaw: it.yaw, hidden: it.state === ItemState.Gone || it.state === ItemState.Pocket,
        inMyHands: (it.mine && it.state === ItemState.Held) || (it.pending && it.state === ItemState.World && LOOT[it.kind].carry !== "pocket"),
      });
    }
  } else {
    const a = now * 0.00005; // the title's slow drift along the street, shopfronts on one side and the yard's gate on the other
    view.lookFrom(-22 + Math.sin(a) * 16, 3.4 + Math.sin(a * 2.3) * 0.5, -21.5 + Math.cos(a * 1.7) * 1.5, 14 + Math.sin(a) * 10, 2.6, -27, 62);
  }
  for (const c of crowd) { c.a += c.w * dt; c.x = Math.cos(c.a) * c.r; c.z = Math.sin(c.a) * c.r; c.yaw = Math.atan2(-Math.sin(c.a) * c.w, Math.cos(c.a) * c.w); c.speed = Math.abs(c.w) * c.r; }
  view.frame(dt, eye, players, items, settings.pratfall, crowd.length ? [...staff, ...crowd] : staff);
  jsMs += (performance.now() - t0 - jsMs) * 0.1;
  hud(now);
}

// ------------------------------------------------------------------------------------------------ the showcase
// (?shot=1&night=0|1&cam=name): fixed views of the map with a posed scene, for the screenshots.
const shopCam = (i: number, fromU: number, fromV: number, toU: number, toV: number, h = 2.2): [number, number, number, number, number, number, number] => {
  const s = PLACED[i], [x, z] = toWorld(s, fromU, fromV), [tx, tz] = toWorld(s, toU, toV);
  return [x, h, z, tx, 1.0, tz, 70];
};
const CAMS: Record<string, [number, number, number, number, number, number, number]> = {
  yard: [3, 5.5, -16.5, 0, 1.2, 6, 62], // the yard from over the gate
  bandits: [3.4, 1.45, -3.4, -0.3, 0.95, 2.0, 50], // the Bandits, close
  street: [-38, 3.2, -24.5, 10, 2.2, -27, 62], // along the street, the shopfronts on the right
  block: [0, 62, -29, 0, 0, -30, 62], // the whole street from above
  map: [0, 118, -18, 0, 0, -18.01, 50], // the whole map, straight down
  lane: [38, 2.6, -51.5, -10, 1.6, -51.5, 62], // the service lane behind the shops
  screwloose: shopCam(1, 12.2, -5, 6, 9), screwlooseIn: shopCam(1, 12.6, 1.0, 5, 10.5), screwlooseTop: [PLACED[1].xEast - 8, 26, PLACED[1].zFront - 7, PLACED[1].xEast - 8, 0, PLACED[1].zFront - 7.01, 58],
  plugpray: shopCam(0, 3.2, -5, 6, 9), plugprayIn: shopCam(0, 2.6, 1.0, 7, 9), plugprayTop: [PLACED[0].xEast - 6, 26, PLACED[0].zFront - 8, PLACED[0].xEast - 6, 0, PLACED[0].zFront - 8.01, 58],
  spinsin: shopCam(2, 8, -5, 8, 9), spinsinIn: shopCam(2, 12.5, 1.2, 5, 12), spinsinTop: [PLACED[2].xEast - 8, 28, PLACED[2].zFront - 9, PLACED[2].xEast - 8, 0, PLACED[2].zFront - 9.01, 58],
  tickedoff: shopCam(3, 7, -5, 7, 9), tickedoffIn: shopCam(3, 5.2, 1.2, 8.5, 11), tickedoffTop: [PLACED[3].xEast - 7, 28, PLACED[3].zFront - 9, PLACED[3].xEast - 7, 0, PLACED[3].zFront - 9.01, 58],
  poses: [9, 1.3, -11.2, 9, 0.85, -6, 50], // the pose line-up (rig check)
};
let shotT = 0;
const shotItems: DrawItem[] = [];
function showcase(dt: number) {
  const camName = q.get("cam") ?? "yard", cam = CAMS[camName] ?? CAMS.yard;
  view.lookFrom(cam[0], cam[1], cam[2], cam[3], cam[4], cam[5], cam[6]);
  shotT += dt;
  const duckAt = YARD.duckHome;
  let cast: DrawPlayer[] = [
    { slot: 0, x: duckAt.x + 0.9, y: 0, z: duckAt.z - 2.1, yaw: 2.5, pitch: 0, speed: 3.2, flags: G0, held: 1, me: false, connected: true }, // lugging the duck off its plinth
    { slot: 1, x: duckAt.x - 1.9, y: 0, z: duckAt.z - 0.2, yaw: 2.25, pitch: 0, speed: 10, flags: G0, held: 0, me: false, connected: true }, // sprinting after it
    { slot: 2, x: 1.9, y: 0, z: -6.5, yaw: -0.6, pitch: 0, speed: 0, flags: G0 | FLAG.knocked, held: 0, me: false, connected: true }, // found the banana peel
    { slot: 3, x: 1.6, y: 0, z: 10.4, yaw: 0.3, pitch: 0, speed: 0, flags: G0, held: 0, me: false, connected: true }, // at the stall
  ];
  if (camName === "poses") { // idle, walk, run, carry, crouch, in the air, knocked
    const row: [number, number, number][] = [[0, G0, 0], [5, G0, 0], [10.5, G0, 0], [3, G0, 1], [0, G0 | FLAG.crouching, 0], [0, FLAG.connected, 0], [0, G0 | FLAG.knocked, 0]];
    cast = row.map(([speed, flags, held], i) => ({ slot: i % 4, x: 4.5 + i * 1.5, y: 0, z: -6, yaw: Math.PI, pitch: 0, speed, flags, held, me: false, connected: true }));
  }
  if (!shotItems.length) {
    // the shelves as stocked (a throwaway sim's worth of item positions), and the duck in someone's arms
    const duckKind = kindOf(DUCK);
    shotItems.push({ id: 1, kind: duckKind, x: cast[0].x + Math.sin(2.5) * CARRY_AT.heave.fwd, y: CARRY_AT.heave.up, z: cast[0].z + Math.cos(2.5) * CARRY_AT.heave.fwd, yaw: 2.5, hidden: camName === "poses", inMyHands: false });
    stockSpots.forEach((l, i) => shotItems.push({ id: 2 + i, kind: l.kind, x: l.x, y: l.y, z: l.z, yaw: 0, hidden: false, inMyHands: false }));
  }
  view.frame(q.has("freeze") && shotT > 0.7 ? 0 : dt, null, [], shotItems, false, [...staff, ...cast]);
}

// ------------------------------------------------------------------------------------------------ boot
const show = (id: string, on: boolean) => $(id).classList.toggle("hidden", !on);
const HELP = "WASD move / SHIFT sprint / SPACE jump + climb / C crouch + slide / Q dodge / E take, bank, sell / G drop / X salvage / ESC menu";
function begin(m: typeof mode) {
  mode = m;
  show("title", false); show("loading", false);
  stopMusic();
  show("hud", m !== "shot");
  $("help").textContent = m === "shot" ? "" : HELP;
  $("lp-title").textContent = m === "solo" ? "THE YARD (SOLO)" : "THE YARD";
  if (m === "shot" || TEST) return;
  sfx.join();
  grabMouse();
  setTimeout(() => { if (!locked() && playing() && !ended) pause(true); }, 500);
}
function closeCards() { show("settings", false); show("how", false); }

function syncSettingsUI(s: Settings) {
  document.querySelectorAll<HTMLInputElement>("[data-setting]").forEach((el) => {
    const k = el.dataset.setting as keyof Settings;
    if (el.type === "checkbox") el.checked = Boolean(s[k]); else el.value = String(s[k]);
  });
  const fv = document.querySelector<HTMLElement>('[data-val="fov"]');
  if (fv) fv.textContent = `(${s.fov}°)`;
}
function wireUi() {
  document.querySelectorAll<HTMLInputElement>("[data-setting]").forEach((el) => el.addEventListener("input", () => {
    updateSettings({ [el.dataset.setting as keyof Settings]: el.type === "checkbox" ? el.checked : Number(el.value) } as Partial<Settings>);
  }));
  onSettingsChange((s) => {
    syncSettingsUI(s);
    overlay = s.showFps;
    if (view.night !== s.night) view.setNight(s.night);
  });
  syncSettingsUI(settings);
  document.querySelectorAll<HTMLElement>(".btn").forEach((b) => {
    b.addEventListener("mouseenter", () => sfx.uiHover());
    b.addEventListener("click", () => sfx.uiClick());
  });
  const open = (id: string) => () => show(id, true), close = (id: string) => () => { sfx.uiBack(); show(id, false); };
  $("btn-settings").onclick = $("btn-pause-settings").onclick = open("settings");
  $("btn-how").onclick = $("btn-pause-how").onclick = open("how");
  $("btn-settings-close").onclick = close("settings");
  $("btn-how-close").onclick = close("how");
  $("btn-resume").onclick = () => { pause(false); grabMouse(); };
  $("btn-leave").onclick = () => { listening?.close(); location.href = location.pathname; };
  const copy = () => {
    const link = `${location.origin}${location.pathname}?room=${roomCode}`;
    void navigator.clipboard?.writeText(link).then(() => { sfx.copied(); toast("Invite link copied. Send it to a friend!"); }, () => toast(`Room code: ${roomCode}`));
  };
  $("btn-copy").onclick = $("btn-pause-copy").onclick = copy;
  whenAudioUnlocked(() => show("sound-hint", false));
  $("build").textContent = "build " + __BFB_BUILD__;
}

function menu() {
  show("title", true);
  startTitleMusic();
  const nameEl = $("name") as HTMLInputElement, status = $("err");
  nameEl.value = settings.playerName;
  const say = (text: string, error = false) => { status.textContent = text; status.classList.toggle("error", error); };
  const go = (fn: () => Promise<void>, m: typeof mode, waiting: string) => async () => {
    updateSettings({ playerName: nameEl.value.trim().slice(0, 16) });
    say("");
    $("loading-text").textContent = waiting;
    show("loading", true);
    // (the matchmaker is on a free plan and dozes off: its first answer of the day can take most of a minute)
    const slow = setTimeout(() => { $("loading-text").textContent = "Waking up the matchmaker (the first room of the day can take a minute)..."; }, 5000);
    try { await fn(); begin(m); }
    catch (e) { show("loading", false); sfx.error(); say(String((e as Error)?.message ?? e).replace(/^Error: /, "") || "Couldn't connect.", true); host = null; session = null; }
    finally { clearTimeout(slow); }
  };
  const codeEl = $("joincode") as HTMLInputElement;
  $("host").onclick = go(() => startHosting(true), "host", "Folding cardboard...");
  $("solo").onclick = go(() => startHosting(false), "solo", "Folding cardboard...");
  $("join").onclick = () => { if (codeEl.value.trim().length < 4) { sfx.error(); say("Type the room code your friend gave you.", true); codeEl.focus(); } else void go(() => join(codeEl.value), "join", "Knocking on the fort...")(); };
  codeEl.addEventListener("keydown", (e) => { if (e.key === "Enter") $("join").click(); });
  // an invite link (?room=CODE): one big button
  const invited = (q.get("room") ?? "").trim().toUpperCase();
  if (invited) {
    $("invite-code").textContent = invited;
    show("invite", true); show("main-menu", false);
    $("btn-accept").onclick = go(() => join(invited), "join", "Knocking on the fort...");
    $("btn-decline").onclick = () => { show("invite", false); show("main-menu", true); };
  }
}

wireUi();
if (SHOT) {
  begin("shot");
  if (q.get("label") !== "0") { $("label").style.display = "block"; $("label").innerHTML = `${q.get("title") ?? "BOX FORT BANDITZ"}${settings.night ? " (night)" : " (day)"} <small>Working in-engine render of the prototype (not a concept image). The original look: beans, thick outlines, flat colour. Shop dressing is built in code from the measured plans; the loot and the box forts are the asset workshop&#39;s models.</small>`; }
} else if (q.has("solo")) void startHosting(false).then(() => begin("solo"));
else if (q.has("host")) void startHosting(true).then(() => begin("host"), (e) => { ended = "Couldn't open a room: " + (e?.message ?? e); begin("host"); });
else if (q.get("join")) { begin("join"); void join(q.get("join")!).catch((e) => { ended = String(e?.message ?? e); }); }
else menu();
requestAnimationFrame(frame);

// ------------------------------------------------------------------------------------------------ test hooks (?test=1)
if (TEST || SHOT) {
  (window as any).__rb = {
    get mode() { return mode; }, get code() { return roomCode; }, get ended() { return ended; }, get reconnecting() { return reconnecting; },
    status: () => session?.status ?? "none",
    slot: () => session?.slot ?? -1,
    me: () => (session ? { x: session.me.x, y: session.me.y, z: session.me.z, knockT: session.me.knockT, yaw } : null),
    snap: () => session?.latest ?? null,
    view: () => session?.view() ?? null,
    items: () => session?.items ?? [],
    inv: () => session?.inv ?? null,
    roster: () => session?.roster ?? [],
    stats: () => (session ? { ...session.stats, kbIn, kbOut } : null),
    drive: (d: Partial<RawInput> | null) => { drive = d; if (d && typeof d.yaw === "number") yaw = d.yaw; },
    look: (y: number, p = 0) => { yaw = y; pitch = p; },
    act: (k: "grab" | "drop" | "bank" | "sell" | "salvage", item?: number) => session?.act(k, item),
    target, interact, canSalvage,
    dropLink: () => session?.drop(),
    perf: () => ({ ...view.perf(), jsMs, hostTickMs, loadMs }),
    pratfall: () => view.pratfall,
    map: () => ({ forts: YARD.forts, sellPad: YARD.sellPad, peels: YARD.peels, duckHome: YARD.duckHome, shops: PLACED.map((s) => ({ id: s.plan.id, door: toWorld(s, s.plan.doors[0].at, -1.5), centre: toWorld(s, s.plan.centre.u, s.plan.centre.v) })) }),
    hostSim: () => (host ? { tick: host.sim.tick, grabWindow: host.sim.grabWindow, players: [...host.sim.players.values()].map((p) => ({ slot: p.slot, x: p.move.x, z: p.move.z, held: p.held, pockets: p.pockets.length, bank: p.bank.length, mats: p.mats, cash: p.cash, connected: p.connected })), items: host.sim.items.map((i) => ({ id: i.id, kind: LOOT[i.kind].id, state: i.state, owner: i.owner, x: i.x, z: i.z })), ledger: host.sim.ledger, problems: host.sim.check() } : null),
    place: (slot: number, x: number, z: number) => { const p = host?.sim.players.get(slot); if (p) { p.move.x = x; p.move.z = z; p.move.vx = p.move.vz = 0; } },
  };
}
