// The rebuild's prototype client (RB1): boot, menu, the host or join wiring, the frame loop, the HUD and the numbers.
import { View, type DrawItem, type DrawPlayer, type Eye } from "./render/view.js";
import { HostSession, SEAT_HOLD_S } from "./net/host.js";
import { ClientSession, type RawInput } from "./net/client.js";
import { memoryPair, type Link } from "./net/transport.js";
import { hostListen, joinHost, type Listening } from "./net/rtc.js";
import { FLAG } from "./net/codec.js";
import { yardArena, YARD } from "./sim/scene.js";
import { CARRY, GRAB_REACH, ITEM_KINDS, ItemState, type SimEvent } from "./sim/sim.js";
import { PLAYER, PLAYER_COLORS } from "../../shared/src/constants.js";
import { BUDGET } from "./budget.js";

declare const __BFB_BUILD__: string;
const q = new URLSearchParams(location.search);
const $ = (id: string) => document.getElementById(id)!;
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const TEST = q.has("test");
const SHOT = q.has("shot");
const LAG = TEST ? (Number(q.get("lag")) || 0) / 2 : 0; // each end delays what it sends by half the round trip
const settings = {
  night: q.has("night") ? q.get("night") !== "0" : store.get("rb.night") === "1",
  pratfall: store.get("rb.pratfall") !== "0", // on unless switched off (Blake, RB0)
  overlay: !q.has("hud") || q.get("hud") !== "0",
};
const arena = yardArena();
const view = await View.create($("view") as HTMLCanvasElement, settings.night);
const loadMs = performance.now();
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
const name = () => (q.get("name") || ($("name") as HTMLInputElement).value || "Bandit").slice(0, 16);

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
const keys = new Set<string>();
let yaw = 0, pitch = 0, yawSet = false;
let drive: Partial<RawInput> | null = null; // tests steer with this instead of the keyboard
const canvas = view.renderer.domElement;
canvas.addEventListener("click", () => { if (mode !== "menu" && mode !== "shot" && !TEST) void canvas.requestPointerLock(); });
addEventListener("mousemove", (e) => {
  if (document.pointerLockElement !== canvas) return;
  yaw += e.movementX * 0.0023; pitch = Math.max(-1.45, Math.min(1.45, pitch - e.movementY * 0.0023));
});
addEventListener("keydown", (e) => {
  if ((e.target as HTMLElement)?.tagName === "INPUT") return;
  if (e.code === "F3" || e.code === "Tab") e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === "KeyE") interact();
  else if (e.code === "KeyQ") session?.act("drop");
  else if (e.code === "KeyN") { settings.night = !settings.night; store.set("rb.night", settings.night ? "1" : "0"); view.setNight(settings.night); }
  else if (e.code === "KeyP") { settings.pratfall = !settings.pratfall; store.set("rb.pratfall", settings.pratfall ? "1" : "0"); toast(`Pratfall cam ${settings.pratfall ? "ON" : "OFF"}`); }
  else if (e.code === "F3") { settings.overlay = !settings.overlay; $("perf").style.display = settings.overlay ? "" : "none"; }
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
addEventListener("pagehide", () => listening?.close()); // (a joiner says nothing: their seat is held, so a reload gets it back)

function readInput(): RawInput {
  if (drive) return { mx: 0, mz: 0, yaw, pitch, sprint: false, jump: false, crouch: false, dodge: false, ...drive };
  const k = (c: string) => keys.has(c);
  return {
    mx: (k("KeyD") ? 1 : 0) - (k("KeyA") ? 1 : 0), mz: (k("KeyW") ? 1 : 0) - (k("KeyS") ? 1 : 0), yaw, pitch,
    sprint: k("ShiftLeft") || k("ShiftRight"), jump: k("Space"), crouch: k("KeyC") || k("ControlLeft"), dodge: k("KeyF"),
  };
}

/** The thing E would act on right now. */
function target(): { k: "grab"; item: number } | { k: "sell" } | { k: "carry" } | null {
  const s = session, snap = s?.latest;
  if (!s || !snap || s.status !== "live") return null;
  const me = snap.players.find((p) => p.slot === s.slot);
  if (me?.held) {
    const dx = s.me.x - YARD.sellPad.x, dz = s.me.z - YARD.sellPad.z;
    return dx * dx + dz * dz <= YARD.sellPad.r * YARD.sellPad.r ? { k: "sell" } : { k: "carry" };
  }
  if (s.pendingGrab || s.me.knockT > 0) return null;
  let best = 0, bd = GRAB_REACH;
  for (const it of snap.items) {
    if (it.state !== ItemState.World) continue;
    const d = Math.hypot(it.x - s.me.x, it.z - s.me.z);
    if (d < bd) { bd = d; best = it.id; }
  }
  return best ? { k: "grab", item: best } : null;
}
function interact() {
  const t = target();
  if (t?.k === "grab") session!.act("grab", t.item);
  else if (t?.k === "sell") session!.act("sell");
}

// ------------------------------------------------------------------------------------------------ HUD
function toast(text: string, colour = "#fff") {
  const d = document.createElement("div");
  d.textContent = text; d.style.color = colour;
  $("toasts").appendChild(d);
  setTimeout(() => d.remove(), 2500);
  while ($("toasts").children.length > 3) $("toasts").firstChild!.remove();
}
const who = (slot: number) => (slot === session?.slot ? "You" : session?.roster.find((r) => r.slot === slot)?.name ?? "Someone");
function onEvent(e: SimEvent) {
  const me = session!.slot;
  if (e.t === "grab") { if (e.by === me) toast(e.rivals.length ? "YOINK! Got there first." : "Got the GOLDEN DUCK!", "#ffd23c"); else toast(`${who(e.by)} grabbed the duck!`, PLAYER_COLORS[e.by]); }
  else if (e.t === "lost" && e.p === me) toast(`${who(e.to)} beat you to it!`, "#ff7a6a");
  else if (e.t === "sold") toast(e.by === me ? `SOLD! +$${e.cash}` : `${who(e.by)} sold it: $${e.cash}`, e.by === me ? "#8fe38f" : PLAYER_COLORS[e.by]);
  else if (e.t === "slip") toast(e.p === me ? "WHOOPS!" : `${who(e.p)} hit a banana peel!`, "#ffe02e");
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
  if (settings.overlay) {
    const p = view.perf(), mark = (v: number, max: number) => `<span class="${v <= max ? "ok" : "bad"}">${v <= max ? "ok" : "OVER"}</span>`;
    const hostOut = host ? `\nhost   tick ${hostTickMs.toFixed(2)} ms   players ${host.sim.players.size}` : "";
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
    return `<div class="${r.connected ? "" : "away"}">${r.name}${r.slot === s.slot ? " (you)" : ""}${r.connected ? "" : " (away)"}<span class="dot" style="background:${PLAYER_COLORS[r.slot]}"></span>$${p?.cash ?? 0}</div>`;
  }).join("") : "";
  $("code").style.display = roomCode && mode !== "menu" ? "" : "none";
  if (roomCode) $("code").innerHTML = `ROOM <b>${roomCode}</b>${mode === "host" ? " &nbsp;share this code" : ""}`;
  const t = target(), kind = ITEM_KINDS[0].name;
  $("prompt").innerHTML = !s || s.status !== "live" ? "" : s.me.knockT > 0 ? "" : s.pendingGrab ? "..." : t?.k === "grab" ? `<kbd>E</kbd>grab the ${kind}` : t?.k === "sell" ? `<kbd>E</kbd>SELL the ${kind}` : t?.k === "carry" ? `Carry it to the SELL ring &nbsp; <kbd>Q</kbd>drop` : "";
  const b = $("banner");
  const msg = ended || (reconnecting ? "Connection lost. Getting your seat back..." : s && s.status === "hello" && mode !== "menu" ? "Joining..." : "");
  b.style.display = msg ? "block" : "none"; b.textContent = msg;
}

