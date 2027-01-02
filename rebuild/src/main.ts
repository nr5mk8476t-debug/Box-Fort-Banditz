import { CROWD_COUNT, type WalkerAt } from "./sim/crowd.js";
import { shownPrice, RUSH } from "./sim/wealth.js";
import { cardOf, idOf, newsOf, ringOf } from "./troubles.js"; import { SITES, TROUBLE, TROUBLES, TROUBLING, duckFamily, mascotAt, type Trouble, type TroubleId } from "./sim/trouble.js"; import { indoors } from "./sim/wethere.js"; import { ODD_OUTFITS, Oddities } from "./oddities.js"; import { ODDLY, alongTrail, oddSites, stageOddity, type OddId } from "./sim/oddities.js"; import { WEATHER, turnWeather } from "./sim/wet.js"; import { rainSound } from "./audio.js";
import { hatchHtml, hatchNo, type HatchState } from "./ui/hatch.js";
import { BARE, BEAT } from "./render/bean.js";
import { ARCH } from "./sim/archi.js";
import {createBox} from "./box.js";
import { needsOf, noTrack, readyFor, afterBuild, starry, type Track } from "./ui/track.js";
import { portraits } from "./render/portraits.js";
import { PROPS, SQUARE, MERCHANTS, merchant, padOf, type Trade } from "./sim/square.js";
import { Merchants, VOICE } from "./merchants.js";
import { Newsroom, type Story } from "./tnn.js";
import "@fontsource/bungee/latin-400.css";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource/fira-sans-extra-condensed/latin-500.css"; // (RB31.5) the folder and the tills: this is anything PRINTED...
import "@fontsource/covered-by-your-grace/latin-400.css"; // ...and this is the bandit's own marker pen
import "@fontsource/fira-sans-extra-condensed/latin-600.css";
import "@fontsource/fira-sans-extra-condensed/latin-800.css";

import "@fontsource/permanent-marker/latin-400.css";
import "@fontsource/nunito/latin-900.css";
// The rebuild's prototype client: boot, menu, the host or join wiring, the frame loop, the HUD and the numbers.
import * as THREE from "three";
import { SlowWatch } from "./slow.js";
import { Picture } from "./render/picture.js";
import { View, type DrawItem, type DrawPlayer, type Eye } from "./render/view.js";
import { HOT, HOTS } from "./sim/hot.js";
import { placeNear } from "./sim/places.js";
import { HostSession, SEAT_HOLD_S } from "./net/host.js";
import { Seats, type SeatBox, type SeatLocks } from "./seat.js";
import { ClientSession, type RawInput } from "./net/client.js";
import { memoryPair, type Link } from "./net/transport.js";
import { hostListen, joinHost, wakeServer, type Listening } from "./net/rtc.js";
import { FLAG } from "./net/codec.js";
import { resetArena, yardArena, YARD, KEEPERS, PLACED, MAP, LOOT_SPAWNS, LOOT_SPAWNS as stockSpots } from "./sim/scene.js";
import { facing, pool, rollable } from "./sim/stockroll.js";
import { ambient, climbWith, fuss } from "./ambient.js";
import { Crowd, WAIT } from "./sim/crowd.js";
import { doorPoints, toWorld, toYaw, toPlan, inShop } from "./sim/shops.js";
import { PLAY, AMP } from "./sim/shops6.js";
import { PA } from "./sim/shops4.js";
import { STATION, CHIEF, UP } from "./sim/station.js";
import { timeOfDay, clockText, scavengeLeft, CLOCK, holding, frozenAt } from "./sim/clock.js";
import { hourOf } from "./render/sky.js";
import { createSkyLab, type SkyLab } from "./skylab.js";
import { MATCH, FORT } from "./sim/tune.js";
import { inReach, RAID, pennyShut } from "./sim/raid.js";
import { nice } from "./ui/quips.js";
import { fortFrame, inPlot, stashLayout, FORT_NAMES, FORT_MAX } from "./sim/forts.js";
import { STAFF, COPS } from "./sim/tune.js"; import { riskOf } from "./sim/staff.js";
import { starsOf } from "./sim/cops.js";
import { LockpickUI } from "./lockui.js";
import { GEAR, pocketsWith, wearNo, loadOn, TRICKS, TROLLEY, SHOP_SIZE, CHEST_ID, CHEST_LIFT, FORK_ID, FORK, cartFits } from "./sim/gear.js";
import { pinPos } from "../../shared/src/lockpick.js";
import { onRoad, ROAD_DROP } from "./sim/city.js";
import { CAR_COUNT, CARS, beatAt, type CarAt } from "./sim/cars.js";
import { analyse } from "./sim/shopcheck.js";
import { HOIST, HOIST_CAR, hoistY, hoistSettled } from "./sim/shops5.js";
const WHEEL_OUT = Math.hypot(HOIST_CAR.wheelU, HOIST_CAR.wheelV);

import { clearOf, sightBlocked, eyeOf, reachPoint } from "./sim/sim.js";
import { craneHome, penPlaces, SLING, COST } from "./sim/claw.js";
import { WEAR_SLING, CARRY_AT, trolleySpot, forkliftWorld, walled, GRAB_REACH, ItemState, type SimEvent } from "./sim/sim.js";
import { fitsPocket, autoPocket, LOOT, MATERIALS, type Material, DUCK, yieldText, kindOf, isBig } from "./sim/loot.js";
import { SIM_HZ, PLAYER, PLAYER_COLORS } from "../../shared/src/constants.js";
import { BUDGET } from "./budget.js";
import { motionNote, settings, updateSettings, onSettingsChange, type Settings } from "./settings.js";
import { deadlineBeat, depositCue } from "./mix.js";
import { BODY, body } from "./keepers.js"; import { aside } from "./render/world.js"; import { SCRATCH } from "./render/geo.js"; import { Slides, slideCue, type Bed } from "./slides.js"; import { DRAG, Drags, stuffOf } from "./drags.js"; import { Reactions, copVoice, keeperVoice, takeFor, type Cue } from "./reactions.js";
import { held, onVoice, ready, take, takesState, want, type Held, bringStreet, streetState, setInterior, runner, installAudioUnlock, whenAudioUnlocked, sfx, chargeTone, startTitleMusic, stopMusic, addTestClip, fileState, useRecorded, fromFile, musicState, isAudioUnlocked, sfxAt, sfxPlaced, sideOf, loudAt, ears, stopAllSfx, type Weight } from "./audio.js";
import { soundTest } from "./soundtest.js";
import { inFoliage, surfaceAt, underfoot } from "./sim/surface.js"; import { radiosIn } from "./sim/radio.js";
import { MenuScene, SHOTS, GAGS, MENU, type Sky } from "./menuscene.js";
import { THROW, PUNCH } from "./sim/tune.js";
import { mainMaterial } from "./sim/loot.js";
import { Feel } from "./feel.js";
import "./ui.css";

import { installSignals } from "./render/signals.js";
import { cityMap } from "./citymap.js";
import { artReady, boardPaper, createMap, type Pin } from "./foldmap.js";
import { shapeOf } from "./render/boardart.js";
import pinArt from "./art/pin.webp";
import { Buck, type Mood } from "./ui/buck.js"; import { cueFiles } from "./cues/player.js"; import { Premiere } from "./premiere.js"; import "./ui/premiere.css"; import { Air } from "./buck/air.js"; import { Score } from "./score.js"; import { CHASE, Music, SET } from "./dj.js"; import { Notices, type Rank } from "./ui/notices.js"; import { Moods, characterOf, type Character } from "./personality.js"; import { musicPage } from "./musicpage.js"; import { bringPack, packState } from "./pack.js"; import { Life, Scape, noisy, sirenLoud, zoneAt } from "./scape.js"; import { enginePitch } from "./mix.js"; import { voiceState } from "./buck/voice.js"; import { buckPage } from "./buck/page.js";
import { Hud, lootCard as lootCardHtml, wishRows, type HudState, type Wish } from "./ui/hud.js";
import { icon, money } from "./ui/icons.js";

import { nextStep, helps, Steady, type Facts, type Goal } from "./ui/guide.js";
import { SNARES, patchOf } from "./sim/snares.js";
import { atGate, gateAt, GATES, overLine } from "./sim/gates.js";
import { BankQueue } from "./ui/bankq.js";
import { Slip, slip } from "./ui/nicked.js"; import { CopGags } from "./copgags.js";
import { securityHtml, daveHtml, barryHtml, tricksHtml, tradeOffs } from "./ui/counter.js";
import { resultsHtml } from "./ui/results.js";
import { PARTY, CAPTIONS, scene as partyScene } from "./ui/party.js";
import { FINDS, GAGS as SURPRISES, findFace } from "./sim/finds.js"; import { RARITY } from "./sim/rarity.js";
import { goodsFrom, nightTag, offer as paysFor, stashValue, WEALTH, PRIVATE_SALE } from "./sim/wealth.js";
import { Stutter } from "./stutter.js";
import release from "./release.json";
import { Show, shot, sweepFor, type Sweep } from "./ui/show.js";
import { hauled, haulFrom, haulStep, onWheels, type Haul } from "./sim/haul.js";
import { benchmark,seed } from './benchmark.js'
import { route } from './route.js'
const q = new URLSearchParams(location.search);
const testing=q.get('benchmark')==='1'
const stutter = new Stutter(), npcTime = { physics: 0, npc: 0 };
let bench:ReturnType<typeof benchmark>|undefined, runRoute:ReturnType<typeof route>|undefined
let movedIntoSlide=false
let stopHost:(()=>void)|undefined
const $ = (id: string) => document.getElementById(id)!;
const hudUi = new Hud(); const bankQ = new BankQueue($("bankq")); let tillAt = -Infinity; bankQ.onSlip = () => { sfx.stampDown(); setTimeout(() => sfx.paper(), 140); }; // (RB43.2: the till rings once for the lot, as the first of it goes in)
const tour = q.has("tour") && q.has("solo") && MAP==="city";
const TEST = q.has("test");
/** (RB43.3) the television show before a match: for people always; in a test only if the link asks (`?show=1`) */
/** (RB43.5) Buck's voice in the tutorial: all of it is recorded. `?voice=0` on the host's link: written only, for everybody (to compare, and for the tests) */
const VOICED = q.get("voice") !== "0";
const SHOWS = q.has("show") ? q.get("show") !== "0" : !TEST && !q.has("bench");
const SHOT = q.has("shot");
const LAG = TEST ? (Number(q.get("lag")) || 0) / 2 : 0; // each end delays what it sends by half the round trip
if (q.has("night")) settings.night = q.get("night") !== "0"; // (a link can ask for day or night: this visit only)
/** the numbers (F3): off unless you ask, as in the old game */
let overlay = q.has("hud") ? q.get("hud") === "1" : settings.showFps;
installAudioUnlock();
import { nearBoxes, footSd } from "../../shared/src/arena.js";
const arena = yardArena();
let jumpHint = false;
// Use the same nearby solids as movement. Ignore floors and walls behind the player.
function checkClearance(eye: Eye | null) {
  jumpHint = false;
  view.proximity = 0;
  if (!eye) return;
  const {x, y, z, yaw} = eye, dx = Math.sin(yaw), dz = Math.cos(yaw);
  for (const b of nearBoxes(arena, x, z, 1.5)) {
    const top = b.y + b.h / 2 - y;
    if (top < 0.24 || b.y - b.h / 2 > y + 2.1) continue;
    const {d, nx, nz} = footSd(b, x, z);
    if (d > 1.4 || nx * dx + nz * dz > 0.42) continue;
    if (top < 1.03 && d < 0.68 && nx * dx + nz * dz < -0.7 && keys.has("KeyW")) jumpHint = true;
    if (top >= 0.65 || eye.pitch < -0.35 || eye.sliding)
      view.proximity = Math.max(view.proximity, Math.min(1, (1.4 - d) / 0.88));
  }
}
const view = await View.create($("view") as HTMLCanvasElement, settings.night, q.get("stream") !== "0");
const loadMs = performance.now();
/** (RB26.2) everything built and sent to the graphics card while the menu is up, so the first look round never stutters */
const warming = q.get("warm") === "0" ? Promise.resolve() : view.warm(["bandit", "bear", "keeper", "repair", "attendant", "posh", "guard", ...BEAT, ...BARE, "chief", "hiker", "dealer", "riot", "hivis", "rocker", "cashier", "manager", "driver", ...(MAP === "city" && ODDLY.on ? ODD_OUTFITS : []), ...(SQUARE ? ["penny", "steve", "dave", "barry"] as const : []), "w0", "w1", "w2", "w3", "w4", "w5", "w6", "w7", "w8", "w9", "w10", "w11", "w12", "w13", "w14", "w15", "w16", "w17", "w18", "w19"]).catch((e) => console.warn("warm-up:", e));
view.conesShown = q.get("cones") === "1" || /Top$/.test(q.get("cam") ?? ""); // what the staff can see: off unless asked for (V in play)
if (q.has("rare")) view.rareMode = (["A", "B", "C", "0"].includes(q.get("rare")!) ? q.get("rare") : "C") as "A" | "B" | "C" | "0"; // (comparing the loot highlights)
if (q.get("signs") === "0" && view.signMesh) view.signMesh.visible = false; // (a test view: do the displays read without their labels?)
if (q.get("roof") === "0" || /Top$|^map$|^block$/.test(q.get("cam") ?? "")) view.roofsShown = false; // plan views look down into the shops
if (q.has("sun")) settings.sunlight = q.get("sun") !== "0"; // (?sun=0: the flat look as it was, to compare)
view.setSunlit(settings.sunlight);
view.applyGraphics(settings.graphics);
/** (RB26.1) ?hour=18.3 holds the sky at that hour (pictures) */
let HOUR = q.has("hour") ? Number(q.get("hour")) : null;
/** (RB26.2) THE SKY LAB: a solo walk with the sun on a slider. `labMouse`: the mouse is on the panel, not looking round */
let skyLab: SkyLab | null = null, labMouse = false;
function freeLabMouse(on: boolean) {
  if (!skyLab || on === labMouse) return;
  labMouse = on; skyLab.free(on);
  if (on) { endCharge(false); ++captureRequest; resetFreeLook(); if (locked()) document.exitPointerLock(); } else grabMouse();
}
addEventListener("resize", () => { view.applyGraphics(settings.graphics); view.resize(); box.fit(); if (chart.open) chart.fit(shapeOf(innerWidth, innerHeight)); });

// ------------------------------------------------------------------------------------------------ the match
let host: HostSession | null = null;
let listening: Listening | null = null;
let session: ClientSession | null = null;
let roomCode = "";
let mode: "menu" | "host" | "join" | "solo" | "shot" = "menu";
let hostTickMs = 0;
let hostTick: (() => void) | null = null;
let reconnecting = false;
let ended = "";
/** (RB23.0) how many rounds a match is when people play (Blake: richest after the last round wins) */
const ROUNDS = 6;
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

/**
 * The clock. Normally the real one. The clip recorder (?clock=manual, tests only) steps it by hand, one sixtieth of a
 * second at a time, so a recording is frame-exact however slowly this machine draws.
 */
const MANUAL = TEST && q.get("clock") === "manual";
let vnow = 0;
const clockNow = () => (MANUAL ? vnow : performance.now());

/**
 * SPARRING DUMMIES: bandits played by the computer, so there's someone to punch, bowl over and throw things at when
 * you play on your own. They are ordinary players as far as the rules go (a seat, a fort, the same movement): each
 * one strolls round a patch of the yard, stops to look about, and gets back up when floored.
 */
interface Bot { s: ClientSession; t: number; home: { x: number; z: number }; goal: { x: number; z: number }; wait: number; script: Partial<RawInput> | null }
const bots: Bot[] = []; let patStocked = 0;
let spar = q.has("spar") && q.has("solo") && MAP === "city" && !tour;
const BOT_NAMES = ["Dummy Dave", "Punchbag Pat", "Wobbly Wes"];
function botStep(b: Bot) {
  const s = b.s;
  if (s.status !== "live") return;
  s.events.length = 0;
  const m = s.me;
  if (s.pre.phase === "tut" && b.t % 20 === 0 && s.pre.who.find((w) => w[0] === s.slot)?.[1] === 0) s.say("skip"); // (a practice dummy has seen the tutorial)
  if (b.script) { s.input({ mx: 0, mz: 0, yaw: m.yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...b.script }); return; }
  b.t++;
  const dx = b.goal.x - m.x, dz = b.goal.z - m.z, d = Math.hypot(dx, dz);
  if (d < 0.6) { if (b.wait <= 0) b.wait = 90 + ((b.t * 7) % 120); if (--b.wait <= 1) { const a = b.t * 0.37; b.goal = { x: b.home.x + Math.cos(a) * 3.5, z: b.home.z + Math.sin(a * 1.7) * 2.5 }; b.wait = 0; } }
  const yaw = d > 0.6 ? Math.atan2(dx, dz) : m.yaw + 0.01;
  s.input({ mx: 0, mz: d > 0.6 && m.knockT <= 0 ? 0.55 : 0, yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false });
}

function startHosting(online: boolean): Promise<void> {
  // (RB23.0) a MATCH: six rounds for people (about 33 minutes); none in the tests unless the link asks (`?rounds=`,
  // and for a quick look `?day=`, `?dark=`, `?prep=`, `?ready=` in seconds)
  const practice = spar && !online;
  const rounds = testing || practice || (skyLab && !online) ? 0 : q.has("rounds") ? Number(q.get("rounds")) | 0 : TEST ? 0 : ROUNDS;
  const num = (k: string) => (q.has(k) ? Number(q.get(k)) : undefined);
  // (RB35.1) which fort is whose is dealt out afresh: the host used to have the same corner every match (net/host.ts, `order`). `?seats=2,0,3,1` for a test
  const deal = () => { const l = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, seats = q.get("seats")?.split(",").map(Number);
  host = new HostSession({ order: seats ?? (testing || TEST || MANUAL || !online && spar || MAP !== "city" ? undefined : deal()), seed: testing ? seed : MANUAL ? 77 : (Date.now() & 0xffff) + 1, seatHoldS: Number(q.get("seathold")) || SEAT_HOLD_S, ...(rounds > 0 ? { match: { rounds, ...(SHOWS ? { show: { tut: q.has("tut") ? q.get("tut") !== "0" : settings.tutorial, voice: VOICED } } : {}), hold: online && !TEST || q.has("lobby") || SHOWS, prep: num("prep"), start: num("ready"), day: num("day"), night: num("dark") } } : {}) });
  const h = host;
  let last = performance.now(), acc = 0;
  // A separate solo drill. Dave uses the normal pickup, damage and ownership rules.
  let drillTick = 0;
  const preview=!online && !practice && (q.has("bowl")||q.has("bearly")) && q.has("solo") && !rounds && PLACED.find(s=>s.plan.id===(q.has("bearly")?"bearly":"bowl"));
  let arrived=false;
  const loadout = ["canned_beans", "power_drill", "rubber_chicken", "toaster"];
  const setUpDrill = () => {
    const bot = bots[0], sim = h.sim;
    const a = sim.players.get(0), b = sim.players.get(1);
    if (!a || !b || !bot || bot.s.status !== "live" || !session || session.status !== "live") return;
    if (!drillTick) {
      Object.assign(a.move, { x: 0, y: 0, z: 16, yaw: Math.PI });
      Object.assign(b.move, { x: 0, y: 0, z: 14.65, yaw: 0 });
      bot.script = { yaw: 0 };
      yaw = Math.PI; pitch = -0.14; yawSet = true;
    }
    if (drillTick % 10 === 0 && !b.move.knockT && !b.hits) {
      const it = sim.addItem(kindOf(loadout[drillTick / 10]), b.move.x, 0, b.move.z + 0.45);
      it.moved = sim.tick;
      bot.s.act("grab", it.id);
    }
    drillTick++;
  };
  const tick = () => { const t0 = performance.now();
    if(preview && !arrived && session?.status==="live"){
      const player=h.sim.players.get(session.slot);
      if(player){
        const [x,z]=toWorld(preview,preview.plan.W/2,-13);
        yaw=toYaw(0,1,preview);pitch=.18;yawSet=true;
        Object.assign(player.move,{x,z,yaw,pitch});Object.assign(session.me,{x,z,yaw,pitch});
        arrived=true;
      }
    }
    if (practice && drillTick < loadout.length * 10) setUpDrill();
    npcTime.npc = npcTime.physics = 0; if (!bench) h.sim.profile = npcTime;
    h.tick(); for (const b of bots) botStep(b);
    // (RB32: on your own, PUNCHBAG PAT and friends have a few things on their shelves by nightfall, so there is a fort to raid)
    if (bots.length && !TEST && h.sim.phase === "night" && patStocked !== timeOfDay(h.sim.tick).day) { patStocked = timeOfDay(h.sim.tick).day; for (const b of bots) if (b.s.slot >= 0) h.sim.stockUp(b.s.slot, ["power_drill", "cowbell", "garden_gnome", "toolbox"].map(kindOf), 4), h.sim.snares[b.s.slot] = 1 << ((patStocked - 1) % 4), h.sim.fortRev++; }
    { const d = performance.now() - t0, g = stutter.bag; g.host += d; g.steps++; if (d > g.hostWorst) g.hostWorst = d; g.npc += bench ? 0 : npcTime.npc; }
    if(bench){bench.timings.host+=performance.now()-t0;bench.timings.ticks++} hostTickMs += (performance.now() - t0 - hostTickMs) * 0.05; };
  hostTick = tick;
  if (!MANUAL) stopHost=backgroundTimer(1000 / 60, () => {
    const now = performance.now();
    if (stopped()) { last = now; acc = 0; return; }
    acc = Math.min(acc + (now - last), 250); last = now;
    while (acc >= 1000 / 60) { tick(); acc -= 1000 / 60; }
  });
  const [mine, theirs] = memoryPair(); // the host is a player too, on a link with no wire in it
  h.accept(theirs);
  attach(mine);
  // on your own: one dummy to spar with, unless the link says otherwise (?bots=0..3). Never in a room with friends.
  if (!TEST && !q.has("weather")) WEATHER.force = settings.weather; // (RB43) whoever makes the room chooses its weather, and everybody is told
  const foes = testing || online || skyLab || practice || preview || MAP !== "city" ? 0 : q.has("rivals") ? Math.max(0, Math.min(3, Number(q.get("rivals")) || 0)) : TEST || q.has("bots") || !rounds || !settings.rivals ? 0 : 3;
  if (foes) h.rivals = { n: foes, skill: (["easy", "easy", "usual", "sharp"] as const)[q.has("skill") ? Number(q.get("skill")) & 3 : settings.rivals] }; // (RB34: a proper match on your own)
  const nBots = foes ? 0 : testing ? 3 : online || skyLab ? 0 : practice ? 1 : Math.max(0, Math.min(3, q.has("bots") ? Number(q.get("bots")) || 0 : TEST ? 0 : 1));
  for (let i = 0; i < nBots; i++) {
    const [a, b] = memoryPair();
    h.accept(b);
    const home = { x: YARD.duckHome.x + 5.5 + i * 1.5, z: YARD.duckHome.z - 4 - i * 3.5 }; // (clear of the plinth, the stalls and the banana peels)
    const seat = (): ClientSession => { const c = new ClientSession(a, arena, { name: BOT_NAMES[i] }, clockNow); c.onRematch = () => { bots[i].s = seat(); }; return c; };
    bots.push({ s: seat(), t: i * 50, home, goal: { ...home }, wait: 0, script: null });
  }
  if (!online) return Promise.resolve();
  return hostListen((l) => h.accept(l), LAG).then((ls) => { listening = ls; roomCode = ls.code; });
}

/** (RB38.1, RB38.2) your seat, for the window you open next (seat.ts) */
const seats38 = new Seats(boxOf(() => sessionStorage), boxOf(() => localStorage), (navigator as { locks?: SeatLocks }).locks);
function boxOf(at: () => Storage): SeatBox { return { getItem: (k) => at().getItem(k), setItem: (k, v) => at().setItem(k, v), removeItem: (k) => at().removeItem(k) }; }
const leaving = (gone: boolean) => { if (session?.status === "live" && mode === "join" && roomCode) seats38.shut(roomCode, session.token, gone); };
addEventListener("pagehide", () => leaving(true)); addEventListener("pageshow", (e) => { if ((e as PageTransitionEvent).persisted) leaving(false); });
function attach(link: Link, token?: string, spares: string[] = []) {
  const s = new ClientSession(link, arena, { name: name(), token, spares }, clockNow);
  session = s;
  s.onStatus = (st) => {
    if (st === "live") { reconnecting = false; if (roomCode && mode === "join") seats38.sat(roomCode, s.token); if (mode === "join" && !s.back && token) toast("Your old seat had gone. You're a new bandit.", "#ffcf3a", "dizzy"); }
    else if (st === "full") { if (roomCode) seats38.none(roomCode); ended = "That yard is full (4 bandits)."; }
    else if (st === "closed" && mode === "join" && session === s && !ended) void reconnect(s.token || token || "", s.token ? [] : spares);
  };
  if (!link.open && mode === "join" && !ended) void reconnect(token || "", spares); // (RB38.2: it went down between opening and here)
  s.onRematch = () => { if (session !== s) return; freshMatch(); attach(link, s.token); if (!TEST && !locked()) { grabMouse(); toast("ANOTHER ROUND! Click to play.", "#ffcf3a", "moneybag"); } }; // (RB30: the same room, the same link, a new match)
}

/** (RB30) ANOTHER MATCH in the same page: everything this machine remembers about the last one is forgotten here (what the host knows is all new too) */
const copGags = new CopGags(); let radioAt = 9000, sighted = 0, soonAt = 0, puffed = 0;
function freshMatch() { hushScrapes(); keeping.clear(); sprays.clear(); says.clear(); beds.clear(); hauledAt.clear(); haulSound.clear(); premiere.reset(); odds.reset(); copGags.clear(); hotAt = -1e9; steady.clear(); dusk = 0; raidAt = -1; alarmAt = -Infinity; chase = null; patStocked = 0;
  resumeAsk(false); endParty(false); show("results", false); resultsOn = false; document.body.classList.remove("ended");
  resetArena(arena); walkers.reset(); closeLock(); box.hide(); chart.hide(); pin = null; peeled = false; openShop(false); endCharge(false); keys.clear();
  builds.length = shelves.length = landings.length = flying.length = 0; feet.clear(); notices.clear(); drawnNotes.clear(); moods.clear(); $("toasts").replaceChildren(); showTip(null);
  for (const o of [cartDraw, pcarDraw] as Record<number, unknown>[]) for (const k of Object.keys(o)) delete o[Number(k)];
  Object.assign(crane, craneHome()); craneLeave = false; newsroom?.clear(); air.reset(); score.reset(); dj.reset(); hitAt = tookAt = -1e9; scape.reset(); motorsOff(); nicked.clear(); matches++; hudUi.reset(); stutter.reset();
  for (const k of Object.keys(did) as (keyof typeof did)[]) did[k] = false;
  track = noTrack(); wasReady = false; trackLevel = 0;
  warned = readyShown = 99; lastBeat = -1; lastDeposit = lastStart = 0; nightShown = null; clockShown = false; chimed = ""; leader = -1; leadAt = 0; paSaid = -1; kos = 0; lastHits = 0; lastFuse = -1; gearSeen = 0;
  carClock.tick = -1; wheelYaw = null; yawSet = false; spectate = null; haulMine = undefined; haulSeen.id = 0; haulSound.clear(); airMine = ""; airBeep = 0; ampUntil = 0; ended = ""; acc = 0;
}

async function join(code: string) {
  roomCode = code.trim().toUpperCase();
  const had = await seats38.offer(roomCode); // (asked first: once the line is open it is used at once. Offering forgets nothing)
  // (RB38.2: the room is there but the line to it didn't open: that used to be that, on the first try. Three goes, like anybody who has been in already gets)
  let link: Link | null = null; for (let n = 1; !link; n++) try { link = await joinHost(roomCode, LAG, n < 3 ? 12000 : 20000); } catch (e) { if (n >= 3 || !/timed out|connection to the host failed/i.test(String((e as Error)?.message ?? e))) throw e; }
  attach(link, had.token, had.spares);
}

/** The wire dropped: keep trying to get our seat back for as long as the host holds it. */
async function reconnect(token: string, spares: string[] = []) {
  if (reconnecting) return;
  reconnecting = true;
  const until = performance.now() + SEAT_HOLD_S * 1000;
  while (reconnecting && performance.now() < until) {
    try { attach(await joinHost(roomCode, LAG, 8000), token || undefined, spares); return; }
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
view.blind = TEST && q.get("draw") === "0";
const canvas = view.renderer.domElement;
const playing = () => mode === "host" || mode === "join" || mode === "solo";
const locked = () => document.pointerLockElement === canvas;
/** the mouse has been ours before, in this page; and "CLICK TO RESUME" is up */
let everLocked = false, askResume = false;
function resumeAsk(on: boolean) { if (on === askResume) return; askResume = on; if (on) $("click-resume").querySelector("span")!.textContent = mode === "solo" ? "The clock is waiting for you." : "The match is still running!"; $("click-resume").classList.toggle("hidden", !on); if (on) { if (!premiere.on) keys.clear(); endCharge(false); } }
let freeLook = false, captureRequest = 0, edgeTurn = 0, edgePitch = 0;
/** (RB44, Blake's recording) ON YOUR OWN, THE CLOCK STAYS STOPPED UNTIL THE MOUSE IS YOURS AGAIN. CONTINUE used to start it at once, while the browser (which waits a moment after ESCAPE) was still asking for another click: seconds of the round went by with nobody at the wheel.
 *  `regain`: CONTINUE has been pressed, and we are asking for the mouse. With friends the match never stops for one of you, and the card says so */
let regain = false; const stopped = () => mode === "solo" && (paused || ((regain || askResume) && !locked() && !freeLook));
function resetFreeLook() {
  freeLook = false;
  edgeTurn = edgePitch = 0;
  canvas.style.cursor = "";
}
canvas.addEventListener("mouseleave", () => { edgeTurn = edgePitch = 0; });
function fallbackLook(request: number) {
  if (box.open || chart.open || shopOpen || request !== captureRequest || locked() || paused || freeLook || !playing() || ended || spectate || TEST) return;
  // (RB31.3) this browser does hand the mouse over, only not just now (Brave and Chrome wait a moment after ESCAPE): one click, which does nothing else
  if (everLocked || navigator.userActivation?.isActive === false) { resumeAsk(true); regain = false; return; } // (RB43.4: nor to somebody who hasn't clicked lately: a friend at the countdown, which the host began)
  freeLook = true; regain = false;
  canvas.style.cursor = "none";
  toast("Move the mouse to look. Esc for menu.", "#ffcf3a");
}
document.addEventListener("pointerlockerror", () => fallbackLook(captureRequest));
/** (RB31) what this player is tracking: theirs alone, never sent, forgotten when a new match begins */
let track: Track = noTrack(), wasReady = false, trackLevel = 0;
const box=createBox({ close: ()=>putAway(), track: () => track, setTrack: (t) => { track = t; hudT = -Infinity; }, wear: (id, on) => wearIt(id, on), sew: () => { const n = slingAt(); if (n >= 0) session?.act("spot", n); }, craft: () => { session?.act("craft"); }, sound: (what) => { if (what === "page") sfx.insert(); else if (what === "pick") sfx.pick(); else sfx.stampDown(); } });
// ---- (RB31.3) WHAT IS IN YOUR HANDS. The folder (box), the map (chart) or neither: these two say what is WANTED up, and the board follows (render/held.ts).
/** your own pin on the map: yours alone, never sent, and no business of the wishlist's or the quest arrow's */
let pin: Pin | null = null;
const chart = createMap({ close: () => putAway(), pin: (p) => { pin = p; hudT = -Infinity; }, after: () => { track = { ...track, errand: track.errand === "hot" ? null : "hot" }; hudT = -Infinity; }, sound: (what) => { if (what === "pencil") sfx.pencil(); else if (what === "rub") sfx.paper(); else sfx.pick(); } });
const upNow = () => (box.open ? (box.mode === "inspect" ? "folder" as const : "till" as const) : chart.open ? "map" as const : "none" as const);
/** can a board come up now? If not, say why once: the moment isn't lost, and nothing is dropped or cancelled */
function handsFree(): boolean {
  if (!session || session.status !== "live" || session.slot < 0 || session.over || paused || ended || spectate || onAir() || operating() || lockUi.open || party || resultsOn) return false;
  const no = session.me.knockT > 0 ? "Not from down there." : jailLeft() > 0 ? "They've taken your folder. And your belt." : session.inv.push === FORK_ID ? "Both hands on the wheel!" : chargeAt ? "Finish what you're doing first." : "";
  if (no) { sfx.full(); toast(no, "#ffcf3a", "hand"); } return !no;
}
/** the board is coming up: the pointer is free, a held attack is let go, your feet carry on */
function boardUp() { resumeAsk(false); endCharge(false); ++captureRequest; resetFreeLook(); openShop(false); hudT = -Infinity; if (locked()) document.exitPointerLock(); }
function showBox(look = false) {
  if (!handsFree()) return; if (chart.open) chart.hide(); if (!look) keys.clear();
  boardUp(); portraits.after = performance.now() + 260; box.show(look);
}
/** the board's own noises, as it moves: each once an opening. The very first time in a match the old tape gives up properly */
let peeled = false;
view.heldUp.paper = boardPaper; view.heldUp.when = artReady;
view.heldUp.onSound = (what) => {
  const map = view.heldUp.kind === "map";
  if (what === "lift") sfx.boardLift(); else if (what === "hinge") sfx.hinge(); else if (what === "fold") sfx.mapFold(); else if (what === "settle") { if (map) sfx.mapSnap(); else sfx.boardStop(); }
  else if (what === "flick") { if (peeled) sfx.tapeFlick(); else { peeled = true; sfx.tapePeel(); } } else if (what === "away") { if (map) sfx.mapFold(); else sfx.boardAway(); } else sfx.boardLift();
};
/** the page lies on the board: seen only once the board is flat, gone before it moves */
let pageSeen = -1;
function layPage() {
  const h = view.heldUp; document.body.classList.toggle("boxed", box.open || chart.open || h.hold.w > 0.45); const up = upNow(), r = h.kind === up && up !== "none" ? h.reveal : 0, on = h.kind !== "none" ? h.reveal : 0; if (h.kind === "none") chart.gone();
  const k = r + (up === "map" ? 10 : up === "none" ? on / 2 + 20 : 0); if (k === pageSeen) return; pageSeen = k; box.reveal(up === "folder" || up === "till" ? r : up === "none" && h.kind !== "map" ? on : 0); chart.el.style.opacity = String(up === "map" ? r : up === "none" && h.kind === "map" ? on : 0); chart.el.style.pointerEvents = up === "map" && r > 0.5 ? "" : "none";
}
/** (RB43.1) arms folded, leaning back, very pleased with himself */
/** (RB43.8) what each shopkeeper has been up to, as this screen has seen it: for his body language (keepers.ts). `known` = who he has caught at it, this match */
const keeping = new Map<number, { mode: number; at: number; leapt: number; after: number; known: Set<number>; here: number; came: number }>(), keep = (i: number) => { let k = keeping.get(i); if (!k) keeping.set(i, (k = { mode: -1, at: -99, leapt: -99, after: -1, known: new Set(), here: -1, came: 0 })); return k; };
const posed = new Map<number, Parameters<typeof body>[0]>(); /* (the pictures) */
function keeperPose(i: number, d: DrawPlayer, mode: number) {
  const f = posed.get(i); if (f) return body(f, frameT);
  const s = session!; if ((d.x - s.me.x) ** 2 + (d.z - s.me.z) ** 2 > 34 * 34) return undefined; const k = keep(i); if (k.mode !== mode) { k.mode = mode; k.at = frameT; }
  let who = -1, bd = mode === 1 ? 30 : BODY.near, turn = 0, loaded = false; for (const p of lastSeen) { if (!p.connected || (mode === 1 && k.after >= 0 && p.slot !== k.after)) continue; const me = p.slot === s.slot, x = me ? s.me.x : p.x, z = me ? s.me.z : p.z, q = Math.hypot(x - d.x, z - d.z); if (q >= bd || Math.abs((me ? s.me.y : p.y) - d.y) > 1.6) continue; const w = aside(d.yaw, x - d.x, z - d.z); if (mode === -1 && (Math.abs(w) > BODY.round || walled(arena, d.x, d.z, x, z, 1.4))) continue; who = p.slot; bd = q; turn = w; loaded = me ? s.inv.held > 0 && isBig(s.itemKind(s.inv.held)) : !!p.held; }
  if (who !== k.here) { k.here = who; k.came = frameT; } return body({ mode, since: frameT - k.at, speed: d.speed, leapt: frameT - k.leapt, you: who < 0 ? null : { d: bd, turn, loaded, knows: k.known.has(who) ? frameT - k.came : -1 } }, frameT);
}
const GLOATING = { mood: "pleased" as const, arms: [-0.95, -0.55, -1.05, -0.55] as [number, number, number, number], lean: -0.12 };
/** (RB43.1) over a thing a shopkeeper is standing on guard over: how long is left, and what to do about it. Only when it is near enough to matter to you; the words only for whoever lost it, or stands right there */
const keptV = new THREE.Vector3(); let keptShown = "", keptMine = 0;
function keptTag(s: ClientSession) {
  view.kept.clear(); let best: { x: number; y: number; z: number; left: number; d: number; id: number } | null = null;
  for (const q of s.staff.values()) if (q.mode === 5 && q.prize) { view.kept.add(q.prize); const it = s.items.find((i) => i.id === q.prize); if (!it) continue; const d = Math.hypot(it.x - s.me.x, it.z - s.me.z), left = Math.max(0, (q.left ?? 0) - (clockNow() - q.at) / 1000); if (d < 14 && (!best || d < best.d)) best = { x: it.x, y: it.y + Math.min(1.9, LOOT[it.kind].size[1] + 0.35), z: it.z, left, d, id: it.id }; }
  const el = $("kept"); let key = ""; if (best && !shopOpen && !box.open && !chart.open && !spectate && !party && !s.over) { keptV.set(best.x, best.y, -best.z).project(view.camera); if (keptV.z < 1 && Math.abs(keptV.x) < 0.94 && Math.abs(keptV.y) < 0.9) key = `${Math.ceil(best.left)}|${best.id === keptMine || best.d < 4 ? 1 : 0}`; }
  if (key !== keptShown) { if (!!key !== !!keptShown) el.classList.toggle("hidden", !key); if (key) { el.querySelector("b")!.textContent = key.split("|")[0]; el.classList.toggle("quiet", key.endsWith("0")); } keptShown = key; }
  if (key) { el.style.setProperty("--left", String(Math.min(1, best!.left / STAFF.gloat))); el.style.transform = `translate(${Math.round((keptV.x * 0.5 + 0.5) * innerWidth)}px, ${Math.round((0.5 - keptV.y * 0.5) * innerHeight)}px) translate(-50%, -100%)`; }
}
/** where your own pin stands in the street */
const pinV = new THREE.Vector3(); let pinShown = "";
function pointPin(s: ClientSession) {
  const el = $("pinway"), d = pin ? Math.hypot(pin.x - s.me.x, pin.z - s.me.z) : 0; if (pin) pinV.set(pin.x, 2.6, -pin.z).project(view.camera);
  const on = !!pin && d > 4 && pinV.z < 1 && Math.abs(pinV.x) < 0.96 && Math.abs(pinV.y) < 0.9 && !shopOpen && !box.open && !chart.open && !spectate && !party && !s.over, key = on ? String(Math.round(d)) : "";
  if (key !== pinShown) { if (!!key !== !!pinShown) el.classList.toggle("hidden", !key); if (key) el.innerHTML = `<img src="${pinArt}" alt=""><span>${key} m</span>`; pinShown = key; }
  if (on) el.style.transform = `translate(${Math.round((pinV.x * 0.5 + 0.5) * innerWidth)}px, ${Math.round((0.5 - pinV.y * 0.5) * innerHeight)}px) translate(-50%, -100%)`;
}
let mapAt = 0, mapHeld = false;
function showMap(at = performance.now()) { if (MAP !== "city" || !handsFree()) return; if (box.open) box.hide(); boardUp(); mapAt = at; mapHeld = true; chart.show(shapeOf(innerWidth, innerHeight)); }
/** down it goes, and back to the game (a browser that won't take the mouse back is told how: a click) */
function putAway(quiet = false) { const was = box.open || chart.open; box.hide(); chart.hide(); if (!was || quiet) return; hudT = -Infinity; if (playing() && !paused && !ended) grabMouse(); }
/** (RB38.1) THE NEWS IS ON: everybody stands still and watches. Nothing you press does anything (the host wouldn't have it either), but a key you're holding when the morning comes counts from then */
/** (RB43.1) BUCK BOXLEY. There is only one of him: he sits in the corner of a card under the clock, or at the desk on the round-up */
const buck = new Buck(Air.mouth), show38 = new Show($("show"), buck, (c) => air.stageOf(c), () => air.tuning.el); const sweeps: Sweep[] = []; const airLook = { x: 0, z: 0 }; let airCam: number[] | null = null, airMine = "", airBeep = 0;
const onAir = () => show38.on;
/** (RB43.3) THE SHOW BEFORE THE MATCH: the tutorial, READY, the countdown (src/premiere.ts). Once it is GO the confetti is all that is left of it */
const premiere = new Premiere($("pre"), { view, colours: PLAYER_COLORS, session: () => session, grab: () => { if (!freeLook) grabMouse(); }, release: () => { if (locked()) document.exitPointerLock(); }, merchants: () => { for (const d of merchants?.draw ?? []) if (d.key !== undefined) view.cue(d.key, "cheer"); },
  aim: (a, b) => { yaw = a; pitch = b; yawSet = true; }, lobby: () => ({ host: host?.show ?? null, code: roomCode }), leave: () => { location.href = location.pathname; },
  start: () => { if (host && holding() && !CLOCK.pre) { sfx.confirm(); host.begin(); } }, tutorial: () => { if (host?.show && holding() && !CLOCK.pre) { host.show.tut = !host.show.tut; updateSettings({ tutorial: host.show.tut }); sfx.uiBack(); } },
  opening: (left) => dj.go(left, session?.pre.id ?? 0),
  launched: () => { lastT = clockNow(); hudT = -Infinity; score.mind.kick(clockNow() / 1000); dj.launched(clockNow() / 1000); sfx.bigShot(); sfx.crash(0.8); setTimeout(() => sfx.cash(), 220); for (let k = 0; k < 2; k++) setTimeout(() => { for (const d of merchants?.draw ?? []) if (d.key !== undefined) view.cue(d.key, "cheer"); }, k * 1300); if (!locked() && !freeLook && !TEST) grabMouse(); } });
addEventListener("keydown", (e) => { if (!premiere.on || paused || (!playing() && !premiere.replay) || e.ctrlKey || e.metaKey || e.altKey || ["Escape", "F3", "F5", "F8", "F11", "F12"].includes(e.code) || (e.target as HTMLElement)?.tagName === "INPUT") return; if (FEET.has(e.code) && premiere.part !== 5) keys.add(e.code); /* (held from before GO, they count from GO) */ if (premiere.key(e)) { if (e.code !== "F5") e.preventDefault(); e.stopImmediatePropagation(); } }, true);
/** (RB43) it is your fort on the television, and you may run about in it (the host says so too: sim/broadcast.ts `onShow`) */
const starring = (): boolean => !!session?.latest && session.starring(); let airStar = { x: 0, z: 0, slot: -1, yaw: 0 }; const STAR_KEYS = new Set(["Space", "KeyC", "KeyQ"]);
addEventListener("keydown", (e) => { if (!onAir() || paused || e.code === "Escape" || e.code === "F8" || e.code === "F3") return; if (e.code === "Tab") e.preventDefault(); if (FEET.has(e.code) || (starring() && STAR_KEYS.has(e.code))) { keys.add(e.code); if (e.code === "Space") e.preventDefault(); } e.stopImmediatePropagation(); }, true);
function airFrame(s: ClientSession, tod: ReturnType<typeof timeOfDay>) {
  const b = s.tnn, on = !!b && tod.phase === "prep" && b.round === tod.day && !s.over && mode !== "menu" && s.status === "live"; airCam = null;
  if (!on) { if (onAir()) { show38.hide(); document.body.classList.remove("onair"); hudT = -Infinity; airMine = ""; } return; }
  if (!onAir()) { if (box.open || chart.open) putAway(true); if (shopOpen) openShop(false); if (lockUi.open) lockUi.stop(); endCharge(false); if (!locked() && !paused && !freeLook && !TEST) grabMouse(); document.body.classList.add("onair"); airBeep = 0; buck.still = settings.stillHands || settings.reducedMotion; sfx.tnn(true); }
  const tick = s.latest?.tick ?? b.at, { part, fresh } = show38.step(b, tick, clockNow(), PLAYER_COLORS, s.slot, airMine), r = part.part === "report" ? b.reports[part.i] : null, who = r ? r.slot : part.part === "open" ? b.reports[0].slot : b.lead, f = YARD.forts[who];
  sweeps[who] ??= sweepFor(arena, f, FORT_AT[who].yaw, (x1, y1, z1, x2, y2, z2) => sightBlocked(arena, x1, y1, z1, x2, y2, z2)); const lv = s.forts[who] ?? 1;
  airCam = shot(sweeps[who], f, r ? part.t / b.per : part.part === "open" ? 0 : 1, settings.reducedMotion, 0.2 + lv * 0.3, view.camera.aspect);
  { const w = players.find((x) => x.slot === who); if (w && airCam) { const lens = Math.atan2(airCam[0] - w.x, airCam[2] - w.z), dx = w.x - airStar.x, dz = w.z - airStar.z, moved = Math.hypot(dx, dz); if (airStar.slot !== who) airStar = { x: w.x, z: w.z, slot: who, yaw: lens }; // (they know where the camera is; and when they run about they face the way they run)
      const to = moved > 0.02 && moved < 1.5 && w.speed > 0.6 ? Math.atan2(dx, dz) : w.speed > 0.6 ? airStar.yaw : lens; airStar.yaw += Math.atan2(Math.sin(to - airStar.yaw), Math.cos(to - airStar.yaw)) * 0.25; w.yaw = airStar.yaw; if (moved > 0.02) { airStar.x = w.x; airStar.z = w.z; }
      airLook.x += (w.x - f.x - airLook.x) * 0.06; airLook.z += (w.z - f.z - airLook.z) * 0.06; airCam[3] += airLook.x * 0.4; airCam[5] += airLook.z * 0.4; } }
  { const c = part.part === "open" ? b.clip : r?.clip; if (fresh && c) air.remark(c, `${b.round}:${part.part}:${part.i}`, r ? b.per - part.t : 99, !r); }
  if (fresh && r) { sfx.paper(); if (r.money > 0 || r.best >= 0) setTimeout(() => { if (onAir()) view.cue(r.slot, "cheer"); }, 900); }
  if (fresh && part.part === "close") sfx.tnn(false);
  const left = Math.ceil(part.left); if (part.part === "close" && left <= 3 && left > 0 && airBeep !== left) { airBeep = left; sfx.beep(0.8); }
}
/** the keys that walk you about still do, with a board in your hands */
const FEET = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight"]);
addEventListener("keydown", (e) => {
  if (!chart.open) return; e.stopImmediatePropagation(); if (e.code === "Tab" || e.code === "Escape" || e.code === "KeyM") e.preventDefault(); if (e.repeat) return;
  if (e.code === "Escape" || e.code === "KeyM") putAway(); else if (e.code === "Tab") showBox(true); else if (FEET.has(e.code)) keys.add(e.code); else if (e.code === "KeyR" || e.code === "Home") chart.el.querySelector<HTMLElement>('[data-m="me"]')?.click(); else chart.key(e);
}, true);
// (held down and let go, the map is only a glance, as it always was; tapped, it stays up)
addEventListener("keyup", (e) => { if (e.code === "KeyM" && mapHeld) { mapHeld = false; if (chart.open && view.heldUp.kind === "map" && view.heldUp.reveal === 1 && e.timeStamp - mapAt > 420) putAway(); } });
addEventListener("keydown",e=>{
 if(!box.open)return;
 e.stopImmediatePropagation();
 if(e.code==="Tab"||e.code==="Escape"){e.preventDefault();if(!e.repeat)putAway()}
 else if(e.code==="KeyM"){if(!e.repeat)showMap(e.timeStamp)}
 else if(FEET.has(e.code)&&box.mode==="inspect"){keys.add(e.code)}
 else box.key(e);
},true);
function grabMouse() {
  if(box.open||chart.open||shopOpen||labMouse||resultsOn)return;
  if (tour && spectate) return;
  if (TEST) return;
  if (locked() || paused) return;
  canvas.focus({preventScroll:true});
  const request = ++captureRequest;
  const refused = () => fallbackLook(request);
  setTimeout(refused, 650);
  try { (canvas.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(refused); } catch { refused(); }
}
function pause(on: boolean) {
  if (on) { resumeAsk(false); putAway(true); ++captureRequest; resetFreeLook(); }
  paused = on; regain = !on && mode === "solo" && !TEST && !locked() && !ended && !spectate && !resultsOn && !party;
  if (on) { motorsOff(); scape.hush(0.25); air.halt("paused"); hushScrapes(); } // (RB43.2: the jingle, the voice, the words and the picture, together)
  if (!on) lastT = clockNow();
  $("pause").querySelector("h2")!.textContent = mode === "solo" ? "PAUSED" : "PAUSED-ISH";
  if (on) { keys.clear(); endCharge(false); }
  $("pause").classList.toggle("hidden", !on);
  $("pause-note").textContent = mode === "solo" ? "Clock stopped. Even the getaway driver is on break." : "The game keeps running for everyone else.";
  $("btn-pause-copy").classList.toggle("hidden", !roomCode);
}
canvas.addEventListener("wheel", (e) => { if (skyLab && playing() && !paused) { e.preventDefault(); skyLab.wheel(e.deltaY); } }, { passive: false });
canvas.addEventListener("click", () => { const asked = askResume; resumeAsk(false); if (asked && mode === "solo" && !TEST) regain = true; if (labMouse && !paused) { freeLabMouse(false); return; } if (playing() && !paused && !freeLook) grabMouse(); });

// ---- fists and throws. LEFT CLICK: hands empty = a punch; something in your hands = hold to wind up, let go to throw.
let chargeAt = 0, chargeBy: "mouse" | "key" | "fist" | "" = "", stopTone: (() => void) | null = null;
const chargeNow = () => (chargeAt ? Math.min(1, (clockNow() - chargeAt) / 1000 / (chargeBy === "fist" ? PUNCH.chargeTime : THROW.chargeTime)) : -1);
let fists = 0;
function startFist() {
  if (chargeAt || !session?.canPunch()) return;
  chargeAt = clockNow() || 0.001;
  chargeBy = "fist";
  session.windFist(true);
}
function startCharge(by: "mouse" | "key") {
  if (!session || chargeAt || session.throwable(by === "key") < 0) return;
  chargeAt = clockNow(); chargeBy = by;
  stopTone = chargeTone();
}
function endCharge(release: boolean) {
  if (!chargeAt) return;
  const c = chargeNow(), s = session;
  chargeAt = 0; stopTone?.(); stopTone = null;
  const by = chargeBy;
  chargeBy = "";
  $("charge").style.display = "none";
  $("charge").classList.remove("fist");
  chargeShown = -1;
  if (by === "fist") {
    if (!release || !s || !punchNow(c >= 1)) s?.windFist(false);
    return;
  }
  if (!release || !s) return;
  if (s.throwIt(c, yaw, pitch, by === "key")) { view.cue(s.slot, "throw"); feel.threw(c); }
}
function punchNow(heavy = false) {
  const s = session;
  if (!s || !s.punch(yaw, heavy)) return false; fists++;
  view.cue(s.slot, "punch", heavy);
  feel.punchOut(view.fistSide, heavy);
  return true;
}
canvas.addEventListener("mousedown", (e) => {
  if (party) { if ((clockNow() - party.at) / 1000 > PARTY.grace) endParty(true); return; }
  if(operating())return;
  if (e.button === 2 && chargeAt) { endCharge(false); return; } // (RB33.1: changed your mind? Right click, and you keep hold of it)
  if (onAir()) { if (!locked() && !paused && !freeLook) grabMouse(); return; }
  if (premiere.on) { if (premiere.counting && !locked() && !paused && !freeLook) grabMouse(); return; } // (RB43.4: before GO a click is not a punch, nor the beginning of one)
  if (e.button !== 0 || !playing() || paused || spectate || (!locked() && !freeLook) || !session) return;
  if (lockUi.open) { lockUi.key("Mouse0"); return; }
  if (shopOpen || performance.now() - shutAt < 250) return; // (RB28: a click while you're shopping never throws a punch; nor does the one that shuts the menu)
  { const w = heldTrick(); if (w && (w.id === "chicken" || w.id === "horn")) { session.sendAct("use", yaw); return; } } // (a chicken or a horn: the click IS its one use)
  if (session.inv.held) startCharge("mouse"); else startFist();
});
addEventListener("mouseup", (e) => { if (e.button === 0 && (chargeBy === "mouse" || chargeBy === "fist")) endCharge(true); });
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("pointerlockchange", () => {
  if(box.open||chart.open||shopOpen||labMouse){if(locked())document.exitPointerLock();return}
  if (resultsOn || party) return; if (premiere.on && !locked()) return; /* (RB43.3: let go of on purpose, to click) */
  if (locked()) {
    everLocked = true; regain = false; resumeAsk(false);
    if (paused || spectate) { document.exitPointerLock(); return; }
    resetFreeLook();
  } else if(operating()){releaseClaw();fallbackLook(captureRequest)} else if (playing() && !TEST && !ended && !spectate && !freeLook) pause(true);
});
addEventListener("mousemove", (e) => {
  if (!playing() || ended || paused || spectate || onAir() || (!locked() && !freeLook)) return;
  // Some embedded browsers deny pointer lock. Use ordinary mouse motion, with
  // continued turning at the screen boundary where motion stops.
  edgeTurn = freeLook && !lockUi.open ? (e.clientX <= 2 ? -1 : e.clientX >= innerWidth - 3 ? 1 : 0) : 0;
  edgePitch = freeLook && !lockUi.open ? (e.clientY <= 2 ? -1 : e.clientY >= innerHeight - 3 ? 1 : 0) : 0;
  if (lockUi.open) { lockUi.mouse(e.movementX, e.movementY); return; } // (picking the cell's lock: the mouse moves the pick, not your head)
  // (a browser sometimes reports one huge jump as the mouse is captured: drop it, as the old game does)
  const dx = Math.abs(e.movementX) > 400 ? 0 : e.movementX, dy = Math.abs(e.movementY) > 400 ? 0 : e.movementY;
  const k = 0.0022 * settings.mouseSensitivity, lim = Math.PI / 2 - 0.05;
  yaw += dx * k;
  pitch = Math.max(-lim, Math.min(lim, pitch - dy * k * (settings.invertY ? -1 : 1)));
});
addEventListener("keydown", (e) => {
  if(testing)return
  if ((e.target as HTMLElement)?.tagName === "INPUT") return;
  if (e.code === "F3" || e.code === "F4" || e.code === "Tab") e.preventDefault();
  if (e.code === "F4" && !e.repeat && !e.altKey) { updateSettings({ sunlight: !settings.sunlight }); toast(settings.sunlight ? "NEW LIGHTING" : "OLD LIGHTING", "#ffcf3a"); return; }
  if (e.repeat) return;
  if (e.code === "F8") { e.preventDefault(); void copyStutters(); return; }
  if (e.code === "F3") { overlay = !overlay; updateSettings({ showFps: overlay }); return; }
  if(operating() && !paused){
    if(e.code==="Escape"||e.code==="KeyE"){releaseClaw();return}
    if(e.code==="Space"){e.preventDefault();if(!crane.phase)session?.act("crane",9);return}
    keys.add(e.code);return;
  }
  if (party) { if ((clockNow() - party.at) / 1000 > PARTY.grace) endParty(true); return; }
  if (resultsOn) return;
  if (e.code === "Enter" && !e.repeat && host && holding() && !CLOCK.pre && playing() && !paused) { sfx.confirm(); host.begin(); return; }
  if (e.code === "Escape" && shopOpen && playing() && !paused) { e.preventDefault(); openShop(false); return; } // (Escape at a counter shuts the counter, not the game)
  if (e.code === "Escape" && playing() && !locked() && !TEST) { closeCards(); pause(!paused); if (!paused) grabMouse(); return; }
  if (!playing() || paused) return;
  if(e.code==="Tab"){showBox(true);return}
  if(e.code==="KeyM"&&!lockUi.open){showMap(e.timeStamp);return}
  if (spar && mode === "solo" && e.code === "Backspace") { e.preventDefault(); location.href = "?map=city&solo&spar"; return; }
  if (lockUi.open) { lockUi.key(e.code); if (e.code === "Space") e.preventDefault(); return; } // (A / D choose a pin, SPACE tries it, S or ESC steps away)
  if (shopOpen && /^Digit[1-9]$/.test(e.code)) { shopKey(Number(e.code.slice(5))); return; }
  if (!shopOpen && session && (e.code === "KeyB" || /^Digit[1-8]$/.test(e.code))) {
    const inv = session.inv, slot = e.code === "KeyB" ? 0 : Number(e.code.slice(5));
    const cap = pocketsWith(inv.gear);
    if (inv.push) toast("Let go of the handle first", "#ffcf3a");
    else if (inv.held && !fitsPocket(session.items.find(i=>i.id===inv.held)?.kind ?? kindOf(DUCK))) toast("Too big for pockets. Throw or drop it first.", "#ffcf3a");
    else if (!slot && !inv.held) toast("Use a pocket number to equip loot", "#ffcf3a");
    else if (!slot && inv.pockets.length >= cap) toast("Pockets full · press a number to swap", "#ffcf3a");
    else if (slot > inv.pockets.length) toast("No loot in that slot", "#ffcf3a");
    else if (!chargeBy) { if (!slot) stowing = [inv.held, clockNow(), inv.pockets.length]; session.act("pocket",slot); }
    return;
  }
  if (SQUARE && e.code === "KeyL" && host && !roomCode && new URLSearchParams(location.search).has("fort")) { squareLv = squareLv === 6 ? 1 : squareLv + 1; fortWant = squareLv; toast(`All four forts: level ${squareLv}`, "#ffcf3a"); return; } // (RB27.0, the grey-box: see every size in place)
  if (skyLab && e.code === "KeyT") { freeLabMouse(!labMouse); return; }
  if (skyLab && e.code === "KeyY") { skyLab.toggle(); return; }
  keys.add(e.code);
  if (e.code === "KeyJ") { if (track.fort || track.goal) { track = { ...track, folded: !track.folded }; hudT = -Infinity; } }
  if (e.code === "KeyE") interact();
  else if (e.code === "KeyX") salvage();
  else if (e.code === "KeyR" && target()?.k === "scrap" && !session?.inv.push && slingAt() >= 0) { const n = slingAt(), i = session!.inv; if (i.owned & SLING) return; if (i.mats.fabric < COST) sfx.full(); else session!.act("spot", n); }
  else if (e.code === "KeyR") trolleyKey();
  else if (e.code === "KeyG") { if (session?.inv.held) sfx.drop(); session?.act("drop"); }
  else if (e.code === "KeyN") updateSettings({ night: !settings.night });
  else if (e.code === "KeyP") { updateSettings({ pratfall: !settings.pratfall }); toast(`Pratfall cam ${settings.pratfall ? "ON" : "OFF"}`); }
  else if (e.code === "KeyV") { view.conesShown = !view.conesShown; toast(`What the shop staff can see: ${view.conesShown ? "shown" : "hidden"}`); }
});
addEventListener("keyup", (e) => { keys.delete(e.code); });
function lostFocus() {
  releaseClaw();
  keys.clear(); endCharge(false);
  if (!testing && !TEST && playing() && !paused && !ended && !spectate && !resultsOn && !party && session?.status === "live") {
    pause(true);
    if (locked()) document.exitPointerLock();
  }
}
addEventListener("blur", lostFocus);
document.addEventListener("visibilitychange", () => { if (document.hidden) lostFocus(); });
addEventListener("pagehide", () => listening?.close()); // (a joiner says nothing: their seat is held, so a reload gets it back)

const crane=craneHome();
let craneLast=0,craneDir=-1,craneLeave=false;
function operating(){return crane.owner>=0 && session?.slot===crane.owner && !craneLeave}
function releaseClaw(){
  if(operating()){session?.act("crane",10);craneLeave=true;keys.clear();pitch=0}
}
function readInput(): RawInput {
  if(operating()){
    const dir=4+Number(keys.has("KeyD"))-Number(keys.has("KeyA"))+3*(Number(keys.has("KeyW"))-Number(keys.has("KeyS")));
    const now=performance.now();
    if(!crane.phase&&(dir!==craneDir||now-craneLast>130)){session?.act("crane",dir);craneDir=dir;craneLast=now}
    return {mx:0,mz:0,yaw,pitch,sprint:false,jump:false,crouch:false,dodge:false};
  }
  if (drive) return { mx: 0, mz: 0, yaw, pitch, sprint: false, jump: false, crouch: false, dodge: false, ...drive };
  const k = (...c: string[]) => !paused && c.some((x) => keys.has(x));
  return {
    mx: (k("KeyD", "ArrowRight") ? 1 : 0) - (k("KeyA", "ArrowLeft") ? 1 : 0), mz: (k("KeyW", "ArrowUp") ? 1 : 0) - (k("KeyS", "ArrowDown") ? 1 : 0), yaw: airCam && starring() ? Math.atan2(airCam[3] - airCam[0], airCam[5] - airCam[2]) /* (RB43: on the television, W is away from the camera) */ : yaw, pitch,
    sprint: k("ShiftLeft", "ShiftRight"), jump: k("Space"), crouch: k("KeyC"), dodge: k("KeyQ"),
  };
}

const inRing = (c: { x: number; z: number; r: number }) => { const m = session!.me, dx = m.x - c.x, dz = m.z - c.z; return dx * dx + dz * dz <= c.r * c.r; };
type Target = { k: "find"; n: number; empty: boolean } | { k: "gate"; fort: number; how: "pick" | "none" | "wait" | "shut"; wait: number } | { k: "fort"; lv: number; cost: number } | { k: "grab"; item: number; kind: number } | { k: "bank" } | { k: "sell"; kind: number } | { k: "shop"; at: "buy" | "tricks" | "build" } | { k: "scrap"; n: number } | { k: "home" } | { k: "lift"; from: number; n: number; kind: number; left: boolean; /** (RB33.1) this fort has lost all it can tonight; somebody else has hands on this very thing */ no?: "done" | "taken" } | { k: "full"; kind: number; /** (RB39) WHICH thing: its night price is its own */ item: number; pen?: boolean } | { k: "hoist"; n: number; up: boolean } | { k: "spot"; n: number; kind: "amp" | "lights" | "play" | "hatch"; what: string } | null;
/** (RB22.4) The card for the loot you're looking at: its rarity (a symbol, a word and a colour), what it's worth, what it scraps into, and what E will do. */
let aimAt = 0, aimT = 0;
function lootCard(kind: number, action: string, id = 0): string {
  const s = session!; return lootCardHtml(kind, action, helps([kind], s.forts[s.slot] ?? 1, s.inv.mats), clockNow() - aimT > 850, track.fort, id ? nightly(id) : "", id ? riskAt(id, kind) : null);
}
/** (RB42) THE WEATHER, AND WHATEVER IS GOING ON: the sky over the hour just set, the rain and its noise, the lorry, the fountain, the banner, the bear, the card in the corner, and what a run on something adds at Penny's */
/** (RB43.1) an awning, a canopy, an archway over that spot: nobody gets wet there, and nobody needs an umbrella */
const underCover = (x: number, z: number): boolean => { const y = view.sun.over(x, z); return y > 0 && y < 4; }; let tunnelDrip = 0;
let skyWas = 0, cardSaid = "", cardAt = 0, wasIn = false; const bearDraw: DrawPlayer = { slot: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, flags: FLAG.grounded, held: 0, me: false, connected: true, outfit: "bear", key: 4000, pose: { mood: "pleased" } }, NOTHING = { kind: 0, rain: 0, cloud: 0, wet: 0 };
const roughly = (t: Trouble) => spotName(t.x, t.z);
function troubleFrame(now: number, dt: number) {
  if (MAP !== "city") return; const s = session, live = !!s?.latest && playing(), sky = live ? s!.sky() : NOTHING, tick = s?.latest?.tick ?? 0, out = live && s!.latest ? s!.troubles.filter((t) => tick >= t.from && tick < t.until) : []; const cut = out.find((t) => idOf(t) === "blackout");
  if (live && sky.kind !== skyWas) { if (sky.kind >= 2 && skyWas < 2) newsroom?.report({ head: sky.kind === 3 ? "HEAVY RAIN" : "RAIN", sub: "Pavements are slippery. So is everybody on them", says: pickOne(["Fort owners say cardboard is '100% waterproof. Probably.'", "The council would like its puddles back.", "Umbrellas are advised. Stealing them is not."]), icon: "clock", fact: true, tag: "Weather, probably" }, 1, performance.now() / 1000); skyWas = sky.kind; }
  view.rainLevel = settings.rain; view.setWeather(sky, cut ? cut.arg : -1, dt, now / 1000); if (live) wasIn = indoors(s!.me.x, s!.me.z); rainSound(live && !paused ? sky.rain * settings.weatherVolume / 0.8 : 0, wasIn ? 1 : live && underCover(s!.me.x, s!.me.z) ? 0.5 : 0);
  const L = out.find((t) => idOf(t) === "delivery" || idOf(t) === "moving"), S = L ? SITES[L.arg] : null, B = out.find((t) => idOf(t) === "burst"), M = out.find((t) => idOf(t) === "mustgo"), D = M ? PLACED[M.arg] : null, face = D ? toYaw(0, -1, D) : 0;
  view.drawTrouble({ lorry: L && S ? { kind: idOf(L) === "delivery" ? "dodgy" : "moving", x: S.x - (S.long === "x" ? S.out : 0) * 1.9, z: S.z - (S.long === "z" ? S.out : 0) * 1.9, yaw: Math.atan2(S.long === "x" ? -S.out : 0, S.long === "z" ? -S.out : 0), age: (tick - L.from) / SIM_HZ } : null, burst: B ? { x: B.x, z: B.z } : null, banner: M && D ? (() => { const [x, z] = toWorld(D, D.plan.doors[0].at, 0); return { x, z, yaw: face }; })() : null }, now / 1000);
  const R = out.find((t) => idOf(t) === "panic"); RUSH.shop = R ? R.arg : -1; RUSH.much = R?.much ?? 0; if (!R) RUSH.had = 0;
  if (now < cardAt) return; cardAt = now + 200; const T = out[out.length - 1], el = $("trouble"); if (!T || !s) { if (cardSaid) { cardSaid = ""; el.classList.add("hidden"); } return; }
  const c = cardOf(T, roughly(T)), left = Math.max(0, Math.ceil((T.until - tick) / SIM_HZ)), say = `${c.title}|${c.line}|${c.clock ? left : ""}`; if (say === cardSaid) return; const fresh = !cardSaid.startsWith(c.title + "|"); cardSaid = say; if (fresh) { el.classList.add("hidden"); void el.offsetWidth; } el.innerHTML = `${icon(c.icon)}<div><b>${c.title}</b><span>${c.line}</span></div>${c.clock ? `<em>${left}</em>` : ""}`; el.classList.toggle("last", c.clock && left <= 10); el.classList.remove("hidden");
}
/** (RB42) the ducks */
const pcarWas: number[] = []; let quackAt = 0, dripAt = 0; const DUCKS = [LOOT.findIndex((k) => k.id === "huge_duck"), LOOT.findIndex((k) => k.id === "cheap_duck")];
function ducks(into: DrawItem[], now: number) { const t = session?.latest?.tick, fam = t !== undefined && TROUBLING.on && !session!.trouble("mascot") && DUCKS[0] > 0 && timeOfDay(t).phase === "day" ? duckFamily(session!.skySeed, smoothTick(now)) : null; if (!fam) return; fam.forEach((p, i) => { const w = now * (i ? 0.011 : 0.009) * (p.v || 0.15) + i * 1.9; into.push({ id: -(920000 + i), kind: DUCKS[i ? 1 : 0], x: p.x + (p.v ? Math.cos(p.yaw) * Math.sin(w * 0.5) * 0.04 : 0), y: p.v ? Math.abs(Math.sin(w)) * (i ? 0.05 : 0.07) : 0, z: p.z, yaw: p.yaw + (p.nose ? Math.sin(now * 0.002) * 0.9 : 0), tilt: p.v ? Math.sin(w) * 0.12 : p.nose ? Math.sin(now * 0.012) * 0.08 : 0, hidden: false, inMyHands: false, prop: true }); }); if (now > quackAt) { const calling = fam[0].v === 0, odd = calling && quackAt % 2 < 1; quackAt = now + (calling ? 700 : 2600) + Math.random() * 500; const d = odd ? fam[5] : fam[0]; if (calling || Math.random() < 0.6) hear(d, () => sfx.quack(odd ? 1.9 : 1), "ambient"); } }
/** (RB43) the match's clock between two words from the host, so what is worked out from it moves smoothly */
function smoothTick(now: number): number { const t = session!.latest!.tick; return carClock.tick === t ? t + Math.min(8, (now - carClock.at) * 0.06) : t; }
let lastSeen: readonly DrawPlayer[] = []; if (MAP === "city" && ODDLY.on) setTimeout(oddSites, 900); const odds = new Oddities(); let oddWarm = 0;
/** (RB43) THE TRASHINGTON ODDITIES (oddities.ts): what is going on near you, and how it sounds */
const ODD_SOUNDS: Record<string, () => void> = { roll: () => sfx.skateRoll(), pop: () => sfx.skatePop(), land: () => sfx.thing("timber", 5), crash: () => { sfx.smash("crate"); sfx.bonk(); }, ow: () => sfx.npcVoice(0.9, 0.8, true), thud: () => sfx.thing("carpet", 9), grumble: () => sfx.npcVoice(0.7, 0.8, true), rustle: () => sfx.rustle(), paper: () => sfx.paper(), hm: () => sfx.npcVoice(1.2, 0.6), flock: () => sfx.flutter(), coo: () => sfx.coo(0.6), whee: () => sfx.npcVoice(1.6, 1), gust: () => sfx.gust(), slap: () => sfx.slap(), card: () => sfx.card(), whistle: () => sfx.hum(), yap: () => sfx.yap(), bounce: () => sfx.boing(), oi: () => sfx.npcVoice(0.85, 1, true), squeak: () => sfx.squeak(), poof: () => sfx.poof(), tada: () => sfx.confirm(), tape: () => sfx.tapeShot(), hero: () => sfx.heroTune(), splat: () => sfx.splat(), peel: () => sfx.tapePeel(), puff: () => sfx.pant(), clang: () => sfx.thing("metal", 8), quack: () => sfx.quack(1), creak: () => sfx.hinge(), slam: () => sfx.cellDoor(), rattle: () => sfx.gate(), knock: () => sfx.knock(), thump: () => { sfx.impact("wood", 9); sfx.knockdown(); } };
/** (RB43) nothing solid between your eye and there (the sparkles don't show through walls) */
const canReachEye = (x: number, y: number, z: number): boolean => { const c = view.camera.position; return !sightBlocked(arena, c.x, c.y, -c.z, x, y, z, true); };
function oddities(now: number, players: readonly { x: number; z: number; speed: number }[], into: DrawPlayer[]) { const s = session; if (!s?.latest || !ODDLY.on) return; const c = view.camera.position; if (now > oddWarm && view.warmed) { oddWarm = now + 350; view.oddReady(); } lastSeen = players as readonly DrawPlayer[]; odds.step(s.skySeed, smoothTick(now), { x: c.x, z: -c.z }, (x, z) => view.canSee(x, z), players, into, (name, x, z) => hear({ x, z }, () => ODD_SOUNDS[name]?.(), "ambient")); view.drawOdd(odds.props); for (const o of odds.near) if (o.t > 0.5 && Math.random() < 0.004) fuss(o.x, o.z, s.latest.tick, false, 9, 2); }
const pickOne = <T>(l: T[]): T => l[Math.floor(Math.random() * l.length)];
function troubleSpot() { const tick = session?.latest?.tick ?? 0, t = session?.troubles.filter((q) => tick >= q.from && tick < q.until).at(-1), r = t ? ringOf(t) : null; return t && r ? { ...r, name: TROUBLES[t.def].name.toUpperCase() } : null; }
/** the bear, wherever it has got to: drawn like anybody else */
function bearNow(into: DrawPlayer[]) { const t = session?.trouble("mascot"); if (!t || !session?.latest) return; const at = mascotAt((session.latest.tick - t.from) / SIM_HZ), d = bearDraw; d.x = at.x; d.z = at.z; d.yaw = at.yaw; d.speed = TROUBLE.mascot.speed; into.push(d); footfalls(4000, d, d.speed, d.flags, 0.016, "threat"); }
/** umbrellas for whoever is out in it (two in three: the rest are hurrying) */
const brollies: { x: number; y: number; z: number; yaw: number; hue: number; step: number }[] = [];
/** (RB43.8) room for one: nothing within its own width of his head, a wall, a door frame or the edge of an awning. (It went by the middle of it, so the rim went through shopfronts.) Asked five times a second for each of them, not every frame */
const roomUp = new Map<number, { at: number; ok: boolean }>(); function roomFor1(k: number, x: number, z: number): boolean { const t = clockNow(); let r = roomUp.get(k); if (!r) roomUp.set(k, (r = { at: -1e9, ok: true })); if (t - r.at > 200) { r.at = t + (k % 7) * 9; r.ok = true; for (let q = 0; q < 6 && r.ok; q++) { const a = q * 1.047, X = x + Math.cos(a) * 0.72, Z = z + Math.sin(a) * 0.72; if (walled(arena, x, z, X, Z, 1.85) || indoors(X, Z) || underCover(X, Z)) r.ok = false; } } return r.ok; }
let brollyUp = false; function umbrellas(l: DrawPlayer[]) { brollies.length = 0; const on = view.wetness.rain > 0.2; if (on !== brollyUp) { brollyUp = on; const c = view.camera.position, d = on ? l.find((q) => (q.key ?? 0) >= 1000 && (q.key ?? 0) < 2000 && Math.hypot(q.x - c.x, q.z + c.z) < 14) : undefined; if (d) hear(d, () => sfx.brollyUp(), "ambient"); } if (view.wetness.wet > 0.25 && clockNow() > dripAt && !wasIn) { dripAt = clockNow() + 700 + Math.random() * 2200; const c = view.camera.position, a = Math.random() * 6.28; hear({ x: c.x + Math.cos(a) * 3, z: -c.z + Math.sin(a) * 3 }, () => sfx.drip(), "ambient"); } if (on) for (const d of l) { const k = (d.key ?? 0) - 1000; if (k < 0 || k >= 1000 || k % 3 === 2 || d.flags & FLAG.knocked || indoors(d.x, d.z) || d.pose?.sit || !roomFor1(k, d.x, d.z)) continue; d.pose = { ...d.pose, brolly: true, read: false }; brollies.push({ x: d.x - Math.cos(d.yaw) * 0.3 + Math.sin(d.yaw) * 0.32, y: d.y + 0.98, z: d.z + Math.sin(d.yaw) * 0.3 + Math.cos(d.yaw) * 0.32, yaw: d.yaw, hue: k, step: d.speed ? clockNow() * 0.008 + k : 0 }); } view.drawBrollies(brollies); }
let stareAt = 0, forkEek = 0;
/** (RB41) when you last lifted something out of somebody's fort */
let lastLift = 0;
/** ... and what is on its way in would fetch, night prices and all */
const bankWorth = (l: readonly [number, number, number][]): number => l.reduce((n, [id, kind]) => n + shownPrice(kind, nightly(id) === "is" ? "is" : ""), 0);
/** (RB39.5) the property hatch: what the police have had no room to put out, and what comes over the counter next */
function hatchWords(): string {
  const s = session!, n = s.inBack[0] + s.inBack[1] + s.inBack[2]; if (!n) return `PROPERTY HATCH<small>${icon("lock")} nothing in the back: it is all on the shelves and in the bays</small>`;
  return `<kbd>E</kbd>SEE WHAT'S IN THE BACK<small>${n} ${n === 1 ? "thing" : "things"} they had no room to put out</small>`;
}
/** (RB39.2) what being seen with it would mean. (RB39.5: whose it is comes from the host, by the staff's own rule. It used to be guessed from whether the thing stood on its shelf, so a clock dropped on the shop floor looked free to take, and the police's evidence looked like
 *  nobody's.) Staff mind about their own things in their own shop, wherever in it they are lying; so: is it theirs, and are you in there? A bag of gear is yours for the taking: they let that go. */
function riskAt(id: number, kind: number) {
  const s = session!, shop = s.shopOf(id); if (shop < 0 || LOOT[kind].id === "confiscated_gear") return null; const p = PLACED[shop], [u, v] = toPlan(p, s.me.x, s.me.z); if (u < -0.5 || v < -0.5 || u > p.plan.W + 0.5 || v > p.plan.D + 0.5) return null;
  const r = riskOf(p.plan, kind); return r && s.inv.booked?.includes(id) ? { ...r, stars: 0, how: "known" } : r;
}
const nickSlip = new Slip($("nick"));
/** (RB39.5) gear by name, the padded sling too */
const gearNames = (bits: number): string[] => [...GEAR.filter((_, i) => bits & (1 << i)).map((g) => g.name), ...(bits & SLING ? ["padded sling"] : [])];
const listed = (l: string[]): string => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];
/** (RB37) is that spot on somebody else's private property, with no way in for you? */
const barred = (x: number, z: number): boolean => { const s = session!; return s.locksOn && YARD.forts.some((f, n) => n !== s.slot && Math.abs(f.x - x) < 14 && inPlot(f, x, z) && !s.letIn(n)); };
/** the gate you are standing at, from outside, if it is locked to you */
function gateHere(): Target {
  const s = session!; if (!s.locksOn) return null; const tick = s.latest?.tick ?? 0, ph = timeOfDay(tick).phase;
  for (let n = 0; n < YARD.forts.length; n++) { if (n === s.slot || !atGate(n, s.me.x, s.me.z) || s.letIn(n) || Math.sin(yaw) * 0 - Math.cos(yaw) * gateAt(n).out < 0.2) continue;
    if (!s.roster.some((r) => r.slot === n && r.connected) || (ph !== "day" && ph !== "night")) return { k: "gate", fort: n, how: "shut", wait: 0 };
    const wait = Math.ceil((s.inv.pickAt - tick) / SIM_HZ); return { k: "gate", fort: n, how: s.inv.picks < 1 ? "none" : wait > 0 ? "wait" : "pick", wait }; }
  return null;
}
const PEN = PLACED.filter((s) => s.plan.id === "bearly").flatMap(penPlaces);
/** (RB39.5) how far along this line of sight it meets the thing's own box (its real size, the way it is turned); 99: it doesn't */
function meets(it: { kind: number; x: number; y: number; z: number; yaw?: number }, x: number, y: number, z: number, dx: number, dy: number, dz: number): number {
  const S = LOOT[it.kind].size, a = it.yaw ?? 0, ca = Math.cos(a), sa = Math.sin(a), ox = x - it.x, oz = z - it.z, O = [ox * ca - oz * sa, y - it.y, ox * sa + oz * ca], V = [dx * ca - dz * sa, dy, dx * sa + dz * ca]; let t0 = 0, t1 = 9;
  for (let k = 0; k < 3; k++) { const lo = k === 1 ? 0 : -S[k] / 2, hi = k === 1 ? S[1] : S[k] / 2; if (Math.abs(V[k]) < 1e-6) { if (O[k] < lo || O[k] > hi) return 99; continue; } const p = (lo - O[k]) / V[k], q = (hi - O[k]) / V[k]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
  return t1 >= t0 ? t0 : 99;
}
/** The thing E would act on right now. */
function target(): Target {
  const s = session;
  if (!s || s.status !== "live" || s.slot < 0) return null;
  const mine = s.inv.push ? s.trolleys.get(s.inv.push) : undefined;
  const inv = s.inv, carrying = inv.held > 0 || inv.pockets.length > 0 || (!!mine && mine.load.length > 0), fort = YARD.forts[s.slot];
  if (carrying && fort && atHome(s)) return { k: "bank" };
  if (SQUARE) { // (RB28) the clock tower's counters: the one you're standing at, if you're facing it (its back and the next one along are never it)
    const m = counterAt(); if (m) { if (m.id === "sell") return { k: "sell", kind: inv.bank[0]?.kind ?? -1 }; if (m.id === "scrap") return { k: "scrap", n: inv.bank.length }; if (m.id === "build" && fort) return { k: "shop", at: "build" }; if (m.id === "gear") return { k: "shop", at: "buy" }; }
  } else {
  if (inv.bank.length && inRing(YARD.sellPad)) return { k: "sell", kind: inv.bank[0].kind };
  if (YARD.buyPad && inRing(YARD.buyPad)) return { k: "shop", at: "buy" }; }
  if (YARD.tricksPad && inRing(YARD.tricksPad)) return { k: "shop", at: "tricks" };
  if (s.pendingGrab || s.me.knockT > 0) return null;
  // (RB22.4, Blake: "prioritise the item the player is deliberately aiming at... avoid accidentally taking an adjacent
  //  item... prevent picking up items through shelving or walls") Of the things in reach and in sight, the one your
  //  crosshair is ON wins; with nothing under it, the nearest thing in front of you. `bd` is a score: lower is better.
  let best = 0, bk = 0, bd = Infinity, full = -1, fullId = 0, fullPen = false, nd = Infinity; // (`full`, `nd`: the best thing you CAN'T carry, and its score)
  const cap = pocketsWith(inv.gear);
  const can = (kind: number): boolean => {
    const pocket = autoPocket(kind);
    if (mine && !pocket) return cartRoom(mine, kind); // (hands on the trolley: it goes in the basket)
    return !mine && (!inv.held || (hauled(kind) && fitsPocket(s.itemKind(inv.held)))) || (fitsPocket(kind) && inv.pockets.length < cap);
  };
  const ey = eyeOf(s.me), cpch = Math.cos(s.me.pitch), fx = Math.sin(s.me.yaw) * cpch, fy = Math.sin(s.me.pitch), fz = Math.cos(s.me.yaw) * cpch;
  for (const it of s.items) {
    if (it.state !== ItemState.World || (mine && mine.load.includes(it.id))) continue;
    const dist = Math.hypot(it.x - s.me.x, it.z - s.me.z); if (dist < 4 && s.guarded(it)) continue; // (RB43: somebody is standing over it: hit him first. `keptTag` says so)
    if (dist >= GRAB_REACH || Math.abs(it.y - s.me.y) > 2.2 || barred(it.x, it.z)) continue;
    const K = LOOT[it.kind], ty = reachPoint(it.kind, it.y), vx = it.x - s.me.x, vy = ty - ey, vz = it.z - s.me.z, along = vx * fx + vy * fy + vz * fz;
    const off = Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - along * along)), fat = Math.max(0.2, Math.min(0.5, Math.max(K.size[0], K.size[1], K.size[2]) / 2));
    // (RB39.5: or the line of sight really does meet it. A tall clock looked at in the face was "not under the crosshair": only its middle counted)
    const met = along > -0.5 && meets(it, s.me.x, ey, s.me.z, fx, fy, fz) < 9, aimed = met || (along > 0 && off <= fat + 0.1);
    if (!aimed && (along <= 0 || off > Math.max(fat + 0.16, along * 0.65))) continue; // no stray grabs behind or beside the player
    const d = aimed ? (met ? Math.min(off, 0.15) : off) - 10 : dist; // (anything under the crosshair beats everything that isn't)
    const pen = PEN.some(([x, z]) => Math.abs(x - it.x) < 0.03 && Math.abs(z - it.z) < 0.03), fits = !pen && can(it.kind); // (RB39.3: a toy in the claw's pen said TAKE IT, and E did nothing)
    if (d >= (fits ? bd : nd)) continue;
    if (sightBlocked(arena, s.me.x, ey, s.me.z, it.x, ty, it.z)) continue;
    if (fits) { bd = d; best = it.id; bk = it.kind; } else { nd = d; full = it.kind; fullId = it.id; fullPen = pen; }
  }
  // (RB22.4b, the review: with full pockets "the game silently picks up the wrong item") If the thing your crosshair is
  // ON is one you can't carry, you're told so about THAT thing and nothing else is taken, however close the thing
  // beside it. With nothing under the crosshair it is still the nearest thing you CAN carry.
  if (best && nd < 0 && nd < bd) best = 0;
  // (RB20) standing right at something to play, switch or turn up: that, before the loot beside it
  const spot = (reach: number): Target => { for (let n = 0; n < s.spotAt.length; n++) { const p = s.spotAt[n]; if (Math.abs(p.y - s.me.y) < 1.2 && Math.hypot(p.x - s.me.x, p.z - s.me.z) < reach) return { k: "spot", n, kind: p.kind, what: p.what }; } return null; };
  const close = s.spotAt.length ? spot(0.7) : null;
  if (close && !(best && bd < 0)) return close; // (RB39.5: unless your crosshair is ON something you can take. A box of plectrums beside the guitars could only be had by backing away)
  // (RB23.1) at your own UPGRADES board, with nothing nearer to take
  if (!best && MAP === "city" && fort && !SQUARE) { const pad = FORT_AT[s.slot].pad, lv = s.forts[s.slot] ?? 1; if (Math.hypot(pad.x - s.me.x, pad.z - s.me.z) < pad.r) return { k: "fort", lv, cost: FORT.cost[lv] ?? 0 }; }
  if (best) return { k: "grab", item: best, kind: bk };
  { const g = gateHere(); if (g) return g; }
  // (RB32) at night: what's on a rival's shelf, the one your crosshair is on (or the nearest in front)
  if (CLOCK.rounds && MAP === "city" && ["day", "night"].includes(timeOfDay(s.latest?.tick ?? 0).phase)) {
    let hit: Target = null, hd = Infinity;
    YARD.forts.forEach((f, from) => {
      if (from === s.slot || !inPlot(f, s.me.x, s.me.z, 0) || building(from) || !s.letIn(from)) return;
      shelves[from]?.lay.shown.forEach((d, n) => {
        if (!inReach(s.me.x, s.me.y, s.me.z, d.at, d.kind)) return;
        const K = LOOT[d.kind], ty = reachPoint(d.kind, d.at.y), vx = d.at.x - s.me.x, vy = ty - ey, vz = d.at.z - s.me.z, along = vx * fx + vy * fy + vz * fz, off = Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - along * along)), fat = Math.max(0.2, Math.min(0.5, Math.max(K.size[0], K.size[1], K.size[2]) / 2)), aimed = along > 0 && off <= fat + 0.1;
        if (!aimed && (along <= 0 || off > Math.max(fat + 0.16, along * 0.65))) return;
        const score = aimed ? off - 10 : Math.hypot(vx, vz); if (score >= hd || sightBlocked(arena, s.me.x, ey, s.me.z, d.at.x, ty, d.at.z)) return;
        hd = score; hit = { k: "lift", from, n, kind: d.kind, left: !inv.push && (!inv.held || (hauled(d.kind) && fitsPocket(s.itemKind(inv.held))) || (fitsPocket(d.kind) && inv.pockets.length < cap)), no: cleaned(from) ? "done" : undefined };
      });
    });
    if (hit) return hit;
  }
  // (RB19) a hoist's button, when there's nothing nearer to take
  for (let n = 0; n < s.hoistAt.length; n++) { const h = s.hoistAt[n]; if (Math.hypot(h.bx - s.me.x, h.bz - s.me.z) < HOIST.reach && hoistSettled(s.hoists[n], s.latest?.tick ?? 0)) return { k: "hoist", n, up: s.hoists[n].up }; }
  // (RB20) something to play, switch or turn up
  const near = s.spotAt.length ? spot(PLAY.reach * 0.8) : null;
  if (near) return near;
  // (RB38) something to search, in reach of a fist (nothing in your hands: with something in them, a click throws it)
  if (!inv.held && !inv.push && YARD.finds) { let n = -1, bd = PUNCH.reach + 0.25; for (let i = 0; i < YARD.finds.length; i++) { const f = YARD.finds[i]; if (Math.abs(f.x - s.me.x) > 3 || Math.abs(f.z - s.me.z) > 3) continue; const [x, z] = findFace(f, s.me.x, s.me.z), d = Math.hypot(x - s.me.x, z - s.me.z), a = Math.atan2(x - s.me.x, z - s.me.z) - s.me.yaw; if (d < bd && Math.cos(a) > 0.5) { bd = d; n = i; } }
    if (n >= 0) return { k: "find", n, empty: s.finds[n] }; }
  if (full >= 0) return { k: "full", kind: full, item: fullId, pen: fullPen };
  return inv.held > 0 ? { k: "home" } : null;
}
/** is there room in this trolley for a thing of this kind (the host decides; this is for the prompt) */
function cartRoom(t: { load: number[] }, kind: number): boolean {
  // (RB22.7: the host's own rule, `cartFits`: the prompt never offers what the host would refuse)
  const s = session!, aboard: string[] = [];
  for (const id of t.load) { const it = s.items.find((i) => i.id === id); if (it) aboard.push(LOOT[it.kind].carry); }
  return cartFits({ fork: (t as { id?: number }).id === FORK_ID }, aboard, LOOT[kind].carry);
}
/** the trolley R would act on: the one you're pushing, or the nearest one on its wheels with nobody on it */
function trolleyNear(): { t: { id: number; load: number[] }; how: "letgo" | "stow" | "push" | "nofit" } | null {
  const s = session;
  if (!s || s.status !== "live" || s.slot < 0 || s.me.knockT > 0 || jailLeft() > 0) return null;
  if (s.inv.push) { const t = s.trolleys.get(s.inv.push); return t ? { t, how: "letgo" } : null; }
  let best = null as null | { id: number; load: number[] }, bd = Infinity;
  for (const t of s.trolleys.values()) { if (t.state !== 1 || t.pusher >= 0) continue; const d = Math.hypot(t.x - s.me.x, t.z - s.me.z); if (d < (t.id === FORK_ID ? FORK.reach : TROLLEY.reach) && d < bd && Math.abs(t.y - s.me.y) <= 1 && s.me.y <= TROLLEY.step && !walled(arena, s.me.x, s.me.z, t.x, t.z, s.me.y + 1.0)) { bd = d; best = t; } } // (the host's own tests: not through a wall, not from a floor up)
  if (!best) return null;
  const held = s.inv.held ? s.items.find((i) => i.id === s.inv.held) : undefined;
  return { t: best, how: held ? (cartRoom(best, held.kind) ? "stow" : "nofit") : "push" };
}
function trolleyKey() {
  const n = trolleyNear();
  if (!n) return;
  if (n.how === "nofit") { sfx.full(); toast(n.t.id === FORK_ID ? "That won't go on: the forks take one big thing, the roof four hand-sized." : `That won't go in: the trolley takes ${TROLLEY.heave} heavy thing and ${TROLLEY.hands} small ones.`, "#c8351f"); return; }
  if (n.how === "stow") sfx.drop(); else sfx.grab();
  // (RB22.7) climbing onto the forklift: your view swings to the way IT points as you press the key, so the machine
  // doesn't spin round to face wherever you happened to be looking
  if (n.how === "push" && n.t.id === FORK_ID) { const t = session!.trolleys.get(FORK_ID); if (t) { yaw = t.yaw; pitch = Math.max(-0.35, Math.min(0.2, pitch)); } }
  session!.act("push");
}
/** the lock-picking screen (in the cell: E starts on the lock) and the tick the lock's clock started */
const lockUi = new LockpickUI(document.body);
let lockTick = 0;
const jailLeft = () => (session && session.inv.jail > 0 ? Math.max(0, session.inv.jail - ((session.latest?.tick ?? 0) - session.inv.jailAt) / 60) : 0);
const closeLock = () => { lockUi.stop(); document.body.classList.remove("picking"); };
lockUi.onPress = (pin, t) => session?.pick(pin, t);
lockUi.onCancel = () => { if (lockUi.gate) session?.act("gateOff"); closeLock(); };
/** the BUY stall's card: open while you stand at the stall; 1 to 7 buys */
/** (RB33) DAVE's order book is open at home security, not at the fort */
let daveBook = false, daveSure = 0, davePeek = 0;
let shopOpen = false, shopText = "", shopAt: "buy" | "tricks" | "build" | "hatch" = "buy";
/** (RB28) which of the clock tower's merchants you are at: in reach of the counter and turned toward it (or already in its menu) */
function counterAt(): (typeof MERCHANTS)[number] | null {
  const s = session; if (!s || s.me.knockT > 0 || jailLeft() > 0) return null;
  for (const m of MERCHANTS) { const p = padOf(m), dx = s.me.x - p.x, dz = s.me.z - p.z; if (dx * dx + dz * dz < p.r * p.r && (shopOpen || box.open || -(Math.sin(yaw) * m.n[0] + Math.cos(yaw) * m.n[1]) > 0.25)) return m; }
  return null;
}
/** the padded sling's workbench (which of the map's spots it is): SCRAPPY STEVE makes one at his counter too */
const slingAt = () => session?.spotAt.findIndex((p) => p.what === "sling") ?? -1;
/** what you're holding, if it's one of DIRTY TRICKS' weapons */
const heldTrick = () => { const s = session; if (!s || !s.inv.held) return undefined; const it = s.items.find((i) => i.id === s.inv.held); return it ? TRICKS.find((t) => t.loot === LOOT[it.kind].id) : undefined; };
/** (RB37, Blake: "I want to be able to move my mouse around and click the options I want") a counter's menu: the pointer is free, your view stays put, your feet still work and walking off shuts it. The match goes on */
function openShop(on: boolean, at: typeof shopAt = shopAt) {
  if (!on && !shopOpen) return; if (on) { endCharge(false); keys.clear(); }
  shopOpen = on; shopAt = at; daveBook = false; daveSure = davePeek = 0; if (!on) view.dropFortView(); $("shop").classList.toggle("hidden", !on); document.body.classList.toggle("shopping", on);
  if (on) { if (at === "hatch") { sfx.hinge(); sfx.knock(); } else sfx.shopBell(); resumeAsk(false); ++captureRequest; resetFreeLook(); if (locked()) document.exitPointerLock(); }
  else { shopText = ""; $("shop").replaceChildren(); shutAt = performance.now(); if (playing() && !paused && !ended && !box.open && !chart.open) grabMouse(); }
}
/** when a counter was last shut: the click that shut it is never a punch */
let shutAt = -1e9, shopDid = -1e9;
/** (RB41) what the property hatch is told about you */
const hatchState = (): HatchState => { const s = session!, i = s.inv; return { list: s.backList, pockets: i.pockets.length, room: pocketsWith(i.gear), hands: i.held > 0, pushing: !!i.push, gear: (b) => gearNames(b).join(", ") || "odds and ends", worth: (k, night) => shownPrice(k, night ? "is" : "") }; };
/** are you at the hatch? */
const atHatch = (): boolean => { const s = session; if (!s || s.me.knockT > 0 || jailLeft() > 0) return false; const p = s.spotAt.find((q) => q.kind === "hatch"); return !!p && Math.abs(p.y - s.me.y) < 1.2 && Math.hypot(p.x - s.me.x, p.z - s.me.z) < PLAY.reach; };
function drawShop() {
  const s = session!, inv = s.inv, st = { cash: inv.cash, level: s.forts[s.slot] ?? 1, snares: s.snares[s.slot] ?? 0, building: building(s.slot), mats: inv.mats, gear: inv.gear, owned: inv.owned, hands: inv.held > 0, pushing: !!inv.push, stock: s.stock, locks: s.locksOn, picks: inv.picks, bank: inv.bank, sure: performance.now() < daveSure, peek: davePeek };
  const html = shopAt === "hatch" ? hatchHtml(hatchState()) : shopAt === "build" ? (daveBook ? securityHtml(st) : daveHtml(st, track.fort)) : shopAt === "tricks" ? tricksHtml(st) : barryHtml(st);
  if (html !== shopText) { const had = (document.activeElement as HTMLElement | null)?.dataset?.do; shopText = html; $("shop").innerHTML = html; if (had) $("shop").querySelector<HTMLElement>(`[data-do="${had}"]`)?.focus({ preventScroll: true }); }
}
/** (RB37) the model on Dave's table: put together a little each frame, drawn when it's new or turned */
function drawModel() { const cv = $("shop").querySelector<HTMLCanvasElement>("canvas.fortview"); if (cv && session) view.fortModel(cv, Number(cv.dataset.level), session.slot); }
let turning = -1;
$("shop").addEventListener("pointerdown", (e) => { if ((e.target as HTMLElement).classList.contains("fortview")) { turning = e.clientX; (e.target as HTMLElement).setPointerCapture(e.pointerId); e.preventDefault(); } });
$("shop").addEventListener("pointermove", (e) => { if (turning >= 0) { view.turnFort((turning - e.clientX) * 0.009); turning = e.clientX; } });
for (const k of ["pointerup", "pointercancel"] as const) $("shop").addEventListener(k, () => { turning = -1; });
/** a number key at a counter presses the button with that number on it */
function shopKey(n: number) {
  if (shopAt === "build" && (n === 6 || (!daveBook && n === 2))) { shopDo(daveBook ? "book:0" : "book:1"); return; }
  const b = [...$("shop").querySelectorAll<HTMLElement>("button[data-do]")].find((x) => x.querySelector("kbd")?.textContent === String(n)); if (b) shopDo(b.dataset.do!); else sfx.full();
}
/** what a button at a counter does. The host decides; this only asks, and never twice for one click */
function shopDo(op: string) {
  const s = session; if (!shopOpen || !s) return; const [what, a] = op.split(":"), n = Number(a), inv = s.inv;
  if (what === "close") { openShop(false); return; }
  if (what === "book") { if (daveBook !== (n === 1)) { daveBook = n === 1; sfx.paper(); } return; }
  if (what === "track") { track = { ...track, fort: !track.fort, folded: false }; hudT = -Infinity; sfx.stampDown(); return; }
  if (performance.now() - shopDid < 350) return; shopDid = performance.now();
  if (what === "evidence") { const q = s.backList.find((x) => x[0] === n); if (!q || hatchNo(hatchState(), q[1])) sfx.error(); else s.act("evidence", n); return; }
  if (what === "gear") { const g = GEAR[n - 1]; if (!g || inv.owned & (1 << (n - 1))) sfx.full(); else if ((s.stock[n - 1] ?? 1) <= 0 || inv.cash < g.price) sfx.error(); else s.act("buy", n); }
  else if (what === "wear") wearIt(a, true);
  else if (what === "trolley") { if (inv.push || (s.stock[SHOP_SIZE] ?? 1) <= 0 || inv.cash < TROLLEY.price) sfx.error(); else s.act("buy", SHOP_SIZE + 1); }
  else if (what === "trick") { const g = TRICKS[n - 1]; if (inv.held || inv.cash < g.price || (s.stock[GEAR.length + n - 1] ?? 1) <= 0) sfx.error(); else s.act("buy", GEAR.length + n); }
  else if (what === "lockpick") { if (inv.picks >= GATES.carry || inv.cash < GATES.price || (s.stock[SHOP_SIZE + 1] ?? 0) <= 0) sfx.error(); else s.act("buy", SHOP_SIZE + 2); }
  else if (what === "peek") { davePeek = n; sfx.pick(); }
  else if (what === "build") { const g = goodsFrom(s.forts[s.slot] ?? 1, inv.bank), locked = g.some((x) => x.rec && (x.rec.safe || x.rec.favourite)); if (locked && performance.now() > daveSure) { daveSure = performance.now() + 6000; sfx.error(); } else { daveSure = 0; s.trade("fortUp", [], locked); } }
  else if (what === "snare") s.act("snare", n);
}
/** put a piece of your own gear on, or take it off; or say exactly what is in the way */
function wearIt(id: string, on: boolean): string {
  const s = session!, no = wearNo(s.inv.gear, s.inv.pockets.length, id, on); if (no) { sfx.full(); toast(no, "#c8351f", "backpack"); return no; }
  s.act(on ? "wear" : "unwear", id === "sling" ? WEAR_SLING : GEAR.findIndex((g) => g.id === id) + 1); return "";
}
$("shop").addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-do]"); if (b) { e.stopPropagation(); shopDo(b.dataset.do!); } });
const pcarDraw: Record<number, { x: number; z: number; yaw: number; lights: boolean }> = {}, pcarList: { x: number; z: number; yaw: number; lights: boolean }[] = [], pcarAt = { x: 0, z: 0, yaw: 0, colour: 0 }, beamList: number[][] = [];
const cartDraw: Record<number, { x: number; y: number; z: number; yaw: number; tipped: boolean; chest?: boolean }> = {}, cartList: { x: number; y: number; z: number; yaw: number; tipped: boolean; chest?: boolean }[] = [];
function interact() {
  if (jailLeft() > 0) { if (!lockUi.open) session!.act("pickStart"); return; }
  const t = target();
  if (!t && view.proximity > 0.12) { toast("Aim at outlined loot and press E to pick it up."); return; }
  if (t?.k === "find") { if (t.empty) sfx.full(); else if (!chargeAt && session!.canPunch()) { session!.search(t.n, YARD.finds![t.n]); view.cue(session!.slot, "punch"); feel.punchOut(view.fistSide, false); fists++; } return; } // (RB38.1: E is for the bin and nothing but the bin; a click is a punch, and hits whoever is in the way)
  if (t?.k === "gate") { if (t.how === "pick" && !lockUi.open) session!.act("gate", t.fort); else if (t.how !== "pick") sfx.full(); return; }
  if (t?.k === "grab" && !session!.pendingGrab) session!.act("grab", t.item);
  else if (t?.k === "lift") { if (session!.inv.lift) return; if (t.no) { sfx.full(); toast("Nothing else can be stolen from here this round.", "#9fb4ff", "moon"); } else if (t.left) session!.lift(t.from, t.n, t.kind); else sfx.full(); }
  else if (t?.k === "bank") session!.act("bank");
  else if (t?.k === "sell" && pennyOut() && !cousin(session!)) { sfx.full(); toast("Penny's gone home. She opens in the morning.", "#9fb4ff", "moon"); }
  else if (t?.k === "sell" || t?.k === "scrap") { if (session!.inv.bank.length) showBox(); else { sfx.full(); merchants?.empty(t.k); } }
  else if (t?.k === "shop") openShop(!shopOpen, t.at);
  else if (t?.k === "hoist") session!.act("hoist", t.n);
  else if (shopOpen && shopAt === "hatch") openShop(false);
  else if (t?.k === "spot" && t.kind === "hatch") openShop(true, "hatch");
  else if (t?.k === "spot") session!.act("spot", t.n);
  else if (t?.k === "fort") { if (t.lv < FORT_MAX && session!.inv.cash >= t.cost && !building(session!.slot)) session!.act("fortUp"); else sfx.full(); }
  else if (t?.k === "full") sfx.full();
}
/** X where there is a till: STEVE's counter (or, on the old test maps, your own fort) */
function canSalvage(): number {
  const s = session;
  if (!s || s.status !== "live" || !s.inv.bank.length) return -1;
  if (YARD.scrapPad) return counterAt()?.id === "scrap" ? s.inv.bank[0].kind : -1; // (RB37: Steve scraps, and nobody else)
  return YARD.forts[s.slot] && atHome(s) ? s.inv.bank[0].kind : -1;
}
/** (RB31.2) a level 6 fort has its own till: PENNY's cousin (the moustache is felt) buys at home, for exactly what she pays */
const cousin = (s: ClientSession) => (s.forts[s.slot] ?? 1) >= PRIVATE_SALE && atHome(s);
function salvage() { if (canSalvage() >= 0 || cousin(session!)) showBox(); }

// ------------------------------------------------------------------------------------------------ HUD
/** (RB23.1) each fort's own places (its UPGRADES board, where you stand to use it), the forts being built right now, and `?fort=1..6` (or 9: four different) for pictures */
const FORT_AT = YARD.forts.map((f) => fortFrame(f));
const builds: { slot: number; until: number; next: number; knock: number }[] = [];
const building = (slot: number) => builds.some((b) => b.slot === slot);
const flying: { x: number; y: number; z: number; yaw: number; roll?: number }[] = [];
/** (RB23.2) each fort's stash as laid out on its shelves: worked out again only when the stash or the level changes */
const shelves: { key: string; lay: ReturnType<typeof stashLayout> }[] = [];
let cratesUp = false;
/** are you AT HOME, as the host sees it? In a match on the city: anywhere inside your fence. Otherwise: on your mat. */
/** (RB39) the thing you are hauling has a place of its own: is ITS middle inside your fence? null: you aren't hauling anything (the host's rule is `Sim.delivered`) */
let shopNoiseAt = 0;
/** (RB39) five tiers of cake don't travel like a safe does */
const WOBBLY = new Set(["wedding_cake", "croquembouche", "light_rig"]);
/** (RB39) ... and pushed in ahead of you, it counts though you are still in the gateway; the other way about: your trolley, its load aboard, is still out on the pavement while you stand in your yard: it won't bank from there, and somebody should say so */
const cartHome = (s: ClientSession): boolean => { const t = s.inv.push ? s.trolleys.get(s.inv.push) : undefined, f = YARD.forts[s.slot]; return !!t && !!f && MAP === "city" && t.load.length > 0 && inPlot(f, t.x, t.z); };
const cartOut = (s: ClientSession): boolean => { const t = s.inv.push ? s.trolleys.get(s.inv.push) : undefined, f = YARD.forts[s.slot]; return !!t && !!f && MAP === "city" && !!CLOCK.rounds && t.load.length > 0 && atHome(s) && !inPlot(f, t.x, t.z); };
function haulHome(s: ClientSession): boolean | null { const f = YARD.forts[s.slot], id = s.inv.held; if (!f || !id || !hauled(s.itemKind(id)) || MAP !== "city" || !CLOCK.rounds) return null; const it = s.items.find((i) => i.id === id); return it ? inPlot(f, it.x, it.z) : null; }
function atHome(s: ClientSession): boolean { const f = YARD.forts[s.slot]; if (!f) return false; if (MAP === "city" && CLOCK.rounds) return inPlot(f, s.me.x, s.me.z); const dx = s.me.x - f.mat.x, dz = s.me.z - f.mat.z; return dx * dx + dz * dz < f.mat.r * f.mat.r; }
let fortWant = Number(new URLSearchParams(location.search).get("fort")) || 0, squareLv = 1;
/** (RB30, RB44) WORDS ON THE SCREEN. What may be up, and for how long, is decided in ui/notices.ts: one alarm and one line, never a pile. `toast` is a line; `alarm` is a card with a big word on it, and things about the same business (`group`) change the card that is up */
const notices = new Notices(), drawnNotes = new Map<number, { el: HTMLElement; key: string }>(); const THEIRS = new Set(PLAYER_COLORS.map(String));
const RED = /^#(ff5a3c|c8351f|ff765a)$/i;
const slowWatch = new SlowWatch(); let slowAt = 0;
const short96 = (text: string) => { if (text.length > 96) { const m = /^.{18,96}?[.!?](?=\s)/.exec(text); if (m) return m[0]; } return text; };
function toast(text: string, colour = "#1b1420", ic = "", secs?: number) { if (party || resultsOn) return; /* (bad news is an alarm; what somebody else has done, and the tannoy, are only for a quiet moment) */ notices.say({ text: short96(text), colour, icon: ic, rank: RED.test(colour) ? 2 : THEIRS.has(colour) || /^PA:/.test(text) ? 4 : 3, secs }, performance.now() / 1000); }
function alarm(title: string, text: string, o: { colour?: string; icon?: string; group?: string; step?: number; rank?: Rank } = {}) { if (party || resultsOn) return; notices.say({ title, text: short96(text), colour: o.colour ?? "#ff5a3c", icon: o.icon ?? "warn", rank: o.rank ?? 2, group: o.group, step: o.step }, performance.now() / 1000); }
/** the police and the cameras: one card, and it moves on as they do */
const law = (step: number, title: string | undefined, text: string, colour = "#3f8fff") => { if (title) alarm(title, text, { colour, icon: "police", group: "law", step, rank: step >= 4 ? 1 : 2 }); else if (!party && !resultsOn) notices.say({ text, colour, icon: "police", group: "law", step, rank: 2 }, performance.now() / 1000); };
function tidyToasts(now: number) {
  const list = notices.show(now / 1000), ids = new Set(list.map((n) => n.id)); for (const [id, d] of drawnNotes) if (!ids.has(id)) { d.el.remove(); drawnNotes.delete(id); }
  { const busy = notices.urgent || (!!session?.latest && session.status === "live" && afterMe(session)); if (busy !== document.body.classList.contains("pressing")) document.body.classList.toggle("pressing", busy); } /* (RB44: with somebody after you, the shopping list rolls itself up) */
  for (const n of list) { const key = `${n.title ?? ""}|${n.text}|${n.colour}`; let d = drawnNotes.get(n.id); if (d?.key === key) continue; const fresh = !d; d ??= { el: document.createElement("div"), key }; d.key = key; d.el.className = "toast" + (n.rank <= 2 ? " big" : "") + (n.title ? " alarm" : ""); d.el.style.borderLeftColor = n.colour; d.el.innerHTML = n.icon ? icon(n.icon) : ""; if (n.title) { const b = document.createElement("b"); b.textContent = n.title; b.style.color = n.colour; const i = document.createElement("span"); i.textContent = n.text; const w = document.createElement("div"); w.append(b, i); d.el.append(w); } else d.el.append(n.text); if (fresh) { drawnNotes.set(n.id, d); if (n.rank <= 2) $("toasts").prepend(d.el); else $("toasts").append(d.el); } }
}
/** (RB30) HOW DOES THIS WORK? A few words by your equipment when you first get a thing, or while you hold one that has a use */
let tipFor = "", tipUntil = 0;
function showTip(id: string | null, name = "", secs = 8) {
  if (!id) { if (tipFor && performance.now() > tipUntil) { tipFor = ""; $("tip").classList.add("hidden"); } return; }
  tipUntil = performance.now() + secs * 1000; if (tipFor === id) return; tipFor = id;
  const t = tradeOffs(id); $("tip").innerHTML = `${icon(id)}<div><b>${name}</b><span>${t.good}.${t.bad ? ` ${t.bad}.` : ""}</span><em>${t.how}</em></div>`; $("tip").classList.remove("hidden");
}
/** what this bandit has ever done this match (the guide goes by it), and the gear they were last seen in */
const did = { grab: false, bank: false, sell: false, scrap: false, build: false }; let gearSeen = 0;
const who = (slot: number) => (slot === session?.slot ? "You" : session?.roster.find((r) => r.slot === slot)?.name ?? "Someone");
/** (RB28) a merchant's word (and a shredder's appetite) for whoever has just traded */
function atTheCounter(e: SimEvent, me: number) {
  if (!merchants) return; const by = "by" in e ? (e as { by: number }).by : -1, p = e.t === "salvage" || e.t === "trade" || e.t === "sold" || e.t === "buy" || e.t === "fort" ? whereP(by) : null; if (!p) return;
  const at = MERCHANTS.find((m) => { const q = padOf(m); return Math.hypot(p.x - q.x, p.z - q.z) < q.r + 0.8; }); if (!at) return;
  if (at.id === "scrap" && (e.t === "salvage" || (e.t === "trade" && !e.cash))) merchants.ate(e.t === "salvage" ? MATERIALS.filter((m) => LOOT[e.kind].salvage[m]) : MATERIALS.filter((m) => e.parts[m]));
  if (by === me) merchants.thank(at.id, ("cash" in e ? Number(e.cash) : 0) >= 250);
}
/** (RB37) SHIFTY PETE: over one shoulder, over the other, coat open for a second when he has sold you something */
let peteSold = -1e9;
function pete(now: number) { const k = YARD.tricksKeeper, d = k ? staffExtra.find((x) => x.outfit === "dealer") : undefined; if (!k || !d) return; const t = (now / 1000) % 7.4, g = t < 1.1 ? 1 : t > 3.4 && t < 4.3 ? -1.2 : 0; peteTurn += (g - peteTurn) * 0.2; const sold = now - peteSold < 2200; d.yaw = k.yaw + (sold ? 0 : peteTurn * 1.15); d.pose = { ...(d.pose ?? {}), mood: sold ? "pleased" : Math.abs(peteTurn) > 0.4 ? "scared" : "shifty", carrying: sold && now - peteSold < 1300 }; }
let peteTurn = 0;
function onEvent(e: SimEvent) {
  bench?.event(e.t)
  if(bench&&e.t==='punch'&&e.ko)bench.event('knockout')
  const me = session!.slot;
  if (e.t === "phase" || e.t === "over" || e.t === "sudden") air.turn(); if (e.t === "buck") { air.shared(e, matches, session!.latest?.tick ?? e.tick); return; } if (e.t === "buckoff") { air.off(e.n, matches); return; }
  if (e.t === "rich" && e.mark >= 3) air.expect("win");
  reportNews(e); atTheCounter(e, me);
  if ("by" in e && e.by === me) { if (e.t === "grab") did.grab = true; else if (e.t === "bank") did.bank = true; else if (e.t === "sold" || (e.t === "trade" && e.cash)) did.sell = true; else if (e.t === "salvage" || e.t === "trade") did.scrap = true; else if (e.t === "fort") did.build = true; }
  if(e.t==="crane"){
    const was=crane.owner,prev=crane.phase;
    Object.assign(crane,e);
    if(e.owner===me && was!==me){
      craneLeave=false;craneDir=-1;keys.clear();endCharge(false);yaw=Math.PI;pitch=-1.04;sfx.shopBell()
    }
    if(prev!==e.phase && e.phase)hear({x:was>=0?session!.me.x:0,z:was>=0?session!.me.z:0},()=>{if(operating())sfx.claw()});
    if(was===me && e.owner<0){
      keys.clear();pitch=0;craneLeave=false;
      if(e.message){toast(e.message);if(e.message.startsWith("Prize"))sfx.lootChime(3);else sfx.beep(.7)}
    }
    return;
  }
  if (e.t === "grab") {
    const n = LOOT[e.kind].name;
    if(LOOT[e.kind].id==="the_golden_pin"){
      const at=whereP(e.by);
      if(e.by===me || gainAt(at)>.12) {
        hear(at,()=>sfx.riff("pa",.85),"threat");
        toast("ATTENTION BOWLERS! Someone has stolen our only good pin!", "#ffcf3a");
      }
    }
    if (e.by!==me) hear(whereP(e.by),()=>{ if (!handle(e.kind)) sfx.grab(bite(e.kind)); });
    // (RB43.2, Blake: "particularly likes the merchandise pickup and pocket insertion sounds") one gesture in two halves: your hand on it, where it stood; then, if it is going in a pocket, the pocket. Nobody talks over either
    else { if (!handle(e.kind)) sfx.grab(bite(e.kind)); if (autoPocket(e.kind) || LOOT[e.kind].id === "confiscated_gear") setTimeout(() => { if (session?.inv.held !== e.item) sfx.pocket(); /* (no room for it: it is in your hand, and nothing went in a pocket) */ }, 165 + Math.random() * 45); if (LOOT[e.kind].shop !== "dirty_tricks" && LOOT[e.kind].shop !== "hot" && !nicked.has(e.item)) { nicked.add(e.item); score.mind.stole((tookAt = clockNow() / 1000)); } if (LOOT[e.kind].shop === "hot") score.mind.stole((tookAt = clockNow() / 1000)); }
    if(LOOT[e.kind].rarity===4){
      sfx.lootChime(4);
      if (e.by === me) pop("LEGENDARY!", "#ffd438");
      toast((e.by===me?"Get it home: ":who(e.by)+" grabbed ")+n+" · "+money(LOOT[e.kind].cash),"#ffd438","star");
    } else if (e.by === me) { if (LOOT[e.kind].rarity >= 2) setTimeout(() => sfx.lootChime(LOOT[e.kind].rarity), 260); if (e.rivals.length) toast(`YOINK! ${cap(the(n))} is yours.`, "#ffcf3a"); else notices.got(the(n), performance.now() / 1000); }
    else if (e.rivals.includes(me) || LOOT[e.kind].carry === "drag" || LOOT[e.kind].id === DUCK) toast(`${who(e.by)} grabbed ${the(n)}!`, PLAYER_COLORS[e.by]);
  } else if (e.t === "lost" && e.p === me) { sfx.whiff(); toast(`${who(e.to)} beat you to it!`, "#ff5a3c"); }
  else if (e.t === "raid" && e.by === me) { lastLift = clockNow(); }
  else if (e.t === "bank" && e.by === me) { if (clockNow() - tillAt > 6000) sfx.till(); else sfx.depositTick(1); tillAt = clockNow(); bankQ.banked(e.kinds, clockNow()); const v = e.worth; if (v >= 1500) pop("ABSOLUTELY LOADED!", "#8fe07a"); bankQ.delivered(e.kinds, v, session!.inv.heat > 0 ? "WITH THE POLICE STILL LOOKING." : lastLift && clockNow() - lastLift < 120000 ? "AND IT WASN'T EVEN YOURS." : ""); }
  else if (e.t === "phase") {
    const mine = me >= 0 ? { lost: e.lost?.[me] ?? 0, took: e.took?.[me] ?? 0 } : { lost: 0, took: 0 };
    if (e.to === "day") { sfx.respawn(); pop(e.round === 1 ? "GO!" : "MORNING!", "#ffcf3a"); if (e.round === 1 && !TEST) { const m = motionNote(); if (m) setTimeout(() => toast(m, "#2fb6ff"), 9000); } if (e.round === 1 || !newsroom) toast("Rob shops. Get it inside your fence before the night ends.", "#ffcf3a"); }
    else if (e.to === "night") { if (RAID.pennyShuts) { const m = merchant("sell"); if (m) hear({ x: m.n[0] * 6, z: m.n[1] * 6 }, () => sfx.shutter()); } // (two lines at the most: what has changed, and what it means for what you're holding)
      const last = e.round >= CLOCK.rounds, six = (session?.forts[me] ?? 1) >= PRIVATE_SALE; pop(last ? "FINAL NIGHT" : "NIGHT SHIFT", "#9fb4ff");
      if (RAID.pennyShuts) toast(six ? "Penny has closed. You can sell at your fort." : last ? "Last night. Bank what you can: it counts at the end." : "Penny has closed until morning.", "#9fb4ff", "moon");
      if (box.open && box.mode === "sell" && !cousin(session!)) toast("Penny shut the till. Nothing was sold.", "#ff5a3c", "warn");
    }
    else if (e.to === "prep") { sfx.whistle(0.7); pop("TIME!", "#ff5a3c"); airMine = mine.lost ? `You banked ${money(mine.took)}. The ${mine.lost === 1 ? "thing" : mine.lost + " things"} you were still carrying went back.` : mine.took ? `You banked ${money(mine.took)} this round.` : ""; }
  }
  // (RB32) NIGHT RAIDS. Its owner hears at once, wherever they are; everybody near the fort hears its alarm.
  else if (e.t === "lift") {
    const f = YARD.forts[e.from], what = lootName(e.kind);
    if (e.from === me) { // (one alarm for a break-in, however many of them there are: the card on the right names everybody)
      if (clockNow() - alarmAt > 6000) { sfx.raidAlarm(); pop("BREAK-IN!", "#ff5a3c"); } else sfx.error(); alarmAt = clockNow();
      toast(`${who(e.by)} is lifting your ${what}. You have ${RAID.secs} seconds.`, "#ff5a3c", "warn"); } else hear(f, () => sfx.raidAlarm());
    if (e.by === me) toast("Stand still. They've heard you.", "#ffcf3a", "hand");
  }
  // (RB37) THE GATES
  else if (e.t === "gate") { const g = gateAt(e.fort), mine = e.p === me, own = e.fort === me;
    if (e.how === "open") { hear(g, () => { sfx.unlock(); sfx.gate(); }); if (mine) { closeLock(); pop("IT'S OPEN!", "#5fc35f"); toast(`${GATES.open} seconds. One thing, and out.`, "#ffcf3a", "gate"); }
      else if (own) { alarmAt = clockNow(); sfx.raidAlarm(); pop("BREAK-IN!", "#ff5a3c"); toast((session!.snares[me] ?? 0) & 2 ? `BREAK-IN AT YOUR FORT. The bell says it's ${who(e.p)}.` : "BREAK-IN AT YOUR FORT. Someone has opened your front gate.", "#ff5a3c", "warn"); } else hear(g, () => sfx.raidAlarm()); }
    else if (e.how === "start") { if (own && (session!.snares[me] ?? 0) & 2 && clockNow() - alarmAt > 9000) { sfx.shopBell(); toast(`The bell: ${who(e.p)} is at your gate.`, "#ffcf3a", "warn"); } else hear(g, () => sfx.pickTick()); }
    else if (mine) { if (e.how === "fail") { closeLock(); sfx.pickDrop(); toast(`Jammed it. You still have the pick. Try again in ${GATES.retry} seconds.`, "#ff5a3c", "gate"); } else if (e.how === "off") closeLock(); else if (e.how === "shut") { hear(g, () => sfx.gate()); if (session && overLine(e.fort, session.me.x, session.me.z)) toast("Time's up. Get out: the gate still opens from inside.", "#ff5a3c", "gate"); } else if (e.how === "out") { sfx.whiff(); pop("OUT!", "#ff5a3c"); toast("You were asked to leave.", "#ff5a3c", "gate"); } }
  }
  else if (e.t === "pickgot") { if (e.how === "bought") peteSold = clockNow(); view.cue(e.by, "cheer"); if (e.by === me) { if (e.how === "bought") sfx.cash(); else sfx.pickSet(); pop("LOCKPICK!", "#ffcf3a"); toast(`${e.how === "found" ? "Somebody dropped this. " : ""}It opens one rival's gate, once.`, "#ffcf3a", "lockpick"); } }
  // (RB33) HOME SECURITY: whoever it got, and whose it is
  else if (e.t === "fitted") { const w = SNARES.find((x) => x.id === e.what)!; if (e.slot === me) { sfx.hammer(); pop("FITTED!", "#5fc35f"); toast(`${w.name}. It works day and night, on everyone but you.`, "#5fc35f", "tick"); } }
  else if (e.t === "snare") {
    const f = YARD.forts[e.from], at = e.p === me ? { x: session!.me.x, y: 0, z: session!.me.z } : whereP(e.p) ?? f, lv = session!.forts[e.from] ?? 1;
    if (e.what === "bell") { const ding = () => { sfx.shopBell(); }; if (e.from === me) { ding(); setTimeout(ding, 160); setTimeout(ding, 320); toast(`INTRUDER! ${who(e.p)} is inside your fence. Nothing touched yet.`, "#ffcf3a", "warn"); } else { hear(f, ding); setTimeout(() => hear(f, ding), 160); setTimeout(() => hear(f, ding), 320); if (e.p === me) toast(`The bell. ${who(e.from)} knows you're here.`, "#ff5a3c", "warn"); } }
    else if (e.what === "mat") { hear(at, () => { sfx.boing(); sfx.whiff(); }); view.burst(at.x, 0.3, at.z, 9, 0xc9955b, 1.1); if (e.p === me) { feel.hurt(0.35); pop("BOING!", "#ffcf3a"); toast("That mat was not a welcome mat. Hop over it.", "#ffcf3a"); } else if (e.from === me) toast(`Your mat threw ${who(e.p)} out.`, "#5fc35f", "tick"); }
    else if (e.what === "glove") { view.popGlove(e.from, lv); hear(at, () => { sfx.boing(); sfx.punchPlayer(); sfx.knockdown(); }); view.burst(at.x, 1.1, at.z, 14); if (e.p === me) { feel.hurt(0.8); pop("MERRY CHRISTMAS!", "#ff5a3c"); toast(`It was not a free gift.${e.spilled ? " Your loot went everywhere." : ""} Crouch and it goes over your head.`, "#ff5a3c"); } else if (e.from === me) { pop("DELIVERED!", "#5fc35f"); toast(`${who(e.p)} opened your present${e.spilled ? ` and dropped ${e.spilled} thing${e.spilled === 1 ? "" : "s"}` : ""}.`, "#5fc35f", "tick"); } }
  }
  else if (e.t === "liftoff") { if (e.by === me) { sfx.full(); toast(e.why === "moved" ? "You moved. Your hands came off it." : e.why === "hit" ? "Knocked off it." : e.why === "bell" ? "Too late: that's the bell." : e.why === "shut" ? "Time's up: the gate has shut." : "It's gone.", "#ff5a3c"); } else if (e.from === me) toast(`${who(e.by)} let go of your ${lootName(e.kind)}.`, "#5fc35f", "tick"); }
  else if (e.t === "raid") {
    const what = lootName(e.kind);
    if (e.from === me) { chase = { by: e.by, kind: e.kind, item: e.item, until: (session?.latest?.tick ?? 0) + RAID.fresh * SIM_HZ }; }
    if (e.by === me) { sfx.lootChime(LOOT[e.kind].rarity); pop("GOT IT!", "#5fc35f"); toast(`${who(e.from)}'s ${what}. Get it home and it's yours.${e.left ? "" : " That's the most one fort can lose in a round."}`, "#5fc35f"); }
    else if (e.from === me) { sfx.whistle(0.8); pop("ROBBED!", "#ff5a3c"); toast(`${who(e.by)} has your ${what}. Knock it out of their hands and bring it back.`, "#ff5a3c", "warn"); }
  }
  else if (e.t === "hot") { const what = nice(LOOT[e.kind].name), mine = e.by === me;
    if (e.how === "up") { hotAt = clockNow(); sfx.tnn(true); pop("WANTED!", "#ffd438"); if (!newsroom) toast(`${what} is in ${nice(PLACED[e.shop]?.plan.name ?? "a shop")}. $${HOT.bounty} for getting it home.`, "#ffd438", "star"); }
    else if (e.how === "taken") { hotAt = clockNow(); if (mine) { sfx.tnn(true); toast(`You have ${what.replace(/^The /, "the ")}. Everyone has been told.`, "#ff4545", "star"); } else if (!newsroom) toast(`${who(e.by)} has ${what.replace(/^The /, "the ")}. Last seen near ${spotName(e.x, e.z)}.`, "#ffd438", "star"); }
    else if (e.how === "dropped") { hotAt = clockNow(); if (!newsroom) toast(`${what} has been dropped near ${spotName(e.x, e.z)}.`, "#ffd438", "star"); }
    else if (e.how === "home") { if (mine) { sfx.cash(); pop(`+$${HOT.bounty}`, "#5fc35f"); toast(`${what} is in your stash. $${HOT.bounty} reward.`, "#5fc35f", "star"); } else if (!newsroom) toast(`${who(e.by)} banked ${what.replace(/^The /, "the ")}.`, "#ffcf3a", "star"); } }
  else if (e.t === "over") { box.hide(); openShop(false); closeLock(); endCharge(false); if (e.how === "rich") startParty(e.winner, e.levels[e.winner] ?? 5, e.scores.find((x) => x.slot === e.winner)?.name ?? "SOMEBODY"); else { sfx.bigShot(); pop(e.winner === me ? "YOU WIN!" : e.winner < 0 ? "A DRAW!" : "TIME'S UP!", e.winner === me ? "#ffcf3a" : "#fff7dc"); resultsAt = clockNow() + 2200; } }
  else if (e.t === "rich") { if (e.slot === me) { const share = [0, 25, 50, 75, 90, 100][e.mark]; sfx.lootChime(Math.min(4, e.mark)); if (e.mark === 5 && e.level < WEALTH.level) toast(`You have the money. Now build a level ${WEALTH.level} fort without spending it.`, "#ffd438", "moneybag"); else if (e.mark < 5) toast(`${share}% of the way to FILTHY RICH.`, "#ffd438", "moneybag"); } }
  else if (e.t === "deadheat") { sfx.lootChime(4); pop("DEAD HEAT!", "#ffcf3a"); toast(e.tied.includes(me) ? "Two of you got rich in the same instant. Whoever gets a dollar ahead first wins." : `${e.tied.map(who).join(" and ")} got rich in the same instant. First to get a dollar ahead wins.`, "#ffcf3a", "crown"); }
  else if (e.t === "sudden") {
    sfx.raidAlarm(); pop("SUDDEN DEATH!", "#ffcf3a");
    toast(e.tied.includes(me) ? `You are LEVEL at the top. THE GOLDEN DUCK is in the market: hold it in your own fort for ${MATCH.duck} seconds to win. ${e.secs} seconds. Anything goes, and every gate is open.` : `${e.tied.map(who).join(" and ")} are level. THE GOLDEN DUCK is in the market: first of them to get it home wins. You can help, or not.`, "#ffcf3a");
  }
  else if(e.t==="trade"&&e.by===me){
    const msg=e.cash?"+"+money(e.cash):"SHREDDED!";
    if(e.cash)sfx.cash();else sfx.smash("pallet");
    box.receipt(msg);toast(e.cash?`SOLD ${e.count} THINGS: +${money(e.cash)}${e.bonus?` (${money(e.bonus)} of it your fort's bonus)`:""}`:"+"+yieldText(e.parts),"#59E66B",e.cash?"cash":"scrap");
  }
  else if (e.t === "sold") { if (e.by === me) { box.receipt("+"+money(e.cash));sfx.cash(); toast(`SOLD ${the(LOOT[e.kind].name)}: +${money(e.cash)}${e.bonus ? ` (${money(e.bonus)} bonus)` : ""}`, "#5fc35f", "cash"); } }
  else if (e.t === "salvage" && e.by === me) { box.receipt("SHREDDED!");sfx.smash("pallet"); toast(`+${yieldText(LOOT[e.kind].salvage)}`, "#2fb6ff", "scrap"); }
  else if (e.t === "snag") { if (e.by === me) { sfx.bonk?.(); toast(e.why === "stuck" ? "IT'S STUCK ON SOMETHING. You've lost your grip: go back for it." : "MIND OUT BELOW!", "#ffe02e", "drag"); } }
  else if (e.t === "slip") { if (e.p !== me) hear(whereP(e.p), () => sfx.tumble()); /* (RB43.8: from where they are. It was in the middle of everybody's head, wherever they fell) */ toast(e.p === me ? "WHOOPS!" : `${who(e.p)} hit a banana peel!`, "#ffe02e"); }
  else if (e.t === "spotted") {
    // shop staff: they saw someone. Everybody near hears it; the one they saw is told what it means
    const st = KEEPERS[e.staff], g = st ? gainAt({ x: st.x, y: 0, z: st.z }) : 0; if (e.how !== "bell") { const k = keep(e.staff); k.after = e.p; k.known.add(e.p); }
    keeperSays(e.staff, e.how === "bell" || e.how === "busy" ? "keeper_gasp" : "keeper_alert", () => sfx.npcVoice(e.how === "alarm" ? 0.8 : 1.1, 1, true)); hear(st, () => { if (e.how === "alarm") sfx.alarm("shop"); else if (e.how === "call") sfx.whistle(0.7); else if (e.how === "bell") sfx.checkout(); }, "threat");
    if (e.p === me) {
      // (RB44, Blake: "Use one concise notification". It was a word across the screen AND a line AND the police's own line)
      const cam = e.how === "call" && e.shop === "battery"; if (cam) sfx.cameraFlash();
      if (e.how === "busy") law(0, "I SAW THAT!", "He can't leave what he's guarding. He will remember you, though.", "#ff5a3c"); else if (e.how === "warn") law(0, "OI! PUT IT BACK!", "That was the WARNING. Next time they ring the police.", "#ff5a3c"); else if (e.how === "chase") law(1, "OI!", "The keeper's coming: leg it, or dodge him.", "#ff5a3c");
      else if (e.how === "bell") law(1, "DING DING!", "They rang the bell. The nearest policeman is coming for a look.", "#ff5a3c"); else if (cam) law(1, "CAUGHT ON CAMERA!", "It's gone straight to the police.", "#ff5a3c"); else if (e.how === "call") law(1, "SPOTTED!", "They've rung the police.", "#ff5a3c"); else law(1, "ALARM!", "He's calling it in, and then he's coming for you. Go!", "#ff5a3c");
    } else if (g > 0.05) toast(`${who(e.p)} got spotted nicking something.`, PLAYER_COLORS[e.p]);
  } else if (e.t === "nab") {
    hear(whereP(e.p), () => sfx.bonk());
    if (e.saw) hear(whereP(e.p), () => sfx.riff("saw"));
    if (e.p === me) { feel.hurt(e.saw ? 0.8 : 0.4); pop(e.saw ? "SAWN OFF!" : "GOTCHA!", "#ff5a3c"); if (e.guards) { keptMine = session!.items.reduce((b, i) => { const d = Math.hypot(i.x - session!.me.x, i.z - session!.me.z); return i.kind === e.kind && d < b.d ? { d, id: i.id } : b; }, { d: 6, id: 0 }).id; } /* (RB43.1: the tag over it says the rest) */ else if (e.kind !== undefined) { bankQ.taken(e.kind, PLACED.find((s) => s.plan.id === e.shop)?.plan.name ?? "THE SHOP", clockNow(), e.staff + session!.latest!.tick); sfx.stampDown(); setTimeout(() => sfx.paper(), 140); } else toast(e.saw ? "MR. GRIMSHAW caught you with the flat of his handsaw." : "Flattened. You had nothing of theirs on you.", "#ff5a3c"); }
  } else if (e.t === "reclaim") { const st = session!.staff.get(e.staff) ?? KEEPERS[e.staff]; hear(st, () => sfx.card()); if (e.p === me) { bankQ.taken(e.kind, PLACED.find((s) => s.plan.id === e.shop)?.plan.name ?? "THE SHOP", clockNow(), e.staff + session!.latest!.tick); sfx.stampDown(); setTimeout(() => sfx.paper(), 140); }
  } else if (e.t === "lunge") {
    keep(e.staff).leapt = frameT; keep(e.staff).after = e.p; keeperSays(e.staff, "keeper_effort", () => sfx.npcVoice(0.85, 0.9, true), -11, true);
  } else if (e.t === "duck") {
    keeperSays(e.staff, "keeper_gasp", () => sfx.npcVoice(1.6, 0.8, true));
  } else if (e.t === "outrage") {
    const st = session!.staff.get(e.staff) ?? KEEPERS[e.staff], g = st ? gainAt({ x: st.x, y: 0, z: st.z }) : 0;
    keeperSays(e.staff, "keeper_alert", () => sfx.npcVoice(0.7, 1, true)); hear(st, () => sfx.riff("saw", 0.7), "threat");
    if (e.p === me) { pop("THE MANAGER!", "#ff5a3c"); toast("MR. GRIMSHAW saw that, and he has a handsaw. Get out of his shop.", "#ff5a3c"); }
    else if (g > 0.05) toast(`${who(e.p)} has upset the manager. He has a handsaw.`, PLAYER_COLORS[e.p]);
  } else if (e.t === "bop") {
    const st = session!.staff.get(e.staff) ?? KEEPERS[e.staff];
    hear(st, () => { sfx.punchPlayer(); sfx.knockdown(); });
    if (e.by === me) { punchMet(); pop("BOP!", "#ffcf3a"); toast("You floored the staff. That won't last long.", "#ffcf3a"); }
  }
  else if (e.t === "cop") {
    const c = session!.cops.get(e.cop), mine = e.p === me;
    if (e.how === "sent") { copSays(e.cop, "police_radio", null, -15); if (mine) { sfx.siren(0.4); law(2, notices.urgent ? undefined : "POLICE!", "The police are on their way. Get out of sight."); } }
    else if (e.how === "oi") { copSays(e.cop, (e.cop + sighted++) % 2 ? "police_whistle" : "cop_alert", () => sfx.whistle()); if (mine) law(3, "OI! YOU!", "A cop has seen you. Run: he's faster than your walk, slower than your sprint."); }
    else if (e.how === "freeze") { copSays(e.cop, "cop_alert", () => sfx.npcVoice(0.75, 1, true), -10, true); if (mine) { pop("FREEZE!", "#ff5a3c"); sfx.slapWindup(); } }
    else if (e.how === "miss") { if (mine) { pop("MISSED!", "#5fc35f"); sfx.whiff(); } }
    else if (e.how === "lost") { copGags.lost(e.cop, clockNow()); copSays(e.cop, "cop_lost", null, -12); if (mine) law(5, "LOST THEM!", "Stay out of sight and the heat cools.", "#5fc35f"); }
    else if (e.how === "aim") { hear(c, () => sfx.slapWindup(), "threat"); if (mine) law(4, "TASER!", "Dodge (Q), slide, or get round a corner before it fires.", "#c8a51f"); }
    else if (e.how === "clang") { hear(c, () => sfx.bonk()); if (mine) { pop("CLANG!", "#9fd4ee"); toast("Riot gear: it bounced off. The helmet takes one punch; the shield stops what you throw at his front.", "#1f6fb5"); } }
    else if (e.how === "down") { if (c && !c.riot) { const from = whereP(e.p); copGags.floored(e.cop, c.x, c.z, from?.x ?? c.x - 1, from?.z ?? c.z); } hear(c, () => { sfx.punchPlayer(); sfx.knockdown(); }); if (mine) { punchMet(); pop("BOP!", "#ffcf3a"); toast("You punched a police officer. They want you badly now.", "#ff5a3c"); } }
  } else if (e.t === "zap") {
    const c = session!.cops.get(e.cop), at = whereP(e.p);
    hear(c, () => sfx.zap(), "threat");
    if (e.hit && at) view.burst(at.x, at.y + 1, at.z, 12, 0xfff27a, 1.3);
    if (e.p === me) { if (e.hit) { feel.hurt(0.7); pop("ZAPPED!", "#fff27a"); toast("Tasered. You're flat on your back for two seconds, and he's coming.", "#c8a51f"); } else { pop("MISSED!", "#5fc35f"); } }
  } else if (e.t === "pcar") {
    if (e.p === me && e.how === "called") { law(3, "POLICE CAR COMING!", "It can't leave the road: use the alleys."); }
    else if (e.p === me && e.how === "spotted") { sfx.siren(0.9); law(3, "SPOTTED!", "A patrol car has seen you. It can't leave the road."); }
    else if (e.p === me && e.how === "stopped") law(4, "THEY'RE OUT OF THE CAR!", "Two of them, and they're after you.");
  } else if (e.t === "bust") {
    if (e.p === me) { closeLock(); jailSounds(e.p === me); feel.hurt(0.5); pop("NICKED!", "#3f8fff"); /* (the slip says the rest: ui/nicked.ts) */ }
    else toast(`${who(e.p)} got nicked!${e.lost ? " Their loot is in the police evidence room." : ""}`, PLAYER_COLORS[e.p]);
  } else if (e.t === "buy" && e.gear === SHOP_SIZE) {
    if (e.by === me) { sfx.cash(); pop("SOLD!", "#5fc35f"); showTip("trolley", TROLLEY.name, 10); }
    else toast(`${who(e.by)} bought a ${TROLLEY.name}. It'd be a shame if somebody tipped it over.`, PLAYER_COLORS[e.by]);
  } else if (e.t === "stow") {
    if (e.by === me) { sfx.drop(); toast(`In the trolley: ${the(LOOT[e.kind].name)}.`, "#ffcf3a"); }
  } else if (e.t === "hoist") {
    const h = session?.hoistAt[e.n];
    // (Blake: "a quick buzzer and then it drops": the buzzer now, the crash when it lands)
    hear(h, () => { if (e.up) sfx.ratchet(); else sfx.unlock(); });
    if (!e.up && h) landings.push({ n: e.n, at: (session?.latest?.tick ?? 0) + Math.round((HOIST.warn + HOIST.drop) * 60) });
  } else if (e.t === "play") {
    const p = session?.spotAt[e.n];
    if(p?.what==="sling"){
      if(e.by===me){sfx.lootChime(2); toast("Padded sling fitted! Heavy loot slows you less.");}
      return;
    }
    if (p && p.shop === lastShop && PLACED[p.shop].plan.id === "bass") dj.quiet(clockNow() / 1000); if (p && hear(p, () => sfx.riff(p.what))) view.burst(p.x, p.y + 1.2, p.z, 3, 0xff5ad8, 0.5);
  } else if (e.t === "lights") {
    const p = session?.spotAt.find((x) => x.shop === e.shop && x.kind === "lights");
    hear(p, () => sfx.lightSwitch()); if (PLACED[e.shop] && lastShop === e.shop) dj.quiet(clockNow() / 1000);
    if (e.by === me) toast(e.on ? "Lights on." : "Lights OFF. The staff can barely see past the end of the counter now.", "#9fb4ff");
  } else if (e.t === "amp") {
    const p = session?.spotAt[e.n];
    hear(p, () => sfx.riff("whine"), "threat"); if (p && p.shop === lastShop) dj.quiet(clockNow() / 1000); /* (RB43.7: the shop's own speakers give way) */
    if (e.by === me) toast("You turned it up to 11...", "#ffb347");
  } else if (e.t === "blast") {
    const p = session?.spotAt[e.n], g = p ? gainAt(p) : 0;
    ampUntil = performance.now() + AMP.again * 1000;
    if (p && hear(p, () => sfx.riff("blast"), "threat")) { view.burst(p.x + Math.sin(p.yaw) * 1.5, 1.2, p.z + Math.cos(p.yaw) * 1.5, 14, 0xffe02e, 1.6); if (g > 0.4) feel.hurt(e.hit.includes(me) ? 1 : 0.35); }
    if (e.hit.includes(me)) { pop("WHAM!", "#ff5ad8"); toast("Flattened by a wall of noise. Somebody turned THE BIG AMP up to 11.", "#ff5ad8"); }
  } else if (e.t === "sag") {
    const h = session?.hoistAt[e.n], g = h ? gainAt({ x: h.x, y: 0, z: h.z }) : 0;
    hear(h, () => { sfx.impact("metal", 9); sfx.bonk(); });
    if (h && g > 0.3) { view.burst(h.x, 0.3, h.z); toast("That was its last wheel. It's sitting on its brake discs now."); }
  } else if (e.t === "tip") {
    const g = gainAt({ x: e.x, y: 0, z: e.z });
    hear(e, () => sfx.crash(e.car ? 1 : 0.7));
    view.burst(e.x, 0.9, e.z);
    if (e.by === me) pop("TIPPED IT!", "#5fc35f");
    else if (g > 0.3 && e.car) toast("A car sent the trolley flying.", "#ffcf3a");
  } else if (e.t === "buy") {
    view.cue(e.by, "cheer"); if (e.gear >= GEAR.length && e.gear < SHOP_SIZE) peteSold = clockNow();
    const g = e.gear < GEAR.length ? GEAR[e.gear] : TRICKS[e.gear - GEAR.length], dirty = e.gear >= GEAR.length;
    if (e.by === me) { sfx.cash(); pop("SOLD!", "#5fc35f"); if (!dirty) showTip(g.id, g.name, 10); }
    else toast(`${who(e.by)} bought ${dirty ? "a" : "the"} ${g.name}${dirty ? " from Shifty Pete" : ""}.`, PLAYER_COLORS[e.by]);
  } else if (e.t === "wear") { if (e.by === me) { sfx.stash(); box.refresh(); }
  } else if (e.t === "hatch") { if (e.by === me) { sfx.error(); toast({ none: "Nothing in the back. The officer didn't look up.", gone: "Somebody had that one just before you.", full: "You've no room for that. Put something down first.", push: "Let go of the trolley first." }[e.why], "#1f6fb5"); }
  } else if (e.t === "regear") {
    const names = listed(gearNames(e.gear));
    if (e.by === me) { sfx.stash(); pop("KITTED OUT!", "#5fc35f"); toast(`From the evidence room: the ${names}. Yours now.`, "#5fc35f"); }
    else toast(`${who(e.by)} took the ${names} from the evidence room.`, PLAYER_COLORS[e.by]);
  } else if (e.t === "trap") {
    if (e.p >= 0) hear(whereP(e.p), () => { if (e.what === "peel") sfx.slip(); sfx.tumble(); }); else if (e.cop >= 0) hear(session!.cops.get(e.cop), () => { if (e.what === "peel") sfx.slip(); sfx.knockdown(); }); // (RB43.8: a policeman's fall too, from where he fell, and for everybody near it)
    if (e.p === me) { feel.hurt(0.5); pop(e.what === "peel" ? "WHOOPS!" : "MARBLES!", "#ffe02e"); toast(e.by === me ? `Your own ${e.what === "peel" ? "banana peel" : "marbles"}. Well done.` : `${who(e.by)}'s ${e.what === "peel" ? "banana peel" : "marbles"} got you.`, "#ffe02e"); }
    else if (e.by === me) { pop("GOT 'EM!", "#5fc35f"); toast(e.cop >= 0 ? `A cop went over on your ${e.what === "peel" ? "banana peel" : "marbles"}. You are more wanted for it.` : `${who(e.p)} went over on your ${e.what === "peel" ? "banana peel" : "marbles"}.`, "#5fc35f"); }
  } else if (e.t === "use") {
    const g = gainAt({ x: e.x, y: 0, z: e.z });
    hear(e, () => { if (e.what === "horn") { sfx.truckHorn(); sfx.honk(); } else { sfx.squeak(); if (e.hit) { sfx.punchPlayer(); sfx.knockdown(); } else sfx.whiff(); } }, e.what === "horn" ? "threat" : "normal");
    if (e.what === "chicken") view.cue(e.by, "punch");
    if (e.by === me) { if (e.what === "chicken") { feel.punchOut(view.fistSide); pop(e.hit ? "SQUEAK! WALLOP!" : "SQUEAK. (MISSED.)", e.hit ? "#ffcf3a" : "#b9b2a4"); } else pop("HOOOONK!", "#ffcf3a"); }
    else if (e.what === "horn" && g > 0.3) feel.hurt(0.3);
  } else if (e.t === "prize") {
    // (RB22.4b, the review's idea: "a store-wide announcement when stolen") everyone in that shop hears it
    const at = PLACED.find((s) => s.plan.id === e.shop), me = session!.me;
    if (at) { const [u, v] = toPlan(at, me.x, me.z); if (inShop(at.plan, u, v)) { sfx.riff("pa", 0.9); toast(`PA: "ATTENTION. ${LOOT[e.kind].name.replace(/ \(.*/, "")} HAS LEFT ITS SHELF. THIS IS NOT A DRILL${e.shop === "rivet" ? ". DRILLS ARE IN AISLE TWO" : ""}."`, "#e8792a"); } }
  } else if (e.t === "fork") {
    const g = gainAt({ x: session!.fork.x, y: 0, z: session!.fork.z });
    if (e.how === "off") { if (e.by === me) toast("KEV is off his forklift. R climbs on: W and S drive, the mouse steers.", "#ffcf3a"); else if (g > 0.05 && e.by >= 0) toast(`${who(e.by)} knocked KEV off his forklift.`, PLAYER_COLORS[e.by]); }
    else if (e.how === "stolen") { { const at = PLACED.find((p) => p.plan.id === "rivet"); if (at) { const [x, z] = toWorld(at, at.plan.W / 2, at.plan.D / 2); hear({ x, z }, () => sfx.riff("pa", 0.7)); } } // (RB43.8: the shop's own loudspeakers, so you hear it if you are near the shop)
      { const at = PLACED.find((p) => p.plan.id === "rivet"), q = session!.me; if (at) { const [u, v] = toPlan(at, q.x, q.z); if (inShop(at.plan, u, v)) toast('PA: "ATTENTION CUSTOMERS. WHOEVER HAS TAKEN THE FORKLIFT IS REMINDED THAT WE DO NOT OFFER A VEHICLE RENTAL SERVICE."', "#e8792a"); } }
      if (e.by === me) { pop("VROOM!", "#ffcf3a"); toast(CLOCK.rounds ? "The forklift is yours. One big thing on the forks, four hand-sized on the roof. Drive it into your fort: the cargo banks in 10 seconds." : "The forklift is yours. One big thing on the forks, four hand-sized on the roof. Drive onto your mat and E banks the lot.", "#ffcf3a"); } else toast(`${who(e.by)} has stolen RIVET's forklift.`, PLAYER_COLORS[e.by]); }
    else if (g > 0.05) toast("KEV has his forklift back.", "#59E66B");
  } else if (e.t === "fort") {
    // (Blake: "a quick build gag") two seconds of dust and hammering, then the new level stands
    hear(YARD.forts[e.slot],()=>sfx.packingTape());
    view.planFort(e.slot, e.to, session!.snares[e.slot] ?? 0); // (RB35.1: worked out while he hammers, so it doesn't cost anybody a frame when it stands)
    builds.push({ slot: e.slot, until: clockNow() + FORT.build * 1000, next: 0, knock: 0 });
    if (e.by === me) { openShop(false); toast(`Building ${FORT_NAMES[e.to]}. ${money(e.cost)}: financially questionable.`, "#ffcf3a", "hammer"); }
  } else if (e.t === "fortup") {
    if (e.level > 1) view.cue(e.slot, "cheer");
    const f = YARD.forts[e.slot], who = session?.roster.find((r) => r.slot === e.slot)?.name;
    hear(f, () => sfx.confirm());
    if (f) for (let k = 0; k < 4; k++) view.burst(f.x + (Math.random() - 0.5) * 6, 1 + Math.random() * 3, f.z + (Math.random() - 0.5) * 6, 9, k % 2 ? 0xffffff : 0xffcf3a, 1.6);
    if (who && e.level > 1) { if (e.slot === me) pop("LEVEL " + e.level + "!", "#8fe07a"); toast(e.slot === me ? `${FORT_NAMES[e.level]} is yours.` : `${who} built ${FORT_NAMES[e.level]}.`, "#59E66B", "fort"); }
  } else if (e.t === "stocked") {
    toast(`The shops have restocked: ${e.n} empty ${e.n === 1 ? "shelf" : "shelves"} filled.`, "#59E66B");
  } else if (e.t === "restock") {
    if (session!.latest && session!.latest.tick > 600) toast(SQUARE ? "Morning: BARRY has fresh stock." : "Morning: RITA's stall has fresh stock.", "#1f6fb5");
  } else if (e.t === "lock") {
    if (e.p === me) { lockTick = e.tick; lockUi.start(e.seed, Math.max(0, ((session!.latest?.tick ?? e.tick) - e.tick) / 60), e.gate === undefined ? null : { who: esc(named(e.gate)), tough: !!e.tough }); document.body.classList.add("picking"); keys.clear(); }
  } else if (e.t === "lockr") {
    if (e.p !== me && e.r === "guard") hear(whereP(e.p), () => sfx.guard());
  } else if (e.t === "free") {
    if (e.p === me) closeLock();
    if (e.p === me) { sfx.unlock(); toast(e.how === "served" ? "Time served. Off you go, and behave." : "You're out the back. Still wanted: leg it.", "#5fc35f"); }
  }
  else if (e.t === "find") { // (RB38) a fist on a bin. Everybody near hears it and sees what comes out
    const f = YARD.finds?.[e.n]; if (f && session) { const mine = e.by === me, r = FINDS[f.kind], who = players.find((q) => q.slot === e.by), gag = SURPRISES[e.gag], rare = e.loot >= 0 ? LOOT[e.loot].rarity : -1;
      if (!e.again) session.finds[e.n] = true; view.rummage?.hit(e.n, !e.again, e.gag, clockNow() / 1000, mine ? session.me : who);
      hear(f, () => { sfx.impact(r.sound, e.again ? 5 : 11, e.again ? 0.6 : 1); if (e.again) return; if (f.kind === "vending") setTimeout(() => hear(f, () => sfx.canDrop()), 420); if (f.kind === "dumpster") setTimeout(() => hear(f, () => sfx.lid()), 900); if (f.kind === "dumpster" || f.kind === "bin") { sfx.hinge(); setTimeout(() => hear(f, () => sfx.rummage()), 170); } if (f.kind === "crate") sfx.smash("pallet"); if (f.kind === "vending") { sfx.thing("metal", 6); if (e.coins) sfx.cash(); } if (gag === "duck") sfx.squeak(); else if (gag === "fumes") sfx.fart(); else if (gag === "papers" || gag === "packing") { sfx.paper(); sfx.paper(); } else if (gag === "smaller") sfx.boing(); else if (gag === "pigeon") sfx.flutter(); else if (gag === "peel") sfx.whiff(); else if (gag === "cans") for (let k = 0; k < 5; k++) setTimeout(() => hear(f, () => sfx.thing("metal", 4 + k % 3)), 120 + k * 130); if (rare >= 2) sfx.confirm(); });
      if (!e.again) { view.burst(f.x + Math.sin(f.yaw) * r.r, r.h, f.z + Math.cos(f.yaw) * r.r, rare >= 2 ? 16 : 7, rare >= 0 ? RARITY[rare].colour : 0xcbb79a, rare >= 3 ? 1.8 : 1); if (gag === "clock") for (let k = 0; k < 6; k++) setTimeout(() => hear(f, () => sfx.shopBell()), 250 + k * 380); if (gag === "bag") setTimeout(() => hear(f, () => sfx.thing("rubber", 6)), 800); }
      if (mine && e.stuck) { pop("IT'S JAMMED!", "#ffcf3a"); toast("There's something in there, and no room for it to come out. Clear the way and try again.", "#c98a2a", "crate"); }
      if (mine && !e.again) { punchMet(); if (rare >= 3) pop(rare === 4 ? "LEGENDARY!" : "EPIC!", RARITY[rare].css); else if (rare === 2) pop("RARE!", RARITY[2].css); else if (e.coins) pop(`+$${e.coins}`, "#7dff5a"); else if (e.loot < 0) pop({ duck: "QUACK", fumes: "PHWOAR", papers: "OLD NEWS", smaller: "A SMALLER BOX", clock: "BRRRING!", bag: "BONK", packing: "JUST PACKING", pigeon: "OCCUPIED", peel: "MIND YOUR STEP", cans: "BUY ONE, GET ELEVEN", bubbles: "SOAP" }[gag as string] ?? "NOTHING", "#cbb79a"); } } }
  else if (e.t === "wait") { for (const id of e.ids) walkers.hold(id, e.tick, WAIT.look); }
  else if ((e.t as string) === "crowdset") walkers.load((e as unknown as { s: number[][] }).s);
  else if (e.t === "scare") { for (const id of e.ids) walkers.scare(id, e.tick); }
  else if (e.t === "seen") {
    if (e.p === me) {
      sfx.whistle(0.6);
      const saw = e.by === "cop" ? "A cop" : e.by === "staff" ? "The staff" : "Somebody", rang = e.by === "cop" ? "." : " and rang the police."; law(1, e.by === "cop" ? "OI!" : "SOMEBODY SAW THAT!", e.why === "fork" ? `${saw} saw you take the forklift${rang}` : e.why === "hit" ? `${saw} saw you hit them${rang}` : "A cop saw you rob them. WANTED.");
    }
  }
  else if (e.t === "npc") {
    walkers.hit(e.id, e.tick);
    if (hear(e, () => { sfx.punchPlayer(); sfx.knockdown(); sfx.npcVoice(0.9 + (e.id % 5) * 0.08, 1, true); })) view.burst(e.x, 1.2, e.z);
    if (e.by === me) { punchMet(); pop(e.how === "slide" ? "STRIKE!" : e.how === "trap" ? "GOT ONE!" : "BOP!", "#ffcf3a"); toast(e.how === "slide" ? "You bowled a pedestrian over." : e.how === "trap" ? "A pedestrian went over on your trap. Oops." : "You decked a pedestrian. Rude.", "#ffcf3a"); }
  }
  else if (e.t === "trouble") { if (e.how === "start") { const id = idOf(e); newsroom?.report(newsOf(e, roughly(e), pickOne), TROUBLES[e.def].news === "local" ? 1 : 2, performance.now() / 1000); if (id === "blackout") sfx.zap(0.5); else if (id === "burst") hear({ x: e.x, z: e.z }, () => sfx.splash()); } else if (idOf(e) === "panic") RUSH.had = 0; }
  else if (e.t === "spill") { const it = session?.items.find((q) => q.id === e.item); hear(it, () => sfx.impact(isBig(e.kind) ? "wood" : "cardboard", 5, 0.8)); if (it) { view.burst(it.x, 0.6, it.z, 5, 0xc9a274); fuss(it.x, it.z, session?.latest?.tick ?? 0, isBig(e.kind), 12, 3); } }
  else if (e.t === "whoosh") { const w = whereP(e.p); hear(w, () => sfx.splash()); if (w) { view.burst(w.x, 0.8, w.z, 14, 0x9fd8ee, 1.5); fuss(w.x, w.z, session?.latest?.tick ?? 0, true); } if (e.p === session?.slot) pop("WHOOSH!", "#9fd8ee"); }
  else if (e.t === "bearhug") { const w = whereP(e.p); hear(w, () => sfx.squeak()); if (w) view.burst(w.x, 1, w.z, 9, 0xffc48c); if (e.p === session?.slot) pop("BEAR HUG!", "#ffb46e"); }
  else if (e.t === "hoot") { const c = carList[e.car]; if (c) { hornAt(c, 1); fuss(c.x, c.z, session?.latest?.tick ?? 0, false, 8, 2); } }
  else if (e.t === "splat") { { const w = whereP(e.p); if (w) fuss(w.x, w.z, session?.latest?.tick ?? 0, true); }
    const g = gainAt(whereP(e.p));
    hear(whereP(e.p), () => { sfx.splat(); sfx.fart(); }, "threat");
    if (e.p === me) { feel.hurt(1); pop("SPLAT!", "#ff5a3c"); toast(e.car === -3 ? "Something very heavy just landed on you." : e.car === -2 ? "Flattened by a car off a hoist. Mind the big red button." : "Run over. Look both ways next time.", "#ff5a3c"); }
    else if (g > 0.05) toast(e.car === -3 ? `${who(e.p)} was flattened by something falling from a great height.` : e.car === -2 ? `${who(e.p)} got a car dropped on them.` : `${who(e.p)} got run over.`, PLAYER_COLORS[e.p]);
  }
  else if (e.t === "swing") { { const w = lastSeen.find((p) => p.slot === e.by), at = e.by === me ? { x: session!.me.x, z: session!.me.z, yaw: session!.me.yaw } : w; if (at && session?.latest) { const hit = odds.swung(at.x, at.z, at.yaw, session.latest.tick + 6); if (hit) setTimeout(() => { view.cue(hit.key, "hit", true); view.burst(hit.x, 1.2, hit.z, 9); hear(hit, () => { sfx.punchHit(); sfx.npcVoice(1.1, 1, true); }, "normal"); }, 110); } } if (e.by !== me) { view.cue(e.by, "punch", !!e.heavy); hear(whereP(e.by), () => e.heavy ? sfx.bigSwing() : sfx.punchWhoosh(), "threat"); } }
  else if (e.t === "punch") {
    if (e.hit >= 0) {
      const at = whereP(e.hit);
      if (e.blocked) { hear(at, () => sfx.blocked()); if (e.by === me) pop("BLOCKED", "#9fd0ff"); return; }
      if (e.hit === me || e.by === me) score.mind.hit((hitAt = clockNow() / 1000)); view.cue(e.hit, "hit", !!e.heavy); if (e.ko) view.cue(e.hit, "fall", false, e.fall ?? 0);
      if (at) view.burst(at.x, at.y + 1.05, at.z, e.heavy ? 17 : e.ko ? 12 : 7, e.ko ? 0xff5a3c : 0xffe02e, e.heavy ? 1.8 : e.ko ? 1.4 : 1);
      hear(at, () => { sfx.punchPlayer(e.heavy ? 1.15 : 1); if(e.heavy) sfx.haymakerHit(); if (e.ko) { sfx.koVoice(); sfx.knockdown(); if (clockNow() - fellAt > 2600) { fellAt = clockNow(); sfx.collapse(); } if (++kos % 8 === 5) sfx.boing(); } }); // (one knock-out in eight goes BOING)
      if (e.by === me) { punchMet(!!e.heavy); pop(e.spilled ? "JACKPOT!" : e.ko ? "KA-POW!" : e.heavy ? "WHAMMO!" : e.strikes === 2 ? "TWO!" : "POW!", e.ko ? "#ff5a3c" : "#ffcf3a"); if (e.ko) toast(e.spilled ? `${who(e.hit)} dropped ${e.spilled} item${e.spilled === 1 ? "" : "s"}!` : `You floored ${who(e.hit)}!`, "#ffcf3a"); }
      if (e.hit === me) { if (e.heavy) view.impactCam(); feel.hurt(e.ko ? 0.9 : 0.5); pop(e.spilled ? "YARD SALE!" : e.ko ? "SPLAT!" : "OOF!", "#ff5a3c"); if (e.ko) toast(`${who(e.by)} knocked you down!`, PLAYER_COLORS[e.by]); }
    } else if (e.item) {
      const at = whereI(e.item);
      if (at) { view.burst(at.x, at.y + 0.2, at.z, 5, 0xffffff, 0.8); hear(at, () => sfx.impact("cardboard", 8)); }
      if (e.by === me) punchMet();
    }
  }
  else if (e.t === "throw") { if (e.by !== me) { view.cue(e.by, "throw"); hear(whereP(e.by), () => sfx.throw(0.3)); } }
  else if (e.t === "hit") {
    const at = whereP(e.p);
    view.cue(e.p, "hit");
    if (at) view.burst(at.x, at.y + 1.1, at.z, 8, 0xffe02e, 1.1);
    hear(at, () => { sfx.bonk(); thump(e.kind, e.speed); });
    if (e.ko) hear(at, () => sfx.knockdown());
    if (e.p === me && e.by === me) {
      feel.hurt(e.ko ? 0.9 : 0.45);
      pop(e.ko ? "SELF CHECKOUT!" : "RETURN TO SENDER!", "#ffcf3a");
      toast("You caught it with your face.");
    } else if (e.p === me) { feel.hurt(e.ko ? 0.9 : 0.45); pop(e.ko ? "SPLAT!" : "BONK!", "#ff5a3c"); toast(`${who(e.by)} hit you with ${the(LOOT[e.kind].name)}!`, PLAYER_COLORS[e.by]); }
    else if (e.by === me) { pop(e.ko ? "LIGHTS OUT!" : "DIRECT HIT!", "#ffcf3a"); }
  }
  else if (e.t === "thud") { if (LOOT[e.kind].carry === "drag" || e.speed > 7) { const it = session?.items.find((q) => q.id === e.item); if (it) fuss(it.x, it.z, session?.latest?.tick ?? 0, LOOT[e.kind].carry === "drag", 9, 3); }
    const at = whereI(e.item), g = gainAt(at);
    hear(at, () => thump(e.kind, e.speed));
    if (at && e.speed > 6) view.burst(at.x, at.y + 0.1, at.z, 4, 0xffffff, 0.6);
    if (e.kind === PIANO_KIND && e.speed > 5 && g > 0.03) { hear(at, () => sfx.riff("crash")); if (at) view.burst(at.x, 0.6, at.z, 16, 0xf4efe2, 1.8); }
  }
  else if (e.t === "bonk") { if (e.p !== me) { view.cue(e.p, "bonk"); const at = whereP(e.p); if (at) view.burst(at.x, at.y + 0.5, at.z, 8, 0xffe02e, 1); hear(at, () => sfx.bonk()); if (at && wireNear(at.x, at.z, 1)) hear(at, () => sfx.fence()); } }
  else if (e.t === "bowl") {
    const at = whereP(e.p);
    view.cue(e.p, "hit");
    if (at) view.burst(at.x, at.y + 0.4, at.z, 12, 0xff5a3c, 1.4);
    hear(at, () => { sfx.tumble(); sfx.knockdown(); });
    if (e.both && (e.by === me || e.p === me)) { pop("DOUBLE SPLAT!", "#ff5a3c"); feel.hurt(0.7); return; }
    if (e.by === me) { pop("STRIKE!", "#ffcf3a"); toast(`You bowled ${who(e.p)} over!`, "#ffcf3a"); feel.punchLanded(); }
    if (e.p === me) { feel.hurt(0.8); pop("SPLAT!", "#ff5a3c"); toast(`${who(e.by)} belly-slid into you!`, PLAYER_COLORS[e.by]); }
  }
}
/** what a thing sounds like when it lands, from what it's mostly made of */
const MAT_SOUND: Record<string, string> = { rubber: "rubber", metal: "metal", wood: "wood", electronics: "plastic", luxury: "luxury", fabric: "rubber" };
/** (A7) a thing landing: its own sound if it is one of the memorable ones, else its material's; the biggest land heavy */
function thump(kind: number, speed: number) {
  const k = LOOT[kind], c = characterOf(kind); if (c && !c.pending && c.bumped && speed >= c.bumped) { speakUp(c, Math.min(1.25, 0.45 + speed / 9)); if (k.carry !== "drag") return; }
  if (c?.says !== "duck" && sfx.thing(k.id, speed)) return; if (k.id === "photo_album") { sfx.book(); return; }
  if (/cardboard|box|flatpack/.test(k.id)) sfx.impact("cardboard", speed);
  else if (/glass|vase|mirror|bottle|jar|lamp/.test(k.id)) sfx.impact("glass", speed);
  else sfx.impact(k.carry === "drag" ? "heavy" : MAT_SOUND[mainMaterial(k)], speed);
}
type Spot = { x: number; y: number; z: number } | null;
/** where a player (or a thing) is right now, as you see it */
function whereP(slot: number): Spot {
  const s = session;
  if (!s) return null;
  if (slot === s.slot) return s.me;
  return s.view().players.find((p) => p.slot === slot) ?? null;
}
function whereI(id: number): Spot { return session?.items.find((i) => i.id === id) ?? null; }
/** how loud something there is for you: 1 beside you, nothing past 28 m */
function gainAt(at: Spot): number {
  const s = session;
  if (!s || !at) return 0;
  return loudAt(Math.hypot(at.x - s.me.x, at.z - s.me.z));
}
/** Play the sounds `fn` makes FROM `at`: faded by its distance and to its side, for those sounds only. Anything
 *  played outside a `hear` is in the middle at full volume (your own feedback, the interface). Returns how loud
 *  it was (0 = out of earshot, `fn` not run). */
function hear(at: { x: number; z: number } | null | undefined, fn: () => void, weight: Weight = "normal"): number {
  const s = session;
  if (!s || !at) return 0;
  const dx=at.x-s.me.x, dz=at.z-s.me.z, distance2=dx*dx+dz*dz;
  if (distance2 > 29*29) return 0;
  const blocked=distance2>2.25 && walled(arena,s.me.x,s.me.z,at.x,at.z,s.me.y+1.35);
  return sfxAt(dx,dz,yaw,fn,weight,blocked);
}
/** a big comic word in the middle of the screen for a moment */
function pop(text: string, colour: string) {
  const d = document.createElement("div");
  if (notices.urgent && !BODY_WORDS.test(text)) return;
  d.className = "pop"; d.textContent = text; d.style.color = colour;
  d.style.setProperty("--tilt", `${((text.length * 7) % 13) - 6}deg`);
  $("pops").replaceChildren(d);
  setTimeout(() => d.remove(), 650);
}

/** (RB44) with an alarm up, only what has just happened to your own body, or to the clock, still shouts across the middle */ const BODY_WORDS = /POW|WHAM|OOF|SPLAT|BOP|BONK|ZAPPED|NICKED|GOTCHA|SAWN|CLANG|MISSED|FREEZE|SECONDS|TIME|GO!|WHOOPS|^\d/;
let hudT = 0, netT = performance.now(), netIn = 0, netOut = 0, kbIn = 0, kbOut = 0, pingT = 0, jsMs = 0;
/** (RB23.0) THE MATCH on screen: the countdown, the 60 / 30 / 10 second warnings, the banking bar, the scoreboard */
let warned = 99, readyShown = 99, dusk = 0;
let lastBeat=-1, lastDeposit=0, lastStart=0;
function matchHud(tod: ReturnType<typeof timeOfDay>) {
  const s = session!;
  nightShown = tod.night;
  if (tod.phase === "ready" && !CLOCK.pre) { const n = Math.ceil(tod.left); if (n !== readyShown) { readyShown = n; if (n <= 3 && n > 0) { sfx.beep(0.9); pop(String(n), "#fff7dc"); } } }
  // (Blake: "Provide clear warnings at 60, 30 and 10 seconds remaining")
  const left = scavengeLeft(tod);
  if (tod.phase !== "day" && tod.phase !== "night") warned = 99;
  // (RB33.1) twenty seconds before dusk, once: last chance at PENNY's
  if (RAID.pennyShuts && MAP === "city" && tod.phase === "day" && CLOCK.day > 40 && tod.left <= 20 && tod.left > 0 && dusk !== tod.day && !s.over) { dusk = tod.day; if (left > 0) { sfx.shopBell(); toast(cousin(s) ? "Penny is closing soon. Her cousin at your fort stays open." : "Penny is closing soon. Sell now, or guard it tonight.", "#ffcf3a", "sell"); newsroom?.report({ tower: true, when: "day", head: "PENNY IS CLOSING SOON", sub: "Last chance to sell before nightfall", says: "She says it's not personal. It's her knees.", icon: "clock" }, 2, clockNow() / 1000); } }
  else for (const w of [60, 30, 10]) if (left <= w && warned > w) { warned = w; if (left > w - 2) { sfx.beep(1); pop(`${w} SECONDS`, w === 10 ? "#ff5a3c" : "#ffcf3a"); toast(`${w} seconds to bank it. What you're still carrying at the bell is lost.`, "#ff5a3c"); } }
  // the banking bar
  const bar = $("bankbar"), at = s.inv.bankAt ?? 0, duck = tod.phase === "sudden", on = at > 0 && (atHome(s) || haulHome(s) === true || cartHome(s)) && !s.over && (tod.phase === "day" || tod.phase === "night" || duck);
  // (RB32) lifting something off a rival's shelf: the same bar, the other way round
  const lift = s.inv.lift;
  const beat=deadlineBeat(left);
  if (!paused && beat>=0 && beat!==lastBeat && !s.over) sfx.finalBeat(beat);
  lastBeat=beat;
  const cue=on ? depositCue(at,s.latest?.tick ?? at,duck ? MATCH.duck : MATCH.bank,SIM_HZ) : 0;
  if (!paused && cue && (lastDeposit!==cue || lastStart!==at)) sfx.depositTick(cue);
  lastDeposit=cue; lastStart=at;
  bankQ.draw(s.over || (tod.phase !== "day" && tod.phase !== "night") ? [] : s.inv.banking, s.latest?.tick ?? 0, clockNow(), MATCH.bank, true, bankWorth(s.inv.banking));
  { const el = $("gatebar"), tick = s.latest?.tick ?? 0, p = s.passes.find((q) => q.p === s.slot && tick < q.until), inn = p ? -1 : YARD.forts.findIndex((_, n) => n !== s.slot && s.locksOn && overLine(n, s.me.x, s.me.z)); if (inn < 0) leaveAt = 0; else if (!leaveAt) leaveAt = tick;
    const text = s.over ? "" : p ? `${icon("gate")}Gate unlocked · ${Math.ceil((p.until - tick) / SIM_HZ)}s` : inn >= 0 ? `${icon("gate")}Get out · ${Math.max(0, Math.ceil(GATES.leave - (tick - leaveAt) / SIM_HZ))}s` : ""; if (text !== gateText) { gateText = text; el.innerHTML = text; el.classList.toggle("hidden", !text); el.classList.toggle("out", !p && inn >= 0); } }
  bar.classList.toggle("hidden", !(on && duck) && !lift); bar.classList.toggle("lifting", !!lift);
  { const em = bar.querySelector("em")!, want = lift ? "don't move" : "stay inside your fence"; if (em.textContent !== want) em.textContent = want; }
  if (lift) { const done = ((s.latest?.tick ?? lift.at) - lift.at) / SIM_HZ, text = `LIFTING ${lootName(lift.kind).toUpperCase()} · ${Math.max(0, Math.ceil(RAID.secs - done))}`, sp = bar.querySelector("span")!; (bar.querySelector("i") as HTMLElement).style.width = `${Math.max(0, Math.min(1, done / RAID.secs)) * 100}%`; if (sp.textContent !== text) sp.textContent = text; return; }
  if (on) (bar.querySelector("i") as HTMLElement).style.width = `${Math.max(0, Math.min(1, ((s.latest?.tick ?? 0) - at) / ((duck ? MATCH.duck : MATCH.bank) * SIM_HZ))) * 100}%`;
  if (on) {
    const remaining = Math.max(0, Math.ceil((duck ? MATCH.duck : MATCH.bank) - ((s.latest?.tick ?? at) - at)/SIM_HZ));
    const label = bar.querySelector("span")!;
    const text = (duck ? "HOLD THE DUCK" : "BANKING LOOT") + ` · ${remaining} second${remaining === 1 ? "" : "s"}`;
    if (label.textContent !== text) label.textContent = text;
  }
  if (s.over && !party && !resultsOn && clockNow() > resultsAt) showResults();
}
let leaveAt = 0, gateText = "";
/** (RB30) FILTHY RICH: ten seconds at the winner's fort (src/ui/party.ts), then the results */
let party: { at: number; slot: number; name: string; level: number; from: [number, number, number, number, number, number]; caption: number; said: Set<string>; rain: number } | null = null, partyCam: number[] | null = null, resultsOn = false, resultsAt = 0;
function startParty(slot: number, level: number, name: string) {
  const c = view.camera.position, f = view.camera.getWorldDirection(new THREE.Vector3());
  party = { at: clockNow(), slot, name: name.toUpperCase(), level, from: [c.x, c.y, -c.z, c.x + f.x * 8, c.y + f.y * 8, -(c.z + f.z * 8)], caption: -1, said: new Set(), rain: 0 };
  document.body.classList.add("party"); $("party").innerHTML = `<div class="bars up"></div><div class="bars dn"></div><div class="lower"><b>TNN</b><div><strong></strong><span></span></div></div><h1 class="hidden">FILTHY<br>RICH</h1><span class="skip">Any key skips</span>`; show("party", true); sfx.tnn(true);
}
function endParty(on: boolean) { if (!party) return; party = null; partyCam = null; view.partyAt(null); document.body.classList.remove("party"); show("party", false); if (on) showResults(); }
/** one frame of it: the camera, the captions, the noises, and the winner's own little dance (drawn here only: the match is over) */
function partyFrame() {
  const p = party!, t = (clockNow() - p.at) / 1000; if (t > PARTY.length) { endParty(true); return; }
  const sc = partyScene(t), fr = FORT_AT[p.slot], y = fr.yard, once = (k: string, fn: () => void) => { if (!p.said.has(k)) { p.said.add(k); fn(); } };
  const a = fr.yaw + 0.55 - sc.orbit, dist = 4.9 - Math.min(1, sc.orbit) * 0.7, to = [y.x + Math.sin(a) * dist, 1.75, y.z + Math.cos(a) * dist, y.x, 1.55, y.z], k = sc.fly;
  partyCam = [...to.map((v, i) => p.from[i] + (v - p.from[i]) * k), 50 + (1 - k) * 20]; partyCam[1] += Math.sin(Math.PI * k) * 9;
  const w = players.find((x) => x.slot === p.slot) ?? (players.push({ slot: p.slot, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, flags: G0, held: 0, me: false, connected: true }), players[players.length - 1]);
  w.x = y.x; w.z = y.z; w.y = sc.hop; w.yaw = a + sc.spin; w.speed = 0; w.held = 0; w.pitch = 0; w.flags = G0 | (sc.crouch ? FLAG.crouching : 0) | (sc.down ? FLAG.knocked : 0);
  for (const o of players) if (o !== w && Math.hypot(o.x - y.x, o.z - y.z) < 3.2) o.y = -30; // (nobody stands in the shot)
  if (k < 0.2) for (const o of players) if (Math.hypot(o.x - p.from[0], o.z - p.from[2]) < 1.6) o.y = -30; // (it starts at your eyes: not from inside your own head)
  view.partyAt({ sc, t, x: y.x, y: sc.hop, z: y.z, yaw: w.yaw, slot: p.slot });
  if (t > PARTY.glasses) once("glasses", () => { sfx.impact("plastic", 7); view.burst(y.x, 1.6, y.z, 5, 0x8fd0ff, 0.7); }); if (t > PARTY.crown) once("crown", () => { sfx.lootChime(4); view.burst(y.x, 1.9, y.z, 12, 0xffd438, 1.1); });
  if (sc.rain && t > p.rain && t < PARTY.bag) { p.rain = t + 0.75; sfx.cash(); }
  if (sc.down) once("bag", () => { sfx.bonk(); sfx.knockdown(); view.cue(p.slot, "hit", true); view.burst(y.x, 1.6, y.z, 16, 0xffe02e, 1.6); pop("BONK!", "#ffcf3a"); }); if (sc.caption === 4) once("title", () => { sfx.bigShot(); $("party").querySelector("h1")!.classList.remove("hidden"); });
  if (sc.caption !== p.caption) { p.caption = sc.caption; const c = CAPTIONS(p.name, p.level)[sc.caption]; $("party").querySelector("strong")!.textContent = c.head; $("party").querySelector(".lower span")!.textContent = c.sub; ($("party").querySelector(".lower") as HTMLElement).style.visibility = sc.caption === 4 ? "hidden" : ""; }
}
/** behind the results: a slow look round the winner's fort */
function endCam(): number[] { const o = session!.over!, f = YARD.forts[Math.max(0, o.winner)], a = clockNow() * 0.00006; return [f.x + Math.sin(a) * 19, 11, f.z + Math.cos(a) * 19, f.x, 2.5, f.z, 52]; }
function showResults() {
  const s = session; if (!s?.over || resultsOn) return; resultsOn = true; document.body.classList.add("ended");
  $("results").innerHTML = resultsHtml(s.over, s.slot, PLAYER_COLORS, !!host); show("results", true); keys.clear(); endCharge(false); if (locked()) document.exitPointerLock();
  const again = (lobby: boolean) => () => { sfx.confirm(); host?.rematch(lobby); grabMouse(); };
  if (host) { $("btn-rematch").onclick = again(false); $("btn-lobby").onclick = again(true); ($("btn-rematch") as HTMLButtonElement).focus({ preventScroll: true }); }
  $("btn-tomenu").onclick = () => { listening?.close(); location.href = location.pathname; };
}
/** (RB30) WHAT NEXT: the facts for the guide (ui/guide.ts), and where its answer is */
let goal: Goal | null = null, goalAt: { x: number; z: number; icon: string } | null = null, resetUntil = 0, wasBanking = false;
/** (RB37) what the loot on you, or on what you push, would sell for: night loot at double */
const onMe = (s: ClientSession): number => stashValue(s.items.filter((i) => (i.owner === s.slot && (i.state === ItemState.Held || i.state === ItemState.Pocket)) || (s.inv.push > 0 && s.trolleys.get(s.inv.push)?.load.includes(i.id))));
/** (RB37) would this thing sell for double: it was taken at night; or nobody has touched it and it's night now */
const nightly = (id: number): "" | "is" | "now" => { const s = session!, it = s.items.find((i) => i.id === id); return nightTag(it, CLOCK.rounds > 0 && timeOfDay(s.latest?.tick ?? 0).phase === "night"); };
const carriedKinds = (s: ClientSession): number[] => { const l = [...s.inv.pockets]; if (s.inv.held) { const k = s.itemKind(s.inv.held); if (k) l.push(k); } if (s.inv.push) for (const id of s.trolleys.get(s.inv.push)?.load ?? []) { const k = s.itemKind(id); if (k) l.push(k); } return l.filter((k) => LOOT[k].shop !== "dirty_tricks"); };
const capOf = pocketsWith;
/** (RB33) PENNY has gone home till the bell (her cousin at a level 6 fort hasn't) */
const pennyOut = () => MAP === "city" && pennyShut(timeOfDay(session?.latest?.tick ?? 0).phase, CLOCK.rounds > 0);
/** (RB32) the night's business: who is at your shelves, who has just run off with something (you can see where they are for a few seconds), whose fort is worth a visit, and whose shutters are down */
let alarmAt = -Infinity, chase: { by: number; kind: number; item: number; until: number; lies?: { x: number; z: number } } | null = null, raidAt = -1;
/** has that fort lost all it can tonight? (the host's own count) */
const cleaned = (slot: number) => (session?.raided[slot] ?? 0) >= RAID.perNight;
const lootName = (kind: number) => nice(LOOT[kind].name.replace(/ \(.*/, "")).replace(/^The /, "");
function raidFacts(s: ClientSession, phase: string, tick: number): Pick<Facts, "robbing" | "chase" | "target"> {
  raidAt = -1; if (phase !== "night" && phase !== "day") { chase = null; return {}; } if (chase && tick > chase.until) chase = null;
  // (RB37: the THING is what is followed, not whoever had it first: carried on by somebody else, dropped in the road, back in your hands, or gone)
  if (chase) { const it = s.items.find((i) => i.id === chase!.item); if (it) { if (it.kind !== chase.kind || it.state === ItemState.Gone || it.owner === s.slot) chase = null; else if (it.state === ItemState.World) { const f = YARD.forts[s.slot]; if (inPlot(f, it.x, it.z)) chase = null; else chase.lies = { x: it.x, z: it.z }; } else { chase.lies = undefined; if (it.owner >= 0) chase.by = it.owner; } } }
  let best = 0; YARD.forts.forEach((f, slot) => { if (slot === s.slot || cleaned(slot) || building(slot) || !s.roster.some((r) => r.slot === slot && r.connected)) return; const worth = shelves[slot]?.lay.shown.reduce((n, d) => n + LOOT[d.kind].cash, 0) ?? 0, near = 1 - Math.min(0.5, Math.hypot(f.x - s.me.x, f.z - s.me.z) / 400); if (worth * near > best) { best = worth * near; raidAt = slot; } });
  const thieves = s.lifts.filter((l) => l.from === s.slot).map((l) => ({ who: who(l.by), what: lootName(l.kind) }));
  return { robbing: thieves.length ? thieves : undefined, chase: chase ? { who: who(chase.by), what: lootName(chase.kind), lies: chase.lies ? spotName(chase.lies.x, chase.lies.z) : undefined } : undefined, target: raidAt >= 0 && s.inv.picks > 0 ? { who: who(raidAt), worth: shelves[raidAt].lay.shown.reduce((n, d) => n + LOOT[d.kind].cash, 0) } : undefined };
}
/** (RB35) when the wanted thing was last news to you (announced, or in new hands), and who that was */
let hotAt = -1e9; const steady = new Steady();
/** (RB35.1) a place in words, as you'd say it */
const spotName = (x: number, z: number) => { const p = placeNear(x, z, (i) => (i === session?.slot ? "your fort" : `${who(i)}'s fort`)); return p === p.toUpperCase() ? nice(p) : p; };
function think(s: ClientSession, aiming: boolean) {
  const inv = s.inv, tick = s.latest?.tick ?? 0, tod = timeOfDay(tick), fort = YARD.forts[s.slot], on = carriedKinds(s), home = atHome(s), far = fort ? Math.hypot(fort.x - s.me.x, fort.z - s.me.z) : 0;
  if (!on.length || home) resetUntil = 0; else if (wasBanking) resetUntil = tick + 3 * SIM_HZ; wasBanking = home && !!on.length && !!inv.bankAt;
  const h = s.hot, hotName = h.state ? LOOT[h.kind].name : "", mineHot = (h.state === 1 || h.state === 2) && on.includes(h.kind);
  const f: Facts = { hot: h.state === 1 || h.state === 2 ? { name: hotName, shop: PLACED[h.shop]?.plan.name ?? "a shop", who: h.by >= 0 && h.by !== s.slot ? who(h.by) : null, mine: mineHot, out: h.state === 2, fresh: clockNow() - hotAt < 20000, pays: HOT.bounty, near: h.state === 2 ? spotName(h.x, h.z) : undefined, ago: Math.floor(Math.max(0, tick - h.at) / SIM_HZ) } : undefined, shut: pennyOut(), last: tod.day >= CLOCK.rounds, phase: tod.phase, rounds: CLOCK.rounds, lobby: holding() && !CLOCK.pre, over: !!s.over, left: CLOCK.rounds ? scavengeLeft(tod) : 1e6, walk: far / (PLAYER.walkSpeed * 1.1), cash: inv.cash, level: s.forts[s.slot] ?? 1, building: building(s.slot), mats: inv.mats, carried: on, stash: inv.bank.map((r) => r.kind), full: (inv.held > 0 || !!inv.push) && inv.pockets.length >= capOf(inv.gear), home, holding: inv.held > 0 || !!inv.push, banking: inv.bankAt ? Math.max(0, MATCH.bank - (tick - inv.bankAt) / SIM_HZ) : 0, jail: jailLeft(), ...raidFacts(s, tod.phase, tick), stars: starsOf(inv.heat), tied: !!s.sudden?.includes(s.slot), aiming, did, track, stashPay: paysFor(inv.bank, s.forts[s.slot] ?? 1).total, onMe: onMe(s) };
  goal = MAP === "city" && !spar && !tour && !skyLab ? steady.step(nextStep(f), clockNow() / 1000) : null; goalAt = null;
  if (goal && tick < resetUntil && goal.id === "home") goal = { ...goal, line: "You stepped out: the count starts again. " + goal.line };
  if ((track.errand === "home" && home) || (track.errand === "hot" && h.state !== 1 && h.state !== 2)) track = { ...track, errand: null };
  if (!goal?.go) return;
  const pad = (id: string) => { const m = SQUARE ? MERCHANTS.find((x) => x.id === id) : null; return m ? padOf(m) : null; };
  if (goal.go === "rival" && raidAt >= 0) goalAt = { x: YARD.forts[raidAt].x, z: YARD.forts[raidAt].z, icon: "moon" };
  else if (goal.go === "hot") goalAt = { x: s.hot.x, z: s.hot.z, icon: "star" };
  else if (goal.go === "thief" && chase?.lies) goalAt = { ...chase.lies, icon: "loot" };
  else if (goal.go === "thief" && chase) { const p = s.view().players.find((q) => q.slot === chase!.by); if (p) goalAt = { x: p.x, z: p.z, icon: "fist" }; }
  else if (goal.go === "home" && fort) goalAt = { x: fort.x, z: fort.z, icon: "home" };
  else if (goal.go === "penny" && fort && (s.forts[s.slot] ?? 1) >= PRIVATE_SALE) goalAt = { x: fort.x, z: fort.z, icon: "sell" };
  else if (goal.go === "penny") goalAt = { ...(pad("sell") ?? YARD.sellPad), icon: "sell" };
  else if (goal.go === "steve") goalAt = { ...(pad("scrap") ?? YARD.scrapPad ?? fort), icon: "scrap" };
  else if (goal.go === "dave") goalAt = { ...(pad("build") ?? FORT_AT[s.slot].pad), icon: "build" };
  else if (goal.go === "barry") goalAt = { ...(pad("gear") ?? YARD.buyPad ?? fort), icon: "backpack" };
  else if (goal.go === "duck") { const d = s.items.find((i) => LOOT[i.kind].id === DUCK); if (d) goalAt = { x: d.x, z: d.z, icon: "duck" }; }
  else { // the nearest shop that is open to thieves (and, if they want a material, that has something with it)
    let best = Infinity, there = ""; const want = goal.want;
    for (const p of PLACED) { if (p.plan === STATION) continue; const [x, z] = toWorld(p, p.plan.doors[0].at, 1), d = Math.hypot(x - s.me.x, z - s.me.z); if (d > best) continue;
      const stocked = s.items.some((i) => i.state === ItemState.World && (!want || LOOT[i.kind].salvage[want]) && LOOT[i.kind].cash > 0 && (() => { const [u, v] = toPlan(p, i.x, i.z); return inShop(p.plan, u, v); })()); if (!stocked) continue;
      best = d; goalAt = { x, z, icon: "shop" }; there = p.plan.name; }
    if (there && (goal.id === "find" || goal.id === "errand" || want)) goal = { ...goal, line: want ? `${goal.line} Try ${there}.` : `Try ${there}. Look for a coloured outline.` };
  }
  // (they asked the way, and they are there: done)
  if (goal?.id === "errand" && goalAt && Math.hypot((goalAt as { x: number }).x - s.me.x, (goalAt as { z: number }).z - s.me.z) < 3.4) track = { ...track, errand: null };
}
/** (RB31) the tracked list for the HUD: the next fort if they're tracking that (the job in hand), else the win itself (the long game) */
function wishList(s: ClientSession, on: readonly number[]): Wish | null {
  const lv = s.forts[s.slot] ?? 1, busy = building(s.slot);
  if (trackLevel && lv > trackLevel) track = afterBuild(track, lv); trackLevel = lv;
  const list = track.fort ? needsOf(lv, s.inv.cash, s.inv.mats, s.inv.bank.map((r) => r.kind), on) : [], ready = !busy && readyFor(list);
  if (ready && !wasReady) toast(`You can build ${FORT_NAMES[lv + 1]}. Go and see Dodgy Dave.`, "#ffcf3a", "build"); wasReady = ready;
  if (list.length && !busy) return { icon: "fort", title: FORT_NAMES[lv + 1], rows: wishRows(list), folded: track.folded, ready };
  if (!track.goal || !CLOCK.rounds) return null;
  return { icon: "moneybag", title: "FILTHY RICH", folded: track.folded, ready: false, rows: [{ icon: "fort", name: "Fort level", have: `${lv} / ${WEALTH.level}`, done: lv >= WEALTH.level }, { icon: "cash", name: "Cash", have: `${money(s.inv.cash)} / ${money(WEALTH.cash)}`, done: s.inv.cash >= WEALTH.cash }] };
}
/** (RB31) a small gold star over the nearest few things in plain sight that would help the tracked fort (never one over everything in a shop) */
const STARS = { most: 4, near: 6 }; let starred: { x: number; y: number; z: number }[] = [], starsShown = 0; const starAt = new THREE.Vector3();
function findStars(s: ClientSession) {
  starred = []; if (!track.fort || shopOpen || box.open || chart.open || spectate || party || s.over || s.me.knockT > 0 || jailLeft() > 0) return;
  const list = needsOf(s.forts[s.slot] ?? 1, s.inv.cash, s.inv.mats); if (!list.some((n) => n.id !== "cash" && !n.done)) return;
  const near: { d: number; x: number; y: number; z: number; ty: number }[] = [], fx = Math.sin(yaw), fz = Math.cos(yaw);
  for (const it of s.items) { if (it.state !== ItemState.World || Math.abs(it.y - s.me.y) > 2.4) continue; const dx = it.x - s.me.x, dz = it.z - s.me.z, d = Math.hypot(dx, dz); if (d > STARS.near || dx * fx + dz * fz < d * 0.4 || !starry(it.kind, list)) continue; near.push({ d, x: it.x, y: it.y + LOOT[it.kind].size[1] + 0.16, z: it.z, ty: reachPoint(it.kind, it.y) }); }
  near.sort((a, b) => a.d - b.d); const ey = eyeOf(s.me);
  for (const n of near.slice(0, 12)) { if (starred.length >= STARS.most) break; if (!sightBlocked(arena, s.me.x, ey, s.me.z, n.x, n.ty, n.z)) starred.push(n); }
}
function drawStars() {
  const el = $("stars"); if (!starred.length && !starsShown) return;
  while (el.childElementCount < STARS.most) { const i = document.createElement("i"); i.innerHTML = icon("star"); i.style.display = "none"; el.append(i); }
  let n = 0; for (let i = 0; i < STARS.most; i++) { const w = starred[i], c = el.children[i] as HTMLElement; let on = false; if (w) { starAt.set(w.x, w.y, -w.z).project(view.camera); on = starAt.z < 1 && Math.abs(starAt.x) < 0.97 && Math.abs(starAt.y) < 0.95; } const d = on ? "" : "none"; if (c.style.display !== d) c.style.display = d; if (on) { n++; c.style.transform = `translate(${Math.round((starAt.x * 0.5 + 0.5) * innerWidth)}px, ${Math.round((0.5 - starAt.y * 0.5) * innerHeight)}px) translate(-50%, -100%)`; } }
  starsShown = n;
}
const wayAt = new THREE.Vector3(); let wayShown = "";
/** every frame: the arrow on the card, and the marker over the place itself (when you can see that way, and aren't there yet) */
function pointTheWay(s: ClientSession) {
  if (!goalAt || settings.guide < 1) { if (wayShown) { wayShown = ""; $("way").classList.add("hidden"); } return; }
  const dx = goalAt.x - s.me.x, dz = goalAt.z - s.me.z, d = Math.hypot(dx, dz); hudUi.turn(Math.atan2(dx, dz) - yaw);
  wayAt.set(goalAt.x, 3.4, -goalAt.z).project(view.camera); const on = settings.guide > 1 && d > 7 && wayAt.z < 1 && Math.abs(wayAt.x) < 0.94 && Math.abs(wayAt.y) < 0.8 && !shopOpen && !box.open && !chart.open && !spectate && !party && !s.over;
  const key = on ? `${goalAt.icon} ${Math.round(d)}` : ""; if (key !== wayShown) { const el = $("way"); if (!!key !== !!wayShown) el.classList.toggle("hidden", !key); if (key) el.innerHTML = `${icon(goalAt.icon)}<span>${Math.round(d)} m</span>`; wayShown = key; }
  if (on) $("way").style.transform = `translate(${Math.round((wayAt.x * 0.5 + 0.5) * innerWidth)}px, ${Math.round((0.5 - wayAt.y * 0.5) * innerHeight)}px) translate(-50%, -100%)`;
}
/** your punch met something: the view jolts, and so does the arm that threw it */
const punchMet = (heavy = false) => { feel.punchLanded(heavy); view.landed(heavy); };
/** (RB35.1) how close is something solid in front of you? For the arms: they come in. (0: nothing within a metre; 1: right there) */
function nearWall(x: number, y: number, z: number): number { const sx = Math.sin(yaw), sz = Math.cos(yaw); for (const d of [0.5, 0.75, 1]) if (!clearOf(arena, x + sx * d, Math.max(0.2, y - 0.35), z + sz * d, 0.13)) return 1.25 - d; return 0; }
function hud(now: number) {
  tidyToasts(performance.now()); showTip(null);
  if (now - hudT < 100) return;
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
      `<b>BFB rebuild ${release.version}</b>  ${view.night ? "night" : "day"}  ${innerWidth}x${innerHeight}\n` +
      `frame  p50 ${p.p50.toFixed(1)} ms  p99 ${p.p99.toFixed(1)} ms  (${p.fps.toFixed(0)} fps)  ${mark(p.p99, BUDGET.frameP99Ms)}\n` +
      `js     ${jsMs.toFixed(2)} ms a frame (sim + pose + draw calls)\n` +
      `meshes ${p.meshes} / ${BUDGET.meshes}   draws ${p.draws} / ${BUDGET.draws}  ${mark(Math.max(p.meshes / BUDGET.meshes, p.draws / BUDGET.draws), 1)}\n` +
      `tris   ${(p.triangles / 1000).toFixed(1)}k / ${BUDGET.triangles / 1000}k  ${mark(p.triangles, BUDGET.triangles)}\n` +
      `memory heap ${p.heapMB.toFixed(0)} / ${BUDGET.heapMB} MB  ${mark(p.heapMB, BUDGET.heapMB)}\n` +
      `card   meshes ${p.held.buffers.toFixed(0)}  pictures ${p.held.pictures.toFixed(0)}  surfaces ${p.held.surfaces.toFixed(0)} MB  ${mark(p.held.buffers + p.held.pictures + p.held.surfaces, BUDGET.gpuMB)}\n` +
      `shops  ${p.insides} insides loaded, ${p.insideMB.toFixed(0)} MB, ${p.streamMs.toFixed(1)} ms this frame\n` +
      `net    down ${kbIn.toFixed(1)} KB/s  up ${kbOut.toFixed(1)} KB/s  / ${BUDGET.netKBs}  ${mark(Math.max(kbIn, kbOut), BUDGET.netKBs)}\n` +
      `       rtt ${s ? s.stats.rttMs.toFixed(0) : "-"} ms  corrections ${s ? s.stats.corrections : 0}${s && s.stats.maxCorrection ? ` (max ${s.stats.maxCorrection.toFixed(2)} m)` : ""}${hostOut}`;
  }
  const snap = s?.latest;
  // what you carry, your stash and your materials
  const live = !!s && s.status === "live" && mode !== "shot";
  if((!live||s!.me.knockT>0||jailLeft()>0)&&(box.open||chart.open))putAway(!live);
  if (live) {
    const inv = s!.inv, held = inv.held ? s!.items.find((i) => i.id === inv.held) : undefined, cap = capOf(inv.gear);
    // (how much slower you really are: the same sums the host does)
    const { speed, heavy } = loadOn(held ? LOOT[held.kind].carry : null, inv.gear, inv.pockets.length, !!held && onWheels(held.kind)), tod = timeOfDay(snap?.tick ?? 0), on = carriedKinds(s!), aim = target();
    think(s!, aim?.k === "grab"); const wish = wishList(s!, on); findStars(s!);
    const trick = held ? TRICKS.find((x) => x.loot === LOOT[held.kind].id) : undefined; if (trick) showTip(trick.id, trick.name, 0.6);
    const fresh = GEAR.find((_, i) => inv.gear & (1 << i) && !(gearSeen & (1 << i))); gearSeen = inv.gear; void fresh;
    const st: HudState = {
      who: s!.roster.map((w) => ({ slot: w.slot, name: w.name, colour: PLAYER_COLORS[w.slot], cash: w.slot === s!.slot ? inv.cash : snap?.players.find((x) => x.slot === w.slot)?.cash ?? 0, level: s!.forts[w.slot] ?? 1, me: w.slot === s!.slot, away: !w.connected })).sort((a, b) => b.cash - a.cash),
      cash: inv.cash, level: s!.forts[s!.slot] ?? 1, rounds: CLOCK.rounds, room: roomCode, phase: tod.phase, round: tod.day, left: tod.left, night: tod.night, clock: MAP === "city" && (CYCLE || CLOCK.rounds > 0) ? clockText(tod) : "",
      stars: starsOf(inv.heat), jail: jailLeft(), hits: inv.hits ?? 0, safe: s!.me.knockT <= 0 && CLOCK.rounds > 0 ? Math.max(0, s!.me.immuneT) : 0, slow: speed < 0.995 ? Math.round((1 - speed) * 100) : 0, noSprint: heavy, winded: s!.me.winded,
      hand: held?.kind ?? 0, pockets: inv.pockets, nights: inv.nights | (held?.night ? 256 : 0), cap, pushing: inv.push ? `${s!.trolleys.get(inv.push)?.load.length ?? 0} ON BOARD` : "", gear: inv.gear, sling: !!(inv.gear & SLING), mats: inv.mats, stash: inv.bank.length, lying: inv.lying ?? 0,
      goal, far: goalAt ? Math.hypot(goalAt.x - s!.me.x, goalAt.z - s!.me.z) : null, showGuide: settings.guide > 0 && !s!.over, now: clockNow() / 1000, dealing: !!counterAt() || shopOpen,
      lobby: holding(), scores: keys.has("KeyZ") && !s!.over, wish,
    };
    hudUi.draw(st);
    { const wait = holding() && !CLOCK.pre && !s!.over && !SHOWS, el = $("waitroom"), h = wait ? `<b>THE LOBBY</b><br>${roomCode ? `Room code <span class="codebig">${roomCode}</span>` : ""}${s!.roster.map((w) => esc(w.name)).join(", ")}<br>${host ? `<kbd>ENTER</kbd> starts the show${host.show ? `<br><small><kbd>T</kbd> Tutorial first: <b>${host.show.tut ? "ON" : "OFF"}</b></small>` : ""}` : "Waiting for the host to start"}` : ""; if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; el.classList.toggle("hidden", !h); } }
    if (box.open) { if (s!.over || ended || paused) box.hide(); else box.update(s!, (inRing(YARD.sellPad) && !pennyOut()) || cousin(s!) ? "sell" : (YARD.scrapPad ? inRing(YARD.scrapPad) : atHome(s!)) ? "salvage" : "inspect", { pennyShut: pennyOut(), lying: inv.lying ?? 0, cash: inv.cash, level: s!.forts[s!.slot] ?? 1, snares: s!.snares[s!.slot] ?? 0, building: building(s!.slot), mats: inv.mats, pockets: inv.pockets, cap, held: held?.kind ?? 0, queue: inv.banking.map((r) => r[1]), nights: inv.nights, heldNight: !!held?.night, onMe: onMe(s!), cart: inv.push ? { name: inv.push === FORK_ID ? "ON THE FORKLIFT" : inv.push === CHEST_ID ? "ON THE TOOL CHEST" : "IN YOUR TROLLEY", kinds: (s!.trolleys.get(inv.push)?.load ?? []).map((id) => s!.itemKind(id)).filter((k) => k > 0) } : null, bank: inv.bank, gear: inv.gear, owned: inv.owned, sling: !!(inv.gear & SLING), bend: s!.locksOn && !!YARD.scrapPad && inRing(YARD.scrapPad) && inv.picks < GATES.carry, sew: YARD.scrapPad && inRing(YARD.scrapPad) && slingAt() >= 0 && !(inv.owned & SLING) && !inv.push, rounds: CLOCK.rounds, home: atHome(s!) && CLOCK.rounds > 0, banking: inv.bankAt ? Math.max(0, MATCH.bank - ((s!.latest?.tick ?? 0) - inv.bankAt) / SIM_HZ) : 0 }, YARD.scrapPad && inRing(YARD.scrapPad) ? "steve" : cousin(s!) ? "cousin" : ""); }
  }

  const t = target(), sv = canSalvage(), key = (k: string, text: string) => `<kbd>${k}</kbd>${text}`;
  view.aimed = t?.k === "grab" ? t.item : 0; // (RB22.3: the thing E would take wears a stronger highlight)
  if (shopOpen) { if (!live || (shopAt === "hatch" ? !atHatch() : t?.k !== "shop")) openShop(false); else { drawShop(); drawModel(); } }
  nickSlip.draw(live && jailLeft() > 0 && s!.inv.nick && !lockUi.open ? slip(s!.inv.nick, jailLeft(), gearNames(s!.inv.nick.gear), (id) => PLACED.find((p) => p.plan.id === id)?.plan.name ?? "", esc) : "");
  let prompt = live && !t && jumpHint ? key("SPACE", "Jump over") : "";
  if (live && jailLeft() > 0) prompt = key("E", "pick the lock") + "<small>out the back, still wanted. Or wait: out the front, no longer wanted.</small>";
  else if (live && s!.me.knockT <= 0) {
    if (s!.pendingGrab) prompt = "...";
    else if (t?.k === "grab") { const k = t.kind, L = LOOT[k], inv = s!.inv, room = inv.pockets.length < capOf(inv.gear); if (aimAt !== t.item) { aimAt = t.item; aimT = clockNow(); }
      const tag = s!.bagTags.get(t.item);
      if (tag) prompt = key("E", "PUT IT ON") + `<small>${tag.by === s!.slot ? "your gear, bagged and tagged" : `property of ${esc(named(tag.by))}`}: ${esc(listed(gearNames(tag.gear)))}</small>`;
      else prompt = lootCard(k, key("E", inv.push && !autoPocket(k) ? "LOAD IT" : "TAKE IT") + (inv.push && !autoPocket(k) ? "" : `<i> ${(autoPocket(k) && room) ? "into a pocket" : L.carry === "drag" ? (onWheels(k) ? "wheel it home" : "drag it home") : L.carry === "heave" ? "with both hands" : "in your hand"}</i>`), t.item); }
    else if (t?.k === "fort") prompt = t.lv >= FORT_MAX ? `${FORT_NAMES[FORT_MAX]}<small>the top: there is nothing grander to build</small>` : building(s!.slot) ? "hammering..." : s!.inv.cash >= t.cost ? key("E", `BUILD ${FORT_NAMES[t.lv + 1]} for $${t.cost}`) + `<small>level ${t.lv} &rarr; ${t.lv + 1} &middot; what your fort cost still counts toward your worth</small>` : `${FORT_NAMES[t.lv + 1]} costs $${t.cost}<small>you have $${s!.inv.cash}</small>`;
    else if (t?.k === "find") { const f = FINDS[YARD.finds![t.n].kind]; prompt = t.empty ? `EMPTY<small>somebody has been through it &middot; try again tomorrow</small>` : key("E", `PUNCH THE ${f.name.toUpperCase()}`) + (f.minds ? "<small>it makes a racket, and the police mind</small>" : "<small>you never know</small>"); }
    else if (t?.k === "gate") prompt = t.how === "pick" ? key("E", "PICK THE LOCK") + `<small>${icon("lockpick")} ${esc(named(t.fort))}'s gate &middot; opens for ${GATES.open} seconds &middot; you have ${s!.inv.picks}</small>` : t.how === "wait" ? `JAMMED<small>${icon("gate")} try again in ${t.wait} s</small>` : t.how === "shut" ? `LOCKED<small>${icon("lock")} private property</small>` : `LOCKED<small>${icon("lockpick")} Requires a lockpick. Shifty Pete sells them, Steve can make one</small>`;
    else if (t?.k === "lift") prompt = s!.inv.lift ? "" : t.no ? "NOTHING ELSE HERE THIS ROUND" + `<small>${icon("lock")} three things a round is the most one fort can lose</small>` : t.left ? key("E", `LIFT ${named(t.from)}'S ${esc(lootName(t.kind).toUpperCase())}`) + `<small>${RAID.secs} seconds, standing still &middot; they'll know &middot; ${money(LOOT[t.kind].cash)}</small>` : "YOUR HANDS ARE FULL";
    else if (t?.k === "hoist") prompt = t.up ? key("E", "DROP THE CAR") + "<small>the big red button &middot; whoever is under it gets flattened &middot; its wheels come within reach</small>" : key("E", "send the car back up");
    else if (t?.k === "spot") prompt = t.kind === "hatch" ? hatchWords() : t.what==="claw" ? (crane.owner>=0?"CLAW IN USE":key("E","OPERATE THE BIG SQUEEZE")+"<small>WASD to steer · Space to drop · Esc to leave</small>")
      : t.what==="sling" ? (s!.inv.owned & SLING ? "YOU HAVE A PADDED SLING" : key("E","Sew padded sling") + `<small>${s!.inv.mats.fabric}/${COST} fabric · Steve scraps soft things for it</small>`)
      : t.kind === "amp" ? (performance.now() < ampUntil ? "THE BIG AMP is cooling down" : key("E", "turn THE BIG AMP up to 11") + "<small>everyone in front of it goes flying &middot; not you: you've got your fingers in your ears</small>")
      : t.kind === "lights" ? key("E", PLACED[s!.spotAt[t.n].shop] && s!.dark[s!.spotAt[t.n].shop] ? "lights on" : "LIGHTS OFF") + "<small>in the dark the staff can't see half as far</small>" : key("E", t.what === "bell" ? "ring the bell" : `have a go on the ${t.what}`) + (t.what === "bell" ? "<small>as often as you like &middot; he loves it</small>" : "");
    else if (t?.k === "bank") prompt = CLOCK.rounds ? (haulHome(s!) === false ? "Pull it right in: it banks once it is inside your fence" : "") : key("E", "BANK what you're carrying"); // (in a match it banks itself: the bar says so)
    else if (t?.k === "sell" && pennyOut() && !cousin(s!)) prompt = "PENNY'S GONE HOME" + `<small>${icon("moon")} back in the morning</small>`;
    else if (t?.k === "sell") prompt = SQUARE ? key("E", "SELL TO PENNY") + `<small>${icon("sell")} ${s!.inv.bank.length ? `${money(stashValue(s!.inv.bank))} in your stash` : "your stash is empty"}</small>` : key("E","Choose items to sell");
    else if (t?.k === "scrap") prompt = key("E", "SCRAP WITH STEVE") + `<small>${icon("scrap")} ${t.n ? "turns loot into materials" : "your stash is empty"}</small>` + (slingAt() < 0 || s!.inv.push ? "" : s!.inv.owned & SLING ? "" : "<br>" + key("R", "CRAFT A PADDED SLING") + `<small>${s!.inv.mats.fabric}/${COST} fabric &middot; heavy loot tires you less</small>`);
    else if (t?.k === "shop" && SQUARE && t.at !== "tricks") prompt = t.at === "build" ? key("E", "BUILD WITH DAVE") + `<small>${icon("build")} ${(s!.forts[s!.slot] ?? 1) >= FORT_MAX ? "nothing grander to build" : `next: ${FORT_NAMES[(s!.forts[s!.slot] ?? 1) + 1]}`}</small>` : key("E", "GEAR FROM BARRY") + `<small>${icon("backpack")} bags, boots and a trolley</small>`;
    else if (t?.k === "shop") prompt = t.at === "tricks" ? key("E", "see what SHIFTY PETE has") + `<small>weapons, one use each, dirt cheap &middot; you have $${s!.inv.cash}</small>` : key("E", "see what RITA is selling") + `<small>carrying gear and movement gear &middot; you have $${s!.inv.cash}</small>`;
    else if (t?.k === "full") prompt = lootCard(t.kind, t.pen ? '<b class="no">IN THE CLAW MACHINE</b> win it upstairs' : autoPocket(t.kind) ? '<b class="no">POCKETS FULL</b>' : (s!.inv.push ? '<b class="no">TROLLEY FULL</b>' : `<b class="no">HANDS FULL</b> ${key("G", "drop")}`), t.item);
    else if (t?.k === "home") prompt = "";
    { const w = heldTrick(); // (a weapon in your hands: how to use it, whatever else is on offer)
      if (w && (t?.k === "home" || t?.k === "shop")) { const how = w.id === "chicken" ? key("CLICK", "wallop whoever is in front of you") : w.id === "horn" ? key("CLICK", "blast the horn") : `hold ${key("CLICK", "to throw it")} &nbsp; ${key("G", "drop it at your feet")}<small>where it lands is a trap for anyone, you included, after a second</small>`; prompt = t.k === "home" ? how : prompt + "<br>" + how; } }
    if(t?.k!=="scrap"&&(sv>=0||(cousin(s!)&&s!.inv.bank.length)))prompt+=(prompt?"<br>":"")+key("X",cousin(s!)?"Sell to Penny's cousin":"Choose items to scrap");
  }
  { const n = live && !shopOpen ? trolleyNear() : null; // the trolley's own key, under whatever E would do
    if (n) { const fk = n.t.id === FORK_ID;
      const line = fk ? (n.how === "letgo" ? key("R", "get off the forklift") + ` &nbsp; ${n.t.load.length}/${FORK.big + FORK.hands} on it` : n.how === "push" ? key("R", "drive the forklift") : n.how === "stow" ? key("R", "put it on the forklift") : "That won't go on the forklift")
      : n.how === "letgo" ? key("R", n.t.id === CHEST_ID ? "let go of the tool chest" : "let go of the trolley") + ` &nbsp; ${n.t.load.length}/${TROLLEY.heave + TROLLEY.hands} ${n.t.id === CHEST_ID ? "on" : "in"} it`
      : n.how === "push" ? key("R", n.t.id === CHEST_ID ? "push the tool chest" : "push the trolley") : n.how === "stow" ? key("R", n.t.id === CHEST_ID ? "put it on the tool chest" : "put it in the trolley") : "That won't fit in the trolley";
      if (n.how === "letgo" && cartOut(s!)) { prompt = `Push it right in: it banks once ${fk ? "the forklift" : "the trolley"} is inside your fence`; }
      prompt = prompt && prompt !== "..." ? `${prompt}<small>${line}</small>` : line + (n.how === "letgo" ? (fk ? `<small>W and S drive &middot; the mouse or A and D steer &middot; ${key("E", "on loot loads it")} &middot; ${CLOCK.rounds ? "it banks once the forklift is inside your fence" : key("E", "on your fort's mat banks the lot")}</small>` : `<small>${key("E", "on loot puts it straight in")} &middot; no jumping or sliding &middot; hopeless on grass and stairs</small>`) : ""); } }
  if(operating())prompt="";
  const meter=document.getElementById("crane-meter")!;
  meter.hidden=!operating();
  if(!meter.hidden){
    const status=crane.phase?["","LOWERING","GRABBING","LIFTING","DELIVERING"][crane.phase]:"GRIP "+Math.round(crane.grip*100)+"%";
    meter.querySelector("b")!.textContent=status;
    meter.style.setProperty("--grip",crane.grip*100+"%");
  }
  if (prompt !== lastPrompt) { $("prompt").innerHTML = prompt; lastPrompt = prompt; }
  const b = $("banner");
  const msg = ended || (reconnecting ? "Connection lost. Getting your seat back..." : s && s.status === "hello" && mode !== "menu" ? "Joining..." : "");
  b.style.display = msg ? "block" : "none"; b.textContent = msg;
}

/** "the ladder", but never "the THE GOLDEN DUCK" */
const the = (n: string) => (/^the /i.test(n) ? n : "the " + n), cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** The stamina bar and the dodge chip: every frame, but the page is only touched when they change. */
let stamW = -1, stamWinded = false, dodgeReady = true;
let lastHits = 0, lastFuse = -1;
function vitals() {
  const inv = session!.inv, hits = inv.hits ?? 0;
  if (hits !== lastHits) lastHits = hits;
  if (hits) {
    const fraction = ((inv.recoverAt ?? 0) - (session!.latest?.tick ?? 0)) / (60 * PUNCH.window);
    const fuse = Math.round(100 * Math.min(1, Math.max(0, fraction)));
    if (fuse !== lastFuse) { lastFuse = fuse; $("ko-time").style.transform = "scaleX(" + fuse / 100 + ")"; }
  }
  const m = session!.me, w = Math.round(m.stamina * 100), ready = m.dodgeCd <= 0 && !m.carryHeavy;
  if (w !== stamW) { stamW = w; $("stamina-fill").style.width = w + "%"; $("stamina").classList.toggle("full", w >= 100); } // (RB35.1: full, it fades out of the way)
  if (m.winded !== stamWinded) { stamWinded = m.winded; $("stamina").classList.toggle("winded", m.winded); }
  if (ready !== dodgeReady) { dodgeReady = ready; $("dodge-pip").classList.toggle("ready", ready); }
}

// ------------------------------------------------------------------------------------------------ the frame
const feel = new Feel();
// (RB35.1) a heavy landing puts up a ring of dust
feel.onThump = (v) => { const s = session; if (s) view.burst(s.me.x, s.me.y + 0.08, s.me.z, Math.min(9, Math.round(v * 0.7)), 0xcbb79a, 0.75); };
let chargeShown = -2;
let lastPrompt = "";
let lastT = clockNow(), acc = 0;
const players: DrawPlayer[] = [], items: DrawItem[] = [];
/** (RB22.6) which way the forklift's wheel had you pointing last frame (null: you aren't driving) */
let wheelYaw: number | null = null;
const forkPose = { x: 0, y: 0, z: 0, yaw: 0, on: false };
const forkSnd = { x: 0, z: 0, v: 0, chug: 0, beep: 0 };
const G0 = FLAG.connected | FLAG.grounded;
/** the shop staff: standing at their posts (cream hats; the guard's is dark) */
const STAFF_OUTFIT: Record<string, "keeper" | "repair" | "attendant" | "posh" | "cop" | "rocker"> = { screwloose: "keeper", plugpray: "repair", spinsin: "attendant", tickedoff: "posh", wheelie: "repair", rocker: "keeper", gilded: "posh", under: "keeper", backdoor: "repair", odds: "attendant", pawn: "repair", reel: "rocker", grind: "attendant", battery: "repair", cheap: "keeper", sole: "repair", stan: "keeper", snip: "attendant", flash: "attendant", tock: "posh", crust: "posh", bass: "rocker", boardsilly: "attendant", bolt: "repair", carat: "posh", sofa: "posh", richsounds: "posh", ballsup: "keeper", bowl: "attendant", ink: "repair", handbags: "posh", police: "cop", rivet: "keeper" };
const CYCLE = !tour && MAP === "city" && !q.has("night");
if (MAP === "city") view.ground = (x, z) => (onRoad(x, z) ? -ROAD_DROP : 0);
/** the pedestrians as this machine knows them: the host's "npc" events keep everyone's the same */
const walkers = new Crowd();
/** (RB43.1) over the bonnet, or over the roof: the height of whatever has stopped here (the traffic's cars and the police's) */
{ const c: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 }, over = (x: number, z: number) => { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > 6) return 0; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), al = dx * s + dz * k; if (Math.abs(al) > CARS.halfLen || Math.abs(dx * k - dz * s) > CARS.halfW + 0.15) return 0; return al < 0.9 && al > -1.3 ? 1.5 : 0.98; };
  climbWith((x, z) => { const q = session; if (!q?.latest || MAP !== "city") return 0; for (let i = 0; i < CAR_COUNT; i++) { q.traffic.at(i, q.latest.tick, c); const h = over(x, z); if (h) return h; } return 0; }); }

const carClock = { tick: -1, at: 0 }, carList: CarAt[] = Array.from({ length: CAR_COUNT }, () => ({ x: 0, z: 0, yaw: 0, colour: 0 }));
let clockShown = false;
const hoistList: { x: number; y: number; z: number; yaw: number; colour: number }[] = [];
/** cars on their way down: the crash is played when each lands */
const landings: { n: number; at: number }[] = [];
const WHEEL_KIND = LOOT.findIndex((k) => k.id === "alloy_wheel");
const PIANO_KIND = LOOT.findIndex((k) => k.id === "grand_piano");
/** (RB20) are you standing in a shop whose lights are off? (then it's night for you: the neon glows) */
function inTheDark(): boolean {
  const s = session; if (!s || !s.dark.includes(true)) return false;
  for (let i = 0; i < PLACED.length; i++) if (s.dark[i]) { const [u, v] = toPlan(PLACED[i], s.me.x, s.me.z); if (inShop(PLACED[i].plan, u, v)) return true; }
  return false;
}
let ampUntil = 0;
const RIVET_AT = PLACED.findIndex((s) => s.plan.id === "rivet");
let paSaid = -1;
let nightShown: boolean | null = null, dimWas = false, dimBase = false;
const staff: DrawPlayer[] = KEEPERS.map((k) => ({ slot: 0, x: k.x, y: k.y ?? 0, z: k.z, yaw: k.yaw, pitch: 0, speed: 0, flags: G0, held: 0, me: false, connected: true, outfit: k.shop==="bearly" ? "bear" : k.shop === "police" ? (k.guard ? "cop3" as const : "cop" as const) : k.role === "aloft" ? (k.shop === "flash" ? "rocker" as const : "posh" as const) : k.role ? k.role : k.guard ? "guard" as const : k.yard && k.shop === "rivet" ? "hivis" as const : STAFF_OUTFIT[k.shop] ?? "posh" }));
const cops: DrawPlayer[] = [];
const staffExtra: DrawPlayer[] = [];
if (YARD.tricksKeeper) staffExtra.push({ slot: 0, x: YARD.tricksKeeper.x, y: 0, z: YARD.tricksKeeper.z, yaw: YARD.tricksKeeper.yaw, pitch: 0, speed: 0, flags: FLAG.connected | FLAG.grounded, held: 0, me: false, connected: true, outfit: "dealer", key: 3002 });
if (YARD.buyKeeper && !SQUARE) staffExtra.push({ slot: 0, x: YARD.buyKeeper.x, y: 0, z: YARD.buyKeeper.z, yaw: YARD.buyKeeper.yaw, pitch: 0, speed: 0, flags: FLAG.connected | FLAG.grounded, held: 0, me: false, connected: true, outfit: "hiker", key: 3001 });
let forceMood = "";
/** where the station's wanted board hangs (on the wall behind the reception desk, facing the doors) */
const wantedAt = (() => { const st = PLACED.find((s) => s.plan === STATION); if (!st) return null; const [x, z] = toWorld(st, 17.2, 7.22); return { x, z, yaw: toYaw(0, -1, st) }; })();
/** the chief of police: upstairs, asleep at his desk (RB12: "a useless chief") */
{ const st = PLACED.find((s) => s.plan === STATION); if (st) { const [x, z] = toWorld(st, CHIEF.u, CHIEF.v); staffExtra.push({ slot: 0, x, y: UP.y, z, yaw: toYaw(CHIEF.face[0], CHIEF.face[1], st), pitch: 0, speed: 0, flags: G0 | FLAG.crouching, held: 0, me: false, connected: true, outfit: "chief", key: 3000 }); } }
const crowd: (DrawPlayer & { a: number; r: number; w: number })[] = [];
{ const n = Number(q.get("npcs")) || 0; for (let i = 0; i < n; i++) crowd.push({ slot: i % 4, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, flags: G0, held: 0, me: false, connected: true, a: i * 2.4, r: 4 + (i % 9) * 1.5, w: (i % 2 ? 1 : -1) * (0.25 + (i % 5) * 0.06) }); }

// ------------------------------------------------------------------------------------------------ CENTRAL SQUARE (RB28)
/** the merchants' mutterings: one speech bubble, over whoever spoke last near you */
let speech: { id: Trade; until: number } | null = null;
const merchants = SQUARE ? new Merchants({
  say: (id, text, secs = 3.4) => { const m = merchant(id), s = session, x = m.n[0] * 5.15, z = m.n[1] * 5.15; if (s && s.status === "live" && Math.hypot(s.me.x - x, s.me.z - z) > 10) return; const el = $("speech"); el.textContent = text; el.style.setProperty("--who", m.cloth); speech = { id, until: clockNow() + secs * 1000 }; hear({ x, z }, () => sfx.npcVoice(VOICE[id], 0.9, id === "sell"), "ambient"); },
  cue: (key, what) => view.cue(key, what),
  burst: (x, y, z, n, col, power) => view.burst(x, y, z, n, col, power),
  sound: (id, name) => { const m = merchant(id); hear({ x: m.n[0] * 6, z: m.n[1] * 6 }, () => { if (name === "coin") sfx.cash(); else if (name === "zap") sfx.zap(0.35); else if (name === "clang") sfx.impact("metal", 5, 0.7); else if (name === "hammer") sfx.impact("wood", 6, 0.8); else if (name === "ow") { sfx.bonk(); sfx.scream(0.5, 0.7); } else if (name === "saw") sfx.riff("saw", 0.35); else if (name === "thump") { sfx.tumble(); sfx.impact("heavy", 6, 0.7); } else if (name === "creak") sfx.riff("whine", 0.12); else if (name === "puff") sfx.impact("cardboard", 7, 0.8); else if (name === "crunch") sfx.smash("pallet", 0.7); else if (name === "squeak") sfx.squeak(); }, "ambient"); },
}) : null;
/** TNN's newsroom: what goes on the tower's screens, and on the small banner everybody gets */
const STORY_ICON: Record<Story["icon"], string> = { fort: "fort", crown: "crown", loot: "loot", cops: "police", fork: "car", van: "car", clock: "clock" };
/** (RB43.1) what he says, when, and the card it is written on (buck/air.ts) */
const air: Air = new Air(buck, () => onAir(), PLAYER_COLORS, (k) => STORY_ICON[k] ?? "clock");
const newsroom = SQUARE ? new Newsroom((s: Story | null) => { view.tnn?.cut(s); air.write(s && session && session.status === "live" ? s : null); }) : null;
view.newsFace = () => (premiere.part > 0 && premiere.buck.on ? premiere.buck.cv : buck.on && air.talking ? buck.cv : null); view.newsTalks = () => air.talking;
const named = (slot: number) => (session?.roster.find((r) => r.slot === slot)?.name ?? "Someone").toUpperCase().slice(0, 14);
const preExtras: DrawPlayer[] = []; let leader = -1, leadAt = 0, chimed = "";
/** (Blake) WHAT happened, and to whom; never where they are, nor exactly what they have */
function reportNews(e: SimEvent) {
  const n = newsroom; if (!n) return; const now = clockNow() / 1000, pick = (l: string[]) => l[((session?.latest?.tick ?? 0) >> 4) % l.length];
  if (e.t === "fortup" && e.level > 1) n.report({ head: `${named(e.slot)} BUILDS ${FORT_NAMES[e.level]}`, sub: e.level >= 5 ? "Neighbours describe it as 'a lot'" : "Council confirms it is technically a building", says: pick(["I'm told it has walls. Several.", "Structural engineers have declined to comment, or go inside.", "And they say cardboard is dead."]), icon: "fort", tag: "Property news", who: e.slot, mood: e.level >= 5 ? "thrilled" : "smug", tower: e.level < 4 }, e.level >= 5 ? 2 : 1, now);
  else if (e.t === "hot") { const what = LOOT[e.kind].name;
    if (e.how === "up") n.report({ fact: true, head: `WANTED: ${what}`, sub: `It's in ${nice(PLACED[e.shop]?.plan.name ?? "a shop")}. $${HOT.bounty} for getting it home`, says: HOTS.find((h) => h.name === what)?.says ?? "It is wanted.", icon: "loot", tag: "Have you seen this?", kind: e.kind, mood: "suspicious" }, 2, now);
    else if (e.how === "taken" && e.by >= 0) n.report({ fact: true, head: `${named(e.by)} HAS IT`, sub: `${nice(what)}. Last seen near ${spotName(e.x, e.z)}`, says: pick(["They are running like somebody carrying something very heavy.", "Do not approach. Unless you want it.", "I can see it from here! No. That was a bin."]), icon: "loot", kind: e.kind, tower: true }, 2, now);
    else if (e.how === "dropped") n.report({ fact: true, head: `${what} DROPPED`, sub: `Last seen near ${spotName(e.x, e.z)}`, says: pick(["It is lying in the street, like the rest of us.", "Finders keepers, according to our legal team."]), icon: "loot", kind: e.kind, tower: true }, 1, now);
    else if (e.how === "home") n.report({ fact: true, head: `${named(e.by)} GOT IT HOME`, sub: `${nice(what)}. Reward paid, somehow`, says: "Well. That's that. Unless somebody robs them.", icon: "crown", kind: e.kind, who: e.by, mood: "shock" }, 2, now);
    else if (e.how === "gone") n.report({ fact: true, head: `${what} IS GONE`, sub: "Nobody got it home", says: "Police say it was 'just there a second ago'.", icon: "clock", mood: "sad", tower: true }, 1, now); }
  else if (e.t === "grab" && LOOT[e.kind].shop === "hot") { /* (that is the wanted thing: its own news) */ }
  else if (e.t === "grab" && LOOT[e.kind].rarity === 4) n.report({ head: `${named(e.by)} HAS SOMETHING LEGENDARY`, sub: `Witnesses describe ${LOOT[e.kind].name.replace(/ \(.*/, "").toLowerCase()}`, says: pick(["If you see it, do not approach. Actually, do. Good luck.", "Experts value it at 'ooh'.", "It is not nailed down. Repeat: not nailed down."]), icon: "loot", kind: e.kind, who: e.by, mood: "shock" }, 2, now);
  else if (e.t === "find" && !e.again && e.loot >= 0 && LOOT[e.loot].rarity >= 3) { const f = YARD.finds![e.n], what = LOOT[e.loot].name.replace(/ \(.*/, ""), four = LOOT[e.loot].rarity === 4; // (RB38: everybody is told where, so everybody can come)
    n.report({ fact: four, tower: !four, head: `${what} FOUND IN A ${FINDS[f.kind].name.toUpperCase()}`, sub: `Last seen near ${spotName(f.x, f.z)}`, says: pick(["Refuse collectors are being asked some questions.", "I'm told it smells, but expensively.", "This is why you should always look in the bin."]), icon: "loot", kind: e.loot, who: e.by, mood: "shock" }, 2, now); }
  else if (e.t === "raid") n.report({ tower: e.from === session?.slot || e.by === session?.slot || LOOT[e.kind].cash < 180, kind: e.kind, who: e.by, mood: "shock", head: `BREAK-IN AT ${named(e.from)}'S`, sub: `${lootName(e.kind)} last seen under somebody's arm`, says: pick(["The owner is said to be furious. The owner is also a thief.", "Police say it was already stolen, so it doesn't count.", "Residents describe the crime as deeply unboxing."]), icon: "loot" }, 1, now);
  else if (e.t === "delivery") { const what = LOOT[e.kind].name.replace(/ \(.*/, "").toUpperCase(), where = nice(PLACED[e.shop]?.plan.name ?? "a shop"); n.report({ fact: true, when: "day", head: `BIG DELIVERY AT ${where.toUpperCase()}`, sub: `Seen going in: ${what.toLowerCase()}, and more like it`, says: pick(["It's worth more than the building. We checked. It's a low bar.", "Police advise residents to stop asking what it costs.", "The driver has asked us not to say where he got it."]), icon: "loot", tag: "Shopping, allegedly", kind: e.kind, mood: "shock" }, 1, now); }
  else if (e.t === "bust") n.report({ head: `${named(e.p)} NICKED BY POLICE`, sub: "Officers celebrate with a sit down", says: pick(["Justice has been served. It was lukewarm.", "The suspect asked for a lawyer. They were given a leaflet."]), icon: "cops", tag: "Crime, probably", who: e.p, mood: "sad", tower: true }, 1, now);
  else if (e.t === "free" && e.how === "picked") n.report({ head: `JAILBREAK! ${named(e.p)} IS OUT`, sub: "Police blame 'a really good lock-picker, or the lock'", says: "The cell door was found open, and the guard was found asleep.", icon: "cops", who: e.p, mood: "panic" }, 1, now);
  else if (e.t === "fork" && e.how === "stolen") n.report({ head: `${named(e.by)} STEALS A FORKLIFT`, sub: "Kev from RIVET HARDWARE 'gutted'", says: "Drivers are advised to look both ways. And up.", icon: "fork", who: e.by, mood: "panic" }, 2, now);
  else if (e.t === "pcar" && e.how === "called") n.report({ head: `POLICE AFTER ${named(e.p)}`, sub: "Chase expected to last until lunch", says: "Officers are in hot pursuit. Warm pursuit. They're walking.", icon: "cops", tag: "Crime, probably", tower: true }, 0, now);
  else if (e.t === "phase") {
    n.turn(e.to); const last = e.round >= CLOCK.rounds;
    if (e.to === "day") n.report({ when: "day", head: e.round === 1 ? "GOOD MORNING TRASHINGTON" : `ROUND ${e.round}: SHOPS RESTOCKED`, sub: "Residents urged to lock up anything they like", says: pick(["It's a beautiful day for a crime.", "Today's forecast: bits of paper."]), icon: "clock", tower: e.round > 1 && e.round < CLOCK.rounds }, 1, now);
    else if (e.to === "night") n.report({ when: "night", head: last ? "THE FINAL NIGHT SHIFT" : "NIGHT SHIFT BEGINS", sub: last ? "Loot taken now sells for double, and what's banked at the bell counts" : "Loot taken tonight sells for double. More police out", says: last ? "Do it properly or don't do it at all. Actually, just do it." : pick(["Double the money. Triple the paperwork.", "Officers have been issued extra torches and very little training."]), icon: "clock", mood: last ? "panic" : "suspicious" }, 2, now);
    else if (e.to === "prep") n.report({ fact: true, when: "prep", head: "TIME! SCAVENGING IS OVER", sub: "Merchants open. Fighting closed", says: "Do please be civil. We're filming.", icon: "clock", tower: true }, 2, now);
  }
  else if (e.t === "sudden") n.report({ head: "SUDDEN DEATH!", sub: "One duck. No rules. Several bruises", says: "I've waited my whole career to say the words 'golden duck'.", icon: "crown" }, 2, now);
  else if (e.t === "rich") { // (each mark is news once, the host sees to that; the small ones only if the desk has nothing better)
    const who = named(e.slot), l = [null, { head: `${who} LIKES MONEY`, sub: "Friends describe interest as 'unhealthy'", says: `${who} has developed an unhealthy interest in money.` }, { head: `${who}: HALFWAY TO FILTHY`, sub: "Treasury 'a bit jealous'", says: `${who} is now richer than several government departments.` }, { head: `${who} IS DANGEROUSLY WEALTHY`, sub: "Rivals advised to do something about it", says: `${who} is becoming dangerously wealthy.` }, { head: "FINANCIAL EMERGENCY!", sub: `${who} approaches tycoon status`, says: `Financial emergency! ${who} is approaching tycoon status!` }, e.level >= WEALTH.level ? null : { head: `${who} HAS ALL THE MONEY`, sub: "... and lives in the wrong sort of fort", says: `${who} could buy bragging rights to Trashington. If only they had somewhere to put them.` }][e.mark];
    if (l && session!.roster.length > (e.mark < 4 ? 1 : 0)) n.report({ ...l, icon: "crown", tag: "Business, allegedly", who: e.slot, mood: e.mark >= 3 ? "panic" : "smug", tower: e.mark < 3 }, e.mark === 1 ? 0 : e.mark === 2 ? 1 : 2, now); // (from three quarters it is BREAKING NEWS: the others need to know while they can still do something)
  }
  else if (e.t === "over") { n.clear(); n.report({ head: e.winner >= 0 ? `${named(e.winner)} WINS TRASHINGTON` : "IT'S A DRAW. NOBODY'S HAPPY", sub: e.how === "rich" ? "Officially FILTHY RICH" : "Rivals call result 'cardboard'", says: e.how === "rich" ? `${named(e.winner)} has officially purchased bragging rights to Trashington!` : "From all of us at TNN: well done, and please put it all back.", icon: "crown" }, 2, now); }
}
/** (RB43.1) what Buck can see of it, each frame: where you are, what state you are in, and what is in front of you */
let airLive = false, matches = 0;
/** (RB43.3) each picture of a match: his face, and whatever the one news desk has put on the air. What he says is the host's business (sim/editor.ts): nothing about what YOU are doing is made up here any more */
function buckNow(tod: ReturnType<typeof timeOfDay>) {
  const s = session, now = clockNow(); buck.step(performance.now()); if (!s?.latest || s.status !== "live" || mode === "menu") { if (airLive) { airLive = false; air.reset(); } return; } airLive = true;
  air.step(now / 1000, CLOCK.rounds && (tod.phase === "day" || tod.phase === "night") ? scavengeLeft(tod) : Infinity);
}
const speechAt = new THREE.Vector3(), flock: { x: number; z: number; speed: number }[] = [];
/** each frame: the merchants, the clock's hands, the screens' ident, the bell */
function square(dt: number, extras: DrawPlayer[]) {
  if (!SQUARE || !view.tower) return; const s = session, live = !!s && s.status === "live", tod = timeOfDay(s?.latest?.tick ?? 0), c = view.camera.position;
  if (merchants) {
    const out = merchants.pennyOut = live && pennyOut(), m = MERCHANTS.find((x) => x.id === "sell")!;
    if (out) view.board("penny", m.n[0] * 5.6, 1.95, m.n[1] * 5.6, m.yaw, 1.7, 1.0, "GONE HOME", ["Back at sunrise.", "Don't touch", "my counter."]); else view.hideBoard("penny");
  }
  pete(clockNow());
  if (merchants) { merchants.step(dt, live ? s!.me.x : c.x, live ? s!.me.z : -c.z, live && (shopOpen || box.open)); if (c.x * c.x + c.z * c.z < 60 * 60) merchants.draw.forEach((d, i) => { if (!merchants.pennyOut || MERCHANTS[i].id !== "sell") extras.push(d); }); }
  const len = CLOCK.day + CLOCK.night + CLOCK.prep || 1, gone = tod.phase === "day" ? tod.into : tod.phase === "night" ? CLOCK.day + tod.into : tod.phase === "prep" ? CLOCK.day + CLOCK.night + tod.into : tod.phase === "ready" ? 0 : CLOCK.day + CLOCK.night, round = gone / len;
  { for (const p of players) flock.push({ x: p.x, z: p.z, speed: p.speed }); const up = view.pigeons?.update(dt, flock, c.x * c.x + c.z * c.z < 45 * 45); if (up) hear(up, () => sfx.flutter(), "ambient"); /* (RB43.7: one sound for the lot of them, Blake's recording; nothing cooing over the top of it) */ flock.length = 0; }
  view.tower.time(round, CLOCK.rounds ? Math.min(1, (tod.day - 1 + round) / CLOCK.rounds) : ((tod.day - 1 + round) / 12) % 1);
  if (view.tnn) { const left = Math.ceil(tod.left), t = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; view.tnn.line = !live ? "TRASHINGTON NEWS NETWORK" : tod.phase === "over" ? "MATCH OVER" : tod.phase === "sudden" ? `SUDDEN DEATH  ${t}` : tod.phase === "ready" ? `STARTS IN ${left}` : `${tod.phase === "day" ? "DAY" : tod.phase === "night" ? "NIGHT" : "PREPARE"}  ${t}`; view.tnn.sub = live && CLOCK.rounds ? `ROUND ${tod.day} OF ${CLOCK.rounds}` : live ? "IF IT'S NEWS, WE'RE LATE" : "IF IT'S NEWS, WE'RE LATE"; }
  if (view.tnn) view.tnn.count = live && CLOCK.rounds && tod.phase !== "over" && tod.left <= 10 ? Math.ceil(tod.left) : 0; // (the last ten seconds of anything: a number you can read from across the square)
  buckNow(tod);
  if (live && newsroom) { if (air.free(newsroom.next) && (premiere.part !== 4 || premiere.since > 3.4)) newsroom.step(clockNow() / 1000); /* (RB43.3: not over the cannons) */
    if (chimed !== tod.phase) { if (chimed && tod.phase !== "ready") hear({ x: 0, z: 0 }, () => sfx.chime(tod.phase === "day" ? 3 : tod.phase === "night" ? 2 : 4), "threat"); chimed = tod.phase; }
    // who is winning, looked at now and then: said only when it CHANGES, and only that it has
    if (clockNow() > leadAt) { leadAt = clockNow() + 5000; const rich = s!.view().players.map((p) => ({ slot: p.slot, n: p.cash })).sort((a, b) => b.n - a.n), top = rich[0];
      if (top && top.n > 0 && top.n > (rich[1]?.n ?? 0) && top.slot !== leader) { if (leader >= 0 && session!.roster.length > 1) newsroom.report({ head: `${named(top.slot)} TAKES THE LEAD`, sub: "Mostly in small, damp notes", says: "Sources close to the money say it was mine first.", icon: "crown", tag: "Business, allegedly", tower: true }, 1, clockNow() / 1000); leader = top.slot; } } }
  const el = $("speech"); if (speech && clockNow() < speech.until && live && !shopOpen && !box.open) { const m = merchant(speech.id); speechAt.set(m.n[0] * 5.3, 2.12, -m.n[1] * 5.3).project(view.camera); const on = speechAt.z < 1 && Math.abs(speechAt.x) < 0.92 && Math.abs(speechAt.y) < 0.95 && c.x * m.n[0] - c.z * m.n[1] > 6; el.classList.toggle("hidden", !on); if (on) el.style.transform = `translate(-50%, -100%) translate(${((speechAt.x + 1) / 2) * innerWidth}px, ${Math.max(((1 - speechAt.y) / 2) * innerHeight, $("tnn").classList.contains("hidden") ? 0 : $("tnn").getBoundingClientRect().bottom + el.offsetHeight + 12)}px)`; /* (RB43.2: under the news, never across it) */ } else el.classList.add("hidden");
}

const sirenCars: { x: number; z: number }[] = [];
let kos = 0;
/** (RB43.7) what a foot comes down on, to the ear. Wet grass only when the ground really is wet, and dry leaves only when it isn't; and until the recording is in, the ordinary grass */
function tread(at: { x: number; y: number; z: number }): string { const on = underfoot(at.x, at.z, at.y, session?.forts), wet = (session?.sky().wet ?? 0) > 0.3; if (on === "leaves") return !wet && fromFile("step", ["walk", "leaves"]) ? "leaves" : wet && fromFile("step", ["walk", "wetgrass"]) ? "wetgrass" : "grass"; return on === "grass" && wet && at.y < 0.4 && fromFile("step", ["walk", "wetgrass"]) ? "wetgrass" : on; }
/** (RB43.8) and what a belly does, which is not for a footstep's file to say: wet grass is wet whether or not that has loaded */
function belly(at: { x: number; y: number; z: number }): string { const on = underfoot(at.x, at.z, at.y, session?.forts), wet = (session?.sky().wet ?? 0) > 0.3 && at.y < 0.4; return wet && (on === "grass" || on === "leaves") ? "wetgrass" : on; }
/** how loud something there is from here, and on which side, with a wall in the way or not: for a sound that is already playing */
function earOn(at: { x: number; z: number } | null): [number, number] { const s = session; if (!s || !at) return [1, 0]; const dx = at.x - s.me.x, dz = at.z - s.me.z, d2 = dx * dx + dz * dz; return [loudAt(Math.sqrt(d2)) * (d2 > 2.25 && walled(arena, s.me.x, s.me.z, at.x, at.z, s.me.y + 1.35) ? 0.46 : 1), sideOf(dx, dz, yaw)]; }
/** this frame, for everything that goes by who was there in it (s) */ let frameT = 0;
/** the colour of what a belly throws up (none = nothing comes up off it) */ const CHIPS: Record<string, number> = { concrete: 0xb9b2a6, asphalt: 0x77747c, grass: 0x58b848, wetgrass: 0x9fd8ee, leaves: 0xc9762b, dirt: 0x8a6238, gravel: 0xa59c90, timber: 0xc99a5c }, sprays = new Map<number, number>();
const slides = new Slides(), drags = new Drags(), dragging = new Map<number, Held>(), says = new Reactions(); const SCRAPE_DB = -10.5;
/** one slider's sound. `at` = null is you: in the middle */
const beds = new Map<number, { at: { x: number; z: number } | null; bed: Bed }>();
function slide(who: number, at: { x: number; y: number; z: number; yaw?: number }, mine: boolean, sliding: boolean, grounded: boolean, speed: number, t: number, vx = Math.sin(at.yaw ?? 0) * speed, vz = Math.cos(at.yaw ?? 0) * speed) {
  if (!mine && (at.x - session!.me.x) ** 2 + (at.z - session!.me.z) ** 2 > 27 * 27) return; let b = beds.get(who); if (!b) { const c: { at: { x: number; z: number } | null; bed: Bed } = { at: null, bed: { ready, grain: (on, v) => { if (c.at) hear(c.at, () => sfx.scrape(on, v)); else sfx.scrape(on, v); },
    play: (cue, o) => { const k = take(cue); let h: Held | null = null; const go = () => { h = k && held(k, { into: o.into, fade: o.fade, loud: o.loud, db: SCRAPE_DB }); }; if (c.at) hear(c.at, go, "threat"); else go(); const v = h as Held | null; return v && { loud: (l) => { const [g, p] = earOn(c.at); v.set(l, g, p); }, stop: (s) => v.stop(s), left: () => v.left() }; } } }; beds.set(who, (b = c)); }
  const floor = sliding ? belly(at) : ""; b.at = mine ? null : at; slides.step(who, { sliding, grounded, speed, floor }, t, b.bed);
  // (and you can see it: bits of whatever it is, streaming past. It is what makes it look as fast as it is; nobody goes any faster)
  const chip = CHIPS[floor]; if (chip !== undefined && grounded && speed > 3 && !paused && t > (sprays.get(who) ?? 0)) { sprays.set(who, t + (settings.reducedMotion ? 0.11 : 0.06) * Math.max(0.8, 9 / speed)); view.spray(at.x, at.z, at.y, vx, vz, (session!.sky().wet ?? 0) > 0.3 && at.y < 0.4 && Math.random() < 0.5 ? 0xbfe6f5 : chip, mine ? 3 : 2, mine); }
}
/** every scrape of every kind, gone: a new match, the menu, a pause */
function hushScrapes() { slides.clear(frameT); for (const h of dragging.values()) h.stop(0.08); dragging.clear(); drags.clear(); }
/** (RB43.8) one of them has something to say about it. Returns whether the recording did it: if it hasn't come yet, the old noise does */
function utter(who: string, cue: Cue, at: { x: number; z: number } | null | undefined, voice: { v: 0 | 1 | 2; rate: number }, old: (() => void) | null, db = -11, urgent = false) { if (!at || gainAt({ x: at.x, y: 0, z: at.z }) < 0.05) return; const quiet = !!air.desk.onAir || !!premiere.counting; if (!says.may(who, cue, clockNow() / 1000, quiet, urgent)) return; const k = ready(cue) ? take(cue, takeFor(cue, voice.v)) : null; hear(at, () => { if (k) { onVoice(() => held(k, { db, rate: voice.rate, soft: false })); } else old?.(); }, cue === "cop_run" || cue === "cop_lost" || cue === "police_radio" ? "normal" : "threat"); }
const copSays = (id: number, cue: Cue, old: (() => void) | null, db?: number, urgent?: boolean) => { const c = session?.cops.get(id); utter("c" + id, cue, c, copVoice(id, !!c?.riot), old, db, urgent); }, keeperSays = (id: number, cue: Cue, old: (() => void) | null, db?: number, urgent?: boolean) => utter("k" + id, cue, session?.staff.get(id) ?? KEEPERS[id], keeperVoice(id, String(staff[id]?.outfit ?? "")), old, db, urgent);
/** brushing through a bush: once as you go in, and not again for a moment */
const brushed = new Map<number, number>(); function brush(key: number, at: { x: number; y: number; z: number }, speed: number) { if (speed < 0.8 || at.y > 0.5 || !inFoliage(at.x, at.z)) return; const now = clockNow(); if (now - (brushed.get(key) ?? -1e9) < 1400) return; brushed.set(key, now); hear(at, () => sfx.foliage()); }
/** a shoulder in the chain-link: near enough to touch it */
const wireNear = (x: number, z: number, d = 0.75): boolean => (YARD.wire ?? []).some(([ax, az, bx, bz]) => { const lx = bx - ax, lz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * lx + (z - az) * lz) / (lx * lx + lz * lz))); return (x - ax - lx * k) ** 2 + (z - az - lz * k) ** 2 < d * d; }); let rattled = -1e9, wasFast = 0;
/** what a thing is, to the hand: cloth, a coat rail, a paper bag; or nothing in particular */
const FABRIC = new Set(["claw_teddy", "cuddle_cub", "tiny_cub", "rag_doll", "work_gloves", "hi_vis", "bowling_glove", "wash_towel", "best_shirt", "wool_blanket", "fur_coat", "silk_dress", "work_apron", "mayors_trousers", "lace_doily", "yodel_doll", "bar_towel", "barber_gown", "feather_boa", "lonely_sock", "odd_blanket", "ruined_sock", "drop_sheet", "mended_bag", "sock_bag"]), BAGGED = new Set(["coffee_beans", "crisps", "bag_of_bolts"]);
/** (RB44) then by what it is made of, from Blake's city library: glass clinks, steel rings, wood knocks, a box flexes. What is left (plastic, rubber, soft odds and ends) keeps the pick-up he likes */
const GLASS = /glass|vase|mirror|bottle|jar$|lamp|bulb|globe|ink_bottles|shades|lens|perfume|snow_globe|china/, BOXES = /box|carton|cards|packing|board_game|brick_set|prize_tickets|signed_poster|cup_tower|popcorn_tub|sheet_music|photo_album|vhs|disc_set|cake/, JEWELS = /ring$|necklace|gold_chain|diamond_teeth|watch$|pearl/;
const handle = (kind: number): boolean => { const k = LOOT[kind], id = k.id, c = characterOf(kind); if (c?.taken && !c.pending) { speakUp(c, 0.8); return true; }
  if (id === "fur_rail") sfx.hangers(); else if (FABRIC.has(id)) sfx.cloth(); else if (BAGGED.has(id)) sfx.paperBag(); else if (GLASS.test(id)) sfx.glassUp(); else if (JEWELS.test(id)) return false; else if (BOXES.test(id)) sfx.boxUp(); else { const m = mainMaterial(k); if (m === "metal") sfx.metalUp(); else if (m === "wood") sfx.woodUp(); else return false; } return true; };
/** (RB44) the things with a mind of their own (personality.ts) */
const moods = new Moods(); function speakUp(c: Character, loud: number) { if (c.says === "duck") sfx.thing("rubber_duck", 10 * loud); else if (c.says === "ball") sfx.ball(loud); }
/** (A7) everyone else's feet and bellies: how far each has gone since their last footfall, and their slide's scrape */
const feet = new Map<number, { d: number; sliding: boolean; down: boolean; up?: boolean }>();
/** (RB38.1) what you are hauling: where it is round you, and which thing that was; and how far each has scraped since it last made a noise */
let haulMine: Haul | undefined, haulKind = 0, haulOff = 0, haulT = 0; const haulSeen = { id: 0, x: 0, y: 0, z: 0, yaw: 0 }; const haulSound = new Map<number, { d: number; n: number; next: number }>(), hauledAt = new Map<number, [number, number]>();
function footfalls(key: number, at: { x: number; y: number; z: number }, speed: number, flags: number, dt: number, weight: Weight = "normal") {
  let f = feet.get(key);
  if (!f) feet.set(key, (f = { d: 0, sliding: false, down: false }));
  const sliding = (flags & FLAG.sliding) !== 0, down = (flags & FLAG.knocked) !== 0, grounded = (flags & FLAG.grounded) !== 0;
  if (sliding && !f.sliding) hear(at, () => sfx.belly(),"threat");
  if (!down && f.down) hear(at, () => sfx.getUp(0.85 + (key % 4) * 0.12));
  if (flags & FLAG.mantling) { if (!f.up) { f.up = true; hear(at, () => sfx.grip()); } } else f.up = false; /* (RB43.7: two hands on a ledge, once a ledge) */ f.sliding = sliding; f.down = down; if (!down) brush(key, at, speed);
  slide(key, at, false, sliding && !down, grounded, speed, frameT); if (sliding) return; // (RB43.8)
  if (!grounded || down || speed < 0.6) return;
  f.d += speed * dt;
  const sprint = speed > PLAYER.walkSpeed + 0.4, sneak = (flags & FLAG.crouching) !== 0;
  if (f.d > (sprint ? 2.5 : sneak ? 1.3 : 1.9)) { f.d = 0; hear(at, () => sfx.step(sprint ? "sprint" : sneak ? "sneak" : "walk", tread(at)), sprint ? "threat" : weight); }
}
// The city mix samples positions ten times a second. Never spawn a sound per car per frame.
const radios=PLACED.filter(s=>["bass","rocker","richsounds"].includes(s.plan.id)).map(shop=>{
  const d=shop.plan.doors.find(d=>d.kind==="entrance") ?? shop.plan.doors[0];
  const [x,z]=toWorld(shop,...doorPoints(shop.plan,d).inside);
  return {x,z,shop};
});
/** (RB43.7) shops with an electronic door: the video shop, the repair shop, the photographer's. The others have a bell */ const BUZZER = new Set(["reel", "battery", "flash"]);
let acousticAt=-Infinity, lastShop=-2, bellAt=0, nextHorn=0;
/** (RB43.2) a horn is for something in the way, and not often */
const hornAt = (c: { x: number; z: number }, gain: number) => { const now = clockNow(); if (now < nextHorn) return; if (hear({ x: c.x, z: c.z }, () => sfx.honk(gain), "ambient") > 0) nextHorn = now + 21000; };
let radioStep=-1;
/** (RB43.2) the sound of where you are and what you are up to: the street and the market under everything, and your own music over it (score.ts, pack.ts) */
/** (RB43.6) the tunes of RB43.2 (walking, sneaking, fighting, being chased) have made way for Blake's new music: silence is silence. `?oldscore` brings them back, to compare */ const OLD_SCORE = q.has("oldscore"), dj = new Music(q.get("opener") ? q.get("opener")!.padStart(2, "0") : ""); let hitAt = -1e9, tookAt = -1e9, walkedM = 0, lastAt: [number, number] = [0, 0];
/** (RB43.7) each business's own radio, and where it stands. `?radio=all`: every one of them, every time you walk in (to listen to them); `?radio=0`: none */ const RADIOS = radiosIn(PLACED), ALL_RADIO = q.get("radio") === "all"; dj.dj.always = ALL_RADIO; /** (RB44) the chase music waits for Blake's word: `?chase=1` to hear it in play */ if (q.has("chase")) CHASE.on = q.get("chase") !== "0";
const score = new Score(), scape = new Scape(), life = new Life(), nicked = new Set<number>(); let fellAt = -Infinity, soundAt = 0;
/** how hard a thing is to the hand: a spanner bites, a teddy bear doesn't */
const bite = (kind: number) => ({ metal: 1, electronic: 0.9, wood: 0.75, rubber: 0.45, luxury: 0.5 } as Record<string, number>)[mainMaterial(LOOT[kind])] ?? 0.8;
/** are you out there, free to do as you like? (Not the menu, a cell, a lock, a pause, the round-up, the results) */
const atLarge = (s: ClientSession, phase: string) => !paused && !ended && !s.over && s.status === "live" && (phase === "day" || phase === "night" || phase === "sudden") && !spectate && !onAir() && jailLeft() <= 0 && !lockUi.open;
const afterMe = (s: ClientSession) => { for (const c of s.cops.values()) if (c.target === s.slot && (c.mode === 2 || c.mode === 3 || c.mode === 7)) return true; return false; };
/** (RB43.2) DEVELOPMENT ONLY, `?buckdev`: what the desk is thinking, what is playing, what is in memory */
const DEV = q.has("buckdev"); let devAt = 0; function devView() { const now = clockNow(); if (now < devAt) return; devAt = now + 250; let el = document.getElementById("buckdev"); if (!el) { el = document.createElement("pre"); el.id = "buckdev"; document.body.append(el); }
  const a = air.desk, y = a.tally, v = voiceState(), p = packState(), e = ears(), on = a.onAir, gaps = y.starts.slice(1).map((s, i) => s - y.starts[i]).sort((a, b) => a - b); el.textContent = [`ON AIR   ${on ? `${on.clip.id} ${on.event} ${on.phase}` : "-"}`, `waiting  ${a.waiting.map((q) => q.event).join(" ") || "-"}`, `spoken ${y.spoken}  jingles ${y.stings}  finished ${y.finished}  cut ${y.cut}  failed ${y.failed}  again ${y.repeats}  gap ${gaps.length ? `${gaps[gaps.length >> 1].toFixed(1)} (most ${gaps[gaps.length - 1].toFixed(1)})` : "-"}`, `not said ${Object.entries(y.why).map(([k, n]) => `${k} ${n}`).join("; ") || "-"}`, `score    ${score.mood} / ${score.sounding} x${score.voices()}   city ${JSON.stringify(scape.state())}`, `memory   voice ${(v.bytes / 1048576).toFixed(1)} + jingles ${(v.jingles / 1048576).toFixed(1)}, tunes ${(p.tunes / 1048576).toFixed(1)}, city ${(p.city / 1048576).toFixed(1)} MB; down ${((v.packedBytes + p.downloaded) / 1048576).toFixed(1)} MB`, `sources  ${e.voices}  peak ${e.peak.toFixed(2)}`, ...a.log.slice(-9).reverse().map((n) => `${n.t.toFixed(0).padStart(5)} ${n.clip.padEnd(6)} ${n.event.padEnd(9)} ${n.what}`)].join("\n"); }
/** (RB43.2) what you have just asked to put in your pocket yourself: heard when it is really in there, and not if it isn't */ let stowing: [id: number, at: number, had: number] = [0, 0, 0];
/** (RB44) NICKED. Cuffs; a beat for it to sink in; the door; and then, for as long as you sit there, the place getting on with its evening: a radio in the next room, somebody's boots, somebody's paperwork, a door. (The drip and the vent are the alley's recording, which is exactly what a cell sounds like.)
 *  A sting for the cuffs, keys, and a slow sad tune are on the list of things to record. */
function jailSounds(now: boolean) { if (now) { sfx.cuffs(); setTimeout(() => { if (jailLeft() > 0) sfx.cellDoor(); }, 760); setTimeout(() => { if (jailLeft() > 0) sfx.chains(); }, 1500); jailT = clockNow() + 4200; } }
let jailT = 0, jailN = 0; function jailLife(now: number) { if (jailLeft() <= 0 || paused || now < jailT) return; jailT = now + 3600 + Math.random() * 3800; const at = (fn: () => void, pan: number, gain: number) => sfxPlaced(pan, gain, fn, "ambient"), side = Math.random() * 1.4 - 0.7;
  const k = jailN++ % 5; if (k === 0) { const r = ready("police_radio") ? take("police_radio") : null; if (r) at(() => held(r, { db: -18, soft: true }), side, 0.9); } else if (k === 1 || k === 3) { for (let i = 0; i < 5; i++) setTimeout(() => { if (jailLeft() > 0) at(() => sfx.step("walk", "tiles"), side * (1 - i * 0.35), 0.34 + i * 0.05); }, i * 430); } else if (k === 2) at(() => { sfx.paper(); setTimeout(() => { if (jailLeft() > 0) at(() => sfx.stampDown(), side, 0.4); }, 500); }, side, 0.5); else at(() => sfx.hinge(), side, 0.8); }
/** the radio of the room you are in, how far off it is and on which side */
function radioHere(me: { x: number; y: number; z: number }): { radio: string | null; from?: [number, number] } { const r = q.get("radio") === "0" ? undefined : RADIOS.find((k) => k.shop === lastShop && (k.spot.on || ALL_RADIO)); if (!r || me.y > 5) return { radio: null }; const s = PLACED[r.shop], ends = r.spot.twin ? [[r.spot.u, r.spot.v], r.spot.twin] : [[r.spot.u, r.spot.v]]; let d = 99, side = 0; for (const [u, v] of ends) { const [x, z] = toWorld(s, u, v), l = Math.hypot(x - me.x, z - me.z); if (l < d) { d = l; side = sideOf(x - me.x, z - me.z, yaw); } } const k = Math.max(0, Math.min(1, (d - SET.near) / (SET.far - SET.near))); return { radio: r.spot.cue, from: [-SET.drop * k, side * 0.4 * Math.min(1, d / 3)] }; }
function soundscape(now: number) {
  if (stowing[0] && session) { if (session.inv.held !== stowing[0] && session.inv.pockets.length > stowing[2]) { sfx.pocket(); stowing[0] = 0; } else if (now - stowing[1] > 1500) stowing[0] = 0; }
  if (now < soundAt) return; soundAt = now + 90; const s = session, tod = timeOfDay(s?.latest?.tick ?? 0), t = now / 1000; if (!s || !isAudioUnlocked()) return; const on = !!s.latest && mode !== "menu" && atLarge(s, tod.phase), me = s.me;
  if (OLD_SCORE) score.step({ t, playing: on, chased: on && afterMe(s), caught: jailLeft() > 0, indoors: lastShop >= 0, night: view.night, radio: radios.some((r) => r.shop === PLACED[lastShop]) });
  { const d = Math.hypot(me.x - lastAt[0], me.z - lastAt[1]); if (d < 6) walkedM += d; lastAt = [me.x, me.z]; const live = !!s.latest && mode !== "menu" && !ended && !s.over && s.status === "live" && (tod.phase === "day" || tod.phase === "night") && !spectate && !onAir() && jailLeft() <= 0 && !premiere.on;
    dj.step({ t, live, counting: premiere.counting, danger: live && (afterMe(s) || s.inv.heat > 0 || t - hitAt < 6 || t - tookAt < 10 || me.knockT > 0), busy: paused || lockUi.open || box.open || chart.open || !!shopOpen, indoors: lastShop >= 0, ...radioHere(me), chased: afterMe(s) || t - hitAt < 6 || me.knockT > 0, news: !!air.desk.onAir, pursued: live && afterMe(s), stars: starsOf(s.inv.heat), caught: jailLeft() > 0, walked: walkedM, left: CLOCK.rounds ? scavengeLeft(tod) : Infinity, rain: s.sky().rain, hour: HOUR ?? hourOf(tod), night: view.night, tower: Math.hypot(me.x, me.z) }); }
  const inCell = !!s.latest && jailLeft() > 0 && !paused && !onAir() && !s.over, heard = on || inCell || (!!s.latest && onAir()) /* (RB43.4: not under the show: Buck has the air) */; scape.step({ t, on: heard, indoors: lastShop >= 0, rain: s.sky().rain, tune: score.sounding !== "none" || !!dj.sounding, chased: on && afterMe(s) }, inCell ? "alley" : zoneAt(me.x, me.z, { night: view.night, open: tod.phase === "day" }));
  jailLife(now); if (on) { const storm = s.sky().rain, h = life.step({ t, x: me.x, z: me.z, out: lastShop < 0, storm }, () => (things44 ??= noisy())); if (h?.what === "thunder") { const k = ready("distant_thunder") ? take("distant_thunder") : null; if (k) sfxPlaced(Math.random() - 0.5, lastShop < 0 ? 0.9 : 0.4, () => held(k, { db: -15, soft: lastShop >= 0 }), "ambient"); } else if (h) hear(h, () => (h.what === "lid" ? sfx.lid() : h.what === "can" ? sfx.canDrop() : sfx.chains()), "ambient"); bringPack(OLD_SCORE); bringStreet(); }
}
let things44: ReturnType<typeof noisy> | null = null;
/** (RB44) ENGINES: the two nearest cars, each from where it is; a siren for the nearest police car with its lights on, heard from streets away and coming; and a proper whoosh when one is about to go by you */
const motors = [runner("engine_idle", -9), runner("engine_idle", -9)], wail = runner("siren", -4, "effects", 0.12), forkMotor = runner("chug", -7, "effects", 0.2); let passAt = 0, passCar = -1; const inRoad: { x: number; z: number; d: number; n: number }[] = [];
function motorsOff() { for (const m of motors) m.stop(0.2); wail.stop(0.3); forkMotor.stop(0.2); }
function engines(s: ClientSession, now: number, inside: boolean) {
  const { x, z, y } = s.me; inRoad.length = 0; for (let i = 0; i < carList.length; i++) { const c = carList[i], d = Math.hypot(c.x - x, c.z - z); if (d < 27) inRoad.push({ x: c.x, z: c.z, d, n: i }); } inRoad.sort((a, b) => a.d - b.d);
  for (let i = 0; i < motors.length; i++) { const c = inRoad[i]; if (!c) { motors[i].stop(0.3); continue; } const car = carList[c.n], v = s.traffic.v[c.n], dx = c.x - x, dz = c.z - z, to = -(dx * Math.sin(car.yaw) + dz * Math.cos(car.yaw)) / Math.max(1, c.d), blocked = walled(arena, x, z, c.x, c.z, y + 1.25);
    motors[i].set(loudAt(c.d) * (0.5 + 0.5 * v) * (i ? 0.6 : 1) * (blocked ? 0.5 : 1) * (inside ? 0.5 : 1) * (now < passAt + 5600 && passCar === c.n ? 0.3 : 1), sideOf(dx, dz, yaw), enginePitch(v, to) / 62 + (c.n % 5) * 0.04, blocked || inside ? 900 : 2600 + 3000 * v);
    // about to come past the kerb you are on: the recording has its own coming and going, its nearest moment 3.7 s in (or, in the wet, the tyres')
    if (!inside && !i && !blocked && v > 0.7 && to > 0.88 && now > passAt + 15000) { const wet = (s.sky().wet ?? 0) > 0.3, cue = wet ? "car_tyres_puddle_pass_by" : "car_driveby", eta = (c.d * to) / (v * CARS.speed); if (eta < (wet ? 2.1 : 3.8) && eta > 1.2 && c.d * Math.sqrt(1 - to * to) < 8 && ready(cue)) { const k = take(cue); if (k) { passAt = now; passCar = c.n; held(k, { db: wet ? -10 : -13, into: Math.max(0, (wet ? 2 : 3.7) - eta) / Math.max(0.1, k.to - k.from), fade: 0.5 }); } } }
  }
  const cop = sirenCars.length ? sirenCars.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)) : null; if (!cop) { wail.stop(0.8); return; } const d = Math.hypot(cop.x - x, cop.z - z), far = Math.min(1, d / 90); wail.set(sirenLoud(d) * (inside ? 0.5 : 1), sideOf(cop.x - x, cop.z - z, yaw), 1, (inside ? 900 : 6500) * (1 - far) + 800);
}
function cityAudio(s:ClientSession, now:number, extras:DrawPlayer[]) {
  if (paused || ended || s.status!=="live" || s.over || spectate) {
    motorsOff(); setInterior(0); return;
  }
  if (!isAudioUnlocked() || now<acousticAt) return;
  acousticAt=now+100;
  const {x,z}=s.me;
  const shop=PLACED.findIndex(p=>{
    const [u,v]=toPlan(p,x,z);
    return inShop(p.plan,u,v) && !p.plan.yards?.some(r=>u>=r.u && u<=r.u+r.w && v>=r.v && v<=r.v+r.d);
  });
  if (shop!==lastShop) {
    if (shop>=0 && lastShop!==-2 && now>=bellAt && !PLACED[shop].plan.through && !PLACED[shop].plan.civic && !PLACED[shop].plan.unmanned) { if (BUZZER.has(PLACED[shop].plan.id)) sfx.doorChime(); else sfx.doorBell(); bellAt=now+5000; }
    lastShop=shop;
  }
  setInterior(shop < 0 ? 0 : PLACED[shop].plan.id === "under" ? 3 : PLACED[shop].plan.id === "gilded" ? 2 : 1);
  // (RB43.1) a tunnel drips, whatever the weather
  if (shop >= 0 && PLACED[shop].plan.id === "under" && clockNow() > tunnelDrip) { const c = view.camera.position, a = Math.random() * 6.28, d = 2 + Math.random() * 6; if (tunnelDrip) hear({ x: c.x + Math.cos(a) * d, z: -c.z + Math.sin(a) * d }, () => sfx.drip(), "ambient"); tunnelDrip = clockNow() + 2200 + Math.random() * 5200; }
  const step=Math.floor((s.latest?.tick ?? 0)/27);
  if (OLD_SCORE && step!==radioStep && lastBeat<0) { /* (RB43.7: the code-made radios, always on, have made way for Blake's) */
    radioStep=step;
    for(const r of radios) {
      const d=Math.hypot(r.x-x,r.z-z);
      if (r.shop===PLACED[shop]) { sfxPlaced(0,.54,()=>sfx.shopRadio(step)); break; }
      if (d<13) { hear(r,()=>sfxPlaced(sideOf(r.x-x,r.z-z,yaw),.42*(1-d/13),()=>sfx.shopRadio(step)),"ambient"); break; }
    }
  }
  engines(s, now, shop >= 0);
  { const c = inRoad[0]; if (c) { const car = carList[c.n], v = s.traffic.v[c.n]; if (c.d < 10 && v < .3 && -((c.x - x) * Math.sin(car.yaw) + (c.z - z) * Math.cos(car.yaw)) / Math.max(1, c.d) > .72) hornAt(car, 0.6); } }
  void extras; /* (RB44: the made-up birdsong, wind, tyres, brakes and mumbling that used to be here are gone: Blake can't stand them, and the street has recordings now) */
}
/** (A3) the main menu's background, while the menu is up */
let menuScene: MenuScene | null = null;
const menuExtras: DrawPlayer[] = [];
let spectate: number[] | null = null; // tests and clips: watch from a fixed camera instead of your own eyes
/** (RB44) the title has the avenue behind it, a long way under the tune (it had a wash of made-up noise) */
let menuCityT: ReturnType<typeof setInterval> | null = null; function menuCity(on: boolean) { if (on && !menuCityT) menuCityT = setInterval(() => scape.step({ t: performance.now() / 1000, on: !!menuScene, indoors: false, rain: 0, tune: true, chased: false, menu: true }, view.night ? "night" : "avenue"), 300); else if (!on && menuCityT) { clearInterval(menuCityT); menuCityT = null; scape.hush(0.6); } }
const drawMap = cityMap();
/** (RB35.1) where the wanted thing was last seen (or the shop it's in): the small map and the folding one mark it, whatever the card is about. Not when it's you who has it */
const hotSpot = (s: ClientSession) => (s.hot.state === 1 || s.hot.state === 2) && s.hot.by !== s.slot ? { x: s.hot.x, z: s.hot.z, r: s.hot.state === 2 ? HOT.rough : 0, name: nice(LOOT[s.hot.kind].name) } : null;
setTimeout(() => { try { box.warm(); } catch { /* only a head start */ } }, 400);
const updateSignals = MAP === "city" ? installSignals(view.scene) : undefined;
/** (RB30) what every frame cost, and why the slow ones were slow (src/stutter.ts); F8 or the pause menu copies it */
const made = { shaders: 0, meshes: 0, pictures: 0, shadow: 0 };
function whereNow() {
  const s = session, m = s?.me, tick = s?.latest?.tick ?? 0;
  if (!s || !m) return { tick, x: 0, z: 0, doing: mode === "menu" ? "in the menu" : mode };
  const at = PLACED.find((p) => { const [u, v] = toPlan(p, m.x, m.z); return u > -1 && v > -1 && u < p.plan.W + 1 && v < p.plan.D + 1; });
  const doing = [bench && !bench.done ? "benchmark" : timeOfDay(tick).phase, at ? "in " + at.plan.name : Math.hypot(m.x, m.z) < 26 ? "in the square" : "outside", m.slideT > 0 ? "sliding" : m.knockT > 0 ? "knocked down" : Math.hypot(m.vx, m.vz) > PLAYER.walkSpeed + 0.4 ? "sprinting" : "", s.inv.push ? "pushing or driving" : "", s.inv.heat ? "wanted" : "", box.open ? "inventory open" : "", paused ? "paused" : "", view.stream.frameMs > 0.3 ? "a shop loading" : ""];
  return { tick, x: m.x, z: m.z, doing: doing.filter(Boolean).join(", ") };
}
function stutterReport(): string {
  const p = view.perf(), s = session, gl = view.renderer.getContext(), dbg = gl.getExtension("WEBGL_debug_renderer_info");
  return stutter.report({ version: `${release.version} / ${release.title}`, "graphics card": dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "not told", screen: `${innerWidth} x ${innerHeight}, drawn at ${gl.drawingBufferWidth} x ${gl.drawingBufferHeight}`,
    settings: { graphics: ["Performance", "Balanced", "High"][settings.graphics], fov: settings.fov, light: settings.sunlight }, match: `${mode}, ${host ? "hosting" : "joined"}, ${s?.roster.length ?? 0} players`, now: `${p.draws} draws, ${p.triangles} triangles, heap ${p.heapMB.toFixed(0)} MB, card ${(p.held.buffers + p.held.pictures + p.held.surfaces).toFixed(0)} MB, ${p.insides} shops loaded, ${p.programs} shaders`,
    "getting ready": `city ${p.buildMs.toFixed(0)} ms, ${Object.entries(view.readyMs).map(([k, v]) => `${k} ${v}`).join(", ")} ms`, network: s ? { roundTripMs: Math.round(s.stats.rttMs), corrections: s.stats.corrections, furthestMetres: +s.stats.maxCorrection.toFixed(2) } : "none" });
}
async function copyStutters() {
  const text = stutterReport();
  try { await navigator.clipboard.writeText(text); toast("Stutter report copied. Paste it to whoever is fixing the game.", "#8fe07a"); }
  catch { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" })); a.download = "bfb-stutters.txt"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("Stutter report saved as a file.", "#8fe07a"); }
}
function frame(now: number) {
  stutter.frame(now, whereNow); frameT = clockNow() / 1000;
  // (RB36) is this computer struggling? Only while playing, never in the menu, a pause, a benchmark or a hidden window
  if (playing() && !paused && !document.hidden && !(bench && !bench.done) && (!TEST || q.has("slow"))) { const say = slowWatch.frame(now - slowAt, settings.graphics); if (say) { toast(say, "#ffcf3a", "slow", 8); } } else slowWatch.reset(); slowAt = now;
  const benchStart=bench?performance.now():0
  if(bench){
    if(bench.done)return
    const t=bench.before(now,session?.status==='live'&&bots.every(b=>b.s.status==='live'))
    if(bench.done)return
    if(t!=null){
      runRoute??=route(host!,session!,bots)
      const state=runRoute(t)
      drive=state.input;yaw=state.yaw;pitch=state.pitch;spectate=state.camera;yawSet=true
    }
  }
  if (session?.wrongMap && roomCode) { location.replace(`?room=${roomCode}&square=${SQUARE ? 0 : 1}${TEST ? "&test=1&map=city" : ""}`); return; }
  updateSignals?.(session?.latest?.tick ?? 0);
  if (!paused && session && !tour && !spar && playing()) drawMap?.(now,session.me.x,session.me.z,yaw,session.slot,pin,goalAt,hotSpot(session),troubleSpot());
  if (session && chart.open) chart.update({ hot: hotSpot(session), also: troubleSpot(), pennyShut: pennyOut(), x: session.me.x, z: session.me.z, yaw, slot: session.slot, pin, goal: goalAt && goal ? { x: goalAt.x, z: goalAt.z, title: goal.title } : null });
  view.want = upNow(); layPage(); if (session && playing()) { pointPin(session); keptTag(session); }
  if (!MANUAL) requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  if (stopped()) return;
  if (menuScene && view.hurry && !view.warmed) return; // (RB30: PLAY is pressed and the loading card is up: the last picture of the city stays, and getting ready has the machine to itself)
  const t0 = performance.now(); let tDraw = t0;
  if (mode === "shot") { showcase(dt); jsMs += (performance.now() - t0 - jsMs) * 0.1; hud(now); return; }
  const s = session;
  let eye: Eye | null = null;
  players.length = 0; items.length = 0;
  const eyePos = { x: 0, y: 0, z: 0 };
  if (s && s.status === "live") {
    if (!yawSet && s.latest?.own) { yaw = s.latest.own.yaw; yawSet = true; }
    if ((edgeTurn || edgePitch) && freeLook && !paused && !ended && !spectate && !lockUi.open) {
      const turn = dt * 4 * settings.mouseSensitivity, limit = Math.PI / 2 - 0.05;
      yaw += edgeTurn * turn;
      pitch = Math.max(-limit, Math.min(limit, pitch - edgePitch * turn * (settings.invertY ? -1 : 1)));
    }
    acc = Math.min(acc + dt, 0.25);
    while (acc >= 1 / 60) {
      s.input(readInput());
      const ev = s.lastStep;
      if(bench&&movedIntoSlide!==!!s.me.slideT){movedIntoSlide=!!s.me.slideT;if(movedIntoSlide)bench.event('slide')}
      if (ev === "dive" || ev === "flop") feel.dive(ev === "flop");
      else if (ev === "bonk") { feel.bonk(); view.cue(s.slot, "bonk"); view.burst(s.me.x, s.me.y + 0.5, s.me.z, 9, 0xffe02e, 1.1); pop("BONK!", "#ffcf3a"); }
      feel.surface = tread(s.me); { const v = Math.hypot(s.me.vx, s.me.vz); brush(-1, s.me, v); if (wasFast > 3.6 && v < 1.6 && clockNow() - rattled > 1300 && wireNear(s.me.x, s.me.z)) { rattled = clockNow(); sfx.fence(); } wasFast = Math.max(v, wasFast - dt * 14); }
      feel.seated = s.inv.push === FORK_ID; // (RB23.0.1: no footsteps from the forklift's seat)
      feel.step(s.me);
      acc -= 1 / 60;
    }
    slide(-1, s.me, true, s.me.slideT > 0 && s.me.knockT <= 0 && s.me.stumbleT <= 0 && !feel.seated && !paused, s.me.grounded, Math.hypot(s.me.vx, s.me.vz), frameT, s.me.vx, s.me.vz);
    if (frameT > soonAt) { soonAt = frameT + 0.5; const c = slideCue(belly(s.me)); if (c) want(c); const h = s.inv.held ? stuffOf(s.itemKind(s.inv.held)) : null; if (h) want(DRAG[h].cue); if (s.inv.heat > 0) { want("cop_alert"); want("police_whistle"); } if (lastShop >= 0) { want("keeper_alert"); want("keeper_gasp"); } } // (what might be wanted next: sent for before it is)
    if (chargeAt && (chargeBy === "fist" ? !s.canPunch() || lockUi.open || !!ended : s.throwable(chargeBy === "key") < 0)) endCharge(false); // (it was knocked out of your hands mid wind-up)
    feel.voicePitch = 0.85 + Math.max(0, s.slot) * 0.12;
    for (const e of s.events.splice(0)) onEvent(e);
    const m = s.me, v = s.view();
    // (RB22.6) in the forklift's seat the WHEEL steers: it turns only so fast however you fling the mouse, and A and D turn it too
    const driving = s.inv.push === FORK_ID;
    if (driving && wheelYaw !== null) { const most = FORK.turn * dt; let d = yaw - wheelYaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; yaw = wheelYaw + Math.max(-most, Math.min(most, d)) + (drive ? 0 : readInput().mx * FORK.steer * dt); }
    wheelYaw = driving ? yaw : null;
    const speed = Math.hypot(m.vx, m.vz), knocked = m.knockT > PUNCH.rise; // (the last bit is getting up, for everybody watching too)
    // (the camera is blended between the last two 60 Hz steps, so it glides on a 144 Hz screen instead of stepping)
    const at = s.renderPos(acc * 60, dt, eyePos);
    const rawCharge = chargeNow();
    const charge = chargeBy === "fist" && rawCharge < 0.2 ? -1 : rawCharge;
    if (chargeBy === "fist" && charge >= 0 && chargeShown < 0) {
      $("charge").classList.add("fist");
      stopTone = chargeTone();
    }
    eye = { x: at.x, y: at.y, z: at.z, yaw, pitch, knocked, speed, cam: feel.frame(dt, m, readInput().mx, settings.pratfall), sprint: m.grounded && speed > PLAYER.walkSpeed + 0.4 && m.slideT <= 0, sliding: m.slideT > 0, charge, fist: chargeBy === "fist", air: !m.grounded && m.mantleT <= 0, vy: m.vy, steer: readInput().mx, winded: m.winded, push: s.inv.push > 0, near: nearWall(at.x, at.y, at.z), still: settings.stillHands };
    vitals();
    if (charge !== chargeShown) { chargeShown = charge; $("charge").style.display = charge >= 0 ? "block" : "none"; ($("charge").firstElementChild as HTMLElement).style.width = `${Math.max(0, charge) * 100}%`; $("charge").classList.toggle("full", charge >= 1); }
    for (const p of v.players) {
      if (p.me) {
        const flags = FLAG.connected | (m.grounded ? FLAG.grounded : 0) | (m.crouching ? FLAG.crouching : 0) | (m.slideT > 0 ? FLAG.sliding : 0) | (knocked ? FLAG.knocked : 0) | (m.mantleT > 0 ? FLAG.mantling : 0);
        players.push({ slot: p.slot, x: eye.x, y: eye.y, z: eye.z, yaw, pitch, speed, flags, held: p.held, me: true, connected: true, gear: session!.gears[p.slot] ?? 0 });
      } else if (p.flags & FLAG.connected) { if (session!.trolleys.get(FORK_ID)?.pusher !== p.slot) footfalls(p.slot, p, p.speed, p.flags, dt); // (not from the forklift's seat)
        players.push({ slot: p.slot, x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, speed: p.speed, flags: p.flags, held: p.held, me: false, connected: true, gear: session!.gears[p.slot] ?? 0 }); }
    }
    for (const it of v.items) {
      items.push({
        id: it.id, kind: it.kind, x: it.x, y: it.y, z: it.z, yaw: it.yaw, hidden: it.state === ItemState.Gone || it.state === ItemState.Pocket,
        inMyHands: ((it.mine && it.state === ItemState.Held) || (it.pending && it.state === ItemState.World && !autoPocket(it.kind))) && !hauled(it.kind),
      });
      // (RB38.1) too big to pick up: it is on the ground at its own size, beside whoever is hauling it. Yours goes where YOU are, this frame, by the host's own rule
      if (it.state === ItemState.Held && hauled(it.kind)) { const d = items[items.length - 1]; let who: { x: number; y: number; z: number } | undefined, sp = 0;
        if (it.mine && session && eye) { // (the host's own rule, in the host's own steps, from where the camera is)
          if (!haulMine || haulKind !== it.id) { haulMine = haulFrom(it, eye); haulKind = it.id; haulOff = 0; haulT = 0; }
          haulT = Math.min(0.1, haulT + dt); const n = Math.floor(haulT * 60), ex = eye.x, ey = eye.y, ez = eye.z, x0 = haulMine.px, z0 = haulMine.pz; for (let i = 1; i <= n; i++) haulStep(arena, haulMine, { x: x0 + (ex - x0) * i / n, y: ey, z: z0 + (ez - z0) * i / n, yaw: eye.yaw }, it.kind, 1 / 60, session.slot); haulT -= n / 60;
          haulOff = Math.hypot(it.x - haulMine.x, it.z - haulMine.z) > 1.3 + eye.speed * 0.3 || Math.abs(it.y - haulMine.y) > 0.8 ? haulOff + dt : 0; if (haulOff > 0.5) { haulMine = haulFrom(it, eye); haulOff = 0; } // (the two have gone different ways round something: the host is right)
          haulSeen.x += (haulMine.x - haulSeen.x) * (haulSeen.id === it.id ? Math.min(1, dt * 30) : 1); haulSeen.z += (haulMine.z - haulSeen.z) * (haulSeen.id === it.id ? Math.min(1, dt * 30) : 1); haulSeen.y += (haulMine.y - haulSeen.y) * (haulSeen.id === it.id ? Math.min(1, dt * 30) : 1); { const turn = Math.atan2(Math.sin(haulMine.yaw - haulSeen.yaw), Math.cos(haulMine.yaw - haulSeen.yaw)); haulSeen.yaw += turn * (haulSeen.id === it.id ? Math.min(1, dt * 30) : 1); } haulSeen.id = it.id;
          d.x = haulSeen.x; d.z = haulSeen.z; d.y = haulSeen.y; d.yaw = haulSeen.yaw; d.by = "me"; who = eye; sp = eye.speed; }
        else { const p = players.find((q) => q.slot === it.owner); if (p) { who = p; sp = p.speed; d.by = "them"; } }
        { const p = players.find((q) => q.slot === (it.mine ? session!.slot : it.owner)); if (p) p.pose = { ...p.pose, toward: aside(p.yaw, d.x - p.x, d.z - p.z) }; }
        { const t = frameT, was = hauledAt.get(it.id), moved = was ? Math.hypot(d.x - was[0], d.z - was[1]) : 0; if (was) { was[0] = d.x; was[1] = d.z; } else hauledAt.set(it.id, [d.x, d.z]); const near = it.mine || (d.x - session!.me.x) ** 2 + (d.z - session!.me.z) ** 2 < 27 * 27, st = near ? stuffOf(it.kind) : null; // (RB43.8: what it is made of, as far as it has really moved)
          if (st && ready(DRAG[st].cue)) { const p = drags.step(it.id, it.kind, it.owner, who ? sp : 0, moved, underfoot(d.x, d.z, d.y, session!.forts), t), on = dragging.get(it.id); if (p === "stop") { on?.stop(0.09); dragging.delete(it.id); } else if (p) { const k = take(p.cue); let h: Held | null = null; if (k) { const go = () => { h = held(k, { db: p.db, soft: p.soft }); }; if (it.mine) go(); else hear(d, go, "normal"); } if (h) { dragging.set(it.id, h); drags.lasts(it.id, (h as Held).left()); } } else if (on) { if (on.done()) dragging.delete(it.id); else { const [g, side] = it.mine ? [1, 0] : earOn(d); on.set(1, g, side); } } } }
        { const c = moods.step(it.id, it.kind, !!who && sp > 0.5, frameT); if (c) hear(d, () => speakUp(c, c.soft ?? 0.6)); }
        if (who && sp > 0.4) { const w = haulSound.get(it.id) ?? { d: 0, n: 0, next: 0 }; haulSound.set(it.id, w); const wheels = onWheels(it.kind), floor = underfoot(d.x, d.z, d.y, session!.forts), stuff = stuffOf(it.kind), big = !!stuff && ready(DRAG[stuff].cue); if (wheels && clockNow() > w.next) { w.next = clockNow() + 3200 + Math.random() * 3600; const at = d; hear(at, () => sfx.cart()); } w.d += sp * dt; if (w.d > (wheels ? 0.5 : 0.95)) { w.d = 0; w.n++; const at = d; hear(at, () => { if (wheels) sfx.scrape("paving", 2); else if (!big) sfx.scrape(floor === "leaves" ? "grass" : floor, 3.5);  const L = LOOT[it.kind], made = (Object.entries(L.salvage) as [string, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ""; if (characterOf(it.kind)?.says !== "duck") sfx.dragged(L.id, big ? "" : made, wheels, w.n); }); }
          // (it judders as it goes: a drag lurches, wheels rattle)
          if (!settings.stillHands) { const f = wheels ? 26 : 11, k = Math.min(1, sp / 3); d.tilt = Math.sin(now * 0.001 * f + it.id) * (wheels ? 0.012 : WOBBLY.has(LOOT[it.kind].id) ? 0.085 : 0.035) * k; d.y += Math.abs(Math.sin(now * 0.001 * f)) * (wheels ? 0.008 : 0.03) * k; } } }
    }
  } else {
    menuExtras.length = 0;
    const reel = premiere.replay ? premiere.reel(dt, clockNow(), players, items, menuExtras) : null; if (reel) view.lookFrom(...reel); // (RB43.4: HOW TO PLAY, shown by Buck)
    else if (menuScene) menuScene.frame(dt, players, items, menuExtras); // (A3) the title: the living city
    else if (MAP === "city") { const a = now * 0.00004; view.lookFrom(Math.sin(a) * 78, 30 + Math.sin(a * 1.7) * 6, Math.cos(a) * 78, 0, 2, 0, 58); } // waiting to join: a slow circle over the roundabout
    else { const a = now * 0.00005; view.lookFrom(-22 + Math.sin(a) * 16, 3.4 + Math.sin(a * 2.3) * 0.5, -21.5 + Math.cos(a * 1.7) * 1.5, 14 + Math.sin(a) * 10, 2.6, -27, 62); }
  }
  for (const c of crowd) { c.a += c.w * dt; c.x = Math.cos(c.a) * c.r; c.z = Math.sin(c.a) * c.r; c.yaw = Math.atan2(-Math.sin(c.a) * c.w, Math.cos(c.a) * c.w); c.speed = Math.abs(c.w) * c.r; }
  if (party && session) partyFrame();
  { const cam = partyCam ?? (session?.over && !party && resultsOn ? endCam() : null); if (cam && eye) { view.lookFrom(cam[0], cam[1], cam[2], cam[3], cam[4], cam[5], cam[6] ?? 55); eye = null; } }
  if (SHOWS && mode === "solo" && host && holding() && !CLOCK.pre && s?.status === "live" && view.warmed && $("loading").classList.contains("hidden")) host.begin(); // (RB43.4: on your own, pressing PLAY was START. But not behind the loading card)
  if (SHOWS && s?.status === "live" && (holding() || CLOCK.pre)) { premiere.warm(); dj.prepare(s.pre.id); } // (RB43.5: his recordings are here before anybody presses START)
  if (s && s.latest && s.status === "live") { const cam = premiere.step(dt, s, s.latest.tick, clockNow(), eye, (2 * Math.atan(Math.tan((settings.fov * Math.PI) / 360) / view.camera.aspect) * 180) / Math.PI, players, items, preExtras, SHOWS && mode !== "solo" && holding() && !CLOCK.pre && !s.over); if (cam && eye && !spectate) { view.lookFrom(...cam); eye = null; } } else if (premiere.part && !premiere.replay) premiere.reset(); if (view.tnn) view.tnn.show = premiere.picture;
  if (airCam && eye) { view.lookFrom(airCam[0], airCam[1], airCam[2], airCam[3], airCam[4], airCam[5], airCam[6]); eye = null; }
  if (spectate && eye) { view.lookFrom(spectate[0], spectate[1], spectate[2], spectate[3], spectate[4], spectate[5], spectate[6] ?? 55); eye = null; }
  const extras = crowd.length ? [...staff, ...crowd, ...staffExtra] : [...staff, ...staffExtra]; if (preExtras.length) { extras.push(...preExtras); preExtras.length = 0; }
  square(dt, extras);
  if (menuScene) for (const e of menuExtras) extras.push(e);
  beamList.length = 0;
  copGags.step(dt, items);
  // (RB39.5) a policeman's radio, now and then, when he is near enough to hear it: so you know there is one round the corner
  if (session && now > radioAt) { radioAt = now + 7000 + Math.random() * 9000; let best = 26, at: { x: number; z: number } | null = null; for (const c of session.cops.values()) if (c.mode !== 8 && c.mode !== 5) { const d = Math.hypot(c.x - session.me.x, c.z - session.me.z); if (d < best) { best = d; at = c; } } if (at) hear(at, () => sfx.chatter(), "ambient"); }
  slides.sweep(frameT); for (const id of drags.gone(frameT)) { dragging.get(id)?.stop(0.09); dragging.delete(id); hauledAt.delete(id); haulSound.delete(id); } // (let go, banked, sold, taken, gone: so is its noise)
  // (RB43.8) the nearest one who has been running a good while is out of breath, now and then
  if (session && frameT > puffed) { puffed = frameT + 0.25; const who = says.running([...session.cops].filter(([, c]) => c.mode === 2).map(([id, c]) => ({ who: "c" + id, d: Math.hypot(c.x - session!.me.x, c.z - session!.me.z) })), frameT); if (who) copSays(Number(who.slice(1)), "cop_run", null, -14); }
  // the police: where the host last said, gliding; how fast they move sets their walk
  if (session) for (const [id, cv] of session.cops) {
    if (cv.mode === 8) continue; // (riding in a police car)
    const bare = copGags.bare(id, cv.mode === 5), ck = id + (cv.riot ? 100 : bare ? 200 : 0);
    const d = (cops[ck] ??= { slot: 0, x: cv.x, y: 0, z: cv.z, yaw: cv.yaw, pitch: 0, speed: 0, flags: G0, held: 0, me: false, connected: true, outfit: cv.riot ? "riot" : (bare ? BARE : BEAT)[id % 4], key: 2000 + ck });
    const dur = cv.dur ?? 50, f = Math.max(0, Math.min(1, (now - cv.at) / dur));
    d.x = cv.px + (cv.x - cv.px) * f; d.z = cv.pz + (cv.z - cv.pz) * f; d.yaw = cv.yaw;
    d.speed = now - cv.at > dur + 150 ? 0 : cv.mode === 2 ? COPS.run : cv.mode === 0 ? COPS.walk : cv.mode === 3 || cv.mode === 5 || cv.mode === 7 ? 0 : COPS.jog;
    d.flags = cv.mode === 5 ? G0 | FLAG.knocked : G0;
    if (cv.mode === 2) footfalls(2000 + ck, d, d.speed, d.flags, dt, "threat"); // (A7) a cop running you down: you hear his boots
    d.pose = { mood: (cv.mode >= 1 && cv.mode <= 4) || cv.mode === 7 ? "angry" : copGags.confused(id, now) ? "dizzy" : "calm" };
    d.held = copGags.snack(id, cv.mode === 0 && !cv.riot && d.speed === 0, d.x, d.z, d.yaw, now, items) ? 1 : 0;
    if (cv.mode === 7 && (cv.target ?? -1) >= 0) { const tp = players.find((p) => p.slot === cv.target); if (tp) beamList.push([d.x, 1.05, d.z, tp.x, tp.y + 0.9, tp.z]); } // his taser's aim
    const cam = view.camera.position;
    if (Math.hypot(d.x - cam.x, d.z + cam.z) < 95) extras.push(d); // (a bean is the costly thing in a frame: only the ones near enough to see)
  }
  // (RB39) TICKED OFF and FLASH IN THE PAN make noises of their own while somebody is near enough to hear: several clocks, a little apart; a shutter upstairs. Your own machine's business: nothing is sent
  if (session && now > shopNoiseAt) { shopNoiseAt = now + 9000 + Math.random() * 16000; for (const id of ["tock", "flash"]) { const p = PLACED.find((q) => q.plan.id === id); if (!p) continue; const [x, z] = toWorld(p, p.plan.W / 2, p.plan.D / 2); if (Math.hypot(x - session.me.x, z - session.me.z) > 16) continue; hear({ x, z }, () => { if (id === "flash") sfx.cameraFlash(); else { sfx.chime(1 + Math.floor(Math.random() * 3)); setTimeout(() => sfx.chime(1), 370); } }, "ambient" as never); } }
  // shop staff: at their posts unless the host says one is on the move (drawn a twentieth of a second behind, gliding)
  if (session) for (let i = 0; i < staff.length; i++) {
    const d = staff[i], k = KEEPERS[i], sv = session.staff.get(i);
    if (!sv && k.role === "driver") { // (RB22.6) KEV: in the forklift's seat while it works; standing where it stopped when it's been taken
      const fk = session.fork, f = fk.mode === 0 ? forkliftWorld((session.latest?.tick ?? 0) - fk.lag) : null;
      if (f) { d.x = f.x; d.z = f.z; d.yaw = f.yaw; d.y = FORK.seatY; d.flags = G0 | FLAG.crouching; d.pose = undefined; }
      else { d.x = fk.x; d.z = fk.z; d.yaw = fk.yaw; d.y = 0; d.flags = G0; d.pose = { mood: "angry" }; }
      d.speed = 0; continue;
    }
    if (!sv) { d.x = k.x; d.z = k.z; d.y = k.y ?? 0; d.yaw = k.yaw; d.speed = 0; d.flags = G0; d.pose = k.shop === "police" || k.role === "aloft" ? undefined : keeperPose(i, d, -1); continue; }
    const f = Math.min(1, (now - sv.at) / 50), saw = k.role === "manager";
    d.x = sv.px + (sv.x - sv.px) * f; d.z = sv.pz + (sv.z - sv.pz) * f; d.yaw = sv.yaw;
    d.speed = sv.mode === 1 ? Math.min(STAFF.sawSpeed, Math.hypot(sv.x - sv.px, sv.z - sv.pz) * 20) : sv.mode === 2 ? STAFF.walk : 0;
    // (RB22.5) under the counter: crouched, and sunk so only the top of her hair shows over it
    d.flags = sv.mode === 3 ? G0 | FLAG.knocked : sv.mode === 4 ? G0 | FLAG.crouching : G0;
    d.y = sv.mode === 4 ? -0.42 : k.y ?? 0;
    d.held = saw && sv.mode === 1 ? 1 : 0; // (arms up: the saw held out in front of him as he comes)
    d.pose = sv.mode === 5 ? GLOATING : ((sv.mode === 1 && !saw) || sv.mode === 2 ? keeperPose(i, d, sv.mode) : undefined) ?? { mood: sv.mode === 1 ? "angry" : sv.mode === 4 ? "scared" : "calm" };
  }
  if (session && MAP === "city") {
    view.updateProps(session.smashed, b => {
      const wood = b.mat === "woodDark";
      if (gainAt(b) <= .01) return;
      view.burst(b.x,.55,b.z,16,b.mat==="metal"?0xe5ae52:wood?0xdb8743:0x86ce3d,1.65);
      hear(b,()=>sfx.breakProp(wood));
    });
  }
  if (session && MAP === "city" && SQUARE) { // (RB37) the gates: open to their owner as they come up to them, to whoever has picked the lock, to anybody on their way out, and to the police
    const s = session, wide = YARD.forts.map((_, n) => { const g = gateAt(n), near = (x: number, z: number, r: number) => (x - g.x) ** 2 + (z - g.z) ** 2 < r * r; if (!s.locksOn) return true;
      if (s.passes.some((p) => p.fort === n && (s.latest?.tick ?? 0) < p.until)) return true; if (n === s.slot ? near(s.me.x, s.me.z, 4.6) : overLine(n, s.me.x, s.me.z) && near(s.me.x, s.me.z, 3.4)) return true;
      for (const p of players) if (!p.me && (p.slot === n ? near(p.x, p.z, 4.6) : overLine(n, p.x, p.z) && near(p.x, p.z, 3.4))) return true; for (const c of s.cops.values()) if (c.mode !== 0 && near(c.x, c.z, 3.5)) return true; return false; });
    for (const n of view.setGates(wide, dt)) hear(gateAt(n), () => sfx.hinge(), "ambient");
    YARD.forts.forEach((f, n) => { const w = s.roster.find((r) => r.slot === n), fr = FORT_AT[n], [x, z] = fr.at(0, 7.74), [x2, z2] = fr.at(0, 7.46), t = w ? `${named(n)}'S FORT`.toUpperCase() : "VACANT LOT"; view.board(`plate${n}`, x, 3.18, z, fr.yaw, 3.5, 0.62, t, [], { board: PLAYER_COLORS[n % 4], ink: n === 3 ? "#231a26" : "#fff3d6" }); view.board(`plateb${n}`, x2, 3.18, z2, fr.yaw + Math.PI, 3.5, 0.62, t, [], { board: PLAYER_COLORS[n % 4], ink: n === 3 ? "#231a26" : "#fff3d6" }); });
  }
  if (session && MAP === "city") { // (RB23.1) the forts: each at its level, its UPGRADES board, and the dust of one being built
    const now = clockNow();
    YARD.forts.forEach((f, slot) => {
      const lv = session!.forts[slot] ?? 1, b = FORT_AT[slot].board;
      view.setFort(slot, lv, session!.snares[slot] ?? 0);
      view.board(`fort${slot}`, b.x, 1.5, b.z, b.yaw, 1.5, 0.94, `FORT LEVEL ${lv}`, lv < FORT_MAX ? (SQUARE ? (slot === session!.slot ? ["NEXT: " + FORT_NAMES[lv + 1], `$${FORT.cost[lv]}`, "SEE DODGY DAVE"] : ["HOME OF", named(slot), "KEEP OUT"]) : ["NEXT:", FORT_NAMES[lv + 1], `$${FORT.cost[lv]}`]) : ["THE TOP.", "NOTHING GRANDER"]);
    });
    for (let i = builds.length - 1; i >= 0; i--) {
      const j = builds[i], f = YARD.forts[j.slot];
      if (now > j.until || !f) { builds.splice(i, 1); continue; }
      if (now > j.next) { j.next = now + 45; view.burst(f.x + (Math.random() - 0.5) * 9, 0.3 + Math.random() * 3.6, f.z + (Math.random() - 0.5) * 9, 11, [0xd9b27a, 0xffffff, 0x8a6238, 0xffcf3a][(Math.random() * 4) | 0], 2.4); }
      if (now > j.knock) { j.knock = now + 190 + Math.random() * 90; hear(f, () => sfx.hammer()); }
      // cardboard boxes thrown up out of the works, a dozen at a time
      const t = 1 - (j.until - now) / (FORT.build * 1000);
      for (let k = 0; k < 12; k++) { const a = k * 2.4 + j.slot, u = (t * 1.6 + k * 0.137) % 1, r = 1.5 + (k % 4) * 1.3 + u * 1.5; flying.push({ x: f.x + Math.cos(a) * r, y: 0.3 + Math.sin(Math.PI * u) * (2.6 + (k % 3) * 1.1), z: f.z + Math.sin(a) * r, yaw: a + u * 9, roll: u * 7 + k }); }
    }
    // (RB23.2) THE STASH ON DISPLAY: every banked thing as itself on its owner's shelves and floor, the overflow as crates
    YARD.forts.forEach((f, slot) => {
      const lv = session!.forts[slot] ?? 1, key = `${lv}:${session!.stashRev}`;
      let sh = shelves[slot];
      if (!sh || sh.key !== key) sh = shelves[slot] = { key, lay: stashLayout(lv, slot, f, session!.stash[slot] ?? []) };
      if (building(slot)) return; // (under the flying boxes while it is rebuilt)
      sh.lay.shown.forEach((d, i) => items.push({ id: -(slot * 1000 + i + 1), kind: d.kind, x: d.at.x, y: d.at.y, z: d.at.z, yaw: d.at.yaw, hidden: false, inMyHands: false }));
      for (const c of sh.lay.crates) flying.push(c);
    });
    if (flying.length || cratesUp) { view.drawCrates(flying); cratesUp = flying.length > 0; flying.length = 0; }
    if(tour && host && session && host.sim.players.has(session.slot) && mode==="solo" && !document.getElementById("fort-tour")) {
      const slot=session.slot, frame=FORT_AT[slot];
      const panel=document.createElement("div");
      panel.id="fort-tour";
      const labs = [
        ["Open plot", "Everybody starts here"],
        ["Open plot", "Opens the way to WEALTH"],
        ["Walk in", "Penny pays 5% more"],
        ["Walk in", "Penny pays 10% more"],
        ["Walk in", "Penny pays 15% more. You can win"],
        ["Walk in", "Penny pays 20% more, 25% extra on EPIC and LEGENDARY"]
      ];
      panel.innerHTML='<header><a href="?map=city">Menu</a><button id="sun">Night</button><button id="angle">Side view</button></header><section><small></small><strong></strong><nav>'+labs.map((_,i)=>'<button aria-label="Level '+(i+1)+'">'+(i+1)+'</button>').join('')+'<button>Explore</button></nav></section>';
      document.body.appendChild(panel);
      const buttons=panel.querySelectorAll<HTMLButtonElement>("nav button");
      let level=1, side=false;
      function overview(){
        const d=[0,7.6,9,14.5,18,22,27][level];
        const [cx,cz]=frame.at((side?.76:level===1?.18:level===3?-.52:-.29)*d,side?d*.77:d);
        const [tx,tz]=frame.at(0,.4);
        const h=[0,1.05,1.24,2.48,2.65,4.12,5.8][level];
        spectate=[cx,d*.48,cz,tx,h,tz,Math.max(level>=5?54:49,Math.min(100,72/view.camera.aspect))];
        if(locked()) document.exitPointerLock();
        document.body.classList.add("overview");
      }
      function show(n:number){
        const sim=host?.sim, player=sim?.players.get(slot);
        if(!player || !sim || mode!=="solo")return;
        level=n;
        const [x,z]=frame.at(0,6.8);
        Object.assign(player.move,{x,z,y:0,vx:0,vy:0,vz:0});
        yaw=frame.yaw+Math.PI; pitch=.08; yawSet=true;
        if(sim.fortLv[slot]!==n) sim.setFort(slot,n);
        overview();
        panel.querySelector("small")!.textContent="LEVEL "+n+"  /  "+(n>1?money(FORT.cost[n-1])+"  /  ":"")+labs[n-1][1];
        panel.querySelector("strong")!.textContent=FORT_NAMES[n];
        buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===n-1)));
        buttons[6].textContent=n<3?"Explore":"Walk in";
      }
      function toggle(){
        if (!spectate) return show(level);
        spectate=null;
        document.body.classList.remove("overview");
        grabMouse();
      }
      buttons.forEach((b,i)=>b.onclick=()=>{b.blur();i===6?toggle():show(i+1)});
      $("sun").onclick=()=>{view.setNight(!view.night);$("sun").textContent=view.night?"Day":"Night"};
      $("sun").textContent=view.night?"Day":"Night";
      $("angle").onclick=()=>{side=!side;overview();$("angle").textContent=side?"Front view":"Side view"};
      window.addEventListener("resize",()=>{if(spectate)overview()});
      window.addEventListener("keydown",e=>{
        if(mode!=="solo"||paused||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
        if (/^[1-6]$/.test(e.key))show(Number(e.key));
        else if (e.code==="KeyV")toggle();
        else if (!spectate) return;
        else if (["Tab","Enter","Space"].includes(e.code)){e.stopImmediatePropagation();return;}
        else if(e.code==="Escape"){location.search="?map=city";return}
        e.preventDefault();e.stopImmediatePropagation();
      },true);
      show(1);
    }
    if (fortWant && host && host.sim.players.size && !roomCode) { // (a developer's look at the forts: never in a room with friends)
      const w = fortWant; fortWant = 0; YARD.forts.forEach((_f, slot) => host!.sim.setFort(slot, w === 9 ? [2, 4, 5, 6][slot] : w)); }
  }
  if (session && wantedAt) { // the MOST WANTED board in the police station's reception
    const rows = session.roster.map((r) => ({ name: r.name, n: session!.wanted[r.slot] ?? 0 })).filter((r) => r.n > 0).sort((a, b) => b.n - a.n);
    view.board("wanted", wantedAt.x, 1.75, wantedAt.z, wantedAt.yaw, 2.9, 1.26, "MOST WANTED", rows.length ? rows.map((r) => `${r.name.toUpperCase().slice(0, 12)} ${"★".repeat(r.n)}`) : ["NOBODY.", "(SUSPICIOUS.)"]);
  }
  if (lockUi.open && lockUi.gate) { if (session!.over || session!.me.knockT > 0) closeLock(); else lockUi.update(dt, 0, ((session?.latest?.tick ?? lockTick) - lockTick) / 60); } else if (lockUi.open) { if (jailLeft() <= 0) closeLock(); else lockUi.update(dt, jailLeft(), ((session?.latest?.tick ?? lockTick) - lockTick) / 60); }
  if (session) { const left = session.inv.jail > 0 ? Math.max(0, Math.ceil(session.inv.jail - ((session.latest?.tick ?? 0) - session.inv.jailAt) / 60)) : 0, je = $("jailed"), jt = left ? `IN THE CELL · 0:${String(left).padStart(2, "0")}` : ""; if (je.textContent !== jt) { je.textContent = jt; je.classList.toggle("hidden", !left); } }
  if (session) { const h = session.inv.heat, n = starsOf(h), he = $("heat"), ht = h ? "WANTED " + "★".repeat(n) + "☆".repeat(3 - n) : ""; if (he.textContent !== ht) { he.textContent = ht; he.classList.toggle("hidden", !h); } }
  // the traffic: where each car is comes from the match's clock (smoothed between the host's updates)
  if (MAP === "city" && session?.latest) {
    if (session.latest.tick !== carClock.tick) { carClock.tick = session.latest.tick; carClock.at = now; }
    const t = carClock.tick + Math.min(8, (now - carClock.at) * 0.06);
    { const tr = session.traffic, to = session.latest.tick; // (ease each car on, tick by tick, as the host does)
      if (to - tr.tick > 120 || to < tr.tick) tr.tick = to;
      while (tr.tick < to) tr.step(tr.tick + 1);
      for (let i = 0; i < CAR_COUNT; i++) { tr.at(i, t, carList[i]); carList[i].brake = tr.go[i] !== 1; } }
    view.drawCars(carList);
    forkPose.on = false; if (session.fork.mode === 0) { const f = forkliftWorld(t - session.fork.lag); if (f) { forkPose.x = f.x; forkPose.z = f.z; forkPose.yaw = f.yaw; forkPose.y = 0; forkPose.on = true; } } // (RB18: RIVET HARDWARE's yard; RB22.6: drawn below, once the trolleys are placed)
    { const s = session; hoistList.length = 0; // (RB19: the mechanic's)
      s.hoistAt.forEach((h, k) => {
        let y = hoistY(s.hoists[k], t);
        if (y <= 0) { // on the floor with no wheels left on it: it sits on its discs
          let on = 0;
          for (const it of s.items) if (it.kind === WHEEL_KIND && it.state === ItemState.World && it.y < 0.1 && Math.abs(Math.hypot(it.x - h.x, it.z - h.z) - WHEEL_OUT) < 0.08) on++;
          if (!on) y = -HOIST.sag;
        }
        hoistList.push({ x: h.x, y, z: h.z, yaw: h.yaw, colour: h.colour });
      });
      view.drawHoists(hoistList);
      for (let i = landings.length - 1; i >= 0; i--) if (s.latest!.tick >= landings[i].at) { const h = s.hoistAt[landings[i].n], g = gainAt({ x: h.x, y: 0, z: h.z }); hear(h, () => { sfx.impact("metal", 14); sfx.knockdown(); }); if (g > 0.2) view.burst(h.x, 0.4, h.z); landings.splice(i, 1); } }
  }
  // the police cars: on its beat a car's place comes from the clock; off it, from the host (gliding)
  if (session && session.pcars.size) {
    pcarList.length = 0;
    const t = carClock.tick + Math.min(8, (now - carClock.at) * 0.06);
    sirenCars.length = 0;
    for (const c of session.pcars.values()) {
      const d = (pcarDraw[c.id] ??= { x: c.x, z: c.z, yaw: c.yaw, lights: false });
      if (c.mode === 0) { const a = beatAt(c.id, c.off + (t / 60) * CARS.speed - ((CARS.speed - c.v) * Math.max(0, Math.min(60, t - c.tick))) / 60, pcarAt), sx = Math.cos(a.yaw) * c.side, sz = -Math.sin(a.yaw) * c.side;
        // (RB43: held up, it is falling behind its clock all the time, not just when the host next says so: between one word and the next it was drawn rolling forward at full speed and then put back, twenty times a second. That was the stutter behind a stopped car)
        d.x = a.x + sx; d.z = a.z + sz; let dy = c.yaw - d.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; d.yaw = c.v < CARS.speed - 0.05 || c.side ? d.yaw + dy * Math.min(1, dt * 12) : a.yaw; }
      else { const f = Math.max(0, Math.min(1, (now - c.at) / 50)); d.x = c.px + (c.x - c.px) * f; d.z = c.pz + (c.z - c.pz) * f; let dy = c.yaw - d.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; d.yaw += dy * Math.min(1, dt * 14); }
      d.lights = c.mode === 1 || c.mode === 2;
      if (c.mode === 1) sirenCars.push(d); if (c.mode !== pcarWas[c.id]) { if (pcarWas[c.id] === 4) hear(d, () => sfx.ignition(), "threat"); pcarWas[c.id] = c.mode; } // (RB43: it has to start first)
      pcarList.push(d);
    }
    view.drawPolice(pcarList, now);
  }
  view.drawBeams(beamList, now);
  // the day and night clock (the city; a link with ?night= pins it for pictures and tests)
  const dim = inTheDark();
  if (RIVET_AT >= 0 && session?.latest && session.status === "live") { // (RB22.2) the hardware store's PA, for whoever is inside it
    const n = Math.floor(session.latest.tick / (PA.every * 60));
    if (n !== paSaid) { const first = paSaid < 0; paSaid = n; const [u, v] = toPlan(PLACED[RIVET_AT], session.me.x, session.me.z); if (!first && inShop(PLACED[RIVET_AT].plan, u, v)) { sfx.riff("pa", 0.8); toast(`PA: "${PA.lines[n % PA.lines.length]}"`, "#e8792a"); } }
  }
  view.lightsOff = dim;
  if (skyLab && playing()) { if (!paused) skyLab.step(dt); HOUR = skyLab.hour; }
  if (HOUR !== null) view.setHour(HOUR); else if (CYCLE && session?.latest && !dim) view.setHour(hourOf(timeOfDay(session.latest.tick)), dt);
  troubleFrame(now, dt);
  if (!CYCLE && dim !== dimWas) { if (dim) dimBase = view.night; view.setNight(dim || dimBase); }
  dimWas = dim;
  if ((CYCLE || CLOCK.rounds > 0) && session?.latest) {
    const tod = timeOfDay(session.latest.tick);
    if (CYCLE && (tod.night || dim) !== view.night) { if (view.sunlit) view.night = tod.night || dim; else view.setNight(tod.night || dim); }
    if (CLOCK.rounds > 0) { matchHud(tod); airFrame(session, tod); }
    else if (tod.night !== nightShown) {
      const first = nightShown === null; nightShown = tod.night;
      if (clockShown && !first) { pop(tod.night ? "NIGHT FALLS" : "MORNING!", tod.night ? "#9fb4ff" : "#ffcf3a"); toast(tod.night ? `Night ${tod.day}: a minute and a half of dark.` : `Day ${tod.day}: three minutes of daylight.`, tod.night ? "#9fb4ff" : "#ffcf3a"); }
    }
    const el = $("clock"), text = clockText(tod);
    if (el.textContent !== text) { el.textContent = text; el.classList.toggle("night", tod.night); el.classList.remove("hidden"); }
    clockShown = true;
  }
  soundscape(clockNow()); if (DEV) devView(); if (MAP === "city" && session?.latest) { const c = view.camera.position; ambient(walkers, session.latest.tick, c.x, -c.z, extras, G0); if (premiere.part === 1) for (let i = extras.length - 1; i >= 0; i--) { const e = extras[i], k = e.key ?? 0; if (k >= 1000 && k < 3000 && (Math.hypot(e.x - c.x, e.z + c.z) < 7 || players.some((p) => Math.hypot(e.x - p.x, e.z - p.z) < 2.2))) extras.splice(i, 1); } /* (RB43.5: nobody walks in front of the camera, or through the cast) */ if (now > stareAt) { stareAt = now + 1400; for (const p of players) { const it = p.held ? items.find((q) => q.id === p.held) : undefined; if (it && LOOT[it.kind].carry === "drag") fuss(p.x, p.z, session.latest.tick, false, 9, 1); } if (sirenCars.length) for (const q of sirenCars) fuss(q.x, q.z, session.latest.tick, false, 12, 2); } /* (RB41: people look at somebody hauling a wardrobe down the street; and at a siren) */ cityAudio(session,now,extras); }
  // the shopping trolleys: yours rides on your own predicted steps, anyone else's on where they're drawn; a parked one glides to where the host said
  if (session && session.trolleys.size) {
    cartList.length = 0;
    for (const t of session.trolleys.values()) {
      if (t.state === 0) continue;
      const d = (cartDraw[t.id] ??= { x: t.x, y: 0, z: t.z, yaw: t.yaw, tipped: false });
      const pu = t.pusher >= 0 ? players.find((p) => p.slot === t.pusher) : undefined;
      const fk = t.id === FORK_ID;
      if (pu && t.state === 1 && fk) { // (RB22.6) the forklift is where whoever drives it is, and they sit in it
        d.x = pu.x; d.z = pu.z; d.yaw = pu.yaw; d.y = pu.y;
        if (!pu.me) pu.y += FORK.seatY; // (your own eye stays where it is: under the roof, behind the mast)
        pu.flags |= FLAG.crouching; pu.speed = 0;
      }
      else if (pu && t.state === 1) { const o = trolleySpot(arena, pu.x, pu.y, pu.z, pu.yaw, d); d.x = o.x; d.z = o.z; d.yaw = pu.yaw; d.y = pu.y; }
      else { const f = Math.max(0, Math.min(1, (now - t.at) / 50)); d.x = t.px + (t.x - t.px) * f; d.z = t.pz + (t.z - t.pz) * f; d.yaw = t.yaw; d.y = t.y; }
      d.tipped = t.state === 2; d.chest = t.id === CHEST_ID;
      if (fk) { forkPose.x = d.x; forkPose.y = d.y; forkPose.z = d.z; forkPose.yaw = d.yaw; forkPose.on = true; } else
      cartList.push(d);
      if (t.load.length && t.state === 1) { // what's in it rides in the basket, wherever that is drawn
        const sx = Math.sin(d.yaw), sz = Math.cos(d.yaw);
        let h = 0;
        for (const id of t.load) { const it = items.find((i) => i.id === id); if (!it) continue; const st = fk ? FORK.seats[isBig(it.kind) ? 0 : Math.min(4, ++h)] : TROLLEY.seats[isBig(it.kind) ? 0 : Math.min(3, ++h)]; it.x = d.x + sx * st[2] + sz * st[0]; it.z = d.z + sz * st[2] - sx * st[0]; it.y = d.y + st[1] + (d.chest ? CHEST_LIFT : 0); it.yaw = d.yaw; }
      }
    }
    view.drawTrolleys(cartList);
  }
  if (session) view.drawFinds(dt, clockNow() / 1000, session.finds, `${session.findRev}`, canReachEye);
  if (MAP === "city") { bearNow(extras); umbrellas(extras); ducks(items, now); oddities(now, players, extras); }
  if (session) view.drawForklift(forkPose.on ? forkPose : null);
  // (RB22.7) the forklift is heard: a chug while it moves, quicker the faster it goes, and a beep when it backs up.
  // Worked out from where it is drawn, so everybody near hears the same thing and nothing is sent.
  if (session && forkPose.on && dt > 0) {
    const vx = (forkPose.x - forkSnd.x) / dt, vz = (forkPose.z - forkSnd.z) / dt, v = Math.hypot(vx, vz);
    forkSnd.x = forkPose.x; forkSnd.z = forkPose.z;
    forkSnd.v += (Math.min(v, 12) - forkSnd.v) * Math.min(1, dt * 8); // (smoothed: positions arrive in steps)
    const g = forkSnd.v > 0.6 ? gainAt({ x: forkPose.x, y: 0, z: forkPose.z }) : 0;
    if (forkSnd.v > 3.2 && now > forkEek) { forkEek = now + 500; fuss(forkPose.x + vx * 0.5, forkPose.z + vz * 0.5, session.latest?.tick ?? 0, true, 4.5, 2); } // (RB41: people jump out of a forklift's way)
    if (g > 0.05) {
      if ((forkSnd.chug -= dt) <= 0) { forkSnd.chug = 0.1; const m = session.me; forkMotor.set(g, sideOf(forkPose.x - m.x, forkPose.z - m.z, yaw), 0.9 + forkSnd.v * 0.06, 6000); } /* (Blake's pick, one engine that speeds up with it) */
      const back = vx * Math.sin(forkPose.yaw) + vz * Math.cos(forkPose.yaw) < -0.5;
      if (back && (forkSnd.beep -= dt) <= 0) { forkSnd.beep = 0.55; hear(forkPose, () => sfx.beep(), "threat"); }
      if (!back) forkSnd.beep = 0;
    }
  }
  if (forceMood) for (const d of extras) d.pose = { ...d.pose, mood: forceMood as "calm" };
  checkClearance(eye);
  if (session?.status === "live") { pointTheWay(session); drawStars(); }
  bench?.beginDraw(); tDraw = performance.now();
  if(operating()&&eye&&session){
    const panel=session.spotAt.find(s=>s.what==="claw");
    if(panel){eye.x=panel.x;eye.z=panel.z-3.96;eye.y=panel.y+2.4;eye.pitch=pitch;eye.yaw=yaw}
  }
  view.claw?.frame(session?.latest?.tick??0,view.camera,crane,session?.slot??-1,view.shopSeen("bearly"));
  view.frame(dt, eye, players, items, settings.pratfall, extras);
  bench?.after(benchStart)
  const tDone = performance.now();
  jsMs += (tDone - t0 - jsMs) * 0.1;
  hud(now);
  { const g = stutter.bag, info = view.renderer.info, n = info.programs?.length ?? 0, sh = view.sun.cost.cityTimes; g.game = tDraw - t0; g.draw = tDone - tDraw; g.stream = view.stream.frameMs; g.ui = performance.now() - tDone;
    g.shaders = Math.max(0, n - made.shaders); g.meshes = Math.max(0, info.memory.geometries - made.meshes); g.pictures = Math.max(0, info.memory.textures - made.pictures); g.shadow = sh - made.shadow;
    made.shaders = n; made.meshes = info.memory.geometries; made.pictures = info.memory.textures; made.shadow = sh; }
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
function begin(m: typeof mode) {
  mode = m; stutter.reset();
  show("title", false); show("loading", false);
  stopMusic();
  // (A3) the menu's scene is put away: its actors, its props, its sky and its sounds
  if (menuScene) { menuScene.leave(); menuScene.stop(); menuScene = null; menuCity(false); view.setNight(CYCLE ? false : settings.night); }
  show("hud", m !== "shot");
  if (skyLab) { skyLab.show(true); view.sun.rush = true; }
  if(testing){show("hud",false);return}
  if (m === "shot" || TEST || tour) return;
  sfx.join();
  grabMouse();
}
function closeCards() { show("settings", false); show("how", false); }

function syncSettingsUI(s: Settings) {
  document.querySelectorAll<HTMLInputElement>("[data-setting]").forEach((el) => {
    const k = el.dataset.setting as keyof Settings;
    if (el.type === "checkbox") el.checked = Boolean(s[k]); else el.value = String(s[k]);
  });
  document.querySelectorAll<HTMLOutputElement>("[data-mix]").forEach(el=>{
    el.value=Math.round(Number(s[el.dataset.mix as keyof Settings])*100)+"%";
  });
  const sensitivity = document.querySelector<HTMLElement>('[data-val="mouseSensitivity"]');
  if (sensitivity) sensitivity.textContent = "(" + s.mouseSensitivity.toFixed(2) + "×)";
  const fv = document.querySelector<HTMLElement>('[data-val="fov"]');
  if (fv) fv.textContent = `(${s.fov}°)`;
}
function wireUi() {
  document.querySelectorAll<HTMLInputElement>("[data-setting]").forEach((el) => el.addEventListener("input", () => {
    updateSettings({ [el.dataset.setting as keyof Settings]: el.type === "checkbox" ? el.checked : Number(el.value) } as Partial<Settings>);
  }));
  document.querySelectorAll<HTMLInputElement>(".sound-mix input[type=range]").forEach(el=>el.addEventListener("change",()=>{
    if (settings.muted || !Number(el.value)) return;
    switch(el.dataset.setting) {
      case "voiceVolume": sfx.npcVoice(1); break;
      case "tnnVolume": air.sample(); break;
      case "ambienceVolume": sfxPlaced(0,1,()=>sfx.lid(),"ambient"); break;
      case "musicVolume": if (!menuScene) sfx.shopRadio(2); break;
      default: sfx.lootChime(1);
    }
  }));
  $("tnn-hear").onclick = () => air.sample();
  let hadWeather = settings.weather;
  onSettingsChange((s) => {
    syncSettingsUI(s); if (s.weather !== hadWeather) { hadWeather = s.weather; if (host && !TEST && !q.has("weather")) turnWeather(s.weather, host.sim.tick); }
    view.setSunlit(s.sunlight);
    view.applyGraphics(s.graphics);
    overlay = s.showFps;
    if (!menuScene && view.night !== s.night) view.setNight(s.night);
    document.body.classList.toggle("reduced", s.reducedMotion); document.documentElement.style.setProperty("--ui-scale", String(s.uiScale));
  });
  syncSettingsUI(settings);
  document.body.classList.toggle("reduced", settings.reducedMotion); document.documentElement.style.setProperty("--ui-scale", String(settings.uiScale));
  document.querySelectorAll<HTMLElement>(".btn").forEach((b) => {
    b.addEventListener("mouseenter", () => sfx.uiHover());
    b.addEventListener("click", () => sfx.uiClick());
  });
  const open = (id: string) => () => show(id, true), close = (id: string) => () => { sfx.uiBack(); show(id, false); };
  $("btn-settings").onclick = $("btn-pause-settings").onclick = open("settings");
  $("btn-how").onclick = $("btn-pause-how").onclick = open("how");
  $("btn-settings-close").onclick = close("settings");
  $("btn-how-close").onclick = close("how");
  const resume = () => { if (paused) { pause(false); grabMouse(); } };
  $("btn-resume").onclick = resume;
  $("pause").addEventListener("click", e => { if (e.target === $("pause")) resume(); });
  $("btn-watch").onclick = () => { if (!menuScene && session?.status === "live") return; $("how").classList.add("hidden"); premiere.startReplay(); };
  $("btn-leave").onclick = () => { listening?.close(); location.href = location.pathname; };
  const copy = () => {
    const link = `${location.origin}${location.pathname}?room=${roomCode}${SQUARE ? "&square=1" : ""}${ARCH !== "all" ? `&arch=${ARCH || 0}` : ""}`; // (RB27.1: a friend must load the same city)
    void navigator.clipboard?.writeText(link).then(() => { sfx.copied(); toast("Invite link copied. Send it to a friend!"); }, () => toast(`Room code: ${roomCode}`));
  };
  $("btn-copy").onclick = $("btn-pause-copy").onclick = copy;
  $("btn-stutters").onclick = () => void copyStutters();
  whenAudioUnlocked(() => show("sound-hint", false));
  view.cameraBlocked = (x,y,z,tx,ty,tz) => sightBlocked(arena,tx,ty,tz,x,y,z,true);
  $("build").textContent = "build " + release.version;
  $("release").textContent = release.version + " / " + release.title;
  for (const [heading, detail] of release.notes) {
    const row = document.createElement("li"), label = document.createElement("b");
    label.textContent = heading + ". ";
    row.append(label,detail); $("news").append(row);
  }
}

function menu() {
  show("title", true);
  startTitleMusic();
  menuCity(true); wakeServer();
  // ---- (A3) the living background: a different shot, sky and first gag each visit
  let visit = 0;
  try { visit = Number(localStorage.getItem("bfb.rb.visits") ?? 0) || 0; localStorage.setItem("bfb.rb.visits", String(visit + 1)); } catch { /* storage blocked: every visit is the first */ }
  if (q.has("visit")) visit = Number(q.get("visit")) || 0;
  if (MAP === "city") {
    menuScene = new MenuScene(view, walkers, { visit, reduced: () => settings.reducedMotion, sounds: () => !document.hidden && isAudioUnlocked() });
    const skies: Sky[] = ["day", "dusk", "night"], asked = q.get("sky") as Sky | null;
    menuScene.setSky(asked && skies.includes(asked) ? asked : skies[visit % 3]);
    const logo = $("mm-logo"), fade = $("menu-fade");
    menuScene.onHit = () => { if (settings.reducedMotion) return; logo.classList.remove("wobble"); void logo.offsetWidth; logo.classList.add("wobble"); };
    menuScene.onCut = (on) => fade.classList.toggle("on", on && !settings.reducedMotion);
  }
  $("mm-note").onclick=()=>{ location.search="?tour"; };
  // ---- the signs and the cards they open
  const cards = [...document.querySelectorAll<HTMLElement>(".mcard")], signs = [...document.querySelectorAll<HTMLButtonElement>("#main-menu .sign")];
  let lastHover = 0;
  const openCard = (id: string | null, from?: HTMLElement) => {
    for (const c of cards) show(c.id, c.id === id);
    $("err").textContent = ""; // (a message about one card must not hang over the next)
    document.querySelector(".mm")!.classList.toggle("carded", !!id);
    for (const b of document.querySelectorAll<HTMLElement>("[data-card]")) b.classList.toggle("open", !!id && b.dataset.card === id && b.classList.contains("sign"));
    if (id) { sfx.card(); ($(id).querySelector("input, .mbtn") as HTMLElement | null)?.focus({ preventScroll: true }); }
    else from?.focus({ preventScroll: true });
  };
  for (const b of document.querySelectorAll<HTMLElement>("[data-card]")) b.addEventListener("click", () => { const id = b.dataset.card!; openCard($(id).classList.contains("hidden") ? id : null, b); });
  for (const b of document.querySelectorAll<HTMLElement>("[data-close]")) b.addEventListener("click", () => { sfx.uiBack(); const open = document.querySelector<HTMLElement>(".sign.open"); openCard(null, open ?? undefined); });
  for (const b of document.querySelectorAll<HTMLElement>(".sign, .mbtn, .mm-note")) {
    b.addEventListener("pointerenter", () => { const n = performance.now(); if (n - lastHover > 70) { lastHover = n; sfx.paper(); } });
    b.addEventListener("click", () => (b.classList.contains("mbtn-go") ? sfx.confirm() : sfx.knock()));
  }
  $("btn-how").addEventListener("click", () => openCard(null)); $("btn-settings").addEventListener("click", () => openCard(null));
  // (the keyboard: up and down walk the post, Enter presses, Escape shuts a card)
  $("title").addEventListener("keydown", (e) => {
    if (e.key === "Escape") { const open = document.querySelector<HTMLElement>(".sign.open"); if (cards.some((c) => !c.classList.contains("hidden"))) { sfx.uiBack(); openCard(null, open ?? signs[0]); } return; }
    const i = signs.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0 || !["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const n = signs.length, to = e.key === "ArrowDown" || e.key === "ArrowRight" ? (i + 1) % n : (i + n - 1) % n;
    signs[to].focus(); sfx.paper();
  });
  const nameEl = $("name") as HTMLInputElement, status = $("err");
  nameEl.value = settings.playerName;
  const say = (text: string, error = false) => { status.textContent = text; status.classList.toggle("error", error); };
  const go = (fn: () => Promise<void>, m: typeof mode, waiting: string) => async () => {
    updateSettings({ playerName: nameEl.value.trim().slice(0, 16) });
    say("");
    $("loading-text").textContent = waiting;
    show("loading", true);
    // (the matchmaker is on a free plan and dozes off: its first answer of the day can take most of a minute)
    const slow = setTimeout(() => { $("loading-text").textContent = "Waking up the invite server. It naps when nobody is playing: this can take a minute or two..."; }, 5000);
    view.hurry = true;
    try { await Promise.all([fn(), warming]); begin(m); }
    catch (e) { show("loading", false); sfx.error(); say(String((e as Error)?.message ?? e).replace(/^Error: /, "") || "Couldn't connect.", true); host = null; session = null; }
    finally { clearTimeout(slow); }
  };
  const codeEl = $("joincode") as HTMLInputElement;
  $("host").onclick = go(() => startHosting(true), "host", "Folding cardboard...");
  $("spar").classList.toggle("hidden", MAP !== "city");
  $("skylab-go").classList.toggle("hidden", MAP !== "city");
  $("skylab-go").onclick = go(() => { if (!settings.sunlight) updateSettings({ sunlight: true }); skyLab ??= createSkyLab(() => freeLabMouse(true)); return startHosting(false); }, "solo", "Inflating the clouds...");
  $("spar").onclick = go(() => { spar = true; return startHosting(false); }, "solo", "Loading Dave's pockets...");
  const soloWho = () => { $("solo-who").textContent = ["the whole city to yourself", "against three easy rivals", "against three rivals", "against three sharp rivals"][settings.rivals] ?? ""; }; soloWho(); addEventListener("change", soloWho);
  $("solo").onclick = go(() => startHosting(false), "solo", "Folding cardboard...");
  $("join").onclick = () => { if (codeEl.value.trim().length < 4) { sfx.error(); say("Type the room code your friend gave you.", true); codeEl.focus(); } else void go(() => join(codeEl.value), "join", "Knocking on the fort...")(); };
  codeEl.addEventListener("keydown", (e) => { if (e.key === "Enter") $("join").click(); });
  // an invite link (?room=CODE): one big button
  const invited = (q.get("room") ?? "").trim().toUpperCase();
  if (invited) {
    $("invite-code").textContent = invited;
    openCard("invite");
    $("btn-accept").onclick = go(() => join(invited), "join", "Knocking on the fort...");
    $("btn-decline").onclick = () => openCard(null, signs[0]);
  }
}

wireUi();
if(testing){
  show('title',false);show('loading',false)
  bench=benchmark(view,loadMs,()=>{
    void startHosting(false)
    host!.sim.profile=bench!.timings
    begin('solo')
    requestAnimationFrame(frame)
  },()=>{
    stopHost?.();stopMusic();stopAllSfx();menuCity(false);motorsOff()
    hostTick=null;host=null;session=null;bots.length=0;runRoute=undefined
    drive=null;spectate=null;mode='menu';show('hud',false)
  },isAudioUnlocked,warming,()=>({longestRun:stutter.summary()?.streak??0,worst:stutter.worst.slice(0,20)}))
}else if (SHOT) {
  begin("shot");
  if (q.get("label") !== "0") { $("label").style.display = "block"; $("label").innerHTML = `${q.get("title") ?? "BOX FORT BANDITZ"}${settings.night ? " (night)" : " (day)"} <small>Working in-engine render of the prototype (not a concept image). The original look: beans, thick outlines, flat colour. Shop dressing is built in code from the measured plans; the loot and the box forts are the asset workshop&#39;s models.</small>`; }
} else if (q.has("solo")) void startHosting(false).then(() => begin("solo"));
else if (q.has("host")) void startHosting(true).then(() => begin("host"), (e) => { ended = "Couldn't open a room: " + (e?.message ?? e); begin("host"); });
else if (q.get("join")) { begin("join"); void join(q.get("join")!).catch((e) => { ended = String(e?.message ?? e); }); }
else if (q.has("sounds")) soundTest();
else if (q.has("buck")) buckPage(); else if (q.has("music")) musicPage(); else if (q.has("audio")) void import("./audiopage.js").then((m) => m.audioPage()); else if (q.has("takes")) void import("./takespage.js").then((m) => m.takesPage());
else menu();
if (!testing && !MANUAL) requestAnimationFrame(frame);
window.dispatchEvent(new Event("banditz-ready"));

// ------------------------------------------------------------------------------------------------ test hooks (?test=1)
if (TEST || SHOT) {
  (window as any).__rb = {
    /** (RB31.5) the picture itself, so tools/art can stage a photograph in the real city */ stage: view, allLoot: () => LOOT.map((k, i) => ({ i, id: k.id, size: k.size })),
    /** A3: the main menu's scene, held still for pictures and tests */
    menu: { state: () => (menuScene ? { ...menuScene.state(), shots: SHOTS.length, gags: GAGS.map((g) => g.name), mix: MENU.mix, music: musicState() } : null), hold: (f: { shot?: number; k?: number; gag?: number; t?: number } | null) => { if (menuScene) menuScene.frozen = f; }, play: (g: number) => menuScene?.start(g), /** run the scene's script for `n` frames without drawing them (its schedule, its actors, its clean-up) */ run: (n: number) => { const p: DrawPlayer[] = [], it: DrawItem[] = [], ex: DrawPlayer[] = []; for (let i = 0; i < n && menuScene; i++) { p.length = it.length = ex.length = 0; menuScene.frame(1 / 60, p, it, ex); } }, sky: (k: Sky) => menuScene?.setSky(k) }, musicState, music: (on: boolean) => (on ? startTitleMusic() : stopMusic()),
    ears, /** A6: play a sound as if from `dx, dz` metres away, the listener facing +z */
    blockedSound: (blocked:boolean) => sfxAt(5,0,0,()=>sfx.shopBell(),"normal",blocked),
    soundAt: (name: string, dx: number, dz: number, yaw0 = 0, ...a: unknown[]) => sfxAt(dx, dz, yaw0, () => (sfx as any)[name](...a)),
    forts: () => YARD.forts,
    /** (RB23.1) each fort's level as this machine has it; its fixed places; and (host) set one outright */
    fortLv: () => (session ? [...session.forts] : []),
    fortAt: (slot: number) => FORT_AT[slot],
    /** (RB33.1) turn what they hold into another thing (to look at how each is held) */
    /** (RB33.1) tonight's raids as this machine has them; ask for a lift straight out; the host: that many have gone; a loose thing dropped there (nobody's hands were on it) */
    lifts: () => session?.lifts ?? [], raided: () => session?.raided ?? [], liftAt: (from: number, n: number, kind: number) => session?.lift(from, n, kind), raidedSet: (slot: number, n: number) => { if (host) { host.sim.raided[slot] = n; host.sim.raidRev++; } }, kindId: (id: string) => kindOf(id),
    /** (RB38) the things you can search: where, which are empty, and `rig` what the next one throws out (a loot id, or a surprise's number) */ finds: () => (YARD.finds ?? []).map((f, n) => ({ ...f, n, empty: session?.finds[n] })), findRig: (what: string | number) => { host?.sim.rig(what); }, wallop: () => { startFist(); endCharge(true); },
    dropAt: (id: string, x: number, z: number) => { const it = host?.sim.items.find((i) => i.state === ItemState.World && i.rest && !i.cart && !i.gear && LOOT[i.kind].shop !== "street" && LOOT[i.kind].shop !== "dirty_tricks"); if (it) { it.kind = kindOf(id); it.x = x; it.z = z; it.y = 0.8; it.vx = it.vy = it.vz = 0; it.rest = false; it.moved = host!.sim.tick; } },
    /** (RB35.1) every kind the shops can put on a shelf */ stocked: () => [...new Set([...rollable(LOOT_SPAWNS), ...HOTS.map((h) => kindOf(h.id))])].map((k) => LOOT[k].id),
    seenShare: () => view.seenShare(),
    heldKind: (id: string, slot = 0) => { const p = host?.sim.players.get(slot), it = p?.held ? host!.sim.item(p.held) : undefined; if (it) { it.kind = kindOf(id); it.moved = host!.sim.tick; } },
    /** (RB33) fit these at that fort, for nothing */
    snareSet: (slot: number, mask: number) => { if (host) { host.sim.snares[slot] = mask; host.sim.fortRev++; } }, snares: () => (session ? [...session.snares] : []),
    /** (RB38.1) this round, as it will be on the news: what they did, and what they made */
    roundSet: (slot: number, r: object, made = 0) => { const p = host?.sim.players.get(slot); if (p) { Object.assign(p.round, r); p.roundFrom -= made; } }, show: () => session?.tnn ?? null, onAir: () => onAir(),
    fortSet: (slot: number, lv: number) => host?.sim.setFort(slot, lv),
    /** (RB23.2) bank these kinds for a player outright (pictures and tests), and how this machine has a fort's stash laid out */
    stashGive: (slot: number, what: string[] | number) => { const sim = host?.sim, p = sim?.players.get(slot); if (!sim || !p) return 0; const real = LOOT.filter((k) => k.cash > 0 && k.shop !== "dirty_tricks"), kindIds = typeof what === "number" ? Array.from({ length: what }, (_, i) => real[(i * 7 + slot * 3) % real.length].id) : what; for (const id of kindIds) { const kind = LOOT.findIndex((k) => k.id === id); if (kind >= 0) p.bank.push({ id: 800000 + p.bank.length + slot * 10000, kind, serial: 0 }); } p.invRev++; sim.stashRev++; return p.bank.length; },
    /** (RB32) what stands on a fort's shelves as this machine has it, and what E would act on */
    /** the host's books (nothing in two places, nothing paid twice) */ check: () => host?.sim.check() ?? [],
    /** (RB35.1) that bandit puts a hand on something on this fort's shelf, by the rules (for pictures of a break-in) */ robAs: (by: number, from: number, n = 0) => { const s = shelves[from]?.lay.shown[n], p = host?.sim.players.get(by); if (!s || !p) return false; host!.sim.action(by, { seq: p.actSeq + 1, k: "lift", ids: [from, n, s.kind] }); return !!p.lift; },
    shelf: (slot: number) => shelves[slot]?.lay.shown ?? [], aim: () => target(),
    stashShown: (slot: number) => (shelves[slot] ? { shown: shelves[slot].lay.shown.length, crates: shelves[slot].lay.crates.length, over: shelves[slot].lay.over } : null),
    /** (RB44) somewhere that sounds of each place; how long is left in the cell; nicked, now */ zones: () => { const out: Record<string, number[]> = { square: [0, 14], avenue: [3, 70] }, tod = { night: false, open: true }; for (let x = -160; x <= 160; x += 2.5) for (let z = -160; z <= 160; z += 2.5) { const q = zoneAt(x, z, tod); if (!out[q] && [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].filter(([a, c]) => zoneAt(x + a, z + c, tod) === q).length > 2 && !walled(arena, x - 0.6, z, x + 0.6, z, 0.9) && !walled(arena, x, z - 0.6, x, z + 0.6, 0.9)) out[q] = [x, z]; } return out; }, jailLeft: () => jailLeft(), notices: () => notices.show(performance.now() / 1000).map((n) => [n.title ?? "", n.text, n.rank]), noteTally: () => notices.tally,
    /** (RB43.7) a bush, a run of fence and the music shop's light switch, for the listening test */ streetSpots: () => ({ trees: PROPS.filter((k) => k.kind === "tree").map((k) => [k.x, k.z]), bush: (({ x, z }) => [x, z])(PROPS.find((k) => k.kind === "bush")!), wire: [...(YARD.wire ?? [])].sort((u, v) => Math.hypot(v[2] - v[0], v[3] - v[1]) - Math.hypot(u[2] - u[0], u[3] - u[1]))[0], lights: session!.spotAt.flatMap((k, n) => (k.kind === "lights" ? [[k.x, k.z, n]] : []))[0] }),
    scratch: () => ({ ...SCRATCH }),
    keepers: () => KEEPERS.map((k, i) => ({ id: i, shop: k.shop, x: session?.staff.get(i)?.x ?? k.x, z: session?.staff.get(i)?.z ?? k.z })), pauseNow: (on: boolean) => pause(on), /** (RB43.8) stand him just so, for a picture */ keepAs: (i: number, k: Parameters<typeof body>[0]) => { posed.set(i, k); }, keepers2: () => staff.map((d) => [d.x, d.z, d.yaw]),
    /** (RB43.8) every start, stop and change of floor of every slide; what is being dragged, and out loud; who said what; which recordings are to hand */ slides: () => ({ log: slides.log, on: slides.count }), dragsNow: () => ({ on: drags.count, loud: dragging.size }), says: () => says.log, takes: takesState, utter: (who: "c" | "k", id: number, cue: Cue) => (who === "c" ? copSays : keeperSays)(id, cue, null, undefined, true), want,
    sfx, surfaceAt, underfoot: (x: number, z: number, y = 0) => underfoot(x, z, y, session?.forts), streetState, radioSpots: () => RADIOS.map((r) => ({ cue: r.spot.cue, on: r.spot.on, at: toWorld(PLACED[r.shop], r.spot.u, r.spot.v), y: r.spot.y, in: ((l) => toWorld(l, (l.plan.doors[0].at), 1.6))(PLACED[r.shop]), out: ((l) => toWorld(l, l.plan.doors[0].at, -2.2))(PLACED[r.shop]) })), addTestClip, fileState, useRecorded, fromFile,
    /** A6.1: a sound with no place (the interface, your own feedback) */
    sound: (name: string, ...a: unknown[]) => { (sfx as any)[name](...a); },
    /** A6.1: many at once: `far` of them `dist` metres off, the rest your own */
    burst: (name: string, n: number, far = 0, dist = 24, weight: Weight = "ambient", ...a: unknown[]) => { for (let i = 0; i < n; i++) { if (i < far) sfxAt(dist * Math.cos(i), dist * Math.sin(i), 0, () => (sfx as any)[name](...a), weight); else (sfx as any)[name](...a); } },
    /** A6.1: which of these sirens is heard, from a listener at the origin facing `yaw0` (the game's own choice) */
    sirenPick: (cars: { x: number; z: number }[], yaw0 = 0) => { let best: { x: number; z: number } | null = null, g = 0; for (const c of cars) { const l = loudAt(Math.hypot(c.x, c.z)); if (!best || l > g) { best = c; g = l; } } return best ? { x: best.x, z: best.z, g, pan: sideOf(best.x, best.z, yaw0) } : null; },
    chargeTone: () => chargeTone(), stopAllSfx, sfxPlaced,
    match: () => (session ? { clock: { ...CLOCK }, tod: timeOfDay(session.latest?.tick ?? 0), over: session.over, bankAt: session.inv.bankAt ?? 0, score: host ? [...host.sim.players.values()].map((p) => host!.sim.scoreOf(p)) : [] } : null),
    get mode() { return mode; }, get code() { return roomCode; }, get ended() { return ended; }, get reconnecting() { return reconnecting; },
    status: () => session?.status ?? "none",
    slot: () => session?.slot ?? -1,
    /** (RB19) where a shop stands: its plan's corner in the world, and which way its u and v run */
    /** (RB26.1) the light as it is now, and what the city's shadow last cost to redraw; and change settings as the menu does */
    light: () => ({ on: view.sunlit, hour: view.hourNow.hour, night: view.hourNow.night, city: { ...view.sun.cost } }),
    hour: (h: number | null) => { HOUR = h; if (skyLab && h !== null) skyLab.hour = h; },
    lab: () => (skyLab ? { hour: skyLab.hour, mouse: labMouse } : null),
    warmed: () => view.warmed, stutters: () => ({ text: stutterReport(), summary: stutter.summary(), worst: stutter.worst, recent: stutter.recent }),
    /** (RB30) what has been built so far: every shader (its name and what kind of thing it is for), and how many meshes and pictures */
    made: () => ({ programs: (view.renderer.info.programs ?? []).map((p) => `${(p as unknown as { id: number }).id} ${p.name} ${p.cacheKey.slice(-230).replace(/\s+/g, " ")}`), geometries: view.renderer.info.memory.geometries, textures: view.renderer.info.memory.textures }),
    /** (RB27.1) the shops' insides: what is loaded, what has come and gone, and the memory of each kind */
    stream: () => ({ zones: view.stream.zones.map((z) => ({ key: z.of.key, room: PLACED[z.of.room].plan.id, state: z.state, triangles: z.triangles, bytes: z.bytes, parts: z.of.parts, x: z.of.x, z: z.of.z, r: z.of.r })), log: [...view.stream.log], frameMs: view.stream.frameMs }),
    pictures: () => Picture.all.map((p) => ({ x: p.x, z: p.z, state: p.state, mb: p.bytes / 1048576, loads: p.loads, worst: p.worst })),
    /** one frame of streaming for an eye at this spot, without drawing the city (a test can run miles of it) */
    streamAt: (x: number, z: number) => view.stream.update(view.renderer, new THREE.Vector3(x, 1.6, -z), false),
    held: () => ({ ...view.held }), sight: (on?: boolean) => { const s = view.sight; if (!s) return null; if (on !== undefined) { s.enabled = on; s.look(new THREE.Vector3(1e6, 0, 0)); } return { ms: s.ms, looks: s.looks, share: s.share }; }, sites: () => PLACED.map((s) => ({ id: s.plan.id, x: toWorld(s, s.plan.W / 2, s.plan.D / 2)[0], z: toWorld(s, s.plan.W / 2, s.plan.D / 2)[1], door: toWorld(s, s.plan.doors[0].at, -3) })),
    loseCard: () => { const e = view.renderer.getContext().getExtension("WEBGL_lose_context"); e?.loseContext(); setTimeout(() => e?.restoreContext(), 300); },
    setting: (patch: Partial<Settings>) => updateSettings(patch),
    shopSite: (id: string) => { const sh = PLACED.find((p) => p.plan.id === id); if (!sh) return null; const [x0, z0] = toWorld(sh, 0, 0), [x1, z1] = toWorld(sh, 1, 0), [x2, z2] = toWorld(sh, 0, 1); return { x0, z0, ux: x1 - x0, uz: z1 - z0, vx: x2 - x0, vz: z2 - z0, W: sh.plan.W, D: sh.plan.D, door: sh.plan.doors[0].at }; },
    /** (RB19) the car hoists as this machine has them, and a press of one by the host (no walking to the button) */
    /** (RB20) the things you can use, and the shops whose lights are off */
    crane:()=>({...crane}),
    spots: () => (session?.spotAt ?? []).map((p, n) => ({ n, shop: PLACED[p.shop].plan.id, kind: p.kind, what: p.what, x: p.x, y: p.y, z: p.z })),
    dark: () => (session?.dark ?? []).map((d, i) => (d ? PLACED[i].plan.id : "")).filter(Boolean),
    hoists: () => (session ? session.hoistAt.map((h, k) => ({ shop: PLACED[h.shop].plan.id, n: h.n, up: session!.hoists[k].up, y: hoistY(session!.hoists[k], session!.latest?.tick ?? 0) })) : []),
    pressHoist: (k: number) => { const sim = host?.sim; if (!sim || !sim.hoists[k]) return; sim.hoists[k] = { up: !sim.hoists[k].up, at: sim.tick }; sim.hoistRev++; (sim as unknown as { hoistBusy: number; carsDown: number }).hoistBusy = 200; (sim as unknown as { carsDown: number }).carsDown = 9; },
    me: () => (session ? { x: session.me.x, y: session.me.y, z: session.me.z, knockT: session.me.knockT, yaw } : null),
    snap: () => session?.latest ?? null,
    view: () => session?.view() ?? null,
    items: () => session?.items ?? [],
    /** (RB39.5) if you stood there looking that way: the thing your crosshair is really on (the first box the line meets, nothing solid before it), how far off it is to reach, and what E would be about */
    tryAim: (x: number, y: number, z: number, w: number, pitch: number) => { const s = session; if (!s) return null; const m = s.me as { x: number; y: number; z: number; yaw: number; pitch: number }, keep = { x: m.x, y: m.y, z: m.z, yaw: m.yaw, pitch: m.pitch }, ky = yaw; Object.assign(m, { x, y, z, yaw: w, pitch }); yaw = w; try {
      const ey = eyeOf(s.me), c = Math.cos(pitch), D = [Math.sin(w) * c, Math.sin(pitch), Math.cos(w) * c]; let on = 0, bt = 4; for (const it of s.items) { if (it.state !== ItemState.World || Math.hypot(it.x - x, it.z - z) > 4) continue; const t = meets(it, x, ey, z, D[0], D[1], D[2]); if (t < bt) { bt = t; on = it.id; } }
      const wall = on ? sightBlocked(arena, x, ey, z, x + D[0] * bt * 0.97, ey + D[1] * bt * 0.97, z + D[2] * bt * 0.97) : false, q = s.items.find((i) => i.id === on), t = target() as { k: string; item?: number; kind?: number } | null; return { on, wall, reach: q ? Math.hypot(q.x - x, q.z - z) : 9, shut: q ? sightBlocked(arena, x, ey, z, q.x, reachPoint(q.kind, q.y), q.z) : false, k: t?.k ?? "", item: t?.item ?? 0 }; } finally { Object.assign(m, keep); yaw = ky; } },
    /** (RB38.2) out of the picture: every loose thing of this kind */ clearAway: (id: string) => { for (const i of host?.sim.items ?? []) if (LOOT[i.kind].id === id && i.state === ItemState.World) { i.state = ItemState.Gone; i.respawnT = Infinity; i.moved = host!.sim.tick; } },
    /** (RB38.2) the prize places as they stand now */ prizes: () => (host?.sim.items ?? []).filter((i) => i.slot?.prize && i.state === ItemState.World).map((i) => ({ id: LOOT[i.kind].id, shop: i.slot!.shop, x: i.x, y: i.y, z: i.z })), doorOf: (id: string) => { const q = PLACED.find((w) => w.plan.id === id); if (!q) return null; const d = q.plan.doors[0], [x, z] = toWorld(q, d.at, 0), [x2, z2] = toWorld(q, d.at, -1); return [x, z, x2 - x, z2 - z]; },
    inv: () => session?.inv ?? null,
    roster: () => session?.roster ?? [],
    /** (RB30) the guide's answer, the party (and a jump to a moment in it), the results, and another match */
    /** (RB31.3) the board in your hands, your arms and the map */
    board: () => ({ ...view.heldUp.look(), want: view.want, hold: view.heldUp.hold.w }), arms: () => view.arms.wrist.map((w, i) => ({ wrist: w.toArray(), elbow: view.arms.elbow[i].toArray(), shoulder: view.arms.shoulder[i].toArray() })),
    chart: { open: () => showMap(), close: () => putAway(), look: () => chart.look(), where: (x: number, z: number) => chart.where(x, z), sites: () => chart.sites, pin: () => pin },
    goal: () => (goal ? { ...goal, at: goalAt } : null), hudWrites: () => hudUi.writes, inBox: () => ({ open: box.open, mode: box.mode, tab: box.tab, draws: box.draws }), track: (t?: Partial<Track>) => { if (t) { track = { ...track, ...t }; hudT = -Infinity; } return { ...track }; }, stars: () => starred.length, hudNow: () => { hudT = -Infinity; hud(performance.now()); }, winAt: () => ({ cash: WEALTH.cash, level: WEALTH.level }), kindInfo: (id: string) => LOOT[kindOf(id)], portraits: () => ({ taken: portraits.taken, kept: portraits.kept() }), openBox: () => showBox(true), party: (t?: number) => { if (party && t !== undefined) party.at = clockNow() - t * 1000; return party ? { t: (clockNow() - party.at) / 1000 } : null; }, skipParty: () => endParty(true), results: () => resultsOn, rematch: (lobby = false) => host?.rematch(lobby), beginMatch: () => host?.begin(), holding,
    /** what the next fort from this level takes */ needs: (level: number) => ({ cash: FORT.cost[level], parts: FORT.parts[level] }),
    mats: (slot: number, give: Partial<Record<Material, number>>) => { const p = host?.sim.players.get(slot); if (p) { for (const m of MATERIALS) { p.mats[m] += give[m] ?? 0; p.matsUsed[m] -= give[m] ?? 0; } p.invRev++; } },
    stats: () => (session ? { ...session.stats, kbIn, kbOut } : null),
    drive: (d: Partial<RawInput> | null) => { drive = d; if (d && typeof d.yaw === "number") yaw = d.yaw; },
    look: (y: number, p = 0) => { yaw = y; pitch = p; },
    act: (k: "wear" | "unwear" | "grab" | "drop" | "bank" | "sell" | "salvage" | "buy" | "push" | "hoist" | "spot" | "fortUp", item?: number) => session?.act(k, item),
    target, interact, canSalvage,
    punch: () => punchNow(),
    /** wind a bare fist up, and let it go */
    fist: (on: boolean) => { if (on) startFist(); else endCharge(true); },
    /** wind up for `c` (0..1) and throw: from the hands, or (empty hands) the last pocketed thing */
    throwIt: (c = 1) => { const s = session; if (!s) return false; const ok = s.throwIt(c, yaw, pitch, true); if (ok) { view.cue(s.slot, "throw"); feel.threw(c); } return ok; },
    charge: (on: boolean) => { if (on) startCharge("key"); else endCharge(true); },
    spectate: (cam: number[] | null) => { spectate = cam; },
    /** the manual clock: run `n` sixtieths of a second (host, dummies, then one drawn frame) */
    /** (RB29.2) the same moment drawn again: its pixels (for comparing two ways of drawing one picture) */
    jammed: (x: number, z: number) => !!view.sight?.jammed(x, -z),
    still: () => { frame(vnow); const gl = view.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; },
    advance: (n = 1) => { for (let i = 0; i < n; i++) { vnow += 1000 / 60; hostTick?.(); frame(vnow); } },
    /** the manual clock, fast: run `n` sixtieths without drawing them (to get to nightfall in a test) */
    skip: (n: number) => { for (let i = 0; i < n; i++) { vnow += 1000 / 60; hostTick?.(); } frame(vnow); },
    staff: () => (host ? host.sim.staff.list.map((st) => ({ id: st.id, shop: PLACED[st.shop].plan.id, guard: st.guard, role: st.role, target: st.target, mode: st.mode, x: st.x, z: st.z })) : []),
    /** stand somewhere in a shop where its staff can see you, facing them, and take the thing in reach there */
    staffTest: (shopId: string) => {
      const sim = host?.sim, placed = PLACED.find((p) => p.plan.id === shopId), me = session ? sim?.players.get(session.slot) : undefined;
      if (!sim || !placed || !me || !session) return { ok: false, why: "no match" };
      const crew = sim.staff.list.filter((st) => PLACED[st.shop] === placed), eyes = sim.staff as unknown as { canSee(st: (typeof crew)[number], x: number, z: number): boolean };
      const rep = analyse(placed.plan), spots = [...rep.loot].sort((a, b) => Number(a.carry === "pocket") - Number(b.carry === "pocket"));
      for (const l of spots) {
        if (!l.stand) continue;
        const [x, z] = toWorld(placed, l.stand[0], l.stand[1]), [ix, iz] = toWorld(placed, l.spot.u, l.spot.v), who = crew.find((st) => eyes.canSee(st, x, z));
        const it = sim.items.find((i) => i.state === 0 && Math.hypot(i.homeX - ix, i.homeZ - iz) < 0.05 && Math.hypot(i.x - ix, i.z - iz) < 0.05);
        if (!who || !it) continue;
        me.move.x = x; me.move.z = z; me.move.vx = me.move.vz = 0;
        yaw = Math.atan2(who.x - x, who.z - z); pitch = 0; drive = { yaw, pitch };
        session.act("grab", it.id);
        return { ok: true, item: LOOT[it.kind].id, seenBy: who.guard ? "guard" : "keeper" };
      }
      return { ok: false, why: "nothing in sight of the staff" };
    },
    bots: () => bots.map((b) => ({ slot: b.s.slot, x: b.s.me.x, z: b.s.me.z, knockT: b.s.me.knockT })),
    /** take a dummy over: it does exactly this every tick (null = back to strolling) */
    botScript: (i: number, script: Partial<RawInput> | null) => { if (bots[i]) bots[i].script = script; },
    botAct: (i: number, what: "punch" | "throw" | "grab" | "lift", arg?: number) => { const b = bots[i]?.s; if (!b) return; if (what === "lift") return void b.lift(0, arg!, shelves[0].lay.shown[arg!].kind); if (what === "punch") b.punch(b.me.yaw); else if (what === "throw") b.throwIt(arg ?? 1, b.me.yaw, 0.1); else b.act("grab", arg); },
    /** a new thing at a player's feet, which they then pick up themselves (slot = you or a dummy) */
    /** (RB22.3, for pictures) stand one thing of this kind at a spot: an existing item of that kind is moved there */
    putItem: (kindId: string, x: number, y: number, z: number, yaw = 0) => { const sim = host?.sim, k = LOOT.findIndex((l) => l.id === kindId); const it = sim?.items.find((i) => i.kind === k && i.state === ItemState.World && i.rest && !i.cart && Math.hypot(i.x - i.homeX, i.z - i.homeZ) < 0.05) ?? sim?.items.filter((i) => i.slot && i.state === ItemState.World && i.rest && !i.cart && Math.hypot(i.x - i.homeX, i.z - i.homeZ) < 0.05).sort((a, b) => Math.hypot(a.homeX - x, a.homeZ - z) - Math.hypot(b.homeX - x, b.homeZ - z))[0]; if (!sim || !it || k < 0) return 0; it.kind = k; it.x = x; it.y = y; it.z = z; it.yaw = yaw; it.vx = it.vy = it.vz = 0; it.rest = true; it.moved = sim.tick; return it.id; },
    /** (RB37) one of these straight into your pocket, if there is a free one; and how many punches this page has thrown */
    pocket: (kindId: string) => { const sim = host?.sim, p = sim?.players.get(session?.slot ?? -1), it = sim?.items.find((i) => i.state === ItemState.World && i.rest && !i.cart && !i.loan && LOOT[i.kind].carry === "pocket" && LOOT[i.kind].cash > 0); if (!sim || !p || !it || p.pockets.length >= sim.pocketsOf(p)) return false; it.kind = kindOf(kindId); it.state = ItemState.Pocket; it.owner = p.slot; it.rest = false; p.pockets.push(it.id); p.invRev++; return true; },
    swings: () => fists,
    /** (RB37) `n` sixtieths played through properly but only the last one drawn: for a machine that draws in software */
    quick: (n: number) => { const was = view.blind; view.blind = true; try { if (n > 1) (window as any).__rb.advance(n - 1); } finally { view.blind = was; } (window as any).__rb.advance(1); },
    give: (slot: number, kindId: string) => {
      const sim = host?.sim, p = sim?.players.get(slot), who = slot === session?.slot ? session : bots.find((b) => b.s.slot === slot)?.s;
      if (!sim || !p) return 0; // (a real friend, in another browser, has to pick it up for themselves)
      const it = sim.addItem(kindOf(kindId), p.move.x + Math.sin(p.move.yaw) * 0.6, p.move.y, p.move.z + Math.cos(p.move.yaw) * 0.6);
      it.moved = sim.tick;
      who?.act("grab", it.id);
      return it.id;
    },
    dropLink: () => session?.drop(),
    perf: () => ({ ...view.perf(), jsMs, hostTickMs, loadMs }),
    pratfall: () => view.pratfall,
    map: () => ({ forts: YARD.forts, sellPad: YARD.sellPad, buyPad: YARD.buyPad, scrapPad: YARD.scrapPad, buildPad: YARD.buildPad, buyKeeper: YARD.buyKeeper, tricksPad: YARD.tricksPad, tricksKeeper: YARD.tricksKeeper, peels: YARD.peels, duckHome: YARD.duckHome, shops: PLACED.map((s) => ({ id: s.plan.id, door: toWorld(s, s.plan.doors[0].at, -1.5), centre: toWorld(s, s.plan.centre.u, s.plan.centre.v) })) }),
    hostSim: () => (host ? { tick: host.sim.tick, grabWindow: host.sim.grabWindow, players: [...host.sim.players.values()].map((p) => ({ slot: p.slot, x: p.move.x, z: p.move.z, held: p.held, pockets: p.pockets.length, bank: p.bank.length, mats: p.mats, cash: p.cash, connected: p.connected })), items: host.sim.items.map((i) => ({ id: i.id, kind: LOOT[i.kind].id, state: i.state, owner: i.owner, x: i.x, z: i.z })), ledger: host.sim.ledger, problems: host.sim.check() } : null),
    /** sell or salvage these records, saying yes to the "are you sure" */
    trade: (k: "sell" | "salvage", ids: number[]) => session?.trade(k, ids, true),
    /** (RB35) the wanted thing, as this machine has been told */
    hot: () => session?.hot,
    /** (RB34) where a trap lies in a fort of that level, in the fort's own frame */
    /** (RB37) gates and lockpicks: hand somebody picks, let them in somewhere, and what this machine knows */ picksSet: (slot: number, n: number) => { const p = host?.sim.players.get(slot); if (p) { p.picks = n; p.invRev++; } }, letIn: (slot: number, fort: number, secs?: number) => host?.sim.grant(slot, fort, secs), gates: () => (session ? { passes: session.passes, picks: session.inv.picks, banking: session.inv.banking, chase, target: target() } : null), gateAt: (n: number) => gateAt(n),
    /** (RB37) put a TNN flash out: [head, sub, says, icon, mood, big, thing]; how often Buck has been painted; what the desk has been up to; have him say something about this */ flash: (f: [string, string, string, Story["icon"], Mood, number, string?]) => { newsroom?.clear(); newsroom?.report({ head: f[0], sub: f[1], says: f[2], icon: f[3], mood: f[4], kind: f[6] ? LOOT.findIndex((k) => k.id === f[6]) : undefined, who: f[3] === "fort" ? 0 : undefined }, f[5] ? 2 : 1, clockNow() / 1000); }, buck: () => Buck.paints, /** (RB43.3) the show before the match: where it is up to here, what the host says, and a press */ pre: () => ({ ...premiere.state(), net: session?.pre ?? null, staged: !!host?.sim.staged, frozen: frozenAt(session?.latest?.tick ?? 0), tick: session?.latest?.tick ?? 0, confetti: view.cannons?.frames ?? 0, bits: view.cannons?.bits.count ?? 0 }), /** the show's recordings: unpacked just now, how much, which are missing */ cueFiles, /** (RB43.6) */ dj: () => dj.state(), preDo: (k: string) => premiere.act(k), preAt: (n: number, t: number) => premiere.hold(n, t), begin: () => host?.begin(), air: () => ({ on: air.desk.onAir?.clip.id ?? null, phase: air.desk.onAir?.phase ?? null, log: air.desk.log, tally: air.desk.tally, voice: voiceState(), talking: air.talking, how: air.how }), score: () => ({ mood: score.mood, sounding: score.sounding, voices: score.voices(), changes: score.changes, bed: scape.state(), pack: packState(), wailing: wail.on, engines: motors.filter((m) => m.on).length, chase: dj.dj.chase, away: dj.dj.away.length }), say: (event: string) => air.offer({ event, key: `test:${clockNow()}`, rank: 3, life: 4 }),
    /** (RB37) how often Dave's model has been drawn; give yourself banked things by name; the tracked list */ fortDrawn: () => view.fortDrawn, banked: (id: string, n = 1) => { const p = host?.sim.players.get(session?.slot ?? -1); if (p) { host!.sim.stockUp(p.slot, Array.from({ length: n }, () => LOOT.findIndex((k) => k.id === id)), 999); } },
    patch: (id: "mat" | "tape" | "glove", lv: number) => patchOf(id, lv),
    /** (RB34) the computer rivals: what each is up to */
    rivals: () => host?.crew?.rivals.map((r) => ({ slot: r.slot, name: r.person.name, job: r.job.k, deeds: r.deeds })) ?? [],
    /** (RB33.1) knock a player flat (their things fly), or put them straight in a cell */
    floor: (slot: number, secs = 1.2, fall = -1) => { if (fall >= 0) view.cue(slot, "fall", false, fall); const p = host?.sim.players.get(slot); if (p) (host!.sim as unknown as { knock(p: unknown, t: number, scatter: boolean): void }).knock(p, secs, true); },
    nick: (slot: number) => host?.sim.bust(slot, -1),
    /** (RB15) the BUY stall: give a player cash (through the books), open or shut the shop card */
    cash: (slot: number, n: number) => { const p = host?.sim.players.get(slot); if (p) { p.cash += n; p.invRev++; host!.sim.ledger.push({ tick: host!.sim.tick, slot, rec: 900000 + host!.sim.ledger.length, kind: 0, cash: n, salvaged: false }); } },
    shop: (on: boolean, at: "buy" | "tricks" = "buy") => openShop(on, at),
    use: () => session?.sendAct("use", yaw),
    // the shopping trolley: what this player knows of them; R; put some loot of a carry class down at a spot; tip one over
    trolleys: () => (session ? [...session.trolleys.values()] : []),
    /** (RB22.6, test hooks) knock KEV off his forklift; put a big thing and `n` hand-sized things from the nearest shelves on it */
    forkOff: (by = -1) => { const sim = host?.sim, kev = sim?.staff.list.find((st) => st.role === "driver"); if (!sim || !kev) return false; sim.staff.floor(sim, kev, by); return true; }, // (`by`: who he will come after when he gets up; nobody if left out)
    forkLoad: (n = 2) => { const sim = host?.sim as unknown as { trolleys: { fork?: boolean; x: number; z: number; load: number[] }[]; items: { id: number; kind: number; state: number; cart?: number; x: number; z: number }[]; stow(t: unknown, it: unknown): void; room(t: unknown, kind: number): boolean } | undefined, t = sim?.trolleys.find((x) => x.fork); if (!sim || !t) return 0;
      const near = sim.items.filter((i) => i.state === ItemState.World && !i.cart && LOOT[i.kind].cash > 0).sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z));
      const big = near.find((i) => LOOT[i.kind].carry === "drag" || LOOT[i.kind].carry === "heave"); if (big && sim.room(t, big.kind)) sim.stow(t, big);
      for (const it of near.filter((i) => !isBig(i.kind)).slice(0, n)) if (sim.room(t, it.kind)) sim.stow(t, it);
      return t.load.length; },
    /** (RB22.7) what THIS machine has been told: the staff off their posts, and where it draws the forklift */
    staffSeen: () => (session ? [...session.staff].map(([id, v]) => ({ id, role: KEEPERS[id]?.role ?? (KEEPERS[id]?.guard ? "guard" : KEEPERS[id]?.yard ? "hand" : "keeper"), shop: KEEPERS[id]?.shop, mode: v.mode, x: v.x, z: v.z })) : []),
    forkDrawn: () => ({ ...forkPose }),
    forkSeen: () => (session ? { ...session.fork } : null),
    fork: () => (host ? { ...host.sim.fork, driver: host.sim.staff.list.find((s) => s.role === "driver")?.mode ?? -1 } : session ? { ...session.fork } : null),
    trolleyKey: () => trolleyKey(),
    lootAt: (carry: string, x: number, z: number) => { const sim = host?.sim; if (!sim) return 0; const it = sim.items.find((i) => i.state === 0 && i.id > 1 && !i.cart && i.rest && Math.hypot(i.x - i.homeX, i.z - i.homeZ) < 0.05 && LOOT[i.kind].carry === carry && LOOT[i.kind].shop !== "dirty_tricks" && LOOT[i.kind].shop !== "police_evidence"); if (!it) return 0; it.x = x; it.z = z; it.y = 0; it.moved = sim.tick; return it.id; },
    tipCart: (id: number) => { const sim = host?.sim as unknown as { trolleys: { id: number }[]; tip: (t: unknown, by: number) => boolean } | undefined; const t = sim?.trolleys.find((x) => x.id === id); return t ? sim!.tip(t, -1) : false; },
    /** (RB14) what is being drawn, biggest first: every visible mesh in view, its triangles (x its instances) and a name */
    /** (RB22.4b, a test hook) make the `n` things on the ground or shelves nearest you all of one kind: more of one thing than a shop ever stocks */
    /** (RB36) stand one of these in the first shelf place it can go, and say where: [x, y, z, which way it is turned] */
    shelve: (kindId: string) => { const sim = host?.sim, k = LOOT.findIndex((l) => l.id === kindId); for (const it of sim?.items ?? []) { if (!it.slot || it.state !== ItemState.World || !it.rest || !pool(it.slot).flat().includes(k)) continue; it.kind = k; it.x = it.homeX; it.y = it.homeY; it.z = it.homeZ; it.yaw = facing(it.slot, k) ?? 0; it.moved = sim!.tick; return [it.x, it.y, it.z, it.yaw]; } return null; },
    clear: (x: number, y: number, z: number) => !!host && clearOf(host.sim.arena, x, y, z, 0.12),
    allOf: (kindId: string, n: number) => { const sim = host?.sim, k = LOOT.findIndex((l) => l.id === kindId), me = session?.me; if (!sim || !me || k < 0) return 0;
      const near = sim.items.filter((i) => i.state === ItemState.World && LOOT[i.kind].cash > 0).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)).slice(0, n);
      for (const it of near) { it.kind = k; it.moved = sim.tick; } return near.length; },
    meshes: () => {
      const out: { name: string; tris: number; n: number }[] = [], fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(view.camera.projectionMatrix, view.camera.matrixWorldInverse));
      view.scene.traverseVisible((o) => {
        const m = o as THREE.Mesh & { count?: number; isInstancedMesh?: boolean };
        if (!m.isMesh || !m.geometry) return;
        if (m.frustumCulled && !m.isInstancedMesh) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if (!fr.intersectsObject(m)) return; }
        const g = m.geometry, base = Math.min(g.drawRange.count, g.index ? g.index.count : g.getAttribute("position").count) / 3, n = m.isInstancedMesh ? m.count ?? 0 : 1;
        if (n) out.push({ name: m.name || ((m as unknown as { isSkinnedMesh?: boolean }).isSkinnedMesh ? "bean" : (m.parent?.name || m.parent?.parent?.name || `? at ${Math.round(m.geometry.boundingSphere?.center.x ?? 0)}, ${Math.round(-(m.geometry.boundingSphere?.center.z ?? 0))}`)), tris: Math.round(base * n), n });
      });
      return out.sort((a, b) => b.tris - a.tris);
    },
    /** (RB13) pictures: give every face that isn't a player's this mood ("" = as the game says) */
    mood: (m: string) => { forceMood = m; },
    /** (RB43.1, pictures) a shopkeeper has just had this player's big thing off them, in the middle of his shop */
    /** (RB43.1) pedestrians standing at a car that has stopped in their way: where, and for how long (s) */ waiting: () => { const c = host?.sim.crowd, t = host?.sim.tick ?? 0, w = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 } as WalkerAt; return c ? Array.from({ length: CROWD_COUNT }, (_, i) => { c.at(i, t, w); return [w.x, w.z, w.yaw, w.wait ?? 0]; }).filter((q) => q[3] > 0) : []; },
    caught: (shop: string, slot = 0) => { const sim = host?.sim, p = sim?.players.get(slot); if (!sim || !p) return null; const i = PLACED.findIndex((q) => q.plan.id === shop), st = sim.staff.list.find((q) => q.shop === i && q.role === "keeper"), it = sim.items.find((q) => q.state === ItemState.World && LOOT[q.kind].carry === "drag" && sim.staff.shopOf(q) === i); if (!st || !it) return null; const pl = PLACED[i].plan, [x, z] = toWorld(PLACED[i], pl.W / 2, pl.D * 0.42); st.x = x; st.z = z; st.mode = 1; st.target = slot; st.t = 3; st.puff = st.lunge = 0; const [ux, uz] = toWorld(PLACED[i], pl.W / 2, pl.D * 0.42 - 0.9), [hx, hz] = toWorld(PLACED[i], pl.W / 2, pl.D * 0.42 - 1.7); p.move.x = ux; p.move.z = uz; p.move.y = 0; p.held = it.id; it.state = ItemState.Held; it.owner = slot; p.haul = { x: hx, y: 0, z: hz, yaw: 0 } as never; return { x, z, ux, uz, hx, hz }; },
    posts: () => KEEPERS.map((k) => ({ x: k.x, z: k.z, yaw: k.yaw })),
    /** (RB12) make a player wanted; where the police are; who is in the cell */
    heat: (slot: number, n: number) => { const p = host?.sim.players.get(slot); if (p) { p.heat = n; p.invRev++; } },
    cops: () => (host ? host.sim.cops.list.map((c) => ({ id: c.id, mode: c.mode, target: c.target, x: c.x, z: c.z, riot: c.riot, car: c.car })) : []),
    // the police cars as the host has them; and make one cop a riot cop chasing this player from this spot (pictures and checks)
    // every pedestrian right now: where, which way, and what they're doing (0 walk, 1 stand, 2 window, 3 in a shop, 4 chat)
    /** (RB42) make this happen now; what is on; what the weather is; what weather it should be ("" = as it was going to be) */
    ducks: () => { const f = duckFamily(session?.skySeed ?? 0, session?.latest?.tick ?? 0); return f ? { ...f[0] } : null; }, glints: () => view.rummage?.glinting.map((g) => ({ ...g, age: clockNow() / 1000 - g.t0 })) ?? [], oddWho: () => { const l = odds.folk; return l.length ? { first: [l[0].x, l[0].y ?? 0, l[0].z], x: l.reduce((a, q) => a + q.x, 0) / l.length, z: l.reduce((a, q) => a + q.z, 0) / l.length } : null; }, oddNear: () => odds.near.map((o) => ({ ...o })), oddPut: (id: OddId, x: number, z: number, secs = 0, luck = 0.5) => { odds.reset(); const o = stageOddity(id, x, z, session!.latest!.tick, secs, luck); odds.extra.push(o); const r = o.site.roofs; return { x: o.site.x, z: o.site.z, wall: o.site.wall, off: o.site.off, top: o.site.top, roofs: r, dur: o.kind.dur, room: o.site.room, ...(() => { const q = alongTrail(o.site.trail, o.site.a + 0.5, { x: 0, z: 0, ux: 0, uz: 1 }); return { sx: q.x, sz: q.z, ux: q.ux, uz: q.uz, nx: -q.uz * o.site.wall, nz: q.ux * o.site.wall }; })() }; },
    bear: () => { const t = session?.trouble("mascot"); return t ? mascotAt(((session!.latest?.tick ?? 0) - t.from) / SIM_HZ) : null; }, site: (i: number) => SITES[i],
    trouble: (id: TroubleId, secs = 60) => host?.sim.trouble?.start(id, secs, timeOfDay(host.sim.tick)), troubles: () => session?.troubles.map((t) => ({ id: idOf(t), ...t })), troubleOn: () => TROUBLING.on, sky: () => ({ ...session?.sky() }), weather: (k: number) => { WEATHER.force = k; },
    walkers: () => { const t = session?.latest?.tick ?? 0, out = []; for (let i = 0; i < 84; i++) { const w = walkers.at(i, t, { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 }); out.push({ id: i, x: w.x, z: w.z, yaw: w.yaw, doing: w.doing ?? 0, speed: w.speed }); } return out; },
    pcarsDrawn: () => pcarList.map((c) => ({ ...c })),
    pcars: () => (host ? host.sim.squad.cars.map((c) => ({ id: c.id, mode: c.mode, target: c.target, x: c.x, z: c.z, yaw: c.yaw })) : []),
    riotAt: (id: number, slot: number, x: number, z: number) => { const c = host?.sim.cops.list[id]; if (!c) return; c.x = x; c.z = z; c.mode = 2; c.target = slot; c.riot = true; c.armor = 1; c.zapCd = 0; c.rest = 0; c.blind = 0; c.t = 0; c.route = []; c.moved = host!.sim.tick; },
    /** (RB39.5) nicked, `n` big things, `m` small things and this gear on them: the evidence room fills up. (Pictures and tests: the real `bust`) */
    confiscate: (slot: number, big: number, small: number, gear = 0) => { const sim = host?.sim, p = sim?.players.get(slot); if (!sim || !p) return 0; const out = sim.items.filter((i) => i.slot && i.state === ItemState.World && !i.held), l = [...out.filter((i) => hauled(i.kind)).slice(0, big), ...out.filter((i) => !hauled(i.kind)).slice(0, small)]; if (gear) { p.gear = gear; p.owned |= gear; }
      do { p.jailT = 0; const now = l.splice(0, 4); p.held = 0; p.pockets = now.map((i) => i.id); for (const i of now) { i.state = ItemState.Pocket; i.owner = slot; i.rest = false; } sim.bust(slot, 0); } while (l.length); return sim.impound.records.length; },
    jail: (slot: number, set?: number) => { const p = host?.sim.players.get(slot); if (p && set !== undefined && p.jailT > 0) p.jailT = set; return p?.jailT ?? 0; },
    /** (RB39.5) the evidence room as this screen has it: how much is in the back, what's next, whose each bag is; and whose anything is */
    evidence: () => { const s = session!; return { back: s.inBack, next: s.backNext, tags: [...s.bagTags].map(([id, t]) => [id, t.by, t.gear]), police: PLACED.findIndex((p) => p.plan.id === "police"), owner: (id: number) => s.shopOf(id) }; },
    /** the lock-picking screen: is it open, the lock as this player sees it, and a key press on it */
    lock: () => (lockUi.run ? { sel: lockUi.sel, set: lockUi.run.set, pins: lockUi.run.def.pins.length, order: lockUi.run.def.order, solved: lockUi.run.solved, now: lockUi.now(), history: lockUi.history, def: lockUi.run.def } : null),
    lockKey: (code: string) => lockUi.key(code), lockSelect: (i: number) => lockUi.select(i), lockPress: () => lockUi.press(), lockGreen: (pin: number) => { const r = lockUi.run; if (!r) return false; const d = r.def.pins[pin], q = pinPos(d, lockUi.now()); return q >= d.lo + 0.015 && q <= d.hi - 0.015; },
    place: (slot: number, x: number, z: number, y?: number) => { const p = host?.sim.players.get(slot); if (p) { p.move.x = x; p.move.z = z; p.move.vx = p.move.vz = 0; if (y !== undefined) { p.move.y = y; p.move.vy = 0; } } },
  };
}