// ------------------------------------------------------------------------------------------------ the frame
let lastT = performance.now(), acc = 0;
const players: DrawPlayer[] = [], items: DrawItem[] = [];
const crowd: (DrawPlayer & { a: number; r: number; w: number })[] = [];
{ const n = Number(q.get("npcs")) || 0; for (let i = 0; i < n; i++) crowd.push({ slot: i % 4, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, flags: FLAG.connected | FLAG.grounded, held: 0, me: false, connected: true, a: i * 2.4, r: 4 + (i % 9) * 1.5, w: (i % 2 ? 1 : -1) * (0.25 + (i % 5) * 0.06) }); }

function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  const t0 = performance.now();
  if (mode === "shot") { showcase(dt); jsMs += (performance.now() - t0 - jsMs) * 0.1; hud(now); return; }
  const s = session;
  let eye: Eye | null = null;
  players.length = 0; items.length = 0;
  if (s && s.status === "live") {
    if (!yawSet && s.latest?.own) { yaw = s.latest.own.yaw; yawSet = true; }
    acc = Math.min(acc + dt, 0.25);
    while (acc >= 1 / 60) { s.input(readInput()); acc -= 1 / 60; }
    for (const e of s.events.splice(0)) onEvent(e);
    const m = s.me, v = s.view();
    const speed = Math.hypot(m.vx, m.vz), knocked = m.knockT > 0;
    eye = { x: m.x + s.err.x, y: m.y + s.err.y, z: m.z + s.err.z, yaw, pitch, knocked, speed };
    view.setEyeHeight(knocked ? 0.5 : m.slideT > 0 ? PLAYER.slideEyeHeight : m.crouching ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight, dt);
    for (const p of v.players) {
      if (p.me) {
        const flags = FLAG.connected | (m.grounded ? FLAG.grounded : 0) | (m.crouching ? FLAG.crouching : 0) | (m.slideT > 0 ? FLAG.sliding : 0) | (knocked ? FLAG.knocked : 0) | (m.mantleT > 0 ? FLAG.mantling : 0);
        players.push({ slot: p.slot, x: eye.x, y: eye.y, z: eye.z, yaw, pitch, speed, flags, held: p.held, me: true, connected: true });
      } else if (p.flags & FLAG.connected) players.push({ slot: p.slot, x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, speed: p.speed, flags: p.flags, held: p.held, me: false, connected: true });
    }
    for (const it of v.items) items.push({ id: it.id, x: it.x, y: it.y, z: it.z, yaw: it.yaw, hidden: it.state === ItemState.Sold, inMyHands: (it.mine && it.state === ItemState.Held) || (it.pending && it.state === ItemState.World) });
  } else {
    const a = now * 0.00008; // the menu's slow look round the yard
    view.lookFrom(Math.sin(a) * 26, 9, -18 + Math.cos(a) * 6, 0, 1.2, 4, 55);
  }
  for (const c of crowd) { c.a += c.w * dt; c.x = Math.cos(c.a) * c.r; c.z = Math.sin(c.a) * c.r; c.yaw = Math.atan2(-Math.sin(c.a) * c.w, Math.cos(c.a) * c.w); c.speed = Math.abs(c.w) * c.r; }
  view.frame(dt, eye, players, items, settings.pratfall, crowd);
  jsMs += (performance.now() - t0 - jsMs) * 0.1;
  hud(now);
}

// ------------------------------------------------------------------------------------------------ the art showcase
// (?shot=1&art=a|b|c&night=0|1&cam=0..3): the same posed scene in each style, for the labelled screenshots.
const CAMS: [number, number, number, number, number, number, number][] = [
  [-1.5, 3.4, -13.5, 1.2, 1.5, 3, 58], // the whole yard from the gate
  [3.4, 1.45, -4.4, -0.3, 0.95, 1.0, 50], // the bandits, close
  [3.5, 2.4, -1.5, 9.2, 1.7, 8, 52], // the SELL stall
  [-3, 2.6, 0.5, -9, 1.6, 9, 55], // the fort
  [9, 1.3, -14.2, 9, 0.85, -9, 50], // the pose line-up (rig check)
  [14.5, 1.3, -9, 9, 0.85, -9, 50], // the line-up from the side
];
let shotT = 0;
function showcase(dt: number) {
  const cam = CAMS[Number(q.get("cam")) || 0];
  view.lookFrom(cam[0], cam[1], cam[2], cam[3], cam[4], cam[5], cam[6]);
  shotT += dt;
  const G = FLAG.connected | FLAG.grounded;
  const cast = [
    { slot: 0, x: 0.9, y: 0, z: 0.4, yaw: 2.5, pitch: 0, speed: 3.2, flags: G, held: 1, me: false, connected: true }, // lugging the duck off its plinth
    { slot: 1, x: -1.9, y: 0, z: 2.3, yaw: 2.25, pitch: 0, speed: 10, flags: G, held: 0, me: false, connected: true }, // sprinting after it
    { slot: 2, x: 1.9, y: 0, z: -4.7, yaw: -0.6, pitch: 0, speed: 0, flags: G | FLAG.knocked, held: 0, me: false, connected: true }, // found the banana peel
    { slot: 3, x: 7.2, y: 0, z: 4.9, yaw: 0.6, pitch: 0, speed: 0, flags: G, held: 0, me: false, connected: true }, // waiting at the stall
  ];
  const cam4 = Number(q.get("cam")) >= 4;
  if (cam4) { // idle, walk, run, carry, crouch, in the air, knocked: all facing south (towards camera 4)
    const row: [number, number, number, boolean][] = [[0, G, 0, false], [5, G, 0, false], [10.5, G, 0, false], [3, G, 1, false], [0, G | FLAG.crouching, 0, false], [0, FLAG.connected, 0, false], [0, G | FLAG.knocked, 0, false]];
    cast.length = 0;
    row.forEach(([speed, flags, held], i) => cast.push({ slot: i % 4, x: 4.5 + i * 1.5, y: 0, z: -9, yaw: Math.PI, pitch: 0, speed, flags, held, me: false, connected: true }));
  }
  const duck: DrawItem = { id: 1, x: 0.9 + Math.sin(2.5) * CARRY.fwd, y: CARRY.up, z: 0.4 + Math.cos(2.5) * CARRY.fwd, yaw: 2.5, hidden: false, inMyHands: false };
  if (cam4) duck.hidden = true;
  view.frame(q.has("freeze") && shotT > 0.7 ? 0 : dt, null, [], [duck], false, cast);
}

// ------------------------------------------------------------------------------------------------ boot
function begin(m: typeof mode) {
  mode = m;
  $("menu").style.display = "none";
  $("cross").style.display = m === "shot" ? "none" : "";
  $("help").textContent = m === "shot" ? "" : "Click to play. WASD, mouse, SHIFT sprint, SPACE jump, C crouch/slide, F dodge. E grab/sell, Q drop. N night, P pratfall cam, F3 numbers.";
}
function menu() {
  $("menu").style.display = "flex"; $("cross").style.display = "none";
  ($("name") as HTMLInputElement).value = store.get("rb.name") ?? "";
  ($("night") as HTMLInputElement).checked = settings.night;
  ($("pratfall") as HTMLInputElement).checked = settings.pratfall;
  ($("night") as HTMLInputElement).onchange = (e) => { settings.night = (e.target as HTMLInputElement).checked; store.set("rb.night", settings.night ? "1" : "0"); view.setNight(settings.night); };
  ($("pratfall") as HTMLInputElement).onchange = (e) => { settings.pratfall = (e.target as HTMLInputElement).checked; store.set("rb.pratfall", settings.pratfall ? "1" : "0"); };
  const go = (fn: () => Promise<void>, m: typeof mode) => async () => {
    store.set("rb.name", ($("name") as HTMLInputElement).value);
    $("err").textContent = "Connecting...";
    try { await fn(); begin(m); } catch (e) { $("err").textContent = String((e as Error)?.message ?? e).replace(/^Error: /, "") || "Couldn't connect."; host = null; session = null; }
  };
  $("host").onclick = go(() => startHosting(true), "host");
  $("solo").onclick = go(() => startHosting(false), "solo");
  $("join").onclick = go(() => join(($("joincode") as HTMLInputElement).value), "join");
}

$("perf").style.display = settings.overlay ? "" : "none";
if (SHOT) {
  begin("shot");
  if (q.get("label") !== "0") { $("label").style.display = "block"; $("label").innerHTML = `PAINTED CARDBOARD + RUBBER HOSE${settings.night ? " (night)" : " (day)"} <small>Working in-engine render of the RB1 prototype (not a concept image). The Bandit, THE GOLDEN DUCK and the box fort are the asset workshop's models (look B, Blake's pick).</small>`; }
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
    roster: () => session?.roster ?? [],
    stats: () => (session ? { ...session.stats, kbIn, kbOut } : null),
    drive: (d: Partial<RawInput> | null) => { drive = d; if (d && typeof d.yaw === "number") yaw = d.yaw; },
    look: (y: number, p = 0) => { yaw = y; pitch = p; },
    act: (k: "grab" | "drop" | "sell", item?: number) => session?.act(k, item),
    target, interact,
    dropLink: () => session?.drop(),
    perf: () => ({ ...view.perf(), jsMs, hostTickMs, loadMs }),
    pratfall: () => view.pratfall,
    hostSim: () => (host ? { tick: host.sim.tick, players: [...host.sim.players.values()].map((p) => ({ slot: p.slot, x: p.move.x, z: p.move.z, held: p.held, cash: p.cash, connected: p.connected })), items: host.sim.items.map((i) => ({ id: i.id, state: i.state, owner: i.owner, x: i.x, z: i.z })), ledger: host.sim.ledger, problems: host.sim.check() } : null),
    place: (slot: number, x: number, z: number) => { const p = host?.sim.players.get(slot); if (p) { p.move.x = x; p.move.z = z; p.move.vx = p.move.vz = 0; } },
  };
}
